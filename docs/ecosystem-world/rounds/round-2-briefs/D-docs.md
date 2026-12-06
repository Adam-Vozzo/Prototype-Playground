# Round 2 brief: Docs

Cut from `../round-1-critics.md` for this task. Each fix is quoted in full from the critic who wrote it; a fix may span several lanes, so **do the part that falls in the files you own** and leave the rest to its owner. Where a fix and `RULINGS.md` R12 or R13 disagree, the ruling wins. Line numbers are from round 1's code and may have moved.

## From the lead, after the first eight builders reported

- `MOTION.md`: apply the builders' requests that name it (the player's turn row as built; the
  Lintel's comb slide is 20 px, not 46) and fill each animal's "Built" column from the code as it
  stands. Change nothing else in it.
- `CREATURES.md` 2.4: the Lintel's hunt and its unwatched catch share one rate (a hunger gate and
  the watched catch interval, as `species/lintel.ts` has them); its economy and its lairs are in
  `RULINGS.md` R13, "Rulings made during round 2".
- `WORLD.md`: all seven machines are painted; far bays, gratings, growth points and the louvre's
  bars are in the room files' headers and `world/FORMAT.md`.

## From the architect, added after this brief was cut

Fold `world/FORMAT.md`'s "Round 2 additions" into `WORLD.md` 4.5, and bring `ENGINE.md` 2.1 (its
copy of the contract) and 2.4 (the change log) in line with `contracts.ts` as it now stands, pointing
to the file rather than copying it. `rounds/round-2-interfaces.md` lists every seam added this round.

## Owner's guidance, added after this brief was cut: the twelve principles of animation

The owner has ruled that creature animation is designed with, and assessed against, Disney's
twelve principles of animation. **Read `RULINGS.md` R14 in full before you start**; it sits beside
R12 and R13 and wins over this brief. `MOTION.md` (per-animal key poses, tick counts and the
critic's table) and `kit/motion.ts` (shared eases, the area-keeping squash-and-stretch pair,
anticipation and settle envelopes, a swing arc) are being written while the first builders work:
if they exist when you start, follow them and use the helpers rather than your own copies; if not,
work from R14, keep your own helpers small and local, say so in your report, and check again
before you finish. `CRITICS.md` 2.9 is how the motion critic will score it.

**Update: `MOTION.md` and `kit/motion.ts` now exist** (written, reviewed by the animation
director, ruled on by the lead; the helpers pass 47 checks). They are the source for every motion
number: where the summary below and `MOTION.md` differ, `MOTION.md` wins. Use the helpers.

**What it means for the documents.** `CREATURES.md` points to `MOTION.md` for every animal's motion rather than repeating it, and nothing in `CREATURES.md` or `ENGINE.md` may contradict R14 (for example a rigid part described as stretching, or an attack with no anticipation). `MOTION.md` itself is not yours to rewrite; correct it only where the code as built differs and the code is right.

## RR4 (Repo rules and interface, fix 4, small): Bring STATUS.md, ROUNDS.md and the design documents in line with what was built

**Why.** Check 7 fails. STATUS.md is the file every round reads first and it marks eight finished items open, miscounts the stand-in machines and contradicts itself on ref-6.

**Where.** docs/ecosystem-world/STATUS.md lines 33, 34, 117-121, 123-128, 130, 132; add a line on the hidden state and what listing needs (meta.ts:11, README.md table row and the prototypes tree). ROUNDS.md: the round-1 entry. CREATURES.md:813 (0.015). WORLD.md:545 (16,9), r21 kerb row 28, r02 far hall. ENGINE.md:118, :121 and section 6.1 (the nine extra debug methods). `git rm --cached` captures/a12-skeleton (7.0 MB, ignored by .gitignore:7 but tracked) or say why it stays.

## EB1 (Ecosystem behaviour, fix 1, large): Give the Lintel a tide: a route, a roost, one per lair, and a knock that walks it

**Why.** R6's centrepiece (the procession) and CREATURES.md moment 3 cannot happen. All three Lintels are stocked on one node of r11 with the same seed, stand on one pixel at low, flood, high and ebb, hold 'roost' without moving for 80 s after the knock, then stand in 110 px of water through high slack. nav gives a WADER no route between any two lairs at any tide step, r30 has no Lintel home, and r11 has no legal wader ground at high tide. Nine starve in 20 tides. Target: at the knock every Lintel is walking within 2 s and is out of its pool before the line there has risen 10 px; at high slack all are in r30; within 20 s of the ebb they have left it.

**Where.** src/prototypes/ebblight/eco/nav.ts (WADER edges r11 -> r21 -> r31 -> r30 by the spillway stair, legal ground at each tide step); world/rooms r30 (a Lintel home mark at the drum frames), r01 and r21 (lairs, CREATURES.md 4.1: one per middle-row room), r11, r21, r31 (stair and landings a wader may stand on); eco/director.ts release() lines 173-196 (one per lair, seed mixed with the count so no twins, lairs spread before prey is weighed); species/lintel.ts roostNode() 386-399, abstractStep() 963-967, and the missing Lintel-Lintel spacing (table U5).

## WD3 (World design, fix 3, medium): Draw the east arch once, across the r11|r21 seam

**Why.** The hub's signature view is cut in two: two arches of different size and height with a 14 px pier exactly where WORLD.md puts the crown, and two separate far halls 12 tiles apart.

**Where.** The arch painter under src/prototypes/ebblight/bake/, r11.room ('prop arch L1 47 5 16 28', its farhall vp=56,28) and r21.room ('prop arch L1 0 5 9 28'). Give the arch world coordinates: r11 x 47 to r21 x 8 (26 tiles), springing row 14, crown row 5 at the seam; each room draws its clipped half and the same far hall from one world vanishing point; no pier at r11 x 312-319 and r21 x 0-5. Bring r01's arch (crown now row 9.4) onto the same arcade.

## WD4 (World design, fix 4, large): Gate the three timed routes: the clack, the flap and the ebb current

**Why.** Three of the map's tide-gated routes are open at all times or never open, so the clock changes less of the map than WORLD.md 2.3 promises and the game's long goal (push the flap open) does not exist.

**Where.** src/prototypes/ebblight/world/movers.ts, world/grid.ts (setDoor), core/sim.ts (clock events), player/player.ts. (a) clack22 opens at t 0 and drops at the knock (t 35), with a visible open and shut state in r22. (b) flap22 opens when the player pushes up under it from r22, stays open and is saved; the two flap rows need rungs on x 39 once open (after a debug open, Up stops at tile y 1.4). (c) The player reads water.flow while swimming, so the r31 and r32 stairwell is one-way from t 180 to 214. The crosshead lift follows as the mover it already is in the plan.

## WD8 (World design, fix 8, medium): Give r21, r22, r31 and r30 their jobs in the room files

**Why.** After the machines are painted these rooms still will not read: r21's light never reaches the line and its frame runs through the den, r22 has no depth, a third of r31 is blank, and D3 is an empty box.

**Where.** r21.room: keep the crosshead's west guide (x 24-25) out of den D2's chamber (x 15-26), by masking machine pixels in the den region or moving the frame; let the slit's column reach the line (the ledge at rows 17-18 stops it 55 px short at low tide); put something on the east wall x 42-61. r22.room: add a far hall. r31.room: open the solid tower x 44-63 as a bay or far hall. r30.room: restore 'prop valve L2 58 3 3 6 kind=gate-valve'. r12 volute painter: bend its discharge to the rising main at x 2-3. WORLD.md 3 to match.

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

