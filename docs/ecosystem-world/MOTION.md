# Ebblight: motion

The working document for `RULINGS.md` R14 (the twelve principles are the motion standard). R14 wins
wherever this file differs from it; R11, R12 and R13 win over this file too. Sources: R14,
`research/animation-principles.md`, `CREATURES.md`, `CRITICS.md` 2.9, round 1's motion verdict, the
kit (`src/prototypes/ebblight/kit/*.ts`) and the rigs as they stood at the start of round 2.
Reviewed and corrected by the lead animation director (round 2); section 8 answers the open
questions and lists what the lead must still rule.

## 1. How to use this document

1. **Builders.** Before you touch a rig, read section 2 and your animal's part of section 3. Build the
   actions as key poses with the tick counts given, in the order of 2.13. Use `kit/motion.ts` (section 6),
   never a local copy. Fill the "Built" column of your animal's table before you report.
2. **Critics.** Score each row of each table from the capture named in the row only (`CRITICS.md` 2.9):
   - **0**: absent, or any number in the row is the opposite of the rule (iron that changes shape, a
     tick of delay on the player, a tell shorter than its floor, a part glued to the body).
   - **1**: present; at least one number in the row misses its figure but none is the opposite.
   - **2**: every number in the row is met.
   - **n/a**: only where the row says "does not apply" and gives the reason.
   A row passes at 1. Write the score and the measured numbers in the "Score" column of your verdict's
   copy of the table, not in this file.
3. **The capture tool** (`tools/ecosystem-world/capture.mjs`). Section 3 lists every action that gets a
   principles sheet; section 7 says what a sheet holds and how start, stop and settle are measured.
   Tick 0 is always the event tick (the press, the stimulus, the behaviour's first tick). Write sheets
   to `principles/<animal>-<action>.*`.
4. Numbers are in pixels at 1x and in ticks (60 a second). A number written "R14" (or R11, R12, R13) is
   the lead's; every other number is this file's and may be changed only here. Where this file changes
   a number the code or `CREATURES.md` has today, section 8 lists it.

## 2. The twelve principles as house rules

**Units.** A change under 0.5 px rounds away, so every designed offset is 0, or 1 px or more held for
2 ticks or more. R14's percentages are read as pixels wherever the dimension is under 10 px: there,
1 px meets "15 % or more" (1 px is 17 % of the player's 6 px depth and 14 % of the Float's 7 px width;
2 px is 33 % of 6). On a dimension of 10 px or more, both the pixel figure and the percentage apply.
Flesh (the player, a Float's dome and gut, sacs, plumes, membranes) deforms. Iron (plates, combs,
bolts, beams, wheels, doors, the Stud's shell) never changes shape: its principles are shown at its
joints, guides, light and water (R14, first house rule).

1. **Squash and stretch.** On take-off, landing, a dart and a recoil a soft body changes depth or length
   (whichever the action changes most) by 1 px or more (R14), for 2 to 6 ticks, about its contact point
   (the feet stay put), and its drawn area stays within 15 % of rest on every tick (R14). Iron's drawn
   area never changes by a pixel (R14); its form of this principle is a joint: a knee folds, a beam
   sinks on its stilts, a slot narrows, a pitch telescopes (each plate's area stays; only the overlap
   between plates changes).
2. **Anticipation.** Every state change starts with a move the other way (R14): 3 ticks or more on a
   small animal, 12 or more on a big one. An attack on the player: 18 ticks or more (0.3 s, above a
   player's reaction time) and 30 at most (R12), shown first in light or water. On a spacing chart the
   tracked measure (a position, or for iron a joint such as the slot's width) goes the other way for at
   least that many ticks before it goes the way of the action. On the player it is a pose on the input
   tick, never a delay (R14, second house rule). Alarm never shortens an attack's anticipation (R14).
3. **Staging.** One idea at a time. A key pose's outline differs from rest by 2 px or more where it is
   not inside another dark mass. During a tell the acting part changes the most pixels: of that animal's
   own changed pixels, those outside the acting part are under 20 % of those inside it, and the tell
   shows first in light or water (R14; art bible section 9). Section 3 names each tell's acting part.
4. **Straight ahead and pose to pose.** Both (R14). Each action is the named key poses of section 3
   with tick counts; springs, chains and two-bone legs fill between them (straight ahead), seeded per
   individual so two cycles never match pixel for pixel. Each key pose is found on its tick within the
   timing tolerance (9) on the contact sheet. The rest pose matches the animal's crop of
   `refs/ref-5-creatures` (section 7, 5).
5. **Follow-through and overlapping action.** Loose parts start 2 to 6 ticks after the body (R14), pass
   their rest by 1 px or more (R14), and are back on their rest pixel within 4 to 30 ticks of the body
   stopping. The parts of one body stop on different ticks: 3 or more different ticks where it has 3 or
   more moving parts, else 2. Flesh followers use damping 0.3 to 0.7 (thin 1 px parts 0.3 to 0.4, bodies
   0.45 to 0.7). Iron does not wobble: one 1 px jolt past its stop, then rest (`jolt`).
6. **Slow in and slow out.** Flesh eases: on a spacing chart the peak is in the middle third of the
   move and the first and last ticks are each under 40 % of the peak. Driven iron runs at a steady rate
   (middle ticks equal within 10 %), stops in 1 tick, runs 1 px past and is back on its stop in 1 to 3
   ticks (R14: "a jolt and a settle"). Falling iron (a door, a tipping wheel) eases in (accelerates) and
   stops dead. The player's translation is physics and is never eased; only its pose layers ease (R14).
   A move of under 3 px has too few ticks to show an ease and is not scored on this rule.
7. **Arcs.** Feet, heads, tail tips and thrown bodies travel on arcs (R14): a swinging foot point lifts
   2 px or more mid-swing (R14); a dart, head turn or tail swing leaves its straight chord by 1 px or
   more; a tail tip's path is never the body's path shifted (it differs by 2 px or more somewhere).
   Only hardware on guides moves straight (R14). A spoke tip turns on a true circle.
8. **Secondary action.** Each main action carries at least one smaller motion (R14): rings, drips, the
   sac's breath, a plume flick. It changes fewer pixels per tick than the main action, and its contrast
   against what is behind it (difference in L*) is no greater than the main action's (R14: never
   brighter or larger).
9. **Timing.** Weight is tick counts (R14). Section 3 gives every action's ticks. A measured key tick or
   phase length is within 15 % of that phase's designed length (R14) or 1 tick, whichever is larger.
   Bigger is slower. Alarm shortens holds, never an attack's anticipation (R14). Holds are part of
   timing and are measured like moves.
10. **Exaggeration.** Every pose change that matters is 1 px or more at 1x and reads in greyscale (R14).
    Push poses past physics: the player's landing squash is 2 px (R14). Iron exaggerates effects
    (rings, jolts, light, tell length), never shape.
11. **Solid drawing.** Same volume (the area rule of 1) and the model sheet's silhouette in every pose;
    a loaded foot moves 0 px; the body's mass is over the feet that carry it. No twins (R14): in a gait
    or an action, two limbs of one body may hold matching poses or phases for at most 4 ticks running;
    at rest, a left and right pair (the Lintel's stilts, the Float's outriggers) differ by 1 px or more
    on every tick. Two neighbours of one species within 40 px never start the same action on the same
    tick. No isolated 1 px islands on turning parts (R14).
12. **Appeal.** Each animal has three words (section 3). The motion critic writes three words per animal
    from its principles sheets before it reads section 3 of this file; 2 of 3 must match, or be plain
    synonyms. Appeal comes from behaviour and the hardware rhyme. No animal gains a face (R14): hardware
    animals have no eyes, no pupils, no light that moves inside a slot or window to "look" at
    something. The player keeps its one eye pixel and blinks it (the lead's ruling, section 8).

**2.13 Order of building**, checking each before the next: key poses and ticks (4, 9); spacing (6);
contact and weight (11); squash and stretch (1); anticipation and tells (2, 3); arcs (7);
follow-through (5); secondary and life at rest (8); exaggerate whatever missed 1 px (10); appeal (12).
Later layers hide earlier faults: a spring smears a bad key pose into a floaty one.

**2.14 Reduced motion.** With `reducedMotion` on, cosmetic life drops to rest (alive details,
overshoots, follow-through, breath). Squash and stretch poses, tells and anything the player must
read stay, unchanged in ticks. The sim never reads the flag.

## 3. The animals in the game

Each action: key poses with their ticks from tick 0, and pixels. The table after the actions is the
one the builder fills ("Built": what was built, file and line) and the critic scores ("Score").
"Capture" names the principles sheet: `<animal>-<action>` and the chart in it (section 7).

### 3.1 The player

**Appeal: curious, soft, quick.** A small warm animal that looks at everything, leans into what it
does, and is gone the moment you press.

The rig is CREATURES 3.1's: an 8-point follow chain at 2.5 px (thickness 6, 6, 6, 5, 4, 3, 2, 1),
the last 3 points a rope, two 3-point gill ropes, four stub legs by two-bone IK, a sac follower. Rest
drawn area: 65 px (PLAYER_STAND). Physics is never touched (R14). As `player.ts` has it (two half
steps a tick): run 56 px/s after 0.12 s of acceleration (RUN_ACC; full speed on t7 or t8 counting the
press as t0; R14's "6 ticks" is a misquote, section 8); stop in 0.08 s (t5); jump take-off 121 px/s on
the press tick, gravity 520, apex 14.08 px on t14, air time 27.9 ticks, so on flat ground the landing
tick L0 is t28; coyote and buffer 6 ticks; a buffered jump takes off on L0 + 1. Every pose below is
drawn over that physics, starting on the input tick. "Front" = spine points 0 to 3 (3 segments,
7.5 px). A squash of n px lowers the front by n px and lengthens its segments so the area rule holds
(`squashPx`, section 6); it is taken about the feet, which do not move. A stretch thins the front and
lengthens it along the velocity: on take-off the front pitches up, so the drawn box grows taller while
the squash's shrinks. **Precedence:** a pose from a new input replaces the one in progress on the
input tick (a take-off stretch replaces a landing squash; a run-start replaces a settle).

| Action | Key poses (tick: pose) |
| --- | --- |
| **idle** | R12's three alive details, nothing else. Breath: sac 1 px larger t0-90 (smooth), back t90-180; period 180 ticks, seeded start. Plume flick: one gill tip up 1 px for 4 ticks, back over 6, every 120 to 240 ticks (seeded, `nextAt`). After 300 ticks still: snout turns 1 px toward the last sound or nearest change of light over 12 ticks (t300-312), then the tail tip curls up 2 px toward the body over 30 ticks (t314-344, smooth). Blink (the lead's ruling, R14): the eye pixel takes the body's tone for 3 to 4 ticks every 240 to 420 ticks (seeded, `nextAt`). No two alive details start on the same tick. |
| **run-start** | t0 anticipation (the input tick): hip point 1 px back against the run, head 1 px down, held t0-2; physics already moving. t0-6 action: front segments +0.33 px each (length +1 px; area +9 %, inside the rule). t6 overshoot: head 1 px ahead of its run offset. t6-14 settle into the run cycle. Tail tip trails: starts t3, 2 px behind its rest line at t8, settles t20. |
| **run** (cycle) | 8 ticks a stride, 7.5 px. Pair A (fore left, hind right) then pair B: contact t0 (fore foot of A plants; hind foot of A plants t1), passing t2 (pair B's foot points at peak, 2 px up), contact t4 (fore of B; hind of B t5), passing t6 (pair A at peak). Body: the hips (spine points 2-4) dip 1 px on t1-2 only, once a stride (a 1 px bob every 4 ticks reads as jitter). Head steady (0 px bob). Tail tip swings 1 px either side on the 8-tick cycle, 2 ticks behind the spine. |
| **run-stop** | t0-5 action (physics stops): spine points 2-4 1 px lower and front +1 px longer (1 px squash into the stop). t5 overshoot: head 1 px past its rest offset; tail tip swings 2 px forward and up. t5-20 settle: head at rest t8, gills t14, tail t20. |
| **turn** | Head chunk crosses 9 px in 9 ticks (physics: HEAD_OFF 4.5 each side at 60 px/s). t0-2 anticipation: snout dips 1 px. t0-9 action: snout on an arc 1 px above the chord at t4-5. Spine follows joint by joint; the tail tip passes the old side 3 ticks late (t12), swings 1 px past, rests by t24. |
| **jump** (and land) | Buffered crouch (R14: "shown while a jump is buffered"): from the buffered press until L0, in the air, the front is drawn 1 px lower and legs tucked (at most 6 ticks). L0 shows the landing squash; take-off on L0 + 1 replaces it with the stretch below. Take-off t0 (press) to t5 stretch: front 1 px thinner (6 to 5), segments +0.5 px (length 7.5 to 9 px, area kept), snout pitched 2 px up (box 6 to 8 px tall). t5-10 back to rest (smooth). Tail tip lowest (2 px under the body line) at t3, level t8. t12-16 apex: rest pose, tail tip floats 1 px up. Falling faster than 90 px/s (t25 to L0): stretch 1 px (thickness 5), snout level. Landing tick L0 (the tick physics lands; t28 on flat): squash 2 px (front 6 to 4 deep, segments +1.25 px, length 7.5 to 11 px, box 4 px tall) L0-L1, 1 px (front 5 deep, length 9 px) L2-L3, rest from L4; tail tip slaps 1 px down L1, rebounds 1 px up L4, rests L10. A fall under 6 px: 1 px squash for 4 ticks. |
| **sneak** (cycle) | 20 px/s, low pose (5 px deep). 16 ticks a stride. Contact t0, down t2 (no body bob: the sneak is flat and silent), passing t4 (foot point 2 px up), up t6; second pair t8-15. Head low and steady; the tail rope drags on the floor. |
| **climb** (cycle) | 18 px/s up, head up, belly to the wall, drawn in front of rungs. 12 ticks a stride: contact t0, down t1 (body 1 px toward the wall), passing t3 (foot point 2 px off the wall), up t5; second pair t6-11. Tail hangs on its rope and swings 1 px a stride, 3 ticks late. |
| **swim** (cycle) | 32 px/s under water (26 at the surface). 36 ticks (42 at the surface). Stroke t0-8: tail tip sweeps an arc 3 px down then back up, front +1 px longer. Glide t8-36: rest pose, tail trailing straight, gills swept back 1 px. |
| **swim-burst** | 60 px/s for 15 ticks (physics). t0-15 stretch: length +2 px, depth 6 to 5. t15-27 settle (smooth). Gills flat t0-15, flick 1 px past rest t18-22. A ring where it breaks the line. |
| **eat-bite** | Growth: Eat held 30 ticks (EAT_GROWTH_T), the sim bites on t30. t0-3 anticipation: head back 1 px. t3-6 action: snout forward 2 px to the growth. t6-30 hold at the growth; gills flick 1 px at t7. t30: the sim's 2 px nick appears; t30-36 snout back to rest (smooth). Released early: the snout settles back in 6 ticks and no nick appears. |
| **eat-pry** | Stud, 72 ticks (PRY_T 1.2 s): three tugs of 24. Each: t0-8 head back 2 px (pull, ease in), t8-11 snaps forward 1 px, t11-24 hold. The Stud's clamp is its secondary. |
| **glow** | Brighten: the sac follower (f 2 Hz, z 0.6, r 1.2) runs past its target; while it is 0.05 or more above the target the sac stamp draws one extra O1 row (1 px, under the chin, R11), then settles (about 20 ticks). Flash (18 ticks, FLASH_T): sac at full plus its overshoot t0-4, plumes flick 1 px at t1. Dim: no overshoot (z 0.6, r 0). |
| **rest-curl** | Lie (from hold Down tick 15): t0-12 body 1 px lower (smooth), legs fold. Curl (tick 60): t0-20 curl, head first (stops t12), body (t16), tail wraps last (t20). Uncurl on any input: control is as `player.ts` gives it; the pose unwinds in 6 ticks while the body already moves. |

| # | Principle | What the rig does | Number that proves it | Capture | Built | Score |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Squash and stretch | Take-off stretch, landing squash, burst stretch, run-stop squash, all about the feet | Depth changes 1 px on t0 of the jump and 2 px on L0-L1; box 8 px tall at t0-5, 4 px tall at L0-L1; area 56-74 px (65 ± 15 %) every tick; feet 0 px moved by a squash | player-jump volume chart; player-swim-burst volume chart | rig.ts 517-531 (take-off stretch, falling stretch, landing squash 2 px L0-L1 / 1 px L2-L3 about the feet), 541-548 (run-stop), 564-572 (burst, round 3: front 5/6 deep, +2/3 px a front segment, held t0-15, back by t27). Area (Y3 Node runs, 15 scenarios): run 59-72, jump 58-66, turn 56-72, burst 56-59 (round 2's speed rule: 53-55), bite 60-71, pry 57-71, curl 59-63. player-jump area change 10.8 % (round 2 10.8); burst drawn length 20 to 21 px, depth 6 to 5 | |
| 2 | Anticipation | Poses on the input tick only: run push-off, buffered crouch, turn dip, bite and pry pull-back | 0 ticks of input delay (body position trace identical to physics with the rig off); hip displacement negative t0-2 on run-start; head negative t0-3 on bite; crouch drawn on every buffered tick before L0 | player-run-start spacing chart (hip, head); player-eat-bite spacing chart; player-jump timing table | Poses only (player.ts publishes, never reads back): physics trace hash identical with the rig on and off in all 15 Y3 scenarios. Run-start hips back t0-2 (533); buffered crouch (524) on every buffered tick. Round 3 eatPose (832): bite snout 1 px back from the press t0-3, forward t3-6; pry 2 px back t0-8 (ease in) on each 24-tick tug | |
| 3 | Staging | The sac is the only light; key poses change the outline; nothing is drawn over the body; one alive detail at a time | Each key pose's outline differs from rest by 2 px or more; 0 px of prop drawn over the body (climb); 0 ticks with two alive details starting | greyscale key poses of every action; player-climb onion skin; player-idle timing table | Sac the only light; round 3: the rim is decided by what is behind the back, without the player's lamp (decideRim 942, R16): B3 rim in 46 of 65 stills and 17 of 24 lights-off stills (round 2: 0 and 0); the rest are under the line (flat K1, R12) but r01-low (the sim's light field calls its far bay lit). Alive details scheduled apart (586) | |
| 4 | Straight ahead and pose to pose | Key poses above, chain, ropes and springs between, seeded idle | Every key pose found on its tick (tolerance of 2.9); two 180-tick idle windows differ by 1 px or more | contact sheets; timing tables of every action | Key poses on their ticks in the official sheets (Y3 after): run 7/7, run-stop 6/6, turn 4/5, jump 6/6, climb 2/2, swim 2/2, idle 2/2, rest-curl 3/3 (all as round 2). Round 3's eat-bite, eat-pry, swim-burst and sneak have no official principles sheet yet (scenarios.json is the capture owner's); Y3's Node keys: bite back t0-3, reach t6, nick t29-30; pry tugs at t8, t32, t56 | |
| 5 | Follow-through and overlap | Tail rope, gill ropes, sac follower | Tail tip starts 2-6 ticks after the body, passes rest by 1 px or more, back on its rest pixel 4-30 ticks after the body stops; after run-stop head, spine, gills and tail stop on 4 different ticks (t5, t8, t14, t20, tolerance of 2.9) | player-run-stop spacing chart (body, gill tip, tail tip) | Tail rope and keys (tailKeys 863), gill ropes (706-735), sac follower (328). Round 3: a plume tip at rest is held on its whole pixel once the body has been still 20 ticks (GILL_SETTLE, dead band 0.65 px): the gill pixel that toggled on a 24-tick period through the idle is gone (28 toggles of one pixel in 660 idle ticks before, only the scheduled flicks after) | |
| 6 | Slow in and slow out | Pose layers eased (stretch release, squash release, curl, tail curl); translation left to physics | Eased pose moves of 3 px or more: peak in the middle third, first and last tick each under 40 % of peak spacing; physics trace unchanged | player-rest-curl spacing chart; player-idle spacing chart (tail curl) | Round 3 curl (CURL_STEPS 260): 20 to 14 px one column a step on t3, t7, t10, t12, t15, t19 (gaps 4, 3, 2, 3, 4) through three new in-between stamps (PLAYER_CURL_19, _17, _15); round 2 stepped 2 px on t0, t12, t20. Head end held at the box front. Bite reach and release eased (smooth, 6 ticks); pry pull eased in, snap eased out | |
| 7 | Arcs | Foot points swing on arcs; snout arcs on a turn; tail tip on its own path | Foot point lifts 2 px mid-swing (at most 1 px of daylight drawn, CREATURES 3.1); snout 1 px off its chord in the turn; tail tip path differs from body path by 2 px or more in the jump; stroke arc 3 px | player-run onion skin (foot); player-turn and player-jump onion skins (tail tip) | Feet on kit swing arcs, lift 2 px (stepFeetOwn 965); snout arc on the turn (unchanged). Round 3 sneak footfalls (1113): the shoulder or hip blade rises 1 px over a leg in mid-swing, a 1 px wave down the back on the 16-tick stride (silhouettes in 40 ticks of sneak: 3 to 8 in Y3's count) | |
| 8 | Secondary action | Sac breath, plume flick, rings where it breaks the line, gill flick after a bite | Every action has one or more; its changed pixels per tick under the main action's; its contrast no greater (2.8) | onion skins of idle, swim, eat-bite; volume chart's changed-pixel count | Breath, plume flick, rings (player.ts). Round 3: a gill flick on t7 of a bite (t13 of a later one) (flickNow 857); the burst's gills flat t0-15 and 1 px forward t18-22; the hips lean 1 px back on a pry's pull | |
| 9 | Timing | The tick counts above over unchanged physics | Physics trace with the rig on equals the trace with it off: apex 14.08 px on t14, L0 t28, 56 px/s by t8; every pose phase within the tolerance of 2.9 | timing tables of jump, run-start, run-stop, eat-bite | Physics untouched (trace identical rig on/off). Bite cycle the sim's 30 ticks; pry 72 = three 24-tick tugs (PRY_TUG); burst held 15, settled by 27 (BURST_HOLD, BURST_SETTLE 1250) | |
| 10 | Exaggeration | 2 px landing squash, 2 px snout pitch on take-off, 2 px tail swing past rest on a stop | Each listed change is 1 px or more at 1x in greyscale; the landing squash 2 px | greyscale key poses of jump and run-stop | 2 px landing squash, 2 px snout pitch, 2 px tail swing on a stop (unchanged). Round 3: bite reach 2 px, pry pull 2 px (3 px from the held tug), burst 1 px drawn length (designed 2) | |
| 11 | Solid drawing | Area kept; sac under the chin in every pose (R11); planted feet hold; the two feet of a pair plant 1 tick apart; rim decided on a 2 px neighbourhood | Area as row 1; loaded foot 0 px slide; leg twin runs never over 4 ticks while moving; 0 isolated 1 px islands on tail and gills; 0 rim pixels flipping on a still body | volume charts; twin log; onion skins of run and turn | Area as row 1; sac under the chin in every pose. Round 3 (CM3, R16): diagonal pairs plant 2 ticks apart (PAIR_LAG 304; measured 2, round 2 1); 0 px drawn below the feet on the floor (1154; the critic's pmove: 5 ticks with 1-4 px before, 0 after); the eye takes the nearest flesh pixel (1123): 0 drop-outs outside the blink (6 ticks before). Twin log (run): diagonal pair A 5 ticks, B 4 (unchanged); hind pair 7 (round 2 6): planted feet still count as twins | |
| 12 | Appeal | Curious (idle looks), soft (squash, sac), quick (no delay) | The critic's 3 words, written cold, match 2 of "curious, soft, quick" | all player sheets | Curious (idle look), soft (squash, sac), quick (no delay), as round 2; round 3 adds a reach to the food and a tug at a Stud | |

### 3.2 The Float

**Appeal: skittish, buoyant, sociable.** A ball float that cannot keep still, darts at shadows, and
always drifts back to the others.

Rig: CREATURES 2.1 and `float.ts`. The dome and gut are flesh; the keel and outriggers are thin
parts on springs. Dome above the line at rest: 7 x 5, 27 px (HULL rows 0-4). Two extra stamps keep
the area (window `o` may move by 1 px; counts include it). Both are drawn facing the dart and mirrored
by `facing`:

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
| **dart** | One `Move` (section 6) of `len` px (6, or 2 to 5 when the raft is close): ant 3, act 6, over 2, settle 6 ticks; antAmt = overAmt = 1 / len (1 px each); act eased SMOOTH. t0-3 anticipation: hull 1 px back and 1 px down into the line, gut core 1 px back. t3-9 action: -1 to +7 px (on a 6 px dart); spacing 0.6, 1.5, 1.9, 1.9, 1.5, 0.6 px (peak 116 px/s); hull 1 px above the line t5-7 (the bob: the path is an arc); stretch stamp while spacing is 1.5 px or more (t4-7). t9-11 overshoot: +7 px, squash stamp. t11-17 settle to +6 px, rest stamp. Keel swings opposite (FOLLOW.KEEL): starts t5, past rest 1 px, rests about t35. Gut core slops 1 px behind from t4, back t12. Trailing pad steps when 4 px from home (about t6), leading pad 3 ticks after it lands. Hold before the next dart: 30 to 90 ticks, seeded. The 8 px hard-spacing test uses the overshoot's reach (len + 1). A dart blocked mid-way stops where it is: squash stamp 2 ticks, then rest. |
| **pad-step** (cycle) | 6 ticks a step on the `swing` arc. Lift-off t0, up t3 (pad 2 px above the line), contact t6 (T2 ring), down t6-9 (that side of the dome 1 px lower: a tilt). Pads alternate; never both in the air. |
| **startle** | t0: gut shuts (light first). Three darts from t1, each ant 3, act 6, over 2, settle 4 (15 ticks, back to back, 0.25 s apart, as CREATURES 2.1); outriggers fold 1 px toward the hull through the flight. Gut stays shut 120 ticks. |
| **sink** | t0-4 anticipation: hull 1 px up. t4-16 action: hull 2 px down (ease in: it floods), gut shut t4; outriggers fold, starting t7 (3 ticks after the hull), folded t15. t16-26 settle: one 1 px bob up and back. Rides 2 px low until fear < 0.2; rising out reverses it in 20 ticks. |
| **knock-wave** | Along the raft, in order of position: each gut goes E3 to K1 over 6 ticks, 18 ticks after its neighbour (R13: about 0.3 s); each hull dips 1 px for 6 ticks on its own dark tick. Then each drifts toward the deepest water at its own seeded hold. |
| **lean** (alive detail 3) | A bead tip drops to the line: each Float of the raft leans 1 px toward it, in order of distance, 1 to 3 ticks apart (`stagger`, step 1, jitter 2): it reads as "at once" and no two start on the same tick. |
| **graze** | Every 180 ticks while grazing: t0-3 hull leans 1 px away from the tip, t3-7 dome tilts 1 px toward it, t8 gut brightens (the bite) for the 180-tick bright spell, t8-16 settle. |
| **doze** | Gut E3 to E2 over 60 ticks; bob follower unchanged; one pad re-plants every 240 to 480 ticks (seeded), with its ring, so the two pads are never mirror images (one sits 1 px off its home). |

| # | Principle | What the rig does | Number that proves it | Capture | Built | Score |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Squash and stretch | Stretch stamp in the dart, squash stamp at its stop | Width changes 1 px at t4 and at t9; dome area 26-28 px, within 15 % of 27, every tick | float-dart volume chart | Stretch stamp (8 x 4, 26 px) through the dart's action, squash stamp (6 x 6, 28 px) at its stop; dome 26-28 px against 27 (round 2 float-dart volume: 6.8 %) | |
| 2 | Anticipation | Back-and-down dip before each dart; rise before a sink | Displacement negative for 3 ticks (t0-3) before positive, 1 px; hull up 1 px t0-4 before a sink | float-dart and float-sink spacing charts (hull) | Dart t0-3: hull 1 px back and 1 px down (float-dart keys 8/8 in round 2's sheet); sink t0-4: hull 1 px up before it floods | |
| 3 | Staging | The gut light acts first (shut on startle, dark wave on the knock); in a raft no two start a dart on one tick | Gut changes on t0, body first moves t1 or later; no two Floats of a raft start a dart on the same tick | float-startle onion skin; float-knock-wave timing table | Gut shuts on the startle's t0, before the hull moves; the knock's dark wave runs in order along the pool's line, 18 ticks a Float (round 3: ranked along the whole pool, so no two of a raft go dark on one tick: r11 seed 1 +1, +19 and +1, +19 in its two pools, was +37, +37 for two Floats 27 px apart) | |
| 4 | Straight ahead and pose to pose | Dart keys by `moveAt`; keel, lean, bob, pads by springs and gait | Each key on its tick (tolerance of 2.9); two darts of one Float differ by 1 px somewhere (seeded hold and line) | float-dart contact sheet and timing table | Dart keys from `moveAt` (ant 3, act 6, over 2, settle 6); keel, lean, bob and pads on springs and `gait`; seeded holds | |
| 5 | Follow-through and overlap | Keel pendulum, gut slop, pads stepping after the hull | Keel starts 2-6 ticks after the hull, passes rest by 1 px; hull, pads and keel stop on 3 or more different ticks | float-dart spacing chart (hull, keel tip, each pad) | Keel lags the hull and counter-swings; the trailing pad steps after the hull stops; hull, pads and keel stop on different ticks | |
| 6 | Slow in and slow out | Smooth action in the dart and sink | First and last action ticks under 40 % of peak (0.6 of 1.9 px = 32 %); peak on t5-6 | float-dart spacing chart | Dart action 0.59, 1.48, 1.93, 1.93, 1.48, 0.59 px (SMOOTH); the sink's 2 px eased in as it floods | |
| 7 | Arcs | Pads step on an arc; the dart bobs | Pad lifts 2 px mid-step; hull leaves the straight chord by 1 px in the dart (down in the dip, up mid-action) | float-pad-step onion skin; float-dart onion skin | Pads lift 2 px mid-step (LIFT); the hull dips 1 px in the dart's anticipation and leaves its chord | |
| 8 | Secondary action | T2 rings at every pad plant; hull dip with the dark wave | 1 ring per plant; ring pixels per tick under the dart's; ring contrast no greater than the dome's (2.8) | float-dart and float-knock-wave onion skins | A T2 ring at every pad plant; the hull dips 1 px for 6 ticks on its own dark tick of the knock | |
| 9 | Timing | Dart 17 ticks, holds 30-90, flee 15 a dart, wave 18 apart, pad step 6 | Each within the tolerance of 2.9 | float-dart, float-startle, float-knock-wave timing tables | Dart 17 ticks, flee 15 a dart (three), wave 18 apart, pad step 6; in a raft drift darts come 57-121 ticks apart (r11, cycle 1); a dozing Float makes none unless it is out of its raft's place, crowded or over a Stud | |
| 10 | Exaggeration | 1 px dip, 1 px overshoot, 1 px bob, whole-pixel stamps | Every listed change 1 px or more at 1x in greyscale | greyscale key poses of the dart | 1 px dip, 1 px overshoot, 1 px bob and the 1 px dark-tick dip, whole-pixel stamps | |
| 11 | Solid drawing | Area kept; pads never in solids; neighbours never in step; the two pads never mirror images at rest | Pads 0 px inside solid tiles; no two Floats within 40 px start a dart, pad step or lean on the same tick; pads 0 px sliding while planted; at rest the pads' offsets from home differ by 1 px or more | float-dart volume chart; float raft twin log | At rest the two pads are never mirror images (one sits 1 px off its home when both are at home, MOTION 3.2 doze); a frightened Float (fear over 0.2) never darts toward what frightened it, and a blocked flight stops rather than turning back under a falling comb; in view Floats stand in rafts of two to four at 26-31 px (no row of five or more in 126 samples, seeds 1-3, against 9 rows of five to eight before); a Float's dome is outlined in V3 wherever the backdrop is under L* 24 | |
| 12 | Appeal | Skittish (darts), buoyant (bob, overshoot), sociable (drifts back to the raft) | The critic's 3 words, written cold, match 2 of "skittish, buoyant, sociable" | all Float sheets | | |

### 3.3 The Stud

**Appeal: wary, slow, stubborn.** A bolt head that creeps a pixel at a time, shuts at any shadow, and
will not be moved.

Rig: CREATURES 2.2 and `stud.ts`. The Stud is a bolt: iron (R14, first house rule names bolts). Its
shell (21 px seen face on) never changes shape; its joint is the slot. The slot spring (f 6 Hz, z 0.8)
runs 0 to 2.5 and picks a stamp: 2.25 and over **WIDE** (new: `.rrr.` / `r###l` / `eeEee` / `l###l` /
`.lll.`, the slot across the whole head like a slotted screw), 1.5 to 2.25 **OPEN** (`#eEe#`, the
painted slot), 0.5 to 1.5 **NARROW** (`##E##`), under 0.5 **SHUT**. Every stamp has the same 21 px
outline. It moves in whole pixels. Nothing in the slot moves sideways: a core that slides or turns
toward something reads as a pupil (R14 12: never a face; R12: slots never read as eyes).

| Action | Key poses (tick: pose) |
| --- | --- |
| **hop** (creep) | Period: personal 18 to 22 ticks (`Math.round(personal(seed, 0, 20, 0.1))`). t-3 to t0 anticipation: slot OPEN to NARROW (the bolt tightens before it turns). t0 action: the boss moves 1 px (one tick: iron). t1-2 jolt: the K3 rim pixel on the leading edge drops to K1 for 2 ticks. t1-5 settle: slot back to OPEN by spring. Side view: SIDE_A and SIDE_B alternate on the hop tick; the leg that steps shows 1 px of daylight for 2 ticks. Untwin: a Stud whose hop fell on the same tick as a neighbour's within 40 px hops 1 tick later next time. |
| **graze** | The bite: slot OPEN to NARROW for 3 ticks every 120 to 240 ticks (seeded, `nextAt`); on the bite's first tick a 1 px crumb (the growth's own tone) leaves the boss's lower edge and falls 3 px over 6 ticks, then is gone. |
| **clamp** | t0 (stimulus) to t3 anticipation: the slot flares OPEN to WIDE (the other way from shutting). t3-5 action: WIDE to NARROW (t3) to SHUT (t4). t5-7 overshoot: a 1 px dark slit (K0) across the middle row where the slot was. t7 settle: SHUT, flush, one more bolt. Hold 120 to 600 ticks. Unclamp: SHUT to NARROW, held 12 ticks (a peek), then OPEN. In a wave along a wall, each Stud clamps 2 ticks or more after the one before it. |
| **standoff** | Both clamp (as above, the second 4 ticks after the first); hold 60 ticks; each hops 2 hops away on its own period. |
| **fall** | Knocked off by a failed pry: keeps `stud.ts`'s fall (400 px/s², at most 240 px/s) and adds 20 px/s sideways in the direction the player pulled, held until it lands, so the path is a parabola: mid-fall it sits vx x T / 4 off its chord (1.2 px on a 12 px fall, 1.6 px on 20 px). Drawn SIDE_SHUT, never rotated (no stray pixels). Lands with a 1 px bounce (2 ticks), lies in side pose 60 ticks (`rightT` 1 s), rights itself in 1 tick and creeps. |

| # | Principle | What the rig does | Number that proves it | Capture | Built | Score |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Squash and stretch | Shape: does not apply (a bolt is iron, R14 house rule 1). Joint form, scored: the slot narrows before a hop and shuts on a clamp | Shell outline 21 px on every tick; slot stamp changes on every hop (OPEN to NARROW, 2 light px) and on a clamp (OPEN to WIDE to SHUT) | stud-hop and stud-clamp volume charts (shell outline and slot light apart) | Yes: shell 21 px on every tick (stud-hop and stud-clamp volume: 21-21); slot stamps WIDE, OPEN, NARROW, SHUT and the clamp's K0 SLIT, all one outline | |
| 2 | Anticipation | Slot narrows 3 ticks before each hop; slot flares 3 ticks before a clamp. Body displacement: does not apply (a 1 px step back before a 1 px hop reads as jitter, CRITICS 2.7) | Slot NARROW on t-3 to t-1 of every hop; slot width trace rises (WIDE) t0-2 before it falls on a clamp | stud-hop timing table; stud-clamp spacing chart (slot width from the debug trace) | Clamp: yes, WIDE t0-2 from an open slot. Hop: no (a creeping Stud is shut, R12, so the slot cannot narrow before it) | |
| 3 | Staging | The slot is the acting part; a clamp wave runs in order along the wall | During a clamp, the Stud's changed pixels outside the slot row are 0 (under 20 % of those in it); wave members 2 ticks or more apart | stud-clamp onion skin; stud-clamp-wave timing table | Yes: every stamp differs from rest only in the slot row; the wave order is not measured | |
| 4 | Straight ahead and pose to pose | Key poses above; slot spring between; seeded periods | Keys on their ticks (tolerance of 2.9); two Studs' 600-tick traces differ | stud-hop and stud-clamp contact sheets | Clamp keys on their ticks (Node draw harness: WIDE WIDE WIDE NARROW SHUT SLIT SLIT SHUT); personal hop period 18-22 | |
| 5 | Follow-through and overlap | The slot reopens after the boss has moved; the rim jolt ends before the slot is open | Slot back to OPEN 1-5 ticks after the t0 move; rim and slot stop on different ticks | stud-hop spacing chart (boss, slot width, rim pixel) | Rim jolt 2 ticks after each hop; the reopen after a hop does not apply while creeping shut | |
| 6 | Slow in and slow out | Iron: the 1 px hop is one tick, a jolt and a settle; the slot (its joint) eases by spring | Hop: 1 px in 1 tick, then 0; slot spring value (debug trace) has no tick over 60 % of its reopening change. Drawn slot: does not apply (whole stamps change in one tick) | stud-hop spacing chart | Hop 1 px in 1 tick; the bite and the peek's reopen eased by the slot spring; clamp keys set whole | |
| 7 | Arcs | Body path: does not apply (iron that hops a pixel, R14 house rule 1). Scored: a fall is thrown and travels on a parabola | On a fall of 12 px or more the path leaves its chord by 1 px or more; fall time matches 400 px/s² within 15 % | stud-fall onion skin | No: the fall has no sideways throw yet (stud.ts fall is vertical) | |
| 8 | Secondary action | Crumb on each bite; rim jolt on each hop | One per action; fewer changed pixels than the slot change; contrast no greater than the open slot's | stud-graze and stud-hop onion skins | Crumb on each bite; rim jolt on each hop | |
| 9 | Timing | Hop every 18-22 ticks; clamp 7 ticks; holds 120-600 | Each within the tolerance of 2.9; a creep averages 3 px/s (CREATURES 2.2) within 15 % | stud-hop, stud-clamp timing tables | Hop 18-22; clamp keys 7 ticks; peek 12 ticks NARROW then OPEN | |
| 10 | Exaggeration | Whole-stamp slot steps; the flare; 12-tick peek | Every change 1 px or more at 1x in greyscale | greyscale key poses of hop and clamp | Whole-stamp steps; the flare; the slit; the 12-tick peek | |
| 11 | Solid drawing | Never 4-adjacent to another (R12); neighbours' hop ticks never in step | Two Studs within 40 px never hop on the same tick twice in a row; 0 open slots 4-adjacent (R12) | stud twin log; stud-graze onion skin | Untwin: a hop on a neighbour's tick (40 px) whose next would match moves 1 tick later (r11, 20 000 ticks: same-tick pairs 13 to 9, again on the next hop 4 to 0); 4-adjacency rule of R12 (S2) | |
| 12 | Appeal | Wary (clamps), slow (pixel hops), stubborn (holds, peeks, carries on) | The critic's 3 words, written cold, match 2 of "wary, slow, stubborn" | all Stud sheets | | |

### 3.4 The Lintel

**Appeal: patient, heavy, sudden.** A sluice gate that walks one stilt at a time, stands for a long
time, and drops before you can count.

Rig: CREATURES 2.4 and `lintel.ts`. Iron throughout: the beam, the stilts, the comb (R11, R12: one
rigid plate of fixed size, tines that never change length, never rotating against the beam). Its
principles live at its knees, in the beam's sink and tilt, on the comb's guides and in the water. Keep
the walk round 1's critic praised: pads fixed to the pixel, the stilt landing after the beam stops, the
1 px settle. Speed (R12): a mean of 12 px/s over a step; inside a carry the beam peaks at 0.8 px a
tick (49 px/s), as in round 1's praised walk. **Knees:** at every hold the loaded leg's knee is 1 px
straighter than the other (which leg is loaded swaps on each weight shift), so the stilts are never
mirror images.

| Action | Key poses (tick: pose) |
| --- | --- |
| **step** (cycle, 60 ticks, 12 px: 12 px/s, R12) | t0-12 anticipation: the beam is drawn 1 px back (against the carry) and 1 px lower over the leg that will carry it (smooth; a draw offset, `s.bx` unchanged). t12-36 carry: the beam goes from -1 to +12 px (smooth, one `Move`: ant 12, act 24, antAmt 1/12); passing t24 (the beam over the midpoint of its pads). t15-42 the trailing stilt swings (`gait.stepFeet`, sine lift); up t28 (pad 3 px up, plus half any step height). Contact t42 (pad plants, 6 ticks after the beam stopped). t42-54 down: the beam drops 1 px onto the planted leg on t43 and is back by t54; the comb jolts 1 px down its guides and back (t42-44, `jolt`); a ring where a pad breaks the line. t54-60 hold; the next step's anticipation starts on t60. Both pads are planted t42 to t15 of the next step (33 ticks). Stalking: carry 6 px, period 78 ticks (18 more ticks of hold). |
| **tell-strike** | Tell, 28 ticks (R12 allows up to 30). Acting part: the gate (pits, beam and comb moving as one). t0: pits brighten C1 to C2 over 6 ticks (light first). t6-11 flash 1 (pits 2 px tall); a ring at each stilt on t6 (R12: on the first flash); the plate's hem shadow darkens the line under it from t6; the beam starts to rise 2 px, knees straightening (left hip leads the right by 1 tick), risen by t16 and held; the comb rises with it, rigid. t12-17 dark. t18-23 flash 2, a ring at each stilt on t18. t24-27 hold: pits steady C2, nothing else moves. Drop: t28-34 the comb slides 20 px down its guides at a steady 3.3 px/tick (LINEAR; R16, the build's numbers); t34 it stops dead, t34-35 1 px past, t36 back (`jolt`), no creep after it. The beam sinks 22 px (from +2) on its knees t28-34, its sink ending with the comb's slide; one knee out to 9 px at t37, the other to 8 px at t39. The hit test runs on t34 against the full reach. Pin and eat: t34-154 (2 s), comb and beam still; only the catch's light goes out. |
| **lift** (after eat, or after a 12-tick miss hold) | Anticipation 12 ticks: the beam dips 1 px more, knees out 1 px. Action 30 ticks: the comb rises at a steady 0.67 px/tick (its 20 px, LINEAR: driven iron); the beam rises 20 px on its knees (smooth). Stop: comb 1 px past up, back next tick (`jolt`). Drips: 2 to 4 single pixels fall from tine tips over 10 to 20 ticks after the stop, each ringing the line. Recover 90 ticks. |
| **freeze** | On a splash within 100 px: all motion stops on the sound's tick, a swinging pad held where it is, for 30 ticks; then the next foot plants toward the sound; the whole frame turns, never the comb alone (R11). |
| **duck** | Anticipation 12 ticks: hips rise 1 px. Action 30 ticks: hips from 86 px down to the room's clearance (59 px at the least, DUCK_H) (smooth), knees out (at most 10 px, KNEE_MAX), the leading knee 2 ticks before the other. Rising back is the same, reversed. |
| **frame** (idle) | Weight shift: every 180 to 300 ticks (seeded) the beam moves 1 px over one stilt over 20 ticks; that knee straightens 1 px, the other bends 1 px. Rings at the stilts every 120 to 240 ticks in water. One pit per Float in view brightens, then dims (counting). |

| # | Principle | What the rig does | Number that proves it | Capture | Built | Score |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Squash and stretch | Shape: does not apply (iron, R14 house rule 1; the comb is of fixed size, R12). Joint form, scored: the beam sinks on its knees on landing, tell, strike and duck | Beam, stilt and comb drawn area constant to the pixel every tick; comb pixels relative to the beam unchanged every tick; beam 1 px settle on every landing; 22 px sink in the strike | lintel-step and lintel-tell-strike volume charts | Comb one fixed plate moved by translation only, and rigid with the beam: when the beam tilts (the carry, the tell's lag) the comb tilts with it by shifting whole columns (`combShear`), never rotated, so no wedge opens at the soffit; beam 1 px settle on landing; sink 22 px (+2 rise, 20 sink) | |
| 2 | Anticipation | Weight shift before each carry; the tell before the drop; a dip before the lift and a rise before a duck | Beam negative for 12 ticks before each carry; tell 28 ticks (18 to 30); lift and duck 12 | lintel-step and lintel-tell-strike spacing charts (beam) | Step: 12 ticks, beam drawn 1 px back and 1 px lower over the carrying leg (lintel-step centre: 1 px, 25 ticks before the carry); tell 28; lift dip 12. Duck: hips 1 px up over 7 ticks and back over 6 (12 ticks), then the drop | |
| 3 | Staging | The tell shows in light first (pits t0), then water (rings t6, t18) and the gate's rise; the stilts below the knees and the pads stay still | Pits change on t0, before any other Lintel pixel; during t0-27 the pads and lower stilts change 0 px (under 20 % of the gate's changed pixels); rings on t6 and t18 | lintel-tell-strike onion skin and changed-pixel count | Pits first at t0; rings on t6 and t18; pads planted through the tell | |
| 4 | Straight ahead and pose to pose | Keys above; IK legs and gait between; seeded idle | Keys on their ticks (tolerance of 2.9); two steps on uneven ground differ | lintel-step contact sheet and timing table | Step keys: anticipation t0-12, carry t12-36, swing t15-42, contact t42, hold to t60 (18 ticks walking, 36 stalking) | |
| 5 | Follow-through and overlap | The swinging stilt lands after the beam stops; the comb runs 1 px past and back; knees stop after the beam | Pad lands 3-6 ticks after the beam stops (t42 against t36); comb 1 px past on t34 and on the lift stop; beam, knee 1, knee 2 stop on t37, t37, t39 | lintel-step and lintel-tell-strike spacing charts (beam, pads, comb, knees) | Pad lands 6 ticks after the beam stops (t42 against t36); the drop: the beam's sink ends with the comb's slide on t34, the comb 1 px past t34-35 and back t36 (the hem stops dead: no creep after it), the knees after it, one out on t37 and the other on t39 (follow-through: beam, knee, knee); comb 1 px past on the lift's stop | |
| 6 | Slow in and slow out | The beam (on knees) eases; the comb (driven iron) runs steady and stops with a jolt | Beam carry: peak in the middle third, first and last tick under 40 % of peak; comb drop and lift: middle ticks equal within 10 %, stop in 1 tick, 1 px past, back within 3 | lintel-step, lintel-tell-strike and lintel-lift spacing charts | Carry smoothstep (from -1 to +12); the drop: the comb slides 20 px on its guides in 6 ticks (linear, 3.3 px a tick) while the beam sinks 22 px (from +2, easing in), then the 1 px jolt; lift linear with a 1 px jolt; duck one 30-tick smooth move (DUCK_T, shorter in proportion) | |
| 7 | Arcs | The swinging pad on an arc; the comb straight on its guides | Pad lifts 3 px mid-swing (2 or more, R14); comb's path straight along the beam's down-normal to the pixel | lintel-step onion skin (pads); lintel-tell-strike onion skin (comb) | Pad lifts 3 px mid-swing (foot path 2.99 off chord); comb straight on its guides | |
| 8 | Secondary action | Rings at the pads, drips after the lift, hem shadow on the line | One per action; each changes fewer pixels and has no more contrast than the main action | lintel-step, lintel-lift onion skins | Rings at the pads, drips after the lift, hem shadow on the line | |
| 9 | Timing | Step 60 (ant 12, carry 24, settle and hold 24), tell 28, drop 6, eat 120, lift 12 + 30, recover 90 | Each within the tolerance of 2.9; walk 12 px/s mean (R12); no strike within 8 s of the last (R13) | lintel-step, lintel-tell-strike, lintel-lift timing tables | Step 60 ticks (12 + 24 + 24), mean speed unchanged (r11 walk 10.6 px/s and r31 stair 9.9 px/s with stops, before and after); tell 28, drop 6, eat 120, lift 12 + 30. Duck 12 + 30. Home: 6-tick holds on the way down the route (HOLD_HOME, R14 9), at its lair before low slack (ebb t 243-266 in r11, 208-232 in r31, 234-255 in r21; seeds 1-3, 6 tides); watched r11 strikes 0.75 a tide (27 in 36 tides, 44 % caught) against 0.31 before, unwatched catch rate matched (CATCH_S 88 s) | |
| 10 | Exaggeration | A tell longer than a real animal's; rings, rise and hem shadow; 1 px jolts | Tell 28 ticks; rise 2 px; every change 1 px or more in greyscale | greyscale key poses of the tell | 1 px jolts and settle; rise 2 px; tell 28 | |
| 11 | Solid drawing | Beam level only over two planted stilts; loaded leg 1 px straighter; knees never mirrored | Planted pads 0 px slide; the two knee offsets differ by 1 px or more on every tick of a hold, and are equal for at most 4 ticks running in motion; no knee or pad inside a solid | lintel-step twin log; lintel-step onion skin | Loaded knee at least 1.25 px straighter at every hold and step (standing ticks with the knees under 1 px apart: r11 walk 794/1094 to 10/926, r11 natural 1774/1932 to 0/1617, r31 2963/11937 to 121/8301); no stilt, knee or pad pixel inside a solid (r21 10 594, r31 3 999, r11 walk 21 197 px to 0); a swinging pad passes behind a grating (r31 913 px to 0). Round 3: knees under load (drop, lift, duck) step in whole px half a px out of phase, and at a hold the drawn knees are kept 1.25 px or more from mirror images; the clip and knee search run only on a leg whose box touches a solid or a grating (Lintel draw 199-210 to 97-98 us a call, r11 low, Node) | |
| 12 | Appeal | Patient (holds), heavy (sink, settle), sudden (the drop) | The critic's 3 words, written cold, match 2 of "patient, heavy, sudden" | all Lintel sheets | | |

## 4. Moving hardware

House rules for every machine part: its shape never changes (R14, rule 1; squash and stretch does not
apply to the parts, only to their joints and linkages). It runs straight on its guides or round on
its axle. Driven parts run at a steady rate (or at the rate their crank gives them) and stop with a 1
px `jolt` settled in 1 to 3 ticks. Falling parts ease in and stop dead. Every part that can shut on
the player shows an anticipation 30 ticks or more before it shuts, in water, light or specks. Every
action has a secondary in the world (specks, drips, rings, motes). Twins do not apply: cast spokes
and paired guides are identical by design. Arcs apply only to wheels (true circles) and hinged parts
(their free edge on a circle about the hinge).

| Part | Anticipation | Action | Stop and settle | Secondary | Capture |
| --- | --- | --- | --- | --- | --- |
| **Lintel comb** (on its guides, 3.4) | The tell (28 ticks) | 20 px down its guides in 6 ticks (t28-34), steady, while the beam sinks 22 px on its knees, its sink ending with the slide (R16); up 20 px in 30, steady. Rigid with the beam: when the beam tilts the comb tilts with it by whole columns, never rotated (R16) | Dead stop on t34, 1 px past t34-35, back t36; no creep after it | Drips, rings, hem shadow | lintel-tell-strike, lintel-lift |
| **Clack valve** (`clack22`) drops at the knock | t0 (the knock): shudders 1 px up and back twice (t0-12); grit specks (1 px, 2 to 4) fall from its seat t0-40 | t30-40: falls on its hinge, easing in (free edge on an arc) | Slams shut t40; 1 px rebound t41, shut t43 | Specks, a dull ring if water lies below, the sound | clack22-drop |
| **Heart flap** (`flap22`) pushed open from below | While pushed: rises 1 px and falls back twice (t0-24, the strain) | t24-42: swings open, easing out (counterweight); free edge on an arc | 1 px rebound on its stop; the counterweight lever falls past the guide and jams 4 ticks after the flap stops | Water sheeting off its lip, specks | flap22-open |
| **Crosshead and pump rod** (r21; built, `world/movers.ts` `CROSS`) | Round 3: a warning in the 14 ticks before the beat (`CROSS.PRE`, from `beatPhase`; drawn only): a T2 ring on the line running out from the rod, W5 beads rising off the deck under water, grit and a gib glint on the shoes in air. Then the beat's sound on tick 0, and ticks 0-11 the crank takes up the load: the deck sags 1 px and back twice | One stroke per beat, deck top y 26 rows (rest) to y 14 (60 px) and back, on the flywheel's crank: `y = 30 (1 - cos a)` px with `a` the crank's angle on `crankTurn` over `crossTurnTicks(iv)` ticks (as the flywheel below); slow at both dead centres by geometry. It carries its rider up and, since round 3, down (WD2) | At the top the gudgeon pin's slack knocks it 1 px past for 2 ticks; at the bottom 1 px down past and back on the third tick (`CROSS.SETTLE`) | Motes in the shaft; the pre-beat ring, beads and grit above. (Designed, not built: Studs riding it clamping on its first tick; a Stud does not answer the beat) | crosshead-stroke; still r21-crosshead-prebeat |
| **Flywheel** (r20, one turn per beat; built in round 3, `world/movers.ts` `flyAngle`) | The beat's sound: backs 2 px at the rim over ticks 0-4, held to tick 12 (the crosshead's sag) | One turn in `crossTurnTicks(iv)` = min(beat interval - 15, 96) ticks (at least 48) on `crankTurn`, the crosshead's crank, so the r21 deck is at the top of its stroke when the crank is half way round (93 against the designed 96 ticks at a 1.8 s beat, inside the 15 % tolerance); angular speed eases in over the first 15 % and out over the last 15 % (a heavy wheel), steady between | Stops at its rest, with the crank toward the r20 crank rod (not top dead centre, as ref-3's rodless wheel), 1 px past at the rim for 2 ticks and back | The spokes chop the ash shaft and cast their shadows in it (the slow strobe); grit off the rim at the stop; dust motes. (Designed, not built: Studs on the walls clamping at the beat.) The rim itself does not turn: it carries the room's growth, and only the spokes, the crank web and the big end are drawn turning | still r20-flywheel-turn |

## 5. The animals to come

Built in the first round after the motion and ecosystem critics both score 6 or more (R13). Each
starts from the principles below; its full section 3 entry is written before its rig.

### 5.1 Turnkey

**Appeal: sly, coiled, dogged.** A five-spoke hand-wheel that waits among real hand-wheels and, once
it rolls, does not stop until its stamina does. Iron: spokes, hub and rim never change shape; the rim
web is membrane and may sag (0.7 px, CREATURES 2.3). Its joints are the spoke knees (two-bone IK).

- **prowl** (cartwheel): anticipation 6 ticks, it backs a tenth of a spoke (7 degrees) about its
  pivot tip; action 21 ticks, it tips over one spoke (72 degrees), easing in like a falling wheel,
  the hub on an arc about the pivot (`arcAbout`); stop dead on the next tip, the hub 1 px past and
  back in 2 ticks (`jolt`: iron does not wobble); hold 36.
- **roll and spin-down**: steady roll; at the end two partial turns, the web trailing the rim by 2 to
  3 ticks (follow-through in the membrane, not the iron), then a clamp.
- **strike** (close the wheel): an attack, so 18 to 30 ticks of tell. Stop, then pits brighten 6, flash
  on 4, off 4, on 4, hold 6 (a 24-tick tell) while it backs a quarter spoke (18 degrees); fling 20 px in
  8 ticks; spokes fold forward one after another, 1 tick apart (overlap), the web closing in 8.
- **Leans hardest on anticipation**: every move starts by backing the wrong way, which is what tells a
  Turnkey from a real wheel. Spoke tips turn on true circles (arcs).
- R11 and CREATURES 2.3: never a star or a spider; the spokes never splay like legs in a walk.

### 5.2 Shutter

**Appeal: silent, vast, hungry.** A roller shutter that lies dark and straight for minutes and then
folds forward in plates. Iron: 28 plates, each a straight slat of fixed size (R11). Its squash and
stretch is the pitch only: 7 px to 5.5 px in the squeeze, the body a fifth shorter; each plate's area
stays, only the overlap changes.

- **squeeze-glide** (cycle, 72 ticks): squeeze 21 ticks (pitch 7 to 5.5, joints behind the head fold,
  slits on the outside of each bend), glide 51 ticks (pitch back to 7, straight and dark). The fold
  travels joint by joint from head to tail, one joint every 1 to 2 ticks: overlap, never a smooth
  wave (R11).
- **strike lunge**: an attack on the player, so 18 to 30 ticks of tell (2.2): 18 to 24 ticks, slits
  flashing first (light first), then the head draws back one pitch (7 px) while the first 6 joints
  fold; lunge 21 ticks at 140 px/s, the head and 6 plates straightening in order; forced glide 72.
- **swallow**: a bulge (pitch 7 to 8 px) travels from head to tail over 120 ticks, opening slits as it
  passes.
- **Leans hardest on follow-through and overlapping action**: the body is the head's path, plate by
  plate. Every bend sits at a gap, every plate straight; 0 plates curved on any tick (R11). The model
  sheet paints it as a smooth curve; R11 wins over the picture.

### 5.3 Caisson

**Appeal: vast, gentle, unhurried.** A walking diving bell that grazes the drowned floor and lets the
player stand in its shelter. The bell is iron; the skirt is membrane (flesh: it may stretch and
ripple); the 10 pillar legs are iron with two-bone knees. It is a shelter by standing near or under
it, never ridden (R11): no rig point ever carries the player.

- **wave-gait walk** (cycle): one leg at a time, front to back, phase step 0.1; each swing 48 ticks,
  lift 2 px on an arc, 6 px; 4 px/s. The bell dips 1 px on each plant (ride-height follower f 0.5 Hz,
  z 0.7: a suspension, which is a joint) and the skirt hem ripples front to back, 2 to 4 ticks a leg
  later.
- **settle**: anticipation 30 ticks, the bell rises 1 px; action 240 ticks, the bell lowers to 8 px
  above the floor (smooth), legs knuckle out one after another, the skirt splays last (73 x 35, its
  membrane area within 15 %).
- **exhale**: bubbles from two crown vents, 2 to 6 px apart, rising on wobbling arcs, rings on the
  line.
- **Leans hardest on timing**: the slowest thing in the map: a third of the Lintel's walking speed
  (4 px/s against 12), and its settle (240 ticks) the longest single action. Secondary action (skirt,
  bubbles, portholes' breath on a 360-tick period) carries its life.

## 6. The shared helpers: `kit/motion.ts`

Owner: creature kit (lane E2 reviews it against R14). Pure functions over numbers and caller-owned
typed arrays: no allocation per call (only the `make*` functions and `preset` allocate, once, at rig
creation), deterministic (hash from `core/rng`, no `Math.random`, no clock), Node-safe, erasable type
syntax only (no enums, namespaces or parameter properties). Ticks are integers; `u` is 0..1; px are
world pixels; y grows downward. It builds on `kit/spring.ts`: followers come from `follower()` and
`track()`, never a new spring. `gait.stepFeet` keeps its own sine lift (the praised Lintel walk);
`swing` is for parts that do not use `stepFeet` (the player's stubs, Float pads, tail tips).

```ts
import { hash2 } from '../core/rng';
import { follower, type Follower } from './spring';

/** The thresholds of R14 and section 2, for rigs, tests and the capture tool. */
export const R14 = {
  AREA_TOL: 0.15,       // drawn area of flesh within 15 % of rest on every tick
  MIN_PX: 1,            // smallest pose change that counts, px at 1x
  ANT_SMALL: 3, ANT_BIG: 12,                   // ticks: anticipation floors
  ANT_ATTACK_MIN: 18, ANT_ATTACK_MAX: 30,      // ticks: an attack's tell, floor and ceiling (R12)
  LATE_MIN: 2, LATE_MAX: 6,                    // ticks a loose part starts after the body
  PAST_PX: 1,           // a loose part passes rest by this much or more
  SETTLE_MIN: 4, SETTLE_MAX: 30,               // ticks after the body stops for a loose part to be back on its rest pixel
  LIFT_PX: 2,           // a swinging foot point's lift mid-swing
  EASE_END: 0.4,        // first and last tick of an eased move: under 40 % of peak spacing
  EASE_MIN_PX: 3,       // moves shorter than this are not scored on easing
  STEADY: 0.1,          // driven iron: middle ticks equal within 10 %
  TIMING_TOL: 0.15,     // measured phases within 15 % of the phase, or 1 tick, whichever is larger
  TWIN_TICKS: 4,        // matching poses or phases allowed for at most 4 ticks running
  NEIGHBOUR_PX: 40,     // two animals of one species this close are neighbours
  STAGE_OUT: 0.2,       // tell: changed px outside the acting part under 20 % of inside
} as const;

/* ---- eases: u in, 0..1 out; u is clamped first ---- */
export const EASE = { LINEAR: 0, SMOOTH: 1, SMOOTHER: 2, IN: 3, OUT: 4 } as const;
export type Ease = 0 | 1 | 2 | 3 | 4;
export function clamp01(u: number): number;          // u limited to [0, 1]; NaN gives 0
export function span(t: number, t0: number, ticks: number): number;  // clamp01((t - t0) / ticks); ticks <= 0 gives t >= t0 ? 1 : 0
export function mix(a: number, b: number, u: number): number;        // a + (b - a) u, u not clamped
export function smooth(u: number): number;           // 3u² - 2u³: flesh moves; peak slope 1.5
export function smoother(u: number): number;         // 6u⁵ - 15u⁴ + 10u³: long moves; peak slope 1.875
export function easeIn(u: number): number;           // u²: falling iron, a door dropping, a wheel tipping
export function easeOut(u: number): number;          // 1 - (1 - u)²: a lift losing speed, a flap swinging open
export function ease(kind: Ease, u: number): number; // dispatch on kind; LINEAR is driven iron's steady rate; unknown kind acts as LINEAR
export function peakSpacing(kind: Ease, px: number, ticks: number): number; // max over k in [0, ticks) of px |ease(kind, (k+1)/ticks) - ease(kind, k/ticks)|: the px moved on the fastest tick (sampled, as the spacing chart sees it); ticks <= 0 gives px
export function pulse(t: number, up: number, hold: number, down: number, kind: Ease): number; // 0..1: ease(kind) up over `up` ticks from t = 0, 1 for `hold` ticks, ease(kind) back to 0 over `down`; 0 outside. Stretches, flicks, slot blinks, a pit brightening

/* ---- squash and stretch that keeps drawn area ---- */
export function keepArea(s: number): number;         // cross scale for a stretch s along the axis: 1 / s; s clamped to [0.5, 2]
export function squashPx(len: number, thick: number, dThick: number): number; // whole px: the length that keeps len x thick when thick changes by dThick px (-2..+2): Math.round(len * thick / (thick + dThick))
export function areaRatio(len0: number, thick0: number, len1: number, thick1: number): number; // (len1 thick1) / (len0 thick0)
export function about(x: number, pivot: number, s: number): number; // scale a coordinate about the contact: pivot + (x - pivot) s
export function drawnArea(data: Uint8Array, stride: number, x0: number, y0: number, w: number, h: number, lo: number, hi: number): number; // cells with lo <= tone <= hi in a box of a tone grid (raster.ts Tones.data, stride Tones.w)
export function areaOk(area: number, rest: number): boolean; // Math.abs(area / rest - 1) <= R14.AREA_TOL + 1e-9 (the epsilon keeps 0.85 and 1.15 inside)

/* ---- one move: anticipation, action, overshoot, settle ---- */
export interface Move { ant: number; act: number; over: number; settle: number; antAmt: number; overAmt: number; actEase: Ease }
export function makeMove(ant: number, act: number, over: number, settle: number, antAmt: number, overAmt: number, actEase: Ease): Move; // ticks integers >= 0; antAmt and overAmt are shares of the move (px / move length), clamped to 0..0.5; once, at creation
export function moveAt(m: Move, t: number): number;  // share of the move at tick t:
//   t <= 0: 0;  0..ant: mix(0, -antAmt, smooth(span(t, 0, ant)));
//   ant..ant+act: mix(-antAmt, 1 + overAmt, ease(actEase, span(t, ant, act)));
//   through over: 1 + overAmt;  then over settle: mix(1 + overAmt, 1, smooth(span(...)));  after: 1
//   (a phase of 0 ticks is skipped; with ant 0 the action starts from 0)
export function moveTicks(m: Move): number;          // ant + act + over + settle
export function movePhase(m: Move, t: number): number; // -1 for t < 0, 0 ant, 1 act, 2 over, 3 settle, 4 done (picks stamps: stretch in 1, squash in 2)
export function jolt(t: number, px: number, ticks: number): number; // iron stop: px for 0 <= t < ticks, else 0. No oscillation. Comb: jolt(t - 34, 1, 2)

/* ---- arcs ---- */
export function liftAt(lift: number, u: number): number; // 4 lift u (1 - u) for u clamped: lift px at u 0.5, 0 at the ends
export function swing(ax: number, ay: number, bx: number, by: number, lift: number, nx: number, ny: number, u: number, kind: Ease, out: Float32Array): void; // a foot or tail tip from a to b: at mix(a, b, ease(kind, u)) plus liftAt(lift, u) along the unit normal n (away from the surface; a floor is 0, -1); writes out[0], out[1]
export function arcAbout(cx: number, cy: number, r: number, a0: number, a1: number, u: number, kind: Ease, out: Float32Array): void; // a = mix(a0, a1, ease(kind, u)) rad; out[0] = cx + r cos a, out[1] = cy + r sin a (wheels, hinged edges, a hub tipping about its pivot)

/* ---- overlap and follow-through ---- */
export function stagger(k: number, step: number, jitter: number, seed: number): number; // start delay in whole ticks for part k (k, step, jitter integers >= 0): k step + min(jitter, floor(hash2(seed, k) (jitter + 1))); step 2..6 for loose parts (R14), 1..2 for plate joints and raft leans
export interface Lag { buf: Float32Array; head: number }
export function makeLag(maxTicks: number, v0: number): Lag; // a ring buffer of maxTicks + 1 past values, filled with v0; once, at creation
export function lagged(l: Lag, x: number, ticks: number): number; // push this tick's x, return the value from `ticks` ago (clamped to 0..maxTicks; 0 gives x). Call exactly once per tick
export const FOLLOW = {    // [f Hz, z, r] presets for spring.follower; lag = 60 z / (π f) ticks
  TAIL:  [2.5, 0.45, 0],   // lag 3.4 ticks, overshoot 20 %, 2 px to 0.5 px in 12 ticks
  PLUME: [2.5, 0.35, 0],   // lag 2.7, overshoot 31 % (thin 1 px parts; CREATURES 3.1's f 3, z 0.3 lags 1.9: too early for R14)
  SAC:   [2, 0.6, 1.2],    // CREATURES 3.1: swells past, then settles
  KEEL:  [1.5, 0.3, 0],    // CREATURES 2.1: a pendulum
  BOB:   [2.5, 0.35, 0],   // CREATURES 2.1: the Float's hull following the line
  WIND:  [4, 0.6, -0.4],   // DO NOT USE: measured 0 px of wind-up on a step, a ramp and a smooth move. Wind-ups come from moveAt (R14). The kit's owner removes or corrects this preset in round 2.
} as const;
export function preset(p: readonly number[], y0: number): Follower; // follower(p[0], p[1], p[2], y0); once, at creation
export function lagTicks(f: number, z: number): number;      // 60 z / (π f): how many ticks a follower trails a steady move
export function overshootShare(z: number): number;           // exp(-π z / √(1 - z²)) for 0 <= z < 1, else 0 (step response, r = 0)
export function settleTicks(f: number, z: number, fromPx: number, toPx: number): number; // 60 ln(fromPx / toPx) / (2π f z): ticks for the swing's envelope to fall to toPx

/* ---- twins and individuals ---- */
export function personal(seed: number, k: number, base: number, spread: number): number; // base (1 + spread (2 hash2(seed, k) - 1)), not rounded: an individual's own period or rate; spread clamped to 0..0.3
export function phase0(seed: number, k: number): number;     // hash2(seed, k + 7919), 0..1: an individual's own starting phase
export function nextAt(prevTick: number, seed: number, k: number, minT: number, maxT: number): number; // the tick of the next alive detail: prevTick + minT + min(maxT - minT, floor(hash2(seed, k + prevTick) (maxT - minT + 1)))
export interface Twin { run: number }
export function makeTwin(): Twin;                            // { run: 0 }; once, at creation
export function twinTick(w: Twin, a: number, b: number, tol: number): boolean; // call once per tick with two mirrored measures (knee offsets, gait phases): run += 1 if |a - b| <= tol, else run = 0; returns run > R14.TWIN_TICKS
export function untwin(a: number, b: number, minGap: number, period: number): number; // returns b moved the least (either way) so that the cyclic gap between a and b over `period` is minGap or more; b unchanged if it already is
```

Notes for the builder. `moveAt` is for both the sim (a Float's dart, which may change what it does)
and pose layers (the player's, which never change the sim). For the player, never feed a `move` or a
`pulse` into translation. `jolt` and the LINEAR ease are how iron stops; `smooth` is how flesh moves.
Unit tests: `moveAt` hits -antAmt at t = ant, 1 + overAmt at t = ant + act, and 1 at the end;
`squashPx(20, 6, -2) = 30`, `squashPx(20, 6, -1) = 24`; `areaOk` true at 0.85 and 1.15, false at 0.84
and 1.16; `peakSpacing(SMOOTH, 8, 6)` = 1.93 within 0.01; `pulse` is 0 at t = -1 and at
t = up + hold + down; `jolt(1, 1, 2) = 1`, `jolt(2, 1, 2) = 0`; `lagTicks(2.5, 0.45)` = 3.44 within
0.01; `twinTick` true on the 5th matching tick; `stagger` stays in [k step, k step + jitter] over
10,000 seeds; `swing` lifts exactly `lift` px at u 0.5; `untwin` leaves a gap of minGap or more over
1,000 random pairs; every function returns the same output twice from the same input.

## 7. The principles sheet

One sheet per animal per action in section 3 (`principles/<animal>-<action>.*`), staged with that one
animal in view, one frame per tick, from 6 ticks before tick 0 to 12 ticks after the action's last
key pose (cycles: two whole cycles). The route is fixed by the round's interfaces document: a rig writes its tracked points in `draw()` with
`env.motion.put(TRACK.<kind>, wx, wy)` while `env.motion.on` is set and `env.motion.id` is its own creature
(the player is id 0), and the capture tool reads them from `game.motion` (`MotionTrace` in `contracts.ts`).
The rig exposes its tracked points through the debug API (body
centre, head, tail tip, each foot or pad, the acting part's box, the Stud's slot spring value, and for
the Lintel each knee, the beam and the comb's hem); measure from those or from the dynamic layer's
pixels, whichever is exact. Changed-pixel counts are of that animal's own drawing plus the rings and
drips it writes, never the water's or the room's own motion.

**Measures.** A part **starts** on the first tick its rounded position differs from its value on
tick -1. It **stops** on the last tick its rounded position changes; it is **settled** from then. It
**passes rest** when its rounded offset from rest has the opposite sign to its offset during the
action. **Start delay** = part's start minus the body's start. A key tick or phase passes when its
error is within max(1, 0.15 x the designed phase length) ticks.

1. **Onion skin.** The dynamic layer of consecutive ticks over the still room, older ticks dimmer, at
   4x; beside it the same at 1x in greyscale. Tracked points drawn as 1 px paths, with each path's
   straight chord and the largest distance from it in px.
2. **Spacing chart.** Per tracked point, per tick: displacement along the action's axis (signed,
   positive in the action's direction) and its per-tick spacing; the Stud's slot value as its own
   line. PNG and JSON. Phases marked from the timing table; start, stop and the pass of rest marked
   per part.
3. **Volume chart.** Per tick: drawn area of flesh, drawn area of iron (apart), bounding box w x h,
   pixels changed since the last tick (inside the acting part and outside it, as section 3 names
   them), and the largest contrast (L* difference against the backdrop) of the main action and of
   each secondary. PNG and JSON.
4. **Timing table.** Each key pose of section 3: the designed tick, the measured tick, the error in
   ticks and as a share of its phase, pass or fail (the tolerance above). Holds measured like moves.
5. **Key poses.** A 1x greyscale still of each named key pose with its outline difference from rest in
   px. The rest pose stands beside the animal's crop of `refs/ref-5-creatures` at 1x; it passes when
   its bounding box is within 10 % of the crop's in width and in height and has the same parts in the
   same order. The model sheet has one pose per animal, so other key poses are judged against the rest
   pose, not the sheet. Where the sheet breaks R11 (the Lintel's strands, the Shutter's smooth curve),
   R11 wins.
6. **Twin log.** For each pair of limbs (and each pair of neighbours of one species within 40 px): the
   longest run of ticks with matching poses or phases (`twinTick`, tolerance 0.5 px or 1 tick of
   phase), and for left and right pairs at rest, the smallest difference in px on any tick.

Which of these the critic reads for each principle:

| # | Principle | Reads |
| --- | --- | --- |
| 1 | Squash and stretch | Volume chart (area, box); key poses |
| 2 | Anticipation | Spacing chart (the other way first, its tick count); timing table |
| 3 | Staging | Onion skin at 1x greyscale; volume chart's changed pixels inside and outside the acting part; key poses' outline difference |
| 4 | Straight ahead and pose to pose | Key poses; timing table; two sheets of one action side by side |
| 5 | Follow-through and overlap | Spacing chart, body against each loose part (start delay, pass of rest, settle, stop ticks) |
| 6 | Slow in and slow out | Spacing chart (peak position, end ticks against peak; steady middle for iron) |
| 7 | Arcs | Onion skin with tracked paths and chord distances; spacing chart of the lift |
| 8 | Secondary action | Onion skin; volume chart's changed pixels and contrast per part |
| 9 | Timing | Timing table |
| 10 | Exaggeration | Key poses at 1x greyscale |
| 11 | Solid drawing | Volume chart; twin log; onion skin (feet, islands, solids) |
| 12 | Appeal | Every sheet of the animal, read cold |

## 8. Answers to the author's questions, and points for the lead

**Answered here (the lead may overrule; until then builders and critics work from these answers):**

1. **Player physics against R14's wording.** The code wins. R14's own sentence says "the player's
   physics stays as it is"; its figures in brackets misquote it (run reaches 56 px/s after 0.12 s of
   acceleration, about 7.2 ticks, not 6; air time 27.9 ticks, landing on t28, not 27). Nothing in
   this file changes the physics. **For the lead:** correct R14's brackets to "jump apex 14.08 px on
   tick 14, landing on tick 28; run 56 px/s after 0.12 s".
2. **Pixels, not percentages.** Confirmed, and widened: on any dimension under 10 px, 1 px meets R14's
   15 % (section 2, Units). It covers the Float's 7 px width too, where 1 px is 14 %.
3. **The researcher's pass figures** (settle, ease ends, tell spill, twins) stay in this file, in
   section 2 and in `kit/motion.ts`'s `R14` constant, so there is one home for every number.
   `CRITICS.md` 2.9 already sends the critic to this file's tables. Changed on review: settle is
   4 to 30 ticks after the body stops (was 10 to 30), because a 1 px plume at f 2.5, z 0.35 is back
   on its pixel in about 8 ticks and that is right for a 1 px part; the floor of 4 only forbids a
   part that snaps back as if glued. Damping 0.3 to 0.7 is confirmed: the existing keel and bob
   followers run at 0.3 and 0.35. **For the lead:** optionally add one line to `CRITICS.md` 2.9
   ("thresholds: `MOTION.md` section 2").
4. **The Stud is iron.** Confirmed: R14 names bolts, and a 5 x 5 shell has no pixels to squash
   (1 px of 5 is a fifth of the animal). Squash is scored at the slot, arcs on the fall. Changed on
   review: the draft's clamp anticipation slid the light core toward the stimulus, and the graze slid
   it to and fro. A light moving inside a slot to look at something is a pupil (R14 12, R12's
   "never a pair of eyes"), so both are removed. The clamp's anticipation is now the slot flaring
   across the whole head (new WIDE stamp, same outline); the graze's secondary is a falling crumb.
5. **Changed numbers** (each needs `CREATURES.md` corrected to match; listed for the lead's
   agreement):
   - Float dart: 17 ticks (3 + 6 + 2 + 6; peak 116 px/s), against CREATURES 2.1's 6 px in 4 ticks
     (peak 90). Startle darts 15 ticks each, back to back, as the 0.25 s spacing already gave.
   - Float pad step: 6 ticks with a 2 px lift (`float.ts`: 4 ticks, straight).
   - Lintel tell: 28 ticks (TELL_T 22, R12 allows 30); the hit test moves to tick 34. Rings on t6 and
     t18 (the draft said t0, against R12's "on the first flash"); the beam's 2 px rise starts t6, so
     the tell shows in light (t0) before the body.
   - Lintel comb lift: LINEAR (now smooth).
   - Lintel step re-indexed so tick 0 is the anticipation (same 60 ticks, same 12 px/s).
   - Lintel knees: the loaded leg's knee 1 px straighter at every hold (no mirror-image stilts).
   - Stud hop period: personal 18 to 22 ticks (HOP_TICKS 20 for all), with a 1-tick untwin between
     neighbours; the rim jolt lasts 2 ticks (1 tick is under the 2-tick floor of section 2, Units).
   - Stud fall: 20 px/s sideways, drawn SIDE_SHUT, never rotated.
   - Stud: a WIDE slot stamp (clamp anticipation), no core slide.
   - The player's diagonal leg pairs land 1 tick apart; its hips dip once a stride, not twice.
     (Superseded by R16: the pairs plant two ticks apart, `PAIR_LAG` 2, item 18.)
   - Gill plumes: FOLLOW.PLUME f 2.5, z 0.35 (CREATURES 3.1: f 3, z 0.3, which lags 1.9 ticks, under
     R14's 2).
   - Turnkey prowl: the hub stops with a 2-tick `jolt`, not a follower that settles in 20 (iron does
     not wobble). Shutter strike tell: 18 to 24 ticks (was 12 to 18).
6. **"A comb's sway"** (R14 5) is confirmed as the whole rigid comb running 1 px past its stop along
   its guides and back (`jolt`), on the drop, the lift and each landing; never rotating against the
   beam, never a tine alone (R11). Lane S1's "small sway" means exactly this; anything else is an R11
   fail.
7. **Timing tolerance.** Confirmed: 15 % of the designed phase or 1 tick, whichever is larger (a 3-tick
   phase cannot be measured to 0.45 ticks).
8. **Research hosts.** Not needed. The twelve principles are craft knowledge; every number in this
   file is this file's own and is measured on our rigs, not quoted from a source. No sourced statement
   carries a rule here, so nothing waits on the full texts. Open those hosts only if a later document
   quotes one of them as authority.

**Ruled by the lead** (`RULINGS.md` R14, "Rulings on `MOTION.md`'s open points"):

9. **Attack tell floor.** Confirmed: 18 to 30 ticks, light or water first.
10. **Player foot lift.** Confirmed: the foot point lifts 2 px; the drawn stub shows at most 1 px of
    daylight under the belly.
11. **Round 1's fix list.** The player blinks: it has one eye pixel on its model sheet, a 1 px blink
    is the plainest sign of life at this size, and it is not a face (the art bible forbids paired
    eyes, not this). The idle row above carries it. The Stud's sliding core stays out: a light that
    moves inside a slot is a pupil. `STATUS.md` lists it as not built, with this reason.
12. **Helpers.** `nextAt` is capped as now written in section 6. `FOLLOW.WIND` is not to be used.
    Keep helper calls on hot paths small and of one shape: a number that leaves a call the engine
    does not inline costs 16 bytes, and round 2 measures allocation per tick.

13. **The Stud's hop anticipation** (3.3) does not apply while R12 keeps a creeping Stud shut: a
    shut bolt has no slot to narrow. The hop is scored on its ease, its 2-tick jolt and its untwin
    (the lead's ruling, R15, "After the light builder's pass").
14. **A strike can miss** (R15): Floats under a Lintel dart away on the tell's second flash; those
    within 10 px of the comb's middle when it lands are caught.

**Ruled by the lead in round 3** (`RULINGS.md` R16; the numbers as built):

15. **The comb is rigid with the beam.** When the beam tilts the comb tilts with it, drawn by
    shifting whole columns (`combShear` in `species/lintel.ts`), never by rotating pixels, so no
    wedge opens at the soffit. The drop takes the build's numbers: the comb slides 20 px on its
    guides in 6 ticks while the beam sinks 22 px, the sink ending with the slide on t34; the hem
    stops dead on its tick (no creep after it; the settle is the 1 px jolt). This replaces section
    4's round-2 row (46 px in 6 ticks). The knees take the blow after the beam: one out on t37, the
    other on t39 (3.4).
16. **A sat Stud breathes.** Every 3 to 8 s (seeded, never in step with a neighbour) a shut, sat Stud's
    slot cracks to a dark slit for 4 to 6 ticks and shuts; no two within 12 px crack together, so it
    is not an eye (`STUD.BREATH0`-`BREATH1`, `BREATH_T0`-`BREATH_T1`, `BREATH_PX`). It is its life
    sign at rest beside the bite and the crumb.
17. **Spacing is scored on screen.** A move too short to show an ease on whole pixels (fewer than four
    distinct steps) is scored on its simulated spacing instead.
18. **The player's diagonal pairs plant two ticks apart** (`PAIR_LAG` 2; item 5 said one), so the twin
    log does not count them, and two feet that are both planted are not twins either (a planted foot
    moves against the body exactly as the other does). 3.1's row 11 still says one tick; its owner
    corrects it.
19. **The Stud's climb at the knock** hops at half its personal period, about 10 ticks a hop (R14 9:
    alarm shortens holds, never an attack's anticipation); a count arrives when a body's walk would
    have. A pried-off Stud falls without turning, thrown 20 px/s toward the pull, and lands with a
    1 px bounce, so 3.3's Arcs row (7) is met on the fall. (3.3 is the ecology and Stud builders'
    to fill with these numbers.)
20. **Only the official capture set counts.** A sheet that fails to show an action that exists is a
    failed capture. The motion critic writes its three words for each animal before opening
    section 3.
21. **Hardware rows built in round 3** (section 4): the flywheel turns one revolution per beat on the
    crosshead's crank (`crossTurnTicks(iv)` = min(iv - 15, 96) ticks; 93 against 96 at a 1.8 s beat,
    inside the 15 % tolerance), stopping with its crank toward the crank rod; the crosshead warns
    14 ticks before each beat (`CROSS.PRE`) and carries its rider down as well as up.
22. **Keys measured on round 3's new sheets** (the capture builder's report, on each sheet's own tick
    count): the player's bite nick on
    t33; the swim burst's drawn length back by t24; the Float's sink down on t25; the Lintel's
    tell-strike beam sunk at t50 and first knee out at t35. The scenarios' keys for the Lintel were
    then set to the design's ticks (the beam sunk on t34, the knees on t37 and t39); the sheet's t50
    and t35 are recorded here as measured, not as a change to 3.4, and the next capture checks
    them against 3.4.

