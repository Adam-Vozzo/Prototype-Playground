# Underloom tools

They run on Windows, macOS and Linux with Node 22.18 or later, from the root of the repo. Those that look at the game need Playwright, which lives in a folder of your own and not in `package.json`:

```bash
node tools/underloom/browser.mjs --install
```

```bash
node tools/underloom/browser.mjs
```

The second says what they found: scratch folder, how many browsers at once, whether they reach the graphics card, which dev server. All of it can be changed by environment variables, listed at the top of [browser.mjs](browser.mjs). If a dev server for this checkout runs at port 5173 they use it, otherwise they start one of their own. Pictures go well in `out/`, which git ignores.

- `shot.mjs`: take pictures of the game or drive it from a script, with or without a graphics card. The header comment lists the options.
- `types.mjs [part of a path]`: the type check, in seconds after the first time. `whole.mjs [commit] [--build]`: does a commit compile by itself, without what is only on your disk?
- `plan.mjs`: plays the plan: can the game be finished, can one get stuck? `room.mjs <region>[.room]`: runs a room's shape without a browser and says what is wrong with it.
- `album.mjs`, `tour.mjs`, `eye.mjs`, `film.mjs`: several pictures in one run of the browser. `album.mjs` takes what a player sees in each room, unposed.
- `many.mjs`: several scripts for `shot.mjs` in one.
- `firefox.mjs`: the same places in Firefox and in Chromium side by side, then keys, mouse and a walk in both. `--freeze` measures instead how long loading takes and every freeze from the first flight to the town. `--script` runs a check there, as in handover/sound.md. Needs Playwright's Firefox too: `npx playwright install firefox` in the folder above.
- `vite.mjs`: a dev server that doesn't reload the page at every save, for when several work in one checkout: `npx vite --config tools/underloom/vite.mjs`.
- `pink.mjs <region>[.room]`: stands in every door and in the middle of a room, with the whole outside round it, and says what is bare below the horizon (the most is 0) and which floor edges look like card. No browser.
- `anatomy/far.mjs [region]`: makes what one sees of the open rooms from elsewhere out of the rooms themselves. Run it when a room's big shapes have changed. No browser, a minute for all.
- `loose.mjs [region[.room]]`: what hangs in the air, in the rooms (`--in`) and in the land and works round them (`--out`). No browser. Ends with 1 if anything does.
- `normals.mjs [region[.room] ...] [--json file]` checks each front-sided triangle in the static rooms against its lighting normals. Start with large areas where all three disagree. A fold or a deliberately softened surface can disagree too.
- `ground.mjs [region[.room]]`: where the ground one sees isn't the ground one stands on: the hero sunk into something drawn that carries nothing, or standing on what isn't drawn. No browser, eight minutes for all, so a few regions at a time. It can't see the `live` half: look at a hovering place in the game before mending it.
- `stations.mjs out.jpg "room@x,y,z>x,y,z@...;room@..."`: the hero stands where a score says and looks where it says, through the game's own camera; one numbered sheet. A minute.
- `look-sheet.mjs`: frames from every area with their light measured against the targets in the art research, and a sheet of every painted texture.
- `kit-sheet.mjs <region> pieces|paints|rooms`: every building piece, paint and test room of a region, with its size and cost. What it draws is in `kits/<region>.ts`, which is also the best example of how to call the pieces.
- `fauna-sheet.mjs` and `folk/sheet.mjs`: contact sheets of an animal or a person in any pose, without loading the game.
- One folder per modelled character: `paint.py` draws the 256 px atlas, `build.py` makes the GLB with Blender 5.3.

Blender runs as a Python module, so no app is needed:

```bash
python3 -m venv ~/blender && ~/blender/bin/pip install bpy==5.3.1 numpy pillow
```

```bash
~/blender/bin/python tools/underloom/Ravel/build.py
```

On Windows: `py -m venv %USERPROFILE%\blender`, and then `%USERPROFILE%\blender\Scripts\pip` and `%USERPROFILE%\blender\Scripts\python`. bpy wants the Python version its page on PyPI names.

## Checks

These drive the real game in a headless browser, from a bundle of the files as they are when the run starts: what is saved meanwhile doesn't disturb it. Only so many browsers run at once and the rest wait their turn. How long each takes: [handover/engine.md](../../docs/underloom/handover/engine.md).

| Check | Covers |
| --- | --- |
| `scripts/test-underloom-move.mjs` | How the hero moves, fights and is framed, on a bare course |
| `checks/sampler.js` | Every course in the Sampler can be finished |
| `checks/systems.js` | Fire, oil, water, shocks, sleep, death, jobs |
| `checks/ecology.js` | The Terrarium left alone, then how each animal hunts, flees and fights |
| `checks/people.js` | Every conversation and errand in Selvage |
| `checks/saves.js` | Health, old saves, jobs and the Nib in your arms after a reload (`--visits 4`) |
| `checks/world.js` | The proof region: every kind of door, a ride, a seal, twice round (`--room proof.porch --visits 2`) |
| `checks/through.js` | The hero from door to door through any rooms of the game, or along a whole road through it. Its hands and feet are `drive.js`; ways it can't think of are in `ways/<region>.js` |
| `checks/road.js` | The whole game in the order it is played, and a list of the rooms and doors where that stops (`--room thrums.heap --keep road.json --visits 30 --lines 300`; `--query seed=3` for somebody more curious) |
| `checks/way.js` | A few ways or things only, with what the walker tried at each, for mending the road |
| `checks/rooms.js` | Going through fifty rooms and back: does it give back the memory it took? |
| `checks/frames.js` | Pictures a second, times, draws and triangles, room by room. Only on a machine with a graphics card |
| `checks/audio.js` | Every sound is audible, doesn't clip, and ends |
| `fate-ways.mjs` | The ways the Thread of Fate lies along, walked by the real hero in Node: `fate-ways.mjs drifts` walks a region's again after its rooms have changed, `--side` with the rooms beside the road, `--check` says which stored ones no longer fit |
| `fate-each.mjs` | One table: is there a thread in every room of the road, how soon, and does it stay? `--doors` by every door one can have come in by, `--back` for "Go back for them" |
| `checks/corners.js` | "Go back for them" from the last row to tying off, by the thread alone, talks and all. `checks/last-row.js`: the panel there, for looking at |
| `life-road.mjs` | Who lives along the main road, room by room, and the longest stretches with nobody. In Node. `--report` makes the tables of `docs/underloom/handover/quiet.md` |
| `checks/fate-rooms.js` | Rooms with something to be worked out, and fights: played by the thread alone. `checks/fate-tuning.js` for the Tuning Room, `checks/fate-follow.js` from goal to goal, `checks/fate-shots.js` for looking at any room by any door |
| `plan/fate.mjs` | The goals the thread recommends, followed over the plan from the town to the end. `story/fate.mjs`: what the town says at each of them |
| `films/fate.js` | The thread from Quillon to Wray, at the hero's eye; `fate-sheet.mjs` puts the pictures on one sheet |
| `checks/fate-gift.js` | How one comes by it: the reward, an old save, the Lens up and down. `checks/fate-look.js`: how soon it is there |
| `ui-check.mjs` | Menus, talk, Lens, bench, touch, gamepad, and four screen sizes |

```bash
node scripts/test-underloom-move.mjs
```

```bash
node tools/underloom/shot.mjs --area sampler --script tools/underloom/checks/systems.js
```

```bash
node tools/underloom/shot.mjs --area selvage --hud --script tools/underloom/checks/people.js
```

```bash
node tools/underloom/ui-check.mjs all
```
