# Handover: the Roll

## What this is
Nine rooms inside the finished cloth, the last stretch before the end. The score, which is the plan for all of it: `docs/underloom/score/roll.md`. The Reed has its own page, `reed.md`.
All in `src/prototypes/underloom/world/regions/roll/`: `wound.ts` (building kit: lining, beam, slab, flight, drape, bite), `west.ts` (outer) / `town.ts` (before) / `heart.ts` (stairs) / `names.ts` / `office.ts` / `core.ts` / `dance.ts` (rubbings) / `galleries.ts` / `presser.ts` (shapes, run in a worker), `index.ts` (what lives in each room), `woven.ts` (the woven people), `sheet.ts` and `station.ts` (the outer room's two walls as functions, and the picture on them), `palette.ts` (airs), `things.ts` (press, dance, lists, first cloth, wheel). Plan: `world/plan/roll.ts`. Check: `tools/underloom/checks/roll.js`. Hints for the walker: `tools/underloom/ways/roll.js`.

## Where it stands
**29 December, the last three and the four corrections for review.** The Outside, the Long Dance, the Back Stairs and the Galleries have new geometry. The press and the Core have lighter floors. The light on the wheel is part of the moving wheel. The Office has a new view through the existing glass and more morning light on the boards. Include all seven when making the distant views again.

- The station picture and the wall behind it must turn together. Both take their corners from `outerCells` in `sheet.ts`. The clock eats a hole in both. The extra turns above the platform follow those same curves and pull in towards the stair.
- In the dance the candles and their drops hang lower. The rose, the two lines of dancers, the marks and the distances are unchanged. The Back Stairs keep the same rise, width and landings. The runner there is plain felt, with light at the corners.
- The old cloth in the Galleries is three remnants of colour over the weave. The jagged tops of the high sheets and the seams beneath them rise towards the walls. In the press the floor stays light enough to see the hem of the coat away from the moving street.
- Snell sees a town woven into the next layer. When you return after `#row` the picture has advanced. The glint on the spokes in the Core turns through one tooth with the iron.

**Checks on the seven.** All 26 door walks passed, including a second run of the six on the Outside after thickening the turn. All nine people moved unseen. The dance took five turns. The press took one stitch. The first room check caught overlapping edges in the station and Galleries. Both were fixed. All nine rooms now pass, and the seven changed rooms passed support, bare ground, footing and face checks. The old loose piece outside is gone. Thin hems still register in the Galleries, press and Core.

**Where to look twice.** From the slit the nearer turn hides part of the moon and the number on the Post is still large. The stairs are quieter but the climb from the Core to the cellar is still 26 seconds, and the walker took 42 seconds from the List after a fall. The timbers at the top frame the soup and obscure it from one side.

**29 December, the four story rooms for review.** The square, the List, the Office and the Core have all changed shape. The lead makes their views from outside again after merging. The marks for the story, the people in the walls and the ten readable lists are in their old places.

- In `town.ts` a chain stitch goes from the dance to the first stair. From the stove one sees the other roofs sewn into the sky. Keep the first seven metres clear behind the pump. The houses and the child in the hat go there.
- The writing over the pit in `things.ts` is old stitching seen from a distance. The strips wind back into the fold over 3.6 seconds at `#truth` to leave the rows in view. The ten cloths one reads still use `selvedges`. The turns at the walls in `names.ts` now face into the room so that the people have somewhere to stand.
- The morning on the Office floor and the boards beneath use the same grain in the same frame. The backs of both chairs are lower. The open file is still blank.
- The light in the Core falls where the first cloth hangs. The wheel and the long end of the cloth keep their old line. The loose sewing and candle stands on the oak below have gone. The last strand rises to the bottom of the sampler and the thread above follows its moving corner.

**Checks on the four.** The hero walked all sixteen ways between doors. Tried the last list with the page read, then the release by the sampler. Both flags were set. The corners to watch are the far side of the Core below the walk, which is very dark, and the pale view through the Office window. The full support check still finds a loose piece outside the Roll at world (-44.8, 22.6, -61.8). All four interiors passed.

**29 December, first pair for review.** The plan and the live registry have nine rooms and 23 entrances. The three faults of each, before work began, are on the score page. Only the Galleries and Pressing Room have been revisited this time. Both changed shape. Regenerate their distant views with the rest of the world after integration.

- `turn.ts` bends the lining over both rooms. The loose edge of each course stands proud of the next. Keep it clear of the high jump to the press and the landing below the oak beam.
- `spawn.start` matters as well as the door marks. The default start keeps the original door position unless it is given a mark of its own. On foot the seam is still where it was. Neither room turns the camera.
- The softened sheets are `worsted` and `pressPlate`. Each is 192 pixels across, laid over 4.8 m. The street in the press still meets its other half at the town sill. The three blows and their warnings keep their old timing.

**Checks on this pair.** The six walks in the Galleries and both in the press passed with the real hero. The Roll check saw all nine waiting people move unseen, the dance won in five turns and one stitch lost to the iron. Both interiors passed the support, bare ground, footing and face checks. The full support check also looks outside and failed on a loose piece at world (?44.8, 22.6, ?61.8), outside the Roll. The press belts and torn ends still register as thin. The weak views are the plain sides of the webs seen from the climb, the close view when backed right against the wet seam, and the pale press window.

**Earlier pass.** An outside eye went through all nine (`docs/underloom/score/roll-verdict.md`): the List to be remembered, one kept, eight to be mended, none to be built again. All ten of its mends are done, and the outer walls of the Galleries. What is still weak is at the bottom of this page.
All nine stand and can be played. Remade in December 2026, each with its own hour, colour and use of the cloth: outer (dusk), names (night), office (ten in the morning), core (noon), rubbings (nine in the evening), galleries (before dawn), presser (three in the afternoon), stairs (supper time), before (night). That was the last of them.
- **Every door to every other, walked by the real hero** (`through.js`) before the last dressing; walked again after it: before, office, presser. All walked again in December 2026 after the last four rooms were remade, nothing failed. (The Core's pole at (−14.7, 12, −3.8), which `through.js` couldn't stand on, was the rod of an old drape. It is gone.)
- **The check passes** (`checks/roll.js`): woven people move when unseen and stand when seen, the dance is won in 5 turns, the press costs one stitch.
- The scenes in names, office and Core (`story/last.ts`: `last.names`, `last.office`, `last.core`) were run by their author from door to end. `#truth` is set in names, `#row` in the Core.

| Room | Works | Missing |
| --- | --- | --- |
| outer | slit, stair, a station on both walls, the hole where the clock was; the crowd comes nearer unseen; the ticket window under its striped awning is the brightest thing from the stair; a bench one can sit on with all of her in the picture | the bench opposite with sandwiches; the 140 on the Post is only outshone, not smaller. On the awning somebody has waited: case, hat, boots |
| galleries | four sheets across the room with holes in line, the first light at the end of them; the climb, its risers gnawed back layer by layer (`strata`), a lantern on it; the shelf through four arches; the running jump to the press, over a gap with a torn, pale edge on both sides, a tongue of bare cloth sagging into it and a candelabra beyond; a trail of loose fibres to the bitten hems and seven turns of cloth curling over the shelf | its animals |
| presser | the town on three lengths of cloth, puffed up at the top and flat at the bottom; rollers whose landing place glows 1.6 s before they come; the finished end of the cloth lies across the floor from ro-4 to the foot of the way up, and a lamp stands there. The boiler faces the approach and the drying rail stands on two cast feet | the south window still looks into pale haze |
| rubbings | the tent, the one light, a rose on the floor; the dance: look away and the set moves up, find the gap, win `partner`; the set bends from the band to the station's door, with the free place nearest to it | lookers-on who come forward as one does well |
| before | night: a sky in cross-stitch with a seam over it, a square with a pump in rings of setts, ways of big stitches, the yellow one bending from ro-3 round the square to the foot of the streets, street lamps, washing across the low west end; five streets of lit windows, stall, bed, unpicking the stove | a chimney smoking in stitches; a light turned down in one window |
| names | sheets that say what they are lists of, "Ends left over", readable from their own steps; ten ledges round a pit, the white tape, the reading, the seats filling one by one behind one's back | the steps behind one that stop when one stops |
| office | the fold, desk, files, stove, window, Mr Snell | the edge of the Reed in the window |
| core | the loose end as the way down, the hole and its noon, the sampler with its face to the door, thread, the rings of the beam's end on both end walls, the wheel goes on by one tooth; from his door the cloth bears away to the right, and past its left side one looks down on the white square, small, at the foot of the light, on a heap of folded cloth (`HOLE`, `HEAP`). Its hems are rolled knee-high at the outside of each bend: whoever only holds forward is led round by them, and one can jump over. Nothing moves the picture | once one walks, the square is out of the picture until the far bend |
| stairs | a chimney in courses, brick to cream, plain and wrong side by turns; a lantern to a landing; eight landings, each with its own things; soup, seen from the cellar's door, and two rails from there to the flight; a stitched seam under everybody in the wall (`TRACKS`); latch | somebody to hold the door after the truth |

**The Rubbing and the Bristletail do not exist yet.** The plan's `life` asks for them (rubbing 14, bristletail 7) and there is no rig in `fauna/rigs/`. The people you see are `woven.ts`, which are scenery with manners, not animals: they can't stop you, and nothing eats them.

## What I was in the middle of
The three pictures, best first, in this order:
1. The hall of names is done (`names.ts`, and `audience()` in `index.ts` for the people). `ROWS` in `names.ts` are the heights they sit at. Keep `mark('list')`: the story's camera reads the cloth from it.
2. The dance floor is a tent (`dance.ts`): `FOOT` is where it stands, and what stops one are invisible boxes a hand in front of the folds, so that the woven people stand on them and not in the folds. Left out: a gallery with lookers-on who come forward as one does well.
3. The arrival is done. The Post can't be thinned or holed (`world/frame.ts` draws it, the same in every room), so the station uses it: a ticket window on its west face, pegs on its east, and the white line goes round it from the foot of the stair. The way down the well to ro-1 has less in it than there is above; the picture's stitches are 6 cm wide, which one sees with one's nose on it.

The stairs and the town are done. Left out of the town: a light turned down in one window when one looks back from Oakum's stove.

## How to work on it
- Shape without a browser: `node tools/underloom/room.mjs roll.names --map` (seconds; it lists triangles, draws, holes, doors).
- Walk: `node tools/underloom/shot.mjs --room roll.outer --script tools/underloom/checks/through.js --query "rooms=roll&knows=running+catch+unpick+bias+bell+tacking+ladder&tell=1"` (about 20 s of work, plus the queue).
- Check: `node tools/underloom/shot.mjs --room roll.outer --script tools/underloom/checks/roll.js`.
- What a player sees: `node tools/underloom/album.mjs --out out/a roll.names:ro-6>ro-7 --events row,truth`. Any view of several rooms at once: `node tools/underloom/tour.mjs out/a shots.json --events row,truth,caught`, usage at the top of the file.
- `node tools/underloom/plan.mjs` must say OK after any change in `world/plan/roll.ts`.

## Learnt the hard way
- **In the press everything on the cloth asks `onBelt` and `onHouse`** (`presser.ts`): the bolsters in the shape, the houses pasted on them (`paste` in `woven.ts`), the scorch under the rollers. Move a length in `BELTS` and all of it follows; `NIPS` and the marks `nip` must agree.
- **A glow doesn't cool.** `glow` in a coat ignores `uLift`. What is to heat up (`press` in `things.ts`) has next to none, and `uLift` goes from 0.16 to 2.8.
- **No mist where something has to be seen coming.** With steam round the cloth the rollers looked the same hot and cold. It lies on the floor now, under 1.5 m, and thin, or it hides the way up as well.
- **How often the press gets somebody** is down + held + the time it takes to run past, over the stroke: (0.1 + 0.62 + 0.4) / 3.3. Measured at 24 evenly spread moments on each of the three lengths: 24 of 72 who ran straight on, none of 72 who waited while it glowed (`part.node.userData.heat`). Change one time in `press` and measure again.
- **A room goes on while its neighbours are looked at, and stands still while they are not**, so 'the first moment in here' is not when `live` runs.
- Without a `haze` of its own a palette's far fog is the region's brown, whatever `fog` says (`rollStairs`).
- `facing(m, points, eye, coat)` in `wound.ts` turns a face to whoever is to see it. The rings on the Core's end walls had been looking into the wall since they were made: that was why it was so dark.
- **A fold is only a fold when it is plain.** 'weave' and 'finished' at the scale of a wall read as brick and stone. The office is 'plain' in stripes of light and shade, one stripe to a pleat.
- **A tape or thread on the floor is `solid: false`**, or the camera trips over it.
- The scenes `truth` and `core` put their cameras where the marks say: `truth` between 4.8 and 7.4 m in front of `list`, `core` at `wheel` + (−7.4, 16.4, −14). Keep both clear.
- **A picture on a wall** (`station.ts`): the shape builds plain cells from `outerCells`, the live mesh takes the same corners and the same triangles, 16 mm off. Change `sheet.ts` and both follow. Never give it corners of its own, or it dips into the wall where the wall bends.
- **Doors that are sewn or shut press the camera on to the hat.** Set `spawn.<door>` some metres in, where the camera has room behind her, and turn it to what there is to see.
- **Everything is measured from one axis** (`AXIS` in wound.ts, y -102, z 116). Ask `axis(r)`; never write the beam's place by hand, or it jumps between rooms.
- `daylight()` only opens the wall to the sky. What makes a window pale is the palette: rooms with a window use `roll.out`, the others `roll`, whose fog is dark brown. The Galleries and Core have their own distances in `palette.ts`.
- Woven people are lit by hand, one a frame (`light()` in woven.ts), because they are one mesh. Brightness is capped so that a candle next to somebody doesn't bleach them, and half their colour is taken out, or daylight makes blue trousers scream.
- `clip(..., 'glass')` stops people but not the camera's view. A window without it is a way out of the world.
- outer had 17 draws at one point; each nook costs one or two. The limit is 16.
- The dance only counts turns when fewer than four dancers are in view for 0.7 s, so a camera far back never wins. If the room gets bigger, look at `dance()` first.
- The check switches god mode off for the press; other checks leave it on, which is why "the press does nothing" can be a false alarm.
- `last.names` no longer uses `list-top` and `list-cam`. `list`, `cloth` and `wheel` are used.

- **A first look is settled with the place, never with the camera.** The picture keeps the direction one walked in. So: what is to be seen lies straight on from the door, is lit, and nothing brighter stands beside it. A view that leans by itself has twice walked somebody off a ledge, and feels like a shove.
- **The dance's marks `place` are in the order of the line**, up one side and down the other, and `dance()` moves people along that order, not along x. Bend the set as you like, keep the order.
- **Woven people walk along the wall and don't know about doors.** `woven.ts` cuts their walk at every doorway; what is sewn under them (`TRACKS` in `heart.ts`) has to be cut there too.
- **The tenth sheet hangs lower than the others**, or the laps under the ceiling cover its first words. Words on a sheet are measured before they are drawn (`lists()`), so a longer name gets smaller letters and not a cut end.
- **What stops a walker must have no top.** A row of boxes along a bend lifts one up on to it, a corner at a time. The hems of the Core are thin plates in one line, leaning out (`m.with` and a `clip` in `core.ts`), nearly twice as high as the hem one sees: anything under a step and a half is walked over.
- **Whoever stands on something sees nothing right below it.** The camera looks down over her head at about 30 degrees at most: what is to be seen from a high door must lie far off, stand up a little, and to the side of what she stands on.
- **`r.outlook()` draws the whole country outside**, 180,000 triangles, also behind walls without a window, and doubles the depth of the air. The town had it and has no window. Without it `palette.ts` must say its own `fogNear` and `fogFar` (60 and 1500, as they were), and `tools/underloom/anatomy/far.mjs roll` writes the list again.
- A floor and the shelf beyond a gap in the same colour are one floor to the eye. The near edge needs a pale rim, and the far one a light and a dark face.

## Against the bar, worst first
1. No animals, so outer and galleries have no encounter at all.
2. The Core is still dark brown nearly everywhere. Its square is some ten pixels wide from the door, low on the left, over the stitches.
3. In the Galleries the layers under the far shelf stop at eleven metres: over that it is dark on purpose, for whoever jumps.
4. The stairs' plain courses are large and quiet, and the people on them small. They have a seam to walk on now.
5. The town's ground is one flat floor.
6. The 140 on the Post is still the biggest thing on the platform.
7. Wood grain repeats visibly in the press above y 3.4.
