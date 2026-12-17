import { describe, expect, it } from "vitest";
import { getVoice, VOICES } from "./voices";

describe("voice registry", () => {
  it("ships the reed synth", () => {
    expect(VOICES.map((v) => v.id)).toEqual(["synth-reed"]);
  });

  it("falls back to the reed synth for an unknown voice id", () => {
    expect(getVoice("trumpet").id).toBe("synth-reed");
  });
});
