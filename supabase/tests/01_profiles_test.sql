begin;
select plan(11);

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

-- Given a new auth user, Then a profile with role user exists
select is(
  (select role from public.profiles where id = (select id from ids where name = 'a')),
  'user',
  'creates a profile with role user for a new auth user'
);

-- When user A changes their own display name, Then it changes
select pg_temp.login((select id from ids where name = 'a'));
select results_eq(
  $$ update public.profiles set display_name = 'Ana' where id = (select id from ids where name = 'a') returning display_name $$,
  $$ values ('Ana'::text) $$,
  'lets a user change their own display name'
);

-- When user A changes user B's display name, Then no row changes
select is_empty(
  $$ update public.profiles set display_name = 'Hack' where id = (select id from ids where name = 'b') returning id $$,
  'does not let a user change another user''s display name'
);

-- When user A sets their own role to admin, Then the database refuses
select throws_ok(
  $$ update public.profiles set role = 'admin' where id = (select id from ids where name = 'a') $$,
  '42501',
  null,
  'does not let a user make themselves admin'
);

-- When user A reads the role column, Then the database refuses
select throws_ok(
  $$ select role from public.profiles $$,
  '42501',
  null,
  'does not let a user read the role column'
);

select is(public.is_admin(), false, 'is_admin is false for a user');

-- Given user A owns a public song and user B owns none
reset role;
insert into public.songs (owner_id, title, format, source, visibility)
values ((select id from ids where name = 'a'), 'Pública', 'abc', 'X:1', 'public');

-- Given an anonymous visitor, Then only authors of public songs are listed
select pg_temp.logout();
select results_eq(
  $$ select display_name from public.profiles where id = (select id from ids where name = 'a') $$,
  $$ values ('Ana'::text) $$,
  'lets an anonymous visitor read the name of a public author'
);
select is_empty(
  $$ select id from public.profiles where id = (select id from ids where name = 'b') $$,
  'hides users with no public song from an anonymous visitor'
);
select throws_ok(
  $$ select created_at from public.profiles $$,
  '42501', null,
  'does not let an anonymous visitor read signup times'
);
select is(
  has_function_privilege('anon', 'public.set_updated_at()', 'execute'),
  false,
  'does not let clients execute trigger helpers'
);

-- Given postgres makes user B an admin, When B checks, Then is_admin is true
reset role;
update public.profiles set role = 'admin' where id = (select id from ids where name = 'b');
select pg_temp.login((select id from ids where name = 'b'));
select is(public.is_admin(), true, 'is_admin is true after postgres sets the role to admin');

select * from finish();
rollback;
