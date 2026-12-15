# Round 3 brief: L1-light, the light

**You own**: `light/**`, `gfx/**`, `water/**`, `bake/materials.ts`. (Paths without a folder are under `src/prototypes/ebblight/`.)

**Read first**: `RULINGS.md` R14, R15 (with all its follow-ups) and R16 (with "After the references were repainted") in full; then your critics' sections in `rounds/round-2-critics.md` if you need the evidence behind a fix; then the code you own.

## From the lead (this wins over the critics' wording below)

- **A pool dims as its colony drowns** (R16, "After the references were repainted"): one gain per emitter group that follows the share of its emitters in air; a colony wholly under water lights nothing above the line. `eblib.air_share` is the spec.
- **The mirror keeps the colour of what it reflects**, in the mirror rows only (brick under the amber, verdigris under food, the water's ramp under unlit masonry). The engine's mirror snaps to K and W today.
- **A halo is drawn on open water only**: the solid a colony grows on takes the dark tint (V1, V2), never V3, so no bright tablets; a bead-string's halo is two steps under its beads. `eblib.wet_food` is the spec.
- **One owner per pixel where amber meets food**: the border is a line, never a speckled field wider than 9 px (r10 at x 174-198, y 93-126; r30 at x 96-150, y 96-114; r31, r12 and r02 at low tide).
- **The T1 line is drawn over a grating's rail** at high slack (r11 y 50, r21): the line reads through crust-row gratings.
- **The player under water lies on lit water**: the halo is never under 12 px (the rim itself is the player builder's).
- **Dens**: the den sub-palette offers no A (D3 in r30 holds 162 px of A1/A2; D1's floor cut line is A2); a den valve inside the amber pool takes the amber owner's ramp; the bore does not leak light.
- **Food light in air is pools, not fields**: r20's V family is 16.7 % of the frame against ref-3's 8.2 %; no upper-works room may carry more V than its reference by half again. r11 at mid tide is 3.44 % above L* 50 (limit 3); r00 is 1.15 % (den row limit 1: the shaft's A4 step).
- The new value table is in `ART_BIBLE.md` section 3; the round's work list is `updates/round-3/README.md`.
- Performance critic's fix 2 is yours as well: cache the R15 tank-origin pass in the pipeline.

## The critics' fixes that fall to you

Quoted in full from round 2's verdicts. A fix may span several builders: do the part that falls in the files you own. Line numbers are from round 2's code and may have moved.

### AD1 (Art direction, fix 1, small): Draw the tide line over crust-row gratings

**Why.** Pillar 1 is missing from the hub's flood picture. r11-high shows the line in 28 of 260 columns (round 1: 30 of 320) and r21-high loses 40, because the grate's S1 rail is painted on the line's own row. R12 asked for the line to read through. This clears check 1.

**Where.** bake/props.ts (the GRATE tile painter near line 402) and the line write in gfx/shaders/composite.ts: write the line after the rail, or drop the rail one row. Rooms r11 (row 10) and r21. debug/capture.ts and tools/ecosystem-world/measure.py: a grate column is not a body.

### AD2 (Art direction, fix 2, small): Give the player its rim back and make the ember player findable

**Why.** Check 5. The rim is chosen from the light at the body, the player's own lamp included, so it never shows while the lamp is on: 0 B3 px in 24 lights-off stills and on dark backdrops (r12-low, r31-low, r01-low). At ember the player is lost in a sheet (ember-r32-low) and is a 6.5 px crescent under water.

**Where.** player/rig.ts decideRim (lines 796-804): decide from what is behind the back row, not from the lamp at the body; keep the hysteresis. gfx/shaders/composite.ts u_halo (line 453): a floor on the halo radius so a 20 px body sits on lit water (needs the lead, R12 sets 6 + 10 x glow). A halo or pool for a body half in a sheet (r32-low).

### AD3 (Art direction, fix 3, medium): One owner per pixel where amber meets food

**Why.** Check 4. Borders are meant to be 2 px; r10 has a 24 x 33 px speckle of green in the amber pool, r30 54 x 18, and r31-low, r12-low and r02-low have smaller ones. The references' widest is 9 x 9. It is new since round 1.

**Where.** gfx/shaders/composite.ts own3 (lines 186-197): hysteresis or a low-passed owner so two level lights do not flip per pixel; consider amber winning inside its own pool. Rooms r10 (x 174-198, y 93-126), r30 (x 96-150, y 96-114), r31, r12, r02. gfx/palette.ts den row: no A in D3 (162 px) or on D1's cut line.

### AD4 (Art direction, fix 4, small): Paint the den valves on the amber owner's ramp and stop the bore leak

**Why.** Check 10 and R15's own den test (nothing cool in the pool). The valve's yoke, wheel and flanges are K3/K2 inside the lamp: 190 px in D2, 242 in D1, against 9 in ref-4. D2 also throws a B/S checker through the bore onto the shaft wall.

**Where.** bake/machines/gate-valve.ts (the exact K3/K2 inks, lines 108-146): where amber owns the pixel use K0, K1 and B1, with B2 for the highlight. gfx/palette.ts LUT_X.AMBER_IRON ('K B1-B2' lets K2/K3 through). r21: the lamp at the bore, x 40-60, y 33-48.

### AD6 (Art direction, fix 6, medium): Close the value table's last gaps

**Why.** Check 3: 18 of 80 stills miss, all by small margins.

**Where.** r22 at low tide (mid 19.6%, want 22: more far bay or lit sheet). r02's rising strip (18.5-23.4%, want 25-40: needs the lead's ruling in the notes first). r00 (cap the shaft at A3: 1.15% over a 1% limit). r11-mid (3.44% over 3). Ember floors in r20, r12, r31, r02 (0.47-0.50% emitters) and r10's ember (65.0-65.3% dark, 20.4% mid). Room files and light/lightbake.ts.

### AD7 (Art direction, fix 7, medium): Thin the food wash in air: pools, not fields

**Why.** The biggest gap by eye beside the references, though the value table passes. r20 is twice as green as ref-3 (V family 16.7% against 8.2%; round 1 had 6.6%): four flat fields lit edge to edge (gauge loft x 28-86, y 53-82; wall x 65-120, y 88-130; seep strip x 108-125; the pier behind the wheel x 195-235) and a green wheel. r11's leaf is 36.7% V3-V5 against 21.5%, with the pool climbing over the hand-wheel above the crust. r02's disc is lit to the crown (V4 21.3% against 10.9%).

**Where.** light/lightbake.ts (the food pool's gain and band edges; V4 only near a head, V2 beyond 40 px, stop at jambs, lip and crust). Room r20 (seven '*' points down column 22 and three strings). r11's gate above row 10. r02's disc crown. r01's penstock plates.

### PF2 (Performance, fix 2, small): Cache the R15 tank-origin pass in the pipeline

**Why.** uploadFrame went from 16.0 to 23.7 us a frame (+7.8 us, browser A/B), plus a new depth() of 4 us. The cause is the tank origin added in the polish pass. Every frame it scans 64 tile columns x 36 rows with a bodyCnt.fill per column, sorts per-body inserts and computes a third cols row. All of that changes only when the water version or a line row changes.

**Where.** src/prototypes/ebblight/gfx/pipeline.ts uploadFrame (colBody/colTop/bodyTank, ~lines 287-380). Recompute only when f.water.version, the room, or any column's line byte changed; otherwise reuse rows 1 and 2 of colsBuf as they are.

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

