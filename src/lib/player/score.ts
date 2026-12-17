/** Durations are in whole-note units. */
export type ScoreItem =
  | { type: "n"; midi: number; dur: number }
  | { type: "r"; dur: number }
  | { type: "bar" }
  | { type: "rs" }
  | { type: "re" }
  /** An ending (volta) bracket. `ns` lists the passes that play it. */
  | { type: "end"; ns: number[] };

export type ParsedScore = {
  title: string;
  items: ScoreItem[];
  num: number;
  den: number;
  bpm: number;
  /** The note value that one tempo beat counts, in whole notes. */
  unit: number;
};
