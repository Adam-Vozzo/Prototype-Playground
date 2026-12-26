# The Treadles: handover

## What this is
The drowned region (16 rooms; water is matter; the stitch `plumb` lets the hero walk the bed; `#treadler` drops the water).
Plan `src/prototypes/underloom/world/plan/treadles.ts`; code `world/regions/treadles/*`; check `tools/underloom/checks/treadles.js`; hand-written ways `tools/underloom/ways/treadles.js`.

## Where it stands
All rooms furnished; `room.mjs treadles` has nothing wrong. Walked with the real hero on 25 Dec (check parts, the part name in brackets):
- goes: in by the hole in the Weights and home by the stairs (`hole`, 12 s); bell, first sump, crank hall, eel race and back (`stairs`, 88 s); eel race to pike pool (first leg of `kelp`).
- `catch` (line only, gallery to Windlass): FAILS. The two rings work, but the second (mark at 18.8, 25.2, -7.4) throws the hero onto the gatehouse's slate roof (lands 20, 26.3) instead of in at its window (sill 21.2). Try the ring about 1 m lower, or a lamp and a drop from it.
- `ladder` (ladder only, gallery to Windlass): was failing at the fold. New `piers()` in ways/treadles.js gets up and over to the jetty (tried alone, lands 10.6, 23.2); the rest of the part (jump from the jetty into the window) not run since.
- goes: `bell` (ride down in the bell with a ladder, then to the crank hall, 37 s); the check now walks into the bell by named points.
- `kelp` past the pike: was "tr-12 is held". boss-a has since made Old Pike leave doors shut to nobody (bosses/pike.ts, fight.ts); not re-walked. The walker cuts across and will wake him; a listed way round the edge would be better.
- Not run at all by me: `root left sluice right rightway chapel home low dry hall roll back`, so nothing after `#treadler` and neither pedal event.
- The builder's run before the walker learnt water (so only hints) failed: left, chapel (no way to tr-13), home (climb to tr-climb), dry, hall, roll, and both Windlass walks back up to tr-1.
- Windlass: by reading, nobody can be stranded (every water stop is 1 m under a landing with its own wheel; entering from below snaps the water down). Not played at every level, or after dying.
- Moved: the cushion's mark in street.ts `foot` was inside the Treadler's skirt (unreachable); now at -8, 0.3, -12. boss-a measured tr-14 reachable after `#treadler`.
- Rooms not walked by anybody at all: windlass (up), lamproom, chapel, kelp, foot, lowroad, climb, underbeam.

## What I was in the middle of
Making the two ways to the Windlass go (they are the only road in from the gallery), in this order: run `ladder`, fix the ring for `catch`, then left/right (the two events gate the boss), then everything after `#treadler`.

## How to work on it
- `node tools/underloom/walk-node.mjs --room treadles.drygallery --script tools/underloom/checks/treadles.js --query part=hole` — the whole game in Node, no browser queue; `hole` takes 60 s, long parts several minutes. Prints only when a part ends.
- `node tools/underloom/shot.mjs ... --query "part=hole,ladder,catch" --visits 3` — the browser; the queue added 3 to 10 minutes per run on the shared machine.
- `node tools/underloom/room.mjs treadles --brief` (seconds), `plan.mjs`.

## Learnt the hard way
- Ring marks are in shore.ts; `furnish()` in things.ts makes the rings. A new room needs `furnish` or `wet` in index.ts.
- `fold()` from ways/thrums.js can return with the hero on the wrong wall, then let go; it is not enough where the top is uneven.
- `drive.js` finds no floor on a moving thing (the bell): walk it by points.
- Shapes are built in a worker and must be deterministic; water that moves is made in the live half.

## Against the bar (worst first)
From untextured door renders and reading, not from the game camera: no textured picture of any room was looked at.
1. Nearly every room is a box with a flat floor, a lid and a lamp post at the door; chapel, climb, first sump, foot and underbeam show nothing from the door but walls and fog. No composed views, no score (docs/underloom/score has none for this region).
2. One lamp post repeated as the only landmark; the great objects (crankshaft, pedals, the Treadler) don't read from the doors.
3. One murky green-grey throughout, little difference in dark/middle/bright.
4. Low road and left treadle (lit houses in water) are the best starts.
