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

## Structure

- `src/lib/player/` holds the pure player logic: parsers, timeline, instruments, settings and the audio engine.
- `src/components/player/` holds the React player UI.
- `src/app/play/` is the scratch player page.

To test on a phone or an iPad on the same network, run `npm run dev -- -H 0.0.0.0`.
Then open the network address that the server prints.
