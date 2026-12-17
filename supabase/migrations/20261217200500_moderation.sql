-- Moderation: admins hide, unhide or delete songs through functions that log every action.

create table public.moderation_log (
  id uuid primary key default gen_random_uuid(),
  -- Null after the admin account is deleted, so the row stays.
  admin_id uuid references public.profiles (id) on delete set null,
  -- No foreign key, so the row stays after the song is deleted.
  song_id uuid not null,
  action text not null check (action in ('hide', 'unhide', 'delete')),
  reason text check (char_length(reason) <= 500),
  created_at timestamptz not null default now()
);

comment on table public.moderation_log is 'Audit log of admin actions on songs. Only admins can read it; only admin functions write it.';

create index moderation_log_song_id_idx on public.moderation_log (song_id);

revoke all on public.moderation_log from anon, authenticated;
grant select on public.moderation_log to authenticated;

alter table public.moderation_log enable row level security;

create policy moderation_log_admin_read on public.moderation_log
  for select to authenticated
  using ((select public.is_admin()));

-- Fingerprints of hidden scores. The row stays when the owner edits or deletes the song,
-- so the score cannot come back to the public library as an exact copy.
-- md5 is enough here: it finds exact copies; it is not a security boundary.
create table public.blocked_sources (
  song_id uuid primary key,
  source_hash text not null,
  admin_id uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

comment on table public.blocked_sources is 'Fingerprints of scores that an admin hid. Only admin functions read or write it.';

create index blocked_sources_hash_idx on public.blocked_sources (source_hash);

revoke all on public.blocked_sources from anon, authenticated;
alter table public.blocked_sources enable row level security;

-- Stops the call unless the signed-in user is an admin.
create function public.assert_admin()
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Only admins can moderate songs.' using errcode = '42501';
  end if;
end;
$$;

-- Stops the call unless the reason has 1 to 500 characters.
create function public.assert_reason(p_reason text)
returns void
language plpgsql
immutable
set search_path = ''
as $$
begin
  if p_reason is null or char_length(btrim(p_reason)) = 0 or char_length(p_reason) > 500 then
    raise exception 'Give a reason of 1 to 500 characters.' using errcode = '22023';
  end if;
end;
$$;

create function public.admin_hide_song(p_song_id uuid, p_reason text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.assert_admin();
  perform public.assert_reason(p_reason);
  update public.songs set hidden_by_admin = true, hidden_reason = p_reason where id = p_song_id;
  if not found then
    raise exception 'Song not found. Check the song id.' using errcode = 'P0002';
  end if;
  insert into public.blocked_sources (source_hash, song_id, admin_id)
  select md5(s.source), s.id, (select auth.uid()) from public.songs s where s.id = p_song_id
  on conflict (song_id) do update set source_hash = excluded.source_hash;
  insert into public.moderation_log (admin_id, song_id, action, reason)
  values ((select auth.uid()), p_song_id, 'hide', p_reason);
end;
$$;

create function public.admin_unhide_song(p_song_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.assert_admin();
  update public.songs set hidden_by_admin = false, hidden_reason = null where id = p_song_id;
  if not found then
    raise exception 'Song not found. Check the song id.' using errcode = 'P0002';
  end if;
  delete from public.blocked_sources where song_id = p_song_id;
  insert into public.moderation_log (admin_id, song_id, action)
  values ((select auth.uid()), p_song_id, 'unhide');
end;
$$;

create function public.admin_delete_song(p_song_id uuid, p_reason text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.assert_admin();
  perform public.assert_reason(p_reason);
  delete from public.songs where id = p_song_id;
  if not found then
    raise exception 'Song not found. Check the song id.' using errcode = 'P0002';
  end if;
  insert into public.moderation_log (admin_id, song_id, action, reason)
  values ((select auth.uid()), p_song_id, 'delete', p_reason);
end;
$$;


create function public.block_hidden_reupload()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.visibility = 'public' and exists (
    select 1 from public.blocked_sources b
    where b.source_hash = md5(new.source) and b.song_id <> new.id
  ) then
    raise exception 'A moderator hid this score, so it cannot be public. Keep it private or ask a moderator.'
      using errcode = '23514';
  end if;
  return new;
end;
$$;

create trigger songs_block_hidden_reupload
  before insert or update of source, visibility on public.songs
  for each row execute function public.block_hidden_reupload();

revoke execute on function public.block_hidden_reupload() from public, anon, authenticated;
revoke execute on function public.assert_admin() from public, anon, authenticated;
revoke execute on function public.assert_reason(text) from public, anon, authenticated;
revoke execute on function public.admin_hide_song(uuid, text) from public, anon;
revoke execute on function public.admin_unhide_song(uuid) from public, anon;
revoke execute on function public.admin_delete_song(uuid, text) from public, anon;
grant execute on function public.admin_hide_song(uuid, text) to authenticated;
grant execute on function public.admin_unhide_song(uuid) to authenticated;
grant execute on function public.admin_delete_song(uuid, text) to authenticated;
