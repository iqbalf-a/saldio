import { toISODate, toYearMonth } from "./format";
import type { AppData, Transaction, Wallet } from "./types";

/**
 * Apakah dompet ikut dihitung di Total Aset / komposisi / kalender ringkasan.
 * Default true bila field belum pernah diset (dompet lama sebelum fitur ini ada).
 * Satu-satunya tempat aturan "includeInTotal===false artinya dikecualikan"
 * didefinisikan — semua konsumen (balances, AssetsScreen, HistoryScreen) wajib
 * memanggil ini, bukan menulis ulang `!== false` sendiri.
 */
export function isIncludedInTotal(wallet: Wallet): boolean {
  return wallet.includeInTotal !== false;
}

/** Saldo dompet bank/tunai: saldo awal + pemasukan - pengeluaran. */
export function walletBalance(data: AppData, wallet: Wallet): number {
  if (wallet.type === "gold") return goldValue(data, wallet);
  let balance = wallet.initialBalance ?? 0;
  for (const t of data.transactions) {
    if (t.walletId !== wallet.id) continue;
    if (t.type === "income") balance += t.amount ?? 0;
    else if (t.type === "expense") balance -= t.amount ?? 0;
  }
  return balance;
}

/** Total gram emas dompet: gram awal + beli - jual. Simpan nilai asli tanpa pembulatan. */
export function goldGrams(data: AppData, wallet: Wallet): number {
  let grams = wallet.totalGrams ?? 0;
  for (const t of data.transactions) {
    if (t.walletId !== wallet.id) continue;
    if (t.type === "buy_gold") grams += t.grams ?? 0;
    else if (t.type === "sell_gold") grams -= t.grams ?? 0;
  }
  return grams;
}

export function latestGoldPrice(data: AppData): { pricePerGram: number; date: string } | null {
  if (data.goldPriceLog.length === 0) return null;
  const sorted = [...data.goldPriceLog].sort((a, b) => b.date.localeCompare(a.date));
  return sorted[0];
}

/** Nilai Rupiah dompet emas berdasarkan harga per gram terakhir. Simpan nilai asli. */
export function goldValue(data: AppData, wallet: Wallet): number {
  const price = latestGoldPrice(data);
  if (!price) return 0;
  return goldGrams(data, wallet) * price.pricePerGram;
}

/** Total aset likuid (bank + tunai). */
export function liquidTotal(data: AppData): number {
  return data.wallets
    .filter((w) => w.type !== "gold" && isIncludedInTotal(w))
    .reduce((sum, w) => sum + walletBalance(data, w), 0);
}

/** Total nilai emas seluruh dompet emas. */
export function goldTotal(data: AppData): number {
  return data.wallets
    .filter((w) => w.type === "gold" && isIncludedInTotal(w))
    .reduce((sum, w) => sum + goldValue(data, w), 0);
}

export function totalGoldGrams(data: AppData): number {
  const total = data.wallets
    .filter((w) => w.type === "gold" && isIncludedInTotal(w))
    .reduce((sum, w) => sum + goldGrams(data, w), 0);
  return total;
}

export function netWorth(data: AppData): number {
  return liquidTotal(data) + goldTotal(data);
}

/** Pemasukan & pengeluaran sebuah dompet (untuk header "Pemasukan / Pengeluaran"). */
export function walletInOut(
  data: AppData,
  walletId: string,
  yearMonth?: string
): { inflow: number; outflow: number } {
  let inflow = 0;
  let outflow = 0;
  for (const t of data.transactions) {
    if (t.walletId !== walletId) continue;
    if (yearMonth && !t.date.startsWith(yearMonth)) continue;
    if (t.type === "income") inflow += t.amount ?? 0;
    else if (t.type === "expense") outflow += t.amount ?? 0;
  }
  return { inflow, outflow };
}

export interface DayGroup<T> {
  date: string;
  items: T[];
  /** Net Rupiah hari itu (transfer tidak dihitung sebagai net) */
  subtotal: number;
  /** Net gram hari itu (untuk transaksi emas) */
  gramSubtotal: number;
}

/** Kelompokkan transaksi per hari, terbaru dulu, dengan subtotal harian. */
export function groupByDay(transactions: Transaction[]): DayGroup<Transaction>[] {
  const map = new Map<string, Transaction[]>();
  for (const t of transactions) {
    const list = map.get(t.date) ?? [];
    list.push(t);
    map.set(t.date, list);
  }
  return [...map.entries()]
    .sort((a, b) => b[0].localeCompare(a[0]))
    .map(([date, items]) => {
      let subtotal = 0;
      let gramSubtotal = 0;
      for (const t of items) {
        if (t.type === "income") subtotal += t.amount ?? 0;
        else if (t.type === "expense") subtotal -= t.amount ?? 0;
        else if (t.type === "buy_gold") gramSubtotal += t.grams ?? 0;
        else if (t.type === "sell_gold") gramSubtotal -= t.grams ?? 0;
      }
      return { date, items, subtotal, gramSubtotal };
    });
}

export interface NetWorthPoint {
  yearMonth: string;
  /** Bank + tunai di akhir bulan. */
  liquid: number;
  /** Nilai emas di akhir bulan. */
  gold: number;
  /** liquid + gold */
  value: number;
}

/** Riwayat nilai kekayaan bersih per akhir bulan, n bulan terakhir (termasuk bulan ini). */
export function netWorthTrend(data: AppData, months = 6, now: Date = new Date()): NetWorthPoint[] {
  const result: NetWorthPoint[] = [];
  for (let i = months - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const ym = toYearMonth(toISODate(d));
    const { liquid, gold } = netWorthUpTo(data, ym);
    result.push({ yearMonth: ym, liquid, gold, value: liquid + gold });
  }
  return result;
}

/**
 * Jumlah bulan dari data tertua (transaksi atau dompet) sampai bulan ini,
 * termasuk keduanya — untuk pilihan "Semua" di grafik tren. Minimal 2.
 */
export function monthsOfHistory(data: AppData, now: Date = new Date()): number {
  let earliest = toYearMonth(toISODate(now));
  for (const t of data.transactions) if (t.date && t.date.slice(0, 7) < earliest) earliest = t.date.slice(0, 7);
  for (const w of data.wallets) if (w.createdAt && w.createdAt.slice(0, 7) < earliest) earliest = w.createdAt.slice(0, 7);
  const [y, m] = earliest.split("-").map(Number);
  const months = (now.getFullYear() - y) * 12 + (now.getMonth() + 1 - m) + 1;
  return Math.max(2, months);
}

/** Harga emas terakhir yang tercatat sampai `isoDate`; bila belum ada, harga tercatat paling awal. */
function goldPriceAt(data: AppData, isoDate: string): number {
  let best: { date: string; pricePerGram: number } | null = null;
  let earliest: { date: string; pricePerGram: number } | null = null;
  for (const p of data.goldPriceLog) {
    if (p.date <= isoDate && (!best || p.date > best.date)) best = p;
    if (!earliest || p.date < earliest.date) earliest = p;
  }
  return (best ?? earliest)?.pricePerGram ?? 0;
}

function netWorthUpTo(data: AppData, yearMonth: string): { liquid: number; gold: number } {
  const cutoff = `${yearMonth}-99`;
  let liquid = 0;
  let gold = 0;
  for (const w of data.wallets) {
    if (!isIncludedInTotal(w)) continue;
    if (w.type === "gold") {
      // Gram yang dimiliki di akhir bulan × harga emas yang berlaku saat itu,
      // supaya titik bulan berjalan sama dengan nilai emas di kartu atas.
      let grams = w.totalGrams ?? 0;
      for (const t of data.transactions) {
        if (t.walletId !== w.id || t.date > cutoff) continue;
        if (t.type === "buy_gold") grams += t.grams ?? 0;
        else if (t.type === "sell_gold") grams -= t.grams ?? 0;
      }
      gold += grams * goldPriceAt(data, cutoff);
    } else {
      let balance = w.initialBalance ?? 0;
      for (const t of data.transactions) {
        if (t.walletId !== w.id || t.date > cutoff) continue;
        if (t.type === "income") balance += t.amount ?? 0;
        else if (t.type === "expense") balance -= t.amount ?? 0;
      }
      liquid += balance;
    }
  }
  return { liquid, gold };
}

/**
 * Saldo satu dompet di akhir tiap hari, `days` hari terakhir (titik terakhir =
 * hari ini). Untuk grafik mini di daftar dompet. Dompet emas memakai harga
 * emas yang berlaku pada hari itu.
 */
export function walletBalanceSeries(data: AppData, wallet: Wallet, days = 30, now: Date = new Date()): number[] {
  const txs = data.transactions
    .filter((t) => t.walletId === wallet.id)
    .sort((a, b) => a.date.localeCompare(b.date));
  const isGold = wallet.type === "gold";
  let running = isGold ? wallet.totalGrams ?? 0 : wallet.initialBalance ?? 0;
  let i = 0;
  const out: number[] = [];
  for (let d = days - 1; d >= 0; d--) {
    const day = toISODate(new Date(now.getFullYear(), now.getMonth(), now.getDate() - d));
    while (i < txs.length && txs[i].date <= day) {
      const t = txs[i++];
      if (t.type === "income") running += t.amount ?? 0;
      else if (t.type === "expense") running -= t.amount ?? 0;
      else if (t.type === "buy_gold") running += t.grams ?? 0;
      else if (t.type === "sell_gold") running -= t.grams ?? 0;
    }
    out.push(isGold ? running * goldPriceAt(data, day) : running);
  }
  return out;
}
