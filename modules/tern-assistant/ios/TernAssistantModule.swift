import ExpoModulesCore
import SwiftUI

public class TernAssistantModule: Module {
  public func definition() -> ModuleDefinition {
    Name("TernAssistant")
    View(TernView.self) {}
  }
}

final class TernView: ExpoView {
  private let host = UIHostingController(rootView: TernChat())
  required init(appContext: AppContext? = nil) {
    super.init(appContext: appContext)
  }
  override func didMoveToWindow() {
    super.didMoveToWindow()
    if window == nil {
      host.willMove(toParent: nil)
      host.view.removeFromSuperview()
      host.removeFromParent()
    } else if host.parent == nil {
      var responder = next
      while let current = responder, !(current is UIViewController) {
        responder = current.next
      }
      guard let parent = responder as? UIViewController else { return }
      parent.addChild(host)
      addSubview(host.view)
      host.view.frame = bounds
      host.didMove(toParent: parent)
    }
  }
  override func layoutSubviews() {
    super.layoutSubviews()
    host.view.frame = bounds
  }
}
