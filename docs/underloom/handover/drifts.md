# The Drifts: handover

## What this is
The Drifts (15 rooms, a mill buried in lint; cold wind until the Carder stops). Plan: `src/prototypes/underloom/world/plan/drifts.ts`.
Code: `world/regions/drifts/` (`arrival.ts` Lint Gate and First Field, `wheel.ts` the great wheel, `west.ts` the Fold, `east.ts`, `back.ts`, `works.ts`; `mill.ts` and `dress.ts` shared pieces, `moving.ts`, `air.ts`, `palette.ts`, `index.ts`). Walker: `tools/underloom/ways/drifts.js`; check: `tools/underloom/checks/drifts.js` (its parts are at the bottom).

## Where it stands
All rooms built and furnished. `room.mjs drifts`: nothing wrong.

| Room | Last known | Broken or untested |
| --- | --- | --- |
| lintgate, field | remade 26 December; all 18 pairs of doors walked, with the wind and after `#carder`, no way of their own needed; dr-lint-1 taken | the first picture after loading straight into lintgate by dr-1 can have the camera inside the hero; going there from the field doesn't |
| fold | walked | |
| walk | 4>5, 4>6, 5>4, 5>6 passed | walking behind the herd at no stitches (`part=herd`) failed at z -18.8 of 26; the herd was changed afterwards, not retested |
| mill | all six pairs, with the wind and after `#carder`, 26 December | |
| drums | all six pairs, both states, 26 December | with the wind the third drum carries you; `room.mjs` therefore says "no way by walking". After `#carder` the drums stand, so there is a stair over them (4.6, 8, 5.6) |
| needleroom | 8>9 and 9>8, both states, 26 December, with one pin | dr-pin-coat not rechecked |
| pickerhall | 9>10, 10>9, 13>9, both states, 26 December, with one pin | **9>13 and 10>13: nobody has shown that the way up to the loft door can be done** (no scripted way). 13>10 along the beams falls short; down to the floor and up again works. The quilt not rechecked |
| blowroom | 10>11, 11>10, both states; the Carder in its real room (`arenas.js`, `who=carder`): all ok, 26 December | |
| belt | five of six, 26 December | cr-belt>dr-12: the hop at (15.5, 0.8, -2.9) is missed six times |
| sortingloft | page and Teasel head taken | |
| vent | | dy-vent>dr-14: no scripted way up the 21 m; breath with the bell untested |
| thicket, ermineden, whiteout, walk | all pairs of doors, 26 December (running+tacking+wick) | ermineden 5>16 failed because its way climbed over the stair's own rail; it goes round by the foot now |
| all, after `#carder` | field, mill, thicket, walk, ermineden: all pairs of doors, 26 December; dr-notion-bodkin taken | the White Den's stair hung 2.4 m up and its bales 1.6 m, so nobody got through; both reach the boards now. Works, White-Out and Blow Room walked since; belt side not |

## Next
1. A way to dr-13, or a mend: see Picker Hall above.
2. Belt cr-belt>dr-12, Vent dy-vent>dr-14.
3. `checks/drifts.js --query part=herd,items`.
4. Rooms still to remake: fold, sortingloft (see the score).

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
- **A hero arrives here with one long pin.** Any cork wall higher than 3.5 m needs a rest every 2 to 3 m (`corkPillar`'s `rest`, the paste shelf in the Needle Room): throw, climb, stand, call it back. Both walls on the road needed three pins at once until 26 December, and that is what cut it.
- Why ways failed on the first run and passed on the second: White Den 5>16 climbed over its own stair's rail; the long gallery in the Walk was hit from below; the wind lane in the Walk pushes one off (meant); Fleeces grazing after `#carder` can box a hero in for a while.
- `deco(coat)` keeps `solid` if the coat has it (`iron`, `dark`, `old`): hoops of iron round a cork pillar stopped every pin. Write `solid: false` after it.
- `r.walls(..., { thick: 1 })` buries whatever `along()` hangs on the wall. The Blow Room's fans and windows were there all along.
- A standpoint for `eye.mjs` can be under the land: (0, 1, 0) in the Thicket is 3 m below the snow, and shows racks from where nobody can be.
- The warm door to the Dyeworks (dr-warm) is open from the start.

## Against the bar (worst first)
From pictures of 26 December.
1. Fold and Sorting Loft are still dim boxes; the Belt is only a stair.
2. Drums: from dr-7 it is still a grey drum before a grey wall, with three windows behind.
3. Mill: the attic floor is half bare boards. Posts stand in the middle of two of its pictures.
4. Picker Hall: from dr-9 the red thread leaves the picture to the left and the exit is up behind one's shoulder.
5. Needle Room: from dr-8 the coats are far off, and the board is what one sees.
6. Fleeces indoors and far off read as white eggs.
7. Best: the First Field from its door, the White-Out, the turn into the Blow Room, the Warm Vent's drying lines.
The score of the region, room by room, is `docs/underloom/score/drifts.md`. Fold, Belt, Sorting Loft and Vent are still a line each.
