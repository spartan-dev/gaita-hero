import { describe, expect, it } from "vitest";
import { computeLayout } from "./layout";

const base = { height: 400, zoom: 1, beatLen: 0.25, holeGroups: [1, 3, 4] } as const;

describe("computeLayout", () => {
  it("adds a gap between hole groups", () => {
    const l = computeLayout({ ...base, width: 800 });
    expect(l.laneTop(1) - l.laneTop(0)).toBeCloseTo(l.laneHeight + 8);
    expect(l.laneTop(2) - l.laneTop(1)).toBeCloseTo(l.laneHeight);
    expect(l.laneTop(4) - l.laneTop(3)).toBeCloseTo(l.laneHeight + 8);
  });

  it("shrinks the scale on narrow screens", () => {
    const wide = computeLayout({ ...base, width: 800 });
    const narrow = computeLayout({ ...base, width: 400 });
    expect(narrow.pxPerWhole).toBeCloseTo(wide.pxPerWhole * 0.8);
  });

  it("places the hit line after the labels", () => {
    expect(computeLayout({ ...base, width: 800 }).hitX).toBe(34 + 80);
    expect(computeLayout({ ...base, width: 300 }).hitX).toBe(34 + 48);
  });

  it("works with any number of holes", () => {
    const l = computeLayout({ ...base, width: 800, holeGroups: [2, 5] });
    expect(l.lanes).toBe(7);
    expect(l.bottom).toBeLessThanOrEqual(400);
  });
});
