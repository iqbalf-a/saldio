import type { Transaction } from "../types";
import type { ParsedTransaction } from "./parseCommon";

/**
 * Deteksi transaksi impor yang sudah ada di dompet.
 *
 * Aturannya sengaja ketat supaya tidak ada transaksi sah yang tersembunyi:
 * - Harus sama persis tanggal, nominal (sampai sen), dan arah (masuk/keluar).
 *   Nominal sama di tanggal berbeda TIDAK pernah dianggap duplikat.
 * - Satu transaksi tersimpan hanya bisa "menutup" satu baris PDF. Jadi dua
 *   parkir Rp5.000 di hari yang sama tetap dua transaksi kalau baru satu yang
 *   tersimpan.
 * - Baris yang kembar di dalam satu PDF tidak dianggap duplikat — mutasi
 *   bank adalah sumber kebenaran, baris kembar berarti memang dua transaksi.
 */

export type DuplicateKind =
  /** Cocok dengan transaksi dari impor PDF sebelumnya. */
  | "imported"
  /** Cocok dengan transaksi yang dicatat manual (deskripsi bisa beda). */
  | "manual";

export interface DuplicateMatch {
  kind: DuplicateKind;
  existing: Transaction;
}

/** "TRSF E-BANKING DB 2508/FTFVA" → "trsf e banking db 2508 ftfva" */
export function normalizeDescription(s: string | undefined): string {
  return (s ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function keyOf(date: string, amount: number, direction: "in" | "out"): string {
  // Bandingkan dalam sen agar 53200 dan 53200.00 sama, tanpa galat floating point.
  return `${date}|${Math.round(amount * 100)}|${direction}`;
}

/**
 * Untuk tiap baris hasil parse (urutan sama dengan `parsed`), kembalikan
 * transaksi tersimpan yang cocok, atau null bila baris itu baru.
 */
export function findDuplicates(
  parsed: ParsedTransaction[],
  existing: Transaction[],
  walletId: string
): (DuplicateMatch | null)[] {
  const pool = new Map<string, Transaction[]>();
  for (const t of existing) {
    if (t.walletId !== walletId) continue;
    if (t.type !== "income" && t.type !== "expense") continue;
    if (t.amount === undefined) continue;
    const k = keyOf(t.date, t.amount, t.type === "income" ? "in" : "out");
    const list = pool.get(k) ?? [];
    list.push(t);
    pool.set(k, list);
  }

  const result: (DuplicateMatch | null)[] = parsed.map(() => null);
  const take = (k: string, pick: (t: Transaction) => boolean): Transaction | null => {
    const list = pool.get(k);
    if (!list) return null;
    const i = list.findIndex(pick);
    if (i < 0) return null;
    return list.splice(i, 1)[0];
  };

  // Tiga putaran, dari yang paling meyakinkan. Putaran terpisah (bukan satu
  // loop) supaya baris awal tidak "mencuri" pasangan terbaik milik baris lain.
  const passes: { kind: DuplicateKind; pick: (p: ParsedTransaction) => (t: Transaction) => boolean }[] = [
    // 1. Impor sebelumnya dengan deskripsi sama
    {
      kind: "imported",
      pick: (p) => (t) =>
        t.source !== "manual" && normalizeDescription(t.note) === normalizeDescription(p.description),
    },
    // 2. Impor sebelumnya yang catatannya sudah diedit user
    { kind: "imported", pick: () => (t) => t.source !== "manual" },
    // 3. Dicatat manual di hari yang sama dengan nominal yang sama
    { kind: "manual", pick: () => (t) => t.source === "manual" },
  ];

  for (const pass of passes) {
    parsed.forEach((p, i) => {
      if (result[i]) return;
      const match = take(keyOf(p.date, p.amount, p.direction), pass.pick(p));
      if (match) result[i] = { kind: pass.kind, existing: match };
    });
  }
  return result;
}
