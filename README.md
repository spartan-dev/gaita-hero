<div align="center">

# Gaita Hero

**Fingering tablature practice for the German medieval bagpipe (Dudelsack A/G).**

Paste a tune in ABC or open a MusicXML file. Gaita Hero turns it into a scrolling tablature with one lane per hole, a guide voice and a metronome.

![Next.js](https://img.shields.io/badge/Next.js-16-000?logo=nextdotjs)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6?logo=typescript&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-Postgres%20%2B%20RLS-3ecf8e?logo=supabase&logoColor=white)
![Vitest](https://img.shields.io/badge/tests-Vitest%20%2B%20pgTAP-6e9f18?logo=vitest&logoColor=white)
![License: MIT](https://img.shields.io/badge/license-MIT-blue)

![The Gaita Hero player while it plays a tune](docs/images/player-desktop.png)

</div>

## Features

- **Scrolling tablature.** Each hole has its own lane. A filled shape is a closed hole, and an outline is an open hole.
- **ABC and MusicXML.** The app reads repeats, first and second endings, ties, triplets and key signatures with modes.
- **Practice tools.** You can set the speed from 10 % to 150 %, use a metronome with a count-in, and loop a range of measures.
- **Guide voice and drone.** A synthesized reed plays each note. It can sound as a bagpipe in A or in G.
- **mp3 sync.** Load a recording, mark the first note, and play along. A slower speed keeps the pitch.
- **Transpose.** Auto transpose picks the shift with the fewest notes out of range.
- **Phone and iPad.** The layout fits small screens, with light and dark themes.

<table>
  <tr>
    <td><img src="docs/images/player-ipad-dark.png" alt="The player on an iPad in dark mode" width="420"></td>
    <td>
      <b>Shared song library (in progress)</b><br><br>
      Users sign up and upload songs. Each song is private or public, and the owner can change this at any time.<br><br>
      Admins can hide or delete public songs. Every admin action is logged.
    </td>
  </tr>
</table>

## Status

| Part | State |
| --- | --- |
| Player at `/play` | Done |
| Database: roles, private and public songs, moderation | Done (Supabase, 53 database tests) |
| Sign-in with an email code, public library, song page at `/songs/[id]` | Done (plan 3a) |
| Upload, "My songs", admin page | Next |
| Install as an app (PWA) and deploy | Next |

## Quick start

### What you need

| Tool | Version | Check |
| --- | --- | --- |
| Node.js | 22 or later | `node -v` |
| npm | 10 or later | `npm -v` |
| Docker Desktop | running | `docker info` |

Run `nvm use` in each new terminal from the project root. Run `nvm install` first if the version is missing.

The Supabase CLI comes with the project as an npm package.

### Install

```bash
git clone https://github.com/spartan-dev/gaita-hero.git
cd gaita-hero
nvm use
npm install
```

### Run (three terminals)

Open Docker Desktop first.

**Terminal 1: database**

```bash
npm run db:start
```

The first start downloads the Supabase images, which takes a few minutes. The stack keeps running in Docker after the command ends.

**Terminal 2: web app**

```bash
npm run dev
```

Open http://localhost:3000. The library is the home page. The free player is at `/play`.

To open the app on a phone or an iPad on the same Wi-Fi network, run `npm run dev -- -H 0.0.0.0`. Then open the "Network" address that the server prints.

**Terminal 3: tests**

```bash
npm test          # app unit tests (Vitest)
npm run test:integration   # app tests against the local stack
npm run db:test   # database tests (pgTAP)
npm run lint
```

### Stop

Press `Ctrl+C` in terminal 2, then run `npm run db:stop`. The local data stays.

## Environment

The app reads two public variables. It stops at startup with a clear message when one is missing.

1. Run `cp .env.example .env.local`.
2. Run `npx supabase status` and copy the "Publishable" key.
3. Paste the key into `.env.local` as `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.

`NEXT_PUBLIC_SUPABASE_URL` is `http://127.0.0.1:54421` for the local stack. The app has no service role key.

## Sign in

The app uses a 6-digit code that Supabase Auth sends by email. It has no passwords.

1. Open http://localhost:3000/login and enter an email address.
2. Open Mailpit at http://127.0.0.1:54424 and read the newest email.
3. Type the 6-digit code in the app. The code expires after one hour.

A new address creates an account. To sign in as the seeded admin, use `admin@gaita.local`.

## Pages

| Page | Use |
| --- | --- |
| `/` | The public library. Search by title. |
| `/songs/[id]` | Plays a saved song. The paste box is hidden. |
| `/login` | Sign in with an email code. |
| `/play` | The free player. Paste any ABC or MusicXML. |

A song that does not exist, a malformed id, and a private song of another user all show the same "not found" page.

## Local addresses

| Service | Address | Use |
| --- | --- | --- |
| Web app | http://localhost:3000 | The app. The player is at `/play`. |
| Supabase Studio | http://127.0.0.1:54423 | Look at the tables and run SQL. |
| Supabase API | http://127.0.0.1:54421 | The REST and Auth API. |
| Mailpit | http://127.0.0.1:54424 | Reads the emails that local Auth sends, such as sign-in codes. |
| Postgres | `postgresql://postgres:postgres@127.0.0.1:54422/postgres` | Direct database access. |

The ports are in the 5442x range, so the stack can run next to another Supabase project.
Run `npx supabase status` to see the local keys. They are the public Supabase demo keys. Never use them in a cloud project.

## Scripts

| Command | Action |
| --- | --- |
| `npm run dev` | Starts the development server on port 3000. |
| `npm run build` | Builds the app for production. |
| `npm start` | Runs the production build. |
| `npm test` | Runs the Vitest unit tests. |
| `npm run test:integration` | Runs the integration tests against the local stack. Start it first. |
| `npm run lint` | Runs ESLint. |
| `npm run db:start` | Starts the local Supabase stack. |
| `npm run db:stop` | Stops the local Supabase stack. |
| `npm run db:test` | Runs the pgTAP tests in `supabase/tests/`. |
| `npm run db:reset` | Deletes the local data and recreates it from the migrations and the seed. |
| `npm run db:types` | Writes the schema types to `src/lib/supabase/database.types.ts`. |

## Database and security

The database enforces every access rule with row-level security and column privileges. The UI only hides buttons.

### Roles

| Role | Can do |
| --- | --- |
| Visitor (no account) | Read public songs, and the display names of their authors. |
| `user` | Everything a visitor can do. Upload songs, edit and delete their own songs, and make each song private or public. |
| `admin` | Everything a user can do. Read hidden public songs. Hide, unhide or delete public songs, with a reason. Read the moderation log. |

### Rules

- Private songs stay with their owner, admins included.
- Clients cannot read or write `profiles.role`. Select explicit columns from `profiles`, because `select *` fails.
- Clients cannot write `owner_id`, `hidden_by_admin` or `hidden_reason`.
- An admin acts only through `admin_hide_song`, `admin_unhide_song` and `admin_delete_song`. Each call writes a row to `moderation_log`.
- A score that an admin hid cannot be public again as an exact copy, from any account. The block stays when the owner edits or deletes the hidden song. It ends when an admin unhides the song.

### Make a user an admin

The app cannot make an admin. Run this SQL as the database owner, in the Supabase SQL editor:

```sql
update public.profiles set role = 'admin' where id = '<user uuid>';
```

Find the user uuid under Authentication > Users.

### Local seed

`supabase/seed.sql` runs on `npm run db:reset`. It is for local use only.
It creates the admin `admin@gaita.local` with no password, and the four demos as public songs.
To sign in as this admin, request an email code and read it in Mailpit.

## Project structure

```text
src/
  app/                   pages: library, login, songs/[id], play
  components/player/     React UI: tablature, side panel, controls, cards
  lib/player/            pure logic: parsers, timeline, instruments, audio engine, settings
  lib/supabase/          generated database types
  test/                  Web Audio test doubles
supabase/
  migrations/            schema, roles, row-level security, admin functions
  tests/                 pgTAP database tests
  seed.sql               local demo data
docs/images/             screenshots for this README
```

## Problems and fixes

| Problem | Fix |
| --- | --- |
| `Cannot connect to the Docker daemon` | Open Docker Desktop and wait until it runs. Then run `npm run db:start` again. |
| `port is already allocated` | Another program uses the port. Stop it, or change the ports in `supabase/config.jsonc`. |
| `npm run db:test` cannot connect | Start the stack first with `npm run db:start`. |
| `npx supabase migration new` waits and does nothing | The command reads SQL from the terminal. Press `Ctrl+D`, or create the file in `supabase/migrations/` by hand. |
| No sound in the player | Turn up the volume, turn off silent mode on the phone, then tap "Tocar" again. |
| Port 3000 is in use | Run `npm run dev -- -p 3001`. |

## Contributing

- Branch names: `type/kebab-case`, for example `feat/song-library`.
- Commits follow [Conventional Commits](https://www.conventionalcommits.org/), for example `fix(player): keep the loop on time`.
- Before you open a pull request, run `npm test`, `npm run db:test`, `npm run lint` and `npm run build`.

## License

Gaita Hero is open source under the [MIT License](LICENSE).
