import { describe, expect, it } from "vitest";
import { parseAbc } from "./abc";
import { DEFAULT_INSTRUMENT_ID, getInstrument } from "./instruments/registry";
import { panelInfo } from "./panel";
import { buildSong } from "./song";

const inst = getInstrument(DEFAULT_INSTRUMENT_ID);
const song = buildSong(parseAbc("L:1/4\nM:2/4\nK:G\nG A | B C |"), 0);

describe("panelInfo", () => {
  it("shows the next note before the song starts", () => {
    const p = panelInfo({ song, inst, alts: [], pos: -0.1, countInEnd: 0, playing: false });
    expect(p).toMatchObject({ name: "G", nameEs: "Sol", upcoming: true, measure: 1, count: 0 });
    expect(p.fingering).toBe("11111111");
  });

  it("shows the current note, the one after it and the measure", () => {
    const p = panelInfo({ song, inst, alts: [], pos: 0.6, countInEnd: 0, playing: true });
    expect(p).toMatchObject({ name: "B", upcoming: false, next: "luego: C Do", measure: 2 });
  });

  it("marks a note out of range", () => {
    const p = panelInfo({ song, inst, alts: [], pos: 0.8, countInEnd: 0, playing: true });
    expect(p).toMatchObject({ name: "C", nameEs: "fuera de rango", bad: true, fingering: null });
  });

  it("counts the beats left in the count-in", () => {
    const p = panelInfo({ song, inst, alts: [], pos: -0.4, countInEnd: 0, playing: true });
    expect(p.count).toBe(2);
  });

  it("names the Fa fingering in use", () => {
    const fa = buildSong(parseAbc("L:1/4\nK:C\nf"), 0);
    expect(panelInfo({ song: fa, inst, alts: ["fa2"], pos: 0, countInEnd: 0, playing: false }).nameEs).toBe("Fa · Fa 2");
  });
});
