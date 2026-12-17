/**
 * useDarkColor — Hook untuk resolve inline style colors berdasarkan tema aktif.
 *
 * Digunakan untuk style={{ color: ... }} / prop color={...} (mis. Ionicons)
 * yang tidak bisa pakai Tailwind class.
 *
 * Contoh pakai:
 *   const ink = useDarkColor("ink");
 *   <Text style={{ color: ink }}>...</Text>
 */
import { useTheme } from "../components/ThemeProvider";

type ColorToken =
  | "bg"
  | "card"
  | "ink"
  | "muted"
  | "soft"
  | "border"
  | "sky"
  | "blue"
  | "navy"
  | "red"
  | "redBg"
  | "green"
  | "greenBg"
  | "gold"
  | "goldDeep"
  | "goldBg"
  | "goldInk";

const LIGHT: Record<ColorToken, string> = {
  bg: "#F4F5F7",
  card: "#FFFFFF",
  ink: "#15171C",
  muted: "#7D828C",
  soft: "#5C616B",
  border: "#EBECEF",
  sky: "#EDF0FC",
  blue: "#2F45C8",
  navy: "#2433A0",
  red: "#D23B2F",
  redBg: "#FDECEC",
  green: "#0E8A4E",
  greenBg: "#E6F4EC",
  gold: "#B08415",
  goldDeep: "#8A6A10",
  goldBg: "#FBF3DC",
  goldInk: "#6B5308",
};

// Harus sinkron dengan blok "dark-*" di tailwind.config.js — kalau salah satu
// diubah, ubah juga yang lain (tidak ada mekanisme yang memaksa keduanya sinkron).
const DARK: Record<ColorToken, string> = {
  bg: "#0B0C0D",
  card: "#131416",
  ink: "#EEEFF1",
  muted: "#8A8F98",
  soft: "#B4B8BF",
  border: "#24262A",
  sky: "#1C2036",
  blue: "#8A9BFF",
  navy: "#1C2036",
  red: "#F06A5E",
  redBg: "#3D1515",
  green: "#2FBF77",
  greenBg: "#1A3D2A",
  gold: "#D4A843",
  goldDeep: "#B8923E",
  goldBg: "#2E2610",
  goldInk: "#C4A44A",
};

/** Resolve warna berdasarkan tema aktif — baca langsung dari map statis (tanpa DOM read). */
export function useDarkColor(token: ColorToken): string {
  const { isDark } = useTheme();
  return isDark ? DARK[token] : LIGHT[token];
}
