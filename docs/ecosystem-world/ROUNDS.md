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
