# The Treadles: handover

## What this is
The drowned region (16 rooms; water is matter; the stitch `plumb` lets the hero walk the bed; `#treadler` drops the water).
Plan `src/prototypes/underloom/world/plan/treadles.ts`; code `world/regions/treadles/*`; check `tools/underloom/checks/treadles.js`; hand-written ways `tools/underloom/ways/treadles.js`.

## Where it stands
All rooms furnished; `room.mjs treadles` has nothing wrong. Walked with the real hero on 25 Dec (check parts, the part name in brackets):
- goes: in by the hole in the Weights and home by the stairs (`hole`, 12 s); bell, first sump, crank hall, eel race and back (`stairs`, 88 s); eel race to pike pool (first leg of `kelp`).
- goes, 26 Dec: `ladder`, `catch`, `over` (only the dash: over the broken rail, roof, window, Windlass, Lamp Room, Diving Bell and home, 72 s) and `overlow` (the same after `#treadler`, 79 s).
- goes, 26 Dec: `stairs`, `dry` and `low`, and every door to every other in the Windlass, Lamp Room, Diving Bell and First Sump, water high and low. One pair fails only in the test: put down at tr-2 inside the full Windlass after another walk, the hero falls with the water; coming in from the Lamp Room that doesn't happen.
- goes: `bell` (ride down in the bell with a ladder, then to the crank hall, 37 s); the check now walks into the bell by named points.
- `kelp` past the pike: was "tr-12 is held". boss-a has since made Old Pike leave doors shut to nobody (bosses/pike.ts, fight.ts); not re-walked. The walker cuts across and will wake him; a listed way round the edge would be better.
- Not run at all by me: `root left sluice right rightway chapel home hall roll back`, so nothing after `#treadler` and neither pedal event.
- The builder's run before the walker learnt water (so only hints) failed: left, chapel (no way to tr-13), home (climb to tr-climb), hall, roll.
- Windlass: by reading, nobody can be stranded (every water stop is 1 m under a landing with its own wheel; entering from below snaps the water down). Not played at every level, or after dying.
- Moved: the cushion's mark in street.ts `foot` was inside the Treadler's skirt (unreachable); now at -8, 0.3, -12. boss-a measured tr-14 reachable after `#treadler`.
- Rooms not walked by anybody at all: chapel, kelp, foot, lowroad, climb, underbeam.

## Remaking the rooms
Order and a verdict for each room: ../score/treadles.md. Done: Dry Gallery (`gallery.ts`), Windlass (`well.ts`), Lamp Room and Diving Bell (`shore.ts`, and the bell itself in `things.ts`), First Sump (`sump.ts`). Next: Crank Hall, then left/right (the two events gate the boss); everything after `#treadler` wants walking.

- Under water the picture takes two thirds of its colour from the water's own (`look/post.ts`), so a room's depth of light is mostly the colour given to `flood` or `pool`: GREEN in well.ts, INK in things.ts, NIGHT in sump.ts. The darker that is, the more the lamps count.

- The way over the roof is meant (pseudoregalia.md). The plan says `ladder|catch|running` for tr-1 since 26 December: a scripted hero up to 0.7 m off at every jump got in 20 times of 20, up to 1.5 m off 14 of 20.
- The second ring hangs at 17.6, 23.2, -7.5. At 25.2 it threw one on to the roof.
- The vault stands away from the room's box, so `anatomy/holes.mjs` takes the slack above it for windows. The gallery's lines in `vistas/holes.ts` are put in by hand: keep them when you run it.
- The spawn a link to tr-hole uses stands beside the hole, between the two rooms, and can't get to it. It was so before. Falling through from the Weights is fine.

## How to work on it
- `node tools/underloom/walk-node.mjs --room treadles.drygallery --script tools/underloom/checks/treadles.js --query part=hole` — the whole game in Node, no browser queue; `hole` takes 60 s, long parts several minutes. Prints only when a part ends.
- `node tools/underloom/shot.mjs ... --query "part=hole,ladder,catch" --visits 3` — the browser; the queue added 3 to 10 minutes per run on the shared machine.
- `node tools/underloom/room.mjs treadles --brief` (seconds), `plan.mjs`.

## Learnt the hard way
- To see a room after `#treadler`, start `shot.mjs` in another region's room: one already built keeps its water.
- Ring marks are in gallery.ts; `furnish()` in things.ts makes the rings. A new room needs `furnish` or `wet` in index.ts.
- `fold()` from ways/thrums.js can return with the hero on the wrong wall, then let go; it is not enough where the top is uneven.
- `drive.js` finds no floor on a moving thing (the bell): walk it by points.
- Shapes are built in a worker and must be deterministic; water that moves is made in the live half.

## Against the bar
See the table in ../score/treadles.md, from pictures at every door on 26 December.
