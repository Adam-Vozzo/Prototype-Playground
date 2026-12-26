# The Harness: handover

## What this is
16 rooms of offices hung from the heddle strings; rule of silence until `#provost`; the climb to the Crown.
Plan `world/plan/harness.ts`; code `world/regions/harness/*`; check `tools/underloom/checks/harness.js`; ways `tools/underloom/ways/harness.js`.
Paths are under src/prototypes/underloom/ unless they begin with tools/.

## Narthex, 26 December

The [score](../score/harness.md) orders the sixteen rooms from town. Only the Narthex has had this pass. It lives in `narthex.ts`, called by `front.ts`. Three rows of boots hang from the rafters over a deep cloakroom. After the Provost there are mostly empty cords. Raspberry marks the slippers. The four great ovals on the bridge have no collision of their own. The deck under them must stay metal. The walker crossed it with thirteen rings in boots and none in slippers. The thin beam across the well is the other way.

Checked all three doors from 2.6 m on either side, walked through both ways, fetched the page and walked the edges of the two landings, the bridge and the beam. The north stair occupies part of the lower landing. Its solid starts at height 2. The beam's **top** is at 22.15.

Before this pass, the three climbs through ha-19 all worked. With catch and bell the next door failed in `outCB` at `harness.crownstair 7.2, 24.4, -13.2: could not get through ha-18`. Check again at the Crown Stair. At the West Window, ha-17 is half covered by the hung floor from the Gallery side. Look back through it from the Confessional too.

## Earlier checks
I ran only `room.mjs harness`. The last builder reported every way in walked without failure except ha-19 (the climb up the outside to the Crown; needs any two of ladder, bell, catch).
- ways by ring were all broken for one reason (an inner `from` hid the parameter in `ring`), fixed and committed by the coordinator (c8dda5b). ha-19 has NOT been re-run since: do that before changing any room.
- whole-game walk (13:00): nave ha-16>ha-14 "latched" (right: the latch opens from the court). Finds not reached: ha-spool-choir, ha-lint-2 (updraft), ha-notion-chalk (penitents), ha-page-stopped ("isn't there"), ha-patch-nave ("no floor"), ha-temper-window (gallery).
- room.mjs: 4 "wrong" flicker reports (vergers, tuning, court, stopped). In vergers it is the end caps of the great frame strings from world/frame.ts lying flush with floor and ceiling, inside the string, so unseen; I did not check the other three. The fix belongs to whoever owns frame.ts.
- room.mjs "look at": gallery and moorhead have holes with no ground; nave from ha-14 has no way down by walking and jumping (with the hat it may be fine).
- not checked by me: any room before or after `#provost`, the boss, `#tuned`.

**Walked 25 December, 23:44 to 23:50** (`through.js`, four parts, with running and catch only, so doors that need a ladder, bell or more aren't in it). Passed both ways: narthex, choir, refectory, penitents, vergers. Passed in part: tuning (from ha-11 and ha-13, not from ha-9), stopped (from cr-wind only), bellmaker (not to ha-8). Stuck:
- moorhead: the ring to the climb at (5, 11, -11) isn't reached; afterwards the walker stands at (10.3, 28, -8) on something it has no way for.
- nave: the air at (-14.6, 8.9, 39.3) isn't reached; ha-2 to ha-14 takes 149 s, by a detour.
- court: held by a scene (the Provost?) before it can leave by ha-14 or ha-15: the walker has to play that scene out first.
- updraft: the air at (-2.7, 22, 9) without the bell. crownstair: can't get down the hole. gallery, confessional, crownstair: nothing walked.

## What I was in the middle of
Nothing: I had not started. Next: `harness.js part=outLB`, `outCB`, `outCL`, then the finds above, then the after-parts (`after`, `chair`, `down`, `cards`).

## How to work on it
- `node tools/underloom/shot.mjs --room harness.moorhead --script tools/underloom/checks/harness.js --query part=outLB` (parts listed in the file; several with commas; `--visits n`)
- `node tools/underloom/walk-node.mjs --room harness.moorhead --script tools/underloom/checks/harness.js --query part=moor` (no queue, slower per step)
- `node tools/underloom/room.mjs harness --brief` (about a minute)

## Learnt the hard way
- Camera goes under for rings above: tilt the other way and let it settle 24 frames before throwing (see `ring`).
- `walls()` in the ways file is the two-wall climb; `air()` waits for the updraft to come on.
- The Four great strings are placed in world metres (office.ts `FOUR`), and frame.ts draws them on through the world.

## Against the bar (worst first)
From the builder's textured views at about 14:00, not from the hero's camera:
1. Every room is the same box: one plaster wall, one pale light, grey-white floor. Little to tell them apart or to remember.
2. Platforms on strings in the middle of halls (refectory/choir side), which the bar forbids by name.
3. The hanging strings are flat white bars that blow out and hide the room behind them.
4. Through the windows and in the open rooms there is bare white, no far view.
5. HUSH and HUM in block letters look like placeholders.
6. Good starts: the bells, the laid table, shafts of light from the lancets. The score was added later.
