/** One char per hole, top to bottom. '1' is closed, '0' is open. */
export type Fingering = string;

export type FingeringAlternative = {
  id: string;
  midi: number;
  fingering: Fingering;
  label: string;
};

export type Tuning = { id: string; label: string; semitones: number };

export type Instrument = {
  id: string;
  name: string;
  holeLabels: readonly string[];
  /** Sizes of the visual hole groups. The sum equals holeLabels.length. */
  holeGroups: readonly number[];
  fingerings: Readonly<Record<number, Fingering>>;
  alternatives: readonly FingeringAlternative[];
  tunings: readonly Tuning[];
  /** Written pitch of the drone tonic. */
  droneRootMidi: number;
  /** Reference chart order. A string is an alternative id. */
  chart: readonly (number | string)[];
};
