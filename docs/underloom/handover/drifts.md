# The Drifts: handover

## What this is
The Drifts (15 rooms, a mill buried in lint; cold wind until the Carder stops). Plan: `src/prototypes/underloom/world/plan/drifts.ts`.
Code: `world/regions/drifts/` (`arrival.ts` Lint Gate and First Field, `wheel.ts` the great wheel, `west.ts` the Fold, `east.ts`, `back.ts`, `works.ts`; `mill.ts` and `dress.ts` shared pieces, `moving.ts`, `air.ts`, `palette.ts`, `index.ts`). Walker: `tools/underloom/ways/drifts.js`; check: `tools/underloom/checks/drifts.js` (its parts are at the bottom).

## Where it stands
All rooms built and furnished. `room.mjs drifts`: nothing wrong (three rooms' flicker fixed tonight).
**I did not finish a walk of my own**: the lines below come from the builder's last runs and the whole-game walk, so treat them as hints.

| Room | Last known | Broken or untested |
| --- | --- | --- |
| lintgate, field | remade 26 December; all 18 pairs of doors walked, with the wind and after `#carder`, no way of their own needed; dr-lint-1 taken | the first picture after loading straight into lintgate by dr-1 can have the camera inside the hero; going there from the field doesn't |
| fold | walked | |
| walk | 4>5, 4>6, 5>4, 5>6 passed | walking behind the herd at no stitches (`part=herd`) failed at z -18.8 of 26; the herd was changed afterwards, not retested |
| mill | 6>7 passed | other pairs not rechecked |
| drums | 7>8 passed once | the whole-game walk fails 7>8 at (0.3, 8, 6.2): stops at z 10.9. Look here first |
| needleroom | notice-board pins mostly work | a pin sometimes does not hold; dr-pin-coat "no handle", not taken |
| pickerhall | | 9>10 misses the cork pin at height 5.3 (whole-game walk): the road is cut here |
| blowroom, belt | | not rechecked |
| sortingloft | page and Teasel head taken | |
| vent | | walking to the lid from dr-14 found no way (items run); breath with the bell untested |
| thicket, ermineden, whiteout, walk | all pairs of doors, 26 December (running+tacking+wick) | ermineden 5>16 failed because its way climbed over the stair's own rail; it goes round by the foot now |
| all, after `#carder` | field, mill, thicket, walk, ermineden: all pairs of doors, 26 December; dr-notion-bodkin taken | the White Den's stair hung 2.4 m up and its bales 1.6 m, so nobody got through; both reach the boards now. Works, belt side and White-Out not walked with the wind stopped |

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
- Snow is soft because its corners are rounded: `land`, `k.soft` (and `m.quad`'s last argument). A flat quad of lint next to them looks like paper.
- The screen's grade pulls every colour near the palette's `fog` into it. A pink or lilac fog ate the red wheel; a pale cream one leaves red and blue alone. The blue belongs in `haze`.
- `blind: 1` in a palette turns off the far country, the clouds, the sun and an open room's far haze (White-Out). Its fog, `skyTop`, `skyLow`, `cloud` and `low.color` must then all be one colour, or an edge shows.
- A normal worked out from two points either side runs off the end of `(1 - t * t) ** 1.4` and comes out white, unlit: clamp it.
- `relief` in a palette gives far things a lit and a shaded side. `r.mist` far outside a room (see `field`) hides where they end.
- Anything of the far view that stands in a room is put away, but not the part of it above the room's box: two chimneys left their tops in the sky.
- `--events` only shows in the pictures of rooms made after it: start the tour in another region.
- The warm door to the Dyeworks (dr-warm) is open from the start.

## Against the bar (worst first)
From the builder's pictures, taken before tonight.
1. Indoor rooms (fold, mill, needleroom, sorting loft) are dim brick boxes; the sorting loft is a floor and a bare wall.
2. Blow Room, Belt and Picker Hall read as empty haze or one large bare wall; no great object, no sense of the way on.
3. Fleeces indoors and far off read as white eggs. 
4. Mound and floor textures show large square steps close up (thicket).
5. White-Out: put right 26 December (`blind` in its palette). Nobody has walked it by post alone yet.
6. Where it was a pleasure: the First Field from its door, the Warm Vent's drying lines.
The score of the region, room by room, is `docs/underloom/score/drifts.md`. Lint Gate and First Field are written out; the rest are a line each.
