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
