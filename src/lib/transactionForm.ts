import type { Transaction, TransactionType } from "./types";

export function formatAmountInput(input: string): string {
  return input.replace(/[^\d,+-]/g, "").replace(/\d+/g, (digits, offset, text) =>
    text[offset - 1] === "," ? digits : digits.replace(/\B(?=(\d{3})+(?!\d))/g, ".")
  );
}

/** Hitung dalam sen agar penjumlahan pecahan rupiah tetap tepat. */
export function parseAmountInput(input: string): number | null {
  const expression = input.replace(/\./g, "");
  if (!/^\d+(?:,\d{1,2})?(?:[+-]\d+(?:,\d{1,2})?)*$/.test(expression)) return null;

  let cents = 0;
  for (const term of expression.split(/(?=[+-])/)) {
    const [whole, fraction = ""] = term.split(",");
    cents += Number(whole + fraction.padEnd(2, "0"));
    if (!Number.isSafeInteger(cents)) return null;
  }
  return cents / 100;
}

interface NoteSuggestion {
  note: string;
  category?: string;
}

/** Catatan unik dari jenis transaksi yang sama, paling baru dulu. */
export function suggestNotes(
  transactions: Transaction[],
  query: string,
  type: TransactionType,
  categories: Set<string>
): NoteSuggestion[] {
  const search = query.trim().toLowerCase();
  if (!search) return [];

  const matches = new Map<string, NoteSuggestion & { date: string }>();
  for (const tx of transactions) {
    if (tx.type !== type || (tx.category && !categories.has(tx.category))) continue;
    const note = tx.note?.trim();
    if (!note) continue;
    const key = note.toLowerCase();
    if (!key.includes(search)) continue;
    const previous = matches.get(key);
    if (!previous || tx.date >= previous.date) {
      const category = tx.category || (type === "income" || type === "expense" ? "Lainnya" : undefined);
      matches.set(key, { note, category, date: tx.date });
    }
  }
  return [...matches.values()]
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 3)
    .map(({ note, category }) => ({ note, category }));
}
