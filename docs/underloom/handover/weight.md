# Handover: what the Loom Weight breaks

## What this is
One material, the best china: white, blue flowers, a star of old cracks with light in them, brass mends. Only the Weight goes through it. A dish on edge walls something up (a swing), a dish on its back lies over a hole (a plunge).
Where else in the world it should go: `docs/underloom/shapes/weight.md`. Built: Mother's Larder, the plate in the gallery floor above the Hall, the pay hatch between the Counting House and the Turning Stair (`regions/creel/low.ts`, `hatch()`), and the dish in the net between the Ropewalk and the Drowned Landing (`regions/thrums/walk.ts`, `patch()`).
Files: `sim/goods/china.ts` (the call, the blows, the falling), `sim/goods/crockery.ts` (shapes, paint, how it is cut), `audio/bank/china.ts`, `player/combat.ts` (`fit`), and as the example `world/regions/moth/larder.ts`.

## Putting one in a room
In the room's `live`:

    china(r, { id: 'slot', form: 'dish', at: [1.5, 0, 12], yaw: Math.PI, wide: 3.4, high: 3.2 });
    china(r, { id: 'patch', form: 'lid', at: [5, -1.45, 0], wide: 3.6, high: 3.6, over: (x, z) => net(5 + x, z) - net(5, 0) });
    china(r, { id: 'pot', form: turned(egg(0.8, 2)), at: [2, 0, 1], blows: 1, open: (fresh) => { /* put out what was in it */ } });

- `at` is the middle of the lower edge (dish) or of the hole (lid). Leave 0.2 more than the hole all round. `over` is the lie of the floor, metres above `at`, for a lid in a slope or a net.
- **You cut the hole and make its edge**, in the shape. China only fills it. A dish needs something it stands on and something that holds it at the top; a lid needs a rim. What stays standing after the blow hangs from there.
- `open(fresh)` runs at the blow and again whenever the room is made with it broken: put lint out only by `r.item`, which knows if it has been taken.
- `both: true` for a dish people see from behind as well: flowers on both sides. `knock` runs at every blow that doesn't break it; `form.sheds` names what falls off at the first one (the pig's ear), and a cap with `seat()` jumps up and sits askew.
- A lid is painted underneath too, without light: its border lies inside what the hole leaves to be seen (`framed`), and its cracks are dark there.
- `broken: true` is one that somebody broke before we came.

In the plan, whatever lies behind it gets `needs: 'weight'`:
- **Into a room beside it:** the wall gets thick. The hatch is a trough 4.6 m long inside the Counting House, with a door `kind: 'arch'` at its far end, so that the room with the china keeps both sides of it. What was behind it lies in a pocket at the side, out of sight until one is through.
- An item or a door inside the room: `needs: 'weight'` on it, `back` if the other side has another way. A way that is open for everybody once broken still says `weight`: the plan thinks of the first time.
- **Into a room below:** a door `kind: 'drop'`, `needs: 'weight'`, and in `places.ts` `face: 'down'` at the floor of the upper room. If the two boxes don't touch, add `atB` and `faceB: 'up'` at the ceiling of the lower one: the engine then boards the sides between them (up to 12 m) and loads the room below as for any hole. If the rooms have a throat of their own there (the Ropewalk's), give the door an `outline`, `[[-1, 0], [-1, 1], [1, 1], [1, 0]]`: then no boards are put in, and neither room is drawn from the other. The upper one asks with `r.show`, the lower one paints what is overhead and puts `beneath(r, { room, id, at, wide, high })` into it. Its `at` stays on the floor of the box, also where the net hangs lower. The china belongs to the UPPER room and lies on the door: `at: r.doors['th-x'].at`.
- The break is saved once, with the room that has the china. The other room asks `broken(r, 'thrums.ropewalk', 'patch')` if it has something of its own to change (a patch of daylight, a shadow).

## With another head on
Whoever owns the Weight needn't wear it. China says `wants: 'weight'`; a blow or a plunge at such a thing puts the Weight on for that one blow and gives the other head back. Everywhere else one hits with what one wears, so the heads still matter. Not owning it: a chip, a dull note, one line of text at most every 9 s.

## Numbers
- Dish 2 blows, lid 1 plunge (0.46 s of sagging, then it goes), hollow ware as told. A lid counts a plunge only within 0.42 of its width from the middle.
- Dish or lid 2152 triangles and 2944 more for the cracks, egg 1330 and 1344; 2 draws each. 2 to 4 ms to make, 0.8 ms for the blow, 0.2 ms a step while it falls (0.7 at worst).
- Loudest sound -14 (`china.break`), in line with the rest of the bank.

## Checking
    node tools/underloom/shot.mjs --room moth.hall --script tools/underloom/checks/larder.js      # in, everything broken, out, all still open, back in the hall
    node tools/underloom/shot.mjs --blind --room creel.counting --script tools/underloom/checks/hatch.js      # the hatch from the office; from the stair: --room thrums.fringe --query from=stair
    node tools/underloom/shot.mjs --blind --room thrums.ropewalk --script tools/underloom/checks/net.js      # holds, breaks, the fall, no stitch lost, home, in again
    node tools/underloom/film.mjs tools/underloom/films/china.js out/dish.jpg --room moth.larder --query "do=dish"      # or pig, egg, parcels, chip; plate with --room moth.hall

Tried by script, not built: a sloped lid on the hole in the yard of the proof world, and lids level and sloped on `tr-hole` (The Weights into the Dry Gallery, 2 m of nothing between): one stands on it, falls through, and arrives.

## What is weak
Rough, and nobody has judged it.
- From the far side of the Hall the plate overhead is hidden by the dresses; one sees it from under the gallery only.
- The hatch: Quillon can stand in front of it, seen from the rug. From behind, the lintel hides the plate's upper edge. Coming into the Turning Stair by `cr-3` one sees it only at the side.
- The net: the lake's bed is dark under the place one falls to, and there is nothing to find down there without the lead soles. What one gets is the fall, a bed and a way home.
- Mister Addle in the egg is only seen from close by.
- On the Hall's floor the pieces are hard to tell from other scraps after a minute; nobody has asked whether they should stay for good.
