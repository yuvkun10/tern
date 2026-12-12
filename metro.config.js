// Share OpenBot's actual Expo views. A web bundle must only load one React
// runtime even though the native workspace and standalone app install separately.
const { getDefaultConfig } = require('expo/metro-config')
const path = require('node:path')
const config = getDefaultConfig(__dirname)
const fallback = config.resolver.resolveRequest
config.resolver.resolveRequest = (context, id, platform) => {
  if (/^(react|react-dom|react-native|react-native-web|expo|expo-modules-core)(\/|$)/.test(id)) {
    context = {
      ...context,
      originModulePath: path.join(__dirname, 'package.json'),
    }
  }
  return (fallback || context.resolveRequest)(context, id, platform)
}
module.exports = config
