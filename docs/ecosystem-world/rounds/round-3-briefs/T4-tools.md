# Round 3 brief: T4-tools, captures and measures

**You own**: `tools/ecosystem-world/**` (not `concept/`), `src/prototypes/ebblight/``debug/**`. (Paths without a folder are under `src/prototypes/ebblight/`.)

**Read first**: `RULINGS.md` R14, R15 (with all its follow-ups) and R16 (with "After the references were repainted") in full; then your critics' sections in `rounds/round-2-critics.md` if you need the evidence behind a fix; then the code you own.

## From the lead (this wins over the critics' wording below)

- **Only the official capture set counts from round 3** (R16): a sheet that fails to show an action that exists is a failed capture. Round 2's failures: the Stud clamp (the slot at full brightness in 24 of 24 cells), the Stud graze (a 2 px glow under a Lintel), the Float startle and knock wave, the pad lift; no Stud fall sheet; no Stud feeding in 35 of 36 room stills (stage the compares at a moment with one feeding and a grazed disc in view).
- **ref-4 is compared with r00** (already in `scenarios.json`: capture it). `ember-r32-low` stages the player inside a Float: move its tile.
- **The walk proves routes as well as links**: six legs from one exit to another across a room (r21 west to south by the crosshead and the flap, r22 west to east at low tide, r31 north to south on the ebb, and three of your choosing); every timed-route still and leg runs on the released clock.
- **The knock check counts bodies above the crust before the line rises**, not animals that changed state.
- **The bench** uses R16's slow-frame line, labels its staging cut, and reports each species' draw cost against its budget. Notched-inset phone captures. A sense-honesty capture that tests what it claims. The twin log compares mirrored poses; the debug API reads string tips.
- The motion critic writes its three words before opening `MOTION.md` 3: nothing for you to build, but the principles sheets must not print the words.

## The critics' fixes that fall to you

Quoted in full from round 2's verdicts. A fix may span several builders: do the part that falls in the files you own. Line numbers are from round 2's code and may have moved.

### CM6 (Creature motion, fix 6, medium): Capture set: sheets that do not show their action, and missing principles sheets

**Why.** Five official sheets show nothing of what they are named for; rows of every table cannot be scored for lack of a sheet; two measures mislead (the pad track shows 0 lift while the drawn pad lifts 3 px; the iron area lumps comb, beam and stilts).

**Where.** tools/ecosystem-world/scenarios.json and capture.mjs. sheet-lintel-come-down: 35 of 35 intervals differ by under 25 px or by one 1 px shift (it starts at t 178, before the turn). sheet-float-startle: gut lit in 24/24 (land the player 3 tiles away, not 6). sheet-float-sink: stage on lit water. sheet-player-idle-8s: the crop holds 15 of the 20 px, the tail and its curl are cut. sheet-player-eat-pry: no pry. Add the principles sheets listed under check 9; track the drawn pad; report iron area per part.

### CM1 (Creature motion, fix 1, medium): Stud: readable on dark growth, a real fall, and sheets that show it

**Why.** It fails check 1 on two sheets (a green dot, no boss) and gives check 9 its only 0 (row 7: no thrown fall). The official graze and clamp sheets show no bite and no clamp, though both exist: my r11 sheet has the clamp on t0, t3, t4, t5, t7.

**Where.** src/prototypes/ebblight/species/stud.ts: draw (a K3 lit edge that holds against an unlit backdrop, chosen from the light behind it as the player's rim is); lines 639-647 (add 20 px/s sideways in the pull direction, SIDE_SHUT, 1 px bounce, MOTION 3.3). tools/ecosystem-world/scenarios.json: stage graze and clamp in r11 on the gate with no Lintel in the crop, sample the graze every tick across a bite, add stud-fall and stud-graze principles sheets.

### EB6 (Ecosystem behaviour, fix 6, small): Fix the sense-honesty capture

**Why.** overlay-senses reports awareness 0.00 for a lit moving player under the Lintel only because a Float is the strongest target on every row. The sim does see the player (my probe: 1.5, strike at 1.1 s). The capture that should prove check 5 shows nothing.

**Where.** tools/ecosystem-world/capture.mjs cmdOverlays 1527-1557 (read the player's ghost awareness, id 0, not tr.seenA; stage with a hungry Lintel and with Floats both away and present; add a submerged dark-still case); debug overlay: draw the player's awareness

### EB8 (Ecosystem behaviour, fix 8, small): Make the logs tell the truth

**Why.** Every soak tide line says 'catches 0' while 18 Floats are eaten. events.log still sums bites for r00 only and its header says 4 tides. The critic has to re-derive these numbers.

**Where.** tools/ecosystem-world/soak.mjs (per-room catch counter); eco/growth.ts tide log; the events.log writer

### PF5 (Performance, fix 5, medium): Make the bench tell the truth about the worst case and attribute its own figures

**Why.** The bench's death skip is staged at cycle 1 t 238, so it skips only 1,329 ticks and reports a 5.3 ms worst frame. My rerun with a death at t 106-108 skipped 9,153 ticks with a worst frame of 9.1 ms (10.7 ms rAF). A death just after low slack skips about 16,000 ticks, about 135 a frame, and extrapolates to about 16 ms on this desktop. R13 says no frame of the skip is over budget. The regression above was also not attributable from the tool: the bench has no per-component or per-species draw split. The CPU series is quantised to 0.1 ms, which makes the over-3x count noisy at medians of 0.4 to 0.7 ms.

**Where.** tools/ecosystem-world/capture.mjs benchSkip (stage the death at low slack, t about 20) and cmdBench (an --ab <dist> mode that runs two builds in one session); core/game.ts Stats (per-species draw ms, pipeline uploadMs split, cut parts); debug/capture.ts bench(). Accumulate the series with frame-local performance.now differences summed in microseconds, or report the quantisation in bench.txt.

### RR4 (Repo rules and interface, fix 4, small): Add notched-inset phone captures to capture.mjs's phone step

**Why.** phone.txt measures 844x390@3 with no insets (533x300). Round 1 measured 427x240 on a notched 844x390. R13's outcome ('the picture is as big as the phone allows') is untested for the most common landscape phone shape.

**Where.** tools/ecosystem-world/capture.mjs, the phone step (simulate env(safe-area-inset-*) as round 1's probe6 did, via the .eb-inset-probe hook in style.css:24); add an 844x390 row with insets 47/47/21.

### WD2 (World design, fix 2, medium): Bring WORLD.md up to date on the crosshead, and carry its rider down

**Why.** 2.3's t 45-180 row and the r21 section say the crosshead does not move or collide, but it lifts riders 12 rows per beat and is the r21 ledge route. On the downstroke the deck drops away and the rider falls 0-3 px, unable to jump for a moment.

**Where.** docs/ecosystem-world/WORLD.md 2.3 and r21 (lines ~349, 618-659); src/prototypes/ebblight/player/player.ts (carry on a sinking solid mover, tolerance |vy| DT + 0.5) and world/movers.ts makeCrosshead. The integrator planned this for round 3.

## What works and must not be broken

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

From the repo rules and interface critic:

- Cleanup is complete, re-measured on this build: listeners, styles, DOM, rAF, window.__eb and every WebGL2 context are freed over 9 mount/unmount cycles, with and without debug, including leaving with the menu open. pipeline.dispose now also follows the mount signal, and init()'s throw path frees what it made.
- Chunking: the main index-*.js is unchanged at 10.30 kB and holds only meta plus the lazy import. The game (513.51 kB) loads only on #/ebblight and debug (api-*.js, 42.66 kB) only with ?debug=1. The hidden state works: not listed, not searchable, not prefetched, reachable by URL, and STATUS says what listing needs.
- Four failure panels (no WebGL2, lost, failed restore, failed bake), each with a cause, a next step and a busy Reload. A lost context stops the sim (0 ticks) and a restore resumes it.
- R13 phone outcomes: 667x375@2 shows 480x270 and 568x320@2 shows 320x180. The hint shows only where turning helps. No target under 40 px at six sizes in play, menu and Controls, and nothing over the picture.
- The module boundary is now enforced by the tool: lint-sim checks owners and globals on 80 files. Species reach the world only through Nav and Ecology, and the sim reads no debug global.
- Round-1 interface faults all fixed: the Quality tick shows on the selected option only, the 2x2 reflow at 320 px, the glow as a 4.28:1 gauge strip with neither face filled, control borders S3 at 3.4-4.0:1, 14 px text, portrait Tab order top to bottom, Escape collapses Controls first, and an OS reduced-motion change reaches the game.
- The debug HUD is closed by default; opened, it scrolls (360x277 at 844x390) and never covers Pause.

From the world design critic:

- Tile geometry is exact and has held: the validator passes strict with no warnings, all 16 linked room pairs are in one component (cycle rank 5), and 88 of 88 real-input legs arrive at both tides. No machine, light or mover work moved a border tile.
- The five timed routes now really gate the map: the clack shuts about 0.7 s after the knock and a player inside is shut in; the flap opens only from below and then stays open as rungs; the spill is one-way from t 181 to 214 and releases on time; the crosshead lifts a rider to the ledge on every beat. These must not regress.
- The east arch is one span (world.layout arch-e11, hall-e11) with one vanishing point. The hub's signature view across r11|r21 is whole, and r01's arch shares its springing and crown.
- Light now has openings and carries through rooms: the spillway shaft steps r30 94, r31 60, r32 47 and lands on r32's line; the r11 well grille lights r12; the r20 drop lights r21's line through the notched ledge.
- Every room has its own painted machine, 90 px or more, and no two rooms share a plate. r32's open bar screen with the outfall haze behind it and r22's pump casing with its far colonnade now give those rooms their jobs.
- Player safety fixes: ladders reach their tops after Up+Left, every r02 channel has rungs out, every den can be walked out of, and S1's 10 px throat admits the player (the player turns upright in a narrow shaft, R13).
- The capture set now has the real-input walk (walk.json with inputs, ticks and end tiles) and the timed-route stills r22-t30, r22-t40, r31-t195, r21-t70 and r21-t110.

