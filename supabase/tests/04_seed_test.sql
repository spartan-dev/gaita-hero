begin;
select plan(3);

-- Given the local seed, Then an admin and the four public demos exist
select results_eq(
  $$ select p.role from public.profiles p join auth.users u on u.id = p.id where u.email = 'admin@gaita.local' $$,
  $$ values ('admin'::text) $$,
  'seeds an admin profile'
);

select results_eq(
  $$ select count(*) from public.songs where visibility = 'public' and not hidden_by_admin $$,
  $$ values (4::bigint) $$,
  'seeds the four demos as public songs'
);

select is(
  (select encrypted_password from auth.users where email = 'admin@gaita.local'),
  '',
  'seeds the admin without a password'
);

select * from finish();
rollback;
