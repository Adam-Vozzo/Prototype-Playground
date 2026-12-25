# Underloom tools

- `shot.mjs`: take pictures of the game or drive it from a script without a GPU. The header comment lists the options.
- `pink.mjs <region>[.room]`: stands in every door and in the middle of a room, with the whole outside round it, and says what is bare below the horizon (the most is 0) and which floor edges look like card. No browser.
- `anatomy/far.mjs [region]`: makes what one sees of the open rooms from elsewhere out of the rooms themselves. Run it when a room's big shapes have changed. No browser, a minute for all.
- `loose.mjs [region[.room]]`: what hangs in the air, in the rooms (`--in`) and in the land and works round them (`--out`). No browser. Ends with 1 if anything does.
- `stations.mjs out.jpg "room@x,y,z>x,y,z@...;room@..."`: the hero stands where a score says and looks where it says, through the game's own camera; one numbered sheet. A minute.
- `look-sheet.mjs`: frames from every area with their light measured against the targets in the art research, and a sheet of every painted texture.
- `kit-sheet.mjs <region> pieces|paints|rooms`: every building piece, paint and test room of a region, with its size and cost. What it draws is in `kits/<region>.ts`, which is also the best example of how to call the pieces.
- `fauna-sheet.mjs` and `folk/sheet.mjs`: contact sheets of an animal or a person in any pose, without loading the game.
- One folder per modelled character: `paint.py` draws the 256 px atlas, `build.py` makes the GLB with Blender 5.3.

Blender runs as a Python module, so no app is needed:

```bash
python3 -m venv /tmp/blender && /tmp/blender/bin/pip install bpy==5.3.1 numpy pillow
```

```bash
/tmp/blender/bin/python tools/underloom/Ravel/build.py
```

## Checks

These drive the real game in a headless browser. Start the dev server first (`npm run dev`); if it isn't on the default port, say where with `UNDERLOOM_URL`. Up to three browsers run at once and the rest wait their turn.

| Check | Covers |
| --- | --- |
| `scripts/test-underloom-move.mjs` | How the hero moves, fights and is framed, on a bare course |
| `checks/sampler.js` | Every course in the Sampler can be finished |
| `checks/systems.js` | Fire, oil, water, shocks, the Beat, sleep, death, jobs |
| `checks/ecology.js` | The Terrarium left alone, then how each animal hunts, flees and fights |
| `checks/people.js` | Every conversation and errand in Selvage |
| `checks/saves.js` | Health, food, jobs and the Nib in your arms after a reload (`--visits 4`) |
| `checks/world.js` | The proof region: every kind of door, a ride, a seal, twice round (`--room proof.porch --visits 2`) |
| `checks/through.js` | The hero from door to door through any rooms of the game, or along a whole road through it. Its hands and feet are `drive.js`; ways it can't think of are in `ways/<region>.js` |
| `checks/road.js` | The whole game in the order it is played, and a list of the rooms and doors where that stops (`--room thrums.heap --keep road.json`, again and again: about 25 sittings; `--query seed=3` for somebody more curious) |
| `checks/audio.js` | Every sound is audible, doesn't clip, and ends |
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
