# Round 3: the captures after the second fix round, and what is known to be wrong

This is the index for the six critics (`CRITICS.md`). One command made the set:
`node tools/ecosystem-world/capture.mjs all --name round-3` (seed 1, from a clean build), run by the
integrator (I4) after the ten builders (L1 light, E3 ecology, Mo3 Lintel and Float, W3 rooms, Y3
player, X3 moving hardware, P3 cost, T4 tools, U3 interface and documents, R5 the creature sheet).
**Every step ran: 180 checks pass and 12 fail** (eleven per-species draw budgets and the bench's
background worst frame; see "Known to be wrong"). Only this set counts (R16): the builders' own
folders under `../../captures/round-3/` are working material, and the integrator's working files
(the set made before integration, the A/B bench against round 2's build, three soaks) are in
`../../captures/round-3/I4-integration/`.

The references were repainted under RULINGS R15 first thing in round 3 (R16, "Look"); the
before-and-after sheets for ref-2 and ref-7 are in this folder (those for ref-1, ref-4 and ref-6 moved
to `../../captures/round-3/I4-integration/refs-sheets/`). The value table (`eblib.VALUE_TABLE`,
`../../ART_BIBLE.md` section 3) was derived again from the accepted frames: 'flood' is ref-2's row
(dark floor 50, was 45), 'flood6' is new (a drowned room whose room file names `light ref-6`,
flooded with its line in the frame: ref-7 panels 3 and 4) and 'deep' follows the repainted panel 5
(71-100 / 8-24 / 3, was 65-100 / 12-30 / 3). 'low', 'upper' and 'den' are as they were. `measure.py`
puts a flooded still of r02, r22 or r32 whose line is in the frame on 'flood6'; its other row rules
are unchanged. ref-4's compare is r00, measured whole frame on the den row.

## Baseline for round 3

Round 2's capture set (`../../captures/round-2/`, 80 final stills) measured again on the new table,
without recapturing (`capture.mjs rubric`; round 2's own `rubric.txt` and `rubric.json` were left as
they were). Stills: 62 pass and 18 fail on the old table, 65 pass and 15 fail on the new.

| Check | Old table pass / fail | New table pass / fail |
| --- | --- | --- |
| palette only | 80 / 0 | 80 / 0 |
| 36 colours at most | 80 / 0 | 80 / 0 |
| value: below L* 12 | 78 / 2 | 78 / 2 |
| value: L* 18-50 | 71 / 9 | 74 / 6 |
| value: above L* 50 | 76 / 4 | 76 / 4 |
| value: above L* 70 | 80 / 0 | 80 / 0 |
| emitters (0.5-1.5 %, or at most 1.5 % on the den row) | 75 / 5 | 75 / 5 |
| organ 16 px at most | 80 / 0 | 80 / 0 |
| carmine budget | 80 / 0 | 80 / 0 |
| E runs 6 px at most | 80 / 0 | 80 / 0 |
| the six line checks (67 stills with a line in the frame) | 67 / 0 each | 67 / 0 each |
| pocket line (13 deep or tank stills) | 13 / 0 | 13 / 0 |
| failed checks in all | 20 | 17 |

The only stills that change verdict are r02's tide strip at t 59, 67 and 78: they were on ref-2's
flood row and failed its middle band, and are now on 'flood6' and pass (69.2 / 21.2 / 1.22,
75.6 / 18.5 / 1.02, 73.8 / 23.4 / 1.00). The deep stills of r02, r22 and r32 pass the new deep row
at 74.8-80.1 % dark and 18.2-23.1 % middle; r22-mid (23.1 %) and r22-high (22.9 %) stand within
1 point of its ceiling of 24.

**The art builders' work list.** Every still that fails on the new table (dark / middle / above
L* 50 are % of the frame):

Middle band too low (low and upper rows want 22-35 %):

- `r22-low` (low): L* 18-50 19.6 %
- `r22-t30` (low): L* 18-50 19.6 %
- `r22-t40` (low): L* 18-50 19.5 %
- `ember-r22-low` (low): L* 18-50 16.3 %
- `ember-r10-low` (upper): below L* 12 65.0 % (want 50-65), L* 18-50 20.5 %
- `ember-r10-high` (upper): below L* 12 65.3 % (want 50-65), L* 18-50 20.4 %

Too much above L* 50:

- `r00-low` (den, whole frame): above L* 50 1.15 % (max 1)
- `r00-mid` (den, whole frame): above L* 50 1.16 % (max 1)
- `r00-high` (den, whole frame): above L* 50 1.17 % (max 1)
- `r11-mid` (flood): above L* 50 3.44 % (max 3)

Emitters under the floor of 0.5 % (all at an ember: the room's own emitters must carry the floor):

- `ember-r02-low` (low): 0.50 % (rounds to the floor and fails it)
- `ember-r12-high` (flood): 0.48 %
- `ember-r20-low` (upper): 0.47 %
- `ember-r20-high` (upper): 0.47 %
- `ember-r31-low` (low): 0.49 %

To measure it again without touching round 2's record, copy `../../captures/round-2/` and run
`node tools/ecosystem-world/capture.mjs rubric COPY` (it writes `rubric.txt` and `rubric.json` there).

## The capture set by critic (`../../captures/round-3/`)

Staging as in round 2 (`../round-2/README.md`, "How the stills are staged"): every room still,
ember still, strip, map and compare is taken from the seed (cycle 1 at the still's tide, the view
cut to the room, 120 ticks settled, no spawn). New in round 3: Floats put down at a cut stand in
rafts (R16), timed-route stills and the walk's routes run on the released clock, and the stills
avoid staging the player inside another animal.

| Critic | Captures |
| --- | --- |
| **AD** art direction | `compare-ref1-r11`, `-ref2-r12` (t 80.5, the line 2 px over the lid), `-ref3-r20`, `-ref4-r00` (whole frame, den row), `-ref6-r02`, each at 4x beside its reference with `.txt` rubric and `-engine.png`; `rNN-low/mid/high` (36) and `-lightsoff` (24); `ember-rNN-low/high` (24, under the line at high tide); `map-low`, `map-high` (`@2x`); `strip-r02`, `strip-r11`; `rubric.txt`, `rubric.json`, `measure-vs-eblib.txt` |
| **CM** creature motion | `sheet-player-*` (12, with eat-bite, eat-pry, swim-burst), `sheet-float-*` (raft, wall, startle, doze, sink), `sheet-stud-*` (graze, hop, clamp in r11 on the gate, fall), `sheet-lintel-*` (11, the unprompted strike staged at cycle 1 again), `sheet-crosshead-stroke`, `crosshead/`; `principles/` (25 actions: onion skin, spacing, volume, timing table, key poses beside ref-5, the twin log); `moments.txt`, `moments/` |
| **EB** ecosystem | `knock-r11`, `knock-r31` (bodies above the crust when the line enters the tidal row); `enter-r11*`; `overlay-senses-r11/r31` (with the four honesty cases), `overlay-abstract-*`, `census.json`; `timelapse-*`; `moments.txt`; `soak.txt` (20 tides, seed 1), `events.log` (every room's grazing and catches per tide) |
| **WD** world design | `walk.txt`, `walk/` (88 legs: links both ways at low and high, dens, secrets, flap; six routes exit to exit on the released clock); `r31-t195`, `r32-t195`, `r20-flywheel-turn`, `r22-t30/t40`, `r21-t70/t110`; `map-*`; `strip-*`; `validate.txt` |
| **PF** performance | `bench.txt`, `bench.json` (R16's slow-frame line, per-species draw against budget, cut parts, the staging cut labelled); `flicker-rNN-run1/2`; `determinism.json`; `rounds.txt` (round 1, round 2, this set); the A/B against round 2's build in `I4-integration/ab.log` |
| **RR** repo and interface | `phone.txt`, `phone/` (six sizes and the notched 844 x 390 with insets), `failures.txt`, `failures/` (no WebGL2, lost context and back, no restore, failed bake, each with its next-step line) |

## Results in brief (beside round 2)

- **Capture steps**: every step ran; 180 pass, 12 fail (round 2: 131 pass, 1 fail; round 3 has 61
  more checks, most of them R16's per-species draw budgets and new principles keys).
- **Rubric on the new value table**: **83 of 83 stills pass every check, 0 checks fail.** Round 2's
  stills on the same table: 65 of 80 pass, 17 checks fail. Every still on the work list below is
  closed, r11-mid by dimming the east far hall (R16).
- **Compares**: all five pass their rubric (ref-4 on the den row over r00's whole frame).
- **Principles**: 81 of 95 keys on their designed ticks over 25 actions. On round 2's 16 actions: 58
  of 68 then; now player run 7/7, stop 6/6, turn 4/5, jump 6/6, climb 2/2, swim 2/2, idle 1/2,
  curl 3/3; Float dart 7/9, knock wave 2/3; Stud hop 2/2, clamp 5/5; Lintel step 7/7, tell and
  strike 5/7, lift 4/4, duck 1/2 (64 of 72: several actions carry more keys than in round 2).
- **Bench** (SwiftShader; recorded figures, then the same-session A/B):
  - Sum of 1 s CPU means at low / flood / ebb: 0.84 / 0.95 / 0.83 ms (round 2's record 0.65 /
    0.76 / 0.45). This machine is slower today: in one session, round 3's build against round 2's
    (`I4-integration/ab.log`) has medians 0.9 and 0.7 against 1.0 at low, 1.0 against 1.3 at flood,
    0.9 and 0.8 against 0.8 at the ebb, and draws 0.22-0.29 ms against 0.39 at low.
  - Heap 33.5 KB a frame at low slack (round 2 29.8; the A/B gives 35.3 and 14.5 against 32.0),
    35.2 at flood, 9.3 at the ebb. Over round 1's 22.7 KB line, and far from R16's 1 KB.
  - The cut: 3.5 ms (round 2 2.7), 3.5 x the steady median (was 4.5); 0 room bytes on the cut
    frame and the two after.
  - Death skip worst frame 13.5 ms (round 2 5.3; R16's budget 4). Boot longest task 62 ms (77).
  - Per-species draw (R16 budgets): Lintel about 120 us a call (30), player about 50 (10), Float
    6-9 (5), Stud under 1 (5).
  - Main `index-*.js` 10.3 KB (unchanged); game chunk 565 kB (round 2 514).
- **Flicker**: 0 % frozen in r11, r02, r20, r00; live at most 0.0079 % (r02; limit 0.05).
- **Determinism**: page A = page B = Node over 153 hashes through r00, r10, r11, r21, r01.
- **Soak**, 20 tides, seeds 1 / 2 / 3: PASS, same hashes on the repeat (final b0748481, 03e8cbfc,
  d134f8ec). Director releases: none on seeds 1 and 3; one Lintel on seed 2 (the r21 Lintel
  starves in r30 at 80 min and is replaced). Float births against deaths 28/20, 26/17, 27/19.
- **Walk**: 88 of 88 legs arrive, and 6 of 6 routes exit to exit on the released clock.
  **Knock**: 8 of 10 Studs in r11 and 7 of 9 in r31 above the crust when the line enters the tidal
  row (round 1's 9 of 11 is the mark); 14/14 and 12/14 change behaviour first.
  **Enter**: 15 bodies on entering r11 and 15 on returning. **Honesty**: the hungry Lintel's
  awareness of a lit, moving player 1.50 against 0.00 (r11) and 0.22 (r31) for a dark, still one
  under water.
- **Moments**: 5 of the 7 buildable moments seen unprompted (1, 2, 3, 9, 10), as in round 2.
- **Phone**: no target under 40 px at any size, in play, menu or Controls; the failure panels each
  show a next step.

## The images in this folder (for the owner; 12 palette PNGs, 450 KB)

| Image | What it shows |
| --- | --- |
| `I4-compare-ref1-r11.png` … `I4-compare-ref6-r02.png` (5) | each compare sheet (2x), the engine left, the reference right |
| `I4-map-low-and-high.png` | the whole map at low and at high tide |
| `I4-principles-lintel-step-keys.png` | the Lintel's step: key poses on their designed ticks (7 of 7) |
| `I4-r12-flood-round2-round3.png` | r12 at flood (the ref-2 staging), round 2 and round 3: the larger volute, its strings to the Floats |
| `I4-r32-low-rafts-round2-round3.png` | r32 at low tide, round 2's even row of Floats and round 3's rafts of three |
| `I4-phone-844x390.png` | the phone in landscape, in play |
| `refs-ref-2-cistern-hightide-before-after.png`, `refs-ref-7-tide-strip-before-after.png` | two references before and after the R15 repaint |

The builders' own images moved to their folders under `../../captures/round-3/*/published/`.

## What the integrator changed

- `contracts.ts`: `NavNode.kind` takes `'perch'` and `NavTable.perch` names them (E3's request);
  `eco/nav.ts` makes perches `'perch'` nodes, `species/stud.ts` `isPerch` reads the kind, the debug
  overlay colours them.
- R16 "two Lintels may be in view while one is passing": a Lintel record whose goal lies beyond the
  room on screen walks through it (`species/lintel.ts` abstractStep) and is made real beside the one
  that lives there (`eco/population.ts` `lintelPassing`); only one bound for that room waits.
- R16 "Floats raft, they do not string" and "a full pool still rafts": a cut puts Floats down in
  the Float's own raft partition (ceil(n / 4) rafts, sizes as even as can be, 26 px inside a raft,
  60 px between rafts, the gap shrinking first in a full pool) instead of an even row
  (`eco/population.ts` `raftPlace`).
- R16 "r11's east far hall is dimmed": `span hall-e11` steps 0.64, 0.38, 0.22, 0.12 (were 0.62,
  0.38, 0.23, 0.14): r11-mid above L* 50 3.09 % to 2.99 %, r11-high's and ember-r11-high's middle
  bands kept at 25.6 % and 25.1 %.
- `species/stud.ts`: a neighbour shaken off by the same pry lets go 3 to 11 ticks after the pried
  Stud (seeded), so two Studs never fall in step (T4's finding, R14 11).
- `capture.mjs`: the bench prints the cut's parts; each honesty case starts from its own natural
  start (the r31 case failed because a strike in one case left its memory in the next);
  `scenarios.json`: the unprompted strike from cycle 1 again (the Lintel is not hungry at cycle 3
  any more), the Float dart in r01's west raft (r11's rafts now stand still for 300 ticks), the sink
  without the light-field floor (no Float sank where the field reads 0.3 in 24,000 ticks).
- `WORLD.md`: the hall's steps, D2's rest spot in the world block, the passing Lintel in r30.
  `STATUS.md`: the contract-request table and the round log.

### Requests answered and not built

- `world/rooms/r21.room` emitters in air at low tide, `r20.room`'s '*' points, `light/lightbake.ts`
  r20's flat V3 field (L1, W3): every still now passes the rubric, including r21's; r20's green
  field is a known fault for the eye (below).
- `bake/bake.ts` den region for D2 and D3 (L1): already built (every room with a rest mark).
- `eblib.wet_food` (L1): R5 added `wet_food_r16`; switching ref-2, ref-6 and ref-7 to it is a repaint
  for the lead art director.
- `PlayerView` collision box (X3), `LightField.back` (Y3), strings on `Game` and per-species `Stats`
  (T4): open in `STATUS.md`'s table.
- The Float opening stock (40 against a settled 48-50, E3, U3), the Stud breath-slit and comb panels
  for a companion ref-5 sheet (R5): for the lead.
- MOTION.md 3.1 row 11 and 3.3, CREATURES.md (the passing Lintel, now built, is still described as
  not built there): those documents have no owner in this pass; the lead's sweep.

## Known to be wrong or missing (what a strict critic will find)

1. **PF: draw budgets.** The Lintel's draw is about 120 us a call against R16's 30, the player's
   about 50 against 10, the Float's 6-9 against 5 (11 bench checks). The bench's background worst
   frame was 6.8 ms in this run (4.4 in the run before; limit 4). The death skip's worst frame is
   13.5 ms against 4. Heap per frame 33.5 KB at low slack, over round 1's 22.7 KB line.
2. **PF: the recorded CPU means are above round 2's record** (0.84 / 0.95 / 0.83 against 0.65 /
   0.76 / 0.45). The same-session A/B says round 3's build is no slower than round 2's on this
   machine, but nobody has run either on a phone (R8).
3. **AD: r20 is still too green** in its gauge loft and west wall (a flat V3 field at 1x), and the
   flywheel's spokes are iron, not food-lit. ref-3's compare passes the rubric but not the eye.
4. **AD: margins.** r11-mid stands at 2.99 % above L* 50 (limit 3) and ember-r11-high at 25.1 %
   middle band (floor 25); r02's tide strip at t 67 (17.4 %, flood6 floor 17), r02-low (22.8 %,
   floor 22), ember-r02-low (22.4 %) and ember-r30-high (22.5 %) stand within a point of their
   middle-band floors.
5. **CM: timing misses**: the idle's snout turn is not seen (round 2: 2/2); the tell-strike's pits
   change 3 ticks early and its first knee stops 2 ticks early; the Float sink keeps 1 of 3 keys (no
   1 px rise before it, the outriggers fold 2 ticks early) and its sheet's crop cuts the sinking
   body at the right edge; the dart's pad lifts 3 ticks early; the duck, the knock wave, the turn, eat-bite, swim-burst and startle each miss one.
6. **CM: rafts that stand still.** With Floats put down in rafts, r11's rafts hold still for whole
   seconds (no dart in 300 ticks). r01's eight Floats spread from two rafts of four toward an even
   row within 2 s of the cut.
7. **EB: Lintel hunger.** On seed 2 the r21 Lintel catches nothing for 29 minutes and starves (one
   release). The passing Lintel is built but was not shown in a held-r31 run.
8. **EB: grazing.** No tidal site dips under 0.6 in cycle 1 in r11 or r02, so the grazed disc
   (R16) is not in any still; about a third of Studs grazing at low slack is met only part of the
   time (E3).
9. **WD**: the ebb spill's draw-down at the r31 crest and the crosshead's warning are small at 1x
   (X3); r10's and r21's far bays were not given ref-6's two tiers.
10. **RR**: the library's "Back to library" link sits in a notched phone's unsafe band (the host
    shell, outside the game).

