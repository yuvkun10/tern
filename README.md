# Tern

A standalone iPhone assistant with a SwiftUI conversation view, Apple Foundation Models and local tools. Built as a native Expo module for iOS 27.

[Try the tools on the web](https://yuvkun.me/tern/index.html) · [Watch the iOS simulator recording](https://yuvkun.me/media/tern.mp4)

![Tern running on an iPhone simulator](preview.jpg)

## Run on iOS

Use Node 24 or 26, CocoaPods, Xcode 27 and a compatible iOS 27 runtime. Run `npm ci` followed by `npx expo run:ios --configuration Release`. For interactive development use `npx expo run:ios`. The local native module requires an app build. Expo Go does not include it.

1. Choose **Split a bill**. The calculation distributes spare cents so the shares sum to the original total.
2. Write a follow-up. On a compatible iPhone with Apple Intelligence enabled, Tern sends recent context to a local language model and streams its reply. Model availability depends on device setup, language and region.
3. Pin a conversation, open history and search its title. Use the share sheet to export an individual response.

The app uses system navigation, glass controls, SF Symbols, the software keyboard and system text sizing. No agent server or account is required. On iOS, history is kept in an app-local file using complete file protection. Chats are not synced by Tern. The mobile assistant cannot send messages or act on other apps.

## Web and Android

Run `npm run web` or `npx expo run:android`. The portable React Native client supports the bill splitter, list formatting, Melbourne time, search and pinned conversations. It stores chat history in local AsyncStorage. General model responses are limited to iOS. Avoid sensitive inputs in browser demos.

## Development

- `modules/tern-assistant/ios` contains the native interface and model session. `src/screens/Inbox.ios.tsx` mounts it through Expo.
- `npm test` runs portable tool tests. `npm run typecheck` checks the TypeScript client.
- `npx expo export --platform all` bundles JavaScript. Test native changes with a new iOS build.
- To contribute a tool, include a representative prompt, expected output and an invalid input. Keep local operations independent of model availability.

MIT. Independent project.
