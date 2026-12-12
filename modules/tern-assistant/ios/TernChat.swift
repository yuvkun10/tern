import FoundationModels
import SwiftUI

private struct Exchange: Codable, Identifiable {
  var id = UUID()
  var question: String
  var reply: String
  var source: String
  var bill: Bill?
}
private struct Chat: Codable, Identifiable {
  var id = UUID()
  var messages: [Exchange] = []
  var pinned = false
  var title: String {
    messages.first?.question.components(separatedBy: .newlines).first ?? "New chat"
  }
}

struct Bill: Codable, Equatable {
  let cents: Int
  let people: Int
  static func parse(_ message: String, previous: Bill? = nil) -> Bill? {
    let input = message.lowercased() as NSString
    func captures(_ pattern: String) -> [String]? {
      guard let expression = try? NSRegularExpression(pattern: pattern),
        let hit = expression.firstMatch(
          in: input as String, range: NSRange(location: 0, length: input.length))
      else { return nil }
      return (1..<hit.numberOfRanges).map { input.substring(with: hit.range(at: $0)) }
    }
    if let previous,
      let next = captures(
        #"^(?:what about|how about|make it|try)\s+([1-9][0-9]{0,3})(?:\s+(?:people|ways|friends))?[.?!]?$"#
      ), let n = Int(next[0])
    {
      return Bill(cents: previous.cents, people: n)
    }
    guard
      let fields = captures(
        #"^split\s+(?:(?:a\$|aud\s*\$?|\$)\s*)?((?:[0-9]{1,3}(?:,[0-9]{3})+|[0-9]+)(?:\.[0-9]{1,2})?)\s+(?:(?:between|among|by|for|with|into)\s+)?([1-9][0-9]{0,3})(?:\s+(?:people|ways|friends|parts))?[.?!]?$"#
      ), let people = Int(fields[1])
    else { return nil }
    let parts = fields[0].replacingOccurrences(of: ",", with: "").components(separatedBy: ".")
    guard let whole = Int(parts[0]), whole < 100_000_000 else { return nil }
    let fraction = parts.count == 2 ? String((parts[1] + "0").prefix(2)) : "00"
    let cents = whole * 100 + (Int(fraction) ?? 0)
    return cents > 0 ? Bill(cents: cents, people: people) : nil
  }
  var answer: String {
    let base = cents / people
    let extra = cents % people
    func money(_ c: Int) -> String { String(format: "A$%d.%02d", Int32(c / 100), Int32(c % 100)) }
    return extra == 0
      ? "\(money(base)) per person."
      : "\(extra) × \(money(base+1))\n\(people-extra) × \(money(base))\n\nThat comes to \(money(cents)) exactly."
  }
}
enum TernTools {
  static func run(_ input: String, previous: String?, bill: Bill?) -> String? {
    let message = input.lowercased()
    if let bill { return bill.answer }
    if message == "split" || message.hasPrefix("split ") {
      return "Try “Split $84.50 between 3 people”."
    }
    if message.hasPrefix("plan\n") || message.hasPrefix("plan:") {
      return input.dropFirst(5).split(whereSeparator: { $0 == "\n" || $0 == ";" }).enumerated().map
      { "\($0.offset+1). \($0.element.trimmingCharacters(in: .whitespaces))" }.joined(
        separator: "\n")
    }
    if message.contains("time in melbourne") {
      let formatter = DateFormatter()
      formatter.locale = Locale(identifier: "en_AU")
      formatter.timeZone = TimeZone(identifier: "Australia/Melbourne")
      formatter.dateFormat = "EEEE d MMMM, h:mm a z"
      return formatter.string(from: Date())
    }
    if message == "repeat" { return previous ?? "Ask a question first." }
    return nil
  }
}

struct TernChat: View {
  @State private var chats = [Chat]()
  @State private var current = Chat()
  @State private var text = ""
  @State private var history = false
  @State private var search = ""
  @State private var response = ""
  @State private var pending = ""
  @State private var job: Task<Void, Never>?
  @State private var message = ""
  @FocusState private var typing: Bool
  private let examples = [
    ("Split a bill", "person.2", "Split $84.50 between 3 people"),
    (
      "Make a plan", "checklist",
      "Plan\nReview the launch notes\nTest VoiceOver\nShare the release build"
    ),
    ("Melbourne time", "clock", "What’s the time in Melbourne?"),
  ]
  private var available: Bool { SystemLanguageModel.default.isAvailable }
  private var file: URL { URL.applicationSupportDirectory.appending(path: "chats-v1.json") }
  private func save() {
    chats.removeAll { $0.id == current.id }
    chats.insert(current, at: 0)
    do {
      try FileManager.default.createDirectory(
        at: file.deletingLastPathComponent(), withIntermediateDirectories: true)
      try JSONEncoder().encode(chats).write(to: file, options: [.atomic, .completeFileProtection])
    } catch { message = "Couldn’t save this chat." }
  }
  private func send() {
    let question = text.trimmingCharacters(in: .whitespacesAndNewlines)
    guard !question.isEmpty, job == nil else { return }
    text = ""
    typing = false
    response = ""
    pending = question
    message = ""
    job = Task { @MainActor in
      defer {
        job = nil
        pending = ""
        response = ""
      }
      var source = "Local tool"
      let bill = Bill.parse(question, previous: current.messages.last?.bill)
      if let output = TernTools.run(question, previous: current.messages.last?.reply, bill: bill),
        !output.isEmpty
      {
        response = output
      } else if available {
        source = "On device"
        let session = LanguageModelSession(
          instructions:
            "You are Tern, a concise personal assistant in Melbourne. Use Australian English and plain text. Do not claim to perform external actions."
        )
        let context = current.messages.suffix(3).map { "User: \($0.question)\nTern: \($0.reply)" }
          .joined(separator: "\n")
        do {
          for try await piece in session.streamResponse(
            to: "\(context.suffix(2200))\nUser: \(question)")
          {
            try Task.checkCancellation()
            response = piece.content.replacingOccurrences(of: "\u{2014}", with: ", ").replacingOccurrences(of: "  ", with: " ")
          }
        } catch {
          text = question
          message =
            Task.isCancelled ? "Stopped" : "Couldn’t generate a reply. Try a shorter question."
          return
        }
      } else {
        message = "On-device chat requires Apple Intelligence. Try a built-in tool below."
        text = question
        return
      }
      if Task.isCancelled {
        text = question
        return
      }
      current.messages.append(
        Exchange(question: question, reply: response, source: source, bill: bill))
      save()
    }
  }
  private var welcome: some View {
    VStack(spacing: 18) {
      Spacer(minLength: 48)
      Image(systemName: "bird.fill").font(.system(size: 50)).foregroundStyle(Color.tern.gradient)
      Text("How can I help?").font(.largeTitle.bold()).multilineTextAlignment(.center)
      Text(available ? "Private, on-device chat" : "Local tools are ready").foregroundStyle(
        .secondary)
      Spacer(minLength: 32)
      ForEach(examples, id: \.0) { name, icon, input in
        Button {
          text = input
          typing = true
        } label: {
          Label(name, systemImage: icon).frame(maxWidth: .infinity, alignment: .leading).padding(8)
        }.buttonStyle(.glass)
      }
    }
  }
  private func turn(_ question: String, _ reply: String, _ source: String) -> some View {
    VStack(alignment: .leading, spacing: 14) {
      HStack {
        Spacer(minLength: 32)
        Text(question).padding(14).background(Color.tern.opacity(0.12), in: .rect(cornerRadius: 22))
      }
      Label(source, systemImage: "bird.fill").foregroundStyle(.secondary).font(.caption.bold())
      Text(reply).textSelection(.enabled)
      if !reply.isEmpty {
        ShareLink(item: reply) { Image(systemName: "square.and.arrow.up") }.accessibilityLabel(
          "Share reply")
      }
    }
  }
  private var composer: some View {
    VStack {
      if !message.isEmpty { Text(message).font(.footnote).foregroundStyle(.secondary) }
      HStack(alignment: .bottom) {
        TextField("Message Tern", text: $text, axis: .vertical).focused($typing).lineLimit(1...6)
          .padding(.vertical, 12).padding(.leading, 16)
        Button {
          if let job { job.cancel() } else { send() }
        } label: {
          Image(systemName: job == nil ? "arrow.up" : "stop.fill").frame(width: 30, height: 30)
        }.buttonStyle(.glassProminent).buttonBorderShape(.circle).accessibilityLabel(
          job == nil ? "Send" : "Stop")
      }.padding(6).glassEffect(in: .rect(cornerRadius: 28))
    }.padding(.horizontal).padding(.bottom, 6)
  }
  var body: some View {
    NavigationStack {
      ScrollViewReader { proxy in
        ScrollView {
          LazyVStack(spacing: 26) {
            if current.messages.isEmpty && pending.isEmpty { welcome }
            ForEach(current.messages) { item in turn(item.question, item.reply, item.source) }
            if let bill = current.messages.last?.bill, pending.isEmpty {
              HStack {
                ForEach(
                  [bill.people - 1, bill.people + 1].filter { (1...9999).contains($0) }, id: \.self
                ) { n in
                  Button {
                    text = "What about \(n)?"
                    send()
                  } label: {
                    Label(
                      n == 1 ? "1 person" : "\(n) people",
                      systemImage: n < bill.people ? "minus" : "plus")
                  }.buttonStyle(.glass).disabled(!text.isEmpty)
                }
              }.frame(maxWidth: .infinity, alignment: .leading)
            }
            if !pending.isEmpty { turn(pending, response, "Working") }
            Color.clear.frame(height: 1).id("end")
          }.padding(.horizontal, 20)
        }
        .scrollDismissesKeyboard(.interactively)
        .onChange(of: response) { _, _ in proxy.scrollTo("end") }
        .onChange(of: current.messages.count) { _, _ in withAnimation { proxy.scrollTo("end") } }
      }
      .safeAreaInset(edge: .bottom) { composer }
      .navigationTitle("Tern").navigationBarTitleDisplayMode(.inline)
      .toolbar {
        ToolbarItem(placement: .topBarLeading) {
          Button("History", systemImage: "clock.arrow.circlepath") { history = true }.disabled(
            job != nil)
        }
        ToolbarItemGroup(placement: .topBarTrailing) {
          if !current.messages.isEmpty {
            Button("Pin", systemImage: current.pinned ? "pin.fill" : "pin") {
              current.pinned.toggle()
              save()
            }
          }
          Button("New chat", systemImage: "square.and.pencil") {
            current = Chat()
            text = ""
            message = ""
          }.disabled(job != nil)
        }
      }
      .tint(Color.tern)
      .sheet(isPresented: $history) {
        NavigationStack {
          List(
            chats.filter { search.isEmpty || $0.title.localizedCaseInsensitiveContains(search) }
              .sorted { $0.pinned && !$1.pinned }
          ) { chat in
            Button {
              current = chat
              history = false
              text = ""
              message = ""
            } label: {
              Label(chat.title, systemImage: chat.pinned ? "pin.fill" : "bubble.left").lineLimit(2)
            }
          }.navigationTitle("Chats").searchable(text: $search).overlay {
            if chats.isEmpty { ContentUnavailableView("No chats yet", systemImage: "bubble.left") }
          }.toolbar { Button("Done") { history = false } }
        }.presentationDetents([.medium, .large])
      }
    }.onAppear {
      if let data = try? Data(contentsOf: file),
        let saved = try? JSONDecoder().decode([Chat].self, from: data)
      {
        chats = saved
      }
    }
  }
}

private extension Color {
  static let tern = Color(red: 0.77, green: 0.35, blue: 0.21)
}
