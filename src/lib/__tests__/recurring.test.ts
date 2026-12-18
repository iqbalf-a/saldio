import { advanceDue, recordBill, undoBill, upcomingBills } from "../recurring";
import { EMPTY_DATA, type AppData, type RecurringTransaction } from "../types";

const bill: RecurringTransaction = {
  id: "subscription", title: "Netflix", category: "Hiburan", amount: 110000, walletId: "cash",
  nextDue: "2026-01-31", frequency: "monthly", active: true, createdAt: "2025-01-01",
};
const data: AppData = {
  ...EMPTY_DATA,
  wallets: [{ id: "cash", type: "cash", name: "Tunai", template: "custom", supportsPdfImport: false, createdAt: "" }],
  recurringTransactions: [bill],
};

it("menampilkan tagihan aktif dari hari ini sampai tiga hari lagi, paling dekat dulu", () => {
  const today = "2026-01-29";
  const bills = [bill, { ...bill, active: false }, { ...bill, walletId: "deleted" },
    { ...bill, nextDue: today }, { ...bill, nextDue: "2026-02-01" }, { ...bill, nextDue: "2026-02-02" }];
  expect(upcomingBills({ ...data, recurringTransactions: bills }, today).map((item) => item.days)).toEqual([0, 2, 3]);
});

it("mencatat hari pembayaran sekali dan memajukan jadwal dari tanggal jatuh tempo", () => {
  const paid = recordBill(data, bill, "2026-01-29", "tx");
  expect(paid.transactions).toEqual([{
    id: "tx", date: "2026-01-29", type: "expense", walletId: "cash", category: "Hiburan",
    amount: 110000, note: "Netflix", source: "manual",
  }]);
  expect(paid.recurringTransactions?.[0].nextDue).toBe("2026-02-28");
  expect(recordBill(paid, bill, "2026-01-29", "duplicate")).toBe(paid);
  expect(undoBill(paid, bill, "tx")).toEqual(data);
});

it("mempertahankan perubahan jadwal yang dilakukan setelah pembayaran", () => {
  const paid = recordBill(data, bill, "2026-01-29", "tx");
  const updated = { ...paid, recurringTransactions: [{ ...bill, nextDue: "2026-03-10" }] };
  expect(undoBill(updated, bill, "tx").recurringTransactions).toEqual(updated.recurringTransactions);
});

it("memajukan jadwal mingguan dan tahunan melintasi batas tahun", () => {
  expect(advanceDue("2026-12-30", "weekly")).toBe("2027-01-06");
  expect(advanceDue("2026-12-30", "yearly")).toBe("2027-12-30");
});
