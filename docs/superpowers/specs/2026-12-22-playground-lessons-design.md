# Playground lessons: design

A **Learn** tab in the playground. Each lesson is a short scripted demo that drives the real UI: it clears the canvas, opens the right tab, moves a visible cursor to a real element and performs the action, with captions. Many small lessons, cheap to add.

## Decisions

1. **Learn tab.** A sixth sidebar tab beside Code, Library, Infra, History and Settings, using the existing `tabs.ts` pattern. Its content is a grid of pictured, named tiles (same `.tiles` / `.tile` look as Library templates). Clicking a tile starts that lesson.
2. **Lessons are data.** One JSON file per lesson in `packages/playground/src/lessons/<id>.json`, imported like `templates.ts` imports templates. One generic player in `packages/playground/src/learn/` runs the steps. No per-lesson code.
3. **Real UI, not a mock.** The player fires the same actions a user would: clicks real tab buttons, moves a fake cursor to real elements, replays Library drags with synthetic pointer events through the real handlers (`drop()` then `apply(edit)`), and types into CodeMirror. No video, no separate mock.
4. **Targets by attribute.** Steps name elements with `data-lesson="<area>:<name>"` (for example `library-item:load-balancer`, `tab:library`, `canvas`). Not CSS selectors, not coordinates. Library tiles and other targets gain these attributes.
5. **Interruptible.** A control bar shows icon buttons for Pause, Skip step, Captions and Stop, centred below the caption. Any real click or keypress during playback stops the lesson and leaves the canvas as it is.
6. **Nothing is lost.** Starting a lesson stashes the user's current text. Stop or finish offers "Restore my diagram".
7. **Captions.** A large caption at the top of the screen explains each step. Pace follows reading time, no audio. A "Captions" toggle in the control bar switches them off; the choice is saved in `localStorage` (`mariner.lessons.captions`) and also listed in Settings.
8. **Fully autonomous.** A lesson never waits for the user: it plays from start to end by itself. Any real click or key outside the control bar stops it (decision 5).
9. **Tile pictures.** A static hand-made icon per lesson, stored with the lesson. Not an automatic screenshot.
10. **Progress.** Finished lessons get a tick on their tile, saved in `localStorage`. No ordering or locking.
11. **History and share link.** Edits made by the player don't write the URL hash or add History versions. Stop or finish restores the user's own text and hash.
12. **Narrow screens.** Desktop-first. On a narrow viewport the Learn tab shows "Lessons need a wider screen" in place of tiles.

## Step vocabulary (first cut)

`clear`, `openTab`, `moveCursorTo`, `drag` (from target to target), `click`, `type`, `hover`, `choose`, `caption`, `wait`. A lesson is `{ id, title, icon, steps: Step[] }`.

## First five lessons

1. Add an object
2. Connect two objects
3. Change a connection's style and traffic
4. Edit via text
5. Save and share

## Out of scope

Audio, a lesson editor, mobile support.

## Verification

- **Unit tests:** every lesson file validates against the step schema.
- **`pnpm drive`:** plays each lesson headlessly, fails on console errors, fails if any `data-lesson` target is missing, and snapshots the final source text.
- **Cannot prove:** pacing, caption wording, how the cursor looks. A human has to watch those.
- No screenshot tests (project rule).
