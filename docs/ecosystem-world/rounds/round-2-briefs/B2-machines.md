# Round 2 brief: Lane B, task 2: three machines and four redrawn

Cut from `../round-1-critics.md` for this task. Each fix is quoted in full from the critic who wrote it; a fix may span several lanes, so **do the part that falls in the files you own** and leave the rest to its owner. Where a fix and `RULINGS.md` R12 or R13 disagree, the ruling wins. Line numbers are from round 1's code and may have moved.

## WD1 (World design, fix 1, large): Paint the six stand-in machines, r32 and r22 first

**Why.** Seven of eleven non-den rooms have no real machine, four of them read as the same green plate, r32's plate hides the vista that is its whole job, and The Heart has no heart. This alone fails checks 5 and 6.

**Where.** src/prototypes/ebblight/bake/machines/ (new painters for bar-screen, pump-heart, penstock-gates, weir-gate, drum-screen, header-tank; register in index.ts) and crosshead.ts. Rooms r32, r22, r01, r31, r30, r10, r21. r32's screen must be open bars so the outfall far hall and its pale haze show through; until it exists, shrink the stand-in box so the far hall shows. r30's drum must not be a spoked ring like r20's flywheel. r10 also needs the grille painter to honour bars=6.

## AD7 (Art direction, fix 7, large): Draw the stand-in machines and redraw four that are off-model

**Why.** Six rooms show a riveted rectangle (r01, r10, r22, r31, r32) or a second flywheel (r30) where the bible wants one memorable machine. r02's disc has a bar across its full diameter and a hub, which reads as a wheel; ref-6 locks a plain plate with rim, seat ring, stiffening ring and boss. The den valve is a dithered smear in the lamp (r00 x 55-75, y 65-115; D2 x 113-125) where ref-4 has a clean black stack, a K3-on-K2 yoke and wheel, and a 3 px cast shadow. The volute is outline and seams only. The Lintel's leaf has no web, so its teeth read as strands (R11).

**Where.** bake/machines/: six new painters; valve-disc.ts, gate-valve.ts, volute.ts, sluice-gate.ts (guides, rack, lip; the leaf alone is 100 x 57 px against ref-1's 100 x 135 gate). species/lintel.ts: fill between the teeth at 0.35 down to a hem and keep the top third solid.

## What works and must not be broken

From the world design critic:

- The tile geometry is exact: all 17 shared edges match tile for tile, all 19 links declare the same range on both sides, and the validator passes with no errors. Do not let machine or light work move a single border tile.
- Hardware that crosses edges mostly arrives to the pixel: the pump rod through three rooms, the two hidden pipes across r10|r20, the west main, the bearing deck, the gantry, the rungs and chain in five shafts, and the spillway's landings keeping their 3-row cadence through r30, r31 and r32.
- One water surface: the middle pool stands at row 28 across r11, r21 and r31, the bottom row at row 31 with both sumps held at row 28, and at high tide the four air pockets sit at their designed rows. The strip and time-lapse times for r02 and r11 match WORLD.md 2.3.
- r11 and r20 read as hubs at 1x: gate, gantry, arch and four exits in one; flywheel, ash shaft, bays and three exits in the other. r12's volute over its stepped sump and r00's den also read without notes.
- Real traversal works: 14 link directions crossed with real input, room cuts clean in all four directions, all three dens and secrets S2 and S3 enterable, no console error.
- Room files record every departure from WORLD.md in their header comments, which made this review possible.

From the art direction critic:

- Every room is a building with the lights off. All 24 lights-off stills keep section hatch, cut lines, brick courses and a legible machine. This is the best defence against the 'dark cave' reading and must survive every lighting change.
- Palette discipline: 0 stray colours in 39 stills, never more than 36 on screen, no E run over 6 px, T only on the line, the line unbroken and at least 45 L* over the row beneath.
- Light is steady: 0% flicker with time frozen and 0.0025% at most live. Hues never blend; where two lights meet there is an edge, not a gradient.
- The upper works at low or high tide are close to ref-3. r20 passes the whole value table (60.9 / 22.1 / 3.7); its ash shaft, flywheel and stepped far bays are right. r10's wedge and r30's shaft hold the same look.
- r11 at low tide passes the value table (66.2 / 28.0 / 2.6) and has three owned lights, a far hall in four flat steps to S5 haze, hidden lines and a hatched section.
- The player matches the model sheet: 20 px, warm B1 body, sac under the chin, the only warm thing in the frame, 40 L* or more from its backdrop in air. The amber pool on true brick, with its brick-shaped edge and its cuts at floor and soffit, is the most reference-like thing the engine draws.
- The wet rule's port (gfx/shaders/common.ts) is faithful where its inputs are right: r12's centre bay at t 84 and r11's east bay at mid tide are flat W bands with ripple-dashed edges and specks, as ref-2 paints them.
- The Lintel stands in the arch as one more doorway with five carmine pits, and its pits flash twice before the drop.
- The tide chart is baked: the crust row shows in r01, r21 and r31 and crosses the far halls.

