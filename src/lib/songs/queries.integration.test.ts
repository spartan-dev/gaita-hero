import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Database } from "@/lib/supabase/database.types";
import { getSong, searchPublicSongs } from "@/lib/songs/queries";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";

// Node 20 has no global WebSocket. These tests never open a realtime channel.
class UnusedSocket {}

const newClient = (): SupabaseClient<Database> =>
  createClient<Database>(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    realtime: { transport: UnusedSocket as never },
  });

describe("public library queries (local Supabase)", () => {
  const anon = newClient();

  it("includes the four seeded demos for an anonymous visitor", async () => {
    // Given the seeded local database and an anonymous client
    // When the library is searched with no text
    const songs = await searchPublicSongs(anon, "");

    // Then the four demos are there
    expect(songs.length).toBeGreaterThanOrEqual(4);
    expect(songs.every((s) => s.authorName.length > 0)).toBe(true);
  });

  it("finds Skudrinka 2 when searching skud", async () => {
    // Given the seeded local database
    // When the title search is "skud"
    const songs = await searchPublicSongs(anon, "skud");

    // Then Skudrinka 2 is in the result
    expect(songs.map((s) => s.title)).toContain("Skudrinka 2");
  });

  it("returns an empty list and no error for the search 100%_(,\\", async () => {
    // Given a search full of LIKE and filter metacharacters
    // When the library is searched
    const songs = await searchPublicSongs(anon, "100%_(,\\");

    // Then it returns an empty list
    expect(songs).toEqual([]);
  });

  it("does not treat * or . as filter syntax", async () => {
    // Given searches with PostgREST wildcard and operator characters
    // When the library is searched
    // Then "*" is no wildcard ("sk*d" does not match Skudrinka) and nothing throws
    expect(await searchPublicSongs(anon, "sk*d")).toEqual([]);
    await expect(searchPublicSongs(anon, "*")).resolves.toBeDefined();
    expect(await searchPublicSongs(anon, "a.b:c")).toEqual([]);
  });

  it("returns null for a random uuid", async () => {
    // Given a uuid that matches no song
    // When the song is requested
    // Then it returns null
    expect(await getSong(anon, randomUUID())).toBeNull();
  });
});

describe("private songs", () => {
  const owner = newClient();
  let songId: string | null = null;

  beforeAll(async () => {
    const { error } = await owner.auth.signUp({
      email: `t-${randomUUID()}@test.local`,
      password: `pw-${randomUUID()}`,
    });
    if (error) throw new Error("Sign-up failed", { cause: error });
  });

  afterAll(async () => {
    if (songId) await owner.from("songs").delete().eq("id", songId);
  });

  it("keeps a private song out of the library for its own owner but opens it with getSong", async () => {
    // Given a signed-in user with a private song
    const { data, error } = await owner
      .from("songs")
      .insert({
        title: "Zzz private test",
        format: "abc",
        source: "X:1\nK:C\nCDEF|",
        visibility: "private",
      })
      .select("id")
      .single();
    if (error) throw new Error("Insert failed", { cause: error });
    songId = data.id;

    // When the owner searches the library and opens the song
    const library = await searchPublicSongs(owner, "Zzz private");
    const detail = await getSong(owner, data.id);

    // Then the library hides it and getSong returns it
    expect(library).toEqual([]);
    expect(detail?.title).toBe("Zzz private test");
    expect(detail?.visibility).toBe("private");
  });
});
