// Colors of the iPhone app: the web app's design tokens (packages/ui/src/tokens.css), light and dark,
// following the system appearance.
import type { AvatarColor } from "@openbot/ui/avatar-model"
import { useColorScheme } from "react-native"

export interface Theme {
  readonly dark: boolean
  /** screen background (Home, chat) */
  readonly bg: string
  /** raised surfaces: cards, sheets, the user's bubbles in light mode */
  readonly elevated: string
  readonly fg: string
  readonly fgSecondary: string
  readonly fgTertiary: string
  readonly fgQuaternary: string
  readonly icon: string
  readonly iconSecondary: string
  readonly line: string
  readonly lineSecondary: string
  readonly lineTertiary: string
  readonly bubbleBot: string
  readonly bubbleUser: string
  readonly bubbleUserFg: string
  readonly secondary: string
  readonly primary: string
  readonly onPrimary: string
  readonly accent: string
  readonly accentFg: string
  readonly accentSoft: string
  readonly danger: string
  readonly dangerFg: string
  readonly dangerSoft: string
  readonly success: string
  readonly successFg: string
  readonly successSoft: string
  readonly warn: string
  readonly codeBg: string
  /** behind glass where liquid glass is unavailable */
  readonly glassFallback: string
}

const dark: Theme = {
  dark: true,
  bg: "#262624",
  elevated: "#30302e",
  fg: "#f1efe8",
  fgSecondary: "rgba(245,245,245,0.66)",
  fgTertiary: "rgba(245,245,245,0.54)",
  fgQuaternary: "rgba(245,245,245,0.38)",
  icon: "rgba(245,245,245,0.9)",
  iconSecondary: "rgba(245,245,245,0.64)",
  line: "rgba(245,245,245,0.22)",
  lineSecondary: "rgba(245,245,245,0.1)",
  lineTertiary: "rgba(245,245,245,0.06)",
  bubbleBot: "#30302e",
  bubbleUser: "#2e2e2e",
  bubbleUserFg: "#f1efe8",
  secondary: "rgba(245,245,245,0.06)",
  primary: "#f1efe8",
  onPrimary: "#262624",
  accent: "#da7956",
  accentFg: "#ed9877",
  accentSoft: "rgba(216,114,76,0.07)",
  danger: "#cf2b35",
  dangerFg: "#ff6463",
  dangerSoft: "rgba(252,44,62,0.07)",
  success: "#14c370",
  successFg: "#00ba69",
  successSoft: "rgba(20,195,112,0.07)",
  warn: "#f69412",
  codeBg: "rgba(245,245,245,0.06)",
  glassFallback: "rgba(40,40,40,0.82)",
}

const light: Theme = {
  dark: false,
  bg: "#faf9f5",
  elevated: "#ffffff",
  fg: "#302f2b",
  fgSecondary: "rgba(28,28,28,0.68)",
  fgTertiary: "rgba(28,28,28,0.56)",
  fgQuaternary: "rgba(28,28,28,0.4)",
  icon: "rgba(28,28,28,0.92)",
  iconSecondary: "rgba(28,28,28,0.66)",
  line: "rgba(28,28,28,0.24)",
  lineSecondary: "rgba(28,28,28,0.12)",
  lineTertiary: "rgba(28,28,28,0.08)",
  bubbleBot: "rgba(28,28,28,0.06)",
  bubbleUser: "#302f2b",
  bubbleUserFg: "#ffffff",
  secondary: "rgba(28,28,28,0.06)",
  primary: "#302f2b",
  onPrimary: "#ffffff",
  accent: "#bd5735",
  accentFg: "#a44323",
  accentSoft: "rgba(197,89,52,0.09)",
  danger: "#e72e3b",
  dangerFg: "#cd2834",
  dangerSoft: "rgba(251,43,62,0.09)",
  success: "#10ab61",
  successFg: "#00854a",
  successSoft: "rgba(20,193,111,0.09)",
  warn: "#f59312",
  codeBg: "rgba(28,28,28,0.05)",
  glassFallback: "rgba(245,245,245,0.86)",
}

export const useTheme = (): Theme => (useColorScheme() === "light" ? light : dark)

/** Avatar body colors (tokens.css `--ob-avatar-*`). */
export const avatarColor = (color: AvatarColor, isDark: boolean): string => {
  const pair: Record<AvatarColor, readonly [string, string]> = {
    black: ["#302f2b", "#3a3a3a"],
    brown: ["#a06b39", "#a16b39"],
    red: ["#fb2b3e", "#fc2c3e"],
    orange: ["#fd690f", "#f9670e"],
    yellow: ["#f59312", "#f69412"],
    green: ["#14c16f", "#14c370"],
    cyan: ["#13b7a2", "#13b8a3"],
    blue: ["#1e86fc", "#da7956"],
    violet: ["#8f59f9", "#905afb"],
    magenta: ["#f93498", "#fb3499"],
    gray: ["#8e8e8e", "#7a7a7a"],
  }
  return pair[color][isDark ? 1 : 0]
}
