# Round 3 brief: U3-interface-docs, interface and documents

**You own**: `src/prototypes/ebblight/``ui/**`, `style.css`, `index.ts`; `docs/ecosystem-world/WORLD.md`, `CREATURES.md`, `ENGINE.md` (not 3.3), `MOTION.md` section 4 and its section 8. (Paths without a folder are under `src/prototypes/ebblight/`.)

**Read first**: `RULINGS.md` R14, R15 (with all its follow-ups) and R16 (with "After the references were repainted") in full; then your critics' sections in `rounds/round-2-critics.md` if you need the evidence behind a fix; then the code you own.

## From the lead (this wins over the critics' wording below)

- The no-WebGL2 panel and the failed-restore panel get their own next-step lines (the shared line is wrong for the first). The menu shows a scroll cue in short landscape. Portrait keeps the pad low.
- `WORLD.md`: S1 opens when the engine says (t 87 to 230); the crosshead is built (2.3 and r21 still call it unbuilt); r30's dominant light is the ash shaft; lairs are r11, r21 and r31; ref-4 pairs with r00. `CREATURES.md`: perches, Floats in rafts, the third Lintel, a Lintel home by low slack, the sat Stud's breath, the comb tilting with the beam, whatever R16 changed. `ENGINE.md`: the capture-tool table's ref-4 pairing. A document that contradicts the engine fails the check it belongs to: grep for every statement R14, R15 or R16 overrules and leave none.

## The critics' fixes that fall to you

Quoted in full from round 2's verdicts. A fix may span several builders: do the part that falls in the files you own. Line numbers are from round 2's code and may have moved.

### RR2 (Repo rules and interface, fix 2, small): Fix the no-WebGL2 panel's next-step line

**Why.** For a browser without WebGL2, 'Reloading often brings a lost picture back' is untrue: reloading cannot add WebGL2. The next step should be another browser, or turning on hardware acceleration. DESIGN.md 5 asks that the UI say what is actually happening.

**Where.** src/prototypes/ebblight/ui/shell.ts:538 (failCopy fallback). Split the no-WebGL2 message from the failed-restore message: both use this branch today.

### RR5 (Repo rules and interface, fix 5, small): Give the menu a scroll cue in short landscape

**Why.** At 568x320, 5 of 8 menu targets are below the fold, and Controls open puts 6 below it. The menu scrolls, but at 844x390 the Reduced motion row is cut at the dialog border with no fade or shadow to say there is more. It is a discoverability gap on exactly the phones the game is tuned for.

**Where.** src/prototypes/ebblight/style.css .eb-menu (~:385-400): a bottom fade or scroll shadow, or a two-column menu layout in landscape under 400 px tall.

### WD1 (World design, fix 1, small): Make S1's window match WORLD 2.3, or correct the document

**Why.** Check 4's one hard failure. The bell can be entered only from about t 87 to t 230, not t 80 to t 236: 13 s of a secret's window are missing, and the documents mislead every later check and every builder.

**Where.** r32.room (throat x 8-9, rows 10-12, pocket line=10), player swim surfacing in player/player.ts, or WORLD.md 1.5 and 2.3 (the 'S1 80-236' row). The lead should say which one moves. Add pinned S1 legs at t 80 and t 236 to scenarios.json walk.legs so this is caught.

### WD2 (World design, fix 2, medium): Bring WORLD.md up to date on the crosshead, and carry its rider down

**Why.** 2.3's t 45-180 row and the r21 section say the crosshead does not move or collide, but it lifts riders 12 rows per beat and is the r21 ledge route. On the downstroke the deck drops away and the rider falls 0-3 px, unable to jump for a moment.

**Where.** docs/ecosystem-world/WORLD.md 2.3 and r21 (lines ~349, 618-659); src/prototypes/ebblight/player/player.ts (carry on a sinking solid mover, tolerance |vy| DT + 0.5) and world/movers.ts makeCrosshead. The integrator planned this for round 3.

### WD5 (World design, fix 5, small): Rebalance r30's light so the food on the drum dominates

**Why.** WORLD says r30's dominant light is food on the drum, but the ash stairwell column has mean luminance 95 against the drum's 51, so the room's brightest shape is a shaft, not its food.

**Where.** r30.room 'prop grille L1 33 0 11 2 light=ash steps=3 fall=515' (lower the first step's strength in r30 only, keeping the r31 and r32 steps) or light/lightbake.ts; check that r31 still gets about 60 and r32's line about 87.

## What works and must not be broken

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

