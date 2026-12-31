# Working on Midnight Wash together

Read [PLAN.md](PLAN.md), [BAR.md](BAR.md), `src/prototypes/midnight-wash/core/types.ts`, then your own files and whatever calls them. DESIGN.md for UI, GAMEFEEL.md for anything you play.

## Who owns what (inside `src/prototypes/midnight-wash/`)

| Job | Files |
| --- | --- |
| Paint | `paint/painter.ts`, `paint/materials.ts`, `paint/surfaces/generic.ts` |
| Sky & colour | `paint/mood.ts`, `world/sky.ts`, `world/far/` (distant skyline, mountains, sea) |
| Road | `world/road.ts`, `world/road/`, `world/signs.ts`, `world/world.ts`, `world/parking.ts`, `paint/surfaces/road.ts` |
| City | `world/places/inner*.ts`, `world/places/bayshore*.ts`, `paint/surfaces/city.ts` |
| Nature | `world/places/touge*.ts`, `world/places/coast*.ts`, `paint/surfaces/nature.ts` |
| Cars | `cars/`, `scripts/midnight-wash/cars/`, assets in `cars/` |
| Driving | `sim/`, `core/input.ts`, `fx/camera.ts`, `scripts/midnight-wash/test-*.mjs` |
| Run & interface | `run/`, `ui/`, `game.ts`, `index.ts`, `style.css` |
| Effects | `fx/fx.ts`, `fx/` except the camera |
| Sound | `audio/` |

Shared: `core/types.ts`, `core/leg.ts`, `view.ts`, `dev/stage.ts`, `paint/mesher.ts` (add kinds in your own number range), `scripts/midnight-wash/shots.json`.
Small additions there are fine: make them with a precise edit (never rewrite the file), keep what others rely on working, and say so in your report. Need something in a file you don't own? Do it if it's a few obvious lines and nobody else is on it; otherwise say so in your report.

## Rules

- Everyone edits the same working tree at once. Never `git add`, commit, stash, checkout, reset or restore: the lead commits. Never run a formatter over files you don't own.
- A dev server is already up on http://localhost:5190 with hot reload off. Don't start or stop it. Photograph with `node scripts/midnight-wash/shots.mjs <folder> <shot…>` or
  `--json '{…}'` (a `Stage`, see `dev/stage.ts`). For anything longer, use `withPage` from `scripts/midnight-wash/browser.mjs`; it queues for the machine's 4 cores. Don't launch browsers any other way. Close what you open.
  Images go in your own folder under the scratchpad, never in the repo. **Look at the images** (Read tool), at full size, not only the sheet.
- If a page error comes from someone else's file, wait a minute and try again: they're probably mid-edit. Keep your own files compiling at every save, since a GLSL error in one surface file stops everything.
- `npx tsc --noEmit` must pass on your files before you finish.
- No new npm dependencies without a strong reason. No downloaded images, sounds or models: make everything. No real brands.
- Speed matters as much as looks: BAR.md has the budget. Chunks are built while driving, so a dresser should take under ~8 ms on a laptop; nothing allocates per frame.
- Clean up in `dispose()`: people open and leave prototypes.
- Work in a loop: photograph, name the worst thing, fix that, photograph the same view again, keep it only if it's better. Do at least six turns of that. "Works" is the start, not the end.
- Your report (it goes to the lead, not the owner): what changed, the two or three best pictures' paths, what's still weakest, anything you touched outside your files, anything you need from others. Under 250 words.
