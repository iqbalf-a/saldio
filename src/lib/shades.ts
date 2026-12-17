/** Satu warna aksen dengan kepekatan menurun — grafik komposisi tanpa warna-warni. */
const SHADES = [1, 0.72, 0.5, 0.34, 0.2, 0.12];

/** Warna irisan ke-`index` (urut dari terbesar) sebagai rgba dari `hex`. */
export function shadeOf(hex: string, index: number): string {
  const alpha = SHADES[Math.min(Math.max(index, 0), SHADES.length - 1)];
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
}
