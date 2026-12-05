# Round 2: the captures, and what is known to be wrong

This is the index for the six critics (`CRITICS.md`). One command made the round's captures:
`node tools/ecosystem-world/capture.mjs all --name round-2` (seed 1, from a clean build). Every step
ran. 125 checks passed and 3 failed: the measured rubric, and the Float doze and sink sheets, below.
The set is in [`../../captures/round-2/`](../../captures/round-2/). `summary.txt` there lists every
step and check, and `rounds.txt` sets this round's numbers beside round 1's. The capture set is
not in git (about 30 MB). The builders' own working folders are the capitalised subfolders there
(`A-architect/` to `Y2-movement/`).

The twelve images in this folder are for the owner. Each is a palette PNG, 484 KB in all.

Critics: **AD** art direction, **CM** creature motion, **EB** ecosystem behaviour, **WD** world
design, **PF** performance, **RR** repo rules.

## How the round-2 stills are staged (read this first)

The world starts at cycle 0, t 200 (the ebb). The opening stock is placed at the first low slack,
4200 ticks in. Also, R13 says a count that arrives while its room is on screen waits for the next
cut. So a still taken straight after a reseed at a pinned tide shows empty rooms. The first run of
this set had 1 to 5 bodies a room, where round 1 had 10 to 23. Round 2 therefore takes every room
still, ember still, strip, map and compare **from the seed**: the sim runs to cycle 1 at the
still's tide, the tide is pinned, the view cuts to the room with the player on its scenario tile,
and the sim settles 120 ticks. There is no spawn, so the animals stand where the sim put them. The
motion sheets, the flicker runs and the time-lapses work as before.

## The round's captures (`captures/round-2/`)

| Capture | What it shows | For |
| --- | --- | --- |
| `compare-ref1-r11.png` … `compare-ref6-r02.png` (5) | r11 low, r12 at flood (t 84, glow 0.55), r20 low, r21 high (den D2), r02 low, each at 4x on the left beside its reference on the right. The rubric for both is in `.txt`, and the engine still is `-engine.png` | AD |
| `rNN-low/mid/high.png` (36) | every room at low (t 20), mid-flood (t 90) and high tide (t 157), from the seed. `.json` holds the meta, the counts and the hash | AD, WD, EB |
| `rNN-low/high-lightsoff.png` (24) | the same with food, organ and gut light off (what light is left) | AD |
| `r31-t195`, `r22-t30`, `r22-t40`, `r21-t70`, `r21-t110` | timed routes: r31 in the ebb spill, r22's clack before and after the knock, r21 in the flood | WD |
| `ember-rNN-low/high.png` (24) | every room with the player at an ember (glow 0.05), in air at low tide and under the line at high tide | AD |
| `map-low.png`, `map-high.png` | all twelve rooms as one map, 1280 x 540 (`@2x`), from the seed. At high tide the Lintel roosts in r30 | WD, AD |
| `strip-r02.png`, `strip-r11.png` | one room at five tide heights (r02: t 20, 58.5, 67, 78, 157; r11: t 20, 104, 110, 118, 157) | AD, WD |
| `timelapse-r02/r11.png`, `timelapse-r30/r31-from-knock.png` | one cycle from the seed, 12 frames each; `.json` gives the tick, tide, phase and creatures of every frame | EB, WD |
| `knock-r11.png/.txt`, `knock-r31` | check 4: which animals change behaviour before the water rises, tick by tick | EB |
| `overlay-senses-r11/r31*` | the sense overlay and its log (600 ticks), and the two honesty cases (player dark and still, player lit and moving) | EB |
| `overlay-abstract-*.png` | the unwatched world: three rooms and the census map of all twelve | EB |
| `enter-*` (in `summary.txt`) | check 6: bodies on entering r11, and again on returning | EB |
| `walk.txt`, `walk/` | real input across every link both ways at low and high tide, the dens and the secrets | WD |
| `sheet-player-*.png` (11) | run, jump, climb, climb masonry, swim, sneak, curl, fall and land, eat and pry, idle for 8 s | CM |
| `sheet-float-raft/wall/startle.png` | a Float on r11's east line; the Float nearest a wall; the startle as the lit player drops in | CM |
| `sheet-stud-graze/hop/clamp.png` | Stud grazing, hopping, clamping | CM |
| `sheet-lintel-*.png` (11) | wade, walk, r31's steps, frame, the ordered strike, strike-eat-lift, an unprompted strike, roost, sleep, come down | CM, EB |
| `principles/` | R14 principles sheets: onion skin (colour and grey), spacing, volume and timing for the player's run, stop, turn, jump, climb, swim, idle and rest; the Float's dart and knock wave; the Stud's hop and clamp; the Lintel's step, tell and strike, and lift | CM |
| `rubric.txt`, `rubric.json` | `measure.py` on all 80 final stills; `measure-vs-eblib.txt`: measure.py agrees with eblib on every reference | AD |
| `flicker-rNN-run1/2.png` | frozen (limit 0 %) and live (limit 0.05 %) flicker for r11, r02, r20, r00 | PF |
| `bench.txt`, `bench.json` | r11 in four states (low slack, the rebake after a reseed, mid-flood with a Lintel striking and the grazers at their caps, the ebb), the cut r11 into r21 (3 runs), boot, the death skip | PF |
| `determinism.json`, `determinism-final.png` | two fresh pages and Node: the same 153 hashes over 8850 ticks through r00, r10, r11, r21 and r01 with the visible room's bake attached; identical final PNG | PF, EB |
| `phone.txt`, `phone/` | six sizes at real pixel ratios in play, with the menu open and with Controls open; the target audit | RR |
| `failures.txt`, `failures/` | no WebGL2, a lost context, the context back, no restore, a failed bake, at 844 x 390 and 1280 x 800 | RR |
| `soak.txt` | `soak.mjs --tides 20` (seed 1) | EB |
| `events.log`, `events.json` | the sim in Node over 4 tides | EB |
| `validate.txt` | `validate-rooms.mjs` | WD |
| `rounds.txt` | this round beside round 1, figure by figure, with every figure more than 10 % worse flagged | PF |

## The images in this folder

| Image | What it shows | For |
| --- | --- | --- |
| `I2-captures-compare-ref1-r11.png` … `-ref6-r02.png` (5) | each compare pair at 2x, round 2 on the left and the reference on the right | AD |
| `I2-captures-map-low-and-high.png` | the whole map at low and high tide | WD, AD |
| `I2-captures-r11-low-round-1-and-round-2.png` | r11 at low tide, round 1 beside round 2 | AD, CM |
| `I2-captures-r12-flood-round-1-and-round-2.png` | r12 at flood (the ref-2 still), round 1 beside round 2 | AD |
| `I2-captures-sheet-lintel-strike.png` | the Lintel's strike on a real Float | CM |
| `S2-grazers-raft-knock-wave-before-after.png` | the Float raft at the knock, round 1 (the 8 px bunch) and round 2 (26 px spacing, guts going dark one after another) | CM, EB |
| `Y1-rig-jump-stretch-and-land-squash-before-after.png` | the player's jump, round 1's stamp and round 2's spine rig | CM |
| `I2-captures-phone-844x390.png` | the phone in landscape, in play | RR |

### Results in brief

- **Rubric.** On round 1's still set, 36 of round 1's 39 stills exist in round 2. The other three
  are r11 strip heights, which moved to r11's own line. Of those 36, 24 pass every check, against
  0 in round 1. 530 checks pass and 16 fail; round 1 had 529 passes and 70 fails over 39 stills.
  Over all 80 round-2 stills (24 room stills, 12 mid-flood, 5 compares, 24 embers, 10 strips and 5
  timed stills), 42 pass every check: 1163 checks pass and 47 fail.
  - The fails: emitters under 0.5 % (20), the L* 18-50 band out of range (18), too much above L* 50
    (5), too much below L* 12 (3), and T off the line (1: strip-r11 at t 110, a 1 px column at
    x 0, y 100-140).
  - No still has W above the line or pale ramps below it; round 1 had 11 of those.
  - Compare sheets: ref-1, ref-3 and ref-6 pass every check. ref-2 (r12) fails emitters at 0.41 %.
    ref-4 (den D2) fails three value checks, because the den row is measured on the whole of r21.
- **Bench** (headless SwiftShader; it compares rounds and gives no phone numbers). R13's states
  are measured once every room is baked. The rebake state is measured as before. Each figure
  below is low / flood / ebb:
  - CPU per frame: medians 0.5 / 0.6 / 0.4 ms; p95 0.8 / 0.9 / 0.7 ms; max 7.0 / 2.3 / 9.1 ms.
    Frames over 3x the median: 4 / 4 / 4 of 600.
  - Heap: 25.8 / 26.4 / 8.8 KB a frame (round 1: 22.7 KB). While all twelve rooms rebake after a
    reseed it is 98 KB a frame, with background work at p95 2.9 ms and max 3.5 ms (R13 limit:
    4 ms).
  - The cut: 1.6 ms, and 0 room bytes uploaded on the cut frame and the two after it (round 1:
    1.15 MB).
  - Death skip: worst frame 5.5 ms (round 1: 647 ms). Boot: longest task 56 ms (round 1: 1200).
  - The main `index-*.js` is 10.3 KB, the same as round 1.
- **Flicker**: every room 0 % frozen; live at most 0.0022 % (r20).
- **Determinism**: page A = page B = Node over 153 hashes, through five rooms with animals.
- **Soak**, 20 tides, seed 1: PASS, with the same hashes on the repeat (final c6eaba44).
- **Walk**: 86 of 86 legs arrive. **Knock**: 15 of 15 animals in r11 react before the water,
  and 13 of 14 in r31. **Enter**: 15 bodies on entering r11, and 15 on returning.
- **Phone**: no target under 40 px at any of the six sizes, in play, in the menu or in Controls.
  At 667 x 375 @2 the picture is 480 x 270; at 568 x 320 @2 it is 320 x 180.

## Known to be wrong or missing (what a strict critic will find)

1. **AD: emitters and mid values.** Emitters are under 0.5 % in r12, r30 (all three tides), r31
   low, r32 high and mid, and 10 of the 24 ember stills. The L* 18-50 band is short in r12 low,
   r22 low, r31 and the mid-flood stills of r01 and r21. r00 (the den) is 0.15 % over the L* 50
   limit. The ref-4 compare fails three value checks.
2. **AD: r02's far hall** (ref-6) is flat dark bays, not the stepped arcades R12 asks for.
3. **AD and CM: the Lintel's comb at rest** reads as separate bars with a ragged hem. In the strike
   it is a filled plate. R12 asks for one plate at rest as well.
4. **CM: no Float ever dozes, and none sinks in r11.** Doze scores 0.35 against the raft's 0.30
   plus the 0.1 the brain gives the current behaviour, so it can never win (`species/float.ts`,
   the doze score; `kit/brain.ts` pick). Sinking needs fear over 0.6 while shaded. Both sheets are
   missing, and a missing capture counts as a fail.
5. **CM: the Stud graze sheet barely moves.** It shows 24 near-identical frames, and a 25th frame
   with a different crop.
6. **PF: single CPU spikes.** Each state has one frame of 7 to 9 ms against a 0.5 ms median.
   CPU means are up 66 % (low) and 19 % (flood) on round 1, and heap is up 16 %. The game chunk
   is 37 % bigger (483 KB) and the debug chunk 80 % bigger.
7. **PF: background baking.** After a reseed the background baker allocates about 98 KB a frame,
   mostly the ambient light solve. Its worst frame was 3.5 ms in this run, but it ranged from
   3.5 to 6.4 ms over six runs, so the 4 ms limit is not held reliably.
8. **WD: a 1 px column of lit water at x 0, y 100-140 in r11** shows mid-flood, below the west
   exit (strip-r11 at t 110).
9. **EB: r12 at mid-flood** looks nearly empty, although the census has 19 bodies there. The
   Floats are hushed and the Studs are shut.
10. Nobody has run the bench link on a phone yet (R8).
