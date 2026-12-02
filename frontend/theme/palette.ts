export const palette = {
  navy: {
    950: "#070C18",
    900: "#0B1324",
    800: "#131D33",
    700: "#1F2B45",
  },
  blue: {
    50: "#EEF3FE",
    100: "#DCE6FC",
    200: "#B7CBF7",
    500: "#2254C5",
    600: "#1B45A5",
    700: "#163784",
  },
  gold: {
    300: "#E6CB86",
    400: "#D7B15F",
    500: "#C49A3E",
    600: "#9C7628",
  },
  ink: {
    900: "#0F172A",
    800: "#1E293B",
    700: "#334155",
    600: "#526079",
    500: "#74819A",
    400: "#A1ABBD",
  },
  paper: {
    0: "#FFFFFF",
    50: "#F8FAFD",
    100: "#F2F5FA",
    200: "#E5EAF2",
    300: "#D4DCE7",
  },
  green: { 50: "#EAF6EF", 200: "#B4DDC4", 600: "#1F7A4A" },
  amber: { 50: "#FDF4E3", 200: "#F0CF8E", 600: "#A55A07" },
  red: { 50: "#FDEDEC", 200: "#F5BDB8", 600: "#B42318" },
  teal: { 50: "#E7F5F5", 200: "#ADD9D9", 600: "#17706F" },
} as const;

export type ToneName = "neutral" | "info" | "success" | "warning" | "danger" | "ink" | "teal";

export interface Tone {
  text: string;
  background: string;
  border: string;
}

export const tones: Record<ToneName, Tone> = {
  neutral: { text: palette.ink[700], background: palette.paper[100], border: palette.paper[300] },
  info: { text: palette.blue[600], background: palette.blue[50], border: palette.blue[200] },
  success: { text: palette.green[600], background: palette.green[50], border: palette.green[200] },
  warning: { text: palette.amber[600], background: palette.amber[50], border: palette.amber[200] },
  danger: { text: palette.red[600], background: palette.red[50], border: palette.red[200] },
  ink: { text: palette.paper[0], background: palette.navy[900], border: palette.navy[900] },
  teal: { text: palette.teal[600], background: palette.teal[50], border: palette.teal[200] },
};
