import { describe, expect, it } from "vitest";
import { DEFAULT_SETTINGS, loadSettings, saveSettings, SETTINGS_KEY } from "./settings";

const store = (data: Record<string, string>) => ({
  getItem: (k: string): string | null => data[k] ?? null,
});

describe("loadSettings", () => {
  it("returns defaults when storage is empty", () => {
    expect(loadSettings(store({}))).toEqual(DEFAULT_SETTINGS);
  });

  it("returns defaults when storage is missing", () => {
    expect(loadSettings(null)).toEqual(DEFAULT_SETTINGS);
  });

  it("returns defaults when the stored JSON is corrupt", () => {
    expect(loadSettings(store({ [SETTINGS_KEY]: "{not json" }))).toEqual(DEFAULT_SETTINGS);
  });

  it("imports v1 settings when v2 is missing", () => {
    // Given artifact settings, When loaded, Then they map to the new shape
    const v1 = { st: { speed: 0.5, falt: true, tr: -2, off: 1.2 }, abc: "X:1" };
    const s = loadSettings(store({ "gaitaHero.v1": JSON.stringify(v1) }));
    expect(s.speed).toBe(0.5);
    expect(s.alternatives).toEqual(["fa2"]);
    expect(s.transpose).toBe(-2);
    expect(s.mp3Offsets.scratch).toBe(1.2);
    expect(s.lastAbc).toBe("X:1");
  });

  it("ignores unknown and wrongly typed fields", () => {
    const s = loadSettings(store({ [SETTINGS_KEY]: JSON.stringify({ speed: "fast", hack: 1 }) }));
    expect(s.speed).toBe(1);
    expect(s).not.toHaveProperty("hack");
  });

  it("reads a valid v2 value", () => {
    const saved = { ...DEFAULT_SETTINGS, speed: 0.25, loop: { on: true, from: 2, to: 3 } };
    expect(loadSettings(store({ [SETTINGS_KEY]: JSON.stringify(saved) }))).toEqual(saved);
  });
});

describe("saveSettings", () => {
  it("does not throw when setItem throws", () => {
    const broken = {
      setItem: () => {
        throw new Error("quota");
      },
    };
    expect(() => saveSettings(broken, DEFAULT_SETTINGS)).not.toThrow();
  });
});

describe("loadSettings ranges", () => {
  const load = (v: Record<string, unknown>) =>
    loadSettings(store({ [SETTINGS_KEY]: JSON.stringify({ ...DEFAULT_SETTINGS, ...v }) }));

  it("falls back to the default instrument for an unknown id", () => {
    expect(load({ instrumentId: "x" }).instrumentId).toBe("dudelsack-ag");
  });

  it("clamps zoom, speed and bpm to the control ranges", () => {
    const s = load({ zoom: 0, speed: 0, bpm: 0 });
    expect([s.zoom, s.speed, s.bpm]).toEqual([0.5, 0.1, 20]);
    const t = load({ zoom: 9, speed: 9, bpm: 999 });
    expect([t.zoom, t.speed, t.bpm]).toEqual([2, 1.5, 300]);
  });

  it("preserves the mix and defaults to full output for previous settings", () => {
    // Given
    const volumes = { voice: 0.4, metronome: 0.7, mp3: 0.5 };
    // When
    const muted = load({ volumes, masterVolume: 0 });
    // Then
    expect(muted.volumes).toEqual(volumes);
    expect(muted.masterVolume).toBe(0);
    expect(load({ volumes }).masterVolume).toBe(1);
    expect(load({ masterVolume: 2 }).masterVolume).toBe(1);
  });

  it("clamps volumes to 0..1", () => {
    expect(load({ volumes: { mp3: 1.5, voice: -1, metronome: 0.5 } }).volumes).toEqual({ mp3: 1, voice: 0, metronome: 0.5 });
  });

  it("clamps the transpose and the loop measures", () => {
    const s = load({ transpose: 99, loop: { on: true, from: -3, to: 0 } });
    expect(s.transpose).toBe(24);
    expect(s.loop).toEqual({ on: true, from: 1, to: 1 });
  });
});
