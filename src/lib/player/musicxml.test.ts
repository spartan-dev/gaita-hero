// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { parseMusicXml } from "./musicxml";
import { parseScoreText } from "./parse";
import type { ScoreItem } from "./score";

const fixture = readFileSync(join(import.meta.dirname, "fixtures/scale.musicxml"), "utf8");
const notes = (items: ScoreItem[]) =>
  items.filter((i): i is Extract<ScoreItem, { type: "n" }> => i.type === "n");

describe("parseMusicXml", () => {
  it("reads pitches, tempo and meter", () => {
    const score = parseMusicXml(fixture);
    expect(notes(score.items).map((n) => n.midi)).toEqual([67, 69, 71, 72]);
    expect([score.bpm, score.num, score.den, score.unit]).toEqual([90, 4, 4, 0.25]);
    expect(score.title).toBe("Escala de prueba");
  });

  it("merges a tie across bars", () => {
    expect(notes(parseMusicXml(fixture).items).at(-1)?.dur).toBe(0.5);
  });

  it("skips chords, grace notes and voice 2", () => {
    expect(notes(parseMusicXml(fixture).items)).toHaveLength(4);
  });

  it("emits rs and re for repeats", () => {
    const types = parseMusicXml(fixture).items.map((i) => i.type);
    expect(types.indexOf("rs")).toBe(0);
    expect(types).toContain("re");
  });

  it("throws a readable error for broken XML", () => {
    expect(() => parseMusicXml("<score-partwise><part>")).toThrow("El XML no se pudo leer.");
  });

  it("throws when there is no part", () => {
    expect(() => parseMusicXml("<score-partwise/>")).toThrow("No encontré ninguna parte en el MusicXML.");
  });
});

describe("parseScoreText", () => {
  it("throws when there are no notes", () => {
    expect(() => parseScoreText("X:1\nK:C\nz4")).toThrow("No encontré notas.");
  });

  it("routes XML text to the MusicXML parser", () => {
    expect(parseScoreText(fixture).title).toBe("Escala de prueba");
  });
});

describe("parseScoreText tempo", () => {
  it("uses 100 BPM when the ABC tempo is 0", () => {
    expect(parseScoreText("Q:0\nK:C\nA").bpm).toBe(100);
  });

  it("uses 100 BPM when the MusicXML tempo is not a number", () => {
    expect(parseScoreText(fixture.replace('tempo="90"', 'tempo="abc"')).bpm).toBe(100);
  });

  it("keeps a valid tempo", () => {
    expect(parseScoreText("Q:1/4=140\nK:C\nA").bpm).toBe(140);
  });
});

describe("parseMusicXml gaps and endings", () => {
  const xml = (measure: string): string =>
    `<score-partwise><part id="P1"><measure number="1"><attributes><divisions>1</divisions></attributes>${measure}</measure></part></score-partwise>`;
  const note = (step: string): string =>
    `<note><pitch><step>${step}</step><octave>4</octave></pitch><duration>1</duration><voice>1</voice></note>`;

  it("turns a forward into a rest", () => {
    const items = parseMusicXml(xml(`${note("A")}<forward><duration>2</duration></forward>${note("B")}`)).items;
    expect(items.slice(0, 3)).toEqual([
      { type: "n", midi: 69, dur: 0.25 },
      { type: "r", dur: 0.5 },
      { type: "n", midi: 71, dur: 0.25 },
    ]);
  });

  it("reads an ending with several numbers", () => {
    const items = parseMusicXml(
      xml(`<barline location="left"><ending number="1, 2" type="start"/></barline>${note("A")}`),
    ).items;
    expect(items[0]).toEqual({ type: "end", ns: [1, 2] });
  });
});
