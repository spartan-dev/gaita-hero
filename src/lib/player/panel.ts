import { fingeringFor } from "./instruments/registry";
import type { Fingering, Instrument } from "./instruments/types";
import { noteNameEn, noteNameEs } from "./notes";
import type { Song } from "./song";

const EPS = 1e-6;

export type PanelInfo = {
  name: string;
  nameEs: string;
  fingering: Fingering | null;
  bad: boolean;
  /** True when no note sounds now and the panel shows the next one. */
  upcoming: boolean;
  next: string;
  measure: number;
  /** Beats left in the count-in. 0 outside the count-in. */
  count: number;
};

/** Short name of the alternative in use for a note, such as " · Fa 2". Empty when the note has none. */
const alternativeSuffix = (inst: Instrument, midi: number, alts: readonly string[]): string => {
  const alt = inst.alternatives.find((a) => a.midi === midi);
  if (!alt) return "";
  const base = noteNameEs(midi);
  return alts.includes(alt.id) ? ` · ${alt.label.split(" (")[0]}` : ` · ${base} 1`;
};

/** Computes what the side panel shows at a song position. */
export const panelInfo = (p: {
  song: Song;
  inst: Instrument;
  alts: readonly string[];
  pos: number;
  countInEnd: number;
  playing: boolean;
}): PanelInfo => {
  const { song, inst, alts, pos } = p;
  const notes = song.notes;
  let currentIdx = -1;
  let nextIdx = -1;
  for (let i = 0; i < notes.length; i++) {
    const n = notes[i];
    if (n.start > pos + EPS) {
      nextIdx = i;
      break;
    }
    if (pos < n.start + n.dur) currentIdx = i;
  }
  const shownIdx = currentIdx >= 0 ? currentIdx : nextIdx;
  let measure = 0;
  while (measure < song.bars.length - 2 && song.bars[measure + 1] <= pos + EPS) measure++;
  const inCount = p.playing && pos < p.countInEnd - EPS;
  const count = inCount ? Math.ceil((p.countInEnd - pos) / song.beatLen - EPS) : 0;

  if (shownIdx < 0) {
    return { name: "–", nameEs: "", fingering: null, bad: false, upcoming: false, next: "", measure: measure + 1, count };
  }
  const shown = notes[shownIdx];
  const fingering = fingeringFor(inst, shown.written, alts);
  const after = notes[shownIdx + 1];
  return {
    name: noteNameEn(shown.written),
    nameEs: fingering
      ? noteNameEs(shown.written) + alternativeSuffix(inst, shown.written, alts)
      : "fuera de rango",
    fingering,
    bad: !fingering,
    upcoming: currentIdx < 0,
    next: after ? `luego: ${noteNameEn(after.written)} ${noteNameEs(after.written)}` : "",
    measure: measure + 1,
    count,
  };
};
