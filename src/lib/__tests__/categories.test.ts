import { categoriesFor } from "../categories";
import type { CustomCategory } from "../types";

const custom = (key: string, kind?: CustomCategory["kind"]): CustomCategory => ({
  key,
  label: key,
  icon: "apps",
  color: "#5C616B",
  background: "#EDF1F7",
  kind,
});

describe("categoriesFor", () => {
  it("memisahkan kategori pengeluaran dan pemasukan bawaan", () => {
    const expense = categoriesFor("expense").map((c) => c.key);
    const income = categoriesFor("income").map((c) => c.key);
    expect(expense).toContain("Makanan");
    expect(expense).not.toContain("Gaji");
    expect(income).toContain("Gaji");
    expect(income).not.toContain("Makanan");
    // "Lainnya" boleh untuk keduanya
    expect(expense).toContain("Lainnya");
    expect(income).toContain("Lainnya");
  });

  it("tidak menawarkan Emas dan Transfer", () => {
    for (const type of ["expense", "income"] as const) {
      const keys = categoriesFor(type).map((c) => c.key);
      expect(keys).not.toContain("Emas");
      expect(keys).not.toContain("Transfer");
    }
  });

  it("kategori kustom lama tanpa jenis muncul di keduanya", () => {
    const list = [custom("kopi", "expense"), custom("bonus", "income"), custom("lama")];
    expect(categoriesFor("expense", list).map((c) => c.key)).toEqual(expect.arrayContaining(["kopi", "lama"]));
    expect(categoriesFor("expense", list).map((c) => c.key)).not.toContain("bonus");
    expect(categoriesFor("income", list).map((c) => c.key)).toEqual(expect.arrayContaining(["bonus", "lama"]));
    expect(categoriesFor("income", list).map((c) => c.key)).not.toContain("kopi");
  });
});
