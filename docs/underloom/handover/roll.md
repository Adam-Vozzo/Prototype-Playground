# Handover: the Roll

## What this is
Nine rooms inside the finished cloth, the last stretch before the end. The score, which is the plan for all of it: `docs/underloom/score/roll.md`. The Reed has its own page, `reed.md`.
All in `src/prototypes/underloom/world/regions/roll/`: `wound.ts` (building kit: lining, beam, slab, flight, drape, bite), `west.ts` (outer) / `town.ts` (before) / `heart.ts` (stairs) / `names.ts` / `office.ts` / `core.ts` / `dance.ts` (rubbings) / `galleries.ts` / `presser.ts` (shapes, run in a worker), `index.ts` (what lives in each room), `woven.ts` (the woven people), `sheet.ts` and `station.ts` (the outer room's two walls as functions, and the picture on them), `palette.ts` (airs), `things.ts` (press, dance, lists, first cloth, wheel). Plan: `world/plan/roll.ts`. Check: `tools/underloom/checks/roll.js`. Hints for the walker: `tools/underloom/ways/roll.js`.

## Where it stands
All nine stand and can be played. Remade in December 2026, each with its own hour, colour and use of the cloth: outer (dusk), names (night), office (ten in the morning), core (noon), rubbings (nine in the evening), galleries (before dawn), presser (three in the afternoon), stairs (supper time), before (night). That was the last of them.
- **Every door to every other, walked by the real hero** (`through.js`) before the last dressing; walked again after it: before, office, presser. All walked again in December 2026 after the last four rooms were remade, nothing failed. (The Core's pole at (−14.7, 12, −3.8), which `through.js` couldn't stand on, was the rod of an old drape. It is gone.)
- **The check passes** (`checks/roll.js`): woven people move when unseen and stand when seen, the dance is won in 4 turns, the press costs one stitch.
- The scenes in names, office and Core (`story/last.ts`: `last.names`, `last.office`, `last.core`) were run by their author from door to end. `#truth` is set in names, `#row` in the Core.

| Room | Works | Missing |
| --- | --- | --- |
| outer | slit, stair, a station on both walls, the hole where the clock was; the crowd comes nearer unseen | the bench opposite with sandwiches; see below |
| galleries | four sheets across the room with holes in line, the first light at the end of them; the climb, its risers gnawed back layer by layer (`strata`), a lantern on it; the shelf through four arches, the running jump to the press | its animals |
| presser | the town on three lengths of cloth, puffed up at the top and flat at the bottom; rollers whose landing place glows 1.6 s before they come; the finished end of the cloth lies across the floor from ro-4 to the foot of the way up, and a lamp stands there | from ro-4 the lamp itself is behind the boiler: one follows the cloth |
| rubbings | the tent, the one light, a rose on the floor; the dance: look away and the set moves up, find the gap, win `partner` | lookers-on who come forward as one does well |
| before | night: a sky in cross-stitch with a seam over it, a square with a pump in rings of setts, ways of big stitches, street lamps, washing; five streets of lit windows, stall, bed, unpicking the stove | a chimney smoking in stitches; a light turned down in one window |
| names | ten ledges round a pit, the white tape, the reading, the seats filling one by one behind one's back | the steps behind one that stop when one stops |
| office | the fold, desk, files, stove, window, Mr Snell | the edge of the Reed in the window |
| core | the loose end as the way down, the hole and its noon, the sampler with its face to the door, thread, the rings of the beam's end on both end walls, the wheel goes on by one tooth | the picture leans over by itself, once in a game (`leant` in the room's memory) and never with less movement asked for, from the door (`lookDown` in `index.ts`); a hand on the mouse stops it, and then one has to look down oneself |
| stairs | a chimney in courses, brick to cream, plain and wrong side by turns; a lantern to a landing; eight landings, each with its own things; soup, seen from the cellar's door; latch | somebody to hold the door after the truth |

**The Rubbing and the Bristletail do not exist yet.** The plan's `life` asks for them (rubbing 14, bristletail 7) and there is no rig in `fauna/rigs/`. The people you see are `woven.ts`, which are scenery with manners, not animals: they can't stop you, and nothing eats them.

## What I was in the middle of
The three pictures, best first, in this order:
1. The hall of names is done (`names.ts`, and `audience()` in `index.ts` for the people). `ROWS` in `names.ts` are the heights they sit at. Keep `mark('list')`: the story's camera reads the cloth from it.
2. The dance floor is a tent (`dance.ts`): `FOOT` is where it stands, and what stops one are invisible boxes a hand in front of the folds, so that the woven people stand on them and not in the folds. Left out: a gallery with lookers-on who come forward as one does well.
3. The arrival is done. The Post can't be thinned or holed (`world/frame.ts` draws it, the same in every room), so the station uses it: a ticket window on its west face, pegs on its east, and the white line goes round it from the foot of the stair. The way down the well to ro-1 has less in it than there is above; the picture's stitches are 6 cm wide, which one sees with one's nose on it.

The stairs and the town are done. Left out of the town: a light turned down in one window when one looks back from Oakum's stove.

## How to work on it
- Shape without a browser: `node tools/underloom/room.mjs roll.names --map` (seconds; it lists triangles, draws, holes, doors).
- Walk: `node tools/underloom/shot.mjs --room roll.outer --script tools/underloom/checks/through.js --query "rooms=roll&knows=running+catch+unpick+bias+bell+tacking+ladder&tell=1"` (about 20 s of work, plus the queue).
- Check: `node tools/underloom/shot.mjs --room roll.outer --script tools/underloom/checks/roll.js`.
- What a player sees: `node tools/underloom/album.mjs --out out/a roll.names:ro-6>ro-7 --events row,truth`. Any view of several rooms at once: `node tools/underloom/tour.mjs out/a shots.json --events row,truth,caught`, usage at the top of the file.
- `node tools/underloom/plan.mjs` must say OK after any change in `world/plan/roll.ts`.

## Learnt the hard way
- **In the press everything on the cloth asks `onBelt` and `onHouse`** (`presser.ts`): the bolsters in the shape, the houses pasted on them (`paste` in `woven.ts`), the scorch under the rollers. Move a length in `BELTS` and all of it follows; `NIPS` and the marks `nip` must agree.
- **A glow doesn't cool.** `glow` in a coat ignores `uLift`. What is to heat up (`press` in `things.ts`) has next to none, and `uLift` goes from 0.16 to 2.8.
- **No mist where something has to be seen coming.** With steam round the cloth the rollers looked the same hot and cold. It lies on the floor now, under 1.5 m, and thin, or it hides the way up as well.
- **How often the press gets somebody** is down + held + the time it takes to run past, over the stroke: (0.1 + 0.62 + 0.4) / 3.3. Measured at 24 evenly spread moments on each of the three lengths: 24 of 72 who ran straight on, none of 72 who waited while it glowed (`part.node.userData.heat`). Change one time in `press` and measure again.
- **A room goes on while its neighbours are looked at, and stands still while they are not**, so 'the first moment in here' is not when `live` runs. See `lookDown`.
- Without a `haze` of its own a palette's far fog is the region's brown, whatever `fog` says (`rollStairs`).
- `facing(m, points, eye, coat)` in `wound.ts` turns a face to whoever is to see it. The rings on the Core's end walls had been looking into the wall since they were made: that was why it was so dark.
- **A fold is only a fold when it is plain.** 'weave' and 'finished' at the scale of a wall read as brick and stone. The office is 'plain' in stripes of light and shade, one stripe to a pleat.
- **A tape or thread on the floor is `solid: false`**, or the camera trips over it.
- The scenes `truth` and `core` put their cameras where the marks say: 4.4 m in front of `list`, and at `wheel` + (−7.4, 16.4, −14). Keep both clear.
- **A picture on a wall** (`station.ts`): the shape builds plain cells from `outerCells`, the live mesh takes the same corners and the same triangles, 16 mm off. Change `sheet.ts` and both follow. Never give it corners of its own, or it dips into the wall where the wall bends.
- **Doors that are sewn or shut press the camera on to the hat.** Set `spawn.<door>` some metres in, where the camera has room behind her, and turn it to what there is to see.
- **Everything is measured from one axis** (`AXIS` in wound.ts, y -102, z 116). Ask `axis(r)`; never write the beam's place by hand, or it jumps between rooms.
- `daylight()` only opens the wall to the sky. What makes a window pale is the palette: rooms with a window use `roll.out`, the others `roll`, whose fog is dark brown. Fog is why galleries and Core look flat; `fogNear` 9 and `fogFar` 100 are in `areas/palettes.ts`, which is the look's file.
- Woven people are lit by hand, one a frame (`light()` in woven.ts), because they are one mesh. Brightness is capped so that a candle next to somebody doesn't bleach them, and half their colour is taken out, or daylight makes blue trousers scream.
- `clip(..., 'glass')` stops people but not the camera's view. A window without it is a way out of the world.
- outer had 17 draws at one point; each nook costs one or two. The limit is 16.
- The dance only counts turns when fewer than four dancers are in view for 0.7 s, so a camera far back never wins. If the room gets bigger, look at `dance()` first.
- The check switches god mode off for the press; other checks leave it on, which is why "the press does nothing" can be a false alarm.
- `last.names` no longer uses `list-top` and `list-cam`. `list`, `cloth` and `wheel` are used.

## Against the bar, worst first
1. No animals, so outer and galleries have no encounter at all.
2. The town's ground is one flat floor; from ro-3 one sees its low west end before the five streets.
3. The stairs' plain courses are large and quiet; the woven people on them hang in the middle of nothing where a course is plain.
4. Wood grain and cloth stripes repeat visibly on large walls (the press above y 3.4, the outer walls of the galleries).
5. The four pictures "enter, turn, rest, leave" were never taken for any room here. My pictures were from free cameras. Take them with album.mjs before believing any of this.
