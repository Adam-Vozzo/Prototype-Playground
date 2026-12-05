# Round 2 brief: Second wave: movers

Cut from `../round-1-critics.md` for this task. Each fix is quoted in full from the critic who wrote it; a fix may span several lanes, so **do the part that falls in the files you own** and leave the rest to its owner. Where a fix and `RULINGS.md` R12 or R13 disagree, the ruling wins. Line numbers are from round 1's code and may have moved.

## From the lead: one small room job before the movers (R13, "In r11 the Lintel's place is the arch")

The rooms builder moved r11's lair mark `l` from the east pool under the arch (57,32) to the west
basin in front of the sluice gate (27,32), and joined the two basins for a wader (steps at x 31
and x 46-47, a grating over the well mouth). Keep the join. **Put the lair back under the arch**
(open `docs/ecosystem-world/refs/ref-1-gallery-lowtide@4x.png`: the Lintel stands in the arch
against the far hall, Floats graze under the gate's strings and one drifts under the arch), and
add one growth point at the line on the arch's pier in the east pool so Floats have a reason to go
there (a colony on the masonry, never strings across the lit far hall). Then check, with the soak
on seeds 1 to 3 and a Node probe of r11 held in view over six tides, that r11's Lintel still eats
(catches per low slack no lower than before your change, no new starvation) and that the wader
route from the lair to the roost is still finite at tide steps 0 to 4. If the Lintel starves under
the arch, say so with the numbers and leave the lair under the arch: the integrator tunes from
there.

## Owner's guidance, added after this brief was cut: the twelve principles of animation

The owner has ruled that creature animation is designed with, and assessed against, Disney's
twelve principles of animation. **Read `RULINGS.md` R14 in full before you start**; it sits beside
R12 and R13 and wins over this brief. `MOTION.md` (per-animal key poses, tick counts and the
critic's table) and `kit/motion.ts` (shared eases, the area-keeping squash-and-stretch pair,
anticipation and settle envelopes, a swing arc) are being written while the first builders work:
if they exist when you start, follow them and use the helpers rather than your own copies; if not,
work from R14, keep your own helpers small and local, say so in your report, and check again
before you finish. `CRITICS.md` 2.9 is how the motion critic will score it.

**Update: `MOTION.md` and `kit/motion.ts` now exist** (written, reviewed by the animation
director, ruled on by the lead; the helpers pass 47 checks). They are the source for every motion
number: where the summary below and `MOTION.md` differ, `MOTION.md` wins. Use the helpers.

**What it means for the movers.** Doors and flaps are driven hardware (R14.6 and the first house rule): they run at a steady rate on their guides, start and stop with a jolt and a 1 px settle, show an anticipation the player can read before they shut (a shudder, a drip, a change in the water), and carry a secondary action (specks, rings, a string leaning).

## WD4 (World design, fix 4, large): Gate the three timed routes: the clack, the flap and the ebb current

**Why.** Three of the map's tide-gated routes are open at all times or never open, so the clock changes less of the map than WORLD.md 2.3 promises and the game's long goal (push the flap open) does not exist.

**Where.** src/prototypes/ebblight/world/movers.ts, world/grid.ts (setDoor), core/sim.ts (clock events), player/player.ts. (a) clack22 opens at t 0 and drops at the knock (t 35), with a visible open and shut state in r22. (b) flap22 opens when the player pushes up under it from r22, stays open and is saved; the two flap rows need rungs on x 39 once open (after a debug open, Up stops at tile y 1.4). (c) The player reads water.flow while swimming, so the r31 and r32 stairwell is one-way from t 180 to 214. The crosshead lift follows as the mover it already is in the plan.

## What works and must not be broken

From the world design critic:

- The tile geometry is exact: all 17 shared edges match tile for tile, all 19 links declare the same range on both sides, and the validator passes with no errors. Do not let machine or light work move a single border tile.
- Hardware that crosses edges mostly arrives to the pixel: the pump rod through three rooms, the two hidden pipes across r10|r20, the west main, the bearing deck, the gantry, the rungs and chain in five shafts, and the spillway's landings keeping their 3-row cadence through r30, r31 and r32.
- One water surface: the middle pool stands at row 28 across r11, r21 and r31, the bottom row at row 31 with both sumps held at row 28, and at high tide the four air pockets sit at their designed rows. The strip and time-lapse times for r02 and r11 match WORLD.md 2.3.
- r11 and r20 read as hubs at 1x: gate, gantry, arch and four exits in one; flywheel, ash shaft, bays and three exits in the other. r12's volute over its stepped sump and r00's den also read without notes.
- Real traversal works: 14 link directions crossed with real input, room cuts clean in all four directions, all three dens and secrets S2 and S3 enterable, no console error.
- Room files record every departure from WORLD.md in their header comments, which made this review possible.

