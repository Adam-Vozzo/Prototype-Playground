# Round 2 brief: Lane S, task 1: the Lintel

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

**What it means for the Lintel.** It is iron: nothing squashes. The principles show at its joints and in its timing. Anticipation is the tell (beam rises 2 px, pits flash twice, up to 30 ticks); the strike is a steady drop on guides that ends in a jolt and a settle (slow in and slow out belong to the beam on its knees, not to the comb); follow-through is the comb's small sway after the stop, the drips and the rings; the swinging stilt travels on an arc with a 2 px lift or more and lands after the beam stops; the two stilts never mirror each other; weight is in tick counts (about 88 ticks a step, half-second holds). Three words for its appeal (patient, heavy, sudden is the intent). Fill `MOTION.md`'s table for the Lintel (or put it in your report).

## CM2 (Creature motion, fix 2, small): Fix the Lintel's hit test: the strike never lands in r11

**Why.** 0 catches in 5 strikes with Floats directly under the leaf (official wade and strike-eat-lift sheets, 3 of mine). The round has no pin-and-eat capture, and it explains part of the Lintel starvation in the soak.

**Where.** /home/user/Prototype-Playground/src/prototypes/ebblight/species/lintel.ts strikeTick. At t === DROP_T (6) the sink is 14.8 of 20 px (SINK_T 9) and the hips are one tick stale (placeBody runs after strikeTick), so teeth = 136.7 and 'py > teeth + 2' rejects a Float on the line at y 140 by 1.3 px (pad y 164, 25 px pool). Test against the full reach (standing soffit + SINK + LEAF0 + LEAF1 = +66), or test at t === SINK_T. Then re-capture a real pin, 2 s eat and lift.

## CM4 (Creature motion, fix 4, medium): Make the strike tell readable: body and water, not only 5 pixels

**Why.** Check 5: at most 14 pixels change during the 22-tick wind-up, then 2,700 move. On a phone the pits are sub-millimetre.

**Where.** species/lintel.ts draw and animate, LINTEL.TELL_T. Keep the pits. Add: a ring at each stilt on tick 0 and on the second flash (w.ringAt is already used); the beam rises 2 px with knees straightening over the first 10 ticks, so the gate lifts before it falls; the leaf jolts 1 px on each flash (rig jolt exists); draw hot pits 2 px tall during flashes. Lengthening flashes to 6 on, 6 off (TELL_T 30) needs the lead, because CREATURES 0.6 fixes 6 + 2 x 4 ticks.

## CM6 (Creature motion, fix 6, small): Lintel: rim the stilts and make the toothed edge rigid

**Why.** In unlit rooms half the frame vanishes (r31 sheet frames 0-23), and the tines scale with the drop so the plate's edge changes shape as it falls, which is per-tooth motion under R11.

**Where.** species/lintel.ts draw. Rim: the K3 broken rim is applied to top edges only; add a side rim on the knee bosses and about 1 px in 3 down the shaft-facing side of each stilt. Leaf: replace 'ln = length * (0.82 + 0.18 sin) * (0.86 + 0.28 hash)' with length plus a fixed per-tine offset in px, so the hem and tips translate as one piece; furled, let teeth stand no more than 3 px below the hem so it reads as a plate with teeth, not a comb.

## EB1 (Ecosystem behaviour, fix 1, large): Give the Lintel a tide: a route, a roost, one per lair, and a knock that walks it

**Why.** R6's centrepiece (the procession) and CREATURES.md moment 3 cannot happen. All three Lintels are stocked on one node of r11 with the same seed, stand on one pixel at low, flood, high and ebb, hold 'roost' without moving for 80 s after the knock, then stand in 110 px of water through high slack. nav gives a WADER no route between any two lairs at any tide step, r30 has no Lintel home, and r11 has no legal wader ground at high tide. Nine starve in 20 tides. Target: at the knock every Lintel is walking within 2 s and is out of its pool before the line there has risen 10 px; at high slack all are in r30; within 20 s of the ebb they have left it.

**Where.** src/prototypes/ebblight/eco/nav.ts (WADER edges r11 -> r21 -> r31 -> r30 by the spillway stair, legal ground at each tide step); world/rooms r30 (a Lintel home mark at the drum frames), r01 and r21 (lairs, CREATURES.md 4.1: one per middle-row room), r11, r21, r31 (stair and landings a wader may stand on); eco/director.ts release() lines 173-196 (one per lair, seed mixed with the count so no twins, lairs spread before prey is weighed); species/lintel.ts roostNode() 386-399, abstractStep() 963-967, and the missing Lintel-Lintel spacing (table U5).

## EB3 (Ecosystem behaviour, fix 3, small): The Lintel's leaf stops 1.3 px short of the line in its own pool, and it slams every 3 s

**Why.** At low slack in r11's east pool (24 px of water, inside the 15-45 px hunting band) two Lintels began 62 strikes in 95 s on a raft under their span and caught nothing (60 and 0 on a second run). The hit test runs at drop tick 6, reads the hips before that tick's sink and has only 14.8 of the 20 px sink, so its band ends at y 138.7 while the Floats' centres are on the line at y 140.0; the design reach is 66 px under the standing soffit (y 145). So the top link of the food chain fails in view exactly where a player first meets it, and the gate reads as a jackhammer, not as 'commit and hold'. Target: a strike on prey under the span in 15-45 px of water lands; after a miss, no new strike on the same prey for at least 8 s.

**Where.** species/lintel.ts strikeTick() lines 468-481 (test when the sink is complete, or against soffit + LINTEL.REACH) and the scores at line 303 (a miss drains awareness or sets a cool-off); constants DROP_T, SINK_T, RECOVER_S, MISS_HOLD at lines 64-72. Check with the sim's own stock (Lintel at r11 node 128, line at y 140), not a spawn at tile 55,30.

## EB7 (Ecosystem behaviour, fix 7, small): Hearing drops five sounds in six; two 'senses' are plain distance

**Why.** A Lintel hears only sounds emitted on its own sense tick: a single 0.6 splash at 30 px is ignored, the same splash sent on six ticks running is heard and answered correctly. The player's one splash will turn a Lintel one time in six, so 'on a splash it freezes mid-step' is luck. The Float's shadow startle has no light in it (it fires in total darkness), and the Stud's fear of what the table lists is a 30 px radius through walls, which will make round 2's Turnkey impossible to read as shade or vibration.

**Where.** kit/senses.ts hear() about line 85 (keep the loudest sound since the creature's last sense, or run hearing from update()); species/lintel.ts sense() 270-275; species/float.ts sense() 153-172 (gate on a drop of light.line at its column or on the body standing between it and a light); species/stud.ts 252-259 (route through shade and vibration). Then draw each in the sense overlay.

## AD7 (Art direction, fix 7, large): Draw the stand-in machines and redraw four that are off-model

**Why.** Six rooms show a riveted rectangle (r01, r10, r22, r31, r32) or a second flywheel (r30) where the bible wants one memorable machine. r02's disc has a bar across its full diameter and a hub, which reads as a wheel; ref-6 locks a plain plate with rim, seat ring, stiffening ring and boss. The den valve is a dithered smear in the lamp (r00 x 55-75, y 65-115; D2 x 113-125) where ref-4 has a clean black stack, a K3-on-K2 yoke and wheel, and a 3 px cast shadow. The volute is outline and seams only. The Lintel's leaf has no web, so its teeth read as strands (R11).

**Where.** bake/machines/: six new painters; valve-disc.ts, gate-valve.ts, volute.ts, sluice-gate.ts (guides, rack, lip; the leaf alone is 100 x 57 px against ref-1's 100 x 135 gate). species/lintel.ts: fill between the teeth at 0.35 down to a hem and keep the top third solid.

## What works and must not be broken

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

