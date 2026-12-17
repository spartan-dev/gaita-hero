import { describe, expect, it } from "vitest";
import { parseEmail, parseOtp, safeNext } from "@/lib/auth/input";

describe("parseEmail", () => {
  it("accepts an email with spaces and capitals and returns it lowercased", () => {
    // Given an email with spaces and capitals
    // When it is parsed
    // Then it is trimmed and lowercased
    expect(parseEmail("  Admin@Gaita.LOCAL ")).toBe("admin@gaita.local");
  });

  it("rejects an email without a domain", () => {
    // Given emails with no domain part
    // When each one is parsed
    // Then each one returns null
    expect(parseEmail("admin@")).toBeNull();
    expect(parseEmail("admin")).toBeNull();
    expect(parseEmail("admin@gaita")).toBeNull();
  });

  it("rejects non-strings and emails longer than 254 characters", () => {
    // Given a non-string and an email over 254 characters
    // When each one is parsed
    // Then each one returns null
    expect(parseEmail(undefined)).toBeNull();
    expect(parseEmail(42)).toBeNull();
    expect(parseEmail(`${"a".repeat(250)}@x.io`)).toBeNull();
  });
});

describe("parseOtp", () => {
  it('accepts a code with spaces such as "123 456"', () => {
    // Given a code typed with a space
    // When it is parsed
    // Then the space is removed
    expect(parseOtp("123 456")).toBe("123456");
  });

  it("rejects a code with 5 digits or with letters", () => {
    // Given codes with 5 digits, 7 digits, letters or null
    // When each one is parsed
    // Then each one returns null
    expect(parseOtp("12345")).toBeNull();
    expect(parseOtp("12345a")).toBeNull();
    expect(parseOtp("1234567")).toBeNull();
    expect(parseOtp(null)).toBeNull();
  });
});

describe("safeNext", () => {
  it("keeps a same-site path such as /songs/abc?x=1", () => {
    // Given a same-site path with a query
    // When it is checked
    // Then it is returned unchanged
    expect(safeNext("/songs/abc?x=1")).toBe("/songs/abc?x=1");
  });

  it("returns / for //evil.com, https://evil.com, /\\evil.com, an empty value and a non-string", () => {
    // Given absolute, protocol-relative and non-string values
    // When they are checked
    // Then each one falls back to /
    expect(safeNext("//evil.com")).toBe("/");
    expect(safeNext("https://evil.com")).toBe("/");
    expect(safeNext("/\\evil.com")).toBe("/");
    expect(safeNext("")).toBe("/");
    expect(safeNext(undefined)).toBe("/");
    expect(safeNext(["/a"])).toBe("/");
  });

  it("returns / when dot segments or backslashes resolve to another host", () => {
    // Given paths that the URL parser turns into //evil.com
    // When they are checked
    // Then each one falls back to /
    expect(safeNext("/..//evil.com")).toBe("/");
    expect(safeNext("/.//evil.com")).toBe("/");
    expect(safeNext("/a/../\\evil.com")).toBe("/");
    expect(safeNext("/\t/evil.com")).toBe("/");
  });
});
