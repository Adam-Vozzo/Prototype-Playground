# Round 2 brief: Lane T, task 1: captures

Cut from `../round-1-critics.md` for this task. Each fix is quoted in full from the critic who wrote it; a fix may span several lanes, so **do the part that falls in the files you own** and leave the rest to its owner. Where a fix and `RULINGS.md` R12 or R13 disagree, the ruling wins. Line numbers are from round 1's code and may have moved.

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

**What it means for the capture tool.** The motion critic needs a *principles sheet* for every animal and action (`MOTION.md` lists the actions; without it use: player run, turn, jump and land, climb, swim, idle; Float dart and its answer to the knock; Stud hop and clamp; Lintel step, tell with strike, lift). Stage each with that one animal in view, one frame per tick, and write to `principles/<animal>-<action>.*` in the capture set: (a) an onion skin, the dynamic layer of the consecutive ticks laid over the still room with older ticks dimmer, at 4x (arcs, staging); (b) a spacing chart, per-tick displacement of the body's centre, its leading edge and its trailing edge, as a small PNG and as JSON (anticipation shows as a move the other way first; slow in and out as a rise and fall; follow-through as the trailing edge arriving late and passing rest); (c) a volume chart, the body's drawn area and bounding box per tick (squash and stretch, area within 15 %); (d) a timing table, ticks of anticipation, action, overshoot and settle. Measure from the dynamic layer's pixels or from the debug API's positions, whichever is exact. Add the step to `capture.mjs all`.

## AD8 (Art direction, fix 8, medium): Clean the water surface and repair the measuring

**Why.** r10's header tank is static: 2154 of its 4800 px are S1-S3 mirror streaks across all 30 rows (bible: 18-22 rows of dashes, bright things only). r01-high has a stippled field at x 232-252, y 54-62. The measuring tool reports failures that are not in the picture, and the capture set cannot judge three things.

**Where.** gfx/shaders/grade.ts mirror; composite.ts ownership dither on wet pixels. debug/capture.ts waterMask() lines 70-80: use the tide model's water tiles, not whole columns. tools/ecosystem-world/scenarios.json and capture.mjs: add ember-glow stills in air and under water; put a Lintel in compare-ref1; give r11's strip heights that move its own line (four of its five panels are the same picture, line at y 140).

## CM8 (Creature motion, fix 8, small): Fill the capture set's motion gaps

**Why.** Several behaviours cannot be judged and three sheets do not show what their names say.

**Where.** /home/user/Prototype-Playground/tools/ecosystem-world/scenarios.json. sheet-lintel-steps-r31 ends before the first step (first pad on a step at about tick 228, top landing at about 870: use pre 200, 48 frames, every 12). sheet-lintel-strike-eat-lift and sheet-lintel-wade are both misses. sheet-stud-graze is an 8x8 crop of 1.6 s (needs 24x24 or more, 5 s, a creeping Stud and a clamp). Move sheet-float-raft to the east pool against the far hall. Add: player idle 5 s, sneak, eat, curl, fall and land, masonry climb; Float startle, sink and doze; Lintel duck, and roost, sleep and come-down once nav allows.

## EB6 (Ecosystem behaviour, fix 6, medium): Captures that can answer checks 4, 5 and 6

**Why.** Three checks could not be judged from the round's captures. There is no sense overlay and no abstract-world overlay picture; the overlay draws a body-radius circle and record dots, not cones, awareness, heard sounds or the per-node counts. Both time-lapse rooms hold no Lintel because the world is seeded with the view already there. The time-lapse .json has species totals only. soak.txt's tide rows count sim.tick() calls while its event lines use the clock (52,823 ticks apart by the end, after four player deaths), and its header calls 86.8 min of clock time 72.1 min. events.log shows bites for the visible room only and nothing for the knock.

**Where.** tools/ecosystem-world/capture.mjs setup() lines 80-100 and cmdTimelapse() 210-258 (seed with the view on r00, then cut; add overlay-senses and overlay-abstract stills; per frame and species: positions and behaviour counts; a time-lapse of r11 with its Lintel and of r31 or r30 from the knock); debug/overlay.ts 105-150; tools/ecosystem-world/soak.mjs (one tick column; a curled or god-mode player so 20 tides are 20 tides); eco/growth.ts log (per tide and room: b grazed, node moves, Studs below the crust at the knock, at the flood and at high slack, catches).

## WD7 (World design, fix 7, medium): Add a real-input walk and three tide stills to capture.mjs

**Why.** Check 7 has no capture and the builder's run skipped six of sixteen room pairs and every return direction. Faults in fixes 2 and 6 were found in an hour by a script that holds real buttons.

**Where.** tools/ecosystem-world/capture.mjs and scenarios.json: a 'walk' step that crosses all 19 links in both directions at low and at high tide, enters and leaves the 3 dens and enters the 3 secrets, writes walk.json (leg, inputs, ticks, end tile) and fails any leg that does not arrive. Add stills of r31 at t 195, r22 at t 30 and t 40, and r21 in the flood. Move r12's low-tide player tile out of the vault, which cannot be reached at low tide. My runner can be the starting point: /tmp/claude-0/-home-user-Prototype-Playground/4e9f0d16-ee8d-521f-aa5b-2344de917964/scratchpad/critic/wd/run.mjs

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

From the creature motion critic:

- Lintel walk: one stilt at a time, pads fixed to the pixel for 88 ticks while the beam is carried 12 px on a smoothstep, 0.6 s holds, the swinging stilt landing after the beam stops, a 1 px settle. It is the best motion in the build; do not loosen the planted-foot rule.
- Lintel as hardware: standing in r11's arch against the far hall it reads at 1x in greyscale as one more doorway, in every frame of the walk, wade, frame and strike sheets.
- Lintel stair climb works: 55 px up r31's alternating landings in about 11 s, pads on '#' and '=' tops in 600 of 601 samples, the beam tilting with the plate.
- The strike's drop: beam sinks 20 px with knees out to 9 px, leaf down in 6 ticks, tines straight and parallel, web blocking the hall. A gate, not tentacles.
- Float motion: 6 px darts with seeded 0.8-1.5 s holds, pads that stay planted and then re-step with rings, dome tilt after a dart, guts shutting when a stilt lifts nearby.
- Stud reactions: slots clamp shut in sequence as the lit player passes (13-sheet-stud-graze-clamp-wave-r11), and each 20-tick hop narrows the slot.
- Player numbers and identity: jump apex 14.08 px in 27 ticks, run reaches 56 px/s in 6 ticks, sac under the chin in every pose, body (42,19,17) warm ink.
- Pits as behaviour: C1 at rest, one pit per Float in view (3 lit over 3 Floats in walk frames 0-1), all five C2 when aware.

From the ecosystem behaviour critic:

- Deterministic and clean: the repeat run gives the same 21 hashes on seeds 1, 2, 3, 7 and 11 over 20 tides, 60 tides run without a NaN, and no species ever passes its ceiling.
- The growth layer is a real resource, not a meter: logistic regrowth with a floor, per-site biomass shared by the sim and the picture (pixel thresholds, group gain, stamped bites). Sites fall and recover (r11 site 6: 0.46 -> 0.67 in 5 min) and no room's mean went under 49.7 % on any seed.
- Studs in view answer the knock as R6 asks: 9 of 11 switch to climb within 0.4 s, and 9 are above the crust 67 s before the line first rises in r11. Wet Studs clamp; slots shut along the wall as a lit player passes (updates/round-1/13-sheet-stud-graze-clamp-wave-r11@4x.png).
- The Lintel's sight is an honest sense: a downward cone, tile line of sight, glow, light and a backlit silhouette term. It gave awareness 0.00 to a bright moving player above the beam, beside it at eye level and 100 px away, and it chose its own strike on sheet-lintel-wade with no order.
- All three species run on needs and utility scores with holds (kit/brain pick, hunger, fear, rest) and have both a real and an off-screen form; off-screen rooms really graze (11 of 12 rooms every tide) and Studs move between nodes.
- The light-fall loop closes: 79 bodies left light-falls and 48 seeded new growth in the 20-tide soak.
- The director keeps its promises: nothing is restocked in the visible room, hunters come back two tides after a death, and breeding stops at the ceiling.
- soak.mjs and the event log are readable and fast (20 tides twice in about 11 s), so every number above can be re-measured after each change.

From the world design critic:

- The tile geometry is exact: all 17 shared edges match tile for tile, all 19 links declare the same range on both sides, and the validator passes with no errors. Do not let machine or light work move a single border tile.
- Hardware that crosses edges mostly arrives to the pixel: the pump rod through three rooms, the two hidden pipes across r10|r20, the west main, the bearing deck, the gantry, the rungs and chain in five shafts, and the spillway's landings keeping their 3-row cadence through r30, r31 and r32.
- One water surface: the middle pool stands at row 28 across r11, r21 and r31, the bottom row at row 31 with both sumps held at row 28, and at high tide the four air pockets sit at their designed rows. The strip and time-lapse times for r02 and r11 match WORLD.md 2.3.
- r11 and r20 read as hubs at 1x: gate, gantry, arch and four exits in one; flywheel, ash shaft, bays and three exits in the other. r12's volute over its stepped sump and r00's den also read without notes.
- Real traversal works: 14 link directions crossed with real input, room cuts clean in all four directions, all three dens and secrets S2 and S3 enterable, no console error.
- Room files record every departure from WORLD.md in their header comments, which made this review possible.

