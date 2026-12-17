import { describe, expect, it } from "vitest";
import { browserStorage } from "./settings";

describe("browserStorage", () => {
  it("returns null when the browser blocks storage", () => {
    // Given a window whose localStorage getter throws, as with blocked site data
    const win = {
      get localStorage(): Storage {
        throw new DOMException("denied", "SecurityError");
      },
    };
    // When / Then
    expect(browserStorage(win)).toBeNull();
  });

  it("returns the storage when it is available", () => {
    const storage = {} as Storage;
    expect(browserStorage({ localStorage: storage })).toBe(storage);
  });
});
