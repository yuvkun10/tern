# Tern

An Expo client for a personal bot server with an independent on-device assistant for iOS 27.

[Try chat on the web](https://yuvkun.me/tern/index.html) · [Watch the iOS simulator recording](https://yuvkun.me/media/tern.mp4)

![Tern running on an iPhone simulator](preview.jpg)

## Tern with a server or on-device chat

The main application is a branded build of [OpenBot at 64a56b6](https://github.com/Leka74/openbot/tree/64a56b68d9ab7b3f226c4f0c7b98652df75dac92) under [openbot](openbot/). The [MIT licence](openbot/LICENSE) is included. The server, desktop, web client and mobile code retain upstream workspace identifiers and connection compatibility. Tern changes the visible brand and theme and adds a native chat option to the iPhone connection screen.

From this checkout, with Bun 1.4.4, Xcode 27 and CocoaPods:

```sh
cd openbot
bun install --frozen-lockfile
bun run test
cd apps/mobile
bunx expo run:ios --configuration Release
```

Tap **Use on-device chat** to run the native SwiftUI module without a server. Use **Connect a server** to return to pairing. For connected mode, review [server setup](openbot/README.md), run `bun run start` from `openbot/` on your own machine and pair from Settings → iPhone app. Treat the pairing link as private. Provider usage and connected actions depend on your server configuration. Local chat history is independent of the server.

## Standalone iOS companion at the repository root

Use Node 24 or 26, CocoaPods, Xcode 27 and a compatible iOS 27 runtime. Run `npm ci` followed by `npx expo run:ios --configuration Release`. For interactive development use `npx expo run:ios`. The local native module requires an app build. Expo Go does not include it.

1. Choose **Split a bill**. Try `Split A$1,200.50 between 3 people`, then `What about 5?`. The calculation distributes spare cents so the shares sum to the original total. Follow-ups use only the preceding bill in this chat. The web app and iOS use the same input format.
2. Write a follow-up. On a compatible iPhone with Apple Intelligence enabled, Tern sends recent context to a local language model and streams its reply. Model availability depends on device setup, language and region.
3. Pin a conversation, open history and search its title. Use the share sheet to export an individual response.

The app uses system navigation, glass controls, SF Symbols, the software keyboard and system text sizing. No agent server or account is required. On iOS, history is kept in an app-local file using complete file protection. Chats are not synced by Tern. The mobile assistant cannot send messages or act on other apps.

## Expo web client

From this checkout run `(cd openbot && bun install --frozen-lockfile)`, then `npm ci` and `npm run build`. Serve `dist/web` at `/tern/` using HTTPS or localhost. The web entry in `openbot/apps/mobile/app/index.web.tsx` uses the mobile Expo Router, shared OpenBot views and Tern chat. The first open-ended question offers a verified 429 MB [Qwen2.5 0.5B model](https://huggingface.co/Qwen/Qwen2.5-0.5B-Instruct-GGUF) download. Inference runs on this device via wllama. Browser history is stored locally. Bill splitting and list formatting work without downloading the model.

Use Settings to open your own server workspace directly. Sign in at that origin. The public site does not take pairing credentials or host a shared bot server. Native iPhone pairing uses the connection screen and keychain.

## Development

- `modules/tern-assistant/ios` contains the native interface and model session. `src/screens/Inbox.ios.tsx` mounts it through Expo.
- `npm test` runs portable tool tests. `npm run typecheck` checks the TypeScript client.
- `npx expo export --platform all` bundles JavaScript. Test native changes with a new iOS build.
- To contribute a tool, include a representative prompt, expected output and an invalid input. Keep local operations independent of model availability.

MIT. Independent project.
