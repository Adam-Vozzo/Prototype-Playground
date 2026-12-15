# Ebblight: round log

One entry per round: what was done, what the critics said, what was fixed or reverted, and what
the next round must do. Newest last.

## Round 0: research, references and design

**Done**

- Research digests on Rain World, Animal Well and implementation techniques (`research/`).
- Three art directors each wrote a bible and painted two key frames by code; three judges scored
  them (`pitches/JUDGING.md`): C "Wet light" 21.5, A "Silhouette and fog" 19, B "Jewel dark" 18.
- `ART_BIBLE.md` locked: pitch C leading, with A's depth and scale and B's flora, creature rule
  and hue ownership. A 39-colour palette where hue is role; a 12-check critic rubric.
- Five reference frames painted with a shared library (`tools/ecosystem-world/concept/eblib.py`)
  and reviewed as one set: gallery at low tide, cistern at flood, pump hall, den, creature sheet.
- `WORLD.md`, `CREATURES.md`, `ENGINE.md`, then a completeness check that fixed 17 contradictions
  and listed 13 open points; the lead answered them in `RULINGS.md` and wrote `CRITICS.md`.

**What the checks caught**

- The art judge ruled that the best-looking pitch (A) was Rain World's own rendering recipe.
- The lead art director's review found three faults that passed every measured rubric check and
  showed only to the eye: muddy den light with an invisible Shutter head, a growth colony that
  read as an LED lattice, a Shutter that read as a smooth eel.
- The completeness check found that the design had quietly copied a sleep-with-enough-food rule;
  `RULINGS.md` R4 replaces it.

**How it ran**

- All agents ran on Fable until the 5-hour usage limit stopped the work twice. From the den frame
  on: Opus paints, drafts and builds; Fable reviews, architects and judges (`STATUS.md`).
- One container restart; nothing finished was lost (workflows resume from their journals).

**Carried into round 1**

- Paint ref-6 (r02 at low tide) and unify the wet rule (R3).
- Grids for the eight remaining rooms, after `WORLD.md` section 3 is corrected (R10).
- A jointed animal (the Lintel) must walk in round 1 (R10).
- Nothing has run on a phone.

## Round 1: the engine

**Built**

- The whole engine in `src/prototypes/ebblight/` (71 TypeScript files, no libraries, no image files):
  a fixed 60 Hz sim that also runs in Node; a CPU bake of every room (materials, section cut, far
  halls, flora, props, six machine painters); a static light bake per room; four GPU passes
  (composite, two bloom, grade with 16 owner-split sub-palettes); the world's water and the 270 s
  tide; particles and bead-strings; the creature kit (bodies, chains, two-bone legs, gaits,
  springs, senses, a small brain); the ecology (growth, populations, unwatched rooms, a director,
  navigation); the player; the page shell, touch pad and pause menu; the debug API, overlays, HUD
  and capture hooks.
- Three animals: the Float and the Stud (grazers) and the Lintel (the first jointed hunter).
- All twelve rooms as room files, valid, joined by 19 links; three dens.
- Tools: `capture.mjs` (stills, sheets, strips, time-lapses, compare sheets, flicker, bench,
  determinism, phone), `soak.mjs`, `validate-rooms.mjs`, `lint-sim.mjs`, `measure.py`.
- Two more reference frames (ref-6 r02 at low tide, ref-7 tide strip) and one wet rule
  (`eblib.wet_water`), ported to the engine.

**Checks before the critics**

`npm run build`, `lint-sim` (49 files) and the validator (12 rooms) green; a scripted play-through
crossed every room at both tides; the 20-tide soak passed for seeds 1 to 3; frozen flicker 0 in
every room. The measured rubric passed on none of 39 stills (529 checks pass, 70 fail).

**The critics** (six, on Fable; full text in `rounds/round-1-critics.md`)

| Critic | Score | The worst of it |
| --- | --- | --- |
| Art direction | 3 | Flooded rooms under a soffit go black; the organ's light leaves its ramp and crosses the line; no far halls behind machines; too little food, in the wrong places; six machines are plates and four are off-model |
| Creature motion | 3 | The player is a rigid stamp; the Lintel's strike never lands; nothing moves at rest; the strike's tell is five pixels; Floats draw inside walls; animals pop in |
| Ecosystem behaviour | 3 | Growth and Studs are an ecosystem; Floats and Lintels are counters the director tops up (27 releases against 2 births); Lintels have no route or roost; hearing drops five sounds in six |
| World design | 3 | Six unpainted machines; secret S1 cannot be entered; an arch drawn twice across a seam; three timed routes unbuilt; r32's light has no source; two player movement bugs |
| Performance | 3 | Means are good (0.33 ms CPU a frame against 0.55). Node and the browser diverge once the view leaves the den; water refill spikes of 1.2 to 4.7 ms; 14 KB allocated per tick; death freezes the picture for 0.2 to 0.7 s; no per-frame numbers in the bench |
| Repo rules and interface | 3 | No message for a lost context or a failed bake; the Quality control ticks all four options; nine imports cross owners; `STATUS.md` was stale; the HUD does not fit a phone in landscape |

**What the checks caught that the green tools did not**

- The determinism check passed only because its script never left the den. The soak passed while
  two of three species were being refilled by the director. The validator passed a secret the
  engine's player cannot enter. Each tool now gets a harder test (`RULINGS.md` R13).
- Faults only an eye finds: two shut Studs side by side read as a pair of eyes; a Float raft
  fuses into one shape; the Lintel's leaf read as bars on a thread.

**What stands** (the critics' "do not break" lists): every room is still a building with the
lights off (hatch, cut lines, courses, a legible machine); palette discipline (no stray colour in
39 stills) and steady light (zero flicker, hues never blend); r20 and r11 at low tide pass their
value tables; the Lintel reads as one more doorway and walks one stilt at a time, up stairs as
well; growth is a real resource that is grazed and regrows, and Studs answer the knock; all 17
shared edges match tile for tile and the water is one surface across rooms; lazy loading is clean
(the library's main chunk grew 715 bytes) and unmount frees everything; nothing is drawn in the
frame but the game; no touch target is under 40 px in 13 viewports.

**Rulings made**: R12 (look and motion) and R13 (ecosystem, world, performance, interface, scope).

**How it ran**

- Four workflows (foundation, an 11-module engine wave, animals and rooms and integration, the
  critics) plus two small ones (a doc sweep, the wet-rule port). Opus built; Fable architected,
  ruled and judged. Two agents at a time on a 4-core container.
- The 5-hour usage limit stopped work four times and the container restarted twice; every stop
  was resumed from the workflow journal with nothing finished redone.
- Captures: `node tools/ecosystem-world/capture.mjs all --name round-1` at the round's merge
  commit regenerates the set the critics judged (not kept in git).

**Carried into round 2** (a fix round, no new species): every fix in
`rounds/round-1-critics.md`, grouped in `STATUS.md`. Nothing has run on a phone yet.

## Round 2: the fix round

**Plan**: the six critics' 48 fixes from round 1, under rulings R12 and R13. No new species.

**Built**

- An architect's pass widened the contracts for the round and wrote the seams between builders
  (`rounds/round-2-interfaces.md`); behaviour did not change (same soak hash, 48 of 48 stills
  byte-identical).
- Eighteen builders in fixed pairs on disjoint files:
  - the look (flooded bays under a soffit, the organ's light cut at the line, ref-6's ambient);
  - all seven stand-in machines painted and four redrawn;
  - far halls behind machines and food on them;
  - room logic (one arch across the r11|r21 seam, light unbroken from r30 to r32, lairs in the
    tidal row, secret S1 enterable, the validator on the engine's own body);
  - the player's spine rig and its movement fixes;
  - the Lintel (a strike that lands, a route and a roost);
  - the Float and the Stud (rafts, the knock wave, shut and spaced Studs);
  - the ecology (bodies spread over their places, carriage with the tide, the soak under R13);
  - hearing, the gait's step corner and a death skip that no longer freezes;
  - cost (water refill, texture reuse, shader warm-up);
  - the interface (small phones, the glow gauge, failure panels);
  - the capture tool (overlays, a real-input walk, ember stills, the bench, determinism through
    five rooms);
  - the game core (one light for the sim in Node and the browser, a 4 ms background budget);
  - the three tide-timed routes;
  - the design documents.
- **The motion standard** (the owner's guidance, R14): Disney's twelve principles, a research
  digest, `MOTION.md` (key poses, tick counts and a table per animal), `kit/motion.ts`, and
  principles sheets with designed ticks beside measured ticks.
- **A polish pass** of eight builders after the lead looked at the first capture set:
  - R15, every light stops at the line;
  - the flood look (flooded machines keep their drawing, far halls composed for the flood line);
  - the Lintel's comb as one plate and its step's anticipation;
  - food on the lines;
  - Float circulation;
  - the crosshead's rod;
  - animation timing;
  - integration and a fresh capture set.

**Numbers at the end** (round 1 beside round 2)

| Measure | Round 1 | Round 2 |
| --- | --- | --- |
| Capture checks | 41 pass, 1 fail | 131 pass, 1 fail |
| Stills passing every measured check | 0 of 39 | 62 of 80 |
| Failed rubric checks | 70 | 20 |
| Soak, director releases in 20 tides (Float / Lintel) | 27 to 43 / 7 to 13 (measured under R13's rules) | 0 / 0 |
| Real-input walk | 14 link directions by hand | 88 of 88 legs |
| Node against browser | equal only in the start den | equal through five rooms, 153 hashes |
| Background worst frame | 23.1 ms | 3.3 ms |
| Death skip worst frame | 647 ms | 5.3 ms |
| Bytes uploaded round a cut | 1.15 MB | 0 |
| CPU, sum of 1 s means at low slack | 0.33 ms | 0.65 ms |
| Heap growth a frame | 22.7 KB | 29.8 KB |
| Game chunk | 352 kB | 514 kB |

**The critics** (full text in `rounds/round-2-critics.md`; art direction and creature motion on
Fable, the other four on Opus)

| Critic | Round 1 | Round 2 | Failed checks | The worst of it |
| --- | --- | --- | --- | --- |
| Art direction | 3 | 4 | 6 of 13 | The line hidden by gratings at high slack; speckled borders where amber meets food; the player's rim lost on dark backdrops; lamp columns instead of beaded seams; den valves off the amber ramp; 18 stills still miss a value check |
| Creature motion | 3 | 4 | 3 of 9 | The Stud unreadable on dark growth and its fall with no arc (the one row at 0 in the twelve principles); three 1 px glitches on the player; sheets that do not show their action |
| Ecosystem behaviour | 3 | 4 | 2 of 7 | Tidal Studs no longer climb at the knock (2 of 10; round 1 had 9 of 11); unwatched Floats exceed pool capacity, so a cut does not show the census; grazing pressure has nearly gone |
| World design | 3 | 6 | 1 of 7 | S1's window and the crosshead differ from `WORLD.md`; the ebb spill does not read in a still |
| Performance | 3 | 4 | 4 of 7 | Frame cost up 18 to 26 % in the polish pass (the Lintel's new leg clipping); heap 29.8 KB a frame; a cut costs two to three frames; 17 figures more than 10 % worse than before the polish |
| Repo rules and interface | 3 | 6 | 1 of 7 | `STATUS.md`'s contract table marked finished work as open |

**What got worse, by the critics' own lists**: the player's rim; r20 beside ref-3 (too much green:
the V family at 16.7 % of the frame against the reference's 8.2 %); ownership speckle between
amber and food; Studs answering the knock; visible grazing; frame cost, heap and the cut; the
comb no longer tilting with the beam.

**What the checks caught that green tools did not**

- The measured rubric passed flooded stills that were green blobs; the lead's eye and then R15
  changed the rule, and the rubric's own rows then turned out to be derived from references that
  break R15. The references are repainted first in round 3 (R16).
- Two of the lead's own measuring rules were wrong (r00 on the wrong row, drowned rooms with dark
  far halls on ref-2's row) and were corrected after the recapture.
- "16 of 16 animals react to the knock" hid that seven Studs only flicked to a climb state without
  moving: the ecosystem critic's own probe found it.

**Rulings made**: R14 (the twelve principles), R15 (every light stops at the line, and its
follow-ups), additions to R13 during the round, R16 (the critics' questions).

**How it ran**

- Three workflows (the main fix wave, the polish pass, the critics) and one small one (the motion
  standard). Opus built, integrated and ran four critics; Fable led, ran the architect's pass, the
  two light builders that judged by eye, and the art and motion critics.
- The 5-hour usage limit stopped work six times; every stop was resumed from a journal. One resume
  re-ran six finished builders because the script listed earlier builders' requests in finish
  order; later scripts list them in plan order and that did not recur. One workflow was launched
  in a turn where the owner had asked a question, and three agents answered the question instead
  of working; workflows are now launched only from a loop tick or a turn that asks for the work.
- Captures: `node tools/ecosystem-world/capture.mjs all --name round-2` at the round's merge commit
  regenerates the set the critics judged (not kept in git).

**Carried into round 3** (a second fix round, no new species): the 45 fixes in
`rounds/round-2-critics.md` under R16, the references repainted first. Still nothing has run on a
phone.

## Round 3: the second fix round

**Plan**: the round-2 critics' 45 fixes under R16. No new species.

**Built**

- The references repainted under R15 and accepted by the lead art director; the value table
  derived again (a `flood6` row, a new `deep` row); ref-4 paired with r00.
- Ten builders in fixed pairs:
  - light: pools dim as colonies drown, the mirror keeps its source's colour, halos on open water
    only, one owner per pixel, the line over gratings, a 12 px wet halo;
  - ecology and the Stud: perches, pool capacity for unwatched Floats, a third lair, the Stud's
    breath, fall arc and rim;
  - the Lintel and the Float: a cheaper draw, the comb tilting with the beam, home by low slack,
    rafts;
  - rooms: beaded seams, a larger volute with crown strings, den regions, a quadrant gauge;
  - the player: rim by backdrop, three glitches fixed, feeding and burst poses;
  - moving hardware: r20's flywheel turns with the beat, the ebb spill as a cascade;
  - cost, captures, interface and documents, and ref-5's flood strip.
- Integration and the round-3 capture set.

**Numbers at the end** (round 2 beside round 3)

| Measure | Round 2 | Round 3 |
| --- | --- | --- |
| Capture checks | 131 pass, 1 fail | 180 pass, 12 fail |
| Stills passing every measured check (new table) | 65 of 80 | 83 of 83 |
| Principles keys on their ticks (round 2's 16 actions) | 58 of 68 | 64 of 72 |
| Real-input walk | 88 of 88 legs | 88 of 88, plus 6 of 6 routes |
| Heap growth a frame at low slack | 29.8 KB | 33.5 KB |
| Death skip worst frame | 5.3 ms | 13.5 ms |
| Lintel draw against its 30 microsecond budget | not measured | about 120 |
| Game chunk | 514 kB | 565 kB |

**The critics** (full text in `rounds/round-3-critics.md`)

| Critic | Round 2 | Round 3 | Failed checks | The worst of it |
| --- | --- | --- | --- | --- |
| Art direction | 4 | 4 | 2 of 13 | No grazed disc in any still (food never reads as eaten); den valves drawn in brick tones with no light on them |
| Creature motion | 4 | 4 | 3 of 9 | A Float in a raft shows no life for 96 ticks; a righted Stud teleports 22 px; two sheets hide their animal |
| Ecosystem behaviour | 4 | 4 | 3 of 7 | The watched r11 Lintel no longer leaves at the knock and stands in the flood; Lintels starve at the roost on some seeds; 13 of 96 cuts leave Floats counted unseen; grazing does not show |
| World design | 6 | 7 | 0 of 7 | r31's east third is dead; the flap's states are not in the official set |
| Performance | 4 | 4 | 4 of 7 | All three bench states over the CPU budget; heap over round 1's line; the cut and the death skip over their limits |
| Repo rules and interface | 6 | 6 | 1 of 7 | `CREATURES.md` and `ENGINE.md` contradict the integrated build |

**What got worse, by the critics' lists**: the watched Lintel's tide (round 2: at the roost at 19
of 19 high slacks); Lintel deaths; Float life at rest (the rafts stand still); brick-toned den
valves outside the amber pool; heap, the first cut, the low-slack start tick, the death skip.

**What this round shows**: art went from 6 failed checks to 2 and world design passes every check,
but four critics stay at 4 because each fix round also breaks something a critic then finds.
The art and ecosystem failures share one cause (grazing does not show). The motion and ecosystem
failures share another (animals fixed in one state lose what they did in another).

**How it ran**: three workflows (references, builders, critics). The weekly Fable limit stopped the
light builder on 6 December; work resumed on 15 December. Captures:
`node tools/ecosystem-world/capture.mjs all --name round-3` at the round's merge commit.

**Carried into round 4**: a short round aimed only at the twelve failed checks, with a regression
gate: no builder's change is kept if a round-3 passing check fails after it.
