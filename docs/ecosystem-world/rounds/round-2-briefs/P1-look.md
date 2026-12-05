# Round 2 brief: Lane P, task 1: the look

Cut from `../round-1-critics.md` for this task. Each fix is quoted in full from the critic who wrote it; a fix may span several lanes, so **do the part that falls in the files you own** and leave the rest to its owner. Where a fix and `RULINGS.md` R12 or R13 disagree, the ruling wins. Line numbers are from round 1's code and may have moved.

## AD1 (Art direction, fix 1, medium): Paint flooded columns under a soffit from the pool's real level, not as deep flood

**Why.** This is why the hub goes black at high tide. A water column capped by a solid is given LINE_ABOVE, and the composite then counts its depth from 1000 px overhead, so it gets deep-flood darkness. r11-high: 290 of 320 columns, lit water in 9 of 320; r21-high: 140 columns, lit water in 2. The time-lapse proves the rule itself works: frames 6 and 10 of timelapse-r11 (line near y 97, not capped) show the same east bay as a lit W4 tank. The same cause paints a W3/W4 pillar 20 x 75 px under r12-high's pocket (x 230-249, y 37-111) beside flat W2, and the W blocks above the line at the r21/r31 seam.

**Where.** water/tide.ts roomLines() lines 694-699 (a bounded column becomes LINE_ABOVE); gfx/shaders/composite.ts lines 160-169 and 226 (line0 = -1000); gfx/pipeline.ts uploadFrame, cols row 1 (send each column's depth origin: the body's level, even when it is behind a solid or above the frame). Rooms r11, r21, r12, r01, r31 and the bottom row at flood.

## AD2 (Art direction, fix 2, medium): Keep the organ lamp on its own ramp and cut it at the line

**Why.** Lamp-lit iron and ashlar are the brightest cool things in the frame where they should be dark warm ones. r31-low: 838 S px on the plate; r02-low: 471 S px on the pier; D2: 265 S px and 231 V2 px in the chamber; under water the same surfaces go W4/W5 (r31-high 127 px). The references cut the lamp at the line (ref2_cistern.py line 331, ref6_beds.py) and show a submerged player as a K1 silhouette with only the sac lit; the engine throws a 2000 px red dome under water, and the body is then 21-24 L* from it.

**Where.** gfx/palette.ts SUB_SPECS lines 76-79 (dry amber 'K0 K1 B V S2-S5', wet amber 'K W B1-B3'): offer S only to pixels the bake flags as limescale and V only to copper. Iron and ashlar albedo in bake/materials.ts. composite.ts wet branch: the lamp must not raise a W band. The den region fill misses D2's valve recess (r21, x 113-130). own3's border must stay 2 px wide (r31-low x 94-108, r01-high x 232-252).

## AD3 (Art direction, fix 3, small): Give the drowned row ref-6's ambient

**Why.** r02 is 83.6% below L* 12 against ref-6's 63.7%, and has 278 S1 px against 3875. The light bake uses ref-1's ambient (base 0.50) for drowned rooms; ref6_beds.py uses 1.5 + 0.95 x exp(-((y - line)/34)^2), clipped at 1.75, which is what keeps a stained wall's courses and puts ashlar and the lintel course on S1.

**Where.** light/lightbake.ts AMB (lines 53-56) and ambientAt() line 184: add a drowned entry. AMB.max is 1.3 and composite.ts line 212 decodes light.r as x255/196, which cannot hold 1.75: rescale both. Rooms r02, r12, r22, r32.

## AD8 (Art direction, fix 8, medium): Clean the water surface and repair the measuring

**Why.** r10's header tank is static: 2154 of its 4800 px are S1-S3 mirror streaks across all 30 rows (bible: 18-22 rows of dashes, bright things only). r01-high has a stippled field at x 232-252, y 54-62. The measuring tool reports failures that are not in the picture, and the capture set cannot judge three things.

**Where.** gfx/shaders/grade.ts mirror; composite.ts ownership dither on wet pixels. debug/capture.ts waterMask() lines 70-80: use the tide model's water tiles, not whole columns. tools/ecosystem-world/scenarios.json and capture.mjs: add ember-glow stills in air and under water; put a Lintel in compare-ref1; give r11's strip heights that move its own line (four of its five panels are the same picture, line at y 140).

## WD5 (World design, fix 5, medium): Carry the spillway light down to r32's water and give the slits an opening

**Why.** r32 has no light of its own by ruling R10; its water light is meant to arrive from r31 and stops 6 px inside the room. Three slits throw light from open exit tiles, so the light starts at the screen edge with a hard cut.

**Where.** src/prototypes/ebblight/light/lightbake.ts (FALL.stone [0.92, 230]: make the fall a prop argument so r31's three steps end on r32's line, 335 px below the slit). r31.room, r21.room and r12.room slit props; r30's stairwell foot, r20's drop and r11's well should show the same light arriving, or the slit needs a drawn aperture in a wall.

## What works and must not be broken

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

From the world design critic:

- The tile geometry is exact: all 17 shared edges match tile for tile, all 19 links declare the same range on both sides, and the validator passes with no errors. Do not let machine or light work move a single border tile.
- Hardware that crosses edges mostly arrives to the pixel: the pump rod through three rooms, the two hidden pipes across r10|r20, the west main, the bearing deck, the gantry, the rungs and chain in five shafts, and the spillway's landings keeping their 3-row cadence through r30, r31 and r32.
- One water surface: the middle pool stands at row 28 across r11, r21 and r31, the bottom row at row 31 with both sumps held at row 28, and at high tide the four air pockets sit at their designed rows. The strip and time-lapse times for r02 and r11 match WORLD.md 2.3.
- r11 and r20 read as hubs at 1x: gate, gantry, arch and four exits in one; flywheel, ash shaft, bays and three exits in the other. r12's volute over its stepped sump and r00's den also read without notes.
- Real traversal works: 14 link directions crossed with real input, room cuts clean in all four directions, all three dens and secrets S2 and S3 enterable, no console error.
- Room files record every departure from WORLD.md in their header comments, which made this review possible.

