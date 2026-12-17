import { describe, expect, it } from "vitest";
import { ctxToSong, secondsPerWhole, songToCtx } from "./clock";

describe("audio clock", () => {
  it("computes seconds per whole note from the tempo", () => {
    expect(secondsPerWhole(100, 0.25)).toBeCloseTo(2.4);
  });

  it("maps song time to audio time and back", () => {
    // Given an anchor at song 1 / audio 10, half speed, When mapped both ways, Then the values match
    const anchor = { songPos: 1, ctxTime: 10 };
    const audio = songToCtx(anchor, 1.5, 2.4, 0.5);
    expect(audio).toBeCloseTo(12.4);
    expect(ctxToSong(anchor, audio, 2.4, 0.5)).toBeCloseTo(1.5);
  });
});
