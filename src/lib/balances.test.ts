import { liquidTotal, goldTotal, netWorth, walletBalanceSeries } from "./balances";
import type { AppData, Wallet } from "./types";

function wallet(overrides: Partial<Wallet>): Wallet {
  return {
    id: "w1",
    name: "Test",
    template: "custom",
    type: "cash",
    supportsPdfImport: false,
    createdAt: "2026-01-01T00:00:00.000Z",
    initialBalance: 100000,
    ...overrides,
  };
}

test("liquidTotal excludes wallets with includeInTotal false", () => {
  const data: AppData = {
    wallets: [
      wallet({ id: "a", initialBalance: 100000 }),
      wallet({ id: "b", initialBalance: 50000, includeInTotal: false }),
    ],
    transactions: [],
    goldPriceLog: [],
  };
  expect(liquidTotal(data)).toBe(100000);
});

test("liquidTotal includes wallets with includeInTotal undefined (legacy wallets)", () => {
  const data: AppData = {
    wallets: [wallet({ id: "a", initialBalance: 100000 })],
    transactions: [],
    goldPriceLog: [],
  };
  expect(liquidTotal(data)).toBe(100000);
});

test("goldTotal excludes gold wallets with includeInTotal false", () => {
  const data: AppData = {
    wallets: [
      wallet({ id: "g1", type: "gold", totalGrams: 10, includeInTotal: false }),
    ],
    transactions: [],
    goldPriceLog: [{ date: "2026-01-01", pricePerGram: 1000000 }],
  };
  expect(goldTotal(data)).toBe(0);
});

test("netWorth reflects excluded wallets across both liquid and gold", () => {
  const data: AppData = {
    wallets: [
      wallet({ id: "a", initialBalance: 100000 }),
      wallet({ id: "b", initialBalance: 50000, includeInTotal: false }),
    ],
    transactions: [],
    goldPriceLog: [],
  };
  expect(netWorth(data)).toBe(100000);
});

test("walletBalanceSeries returns end-of-day balances ending today", () => {
  const data: AppData = {
    wallets: [wallet({ id: "a", initialBalance: 100000 })],
    transactions: [
      { id: "t1", walletId: "a", type: "expense", amount: 20000, date: "2026-03-09", source: "manual" },
      { id: "t2", walletId: "a", type: "income", amount: 50000, date: "2026-03-10", source: "manual" },
      { id: "t3", walletId: "a", type: "expense", amount: 1000, date: "2026-03-12", source: "manual" },
    ],
    goldPriceLog: [],
  } as AppData;
  const series = walletBalanceSeries(data, data.wallets[0], 3, new Date(2026, 2, 11));
  expect(series).toEqual([80000, 130000, 130000]);
});

test("walletBalanceSeries values gold with the price on each day", () => {
  const data: AppData = {
    wallets: [wallet({ id: "g", type: "gold", totalGrams: 2, initialBalance: undefined })],
    transactions: [{ id: "t1", walletId: "g", type: "buy_gold", grams: 1, date: "2026-03-11", source: "manual" }],
    goldPriceLog: [
      { date: "2026-03-01", pricePerGram: 1000 },
      { date: "2026-03-11", pricePerGram: 1100 },
    ],
  } as AppData;
  expect(walletBalanceSeries(data, data.wallets[0], 2, new Date(2026, 2, 11))).toEqual([2000, 3300]);
});
