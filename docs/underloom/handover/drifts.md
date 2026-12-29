# The Drifts: handover

## What this is
The Drifts (15 rooms, a mill buried in lint; cold wind until the Carder stops). Plan: `src/prototypes/underloom/world/plan/drifts.ts`.
Code: `world/regions/drifts/` (`arrival.ts` Lint Gate and First Field, `wheel.ts` the great wheel, `west.ts` the Fold, `east.ts`, `back.ts`, `works.ts`; `mill.ts` and `dress.ts` shared pieces, `moving.ts`, `air.ts`, `palette.ts`, `index.ts`). Walker: `tools/underloom/ways/drifts.js`; check: `tools/underloom/checks/drifts.js` (its parts are at the bottom).

## 29 December, the rooms off the road

- **Fold.** The two striped mittens sway on their lines. The lean changes when the save records `dr-page-wray`. The one-pin `count` test got the page. Walked all six pairs after the Carder, using the cast from Wray for both ways up to the wicket. The hatch still works on its own.
- **White Den and Thicket.** The approach now rises gradually to the first bin. A loose green strand goes over the flag, across the rail and through the latch to the combs. The hero took the Spare Bodkin and broke into the little comb store for its patch. The first coil sat too high on the lid for the ground check. It is thinner where it lies on the wood.
- **Getting up the Thicket.** Before the Carder the general walker tries six hops straight at the first rack from dr-3 and gives up near (-4.3, 0.4, 8.5). Walk the bends instead. From dr-3 pass (2, 0.6, 13.2), then from either lower door go by (15, 1.9, 11), (16.7, 3, 3.4), (5, 3.7, 1.4), (-16.4, 5.2, -1.2), (-16, 5.6, -8), (6, 7.2, -8.6), (16, 8.4, -11) and (16.4, 10, -17.5). Walked both ways up before and after. No change to the common walker. A detour in the test asked for the nonexistent `drifts.gate` between runs and went to Selvage. The independent post-Carder check passed all six Thicket pairs unaided.
- **White-Out.** Keep the fog. The smoke stains are in the lee and the little bootprints go from one shelter to the next. A test aimed at the foot of every pole hopped onto number 27 and stopped on top. Aiming 74 cm inside the spiral took the hero round all 41 in the wind. Took the temper and page by the lamp. The bell still belongs to the sitter.
- **Sorting Loft and Drums.** The big button is laced, the drawer pulls carry samples and the last buttons are at the scales. Reached both page and comb. The rails on the drum floor carry no collision. The rake lies across the last sweep.
- **Blow Room.** I timed the live builder in a separate Node walk, going away to the Field between visits. With the Carder still working it took 892 ms, including 647 ms before the first breath (including the first boss import), and 77 ms waiting at the 367 calls to breathe. After the fight, 120 ms then 54 ms, with 36 ms and 9 ms waiting respectively. The timeout covers the whole live builder. The original 15 s stall wasn't reproduced or profiled, so its cause is still open.
- **Checks.** The first batch ran out of its default 80 seconds. With a longer budget, 13 of 14 directed approaches on the working road passed, plus the switchback walk above. All 20 after the Carder passed, including the six in Fold. Checked all 13 door views and 39 stations. On one approach to the last lamp a near flag filled the camera. The sheet uses the clearer of the two runs with the same geometry. The upper gallery still hides some of the strand on the Den side.

## 29 December, from the buried clock to the fan

- **Field and Walk.** The sun catches the upper south turn of the red wool. The far edge and spokes are in shade. Walk used to wake from Field, count down for 30 seconds and send the herd off without the hero. In a timed run the six went as far as z 31 and came back. Nobody stuck. The wait now counts only inside the Walk. An underway round still finishes. Waiting 60 seconds in Field then following with no stitches worked.
- **The stair.** One black boot print on the landing after the Carder. The stair test's `cease()` writes straight to the save. This leaves high snow in a loaded Walk. Even sending the event while standing in the adjoining doorway and immediately moving there can leave a stale room. The world waits until the player is clear of that door to renew it. Sending the event in the Blow Room and returning via the Mill took the surface at (-5.2, -18) from 6 to 5.25 m. The return on foot worked in 5 seconds. No change to streaming or the walker.
- **Picker Hall.** The loose corner belongs to the item. With one pin go to (-11.59, 1.5, -0.75), aim at the pier near (-12.71, 4.19, 2.04), then turn round the four rests at 4.64, 6.44, 8.24 and 10.04 m. The ledge is at 12. The first layout caught the hero under the top shelf. On the wider turn the quilt was taken in 9.1 seconds from dr-9. Leave the open shot at z 6. The first swing missed its pin. Two more tries caught the counterweight at about 12.83 m and took the quilt in 8.6 and 8.9 seconds. The long way round by the east cork still works from all three doors.
- **Mill and Drums.** A new case, spindle and pendulum boss on the clock. The same `card()` builds each roller in both states, with the old running speed, clearances and last slat. Six routes apiece while moving and again at rest. In the live check the uphill ride from dr-7 took 14 seconds.
- **Belt and Fold.** The take-up wheel and its loose band sit over the six strands. All twelve Belt pairs passed. The loading shelf flush to the brick, wool above the boards and chute clear of the frame came in with e74be854. Fold itself is unchanged here. The general walker cannot plan the cast from the chest to dr-eye. From dr-2 go to Wray, from dr-12 walk to her, then use `wray>dr-eye`. With one pin both reached the Belt, in 24 and 19 seconds. One background load of the Blow Room timed out during that test.
- **Vent.** Each stone sector continues under the snow to the walls. Walked from each door to all four corners of its level, then held into each corner for 1.2 seconds. Grounded in all eight, including the stops against the pipes. From below, climb the chain. From above, the ring still hangs in the open centre of the hood.
- **Blow Room.** The front half of the fan casing stops at either side of the loading sill. A full ring buried a place to stand on the old ironwork. The ground check cleared on cutting it back. No edits to the arena floor, routes, fight or boss files.

The full region check passed for all 15 rooms. In nine rooms the general walker made 56 of 58 directed crossings after the Carder, with the other two walked using Wray's pin route above. All 20 pairs in the Belt, Vent and Picker Hall passed again after the last changes. The only remaining normals notices were individual vertices on the old banks in the Walk, with no area opposed. The close view of the print needs the Walk built after the event. Look from (-8.1, 5.7, -16.9). For the quilt, look from (-6, 1, 2) before landing on the shelf.

## 29 December, second set for review

- **Picker Hall**. From dr-9 the comb now spans the light at (-1.7, 6.25, 8). The two guides lean with it in plan. The cork over the west walk is a counterweight. Its face at (-7.3, 13.8, 6) takes the pin for the quilt. Keep the tacking rests on the post at (10, -10) clear. The red wool goes under the picker before coming back to that post.
- **Lint Gate**. The last bale hangs over the receiving floor. The two runners come in through the wool lift. The walls of the bore are sections at fixed x so the inside edge cannot turn through itself. The arch, the gatekeeper's window, the bend lamp and the red thread give the way in that order.
- **First Field**. The centre, inner radius and iron rim live together in `WHEEL`. Keep the front and back spokes apart at the foot. The mitten, reel and way through depend on that gap. The new round of red wool has a length across its folds as well as round the drum. The wheel strains at its bearing while the Carder runs. `index.ts` uses the existing long leather creak, low and intermittent. It is silent after #carder. All game checks are muted.
- **Fleece Walk**. The wind main has a yoke on either side of the herd's lane. The last two broken posts came out of the west row. Keep the one at (-12, -8), polished at shoulder height. The gap in the rail at dr-5 is where one can see down to the guard and the wind-blown rags. The stair between the engines still depends on #carder.
- **Walks**. All 30 directed pairs with running and tacking. All 24 in Gate, Field and Walk again with #carder. Also walked under the teeth to (-2.2, 0.43, 11) and down the gully through the wheel to (21.5, 2.1, -27.1). All three ways to the quilt worked. On the north gallery the walker sometimes tries a hop twice before going round.
- Before the third pass, after road and field the nearest Fleece was already 44 m away and the check missed it. The cause and fix are above. For part stair start in `drifts.pickerhall` with `part=stair&events=carder`. Starting near the Walk after another test twice left the hero against the high lint at (-5.2, 6, -18). From Picker Hall the check passed in 12 game seconds. Road, field and walkback passed.
- Three sinking patches on the Walk are now solid. Ground, bare views and loose pieces inside the four rooms came back clear. The normals check still reports individual corners on the old banks by the slit, with no area facing the wrong way. The white slashes visible through the bore are the moving strokes in `player/weather.ts`.
- All four shapes changed. The Fold and Belt are untouched here. The lead owns the distant views.

## 29 December, first two for review

The placement list and the plan both have fifteen rooms. The [score](../score/drifts.md) records the three worst faults in each, from 39 door views and 51 stations on the routes and above them. These are the pictures before the pass. The Fold and Belt belong to the hatch repair for now. Keep the Field porch and the Carder's floor.

- **Needle Room**. In `works.ts` the roof over the three rails now spans from wall to wall. The last coat on the west side of the first rail belongs at the old pin mark. The shoulders, sleeves, pockets and brass pegs live in `cloakroom.ts`. From the paste shelf the sun picks out that aisle. The pattern pieces on the board are paper, so pins still hit cork. The packing cases behind have battens and labels. Keep the crate tops clear for the drop.
- **Picker Hall**. In `picker.ts` the two guides carry a comb under the winding barrel. The belts lift it. From above, the fleece comes from a roll between the east windows. The two lamps that hung in mid-air at the east wall are on brackets. `corkPillar` in the Drifts kit now returns the radius at a given height so the wool follows the cork. Leave the hoop and the wool non-solid or the pin won't take. The high sightline from the loft door still depends on where one stands relative to the nearest post.
- Both room shapes changed. The lead makes the distant views anew. The outside check found one loose piece around (-44.6, 23, -60), by the Mooring drop, outside the Drifts. Do not try to fix that in these rooms.
- The hero with running and tacking went between all eight pairs of doors in the two rooms. On the south walk in Picker the walker still tries a jump straight onto the stair three times before taking the way round. The coat pin was taken from both doors without a stitch and the quilt from all three with what the plan asks. The region check still finds gaps and overlaps in the Fold and overlaps in the Belt in this checkout.

## Earlier walks
These were made before the hatch was added.

| Room | Last known | Broken or untested |
| --- | --- | --- |
| lintgate, field | remade 26 December; all 18 pairs of doors walked, with the wind and after `#carder`, no way of their own needed; dr-lint-1 taken | the first picture after loading straight into lintgate by dr-1 can have the camera inside the hero; going there from the field doesn't |
| fold | 2>12, 12>2, 27 December; page taken | |
| walk | rebuilt and dressed 27 December: the way through the engines (`CUT` in `east.ts`). With the wind a slit under an iron, too low even crouching, with the fire behind it; after `#carder` a stair (22 s by the lane, 7 by the stair). All pairs of doors in both states; `checks/drifts.js` part herd, walkback, stair | One can still climb over the engines, from the bank north of the slit too, as before. The animals' map takes the slit for a hop: in 7 minutes none got stuck there; one hung about its mouth for 7 seconds, the longest any stood still was 2, and they bob on the bank before it |
| mill | all six pairs, with the wind and after `#carder`, 27 December; page taken | |
| drums | all six pairs, both states, 27 December | with the wind the third drum carries you; `room.mjs` therefore says "no way by walking". After `#carder` the drums stand, so there is a stair over them (4.6, 8, 5.6) |
| needleroom | 8>9 and 9>8, both states, 27 December, with one pin; dr-pin-coat taken. One pin as a ladder (`stitches.js`, `only=tacking`) goes up both faces of the board, except right under the paste shelf (x -6.2 to -4.6) | |
| pickerhall | all six pairs, 27 December. 10>13 needs `running`; 9>10 and 9>13 need `running` and `tacking` (one pin, for the cork) or `ladder` (the chimney). The quilt: with catch 8 s, without it by the cork and round, 17 s | One pin as a ladder gets from the cork to the gallery on the wall's side of the pillar (east to south-west); on the other side its shelves are in the way, and are the way |
| blowroom | 10>11, 11>10, both states; the Carder in its real room (`arenas.js`, `who=carder`): all ok, 27 December | |
| belt | all six, both states, 27 December | |
| sortingloft | page and Teasel head taken, 27 December | `checks/drifts.js` part items says "nowhere is there a head-teasel": its walker treads on it on the way to the page |
| vent | both ways, both states, 27 December: up by the chain with no stitch of its own; down with catch (the ring) or with ladder (three goes up the wall by the rungs, across to the perch, kick the weight) | Breath with the bell untested |
| thicket, ermineden, whiteout, walk | all pairs of doors, 26 December (running+tacking+wick) | ermineden 5>16 failed because its way climbed over the stair's own rail; it goes round by the foot now |
| all, after `#carder` | field, mill, thicket, walk, ermineden: all pairs of doors, 26 December; dr-notion-bodkin taken | the White Den's stair hung 2.4 m up and its bales 1.6 m, so nobody got through; both reach the boards now. Works, White-Out and Blow Room walked since; belt side not |
| all, each stitch alone | every door and thing once with each stitch the plan promises and no other, 27 December (`checks/needs.js`), also with a jump 0.3 m lower | dr-patch-thicket: dash through the wall of lint. dr-lint-2: over the turning drums and a throw. dr-temper-white: warm by a lamp first |

## The verdict's twelve mends (`score/drifts-verdict.md`), done 27 December
- **White-Out**: `closing()` in `moving.ts` hangs a white page behind the Thicket's arch and closes the air before the sill, both ways, also at a dash. `stream.ts` hides the far country while a `blind` cloud is up.
- **The Carder** sleeps until both combs and its eye have been in the picture for a third of a second (or it is struck). No time, harm or health changed. Its raised comb hangs before its face until it falls. Once stopped it is solid (`block()`), and the patch lies in front of it: the fight asked for a mark called `dr-patch-blow`, found none, and laid it inside the rollers.
- What the Carder is made of, 27 December: black iron, old wood, white lint, and wheels of brass with red lead on them. **The red lead is where to strike**: bright on a wheel that can be struck, brightest on one that is stuck, dull on one that is done with or whose turn hasn't come (the one at the back, until the last chapter). Don't use that orange on anything else in the room. The rollers were inside out until then; one looked at the far wall of them.
- **Needle Room**: crates behind the board, where thread and line come over. **Picker Hall**: a great window by the way up, with two sills to climb; a landing with rail and lamp at the loft's door. **Drums**: the first hangs 0.8 m higher, so the camera has room under it. **Mill**: the bob hangs where one sees it from the vent. **Den**: no rail before dr-16. **Belt**: one end of the roving goes to a lamp at the road's foot. **Loft**: two slits in the roof.
- After `#carder`: a low sun on the boards of the Drums and the Belt, the fan's shadow in the Blow Room (`dusk()` in `mill.ts`).

## Next
1. The shared camera keeps looking up after one has aimed up (Needle Room, from the pin on: 32 degrees up while one drops), and between two walls 3.9 m apart it has no room behind the hero (Picker Hall, 10, 5, -12).
2. The Walk and the Field's gap against the other fifteen doors of `shapes-drifts`: only dr-4, dr-5 and the stair have been done. The pale house one sees over the Field's wheel is the White Den from outside (`footed` and `snowed` in `world/vistas/regions.ts`: its eave, ventilators and bare slates). The wood on the level edge behind it is at the end of `regions` in the same file.
3. The breath in the Vent with the bell.

## How to work on it
    node tools/underloom/room.mjs drifts --brief
    node tools/underloom/shot.mjs --room drifts.lintgate --script tools/underloom/checks/through.js --query "rooms=drifts&knows=running+tacking&budget=420"
    node tools/underloom/shot.mjs --room drifts.walk --script tools/underloom/checks/drifts.js --query part=herd
A few minutes each once started; the queue can add many more.

## Learnt the hard way
- Ways use `on(x, z)` to find the lint's height, since it drops two metres after `#carder`.
- `gallery()` and `trail()` in `mill.ts` are offset by a few mm on purpose (flicker). `k.cap` already hangs wisps on its edges; do not add a cornice on the same line.
- Snow is soft because its corners are rounded: `land`, `k.soft` (and `m.quad`'s last argument). A flat quad of lint next to them looks like paper.
- What lies or hangs is made with `skin`, `lodged`, `tatters` (`dress.ts`): a net of points with the light run over it, and edges that go under what they lie on. Packed lint is `lap` (layers), what fell last is `lint` (white); where the two meet the white one hangs over. A snow face steeper than about 50 degrees with a cut edge reads as a plate, whatever it is made of. Where the lint stops on a bare floor it never stops in a line: `fringe` lays tongues over the edge of a small bare place (the Ermine Den's door); where most of a floor is lint and some of it bare, `sheet` is the whole of it in one piece, thin where it ends, and what is bare is a shape you give it (the Vent: where the herd goes). A second piece laid on the first shows its rim from three metres, and a ring of tongues is a flower. No corner lies in the ground: buried ones are baked dark. A stair that ends on boards gets `flight(..., { shoe: true })`.
- In the Walk nothing that hangs in the slit may come below 6.98, or it hides the fire; and no gap there may be .64 high: the clips behind the lint see to that.
- What a great roller weighs goes down through a `bearing` on the boards. Nothing heavy may end in the air.
- The screen's grade pulls every colour near the palette's `fog` into it. A pink or lilac fog ate the red wheel; a pale cream one leaves red and blue alone. The blue belongs in `haze`.
- `blind: 1` in a palette turns off the far country, the clouds, the sun and an open room's far haze (White-Out). Its fog, `skyTop`, `skyLow`, `cloud` and `low.color` must then all be one colour, or an edge shows.
- A normal worked out from two points either side runs off the end of `(1 - t * t) ** 1.4` and comes out white, unlit: clamp it.
- `relief` in a palette gives far things a lit and a shaded side. `r.mist` far outside a room (see `field`) hides where they end.
- Anything of the far view that stands in a room is put away, but not the part of it above the room's box: two chimneys left their tops in the sky.
- `--events` only shows in the pictures of rooms made after it: start the tour in another region.
- **A hero arrives here with one long pin.** Any cork wall higher than 3.5 m needs a rest every 2 to 3 m (`corkPillar`'s `rest`, the paste shelf in the Needle Room): throw, climb, stand, call it back. Both walls on the road needed three pins at once until 26 December, and that is what cut it.
- Why ways failed on the first run and passed on the second: White Den 5>16 climbed over its own stair's rail; the long gallery in the Walk was hit from below; the wind lane in the Walk pushes one off (meant); Fleeces grazing after `#carder` can box a hero in for a while.
- **Nothing may hang over the line of a climb.** A cap 15 cm proud of the board, and a shelf half way, each stopped a hero with one pin; a perch right over the Vent's rungs stopped one with the ladder. Edges flush, shelves and perches to the side. From one wall the ladder gets the feet 3.5 m up (4.5 at the top of the leap off it, which lands 2 m out).
- `deco(coat)` keeps `solid` if the coat has it (`iron`, `dark`, `old`): hoops of iron round a cork pillar stopped every pin. Write `solid: false` after it.
- `r.walls(..., { thick: 1 })` buries whatever `along()` hangs on the wall. The Blow Room's fans and windows were there all along.
- A standpoint for `eye.mjs` can be under the land: (0, 1, 0) in the Thicket is 3 m below the snow, and shows racks from where nobody can be.
- The warm door to the Dyeworks (dr-warm) is open from the start.
- `skirt(m, r)` carries the floor under the walls to where the room's invisible sides are. No further than 0.42 m from the box, or `room.mjs` finds ground behind the wall and looks out from there.
- A thing let into the ground goes black round its foot: the corners of `land` under it are in its shade, and it seems to hang. Lay it on the ground, or hide the join.
- Any floor above the lowest one goes on under the brick too, as `skirt` does for the lowest: the Vent's sheet reaches to 5 cm from the room's side. Its corners had been open once (`4e5319c0`), which is most likely where somebody fell. Walked again on 27 December, every edge, corner and both doors, in wind and calm: nobody falls.
- What hurts to stand on (`hackle`, 'hurt' zones) hurts once and throws the hero clear on to ground that is good (`game/footing.ts`, `Moves.clear`). Dead on it, one's knot lies two metres off. A new rack needs such ground within eight metres, or one is fetched to where one last stood safely.
- Wray's rack stands at the west wall of the Fold. It stood between the loft and her lit arch, and a newcomer died on it twice. Keep that line free.
- From the bed in the Dripping Stair to Wray it is 159 s without a hit, 82 s from the Ropewalk's bed, and about 90 s from the Stair with the latch th-16 open. No door or bed of the Drifts makes it long: 55 s of it is the climb in the Ropewalk.
- In the Vent a long press of jump takes one past the chain. A short one, leaning at it, gets hold of it.

## Against the bar (worst first)
From pictures of 27 December.
1. Sorting Loft, inner turn: a strip of day at the foot of the drawers, but still much brown.
2. Belt from the Creel's door: the roving leads off to the left, its lamp is out of the picture.
3. Picker Hall from the loft's door: the light far below is very small.
4. Needle Room: from dr-8 the coats are far off, and the board is what one sees.
5. After the Carder the works are by day, evenly lit and a bit flat.
6. Fleeces indoors and far off read as white eggs.
7. Best: the First Field from its door, the Drums, the Mill's clock, the Fold, the Belt's road, the White-Out, the turn into the Blow Room.
The score of the region, room by room, is `docs/underloom/score/drifts.md`.
