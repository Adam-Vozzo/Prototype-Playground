# Keeping the owner's progress page up to date

The page is a private claude.ai artifact of the owner's: ask them for its link (this repository is public, so it isn't written here). `get_artifact` gives its slug, `S` below.
It needs tools called `mcp__claude-artifacts__db_write`, `db_list`, `db_get`, `upload_asset`. Without them, write `docs/underloom/PROGRESS.md` instead: what a player can do now, what's next, three pictures.
Write a row and the open page changes by itself within a second or so. Never republish for content.

**Rules.** Plain English, for a designer: no file names, code words, people's names or paths. Only things that are true.
Stamp every write with `"at"` = real time now: `date -u +%FT%RZ`. Don't estimate it: a time in the future reads as "just now" until the clock catches up. The page shows its age, and flags a working agent as quiet after 30 minutes.

**Versions.** New row: `op:"set"`, no `ifVersion`. Existing row: `op:"merge"` with only the fields that change, plus `ifVersion`.
Each write to a row adds 1 to its version. Lost count? Guess: the refusal says `"version": N`; resend with N. Several ops fit in one call (all or none).

## An agent (one row each; the agent can keep its own row)
`{"slug":S,"ops":[{"op":"set","path":"agents/moss-cellar","data":{"job":"Moss Cellar builder","doing":"Laying out the first rooms.","state":"working","since":"2026-12-25T09:00Z","at":"2026-12-25T09:00Z"}}]}`
Later: `{"op":"merge","path":"agents/moss-cellar","ifVersion":1,"data":{"doing":"Adding the hidden shortcut.","at":"..."}}`
`state`: `waiting` `working` `checking` `done` `stuck`. Done agents fold away; delete a row only if it was a mistake.

## Something finished (one new row, never edited, so no version needed)
`{"op":"set","path":"feed/0925-first-boss","data":{"title":"The first boss can be fought","detail":"One sentence on what it means for a player.","by":"Boss builder","at":"...","pic":"/_blob/..."}}`
Several pictures: `"pics":[{"pic":"/_blob/...","say":"The low racks at dusk"},{"pic":"..."}]` instead of `pic`. `say` is the caption; without it the row's title is used.

## The overall state (one row, `state/now`)
`{"op":"merge","path":"state/now","ifVersion":N,"data":{"now":"One sentence: what is happening.","note":"Optional second one.","stages":{"1":{"done":2}},"at":"..."}}`
- `stage`: 1 to 5, the current one. Earlier stages count as finished without further edits.
- `stages.N`: `done`, `of`, `unit` ("studies", "rooms"). Merge touches only what you send. `done` may be a fraction. With no `of`, a stage counts as 0% until it is over.
- For stage 4, `"4":{"auto":true}` counts it from the world rows instead: in the game, out of all. Stage 5 can use `"auto":"checked"`.
- `stages.N.share`: how much of the whole it is (now 10, 10, 15, 50, 15: a rough guess, and the page says so; change it if the plan says otherwise).
- `aims`: `region`, `creature`, `boss`, `ability`, `story`: planned counts as text ("about 10"), shown until those rows exist.
- `numbers`: `hoursBuilt`, `hoursPlanned`, `roomsBuilt`, `roomsPlanned`. Living species are counted from the creature rows.

## A thing in the world (one row each)
`{"op":"set","path":"world/creature-nib","data":{"kind":"creature","name":"Nib","state":"game","line":"A thimble on two worried feet.","order":1,"pic":"/_blob/...","at":"..."}}`
`kind`: `region` `creature` `boss` `ability` `story`. `state`: `planned` `building` `game` `checked`.
Up to 50 rows fit in one call, so the whole plan can go in with one or two. Then `merge` only `state`, `pic` and `at`.
Add `"old":true` to things the prototype already had, so they don't count as new progress in `auto`.
A region row called `region-<plan id>` (`region-creel`) gets a "Rooms (spoilers)" link to that place's page in the plan.

## A question for the owner (banner across the top)
`{"op":"set","path":"decisions/map-size","data":{"ask":"Should the map be shown from the start?","why":"It changes how lost a player feels.","options":["Yes, as in Metroid Prime","No, find it"],"at":"..."}}`
When answered: `{"op":"delete","path":"decisions/map-size","ifVersion":1}`.

## A picture
1. Make it 16:9, about 960 wide, JPEG: `convert in.png -resize 960x -quality 82 out.jpg` (regions, creatures and so on are cropped to 4:3 around the centre).
2. `upload_asset {"slug":S,"files":[{"path":"/abs/out.jpg","name":"out.jpg"}]}`; it returns a `url`.
3. Put that `url` in the row's `pic`. Tapping it enlarges it, and the Pictures section collects every picture from feed and world rows by itself, newest first (by the row's `at`).

## The studies and the plan (rows in `docs/`, never written by hand)
Built by a script from the last commit: the four studies, the two prototype studies, `world.md`, every region in the plan, the map and the hour-by-hour journey. When any of those is committed:
1. `UNDERLOOM_PAGE=<slug> node tools/underloom/progress/docs.mjs`. It lists what changed and prints one ready `db_write_files` call, versions included. Lines starting `LOOK` are code words or rewordings that no longer fit: fix them in `FIX` or `AFTER` at the top of the script first.
2. Send that call as printed. If a version is refused, use the one the refusal names, and correct it in `sent.json` in its folder (underloom-progress, in the system's temporary folder); on a new machine every version is unknown the first time, so read them with `db_list` first.
3. the same with `--sent`, so the next run knows. Open pages change by themselves; nothing to republish.
A new study: add a line to `DOCS` (title, two plain sentences on what we took, what could not be opened).

## The 3-D map (files beside the page, not rows)
The game's own map drawing, with everything known. When rooms have moved, or the plan's words have changed:
1. `node tools/underloom/progress/map.mjs` writes `out/progress-map/map/*`. Lines starting `LOOK` need plain words in `words.mjs`.
2. `list_files`, then `publish_files` with the live version as `base_version` and only the files that changed, as `map/data.json` and so on. This is the one thing that does republish.
Its screen is `tools/underloom/progress/map/world.js` and `world.css`; the drawing is `ui/map/chart.ts`, so a change there reaches the page too.

The page's own source isn't in the repo; `read_artifact` gives it whole, if its look has to change.
