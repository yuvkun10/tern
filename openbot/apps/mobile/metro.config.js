// Metro for the OpenBot app inside the Bun workspace (Expo's monorepo defaults: the repo root is
// watched and every node_modules is searched). React Native pins one exact React version, so every
// `react` import (the shared @openbot/client included) resolves to the app's own copy.
const { getDefaultConfig } = require("expo/metro-config")
const path = require("node:path")

const projectRoot = __dirname
const config = getDefaultConfig(projectRoot)

// The browser chat and iOS app share the workspace. Resolve all React Native
// imports through the same renderer, including those of the standalone tools.
const ternRoot = path.resolve(projectRoot, "../../..")
config.watchFolders = [...new Set([...(config.watchFolders ?? []), ternRoot])]
const fromApp = path.join(projectRoot, "package.json")
const upstream = config.resolver.resolveRequest
config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (
    /^(react-native|react-native-web|react-native-svg|react-native-safe-area-context|expo|expo-modules-core)(\/|$)/.test(moduleName) ||
    moduleName === "react" ||
    moduleName.startsWith("react/") ||
    moduleName === "react-dom" ||
    moduleName.startsWith("react-dom/")
  ) {
    return context.resolveRequest({ ...context, originModulePath: fromApp }, moduleName, platform)
  }
  return upstream ? upstream(context, moduleName, platform) : context.resolveRequest(context, moduleName, platform)
}

module.exports = config
