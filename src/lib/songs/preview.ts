import {
  DEFAULT_INSTRUMENT_ID,
  getInstrument,
} from "@/lib/player/instruments/registry";
import { parseScoreText } from "@/lib/player/parse";
import { buildSong, outOfRange } from "@/lib/player/song";

export const MAX_BYTES = 512000;

export function previewScore(source: string) {
  if (new TextEncoder().encode(source).length > MAX_BYTES) {
    throw new Error("La partitura supera los 500 KiB.");
  }
  const song = buildSong(parseScoreText(source), 0);
  const outside = outOfRange(song, getInstrument(DEFAULT_INSTRUMENT_ID), []);
  return {
    title: song.title,
    outside,
    fields: {
      source,
      format: source.trimStart().startsWith("<") ? "musicxml" : "abc",
      note_count: song.notes.length,
      measure_count: song.measureCount,
    },
  };
}
