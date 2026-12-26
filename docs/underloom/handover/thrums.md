# The Thrums (first region)

## What this is
Eighteen rooms, the first hours of the game: `src/prototypes/underloom/world/regions/thrums/`. Shapes (pure, run in a worker): `opening.ts` names the first three, which have a file each (`bag.ts` heap, `comb.ts` combings, `well.ts` stair); `road.ts` tollroad, and it names the two before it, `knot.ts` and `slip.ts`; `air.ts` flat shapes in a haze that is a wall; `walk.ts` ropewalk; `hub.ts` weights, garden, bell pull, west fray; `east.ts` warrens and jaw run, and it names `fringe.ts` and `gallery.ts`; `deep.ts` only names `drop.ts` (long drop), `landing.ts` and `runoff.ts`. `dress.ts` and `bits.ts` are my own building pieces, `palette.ts` the light of each room, `index.ts` what lives and moves (the live half), `things.ts` its parts, `bag.ts` the Heap, which is the inside of a rag bag.
Beside them: `world/plan/thrums.ts` (doors, items, palettes by room), `tools/underloom/ways/thrums.js` (ways the walking driver can't think of), `docs/underloom/score/thrums.md` (the architect's score: first job below).

## The first five
All made anew in the soft look. What must stay, and what is weakest in each:

1. **Heap: in the game, waiting to be judged.** The room is the inside of a rag bag (`bagged()` in `bag.ts`): worn oat and dust rose cloth, the sun behind it in the south west, day through the tied mouth landing as a pool where the hero lies, violet shade, and one loud thing, the red patch beside the cut at th-1 where the shears stand. 29,500 triangles, 7 draws, 10 lamps, about 1.1 s to make; `first.js` passes, and the hero gets from the bed through th-1 and back.
   - **Three pictures it is built for.** *Getting up*: lit cloths lead along the floor to the boot, gold cloth over the trench (`LAID` is those cloths, placed by hand; the rest of the rags are thrown). *The summit*: the ridge hides the cut until the top; `outlook` in `things.ts` turns the camera to it once, on the last leg, and lets go as soon as the player looks round. *The look back from the door*: the south east of the heap is low (`heapAt`), so one sees over the hollow to the shaft of light. It needs the camera tilted up a little.
   - **Light.** `through()` is how much sun comes through the cloth, `DISC` where it stands. The three lamps at y 62 draw the pool: they and the violet lamp only paint, `dusty` in `things.ts` puts them out for characters and gives those lamps of their own.
   - **The wake scene** is framed for this room: the hero lies with their boots to the trench (`wake`), and Farthing stands on their chest against the lit cloth. A scene that holds Farthing sets `hold` on them, or `lead()` goes on hopping them down their route.
   - **Weakest, worst first.** The stretch in the shade between the bolster and the summit is dark and plain, with little to look at but the boot. The hero leaves the top of the picture when they jump the bolster. The day in the cut is flat stripes: they are meant for the teeth of the comb next door. In the look back the slope is a brown middle grey over half the picture. The stitches in the lit cloth are big and look like staples. The heap's bare parts (`ragend`) read as scraps of paper from close by.
   - **Not made:** the sweepings that fall through the mouth two seconds after the first time on the summit (live half, once, a flag).
2. **Knot.** Done anew, 26 December (`knot.ts`). One hawser to and fro six times round a hall with round corners, open in the south west where the doors are; the rest of it goes over a beam, across overhead and out through the wall. Measures that must stay: the ring clear for 14 m round (4, -4) and up to 14 m, the four `snarl-tie` marks (the coil is 8 and 9.6 m high so that the Snarl's cords pass over it), the three stumps, both cords and shelves, the port's place (`world/vistas/holes.ts`). To touch, the coil is smooth. The pane in the port is in `live`, or it would throw a shadow. Weakest: the boards round the doors are dark and plain; the port shows little but sky; the pennant is behind the hero when they come in. Not made: the bales that come down as steps, the tear in the sail and what it does in the fight, slack lines after each part.
3. **Combings.** Done anew, 26 December (`comb.ts`). Measures that must stay: the wads' tops 4.9 and 7.6, the rope at (10, -1.4), the comb's back at 13.2, the gap in the fallen teeth between z -5 and 1.6. Don't lay a roll under 3.8 m high beside the second wad: the walking driver, and a player, will try to get up by it and can't. Weakest: the backs of the rolls are grey in the shade, and the house by th-2 is a plain shape.
4. **Stair.** Done anew, 26 December (`well.ts`). A quiet climb: no event, no gate, no wait; light, the well and the view are the moment. Its live half turns whoever comes up on to the first landing to the window once, and keeps one in at the window and in the net (both are `live` movers: as clips in the shape they would throw shadows). The air beyond the window is `haze` and `vista` in its palette (warm, or the light would come in from a teal evening); what stands in it belongs to `world/vistas`. Still to do: the three notes of the drips, the bell between the shirts, the Snarl's hand on the washing line. Weakest: the walls round the bed are flat paper.

5. **Slipway.** Done anew, 26 December (`slip.ts`). Ribs that meet at a keel, haze between them, the red ship from x -29.5 to 10.5 with its deck at y 9, and the run in pale wood, plank for plank where it was. Must stay: the lane of the lift (z 0.6, from (26, 0.35) to (-26.6, 32)), the drop into both nets, 1.02 m under the yard at x -1.4, the gate's place. Each trestle lies on two ribs (`RIBS`). Weakest: the lift's own posts stand between the camera and whoever rides it; the shapes in the gate are flat, and near enough that one sees it when one goes along the wall; the far east end of the floor is plain.

## The Ropewalk
Done anew, 26 December (`walk.ts`); all 56 pairs of doors walked by the scripted hero. 44,000 triangles, 16 draws (none left), 1.2 s on a quiet machine and up to 2.2 on a busy one: nothing more goes in without something coming out. Nine tenths of that is light, 62,500 corners of it; shortening the big lamps saves one ray in twenty, so only fewer corners help.
- **The hole.** Round, 9.5 m, under the bob, with a net over it that bears (`m.clip`). What one sees through it is the real Drowned Landing, drawn by `r.show('thrums.landing', true)`: whatever is changed there is seen from here. Its box begins 4 m under this floor; the throat between is this room's. The green is `low` in the palette, a lamp, a halo and a `beam` in the live half.
- **The hemp** hangs on a circle of 22.9; `GAPS` says by angle and height where it opens, and the wall, the line and the alcoves behind follow from that. A new opening is a line in `GAPS` and a `let_in`.
- **The road.** `turnY`, `R` and `STRETCHES` are what `ways/thrums.js` walks by: change them together. To touch, it is the tops of the boards, a slab under them (follow the boards' own division, or the faces cross and flicker), a belly and two shut ends; the strands are only to look at. The first gap is 7 degrees: at 10 the scripted hero missed it.
- **Must stay**: the marks at the foot of `ropewalk()`, the decks' sizes, the pen (5.2 m, 3.6 wide inside), the fold at z -1.4 from 42 to 74.
- **Both windows are painted** on a plane just behind the wall; the outside of the Heap isn't drawn from here. If the holes move: `anatomy/holes.mjs`, or their light on the outside is in the wrong place.
- **The floor gives towards the lift** (`dish`, `GIVE`), so that one sees down the hole from the bucket. The Landing's throat ends at 33.9 for that reason: higher, and it comes up through this floor.
- **Weakest:** the sun lights little but the air; only the hems of the hemp move; the lead is plain from close by.

## The Landing, the Fringe, the Gallery
Done anew, 26 December. Every pair of doors walked by the scripted hero, nothing loose, nothing of the room's own within 4 m of a door but the Fringe's side road.
- **Landing** (`landing.ts`, 11,000 triangles, 7 draws, 0.4 s). A lake under a well. The green, the net and the light in the Ropewalk's hole, from below: the ring is at (4, -8), and what one sees through it is painted. The stair goes on down in the water with its lamps lit. Must stay: the treads, the quay at 12, the lake's height. *Weakest*: straight down from the upper treads the water is a bit grey; the treads are plain boards on brackets.
- **Fringe** (`fringe.ts`, 9,600 triangles, 9 draws, 0.2 s). The hem of the cloth, blowing out into the white. The road is five cords with a blue edge (`fringeRoad`, which the ways walk by). What sways has `v` 0 where it is held. The cloth overhead is there to hide the underside of the land's hill at 29 m: keep it lower than that. The dark hanks, the red gate and the streamers beside it are the near shapes; the top is the lightest place (`glow` over 1). *Weakest*: not much sky, because of that hill; between the bend and the gate the cords underfoot are all one pale stuff.
- **Gallery** (`gallery.ts`, 15,400 triangles, 12 draws, 0.7 s). A theatre hung with old rose to the roof (`curtain`: a line on the floor with the room on its left hand). The one red thing is the way up. Its tiers hang at the same heights all round (`TIERS`). The rail's cover is not solid, or the hero hangs in its folds. Must stay: boxes, rings, hoard, bed, the ladder at (8.2, 0, -9.2). The window is painted. *Weakest*: the sleepers are small and high up; from the floor, looking back, a box's hanging front is one wide stripe of folds with nothing on it.

## The Long Drop, the Runoff
Done anew, 26 December. Every pair of doors walked by the scripted hero, the Long Drop with only the ladder and with only the catch.
- **Long Drop** (`drop.ts`, 25,000 triangles, 11 draws, 0.7 s). The inside of a reel: green thread wound round and round (`round`, `wound`), stone from 21.6 down where the thread has rotted off (`WET`). A string of lamps at (5, 2) says how deep it is, and the last stands in the water. The one warm thing at the bottom is the way on, the pen at th-18. Must stay: the rings, both perches, the niche with its strokes, the long boards (7.4 m, or whoever comes up by the rings falls past them). The ways in `ways/thrums.js` aim at the boards' ends. Both windows are painted. *Weakest*: the pen at the bottom is a square box; the boards are broad and plain from above; looking up from the water the green goes grey.
- **Runoff** (`runoff.ts`, 5,300 triangles, 8 draws, 0.1 s). Three years of dye up the wall (`line` is how high each came), three colours in the stream, wax at the warm end. The loom's Post stands in its south wall and is dyed along with it. What one touches is a plain vault 0.18 behind what one sees: nearer, and its corners cut through the bands. Must stay: the walks at 0.7, the three marks, the steps at th-18. *Weakest*: the paving is the coarsest thing in it; the look back to the cold end is grey; the ribs stop short at the Post.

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
- **Walkable, all 18**, every door reached (`through.js`, real input; Heap to Toll Road last driven after furnishing). **Finished to the bar: none.** Nearest: Knot, Slipway, Toll Road. Made anew and waiting to be judged: Ropewalk, Landing, Fringe, Gallery, Long Drop, Runoff. Middling: Weights, Garden, Warrens, Jaw Run, Bell Pull. Plainest: West Fray (region's default green, no palette of its own; the lights moving in its dark aren't built).
- `room.mjs`: nothing wrong in 18. `pink.mjs`: nothing bare; thin edges in tollroad 23 m, westfray 20 m (awning at (6, 4.4, 0.6), 0.2 thick, make it 0.6), fringe 4 m, stair 2 m.
- **Broken or unproved for the walking driver:** ropewalk `th-patch-bob` (way: from the road at about (-15.3, 35.3, 5.6) with catch by the ring (-4.2, 31, 4.4) to the bob's cap (0, 25.8, 6.4)); gallery `th-pin-gallery` (needs its way by the rings written down, hoard at (21, 15, 5)); combings `th-lint-1` and stair `th-page-stair` "aren't there" at once on arrival, probably asked before the live half has laid them.
- **Really broken:** westfray `th-patch-rag` at (-17, 14, 12) has no floor under it. Hang a bale there (`k.fascine` from `cable(-17, 12)`).
- **Never tried from end to end by me:** the Snarl fight, lifting th-hatch, the dr-road scene, item dy-14, the small Tangle by the Runoff.

## What I was in the middle of
Nothing half done in the first five. Next: the Toll Road from its door, then West Fray's light and its lights (Glims at different heights, walking off).

## How to work on it
- `node tools/underloom/room.mjs thrums.heap --out a.png --cam -0.6,11.8,-3.6 --look 12,6,0.3 --wide 480`: mistakes, cost, and an untextured picture without a browser. 4 s. Use it for every big shape. `--flags "#caught"` for later states.
- `node tools/underloom/sight.mjs thrums.garden:w` what is behind a wall, metre by metre; `sight.mjs thrums.garden` its doors in room measure. 1 s.
- `node tools/underloom/stations.mjs out.jpg "thrums.stair@-9,8.7,-10>8,18,-10@..."` the hero stands there, game's camera. A minute. `album.mjs` for unposed ones from the doors.
- `node tools/underloom/shot.mjs --room thrums.heap --script tools/underloom/checks/through.js --query "rooms=thrums.knot&knows=running+catch&events=snarl&budget=100"`: all pairs of doors. 40 to 100 s.
- `node tools/underloom/pink.mjs thrums`, `node tools/underloom/plan.mjs` (must say OK), `node tools/underloom/types.mjs`. After big shapes change: `node tools/underloom/anatomy/far.mjs thrums`, commit `world/vistas/stand.ts` (not done since the Ropewalk was made anew).

## Learnt the hard way
- Room measure: (0, 0, 0) middle of the floor, x east, y up, z south, walls 0.6 in. `onWall` x runs left to right as seen from inside.
- 60,000 triangles, 16 draws, 1.5 s for shape and bake. Every texture is a draw, and four are the frame's. `plain`, `wetwood`, `twist`, `weave` are nearly always there already.
- The sun stands at (-0.62, 0.42, 0.66): only holes in west and south walls throw light into a room.
- Hero: gap 1.6 m at 2.2 m rise between shelves; one wall alone 5 m; two facing walls up to 4 m apart for ever. A Tangle takes only what weighs under 95 % of itself, hero 34 kg: the Small Bight is size 0.55 for that reason.
- `lie` and `quad` are seen from one side, counter-clockwise from where one stands. Faces in one plane flicker: 0.03 m apart at least. `festoon` lights every third lamp unless there are fewer than four.
- Land, lake, loom and viaduct belong to `world/vistas/*`: no fog cards or far props inside a room.
- The boot's path (`wound`) drives the trench, the `boot` marks and the scene in `story/scenes/moth.ts`; marks `wake`, `wake-cam`, `lookup`, `summit`, `boot`, `farthing` must stay.

## Against the bar, worst first
1. Knot: the Snarl isn't in the first picture, and its skin has bigger pixels than anything near it.
2. Combings and the Stair: see above, each with its weakest thing.
3. Heap: the way round in the shade is dark and plain; what else is weak is under its heading above.
5. West Fray: no light or colour of its own.
6. No room has its rest: seats are there, best views from them aren't checked.
7. All closed rooms are half a step too dark and too green in the shadows.
