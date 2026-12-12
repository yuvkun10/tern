import React, { useState, useEffect, useRef } from "react";
import {
  Text,
  View,
  TextInput,
  Pressable,
  ScrollView,
  Platform,
  StyleSheet,
  useWindowDimensions,
  KeyboardAvoidingView,
  Linking,
  ActivityIndicator,
} from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  Bird,
  ArrowUp,
  History,
  ArrowUpRight,
  Plus,
  Pin,
  Settings2,
  Inbox,
  SquarePen,
  Mail,
  Calculator,
  ListChecks,
  Clock,
  Square,
  ChevronRight,
} from "lucide-react-native";
import { useTheme, type Theme } from "../../openbot/apps/mobile/src/theme";
import { Glass } from "../../openbot/apps/mobile/src/ui/glass";
import { Markdown } from "../../openbot/apps/mobile/src/chat/Markdown";
import { parseBill, ask, examples, type Thread, type Line } from "../lib/agent";
declare global {
  interface Window {
    generateReply?: (
      name: string,
      lines: Line[],
      signal: AbortSignal,
      partial: (text: string) => void,
      progress: (text: string) => void,
    ) => Promise<string>;
  }
}
const web = Platform.OS === "web";
const key = "tern-threads-v1";
// React Native Web supplies hover state in addition to the native pressed flag.
type PointerState = { pressed: boolean; hovered?: boolean };
const suggestionIcons = [Mail, Calculator, ListChecks, Clock];
function SuggestionIcon({
  index,
  color,
  size = 20,
}: {
  index: number;
  color: string;
  size?: number;
}) {
  const Icon = suggestionIcons[index] ?? SquarePen;
  return <Icon color={color} size={size} />;
}
function Button({
  label,
  onPress,
  children,
  primary = false,
  disabled = false,
}: {
  label: string;
  onPress: () => void;
  children?: React.ReactNode;
  primary?: boolean;
  disabled?: boolean;
}) {
  const theme = useTheme(),
    s = styles(theme),
    blue = theme.accentFg;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        s.btn,
        primary && s.primary,
        { opacity: disabled ? 0.5 : pressed ? 0.65 : 1 },
      ]}
    >
      {children || (
        <Text style={[s.name, { color: primary ? "white" : blue }]}>
          {label}
        </Text>
      )}
    </Pressable>
  );
}
export default function App() {
  const theme = useTheme(),
    s = styles(theme),
    blue = theme.accentFg,
    ink = theme.fg,
    grey = theme.fgSecondary;
  const { width, height } = useWindowDimensions(),
    wide = web && width >= 840 && height > 620;
  const [threads, set] = useState<Thread[]>([]),
    [ready, loaded] = useState(false),
    [id, select] = useState(""),
    [tab, view] = useState("Chat"),
    [draft, edit] = useState(""),
    [filter, find] = useState(""),
    [err, error] = useState(""),
    [stream, append] = useState(""),
    [progress, report] = useState(""),
    [server, setServer] = useState(""),
    [busy, wait] = useState(false);
  const active = threads.find((t) => t.id === id),
    list = useRef<import("react-native").ScrollViewInstance>(null),
    stop = useRef<AbortController | null>(null);
  const writes = useRef(Promise.resolve());
  useEffect(() => {
    AsyncStorage.getItem(key)
      .then((data) => {
        if (data) set(JSON.parse(data));
        loaded(true);
      })
      .catch(() => error("Saved history could not be opened."));
  }, []);
  useEffect(() => {
    if (ready)
      writes.current = writes.current
        .then(() => AsyncStorage.setItem(key, JSON.stringify(threads)))
        .catch(() => error("Could not save to this device."));
  }, [ready, threads]);
  useEffect(() => () => stop.current?.abort(), []);
  function connect() {
    try {
      const url = new URL(server.trim());
      if (
        (url.protocol !== "https:" &&
          !(
            url.protocol === "http:" &&
            ["localhost", "127.0.0.1"].includes(url.hostname)
          )) ||
        url.username ||
        url.password ||
        url.search ||
        url.hash
      )
        throw new Error();
      error("");
      void Linking.openURL(url.origin);
    } catch {
      error(
        "Enter the server address only. Use HTTPS or a localhost address, without a login link.",
      );
    }
  }
  function open(next: string, item?: Thread, input = "") {
    find("");
    view(next);
    select(item?.id || "");
    edit(input);
    error("");
    list.current?.scrollTo({ y: 0, animated: false });
  }
  function pin(t: Thread) {
    set(threads.map((x) => (t.id === x.id ? { ...x, pinned: !x.pinned } : x)));
  }
  async function send(request = draft) {
    const message = request.trim();
    if (!message || busy || !ready) return;
    if (stop.current) return;
    const lines: Line[] = [
      ...(active?.lines || []),
      { role: "user", content: message },
    ];
    const controller = new AbortController();
    stop.current = controller;
    wait(true);
    error("");
    const timeout = setTimeout(() => controller.abort(), 600000);
    try {
      const tool = await ask(lines, controller.signal);
      const mode = tool === undefined ? "Qwen2.5" : "offline";
      let content = tool;
      if (content === undefined) {
        if (!web || !window.generateReply)
          throw new Error(
            "The language model could not start. Reload this page or open your server from Settings.",
          );
        content = await window.generateReply(
          "Tern",
          lines,
          controller.signal,
          append,
          report,
        );
      }
      if (controller.signal.aborted) return;
      const item: Thread = {
        id: id || String(Date.now()),
        title:
          active?.title ||
          examples.find((x) => x[1] === message)?.[0] ||
          (message.split("\n", 1)[0] ?? message).slice(0, 52),
        pinned: active?.pinned || false,
        updated: Date.now(),
        lines: [
          ...lines,
          {
            role: "assistant",
            content,
            model: mode,
            bill: parseBill(message, active?.lines.at(-1)?.bill),
          },
        ],
        mode,
      };
      set((prev) => [item, ...prev.filter((t) => t.id !== id)]);
      select(item.id);
      edit("");
    } catch (e) {
      error(
        controller.signal.aborted
          ? "Stopped."
          : e instanceof Error
            ? e.message
            : "Request failed.",
      );
    } finally {
      clearTimeout(timeout);
      append("");
      report("");
      wait(false);
      stop.current = null;
    }
  }
  const matches = threads
    .filter(
      (t) =>
        (tab !== "Pinned" || t.pinned) &&
        t.title.toLowerCase().includes(filter.toLowerCase()),
    )
    .sort((a, b) => Number(b.pinned) - Number(a.pinned));
  const chat = tab === "Chat";
  const bill = active?.lines.at(-1)?.bill;
  const field = useRef<React.ElementRef<typeof TextInput>>(null);
  const welcome = wide && chat && !active && !busy;
  function suggest(input: string) {
    edit(input);
    field.current?.focus();
  }
  const railItem =
    (target: string) =>
    ({ pressed, hovered }: PointerState) => [
      s.row,
      s.railItem,
      {
        backgroundColor:
          pressed || (tab === target && !active)
            ? theme.accentSoft
            : hovered
              ? theme.bg
              : "transparent",
      },
    ];
  const composer = (
    <Glass
      style={[
        s.row,
        { margin: welcome ? 0 : 14, borderRadius: 24, padding: 9 },
        welcome && { alignItems: "flex-end", padding: 14 },
      ]}
    >
      <TextInput
        multiline
        ref={field}
        onKeyPress={
          web
            ? (e) => {
                const event = e.nativeEvent as {
                  key: string;
                  shiftKey?: boolean;
                  isComposing?: boolean;
                };
                if (
                  event.key === "Enter" &&
                  !event.shiftKey &&
                  !event.isComposing
                ) {
                  e.preventDefault();
                  void send();
                }
              }
            : undefined
        }
        value={busy ? "" : draft}
        editable={!busy}
        maxLength={12000}
        placeholder="Message Tern"
        placeholderTextColor={theme.fgSecondary}
        accessibilityLabel="Message Tern"
        onChangeText={edit}
        style={{
          flex: 1,
          minWidth: 0,
          minHeight: welcome ? 88 : 44,
          padding: 10,
          fontSize: 16,
          lineHeight: 23,
          color: ink,
          maxHeight: 180,
        }}
      />
      <Button
        primary
        label={busy ? "Stop" : "Send"}
        disabled={!busy && (!ready || !draft.trim())}
        onPress={() => (busy ? stop.current?.abort() : send())}
      >
        {busy ? (
          <Square color="white" size={18} />
        ) : (
          <ArrowUp color="white" size={21} />
        )}
      </Button>
    </Glass>
  );
  return (
    <SafeAreaProvider>
      <SafeAreaView style={s.stage}>
        {wide && (
          <View
            style={{
              width: 270,
              backgroundColor: theme.secondary,
              padding: 18,
              height: "100%",
              gap: 4,
            }}
          >
            <View style={[s.row, { marginBottom: 22, paddingHorizontal: 8 }]}>
              <Bird size={28} color={blue} />
              <Text style={[s.title, { fontFamily: "Georgia", fontSize: 28 }]}>
                Tern
              </Text>
            </View>
            <Pressable
              accessibilityRole="button"
              disabled={busy}
              style={railItem("Chat")}
              onPress={() => open("Chat")}
            >
              <SquarePen size={19} color={blue} />
              <Text style={s.name}>New chat</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              disabled={busy}
              style={railItem("Inbox")}
              onPress={() => open("Inbox")}
            >
              <History size={19} color={grey} />
              <Text style={s.name}>History</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              disabled={busy}
              style={railItem("Pinned")}
              onPress={() => open("Pinned")}
            >
              <Pin size={19} color={grey} />
              <Text style={s.name}>Pinned</Text>
            </Pressable>
            <Text
              style={[
                s.body,
                {
                  marginTop: 26,
                  marginBottom: 10,
                  paddingHorizontal: 10,
                  fontSize: 14,
                },
              ]}
            >
              Recent
            </Text>
            <ScrollView style={{ flex: 1 }}>
              {threads.length === 0 && (
                <Text style={[s.body, { paddingHorizontal: 10, fontSize: 14 }]}>
                  Your chats will appear here.
                </Text>
              )}
              {threads.map((thread) => (
                <Pressable
                  accessibilityRole="button"
                  key={thread.id}
                  disabled={busy}
                  onPress={() => open("Chat", thread)}
                  style={{
                    padding: 10,
                    borderRadius: 10,
                    backgroundColor:
                      id === thread.id ? theme.accentSoft : "transparent",
                  }}
                >
                  <Text numberOfLines={1} style={{ color: ink, fontSize: 15 }}>
                    {thread.title}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
            <Pressable
              accessibilityRole="button"
              disabled={busy}
              style={railItem("Settings")}
              onPress={() => open("Settings")}
            >
              <Settings2 color={grey} size={19} />
              <Text style={s.name}>Settings</Text>
            </Pressable>
          </View>
        )}
        {/* The rail owns its width. Centre the reading column in the remaining space. */}
        <View style={s.workspace}>
          <KeyboardAvoidingView
            behavior={Platform.OS === "ios" ? "padding" : undefined}
            style={s.shell}
          >
            {!wide && (
              <View
                style={[
                  s.row,
                  {
                    justifyContent: "space-between",
                    paddingHorizontal: 16,
                    paddingVertical: 10,
                  },
                ]}
              >
                {chat ? (
                  <Button
                    label="Back"
                    disabled={busy}
                    onPress={() => open("Inbox")}
                  >
                    <History color={blue} size={22} />
                  </Button>
                ) : (
                  <Bird size={24} color={blue} />
                )}
                <Text
                  numberOfLines={1}
                  style={[
                    s.name,
                    { flex: 1, textAlign: chat ? "center" : "left" },
                  ]}
                >
                  Tern
                </Text>
                {chat && !active ? (
                  <Button
                    label="Clear draft"
                    disabled={busy || !draft}
                    onPress={() => open("Chat")}
                  >
                    <Plus
                      size={21}
                      color={blue}
                      style={{ transform: [{ rotate: "45deg" }] }}
                    />
                  </Button>
                ) : chat && active ? (
                  <Button label="Pin chat" onPress={() => pin(active)}>
                    <Pin
                      color={blue}
                      fill={active.pinned ? blue : "transparent"}
                      size={20}
                    />
                  </Button>
                ) : (
                  <Text style={s.status}>Qwen2.5</Text>
                )}
              </View>
            )}
            {wide && active && (
              <View
                style={[s.row, { paddingHorizontal: 20, paddingVertical: 12 }]}
              >
                <Text style={[s.name, { flex: 1 }]} numberOfLines={1}>
                  {active.title}
                </Text>
                <Button label="Pin chat" onPress={() => pin(active)}>
                  <Pin
                    color={blue}
                    fill={active.pinned ? blue : "transparent"}
                    size={20}
                  />
                </Button>
              </View>
            )}
            <ScrollView
              ref={list}
              keyboardShouldPersistTaps="handled"
              onContentSizeChange={() =>
                chat &&
                (busy || !!active) &&
                list.current?.scrollToEnd({ animated: false })
              }
              contentContainerStyle={{
                paddingHorizontal: wide ? 14 : 20,
                paddingTop: wide && !chat ? 40 : 0,
                ...(welcome
                  ? {
                      flexGrow: 1,
                      justifyContent: "center",
                      paddingBottom: Math.min(110, height * 0.09),
                    }
                  : { paddingBottom: 16 }),
                gap: 13,
              }}
            >
              {!chat && (
                <Text style={s.title}>
                  {wide && tab === "Inbox" ? "History" : tab}
                </Text>
              )}
              {tab === "Settings" ? (
                <>
                  <Text style={s.name}>Connect to your Tern server</Text>
                  <Text style={s.body}>
                    Open the full workspace to manage bots, group chats, files
                    and approvals. Sign in directly on your server.
                  </Text>
                  <TextInput
                    style={s.input}
                    placeholder="https://your-server.example"
                    placeholderTextColor={grey}
                    accessibilityLabel="Server address"
                    autoCapitalize="none"
                    onChangeText={setServer}
                    value={server}
                  />
                  <Button primary label="Open workspace" onPress={connect}>
                    <Text style={{ color: "white", fontWeight: "600" }}>
                      Open workspace
                    </Text>
                    <ArrowUpRight size={16} color="white" />
                  </Button>
                  <Text style={s.name}>Chat on this device</Text>
                  <Text style={s.body}>
                    Qwen2.5 runs in this tab after a 429 MB download.
                    Conversations are stored in this browser. Bill splitting and
                    Melbourne time work without a download.
                  </Text>
                  <Button
                    label="Source and setup ↗"
                    onPress={() =>
                      Linking.openURL("https://github.com/yuvkun10/tern")
                    }
                  />
                </>
              ) : chat ? (
                <>
                  {!active &&
                    !busy &&
                    (welcome ? (
                      <>
                        <View
                          style={[
                            s.row,
                            { justifyContent: "center", marginBottom: 18 },
                          ]}
                        >
                          <Bird color={blue} size={43} />
                          <Text
                            style={[
                              s.title,
                              {
                                fontFamily: "Georgia",
                                fontSize: 42,
                                fontWeight: "400",
                              },
                            ]}
                          >
                            How can I help?
                          </Text>
                        </View>
                        {composer}
                        <View
                          style={[
                            s.row,
                            {
                              justifyContent: "center",
                              flexWrap: "wrap",
                              gap: 8,
                              marginTop: 5,
                            },
                          ]}
                        >
                          {examples.map(([title, input], i) => (
                            <Pressable
                              key={title}
                              accessibilityRole="button"
                              accessibilityLabel={title}
                              onPress={() => suggest(input)}
                              style={({ pressed, hovered }: PointerState) => [
                                s.row,
                                {
                                  ...(width < 940
                                    ? { width: 190, justifyContent: "center" }
                                    : {}),
                                  paddingHorizontal: 14,
                                  minHeight: 42,
                                  gap: 8,
                                  borderRadius: 22,
                                  borderWidth: 1,
                                  borderColor: theme.lineSecondary,
                                  backgroundColor: pressed
                                    ? theme.accentSoft
                                    : hovered
                                      ? theme.secondary
                                      : "transparent",
                                },
                              ]}
                            >
                              <SuggestionIcon
                                index={i}
                                color={blue}
                                size={17}
                              />
                              <Text style={{ fontSize: 15, color: ink }}>
                                {title}
                              </Text>
                            </Pressable>
                          ))}
                        </View>
                        <Text
                          style={[
                            s.body,
                            { textAlign: "center", fontSize: 13, marginTop: 6 },
                          ]}
                        >
                          Qwen2.5 · On this device
                        </Text>
                      </>
                    ) : (
                      <>
                        <View
                          style={{
                            alignItems: "center",
                            gap: 10,
                            paddingVertical: height < 650 ? 8 : 38,
                          }}
                        >
                          <Bird size={48} color={blue} />
                          <Text
                            style={[
                              s.title,
                              {
                                fontFamily: "Georgia",
                                fontWeight: "400",
                                textAlign: "center",
                              },
                            ]}
                          >
                            How can I help?
                          </Text>
                          <Text style={s.body}>Qwen2.5 · On this device</Text>
                        </View>
                        {examples.map(([title, input], i) => (
                          <Button
                            key={title}
                            label={title}
                            onPress={() => suggest(input)}
                          >
                            <SuggestionIcon index={i} color={blue} />
                            <Text style={[s.name, { flex: 1 }]}>{title}</Text>
                            <ChevronRight size={18} color={grey} />
                          </Button>
                        ))}
                      </>
                    ))}
                  {(busy
                    ? [
                        ...(active?.lines || []),
                        { role: "user", content: draft } as Line,
                      ]
                    : active?.lines
                  )?.map((m, i) => (
                    <View
                      key={i}
                      style={[
                        s.bubble,
                        m.role === "user"
                          ? {
                              backgroundColor: theme.accentSoft,
                              alignSelf: "flex-end",
                            }
                          : {
                              backgroundColor: "transparent",
                              paddingHorizontal: 4,
                            },
                      ]}
                    >
                      {m.role === "user" ? (
                        <Text
                          selectable
                          style={{ fontSize: 16, lineHeight: 23, color: ink }}
                        >
                          {m.content}
                        </Text>
                      ) : (
                        <View style={{ gap: 8 }}>
                          <View style={s.row}>
                            <Bird size={15} color={blue} />
                            <Text style={s.status}>
                              {m.model === "Qwen2.5" ? "Qwen2.5" : "Local tool"}
                            </Text>
                          </View>
                          <Markdown
                            text={m.content.replaceAll("\n", "  \n")}
                            theme={theme}
                            size={16}
                          />
                        </View>
                      )}
                    </View>
                  ))}
                  {busy && (
                    <View style={{ gap: 10 }}>
                      <Text style={s.status}>
                        {stream ? "Qwen2.5" : progress || "Preparing…"}
                      </Text>
                      {!!stream && (
                        <Text
                          selectable
                          style={{ color: ink, fontSize: 16, lineHeight: 24 }}
                        >
                          {stream}
                        </Text>
                      )}
                    </View>
                  )}
                  {bill && !busy && (
                    <View style={{ gap: 8 }}>
                      <Text style={s.body}>Change the group size</Text>
                      <View style={[s.row, { flexWrap: "wrap" }]}>
                        {[bill.people - 1, bill.people + 1]
                          .filter((n) => n > 0 && n <= 9999)
                          .map((n) => (
                            <Button
                              key={n}
                              label={n + " " + (n === 1 ? "person" : "people")}
                              disabled={busy || !!draft.trim()}
                              onPress={() => send("What about " + n + "?")}
                            />
                          ))}
                      </View>
                    </View>
                  )}
                  {busy && <ActivityIndicator color={blue} />}
                </>
              ) : (
                <>
                  {threads.length > 0 && (
                    <TextInput
                      style={s.input}
                      value={filter}
                      placeholder="Search chats"
                      placeholderTextColor={theme.fgSecondary}
                      accessibilityLabel="Search chats"
                      onChangeText={find}
                    />
                  )}
                  {matches.map((t) => (
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={t.title}
                      key={t.id}
                      style={s.row}
                      onPress={() => open("Chat", t)}
                    >
                      <Inbox size={20} color={blue} />
                      <View style={{ flex: 1 }}>
                        <Text numberOfLines={1} style={s.name}>
                          {t.title}
                        </Text>
                        <Text style={s.body}>
                          On device ·{" "}
                          {new Date(t.updated).toLocaleDateString("en-AU")}
                        </Text>
                      </View>
                      {t.pinned && <Pin fill={blue} color={blue} size={17} />}
                      <ChevronRight color={grey} size={18} />
                    </Pressable>
                  ))}
                  {!matches.length &&
                    (tab === "Pinned" || threads.length > 0) && (
                      <Text style={s.body}>
                        {tab === "Pinned"
                          ? "Use the pin inside a session to keep it here."
                          : "No matching sessions."}
                      </Text>
                    )}
                  {tab === "Inbox" && (
                    <>
                      <Text style={s.name}>Try a tool</Text>
                      {examples.map(([title, body], i) => (
                        <Pressable
                          key={title}
                          accessibilityRole="button"
                          accessibilityLabel={title}
                          onPress={() => open("Chat", undefined, body)}
                          style={({ pressed }) => [
                            s.row,
                            { paddingVertical: 7, opacity: pressed ? 0.5 : 1 },
                          ]}
                        >
                          <View
                            style={[
                              s.symbol,
                              { backgroundColor: theme.accentSoft },
                            ]}
                          >
                            <SuggestionIcon index={i} color={blue} />
                          </View>
                          <Text style={[s.name, { flex: 1, fontSize: 16 }]}>
                            {title}
                          </Text>
                          <ChevronRight color={grey} size={19} />
                        </Pressable>
                      ))}
                      {!wide && (
                        <Button
                          primary
                          label="New chat"
                          onPress={() => open("Chat")}
                        >
                          <Plus color="white" size={21} />
                          <Text
                            style={{
                              fontWeight: "600",
                              fontSize: 16,
                              color: "white",
                            }}
                          >
                            New chat
                          </Text>
                        </Button>
                      )}
                    </>
                  )}
                </>
              )}
              {!!err && (
                <Text accessibilityRole="alert" style={{ color: "#b33933" }}>
                  {err}
                </Text>
              )}
            </ScrollView>
            {chat
              ? welcome
                ? null
                : composer
              : !wide && (
                  <View
                    style={[
                      s.row,
                      {
                        justifyContent: "space-around",
                        borderTopColor: theme.lineSecondary,
                        borderTopWidth: 1,
                        paddingVertical: 8,
                      },
                    ]}
                  >
                    {["Inbox", "Pinned", "Settings"].map((name, i) => {
                      const Icon = [Inbox, Pin, Settings2][i] ?? Settings2;
                      const color = tab === name ? blue : grey;
                      return (
                        <Button
                          key={name}
                          label={name}
                          onPress={() => {
                            find("");
                            open(name);
                          }}
                        >
                          <View style={{ alignItems: "center", gap: 4 }}>
                            <Icon size={21} color={color} />
                            <Text style={{ color, fontSize: 12 }}>{name}</Text>
                          </View>
                        </Button>
                      );
                    })}
                  </View>
                )}
          </KeyboardAvoidingView>
        </View>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}
function styles(theme: Theme) {
  const ink = theme.fg,
    grey = theme.fgSecondary,
    blue = theme.accentFg;
  return StyleSheet.create({
    stage: {
      flex: 1,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: theme.bg,
    },
    railItem: { minHeight: 44, borderRadius: 10, paddingHorizontal: 10 },
    workspace: {
      flex: 1,
      minWidth: 0,
      height: "100%",
      alignItems: "center",
    },
    shell: {
      width: "100%",
      height: "100%",
      maxWidth: 820,
      backgroundColor: theme.bg,
      overflow: "hidden",
    },
    row: { flexDirection: "row", alignItems: "center", gap: 11 },
    title: { color: ink, fontSize: 35, fontWeight: "700", letterSpacing: -1.2 },
    name: { fontSize: 17, fontWeight: "600", color: ink },
    body: { color: grey, fontSize: 15, lineHeight: 22 },
    btn: {
      minWidth: 44,
      minHeight: 44,
      padding: 7,
      justifyContent: "center",
      alignItems: "center",
      flexDirection: "row",
      gap: 5,
    },
    primary: { backgroundColor: "#b44f2a", borderRadius: 24, padding: 12 },
    symbol: {
      width: 42,
      height: 42,
      alignItems: "center",
      justifyContent: "center",
      borderRadius: 14,
    },
    status: { color: blue, fontSize: 13 },
    input: {
      backgroundColor: theme.secondary,
      borderRadius: 14,
      fontSize: 16,
      padding: 12,
      color: ink,
    },
    bubble: {
      padding: 15,
      borderRadius: 19,
      maxWidth: "95%",
      backgroundColor: theme.elevated,
      alignSelf: "flex-start",
    },
  });
}
