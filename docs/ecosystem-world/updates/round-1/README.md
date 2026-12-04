# Round 1: the captures, and what is known to be wrong

Index for the six critics (`CRITICS.md`). The round's captures were made by one command,
`node tools/ecosystem-world/capture.mjs all --name round-1` (seed 1). It ran every step: 41 checks
passed and 1 failed (the measured rubric, below). They are in
[`../../captures/round-1/`](../../captures/round-1/), and `summary.txt` there lists every step and
check. Evidence images that builders made during the round are in this folder, numbered by
assignment.

Critics: **AD** art direction, **CM** creature motion, **EB** ecosystem behaviour, **WD** world
design, **PF** performance, **RR** repo rules.

## The round's captures (`captures/round-1/`)

| Capture | What it shows | For |
| --- | --- | --- |
| `compare-ref1-r11.png` | r11 at low tide (left) beside ref-1 (right), 4x, with the rubric for both in `.txt` | AD |
| `compare-ref2-r12.png` | r12 at flood (t 84), glow 0.55, the player in the east bay's air, beside ref-2 | AD |
| `compare-ref3-r20.png` | r20 at low tide beside ref-3 | AD |
| `compare-ref4-r21.png` | den D2 in r21 at high tide beside ref-4 | AD |
| `compare-ref6-r02.png` | r02 at low tide beside ref-6 | AD |
| `rNN-low.png`, `rNN-high.png` (24) | every room at low tide (t 20) and high tide (t 157), the player on its scenario tile, glow 1; `.json` has meta and hash | AD, WD |
| `rNN-*-lightsoff.png` (24) | the same with food, organ and gut light off (rubric check 6: what light is left) | AD |
| `map-low.png`, `map-high.png` | all twelve rooms as one world map, 1280 x 540 (`@2x`) | WD, AD |
| `strip-r02.png`, `strip-r11.png` | one room at five tide heights (t 20, 58.5, 67, 78, 157), stacked: r02's line at y 155, 138, 113, 68 and full flood, as ref-7 | AD, WD |
| `timelapse-r02.png`, `timelapse-r11.png` | one whole cycle, the sim running, 12 frames (`.json` lists tick, tide, phase and creatures per frame) | EB, WD |
| `sheet-player-run/jump/climb/swim.png` | the player: run (r11), jump (r11), climb (r10's x 13 rungs), swim (r11 at high tide) | CM |
| `sheet-float-raft.png` | a Float raft on r11's line at low tide | CM, EB |
| `sheet-stud-graze.png` | a Stud grazing on r11's wall | CM, EB |
| `sheet-lintel-wade.png` | a Lintel left to itself in r11's east pool: it waits in frame, tells, drops on the Float raft and lifts | CM, EB |
| `sheet-lintel-walk.png` | a Lintel walking the flat bed (debug order `goalX`) | CM |
| `sheet-lintel-steps-r31.png` | a Lintel walking up r31's spillway steps | CM |
| `sheet-lintel-frame.png` | a Lintel holding still in frame (`hold`) | CM |
| `sheet-lintel-strike.png`, `sheet-lintel-strike-eat-lift.png` | an ordered strike on a real Float: tell and drop (2 ticks a frame), then pin, eat and lift (6 ticks a frame) | CM |
| `rubric.txt`, `rubric.json` | `measure.py` on all 39 final stills | AD |
| `flicker-rNN-run1/2.png` | flicker heat maps for r11, r02, r20, r00: frozen (limit 0 %) and live (limit 0.05 %) | PF |
| `bench.txt` | 600 frames in r11, tier A | PF |
| `determinism.json`, `determinism-final.png` | two fresh pages and a Node run with the same seed and script give the same 7 hashes and identical final PNG bytes | PF, EB |
| `phone-390x844.png`, `phone-844x390.png`, `phone.json` | portrait and landscape, with a touch-target audit | RR |
| `soak.txt` | `soak.mjs --tides 20` (seed 1): population, biomass and hashes per tide, and the event log | EB |
| `events.log`, `events.json` | the sim in Node over 5 tides: knocks, floods, ebbs, beats, deaths, light-falls, bites per room | EB |
| `validate.txt` | `validate-rooms.mjs`: every room's walk test at low and high tide | WD |

### Results in brief

- **Rubric**: 39 stills, 0 pass every check; 529 checks pass and 70 fail. The fails: emitters under
  0.5 % (27 stills), the L* 18-50 band out of range (20), too much below L* 12 (9), pale ramps
  below the line (7), W above the line (4), too much above L* 50 (3). Every reference passes on
  its own row, so these are real look gaps for the critics' round.
- **Flicker**: every room 0 % frozen; live at most 0.0025 % (r11).
- **Bench** (headless SwiftShader, not a phone): median frame 16.7 ms, p95 33.4 ms, max 50 ms;
  CPU per frame: tick 0.15 ms, animate 0.03, draw 0.06, render 0.09; 19 real creatures,
  803 dynamic pixels, 12 small lamps.
- **Determinism**: equal hashes in two browsers and in Node; identical final PNG.
- **Soak**, 20 tides, full map, seeds 1, 2 and 3: all pass R6 (every species inside its clamp at
  every slack, never over it; no NaN; equal hashes on the repeat run). The lowest room biomass
  is 66.6 % (seed 1), 49.7 % (seed 2, r31) and 57.1 % (seed 3, r31).
- **Phone audit**: no touch target under 40 px in either orientation.

## Integration evidence (this folder, `15-*`)

| Image | What it shows | For |
| --- | --- | --- |
| `15-all-rooms-low.png`, `15-all-rooms-high.png` | the twelve room stills in map order, at low and high tide (`@2x`) | AD, WD |
| `15-r02-farhall-before-after-low.png` | r02 at low tide before and after the far hall was cut back to the east bay and unlit (it filled the whole back as pale haze) | AD |
| `15-r21-crosshead-low-high.png` | r21 with the new plain crosshead painter in place of the stand-in plate (ref-4's room) | AD |
| `15-rest-*`, `15-death-*`, `15-bite-*` | from the wiring pass: 6 ticks a frame while curled; death, light-fall and waking in D1 at the next low slack; a bite stamped into the bake | EB, CM |

## Play-through (assignment 15 part 2, step 2)

I drove the game with scripted input through the debug API in headless Chromium, once at low tide
and once at high tide. The player starts in den D1 and walks out through the bore, over the pool
and up the x 42 rungs into r10, then on to r20 and r30. The other legs were r11 to r21 (above
the gantry), r21 to r31, r11 to r01, r11 down the shaft into r12, r12 to r02, r12 to r22 and r22
to r32. All 20 legs crossed into their rooms (every room, every row, both tides). There was no
console error and no soft lock. Of 3125 position samples (player, Floats, Studs, Lintels), none
was inside a solid for its body. Floats in r22 at high tide ride the pocket line, which is pinned
at the soffit's underside, so they touch the soffit.

## What integration changed

- `world/rooms/r21.room`: the flap-well kerb tops are now at row 28 (lead's ruling), so the
  r11/r21 E2 errors are gone. The WORLD.md layout is restored: the den valve stack, gantry
  x 0-9, the ledge from x 8, and no x 9 rungs. D2 is reached from W and N at low tide and from
  E only at high tide, as the lead's rule 9 allows.
- `world/rooms/r22.room`: the clack is `X` with `prop door ... id=clack22 state=open`.
  `world/validate.ts`'s walk now opens `state=open` doors as `world/grid.ts` does. Without that,
  S3 read as out of reach.
- `world/rooms/r12.room`: the seam points are back up the pier arrises, as WORLD.md places them.
- `world/rooms/r02.room`: the far hall is the east bay only, `lit=0`, as ref-6 has it.
- `water/tide.ts`: the source fallback tests only the source edge's own seeds. The bottom row
  drains at low tide: r02 at row 31, the sumps at row 28.
- `eco/population.ts`: counts that land in the visible room become individuals at once, and a
  counted creature spawned in view stays real.
- `eco/director.ts`: Studs are stocked and released only on nodes that are dry at the low-tide step.
- `species/stud.ts`: count migration never moves Studs into a room at its 4.1 cap.
- `bake/machines/crosshead.ts`: new, a plain guide frame, rod and crosshead for r21.
- `tools/ecosystem-world/scenarios.json` and `capture.mjs`: all twelve rooms and their player
  tiles; the R1 compare pairings; ref-7's strip heights; the player, Float, Stud and Lintel sheets
  (sheet options `name`, `tile`, `fresh`, `order`, `aim`, `pre`). Each sheet is its own step.

## Known to be wrong or missing in round 1

1. **The look fails the measured rubric everywhere.** Emitters run under 0.5 % in most rooms and
   the mid-value band is off in about half. Polishing this is the critics' round.
2. **Six machines are stand-in plates**: header-tank (r10), drum-screen (r30), penstock-gates
   (r01), weir-gate (r31), pump-heart (r22), bar-screen (r32). None is in a compared room. The
   r21 crosshead painter is a plain first drawing, not an art-directed one. r10's grille ignores
   `bars=6` (one wedge of light, not six bars).
3. **The Lintel never roosts.** Nav has no WADER route from r11 or r21 to the r30 roost and no
   legal ground in r11's east pool at flood. Lintels stand in deep water through every flood, the
   roost procession (R6) never happens, and there are no roost, sleep, down or retreat sheets.
   It walks at about 12 px/s, not CREATURES.md 2.4's 18-22 px/s, which cannot all hold together
   (see the contract requests). Lintels starve about 6 times per 20 tides. Hunters are balanced
   in round 2. Critics should check R11 on the sheets: the leaf's teeth hang as separate vertical
   bars, which may read as strands.
4. **r02 holds no grazers in the soak.** Its feeding sites are on beds that stay wet under the
   15 px sheet, so neither Studs nor Floats settle there.
5. **Floats dip under their floor of 20** (to 17) between a death and the next slack's restock.
   The soak allows this, because the floor is checked at slack water.
6. **Counts that arrive in the visible room appear at their node** (they pop in) rather than
   walking in through an exit.
7. **The Float raft rides a pocket line pinned at the soffit** in r22 at high tide, touching the
   ceiling.
8. **Round-2 items still open**: a sprouted colony's own light group, `RoomBake.substrate`,
   movers (the crosshead's stroke, the clack, a Lintel's body lying across a pool as a bridge),
   saving, and `ui/audio.ts` (the only `STUB(foundation)` left).
9. **Nobody has played it on a phone.** The owner is asked to open the bench link on one (R8).
10. **Docs not yet corrected** (not integration's files): CREATURES.md 4.3 should record the
    Stud restore as 0.015 x b per second and a Lintel catch as hunger to 0. WORLD.md 3 should
    record D2's rest spot as (16,9), r21's kerb tops at row 28, and r02's far hall as the east
    bay only.
