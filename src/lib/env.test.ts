import { describe, expect, it } from "vitest";
import { readPublicEnv } from "./env";

describe("readPublicEnv", () => {
  it("returns the url and key when both are set", () => {
    // Given both variables are set
    const source = {
      NEXT_PUBLIC_SUPABASE_URL: "http://127.0.0.1:54421",
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_abc",
    };
    // When the env is read
    const env = readPublicEnv(source);
    // Then it returns both values
    expect(env).toEqual({
      supabaseUrl: "http://127.0.0.1:54421",
      supabasePublishableKey: "sb_publishable_abc",
    });
  });

  it("throws naming NEXT_PUBLIC_SUPABASE_URL when it is missing", () => {
    // Given the url is missing
    const source = { NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "k" };
    // When the env is read
    const read = () => readPublicEnv(source);
    // Then the error names the url variable and gives the hint
    expect(read).toThrow(/NEXT_PUBLIC_SUPABASE_URL/);
    expect(read).toThrow(/Copy \.env\.example to \.env\.local/);
  });

  it("throws when the url is not http or https", () => {
    // Given an ftp url
    const source = {
      NEXT_PUBLIC_SUPABASE_URL: "ftp://x",
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "k",
    };
    // When the env is read
    const read = () => readPublicEnv(source);
    // Then it throws naming the url variable
    expect(read).toThrow(/NEXT_PUBLIC_SUPABASE_URL/);
  });

  it("throws naming both variables when both are empty strings", () => {
    // Given two empty values
    const source = {
      NEXT_PUBLIC_SUPABASE_URL: "",
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "",
    };
    // When the env is read
    const read = () => readPublicEnv(source);
    // Then the error names both variables
    expect(read).toThrow(/NEXT_PUBLIC_SUPABASE_URL/);
    expect(read).toThrow(/NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY/);
  });
});
