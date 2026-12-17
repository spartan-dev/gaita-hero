import { parseAbc } from "./abc";
import { parseMusicXml } from "./musicxml";
import type { ParsedScore } from "./score";

const MIN_BPM = 20;
const MAX_BPM = 300;
const DEFAULT_BPM = 100;

const safeBpm = (bpm: number): number =>
  Number.isFinite(bpm) && bpm >= MIN_BPM && bpm <= MAX_BPM ? bpm : DEFAULT_BPM;

/** Parses ABC or MusicXML text. A tempo outside 20–300 BPM becomes 100. Throws an Error with a Spanish message the UI can show. */
export const parseScoreText = (source: string): ParsedScore => {
  const score = source.trim().startsWith("<") ? parseMusicXml(source) : parseAbc(source);
  if (!score.items.some((i) => i.type === "n")) throw new Error("No encontré notas.");
  return { ...score, bpm: safeBpm(score.bpm) };
};
