# Round 2 brief: Architect: contracts for the round, cross-owner imports, lint

Cut from `../round-1-critics.md` for this task. Each fix is quoted in full from the critic who wrote it; a fix may span several lanes, so **do the part that falls in the files you own** and leave the rest to its owner. Where a fix and `RULINGS.md` R12 or R13 disagree, the ruling wins. Line numbers are from round 1's code and may have moved.

## RR3 (Repo rules and interface, fix 3, medium): Remove the nine cross-owner imports in species files and the __ebLintel global; make the lint check owners

**Why.** Check 6 fails. Species reach past the contracts into eco and bake internals, the sim reads a debug global in production, and the lint cannot see either, so the rule will keep eroding.

**Where.** species/float.ts:39-42, species/lintel.ts:59-60, species/stud.ts:34-36: move what they need (anchor position, room range, string length, the ecology and nav extras) into contracts.ts Nav and Ecology, or record a named exception in ENGINE.md:141. species/lintel.ts:45-47 and :136-145: replace globalThis.__ebLintel with a contracted debug order (EbDebug to Game to the species) and update tools/ecosystem-world/capture.mjs:295-355. tools/ecosystem-world/lint-sim.mjs: add an owner table and a bare `globalThis` rule. Clear or list in STATUS.md the five remaining `// CONTRACT:` comments.

## EB1 (Ecosystem behaviour, fix 1, large): Give the Lintel a tide: a route, a roost, one per lair, and a knock that walks it

**Why.** R6's centrepiece (the procession) and CREATURES.md moment 3 cannot happen. All three Lintels are stocked on one node of r11 with the same seed, stand on one pixel at low, flood, high and ebb, hold 'roost' without moving for 80 s after the knock, then stand in 110 px of water through high slack. nav gives a WADER no route between any two lairs at any tide step, r30 has no Lintel home, and r11 has no legal wader ground at high tide. Nine starve in 20 tides. Target: at the knock every Lintel is walking within 2 s and is out of its pool before the line there has risen 10 px; at high slack all are in r30; within 20 s of the ebb they have left it.

**Where.** src/prototypes/ebblight/eco/nav.ts (WADER edges r11 -> r21 -> r31 -> r30 by the spillway stair, legal ground at each tide step); world/rooms r30 (a Lintel home mark at the drum frames), r01 and r21 (lairs, CREATURES.md 4.1: one per middle-row room), r11, r21, r31 (stair and landings a wader may stand on); eco/director.ts release() lines 173-196 (one per lair, seed mixed with the count so no twins, lairs spread before prey is weighed); species/lintel.ts roostNode() 386-399, abstractStep() 963-967, and the missing Lintel-Lintel spacing (table U5).

## WD2 (World design, fix 2, medium): Make secret S1 enterable, and make the validator use the engine's body

**Why.** A secret nobody can enter. The 14 px swimming box cannot pass the 10 px throat, yet the validator reports the bell colony in reach, so the tool that guards the map is wrong about it.

**Where.** src/prototypes/ebblight/player/player.ts (swim mode: take the upright 5 x 14 box when a vertical passage is narrower than 14 px), or r32.room rows 10-12 (throat x 8-9) if the lead prefers to widen it. src/prototypes/ebblight/world/validate.ts rule 9: fail vertical passages under 3 tiles wide and a breach of exactly 2 tiles unless the engine can do them.

## WD4 (World design, fix 4, large): Gate the three timed routes: the clack, the flap and the ebb current

**Why.** Three of the map's tide-gated routes are open at all times or never open, so the clock changes less of the map than WORLD.md 2.3 promises and the game's long goal (push the flap open) does not exist.

**Where.** src/prototypes/ebblight/world/movers.ts, world/grid.ts (setDoor), core/sim.ts (clock events), player/player.ts. (a) clack22 opens at t 0 and drops at the knock (t 35), with a visible open and shut state in r22. (b) flap22 opens when the player pushes up under it from r22, stays open and is saved; the two flap rows need rungs on x 39 once open (after a debug open, Up stops at tile y 1.4). (c) The player reads water.flow while swimming, so the r31 and r32 stairwell is one-way from t 180 to 214. The crosshead lift follows as the mover it already is in the plan.

## WD5 (World design, fix 5, medium): Carry the spillway light down to r32's water and give the slits an opening

**Why.** r32 has no light of its own by ruling R10; its water light is meant to arrive from r31 and stops 6 px inside the room. Three slits throw light from open exit tiles, so the light starts at the screen edge with a hard cut.

**Where.** src/prototypes/ebblight/light/lightbake.ts (FALL.stone [0.92, 230]: make the fall a prop argument so r31's three steps end on r32's line, 335 px below the slit). r31.room, r21.room and r12.room slit props; r30's stairwell foot, r20's drop and r11's well should show the same light arriving, or the slit needs a drawn aperture in a wall.

## RR1 (Repo rules and interface, fix 1, medium): Show a message for a lost context and a failed bake, and stop the sim while the picture is gone

**Why.** Check 5 fails on two of three states. A lost context leaves a blank frame with live controls while the sim runs on (99 ticks in 1.6 s: the player can drown unseen). A bake that throws leaves 'Baking the first room…' on screen forever. On phones a lost context is routine (tab switch, memory pressure).

**Where.** gfx/pipeline.ts:163-167 (onLost and onRestored need a callback out; a failed restore only logs). core/game.ts:361-372 (wrap the boot in try/catch and call shell.fail), :136, :213 and :316 (catch a throwing bake after boot, stop the loop, fail once). ui/shell.ts:353-363 (fail() is terminal; add a recoverable 'picture lost, restoring…' state that pauses the loop and clears on restore, with Reload as the next step). contracts.ts Pipeline and Shell; record the change in ENGINE.md 2.4. Add the three failure stills to capture.mjs.

## PF1 (Performance, fix 1, medium): Give the sim one light source in Node and in the browser

**Why.** Node and browser hashes split within 300-600 ticks in r11, r01, r21 and r20. The soak, the event log and the determinism check therefore describe a different world from the one played, and check 5 fails. Proven cause: only the browser attaches the visible room's bake to the light field.

**Where.** light/lightfield.ts (visible() line 100, ambientOf/grateOf/poolOf 106-146, attach 217); core/game.ts:222; tools/ecosystem-world/soak.mjs, capture.mjs nodeSim() and events; scenarios.json `determinism` script. Either Node tools bake and attach the view room exactly as cut() does (the bakers run in Node: 30-55 ms a room), through one shared helper, or the senses read the coarse estimate everywhere (lead to rule). Then make the determinism script leave r00: walk r00 to r10, sit 1,800 ticks in r11 with animals in view, hash across a room change.

## PF3 (Performance, fix 3, medium): Make the bench record what CRITICS 5 asks for

**Why.** Three checks failed partly on missing captures, and the one bench that exists flatters the build: it ran at low slack with every hunter abstract (803 dynamic pixels), reports only one-second means, labels the per-frame upload as 0.00 and hard-codes particles 0.

**Where.** debug/capture.ts bench() and core/game.ts stats (ms.upload at 299-301 excludes pipeline.frame's upload; `particles: 0` at 458); tools/ecosystem-world/capture.mjs cmdBench (setup at tide 'low', line 384). Add: per-frame CPU series (median, p99, max, count over 3x median); heap bytes per frame and GC drops (launch with --enable-precise-memory-info); background ms per frame and its maximum; a scripted cut r11 (58,9) walking east into r21 with cut-frame CPU and upload bytes; boot time and long tasks; the death-skip frame. Run it at mid-flood with two Lintels in view, tide running.

## EB6 (Ecosystem behaviour, fix 6, medium): Captures that can answer checks 4, 5 and 6

**Why.** Three checks could not be judged from the round's captures. There is no sense overlay and no abstract-world overlay picture; the overlay draws a body-radius circle and record dots, not cones, awareness, heard sounds or the per-node counts. Both time-lapse rooms hold no Lintel because the world is seeded with the view already there. The time-lapse .json has species totals only. soak.txt's tide rows count sim.tick() calls while its event lines use the clock (52,823 ticks apart by the end, after four player deaths), and its header calls 86.8 min of clock time 72.1 min. events.log shows bites for the visible room only and nothing for the knock.

**Where.** tools/ecosystem-world/capture.mjs setup() lines 80-100 and cmdTimelapse() 210-258 (seed with the view on r00, then cut; add overlay-senses and overlay-abstract stills; per frame and species: positions and behaviour counts; a time-lapse of r11 with its Lintel and of r31 or r30 from the knock); debug/overlay.ts 105-150; tools/ecosystem-world/soak.mjs (one tick column; a curled or god-mode player so 20 tides are 20 tides); eco/growth.ts log (per tide and room: b grazed, node moves, Studs below the crust at the knock, at the flood and at high slack, catches).

## What works and must not be broken

From the repo rules and interface critic:

- Cleanup is complete and measured, not assumed: after unmount every window and document listener, the style tags, all DOM, every rAF loop and window.__eb are gone and every WebGL2 context is lost, across 9 mount/unmount cycles with and without ?debug=1 and when leaving mid-boot or with the pause menu open. Do not change game.dispose, the signal wiring or pipeline.dispose's loseContext.
- Chunking is right: the home page loads only the 10.30 kB index; the 351.90 kB game chunk loads only on #/ebblight; the 21.56 kB debug chunk (API, HUD, overlay, capture) loads only with ?debug=1; meta.ts is the only eager file.
- The hidden state works: not listed, not found by search, never prefetched, reachable by URL, and the flag's purpose is written in ENGINE.md:62.
- No touch target under 40 px in 13 viewports from 320x568 to 1920x1080, in play, with the pause menu open and with Controls expanded; Pause grows to 48 px on coarse pointers.
- The landscape invariant holds everywhere tested, including with simulated notch insets: nothing ever overlaps the frame, the picture is always a whole number of device pixels per game pixel, and controls stay inside the safe area.
- Nothing is drawn in the frame: no text, numerals, icons or meters in any of the 24 room stills; gauge boards are ticks only.
- The no-WebGL2 panel is a model failure state: plain title, the cause, a next step and a Reload button with a busy state. Context restore already works silently from the CPU bakes.
- Feedback is good where it exists: Restart goes busy and narrates on the click; boot narrates three named steps; the move pad relabels itself Sneak inside the ring, two thumbs work at once, and everything releases on blur and pause.
- House style is consistent: K and S colours only, Lucide only, every class prefixed, all UI motion on the shared tokens, reduced motion honoured by OS setting and by an in-game switch.
- lint-sim, tsc and the build are green, and only the round-2 stub (ui/audio.ts) remains.

From the ecosystem behaviour critic:

- Deterministic and clean: the repeat run gives the same 21 hashes on seeds 1, 2, 3, 7 and 11 over 20 tides, 60 tides run without a NaN, and no species ever passes its ceiling.
- The growth layer is a real resource, not a meter: logistic regrowth with a floor, per-site biomass shared by the sim and the picture (pixel thresholds, group gain, stamped bites). Sites fall and recover (r11 site 6: 0.46 -> 0.67 in 5 min) and no room's mean went under 49.7 % on any seed.
- Studs in view answer the knock as R6 asks: 9 of 11 switch to climb within 0.4 s, and 9 are above the crust 67 s before the line first rises in r11. Wet Studs clamp; slots shut along the wall as a lit player passes (updates/round-1/13-sheet-stud-graze-clamp-wave-r11@4x.png).
- The Lintel's sight is an honest sense: a downward cone, tile line of sight, glow, light and a backlit silhouette term. It gave awareness 0.00 to a bright moving player above the beam, beside it at eye level and 100 px away, and it chose its own strike on sheet-lintel-wade with no order.
- All three species run on needs and utility scores with holds (kit/brain pick, hunger, fear, rest) and have both a real and an off-screen form; off-screen rooms really graze (11 of 12 rooms every tide) and Studs move between nodes.
- The light-fall loop closes: 79 bodies left light-falls and 48 seeded new growth in the 20-tide soak.
- The director keeps its promises: nothing is restocked in the visible room, hunters come back two tides after a death, and breeding stops at the ceiling.
- soak.mjs and the event log are readable and fast (20 tides twice in about 11 s), so every number above can be re-measured after each change.

From the world design critic:

- The tile geometry is exact: all 17 shared edges match tile for tile, all 19 links declare the same range on both sides, and the validator passes with no errors. Do not let machine or light work move a single border tile.
- Hardware that crosses edges mostly arrives to the pixel: the pump rod through three rooms, the two hidden pipes across r10|r20, the west main, the bearing deck, the gantry, the rungs and chain in five shafts, and the spillway's landings keeping their 3-row cadence through r30, r31 and r32.
- One water surface: the middle pool stands at row 28 across r11, r21 and r31, the bottom row at row 31 with both sumps held at row 28, and at high tide the four air pockets sit at their designed rows. The strip and time-lapse times for r02 and r11 match WORLD.md 2.3.
- r11 and r20 read as hubs at 1x: gate, gantry, arch and four exits in one; flywheel, ash shaft, bays and three exits in the other. r12's volute over its stepped sump and r00's den also read without notes.
- Real traversal works: 14 link directions crossed with real input, room cuts clean in all four directions, all three dens and secrets S2 and S3 enterable, no console error.
- Room files record every departure from WORLD.md in their header comments, which made this review possible.

From the performance critic:

- Steady-state CPU is well inside the desktop budget on average: 0.28-0.34 ms per frame in r11 at four tide states with 17-19 animals (budget 0.55), 0.48-0.52 ms with two Lintels in view, and tick + cosmetic step 0.105 ms with 39 real animals. The off-screen world is cheap: stepAbstract about 10 us per call.
- Static light does not crawl: zero changed static pixels with the sim frozen in six rooms at both tides, byte-identical repeat frames, and browser-to-browser determinism down to PNG bytes (also in r11 over 7,200 ticks).
- Lazy loading is clean: the library index gained 715 bytes and no game code, the 352 KB game chunk loads only on #/ebblight, and the API, HUD and capture code are a separate 21.6 KB chunk loaded only with ?debug=1.
- The frame is lean in GL terms: two texture uploads and four draws per frame, uniform locations cached, scratch buffers made once, the creature store in typed arrays with caps enforced (40 drawn, 12 lamps, 8,000 dynamic pixels).
- Room textures are ready before they are needed: all twelve rooms were baked 0.85 s after boot here, neighbours are held ahead, and cut() itself uploads nothing; the cut frame is small in absolute terms on desktop (1.5-2.5 ms).
- Timing tools exist from the first build (stats, HUD, bench link for phones, tier governor), and the bakers and the whole sim run in Node, which is what made every measurement above possible.

