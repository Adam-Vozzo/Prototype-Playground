# The Dyeworks: handover

## What this is
15 rooms: red burns, blue carries a shock, yellow is slick; `#pumps` opens the boiler side; `#dyer` drains the vats.
Plan `world/plan/dye.ts`; code `world/regions/dye/*` (soak.ts is the dye rules); checks `tools/underloom/checks/dye.js`. Ways: `tools/underloom/ways/dye.js`. Which colour belongs to which room, and what each still needs: [score/dye.md](../score/dye.md).
Paths are under src/prototypes/underloom/ unless they begin with tools/.

## The rework (from 26 December)
One colour to a room, and it gives the light; steam, stone and timber are pewter and linen. **Sluice Head, Tidemark Street, the Red Room, the Mixing Floor and Vent Foot are remade**: one road, from the way in off the Drifts to the way out to the Treadles. Scores in score/dye.md. The other ten are as they were.
- `regions/dye/sluice.ts` the shape, `sluicelive.ts` what moves (the fall; after `#dyer` the wheel turns), palette `dyeSluice` (one for before and after).
- `regions/dye/steam.ts` painted steam for a wall (`steam`, with a room's own `tone(x, y, z)`), and flat shapes standing in it (`shapes`, `arcade`). `on` lays the steam's colour over brick instead.
- `regions/dye/fall.ts` falling water, for `live`: a line of points down, a width, two colours. It stands still-ish for whoever asked for less motion.
- `pools(r, drop, size)` takes a size: the spills are accents now.
- The hero comes in red from the pool; the tap is left of the slope, before the sparks. Walked with the scripted hero, all six pairs of doors, before and after `#dyer`.
- `regions/dye/bones.ts` what the remade rooms are built of: `stone`, `paving`, `pale`, `timber`, `iron`; `barrel` (a vault over a whole room), `colonnade` (slim arches along a gallery; `dusk` in a dark room, or the shapes behind them come out blue), `blind` (arches laid on a big wall; in a frame turned to the west wall its u is minus z).
- `vent.ts`, `red.ts`, `mixing.ts` a room each; the street is in `street.ts`; `snow.ts` the flakes. Palettes `dyeVent`, `dyeRed` (then `dyeSluice` after `#dyer`), `dyeMixing`, `dyeStreet`.
- `cellar.ts`: `roof`, `piers`, `shell`, `launder`, `tub` take a `coat`. A vault needs its wall's half piers (`shell({ spring, half })`) or its feet hang in the air. `roof` gives back its height at a point: hang things from that.
- Mist is a box with edges one can see. Put two or three weak ones inside each other.
- A spill smaller than about 0.86 of its first size no longer covers the scripted hero in Vent Foot, and "blue makes a wire of her" fails (`checks/dye.js`, `part=soak`).
- Rails: every gallery of these rooms that ended in air has one now, tried by walking a real hero off each edge. Open on purpose: the vat's rim, the lock wall, the quay.

| | triangles before / after `#dyer` | draws |
|---|---|---|
| Vent Foot | 9,200 | 14 |
| Mixing Floor | 28,500 | 16 |
| Red Room | 14,400 | 13 |
| Sluice Head | 13,100 | 15 |
| Tidemark Street | 19,800 | 15 |

All within a third above the old ones, which was the limit set.

**Walked** (`through.js`): every pair of doors of the five after `#dyer`, and the road dy-1 > dy-18 > dy-19 > dy-17 > dy-16 > dy-1. Start such a run in another region (`--room selvage.town`), or the first room is built before the event has happened. Before `#dyer` every pair one can be asked for, but for the Red Room: Murrey's first scene has a choice in it, the walker can't make one, and stands there. With `g.save.flags['scene.murrey.before'] = 1` it walks all six pairs, so it is the scene and not the room. dy-18 is shut then, and pairs with it fail rightly.

**Weak, or not done:**
- Through dy-3 (Madder) and dy-5 (Woad) one looks at a brick wall, 8 and 12 metres off: those rooms are next.
- Things still hang loose in rooms not remade (`loose.mjs`): Drying Loft 8, Madder 3, Weld 3, Woad 3.
- Murrey's talk is filmed from behind his back and his portrait is an empty octagon. That is `story/`, not here.
- In his fight the red danger marks lie on a red floor.
- Vent Foot's middle gallery is mostly pale steam.

## Where the rest stands (older than the rework; what it says of the five rooms above is over)
I did not run anything here except `room.mjs dye` (nothing wrong). What follows is the builder's last runs, about 14:00 on 25 Dec; the walker has changed since.
Ways walked, door to door (`checks/through.js`):
- go: ventfoot (6/6), dryingloft (12/12), weld (dy-4 and dy-7), prentice, sluicehead (dy-17/19), mixing (nearly all pairs, some 90 s detours round to dy-4), woad (dy-5/9), steamlift, tidemark; kermeswall dy-7>dy-8 once, boiler dy-11>dy-10 once.
- don't: redroom (nothing; "tried six times to get to dy-16"), waxworks (nothing), samplebook (nothing), madder (nothing), kermeswall other pairs ("tried six times to get to dy-7").
- the whole-game walk (13:00): kermeswall dy-7>dy-8 "nothing called 'latch' in reach"; mixing dy-1>dy-5 gave up; finds not reached: dy-notion-soap (weld), dy-patch-wall (kermes wall), dy-lint-1 (drying loft).
Dye rules (`checks/dye.js`):
- pass: red shows, dries, catches, burns off; blue conducts, never dries, tap takes it off; yellow is slick and taps off; pumps start for a blue hero.
- mended since: the wax curtains (dy-12, dy-15, the shelf in the Waxworks) were never added to the world, so nothing could melt them. dy-12 and dy-15 now melt in three seconds and let one through (`checks/stitches.js`, `only=wax12,wax15`); the shelf hasn't been tried.
- fail: the burning lake shows at most 3 pieces alight (wants more than 5); the "safe" middle of the big stump costs 4 hearts.
**Walked 25 December, 23:50 to 23:55** (`through.js`, four parts, running and catch only). Passed between every open pair: ventfoot, weld, steamlift, dryingloft, woad, sluicehead, madder, prentice. Stuck: redroom (can't leave by dy-17 or dy-16; at dy-16 a scene has hold of the hero), boiler (dy-10 to dy-11; the other way passes), mixing (22 of its 30 pairs pass; not dy-1 > dy-5, dy-3 > dy-5 or dy-16, dy-4 > dy-6 or dy-16, dy-16 > dy-4, dy-5 or dy-6; dy-18 is only for afterwards). Not entered: kermeswall, waxworks, tidemark.
Not tried by anybody that I know of: every room after `#dyer` (tidemark and the mixing doors apart), the boss, the jars part.
soak.ts had an uncommitted one-word change (`standsIn` exported) made by somebody else tonight; it is theirs.

## What I was in the middle of
Nothing: I had not started. Next: `dye.js part=wax,lake`, then through.js for the five rooms that walk nothing, then everything with `--query events=pumps,dyer`.

## How to work on it
- `node tools/underloom/shot.mjs --room dye.madder --script tools/underloom/checks/dye.js --query "part=wax,lake"`
- `node tools/underloom/shot.mjs --room dye.redroom --script tools/underloom/checks/through.js --query "rooms=dye.redroom,dye.waxworks,dye.madder&knows=running+catch+ladder+wick"` (check each door's `needs` in the plan for the stitches)
- `node tools/underloom/walk-node.mjs` takes the same --room/--script/--query without a browser.
- `node tools/underloom/room.mjs dye --brief`

## Learnt the hard way
- A way written while a run waits in the queue is not in its bundle.
- dy-18 (to Tidemark Street) is the vat floor: only after `#dyer`; "knows no way to dy-18" without that event is right.
- The dye on the hero is read inside their own step: measure slipping by pushing them, as dye.js does.

## Against the bar (worst first)
From the builder's views (untextured or blind-lit, about 14:00):
1. Flat grey-brown fog over everything; the three colours, which are the region's whole idea, barely read outside their own vat. Several views are a plain grey field.
2. Rooms are boxes and long halls with vaults; no great object composed from a door except the drying loft's hung bolts, which hang against empty grey.
3. Doorways and the yard read as white holes (bare background).
