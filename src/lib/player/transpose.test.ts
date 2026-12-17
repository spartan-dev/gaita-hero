import { describe, expect, it } from "vitest";
import { TRANSPOSE_CANDIDATES, TRANSPOSE_OPTIONS } from "./transpose";

describe("transpose options", () => {
  it("offers every value that Auto can pick", () => {
    for (const c of TRANSPOSE_CANDIDATES) expect(TRANSPOSE_OPTIONS).toContain(c);
  });
});
