# Ebblight art bible: Wet light

The locked direction: pitch C ("Wet light"), with pitch A's depth and scale and pitch B's flora,
creature rule and hue ownership. Palette, painters and the measurable rubric (`rubric()`):
`tools/ecosystem-world/concept/eblib.py`. The locked frames are in `refs/` (section 12), each
painted by a script beside `eblib.py`; `refs/README.md` says what each one locks. Coordinates are 1x
pixels; lightness is CIE L*. Where this file and `RULINGS.md` disagree, the rulings win; the rulings
that touch the look are folded in below and cited as R1 to R11.

**The frames lock the look, not the layout** (R1). They fix palette, value structure, light,
materials, machines, water and how animals are drawn. They do not fix where walls, ladders or exits
are: room grids come from `WORLD.md` and serve play. A capture is compared with its frame for look
only. A layout difference is never a fault; a difference in how a brick, a gate, a pool of light or
an animal is drawn is.

## 1. Pillars

1. **The tide line is the horizon.** Every room holds water; its surface is one unbroken 1 px line of
   light whose height is the tide. Low: tall dark air over a thin sheet. High: a lit tank under a dark
   lid.
2. **Two rules, one line.** Above it a thing is seen because light lands on it (dry rule); below it,
   because it blocks lit water (wet rule).
3. **Every light has an owner.** The player's amber shows true materials; food light turns surfaces
   verdigris; grate light turns them stone (ash in the upper works); water light only strengthens
   light already there. The brightest owns the pixel, with a one-step Bayer border where two are
   level. Hues never blend.
4. **The glow wears the building; animals rhyme with its hardware.** Food grows in joints, on rivet
   heads and on threads. Each species has converged on a piece of waterworks kit.
5. **Drawn in section.** Solids are cut ink with a hatch and a pale cut line; pipes and shafts that run
   on inside the masonry are dashed hidden lines. A room reads with every light off.
6. **Colossal.** One huge machine in every room, arcades repeating into the distance, a 20x6 px
   player.

## 2. Palette

39 colours, 10 ramps, dark to light. Hue is role.

| Ramp, L* | Hex | Role | May | Never |
| --- | --- | --- | --- | --- |
| **K ink**, 2-16 | `04060a 0a1016 121c24 1b2a33` | Solids, bodies, unlit wall | K0 solids, foreground; K1 animals; K2 hatch (every 8 px); K3 hidden lines; K2/K3 unlit brick | K0 in an opening |
| **S stone**, 23-83 | `283a42 3d5254 5e736c 8fa08f ccd3b8` | Cold grate light, limescale | Lower rows: grate-lit surfaces, far halls, cut line (S1), crust; one broken rim on an animal in grate light | Food, animal bodies; S4/S5 under water |
| **A ash**, 15-77 | `2c2229 47353b 6d5257 9d7d7a d3b9a7` | Warm grate light | Upper works only, used as S is below | Lower rows |
| **B brick**, 9-65 | `2a1311 4f1f19 7f3323 b0532c dc8a45` | True masonry | In the player's light; the player's body | Other light; B4/B5 under water |
| **O organ**, 79-94 | `ffb44a ffecb0` | You | The throat sac, 16 px at most | Anything else |
| **V patina**, 10-71 | `0b1f1b 11352c 1a5442 2c8160 5fbf8a` | Verdigris | Food-lit surfaces and water; copper pipes; threads | Emitters; V5 under water |
| **E ebblight**, 57-98 | `2f9c56 66dc78 b9f79a f3ffd8` | Food; stored light in prey | E1-E3 flora; E4 only in a grazer gut, inside an ink ring | Lit surfaces; runs over 6 px |
| **W water**, 5-49 | `06111a 0a2030 103547 1a5566 30808c` | Water body | Below the line; W5 the unlit line | Above the line |
| **T tide**, 83-97 | `8cdbe4 e0fbff` | The tide | The lit line, glints, ripple rings | Caustics, flora, animals |
| **C carmine**, 24-58 | `6e1230 ff3f6c` | What eats you | 1 px pits: 16 per hunter, 48 on the Shutter | Casting light; pairs; scenery |

- One sub-palette per region: `LUT_DRY` (K S B V), `LUT_ASH` (K A B V), `LUT_WET` (K W, V1-V4,
  S1-S3, B1-B3), `LUT_DEN` (K B, S1-S2, V1-V3). E, O, T and C are written after the grade.
- **The den region** (R5f) is the flood fill from a room's `d` tile, bounded by solids and the bore's
  `O` block, with the rims of the solids round it. Its pixels use the den sub-palette in any room,
  whatever the room's own `lut`: den D2 sits in a dry room and D3 in an ash one.
- Inside a region the snap is split by the light that owns the pixel, so a hue never leaves its
  light. Brick (B) is offered only where the player's amber owns the pixel, and on the 3 px of
  solid rim beside it: a dim warm brick under grate light or ambient must fall to K, S or A, never
  to B1 (in all four frames no B pixel lies outside the amber's ownership). Ash-owned pixels and
  far halls get K + A, food-owned and unlit ones K + V (plus S in the lower rows). Inside the amber
  pool the only darks are K0, K1 and B1: K2 or K3 there reads as a cool hole in the pool. Below
  the line B is offered only in the columns the player's light reaches.
- Dither only between ramp neighbours, or a ramp's dark end and ink. Air: Bayer, edges 2 px at most.
  Water: the ripple matrix, which breaks band edges into dashes 3 rows deep at most. Far halls,
  machine and water are flat: no dither inside a band, so everything painted on them is stepped (a
  smooth albedo ramp there turns into stray contour lines).
- A lit highlight stays on its light's ramp: food-lit surfaces stop at V5, amber-lit ones and cut
  lines at B5. The engine caps each family's lit luminance before the snap.
- At most 36 colours on screen (ref-1: 34). No gradients.

## 3. Value structure

| Frame | Below L* 12 | L* 18-50 | Above L* 50 |
| --- | --- | --- | --- |
| Low tide (ref-1: 60%, 33%, 2.8%; ref-6: 67%, 24%, 1.4%; ref-7 panel 2: 66%, 25%, 1.1%) | 55-70% | 22-35% | ≤4% |
| Flood, the lit tank in stone light, the line in the frame (ref-2: 66%, 29%, 1.4%): r12, and the tidal rooms at high tide | ≥50% | 25-40%, lit water | ≤3% |
| Drowned flood, far halls in K, the line in the frame (ref-7 panels 3 and 4: 70%, 21%, 1.6%; 75%, 20.5%, 1.3%): r02, r22, r32 | ≥55% | 17-30%, lit water and far bays | ≤3% |
| Deep flood, a bottom-row room with the line in the room above (ref-7 panel 5: 83%, 14%, 1.2%) | ≥71% | 8-24%, the tank lit from its lid | ≤3% |
| Upper works (ref-3: 58%, 23.5%, 2.8%) | 50-65% | 22-35% | ≤5% |
| Den (ref-4: 88%, 7.7%, 0.8%) | ≥75% | ≤15% | ≤1% |

- Above L* 70: under 1.2% (ref-1: 0.8%). Emitters (E, O, T): 0.5-1.5% (ref-1: 0.7%); a den has no
  food, so only the upper limit applies there (ref-4: 0.11%).
- Unlit wall keeps its courses (K1 joints, K2/K3 faces). Flat dark air over 40x40 px is a fault.
- Four darks, told apart by edges. Solid: K0, K2 hatch, cut line. Foreground: flat K0, no line,
  touching a frame edge. Animal: K1, broken rim, organ. Opening: far steps or K3.
- Cut line: walkable edges are S1 (A2 in the upper works) with no light; sides K3, soffits K2.
- Below the line only emitters pass L* 50, and nothing there is lit by a pool (section 6): a flood's
  middle values are the water's own bands between dark piers and the far bays behind them, never a
  wash. A drowned room with its far halls in K has dark air over its line, so its middle band sits
  lower than ref-2's (the drowned-flood row). Above the line, food-lit surfaces are V3/V4 within
  40 px of food, V2 beyond. Neither lit water nor a lit surface runs 40 px without a band edge, pier
  or silhouette.

## 4. Lighting recipe

| Class | Lights | Engine pass and rule |
| --- | --- | --- |
| **Baked** per room | Ambient, grate shaft | Ambient: a cool scalar map, about 0.13. Shaft: parallel rays marched against solids, 3 flat steps; an animal's shadow is one offset read |
| **Global illumination**, solved once | Food light | Solved once per room at load, on the CPU: the engine's port of `eblib.pool()`, the function these frames were painted with (`ENGINE.md` 4.1), once per emitter group (12 at most), into 160x90 maps. The composite sums `gain x map` in 5 bands; gain follows the uneaten share. 3 pools per room. A group on a recessed machine carries a mask and lights only its bay. Never per frame, never from moving emitters |
| **Analytic lamps** | Player's organ, grazer guts | Organ: `r = 16 + 40 x glow` px, distance-field march (14 fetches), 4 bands plus a hot core, 9 px noise wobble, relief from two depth reads, never fully out. Guts: 12 at most, r 7-10 px, 2 bands, unshadowed. Predators cast nothing |
| **CPU row** | Water light | `S(x)`, 160x1 per frame: light reaching the line per column, less the shadow of bodies under it. Drives line colour, caustics, in-scatter |
| **Post** | Bloom, grade | Bloom at full resolution (sigma 1 px at 0.30, 3 px at 0.16), emitters only, cut by foreground, never on a wet pixel (section 6); E1 and E2 feed it at about half strength, so a field of beads is not a field of haloed lamps. Grade: tonemap, LUT snap split at the line, mirror fetch, exact-colour writes |

- Surfaces keep saturation 1 under amber, 0.2 under grate light, 0 under food light.
- The organ lamp is the same in every room, dens included: only `glow` changes it.
- Iron is darker than brick in the player's light: a machine takes 0.8 of it (the den's black-iron
  valve 0.3, so it stays a dark mass against lit brick). A machine stands proud of the wall: where
  the lamp's second depth read, 3 px toward the lamp, lands on its castings, the wall is in their
  shadow (light x 0.3). Thin parts (spindles, yokes, spokes) cast none.
- Solids take the air's light on their outer 2 px.
- Pools take the architecture's shape: a culvert throws a wedge, a sill cuts it flat, a jamb stops
  it. A free circle is a fault. In ref-1 the pier cuts the amber on the left and the sill cuts it
  underneath; the gate's food light stops at its jambs and at the lip.
- Hunters read CPU copies of the same maps and `S(x)`: they see what you see.

## 5. Layers and depth, far to near

- **L0 far halls.** The room's arcade redrawn at 0.62, 0.38, 0.23 and 0.14 toward a vanishing point on
  the tide line, in flat steps: S1-S4 (A1-A4) then S5 haze where grate light reaches, K1-K3 elsewhere,
  silhouettes against lit water below the line. No detail or emitters. The crust crosses them. The
  vanishing point is baked: one fixed point per room (its `farhall` prop), set on the line of the
  tide that room is composed for (the low line in ref-1, the flood line in ref-2). It does not move
  with the water.
- **L1 back wall**, with the tide chart and all flora.
- **L2 machine.** One per room: gate, flywheel, pump casing, header tank.
- **The back plane** (R2). L1 and L2 never collide (collision is tiles only), but they are surfaces.
  The terrain bake keeps a substrate class per pixel: none (an opening or a far hall), brick, iron,
  copper; machine painters write iron or copper where they draw plate or pipe. Seam-glow grows only
  on brick, rivet-buttons only on iron (a machine's plates included), and Studs walk only on brick
  and iron. Openings and far halls carry nothing.
- **L3 play plane.** Solids and animals. Solids are straight, on the 5 px grid, 2 tiles thick or more;
  every curve belongs to L0-L2.
- **L4 water. L5 foreground.** Under 12% of the frame, never in the middle half.
- Motes and mist are drawn after banding, only inside grate or amber light.
- Three sizes: colossal (90 px up), structural (20-60 px), grain (bricks 10x5, pipes 5, rivets 2,
  threads 1). Only animals measure 6-19 px both ways.

## 6. Water, the tide line and wet marks

- **Line.** 1 px across every water column, broken only where a body stands in it: W5 unlit, T1
  where `S(x)` passes 0.40, W1 beneath. Over a large body it lifts up to 3 px and breaks into T2
  dashes.
- **The wet rule** (R3). Everything below a line, in every room and at every tide, is painted by
  one function: `wet_water()` in `eblib.py`. The engine ports that function and nothing else
  paints water. This bullet is the only statement of it; where the two differ, the function wins.
  - *Two inputs.* `d`, the depth of the pixel below the line, and `h`, the height of the water
    column in px, from the line to the floor of the pool the pixel is in. `h` is one value for a
    pool (or a row per column, smoothed along x), so a bed standing in the water draws no seam.
  - *Sheet to tank.* `tau = smoothstep(h, 25, 40)`: 0 is a sheet (ref-1's 25 px, ref-3's 17 px pit,
    ref-6's 15 px), 1 is a tank (ref-4's 42 px, ref-2's 127 px). A 30 px sump at the lowest ebb
    holds 0.26.
  - *Light.* `S(x)` dying over 10 px of depth, plus grate light dying over 40, plus `tau` times the
    light far halls hold in a tank, a baked scalar `min(1.5 x exp(-d / 40), 0.70)`, the whole never
    under `0.09 x tau`. Cut to the W ramp in flat bands. At tau 1 that gives W4 for 48 px under the
    line, then W3, then W2, with a W5 skin a few rows deep from `S(x)`. A roof well adds one flat
    band where its beam falls. Absorption uses depth, not path length. Once the line stands above
    the pool's lid (its soffit), the tank's light and the shaft count their depth from the lid
    (`lid=`), so a room flooded past its soffit keeps those bands under the lid; the skin and `S(x)`
    still die with the real depth.
  - *Layers.* In a tank everything behind the water is the band in front of it stepped down: the
    nearest far hall 2, the next two 1 (the fourth and the haze beyond are the tank itself), the
    back wall and near piers 3 (ink with faint courses), the machine 4. Far piers stand open at
    the foot: the floor between them is water. Between sheet and tank the steps come up from the
    bed: a layer has dropped `floor(steps x clamp(2 tau - 1 + d / h, 0, 1))` bands, so each step
    is a level edge that starts at the bed and climbs to the line as the column grows.
  - *Murk.* What stands behind shows through at `1 - murk`, and murk runs with tau from the
    sheet's value to the tank's: back wall 0.72 to 0.42, machine 0.80 to 0.30, far halls 1.
  - *No light lands under the line* (RULINGS R15). For every owner (food, organ, carmine, ash) there
    is no pool and no wash under water: the surface behind the water carries the ambient floor
    only, and no bloom lands on a wet pixel. A pool is cut at the line, and its colony's gain is the
    share of its emitters still in air, so a pool keeps its baked shape and dims and goes out as the
    water climbs (`dry_pool`). Food under water is the emitters themselves (`wet_food`): an emitter's
    own pixels in its ramp plus a halo of lit water 1 px wide (V3), and a colony's tint on the solid
    it grows on, V2 at 2 px and V1 at 3 px, on its own layer only. Each shows only where it is at
    least as bright as the water's band there. Far is far: no far hall takes any owner's light, wet
    or dry. (Round 1's `food x lerp(exp(-d / 16), 1, tau)` is gone.)
  - *The line's own light.* The lit tank lights its line: `S(x) + 0.30 x tau` wherever `S` is used.
  - *Solids and animals.* Solids stand in the band in front of them (no step), keep their section
    hatch and take the water's light on their edges; animals are flat K1.
  - *A flooded machine keeps its drawing.* Where the tank has made a machine or a copper pipe ink,
    it is drawn flat in the darkest steps of its wet ramp (`wet_draw`): grooves, cut lines and a
    shaded belly K1, plate V1, ribs, rims, flanges and bolt heads V2, read from albedo and height,
    never from light. It must be nameable at 1x, as ref-2's volute is. Piers and masonry keep the
    wall's rule: ink with faint courses.
  - *Flat at every height.* Every term above moves band edges as the line moves. None may flip a
    whole layer at once, and none may fill an area with dither: at any tau the water is flat bands
    whose edges the ripple matrix breaks into dashes 3 rows deep at most. A step count dithered
    across a layer is a fault (it stipples far halls for as long as tau stays between 0 and 1).
  - Rows slip 1 px at 10 Hz; solids and animals do not slip. Specks on 0.8% of lit water, never
    within 3 px of the line.
  - *Where it is painted.* Ref-1 and ref-6 at tau 0, ref-2 and ref-4 at tau 1, ref-7 at five
    heights of one room (section 12). Three things in the frames are their own settings and not
    the rule; a capture that follows the rule there is not at fault. The wheel in ref-3's pit
    stands in the water, not behind it, at murk 0.45. The flood panel of the creature sheet has
    its own tank light and layer steps, and still lights the water round two bead-strings with a
    dim pool painted before light stopped at the line. The thin bed strips under ref-1's and
    ref-3's water were locked without their hatch.
- **Mirror.** 18-22 rows of dashes, compressed 2x; only bright things streak. The mirror is not light
  landing: it stays under the line, each dash in the hue of what it mirrors (amber's B1-B3, food's
  V, a grate's S; unlit masonry on the water's own ramp), and nothing lies deeper than its rows.
- **Caustics.** Dashes of 8 px or less: a gain on whatever light owns the pixel, within 20 px of the
  line. Never emitters, never a room's main light. A 64 px tile read twice (min), gated by 160 px
  noise.
- **Baked marks.** A limescale crust at high water (y 50 in ref-1) across every layer; below it a
  stain, darker and greener toward low water (on the machine: one flat step), with unlit mineral
  rings; gauge boards with ticks only. The stain is also how a wall says it cannot be climbed: the
  player climbs dry masonry above the crust only (R5b), so stained brick reads as slick.
- **Wet band.** 16 px above a falling line: albedo x0.7, ragged top, drying at 0.5 px/s. A rising
  line has none.
- **Bottom row at full flood.** The line leaves the frame; air trapped under crowns keeps 24 px of it
  or more, and `S(x)` comes from the room above. The skin and `S(x)` count depth from that line and
  are gone from the room; the tank's own light counts from the lid, so the far bays keep their bands
  under a dark lid (W4 to y 83 and W3 to y 112 in ref-7 panel 5) and the piers and the machine stand
  dark in front of them (section 3's deep-flood row).

## 7. Biomes

- **Dry upper works.** Ref-3. `LUT_ASH`: warm ash through roof grates, ash far halls. Dry brick,
  rust runs, dust; no crust or stain. Water stands in troughs, pits and header tanks: a short line
  that never moves, with Floats on it. Seam-glow near leaks, rivet-buttons on beam engines, Studs. Bead-strings here are rare (R11): at most
  three in a room, each below a leak, beaded with a hot tip; never leafy, never a curtain.
- **Tidal middle galleries.** Ref-1: cold stone light, the full tide chart, sluice gates. Low tide:
  bead curtains hang, Lintels wade, Floats ride the line. High tide: the gate is a silhouette in lit
  water.
- **Drowned lower cisterns.** Ref-2 at flood, ref-6 at low tide (R3). Colonnades with flat soffits
  and arcades behind. No grates: light is food that never dries, what the line carries down, and at
  most one roof well, the open shaft up to the gallery above (three stone steps on the lid wall, one
  flat wedge in the water). No crust: the whole room lies below high water and is stained
  throughout. Low tide bares feeding beds under dark air, lit by food alone: a 15 px sheet over the
  floor, deeper water only in sumps (R5a), and never a generic dark cave. Flood is the wet rule at
  full strength: the tank of section 6, columns stepping away, the Shutter. A room whose outside is
  only seen (the outfall) shows it as a far hall whose far end is pale grate haze; it casts no light
  into the room (R10).
- **Dens.** `LUT_DEN` over the den region (section 2), the exception to pillar 1: a dry valve
  chamber behind a 10 px copper bore, the only opening that small. The bore is 10 px in diameter
  (the 2 x 2 tile `O` block) and may be any length (R1). It is drawn in section like every
  play-plane passage: V2 flanges 6 x 24 px at both mouths, V1 inside, K2 crown and invert. It is the
  one surface that holds V with no light on it (elsewhere unlit copper falls to ink), so a den mouth
  can be found in the dark. Inside: no food, line or grate. The player's light on true brick is the
  whole picture, the machine is black iron against it: a gate-valve stack taller than it is wide
  (ref-4: 29 x 61 px), scaled to the chamber. In a tidal room the bore's sill sits 2 tiles above the
  room's crust row. Chamber sizes are `WORLD.md`'s, not ref-4's. Ref-4.

## 8. Shape language

- **Architecture.** Semicircular arches, square ashlar piers, running-bond brick on the tile grid,
  ribbed plate iron with rivets at 6 px pitch, 5 px copper pipes, hand-wheels. Diagonals only for the
  hatch, braces and fallen things. No outlined boxes, corbel steps, soffit ticks or toothed edges that
  look like stairs. What looks enterable is enterable.
- **Flora, three forms.** *Seam-glow*: beads in joints on every second pixel, 2x2 buds at crossings;
  no run over 10 beads, and where a colony covers more than three courses no run over 6.
  *Rivet-buttons*: lit rivet heads, some swollen to 4x4. *Bead-strings*: 1 px threads, a bead every
  4 px, a hot tip; they hang in air and float up under water. Colonies have gaps and ragged edges.
  In a dry upper-works room bead-strings are at most three, only below a leak, always beaded with a
  hot tip, never leafy and never a curtain (R11).
  Grazed discs (r 6-9 px) go dark, so a feeding grazer sits in the hole it ate. In tidal rooms
  nothing grows above the crust.
- **How far one growth point reaches** (R2). One seam-glow point (`*` in a room grid) grows a colony
  along the joints within 14 px of it; one rivet-button point (`+`) lights rivet heads within 16 px;
  one bead-string anchor (`!`) hangs one string 20 to 45 px long (by hash). Seam-glow grows only on
  brick, rivet-buttons only on iron, including a machine's plates: a machine in a captured room
  carries its own growth points (r11's gate leaf has `+` points).
- **How it spreads.** From low water upward: along a lip, up each upright to a different height, out
  along a ledge only within 12 px of an upright. Whole panels stay bare. Of any 8 rivet heads in a
  row 5 at most are lit, two neighbours never both bloom, and in the heart of a colony dim beads
  fill the seam between heads. A curtain is eaten short above a Float. Regular rows of equal dots
  read as indicator lights: a fault. In a dry room growth starts at a leak and follows the water:
  along a bed joint to the next perpend, down a course, and on, two or three trickles that thin to
  one (ref-3). Every course beaded from side to side reads as a lamp matrix: a fault.
- **Creatures.** One closed K1 mass plus 1 px threads, one organ row, one translucent part (0.35 of
  what is behind). No outline or texture. Six species, each a piece of waterworks kit; Turnkey and
  Caisson are accepted as painted on `refs/ref-5-creatures.png` (R7), their painters moving into
  `eblib.py` in round 2.
  - *Player*, 20x6: low long-tailed amphibian, gill plumes, throat sac (4x3 full, an ember dim). Warm
    ink (B1), never black; a B3 rim on back, gills and tail wherever the backdrop is dark. No ears;
    legs are 1 px stubs; the tail tapers from the body's depth and lies low. The sac hangs under the
    chin, never on the head or the back (R11). At rest in a den it lies flat, 20x5, the sac 3x2
    between chin and floor (pose `rest`).
  - *Stud*, 5x5: bolt-head grazer of plates. Slot shut, it is one more bolt. It lives on the back
    plane (R2): drawn on the wall, behind the player and every other animal.
  - *Float*, 19x10: ball-float grazer of the line: dome, gut window, keel, two outriggers.
  - *Turnkey*, 16x17: a five-spoke hand-wheel. A 5x5 K1 hub with a 1 px axle hole (no eyes), five
    spokes swept like an impeller's vanes (2 px to r 5, then 1 px threads to the tips at r 8), a
    translucent web between the tips edged by a near-round rim thread, so the outline is a wheel and
    never a star. One carmine pit on each spoke tip, C2 with a C1 neighbour toward the hub: 5 C2 px.
    The waterworks' own wheels have four straight spokes; five swept ones are the tell.
  - *Lintel*, about 55x100: a sluice gate in its frame. Ribbed beam (5 px deep at the hips, cambered
    4 px) on two near-vertical stilts with foot pads, a toothed leaf with a translucent web, five
    pits along the soffit. It stands inside an arch as one more doorway. The leaf is one rigid plate
    (R11): it drops and lifts as a whole and never sways as separate strands, reaches toward a sound
    or lifts prey. Nothing about it may read as tentacles.
  - *Shutter*, 15 px thick, 200 px long at most: a roller shutter. Straight plates 15 px deep (the
    body's thickness) and 7 px long; it bends only at the gaps between them (R11), and each gap
    notches the outside of a bend (1 to 3 px, wider as the bend tightens), so the silhouette is slats
    and never a smooth tube. Carmine leaks from those gaps, at most 48 C2 px; it is dark only when
    straight and still.
  - *Caisson*, 66x42 walking, 73x35 settled: a walking diving bell, the one animal at the colossal
    scale. Near-vertical flanks flaring to a 64 px lip, rounded shoulders, a flat crown with a 5x3
    lifting lug, plate seams that notch crown and flanks, a 6 px skirt of translucent membrane with a
    wavy hem, ten 2 px pillar legs that knuckle out under the lip when it settles. Its organ row is
    four portholes scattered at different heights and sizes, each an ink ring with E2 to E4 inside:
    a grazer's gut, so E4 is allowed in one of them. Never four equal lights in a row, never two lit
    windows side by side near the crown. The bell is drawn dark inside: no second water line (R7).
    It shelters what stands near or under it and is never ridden (R11).
- An unlit hunter still shows: a broken K3 top rim, T2 rings where feet break the line, and the beads
  it eclipses.

## 9. Motion

- The world is still. Only water, light on water, threads, drips, motes and animals move. Water
  effects step at 10 Hz.
- Bodies are dragged along a path; limbs, plumes and tails arrive late.
- Predators commit and hold. Lintel: one stilt at a time, half-second holds; the strike is a drop:
  the beam sinks and the leaf drops as one plate, then lifts as one (R11). Shutter: it telescopes,
  squeeze then glide every 1.2 s, bending only at its plate gaps and never in a smooth travelling
  wave like an eel (R11). Turnkey: one spoke at a time when it prowls, a free-rolling wheel when it
  hunts. Floats: 6 px darts. Studs creep and clamp. Caisson: one leg at a time, 4 px/s.
- Glow is behaviour: pits brighten for 6 ticks and flash twice before a strike; slits open with bend;
  a gut slot shuts under a passing shadow; the sac swells with glow.
- Warnings come in light and water first: the line lifts, the vault dims, the surface breaks. And
  through animals (R6): at the priming knock Studs creep up out of the stain, Lintels walk for
  their roost, Floats bunch into rafts, Turnkeys roll for high ground.
- Reduced motion freezes caustics, row slip and motes; tide and animals continue.

## 10. UI

Nothing inside the frame: no text, numerals, icons or meters. Tide is read from the line, gauge
boards, the wet band, bead-strings and animal traffic; glow from the sac's size; hunger from its
resting step. Touch pad, pause and menus are DOM controls outside the canvas, built to `DESIGN.md`,
in K and S colours only.

- **Phone layout** (R8). Tuned for landscape: the move pad left of the picture and the buttons
  right of it, both outside it. If a side gutter is narrower than 132 px, the picture drops one
  whole-pixel scale step to make room; in landscape the controls never cover the frame. In portrait
  the picture sits full width at the top with the pad below it, and one dismissible line of text:
  "Turn your phone sideways for a bigger picture."
- **Button labels are verbs:** Jump, Eat, Brighten, Dim. Buttons that start work (Restart) show the
  busy state of `DESIGN.md` section 5.

## 11. What we take, what we never take

- **Rain World, take:** a still world with moving animals; flat dark bodies with one accent organ;
  strict value bands; no HUD; everything a little too big for the player.
- **Never:** black cut-outs dissolving through fog layers into one room hue (pitch A's fault; our far
  halls are flat steps); a white long-eared slug-like hero; lizards with coloured heads; karma or
  pipe glyphs; rain.
- **Animal Well, take:** near-black by default; light in flat bands with 1 px dithered edges; colour
  arriving through light on near-neutral surfaces; one room, one composition.
- **Never:** a blob hero; bunny, egg or animal-statue motifs; scanline, glow or vignette overlays;
  jewel pools on pure black; wireframe room outlines; a lantern item.
- **Never, from stock fantasy:** mushrooms, crystals, vines, fronds, fireflies, stalactites, cave
  walls, paired red eyes, torches, fire, sun.
- **Never, from this game's own watch list** (R11, checked by the critics every round): a Lintel
  leaf that sways as strands, reaches or lifts (tentacles); a Shutter that bends in a smooth wave
  (an eel); a sac on the head or back, or a black body (a lizard with a coloured head); a Caisson
  ridden like a vehicle; bead-strings in a dry room that are leafy, curtained or more than three.
- These never lists apply to motion and behaviour as well as to pictures (R11).
- No name, glyph, layout or image from any game; nothing downloaded, traced or sampled.

## 12. State of the references

Locked: five room frames, the tide strip `ref-7-tide-strip`, and the creature sheet
`ref-5-creatures` (all six species and the player, `CREATURES.md` section 6). `refs/README.md` says
what each locks and how to repaint it. Every room frame and every panel of the strip passes every
measured check of `rubric()` on its own value row, and each room script renders check 6 with
`--lights-off`.

Which room each frame is compared with (R1): ref-1 is r11 at low tide; ref-2 is r12 at flood; ref-3
is r20; ref-4 is r00, the den room, at high tide; ref-6 is r02 at low tide. The compare is for look
only. Dens inside larger rooms (D2 in r21, D3 in r30) are judged by eye beside ref-4.
Ref-7 is r02 with its line at y 155, 138, 113 and 68 and at full flood: round captures show the
engine at the same five lines and are compared with it panel by panel (R3).

| Frame | Biome | Colours | Below L* 12 | L* 18-50 | Above 50 | Emitters | C2 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `ref-1-gallery-lowtide` | tidal, low tide: the dry rule | 34 | 60.3% | 32.6% | 2.8% | 0.69% | 5 |
| `ref-2-cistern-hightide` | drowned, flood: the wet rule as a tank | 34 | 66.0% | 29.1% | 1.4% | 0.80% | 43 |
| `ref-3-pumphall` | dry upper works | 32 | 57.7% | 23.5% | 2.8% | 0.59% | 0 |
| `ref-4-den` | den, with a tidal gallery at high tide outside | 28 | 88.2% | 7.7% | 0.8% | 0.11% | 21 |
| `ref-6-beds-lowtide` | drowned, low tide: food light alone, the wet rule as a sheet | 28 | 66.6% | 24.0% | 1.4% | 0.51% | 0 |
| `ref-7-tide-strip`, panels 1 to 5 | drowned, low tide to deep flood: the wet rule in between | 27-29 | 65.9-83.4% | 14.2-25.2% | 1.1-1.6% | 0.51-0.95% | 0 |

Ref-1 is the standard the others were held to and has not changed since it was locked. Changed in
the set review: ref-4 repainted (the standard organ lamp at full glow instead of a capped one; the
pool moved off the valve onto brick; the valve redrawn as a black-iron stack in its recess; the
view out relit by ref-2's tank recipe with the Shutter's head against lit water); ref-3's spandrel
colony thinned from a lattice of beaded courses to three trickles; ref-2's snap split by owner
(19 stray brick pixels at the well gone); the Shutter's plate gaps made to notch its silhouette, in
`eblib.shutter()`; the resting pose moved into `eblib.py`. Bible sections 2, 3, 4, 6, 7 and 8 now
say what the frames do where they had disagreed with it.

Round 1 (R3). The wet rule became one function, `eblib.wet_water()` (section 6), and ref-6 and
ref-7 were painted with it. Ref-1 to ref-5 call it too and came out byte-identical, both when the
rule was unified and after the lead's review of it. What that review changed:

- **The layer steps.** Between sheet and tank they had been dithered across each layer, which
  stippled far halls and wall for the whole passage (and would have for every low slack in a
  sump). They now come up from the bed as level edges (section 6). Only ref-7's panel 2 moved.
- **Ref-6's east bay.** The unlit far hall was a flat K2 field 57 px square with one arch. It is
  now a two-tier arcade in three dark steps, K1, K2 and K3, the nearest darkest: an unlit far
  hall is still an arcade stepping away. The largest flat area above a line in any room frame is
  now under 30 px square.
- **Ref-6's disc.** 30 food-lit pixels that bloom and caustics had pushed to S4 are V5 (a hue
  never leaves its light), and the shut Stud moved off the gauge board onto ashlar.
- **A value row for deep flood** (section 3), so that a bottom-row room with its line in the room
  above is measured as what it is, not as ref-2's lit tank. Ref-7's panel 5 passes it.

Round 3 (RULINGS R16, "Look"). Ref-1, ref-2, ref-4, ref-6 and ref-7 were
repainted so that no light lands under the line (section 6); ref-3 and ref-5 were already right and
are unchanged. Nothing above the line changed except in ref-6 and ref-7, whose room opened its bays
between the piers on the east bay's dark arcade (far bays across 203 of 320 px) so that its flood has
far water to show; the player moved 22 px west so the amber still lands on brick. Ref-2's volute is
drawn in K1, V1 and V2; ref-7's last three panels are bands of far water with the piers and the disc
dark in front. The value table (section 3) was derived again from these frames, with a new row for
a drowned room at flood.

What ref-6 adds to the look, beyond section 7: iron in section is cross-hatched (the second
diagonal at the same 8 px pitch), so an iron-faced solid can be told from masonry with every light
off; a stained room bakes a higher ambient (0.20 to 0.23) so that its wall keeps its K2/K3
courses; bead-strings anchored to a bed lie along it in air and drape over its edge to the water.

## 13. Critic rubric

Apply to 1x engine captures beside the references. Round 1 also checks a phone in daylight; if cut
lines vanish, widen K2/K3. `eblib.rubric()` measures checks 1 to 4 and the E-run part of 8 on a
still, and every frame script renders check 6 with `--lights-off`; the engine's capture tool should
print the same numbers. The rest needs eyes. Compare a capture with the frame of its own biome, for
look only (R1): where walls, ladders and exits stand is `WORLD.md`'s business, never a fault here.

**Pass or fail**

1. **Line.** One unbroken 1 px line in every room with water, 30 L* over the pixel beneath in every
   column. T on no other row; within 20 px of the line no other thin run that bright exceeds 12 px.
2. **Two rules.** No W above the line; no S4, S5, A, B4 or B5 below; animals below are flat K1. No
   pool or wash below the line: V there is an emitter, its 1 px halo and its colony's tint within
   3 px; a flooded machine keeps its drawing in K1, V1 and V2 (section 6).
3. **Value.** Section 3's table and emitter share are met (a den has no lower emitter limit), on the
   row of the reference the still shows: low tide, and a tidal room whose line has not yet risen, on
   the low row; r12 and the tidal rooms at flood on ref-2's flood row; r02, r22 and r32 flooded on
   the drowned-flood row while the line is in the frame and on the deep row once it is above it;
   the upper works on theirs; r00 on the den row, whole frame. A den inside a larger room (D2, D3)
   is judged by eye beside ref-4 and by who owns its pixels, not on the table.
4. **Palette.** Only the 39 colours, 36 at most on screen; O, E, T and C only where section 2 allows;
   pool borders 2 px at most.
5. **Player.** Found within one second at 1x at any glow and tide: body 25 L* from its backdrop, or
   B3 rim showing.
6. **Lights off.** With food and lamps zeroed, cut lines show and the four darks differ in greyscale.
7. **Scale.** Outside dens: a 90 px machine, two far steps, only animals at 6-19 px.
8. **Food.** Follows joints, rivets or threads, with gaps and bites; no E run over 6 px; never
   mistaken for caustics, the line, a grazer, a row of indicator lights or a lamp matrix (courses
   beaded from side to side, one under another).
9. **Creatures.** Each reads at 1x in greyscale as a silhouette and as its hardware; contact points
   show; no paired eyes.
10. **Light.** Every lit pixel has an owner and sits on that owner's ramp (no B outside the
    player's pool, no K2 or K3 inside it); pools are cut by solids and by the line; amber shows true materials;
    static light does not crawl over 60 frames.
11. **Motion.** A still world; water at 10 Hz; no tile repeat; hunters hold 0.4 s between commits and
    warn before striking.
12. **Originality.** Nothing from section 11's never lists; nothing written in the frame.

**Score, 0 to 10**

- **10:** all pass; the capture could hang beside the references.
- **8-9:** all pass; small faults only (weak focal order, a tame machine).
- **7:** all pass, but nothing in the frame would be remembered.
- **5-6:** one check fails (cap 6).
- **3-4:** two or more fail (cap 4), or it reads as a dark cave with glowing growths.
- **0-2:** check 12 fails, or the frame is illegible.
