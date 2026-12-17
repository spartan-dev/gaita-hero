import type { ScoreItem } from "./score";

export type TimedNote = { midi: number; start: number; dur: number };
export type Timeline = { notes: TimedNote[]; bars: number[]; total: number };

const EPS = 1e-6;
const MAX_STEPS = 200_000;

/** Unrolls repeats and first/second endings into timed notes and bar start times. */
export const expandRepeats = (items: readonly ScoreItem[]): Timeline => {
  const notes: TimedNote[] = [];
  const bars = [0];
  const usedRepeatEnds = new Set<number>();
  let t = 0;
  let i = 0;
  let sectionStart = 0;
  let pass = 1;
  let skipping = false;
  let steps = 0;

  while (i < items.length && steps++ < MAX_STEPS) {
    const it = items[i];
    if (skipping) {
      // Skip the endings of other passes, up to an ending for this pass or the end of the section.
      if (it.type === "end" && it.ns.includes(pass)) skipping = false;
      else if (it.type === "rs" || it.type === "re") {
        skipping = false;
        pass = 1;
        sectionStart = i + 1;
      }
      i++;
      continue;
    }
    switch (it.type) {
      case "n":
        notes.push({ midi: it.midi, start: t, dur: it.dur });
        t += it.dur;
        break;
      case "r":
        t += it.dur;
        break;
      case "bar":
        if (t > bars[bars.length - 1] + EPS) bars.push(t);
        break;
      case "rs":
        sectionStart = i + 1;
        pass = 1;
        break;
      case "re":
        if (!usedRepeatEnds.has(i)) {
          usedRepeatEnds.add(i);
          pass = 2;
          i = sectionStart;
          continue;
        }
        sectionStart = i + 1;
        pass = 1;
        break;
      case "end":
        if (pass === 2 && !it.ns.includes(2)) skipping = true;
        break;
    }
    i++;
  }
  if (t > bars[bars.length - 1] + EPS) bars.push(t);
  return { notes, bars, total: t };
};
