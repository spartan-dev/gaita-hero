import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";

export type SongSummary = {
  id: string;
  title: string;
  composer: string | null;
  authorName: string;
  noteCount: number;
  measureCount: number;
};

export type SongDetail = SongSummary & {
  ownerId: string;
  format: "abc" | "musicxml";
  source: string;
  visibility: "private" | "public";
  hiddenByAdmin: boolean;
  hiddenReason: string | null;
};

const MAX_QUERY_LENGTH = 100;
const MAX_RESULTS = 100;
const ANONYMOUS = "Anónimo";
const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const SUMMARY_COLUMNS =
  "id, title, composer, note_count, measure_count, owner:profiles!songs_owner_id_fkey(display_name)";
const DETAIL_COLUMNS = `${SUMMARY_COLUMNS}, owner_id, format, source, visibility, hidden_by_admin, hidden_reason`;

type SummaryRow = {
  id: string;
  title: string;
  composer: string | null;
  note_count: number;
  measure_count: number;
  owner: { display_name: string | null } | null;
};

type DetailRow = SummaryRow & {
  owner_id: string;
  format: string;
  source: string;
  visibility: string;
  hidden_by_admin: boolean;
  hidden_reason: string | null;
};

export const escapeLike = (text: string): string =>
  text.replace(/[\\%_]/g, "\\$&");

export const isUuid = (text: string): boolean => UUID_PATTERN.test(text);

const toSummary = (row: SummaryRow): SongSummary => ({
  id: row.id,
  title: row.title,
  composer: row.composer,
  authorName: row.owner?.display_name || ANONYMOUS,
  noteCount: row.note_count,
  measureCount: row.measure_count,
});

export const searchPublicSongs = async (
  db: SupabaseClient<Database>,
  query: string,
): Promise<SongSummary[]> => {
  const text = query.trim().slice(0, MAX_QUERY_LENGTH);
  let request = db
    .from("songs")
    .select(SUMMARY_COLUMNS)
    .eq("visibility", "public")
    .eq("hidden_by_admin", false);
  if (text !== "") {
    // PostgREST turns "*" into "%" in LIKE values and cannot escape it. Drop it.
    const pattern = `%${escapeLike(text.replace(/\*/g, ""))}%`;
    request = request.ilike("title", pattern);
  }
  const { data, error } = await request.order("title").limit(MAX_RESULTS);
  if (error) {
    throw new Error(
      "Could not load the public library. Check that Supabase is running.",
      { cause: error },
    );
  }
  return (data as unknown as SummaryRow[]).map(toSummary);
};

export const getSong = async (
  db: SupabaseClient<Database>,
  id: string,
): Promise<SongDetail | null> => {
  if (!isUuid(id)) return null;
  const { data, error } = await db
    .from("songs")
    .select(DETAIL_COLUMNS)
    .eq("id", id)
    .maybeSingle();
  if (error) {
    throw new Error(
      "Could not load the song. Check that Supabase is running.",
      { cause: error },
    );
  }
  if (!data) return null;
  const row = data as unknown as DetailRow;
  return {
    ...toSummary(row),
    ownerId: row.owner_id,
    format: row.format === "musicxml" ? "musicxml" : "abc",
    source: row.source,
    visibility: row.visibility === "private" ? "private" : "public",
    hiddenByAdmin: row.hidden_by_admin,
    hiddenReason: row.hidden_reason,
  };
};
