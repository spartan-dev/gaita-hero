// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { DEMOS } from "@/lib/player/demos";
import { parseScoreText } from "@/lib/player/parse";
import { buildSong } from "@/lib/player/song";

const seed = readFileSync(join(import.meta.dirname, "../../../supabase/seed.sql"), "utf8");

const seedCounts = (title: string): { notes: number; measures: number } | null => {
  const escaped = title.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const m = seed.match(new RegExp(`-- demo: ${escaped} notes=(\\d+) measures=(\\d+)`));
  return m ? { notes: Number(m[1]), measures: Number(m[2]) } : null;
};

describe("local seed", () => {
  it("keeps seed counts in step with the parser", () => {
    for (const demo of DEMOS) {
      const song = buildSong(parseScoreText(demo.abc), 0);
      expect(seedCounts(song.title), song.title).toEqual({ notes: song.notes.length, measures: song.measureCount });
    }
  });

  it("stores each demo source exactly as in the app", () => {
    for (const demo of DEMOS) expect(seed).toContain(demo.abc);
  });
});
