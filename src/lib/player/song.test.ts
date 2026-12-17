import { describe, expect, it } from "vitest";
import { parseAbc } from "./abc";
import { DEFAULT_INSTRUMENT_ID, getInstrument } from "./instruments/registry";
import { buildSong, loopRange, outOfRange } from "./song";
import { autoTranspose } from "./transpose";

const dudelsack = getInstrument(DEFAULT_INSTRUMENT_ID);

describe("buildSong", () => {
  it("starts the beat grid after a pickup", () => {
    const song = buildSong(parseAbc("K:C\nL:1/4\nM:4/4\nG | c d e f |"), 0);
    expect(song.origin).toBe(0.25);
  });

  it("uses dotted-quarter beats in 6/8", () => {
    expect(buildSong(parseAbc("M:6/8\nL:1/8\nK:G\nGAB cde|"), 0).beatLen).toBe(0.375);
  });

  it("adds the transpose to the written pitch", () => {
    const song = buildSong(parseAbc("L:1/4\nK:C\nA"), -2);
    expect(song.notes[0]).toMatchObject({ midi: 69, written: 67 });
  });

  it("counts measures", () => {
    expect(buildSong(parseAbc("L:1/4\nM:2/4\nK:C\nA B | c d | e f |"), 0).measureCount).toBe(3);
  });
});

describe("outOfRange", () => {
  it("lists notes out of range", () => {
    const song = buildSong(parseAbc("L:1/4\nK:C\nC G"), 0);
    expect(outOfRange(song, dudelsack, [])).toEqual([60]);
  });
});

describe("autoTranspose", () => {
  it("picks -2 for a score in A-bagpipe concert pitch", () => {
    expect(autoTranspose(parseAbc("K:Amix\nL:1/4\nA B c d"), dudelsack, [])).toBe(-2);
  });

  it("keeps 0 when every note fits", () => {
    expect(autoTranspose(parseAbc("K:G\nL:1/4\nG A B"), dudelsack, [])).toBe(0);
  });
});

describe("loopRange", () => {
  const song = buildSong(parseAbc("L:1/4\nM:2/4\nK:C\nA B | c d | e f |"), 0);

  it("clamps a reversed range to the start bar", () => {
    expect(loopRange(song, 5, 2)).toEqual({ start: 1, end: 1.5 });
  });

  it("clamps a range that starts before bar 1", () => {
    expect(loopRange(song, 0, 1)).toEqual({ start: 0, end: 0.5 });
  });
});
