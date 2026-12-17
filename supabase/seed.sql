-- Local development seed. Never run it against a cloud project.
-- It creates an admin (admin@gaita.local) with no password, and the four demos as public songs.
-- To sign in as the admin locally, request an email code and read it in Mailpit (http://127.0.0.1:54424).
-- The "-- demo:" comments hold the parser counts; src/lib/supabase/seed.test.ts checks them.

insert into auth.users (
  id, instance_id, aud, role, email, encrypted_password, email_confirmed_at,
  created_at, updated_at, raw_app_meta_data, raw_user_meta_data,
  confirmation_token, recovery_token, email_change_token_new, email_change
) values (
  '00000000-0000-4000-8000-000000000001', '00000000-0000-0000-0000-000000000000',
  'authenticated', 'authenticated', 'admin@gaita.local',
  '', now(),
  now(), now(), '{"provider":"email","providers":["email"]}', '{}',
  '', '', '', ''
);

insert into auth.identities (id, user_id, provider_id, identity_data, provider, created_at, updated_at, last_sign_in_at)
values (
  gen_random_uuid(), '00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000001',
  '{"sub":"00000000-0000-4000-8000-000000000001","email":"admin@gaita.local"}', 'email', now(), now(), now()
);

update public.profiles
set role = 'admin', display_name = 'Gaita Hero'
where id = '00000000-0000-4000-8000-000000000001';

-- demo: Skudrinka 2 notes=170 measures=16
insert into public.songs (owner_id, title, format, source, visibility, note_count, measure_count)
values ('00000000-0000-4000-8000-000000000001', 'Skudrinka 2', 'abc', $abc$X:4
T:Skudrinka 2
C:Trad.
M:C
L:1/8
Q:1/4=100
K:Amin
|: BA Ae/d/ c/B/c dG | BA Ae/d/ c/B/c dB | GA Ae/d/ c/B/c dG | B A/G/ Ae A2 A2 :|
|: e/^f/g/a/ g/^f/e/d/ c3/2G/ c/d/B/G/ | BA A/G/e/d/ c3/2G/ c/d/B/G/ | e/^f/g/a/ g/^f/e/d/ c3/2G/ c/d/B/G/ | c/B/A/G/ dG A2 A2 :|$abc$, 'public', 170, 16);

-- demo: Danza de prueba notes=114 measures=32
insert into public.songs (owner_id, title, format, source, visibility, note_count, measure_count)
values ('00000000-0000-4000-8000-000000000001', 'Danza de prueba', 'abc', $abc$X:1
T:Danza de prueba
M:6/8
L:1/8
Q:3/8=80
K:Gmix
|: G2A B2c | d2e d2B | c2B A2G | A3 A2B |
G2A B2c | d2e f2e | d2B A2B | G3 G3 :|
|: g2f e2d | e2f g3 | a2g f2e | d3 d2B |
c2B A2G | A2B c2d | B2A G2A | G3 G3 :|$abc$, 'public', 114, 32);

-- demo: Escala de la gaita notes=18 measures=6
insert into public.songs (owner_id, title, format, source, visibility, note_count, measure_count)
values ('00000000-0000-4000-8000-000000000001', 'Escala de la gaita', 'abc', $abc$X:2
T:Escala de la gaita
M:4/4
L:1/4
Q:1/4=80
K:Gmix
G A B c | d e f g | a4 | a g ^f e | d c B A | G4 |]$abc$, 'public', 18, 6);

-- demo: Himno a la alegría notes=30 measures=8
insert into public.songs (owner_id, title, format, source, visibility, note_count, measure_count)
values ('00000000-0000-4000-8000-000000000001', 'Himno a la alegría', 'abc', $abc$X:3
T:Himno a la alegría
M:4/4
L:1/4
Q:1/4=100
K:G
|: B B c d | d c B A | G G A B |1 B3/2 A/ A2 :|2 A3/2 G/ G2 |]$abc$, 'public', 30, 8);
