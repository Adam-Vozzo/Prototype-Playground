# Round 2 polish: Mo1, motion the builders left

You own `src/prototypes/ebblight/species/lintel.ts`, `species/stud.ts` and `kit/**`.

Read `RULINGS.md` R14 (with its rulings on `MOTION.md`), R11 and R12 "Motion", `MOTION.md`
sections 2, 3.3 and 3.4, `CRITICS.md` section 2, and the Lintel and Stud principles sheets in
`captures/round-2/principles/`.

Deliver:

1. **The Lintel's comb at rest is one plate** (R12): the web between the tines is filled all the
   way down at 0.35 of what is behind, with a rigid toothed hem, in every pose, not only during
   the strike. In round 2's ref-1 compare it reads as separate bars with a ragged hem.
2. **The Lintel's step** as `MOTION.md` 3.4 asks and S1 left out: the anticipation before each
   carry and the loaded knee held 1 px straighter at every hold, so the two stilts are never
   mirror images. The round-1 walk was the best motion in the build: keep its one-stilt-at-a-time
   carry, its holds and its 12 px/s mean; show before and after sheets.
3. Knees never inside a wall (the motion critic's case in r31 near x 220); a rising pad does not
   show through the grating it is about to stand on.
4. **The strike is seen.** Under R13's economy a watched Lintel in r11 strikes at a Float 0 to 1
   times in six tides. Aim for about one strike per low slack when Floats are in reach, by when
   it chooses to hunt, not by feeding it more per catch. The 20-tide soak must still pass on seeds
   1 to 3 with Float births within 10 % of deaths and no more Lintel releases than now (1/0/0).
5. **The Stud**, `MOTION.md` 3.3: the hop's untwin between neighbours, the clamp's overshoot, the
   unclamp peek; its rig sets `env.motion.flesh` and `iron` so its principles sheet counts only
   its own pixels.
6. Fill the "Built" column of `MOTION.md` 3.3 and 3.4 for what now exists (you may edit only
   those two tables in that file).

Checks: contact sheets and principles sheets through `capture.mjs` for the Lintel (rest, step,
tell, strike, lift, stair) and the Stud (rest, graze, hop, clamp), before and after; the twelve
principles scored by you, honestly, for both animals; soak on seeds 1 to 3; determinism (two runs,
same hash); `npx tsc --noEmit`, lint-sim.

Evidence: working files in `captures/round-2/Mo1-motion/`; at most two images to
`updates/round-2/` named `Mo1-motion-*.png`.
