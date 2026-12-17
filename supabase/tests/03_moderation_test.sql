begin;
select plan(26);

create function pg_temp.new_user(email text) returns uuid language sql as $$
  insert into auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, created_at, updated_at, raw_app_meta_data, raw_user_meta_data)
  values (gen_random_uuid(), '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', email, '', now(), now(), now(), '{}', '{}')
  returning id $$;
create function pg_temp.login(uid uuid) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  select set_config('role', 'authenticated', true) $$;
create function pg_temp.logout() returns void language sql as $$
  select set_config('request.jwt.claims', '', true);
  select set_config('role', 'anon', true) $$;
create function pg_temp.new_song(owner uuid, title text, vis text) returns uuid language sql as $$
  insert into public.songs (owner_id, title, format, source, visibility)
  values (owner, title, 'abc', 'X:1' || chr(10) || 'T:' || title, vis) returning id $$;

create temp table ids (name text primary key, id uuid);
grant select on ids to anon, authenticated;
insert into ids values ('admin', pg_temp.new_user('admin@test.local')), ('owner', pg_temp.new_user('owner@test.local'));
update public.profiles set role = 'admin' where id = (select id from ids where name = 'admin');
insert into ids values
  ('pub', pg_temp.new_song((select id from ids where name = 'owner'), 'Pública', 'public')),
  ('del', pg_temp.new_song((select id from ids where name = 'owner'), 'Borrar', 'public')),
  ('own', pg_temp.new_song((select id from ids where name = 'admin'), 'Del admin', 'public'));

-- When the admin hides a public song, Then visitors lose it and the log has the reason
select pg_temp.login((select id from ids where name = 'admin'));
select public.admin_hide_song((select id from ids where name = 'pub'), 'Copyright');
select results_eq(
  $$ select action, reason from public.moderation_log where song_id = (select id from ids where name = 'pub') $$,
  $$ values ('hide'::text, 'Copyright'::text) $$,
  'lets an admin hide a public song and logs it'
);
select pg_temp.logout();
select is_empty($$ select id from public.songs where title = 'Pública' $$, 'removes a hidden song from the public library');

-- Given the owner, Then they still see the hidden song with the reason
select pg_temp.login((select id from ids where name = 'owner'));
select results_eq(
  $$ select hidden_by_admin, hidden_reason from public.songs where title = 'Pública' $$,
  $$ values (true, 'Copyright'::text) $$,
  'keeps a hidden song visible to its owner with the reason'
);

-- When the owner sets the hidden song private and then public again, Then it stays out of the library
select results_eq(
  $$ update public.songs set visibility = 'private' where title = 'Pública' returning visibility $$,
  $$ values ('private'::text) $$,
  'lets the owner change the visibility of a hidden song'
);
update public.songs set visibility = 'public' where title = 'Pública';
select pg_temp.logout();
select is_empty(
  $$ select id from public.songs where title = 'Pública' $$,
  'keeps a hidden song out of the library when the owner sets it public again'
);

-- When the owner uploads the same hidden score again as public, Then the database refuses
select pg_temp.login((select id from ids where name = 'owner'));
select throws_ok(
  $$ insert into public.songs (title, format, source, visibility) values ('Otra vez', 'abc', 'X:1' || chr(10) || 'T:Pública', 'public') $$,
  '23514', null,
  'blocks a public re-upload of a hidden score'
);
select lives_ok(
  $$ insert into public.songs (title, format, source, visibility) values ('Copia privada', 'abc', 'X:1' || chr(10) || 'T:Pública', 'private') $$,
  'allows a private copy of a hidden score'
);
select throws_ok(
  $$ update public.songs set visibility = 'public' where title = 'Copia privada' $$,
  '23514', null,
  'blocks making a copy of a hidden score public'
);

-- Given a normal user and an anonymous visitor, Then moderation is refused
select pg_temp.login((select id from ids where name = 'owner'));
select throws_ok(
  $$ select public.admin_hide_song((select id from ids where name = 'del'), 'x') $$,
  '42501', null,
  'rejects moderation by a normal user'
);
select is_empty($$ select id from public.moderation_log $$, 'does not let a normal user read the log');
select pg_temp.logout();
select throws_ok(
  $$ select public.admin_hide_song((select id from ids where name = 'del'), 'x') $$,
  '42501', null,
  'rejects moderation by an anonymous visitor'
);

-- Given the admin
select pg_temp.login((select id from ids where name = 'admin'));
reset role;
insert into ids values ('priv', pg_temp.new_song((select id from ids where name = 'owner'), 'Secreta', 'private'));
select pg_temp.login((select id from ids where name = 'admin'));
select is_empty(
  $$ select id from public.songs where title = 'Secreta' $$,
  'does not let an admin read another user''s private song'
);

select public.admin_unhide_song((select id from ids where name = 'pub'));
select results_eq(
  $$ select s.hidden_by_admin, s.hidden_reason, (select count(*) from public.moderation_log l where l.song_id = s.id and l.action = 'unhide')
     from public.songs s where s.id = (select id from ids where name = 'pub') $$,
  $$ values (false, null::text, 1::bigint) $$,
  'lets an admin unhide a song and logs it'
);

select public.admin_hide_song((select id from ids where name = 'own'), 'Prueba');
select results_eq(
  $$ select hidden_by_admin from public.songs where id = (select id from ids where name = 'own') $$,
  $$ values (true) $$,
  'lets an admin hide their own song'
);

-- When the score is no longer hidden, Then a public copy is allowed again
select lives_ok(
  $$ insert into public.songs (title, format, source, visibility) values ('Libre', 'abc', 'X:1' || chr(10) || 'T:Pública', 'public') $$,
  'allows a public copy once no hidden song has that score'
);

select throws_ok(
  $$ select public.admin_hide_song((select id from ids where name = 'del'), '') $$,
  '22023', null,
  'rejects a hide without a reason'
);

select throws_ok(
  $$ select public.admin_delete_song(gen_random_uuid(), 'Spam') $$,
  'P0002', null,
  'rejects an unknown song id on delete'
);
select throws_ok(
  $$ select public.admin_hide_song(gen_random_uuid(), 'Spam') $$,
  'P0002', null,
  'rejects an unknown song id on hide'
);
select throws_ok(
  $$ select public.admin_unhide_song(gen_random_uuid()) $$,
  'P0002', null,
  'rejects an unknown song id on unhide'
);
select is(
  (select count(*) from public.moderation_log where song_id not in (select id from ids)),
  0::bigint,
  'writes no log row for an unknown song id'
);

-- When the admin deletes another user's song through the REST table API, Then nothing is deleted
select is_empty(
  $$ delete from public.songs where id = (select id from ids where name = 'del') returning id $$,
  'does not let an admin delete a song without the logged function'
);

select public.admin_delete_song((select id from ids where name = 'del'), 'Spam');
select results_eq(
  $$ select (select count(*) from public.songs where id = (select id from ids where name = 'del')),
            (select count(*) from public.moderation_log where song_id = (select id from ids where name = 'del') and action = 'delete') $$,
  $$ values (0::bigint, 1::bigint) $$,
  'lets an admin delete any song and keeps the log row'
);

-- Given two more songs of the owner that the admin hides
reset role;
insert into ids values
  ('ev1', pg_temp.new_song((select id from ids where name = 'owner'), 'Evasión 1', 'public')),
  ('ev2', pg_temp.new_song((select id from ids where name = 'owner'), 'Evasión 2', 'public'));
select pg_temp.login((select id from ids where name = 'admin'));
select public.admin_hide_song((select id from ids where name = 'ev1'), 'Copyright');
select public.admin_hide_song((select id from ids where name = 'ev2'), 'Copyright');

-- When the owner deletes one hidden song and edits the other, Then the original scores stay blocked
select pg_temp.login((select id from ids where name = 'owner'));
delete from public.songs where id = (select id from ids where name = 'ev1');
update public.songs set source = 'X:1' || chr(10) || 'T:Cambiada' where id = (select id from ids where name = 'ev2');
select throws_ok(
  $$ insert into public.songs (title, format, source, visibility) values ('Vuelta 1', 'abc', 'X:1' || chr(10) || 'T:Evasión 1', 'public') $$,
  '23514', null,
  'keeps a score blocked after its owner deletes the hidden song'
);
select throws_ok(
  $$ insert into public.songs (title, format, source, visibility) values ('Vuelta 2', 'abc', 'X:1' || chr(10) || 'T:Evasión 2', 'public') $$,
  '23514', null,
  'keeps a score blocked after its owner edits the hidden song'
);

select throws_ok(
  $$ select * from public.blocked_sources $$,
  '42501', null,
  'does not let clients read the blocked fingerprints'
);

-- When the owner account is deleted, Then the songs go and the log stays
reset role;
delete from auth.users where id = (select id from ids where name = 'owner');
select results_eq(
  $$ select (select count(*) from public.songs where id = (select id from ids where name = 'pub')),
            (select count(*) from public.moderation_log where song_id = (select id from ids where name = 'pub')) $$,
  $$ values (0::bigint, 2::bigint) $$,
  'keeps the log after the owner account is deleted'
);

select * from finish();
rollback;
