import { dudelsackAg } from "./dudelsack-ag";
import type { Fingering, Instrument } from "./types";

export const DEFAULT_INSTRUMENT_ID = "dudelsack-ag";

const INSTRUMENTS: Readonly<Record<string, Instrument>> = {
  [dudelsackAg.id]: dudelsackAg,
};

export const getInstrument = (id: string): Instrument => {
  const instrument = INSTRUMENTS[id];
  if (!instrument) {
    throw new Error(`Unknown instrument "${id}". Check the instrument id of the song.`);
  }
  return instrument;
};

export const fingeringFor = (
  inst: Instrument,
  writtenMidi: number,
  activeAlternatives: readonly string[],
): Fingering | null => {
  const alt = inst.alternatives.find(
    (a) => a.midi === writtenMidi && activeAlternatives.includes(a.id),
  );
  return alt?.fingering ?? inst.fingerings[writtenMidi] ?? null;
};
