# Ebblight: motion

The working document for `RULINGS.md` R14 (the twelve principles are the motion standard). R14 wins
wherever this file differs from it; R11, R12 and R13 win over this file too. Sources: R14,
`research/animation-principles.md`, `CREATURES.md`, `CRITICS.md` 2.9, round 1's motion verdict, the
kit (`src/prototypes/ebblight/kit/*.ts`) and the rigs as they stood at the start of round 2.

## 1. How to use this document

1. **Builders.** Before you touch a rig, read section 2 and your animal's part of section 3. Build the
   actions as key poses with the tick counts given, in the order of 2.13. Use `kit/motion.ts` (section 6),
   never a local copy. Fill the "Built" column of your animal's table before you report.
2. **Critics.** Score each row of each table 0 (absent or wrong), 1 (present) or 2 (strong), from the
   capture named in the row only (`CRITICS.md` 2.9). A row passes at 1. Write the score and the
   measured number in the "Score" column of your verdict's copy of the table, not in this file.
3. **The capture tool** (`tools/ecosystem-world/capture.mjs`). Section 3 lists every action that gets a
   principles sheet; section 7 says what a sheet holds. Tick 0 is always the event tick (the press,
   the stimulus, the behaviour's first tick). Write sheets to `principles/<animal>-<action>.*`.
4. Numbers are in pixels at 1x and in ticks (60 a second). A number written "R14" is the lead's; every
   other number is this file's and may be changed only here.

## 2. The twelve principles as house rules

**Units.** A change under 0.5 px rounds away, so every designed offset is 0, or 1 px or more held for
2 ticks or more. Pixel thresholds replace percentages wherever a body is under 10 px: on the player's
6 px depth, R14's "15 % or more" is 1 px (17 %); 2 px is 33 %. Flesh (the player, a Float's dome and
gut, sacs, plumes, membranes) deforms. Iron (plates, combs, bolts, beams, wheels, doors) never changes
shape: its principles are shown at its joints, guides, light and water (R14, first house rule).

1. **Squash and stretch.** On take-off, landing, a dart and a recoil a soft body changes length or
   depth by 1 px or more (R14), for 2 to 6 ticks, about its contact point (the feet stay put), and its
   drawn area stays within 15 % of rest on every tick (R14). Iron's drawn area never changes by a
   pixel (R14); its form of this principle is a joint: a knee folds, a beam sinks on its stilts, a
   slot narrows, a pitch telescopes.
2. **Anticipation.** Every state change starts with a move the other way (R14): 3 ticks or more on a
   small animal, 12 or more on a big one, at most 30 on an attack (R14, R12). On a spacing chart the
   displacement goes negative for at least that many ticks before it goes positive. On the player it
   is a pose on the input tick, never a delay (R14, second house rule). Alarm never shortens an
   attack's anticipation (R14).
3. **Staging.** One idea at a time. A key pose's outline differs from rest by 2 px or more where it is
   not inside another dark mass. During a tell the acting part changes the most pixels: pixels changed
   outside it are under 20 % of those changed inside it, and the tell shows first in light or water
   (R14; art bible section 9). Two animals in one room never start an action on the same tick.
4. **Straight ahead and pose to pose.** Both (R14). Each action is the named key poses of section 3
   with tick counts; springs, chains and two-bone legs fill between them (straight ahead), seeded per
   individual so two cycles never match pixel for pixel. Each key pose is found on its tick within 15 %
   (or 1 tick, whichever is larger) on the contact sheet, and matches `refs/ref-5-creatures`.
5. **Follow-through and overlapping action.** Loose parts start 2 to 6 ticks after the body (R14), pass
   their rest by 1 px or more (R14) and settle within 0.5 px in 10 to 30 ticks. The parts of one body
   stop on 3 or more different ticks. Flesh followers use damping 0.3 to 0.7 (thin 1 px parts 0.3 to
   0.4, bodies 0.45 to 0.7). Iron does not wobble: one 1 px rebound, then rest.
6. **Slow in and slow out.** Flesh eases: on a spacing chart the peak is in the middle third of the
   move and the first and last ticks are each under 40 % of the peak. Driven iron runs at a steady rate
   (middle ticks equal within 10 %), stops in 1 tick, rebounds 1 px and settles in 1 to 3 ticks (R14).
   Falling iron (a door, a tipping wheel) eases in (accelerates) and stops dead. The player's
   translation is physics and is never eased; only its pose layers ease (R14).
7. **Arcs.** Feet, heads, tail tips and thrown bodies travel on arcs (R14): a swinging foot point lifts
   2 px or more mid-swing (R14); a dart, head turn or tail swing leaves its straight chord by 1 px or
   more; a tail tip's path is never the body's path shifted (it differs by 2 px or more somewhere).
   Only hardware on guides moves straight (R14). A spoke turns on a true circle.
8. **Secondary action.** Each main action carries at least one smaller motion (R14): rings, drips, the
   sac's breath, a plume flick. Its changed pixels per tick are fewer than the main action's and its
   brightest pixel is no brighter than the main action's (R14: never brighter or larger).
9. **Timing.** Weight is tick counts (R14). Section 3 gives every action's ticks; measured phases are
   within 15 % (R14) or 1 tick, whichever is larger. Bigger is slower. Alarm shortens holds, never an
   attack's anticipation (R14). Holds are part of timing and are measured like moves.
10. **Exaggeration.** Every pose change that matters is 1 px or more at 1x and reads in greyscale (R14).
    Push poses past physics: the player's landing squash is 2 px (R14). Iron exaggerates effects
    (rings, jolts, light, tell length), never shape.
11. **Solid drawing.** Same volume (the area rule of 1) and the model sheet's silhouette in every pose;
    a loaded foot moves 0 px; the body's mass is over the feet that carry it. No twins (R14): two limbs
    of one body or two neighbours of one species may hold matching poses or gait phases for at most 4
    ticks running. No isolated 1 px islands on turning parts (R14).
12. **Appeal.** Each animal has three words (section 3). A critic who has not read this file writes
    three words per animal from its principles sheets; 2 of 3 must match, or be plain synonyms. Appeal
    comes from behaviour and the hardware rhyme, never a face (R14).

**2.13 Order of building**, checking each before the next: key poses and ticks (4, 9); spacing (6);
contact and weight (11); squash and stretch (1); anticipation and tells (2, 3); arcs (7);
follow-through (5); secondary and life at rest (8); exaggerate whatever missed 1 px (10); appeal (12).
Later layers hide earlier faults: a spring smears a bad key pose into a floaty one.

**2.14 Reduced motion.** With `reducedMotion` on, cosmetic life drops to rest (alive details,
overshoots, follow-through, breath). Tells and anything the player must read stay, unchanged in
ticks. The sim never reads the flag.

## 3. The animals in the game

Each action: key poses with their ticks from tick 0, and pixels. The table after the actions is the
one the builder fills ("Built": what was built, file and line) and the critic scores ("Score").
"Capture" names the principles sheet: `<animal>-<action>` and the chart in it (section 7).

### 3.1 The player

**Appeal: curious, soft, quick.** A small warm animal that looks at everything, leans into what it
does, and is gone the moment you press.

The rig is CREATURES 3.1's: an 8-point follow chain at 2.5 px (thickness 6, 6, 6, 5, 4, 3, 2, 1),
the last 3 points a rope, two 3-point gill ropes, four stub legs by two-bone IK, a sac follower. Rest
drawn area: 65 px (PLAYER_STAND). Physics is never touched (R14): run 56 px/s in 6 ticks, stop in 5,
jump take-off 121 px/s, apex 14.08 px on tick 14, back on flat ground on tick 27, coyote and buffer 6
ticks. Every pose below is drawn over that physics, starting on the input tick. "Front" = spine
points 0 to 3. A "squash of n px" thins the front by n px and lengthens the front segments so the
area rule holds (`squashPx`, section 6); it is taken about the feet, which do not move.

| Action | Key poses (tick: pose) |
| --- | --- |
| **idle** | Breath: sac 1 px larger t0-90 (smooth), back t90-180; period 180 ticks, seeded start. Plume flick: one gill tip up 1 px for 4 ticks, back over 6, every 120 to 240 ticks (seeded). Blink: eye pixel to body tone for 4 ticks every 240 to 420. After 300 ticks still: snout turns 1 px toward the last sound or nearest change of light over 12 ticks (t300-312), then the tail tip curls up 2 px toward the body over 30 ticks (t314-344, smooth). No two alive details start on the same tick. |
| **run-start** | t0 anticipation (the input tick): hip point 1 px back against the run, head 1 px down, held t0-2; physics already moving. t0-6 action: front segments +0.25 px each (length +1 px). t6 overshoot: head 1 px ahead of its run offset. t6-14 settle into the run cycle. Tail tip trails: starts t3, 2 px behind its rest line at t8, settles t20. |
| **run** (cycle) | 8 ticks a stride, 7.5 px. Each half (pair A then pair B): contact t0 (fore foot plants; hind foot of the same pair plants t1), down t1 (spine points 2-4 1 px lower), passing t2 (other pair's foot point at peak, 2 px up), up t3 (spine back to rest). Head steady (0 px bob). Tail tip swings 1 px either side on the 8-tick cycle, 2 ticks behind the spine. |
| **run-stop** | t0-5 action (physics stops): spine points 2-4 1 px lower and front +1 px longer (1 px squash into the stop). t5 overshoot: head 1 px past its rest offset; tail tip swings 2 px forward and up. t5-20 settle: head at rest t8, gills t14, tail t20. |
| **turn** | Head chunk crosses 9 px in 9 ticks (physics). t0-2 anticipation: snout dips 1 px. t0-9 action: snout on an arc 1 px above the chord at t4-5. Spine follows joint by joint; the tail tip passes the old side 3 ticks late (t12), swings 1 px past, rests by t24. |
| **jump** (and land) | Buffered crouch: if the press came in the air within 6 ticks of landing, the landing squash below is held until take-off (at most 6 ticks). t0 (press) to t5 stretch: front 1 px thinner (6 to 5) and front segments +0.5 px (length +2 px), snout up 1 px. t5-10 back to rest (smooth). Tail tip lowest (2 px under the body line) at t3, level t8. t12-16 apex: rest pose, tail tip floats 1 px up. Falling faster than 90 px/s (t24-27): stretch 1 px (thickness 5). Landing tick L0 (t27 on flat): squash 2 px (front 6 to 4, segments +1 px, length +4 px) L0-L1, 1 px L2-L3, rest L4-L6; tail tip slaps 1 px down L1, rebounds 1 px up L4, rests L10. A fall under 6 px: 1 px squash for 4 ticks. |
| **sneak** (cycle) | 20 px/s, low pose (5 px deep). 16 ticks a stride. Contact t0, down t2 (no body bob: the sneak is flat and silent), passing t4 (foot point 2 px up), up t6; second pair t8-15. Head low and steady; the tail rope drags on the floor. |
| **climb** (cycle) | 18 px/s up, head up, belly to the wall, drawn in front of rungs. 12 ticks a stride: contact t0, down t1 (body 1 px toward the wall), passing t3 (foot point 2 px off the wall), up t5; second pair t6-11. Tail hangs on its rope and swings 1 px a stride, 3 ticks late. |
| **swim** (cycle) | 32 px/s under water (26 at the surface). 36 ticks (42 at the surface). Stroke t0-8: tail tip sweeps an arc 3 px down then back up, front +1 px longer. Glide t8-36: rest pose, tail trailing straight, gills swept back 1 px. |
| **swim-burst** | 60 px/s for 15 ticks (physics). t0-15 stretch: length +2 px, depth 6 to 5. t15-27 settle (smooth). Gills flat t0-15, flick 1 px past rest t18-22. A ring where it breaks the line. |
| **eat-bite** | Growth, 30-tick hold. t0-3 anticipation: head back 1 px. t3-6 action: snout forward 2 px. t6-8 overshoot: hold (the 2 px nick appears t6). t8-14 settle to rest. Gills flick 1 px at t7. |
| **eat-pry** | Stud, 72 ticks: three tugs of 24. Each: t0-8 head back 2 px (pull, ease in), t8-11 snaps forward 1 px, t11-24 hold. The Stud's clamp is its secondary. |
| **glow** | Brighten: the sac follower (f 2 Hz, z 0.6, r 1.2) swells 1 px past its target size, then settles (about 20 ticks). Flash (18 ticks): sac at full plus its overshoot t0-4, plumes flick 1 px at t1. Dim: no overshoot (z 0.6, r 0). |
| **rest-curl** | Lie (from hold Down tick 15): t0-12 body 1 px lower (smooth), legs fold. Curl (tick 60): t0-20 curl, head first (stops t12), body (t16), tail wraps last (t20). Uncurl on any input: control is immediate; the pose unwinds in 6 ticks while the body already moves. |

| # | Principle | What the rig does | Number that proves it | Capture | Built | Score |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Squash and stretch | Take-off stretch, landing squash, burst stretch, run-stop squash, all about the feet | Depth changes 1 px or more on t0 of jump and on L0; 2 px on L0-L1; area 56-74 px (65 ± 15 %) every tick; feet 0 px moved by a squash | player-jump volume chart; player-swim-burst volume chart | | |
| 2 | Anticipation | Poses on the input tick only: run push-off, buffered crouch, turn dip, bite and pry pull-back | 0 ticks of input delay (body position trace identical to physics with the rig off); hip displacement negative t0-2 on run-start; head negative t0-3 on bite | player-run-start spacing chart (hip, head); player-eat-bite spacing chart | | |
| 3 | Staging | The sac is the only light; key poses change the outline; nothing is drawn over the body; one alive detail at a time | Each key pose's outline differs from rest by 2 px or more; 0 px of prop drawn over the body (climb); 0 ticks with two alive details starting | greyscale key poses of every action; player-climb onion skin; player-idle timing table | | |
| 4 | Straight ahead and pose to pose | Key poses above, chain, ropes and springs between, seeded idle | Every key pose found on its tick (15 % or 1 tick); two 180-tick idle windows differ by 1 px or more | contact sheets; timing tables of every action | | |
| 5 | Follow-through and overlap | Tail rope, gill ropes, sac follower | Tail tip starts 2-6 ticks after the body, passes rest by 1 px or more, settles in 10-30; after run-stop head, spine, gills and tail stop on 4 different ticks (t5, t8, t14, t20 ± 15 %) | player-run-stop spacing chart (body, gill tip, tail tip) | | |
| 6 | Slow in and slow out | Pose layers eased (stretch, squash release, curl, tail curl); translation left to physics | Eased pose moves of 3 px or more: first and last tick each under 40 % of peak spacing; physics trace unchanged | player-rest-curl spacing chart; player-idle spacing chart (tail curl) | | |
| 7 | Arcs | Foot points swing on arcs; snout arcs on a turn; tail tip on its own path | Foot point lifts 2 px mid-swing (at most 1 px of daylight drawn, CREATURES 3.1); snout 1 px off its chord in the turn; tail tip path differs from body path by 2 px or more in the jump; stroke arc 3 px | player-run onion skin (foot); player-turn and player-jump onion skins (tail tip) | | |
| 8 | Secondary action | Sac breath, plume flick, rings where it breaks the line, gill flick after a bite | Every action has one or more; its changed pixels per tick under the main action's; sac brightness never raised by a secondary | onion skins of idle, swim, eat-bite; volume chart's changed-pixel count | | |
| 9 | Timing | The tick counts above over unchanged physics | Apex 14.08 px on t14, land t27, 56 px/s by t6; every pose phase within 15 % or 1 tick | timing tables of jump, run-start, run-stop, eat | | |
| 10 | Exaggeration | 2 px landing squash, +2 px take-off, 2 px tail swing past rest on a stop | Each listed change is 1 px or more at 1x in greyscale; the landing squash 2 px | greyscale key poses of jump and run-stop | | |
| 11 | Solid drawing | Area kept; sac under the chin in every pose (R11); planted feet hold; pairs offset 1 tick; rim decided on a 2 px neighbourhood | Area as row 1; loaded foot 0 px slide; leg twin runs never over 4 ticks; 0 isolated 1 px islands on tail and gills; 0 rim pixels flipping on a still body | volume charts; twin log; onion skins of run and turn | | |
| 12 | Appeal | Curious (idle looks), soft (squash, sac), quick (no delay) | A blind critic's 3 words match 2 of "curious, soft, quick" | all player sheets | | |

### 3.2 The Float

**Appeal: skittish, buoyant, sociable.** A ball float that cannot keep still, darts at shadows, and
always drifts back to the others.

Rig: CREATURES 2.1 and `float.ts`. The dome and gut are flesh; the keel and outriggers are thin
parts on springs. Dome above the line at rest: 7 x 5, 27 px (HULL rows 0-4). Two extra stamps keep
the area (window `o` may move by 1 px; counts include it):

```
stretch, 8 x 4, 26 px (-4 %)    squash, 6 x 6, 28 px (+4 %)
  ..rrrr..                        ..rr..
  .roooor.                        .rrrr.
  ##ooo###                        .roor.
  ########                        #ooo##
                                  ######
                                  ######
```

| Action | Key poses (tick: pose) |
| --- | --- |
| **dart** | One `move` (section 6): ant 3, act 6, over 2, settle 6 ticks; 6 px; antAmt 1 px, overAmt 1 px; act eased smooth. t0-3 anticipation: hull 1 px back and 1 px down into the line, gut core 1 px back. t3-9 action: -1 to +7 px; spacing 0.6, 1.5, 1.9, 1.9, 1.5, 0.6 px (peak 116 px/s); stretch stamp while spacing is 1.5 px or more (t5-8). t9-11 overshoot: +7 px, squash stamp. t11-17 settle to +6 px, rest stamp. Keel swings opposite (f 1.5, z 0.3): starts t5, past rest 1 px, rests about t35. Gut core slops 1 px behind from t4, back t12. Trailing pad steps when 4 px from home (about t6), leading pad 3 ticks after it lands. Hold before the next dart: 30 to 90 ticks, seeded. |
| **pad-step** (cycle) | 6 ticks a step on the `swing` arc. Lift-off t0, up t3 (pad 2 px above the line), contact t6 (T2 ring), down t6-9 (that side of the dome 1 px lower: a tilt). Pads alternate; never both in the air. |
| **startle** | t0: gut shuts (light first). Three darts, each ant 3, act 6, over 2, settle 4 (15 ticks, 0.25 s apart, as CREATURES 2.1); outriggers fold 1 px toward the hull through the flight. Gut stays shut 120 ticks. |
| **sink** | t0-4 anticipation: hull 1 px up. t4-16 action: hull 2 px down (ease in: it floods), gut shut t4; outriggers fold, starting t7 (3 ticks after the hull), folded t15. t16-26 settle: one 1 px bob up and back. Rides 2 px low until fear < 0.2; rising out reverses it in 20 ticks. |
| **knock-wave** | Along the raft, in order of position: each gut goes E3 to K1 over 6 ticks, 18 ticks after its neighbour (R13: about 0.3 s); each hull dips 1 px for 6 ticks on its own dark tick. Then each drifts toward the deepest water at its own seeded hold. |
| **graze** | Every 180 ticks while grazing: t0-3 hull leans 1 px away from the tip, t3-7 dome tilts 1 px toward it, t8 gut brightens (the bite) for the 180-tick bright spell, t8-16 settle. |
| **doze** | Gut E3 to E2 over 60 ticks; bob follower unchanged; one pad re-plants every 240 to 480 ticks (seeded), with its ring. |

| # | Principle | What the rig does | Number that proves it | Capture | Built | Score |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Squash and stretch | Stretch stamp in the dart, squash stamp at its stop | Width changes 1 px at t5 and at t9; dome area 26-28 px, within 15 % of 27 every tick | float-dart volume chart | | |
| 2 | Anticipation | Back-and-down dip before each dart; rise before a sink | Displacement negative for 3 ticks (t0-3) before positive; 1 px | float-dart and float-sink spacing charts (hull) | | |
| 3 | Staging | The gut light acts first (shut on startle, dark wave on the knock); one Float starts a dart per tick in a raft | Gut changes on t0, body moves t0 or later; no two Floats of a raft start a dart on the same tick | float-startle onion skin; float-knock-wave timing table | | |
| 4 | Straight ahead and pose to pose | Dart keys by `move`; keel, lean, bob, pads by springs and gait | Each key on its tick (15 % or 1 tick); two darts of one Float differ by 1 px somewhere (seeded hold and line) | float-dart contact sheet and timing table | | |
| 5 | Follow-through and overlap | Keel pendulum, gut slop, pads stepping after the hull | Keel starts 2-6 ticks after the hull, passes rest by 1 px; hull, pads and keel stop on 3 or more different ticks | float-dart spacing chart (hull, keel tip, each pad) | | |
| 6 | Slow in and slow out | Smooth action in the dart and sink | First and last action ticks under 40 % of peak (0.6 of 1.9 px = 32 %); peak on t6-7 | float-dart spacing chart | | |
| 7 | Arcs | Pads step on an arc; the dart bobs | Pad lifts 2 px mid-step; hull leaves the straight line by 1 px in the dart (the dip and the line's bob) | float-pad-step onion skin; float-dart onion skin | | |
| 8 | Secondary action | T2 rings at every pad plant; hull dip with the dark wave | 1 ring per plant; ring pixels per tick under the dart's | float-dart and float-knock-wave onion skins | | |
| 9 | Timing | Dart 17 ticks, holds 30-90, flee 15 a dart, wave 18 apart | Each within 15 % or 1 tick | float-dart, float-startle, float-knock-wave timing tables | | |
| 10 | Exaggeration | 1 px dip, 1 px overshoot, whole-pixel stamps | Every listed change 1 px or more at 1x in greyscale | greyscale key poses of the dart | | |
| 11 | Solid drawing | Area kept; pads never in solids; neighbours never in step | Pads 0 px inside solid tiles; two Floats' dart start ticks match for at most 4 ticks running; pads 0 px sliding while planted | float-dart volume chart; float raft twin log | | |
| 12 | Appeal | Skittish (darts), buoyant (bob, overshoot), sociable (drifts back to the raft) | A blind critic's 3 words match 2 of "skittish, buoyant, sociable" | all Float sheets | | |

### 3.3 The Stud

**Appeal: wary, slow, stubborn.** A bolt head that creeps a pixel at a time, shuts at any shadow, and
will not be moved.

Rig: CREATURES 2.2 and `stud.ts`. The Stud is a bolt: iron (R14, first house rule). Its shell never
changes shape; its joint is the slot (spring 0 to 2 px, f 6 Hz, z 0.8). It moves in whole pixels.

| Action | Key poses (tick: pose) |
| --- | --- |
| **hop** (creep) | Period: personal 18 to 22 ticks (`personal(seed, k, 20, 0.1)`). t-3 to t0 anticipation: slot 2 to 1 px. t0 action: the boss moves 1 px (one tick: iron). t1 jolt: the K3 rim pixel on the leading edge drops out for 1 tick. t1-5 settle: slot 1 to 2 px. Side view: SIDE_A and SIDE_B alternate on the hop tick; the leg that steps shows 1 px of daylight for 2 ticks. |
| **graze** | Slot 2 to 1 px for 3 ticks every 120 to 240 ticks (seeded); E4 core slides 1 px along the slot every 80 to 100 ticks (seeded). |
| **clamp** | t0 (stimulus) to t3 anticipation: core moves 1 px toward the stimulus (it looks). t3-5 action: slot 2 to 1 to 0. t5-7 overshoot: a 1 px dark slit (K0) where the slot was. t7 settle: flush, one more bolt. Hold 120 to 600 ticks. Unclamp: slot 0 to 1 px, held 12 ticks (a peek), then 2. In a wave along a wall, each Stud clamps 2 ticks or more after the one before it. |
| **standoff** | Both clamp (as above, the second 4 ticks after the first); hold 60 ticks; each hops 2 hops away on its own period. |
| **fall** | Knocked off: falls on a parabola (gravity 520 px/s²), lands with a 1 px bounce (2 ticks), lies in side pose 60 ticks, rights itself in 1 tick and creeps. |

| # | Principle | What the rig does | Number that proves it | Capture | Built | Score |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Squash and stretch | Shape: does not apply (a bolt is iron, R14 house rule 1). Joint form, scored: the slot narrows before a hop and shuts on a clamp | Shell area constant to the pixel; slot changes 1 px on every hop and 2 px on a clamp | stud-hop and stud-clamp volume charts (shell and slot apart) | | |
| 2 | Anticipation | Slot narrows 3 ticks before each hop; core looks 3 ticks before a clamp | Slot at 1 px for t-3 to t0 of every hop; core offset t0-3 before the slot shuts | stud-hop timing table; stud-clamp spacing chart (core) | | |
| 3 | Staging | The slot is the acting part; a clamp wave runs in order along the wall | During a clamp, changed pixels outside the slot under 20 % of those in it; wave members 2 ticks or more apart | stud-clamp onion skin; stud-clamp-wave timing table | | |
| 4 | Straight ahead and pose to pose | Key poses above; slot spring between; seeded periods | Keys on their ticks (15 % or 1 tick); two Studs' 600-tick traces differ | stud-hop and stud-clamp contact sheets | | |
| 5 | Follow-through and overlap | The slot reopens after the boss has moved; the core lags the slot | Slot reopens t1-5 after the t0 move; core and slot stop on different ticks | stud-hop spacing chart (boss, slot width, core) | | |
| 6 | Slow in and slow out | Iron: the 1 px hop is one tick, a jolt and a settle; the slot (its joint) eases by spring | Hop: 1 px in 1 tick, then 0; slot reopening has no tick over 60 % of its change | stud-hop spacing chart | | |
| 7 | Arcs | Body path: does not apply (iron that hops a pixel, R14 house rule 1). Scored: a fall is thrown and travels on a parabola | Fall path leaves its chord by 2 px or more; matches gravity within 15 % | stud-fall onion skin | | |
| 8 | Secondary action | Core slide while grazing; rim jolt on each hop | One per action; never brighter than the open slot | stud-graze and stud-hop onion skins | | |
| 9 | Timing | Hop every 18-22 ticks; clamp 7 ticks; holds 120-600 | Each within 15 % or 1 tick; a creep averages 3 px/s (CREATURES 2.2) within 15 % | stud-hop, stud-clamp timing tables | | |
| 10 | Exaggeration | Whole-pixel slot steps; 12-tick peek | Every change 1 px or more at 1x in greyscale | greyscale key poses of hop and clamp | | |
| 11 | Solid drawing | Never 4-adjacent to another (R12); neighbours' hop ticks never in step | Two Studs within 40 px never hop on the same tick twice in a row; 0 open slots 4-adjacent (R12) | stud twin log; stud-graze onion skin | | |
| 12 | Appeal | Wary (clamps), slow (pixel hops), stubborn (holds, peeks, carries on) | A blind critic's 3 words match 2 of "wary, slow, stubborn" | all Stud sheets | | |

### 3.4 The Lintel

**Appeal: patient, heavy, sudden.** A sluice gate that walks one stilt at a time, stands for a long
time, and drops before you can count.

Rig: CREATURES 2.4 and `lintel.ts`. Iron throughout: the beam, the stilts, the comb (R11, R12: one
rigid plate of fixed size). Its principles live at its knees, in the beam's sink and tilt, on the
comb's guides and in the water. Keep the walk round 1's critic praised: pads fixed to the pixel, the
stilt landing after the beam stops, the 1 px settle.

| Action | Key poses (tick: pose) |
| --- | --- |
| **step** (cycle, 60 ticks, 12 px: 12 px/s, R12) | t0-24 the beam is carried 12 px (smooth); passing t12 (the beam over the midpoint of its pads). t3-30 the trailing stilt swings on an arc; up t16 (pad 3 px up, plus half any step height). Contact t30 (pad plants, 6 ticks after the beam stopped). Down t30-42: the beam settles 1 px onto the planted leg; the comb jolts 1 px down its guides and back (t30-36); a ring where a pad breaks the line. Hold t42-48. Anticipation t48-60: the beam shifts 1 px back (against the next carry) and dips 1 px over the leg that will carry it. Stalking: carry 6 px, hold 48, same anticipation (period 78 ticks). |
| **tell-strike** | Tell, 28 ticks (R12 allows up to 30). t0: a ring at each stilt; pits brighten C1 to C2 over 6 ticks; the beam starts to rise 2 px, knees straightening (left hip leads the right by 1 tick), risen by t10 and held. t6-11 flash 1 (pits 2 px tall). t12-17 dark. t18-23 flash 2, rings at each stilt again on t18. t24-27 hold: pits steady C2, plate hem shadow darkens the line under it from t6, nothing else moves. Drop: t28-34 the comb slides 46 px down its guides at a steady 7.7 px/tick; t34 it stops dead, t34-35 1 px past, t36 back (the jolt). The beam sinks 22 px (from +2) on its knees t28-37 (smooth); one knee out to 9 px at t37, the other to 8 px at t39. The hit test runs on t34 against the full reach. Pin and eat: t34-154 (2 s), comb and beam still; only the catch's light goes out. |
| **lift** (after eat or a 12-tick miss hold) | Anticipation 12 ticks: the beam dips 1 px more, knees out 1 px. Action 30 ticks: the comb rises at a steady 1.5 px/tick; the beam rises 20 px on its knees (smooth). Stop: comb 1 px past up, back next tick. Drips: 2 to 4 single pixels fall from tine tips over 10 to 20 ticks after the stop, each ringing the line. Recover 90 ticks. |
| **freeze** | On a splash within 100 px: all motion stops on the sound's tick, a swinging pad held where it is, for 30 ticks; then the next foot plants toward the sound; the whole frame turns, never the comb alone (R11). |
| **duck** | Anticipation 12 ticks: hips rise 1 px. Action 30 ticks: hips 86 to 70 px (smooth), knees out, the leading knee 2 ticks before the other. Rising back is the same, reversed. |
| **frame** (idle) | Weight shift: every 180 to 300 ticks (seeded) the beam moves 1 px over one stilt over 20 ticks; that knee straightens 1 px, the other bends 1 px. Rings at the stilts every 120 to 240 ticks in water. One pit per Float in view brightens, then dims (counting). |

| # | Principle | What the rig does | Number that proves it | Capture | Built | Score |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Squash and stretch | Shape: does not apply (iron, R14 house rule 1; the comb is of fixed size, R12). Joint form, scored: the beam sinks on its knees on landing, tell, strike and duck | Beam, stilt and comb area constant to the pixel every tick; beam 1 px settle on every landing; 22 px sink in the strike | lintel-step and lintel-tell-strike volume charts | | |
| 2 | Anticipation | Weight shift before each carry; the tell before the drop; a dip before the lift and a rise before a duck | Beam negative for 12 ticks before each carry; tell 28 ticks (12 to 30); lift and duck 12 | lintel-step and lintel-tell-strike spacing charts (beam) | | |
| 3 | Staging | The tell shows in water and light first (rings, pits, hem shadow), then the beam rises; nothing else moves | During t0-27, changed pixels outside pits, rings, hem shadow and the beam's 2 px rise under 20 % of those inside; rings on t0 and t18 | lintel-tell-strike onion skin and changed-pixel count | | |
| 4 | Straight ahead and pose to pose | Keys above; IK legs and gait between; seeded idle | Keys on their ticks; two steps on uneven ground differ | lintel-step contact sheet and timing table | | |
| 5 | Follow-through and overlap | The swinging stilt lands after the beam stops; the comb runs 1 px past and back; knees stop after the beam | Pad lands 3-6 ticks after the beam (t30 vs t24); comb 1 px past on t34 and on the lift stop; beam, knee 1, knee 2 stop on t37, t37, t39 | lintel-step and lintel-tell-strike spacing charts (beam, pads, comb, knees) | | |
| 6 | Slow in and slow out | The beam (on knees) eases; the comb (driven iron) runs steady and stops with a jolt | Beam carry: first and last tick under 40 % of peak; comb drop: middle ticks equal within 10 %, 0 within 1 tick of the stop, 1 px rebound | lintel-step and lintel-tell-strike spacing charts | | |
| 7 | Arcs | The swinging pad on an arc; the comb straight on its guides | Pad lifts 3 px mid-swing (2 or more, R14); comb's path straight to the pixel | lintel-step onion skin (pads); lintel-tell-strike onion skin (comb) | | |
| 8 | Secondary action | Rings at the pads, drips after the lift, hem shadow on the line | One per action; each smaller and dimmer than the main action | lintel-step, lintel-lift onion skins | | |
| 9 | Timing | Step 60 ticks, hold 18 + 12, tell 28, drop 6, eat 120, lift 12 + 30, recover 90 | Each within 15 % or 1 tick; walk 12 px/s (R12); no strike within 8 s of the last (R13) | lintel-step, lintel-tell-strike, lintel-lift timing tables | | |
| 10 | Exaggeration | A tell longer than a real animal's; rings, rise and hem shadow; 1 px jolts | Tell 28 ticks; rise 2 px; every change 1 px or more in greyscale | greyscale key poses of the tell | | |
| 11 | Solid drawing | Beam level only over two planted stilts; loaded leg straighter than the other; knees never mirrored | Planted pads 0 px slide; stilt knee offsets equal (mirrored) for at most 4 ticks running; no knee or pad inside a solid | lintel-step twin log; lintel-step onion skin | | |
| 12 | Appeal | Patient (holds), heavy (sink, settle), sudden (the drop) | A blind critic's 3 words match 2 of "patient, heavy, sudden" | all Lintel sheets | | |

## 4. Moving hardware

House rules for every machine part: its shape never changes (R14, rule 1; squash and stretch does not
apply to the parts, only to their joints and linkages). It runs straight on its guides or round on
its axle. Driven parts run at a steady rate (or at the rate their crank gives them) and stop with a 1
px rebound settled in 1 to 3 ticks. Falling parts ease in and stop dead. Every part that can shut on
the player shows an anticipation 30 ticks or more before it shuts, in water, light or specks. Every
action has a secondary in the world (specks, drips, rings, motes). Twins do not apply: cast spokes
and paired guides are identical by design. Arcs apply only to wheels (true circles) and hinged parts
(their free edge on a circle about the hinge).

| Part | Anticipation | Action | Stop and settle | Secondary | Capture |
| --- | --- | --- | --- | --- | --- |
| **Lintel comb** (on its guides, 3.4) | The tell (28 ticks) | 46 px down in 6 ticks, steady; up in 30 | Dead stop, 1 px past, back next tick | Drips, rings, hem shadow | lintel-tell-strike |
| **Clack valve** (`clack22`) drops at the knock | t0 (the knock): shudders 1 px up and back twice (t0-12); grit specks (1 px, 2 to 4) fall from its seat t0-40 | t30-40: falls on its hinge, easing in (free edge on an arc) | Slams shut t40; 1 px rebound t41, shut t43 | Specks, a dull ring if water lies below, the sound | clack22-drop |
| **Heart flap** (`flap22`) pushed open from below | While pushed: rises 1 px and falls back twice (t0-24, the strain) | t24-42: swings open, easing out (counterweight); free edge on an arc | 1 px rebound on its stop; the counterweight lever falls past the guide and jams 4 ticks after the flap stops | Water sheeting off its lip, specks | flap22-open |
| **Crosshead and pump rod** (r21) | The beat's sound | One stroke per beat, y 14 to 26 rows (60 px) and back, from the crank: `y = 30 (1 - cos a)` px with `a` the flywheel's angle; slow at both dead centres by geometry | At the bottom, 1 px down past and back over 3 ticks | Studs riding it clamp on its first tick; motes in the shaft | crosshead-stroke |
| **Flywheel** (r20, one turn per beat) | The beat's sound: backs 2 px at the rim over 4 ticks | One turn in min(beat interval - 12, 96) ticks; angular speed eases in over the first 15 % and out over the last 15 % (a heavy wheel), steady between | Stops at top dead centre; rim 1 px past and back | Spokes strobe the slit light; dust motes; Studs on the walls clamp | flywheel-turn |

## 5. The animals to come

Built in the first round after the motion and ecosystem critics both score 6 or more (R13). Each
starts from the principles below; its full section 3 entry is written before its rig.

### 5.1 Turnkey

**Appeal: sly, coiled, dogged.** A five-spoke hand-wheel that waits among real hand-wheels and, once
it rolls, does not stop until its stamina does. Iron: spokes, hub and rim never change shape; the rim
web is membrane and may sag (0.7 px, CREATURES 2.3). Its joints are the spoke knees (two-bone IK).

- **prowl** (cartwheel): anticipation 6 ticks, it backs a tenth of a spoke (7 degrees) about its
  pivot tip; action 21 ticks, it tips over one spoke (72 degrees), easing in like a falling wheel,
  the hub on an arc about the pivot; stop dead on the next tip, hub follower (f 4 Hz, z 0.5) 1 px
  past, settled in 20 ticks; hold 36.
- **roll and spin-down**: steady roll; at the end two partial turns with the hub lagging 2 to 3 ticks
  (follow-through), then a clamp.
- **strike** (close the wheel): stop 18 ticks, pits brighten 6 and flash twice (4 on, 4 off): a 24 tick
  tell while it backs a quarter spoke (18 degrees); fling 20 px in 8 ticks; spokes fold forward one
  after another, 1 tick apart (overlap), the web closing in 8.
- **Leans hardest on anticipation**: every move starts by backing the wrong way, which is what tells a
  Turnkey from a real wheel. Spoke tips turn on true circles (arcs).
- R11 and CREATURES 2.3: never a star or a spider; the spokes never splay like legs in a walk.

### 5.2 Shutter

**Appeal: silent, vast, hungry.** A roller shutter that lies dark and straight for minutes and then
folds forward in plates. Iron: 28 plates, each a straight slat of fixed size (R11). Its squash and
stretch is the pitch only: 7 px to 5.5 px in the squeeze, the body a fifth shorter.

- **squeeze-glide** (cycle, 72 ticks): squeeze 21 ticks (pitch 7 to 5.5, joints behind the head fold,
  slits on the outside of each bend), glide 51 ticks (pitch back to 7, straight and dark). The fold
  travels joint by joint from head to tail, one joint every 1 to 2 ticks: overlap, never a smooth
  wave (R11).
- **strike lunge**: anticipation 12 to 18 ticks, the head draws back one pitch (7 px) while the first 6
  joints fold, slits flashing (light first); lunge 21 ticks at 140 px/s, the head and 6 plates
  straightening in order; forced glide 72.
- **swallow**: a bulge (pitch 7 to 8 px) travels from head to tail over 120 ticks, opening slits as it
  passes.
- **Leans hardest on follow-through and overlapping action**: the body is the head's path, plate by
  plate. Every bend sits at a gap, every plate straight; 0 plates curved on any tick (R11).

### 5.3 Caisson

**Appeal: vast, gentle, unhurried.** A walking diving bell that grazes the drowned floor and lets the
player stand in its shelter. The bell is iron; the skirt is membrane (flesh: it may stretch and
ripple); the 10 pillar legs are iron with two-bone knees. It is a shelter by standing near or under
it, never ridden (R11): no rig point ever carries the player.

- **wave-gait walk** (cycle): one leg at a time, front to back, phase step 0.1; each swing 48 ticks,
  lift 2 px on an arc, 6 px; 4 px/s. The bell dips 1 px on each plant (ride-height follower f 0.5 Hz,
  z 0.7) and the skirt hem ripples front to back, 2 to 4 ticks a leg later.
- **settle**: anticipation 30 ticks, the bell rises 1 px; action 240 ticks, the bell lowers to 8 px
  above the floor (smooth), legs knuckle out one after another, the skirt splays last (73 x 35, its
  membrane area within 15 %).
- **exhale**: bubbles from two crown vents, 2 to 6 px apart, rising on wobbling arcs, rings on the
  line.
- **Leans hardest on timing**: the slowest thing in the map; every move is 4 times the Lintel's ticks
  or more. Secondary action (skirt, bubbles, portholes' breath on a 360-tick period) carries its life.

## 6. The shared helpers: `kit/motion.ts`

Owner: creature kit (lane E2 reviews it against R14). Pure functions over numbers and caller-owned
typed arrays: no allocation per call (only the `make*` functions allocate, once, at rig creation),
deterministic (hash from `core/rng`, no `Math.random`, no clock), Node-safe, erasable type syntax
only (no enums, namespaces or parameter properties). Ticks are integers; `u` is 0..1; px are world
pixels. It builds on `kit/spring.ts`: followers come from `follower()` and `track()`, never a new
spring.

```ts
import { hash2 } from '../core/rng';
import { follower, type Follower } from './spring';

/** The thresholds of R14 and section 2, for rigs, tests and the capture tool. */
export const R14 = {
  AREA_TOL: 0.15,       // drawn area of flesh within 15 % of rest on every tick
  MIN_PX: 1,            // smallest pose change that counts, px at 1x
  ANT_SMALL: 3, ANT_BIG: 12, ANT_ATTACK: 30,   // ticks: anticipation floors and the attack ceiling
  LATE_MIN: 2, LATE_MAX: 6,                    // ticks a loose part starts after the body
  PAST_PX: 1,           // a loose part passes rest by this much or more
  SETTLE_MIN: 10, SETTLE_MAX: 30,              // ticks for a loose part to settle within SETTLE_PX
  SETTLE_PX: 0.5,
  LIFT_PX: 2,           // a swinging foot point's lift mid-swing
  EASE_END: 0.4,        // first and last tick of an eased move: under 40 % of peak spacing
  STEADY: 0.1,          // driven iron: middle ticks equal within 10 %
  TIMING_TOL: 0.15,     // measured phases within 15 % (or 1 tick)
  TWIN_TICKS: 4,        // matching poses or phases allowed for at most 4 ticks running
  STAGE_OUT: 0.2,       // tell: changed px outside the acting part under 20 % of inside
} as const;

/* ---- eases: u in, 0..1 out; u is clamped first ---- */
export const EASE = { LINEAR: 0, SMOOTH: 1, SMOOTHER: 2, IN: 3, OUT: 4 } as const;
export type Ease = 0 | 1 | 2 | 3 | 4;
export function clamp01(u: number): number;          // u limited to [0, 1]; NaN gives 0
export function span(t: number, t0: number, ticks: number): number;  // (t - t0) / ticks clamped; ticks <= 0 gives 1
export function mix(a: number, b: number, u: number): number;        // a + (b - a) u, u not clamped
export function smooth(u: number): number;           // 3u² - 2u³: flesh moves; peak slope 1.5
export function smoother(u: number): number;         // 6u⁵ - 15u⁴ + 10u³: long moves; peak slope 1.875
export function easeIn(u: number): number;           // u²: falling iron, a door dropping, a wheel tipping
export function easeOut(u: number): number;          // 1 - (1 - u)²: a lift losing speed, a flap swinging open
export function ease(kind: Ease, u: number): number; // dispatch; LINEAR is driven iron's steady rate
export function peakSpacing(kind: Ease, px: number, ticks: number): number; // px/tick at the fastest tick of a px move over ticks

/* ---- squash and stretch that keeps drawn area ---- */
export function keepArea(s: number): number;         // cross scale for a stretch s along the axis: 1 / s; s in [0.5, 2]
export function squashPx(len: number, thick: number, dThick: number): number; // whole px: the length that keeps len x thick when thick changes by dThick px (-2..+2); round(len * thick / (thick + dThick))
export function areaRatio(len0: number, thick0: number, len1: number, thick1: number): number; // (len1 thick1) / (len0 thick0)
export function about(x: number, pivot: number, s: number): number; // scale a coordinate about the contact: pivot + (x - pivot) s
export function drawnArea(data: Uint8Array, stride: number, x0: number, y0: number, w: number, h: number, lo: number, hi: number): number; // cells with lo <= tone <= hi in a box of a tone grid
export function areaOk(area: number, rest: number): boolean; // |area / rest - 1| <= R14.AREA_TOL

/* ---- one move: anticipation, action, overshoot, settle ---- */
export interface Move { ant: number; act: number; over: number; settle: number; antAmt: number; overAmt: number; actEase: Ease }
export function makeMove(ant: number, act: number, over: number, settle: number, antAmt: number, overAmt: number, actEase: Ease): Move; // ticks >= 0; amounts as shares of the move, 0..0.5 (1 px of 6 = 0.167); once, at creation
export function moveAt(m: Move, t: number): number;  // share of the move at tick t: 0 for t <= 0; to -antAmt by t = ant (smooth); to 1 + overAmt by ant + act (actEase); held through over; back to 1 by the end of settle (smooth); 1 after
export function moveTicks(m: Move): number;          // ant + act + over + settle
export function movePhase(m: Move, t: number): number; // -1 before, 0 ant, 1 act, 2 over, 3 settle, 4 done
export function jolt(t: number, px: number, ticks: number): number; // iron stop: px on tick 0, 0 from tick `ticks` on, whole px between; 0 for t < 0

/* ---- arcs ---- */
export function liftAt(lift: number, u: number): number; // 4u(1 - u) lift: lift px at u 0.5, 0 at the ends
export function swing(ax: number, ay: number, bx: number, by: number, lift: number, nx: number, ny: number, u: number, kind: Ease, out: Float32Array): void; // a foot or tail tip from a to b: along by ease(kind, u), lifted liftAt(lift, u) along the unit normal n (away from the surface; a floor is 0, -1); writes out[0], out[1]
export function arcAbout(cx: number, cy: number, r: number, a0: number, a1: number, u: number, kind: Ease, out: Float32Array): void; // a point on a circle (wheels, hinged edges, a hub tipping about its pivot) from angle a0 to a1 rad

/* ---- overlap and follow-through ---- */
export function stagger(k: number, step: number, jitter: number, seed: number): number; // start delay in whole ticks for part k: k step + floor(hash2(seed, k) (jitter + 1))
export interface Lag { buf: Float32Array; head: number }
export function makeLag(maxTicks: number, v0: number): Lag; // a ring buffer of past values; once, at creation
export function lagged(l: Lag, x: number, ticks: number): number; // push this tick's x, return the value from `ticks` ago (0..maxTicks)
export const FOLLOW = {    // [f Hz, z, r] presets for spring.follower; lag = 60 z / (π f) ticks
  TAIL:  [2.5, 0.45, 0],   // lag 3.4 ticks, overshoot 20 %
  PLUME: [2.5, 0.35, 0],   // lag 2.7, overshoot 31 % (thin 1 px parts)
  SAC:   [2, 0.6, 1.2],    // CREATURES 3.1: swells past, then settles
  KEEL:  [1.5, 0.3, 0],    // CREATURES 2.1: a pendulum
  HUB:   [4, 0.5, 0],      // lag 2.4, overshoot 16 %: heavy parts on iron
  WIND:  [4, 0.6, -0.4],   // starts the wrong way first: free anticipation for loose parts, never a tell
} as const;
export function preset(p: readonly number[], y0: number): Follower; // follower(p[0], p[1], p[2], y0); once, at creation
export function lagTicks(f: number, z: number): number;      // 60 z / (π f): how many ticks a follower trails a steady move
export function overshootShare(z: number): number;           // exp(-π z / √(1 - z²)) for z < 1, else 0
export function settleTicks(f: number, z: number, fromPx: number, toPx: number): number; // 60 ln(fromPx / toPx) / (2π f z): ticks for the swing to fall to toPx

/* ---- twins and individuals ---- */
export function personal(seed: number, k: number, base: number, spread: number): number; // base (1 + spread (2 hash2(seed, k) - 1)): an individual's own period or rate; spread 0..0.3
export function phase0(seed: number, k: number): number;     // 0..1: an individual's own starting phase
export function nextAt(prevTick: number, seed: number, k: number, minT: number, maxT: number): number; // the tick of the next alive detail: prevTick + minT + floor(hash2(seed, k + prevTick) (maxT - minT + 1))
export interface Twin { run: number }
export function makeTwin(): Twin;                            // once, at creation
export function twinTick(w: Twin, a: number, b: number, tol: number): boolean; // a, b mirrored measures (knee offsets, gait phases); counts ticks they match within tol; true when the run exceeds R14.TWIN_TICKS
export function untwin(a: number, b: number, minGap: number, period: number): number; // b moved the least so that the cyclic gap |a - b| over period is minGap or more
```

Notes for the builder. `moveAt` is for both the sim (a Float's dart, which may change what it does)
and pose layers (the player's, which never change the sim). For the player, never feed a `move` into
translation. `jolt` and the LINEAR ease are how iron stops; `smooth` is how flesh moves. Unit tests:
`moveAt` hits -antAmt, 1 + overAmt and 1 on the phase ticks; `squashPx(20, 6, -2) = 30`, `(20, 6, -1) =
24`; `areaOk` at 0.85 and 1.15 true, 0.84 false; `lagTicks(2.5, 0.45)` 3.4; `twinTick` true on the 5th
matching tick; every function returns the same output twice from the same input.

## 7. The principles sheet

One sheet per animal per action in section 3 (`principles/<animal>-<action>.*`), staged with that one
animal in view, one frame per tick, from 6 ticks before tick 0 to 12 ticks after the action's last
key pose. The rig exposes its tracked points through the debug API (body centre, head, tail tip, each
foot or pad, the acting part's box, and for the Lintel each knee and the comb's hem); measure from
those or from the dynamic layer's pixels, whichever is exact.

1. **Onion skin.** The dynamic layer of consecutive ticks over the still room, older ticks dimmer, at
   4x; beside it the same at 1x in greyscale. Tracked points drawn as 1 px paths.
2. **Spacing chart.** Per tracked point, per tick: displacement along the action's axis (signed,
   positive in the action's direction) and its per-tick spacing. PNG and JSON. Phases marked from
   the timing table.
3. **Volume chart.** Per tick: drawn area of flesh, drawn area of iron (apart), bounding box w x h,
   and pixels changed since the last tick (inside the acting part and outside it). PNG and JSON.
4. **Timing table.** Each key pose of section 3: the designed tick, the measured tick, the error in
   ticks and in per cent, pass or fail (15 % or 1 tick). Holds measured like moves.
5. **Key poses.** A 1x greyscale still of each named key pose, beside the matching cell of
   `refs/ref-5-creatures`, and the outline difference from rest in px.
6. **Twin log.** For each pair of limbs (and each pair of neighbours of one species in view): the
   longest run of ticks with matching poses or phases.

Which of these the critic reads for each principle:

| # | Principle | Reads |
| --- | --- | --- |
| 1 | Squash and stretch | Volume chart (area, box); key poses |
| 2 | Anticipation | Spacing chart (negative first, its tick count); timing table |
| 3 | Staging | Onion skin at 1x greyscale; volume chart's changed pixels inside and outside the acting part; key poses' outline difference |
| 4 | Straight ahead and pose to pose | Key poses; timing table; two sheets of one action side by side |
| 5 | Follow-through and overlap | Spacing chart, body against each loose part (start delay, overshoot, settle, stop ticks) |
| 6 | Slow in and slow out | Spacing chart (peak position, end ticks against peak; steady middle for iron) |
| 7 | Arcs | Onion skin with tracked paths; spacing chart of the lift |
| 8 | Secondary action | Onion skin; volume chart's changed pixels per part |
| 9 | Timing | Timing table |
| 10 | Exaggeration | Key poses at 1x greyscale |
| 11 | Solid drawing | Volume chart; twin log; onion skin (feet, islands, solids) |
| 12 | Appeal | Every sheet of the animal, read cold |

## 8. Points for the lead

1. **Player foot lift.** R14 asks for a 2 px mid-swing lift; CREATURES 3.1 allows 1 px of daylight under
   the belly. This file reads both: the foot point lifts 2 px, the drawn stub shows at most 1 px.
2. **The Stud is iron.** CREATURES 2.2 calls its body flesh (K1). This file follows R14's "bolts" and
   scores its squash on the slot and its arcs on the fall. Confirm.
3. **"A comb's sway"** (R14, 5) is read as the whole rigid comb running 1 px past its stop along its
   guides and back, never rotating against the beam (R11). Lane S1's brief says "small sway".
4. **Timing tolerance.** "15 % or 1 tick, whichever is larger", because 15 % of a 3-tick phase is under a
   tick. Confirm, or the critic reads R14's 15 % alone.
5. **Numbers this file adds** (from `research/animation-principles.md`, R14 leaves them open): damping
   0.3 to 0.7, settle 10 to 30 ticks, ease ends under 40 % of peak, tell spill under 20 %, twins at most 4
   ticks. Adopt into `CRITICS.md` 2.9 or keep here.
6. **Changed numbers.** The Float's dart becomes 17 ticks (3 + 6 + 2 + 6; peak 116 px/s) against
   CREATURES 2.1's 6 px in 4 ticks; the Lintel's tell becomes 28 ticks (TELL_T 22, R12 allows 30), which
   moves the hit test to tick 34; each diagonal pair of the player's legs lands 1 tick apart (no twins).
   `CREATURES.md` should be corrected to match.
