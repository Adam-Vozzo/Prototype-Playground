# Round 3 brief: W3-rooms, rooms, food and machines

**You own**: `bake/**` except `bake/materials.ts`, `world/rooms/**`, `world/roomfile.ts`, `world/validate.ts`, `world/FORMAT.md`, `fx/**`. (Paths without a folder are under `src/prototypes/ebblight/`.)

**Read first**: `RULINGS.md` R14, R15 (with all its follow-ups) and R16 (with "After the references were repainted") in full; then your critics' sections in `rounds/round-2-critics.md` if you need the evidence behind a fix; then the code you own.

## From the lead (this wins over the critics' wording below)

- **Growth is beaded seams, not columns of lamps**: three lit rivet heads in a row at the rivet pitch never happen (art bible section 8: two neighbours never both bloom). Round 2 has 15 such triples in 22 stills; r11's leaf is 33 blobs against ref-1's 116 small beads. A grazed disc reads at 1x in every tidal room; strings over a Float line are eaten short.
- **The value table's last gaps** (`updates/round-3/README.md` is the work list, on the new table): r22 at low tide (middle 19.6 %, wants 22: open far bays as the repainted ref-6 does), the ember stills of r10, r20, r12, r31, r02 and r11 on the emitter floor or short of middle values.
- **Far halls**: r10's is still an arch in a flat frame; r21's east arcade has no depth; r31's east third is dead.
- **The volute** (R15 deferred this to round 3): larger, toward ref-2's 92 px, with bead-strings rising from its crown to the Floats' line (a string may stand on a machine's top edge: change validator rule 5 and `fx/strings.ts`), and its discharge joined to the rising main. The ecology builder is tuning food beside you: add no more food than this in r12 and say what you added.
- **Dens**: D2's chamber grows toward ref-4's so the pool has a wall to fall off on; the den valve is drawn to ref-4's proportions (wider at the bonnet).
- **A gauge is a quadrant with one pointer** (`bake/tidechart.ts`): nothing in the frame reads as a clock.
- Move no border tile; keep the validator clean; no still may lose a check it passes on the new table.

## The critics' fixes that fall to you

Quoted in full from round 2's verdicts. A fix may span several builders: do the part that falls in the files you own. Line numbers are from round 2's code and may have moved.

### AD5 (Art direction, fix 5, small): Break up the lamp columns and bring back beaded seams

**Why.** Check 8. Three or four adjacent rivet heads bloom in a row on stiles in r01, r32, r21, r10 and r12 (15 triples; references 0) and read as indicator lights. Growth is big lamps where the references have beads (r11's leaf: 11 single beads against ref-1's 89). The curtain is six ruler-straight strings. Under water a colony is a square green tablet.

**Where.** bake/flora.ts: enforce 'two neighbours never both bloom' and '5 of 8' along a rivet row; more E1 seam beads between heads; string lengths by hash, eaten short over a Float; under-water tint on joint pixels only, ragged. Rooms r01 (x 176), r32 (x 222), r21 (x 204 and x 122), r10 (y 92), r12 (x 100).

### AD6 (Art direction, fix 6, medium): Close the value table's last gaps

**Why.** Check 3: 18 of 80 stills miss, all by small margins.

**Where.** r22 at low tide (mid 19.6%, want 22: more far bay or lit sheet). r02's rising strip (18.5-23.4%, want 25-40: needs the lead's ruling in the notes first). r00 (cap the shaft at A3: 1.15% over a 1% limit). r11-mid (3.44% over 3). Ember floors in r20, r12, r31, r02 (0.47-0.50% emitters) and r10's ember (65.0-65.3% dark, 20.4% mid). Room files and light/lightbake.ts.

### AD8 (Art direction, fix 8, medium): Finish the far halls and thin the Float rows

**Why.** What keeps passing rooms plain. Colonnades in air are one arcade tier over flat grey bands (r12-low K3 65 x 28 px at (145,87), r21-low K2 100 x 31, r32-low K2 83 x 30) where ref-6 has two tiers. r10's far hall is still an arch in a flat frame. r01-high's open penstock is a flat K1 hole 49 x 49 px at (61,113). Six to nine Floats in an even row read as a string of lamps.

**Where.** bake/farhalls.ts (kind=colonnade: a second tier or piers to the floor). r10.room far hall prop (x 10-65, y 15-93). bake/machines/penstock-gates.ts. species/float.ts and eco/director.ts: fewer in view, bunched (needs the lead, R12 allows pool width / 30).

### AD4 (Art direction, fix 4, small): Paint the den valves on the amber owner's ramp and stop the bore leak

**Why.** Check 10 and R15's own den test (nothing cool in the pool). The valve's yoke, wheel and flanges are K3/K2 inside the lamp: 190 px in D2, 242 in D1, against 9 in ref-4. D2 also throws a B/S checker through the bore onto the shaft wall.

**Where.** bake/machines/gate-valve.ts (the exact K3/K2 inks, lines 108-146): where amber owns the pixel use K0, K1 and B1, with B2 for the highlight. gfx/palette.ts LUT_X.AMBER_IRON ('K B1-B2' lets K2/K3 through). r21: the lamp at the bore, x 40-60, y 33-48.

### WD4 (World design, fix 4, medium): Fill r31's dead east third

**Why.** x 220-319, y 50-179 is 85.5 % flat luminance 6 at every tide, unchanged from round 1. A third of the gauntlet's frame is empty, and the room reads as a stair column beside a void.

**Where.** src/prototypes/ebblight/world/rooms/r31.room: the solid tower x 44-63, rows 10-35. Open it as a bay or a far hall under the existing bay (rows 2-9), or give it masonry detail, a pipe or a gauge. WORLD.md r31 to match.

### WD7 (World design, fix 7, small): Give r21's east arcade depth

**Why.** x 212-310, y 55-135 holds 83.5 % of its pixels on two values (26 and 54): an arcade outline on flat slabs, where the hub's neighbour should show far water and piers.

**Where.** r21.room 'prop farhall L0 21 12 41 16 kind=colonnade ...': more steps or a lit far end. Its far end may take dim stone light from the drop's shaft (R15).

### WD8 (World design, fix 8, small): Join the volute's discharge to the rising main

**Why.** Two parallel hidden lines cross from r12's top: the main at px 10-20 (x 2-3), which goes on into r11, and the volute's own discharge at px 21-34, which stops at the seam. WORLD 1.6 item 6 asks for one pipe.

**Where.** src/prototypes/ebblight/bake/machines/volute.ts (bend its discharge west to x 2-3 below row 9); r12.room 'prop pipe L1 2 0 2 10 hidden=1 kind=rising-main to=N'.

### WD5 (World design, fix 5, small): Rebalance r30's light so the food on the drum dominates

**Why.** WORLD says r30's dominant light is food on the drum, but the ash stairwell column has mean luminance 95 against the drum's 51, so the room's brightest shape is a shaft, not its food.

**Where.** r30.room 'prop grille L1 33 0 11 2 light=ash steps=3 fall=515' (lower the first step's strength in r30 only, keeping the r31 and r32 steps) or light/lightbake.ts; check that r31 still gets about 60 and r32's line about 87.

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

From the world design critic:

- Tile geometry is exact and has held: the validator passes strict with no warnings, all 16 linked room pairs are in one component (cycle rank 5), and 88 of 88 real-input legs arrive at both tides. No machine, light or mover work moved a border tile.
- The five timed routes now really gate the map: the clack shuts about 0.7 s after the knock and a player inside is shut in; the flap opens only from below and then stays open as rungs; the spill is one-way from t 181 to 214 and releases on time; the crosshead lifts a rider to the ledge on every beat. These must not regress.
- The east arch is one span (world.layout arch-e11, hall-e11) with one vanishing point. The hub's signature view across r11|r21 is whole, and r01's arch shares its springing and crown.
- Light now has openings and carries through rooms: the spillway shaft steps r30 94, r31 60, r32 47 and lands on r32's line; the r11 well grille lights r12; the r20 drop lights r21's line through the notched ledge.
- Every room has its own painted machine, 90 px or more, and no two rooms share a plate. r32's open bar screen with the outfall haze behind it and r22's pump casing with its far colonnade now give those rooms their jobs.
- Player safety fixes: ladders reach their tops after Up+Left, every r02 channel has rungs out, every den can be walked out of, and S1's 10 px throat admits the player (the player turns upright in a narrow shaft, R13).
- The capture set now has the real-input walk (walk.json with inputs, ticks and end tiles) and the timed-route stills r22-t30, r22-t40, r31-t195, r21-t70 and r21-t110.

