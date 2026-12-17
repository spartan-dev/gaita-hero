import { describe, expect, it } from "vitest";
import { noteNameEn, noteNameEs, noteNameWithOctave, pitchClass } from "./notes";

describe("note names", () => {
  it("names a sharp in English", () => {
    expect(noteNameEn(61)).toBe("C#");
  });

  it("names a sharp in Spanish", () => {
    expect(noteNameEs(70)).toBe("La#");
  });

  it("adds the scientific octave", () => {
    expect(noteNameWithOctave(60)).toBe("C4");
  });

  it("wraps negative values into a pitch class", () => {
    expect(pitchClass(-1)).toBe(11);
  });
});
