import { describe, expect, it } from "vitest";
import { keyAccidentals, parseAbc } from "./abc";
import { DEMOS } from "./demos";
import type { ScoreItem } from "./score";

const notes = (items: ScoreItem[]) =>
  items.filter((i): i is Extract<ScoreItem, { type: "n" }> => i.type === "n");

describe("keyAccidentals", () => {
  it("reads key signatures with modes", () => {
    expect(keyAccidentals("Amin")).toEqual({});
    expect(keyAccidentals("Gmix")).toEqual({});
    expect(keyAccidentals("G")).toEqual({ F: 1 });
    expect(keyAccidentals("D")).toEqual({ F: 1, C: 1 });
    expect(keyAccidentals("Hp")).toEqual({ F: 1, C: 1 });
  });
});

describe("parseAbc", () => {
  it("uses defaults when K, L and Q are missing", () => {
    // Given a bare melody, When parsed, Then the default unit, tempo and title apply
    const score = parseAbc("C D E F");
    const ns = notes(score.items);
    expect(ns).toHaveLength(4);
    expect(ns.every((n) => n.dur === 1 / 8)).toBe(true);
    expect(score.bpm).toBe(100);
    expect(score.unit).toBe(0.25);
    expect(score.title).toBe("Sin título");
  });

  it("merges tied notes", () => {
    expect(notes(parseAbc("L:1/4\nK:C\nc2-c").items)).toEqual([{ type: "n", midi: 72, dur: 0.75 }]);
  });

  it("applies broken rhythm", () => {
    expect(notes(parseAbc("L:1/8\nK:C\nA>B").items).map((n) => n.dur)).toEqual([0.1875, 0.0625]);
  });

  it("applies triplets", () => {
    const ns = notes(parseAbc("L:1/8\nK:C\n(3ABc").items);
    expect(ns).toHaveLength(3);
    for (const n of ns) expect(n.dur).toBeCloseTo(1 / 12);
  });

  it("keeps a bar accidental until the bar line", () => {
    expect(notes(parseAbc("K:C\n^F F | F").items).map((n) => n.midi)).toEqual([66, 66, 65]);
  });

  it("emits repeat and ending markers", () => {
    const markers = parseAbc("|: A :|1 B :|2 c |]")
      .items.filter((i) => i.type === "rs" || i.type === "re" || i.type === "end");
    expect(markers).toEqual([
      { type: "rs" },
      { type: "re" },
      { type: "end", ns: [1] },
      { type: "re" },
      { type: "end", ns: [2] },
    ]);
  });

  it("parses every demo", () => {
    for (const demo of DEMOS) {
      const score = parseAbc(demo.abc);
      expect(notes(score.items).length).toBeGreaterThan(0);
      expect(score.title).not.toBe("Sin título");
    }
    const skudrinka = parseAbc(DEMOS[0].abc);
    expect([skudrinka.num, skudrinka.den, skudrinka.bpm]).toEqual([4, 4, 100]);
  });
});

describe("parseAbc edge cases", () => {
  it("reads only the first tune of a collection", () => {
    const score = parseAbc("X:1\nT:Uno\nK:C\nA\nX:2\nT:Dos\nK:C\nB c");
    expect(score.title).toBe("Uno");
    expect(notes(score.items).map((n) => n.midi)).toEqual([69]);
  });

  it("skips +decoration+ marks", () => {
    expect(notes(parseAbc("K:C\nG2 +fermata+ A2").items).map((n) => n.midi)).toEqual([67, 69]);
  });

  it("reads ending lists and ranges", () => {
    const ends = parseAbc("|: A |1,3 B :|2-4 c |]").items.filter((i) => i.type === "end");
    expect(ends).toEqual([
      { type: "end", ns: [1, 3] },
      { type: "end", ns: [2, 3, 4] },
    ]);
  });
});
