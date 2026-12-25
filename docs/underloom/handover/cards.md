# Handover: cards (the Card Library, 15 rooms)

## What this is
The clockwork region: rooms run on punched cards one can read. Everything is in `src/prototypes/underloom/world/regions/cards/`: `pattern.ts` (the clock and the cards), `hall.ts` (building pieces), `way.ts` `drum.ts` `works.ts` `end.ts` (shapes, by room), `machines.ts` (what moves), `moving.ts` (rings, items, the falling card, the card on the wall that is read and can be struck, seals), `index.ts` (live half of each room).
Also: plan `world/plan/cards.ts`, sizes `world/plan/places.ts`, pieces `world/kits/cards.ts`, score `docs/underloom/score/cards.md` (**read it first**: phrases, pictures, six lines a room), walker's ways `tools/underloom/ways/cards.js`, machines' check `tools/underloom/checks/cards.js`, far view `world/vistas/stand.ts`.

## Where it stands
**All fifteen rooms stand and their machines run. None of them dances as the score says, none sings.** `node tools/underloom/room.mjs cards` says "Nothing wrong"; 2,800 to 20,000 triangles, 9 to 16 draws a room.
- *Machines*, measured with checks/cards.js before the Reader: eight drawers climbed at the first try; the light road too; the Press run straight through without a hit; the slide 15.9 s, top 12.8 m/s; the chain 2.7 m/s. After the Reader (`--query after=1`): written, **never run whole**; only the chain was started by a blow and ridden.
- *Walks*: every pair of doors inside a room passed once, except in the Index: from ca-14 up to ca-2, ca-3, ca-4 and ca-16, and from ca-16 to ca-2 (a second hoist handle and a way by the foot of the stair were added since, and not run). **Three real roads through the region were walked** on 25 December (the third before the seals were mended; it passes none): Ear, Canyon, Index, Press, Chain, Laced Stair, Blanks, Reading with running, catch and toll after #reader (105 s of play); Last Card to the Chute with unpick; and from the Storm Door backwards to the Ear with running and catch only (3 minutes). Nothing walked it from the Ear *before* the Reader since ca-9 and ca-11 were mended.
- *Mended in the last ten minutes*: the glass, wax and thread in ca-9, ca-11, ca-17 and the glass case in the Index were never added to the world (`seal()` only makes one, it has to go through `r.add`), so they were walls nobody saw. They open now; **nobody has looked at them in a picture**. `regions/dye/moving.ts` `wax()` calls `seal()` the same way and very probably has the same fault.
- *The walker knows no way to* ca-lint-1 (canyon, by line from the rail), ca-patch-index (glass case, wants toll), ca-notion-tape (yard, on the guillotine), ca-spool-holes (the other card, 'shelf'): meant to need a trick, only the light road was tried by hand.
- *Never seen*: the Reader's fight inside this room with real input; the Last Card's stitch being taken; the Three's stall and Quillon after #reader; the Beat in any room (shelters are placed); Deckles and Punches moving here (Punches were just landing).

## What I was in the middle of
The three composed pictures, the Index first, because it is the hub and every trip crosses it. Nothing of this is built. In order:
1. **Index: a ribbon and a tower.** Today: a drum of drawers with an empty flat floor and lit holes all round it like wallpaper. Build a tower of drawers and card in the middle, radius 5, stepped in, a stair round it, its top at y 12 with the reader on it (axis about y 15.5). A chain of cards 5 m wide comes out of a slot high in the south wall (azimuth 15°, y 36; 0 is south, 90 east), over the left shoulder of whoever stands in the ca-2 corner, dips through the reader, and rises away to a slot high in the north wall (azimuth 195°, y 33). Every step of the clock (9/8 s) it moves on by one card in 0.35 s, with a clack: the whole region's gear, in the hub. Do it as one InstancedMesh of about 60 cards with a copy of the part's material whose vertex shader also multiplies `instanceMatrix`; moving by exactly one card and starting again is seamless if all cards are alike. Still solid boxes along it, so that after #reader, when it stands, it is a road up.
   **Break the roof**: `daylight()`, no lid between azimuths 240° and 325° beyond r 10, no wall there above y 33, the square corner behind it open, fallen boards and drawers on the upper gallery below. The sun stands at (-0.62, 0.42, 0.66), so it comes over that corner, falls on the upper face of the rising strand and on the north-east wall at y 13 to 24. Through the hole one sees the Chain Drive's tower, which one will stand in. Then take away the ceiling lamp (power 1.7, it flattens everything) and all `written()` rows but one, and keep lamps only at doors, reader and stall. Put one to eight lit dots on the fronts of the eight great drawers, so that the stair can be counted from the far side.
2. **Canyon, from the top of the rail** (hero at -20.5, 41, 12, looking east). Today: a hall with cards in it. Hang twenty flats like stage wings along both long walls, each at another depth, length and slant, so that no wall is ever seen; let fallen cards make slopes and terraces along both sides with a dry bed winding between them to the well; take the east wall out altogether (parapet, unseen barrier), so that the last cards stand black against the sky; open a slit in the roof on the south side. Lamp posts stay: they are the scale. A shaft of sun on the lone card with the lint.
3. **Last Card, from the upper stair**: make the back of the card the biggest dark shape in the room, a line of light round its edge, the scissors of light on the floor beyond it, and the lit seam of the drawer above.
4. Then a walk with the game's camera, four pictures a room (`album.mjs`), weakest first: chain, chute, stormdoor, press.

### Shapes and dance for the others (nothing of this is built, unless it says so)
- **Ear**: a shell of card already bends out of sight; lower the wall at the start so that one can't see over it, and let the horn's light grow as one goes down. Echo after nine seconds works. Dance: whoever rings or stamps at the heart should hear their own rhythm played back; build on it with a door that answers.
- **Press**: the floor should be the bed of a machine: a frame of iron over it with six heads on one crankshaft that one sees turning, trenches between the rows, the board readable from the door. Light only from under the heads: the bright edge (built) and a red-hot card slot. The gallery back over it is the second look.
- **Hall of Holes**: one lamp like a sun at one's elbow (built) and nothing else lit. Drop the floor by 12 m so that the squares cross a gulf; shelves as cliffs either side; the whole beam seen in the air, with the card's shadow walking along it.
- **Laced Stair**: leaves pass up through floors, a hole after a hole; make each storey another room one looks into for four seconds (a desk, a bed, somebody's coat), so the ride is a film strip. Tall window on the one side only.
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

## Against the bar (worst first)
1. Most rooms are halls with things on the floor: one counts four walls and a lid from the door (press, chain, holes, stormdoor, chute).
2. Light is even and brown. Nothing is really dark or really bright, except the lit holes, and those are everywhere.
3. No composed picture. From the ca-2 door of the Index one sees a corridor.
4. No encounter is staged: animals are only given places.
5. The Laced Stair's leaves and the light squares are platforms with a good excuse.
6. The far side of windows is only pale; nobody has checked that what one sees is the place the score names.
