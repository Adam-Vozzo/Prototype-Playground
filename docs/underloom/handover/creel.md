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
- **Haze** is in `palette.ts`; `grade` below about 0.7 makes everything grey.

| Room | Goes | Worth knowing |
| --- | --- | --- |
| lowracks | every pair, and cr-lint-1 | a red bobbin to step on before each rolling road |
| turning | both ways, and cr-patch-stair | off the pinned stair to a lower shelf at 24.2, then up |
| spindles | both ways | cr-notion-bobbin goes when one comes from cr-6; from cr-5 the walker clings to the tall spindle and doesn't catch its pole |
| windgap | every pair, and cr-page-gap | cr-lint-gap (needs bias, 8.4 m over the gallery) has never been reached by the walker |
| washing | both ways, and cr-pin-wash | three bobbins to get up by; the pin itself is taken hanging from the line |
| crabshelf, reacher | the bias fall goes, both things in the Reacher's room | head-gaff only exists once the queue has moved: not tried |
| the rest | every pair | |

## How to work on it
    node tools/underloom/room.mjs creel --brief
    node tools/underloom/shot.mjs --room creel.lowracks --script tools/underloom/checks/through.js --query "rooms=creel&knows=running+catch&budget=420"
About 150 s once it starts; the browser queue can add many minutes. `rooms=creel.windgap,creel.flue` does only those.
For one leg, a script with `drive()`, `d.start(room, door)`, `d.walk(to, from)` answers far quicker.

## Learnt the hard way
- The walker's own hop from the edge of a shelf fails where a run-up makes it easily (Wind Gap's side shelves). Give it points, not `walk()`.
- The line reaches 17 m: the Wind Gap ring is about 16.4 m from the only comfortable throw.
- Spindle tops can be stood on (y 15); a thread ride that ends at a spindle's middle can send the walker up it. Stop short (`thread(a, b, null, 1.9)`).
- The browser bundles the working tree: somebody else's half-saved file stops every run.
- `lines()` puts uprights on a grid of the whole region: one stood in the fourth spindle's collar and nobody could get round it. When you move a thing people stand on, look for the post.
- A step that rolls or a stair on a thread is no floor to the walker. Leave it with `hop()`, go on from a floor that holds still.

## Against the bar (worst first)
From pictures by whoever built it, not by somebody else.
1. Belt Foot, Counting House, Crab Shelf, the Run and the Hoist got the general cure only: still tall dim boxes of boards.
2. Every doorway is a long dark tunnel of planks, and the first look into a room is through it.
3. The Wind Gap climb is shelves on a blank wall. They have undersides now; they are still platforms.
4. Floors are one brown board from wall to wall, except for the worn paths.
5. The red blocks at the ends of the rolling roads are plain boxes.
No room has a score in `docs/underloom/score/`.
