import { groupIntoLines } from "../extract";

describe("groupIntoLines", () => {
  it("keeps one visual row together even across the old 3-unit rounding boundary", () => {
    // y=100.4 and y=101.6 used to land in different buckets (99 vs 102)
    const lines = groupIntoLines([
      { x: 10, y: 101.6, str: "05 Jul 2026" },
      { x: 80, y: 100.4, str: "QRIS Payment" },
      { x: 200, y: 101.6, str: "-3.500" },
      { x: 10, y: 120, str: "01 Jul 2026" },
      { x: 80, y: 120, str: "QRIS Payment" },
      { x: 200, y: 120, str: "-3.500" },
    ]);
    expect(lines).toEqual(["01 Jul 2026 QRIS Payment -3.500", "05 Jul 2026 QRIS Payment -3.500"]);
  });

  it("does not merge rows that are a normal line apart", () => {
    const lines = groupIntoLines([
      { x: 10, y: 100, str: "A" },
      { x: 10, y: 90, str: "B" },
    ]);
    expect(lines).toEqual(["A", "B"]);
  });

  it("skips empty text", () => {
    expect(groupIntoLines([{ x: 0, y: 0, str: "  " }])).toEqual([]);
  });
});
