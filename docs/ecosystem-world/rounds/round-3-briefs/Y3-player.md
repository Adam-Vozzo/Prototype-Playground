# Round 3 brief: Y3-player, the player

**You own**: `player/**`. (Paths without a folder are under `src/prototypes/ebblight/`.)

**Read first**: `RULINGS.md` R14, R15 (with all its follow-ups) and R16 (with "After the references were repainted") in full; then your critics' sections in `rounds/round-2-critics.md` if you need the evidence behind a fix; then the code you own.

## From the lead (this wins over the critics' wording below)

- **The player is always findable** (R16): its rim is decided by what is behind it, not by its own lamp (`decideRim`): round 2 has 0 rim pixels in all 24 lights-off stills and none on dark backdrops at full glow. At ember in a sheet of water it must still be found at 1x.
- **Three glitches** the motion critic measured: a gill-tip pixel toggling on a 24 to 25 tick period through the whole idle (the plume follower ringing); 1 to 4 pixels drawn in the floor row on 5 of 400 ticks; the eye dropping out for 1 or 2 ticks.
- **Poses not built**: feeding (bite and pry), the swim burst, sneak footfalls, an eased curl. **Diagonal pairs plant two ticks apart** (R16), so the twin log does not count them.
- **A rider is carried down by the crosshead** (`player/player.ts`: the deck drops faster than the 0.5 px a tick carry; the answer the crosshead's builder left is in `world/movers.ts`).
- The physics trace stays identical with the rig on and off. Fill the Built column of `MOTION.md` 3.1 (that table only).

## The critics' fixes that fall to you

Quoted in full from round 2's verdicts. A fix may span several builders: do the part that falls in the files you own. Line numbers are from round 2's code and may have moved.

### AD2 (Art direction, fix 2, small): Give the player its rim back and make the ember player findable

**Why.** Check 5. The rim is chosen from the light at the body, the player's own lamp included, so it never shows while the lamp is on: 0 B3 px in 24 lights-off stills and on dark backdrops (r12-low, r31-low, r01-low). At ember the player is lost in a sheet (ember-r32-low) and is a 6.5 px crescent under water.

**Where.** player/rig.ts decideRim (lines 796-804): decide from what is behind the back row, not from the lamp at the body; keep the hysteresis. gfx/shaders/composite.ts u_halo (line 453): a floor on the halo radius so a 20 px body sits on lit water (needs the lead, R12 sets 6 + 10 x glow). A halo or pool for a body half in a sheet (r32-low).

### CM2 (Creature motion, fix 2, medium): Player: build the feeding and burst poses

**Why.** Eating is the game's main verb and has no animation: player/rig.ts has no bite, pry, burst or flash pose, and 110 ticks of Eat held beside a Stud change 0 body pixels (drawn area 61-61). Rows 1, 2, 8 and 9 of the player's table stay at 1 for it, and a failed pry is what stages the Stud's fall.

**Where.** src/prototypes/ebblight/player/rig.ts and player/player.ts (BodyPose needs the eat state and its release): eat-bite (1 px back t0-3, 2 px forward, hold, nick on t30), eat-pry (three 24-tick tugs), swim-burst stretch, the buffered crouch. scenarios.json: a sheet and a principles sheet for each.

### CM3 (Creature motion, fix 3, small): Player: three small glitches

**Why.** They are what fails check 7: a gill pixel toggling every 12 ticks, 1-4 body pixels in the floor row on pose changes, the eye dropping out for a tick.

**Where.** src/prototypes/ebblight/player/rig.ts: hold the plume tips at rest between scheduled flicks (FOLLOW.PLUME rings at 2.5 Hz; add a dead band or hysteresis on the rounded tip); clip the drawn body and sac at the feet row when dropping into the low pose and on the tail slap (L3); keep the eye pixel through the landing squash, the fall and the turn.

### CM8 (Creature motion, fix 8, small): Player: sneak footfalls, an eased curl, and the Built columns

**Why.** The sneak is a low shape sliding on its belly (9 silhouettes in 40 ticks, area 61-63); the curl is three 2 px steps (box 20, 18, 16, 14), so the one eased pose move over 3 px has no ease; MOTION's Built column is empty for the player and the Float, against R14.

**Where.** src/prototypes/ebblight/player/rig.ts (sneak: show the planted stubs or the tail's drag on the 16-tick stride; curl: in-betweens on the 20 ticks). docs/ecosystem-world/MOTION.md 3.1 and 3.2, Built column.

### WD2 (World design, fix 2, medium): Bring WORLD.md up to date on the crosshead, and carry its rider down

**Why.** 2.3's t 45-180 row and the r21 section say the crosshead does not move or collide, but it lifts riders 12 rows per beat and is the r21 ledge route. On the downstroke the deck drops away and the rider falls 0-3 px, unable to jump for a moment.

**Where.** docs/ecosystem-world/WORLD.md 2.3 and r21 (lines ~349, 618-659); src/prototypes/ebblight/player/player.ts (carry on a sinking solid mover, tolerance |vy| DT + 0.5) and world/movers.ts makeCrosshead. The integrator planned this for round 3.

## What works and must not be broken

From the art direction critic:

- A flood is now lit water between dark shapes, in every tidal and drowned room. Columns holding 8 px or more of W4/W5 at high tide: r11 110 (round 1: 9), r21 149 (2), r01 188 (79), r31 148 (8), r12 171. map-high reads as a flooded building, not dots on black.
- r12 at flood has ref-2's composition and numbers: 67.9/30.5/1.30 against 66.2/28.9/1.4, bands W4 5459, W3 5930, W2 6548 px against 4815, 3991, 7441, pier silhouettes with the far colonnade read as light between them.
- Every light stops at the line: 0 B px under a line in 80 stills, under-water V3/V4 only within 3 px of an emitter, no pool on any far hall. In strip-r11 and timelapse-r11 the gate's pool goes out as the water climbs.
- Flooded machines keep their drawing: gate, penstocks, disc, volute, crosshead, pump heart, weir and bar screen are nameable at 1x under water in dark steps of their ramp with crisp rivet lights.
- Every room is a building with the lights off: all 24 lights-off stills keep section hatch, cut lines, courses and a legible machine.
- Palette and line discipline: 0 stray colours in 80 stills, 34 on screen at most, E runs 5 px at most, T only on the line, 0 W above a line.
- Twelve distinct machines, none a stand-in. r02's disc is a plain plate with rim, seat ring and boss; r32's bar screen shows the outfall haze through its bars; r30's drum and r22's pump heart are memorable.
- r02 at low tide is no longer the furthest room: 65.3/22.6/1.68 against ref-6's 63.7/25.0/1.4, S1 3557 px against 3875, ashlar piers, a two-tier dark arcade, the amber cut flat by the bed.
- Food is where the references keep it and in their amounts: r11 294 E px against 263, r12 300 against 317, r02 242 against 236; r20's wheel carries 108 against 112.
- Studs are spaced and shut (0 slot pairs; round 1 had 27). The Lintel stands in the arch as one more doorway with a rigid webbed comb and five pits, and strikes as one plate.
- Light is steady: 0 changed pixels frozen, 0.0045% at most live.
- The upper works' ash light: r20's shaft is now a leaning wedge across the wheel, and r10's six shafts are the best single lighting idea in the set.
- D1 in r00 is close to ref-4: a dome on brick, a clean black valve stack, the bore's verdigris with no light on it.

From the creature motion critic:

- Player rig over untouched physics: the body moves on the input tick (0.10 px on the run's, 1.94 px on the jump's), full speed on t7, apex 14.0 px on t12-13, landing t26-27. Do not trade any of this for a pose.
- Player squash, stretch and late parts: front depth 5 to 3 px with length 20 to 23 on L0-L1, area 59-67 px throughout; tail overshoots 2.3 px and body, head, gills, tail stop on t5, t8, t13, t20; feet hold their world x for 3-4 ticks; one connected shape, 0 stray pixels and 0 rim flips in 1,480 ticks; sac under the chin in every pose.
- Player life at rest: breath every 90 ticks, a 3-4 tick blink about every 250, snout turn and tail curl after 300 still ticks, all present at ember glow too.
- Lintel walk: pads fixed to the pixel, 1 px back for 12 ticks, 12 px carried in 24 ticks on a smoothstep, 3 px pad arc, pad down 5 ticks after the beam stops, comb jolt, 12 px/s. Still the best motion in the build.
- Lintel tell, strike, pin, eat, lift: 28-tick tell with light first, a 2 px rise and hold, rings on both flashes, hit on t34 (5/5 keys); the catch pinned at the line and eaten there; a steady lift with a 1 px jolt and drips (4/4 keys). Floats answer the tell.
- Lintel and solids: 0 pixels inside tiles in 1,000 ticks on r31's stair; the stilts now carry a broken K3 side rim.
- Float dart and startle: 1 px back and down, action 0.59, 1.48, 1.93, 1.93, 1.48, 0.59 px, 1 px overshoot, stretch and squash stamps, keel lag and counter-swing, pads stepping one at a time with a real lift, rings on each plant (8/8 keys); gut dark on the splash, then three 15-tick darts; the outrigger folds at a kerb.
- Stud clamp where it is lit: OPEN, WIDE for 3 ticks, NARROW, SHUT, slit, flush on t0, t3, t4, t5, t7, every changed pixel in the slot row, shell 21 px on every tick; 1 px hops every 21 ticks with a rim jolt.
- The principles tooling: designed against measured ticks per key, twin logs, key poses beside ref-5. It made this round measurable; keep it and extend it.

From the world design critic:

- Tile geometry is exact and has held: the validator passes strict with no warnings, all 16 linked room pairs are in one component (cycle rank 5), and 88 of 88 real-input legs arrive at both tides. No machine, light or mover work moved a border tile.
- The five timed routes now really gate the map: the clack shuts about 0.7 s after the knock and a player inside is shut in; the flap opens only from below and then stays open as rungs; the spill is one-way from t 181 to 214 and releases on time; the crosshead lifts a rider to the ledge on every beat. These must not regress.
- The east arch is one span (world.layout arch-e11, hall-e11) with one vanishing point. The hub's signature view across r11|r21 is whole, and r01's arch shares its springing and crown.
- Light now has openings and carries through rooms: the spillway shaft steps r30 94, r31 60, r32 47 and lands on r32's line; the r11 well grille lights r12; the r20 drop lights r21's line through the notched ledge.
- Every room has its own painted machine, 90 px or more, and no two rooms share a plate. r32's open bar screen with the outfall haze behind it and r22's pump casing with its far colonnade now give those rooms their jobs.
- Player safety fixes: ladders reach their tops after Up+Left, every r02 channel has rungs out, every den can be walked out of, and S1's 10 px throat admits the player (the player turns upright in a narrow shaft, R13).
- The capture set now has the real-input walk (walk.json with inputs, ticks and end tiles) and the timed-route stills r22-t30, r22-t40, r31-t195, r21-t70 and r21-t110.

