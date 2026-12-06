# Round 2 brief: Lane E, task 2: kit and sim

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

**What it means for the kit.** You own `kit/**`, which now includes `kit/motion.ts` if it exists when you start: review it against R14, keep its API, and fix what is wrong. In `kit/gait.ts` a swinging foot must travel on an arc (2 px lift or more mid-swing, R14.7) and ease out of and into its plants (R14.6); the `FOLLOW.WIND` preset in `kit/motion.ts` gives 0 px of wind-up: remove it (and any use of it) or correct it, and keep `nextAt` capped as `MOTION.md` section 6 now says; check that `kit/spring.ts`'s follower presets give the anticipation and overshoot R14 asks for, and that nothing in the kit forces two limbs into mirror-image poses on the same tick (R14.11).

## EB7 (Ecosystem behaviour, fix 7, small): Hearing drops five sounds in six; two 'senses' are plain distance

**Why.** A Lintel hears only sounds emitted on its own sense tick: a single 0.6 splash at 30 px is ignored, the same splash sent on six ticks running is heard and answered correctly. The player's one splash will turn a Lintel one time in six, so 'on a splash it freezes mid-step' is luck. The Float's shadow startle has no light in it (it fires in total darkness), and the Stud's fear of what the table lists is a 30 px radius through walls, which will make round 2's Turnkey impossible to read as shade or vibration.

**Where.** kit/senses.ts hear() about line 85 (keep the loudest sound since the creature's last sense, or run hearing from update()); species/lintel.ts sense() 270-275; species/float.ts sense() 153-172 (gate on a drop of light.line at its column or on the body standing between it and a light); species/stud.ts 252-259 (route through shade and vibration). Then draw each in the sense overlay.

## CM7 (Creature motion, fix 7, medium): Remove the pop-in, the step-corner clip and the rim flicker

**Why.** Check 7 needs zero pops and zero limbs through solids.

**Where.** eco/population.ts: counts arriving in the visible room must walk in through an exit or wait until the room is off screen (README issue 6). kit/gait.ts stepFeet and lintel.ts planStep: when stepping up, finish the rise before the pad passes the riser (r31 at x 110, y 140); keep knees out of walls (x 220). gfx dyn RIM_DARK used by player/rig.ts: decide B3 or B1 per sprite row or with a 2-pixel neighbourhood, not per pixel.

## PF7 (Performance, fix 7, medium): Make the death skip coarse, or spread it over the 2 s hold

**Why.** The reviving tick blocks for 213-703 ms on this desktop (647 ms after a death at cycle start), with no feedback; ENGINE 5.3 budgets tens of ms. At 4x on a phone that is a 1-3 s frozen picture.

**Where.** core/sim.ts skipTo() 295-310 runs the full stepWorld (water.step with the visible room's lines, springs and packing) for every one of up to 16,200 ticks. Do the roughly 1,350 coarse passes ENGINE describes with no surface step, or run 135 skipped ticks in each of the 120 hold ticks. Fix 2 removes much of the cost.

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

From the performance critic:

- Steady-state CPU is well inside the desktop budget on average: 0.28-0.34 ms per frame in r11 at four tide states with 17-19 animals (budget 0.55), 0.48-0.52 ms with two Lintels in view, and tick + cosmetic step 0.105 ms with 39 real animals. The off-screen world is cheap: stepAbstract about 10 us per call.
- Static light does not crawl: zero changed static pixels with the sim frozen in six rooms at both tides, byte-identical repeat frames, and browser-to-browser determinism down to PNG bytes (also in r11 over 7,200 ticks).
- Lazy loading is clean: the library index gained 715 bytes and no game code, the 352 KB game chunk loads only on #/ebblight, and the API, HUD and capture code are a separate 21.6 KB chunk loaded only with ?debug=1.
- The frame is lean in GL terms: two texture uploads and four draws per frame, uniform locations cached, scratch buffers made once, the creature store in typed arrays with caps enforced (40 drawn, 12 lamps, 8,000 dynamic pixels).
- Room textures are ready before they are needed: all twelve rooms were baked 0.85 s after boot here, neighbours are held ahead, and cut() itself uploads nothing; the cut frame is small in absolute terms on desktop (1.5-2.5 ms).
- Timing tools exist from the first build (stats, HUD, bench link for phones, tier governor), and the bakers and the whole sim run in Node, which is what made every measurement above possible.

