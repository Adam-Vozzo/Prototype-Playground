# Round 2 brief: Lane B, task 4: room logic

Cut from `../round-1-critics.md` for this task. Each fix is quoted in full from the critic who wrote it; a fix may span several lanes, so **do the part that falls in the files you own** and leave the rest to its owner. Where a fix and `RULINGS.md` R12 or R13 disagree, the ruling wins. Line numbers are from round 1's code and may have moved.

## From the lead, after the first eight builders reported (this wins over the fixes below)

Read `RULINGS.md` R13's "Rulings made during round 2". For you it means:

- **Lairs: r11, r21 and r31 only.** No lair in r01 (do not raise its links: r01 stays the room a
  Lintel cannot enter) and none in the drowned row (remove the `l` marks in r02 and r12 if no route
  to the roost exists from them).
- **r11's lair must be where the Floats are.** Today its pool (nav nodes 128 and 129) cannot be
  reached by a wader from the west pool where Floats gather, so a watched Lintel rarely has prey.
  Move the lair mark or join the pools, and give the route to the roost ground a wader can stand
  on at each tide step until it has passed (at high tide r11 has only 4 such tiles).
- r30's roost mark `r` is already in (27,28). r11 row 11 and r21 row 11 are now open air under a
  grating on row 10 (B3): check nav and the walk tests there.
- B3 left r31's solid east tower alone and three low-tide mid bands fell (r22 23.1 to 18.4, r31
  23.4 to 18.5, r32 23.0 to 20.0) when far bays replaced lit brick. Where your room changes can
  win them back without breaking a border tile, do; the art pass after integration takes the rest.
- A drowned room names the reference whose light it takes in its header (lane P asked:
  `light/lightbake.ts` has a `// CONTRACT:` table that lists r12 as ref-2 until then). Add the
  header key to the room files and the parser; lane P reads it.

## From the architect, added after this brief was cut

`r30.room`'s header still says the parser refuses `prop valve`. It accepts it now, so den D3's valve
stack goes back and the stale note goes. `world/FORMAT.md` has a "Round 2 additions" section (the
roost mark, lairs, spans across a seam, the `fall` argument): it is the format you write to.

## WD2 (World design, fix 2, medium): Make secret S1 enterable, and make the validator use the engine's body

**Why.** A secret nobody can enter. The 14 px swimming box cannot pass the 10 px throat, yet the validator reports the bell colony in reach, so the tool that guards the map is wrong about it.

**Where.** src/prototypes/ebblight/player/player.ts (swim mode: take the upright 5 x 14 box when a vertical passage is narrower than 14 px), or r32.room rows 10-12 (throat x 8-9) if the lead prefers to widen it. src/prototypes/ebblight/world/validate.ts rule 9: fail vertical passages under 3 tiles wide and a breach of exactly 2 tiles unless the engine can do them.

## WD3 (World design, fix 3, medium): Draw the east arch once, across the r11|r21 seam

**Why.** The hub's signature view is cut in two: two arches of different size and height with a 14 px pier exactly where WORLD.md puts the crown, and two separate far halls 12 tiles apart.

**Where.** The arch painter under src/prototypes/ebblight/bake/, r11.room ('prop arch L1 47 5 16 28', its farhall vp=56,28) and r21.room ('prop arch L1 0 5 9 28'). Give the arch world coordinates: r11 x 47 to r21 x 8 (26 tiles), springing row 14, crown row 5 at the seam; each room draws its clipped half and the same far hall from one world vanishing point; no pier at r11 x 312-319 and r21 x 0-5. Bring r01's arch (crown now row 9.4) onto the same arcade.

## WD5 (World design, fix 5, medium): Carry the spillway light down to r32's water and give the slits an opening

**Why.** r32 has no light of its own by ruling R10; its water light is meant to arrive from r31 and stops 6 px inside the room. Three slits throw light from open exit tiles, so the light starts at the screen edge with a hard cut.

**Where.** src/prototypes/ebblight/light/lightbake.ts (FALL.stone [0.92, 230]: make the fall a prop argument so r31's three steps end on r32's line, 335 px below the slit). r31.room, r21.room and r12.room slit props; r30's stairwell foot, r20's drop and r11's well should show the same light arriving, or the slit needs a drawn aperture in a wall.

## WD6 (World design, fix 6, small): Fix the ladder snag and the 10 px leap

**Why.** Both break designed routes with ordinary input: the r02 to r01 escape of the first three minutes stalls under the ledge and again under the soffit, and a missed jump in the Low Beds strands the player until the flood.

**Where.** src/prototypes/ebblight/player/player.ts. Ladder case: 'vx = (rungX - cx) * 6' never reaches the centre from the left, and the left edge of 'blocked' has no tolerance; snap to the rung centre. Swim leap: LEAP = 10 lands feet exactly level with a 2-tile rim and fails to the right but not to the left; raise it to 12 or fix the edge test. r02.room: beds A and C (tops row 29) could also gain a one-tile step at each channel end. Ladders to retest: r02 x 12 and x 4, r30 x 8, r10 x 50, r22 x 59.

## WD8 (World design, fix 8, medium): Give r21, r22, r31 and r30 their jobs in the room files

**Why.** After the machines are painted these rooms still will not read: r21's light never reaches the line and its frame runs through the den, r22 has no depth, a third of r31 is blank, and D3 is an empty box.

**Where.** r21.room: keep the crosshead's west guide (x 24-25) out of den D2's chamber (x 15-26), by masking machine pixels in the den region or moving the frame; let the slit's column reach the line (the ledge at rows 17-18 stops it 55 px short at low tide); put something on the east wall x 42-61. r22.room: add a far hall. r31.room: open the solid tower x 44-63 as a bay or far hall. r30.room: restore 'prop valve L2 58 3 3 6 kind=gate-valve'. r12 volute painter: bend its discharge to the rising main at x 2-3. WORLD.md 3 to match.

## EB1 (Ecosystem behaviour, fix 1, large): Give the Lintel a tide: a route, a roost, one per lair, and a knock that walks it

**Why.** R6's centrepiece (the procession) and CREATURES.md moment 3 cannot happen. All three Lintels are stocked on one node of r11 with the same seed, stand on one pixel at low, flood, high and ebb, hold 'roost' without moving for 80 s after the knock, then stand in 110 px of water through high slack. nav gives a WADER no route between any two lairs at any tide step, r30 has no Lintel home, and r11 has no legal wader ground at high tide. Nine starve in 20 tides. Target: at the knock every Lintel is walking within 2 s and is out of its pool before the line there has risen 10 px; at high slack all are in r30; within 20 s of the ebb they have left it.

**Where.** src/prototypes/ebblight/eco/nav.ts (WADER edges r11 -> r21 -> r31 -> r30 by the spillway stair, legal ground at each tide step); world/rooms r30 (a Lintel home mark at the drum frames), r01 and r21 (lairs, CREATURES.md 4.1: one per middle-row room), r11, r21, r31 (stair and landings a wader may stand on); eco/director.ts release() lines 173-196 (one per lair, seed mixed with the count so no twins, lairs spread before prey is weighed); species/lintel.ts roostNode() 386-399, abstractStep() 963-967, and the missing Lintel-Lintel spacing (table U5).

## PF4 (Performance, fix 4, medium): Cap background bake slices and split the long bake steps

**Why.** For 0.85 s after boot every frame spends 12.4 ms (max 23.1) baking and the game runs at 30 fps on this desktop; CRITICS allows 4 ms. Single generator steps of 7.7-12.3 ms make any budget unenforceable; on a phone one step would be 30-50 ms.

**Where.** core/game.ts idle() 306-319 (SLICE_MS 1.8, FRAME_WORK_MS 12, budget line 309); bake/bake.ts and bake/section.ts terrain stages (r12 11.0 ms, r01 7.8, r11 7.7 per step: yield per band of rows inside the distance transform, section paint and geometry write); light/lightbake.ts steps are already 0.7-1.9 ms. Lead to rule 4 ms against ENGINE 3.2f's 12 ms.

## What works and must not be broken

From the world design critic:

- The tile geometry is exact: all 17 shared edges match tile for tile, all 19 links declare the same range on both sides, and the validator passes with no errors. Do not let machine or light work move a single border tile.
- Hardware that crosses edges mostly arrives to the pixel: the pump rod through three rooms, the two hidden pipes across r10|r20, the west main, the bearing deck, the gantry, the rungs and chain in five shafts, and the spillway's landings keeping their 3-row cadence through r30, r31 and r32.
- One water surface: the middle pool stands at row 28 across r11, r21 and r31, the bottom row at row 31 with both sumps held at row 28, and at high tide the four air pockets sit at their designed rows. The strip and time-lapse times for r02 and r11 match WORLD.md 2.3.
- r11 and r20 read as hubs at 1x: gate, gantry, arch and four exits in one; flywheel, ash shaft, bays and three exits in the other. r12's volute over its stepped sump and r00's den also read without notes.
- Real traversal works: 14 link directions crossed with real input, room cuts clean in all four directions, all three dens and secrets S2 and S3 enterable, no console error.
- Room files record every departure from WORLD.md in their header comments, which made this review possible.

From the ecosystem behaviour critic:

- Deterministic and clean: the repeat run gives the same 21 hashes on seeds 1, 2, 3, 7 and 11 over 20 tides, 60 tides run without a NaN, and no species ever passes its ceiling.
- The growth layer is a real resource, not a meter: logistic regrowth with a floor, per-site biomass shared by the sim and the picture (pixel thresholds, group gain, stamped bites). Sites fall and recover (r11 site 6: 0.46 -> 0.67 in 5 min) and no room's mean went under 49.7 % on any seed.
- Studs in view answer the knock as R6 asks: 9 of 11 switch to climb within 0.4 s, and 9 are above the crust 67 s before the line first rises in r11. Wet Studs clamp; slots shut along the wall as a lit player passes (updates/round-1/13-sheet-stud-graze-clamp-wave-r11@4x.png).
- The Lintel's sight is an honest sense: a downward cone, tile line of sight, glow, light and a backlit silhouette term. It gave awareness 0.00 to a bright moving player above the beam, beside it at eye level and 100 px away, and it chose its own strike on sheet-lintel-wade with no order.
- All three species run on needs and utility scores with holds (kit/brain pick, hunger, fear, rest) and have both a real and an off-screen form; off-screen rooms really graze (11 of 12 rooms every tide) and Studs move between nodes.
- The light-fall loop closes: 79 bodies left light-falls and 48 seeded new growth in the 20-tide soak.
- The director keeps its promises: nothing is restocked in the visible room, hunters come back two tides after a death, and breeding stops at the ceiling.
- soak.mjs and the event log are readable and fast (20 tides twice in about 11 s), so every number above can be re-measured after each change.

From the performance critic:

- Steady-state CPU is well inside the desktop budget on average: 0.28-0.34 ms per frame in r11 at four tide states with 17-19 animals (budget 0.55), 0.48-0.52 ms with two Lintels in view, and tick + cosmetic step 0.105 ms with 39 real animals. The off-screen world is cheap: stepAbstract about 10 us per call.
- Static light does not crawl: zero changed static pixels with the sim frozen in six rooms at both tides, byte-identical repeat frames, and browser-to-browser determinism down to PNG bytes (also in r11 over 7,200 ticks).
- Lazy loading is clean: the library index gained 715 bytes and no game code, the 352 KB game chunk loads only on #/ebblight, and the API, HUD and capture code are a separate 21.6 KB chunk loaded only with ?debug=1.
- The frame is lean in GL terms: two texture uploads and four draws per frame, uniform locations cached, scratch buffers made once, the creature store in typed arrays with caps enforced (40 drawn, 12 lamps, 8,000 dynamic pixels).
- Room textures are ready before they are needed: all twelve rooms were baked 0.85 s after boot here, neighbours are held ahead, and cut() itself uploads nothing; the cut frame is small in absolute terms on desktop (1.5-2.5 ms).
- Timing tools exist from the first build (stats, HUD, bench link for phones, tier governor), and the bakers and the whole sim run in Node, which is what made every measurement above possible.

