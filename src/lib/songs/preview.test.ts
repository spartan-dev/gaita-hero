// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { MAX_BYTES, previewScore } from "./preview";

describe("score preview", () => {
  it("extracts the title and counts playable ABC notes", () => {
    // Given
    const source = "X:1\nT:Escala\nK:C\nCDEF|";
    // When
    const preview = previewScore(source);
    // Then
    expect(preview.title).toBe("Escala");
    expect(preview.fields).toEqual({
      source,
      format: "abc",
      note_count: 4,
      measure_count: 1,
    });
  });

  it("reads the work title from MusicXML", () => {
    // Given
    const xml =
      "<score-partwise><work><work-title>Aire</work-title></work><part><measure><note><pitch><step>A</step><octave>4</octave></pitch><duration>1</duration></note></measure></part></score-partwise>";
    // When
    const preview = previewScore(xml);
    // Then
    expect(preview.title).toBe("Aire");
    expect(preview.fields.format).toBe("musicxml");
  });

  it.each(["X:1\nK:C\nz4|", "á".repeat(MAX_BYTES / 2 + 1)])(
    "rejects an empty or oversized score",
    (source) => {
      // Given a score without notes or above the byte limit
      // When
      const review = () => previewScore(source);
      // Then
      expect(review).toThrow();
    }
  );
});
