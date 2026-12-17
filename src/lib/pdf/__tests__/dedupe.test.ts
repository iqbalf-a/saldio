import { findDuplicates, normalizeDescription } from "../dedupe";
import type { ParsedTransaction } from "../parseCommon";
import type { Transaction } from "../../types";

const W = "w1";

function row(date: string, amount: number, description = "QRIS Payment", direction: "in" | "out" = "out"): ParsedTransaction {
  return { date, amount, description, direction, category: "Lainnya" };
}

let n = 0;
function tx(date: string, amount: number, extra: Partial<Transaction> = {}): Transaction {
  return {
    id: `t${++n}`,
    walletId: W,
    date,
    type: "expense",
    amount,
    note: "QRIS Payment",
    source: "import_pdf_bank_jago",
    ...extra,
  };
}

describe("normalizeDescription", () => {
  it("ignores case, punctuation and spacing", () => {
    expect(normalizeDescription("TRSF E-BANKING  DB 2508/FTFVA")).toBe("trsf e banking db 2508 ftfva");
    expect(normalizeDescription(undefined)).toBe("");
  });
});

describe("findDuplicates", () => {
  it("does not flag the same amount on a different date", () => {
    const result = findDuplicates([row("2026-07-11", 25000)], [tx("2026-07-10", 25000)], W);
    expect(result).toEqual([null]);
  });

  it("flags an exact re-import of the same row", () => {
    const existing = tx("2026-07-10", 25000);
    const [m] = findDuplicates([row("2026-07-10", 25000)], [existing], W);
    expect(m).toEqual({ kind: "imported", existing });
  });

  it("requires the same direction", () => {
    const result = findDuplicates([row("2026-07-10", 25000, "QRIS Payment", "in")], [tx("2026-07-10", 25000)], W);
    expect(result).toEqual([null]);
  });

  it("compares amounts to the cent", () => {
    expect(findDuplicates([row("2026-07-10", 25000.5)], [tx("2026-07-10", 25000)], W)).toEqual([null]);
    expect(findDuplicates([row("2026-07-10", 25000.0)], [tx("2026-07-10", 25000)], W)[0]).not.toBeNull();
  });

  it("ignores other wallets and gold transactions", () => {
    const result = findDuplicates(
      [row("2026-07-10", 25000)],
      [tx("2026-07-10", 25000, { walletId: "other" }), tx("2026-07-10", 25000, { type: "buy_gold" })],
      W
    );
    expect(result).toEqual([null]);
  });

  it("keeps identical rows within one statement as separate transactions", () => {
    const result = findDuplicates([row("2026-07-10", 5000, "Parkir"), row("2026-07-10", 5000, "Parkir")], [], W);
    expect(result).toEqual([null, null]);
  });

  it("lets one stored transaction cover only one row", () => {
    const existing = tx("2026-07-10", 5000, { note: "Parkir" });
    const result = findDuplicates([row("2026-07-10", 5000, "Parkir"), row("2026-07-10", 5000, "Parkir")], [existing], W);
    expect(result.filter(Boolean)).toHaveLength(1);
    expect(result[1]).toBeNull();
  });

  it("prefers the stored row with the same description", () => {
    const a = tx("2026-07-10", 10000, { note: "Kopi Kenangan" });
    const b = tx("2026-07-10", 10000, { note: "Indomaret" });
    const result = findDuplicates(
      [row("2026-07-10", 10000, "INDOMARET"), row("2026-07-10", 10000, "Kopi kenangan")],
      [a, b],
      W
    );
    expect(result.map((m) => m?.existing.id)).toEqual([b.id, a.id]);
  });

  it("still matches an imported row whose note was edited afterwards", () => {
    const existing = tx("2026-07-10", 75000, { note: "Belanja bulanan" });
    const [m] = findDuplicates([row("2026-07-10", 75000, "TRSF E-BANKING DB TOKOPEDIA")], [existing], W);
    expect(m?.kind).toBe("imported");
  });

  it("reports a same-day manual entry separately", () => {
    const manual = tx("2026-07-10", 25000, { source: "manual", note: "Makan siang" });
    const [m] = findDuplicates([row("2026-07-10", 25000)], [manual], W);
    expect(m).toEqual({ kind: "manual", existing: manual });
  });

  it("matches imported before manual for the same key", () => {
    const manual = tx("2026-07-10", 25000, { source: "manual", note: "Makan" });
    const imported = tx("2026-07-10", 25000, { note: "Something else" });
    const result = findDuplicates([row("2026-07-10", 25000), row("2026-07-10", 25000)], [manual, imported], W);
    expect(result.map((m) => m?.kind)).toEqual(["imported", "manual"]);
  });

  it("imports only the new part of an overlapping statement", () => {
    const stored = [tx("2026-07-01", 3000), tx("2026-07-02", 3000)];
    const parsed = [row("2026-07-01", 3000), row("2026-07-02", 3000), row("2026-07-03", 3000), row("2026-07-04", 3000)];
    const result = findDuplicates(parsed, stored, W);
    expect(result.map((m) => (m ? "dup" : "new"))).toEqual(["dup", "dup", "new", "new"]);
  });
});

describe("reported case: Rp3.500 on the 1st and the 5th", () => {
  const parsed = [row("2026-07-01", 3500, "QRIS Kopi"), row("2026-07-05", 3500, "QRIS Kopi")];

  it("treats both as new on first import", () => {
    expect(findDuplicates(parsed, [], W)).toEqual([null, null]);
  });

  it("only flags the one already imported", () => {
    const stored = [tx("2026-07-01", 3500, { note: "QRIS Kopi" })];
    expect(findDuplicates(parsed, stored, W).map((m) => (m ? "dup" : "new"))).toEqual(["dup", "new"]);
  });

  it("flags both when re-importing the same statement", () => {
    const stored = [tx("2026-07-01", 3500, { note: "QRIS Kopi" }), tx("2026-07-05", 3500, { note: "QRIS Kopi" })];
    expect(findDuplicates(parsed, stored, W).every(Boolean)).toBe(true);
  });
});
