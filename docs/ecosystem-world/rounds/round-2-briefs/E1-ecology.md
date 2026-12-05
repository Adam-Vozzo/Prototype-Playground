# Round 2 brief: Lane E, task 1: ecology

Cut from `../round-1-critics.md` for this task. Each fix is quoted in full from the critic who wrote it; a fix may span several lanes, so **do the part that falls in the files you own** and leave the rest to its owner. Where a fix and `RULINGS.md` R12 or R13 disagree, the ruling wins. Line numbers are from round 1's code and may have moved.

## From the architect, added after this brief was cut

**Your first edit is in a file you do not otherwise own.** Set `VIEW_BAKE = true` in `core/sim.ts`
(one line; the performance critic's fix PF1, `RULINGS.md` R13 "Animals sense the light the screen
shows, in Node as well"; the interfaces document, section 9). With it on, Node and the browser gave
the same hash on 12 of 12 checkpoints in the architect's probe; with it off, 2 of 12. It moves the
soak's hashes (seed 1: 07079fb9 becomes 068e3db5), so record the soak for seeds 1, 2 and 3 before
and after that one edit, before you change anything else, and tune from the "after" world. Touch
nothing else in `core/sim.ts`.

## EB1 (Ecosystem behaviour, fix 1, large): Give the Lintel a tide: a route, a roost, one per lair, and a knock that walks it

**Why.** R6's centrepiece (the procession) and CREATURES.md moment 3 cannot happen. All three Lintels are stocked on one node of r11 with the same seed, stand on one pixel at low, flood, high and ebb, hold 'roost' without moving for 80 s after the knock, then stand in 110 px of water through high slack. nav gives a WADER no route between any two lairs at any tide step, r30 has no Lintel home, and r11 has no legal wader ground at high tide. Nine starve in 20 tides. Target: at the knock every Lintel is walking within 2 s and is out of its pool before the line there has risen 10 px; at high slack all are in r30; within 20 s of the ebb they have left it.

**Where.** src/prototypes/ebblight/eco/nav.ts (WADER edges r11 -> r21 -> r31 -> r30 by the spillway stair, legal ground at each tide step); world/rooms r30 (a Lintel home mark at the drum frames), r01 and r21 (lairs, CREATURES.md 4.1: one per middle-row room), r11, r21, r31 (stair and landings a wader may stand on); eco/director.ts release() lines 173-196 (one per lair, seed mixed with the count so no twins, lairs spread before prey is weighed); species/lintel.ts roostNode() 386-399, abstractStep() 963-967, and the missing Lintel-Lintel spacing (table U5).

## EB2 (Ecosystem behaviour, fix 2, large): One Float rule for watched and unwatched rooms, carried by the tide, with food enough to breed

**Why.** The Float is a counter topped up by the director: 20 (the floor) from tide 3 to tide 60 in every seed, 27 releases against 2 spawn events, 25 starvations in 20 tides. Off-screen it never changes room and bottom-row rafts sink and starve at high tide; in view one ebb drains r11's raft down the shaft and east, where all starve, and a stranded Float never refloats. What the world holds depends on whether the player looked. Target: the same room census (within 1) after a tide watched and unwatched; Floats logged crossing rows with the line each tide; no restock needed over 20 tides; map total between 30 and 50.

**Where.** species/float.ts abstractCount() 623-650 (follow the line through S and N exits both ways; a raft whose line left the frame moves to the room that holds it) and update() 346-349 with sense() line 223 (stranded ends when the water returns: surfaceY at the column, not at y + 2 inside the ledge); eco/abstract.ts floatStep() kept in step; food: bead-string marks so r21, r31 and r12 can hold a raft (they have none), tips that reach the line in the r10, r20, r30 tanks and over r02's beds, or a lower FLOAT.HUNGER_S; r11's four west strings cannot feed nine Floats (about 0.0068 b/s wanted against about 0.005 regrown at b 0.25).

## EB4 (Ecosystem behaviour, fix 4, medium): The knock marches off-screen Studs to one tile and starves them

**Why.** In r22, 7 to 11 of the room's 12 to 14 Studs move to exit node 212 at tile 37,2 at each knock and sit there about 190 s of every 270 s tide with no food at the full drain rate (reserve 0.84 -> 0.33 in tide 1, 0.43 -> 0.12 in tide 3), while the ones the water catches clamp at half drain and do better. 41 Studs starve in 20 tides, 29 of them on four pixels (r22 828,373 x10; r31 1143,183 x7; r01 208,183 x7; r21 698,183 x5), against 32 buds; the map falls 100 -> 83 over 60 tides. Target: under 10 Stud starvations in 20 tides, no node holding more than 2 Studs, total within 95-125 at tide 60.

**Where.** species/stud.ts abstractCount() lines 694 and 762-770, and the real CLIMB goal at 389-404; eco/abstract.ts studStep() 114-126. Bottom row: clamp where the water finds it (R2) or stop at the first dry node, not the highest in the room. Tidal rooms: the nearest dry node above the crust that has a site, spread one or two to a node (R12: no Stud 4-adjacent), graze there through the flood, come down with the wet band.

## EB5 (Ecosystem behaviour, fix 5, medium): Entering a room shows stacks on node anchors, and animals jump when you step out and back

**Why.** realise() spawns every count of a node on that node's anchor pixel: r11's nine Floats appear as three stacks of three and both Lintels on one pixel. After 3 s away the Floats have moved a mean 16 px (most 39) in r11 and 28 px (most 54) in r01 and are stacked again, four on one pixel. Releases and migrations appear at their node mid-room (a Stud 63 px from the nearest edge of r21). Entering r02 at high water turns 5 counted Floats into 1 body and moves 4 to r01 in one tick. Target: no two bodies within their species' spacing on entry; under 2 px mean displacement after 3 s away; every arrival first seen within 12 px of an exit.

**Where.** eco/population.ts realise() lines 126-155 (spread each count along its line or back plane by hash at the species' spacing; a third hunter stays off the pixel of the other two), countBack() 156-166 (keep each room's last real positions for some seconds and restore them), retarget() 202-234 (arrivals walk or drift in from the exit they came by; a count whose line is outside the room is not realised there).

## EB8 (Ecosystem behaviour, fix 8, small): Sprouts stack on one tile and pad the biomass figure R6 is judged on

**Why.** sprout() never looks for a site already on the tile. In 20 tides r22 grows from 9 to 25 sites (9 on tile 37,2, 6 on 31,30), r32 from 11 to 25, r02 gains 5 on 37,31. A sprout has no nav node, so no Stud can graze it, and Floats eat strings only; it climbs to 1.00 and is averaged into roomBiomass(), the number the soak tests against 30 %. The list is capped only at 64 a room. Light-falls from counted deaths land on the node's anchor, so ten fall on one pixel.

**Where.** eco/growth.ts sprout() lines 176-198 (one site per tile: feed the existing site instead; a cap per room; a site node so it can be grazed) and roomBiomass() 352-358 (report original sites and sprouts apart); the death paths in species/float.ts 731-735 and species/stud.ts about 833 (a hashed offset inside the node's reach); tools/ecosystem-world/soak.mjs (print both figures).

## CM7 (Creature motion, fix 7, medium): Remove the pop-in, the step-corner clip and the rim flicker

**Why.** Check 7 needs zero pops and zero limbs through solids.

**Where.** eco/population.ts: counts arriving in the visible room must walk in through an exit or wait until the room is off screen (README issue 6). kit/gait.ts stepFeet and lintel.ts planStep: when stepping up, finish the rise before the pad passes the riser (r31 at x 110, y 140); keep knees out of walls (x 220). gfx dyn RIM_DARK used by player/rig.ts: decide B3 or B1 per sprite row or with a 2-pixel neighbourhood, not per pixel.

## AD6 (Art direction, fix 6, small): Space out Studs and Floats and shut idle slots

**Why.** Two pale slots 5 px apart on a black mass are a pair of eyes, and the rubric forbids them: 27 pairs in 16 of 24 stills, a heap of 12 in r31-high. A raft of Floats at 8 px pitch is a black bar with a row of lamps. A shut Stud is meant to be 'one more bolt', but 109 slots are open across the 24 stills.

**Where.** species/stud.ts: never rest 4-adjacent to another Stud (two tiles apart at least, also when climbing above the crust on the knock); slot open only while grazing; stamp the grazed disc under a feeding Stud. species/float.ts: raft spacing of 20 px or more, outriggers touching not overlapping. eco/director.ts stocking. The Float on dry floor in r30 (137,140).

## PF6 (Performance, fix 6, medium): Stop allocating in the tick and the frame

**Why.** 14.4 KB per tick and 5.5 KB per render in r11, 22.7 KB per live frame, a minor GC every 0.87 s; check 3 needs a flat trace. Most of it is boxed numbers: floats passed into non-inlined closures and Math.hypot.

**Where.** fx/strings.ts draw (2,554 B per render: layer.line and layer.glow with float arguments; floor to integers at the call site); species/float.ts draw (1,312 B) and animate (528 B); species/stud.ts sense (1,243 B, includes `for (const k of [i, j])`) and abstractCount (780 B); species/float.ts abstractCount (605 B); water/tide.ts fill and findSpills; light/lightfield.ts poolOf and coarseOf; Math.hypot at 12 or more sites (use Math.sqrt); gfx/pipeline.ts lines 174, 181, 259, 284, 295, 297; eco/nav.ts 287-288 and 426 (pool the field buffers). Target: under 1 KB per frame in r11 and no GC drop in 600 frames.

## EB6 (Ecosystem behaviour, fix 6, medium): Captures that can answer checks 4, 5 and 6

**Why.** Three checks could not be judged from the round's captures. There is no sense overlay and no abstract-world overlay picture; the overlay draws a body-radius circle and record dots, not cones, awareness, heard sounds or the per-node counts. Both time-lapse rooms hold no Lintel because the world is seeded with the view already there. The time-lapse .json has species totals only. soak.txt's tide rows count sim.tick() calls while its event lines use the clock (52,823 ticks apart by the end, after four player deaths), and its header calls 86.8 min of clock time 72.1 min. events.log shows bites for the visible room only and nothing for the knock.

**Where.** tools/ecosystem-world/capture.mjs setup() lines 80-100 and cmdTimelapse() 210-258 (seed with the view on r00, then cut; add overlay-senses and overlay-abstract stills; per frame and species: positions and behaviour counts; a time-lapse of r11 with its Lintel and of r31 or r30 from the knock); debug/overlay.ts 105-150; tools/ecosystem-world/soak.mjs (one tick column; a curled or god-mode player so 20 tides are 20 tides); eco/growth.ts log (per tide and room: b grazed, node moves, Studs below the crust at the knock, at the flood and at high slack, catches).

## What works and must not be broken

From the ecosystem behaviour critic:

- Deterministic and clean: the repeat run gives the same 21 hashes on seeds 1, 2, 3, 7 and 11 over 20 tides, 60 tides run without a NaN, and no species ever passes its ceiling.
- The growth layer is a real resource, not a meter: logistic regrowth with a floor, per-site biomass shared by the sim and the picture (pixel thresholds, group gain, stamped bites). Sites fall and recover (r11 site 6: 0.46 -> 0.67 in 5 min) and no room's mean went under 49.7 % on any seed.
- Studs in view answer the knock as R6 asks: 9 of 11 switch to climb within 0.4 s, and 9 are above the crust 67 s before the line first rises in r11. Wet Studs clamp; slots shut along the wall as a lit player passes (updates/round-1/13-sheet-stud-graze-clamp-wave-r11@4x.png).
- The Lintel's sight is an honest sense: a downward cone, tile line of sight, glow, light and a backlit silhouette term. It gave awareness 0.00 to a bright moving player above the beam, beside it at eye level and 100 px away, and it chose its own strike on sheet-lintel-wade with no order.
- All three species run on needs and utility scores with holds (kit/brain pick, hunger, fear, rest) and have both a real and an off-screen form; off-screen rooms really graze (11 of 12 rooms every tide) and Studs move between nodes.
- The light-fall loop closes: 79 bodies left light-falls and 48 seeded new growth in the 20-tide soak.
- The director keeps its promises: nothing is restocked in the visible room, hunters come back two tides after a death, and breeding stops at the ceiling.
- soak.mjs and the event log are readable and fast (20 tides twice in about 11 s), so every number above can be re-measured after each change.

From the creature motion critic:

- Lintel walk: one stilt at a time, pads fixed to the pixel for 88 ticks while the beam is carried 12 px on a smoothstep, 0.6 s holds, the swinging stilt landing after the beam stops, a 1 px settle. It is the best motion in the build; do not loosen the planted-foot rule.
- Lintel as hardware: standing in r11's arch against the far hall it reads at 1x in greyscale as one more doorway, in every frame of the walk, wade, frame and strike sheets.
- Lintel stair climb works: 55 px up r31's alternating landings in about 11 s, pads on '#' and '=' tops in 600 of 601 samples, the beam tilting with the plate.
- The strike's drop: beam sinks 20 px with knees out to 9 px, leaf down in 6 ticks, tines straight and parallel, web blocking the hall. A gate, not tentacles.
- Float motion: 6 px darts with seeded 0.8-1.5 s holds, pads that stay planted and then re-step with rings, dome tilt after a dart, guts shutting when a stilt lifts nearby.
- Stud reactions: slots clamp shut in sequence as the lit player passes (13-sheet-stud-graze-clamp-wave-r11), and each 20-tick hop narrows the slot.
- Player numbers and identity: jump apex 14.08 px in 27 ticks, run reaches 56 px/s in 6 ticks, sac under the chin in every pose, body (42,19,17) warm ink.
- Pits as behaviour: C1 at rest, one pit per Float in view (3 lit over 3 Floats in walk frames 0-1), all five C2 when aware.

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

From the performance critic:

- Steady-state CPU is well inside the desktop budget on average: 0.28-0.34 ms per frame in r11 at four tide states with 17-19 animals (budget 0.55), 0.48-0.52 ms with two Lintels in view, and tick + cosmetic step 0.105 ms with 39 real animals. The off-screen world is cheap: stepAbstract about 10 us per call.
- Static light does not crawl: zero changed static pixels with the sim frozen in six rooms at both tides, byte-identical repeat frames, and browser-to-browser determinism down to PNG bytes (also in r11 over 7,200 ticks).
- Lazy loading is clean: the library index gained 715 bytes and no game code, the 352 KB game chunk loads only on #/ebblight, and the API, HUD and capture code are a separate 21.6 KB chunk loaded only with ?debug=1.
- The frame is lean in GL terms: two texture uploads and four draws per frame, uniform locations cached, scratch buffers made once, the creature store in typed arrays with caps enforced (40 drawn, 12 lamps, 8,000 dynamic pixels).
- Room textures are ready before they are needed: all twelve rooms were baked 0.85 s after boot here, neighbours are held ahead, and cut() itself uploads nothing; the cut frame is small in absolute terms on desktop (1.5-2.5 ms).
- Timing tools exist from the first build (stats, HUD, bench link for phones, tier governor), and the bakers and the whole sim run in Node, which is what made every measurement above possible.

