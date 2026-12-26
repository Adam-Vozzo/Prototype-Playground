# The Drifts: handover

## What this is
The Drifts (15 rooms, a mill buried in lint; cold wind until the Carder stops). Plan: `src/prototypes/underloom/world/plan/drifts.ts`.
Code: `world/regions/drifts/` (`west.ts`, `east.ts`, `back.ts`, `mill.ts` shared pieces, `moving.ts`, `works.ts`, `index.ts`). Walker: `tools/underloom/ways/drifts.js`; check: `tools/underloom/checks/drifts.js` (its parts are at the bottom).

## Where it stands
All rooms built and furnished. `room.mjs drifts`: nothing wrong (three rooms' flicker fixed tonight).
**I did not finish a walk of my own**: the lines below come from the builder's last runs and the whole-game walk, so treat them as hints.

| Room | Last known | Broken or untested |
| --- | --- | --- |
| lintgate, field, fold | walked (dr-road to dr-4) | after the wind stops, field's climb at (-41, 26, -13) misses many hops |
| walk | 4>5, 4>6, 5>4, 5>6 passed | walking behind the herd at no stitches (`part=herd`) failed at z -18.8 of 26; the herd was changed afterwards, not retested |
| mill | 6>7 passed | other pairs not rechecked |
| drums | 7>8 passed once | the whole-game walk fails 7>8 at (0.3, 8, 6.2): stops at z 10.9. Look here first |
| needleroom | notice-board pins mostly work | a pin sometimes does not hold; dr-pin-coat "no handle", not taken |
| pickerhall | | 9>10 misses the cork pin at height 5.3 (whole-game walk): the road is cut here |
| blowroom, belt | | not rechecked |
| sortingloft | page and Teasel head taken | |
| vent | | walking to the lid from dr-14 found no way (items run); breath with the bell untested |
| thicket, ermineden, whiteout | visited | ermineden 5>16 once failed at a hop at (19.4, 5, 3); thicket not rechecked |
| all, after `#carder` | started | walk, thicket, mill, ermineden never tested with the wind stopped |

**Walked 25 December, 23:41 to 23:47** (`through.js`, three parts, with running and catch only). Right between their open doors: lintgate, thicket, mill (all six pairs), field (all twelve), fold, ermineden (5 and 16 both ways), belt but for one landing. Picker Hall 13>9 and Needleroom 9>8 pass. Stuck:
- belt: after `cr-belt`, the hop at (14.2, 3.6, -3.4) back to dr-12.
- never got into with these two stitches, so not walked: drums, blowroom, vent. walk, sortingloft and whiteout have only one door open with them.
- Picker Hall 9>10 and Drums 7>8, which cut the road earlier, are still not proven.

## What I was in the middle of
1. Run the whole region with `running+tacking` and read `walked`.
2. Picker Hall's pins (`cork()` in `ways/drifts.js`), since the road goes through them; then Drums 7>8.
3. The same with `events=carder`; then `checks/drifts.js --query part=herd,items`.

## How to work on it
    node tools/underloom/room.mjs drifts --brief
    node tools/underloom/shot.mjs --room drifts.lintgate --script tools/underloom/checks/through.js --query "rooms=drifts&knows=running+tacking&budget=420"
    node tools/underloom/shot.mjs --room drifts.walk --script tools/underloom/checks/drifts.js --query part=herd
A few minutes each once started; the queue can add many more.

## Learnt the hard way
- Ways use `on(x, z)` to find the lint's height, since it drops two metres after `#carder`.
- `gallery()` and `trail()` in `mill.ts` are offset by a few mm on purpose (flicker). `k.cap` already hangs wisps on its edges; do not add a cornice on the same line.
- The warm door to the Dyeworks (dr-warm) is open from the start.

## Against the bar (worst first)
From the builder's pictures, taken before tonight.
1. Indoor rooms (fold, mill, needleroom, sorting loft, lintgate) are dim brick boxes; the sorting loft is a floor and a bare wall.
2. Blow Room, Belt and Picker Hall read as empty haze or one large bare wall; no great object, no sense of the way on.
3. Fleeces indoors and far off read as white eggs. Ermine den's flag and mound look like placeholders.
4. Mound and floor textures show large square steps close up (thicket).
5. Where it was a pleasure: First Field's ruined glazed roof over the snow, White-Out's line of flags, the Warm Vent's drying lines.
No room has a score in `docs/underloom/score/`.
