# Round 2: the captures after the polish pass, and what is known to be wrong

This is the index for the six critics (`CRITICS.md`). One command made the set:
`node tools/ecosystem-world/capture.mjs all --name round-2` (seed 1, from a clean build), run by the
integrator (I3) after the polish pass's eight builders (A1 light, Mo1 motion, A2 rooms, T3 tools, F1
flood, Eco1 ecology, X1 crosshead, Mo2 timing). **Every step ran: 131 checks pass and 1 fails (the
measured rubric).** Before the polish pass the set had 125 pass and 3 fail.

The set is in [`../../captures/round-2/`](../../captures/round-2/) (not in git). `summary.txt` lists
every step and check; `rounds.txt` sets round 1, the set made before the polish pass and this set
side by side. The pre-polish set's numbers are kept in `I2-captures/pre-polish/`; the integrator's
working files (three soaks, the rubric measured the old way, both run logs) are in `I3-recapture/`.
The builders' own folders are the capitalised subfolders (`A-architect/` to `Y2-movement/`).

Critics: **AD** art direction, **CM** creature motion, **EB** ecosystem behaviour, **WD** world
design, **PF** performance, **RR** repo rules.

## How the stills are staged and measured (read this first)

- The world starts at cycle 0, t 200 (the ebb); the opening stock is placed at the first low slack.
  Every room still, ember still, strip, map and compare is taken **from the seed**: the sim runs to
  cycle 1 at the still's tide, the tide is pinned, the view cuts to the room with the player on its
  scenario tile, and the sim settles 120 ticks. No spawn: the animals stand where the sim put them.
- The ref-2 compare is staged as ref-2 is (R15): cycle 1, t 80.5, the line 2 px over r12's lid.
- **The rubric now measures each still on the row of the reference it shows (R12, R15).** These
  are tool changes in `measure.py`, made in this pass:
  - a bottom-row room flooded past its soffit whose tank is lit from its lid (W4/W5 at 1 % of the
    frame or more) is measured on ref-2's flood row, with the crown pockets' line checked as on
    the deep row. The deep row is kept for a still with no lit band (an ember under the line).
    This moves r02, r12, r22 and r32 at mid and high tide from the deep row (middle band 12-30 %)
    to the flood row (25-40 %);
  - a tidal still put on the flood row whose line has not yet risen into the frame is a low-tide
    picture and is measured as one (r01-mid, r21-mid, r21-t70);
  - r00 is measured as an upper-works room (R12), not on the den row;
  - the den row is measured on the den region only (R12): the ref-4 compare's value and emitter
    checks are taken over den D2's region (`Bakery.denMask`, bake/bake.ts `denRegion`), 3006 px.
  The same stills measured the old way are in `I3-recapture/rubric-old-method.txt`.

## The captures (`captures/round-2/`)

| Capture | What it shows | For |
| --- | --- | --- |
| `compare-ref1-r11.png` … `compare-ref6-r02.png` (5) | r11 low, r12 at flood (t 80.5, glow 0.55), r20, r21 high (den D2), r02 low, each at 4x beside its reference. Rubric in `.txt`; the engine still is `-engine.png` | AD |
| `rNN-low/mid/high.png` (36) | every room at low (t 20), mid-flood (t 90) and high tide (t 157), from the seed; `.json` holds meta, counts, hash | AD, WD, EB |
| `rNN-low/high-lightsoff.png` (24) | the same with food, organ and gut light off | AD |
| `r31-t195`, `r22-t30`, `r22-t40`, `r21-t70`, `r21-t110` | timed routes: r31's ebb spill, r22's clack before and after the knock, r21 in the flood | WD |
| `ember-rNN-low/high.png` (24) | the player at an ember (glow 0.05), in air at low tide and under the line at high tide | AD |
| `map-low.png`, `map-high.png` | all twelve rooms as one map (`@2x`), from the seed | WD, AD |
| `strip-r02.png`, `strip-r11.png` | one room at five tide heights | AD, WD |
| `timelapse-*.png` | one cycle in 12 frames for r02, r11, and r30 and r31 from the knock | EB, WD |
| `knock-r11`, `knock-r31` | check 4: which animals change behaviour before the water rises | EB |
| `overlay-senses-*`, `overlay-abstract-*` | the sense overlay and log, the honesty cases, the unwatched world and the census map | EB |
| `enter-r11*` | check 6: bodies on entering r11 and on returning | EB |
| `moments.txt`, `moments/` | CREATURES 5's ten moments watched unprompted over three tides in r11 and r31 | EB, CM |
| `walk.txt`, `walk/` | real input across every link both ways at low and high tide, the dens and the secrets | WD |
| `sheet-player-*.png` (11) | run, jump, climb, climb masonry, swim, sneak, curl, fall and land, eat and pry, idle 8 s | CM |
| `sheet-float-raft/wall/startle/doze/sink.png` | the Float: on its line, by a wall, startled, dozing, sinking | CM |
| `sheet-stud-graze/hop/clamp.png` | the Stud | CM |
| `sheet-lintel-*.png` (12) | wade, walk, r31's steps, frame, ordered strike, strike-eat-lift, an unprompted strike (new staging, below), roost, sleep, come down, duck | CM, EB |
| `sheet-crosshead-stroke.png`, `crosshead/` | **new**: r21's crosshead, one stroke frame by frame from the beat (2x, 26 frames) | CM, WD |
| `principles/` | R14 sheets for 16 actions: onion skin, spacing, volume, timing against designed ticks, key poses beside ref-5 | CM |
| `rubric.txt`, `rubric.json`, `measure-vs-eblib.txt` | measure.py on all 80 final stills; measure.py agrees with eblib on every reference | AD |
| `flicker-rNN-run1/2.png` | frozen and live flicker for r11, r02, r20, r00 | PF |
| `bench.txt`, `bench.json` | r11 at low slack, mid-flood with a Lintel striking, the ebb, the rebake after a reseed, the cut r11 to r21, boot, the death skip | PF |
| `determinism.json`, `determinism-final.png` | two pages and Node over 153 hashes through r00, r10, r11, r21, r01 | PF, EB |
| `phone.txt`, `phone/`, `failures.txt`, `failures/` | six sizes at real pixel ratios; the four failure panels | RR |
| `soak.txt`, `events.log`, `validate.txt`, `rounds.txt` | the 20-tide soak (seed 1), the Node event log, the room validator, round against round | EB, WD, PF |

## The images in this folder (for the owner; 12 palette PNGs, 500 KB)

| Image | What it shows |
| --- | --- |
| `I3-compare-ref1-r11.png` … `I3-compare-ref6-r02.png` (5) | each compare sheet after the polish pass, the engine left, the reference right |
| `I3-map-low-and-high.png` | the whole map at low and at high tide |
| `I3-r12-flood-before-after-ref2.png` | r12 at flood before the polish pass, after it, and ref-2 (2x) |
| `I3-lintel-rest-and-strike.png` | r11's Lintel at rest, its tell and its strike, unprompted |
| `I3-principles-lintel-tell-strike.png` | the best principles sheet: the tell and strike's key poses on their designed ticks (5 of 5) |
| `Eco1-ecology-census.png` | Float census over 20 tides, three seeds, before and after the polish pass |
| `I3-phone-844x390.png` | the phone in landscape, in play |
| `I3-crosshead-stroke.png` | r21's crosshead through one stroke |

## Results in brief (this set, beside the set made before the polish pass and round 1)

- **Capture steps**: every step ran; 131 pass, 1 fail (the rubric). Before: 125 pass, 3 fail (the
  rubric and the Float doze and sink sheets). The doze, sink and unprompted-strike sheets all stage.
- **Rubric, all 80 stills**, measured by the rulings (above): 50 pass every check, 1171 checks
  pass, 44 fail (mid band 24, emitters 10, below L* 12 8, above L* 50 2). Measured the old way:
  61 pass, 23 checks fail. Before the polish pass (old way): 42 pass, 47 fail.
- **Rubric, round 1's still set** (36 of its 39 stills exist now): 25 pass every check, 17 checks
  fail by the rulings; 29 pass and 9 fail the old way. Before the polish pass: 24 pass, 16 fail.
  Round 1: 0 pass, 70 fail.
- **Compares**: ref-1, ref-2, ref-3 and ref-6 pass every check (ref-2 failed emitters at 0.41 %
  before). ref-4 fails three value checks on the den region (30.4 % under L* 12, want 75; 46.8 %
  in L* 18-50, want 0-15; 17.2 % over L* 50, want 1); see fault 2.
- **Bench** (SwiftShader; it compares rounds, not phones), low / flood / ebb:
  - CPU median 0.6 / 0.7 / 0.4 ms (before 0.5 / 0.6 / 0.4; round 1 0.6 at low); p95 1.0 / 1.2 /
    0.7 (before 0.8 / 0.9 / 0.7); max 7.4 / 3.1 / 2.3 (before 7.0 / 2.3 / 9.1); frames over 3x the
    median 5 / 5 / 2 of 600 (before 4 / 4 / 4).
  - Sum of 1 s CPU means 0.65 / 0.76 / 0.45 ms (before 0.55 / 0.60 / 0.49; round 1 0.33 / 0.50).
  - Heap 29.8 / 25.9 / 7.9 KB a frame (before 25.8 / 26.4 / 8.8; round 1 22.7). Rebake after a
    reseed: 104 KB a frame, background worst frame 3.3 ms (before 98 KB, 3.5 ms; limit 4).
  - The cut: 2.7 ms (before 1.6, round 1 2.0); 0 room bytes on the cut frame and the two after.
  - Death skip worst frame 5.3 ms (before 5.5; round 1 647). Boot longest task 77 ms (before 56;
    round 1 1200). Main `index-*.js` 10.3 KB (unchanged); game chunk 513 KB (before 483).
- **Flicker**: 0 % frozen in r11, r02, r20, r00; live at most 0.0045 % (r11; limit 0.05).
- **Determinism**: page A = page B = Node over 153 hashes through five rooms with animals.
- **Soak**, 20 tides, seeds 1 / 2 / 3: PASS, same hashes on the repeat (final dc818c08, 7bcdcdaf,
  c959faaa). Releases: Float 0/0/0, Stud 0/0/0, Lintel 0/0/0 (before: Lintel 1/0/0). Float births
  against deaths 21/18, 24/20, 20/20 (no starvations but one); Floats 35-43 (before up to the 60
  ceiling, with 120,000 migrations); migrations 659-739 a run; no Lintel dies; Lintels walk to the
  roost and back every tide (19 of 19).
- **Walk**: 88 of 88 legs arrive (before 86 of 86).
  **Knock**: 16 of 16 in r11 react before the water, 12 of 14 in r31 (before 15/15, 13/14).
  **Enter**: 14 bodies on entering r11 and 14 on returning.
- **Moments**: 5 of the 7 buildable moments seen unprompted (1, 2, 3, 9, 10).
- **Principles**: keys on their designed ticks: player run 7/7, stop 6/6, turn 4/5, jump 6/6,
  climb 2/2, swim 2/2, idle 2/2, curl 3/3; Float dart 8/8, knock wave 1/3; Stud hop 2/2, clamp
  3/5; Lintel step 6/7, tell and strike 5/5, lift 4/4, duck 1/2.
- **Phone**: no target under 40 px at any size, in play, menu or Controls; 667 x 375 @2 shows the
  picture at 480 x 270, 568 x 320 @2 at 320 x 180.

## What the integrator changed in this pass

- `core/sim.ts` passes the bake to `eco.sproutsLit`, so a sprout counts in R6's biomass only once
  its light group is painted and solved (R13; A1's and Eco1's request).
- `measure.py`: the rows of R12 and R15 above. `CaptureMeta.denMask` and `Bakery.denMask` give it
  the den region.
- `capture.mjs`: a crosshead stroke step (X1's request); a sheet's natural start may name a seed and
  a cycle; `rounds.txt` has a pre-polish column; a den room's stills are written as upper-works.
- `scenarios.json`: the unprompted strike is staged at cycle 3 (under R13's economy the watched r11
  Lintel is not hungry at cycle 1's low slack on seed 1); Mo2's measurement proposals for the idle
  anchor (the landing tick), the turn's tail row, the dart's anticipation and keel window and the
  duck's anchor and window; the Stud hop's slot row is dropped (R15).

### Requests answered and not built

- player.ts carrying a rider on a sinking deck, and PlayerView publishing the collision box (X1):
  round 3. Changing the carry changes the player's physics on every mover and the walk's routes.
- MOTION.md 4's crosshead row (X1's added sag and top knock): for the lead to confirm.
- A string rising from a machine's top edge and a larger volute (F1): round 3 (R15).
- The debug API reading string tips (T3); a twin log that compares mirrored poses (Mo2); the release
  in BodyPose (Mo2); re-staging the Float knock wave and the Stud clamp on a visible grazing Stud
  (Mo1, Mo2); measuring the Lintel step's drop from contact (Mo2): round 3.
- ART_BIBLE.md sections 3 and 6, ENGINE.md: still describe the tank as dying with depth; the
  engine follows R15. They are the lead's documents.

## Known to be wrong or missing (what a strict critic will find)

1. **AD: the drowned row at flood is short of middle values.** Measured on ref-2's row as R15
   asks, r02, r22 and r32 at mid and high tide have 18-23 % in L* 18-50 (want 25-40), and so do
   r02's strip heights. Only r12 passes. Their far halls stay in K (R15: no opening to the sky),
   so the far water that lights r12 is not there. r22 also fails at low tide (19.5 %).
2. **AD: ref-4 and the den row.** Measured on the den region only, D2 with the player at glow 1 is
   far brighter than the den row allows (17 % over L* 50). ref-4's own den is a whole frame, so the
   rule and the reference measure different things; the lead should look at it.
3. **AD: r00 measured as upper works (R12)** fails all three value checks and the emitter floor
   (88 % under L* 12, 8.6 % mid, 0.10 % emitters). It was drawn to the den row.
4. **AD: emitters** sit on the 0.5 % floor in ember-r02-low, ember-r31-low, ember-r12-high and
   ember-r20 (0.47-0.50 %). r10's ember stills fail the upper row's dark and mid bands; r11-mid is
   0.44 points over the flood row's limit above L* 50.
5. **AD: r12 at flood beside ref-2** has the composition but no strings under the Floats, a smaller
   volute without ref-2's flange rows, and no snake-like silhouette of a hunter (ref-2's Shutter
   is not in the game).
6. **CM: the Lintel's comb at rest** still reads as separate bars with a ragged hem
   (`sheet-lintel-strike-unprompted.png`, first frames); R12 asks for one plate.
7. **CM: the Stud clamp sheet shows no clamp**: the staged Stud is too small and dark to read, and
   the principles clamp hits 3 of 5 keys. The hop's slot anticipation is ruled out (R15).
8. **CM: timing misses**: the duck's lowest point and its 1 px rise, the Float knock wave's
   18-tick spacing (1 of 3 keys), the turn's tail row, the Lintel step's drop (t41 against t43).
9. **EB: strikes are rare.** The watched r11 Lintel struck 3 times in 6 tides on seed 1 (R15 asks
   about one a low slack); the unprompted strike sheet had to be staged at cycle 3. Moments 4 and 7's
   second half (Studs converging on a light-fall) were not seen.
10. **EB: Stud starvation** is concentrated in r32 (8 of 14, 10 of 11, 3 of 6 deaths on the three
   seeds).
11. **PF: the frame cost rose in the polish pass.** CPU means are 18 % (low) and 26 % (flood) above
   the pre-polish set and over ENGINE 3.3's 0.55 ms; p95 and frames over 3x the median rose; the
   cut frame is 2.7 ms against 1.6; GC drops a second doubled; the game chunk grew 6 %. Both runs
   of this code (`I3-recapture/pre-run-summary.txt` and this set) agree, so it is the builders'
   drawing and simulation work, not noise. Not yet found.
12. **WD: a rider on r21's crosshead** is not carried down: the deck drops away and the rider falls
   0 to 3 px back onto it, briefly unable to jump. The flywheel in r20 is not animated.
13. Nobody has run the bench on a phone yet (R8).


## Addendum by the lead, after the recapture

`measure.py` and `capture.mjs` were corrected on two measuring rules (`RULINGS.md` R15, "Measuring,
corrected after the recapture") and the rubric step was run again on this set: **62 of 80 stills
pass every check; 20 checks fail** (middle band 9, emitters 5, above L* 50 4, below L* 12 2). The
figures for the rubric earlier in this file were made before that correction. What still fails:
r22 at low tide and r02's rising-tide strip (middle band), r10's ember stills, five ember stills
on the 0.5 % emitter floor, r00 just over the den row's limit above L* 50 (1.15 to 1.17 % against
1), and r11 at mid tide (3.44 % against 3). The ref-4 compare is now measured as the room it is
(r21 at high tide); the den in it is for the eye (R15).
