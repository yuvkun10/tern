import { requireNativeView } from 'expo'
import type { ViewProps } from 'react-native'
const NativeAssistant = requireNativeView<ViewProps>('TernAssistant')
export default function Inbox() {
  return <NativeAssistant style={{ flex: 1 }} />
}
