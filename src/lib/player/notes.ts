const NAMES_EN = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"] as const;
const NAMES_ES = ["Do", "Do#", "Re", "Re#", "Mi", "Fa", "Fa#", "Sol", "Sol#", "La", "La#", "Si"] as const;

export const pitchClass = (midi: number): number => ((midi % 12) + 12) % 12;

export const noteNameEn = (midi: number): string => NAMES_EN[pitchClass(midi)];

export const noteNameEs = (midi: number): string => NAMES_ES[pitchClass(midi)];

export const noteNameWithOctave = (midi: number): string =>
  `${noteNameEn(midi)}${Math.floor(midi / 12) - 1}`;
