# Ebblight art bible: Wet light

The locked direction: pitch C ("Wet light"), with pitch A's depth and scale and pitch B's flora,
creature rule and hue ownership. Palette, painters and the measurable rubric (`rubric()`):
`tools/ecosystem-world/concept/eblib.py`. The four locked frames are in `refs/`, one per biome, each
painted by a script beside `eblib.py`; `refs/README.md` says what each one locks. Coordinates are 1x
pixels; lightness is CIE L*.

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
| Low tide (ref-1: 60%, 33%, 2.8%) | 55-70% | 22-35% | ≤4% |
| Flood (ref-2: 66%, 29%, 1.4%) | ≥45% | 25-40%, lit water | ≤3% |
| Upper works (ref-3: 58%, 23.5%, 2.8%) | 50-65% | 22-35% | ≤5% |
| Den (ref-4: 88%, 7.7%, 0.8%) | ≥75% | ≤15% | ≤1% |

- Above L* 70: under 1.2% (ref-1: 0.8%). Emitters (E, O, T): 0.5-1.5% (ref-1: 0.7%); a den has no
  food, so only the upper limit applies there (ref-4: 0.11%).
- Unlit wall keeps its courses (K1 joints, K2/K3 faces). Flat dark air over 40x40 px is a fault.
- Four darks, told apart by edges. Solid: K0, K2 hatch, cut line. Foreground: flat K0, no line,
  touching a frame edge. Animal: K1, broken rim, organ. Opening: far steps or K3.
- Cut line: walkable edges are S1 (A2 in the upper works) with no light; sides K3, soffits K2.
- Below the line only emitters pass L* 50. Lit surfaces are V3/V4 within 40 px of food, V2 beyond, and
  never run 40 px without a band edge, pier or silhouette.

## 4. Lighting recipe

| Class | Lights | Engine pass and rule |
| --- | --- | --- |
| **Baked** per room | Ambient, grate shaft | Ambient: a cool scalar map, about 0.13. Shaft: parallel rays marched against solids, 3 flat steps; an animal's shadow is one offset read |
| **Global illumination**, solved once | Food light | Solved once per room at load, on the CPU: the engine's port of `eblib.pool()`, the function these frames were painted with (`ENGINE.md` 4.1), once per emitter group (12 at most), into 160x90 maps. The composite sums `gain x map` in 5 bands; gain follows the uneaten share. 3 pools per room. A group on a recessed machine carries a mask and lights only its bay. Never per frame, never from moving emitters |
| **Analytic lamps** | Player's organ, grazer guts | Organ: `r = 16 + 40 x glow` px, distance-field march (14 fetches), 4 bands plus a hot core, 9 px noise wobble, relief from two depth reads, never fully out. Guts: 12 at most, r 7-10 px, 2 bands, unshadowed. Predators cast nothing |
| **CPU row** | Water light | `S(x)`, 160x1 per frame: light reaching the line per column, less the shadow of bodies under it. Drives line colour, caustics, in-scatter |
| **Post** | Bloom, grade | Bloom at full resolution (sigma 1 px at 0.30, 3 px at 0.16), emitters only, cut by foreground; E1 and E2 feed it at about half strength, so a field of beads is not a field of haloed lamps. Grade: tonemap, LUT snap split at the line, mirror fetch, exact-colour writes |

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
- **L3 play plane.** Solids and animals. Solids are straight, on the 5 px grid, 2 tiles thick or more;
  every curve belongs to L0-L2.
- **L4 water. L5 foreground.** Under 12% of the frame, never in the middle half.
- Motes and mist are drawn after banding, only inside grate or amber light.
- Three sizes: colossal (90 px up), structural (20-60 px), grain (bricks 10x5, pipes 5, rivets 2,
  threads 1). Only animals measure 6-19 px both ways.

## 6. Water, the tide line and wet marks

- **Line.** 1 px across every water column, broken only where a body stands in it: W5 unlit, T1 lit,
  W1 beneath. Over a large body it lifts up to 3 px and breaks into T2 dashes.
- **Body.** `S(x)` dying over 10 px of depth plus grate light dying over 40, cut to the W ramp; V1-V3
  where food light enters. Absorption uses depth, not path length. Rows slip 1 px at 10 Hz; solids and
  animals do not slip. Specks on 0.8% of lit water, never within 3 px of the line.
- **Tank.** Wherever far halls stand in water (flood, ref-2; the view out of ref-4) they hold their
  own light: a baked scalar, `1.5 x exp(-depth / 40)` held at 0.70 so it never passes the W5 cut. It
  gives W4 for 48 px under the line, then W3, then W2; `S(x)` adds a W5 skin a few rows deep.
  Everything behind the water is that band stepped down: the nearest far hall 2, the next ones 1,
  the back wall and near piers 3 (ink with faint courses), the machine 4. Far piers stand open at
  the foot: the floor between them is water.
- **Mirror.** 18-22 rows of dashes, compressed 2x; only bright things streak.
- **Caustics.** Dashes of 8 px or less: a gain on whatever light owns the pixel, within 20 px of the
  line. Never emitters, never a room's main light. A 64 px tile read twice (min), gated by 160 px
  noise.
- **Baked marks.** A limescale crust at high water (y 50 in ref-1) across every layer; below it a
  stain, darker and greener toward low water (on the machine: one flat step), with unlit mineral
  rings; gauge boards with ticks only.
- **Wet band.** 16 px above a falling line: albedo x0.7, ragged top, drying at 0.5 px/s. A rising
  line has none.
- **Bottom row at full flood.** The line leaves the frame; air trapped under crowns keeps 24 px of it
  or more, and `S(x)` comes from the room above.

## 7. Biomes

- **Dry upper works.** Ref-3. `LUT_ASH`: warm ash through roof grates, ash far halls. Dry brick,
  rust runs, dust; no crust or stain. Water stands in troughs, pits and header tanks: a short line
  that never moves, with floats on it. Seam-glow near leaks, rivet-buttons on beam engines, studs.
- **Tidal middle galleries.** Ref-1: cold stone light, the full tide chart, sluice gates. Low tide:
  bead curtains hang, lintels wade, floats ride the line. High tide: the gate is a silhouette in lit
  water.
- **Drowned lower cisterns.** Ref-2. Colonnades with flat soffits and arcades behind. No grates:
  light is food that never dries, what the line carries down, and at most one roof well, the open
  shaft up to the gallery above (three stone steps on the lid wall, one flat wedge in the water).
  No crust: the whole room lies below high water and is stained throughout. Low tide bares feeding
  beds under dark air. Flood is the wet rule at full strength: the tank of section 6, columns stepping
  away, the Shutter.
- **Dens.** `LUT_DEN`, the exception to pillar 1: a dry valve chamber behind a 10 px copper bore,
  the only opening that small. The bore is drawn in section like every play-plane passage: V2
  flanges 6 x 24 px at both mouths, V1 inside, K2 crown and invert. It is the one surface that holds
  V with no light on it (elsewhere unlit copper falls to ink), so a den mouth can be found in the
  dark. Inside: no food, line or grate. The player's light on true brick is the whole picture, the
  machine is black iron against it. In a tidal room the bore's sill stands above the crust. Ref-4.

## 8. Shape language

- **Architecture.** Semicircular arches, square ashlar piers, running-bond brick on the tile grid,
  ribbed plate iron with rivets at 6 px pitch, 5 px copper pipes, hand-wheels. Diagonals only for the
  hatch, braces and fallen things. No outlined boxes, corbel steps, soffit ticks or toothed edges that
  look like stairs. What looks enterable is enterable.
- **Flora, three forms.** *Seam-glow*: beads in joints on every second pixel, 2x2 buds at crossings;
  no run over 10 beads, and where a colony covers more than three courses no run over 6.
  *Rivet-buttons*: lit rivet heads, some swollen to 4x4. *Bead-strings*: 1 px threads, a bead every
  4 px, a hot tip; they hang in air and float up under water. Colonies have gaps and ragged edges.
  Grazed discs (r 6-9 px) go dark, so a feeding grazer sits in the hole it ate. In tidal rooms
  nothing grows above the crust.
- **How it spreads.** From low water upward: along a lip, up each upright to a different height, out
  along a ledge only within 12 px of an upright. Whole panels stay bare. Of any 8 rivet heads in a
  row 5 at most are lit, two neighbours never both bloom, and in the heart of a colony dim beads
  fill the seam between heads. A curtain is eaten short above a float. Regular rows of equal dots
  read as indicator lights: a fault. In a dry room growth starts at a leak and follows the water:
  along a bed joint to the next perpend, down a course, and on, two or three trickles that thin to
  one (ref-3). Every course beaded from side to side reads as a lamp matrix: a fault.
- **Creatures.** One closed K1 mass plus 1 px threads, one organ row, one translucent part (0.35 of
  what is behind). No outline or texture.
  - *Player*, 20x6: low long-tailed amphibian, gill plumes, throat sac (4x3 full, an ember dim). Warm
    ink (B1), never black; a B3 rim on back, gills and tail wherever the backdrop is dark. No ears;
    legs are 1 px stubs; the tail tapers from the body's depth and lies low. At rest in a den it
    lies flat, 20x5, the sac 3x2 between chin and floor (pose `rest`).
  - *Stud*, 5x5: bolt-head grazer of plates. Slot shut, it is one more bolt.
  - *Float*, 19x10: ball-float grazer of the line: dome, gut window, keel, two outriggers.
  - *Lintel*, about 55x100: a sluice gate in its frame. Ribbed beam (5 px deep at the hips, cambered
    4 px) on two near-vertical stilts with foot pads, a toothed leaf with a translucent web, five
    pits along the soffit. It stands inside an arch as one more doorway.
  - *Shutter*, 15 px thick, 200 px long at most: a roller shutter. Plates 7 px long; each gap
    notches the outside of a bend (1 to 3 px, wider as the bend tightens), so the silhouette is slats
    and never a smooth tube. Carmine leaks from those gaps; it is dark only when straight and still.
- An unlit hunter still shows: a broken K3 top rim, T2 rings where feet break the line, and the beads
  it eclipses.

## 9. Motion

- The world is still. Only water, light on water, threads, drips, motes and animals move. Water
  effects step at 10 Hz.
- Bodies are dragged along a path; limbs, plumes and tails arrive late.
- Predators commit and hold. Lintel: one stilt at a time, half-second holds; the leaf swings, then
  drops. Shutter: squeeze then glide every 1.2 s. Floats: 6 px darts. Studs creep and clamp.
- Glow is behaviour: pits brighten for 6 ticks and flash twice before a strike; slits open with bend;
  a gut slot shuts under a passing shadow; the sac swells with glow.
- Warnings come in light and water first: the line lifts, the vault dims, the surface breaks.
- Reduced motion freezes caustics, row slip and motes; tide and animals continue.

## 10. UI

Nothing inside the frame: no text, numerals, icons or meters. Tide is read from the line, gauge
boards, the wet band, bead-strings and animal traffic; glow from the sac's size; hunger from its
resting step. Touch pad, pause and menus are DOM controls outside the canvas where the viewport
allows, built to `DESIGN.md`, in K and S colours only.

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
- No name, glyph, layout or image from any game; nothing downloaded, traced or sampled.

## 12. State of the references

All four frames are locked. `refs/README.md` says what each locks and how to repaint it. Every frame
passes every measured check of `rubric()`, and each script renders check 6 with `--lights-off`.

| Frame | Biome | Colours | Below L* 12 | L* 18-50 | Above 50 | Emitters | C2 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `ref-1-gallery-lowtide` | tidal, low tide: the dry rule | 34 | 60.2% | 32.6% | 2.8% | 0.69% | 5 |
| `ref-2-cistern-hightide` | drowned, flood: the wet rule | 34 | 66.2% | 28.9% | 1.4% | 0.80% | 43 |
| `ref-3-pumphall` | dry upper works | 32 | 57.7% | 23.5% | 2.8% | 0.59% | 0 |
| `ref-4-den` | den, with a tidal gallery at high tide outside | 28 | 88.3% | 7.7% | 0.8% | 0.11% | 21 |

Ref-1 is the standard the others were held to and has not changed since it was locked. Changed in
the set review: ref-4 repainted (the standard organ lamp at full glow instead of a capped one; the
pool moved off the valve onto brick; the valve redrawn as a black-iron stack in its recess; the
view out relit by ref-2's tank recipe with the Shutter's head against lit water); ref-3's spandrel
colony thinned from a lattice of beaded courses to three trickles; ref-2's snap split by owner
(19 stray brick pixels at the well gone); the Shutter's plate gaps made to notch its silhouette, in
`eblib.shutter()`; the resting pose moved into `eblib.py`. Bible sections 2, 3, 4, 6, 7 and 8 now
say what the frames do where they had disagreed with it.

## 13. Critic rubric

Apply to 1x engine captures beside the references. Round 1 also checks a phone in daylight; if cut
lines vanish, widen K2/K3. `eblib.rubric()` measures checks 1 to 4 and the E-run part of 8 on a
still, and every frame script renders check 6 with `--lights-off`; the engine's capture tool should
print the same numbers. The rest needs eyes. Compare a capture with the frame of its own biome.

**Pass or fail**

1. **Line.** One unbroken 1 px line in every room with water, 30 L* over the pixel beneath in every
   column. T on no other row; within 20 px of the line no other thin run that bright exceeds 12 px.
2. **Two rules.** No W above the line; no S4, S5, A, B4 or B5 below; animals below are flat K1.
3. **Value.** Section 3's table and emitter share are met (a den has no lower emitter limit).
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
    player's pool, no K2 or K3 inside it); pools are cut by solids; amber shows true materials;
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
