import type { SupabaseClient } from "@supabase/supabase-js";
import { describe, expect, it } from "vitest";
import type { Database } from "@/lib/supabase/database.types";
import { escapeLike, getSong, isUuid } from "@/lib/songs/queries";

describe("escapeLike", () => {
  it("escapes percent, underscore and backslash", () => {
    // Given a text with the three LIKE metacharacters
    // When it is escaped
    // Then each one has a backslash in front
    expect(escapeLike("100%_a\\b")).toBe("100\\%\\_a\\\\b");
  });
});

describe("isUuid", () => {
  it("accepts a v4 uuid and rejects abc and an empty string", () => {
    // Given a v4 uuid, a word and an empty string
    // When each one is checked
    // Then only the uuid passes
    expect(isUuid("3f2b8c1e-5a4d-4e6f-8a9b-0c1d2e3f4a5b")).toBe(true);
    expect(isUuid("abc")).toBe(false);
    expect(isUuid("")).toBe(false);
  });
});

describe("getSong", () => {
  it("returns null for a malformed id without calling Supabase", async () => {
    // Given a client that fails when it is used
    const db = {
      from: () => {
        throw new Error("Supabase must not be called");
      },
    } as unknown as SupabaseClient<Database>;

    // When the song is requested with a malformed id
    const song = await getSong(db, "not-a-uuid");

    // Then it returns null
    expect(song).toBeNull();
  });
});
