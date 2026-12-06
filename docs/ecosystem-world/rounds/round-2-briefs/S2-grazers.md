# Round 2 brief: Lane S, task 2: Float and Stud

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

**What it means for the Float and the Stud.** The Float's dome and gut are flesh: a dart stretches it 1 px and the stop squashes it, area kept within 15 %; it dips before a dart (anticipation, 3 ticks or more); pads and outriggers follow late and re-step on arcs; guts dim one after another at the knock (overlapping action, staged as a wave). The Stud is a bolt: no squash; its slot narrowing is its anticipation before a hop, the hop eases and lands with a 1 px settle, neighbours never hop in step. Fill `MOTION.md`'s table for both (or put it in your report).

## AD6 (Art direction, fix 6, small): Space out Studs and Floats and shut idle slots

**Why.** Two pale slots 5 px apart on a black mass are a pair of eyes, and the rubric forbids them: 27 pairs in 16 of 24 stills, a heap of 12 in r31-high. A raft of Floats at 8 px pitch is a black bar with a row of lamps. A shut Stud is meant to be 'one more bolt', but 109 slots are open across the 24 stills.

**Where.** species/stud.ts: never rest 4-adjacent to another Stud (two tiles apart at least, also when climbing above the crust on the knock); slot open only while grazing; stamp the grazed disc under a feeding Stud. species/float.ts: raft spacing of 20 px or more, outriggers touching not overlapping. eco/director.ts stocking. The Float on dry floor in r30 (137,140).

## CM3 (Creature motion, fix 3, small): Give the Stud and the player life at rest

**Why.** Check 6: 5 of 9 Studs and the player change 0 pixels in 10 s. A lit, open, motionless Stud is a lamp, not an animal.

**Where.** species/stud.ts animate (StudRig slot, slotV already exist): sitting or grazing, narrow the slot 2 to 1 px for 3 ticks every 2-4 s, seeded per individual; while grazing slide the E4 core 1 px along the slot about every 1.5 s. player/rig.ts animate: breathe the sac through the existing follower (target glow +-0.03 on a 2.5 s period), 1 px gill drift every 1.5-2.5 s, an eye blink every 4-7 s. Respect reducedMotion.

## CM5 (Creature motion, fix 5, medium): Floats: keep outriggers out of walls and unpack the raft

**Why.** Checks 1 and 7: 8 limb pixels sit inside masonry for as long as a Float rests at a pool end, and a raft at 8 px pitch fuses into one black bar with lights.

**Where.** species/float.ts. Clamp each pad's home to open water (fold the wall-side outrigger to the distance to the wall minus 1), or end darts 10 px short of a pool end. Raise FLOAT.SEP 10 and SEP_HARD 8 so each animal shows at least one outrigger (about 14 and 11; lead to rule, CREATURES 2.1 gives 10 and 8). Widen the dome's V3 rim to the full 5 px cap so the hull outlines against an unlit wall. Check r22's pocket line at the soffit too (README issue 7).

## EB2 (Ecosystem behaviour, fix 2, large): One Float rule for watched and unwatched rooms, carried by the tide, with food enough to breed

**Why.** The Float is a counter topped up by the director: 20 (the floor) from tide 3 to tide 60 in every seed, 27 releases against 2 spawn events, 25 starvations in 20 tides. Off-screen it never changes room and bottom-row rafts sink and starve at high tide; in view one ebb drains r11's raft down the shaft and east, where all starve, and a stranded Float never refloats. What the world holds depends on whether the player looked. Target: the same room census (within 1) after a tide watched and unwatched; Floats logged crossing rows with the line each tide; no restock needed over 20 tides; map total between 30 and 50.

**Where.** species/float.ts abstractCount() 623-650 (follow the line through S and N exits both ways; a raft whose line left the frame moves to the room that holds it) and update() 346-349 with sense() line 223 (stranded ends when the water returns: surfaceY at the column, not at y + 2 inside the ledge); eco/abstract.ts floatStep() kept in step; food: bead-string marks so r21, r31 and r12 can hold a raft (they have none), tips that reach the line in the r10, r20, r30 tanks and over r02's beds, or a lower FLOAT.HUNGER_S; r11's four west strings cannot feed nine Floats (about 0.0068 b/s wanted against about 0.005 regrown at b 0.25).

## EB4 (Ecosystem behaviour, fix 4, medium): The knock marches off-screen Studs to one tile and starves them

**Why.** In r22, 7 to 11 of the room's 12 to 14 Studs move to exit node 212 at tile 37,2 at each knock and sit there about 190 s of every 270 s tide with no food at the full drain rate (reserve 0.84 -> 0.33 in tide 1, 0.43 -> 0.12 in tide 3), while the ones the water catches clamp at half drain and do better. 41 Studs starve in 20 tides, 29 of them on four pixels (r22 828,373 x10; r31 1143,183 x7; r01 208,183 x7; r21 698,183 x5), against 32 buds; the map falls 100 -> 83 over 60 tides. Target: under 10 Stud starvations in 20 tides, no node holding more than 2 Studs, total within 95-125 at tide 60.

**Where.** species/stud.ts abstractCount() lines 694 and 762-770, and the real CLIMB goal at 389-404; eco/abstract.ts studStep() 114-126. Bottom row: clamp where the water finds it (R2) or stop at the first dry node, not the highest in the room. Tidal rooms: the nearest dry node above the crust that has a site, spread one or two to a node (R12: no Stud 4-adjacent), graze there through the flood, come down with the wet band.

## EB7 (Ecosystem behaviour, fix 7, small): Hearing drops five sounds in six; two 'senses' are plain distance

**Why.** A Lintel hears only sounds emitted on its own sense tick: a single 0.6 splash at 30 px is ignored, the same splash sent on six ticks running is heard and answered correctly. The player's one splash will turn a Lintel one time in six, so 'on a splash it freezes mid-step' is luck. The Float's shadow startle has no light in it (it fires in total darkness), and the Stud's fear of what the table lists is a 30 px radius through walls, which will make round 2's Turnkey impossible to read as shade or vibration.

**Where.** kit/senses.ts hear() about line 85 (keep the loudest sound since the creature's last sense, or run hearing from update()); species/lintel.ts sense() 270-275; species/float.ts sense() 153-172 (gate on a drop of light.line at its column or on the body standing between it and a light); species/stud.ts 252-259 (route through shade and vibration). Then draw each in the sense overlay.

## EB8 (Ecosystem behaviour, fix 8, small): Sprouts stack on one tile and pad the biomass figure R6 is judged on

**Why.** sprout() never looks for a site already on the tile. In 20 tides r22 grows from 9 to 25 sites (9 on tile 37,2, 6 on 31,30), r32 from 11 to 25, r02 gains 5 on 37,31. A sprout has no nav node, so no Stud can graze it, and Floats eat strings only; it climbs to 1.00 and is averaged into roomBiomass(), the number the soak tests against 30 %. The list is capped only at 64 a room. Light-falls from counted deaths land on the node's anchor, so ten fall on one pixel.

**Where.** eco/growth.ts sprout() lines 176-198 (one site per tile: feed the existing site instead; a cap per room; a site node so it can be grazed) and roomBiomass() 352-358 (report original sites and sprouts apart); the death paths in species/float.ts 731-735 and species/stud.ts about 833 (a hashed offset inside the node's reach); tools/ecosystem-world/soak.mjs (print both figures).

## PF6 (Performance, fix 6, medium): Stop allocating in the tick and the frame

**Why.** 14.4 KB per tick and 5.5 KB per render in r11, 22.7 KB per live frame, a minor GC every 0.87 s; check 3 needs a flat trace. Most of it is boxed numbers: floats passed into non-inlined closures and Math.hypot.

**Where.** fx/strings.ts draw (2,554 B per render: layer.line and layer.glow with float arguments; floor to integers at the call site); species/float.ts draw (1,312 B) and animate (528 B); species/stud.ts sense (1,243 B, includes `for (const k of [i, j])`) and abstractCount (780 B); species/float.ts abstractCount (605 B); water/tide.ts fill and findSpills; light/lightfield.ts poolOf and coarseOf; Math.hypot at 12 or more sites (use Math.sqrt); gfx/pipeline.ts lines 174, 181, 259, 284, 295, 297; eco/nav.ts 287-288 and 426 (pool the field buffers). Target: under 1 KB per frame in r11 and no GC drop in 600 frames.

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

From the performance critic:

- Steady-state CPU is well inside the desktop budget on average: 0.28-0.34 ms per frame in r11 at four tide states with 17-19 animals (budget 0.55), 0.48-0.52 ms with two Lintels in view, and tick + cosmetic step 0.105 ms with 39 real animals. The off-screen world is cheap: stepAbstract about 10 us per call.
- Static light does not crawl: zero changed static pixels with the sim frozen in six rooms at both tides, byte-identical repeat frames, and browser-to-browser determinism down to PNG bytes (also in r11 over 7,200 ticks).
- Lazy loading is clean: the library index gained 715 bytes and no game code, the 352 KB game chunk loads only on #/ebblight, and the API, HUD and capture code are a separate 21.6 KB chunk loaded only with ?debug=1.
- The frame is lean in GL terms: two texture uploads and four draws per frame, uniform locations cached, scratch buffers made once, the creature store in typed arrays with caps enforced (40 drawn, 12 lamps, 8,000 dynamic pixels).
- Room textures are ready before they are needed: all twelve rooms were baked 0.85 s after boot here, neighbours are held ahead, and cut() itself uploads nothing; the cut frame is small in absolute terms on desktop (1.5-2.5 ms).
- Timing tools exist from the first build (stats, HUD, bench link for phones, tier governor), and the bakers and the whole sim run in Node, which is what made every measurement above possible.

