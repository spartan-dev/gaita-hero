import type { Instrument } from "./types";

export const dudelsackAg: Instrument = {
  id: "dudelsack-ag",
  name: "Gaita medieval alemana (A/G)",
  holeLabels: ["P", "I1", "I2", "I3", "D1", "D2", "D3", "D4"],
  holeGroups: [1, 3, 4],
  fingerings: {
    67: "11111111",
    69: "11111110",
    71: "11111100",
    72: "11111000",
    74: "11110000",
    76: "11100000",
    77: "11010000",
    78: "11000000",
    79: "10100000",
    81: "00100000",
  },
  alternatives: [
    { id: "fa2", midi: 77, fingering: "11011010", label: "Fa 2 (horquilla: D1 y D3 tapados)" },
  ],
  tunings: [
    { id: "a", label: "Gaita en LA (el Sol escrito suena La)", semitones: 2 },
    { id: "g", label: "Gaita en SOL (suena como está escrito)", semitones: 0 },
  ],
  droneRootMidi: 67,
  chart: [67, 69, 71, 72, 74, 76, 77, "fa2", 78, 79, 81],
};
