import { describe, expect, it } from "vitest";
import { commitBpm } from "./bpm";

describe("commitBpm", () => {
  it("accepts a typed tempo in range", () => {
    expect(commitBpm("80", 100)).toBe(80);
  });

  it("clamps a tempo out of range", () => {
    expect(commitBpm("8", 100)).toBe(20);
    expect(commitBpm("999", 100)).toBe(300);
  });

  it("keeps the old tempo for empty or invalid text", () => {
    expect(commitBpm("", 100)).toBe(100);
    expect(commitBpm("abc", 100)).toBe(100);
  });
});
