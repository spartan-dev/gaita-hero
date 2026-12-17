-- Songs: each song is private or public. Only an admin can hide a song from the public library.

create table public.songs (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 200),
  composer text check (char_length(composer) <= 200),
  format text not null check (format in ('abc', 'musicxml')),
  source text not null check (octet_length(source) <= 512000),
  instrument text not null default 'dudelsack-ag' check (instrument ~ '^[a-z0-9-]{1,40}$'),
  visibility text not null default 'private' check (visibility in ('private', 'public')),
  hidden_by_admin boolean not null default false,
  hidden_reason text check (char_length(hidden_reason) <= 500),
  note_count int not null default 0 check (note_count >= 0),
  measure_count int not null default 0 check (measure_count >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.songs is 'Uploaded scores. Clients cannot write owner_id, hidden_by_admin or hidden_reason.';

create index songs_owner_id_idx on public.songs (owner_id);
create index songs_public_idx on public.songs (visibility) where not hidden_by_admin;

create function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger songs_set_updated_at
  before update on public.songs
  for each row execute function public.set_updated_at();

revoke execute on function public.set_updated_at() from public, anon, authenticated;

-- Column privileges: the owner comes from the column default, and moderation columns stay with admins.
revoke all on public.songs from anon, authenticated;
grant select on public.songs to anon, authenticated;
grant insert (title, composer, format, source, instrument, visibility, note_count, measure_count)
  on public.songs to authenticated;
grant update (title, composer, format, source, instrument, visibility, note_count, measure_count)
  on public.songs to authenticated;
grant delete on public.songs to authenticated;

alter table public.songs enable row level security;

create policy songs_select on public.songs
  for select to anon, authenticated
  using (
    (visibility = 'public' and not hidden_by_admin)
    or owner_id = (select auth.uid())
    -- Admins moderate the public library, hidden songs included. Private songs stay with their owner.
    or (visibility = 'public' and (select public.is_admin()))
  );

create policy songs_insert_own on public.songs
  for insert to authenticated
  with check (owner_id = (select auth.uid()));

create policy songs_update_own on public.songs
  for update to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

-- Admins delete other users' songs only through admin_delete_song, which writes the log.
create policy songs_delete_own on public.songs
  for delete to authenticated
  using (owner_id = (select auth.uid()));

-- A profile is visible to its user and to anyone who can see one of its songs.
-- The subquery runs under the songs policies, so a visitor sees only authors of public songs.
create policy profiles_select on public.profiles
  for select to anon, authenticated
  using (
    id = (select auth.uid())
    or exists (select 1 from public.songs s where s.owner_id = profiles.id)
  );
