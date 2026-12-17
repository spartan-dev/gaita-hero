const MIN_BPM = 20;
const MAX_BPM = 300;

/** Turns the text of the tempo field into a BPM in 20–300. Empty or invalid text keeps the fallback. */
export const commitBpm = (draft: string, fallback: number): number => {
  const v = Number(draft.trim().replace(",", "."));
  if (!draft.trim() || !Number.isFinite(v)) return fallback;
  return Math.round(Math.min(MAX_BPM, Math.max(MIN_BPM, v)));
};
