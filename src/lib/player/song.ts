import { fingeringFor } from "./instruments/registry";
import type { Instrument } from "./instruments/types";
import type { ParsedScore } from "./score";
import { expandRepeats, type TimedNote } from "./timeline";

const EPS = 1e-6;

/** `written` is the pitch the player fingers: the score pitch plus the transpose. */
export type SongNote = TimedNote & { written: number };

export type Song = {
  title: string;
  notes: SongNote[];
  bars: number[];
  total: number;
  num: number;
  den: number;
  barLen: number;
  beatLen: number;
  /** Song time of the first full bar. It is after the pickup when one exists. */
  origin: number;
  unit: number;
  bpm: number;
  measureCount: number;
};

export type LoopRange = { start: number; end: number };

export const buildSong = (score: ParsedScore, transpose: number): Song => {
  const timeline = expandRepeats(score.items);
  const { num, den } = score;
  const barLen = num / den;
  const beatLen = den === 8 && num % 3 === 0 && num > 3 ? 3 / 8 : 1 / den;
  const { bars } = timeline;
  const origin = bars.length > 2 && bars[1] < barLen - EPS ? bars[1] : 0;
  return {
    title: score.title,
    notes: timeline.notes.map((n) => ({ ...n, written: n.midi + transpose })),
    bars,
    total: timeline.total,
    num,
    den,
    barLen,
    beatLen,
    origin,
    unit: score.unit,
    bpm: score.bpm,
    measureCount: bars.length - 1,
  };
};

/** Returns the sorted unique written pitches that the instrument cannot play. */
export const outOfRange = (song: Song, inst: Instrument, alts: readonly string[]): number[] =>
  [...new Set(song.notes.filter((n) => !fingeringFor(inst, n.written, alts)).map((n) => n.written))].sort(
    (a, b) => a - b,
  );

/** Clamps a 1-based measure range to the song and returns its song-time bounds. */
export const loopRange = (song: Song, from: number, to: number): LoopRange => {
  const m = song.measureCount;
  const a = Math.max(1, Math.min(m, Math.trunc(from)));
  const b = Math.max(a, Math.min(m, Math.trunc(to)));
  return { start: song.bars[a - 1], end: song.bars[b] };
};
