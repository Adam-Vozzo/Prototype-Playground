# Handover: the Roll

## What this is
Nine rooms inside the finished cloth, the last stretch before the end. The score, which is the plan for all of it: `docs/underloom/score/roll.md`. The Reed has its own page, `reed.md`.
All in `src/prototypes/underloom/world/regions/roll/`: `wound.ts` (building kit: lining, beam, slab, flight, drape, bite), `west.ts` / `town.ts` / `heart.ts` (shapes, run in a worker), `index.ts` (what lives in each room), `woven.ts` (the woven people), `sheet.ts` and `station.ts` (the outer room's two walls as functions, and the picture on them), `palette.ts` (airs), `things.ts` (press, dance, lists, first cloth, wheel). Plan: `world/plan/roll.ts`. Check: `tools/underloom/checks/roll.js`. Hints for the walker: `tools/underloom/ways/roll.js`.

## Where it stands
All nine stand and can be played. The outer room was remade in December 2026 and is the first to have its own colour and shape. The town is near the bar, the office is a decent room. The rest stand, no more.
- **Every door to every other, walked by the real hero** (`through.js`) before the last dressing; walked again after it: before, office, presser. All walked again in December 2026; the Core's pole at (−14.7, 12, −3.8) is a place `through.js` can't stand on.
- **The check passes** (`checks/roll.js`): woven people move when unseen and stand when seen, the dance is won in 4 turns, the press costs one stitch.
- The scenes in names, office and Core (`story/last.ts`: `last.names`, `last.office`, `last.core`) were run by their author from door to end. `#truth` is set in names, `#row` in the Core.

| Room | Works | Missing |
| --- | --- | --- |
| outer | slit, stair, a station on both walls, the hole where the clock was; the crowd comes nearer unseen | the bench opposite with sandwiches; see below |
| galleries | climb from the Treadles, running jump to the press | its animals; the shelves are plain ledges |
| presser | roller, 4.4 s stroke, patch behind it | steam; what is being pressed |
| rubbings | the dance: look away and the set moves up, find the gap, win `partner` | the room: a box with paper on its walls |
| before | five streets of lit windows, stall, bed, unpicking the stove | your hat on the child; a chimney smoking in stitches |
| names | ten lists, the reading, everybody turns round after it | the room: a box, see below |
| office | desk, files, stove, window, Mr Snell | - |
| core | sampler with the mistake, the thread, the wheel goes on by one tooth | the size of it is hidden by the mist |
| stairs | carpet, portraits, latch | landings for the pots and the wellingtons |

**The Rubbing and the Bristletail do not exist yet.** The plan's `life` asks for them (rubbing 14, bristletail 7) and there is no rig in `fauna/rigs/`. The people you see are `woven.ts`, which are scenery with manners, not animals: they can't stop you, and nothing eats them.

## What I was in the middle of
The three pictures, best first, in this order:
1. **The hall of names, as a theatre.** Tear out the box and the spiral of slabs in `heart.ts` (`names`). Cut the room down through the layers like an open quarry: terraces 1.4 m high (one cloth each), curved in plan, going round three sides, each riser edged in gilt with its list hung on it. In at the bottom, empty and dark. She climbs with her back to the rows, and they fill up behind her: `woven` needs one new thing for that, somebody who isn't there yet and comes while nobody looks (each one already knows how long it hasn't been seen, `seen` in `One`). She reads the last list at the top (`mark('list')`, 1.6 m over the top terrace, keep it: the story uses it), turns round, and every seat is taken, hats off, all looking. Count on 90 to 120 people in one mesh; `woven` makes one draw call per crowd, so that is cheap. A stool of Oakum's at the top.
2. **The dance floor, as a tent.** Both long walls `lining`, the ceiling a cloth swagged up to one candelabra in the middle, a gallery with lookers-on who come forward as one does well, and at the far end the beam, black, with the town's lit windows under it.
3. The arrival is done. What it still lacks: the Post takes up the middle of every look along it; the way down the well to ro-1 is a walk under a deck with less in it than there is above; the picture's stitches are 6 cm wide, which one sees with one's nose on it.

Then: steam in the press, the hat, and a light turned down in one window when one looks back from Oakum's stove.

## How to work on it
- Shape without a browser: `node tools/underloom/room.mjs roll.names --map` (seconds; it lists triangles, draws, holes, doors).
- Walk: `node tools/underloom/shot.mjs --room roll.outer --script tools/underloom/checks/through.js --query "rooms=roll&knows=running+catch+unpick+bias+bell+tacking+ladder&tell=1"` (about 20 s of work, plus the queue).
- Check: `node tools/underloom/shot.mjs --room roll.outer --script tools/underloom/checks/roll.js`.
- What a player sees: `node tools/underloom/album.mjs --out out/a roll.names:ro-6>ro-7 --events row,truth`. Any view of several rooms at once: `node tools/underloom/tour.mjs out/a shots.json --events row,truth,caught`, usage at the top of the file.
- `node tools/underloom/plan.mjs` must say OK after any change in `world/plan/roll.ts`.

## Learnt the hard way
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
1. names and rubbings are boxes. names is where the whole story turns, and it is the plainest room.
2. No animals, so outer and galleries have no encounter at all.
3. (The arrival is mended.)
4. The Core should be the largest thing one has seen, and one can't see it.
5. Wood grain and cloth stripes repeat visibly on large walls (press, galleries, stairs).
6. The four pictures "enter, turn, rest, leave" were never taken for any room here. My pictures were from free cameras. Take them with album.mjs before believing any of this.
