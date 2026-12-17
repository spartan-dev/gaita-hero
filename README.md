# Gaita Hero

Gaita Hero is a practice tool for the German medieval bagpipe (Dudelsack A/G).
It turns ABC or MusicXML sheet music into a scrolling fingering tablature, with one lane per hole.

The design lives in the Obsidian vault, in the `Gaita Hero` folder (`01-design.md`).

## Requirements

- Node.js 20 or later.
- npm.

## Commands

| Command | Action |
| --- | --- |
| `npm install` | Installs the dependencies. |
| `npm run dev` | Starts the development server at http://localhost:3000. |
| `npm test` | Runs the unit tests with Vitest. |
| `npm run lint` | Runs ESLint. |
| `npm run build` | Builds the app for production. |

## Database

The song library uses Supabase. The local stack runs in Docker.

| Command | Action |
| --- | --- |
| `npm run db:start` | Starts the local Supabase stack. Studio opens at http://127.0.0.1:54423. |
| `npm run db:test` | Runs the pgTAP tests in `supabase/tests/`. |
| `npm run db:reset` | Recreates the local database from the migrations and the seed. |
| `npm run db:types` | Writes the TypeScript types of the schema to `src/lib/supabase/database.types.ts`. |
| `npm run db:stop` | Stops the local stack. |

The local ports are in the 5442x range, so the stack can run next to another Supabase project.

### Local seed

`supabase/seed.sql` runs on `npm run db:reset`. It is for local use only.
It creates the admin `admin@gaita.local` with no password, and the four demos as public songs.
To sign in as the admin locally, request an email code and read it in Mailpit at http://127.0.0.1:54424.

### Roles and access rules

- The database enforces every rule with row-level security and column privileges. The UI only hides buttons.
- A user reads public songs and their own songs. A user writes only their own songs.
- An admin also reads hidden public songs. Private songs stay with their owner, admins included.
- A score that an admin hid cannot be public again as an exact copy, from any account. The block stays when the owner edits or deletes the hidden song. It ends when an admin unhides the song.
- Clients cannot write `owner_id`, `hidden_by_admin`, `hidden_reason` or `profiles.role`.
- An anonymous visitor sees only the profiles of authors of public songs, and only `id` and `display_name`.
- Clients cannot read `profiles.role`. Select explicit columns from `profiles`, because `select *` fails.
- An admin hides, unhides or deletes songs only through `admin_hide_song`, `admin_unhide_song` and `admin_delete_song`. Each call writes a row to `moderation_log`.

### Make a user an admin

The app cannot make an admin. Run this SQL as the database owner, in the Supabase SQL editor of the project:

```sql
update public.profiles set role = 'admin' where id = '<user uuid>';
```

Find the user uuid under Authentication > Users.

## Structure

- `src/lib/player/` holds the pure player logic: parsers, timeline, instruments, settings and the audio engine.
- `src/components/player/` holds the React player UI.
- `src/app/play/` is the scratch player page.

To test on a phone or an iPad on the same network, run `npm run dev -- -H 0.0.0.0`.
Then open the network address that the server prints.
