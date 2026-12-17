import { niceScale } from "../chartScale";

describe("niceScale", () => {
  it("rounds the range out to readable steps", () => {
    const s = niceScale([12_300_000, 15_850_000, 17_100_000]);
    expect(s.min).toBeLessThanOrEqual(12_300_000);
    expect(s.max).toBeGreaterThanOrEqual(17_100_000);
    expect(s.ticks).toEqual([12_000_000, 14_000_000, 16_000_000, 18_000_000]);
  });

  it("handles a flat line", () => {
    const s = niceScale([5_000_000, 5_000_000]);
    expect(s.min).toBeLessThan(5_000_000);
    expect(s.max).toBeGreaterThan(5_000_000);
  });

  it("spans negative and positive values", () => {
    const s = niceScale([-1_200_000, 3_400_000]);
    expect(s.min).toBeLessThanOrEqual(-1_200_000);
    expect(s.max).toBeGreaterThanOrEqual(3_400_000);
    expect(s.ticks).toContain(0);
  });

  it("handles all zeros and empty input", () => {
    expect(niceScale([0, 0]).ticks.length).toBeGreaterThan(1);
    expect(niceScale([])).toEqual({ min: 0, max: 1, ticks: [0, 1] });
  });
});
