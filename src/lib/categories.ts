import type { CategoryKind, CustomCategory } from "./types";

export interface Category {
  key: string;
  label: string;
  /** Nama ikon Ionicons */
  icon: string;
  color: string;
  background: string;
  kind: CategoryKind;
}

export const CATEGORIES: Category[] = [
  { key: "Makanan", label: "Makanan", icon: "restaurant", color: "#E86A33", background: "#FDEEE4", kind: "expense" },
  { key: "Transportasi", label: "Transportasi", icon: "bicycle", color: "#2F6BFF", background: "#E8F0FE", kind: "expense" },
  { key: "Belanja", label: "Belanja", icon: "basket", color: "#8B5CF6", background: "#F1EAFE", kind: "expense" },
  { key: "Tagihan", label: "Tagihan", icon: "flash", color: "#D9A400", background: "#FEF6DC", kind: "expense" },
  { key: "Hiburan", label: "Hiburan", icon: "film", color: "#D23B2F", background: "#FDE8E8", kind: "expense" },
  { key: "Gaji", label: "Gaji", icon: "briefcase", color: "#0E8A4E", background: "#E6F4EC", kind: "income" },
  { key: "Transfer", label: "Transfer", icon: "swap-horizontal", color: "#2F45C8", background: "#EDF0FC", kind: "both" },
  { key: "Emas", label: "Emas", icon: "server", color: "#B08415", background: "#FBF3DC", kind: "both" },
  { key: "Lainnya", label: "Lainnya", icon: "apps", color: "#5C616B", background: "#EDF1F7", kind: "both" },
];

/** Gabungan kategori bawaan + kategori kustom. */
export function allCategories(custom?: CustomCategory[]): Category[] {
  const customList: Category[] = (custom ?? []).map((c) => ({
    key: c.key,
    label: c.label,
    icon: c.icon,
    color: c.color,
    background: c.background,
    kind: c.kind ?? "both",
  }));
  return [...CATEGORIES, ...customList];
}

/** Label jenis kategori untuk ditampilkan. */
export const CATEGORY_KIND_LABELS: Record<CategoryKind, string> = {
  expense: "Pengeluaran",
  income: "Pemasukan",
  both: "Keduanya",
};

/**
 * Kategori yang bisa dipilih untuk transaksi pengeluaran atau pemasukan.
 * Emas dan Transfer punya alurnya sendiri, jadi tidak ditawarkan.
 */
export function categoriesFor(type: "expense" | "income", custom?: CustomCategory[]): Category[] {
  return allCategories(custom).filter(
    (c) => c.key !== "Emas" && c.key !== "Transfer" && (c.kind === type || c.kind === "both")
  );
}

export function categoryByKey(key?: string, custom?: CustomCategory[]): Category {
  return allCategories(custom).find((c) => c.key === key) ?? CATEGORIES[CATEGORIES.length - 1];
}

/** Nama kategori untuk ditampilkan ke user — key kategori kustom bukan nama aslinya. */
export function categoryLabel(key?: string, custom?: CustomCategory[]): string {
  return categoryByKey(key, custom).label;
}

/** Tebak kategori dari deskripsi transaksi hasil impor PDF. */
export function guessCategory(description: string): string {
  const d = description.toUpperCase();
  const rules: Array<[RegExp, string]> = [
    [/PAYROLL|GAJI|SALARY/, "Gaji"],
    [/KOPI|COFFEE|RESTO|WARTEG|FOOD|MCD|KFC|BAKSO|GEPREK|MAKAN|GORENGAN|JAJAN/, "Makanan"],
    [/GOJEK|GRAB|GORIDE|MRT|TRANSJAKARTA|KAI|PARKIR|BENSIN|PERTAMINA|SHELL/, "Transportasi"],
    [/ALFAMART|ALFAMIDI|MIDI_|INDOMARET|MINI ?MARKET|TOKOPEDIA|SHOPEE|LAZADA|BLIBLI|SUPERMARKET|E-COMMERCE/, "Belanja"],
    [/PLN|PRABAYAR|LISTRIK|PDAM|BPJS|TELKOM|INDIHOME|INTERNET|TAGIHAN|PULSA|BYU/, "Tagihan"],
    [/NETFLIX|SPOTIFY|DISNEY|VIDIO|CINEMA|CGV|XXI|GAME|STEAM/, "Hiburan"],
    [/TRSF|TRANSFER|BI ?-?FAST|KLIRING|SKN|POCKET MONEY|BETWEEN POCKETS|RDN|CELENGAN|PENGISIAN SAKU/, "Transfer"],
  ];
  for (const [re, cat] of rules) {
    if (re.test(d)) return cat;
  }
  return "Lainnya";
}
