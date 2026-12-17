import { fingeringFor } from "./instruments/registry";
import type { Instrument } from "./instruments/types";
import type { ParsedScore } from "./score";
import { expandRepeats } from "./timeline";

export const TRANSPOSE_CANDIDATES = [0, -2, 2, -12, 12, -1, 1, -3, 3, -4, 4, -5, 5, -7, 7, -9, 9, -10, 10, -14, -24, 14] as const;

/** Values the transpose select offers, from +14 down to -24. */
export const TRANSPOSE_OPTIONS: readonly number[] = Array.from({ length: 39 }, (_, i) => 14 - i);

/** Returns the transpose with the fewest out-of-range notes. Ties go to the earlier candidate. */
export const autoTranspose = (score: ParsedScore, inst: Instrument, alts: readonly string[]): number => {
  const { notes } = expandRepeats(score.items);
  let best = 0;
  let bestCount = Number.POSITIVE_INFINITY;
  for (const shift of TRANSPOSE_CANDIDATES) {
    const count = notes.filter((n) => !fingeringFor(inst, n.midi + shift, alts)).length;
    if (count < bestCount) {
      bestCount = count;
      best = shift;
    }
  }
  return best;
};
