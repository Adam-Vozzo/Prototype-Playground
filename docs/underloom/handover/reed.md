# Handover: the Reed

## What this is
Seven rooms inside the comb that beats up the last row: the last climb of the game (it goes down), the last fight, and the room the endings are chosen in. The score, which is the plan for all of it: `docs/underloom/score/reed.md`. Its neighbour: `roll.md` here.
In `src/prototypes/underloom/world/regions/reed/`: `comb.ts` (sword arm, rows of teeth, galleries, porches, stays), `shapes.ts` (the rooms, run in a worker), `stroke.ts` (the one clock), `index.ts` (what moves). Plan: `world/plan/reed.ts`. Check: `tools/underloom/checks/reed.js`. Hints for the walker: `tools/underloom/ways/reed.js`. The people and the last fight are the story's: `story/last.ts`, `story/scenes/end.ts`, `bosses/snell.ts`.

## First two rooms for review, 29 December

The first table in the score records the walk before the changes. There are seven rooms and eight connections. The eighth place in the pictures is the Berth through re-7. Only the shapes of **reed.dents** and **reed.shed** changed. Leave the far likenesses to the lead.

- **Dents.** The oak strips in the shoes are cut from `cradleOak`, grain up V. A single collision surface spans the gaps. The arch is on the approach side of each working slit. Its two gold seams are on the live gate and go dark when it moves. The arch positions must agree with `gate` and `nextGap` in `index.ts`. The roller is braced to the bottom baulk. The Batten uses the other branch of `returnWarp`.
- **Shed.** Look from the high landing, the second hook and the bed. The west fan gathers high on the eye to clear that sightline. The skyline is a model on the lintel, with two rows of roofs and the clock in front. The real town lies beyond the Berth. The two raised ends of the lower warp have solid silk behind the cords. Keep the middle free for the latch. The silent stroke and the last fight have the same timing.

The next look should start at the foot of the comb. From there the teeth still hide the upper crossings. In the Shed the numbered post behind the eye is large in the picture from the knot. The shared outside check in `loose.mjs` also reports a plain piece from (−44.8, 22.6, −61.8) to (−44.4, 23.1, −58.2), in the bounds of the Mooring. That is outside both rooms.

## Where it stands
It can be played from the arm to all three endings (the story's author ran each of them from the door to the credits). The first four rooms teach one stroke. The last three slow it down, pass it to Snell, then let it stop.
- **The check passes**: a gate never shuts on whoever is in it, a rising board puts her back where she came from, each of the seven steps can be stood on for 37 to 63 % of a stroke with nobody holding it, the row grows to its end after the fight.
- **Walked both ways** with `through.js` from the Crown lift into the Shed and back. The Batten ring hangs at (-1.2, 21, -3.6). Both sides now reach past the spot where a tap of the line sets you down. At the End of the Row the cork weight used to catch the hero on the way down. It now stands clear of the landing. On the steep return, walk right up to each lip before jumping.
- The distant Reed in `world/vistas/loom.ts` gives way to the working teeth and boards when the rooms load. The solid posts in the distant model used to hide an open passage even when the player could walk through.

| Room | Stroke | Works | Missing |
| --- | --- | --- | --- |
| armfoot | 10 s | a wheel above the oiler’s drum, a line across the sliding shoe | the town is easiest to see from the oiler’s seat |
| dents | 8.4 | seven gates, eight cradles, a splinted tooth and seven climbing cords plus one by the exit | from far below, the teeth can still hide the next cradle |
| batten | 7.2 | three hinges, a shell for the bed and a low return under the beam | the Kite’s string as a way |
| rowend | 6.2 | seven hoops and seven steps, held longer by a friend | an empty place still keeps its keeper’s colour |
| shed | 5.2, silent | a lit town in the eye between the silks, bed, the way home | the view from the high hook is oblique |
| fell | Snell's | the fight, then the row weaves itself west | the two added strips have a finer edge than the first |
| hook | none | a woven valley, shears, nine corners, all endings | only the central cloth is visible from a single spot |

## The last row

The first four metres of the picture are underfoot. At local z 12 the cloth falls to the breast beam. It opens to 142 metres across from world x −86 to 56. The sides hang higher than the middle.

`valley.ts` draws once when the room is made, using the live atlas and save. A room has a cross in its own colour if visited and an empty diamond otherwise. Its neighbours are joined by thread. East goes left as one faces south. Height and northing go up the cloth. The figures use the story’s meeting flags and the places those people can be found. The save has no record of the precise spot of each meeting. The distant cloth is out of reach. The live sheet adds 1,440 triangles and one draw to the baked floor. The view dips at the lip and lets go on touch. Keep the marks and the floor around them clear for the ending scenes.

The distant warp steps aside inside the footprint of the Shed. Look back from the last knot or from halfway to the town. The lower door at the Fell needs Unpick. The way west is laid six picks after the fight. The first figure of Snell gives way to the fighter after the last glove.

**The last climb, how it should feel.** One rhythm that one learns in safety and is then given less of. The town through the teeth, in every room, always at the same place and always larger. The gold thread: a hair far below in the first room, nearer in each, in one's hand at the end. Order I'd build in: last row, the shed (the point of the V), the arrival (comb from its end, town in slices; `fogFar` 170 in `areas/palettes.ts` eats the town at 110 m, so ask for less mist here), then the empty place in rowend, then the two animals.

## How to work on it
- Shape: `node tools/underloom/room.mjs reed.hook --map`. "Sticks out of the room's box" and "no ground" are meant here; "wrong" isn't.
- Walk: `node tools/underloom/shot.mjs --room reed.armfoot --script tools/underloom/checks/through.js --query "rooms=reed.batten,reed.rowend&knows=running+catch+unpick+bias+bell+tacking+ladder&events=row,truth,caught&tell=1"`.
- Check: `node tools/underloom/shot.mjs --room reed.armfoot --script tools/underloom/checks/reed.js`.
- Pictures: `album.mjs` for what a player sees, `tour.mjs` for any view; both with `--events` (`row+truth+caught` for the first, commas for the second). The last row only exists after `finisher`.

## Learnt the hard way
- Everything goes by `g.time / long`. A step that isn't tied to it drifts, and the walker's hints (`beat`) stop fitting.
- Never let a moving part push her through a floor: gates stop short of whoever stands in them, boards carry her back to the side she came from.
- She falls past anything. The first dents, batten and rowend could each be crossed by falling. Hence teeth too close to pass between, ledges in a zigzag, and a wall of teeth between the two landings of rowend. Check that after every change.
- Rings pull from about 17 m. A new one needs its distance measured from the last place she stands, both ways.
- The seven steps' times are staggered by half a stroke each (`i * 0.5`), the boards by a tenth. Those numbers are in `index.ts` and again in `ways/reed.js`.
- In fell the row to the west is laid by `onward()` in the live half, not in the shape: a shape can't change without making the room again.

## Against the bar
1. From the door to the Last Row, the river is plain but the woven valley only comes into view at the lip.
2. Keep the sightline to Snell clear through the fight.
3. Look back up from the last cord in the Dents. The cradles are easiest to follow from above.
4. The animals are put in by the plan and do nothing in particular here.
