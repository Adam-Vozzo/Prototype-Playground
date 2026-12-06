# Round 3 brief: R5-ref5, the creature sheet

**You own**: `tools/ecosystem-world/concept/ref5_creatures.py` (and `eblib.py` only if a helper is missing), `docs/ecosystem-world/refs/ref-5-creatures*.png` and its note. (Paths without a folder are under `src/prototypes/ebblight/`.)

**Read first**: `RULINGS.md` R14, R15 (with all its follow-ups) and R16 (with "After the references were repainted") in full; then your critics' sections in `rounds/round-2-critics.md` if you need the evidence behind a fix; then the code you own.

## From the lead (this wins over the critics' wording below)

- ref-5's flood strip still paints a pre-R15 pool round two bead-strings (230 px of V1 and V2) and its beads have no halo: repaint the strip under R15 with `eblib`'s helpers.
- **The submerged player gets a painted target** (R16): in that strip, the player under water at ember and at full glow, a flat K1 body with its sac lit, lying on a halo of lit water never under 12 px (`6 + 10 x glow`, floor 12).
- The Stud's dark slit (its breath when sat, R16) and its WIDE flare, and the Lintel's comb tilted with its beam by whole columns, each get a small panel if the sheet has room; otherwise say so.
- Change nothing else on the sheet: report pixels changed outside the strip (must be 0 unless you say why). `measure.py --refcheck` still agrees. Save PNGs as palette images.

