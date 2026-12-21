# Guitar practice

A small offline-capable web app (PWA) for daily guitar practice: a session timer that walks through the week's plan block by block, a metronome, chord diagrams, a fretboard reference and a practice log.

## How it works
- **`plan.json`** holds the week's plan. Update it each week; the app shows the new plan the next time it opens online.
- **`index.html`, `app.js`, `style.css`** are the app. No build step.
- **`lessons/`** holds copies of the coaching repo's `theory/` and `technique/` lessons. A path like `theory/01-fretboard.md` in the week's reading list becomes a link that opens the lesson inside the app. Refresh the copies with `./sync-lessons.sh` (reads `../guitar-path` by default).
- **`sw.js`** caches the app so it works offline. Bump `VERSION` in it when you change the app files (not needed for `plan.json` or `lessons/`, which are fetched fresh when online). Lessons are saved for offline use once opened, and this week's lessons are fetched in the background when the app loads.
- The practice log is stored in the browser on the device (`localStorage`). Use "Copy this week's log" for check-ins and "Copy backup" before switching phones.
- **Days unlock by logging, not by the calendar.** The next day's lesson opens once you've logged the previous day (any number or ticked box), starting the next calendar day. Skipped days don't count against you.
- The plan comes from the private coaching repo `guitar-path`: the weekly `/checkin` there rewrites this repo's `plan.json` and pushes it.

## Install on a phone
Open the GitHub Pages URL, then:
- **Android (Chrome):** menu → *Add to Home screen* / *Install app*.
- **iPhone (Safari):** Share → *Add to Home Screen*.

## Setting up on a new computer
Everything important is on GitHub, except the practice log, which lives on the phone.

1. Install `git`, `python3` (for the local server), optionally `node` (for `node --check app.js`) and Claude Code.
2. Add an SSH key to GitHub, then clone both repos side by side (the coach expects `../guitar-practice-app` next to `guitar-path`):
   ```sh
   mkdir -p ~/projects/ai && cd ~/projects/ai
   git clone git@github.com:piotr-kaczmarski-java-dev/guitar-path.git
   git clone git@github.com:piotr-kaczmarski-java-dev/guitar-practice-app.git
   ```
3. Open Claude Code in `guitar-path` for coaching (`/checkin` weekly) or in `guitar-practice-app` for app changes. Each repo's `CLAUDE.md` / `AGENTS.md` gives the agent the context it needs.
4. GitHub Pages is already set up (Settings → Pages → deploy from `main`, root). Nothing to do unless the repo is recreated.

**Back up the phone log too:** in the app, "Back up or restore all logs" → *Copy backup*, and keep it in a note or email. Losing the phone (or clearing browser data) loses the log otherwise. Check-in summaries are also saved in `guitar-path/practice/log.md`.

## Run locally
```sh
python3 -m http.server 8000
```
Then open http://localhost:8000.

## plan.json format
- `week`, `phase`, `title`, `subtitle`, `start` (YYYY-MM-DD), `days`
- `core` / `extension`: blocks with `name`, `min`, `tip`, `body` (HTML), optional `chords`. A block may have `variants` (each with `days: [..]`) to change by day; a variant overrides any of the block's fields. List every chord a block mentions in its `chords`, or the diagram won't show that day.
- `chordLibrary`: `{ "Em": { "frets": "022000", "fingers": "023000" } }`, low E → high E, `x` = muted.
- `chordTips`, `reading`: lists of HTML strings. In `reading`, any `theory/…md` or `technique/…md` path becomes a link to that lesson in `lessons/`.
- `fretboard`: `title`, `text`, `frets`, `marks` (`{ "fret": "note" }`).
- `log`: fields `{ id, label, type: "number" | "check", target?, short? }`.
