import type { EngineSettings } from "./audio/engine";
import { getVoice } from "./audio/voices";
import { DEFAULT_INSTRUMENT_ID, getInstrument } from "./instruments/registry";

export type PlayerSettings = Omit<EngineSettings, "mp3Offset"> & {
  masterVolume: number;
  zoom: number;
  transpose: number;
  alternatives: string[];
  instrumentId: string;
  /** mp3 start offset in seconds, per song key. */
  mp3Offsets: Record<string, number>;
  lastAbc: string | null;
};

export const SETTINGS_KEY = "gaitaHero.v2";
const V1_KEY = "gaitaHero.v1";

export const DEFAULT_SETTINGS: PlayerSettings = {
  speed: 1,
  bpm: 100,
  metronome: true,
  countIn: true,
  voice: true,
  voiceId: "synth-reed",
  drone: false,
  tuning: 2,
  loop: { on: false, from: 1, to: 2 },
  volumes: { mp3: 0.9, voice: 0.55, metronome: 0.6 },
  masterVolume: 1,
  zoom: 1,
  transpose: 0,
  alternatives: [],
  instrumentId: DEFAULT_INSTRUMENT_ID,
  mp3Offsets: {},
  lastAbc: null,
};

type Obj = Record<string, unknown>;

const isObj = (v: unknown): v is Obj => typeof v === "object" && v !== null && !Array.isArray(v);
const num = (v: unknown, fallback: number): number => (typeof v === "number" && Number.isFinite(v) ? v : fallback);
/** Reads a number and clamps it to the range that its UI control allows. */
const ranged = (v: unknown, fallback: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, num(v, fallback)));
const knownInstrument = (id: string): string => {
  try {
    return getInstrument(id).id;
  } catch {
    return DEFAULT_INSTRUMENT_ID;
  }
};
const bool = (v: unknown, fallback: boolean): boolean => (typeof v === "boolean" ? v : fallback);
const str = (v: unknown, fallback: string): string => (typeof v === "string" ? v : fallback);

const offsets = (v: unknown): Record<string, number> => {
  if (!isObj(v)) return {};
  const out: Record<string, number> = {};
  for (const [k, x] of Object.entries(v)) if (typeof x === "number" && Number.isFinite(x)) out[k] = x;
  return out;
};

const fromV2 = (v: Obj): PlayerSettings => {
  const d = DEFAULT_SETTINGS;
  const loop = isObj(v.loop) ? v.loop : {};
  const vol = isObj(v.volumes) ? v.volumes : {};
  return {
    speed: ranged(v.speed, d.speed, 0.1, 1.5),
    bpm: ranged(v.bpm, d.bpm, 20, 300),
    metronome: bool(v.metronome, d.metronome),
    countIn: bool(v.countIn, d.countIn),
    voice: bool(v.voice, d.voice),
    voiceId: getVoice(str(v.voiceId, d.voiceId)).id,
    drone: bool(v.drone, d.drone),
    tuning: num(v.tuning, d.tuning),
    loop: {
      on: bool(loop.on, d.loop.on),
      from: Math.trunc(ranged(loop.from, d.loop.from, 1, 9999)),
      to: Math.trunc(ranged(loop.to, d.loop.to, 1, 9999)),
    },
    volumes: {
      mp3: ranged(vol.mp3, d.volumes.mp3, 0, 1),
      voice: ranged(vol.voice, d.volumes.voice, 0, 1),
      metronome: ranged(vol.metronome, d.volumes.metronome, 0, 1),
    },
    masterVolume: ranged(v.masterVolume, d.masterVolume, 0, 1),
    zoom: ranged(v.zoom, d.zoom, 0.5, 2),
    transpose: Math.trunc(ranged(v.transpose, d.transpose, -24, 24)),
    alternatives: Array.isArray(v.alternatives) ? v.alternatives.filter((x): x is string => typeof x === "string") : [],
    instrumentId: knownInstrument(str(v.instrumentId, d.instrumentId)),
    mp3Offsets: offsets(v.mp3Offsets),
    lastAbc: typeof v.lastAbc === "string" ? v.lastAbc : null,
  };
};

const fromV1 = (v: Obj): PlayerSettings => {
  const st = isObj(v.st) ? v.st : {};
  return fromV2({
    speed: st.speed,
    bpm: st.bpm,
    metronome: st.metro,
    countIn: st.ci,
    voice: st.voice,
    drone: st.drone,
    tuning: st.tune,
    loop: { on: st.loop, from: st.lf, to: st.lt },
    volumes: { mp3: st.vMp3, voice: st.vVoice, metronome: st.vMetro },
    zoom: st.zoom,
    transpose: st.tr,
    alternatives: st.falt === true ? ["fa2"] : [],
    mp3Offsets: typeof st.off === "number" ? { scratch: st.off } : {},
    lastAbc: v.abc,
  });
};

const readJson = (storage: Pick<Storage, "getItem">, key: string): Obj | null => {
  try {
    const raw = storage.getItem(key);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    return isObj(parsed) ? parsed : null;
  } catch {
    return null;
  }
};

/** Returns the browser storage, or null when the browser blocks it (for example, blocked site data). */
export const browserStorage = (win: { readonly localStorage: Storage }): Storage | null => {
  try {
    return win.localStorage;
  } catch {
    return null;
  }
};

/** Loads player settings. It never throws; bad or missing data gives the defaults. */
export const loadSettings = (storage: Pick<Storage, "getItem"> | null): PlayerSettings => {
  if (!storage) return DEFAULT_SETTINGS;
  const v2 = readJson(storage, SETTINGS_KEY);
  if (v2) return fromV2(v2);
  const v1 = readJson(storage, V1_KEY);
  return v1 ? fromV1(v1) : DEFAULT_SETTINGS;
};

/** Saves player settings. A full or blocked storage is ignored. */
export const saveSettings = (storage: Pick<Storage, "setItem"> | null, s: PlayerSettings): void => {
  try {
    storage?.setItem(SETTINGS_KEY, JSON.stringify(s));
  } catch {
    // Private mode or a full quota: settings stay in memory only.
  }
};
