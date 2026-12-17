begin;
select plan(12);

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

create temp table ids (name text primary key, id uuid);
grant select on ids to anon, authenticated;
insert into ids values ('a', pg_temp.new_user('a@test.local')), ('b', pg_temp.new_user('b@test.local'));

-- When user A inserts a song with no owner, Then A owns it and it is private
select pg_temp.login((select id from ids where name = 'a'));
select results_eq(
  $$ insert into public.songs (title, format, source) values ('Privada', 'abc', 'X:1') returning owner_id, visibility $$,
  $$ select (select id from ids where name = 'a'), 'private'::text $$,
  'lets a user insert a private song that they own'
);

select throws_ok(
  $$ insert into public.songs (owner_id, title, format, source) values ((select id from ids where name = 'b'), 'Ajena', 'abc', 'X:1') $$,
  '42501', null,
  'does not let a user insert a song for another owner'
);

select throws_ok(
  $$ insert into public.songs (title, format, source, hidden_by_admin) values ('Oculta', 'abc', 'X:1', true) $$,
  '42501', null,
  'does not let a user insert a hidden song'
);

insert into public.songs (title, format, source, visibility) values ('Pública', 'abc', 'X:1', 'public');

-- Given A's songs, When B reads, Then B sees only the public one
select pg_temp.login((select id from ids where name = 'b'));
select is_empty(
  $$ select id from public.songs where title = 'Privada' $$,
  'hides a private song from another user'
);

select is_empty(
  $$ update public.songs set title = 'Hack' where title = 'Pública' returning id $$,
  'does not let another user update a song'
);

select is_empty(
  $$ delete from public.songs where title = 'Pública' returning id $$,
  'does not let another user delete a song'
);

-- Given an anonymous visitor
select pg_temp.logout();
select is_empty(
  $$ select id from public.songs where title = 'Privada' $$,
  'hides a private song from an anonymous visitor'
);

select results_eq(
  $$ select title from public.songs where title = 'Pública' $$,
  $$ values ('Pública'::text) $$,
  'shows a public song to an anonymous visitor'
);

select throws_ok(
  $$ insert into public.songs (title, format, source) values ('Anónima', 'abc', 'X:1') $$,
  '42501', null,
  'does not let an anonymous visitor insert a song'
);

-- Given the owner A
select pg_temp.login((select id from ids where name = 'a'));
select throws_ok(
  $$ update public.songs set owner_id = (select id from ids where name = 'b') where title = 'Privada' $$,
  '42501', null,
  'does not let an owner move a song to another owner'
);

reset role;
update public.songs set hidden_by_admin = true, hidden_reason = 'Prueba' where title = 'Privada';
select pg_temp.login((select id from ids where name = 'a'));
select throws_ok(
  $$ update public.songs set hidden_by_admin = false where title = 'Privada' $$,
  '42501', null,
  'does not let an owner unhide their song'
);

select throws_ok(
  $$ insert into public.songs (title, format, source) values ('Grande', 'abc', repeat('a', 512001)) $$,
  '23514', null,
  'rejects a source over 500 KB'
);

select * from finish();
rollback;
