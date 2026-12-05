# Round 2 polish: A2, rooms, food and machines

You own `src/prototypes/ebblight/bake/**` (not `materials.ts`), `world/rooms/**`,
`world/roomfile.ts`, `world/validate.ts`, `world/FORMAT.md` and `fx/**`.

The light builder (A1) has just changed how light behaves at the line (`RULINGS.md` R15) and how
food light grows (R13). Read both, R12 "Look", `ART_BIBLE.md` section 13, and A1's report in
`captures/round-2/A1-light/` if it left one. Capture every room at low, t 84 and high before you
change anything: that is your baseline, not round 2's set.

Deliver:

1. **Food where animals need it.** Bead tips or colonies that reach the line in r21, r31, r32,
   r22 and r12 (B3 and B4 tried and took them out because the wash broke the look checks; with
   R15 and the new gain that reason should be gone). Floats starve in r32 and r22 and the lairs
   in r21 and r31 have no prey without it. Move no border tile; keep the validator clean.
2. **Emitters at 0.5 % or more** in every still that is under it (round 2: r12, r30 at every
   tide, r31 low, r32 high and mid, ten ember stills), by food an animal would eat, never a haze.
3. **The volute reads as a solid snail** in a flood (ref-2), and r02's far hall is stepped
   arcades (R12), not flat dark bays. Den D2 at high tide against ref-4 fails three value checks:
   find which and fix what is the room's or the bake's.
4. **A sprout is painted** (`Baker.sprout` is a stub that returns false): one small colony at the
   site, in the E ramp, with its light group for A1's resolve.
5. **The clack's two states can be told apart** at 1x (open and shut look alike in round 2), and
   **the ebb current reads as water running down a shaft**, not as rain: streaks that follow the
   stair's lips and pile at each landing, in the W ramp, with nothing drawn in open air away from
   the stair (`fx/**`).
6. The low-tide middle band in r12 and r22 if it is still under the table after A1.

Checks: before and after stills, ember stills and compare sheets; `measure.py` pass and fail
counts per check before and after, with no still losing a check it passed; validate-rooms; crops
of the 17 shared edges unchanged except where intended; lights-off stills still a building; soak
seed 1 (hashes will move: record them); `npx tsc --noEmit`, lint-sim.

Evidence: working files in `captures/round-2/A2-rooms/`; at most two images to
`updates/round-2/` named `A2-rooms-*.png`.
