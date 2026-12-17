import { toISODate } from "./format";
import type { AppData, RecurringTransaction, Transaction } from "./types";

/** Majukan due date sesuai frekuensi, handle month-end drift. */
export function advanceDue(current: string, freq: RecurringTransaction["frequency"]): string {
  const [y, m, d] = current.split("-").map(Number);
  if (freq === "weekly") {
    return toISODate(new Date(y, m - 1, d + 7));
  } else if (freq === "monthly") {
    // Clamp ke hari terakhir bulan tujuan (Jan 31 → Feb 28; setelah ter-clamp,
    // hari jangkar tidak dikembalikan — jadwal lanjut di tanggal 28).
    const targetDay = Math.min(d, new Date(y, m + 1, 0).getDate());
    return toISODate(new Date(y, m, targetDay));
  } else {
    return toISODate(new Date(y + 1, m - 1, d));
  }
}

export function recurringExpense(r: RecurringTransaction, date: string, id: string): Transaction {
  return {
    id,
    walletId: r.walletId,
    date,
    type: "expense",
    amount: r.amount,
    category: r.category,
    note: r.title,
    source: "manual",
  };
}

export function upcomingBills(data: AppData, today: string) {
  return (data.recurringTransactions ?? [])
    .filter((r) => r.active && data.wallets.some((w) => w.id === r.walletId))
    .map((bill) => ({
      bill,
      // Dua tanggal kalender ISO tanpa jam, jadi tidak dipengaruhi perubahan zona waktu.
      days: (Date.parse(bill.nextDue) - Date.parse(today)) / 86400000,
    }))
    .filter(({ days }) => days >= 0 && days <= 3)
    .sort((a, b) => a.days - b.days);
}

/** Cocokkan juga tanggalnya agar ketukan ganda tidak mencatat periode berikutnya. */
export function recordBill(data: AppData, bill: RecurringTransaction, date: string, id: string): AppData {
  const current = data.recurringTransactions?.find((r) => r.id === bill.id);
  if (!current?.active || current.nextDue !== bill.nextDue) return data;
  if (!data.wallets.some((w) => w.id === current.walletId)) return data;
  return {
    ...data,
    transactions: [...data.transactions, recurringExpense(current, date, id)],
    recurringTransactions: data.recurringTransactions?.map((r) =>
      r === current ? { ...r, nextDue: advanceDue(r.nextDue, r.frequency) } : r
    ),
  };
}

export function undoBill(data: AppData, bill: RecurringTransaction, id: string): AppData {
  if (!data.transactions.some((t) => t.id === id)) return data;
  const advanced = advanceDue(bill.nextDue, bill.frequency);
  return {
    ...data,
    transactions: data.transactions.filter((t) => t.id !== id),
    recurringTransactions: data.recurringTransactions?.map((r) =>
      r.id === bill.id && r.nextDue === advanced ? { ...r, nextDue: bill.nextDue } : r
    ),
  };
}
