# Architect: the world's plan, how it hangs together, and the scores

## What this is
Who decides what a place is for and in what order one meets it. Files: `world/plan/*.ts` (rooms, doors, needs, items; `places.ts` = boxes) under `src/prototypes/underloom/`; `world/vistas/` (all one sees of the world from outside a room: `regions.ts`, `brush.ts`, `ground.ts`, `paint.ts`, and `stand.ts`, which is baked); `docs/underloom/{world,regions,anatomy}.md`; `docs/underloom/score/`; tools below. `anatomy.md` is generated: change `tools/underloom/anatomy/{make,words}.mjs` and run `make.mjs`.

## Where it stands
- **Plan**: 156 rooms, 12 regions, finishable, no box in another's way. `plan.mjs --space` says OK (25 Dec 23:39Z).
- **The outside**: one country round everything, the same from every opening. `pink.mjs` finds nothing bare in the regions run on the 25th (moth, creel, harness; Thrums 0.02 %). About 168,000 triangles. `stand.ts` was baked anew for all open rooms on 25 Dec 23:42Z, the Crown's and the Reed's for the first time (checked by eye from the Toll Road, the town and First Field: nothing hangs, nothing in the way); the count of triangles is from before that. `loose.mjs --out` still names three small things: two planks near (180, -120, 17), a cord at (-1, 38 to 85, 94).
- **Scores**: Thrums (six rooms in full) and the Vergers' Walk are mine. Read those two first. Cards, Crown, Roll, Reed and the bosses wrote theirs; I read their pictures and phrases and agree with them, and haven't signed off a room. None yet: Selvage, Drifts, Creel, Dye, Moth, Treadles, the rest of the Harness. **No room in the game dances yet.**
- `judged` in `words.mjs` says yes to most rooms. By bar.md that only means "stands".
- Not done: `loose.mjs --in` (pieces hanging in the air inside rooms) was never read to its end; the four big views (Toll Road, town, First Field, Wind Gap) have no signed picture from behind the hero. The Toll Road's two are good already, from (-16, 4.8, -4) and from the gate.

## What I was in the middle of
Scores, region by region, and signing the walk of each. Next hour, in order: Knot Hall with whoever builds the Thrums, because it is the height of the first hour; the Creel's score (longest climb, fewest turns); the Drifts'. Then play phrase A from beginning to end and time it: 45 minutes, and if anybody asks "where to?" once, that place is wrong, not the player.

## How a score is written
1. **Look before reading.** `room.mjs <room> --out`, then `stations.mjs` at the doors. Write down what one sees, not what was meant. Can you count four walls, a floor and a lid? Then the first line is what it *is* instead, in one sentence with no "with" in it: "the inside of a rag bag", "a carousel of lamps".
2. **The phrase before the room.** Say the region's sentence ("everything hangs"), then 4 to 6 rooms at a time: loud and quiet, tight and wide, up and down. Two neighbours alike: change one or cut it.
3. **The turn first**, then Enter (what must be hidden for the turn to work), then Steps with their speed, then the others. A room with no turn is a passage: make it short.
4. **Three big moves with coordinates**, never twenty small ones; doors and walked ways stay. Give the builder the point to stand and the point to look at.
5. **Each animal gets a sentence beginning "here so that one learns"**. If it won't come, take the animal out. handover/animals-air.md and animals.md have reasons and both answers for each.
6. **Then backwards**, and with a later stitch. And read bosses.md and the neighbour's score: we had two different Snarls until I did.

## How the plan and its solver are used
- `node tools/underloom/plan.mjs` : can it be finished, in what order, what opens what, longest stretch without anything new. `--walk` : a typical player's whole route with the clock: **when one arrives and with which stitches**; begin every score there. `--space` : boxes and doors. `--from room --with line,dash --goal '#flag'` : single questions. 20 seconds.
- `room.mjs <region|room>` : builds a room without a browser: doors, floor under them, budget, bare edges. 5 s a room. `--out a.png`, `--cam`, `--look`.
- `pink.mjs <region>` : what is bare outside. `loose.mjs` : what hangs in the air (`--in`, `--out`). `anatomy/far.mjs` : re-bakes the open rooms as seen from afar, a few minutes; **after every change to the big shapes of an open room**, and commit `stand.ts`.
- `stations.mjs out.jpg "room@stand>look@...;room@..."` : the hero where a score says, through the game's own camera. `album.mjs` : four unposed ones.

**What they don't tell you.** The solver knows needs, not distances: "reachable" may be a jump nobody finds. Times are guesses until somebody plays. It can't tell whether one *sees* the way on, whether a detour is fun, or whether a room says the same as the last one. A clean `room.mjs` says there's a floor at the door, not that it's worth going in. And `walk` always takes the sensible road: nobody will.

## The regions without a score: the phrase I hear, and three pictures
**Selvage** (*what is kept*). A dropping-in between journeys, never longer than two minutes, and different every time. Arrival: out from under the gate's black arch, the square on its shuttle, stoves lit, the still heddle going up out of it. Heart: from the undercroft's hatch, straight down past ropes as thick as houses to one lamp. Look back: from the last ring of the Mooring, the town as a lit brooch under one's boots.
**The Drifts** (*what muffles*). Sound goes, then edges, then ground; then in through an attic window to a machine that is still making all this. A long breath out, a held one, a roar. Arrival: the green line on the floor and First Field behind it, chimneys, soft shapes that get up. Heart: the Mill's desks with the drift pressed to the glass like a face. Look back: from the belt, lint falling straight down for the first time, roofs and doors coming clear.
**The Creel** (*what moves when you do*). One climb in four landings, each higher and thinner: shelves one walks on that walk too, a wood that hums, two hundred sleepers, one pair of scissors. Slow, slow, tiptoe, run; then down in a goods lift in one minute, laughing. Arrival: the white belt coming out of the brown dark, racks to the vanishing point. Heart: Washing Day from the end of the line, all of them round something bigger. Look back: Wind Gap, everything one has walked, laid out. Its score needs turns most: too many rooms are "up".
**The Dyeworks** (*what stains*). A crossroads, three colours, each a different way of moving (careful of sparks, sliding, a switch), then all three at once under a man who'd like to explain. Arrival: Vent Foot, snow falling into red and never landing, animals in a ring. Heart: the Mixing Floor, three gutters into one drain, painted doors. Look back: the drowned street in one blue up to one line, with a kettle on. The Boiler is its rest.
**Mothwood** (*which light?*). A walk after a lamp, always one lamp more than there should be. Down a slope whichever way one goes, by lanterns, to a hall one sees through, then a room where the right thing is to put one's light out. Arrival: stitches as high as a door, a lamp, and a second one moving off at one's own pace. Heart: the Eaten Hall, daylight through the guests. Look back: the Moon Room, a pillar of light; it's the lamp on Selvage's heddle, and one knows it.
**The Treadles** (*what is held down*). Down, by breaths. Sixty of them, from bubble to bubble, each room one longer; then somebody who has held hers for eleven generations, and everything comes up out of the water. Arrival: the Dry Gallery, lamps along a wall and something keeping level. Heart: the Crank Hall, a street of iron elbows lit under green. Look back: from the Climb's wheel, the same street dry, with gardens, getting small, and the thud not coming. Loudest thing in the region: that silence.
**The Harness** has phrases and pictures in its score, one room in full.
**Cards, Crown, Roll, Reed**, from their own scores, what must not get lost. Cards: one clock, and then it stops *for you*. Crown: the first weather; keep the roof torn, never a hall with rain in it. Roll: look, turn away, look again; after the truth they look. Reed: wait for it, go; nothing in there may be a surprise.

## Learnt the hard way
- Order of arrival isn't the order of the files. Ropewalk comes *after* the town.
- Land in a room's way must be put away as whole things. Cut a chimney at the box and its cap floats in the sky: that was the owner's first complaint. In `regions.ts`: `b.things`, and the ids a piece can carry (`world/vistas.ts`): `room` (its likeness from afar) and `room!` (land in its way) are hidden while the real room is loaded, `room+` (its outside walls) only while one is in it, `region!` from anywhere in that region.
- Closed rooms with an opening must call `r.outlook()`; then nothing is put in front of it.
- Hidden surfaces of the far world lie 0.1 to 0.4 m behind the real ones, or they flicker.
- The far world is built in slices while one plays (steps of 40 to 56 ms). A pile that has to grow costs 300: give new kinds a big starting pile.
- The great object of a region (anatomy.md §2) only works if it is at the same world place in every room: take it from `frame`, never build it by hand.
- 40 rooms can see "out of the world": all of them are open by design or have an outlook, with country behind.

## Against the bar, worst first
1. No room dances. Six rooms have a score good enough to begin.
2. Most closed rooms are boxes with a good lining: Combings, Stair and Knot in the first half hour, where it hurts most.
3. Too many turns are "one sees something big". More of them should be something *done to one's plan*, as in the Vergers' Walk.
4. The Creel's nine climbing rooms want one or two joined: Turning and Spindles are the pair I'd try.
5. The middle distance west of the Toll Road is still thin: steps of hillside, few things one would like to go to.
