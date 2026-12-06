# Round 2 brief: Lane Y, task 1: the player rig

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

**What it means for the player's rig.** Every one of the twelve applies. Squash and stretch on take-off and landing with area kept within 15 %; anticipation and settle as poses over unchanged physics (R14's second house rule: the player's hands come first); follow-through in the tail, gill plumes and sac (2 to 6 ticks late, 1 px past rest); eased spine; feet and tail tip on arcs; secondary action (sac breath, plume flick); no twins in the legs; exaggeration that reads at 1x in greyscale; three words for its appeal. Design each action as named key poses with tick counts and let the rig simulate between them. Fill `MOTION.md`'s table for the player (or, if the file is not there, put the same table in your report): each principle, what you built, the numbers, and the sheet that shows it.

## CM1 (Creature motion, fix 1, large): Build the player's spine rig; the player is a rigid stamp

**Why.** The animal on screen all the time has no late parts and no weight: 3 silhouettes in 188 ticks, one stamp for a whole jump, a sliding stamp for swimming. Fails check 4 and drags 2 and 3.

**Where.** /home/user/Prototype-Playground/src/prototypes/ebblight/player/rig.ts (createRig draw blits PLAYER_STAND/REST/CURL) and player/player.ts (BodyPose); use kit/chain.ts, kit/spring.ts, kit/ik.ts, kit/raster.ts. Build CREATURES 3.1: 8-point chain at 2.5 px, 35 degree clamp, thickness 6,6,6,5,4,3,2,1; last 3 tail points a rope that drags and floats up under water; two 3-point gill ropes; stubs planted in world space for 2-4 ticks, diagonal pairs. Jump: head leads, tail arrives 2-3 ticks late, 1 px squash for 4 ticks on landing. Swim: stroke then glide. Keep the sac under the chin in every pose (R11). Draw the player in front of rungs while climbing.

## CM3 (Creature motion, fix 3, small): Give the Stud and the player life at rest

**Why.** Check 6: 5 of 9 Studs and the player change 0 pixels in 10 s. A lit, open, motionless Stud is a lamp, not an animal.

**Where.** species/stud.ts animate (StudRig slot, slotV already exist): sitting or grazing, narrow the slot 2 to 1 px for 3 ticks every 2-4 s, seeded per individual; while grazing slide the E4 core 1 px along the slot about every 1.5 s. player/rig.ts animate: breathe the sac through the existing follower (target glow +-0.03 on a 2.5 s period), 1 px gill drift every 1.5-2.5 s, an eye blink every 4-7 s. Respect reducedMotion.

## CM7 (Creature motion, fix 7, medium): Remove the pop-in, the step-corner clip and the rim flicker

**Why.** Check 7 needs zero pops and zero limbs through solids.

**Where.** eco/population.ts: counts arriving in the visible room must walk in through an exit or wait until the room is off screen (README issue 6). kit/gait.ts stepFeet and lintel.ts planStep: when stepping up, finish the rise before the pad passes the riser (r31 at x 110, y 140); keep knees out of walls (x 220). gfx dyn RIM_DARK used by player/rig.ts: decide B3 or B1 per sprite row or with a 2-pixel neighbourhood, not per pixel.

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

