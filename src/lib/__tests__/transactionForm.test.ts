import { formatAmountInput, parseAmountInput, suggestNotes } from "../transactionForm";
import type { Transaction } from "../types";

const categories = new Set(["Makanan", "Belanja", "custom_kopi"]);
const expense: Transaction = {
  id: "t1", walletId: "cash", type: "expense", date: "2026-08-01",
  note: "Kopi susu", category: "Makanan", source: "manual",
};

describe("suggestNotes", () => {
  it("mencocokkan bagian catatan tanpa membedakan kapital dan memakai kategori terbaru", () => {
    const latest = { ...expense, date: "2026-08-02", note: " Kopi SUSU ", category: "custom_kopi" };
    expect(suggestNotes([latest, expense], " SuS ", "expense", categories))
      .toEqual([{ note: "Kopi SUSU", category: "custom_kopi" }]);
  });

  it("menggunakan Lainnya untuk transaksi uang lama tanpa kategori", () => {
    expect(suggestNotes([{ ...expense, category: undefined }], "kopi", "expense", categories))
      .toEqual([{ note: "Kopi susu", category: "Lainnya" }]);
  });

  it("mengabaikan pencarian kosong, kategori yang hilang, dan jenis transaksi lain", () => {
    expect(suggestNotes([expense], " ", "expense", categories)).toEqual([]);
    expect(suggestNotes([expense, { ...expense, note: undefined }], "kop", "income", categories)).toEqual([]);
    expect(suggestNotes([{ ...expense, category: "Transfer" }], "kop", "expense", categories)).toEqual([]);
  });

  it("membatasi hasil ke tiga catatan terbaru dan memilih entri terakhir di tanggal yang sama", () => {
    const history = [1, 4, 2, 3].map((n) => ({ ...expense, date: "2026-08-0" + n, note: "Kopi " + n }));
    const result = suggestNotes([...history, { ...history[1], category: "Belanja" }], "kopi", "expense", categories);
    expect(result.map((s) => s.note)).toEqual(["Kopi 4", "Kopi 3", "Kopi 2"]);
    expect(result[0].category).toBe("Belanja");
  });
});

describe("nominal", () => {
  it("memformat setiap suku dan menghitung rupiah termasuk sen", () => {
    expect(formatAmountInput("25000+12000")).toBe("25.000+12.000");
    expect(parseAmountInput("25.000+12.000")).toBe(37000);
    expect(parseAmountInput("10,1+0,2-0,05")).toBe(10.25);
    expect(parseAmountInput("1.978.190,60")).toBe(1978190.6);
  });

  it.each(["", "12+", "1,,2", "12++1", "1,234", "999999999999999999"])("menolak %s", (value) => {
    expect(parseAmountInput(value)).toBeNull();
  });
});
