# AGENTS.md

Notes for AI coding agents (Claude Code, Codex, etc.) working on this repo. Human-facing docs are in `README.md`.

## What this is
A phone PWA for daily guitar practice. It shows the current week's plan (from `plan.json`), with a block timer, a metronome, chord diagrams, a fretboard reference and a practice log. Plain HTML/CSS/JS: no framework, no build step, no dependencies, no tests.

- Live site: https://piotr-kaczmarski-java-dev.github.io/guitar-practice-app/ (GitHub Pages, `main` branch, repo root; `.nojekyll` keeps Pages from processing files).
- Repo: `git@github.com:piotr-kaczmarski-java-dev/guitar-practice-app.git`

## This repo is PUBLIC
Put only practice content and app code here. Never commit personal info, the user's practice log, or anything from the private coaching repo's `profile.md` / `practice/log.md`.

## Sister repo: guitar-path (private)
`git@github.com:piotr-kaczmarski-java-dev/guitar-path.git`, usually checked out next to this one as `../guitar-path/`. It's the coaching system: roadmap, theory, technique, songs, weekly plan, and the user's log. Its `CLAUDE.md` makes Claude act as a guitar coach.

- At each weekly check-in (`/checkin` in guitar-path), the coach rewrites `practice/current-plan.md` there **and** rewrites `plan.json` here to match, then commits and pushes this repo.
- The `reading` entries in `plan.json` (e.g. `theory/01-fretboard.md`) name lessons from guitar-path. Copies of guitar-path's `theory/` and `technique/` live in `lessons/` here, so the app can show them; refresh them with `./sync-lessons.sh` at each check-in. Only those two folders are copied: never copy `profile.md`, `practice/` or anything else from guitar-path.
- The user copies their week's log from the app ("Copy this week's log") and pastes it to the coach at check-in.

## Files
- `index.html`: static layout; all content is filled in by `app.js`.
- `app.js`: everything (one block scope). Sections: storage, dates, progress (day unlocking), plan helpers, audio, drawing, lesson reader, timer, metronome, log, day switching, boot.
- `style.css`: styles. Colours in CSS variables at the top.
- `plan.json`: the current week. Format documented in `README.md`.
- `sw.js`: service worker. App shell is cache-first; `plan.json` and `lessons/` are network-first.
- `lessons/`: copies of guitar-path's lessons (`theory/*.md`, `technique/*.md`). Don't edit them here; edit in guitar-path and re-sync.
- `sync-lessons.sh`: copies those lessons in from `../guitar-path` (or a path given as the first argument).
- `manifest.json`, `icons/`: PWA install metadata.

## Rules when changing things
- **Changed `index.html`, `app.js`, `style.css` or anything in the `SHELL` list?** Bump `VERSION` in `sw.js` (`v2` → `v3`…), or phones keep the old cached copy. Not needed for changes to only `plan.json` or `lessons/`.
- **Changed `plan.json`?** Validate it: `python3 -c "import json;json.load(open('plan.json'))"`. Check that every chord a block's text mentions is in that block's `chords` (for that day's variant) and in `chordLibrary`, or its diagram won't show. Check day variants cover every day `1..days`.
- **Don't break saved logs.** Logs live only on the user's phone in `localStorage`; changing their shape can lose data. Stay backward compatible.
- Check syntax with `node --check app.js`. No browser is guaranteed; test logic in isolation with Node if needed, and say what wasn't tested in the real app.
- Keep it dependency-free and offline-capable. Google Fonts is the only external request (cached by the service worker).

## Behaviour worth knowing
- **Day variants:** a block with `variants` is merged with the first variant whose `days` includes the current day (falls back to the last variant). A variant can override any field (`name`, `tip`, `body`, `chords`, …).
- **Today's chords** = union of `chords` across today's core and extension blocks; if none, all of `chordLibrary`.
- **Day progression (since 2026-12-20):** days are *not* calendar-based. Day N+1 unlocks only when day N is logged (any number field non-empty or any checkbox ticked) **and** it's a later calendar date than day N's log date. Skipped calendar days don't count. Locked days are disabled buttons. The app opens on the highest unlocked day; it's computed at load only, so logging never swaps the lesson mid-session.
- **Log storage:** `localStorage['gp-log']` = `{ [week]: { [day]: { <logFieldId>: value, saved: "<locale string>", date: "YYYY-MM-DD" } } }`. `date` is set on first input for that day. Entries without `date` (from before 2026-12-20) are treated as logged on `start + day - 1`.
- **Lesson reader:** paths matching `theory/…md` / `technique/…md` in `reading` become `#lesson:<path>` links. The reader is a full-screen overlay driven by that hash; it renders Markdown with a small built-in renderer in `app.js` (headings with GitHub-style ids, paragraphs, lists, tables, code blocks, quotes, rules, bold, italic, code, links). Links between lessons open in the reader; links to guitar-path files that aren't copied show as plain text. If a lesson uses new Markdown syntax, extend the renderer.
- **Backup/restore:** "Copy backup" copies the whole `gp-log` JSON; Restore merges it back per week.
- A new week means a new `week` number in `plan.json`; its log is stored separately and starts at day 1.
