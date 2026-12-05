# Round 2 polish: X1, the crosshead's rod

You own `src/prototypes/ebblight/world/movers.ts`, `world/grid.ts` and
`bake/machines/crosshead.ts` (the rooms builder has finished with `bake/`).

Read `WORLD.md` 2.3 and the r21 entry, `RULINGS.md` R13 "The timed routes are round 2's" and R14's
first house rule, `MOTION.md` section 4 (moving hardware), `rounds/round-2-interfaces.md`
section 7, and how the movers builder built the clack, the flap and the ebb spill.

Deliver the one timed mover that is still missing: the crosshead's rod in r21, moving on the
tide's clock as `WORLD.md` 2.3 states, drawn as driven hardware (a steady rate on its guides, a
jolt and a 1 px settle at each end, an anticipation the player can read before it moves, one
secondary action), stepped by the sim, solid where `WORLD.md` says the player can stand on it or
be carried by it, and continuous with the rod drawn in the rooms above and below. The baked
crosshead no longer draws the part that moves.

Checks: the rod's position against the tide clock over three cycles, measured in Node; a
real-input run that uses it as `WORLD.md` intends and one that shows it cannot trap or crush the
player; a contact sheet of one full stroke (12 or more frames) and a principles sheet for it;
validate-rooms; the soak for seed 1 passes; two runs give the same hash; `npx tsc --noEmit`,
lint-sim.

Evidence: working files in `captures/round-2/X1-crosshead/`; at most two images to
`updates/round-2/` named `X1-crosshead-*.png`.
