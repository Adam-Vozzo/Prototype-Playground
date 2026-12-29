# Handover: cards (the Card Library, 15 rooms)

## What this is
The clockwork region: rooms run on punched cards one can read. Everything is in `src/prototypes/underloom/world/regions/cards/`: `pattern.ts` (the clock and the cards), `hall.ts` (building pieces), `cliffs.ts` (the stacks, skyline and rigging of the Canyon), `way.ts` `drum.ts` `works.ts` `end.ts` (shapes, by room), `machines.ts` (what moves), `moving.ts` (rings, items, the falling card, the card on the wall that is read and can be struck, seals), `index.ts` (live half of each room).
Also: plan `world/plan/cards.ts`, sizes `world/plan/places.ts`, pieces `world/kits/cards.ts`, score `docs/underloom/score/cards.md` (**read it first**: phrases, pictures, six lines a room), walker's ways `tools/underloom/ways/cards.js`, machines' check `tools/underloom/checks/cards.js`, far view `world/vistas/stand.ts`.

## Round the other side, 29 December

- The Last Card. Leave the back of the great sheet blank for the second reading. The stairs, front, back, Unpick and the mouth of the ride keep their positions. The ride itself belongs to the Waste Chute.
- The Storm Door. From the lint throw to the tie at (0, 18.05, 1.6). Walk left to the red patch at x = -2.4 to read it. Aim for the kite to see what was mended. The next pin under the high vent leaves you hanging below the louvres. Keep this check in `perches.js` with `try=roof`.
- Press, 50. Look from (6.6, 0, −14.1) at the cut-out in the second stamp. The Metronome moved into that cut-out. Follow the pale band to (−1.5, 0, −14.1). From there pin the timber cheek at (−10.55, 13.85, −14.1) and Catch to the inspection walk. Nearer the wall the camera cannot look up far enough. On the way back from the Chain there is a loading notch at x = −5.35 over safe paper. The hammer checks still use the centre of the first foot.
- Yard, 52. The frame and bed are in `end.ts`. `trimEdge` in `moving.ts` lowers the knife twice a card. It dips first, cuts, then takes over a second to rise. The shadow of the tape goes when the tape does. When the Reader has stopped, the blade stays up. The climb behind the left guide still leads to the tape. The trimmings under ca-7 are visible from the Canyon.
- Misfiled, 53. The entry and the falling address are on the Index side. Leave the page at (−2.4, 0, −4.4). The wire turns towards the pin above the last of four packets. The rises are 2.04, 1.86, 1.8 and 1.7 m.
- Chain. The bearing forks over the lower dais. With a single post at the centre the rider coming down caught the post instead of stepping off the link. The thin green binding at 48 m turns towards the Storm Door. The other landings are for the ladders.
- Copyists. The slippers are beside the second bed on the north side. The player sleeps by the stove. Quillon keeps the window. The page is still within reach of the foot of the last bed.

The sheets away from the worn path in the Canyon, Index and Hall are a shade darker. The Canyon hoist has both call handles close to the boarding points. In the Index the fixed gallery itself masks the glass from the stall. Keep the case on the walkable side of the rail. The glass and the red sewing are both in view round the upper rim.

The walk on 29 December covered 60 ordered pairs. Use the Reader event for the Last Card and Index. Walk the Press, Chain, Yard, Storm Door, Canyon and Hall before the Reader stops. In Misfiled and the Copyists there is only one door each, so walk to the items. For the knife check, take a hit standing at (2, 1.3, -13) and cross again just after the rise.

## From the Ear to the Reading, 29 December

On the road, use `stockFloor` for pasted sheets. The old punches along the seams belong to the twelve metre repeat in `look/recipes/cards.ts`. Lay `looseCard` over a join, `wear` down the route, and `runner` from the turned end towards the machine. The two cards someone can read at arm's length use `proof` in `hall.ts`. Keep the bright part down inside the holes. The Blanks still has uncut sheets. In the Reading the new card stops at the landing twelve metres up. The Reader keeps its parquet and the same fighting space.

**Why the Index hoist was missed four times.** Leave the car downstairs and start at (−3.8, 32, −18.2) on the way from ca-16 to ca-14. The lever on the east side was 6.66 m away. The walker looks within four metres for one and a hand reaches two. It waited four times before finding another way, 188 seconds in all. There is now a matching post to the west at both 22 and 32 m. Same start and car, 30.77 seconds and no retries. Keep the post in `drum.ts` and its handle in `index.ts` together.

- 48 and 53. On the upper gallery the glass is round the fixed rim from the red sewing. The address caught in it is on the Index side. Opening ca-16 releases it. Come back to see it on the floor. The empty drawer by the stall is still empty.
- 49. Take the ordinary climb from the well to the high crossing. From its west end look back for two scuffed edges, the top of the casing and the rim. From the rim dash into the Ear. Keep the landing inside the mouth and the drop to the spiral clear.
- 51. At the rack turn towards the shelf. The shadow on the card hung below it uses the same taken flag as the spool. Take the first square a beat after it comes back and step into the turn on the third. The seven squares lead up to the spool. Reset the rack for the eight to the pier. The ordinary way over the floor and up between the cards still works without changing the pattern.
- 50, 52 and the inside of 53 belong with the next rooms. Do not move the ca-16 seal or give the address another saved flag.

## The two test cards, 29 December

Coming up from the Ear, look left before climbing. The rollers hold two repeats of the three gates. The holes in the test card and the light underfoot come from the same rows in `pattern.ts`. The card over the bell in the Index works the same way, with eight rows for the drawers. The moving strip above the reader has the tracks lengthways. Keep the brass edges out of the eight tracks.

A Snips leaves the high rail as you come along it. On the bed of the Canyon a Nib runs from the offcuts under a gate. Coming into the Index from that end, follow the dots left to the rail or turn right to the counter. Stand at (19.54, 22.09, 15.6) and use the little bell. Both Choristers answer. Come back one floor down for the drawer with your name on it. The marks are in `way.ts` and `drum.ts`, the four animals in `world/plan/cards.ts`.

The throws in both rooms still land in the same places. The walker got up all eight drawers first try both on the clock and after the Reader stopped. All six ways through the Canyon and thirty through the Index went through. The slow one in the Index was ca-16 to ca-14 at 148 s. The walker missed the hoist four times at the upper landing. No change to the hoist or its calls in this pass.

One count each way with `life-road.mjs`, at 6 m/s as in [Quiet stretches](quiet.md). The longest stretch without anybody at anything in sight from the Ear through the Hall of Holes was 24 s (65 s on 28 December). From Last Card through the Ear it was 30.5 s (71 s then). Use `--legs 48:52` one way and `--legs 51:64` the other, counting only Last Card through the Ear on the return. Check the room names when the road changes. Both birds came into sight on both runs, for barely a second each time. Without a detour to the bell the Index itself is still quiet for about twenty seconds.

## Over the Laced Stair, 27 December

From the upper doorway pin the west rail, then the short shelf at the head of the west window, then the near edge of the high walk. Catch the second pin promptly before the camera comes round against the wall. The blue-green lights over the walk pick up the colour of the binding below. In `works.ts`, keep the lower wire open to the valley and the upper glass milky. Above the last washline you used to see into the floors overhead.

Replay all three throws with `node tools/underloom/walk-node.mjs --room cards.lacestair --door ca-10 --script tools/underloom/checks/perches.js`.

## Above the Index and over the Canyon, 27 December

The Index has a winding floor in the seven metres of headroom under the Yard. From the upper gallery throw across the well to (-4.23, 38.91, 10.22), pull in and hop onto the ring. Follow the punched cards to the two spools. Look straight up from the rim to read the eight rows of the Index card, one to a spoke, from the middle out.

In the Canyon stand on the canopy over the way in from the Ear, at (-32.19, 43.28, 11.82). Pin the end of the upright at (-34.99, 51.85, 6.6), pull in and hop onto the cap. The gap in the handrail faces two lamps at the bell of the Ear. Jump southwest and dash a little after takeoff. The outer corner of the board catches you six metres down. Walk across the green cloth towards the horn and slide down the paper onto the spiral. The arch below stays as it was.

The two rooms show one another even when the lower arch is out of sight. The gable in the distant view belongs to the Canyon and goes away with it when the actual stacks are drawn. Keep the cap at 52 m. The rail stands 1.4 m proud of the room, in free air. See [the throws and the crossing](../../../tools/underloom/checks/perches.js) for the replay.

All thirty ways through the Index, six through the Canyon and two through the Ear took the same number of seconds before and after. In the replay Ravel lands at (9.02, 14, -11.78) and comes down to (4.98, 5.09, -6.13) in the Ear.

## Above the Storm Door, 27 December

From the lint on the green binding, pin the north face of the tie at (0, 18.05, 1.6). Pull in, hop forward and walk three metres east. South, the kite in the fanlight is at eye level through the rain. North, three cards hang to dry. The upper posts carry the purlins, the purlins carry the rails and the rails carry the iron louvres over the broken boards. Keep the overlap. Straight bars stopped a whole body but left room to catch the lip above them and pull through. The lower windows have clouded glass behind the bars.

The two doors, the climb to the lint and the line onto the tie were walked. In `tools/underloom/checks/perches.js`, the `roof` throw still sticks in wood. It leaves Ravel hanging inside. See [the survey](perches.md) for the other roofs.

## After the critic's walk, first part, 26 December

- **Reading**. The talk begins on stepping over the brass line, no longer on the stair. First over the hero's shoulder, then the face among its cards; the portrait beside the words is its own. The camera keeps out of the gown in the fight.
- **Yard**. A stack as high as a house has gone over between the two doors (`fallen` in `cliffs.ts`), so the way from one to the other goes round it, through the middle, under the green cloth it was bound in (`binding`). Its sides are closed with clips, or one could hop into the slots. A Shuttlejaw has its head in the offcuts, a Shears stands on the knife: both staged for the first visit (`staged` in the plan; marks `jaw`, `heron`). Under the cloth, the leaning sheet and the sheet over the two stacks the Shears can't stoop: it needs about 5.4 m of air.
- **Holes**. A Linkman waits on the dark floor (mark `waits`) and leads to the corner behind the pier (`den`). He is civil until one is in that corner or close enough to touch.
- **Chute**. One great heap in the far corner and a small one (`heap` in `cliffs.ts`: goes into the floor along its edge, stays high where it has a wall). The dots lie on its height. Nothing near the cage and the door.
- Deckles and Punches still have no body and are not to be seen. The Snips in the Chain and the Storm Door cut lines and steal, they don't bite the hero.

## After the critic's walk, second part, 26 December

- **Light by room**. `regions/cards/palette.ts`, named in the plan: Ear plum, Canyon cool grey, Press copper, Yard rose, Holes blue, Stair sage, Last Card violet. The Index and the rest keep the shared `cards`. What says where to go is the same green cloth everywhere.
- **Chain**. It moves on by exactly one link and stands one step (`xxx.xxx.`, `LINK.n` 8, `LINK.first`), so a link always halts at the brass plate, at 16 m, at 32 m and beside the upper deck. The ride is 12.9 s, was 25; the longest wait 3.4 s, was 6.8. After the Reader a blow stops it at the next halt, not between. `ascent` in `works.ts` is what one passes.
- **Canyon**. A card stands with its back up over the way in from the leaves (`bowed` in `cliffs.ts`), and the Index's carpet comes out to it (`runner`). Both keep clear of the turning card at (-14, -4), which sweeps 8 m.
- **Yard**. When one comes near the Shuttlejaw cuts across under the cloth (mark `gap`), turns and comes back at one (mark `mouth`). Its lunge only takes who runs straight at it, so where and when it stops is all: with `mouth` 1.5 m nearer the entrance nobody was caught. Measured: straight down the middle at a jog, caught 4 of 4; one sidestep, or a line 1.3 m to either side, free every time; at a sprint past its open jaws, 4 of 4. The Shuttlejaw does follow through the door, and bit one on the landing of the Canyon until a brazier was put there (mark `fire`): it backs off from that, 10 runs of 10 with 20 s of peace. The Shears may hang about over the wall. The door in the Yard has a porch made of the same cloth.
- **Holes**. `SPOTS` in `works.ts`: light on the floor from the foot of the lamp's stair to under the way out. No `m.lamp` there: the Linkman keeps away from real lamps.
- **Last Card**. All the cards before it hang on the north and east walls, with fewer holes the higher one looks. Curtains, light and paper at the sewn door.

## After the critic's walk, last part, 26 December

- **Press**. The heads are piano hammers: iron with red felt on whatever comes down, and a cast weight on every length between two holes (`loads` in `works.ts`), so where nothing stands on a head one can stand under it. Each runs in an arch (`vault`); the rods go up through collars and show over the gallery, beside the shaft. Let go of, a head falls like something heavy and gives once on its felt (`stamps`); card, holes and beat are what they were. Two sounds, and the ground shakes up to 26 m away.
- **Stair**. The wheels are brass and lit, with a lamp on every spoke. One arrives 2.6 m further in, so that the dark door frame of the Hall is behind the camera, and the stacks stand apart.
- **Holes**. Instead of the two pale leaning cards: the box a card was held against to see whether it was cut right, left on.
- **Yard**. The Shuttlejaw eats south of the way, and crosses it in front of whoever comes (mark `cut`) before it goes on to `gap` and `mouth`. At a sprint it crosses about 5 m ahead, and one passes 1.2 m from it while it turns: free 4 of 4. Jog down the middle: caught 4 of 4. With a sidestep free 3 of 4, the fourth by its second lunge. `minds` 11.6 was found by trying: at 11 and at 12.5 half of the joggers get through.
- **Faults of scale**. Every window made by `side` has a clip across it now, bars or not. The grating in the Canyon has one too. Lower steps up to the white page and to the low sheaf in the Canyon. The Canyon's north wall under the Yard's landing is packets.

## The Index's wall, 27 December

- **What has happened is taken out.** From a thread over the floor (284°) to a broad place under the roof (222°) the drawers are gone and light comes through (`river` in `drum.ts`: where, how wide; `missing` cuts it). Each is a hole of its own with four sides and a back, 0.43 by 0.27 m and 0.36 deep, exactly over the painted drawer, so what is left between two is the wall itself. A clip lies over them: nobody gets in, nor does a camera. Some still have a card standing in them, a few are dark, some at the edge are half out (never where one walks).
- **Its loudness**: warm, the card stays the only white. Do not make it paler.
- **It lies on things** (`lain`): strips as wide as a drawer on both galleries, and along the rail. The two lamps for it are the wall lamps that hung there, taken off the wall; there are still 23.
- Whoever moves a door or a great drawer: `missing` keeps clear of both by itself.
- The ladder and the four drawers on the first gallery are solid and leave two metres to the rail.

## The Press's hammers, 27 December

- **Where hammers go when they are worn**: eight on a brass bar on brackets along the side of the stair, each larger than the last (`WORN`, `hammer` in `works.ts`), seen under the last stamp whenever that is up. A head across the end of a stick, wood, red felt, thick pale felt round the nose with the grooves of three strings. The fifth is gone: a bare shank, its glued end, a rag of red.
- The lowest hangs at 2.35 m, over the aisle one walks to the stair. Every head has a clip, so the camera goes round it.
- The lamp that lit the stair's side stands further off now, and that side is lit in cells of 0.8 m (`cell` of `climb`): with 3 m every head threw a black stripe down to the floor.
- From the stair itself one sees only the bar, like a rail. From the gallery nothing.

## The Reader and the way out, 26 December

- **Last Card**. Look through ca-14 from the Index. The lamp picks out the turn in the runner and the brass stair nosings. From the other balcony the scissors stand against the card above Unpick.
- **Reading**. Three tiers of punched cards face the lamp. Keep a radius of 15 m around (4, 4) clear to 6 m high. The inlay lies flat. The walker lost once, woke in the Blanks, won on the next try and returned through both doors without restarting the fight.
- **Misfiled**. The folded corners lead down to the green shade. Four stacks take you to the pin. No falling card here.
- **Chute**. The silver tray follows the old slide. The walking check cannot climb back from the Creel. The walker took the bucket up and went out through ca-17.

Checked all six doors from both sides, walked the upper edges and corners, and crossed the Yard curls 28 times without catching. The curls have no collision.

## The Reader's head and hands, 27 December

- `bosses/reader-head.ts` makes them, `bosses/reader.ts` moves them. The brass funnel sits over its right eye, the left one has dried shut. What is lit is a dome of its own (`lightOf`); the iris slides over it towards the hero (`gaze`), and two lids move by their points (`shutLids`). The eye is wide at the door and in every warning, tired in the last chapter, shut for the flail.
- Every hand has a place of its own in every blow of the last chapter: the card is held high and to one side, one hand is before the eye, four clap or reach. `stand(…, backs, aims)` in `reader.ts` says which way the back of an empty hand is turned and how far it is bent at the wrist. No two hands come nearer than 0.15 m, measured along palm and fingers over whole moves.
- A hand has the card by whichever edge its arm comes from. An arm that is too short keeps its card on it, so a card may hang up to half a metre short of where the pose says. Hits don't look at any of this.
- The blinking goes by the clock. Never ask `f.rand` for something that is only to look at: the fight's dice would fall otherwise.

## From the machinery to weather and silence, 26 December

- **Holes and the Stair**. The projector is on a fork. Its barrel points at the mirror under the roof, above dark shelves. Keep haze thin here so the steps carry across the whole room. The upper landing of the Stair now has side rails and an open front for the swing.
- **Yard**. Both doors look past the spans to the sloping knife. The three stacks on its left take you to the tape. The curls off the bed are thin enough to walk through.
- **Chain**. The bronze teeth turn with the carriages. Load at the brass plate on the left of the dais. Jumping from the foot of the steps misses the link. The timer and the two blows after the Reader work as before.
- **Storm Door**. Rain comes through the last bay. The loose shutter on the left shares the timer of the bang. Climb the binding behind the tall stack for the lint.
- **Blanks**. Follow the sheets to the sleeping place or the hanging tape to the page. Each stack has one solid under its slipping edges. Keep the side of the top step clear for the last jump.

The walker takes the round stair from Misfiled to the Copyists in 28 seconds. It reached the tape, lint and page and passed fifteen doors both ways. Looked through 22 open doorways from 2.6 m inside. From the Index the landing beyond ca-14 is visible but the turn to the stair is dark. Take that view again when working on the Last Card.

## The walk to the Stair, 26 December

The packet at the west end of the Canyon has slipped off the shelves. There is a short way over it or a walk round, with a lantern at the shutter. The stacks are warmer and there is haze along the bed. The grate still gives little away.

- **Index**. Look down from the end of the teal runner. The two lengths of card feed through the reader on the same tick as the eight drawers. The clock and the stop after the Reader come from `reading()`. There is a stair around the catalogue, and a second way up by the hoist at the north wall. The high and low doors share the same corner.
- **Copyists**. Follow the lamps along the runner. There is a writing glove on each register. The bed is to the right of the door, Quillon by the window.
- **Press**. The drive turns just past each arch. From the return gallery you see all six wheels turn together. The punches still take their timings and their gaps from the same card.
- **Holes**. The only day in here is made by a lamp. The holes in the mask, the white steps and their shafts use the same positions. The other card still leads to the shelf. This room no longer has windows, so it comes off the list in `stand.ts`.
- **Laced Stair**. From the middle shelf look across the two runs of the lift into the washing. The wheels and the pivots of the cards now meet, at the speed of the lift. There is a bed under the low gallery. Keep the space above the wheel clear for the swing to the upper landing.

Walked through all thirteen doors in both directions, including the return from Copyists, the Yard latch and the seals. The eight drawers and the eight squares each went in one try with `checks/cards.js`. The hero ran straight across the Press without a hit, then lost one stitch waiting under a head. From the Chain into the Press the camera looks down at the gallery before it shows the drive.

## Arrival, 26 December

Follow the lit row round the Ear, under the great horn and out onto the shelf. The nine-second echo is unchanged. In the Canyon climb the lacing or take the ring. Stop at the first lamp on the rail and look along the bindings towards the hoist. From the far end, a running jump with sprint and glide reaches the lint. The walker now knows this way.

The turning cards clear the bed by 90 cm. Wait, crouch, or go round their sunlit ends. Keep the south side clear for the walk back. The grate is still hard to see through even after the lantern went in. The Deckle encounter and an answering rhythm in the Ear are still ideas.

The other change is at the Storm Door. From the Chain the walker can now reach the lint and go on to the Crown. The door was also walked the other way.

## Previous checks, 25 December
**All fifteen rooms stand and their machines run. None of them dances as the score says, none sings.** `node tools/underloom/room.mjs cards` says "Nothing wrong"; 2,800 to 20,000 triangles, 9 to 16 draws a room.
- *Machines*, measured with checks/cards.js before the Reader: eight drawers climbed at the first try; the light road too; the Press run straight through without a hit; the slide 15.9 s, top 12.8 m/s; the chain 2.7 m/s. After the Reader (`--query after=1`): written, **never run whole**; only the chain was started by a blow and ridden.
- *Walks*: every pair of doors inside a room passed once, except in the Index: from ca-14 up to ca-2, ca-3, ca-4 and ca-16, and from ca-16 to ca-2 (a second hoist handle and a way by the foot of the stair were added since, and not run). **Three real roads through the region were walked** on 25 December (the third before the seals were mended; it passes none): Ear, Canyon, Index, Press, Chain, Laced Stair, Blanks, Reading with running, catch and toll after #reader (105 s of play); Last Card to the Chute with unpick; and from the Storm Door backwards to the Ear with running and catch only (3 minutes). Nothing walked it from the Ear *before* the Reader since ca-9 and ca-11 were mended.
- *Mended in the last ten minutes*: the glass, wax and thread in ca-9, ca-11, ca-17 and the glass case in the Index were never added to the world (`seal()` only makes one, it has to go through `r.add`), so they were walls nobody saw. They open now; **nobody has looked at them in a picture**. `regions/dye/moving.ts` `wax()` calls `seal()` the same way and very probably has the same fault.
- *The walker knows no way to* ca-patch-index (glass case, wants toll), ca-notion-tape (yard, on the guillotine), ca-spool-holes (the other card, 'shelf'): meant to need a trick, only the light road was tried by hand.
- *Never seen*: the Reader's fight inside this room with real input; the Last Card's stitch being taken; the Three's stall and Quillon after #reader; the Beat in any room (shelters are placed); Deckles and Punches moving here (Punches were just landing).

## Pictures still to build
1. **Last Card, from the upper stair**: make the back of the card the biggest dark shape in the room, a line of light round its edge, the scissors of light on the floor beyond it, and the lit seam of the drawer above.
2. Then a walk with the game's camera, four pictures a room (`album.mjs`), weakest first: chain, chute, stormdoor.

### Shapes and dance for the others (nothing of this is built, unless it says so)
- **Chain Drive**: dark, one great wheel at the top (it turns, built), lamps on every link (built), a second wheel in water at the foot. Ropes, governors and a pendulum between; the walls never seen. The pause of two steps is the breath; the climax is going over the wheel.
- **Deckle Yard**: a courtyard of offcuts with the sky, a guillotine as big as a house in the middle to circle (built small). The drifts are the Deckles; first one stands up edge-on. No clock here.
- **Dormitory**: vault cut in the rock instead of a hall, beds in niches, the warm stove, one big window with real weather. Ten gowns, eleven hooks (built). Leave it quiet.
- **Misfiled**: two walls that don't belong together leaning at an angle, so that the room is a wedge; low roof; cards pinned in it with a corner turned down (built).
- **Blanks**: white stacks as a snowed-in valley, no straight wall, light from everywhere, no falling card, one's own heart (built).
- **Reading**: a round theatre of card benches going down to the ring; the Reader's lamp the only light; the audience is hundreds of upright cards that turn to follow you. Keep the arena clear: `ARENA` in end.ts and docs/underloom/bosses.md.
- **Chute**: a breath. A tin throat one sees nothing in, windows flying past, the flap, the sky.
- **Storm Door**: a barn roof half gone, swollen stacks leaning, the door banging every 4.5 s (built) and light swinging in with it; the first breath of the Crown.

## How to work on it
- `node tools/underloom/room.mjs cards.index --door ca-2 --out a.png --wide 960` (Node, 5 s; also `--cam x,y,z --look x,y,z`, `--map`, `--brief`). Light and shapes are right, textures plain.
- Real pictures: `node tools/underloom/album.mjs --out dir cards.index:ca-2>ca-16`, posed ones with `tools/underloom/tour.mjs`. A minute or two.
- `node tools/underloom/shot.mjs --room cards.index --script tools/underloom/checks/through.js --query "rooms=cards.canyon,cards.index,cards.press&knows=running+ladder+catch+bell+toll+wick+unpick"` walks every pair of doors. A road: `--room cards.ear ... --query "from=cards.ear&at=ca-lock&to=cards.canyon,cards.index,cards.press,cards.chain,cards.lacestair,cards.blanks,cards.reading&knows=running+catch+toll"`; from the Crown: `from=cards.stormdoor&at=kr-storm&to=cards.chain,cards.lacestair,cards.index&knows=running+catch`; the end: `from=cards.blanks&at=ca-11&to=cards.reading,cards.lastcard,cards.chute&knows=running+catch+toll+unpick&events=reader`.
- `--script tools/underloom/checks/cards.js --query "only=drawers,light,press,slide,chain&after=1"` for the machines. After big changes of shape: `node tools/underloom/anatomy/far.mjs cards`, commit `stand.ts`.

## Learnt the hard way
- Entering cards.reading without `events=reader` starts the fight's scene and freezes the walker for the rest of the run. With it, everything stands still until its card is struck (`start` in ways/cards.js does it).
- `seal()` from sim/goods makes a thing and does not add it: `r.add(seal(...))`. The thread's loose end is at the left foot of the door, and one has to stand by it.
- The walker's driver cuts a door's name off the end of a way and does not walk there: put `on('ca-2')` before it (ways/cards.js).
- Never keep `game.save` or its `flags` in a variable: a new game replaces them.
- Posts of the far view stood in my rooms until each room with a window called `r.outlook()` and far.mjs was run again.
- Two faces in one plane flicker: pale edges are laid 12 mm above, end faces are left out (`skip`). room.mjs finds most of them.
- Light is painted on corners: `cell` is how close they are. A sharp shadow wants `cell` 1 or less just there. Budget 60,000 triangles, 16 draws, 12 solid moving things.
- A lift's call handle must be within reach of the floor somebody comes from, on both sides of its shaft. A hoist under a rail bumps heads.
- A mover coming down on the hero carried them up on its back: stamps are not solid while somebody is caught (`caught` in machines.ts).
- Rows in `cards.*` drive the wall picture and the machine together. Change them only there.

## Against the bar before the two passes, 25 December
1. Most rooms are halls with things on the floor: one counts four walls and a lid from the door (press, chain, holes, stormdoor, chute).
2. Light is even and brown. Nothing is really dark or really bright, except the lit holes, and those are everywhere.
3. No composed picture. From the ca-2 door of the Index one sees a corridor.
4. No encounter is staged: animals are only given places.
5. The Laced Stair's leaves and the light squares are platforms with a good excuse.
6. The far side of windows is only pale; nobody has checked that what one sees is the place the score names.
