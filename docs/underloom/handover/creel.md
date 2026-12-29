# The Creel: handover

## What this is
The Creel (15 rooms, racks and bobbins), built, dressed and mostly walkable. Plan: `src/prototypes/underloom/world/plan/creel.ts`.
Code: `world/regions/creel/` (`low.ts`, `high.ts`, `west.ts` shapes, `sites.ts` shared numbers, `index.ts` live). Walker: `tools/underloom/ways/creel.js`; check: `tools/underloom/checks/creel.js`.

## Where it stands
Remade for the smaller hero and for its owner's second look (their pictures 02, 03 and 05 are here; 01, 08, 09 and 10 are `selvage.mooring`, whose guy ropes were moved).
`room.mjs creel`: 15 rooms, nothing wrong. `through.js` with `running+ladder+plumb+catch+bell+tacking+bias` and `#dowager`: every pair of doors in all 15 rooms goes.

What makes the look, and where it is:
- **Colour is sorted, not sprinkled.** `kept(x, y, z)` in `kept.ts` says what thread is kept at a place of the world: cream, straw, apricot, rose, plum, violet, blue, teal, sage and back. Rooms, kit and far view all ask it. Give nothing on a shelf a colour of its own.
- **Red carries you.** `RED` is for rolling bobbins, stair bobbins, the one thread of the Bridge and bobbins one is meant to step on. Nothing else.
- **Undersides.** `deck()` (scaffold) and `shelf()` (kit) have joists, dark boards and hanging ends; the far view's `under()` does the same for closed rooms.
- **Three groups.** Uprights (`post`) and `ground` are dark, decks and `worn` walks are middle, `day()` (sun in strips on a floor, with its beam) and lamps are bright. `bleached()` leaves dark wood dark.
- **Doorways.** `doorways(m, r)` usually sets thread on both sides, a lamp, a pale frame and a runner. `long: { id: 0 }` leaves the runner out where the room lays its own.
- **Washing Day to Thread Bridge.** Both rooms skip the frame at `cr-9`. The two halves of `hem.ts` meet at the sill. Keep the wash line in front of the reels and the red one visible between the blades. The dyes in `REELS` go on both the bobbins and the playable threads. Judge the [last sheet](../score/pictures/creel.cr-9-before.jpg), [turn](../score/pictures/creel.cr-9-turn.jpg), [tongue](../score/pictures/creel.cr-9-tongue.jpg) and [return](../score/pictures/creel.cr-9-return.jpg) in that order. The full span comes into view when you turn right at the roller.
- **Floors** get `worn()` (the floor's own boards, paler, so it lines up with `floor` coats laid at the plain size only), `runner()`, `drift()` (fluff on the right-hand side of a -> b, a's end first), `litter()`.
- **Board walks** are `gangway()`: joists, pale edges, things hung from it, a strip of cloth.
- **Cloth that moves** is `streamer()` (dress): tied at its first point, and the wind has the rest. `awning()` is old sheets under a floor, for undersides one stands right below.
- **Haze** is in `palette.ts`; `grade` below about 0.7 makes everything grey. Everything near the haze's hue is drawn into it (look/post.ts): an orange haze over brown boards is one brown. `creelLow` and `creelFoot`, the first two halls, have a rose one, so that boards, threads and red stay apart.
- **The rolling reels** of the Low Racks (`roller()`, machines.ts) have nine battens round the thread, like a tread-wheel: that is what says one can walk on them. The first landing turns one half round towards the shelf, hero and all. The room keeps `rolled` only after three metres walked by themselves; until then it shows them again. Battens alone looked right and nobody would have known; the half turn alone looked like a fault. No lid over a reel: with one it is a bench.
- **Racks are filled bay by bay.** `rack()` (kit) puts no reel through a divider or the back, and `offPosts` (scaffold.ts) none where an upright of the region's grid comes through; hand it on as `free`. A leg of the whip roll's fork came down inside the west shelves of the Low Racks: `vistas/loom.ts` hides that leg while one is in the room.
- **Every thread of the Thread Bridge starts from something**: a collar of its own colour on the roller, a short tail, and what the great reel still pays out goes over its rail and through a brass eye on the gate down to the small reel of its colour (west.ts).
- **The way on** in the Low Racks is `redline()` (low.ts). **The late crab** is `late()` (crowds.ts), its way `LATE` (sites.ts); it keeps six to thirteen metres ahead, waits, and is gone for good once the queue has moved (`head-gaff`).
- **The Dowager** wears what her daughters don't (`bosses/dowager-dress.ts`, hung on the bones of the rig they share): powder on her face, blades that shine only where they are ground, and a violet bow, her one loud thing. She is repainted darker and colder on a copy of the model. Her eyes look half to the front, ringed in violet, and the bow hangs low enough to leave them alone. Knocked down, she lets her neck down so that her head lies in the picture. In the fight the picture is held higher as long as her head is up (`core.focus`), and stands far enough off for blades and boots both (`core.tops`; see [hero.md](hero.md)), or one never sees it.

| Room | Goes | Worth knowing |
| --- | --- | --- |
| counting | every pair with the Weight, cr-2 and cr-13 without | the pay hatch in the south wall, `cr-pay`: `hatch()` in low.ts, its plate in index.ts, its other end in high.ts. The office itself is `office()`, drawn 2 m north of the room's middle (`m.at(0, 0, -2, ...)`), so what `live` puts in it is 2 m north as well. `cr-lint-1` lies behind the plate; the shelf it had in the Low Racks is gone |
| lowracks | every pair | A red bobbin before each rolling road. The chute goes with Catch alone and with Ladder alone. From the first press, Tacking and Catch together reach the fallen boards by the cheek of the green block (`green` in the walker). The nest stays on the press. |
| turning | every pair, and cr-patch-stair | off the pinned stair to a lower shelf at 24.2, then up from well back: the step is 2.4 m. With ladder alone cr-5 is the top of the fold, and one kicks off its right side to the landing |
| spindles | both ways | cr-notion-bobbin goes when one comes from cr-6; from cr-5 the walker clings to the tall spindle and doesn't catch its pole |
| windgap | every pair, and cr-page-gap | cr-lint-gap hung 8.4 m over the gallery, more than a throw by bias gives; now 4.3 m, by a throw off the bobbin at (9.5, 41.4, 11.8), and still out of reach of a jump |
| washing | both ways, and cr-pin-wash | three bobbins to get up by; the pin itself is taken hanging from the line. `sleepers()`: footsteps wake only those within a third of their loudness, so walking is safe; each woken one wakes its neighbours, and a flock is a noise (`flutter`) |
| highracks | every pair | The plank over the fallen rack stands in the gusts. Its line is solid on the side they blow to. `clerkLadder` in machines.ts takes its state from the latch of `cr-13`. The bottom rungs come down on the bed side of the landing in the Counting House. For Washing Day jump from the last bobbin onto the rail itself and step down. |
| run | both ways and down from the roof | Leave Snell his whole lesson. The two ends of the cut thread in `looseEnds` appear at `#caught`. From a miss, take the pole beside the short end up past the lip, then jump back. |
| hoist | both ways | The high light reaches past the roof of the cage. Show the town while someone can see it from the last arm, even before the ride. At 6.2 m/s the cage took 10.2 s from the head to the quay and 8.2 s from there to the Run. |
| flue | every pair and the Kite Tail | Three feathers turn in the lee at 80 m. The shelf catches a glide 5.4 m off centre. Drop back into the air for the door to the Harness. |
| crabshelf, reacher | the Bias fall goes, both things in the Reacher's room, and the Gaff | `head-gaff` only exists once the queue has moved. The hook at the head of the rail falls by the runner. Walked with `part=queue,reacher` in checks/creel.js. |
| the rest | every pair | |

## How to work on it
    node tools/underloom/room.mjs creel --brief
    node tools/underloom/shot.mjs --room creel.lowracks --script tools/underloom/checks/through.js --query "rooms=creel&knows=running+catch&budget=420"
    node tools/underloom/shot.mjs --blind --room creel.counting --script tools/underloom/checks/hatch.js      # the pay hatch; its head says how to ask from the stair's side
With `knows=...+weight` the walker breaks the plate by itself. About 150 s once it starts; the browser queue can add many minutes. `rooms=creel.windgap,creel.flue` does only those.
For one leg, a script with `drive()`, `d.start(room, door)`, `d.walk(to, from)` answers far quicker.

## Learnt the hard way
- The Low Racks are the slowest room to make, nearly all of it rays: three to the sun from every corner that faces it, one to each lamp. 275,000 rays now, 313,000 before; the light takes about 1.3 s where it took 1.45. Fewer real bobbins (`street(..., real)`) is the lever; the painted rows above them cost next to nothing.
- Not baking corners that glow by themselves (`mason.ts`) was tried on all 156 rooms: 2 % fewer rays, and 61 rooms come out with other colours, because corners share what they feel with their neighbours. Not worth it.
- Every texture used with `double: true` is one more draw. The bobbins on pegs cost three that way.
- The walker's own hop from the edge of a shelf fails where a run-up makes it easily (Wind Gap's side shelves). Give it points, not `walk()`.
- The line reaches 17 m: the Wind Gap ring is about 16.4 m from the only comfortable throw.
- What stands outside the Wind Gap, seen from it: the Turning Stair and the Spindle Wood are not drawn at all (`AWAY`), posts included. The dark posts with a log between them, low over the edge, are the loom's whip roll in its fork (`vistas/loom.ts`) and belong there. The Low Racks have rafters from inside and a shingled roof from above (`regions.ts`).
- Spindle tops can be stood on (y 15); a thread ride that ends at a spindle's middle can send the walker up it. Stop short (`thread(a, b, null, 1.9)`).
- The browser bundles the working tree: somebody else's half-saved file stops every run.
- `lines()` puts uprights on a grid of the whole region: one stood in the fourth spindle's collar and nobody could get round it. When you move a thing people stand on, look for the post.
- A step that rolls or a stair on a thread is no floor to the walker. Leave it with `hop()`, go on from a floor that holds still.

## Against the bar
Room by room, worst first, in [score/creel.md](../score/creel.md). By whoever built it, not by somebody else.
