# Handover: the Reed

## What this is
Seven rooms inside the comb that beats up the last row: the last climb of the game (it goes down), the last fight, and the room the endings are chosen in. The score, which is the plan for all of it: `docs/underloom/score/reed.md`. Its neighbour: `roll.md` here.
In `src/prototypes/underloom/world/regions/reed/`: `comb.ts` (sword arm, rows of teeth, galleries, porches, stays), `shapes.ts` (the rooms, run in a worker), `stroke.ts` (the one clock), `index.ts` (what moves). Plan: `world/plan/reed.ts`. Check: `tools/underloom/checks/reed.js`. Hints for the walker: `tools/underloom/ways/reed.js`. The people and the last fight are the story's: `story/last.ts`, `story/scenes/end.ts`, `bosses/snell.ts`.

## Where it stands
It can be played from the arm to all three endings (the story's author ran each of them from the door to the credits). It stands; almost none of it dances yet.
- **The check passes**: a gate never shuts on whoever is in it, a rising board puts her back where she came from, each of the seven steps can be stood on for 37 to 62 % of a stroke with nobody holding it, the row grows to its end after the fight.
- **Walked by the real hero** (`through.js`): armfoot, dents, shed, fell both ways.
- **Forwards everything walks**, batten in 39 s and rowend in 26, also after the last change. **Backwards two pairs don't yet**, and both stop at a ring. In batten (re-3 to re-2) the cord now takes her up to the gallery at y 11, and then she doesn't get from the ring at -3.6, 21, -3.6 to the gallery at y 14; the bolts and boards after it are untried. In rowend (re-4 to re-3) she never gets from the landing over the two rings to the last frame. Either the ring doesn't carry far enough that way or the hint (`rings()` in `ways/reed.js`) reports success too early: on its second try the walker leaves the ring out, so the log only shows her jumping into the air. Look at one with your own hands first. Nobody can be stuck: the shed has its own way home.

| Room | Stroke | Works | Missing |
| --- | --- | --- | --- |
| armfoot | 10 s | a plate that slides, the oiler's seat | the arrival: the town in the teeth |
| dents | 8.4 | five gates, eight ledges, cords for going back | the first sight of a Filament; a broken tooth to rest in |
| batten | 7.2 | three boards that rise, bed, ring, bolts | the Shuttlejaw missing its jump; the Kite's string as a way |
| rowend | 6.2 | seven people hold seven steps (longer than an empty one stays) | an empty place that is harder, and says who isn't there |
| shed | 5.2, silent | threads breathe, bed, the way home to the town | nearly there: the town should sit in the point where the threads meet |
| fell | Snell's | the fight, then the row weaves itself west | - |
| hook | none | edge, shears, nine corners, all endings | the last picture. See below |

## What I was in the middle of: the last row
It has to be the best picture in the game, and today it is a beige floor with a thread on it. Nothing of this is built:
- **The cloth goes on over the edge, and everywhere is in it.** From the lip of the room (world z 154, y 20) one sheet, 142 m wide (x -86 to 56), sagging down to the breast beam (top y -8, z 200). On it, in stitches, the whole map: every region in its place and its colours, the lake, the shuttle, the Posts. `world/plan/places.ts` has every room's true position, so it can be drawn from the plan: x stays x, height and north-south become the length of the cloth.
- **It is this player's cloth.** Rooms they have been in are in full colour; the others only in outline, one thread. Whoever they met stands where they were met (the figures in `woven.ts` are a canvas atlas of nine kinds in nine poses; draw from that). Something moves a little where people are, when one looks at it for a while.
- **Size of a stitch**: 142 m on a 1024 canvas is 14 cm, right from ten metres on; the first ten metres under one's feet need their own finer strip, or it is visibly coarser than the floor.
- **Behind the woven valley stands the real one**: the Downs, the low sun, moved on by one hand since `#row`. One gold thread from the edge past her shoulder into the sky, tied to nothing. It exists (`mark('edge')`).
- **The snag, worked out:** the cloth falls at 33 degrees, and the camera (3 m up, 5 m back) sees over the lip only what lies steeper than 31 below it. So from the edge one would see nothing of it. Either the camera is asked to tip down there, or the cloth hangs in a real sag (steep first, flat later), or both. What I wanted from `player/camera.ts`: a room can say "from here, look there" (yaw, pitch, distance), and the camera drifts to it only while the player's hand is off it. Every region needs that for its three pictures.
- The far view already draws a cloth from (z 160, y 2) to the beam (`cloth.fall` in `world/frame.ts`). The new sheet lies above it everywhere; don't let them cross.
- Keep the marks `edge`, `shears`, `hook-cam`, `corner` x9 and the floor round them: every ending is filmed from there.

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

## Against the bar, worst first
1. hook has no picture, and it is the last thing anybody sees.
2. armfoot and dents are white mist and grey iron; the town can hardly be made out.
3. No room but fell and shed has a turn.
4. Galleries in dents and batten are platforms by the bar's own word: planks clamped to teeth. They should be something first: a repairer's cradle, a tooth fallen across two others, a comb-maker's bench.
5. The animals are put in by the plan and do nothing in particular here.
