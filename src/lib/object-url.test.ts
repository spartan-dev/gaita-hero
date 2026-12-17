import { describe, expect, it } from "vitest";
import { createObjectUrlSlot } from "./object-url";

const fakeApi = () => {
  const revoked: string[] = [];
  let n = 0;
  return {
    revoked,
    api: { create: (): string => `blob:${++n}`, revoke: (u: string): void => void revoked.push(u) },
  };
};

describe("object URL slot", () => {
  it("revokes the previous URL when a new file replaces it", () => {
    const { api, revoked } = fakeApi();
    const slot = createObjectUrlSlot(api);
    slot.set(new Blob(["a"]));
    const second = slot.set(new Blob(["b"]));
    expect(revoked).toEqual(["blob:1"]);
    expect(second).toBe("blob:2");
  });

  it("revokes the current URL on clear", () => {
    const { api, revoked } = fakeApi();
    const slot = createObjectUrlSlot(api);
    slot.set(new Blob(["a"]));
    slot.clear();
    slot.clear();
    expect(revoked).toEqual(["blob:1"]);
  });
});
