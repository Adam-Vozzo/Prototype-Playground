# The Thrums (first region)

## What this is
Eighteen rooms, the first hours of the game: `src/prototypes/underloom/world/regions/thrums/`. Shapes (pure, run in a worker): `opening.ts` heap, combings, stair; `road.ts` knot, slipway, tollroad; `hub.ts` ropewalk, weights, garden, bell pull, west fray; `east.ts` warrens, fringe, jaw run, gallery; `deep.ts` long drop, landing, runoff. `dress.ts` and `bits.ts` are my own building pieces, `palette.ts` the light of each room, `index.ts` what lives and moves (the live half), `things.ts` its parts, `bag.ts` the Heap, which is the inside of a rag bag.
Beside them: `world/plan/thrums.ts` (doors, items, palettes by room), `tools/underloom/ways/thrums.js` (ways the walking driver can't think of), `docs/underloom/score/thrums.md` (the architect's score: first job below).

## Do this first: Heap, Combings, Stair, Knot
The last three are still boxes by bar.md's test. The score gives each its big moves with coordinates; build those before any dressing. What I'd do, in this order, and where I'd differ from the score:

1. **Heap: in the game, waiting to be judged.** The room is the inside of a rag bag (`bagged()` in `bag.ts`): worn oat and dust rose cloth, the sun behind it in the south west, day through the tied mouth landing as a pool where the hero lies, violet shade, and one loud thing, the red patch beside the cut at th-1 where the shears stand. 29,500 triangles, 7 draws, 10 lamps, about 1.1 s to make; `first.js` passes, and the hero gets from the bed through th-1 and back.
   - **Three pictures it is built for.** *Getting up*: lit cloths lead along the floor to the boot, gold cloth over the trench (`LAID` is those cloths, placed by hand; the rest of the rags are thrown). *The summit*: the ridge hides the cut until the top; `outlook` in `things.ts` turns the camera to it once, on the last leg, and lets go as soon as the player looks round. *The look back from the door*: the south east of the heap is low (`heapAt`), so one sees over the hollow to the shaft of light. It needs the camera tilted up a little.
   - **Light.** `through()` is how much sun comes through the cloth, `DISC` where it stands. The three lamps at y 62 draw the pool: they and the violet lamp only paint, `dusty` in `things.ts` puts them out for characters and gives those lamps of their own.
   - **The wake scene** is framed for this room: the hero lies with their boots to the trench (`wake`), and Farthing stands on their chest against the lit cloth. A scene that holds Farthing sets `hold` on them, or `lead()` goes on hopping them down their route.
   - **Weakest, worst first.** The stretch in the shade between the bolster and the summit is dark and plain, with little to look at but the boot. The hero leaves the top of the picture when they jump the bolster. The day in the cut is flat stripes: they are meant for the teeth of the comb next door. In the look back the slope is a brown middle grey over half the picture. The stitches in the lit cloth are big and look like staples. The heap's bare parts (`ragend`) read as scraps of paper from close by.
   - **Not made:** the sweepings that fall through the mouth two seconds after the first time on the summit (live half, once, a flag).
2. **Knot.** Score: round, one hawser going round and round at 20 to 21.5 m. **That radius cuts off both doors**: th-3 is 28.9 m and th-4 28.2 m from the middle, and the Snarl hangs at th-4. So open the coil in the south-west: its two ends pass left and right of the doors and make a throat about 7 m long to come in by, tight before wide. Collide with a smooth cylinder, not the turns: 1.6 m bulges are ledges, and two facing walls up to 4 m apart can be climbed without end. My stacked straight rope reads as a log cabin; only a visible curve and a cut end make it rope. Slack lines after each part of the fight need an event from the Snarl's brain: see handover/bosses.md.
3. **Combings.** The fallen half of the comb as the ceiling is right. The climbing cord at (10, -1.4) needs a gap between two teeth and the jumps on the wads need 4 m over them. Check the camera at (12.1, 13.2, 7) where Small Bight waits. On the [walk to town](firstroad.md) it came close but kept the hero in view. The old snap on catching came from the mouth starting at the world origin. `th-lint-1` lies at the mark `lint` in `opening.ts`. Move the mark, not the plan.
4. **Stair.** Paper instead of stone, yes. **Don't lean the walls**: 5 degrees over 34 m is 3 m, `onWall`, `torn` and `flight` all count on upright walls, and the room is only 28 m wide. Lean the stripes of the paper, the skirting and the newels, and hang the pictures plumb: it reads the same. My carpet reads as red brick (herringbone at the wrong size): use `plain` or `wound`. The missing tread and the first Beat over one's head are there (`skip: [2]` in the second flight, `#firsttoll` in `index.ts`); everything swinging once, the baluster falling across the gap and the three notes of the drips aren't. The room round the bed is dark and grey: check that the east window (`windowed`, y 24 to 33) is what one looks at from it.

After each: four pictures (enter, turn, rest, leave), write the weakest thing down, mend that, then the next room.

## How the Toll Road got to where it is
1. One sentence of what it is (a beam everybody pays to walk on) and what one wants from it (the gate). Every later thing had to serve one of the two.
2. Stand in the way in with the game's camera. List what the picture lacks by depth: near, middle, far. It lacked the middle: road, then hills.
3. The great object first and alone: the beam, from a landing *under* it, so that one's hat comes over the edge and the view is come upon.
4. Something for the middle with a window in it: huts up the Post, winch house. A lit window or a cart gives the size; before that nobody could say how big the beam was.
5. Light before things. A palette of its own (`thrumsRoad`): fog warm and far, shadow cool, low sun from behind the right shoulder. Trees green on one side and gold on the other did more than thirty props.
6. One line that leads: lamps on a string all the way to the gate. One accent: rugs over the edge.
7. Only then clutter, in groups with a reason (a cart left with half its load), using textures already in the room.
8. Holes in walls last: `sight.mjs` says what lies behind each, `torn()` cuts, `outside()` gives the next room a skin so one doesn't look into it.
9. Picture at 160 px in grey. If the way on isn't the brightest or the longest line, back to 5.

## Where it stands
- **Walkable, all 18**, every door reached (`through.js`, real input; Heap to Toll Road last driven after furnishing). **Finished to the bar: none.** Nearest: Toll Road, then Slipway. Middling: Ropewalk, Weights, Garden, Gallery, Warrens, Jaw Run, Runoff, Long Drop, Landing, Bell Pull. Plainest: West Fray and Fringe (region's default green, no palette of their own; the lights moving in the dark of West Fray aren't built).
- `room.mjs`: nothing wrong in 18. `pink.mjs`: nothing bare; thin edges in tollroad 23 m, westfray 20 m (awning at (6, 4.4, 0.6), 0.2 thick, make it 0.6), fringe 4 m, stair 2 m.
- Ropewalk is at its limits: 43,500 triangles, 16 draws, 1.5 s. Not driven again since the lamps on its handrail (posts aren't solid).
- **Broken or unproved for the walking driver:** landing tr-door > th-20 (the other five pairs pass; with the lake at 10.5 the quay at 1.5 is under water, with it low a jump at (14, 1.5, 7) falls short: give it two ways by the height of the water, then see whether a person can do it); ropewalk `th-patch-bob` (way: from the road at about (-15.3, 35.3, 5.6) with catch by the ring (-4.2, 31, 4.4) to the bob's cap (0, 25.8, 6.4)); gallery `th-pin-gallery` (needs its way by the rings written down, hoard at (21, 15, 5)); combings `th-lint-1` and stair `th-page-stair` "aren't there" at once on arrival, probably asked before the live half has laid them.
- **Really broken:** westfray `th-patch-rag` at (-17, 14, 12) has no floor under it. Hang a bale there (`k.fascine` from `cable(-17, 12)`).
- **Never tried from end to end by me:** the Snarl fight, lifting th-hatch, the dr-road scene, item dy-14, the small Tangle by the Runoff, `#firsttoll`.

## What I was in the middle of
Combings, Stair and Knot, above. After those: West Fray's lights (Glims at different heights, walking off), then Ropewalk's corners (hanks of hemp, no post seen from top to bottom), then the Gallery.

## How to work on it
- `node tools/underloom/room.mjs thrums.heap --out a.png --cam -0.6,11.8,-3.6 --look 12,6,0.3 --wide 480`: mistakes, cost, and an untextured picture without a browser. 4 s. Use it for every big shape. `--flags "#caught"` for later states.
- `node tools/underloom/sight.mjs thrums.garden:w` what is behind a wall, metre by metre; `sight.mjs thrums.garden` its doors in room measure. 1 s.
- `node tools/underloom/stations.mjs out.jpg "thrums.stair@-9,8.7,-10>8,18,-10@..."` the hero stands there, game's camera. A minute. `album.mjs` for unposed ones from the doors.
- `node tools/underloom/shot.mjs --room thrums.heap --script tools/underloom/checks/through.js --query "rooms=thrums.knot&knows=running+catch&events=snarl&budget=100"`: all pairs of doors. 40 to 100 s.
- `node tools/underloom/pink.mjs thrums`, `node tools/underloom/plan.mjs` (must say OK), `node tools/underloom/types.mjs`. After big shapes change: `node tools/underloom/anatomy/far.mjs thrums`, commit `world/vistas/stand.ts`.

## Learnt the hard way
- Room measure: (0, 0, 0) middle of the floor, x east, y up, z south, walls 0.6 in. `onWall` x runs left to right as seen from inside.
- 60,000 triangles, 16 draws, 1.5 s for shape and bake. Every texture is a draw, and four are the frame's. `plain`, `wetwood`, `twist`, `weave` are nearly always there already.
- The sun stands at (-0.62, 0.42, 0.66): only holes in west and south walls throw light into a room.
- Hero: gap 1.6 m at 2.2 m rise between shelves; one wall alone 5 m; two facing walls up to 4 m apart for ever. A Tangle takes only what weighs under 95 % of itself, hero 34 kg: the Small Bight is size 0.55 for that reason.
- `lie` and `quad` are seen from one side, counter-clockwise from where one stands. Faces in one plane flicker: 0.03 m apart at least. `festoon` lights every third lamp unless there are fewer than four.
- Land, lake, loom and viaduct belong to `world/vistas/*`: no fog cards or far props inside a room.
- The boot's path (`wound`) drives the trench, the `boot` marks and the scene in `story/scenes/moth.ts`; marks `wake`, `wake-cam`, `lookup`, `summit`, `boot`, `farthing` must stay.

## Against the bar, worst first
1. Knot: four walls and a flat floor. The Snarl isn't in the first picture, and its skin has bigger pixels than anything near it.
2. Combings: one sees all of it from the door, straw mats on four walls, comb like an orange fence.
3. Stair: a grey keep; one looks at the back of the flights. The turn has its mechanics and none of its staging.
4. Heap: the way round in the shade is dark and plain; what else is weak is under its heading above.
5. West Fray and Fringe: no light or colour of their own.
6. No room has its rest: seats are there, best views from them aren't checked.
7. All closed rooms are half a step too dark and too green in the shadows.
