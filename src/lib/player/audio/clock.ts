/** Links one song position to one audio-context time. */
export type Anchor = { songPos: number; ctxTime: number };

/** Seconds that one whole note lasts at speed 1. `unit` is the note value of one tempo beat. */
export const secondsPerWhole = (bpm: number, unit: number): number => 60 / (bpm * unit);

export const ctxToSong = (a: Anchor, ctxTime: number, spw: number, speed: number): number =>
  a.songPos + ((ctxTime - a.ctxTime) * speed) / spw;

export const songToCtx = (a: Anchor, songPos: number, spw: number, speed: number): number =>
  a.ctxTime + ((songPos - a.songPos) * spw) / speed;
