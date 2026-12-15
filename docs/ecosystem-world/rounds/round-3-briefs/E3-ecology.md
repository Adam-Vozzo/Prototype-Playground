# Round 3 brief: E3-ecology, ecology and the Stud

**You own**: `eco/**`, `species/stud.ts`, `species/float.ts` (its unwatched rules only: the Float's rig and watched behaviour belong to the next builder), `tools/ecosystem-world/soak.mjs`. (Paths without a folder are under `src/prototypes/ebblight/`.)

**Read first**: `RULINGS.md` R14, R15 (with all its follow-ups) and R16 (with "After the references were repainted") in full; then your critics' sections in `rounds/round-2-critics.md` if you need the evidence behind a fix; then the code you own.

## From the lead (this wins over the critics' wording below)

- **At the knock a Stud climbs to a perch** (R16): any brick back-plane tile two tiles or more above the crust, no food needed; navigation offers perches in every tidal room. Round 1 had 9 of 11 climbing before the water; round 2 has 2 of 10. The capture's "16 of 16 react" counted Studs that flicked to a climb state and did not move: the check is bodies above the crust before the line rises.
- **Capacity is the world's, watched or not**: the unwatched step obeys pool capacity, so a cut shows the census.
- **Grazing must show**: the 30 % biomass floor stays, and each tidal room has a site under 0.6 at some point of each tide; at low slack about a third of a room's Studs graze (R12's four open slots stand). Round 2: 12 of 214 sites ever under 0.6; r11's lowest site 0.85.
- **Three lairs, three Lintels**: the third lair fills once r21 holds a raft at low slack.
- **A sat Stud breathes**: every 3 to 8 s (seeded, never in step with a neighbour) its slot cracks to a dark slit for 4 to 6 ticks; no two within 12 px together.
- **The Stud's fall is on an arc** (the one row at 0 in the twelve principles): 20 px/s sideways, 1 px off the chord on a fall of 12 px or more, drawn SIDE_SHUT (`MOTION.md` 3.3). **The Stud reads on dark growth**: its boss outline holds against growth behind it (rim by backdrop).
- The soak must still pass R13 on seeds 1 to 3 (no releases, births within 10 % of deaths over 60 tides); record before and after.

## The critics' fixes that fall to you

Quoted in full from round 2's verdicts. A fix may span several builders: do the part that falls in the files you own. Line numbers are from round 2's code and may have moved.

### EB1 (Ecosystem behaviour, fix 1, medium): Give tidal Studs somewhere to climb at the knock

**Why.** R6's Stud warning, round 1's best-working behaviour, now fails. Nav has 1-3 crawler nodes above crust row 10 in r01, r11, r21 and r31, none with a site, and NODE_MAX caps each. In view, 8 of 10 r11 Studs sit still through the knock and clamp where the water finds them. Unwatched, 0 of 9-12 r21 Studs climb in any of 19 tides. Target: at the knock, at least 80 % of a tidal room's Studs below the crust are above it before the line first rises (watched and in the soak's knock/flood/high columns), at most 2 per node, none 4-adjacent (R12).

**Where.** src/prototypes/ebblight/eco/nav.ts (crawler roost nodes on back-plane brick or iron above the crust, at least the room's Stud cap per room); species/stud.ts climbGoal() 573-597 and abstractCount 1014-1030 (or let the goal be any free back-plane tile above the crust); world/rooms r01, r11, r21, r31; capture.mjs knock (count 'moved', not a one-tick behaviour flick)

### EB2 (Ecosystem behaviour, fix 2, medium): Unwatched Floats obey pool capacity, so a cut shows the census

**Why.** Entering r11 shows 3 Floats where the world counts 6, and returning shows 4 of 5. The remaining counts sit invisible in the room on screen. Unwatched r11, r01 and r12 are over capacity in 25-56 % of samples, by up to 5. This is the round-1 complaint that the two levels of detail disagree, in a new form.

**Where.** species/float.ts abstractCount (about 1054-1260: apply nav.poolCap per node at the current step and carry the surplus through water links, as the body rule does); eco/population.ts realise and the 'left counted' path at line 117; countBack (keep last real positions so a return moves Floats under 2 px)

### EB4 (Ecosystem behaviour, fix 4, medium): Bring back visible grazing pressure

**Why.** Growth is now barely eaten. Over 8 tides only 12 of 214 sites ever go under 0.6, and in r11 every site stays at 0.85 or above (round 1: 0.20-0.27). Room biomass sits between 80 and 99 %. Populations are held by room caps (Studs stop budding at about 120) and by pool capacity, not by food, so 'grazing darkens growth' cannot be seen in any capture.

**Where.** species/stud.ts and species/float.ts bite and hunger constants (BITE.GRAZE, HUNGER_S), eco/growth.ts regrowth; CREATURES.md 1.3 numbers; add a per-tide 'sites under 0.6' column to soak.mjs

### EB5 (Ecosystem behaviour, fix 5, small): Place the third Lintel in r21's lair

**Why.** CREATURES 4.1 and R13 give one Lintel to each of r11, r21 and r31, three in all. The director places 2 and never more: r21 holds 0 Floats at the opening stock, LAIR_PREY = 3 blocks a release not forced by the clamp, and 2 is the floor. Lintels are 2-2 for 60 tides, and r21 never has a hunter.

**Where.** src/prototypes/ebblight/eco/director.ts lines 270-290 (opening stock: release by lair even under LAIR_PREY, or a later release once r21 holds a raft); world/rooms/r21.room lair pool food

### EB7 (Ecosystem behaviour, fix 7, medium): Find the r32 Stud starvation and node thrash

**Why.** In r32, 8 of 14 (seed 1), 10 of 11 (seed 2) and 7 of 11 (seed 5, 60 tides) Stud deaths are starvations, in a room whose biomass is 84-94 %. Node moves run 1257-1397 a tide in tides 1-10 (other rooms 0-57), and sites s2 and s4 sit at the 0.20 floor without regrowing over 8 tides.

**Where.** species/stud.ts abstractCount (the 'over' alternation and food choice around 1030-1050); world/rooms/r32.room sites; soak.mjs per-room node moves

### EB8 (Ecosystem behaviour, fix 8, small): Make the logs tell the truth

**Why.** Every soak tide line says 'catches 0' while 18 Floats are eaten. events.log still sums bites for r00 only and its header says 4 tides. The critic has to re-derive these numbers.

**Where.** tools/ecosystem-world/soak.mjs (per-room catch counter); eco/growth.ts tide log; the events.log writer

### CM1 (Creature motion, fix 1, medium): Stud: readable on dark growth, a real fall, and sheets that show it

**Why.** It fails check 1 on two sheets (a green dot, no boss) and gives check 9 its only 0 (row 7: no thrown fall). The official graze and clamp sheets show no bite and no clamp, though both exist: my r11 sheet has the clamp on t0, t3, t4, t5, t7.

**Where.** src/prototypes/ebblight/species/stud.ts: draw (a K3 lit edge that holds against an unlit backdrop, chosen from the light behind it as the player's rim is); lines 639-647 (add 20 px/s sideways in the pull direction, SIDE_SHUT, 1 px bounce, MOTION 3.3). tools/ecosystem-world/scenarios.json: stage graze and clamp in r11 on the gate with no Lintel in the crop, sample the graze every tick across a bite, add stud-fall and stud-graze principles sheets.

### CM7 (Creature motion, fix 7, small): A life sign for a sat Stud (after the lead rules)

**Why.** All 10 Studs in the hub at low slack sit shut and change 0 pixels in 10 s. R12 makes them bolts, so check 6 passes on a ruling, not on the screen, and the round-1 strength 'slots clamp in sequence as the player passes' has nothing left to show there.

**Where.** RULINGS.md first, then src/prototypes/ebblight/species/stud.ts animate: something that is not a slot light, for example the 2-tick rim jolt as a sat Stud re-seats 1 px every 5-8 s, seeded, off under reduced motion.

## What works and must not be broken

From the ecosystem behaviour critic:

- Float economy is now a population, not a counter: 0 releases on six seeds, births equal deaths over 20 tides (20-25 against 17-20), 61/54 over 60 tides, 352-392 row crossings a run, a single Float starvation in 100 seed-tides; spawning needs a raft with food. Do not reintroduce restocking.
- Lintel tide: walks at the knock within 1.4 s, leaves r11 and r31 before the line moves, roosts in r30 every high slack (19/19, one drawn), leaves the roost 7.6 s into the ebb, walks back by r31's stair and r21. Never dies in 60 tides with 0 releases.
- Deterministic and clean: same hashes on the repeat, no NaN, every room above 80 % biomass, R13's release cap met with 0.
- Hearing loses nothing: one splash in range on any tick is heard and turns the Lintel; out of range and footsteps are not. Lintel sight is still the honest cone with tile line of sight and a silhouette term; Float and Stud startles are gated on light.
- No stacks on entry: bodies are spread over their places, arrivals come through exits, nothing pops in after the cut frame.
- Captures now exist for every check: sense and abstract overlays, census map, time-lapses of r30 and r31 from the knock with the Lintel in them, positions and behaviours per frame, the moments watcher, knock and enter-return logs.
- The soak runs 20 real tides with an undying idle player and prints releases, births, deaths by cause and room, and moves by link.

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

