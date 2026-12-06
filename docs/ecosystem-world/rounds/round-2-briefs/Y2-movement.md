# Round 2 brief: Lane Y, task 2: movement

Cut from `../round-1-critics.md` for this task. Each fix is quoted in full from the critic who wrote it; a fix may span several lanes, so **do the part that falls in the files you own** and leave the rest to its owner. Where a fix and `RULINGS.md` R12 or R13 disagree, the ruling wins. Line numbers are from round 1's code and may have moved.

## From the lead, after the first eight builders reported

Y1 built the spine rig, and until `player/player.ts` passes it the draw environment it runs in a
fallback mode (swimming guessed from the box, no feet colliding with the world, no tracked points
for the principles sheets, no buffered crouch, the rim still decided per pixel). **Wiring that is
your first job** (Y1's request is in your prompt). For this task you also own `player/rig.ts`,
for three things Y1 reported and did not finish, all against `MOTION.md` 3.1:

- drawn area goes over the limit on the turn and the uncurl (77 px against 74.75) and sits on it
  at the jump's squash (55): bring every pose inside 15 % of the rest pose's 65 px;
- the turn: Y1 took out the late tail because a per-point flip broke the area rule; the tail tip
  must still arrive after the head (follow-through), by a route that keeps the area;
- the rig writes its tracked points (`env.motion.put`) so the capture tool can measure it.

The physics trace must stay identical with the rig on and off.

## WD6 (World design, fix 6, small): Fix the ladder snag and the 10 px leap

**Why.** Both break designed routes with ordinary input: the r02 to r01 escape of the first three minutes stalls under the ledge and again under the soffit, and a missed jump in the Low Beds strands the player until the flood.

**Where.** src/prototypes/ebblight/player/player.ts. Ladder case: 'vx = (rungX - cx) * 6' never reaches the centre from the left, and the left edge of 'blocked' has no tolerance; snap to the rung centre. Swim leap: LEAP = 10 lands feet exactly level with a 2-tile rim and fails to the right but not to the left; raise it to 12 or fix the edge test. r02.room: beds A and C (tops row 29) could also gain a one-tile step at each channel end. Ladders to retest: r02 x 12 and x 4, r30 x 8, r10 x 50, r22 x 59.

## WD2 (World design, fix 2, medium): Make secret S1 enterable, and make the validator use the engine's body

**Why.** A secret nobody can enter. The 14 px swimming box cannot pass the 10 px throat, yet the validator reports the bell colony in reach, so the tool that guards the map is wrong about it.

**Where.** src/prototypes/ebblight/player/player.ts (swim mode: take the upright 5 x 14 box when a vertical passage is narrower than 14 px), or r32.room rows 10-12 (throat x 8-9) if the lead prefers to widen it. src/prototypes/ebblight/world/validate.ts rule 9: fail vertical passages under 3 tiles wide and a breach of exactly 2 tiles unless the engine can do them.

## What works and must not be broken

From the world design critic:

- The tile geometry is exact: all 17 shared edges match tile for tile, all 19 links declare the same range on both sides, and the validator passes with no errors. Do not let machine or light work move a single border tile.
- Hardware that crosses edges mostly arrives to the pixel: the pump rod through three rooms, the two hidden pipes across r10|r20, the west main, the bearing deck, the gantry, the rungs and chain in five shafts, and the spillway's landings keeping their 3-row cadence through r30, r31 and r32.
- One water surface: the middle pool stands at row 28 across r11, r21 and r31, the bottom row at row 31 with both sumps held at row 28, and at high tide the four air pockets sit at their designed rows. The strip and time-lapse times for r02 and r11 match WORLD.md 2.3.
- r11 and r20 read as hubs at 1x: gate, gantry, arch and four exits in one; flywheel, ash shaft, bays and three exits in the other. r12's volute over its stepped sump and r00's den also read without notes.
- Real traversal works: 14 link directions crossed with real input, room cuts clean in all four directions, all three dens and secrets S2 and S3 enterable, no console error.
- Room files record every departure from WORLD.md in their header comments, which made this review possible.

