# The engine: rooms, saves, and the tools

## What this is

What makes 156 rooms one world without loading screens, and everything that checks it. How to *use* it for a room is in [../engine.md](../engine.md). Files, all under `src/prototypes/underloom/`: `world/{stream,room,doors,works,worker,bake,kit,shapes,atlas,types,palettes,ride,fall}.ts`, `game/*`, `areas/mason.ts`, `fauna/{nav,society}.ts`, `sim/cycle.ts`; and `tools/underloom/`.

**How it fits together.** The plan (`world/plan/`, plain data) becomes a graph (`atlas.ts`). `stream.ts` asks which rooms the hero may see or enter next: this one, all one door away, two behind an open arch. Each goes to one of two workers (`works.ts`, `worker.ts`), which runs the room's `shape`, bakes its light into the corners of the faces, builds the collision tree and hands back plain arrays (`bake.ts`). The page turns those into meshes in slices of 5 ms (`room.ts`), then runs the room's `live`: animals, items, scripts. A door lifts only when the room behind it is ready (`doors.ts`). A room nobody needs falls asleep, and after about 25 s is dropped, with all that was added through its `r`.

**Over an edge.** One fall costs one stitch and ends on ground that stays. A room is entered by its doors, or by any gap somebody finds and lands on their feet beyond (`World.cross` in `stream.ts`): an open room from the side or from above, up to 40 m down (`LEAP`); a closed one only from the side, never through its lid or on its rafters. That keeps the shortcuts for skill (Eaves, Arch, Gutters, Roost, Weathercock, Crown Stair to Moorhead, Row End to Shed, Armfoot to Dents, the town's gap into the hoist) and sends back whoever comes down on a roof (from the Wind Gap to the Turning Stair, Drying Loft to Samplebook, the Yard to the Press). Anybody else more than 8 m under the last ground (`LOST`), or under the room's own bottom, is `astray`: `Player.rescue` fetches them. Whoever's flight leads into a room that may be entered like that is let fly there, and what one sinks under an open hat on such a way is no fall (`leads`). In that air, and in another room's, they are its `guest`, and the bottom of the room they left doesn't count. The place to come back to is never learnt during a fall (it was: five stitches in a row in the Lint Gate and the Gutters), and if its floor has gone it is the nearest door of the room. In the Crown a second stitch is lightning: the bus's `hit` says `shock`.

**A designed drop** tells the rule so by being a door: `kind: 'drop'` in the plan and, in `places.ts`, `face: 'down'` at the floor of the upper room, plus `atB` and `faceB: 'up'` at the ceiling of the lower one if their boxes don't touch. `cross` asks the doors first, and one counts across its opening (2 m round it) and all the way between its two ends.
Up to 12 m apart the engine boards the sides of the way by itself; further is a `Fall` with a path of its own in `ways` (`world/fall.ts`, like `kr-fall`). A hole in the scenery without a door leads through the lid of a closed room: a stitch, and back to the top.

**Saves** (`game/save.ts`): three slots in localStorage. In them: events, stitches, keys, items taken, latches, and each room's own small notes (`r.get`, `r.set`). Never positions of animals: their numbers live on in `world/life.ts`. A changed layout of the save needs a step in `save.ts` that brings older ones over.

## Where it stands

- Works: the hero walks 254 of 272 ways through 144 rooms by itself without one room complaining ([road.md](road.md)). Doors, lifts, drops, saves in the proof region.
- All tools ran from a clean clone with nothing of this machine's, on Linux, with Playwright fetched by `browser.mjs --install`. **On Windows and macOS nobody has tried them**: paths, processes and lock files were written with them in mind.
- **A small leak, not found yet:** `rooms.js` through 13 rooms and back leaves 194 geometries, through 52 rooms 338, from 142 at the start. Objects in the scene and memory of our own don't grow. Either models kept on purpose, or about four per room that nobody disposes of.
- **Never measured: a real graphics card, a phone, memory over an evening.** Everything here was drawn in software, at a picture every second or two.
- Last results, 26 December, after all changes: `ui-check.mjs`, every part, 342 of 342; `systems` 30 of 30; `people` 0 wrong of 19; `audio` 71 fine; `ecology` ran through, the animals eat, breed, hunt and sleep; `world.js --visits 2` and `saves.js --visits 4` nothing failed; `plan.mjs` OK; `whole.mjs --build` passes. **Fails:** `teasel.js` (a Teasel no longer rides a Fleece; why isn't known).

## What I was in the middle of

The last 18 ways of the road, then memory over a long game, then speed on a real machine. On the new machine I would turn that round, as the first hour can change plans:

1. Play it in Chrome for twenty minutes: `npm run dev`, `#/underloom?debug=1`. **B** opens the workbench, which shows pictures a second and draws.
2. `checks/frames.js` for the largest room of every region, in the window's real size.
3. Hitches when a door opens: `--stalls 5`, and Chrome's own Performance panel while running down the Toll Road.
4. If it is slow: draws first (aim under 200 a picture), then the lines the world is drawn at (Settings, Picture sharpness), then lamps with moving parts, then grass and lint. If it hitches: look for shaders compiled late (`compile` in the trace) and big textures sent at once.
5. An hour through forty rooms with the Memory panel open. A room that stays is one whose `live` added something past its `r`.

## How to work on it

First once: `node tools/underloom/browser.mjs --install`, then `node tools/underloom/browser.mjs`, which must name your graphics card. If it says software: `UNDERLOOM_HEADED=1`. Times are from four busy cores without a card.

| Question | Command, after `node tools/underloom/` | Time |
| --- | --- | --- |
| Does it compile? | `types.mjs [part of a path]` | 10 s, then 3 |
| Does a commit compile without what's only on my disk? | `whole.mjs [commit] [--build]` | 20 s, with build 30 |
| Can the game be finished, can one get stuck? | `plan.mjs` (`--walk`, `--space`) | 2 s |
| Is a room sound: holes, doorways, marks, cost? | `room.mjs thrums.heap` or `room.mjs thrums --brief` | 3 s, 12 a region |
| What does it look like? | `shot.mjs --room moth.hem --door mo-1 --out out/a.png` (`--cam ~4,3,8 --look ~0,1,0`) | 30 s |
| What does a player see of it? | `album.mjs --out out/heap thrums.heap thrums.stair:th-2>th-3` | 60 s |
| Can one walk from every door to every other? | `shot.mjs --room dye.woad --script tools/underloom/checks/through.js --query "rooms=dye&part=1/4&knows=running+catch"` | 90 s a part |
| Why can't it go *there*? | `checks/way.js`, `checks/road.js`: see [road.md](road.md) | 1 min, 10 min |
| How fast is it? | `shot.mjs --eyes --size 1920x1080 --lines 1080 --room selvage.town --script tools/underloom/checks/frames.js` | 10 s a room |
| Where does a hitch come from? | `shot.mjs --eyes --room thrums.heap --script <what to do> --stalls 5` | 1 min |
| Which of our functions cost most? | the same with `--profile` | 1 min |
| Do rooms give their memory back? | `shot.mjs --room selvage.undercroft --lines 90 --script tools/underloom/checks/rooms.js --query "part=1/3&budget=240"` | 90 s |
| Doors, rides, saves, twice round | `shot.mjs --room proof.porch --script tools/underloom/checks/world.js --visits 2` | 1 min |
| Menus, talk, touch, pad | `ui-check.mjs menu,lens` or `all` | 1 min a part |
| Moves; growing | `scripts/test-underloom-move.mjs`, `scripts/test-underloom-grow.mjs` (not in tools) | 2 min |

A script for `shot.mjs` is the body of a function that has `g` (the game), `T` (three) and `drive`. It runs on a bundle of the files as they were at the start. Without `--out` or drawing in it, it is *blind*: no picture, about ten times as fast.

## Learnt the hard way

- Playwright's small headless Chromium never reaches a graphics card; `browser.mjs` tries the whole one, then Chrome, then Edge.
- "Page crashed" together with exit 124 is no crash: it is your own `timeout`, which on Windows ends the browser's processes first, and the tool still gets to say what it saw. The queue counts towards it too. Without a limit the town stands in Firefox in 13 to 17 s and keeps under 900 MB (27 December).
- `requestAnimationFrame` stops in a hidden tab: numbers from a window behind another mean nothing.
- **The card's process has to be spared as well.** `doors.mjs` gives its time beside the page's. Three things held it up for 25 to 45 ms each at the first doors: lists sent but never drawn with (it takes them only at the first draw: `loads` in `Outside` draws a triangle with each), small sizes of a stack of sheets left to it (`sheetsOf` makes them), and shaders warmed with other kinds of lists than the real ones (`samples()` in `world/vistas.ts` now has the real kinds; keep them alike).
- **A solid is only its skin.** Past it there is room, and from inside every wall looks like one to hold on to. So: `solids.buried(point)` says whether a point is inside something; `skin()` in `player/player.ts` puts back whoever came through a skin into one; the hands take no face from behind (`walled` in `player/moves.ts`). A rope may be tied to the middle of a post: `solids.outside` finds where it comes out, and nobody is hung or stood nearer than that. The unseen sides of a closed room (`panes`) stop bodies but no ray: before offering something to go to, ask `solids.gated` too.
- A shape must give the same result every time and import no game code. If it does, the worker's bundle breaks, and only the console says so.
- Add things through `r` and `r.game`, or they outlive their room.
- `plan/layout.mjs` writes `world/plan/places.ts`, all of it. Don't run it to have a look.
- `scripts/thumbs.mjs` (the site's cards) looks for Playwright by itself: `NODE_PATH=~/.cache/underloom-playwright/node_modules`.
- With several people in one checkout use `npx vite --config tools/underloom/vite.mjs`, or every save of anybody's reloads your game.

## Against the bar

1. Nobody has seen it run fast, so nobody knows whether it feels good. 2. One can be made to wait at a door: several rooms take over 1.5 s to make (`room.mjs` says which). 3. 18 ways and 32 things the walker can't get to. 4. `drive.js` is over a thousand lines and hard to change without breaking somebody's way.
