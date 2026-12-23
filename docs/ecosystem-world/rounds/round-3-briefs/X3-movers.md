# Round 3 brief: X3-movers, moving hardware

**You own**: `world/movers.ts`, `world/grid.ts`, `bake/machines/flywheel.ts` (the rooms builder has finished with `bake/`). (Paths without a folder are under `src/prototypes/ebblight/`.)

**Read first**: `RULINGS.md` R14, R15 (with all its follow-ups) and R16 (with "After the references were repainted") in full; then your critics' sections in `rounds/round-2-critics.md` if you need the evidence behind a fix; then the code you own.

## From the lead (this wins over the critics' wording below)

- **Readable from the room means readable in a still** (R16): the ebb spill, the clack and the flap each have a form a still shows. The spill is water running down a shaft (a sheet on the stair's lips, piling at each landing), not streaks in open air.
- **r20's flywheel turns with the beat**, on the crank the crosshead already uses (`crankTurn`, `crossOffset`): driven hardware, a steady rate, a jolt and a settle (`MOTION.md` 4); the baked wheel no longer draws the part that moves.
- The crosshead's anticipation is small at 1x: something in the frame warns before the beat.
- Timed routes are judged on the released clock, not a pinned tide.

## The critics' fixes that fall to you

Quoted in full from round 2's verdicts. A fix may span several builders: do the part that falls in the files you own. Line numbers are from round 2's code and may have moved.

### WD3 (World design, fix 3, small): Make the ebb spill readable in a still

**Why.** The current works (no swim up from t 181 to 214), but r31-t195 shows only 1 px pour ticks at the landing lips. Nothing tells the player the stairwell is a one-way drain, which check 4 requires.

**Where.** src/prototypes/ebblight/fx/particles.ts (spill drawing) and world/movers.ts SPILL. Draw falling streaks and a draw-down dimple at the weir crest x 22-27 in r31, and a churn on r32's surface under the column (x 140-219).

### WD6 (World design, fix 6, medium): Turn the r20 flywheel with the beat

**Why.** WORLD 2.3 and 2.4 item 6 make it the top row's tide sign (it turns only while the Heart beats). It is static (README known fault 12), so the upper works show nothing of flood or ebb.

**Where.** src/prototypes/ebblight/world/movers.ts (a non-solid mover driven by crankTurn, as the crosshead is) and bake/machines/flywheel.ts (spokes drawn per frame); r20.

### WD2 (World design, fix 2, medium): Bring WORLD.md up to date on the crosshead, and carry its rider down

**Why.** 2.3's t 45-180 row and the r21 section say the crosshead does not move or collide, but it lifts riders 12 rows per beat and is the r21 ledge route. On the downstroke the deck drops away and the rider falls 0-3 px, unable to jump for a moment.

**Where.** docs/ecosystem-world/WORLD.md 2.3 and r21 (lines ~349, 618-659); src/prototypes/ebblight/player/player.ts (carry on a sinking solid mover, tolerance |vy| DT + 0.5) and world/movers.ts makeCrosshead. The integrator planned this for round 3.

## What works and must not be broken

From the world design critic:

- Tile geometry is exact and has held: the validator passes strict with no warnings, all 16 linked room pairs are in one component (cycle rank 5), and 88 of 88 real-input legs arrive at both tides. No machine, light or mover work moved a border tile.
- The five timed routes now really gate the map: the clack shuts about 0.7 s after the knock and a player inside is shut in; the flap opens only from below and then stays open as rungs; the spill is one-way from t 181 to 214 and releases on time; the crosshead lifts a rider to the ledge on every beat. These must not regress.
- The east arch is one span (world.layout arch-e11, hall-e11) with one vanishing point. The hub's signature view across r11|r21 is whole, and r01's arch shares its springing and crown.
- Light now has openings and carries through rooms: the spillway shaft steps r30 94, r31 60, r32 47 and lands on r32's line; the r11 well grille lights r12; the r20 drop lights r21's line through the notched ledge.
- Every room has its own painted machine, 90 px or more, and no two rooms share a plate. r32's open bar screen with the outfall haze behind it and r22's pump casing with its far colonnade now give those rooms their jobs.
- Player safety fixes: ladders reach their tops after Up+Left, every r02 channel has rungs out, every den can be walked out of, and S1's 10 px throat admits the player (the player turns upright in a narrow shaft, R13).
- The capture set now has the real-input walk (walk.json with inputs, ticks and end tiles) and the timed-route stills r22-t30, r22-t40, r31-t195, r21-t70 and r21-t110.

