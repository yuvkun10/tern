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
    addSubview(host.view)
  }
  override func didMoveToWindow() {
    super.didMoveToWindow()
    if window == nil {
      host.willMove(toParent: nil)
      host.removeFromParent()
    } else if host.parent == nil, let parent = window?.rootViewController {
      parent.addChild(host)
      host.didMove(toParent: parent)
    }
  }
  override func layoutSubviews() {
    super.layoutSubviews()
    host.view.frame = bounds
  }
}
