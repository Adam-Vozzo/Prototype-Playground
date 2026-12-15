# Round 3 brief: Mo3-lintel-float, the Lintel and the Float

**You own**: `species/lintel.ts`, `species/float.ts`, `kit/**`. (Paths without a folder are under `src/prototypes/ebblight/`.)

**Read first**: `RULINGS.md` R14, R15 (with all its follow-ups) and R16 (with "After the references were repainted") in full; then your critics' sections in `rounds/round-2-critics.md` if you need the evidence behind a fix; then the code you own.

## From the lead (this wins over the critics' wording below)

- **The Lintel's draw comes down first** (R16): budget 30 microseconds a Lintel; the polish pass's `clipLegs` is most of an 18 to 26 % rise in frame cost. Keep its result (no knee in a wall) at a fraction of the cost. Measure with the performance critic's `drawcost.mjs` (scratchpad `critic2/performance/`).
- **The comb is rigid with the beam**: when the beam tilts the comb tilts with it, drawn by shifting whole columns, never by rotating pixels, so no wedge opens at the soffit. `MOTION.md` 3.4 takes the build's numbers (the comb slides 20 px in 6 ticks while the beam sinks 22 px) and the hem stops dead on its tick: no creep on the two ticks after; the settle is the 1 px jolt. The duck: a 12-tick rise and a 30-tick drop.
- **A Lintel is home by the start of low slack**: it starts down when the ebb starts; with R15's misses a watched Lintel strikes about once a low slack (round 2: about 0.5).
- **Floats raft, they do not string**: capacity stays width / 30, but in view Floats stand in rafts of two to four at 26 px with 60 px or more of open line between rafts; a pool shows at most two rafts.
- **The Float**: an outline on unlit walls, a sink that reads, pads that are not mirror images, the knock wave's ticks as `MOTION.md` 3.2 designs them; a dozing Float does not dart; a frightened Float does not dart back toward the threat.
- Spacing is scored on screen; a move too short to show an ease on whole pixels is scored on its simulated spacing. Fill the Built column of `MOTION.md` 3.2 and 3.4 (those two tables only).

## The critics' fixes that fall to you

Quoted in full from round 2's verdicts. A fix may span several builders: do the part that falls in the files you own. Line numbers are from round 2's code and may have moved.

### PF1 (Performance, fix 1, medium): Make the Lintel's draw cheap again: the polish pass's clipLegs is most of the regression

**Why.** The cause the integrator did not find. A/B CPU profiles of the same flood state (pre-polish 66f039d against 37bb8a9; unminified builds in Chromium, and Node) show these per-frame increases: clipLegs (new, species/lintel.ts ~1022) +39.6 to +42.0 us in the browser and +40.9 in Node; kneeInWall +4.7 to +5.2; the comb plate drawn as per-pixel dot() calls +6.3; the Lintel's own draw +9.7 to +11.6; duckAnticipation's beamRoom x2 +2.6. One Lintel's draw went from 143 to 188 us a call (Node, r11 low) and from 129 to 156 (flood). That single animal now costs about the whole 0.18 ms draw line ENGINE 3.3 gives 40 animals. clipLegs scans the whole 104 x 124 scratch box (12,896 cells) every frame and calls wg.solid / wg.tile for every leg pixel. The pre-existing rim() (kit/raster.ts:158) is the largest single draw function at 80 to 97 us a frame, because it rescans the scratch box for each rim call.

**Where.** src/prototypes/ebblight/species/lintel.ts: clipLegs, kneeInWall, the plate loop in draw (dot per web pixel), duckAnticipation/beamRoom; kit/raster.ts rim and clearTones. Limit the scans to the legs' and the plate's bounding boxes. Test solidity once per 5 px tile, not per pixel, and skip clipLegs when neither leg's box touches a solid or grating tile. Re-run the knee-in-wall search only when a foot lands, not every frame. Pass rim the box actually stamped. Target: Lintel draw at or under 60 us; bench draw at or under 0.18 ms in the flood state.

### CM4 (Creature motion, fix 4, medium): Float: outline on unlit walls, a readable sink, unmirrored pads, the knock wave's ticks

**Why.** A Float on an unlit wall reads only by its gut halo and a shut one not at all (check 1); at rest its outriggers are mirror images (pads at hull +-8); the wave measures 49 ticks between neighbours and a 30-tick dip against 18 and 6.

**Where.** src/prototypes/ebblight/species/float.ts: the dome's V3 rim across the whole cap where the backdrop is dark, a 1 px rim on a shut hull; one pad 1 px off its home at rest (MOTION 3.2 doze); knock-wave timing. Also: Floats park over sat Studs at (163,138) and (173,138) on r11's west pool line and the three fuse into one 17 px mass.

### CM5 (Creature motion, fix 5, medium): Lintel: finish the stops and the timing misses

**Why.** On screen the drop is 3, 6, 5, 6, 8, 8, 3, 1, 2 px: the plate eases to rest on the beam's sink instead of stopping dead with a jolt. Beam and both knees all stop on t37; the step's drop is on t41 (t43); the duck is linear, then a 40-tick tail (lowest t54 against t42); knees are 0.54 px apart at a hold; the resting comb reads as bars.

**Where.** src/prototypes/ebblight/species/lintel.ts: strike (end the beam's sink before or with the comb's stop so the hem stops in one tick, then the 1 px jolt; stagger the knees to t37 and t39), step settle, duck (line 908: a 30-tick smooth move), knee offsets at holds, web tone at rest.

### EB3 (Ecosystem behaviour, fix 3, medium): Make the watched Lintel hunt at R15's rate and match the unwatched rate to it

**Why.** Watched r11 for 6 tides: 0 strikes on seeds 1 and 3, 7 strikes and 3 catches on seed 2 (README: 3 strikes in 6 tides on seed 1). Unwatched, the r11 Lintel catches about 0.45 Floats a tide. It returns to its lair about t 257-273, 90 s after the ebb starts, so it has only about 30 s before the next knock to hunt in. R13 says the strike in view is the reference.

**Where.** species/lintel.ts (HUNGRY threshold against the 1,440 s hunger clock, the return route's pace, wadeNode toward its lair pool); the abstract catch in abstractStep; measure with the view held on r11 and r31 over 6 tides on 3 seeds

### AD8 (Art direction, fix 8, medium): Finish the far halls and thin the Float rows

**Why.** What keeps passing rooms plain. Colonnades in air are one arcade tier over flat grey bands (r12-low K3 65 x 28 px at (145,87), r21-low K2 100 x 31, r32-low K2 83 x 30) where ref-6 has two tiers. r10's far hall is still an arch in a flat frame. r01-high's open penstock is a flat K1 hole 49 x 49 px at (61,113). Six to nine Floats in an even row read as a string of lamps.

**Where.** bake/farhalls.ts (kind=colonnade: a second tier or piers to the floor). r10.room far hall prop (x 10-65, y 15-93). bake/machines/penstock-gates.ts. species/float.ts and eco/director.ts: fewer in view, bunched (needs the lead, R12 allows pool width / 30).

## What works and must not be broken

From the performance critic:

- Determinism is fixed and must stay: 153 hashes equal across two pages and Node through r00, r10, r11, r21 and r01 with animals in view. The view room's bake is attached in Node exactly as in the browser (VIEW_BAKE), and the final PNGs are identical.
- Lazy loading is clean: main index-*.js is still 10,303 B with only the meta record and the lazy route; the game chunk loads only on #/ebblight; the 42.7 KB debug chunk is a dynamic import behind the debug flag. lint-sim is clean, and no globalThis or window global is read in the sim.
- Room changes upload no room textures: 0 B on the cut frame and the two after it in every run, against round 1's 1.15 MB plus 8 texture creations and 8 deletions.
- Background work is bounded: worst frame 0.1 ms in play and 3.3 ms during a full rebake (round 1: 23.1 ms and 30 fps for 0.85 s).
- The death skip is spread over the hold: worst frame 5.3 ms in the capture and 9.1 ms in my mid-cycle rerun, against round 1's single 647 ms frame.
- Boot compiles and warms behind the status line: the longest task in play is 56 to 77 ms (round 1: 1,200 ms).
- The water refill is out of the tick: 33 ticks over 1 ms a cycle against 161 to 190; the fill runs as a spread job (water/tide.ts run).
- Static light is steady: 0 % changed static pixels frozen in four rooms, and live 0.0045 % at worst.
- The bench now records what CRITICS 5 asks: three states plus a rebake, per-frame CPU series, heap and GC, background, upload bytes from a GL counter, the cut, boot and the death skip, plus rounds.txt round against round with flags. That is what made the A/B above possible.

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

From the ecosystem behaviour critic:

- Float economy is now a population, not a counter: 0 releases on six seeds, births equal deaths over 20 tides (20-25 against 17-20), 61/54 over 60 tides, 352-392 row crossings a run, a single Float starvation in 100 seed-tides; spawning needs a raft with food. Do not reintroduce restocking.
- Lintel tide: walks at the knock within 1.4 s, leaves r11 and r31 before the line moves, roosts in r30 every high slack (19/19, one drawn), leaves the roost 7.6 s into the ebb, walks back by r31's stair and r21. Never dies in 60 tides with 0 releases.
- Deterministic and clean: same hashes on the repeat, no NaN, every room above 80 % biomass, R13's release cap met with 0.
- Hearing loses nothing: one splash in range on any tick is heard and turns the Lintel; out of range and footsteps are not. Lintel sight is still the honest cone with tile line of sight and a silhouette term; Float and Stud startles are gated on light.
- No stacks on entry: bodies are spread over their places, arrivals come through exits, nothing pops in after the cut frame.
- Captures now exist for every check: sense and abstract overlays, census map, time-lapses of r30 and r31 from the knock with the Lintel in them, positions and behaviours per frame, the moments watcher, knock and enter-return logs.
- The soak runs 20 real tides with an undying idle player and prints releases, births, deaths by cause and room, and moves by link.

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

