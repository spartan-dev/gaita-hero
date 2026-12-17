import { describe, expect, it } from "vitest";
import { DEFAULT_INSTRUMENT_ID, fingeringFor, getInstrument } from "./registry";

const dudelsack = getInstrument(DEFAULT_INSTRUMENT_ID);

describe("instrument registry", () => {
  it("returns the closed-all fingering for written G4", () => {
    expect(fingeringFor(dudelsack, 67, [])).toBe("11111111");
  });

  it("returns the full table", () => {
    // Given the Dudelsack chart, When each written note is looked up, Then the holes match
    const expected: Record<number, string> = {
      69: "11111110",
      71: "11111100",
      72: "11111000",
      74: "11110000",
      76: "11100000",
      77: "11010000",
      78: "11000000",
      79: "10100000",
      81: "00100000",
    };
    for (const [midi, fingering] of Object.entries(expected)) {
      expect(fingeringFor(dudelsack, Number(midi), [])).toBe(fingering);
    }
  });

  it("uses the fork fingering for F when fa2 is active", () => {
    expect(fingeringFor(dudelsack, 77, ["fa2"])).toBe("11011010");
  });

  it("returns null for a note out of range", () => {
    expect(fingeringFor(dudelsack, 66, [])).toBeNull();
    expect(fingeringFor(dudelsack, 83, [])).toBeNull();
  });

  it("has groups that cover every hole", () => {
    expect(dudelsack.holeGroups).toEqual([1, 3, 4]);
    expect(dudelsack.holeLabels).toEqual(["P", "I1", "I2", "I3", "D1", "D2", "D3", "D4"]);
  });

  it("throws for an unknown instrument id", () => {
    expect(() => getInstrument("bombarda")).toThrow(/bombarda/);
  });
});
