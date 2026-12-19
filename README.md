# Guitar practice

A small offline-capable web app (PWA) for daily guitar practice: a session timer that walks through the week's plan block by block, a metronome, chord diagrams, a fretboard reference and a practice log.

## How it works
- **`plan.json`** holds the week's plan. Update it each week; the app shows the new plan the next time it opens online.
- **`index.html`, `app.js`, `style.css`** are the app. No build step.
- **`sw.js`** caches the app so it works offline. Bump `VERSION` in it when you change the app files (not needed for `plan.json`).
- The practice log is stored in the browser on the device (`localStorage`). Use "Copy this week's log" for check-ins and "Copy backup" before switching phones.

## Install on a phone
Open the GitHub Pages URL, then:
- **Android (Chrome):** menu → *Add to Home screen* / *Install app*.
- **iPhone (Safari):** Share → *Add to Home Screen*.

## Run locally
```sh
python3 -m http.server 8000
```
Then open http://localhost:8000.

## plan.json format
- `week`, `phase`, `title`, `subtitle`, `start` (YYYY-MM-DD), `days`
- `core` / `extension`: blocks with `name`, `min`, `tip`, `body` (HTML), optional `chords`. A block may have `variants` (each with `days: [..]`) to change by day.
- `chordLibrary`: `{ "Em": { "frets": "022000", "fingers": "023000" } }`, low E → high E, `x` = muted.
- `chordTips`, `reading`: lists of HTML strings.
- `fretboard`: `title`, `text`, `frets`, `marks` (`{ "fret": "note" }`).
- `log`: fields `{ id, label, type: "number" | "check", target?, short? }`.
