# The Thrums (first region)

## What this is
Eighteen rooms, the first hours of the game: `src/prototypes/underloom/world/regions/thrums/`. Shapes (pure, run in a worker): `opening.ts` heap, combings, stair; `road.ts` knot, slipway, tollroad; `hub.ts` ropewalk, weights, garden, bell pull, west fray; `east.ts` warrens, fringe, jaw run, gallery; `deep.ts` long drop, landing, runoff. `dress.ts` and `bits.ts` are my own building pieces, `palette.ts` the light of each room, `index.ts` what lives and moves (the live half), `things.ts` its parts, `bag.ts` the next Heap, not in use yet.
Beside them: `world/plan/thrums.ts` (doors, items, palettes by room), `tools/underloom/ways/thrums.js` (ways the walking driver can't think of), `docs/underloom/score/thrums.md` (the architect's score: first job below).

## Do this first: Heap, Combings, Stair, Knot
All four are still boxes by bar.md's test. The score gives each its big moves with coordinates; build those before any dressing. What I'd do, in this order, and where I'd differ from the score:

1. **Heap: finish the bag.** `bagged()` in `bag.ts` is the room as the inside of a rag bag, shears' blade standing in its cut at th-1, red patch beside it. It type checks and `room.mjs` finds nothing wrong (13,300 triangles, 11 draws, 0.8 s), drawn untextured only: never seen in the game, never walked. To switch it on: (a) in `opening.ts` let `heap` call `bagged(m, r)` in place of everything up to and including its own `blade(...)` and the post lamp, but keep the rags laid on the heap and all `r.mark` lines; import cycle between the two files is harmless, both only use each other inside functions; (b) with `skyhole` and `torn` go the two beams of light: put them back, one from the mouth (`c.daylight(m, r, -4.2, 24, 1.6, 5, 5, { down: 20, n: 3 })`, as `skyhole` does), one from the missing patch (`GAP`; `r.mark('sun', ...cloth(4.5 / 12, 15.7), width)` is where `sunlit` in `things.ts` starts one); (c) walk it: `through.js` with `rooms=thrums.heap`, and play the boot chase; (d) look from the summit. The blade covers the upper half of the cut from there: lean it further north (z of `screw`) until cut and blade are both tall; (e) in `heapAt` raise the east side of the trench over the hero's head until the last bend, so that the cut is seen first from the top; (f) the sweepings that fall through the mouth two seconds after the first time on the summit (live half, once only, a flag). Brightness of the cloth is guessed: `sun` and `neck` in `bag()`.
2. **Knot.** Score: round, one hawser going round and round at 20 to 21.5 m. **That radius cuts off both doors**: th-3 is 28.9 m and th-4 28.2 m from the middle, and the Snarl hangs at th-4. So open the coil in the south-west: its two ends pass left and right of the doors and make a throat about 7 m long to come in by, tight before wide. Collide with a smooth cylinder, not the turns: 1.6 m bulges are ledges, and two facing walls up to 4 m apart can be climbed without end. My stacked straight rope reads as a log cabin; only a visible curve and a cut end make it rope. Slack lines after each part of the fight need an event from the Snarl's brain: see handover/bosses.md.
3. **Combings.** The fallen half of the comb as the ceiling is right. Check three things while shaping: the climbing cord at (10, -1.4) needs a gap between two teeth; the jumps on the wads need 4 m over them; and **the game's camera already looks straight down on one's hat at (12.1, 13.2, 7)**, where the Small Bight waits, because beam, wall and roof leave it no room. Take the roof up or the wall away behind the beam first. `th-lint-1` lies at the mark `lint` in `opening.ts`; move the mark, not the plan.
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
The Heap's bag, above. After the four: West Fray's lights (Glims at different heights, walking off), then Ropewalk's corners (hanks of hemp, no post seen from top to bottom), then the Gallery.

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
- The boot's path (`wound`) drives both the trench and the scene in `story/scenes/moth.ts`; marks `wake`, `wake-cam`, `lookup`, `summit`, `boot`, `farthing` must stay.

## Against the bar, worst first
1. Knot: four walls and a flat floor. The Snarl isn't in the first picture, and its skin has bigger pixels than anything near it.
2. Combings: one sees all of it from the door, straw mats on four walls, comb like an orange fence.
3. Stair: a grey keep; one looks at the back of the flights. The turn has its mechanics and none of its staging.
4. Heap: box, posts, lid; the first picture is a brown slope, and the shears aren't in it.
5. West Fray and Fringe: no light or colour of their own.
6. No room has its rest: seats are there, best views from them aren't checked.
7. All closed rooms are half a step too dark and too green in the shadows.
