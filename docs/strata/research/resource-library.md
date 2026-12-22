# Resource library behind Rain World levels: materials, tiles, props, effects

**How to read the citations.** Lingo sources are in `https://github.com/SlimeCubed/drizzle : LingoSource/`. Short names used below:
LR = `levelRendering.ls`, SE = `StandardEffects.ls`, JE = `JoarEffects.ls`, RE = `renderEffects.ls`, RP = `renderProps.ls`, SU = `startUp.ls`, EE = `effectsEditor.ls`, ROPE = `ropeModel.ls`, SP = `spelrelaterat.ls`, LM = `LMats.ls`, CEU = `comEditorUtils.ls`, RC = `renderColors.ls`, FIN = `finalize.ls`.
CORE = `https://github.com/SlimeCubed/drizzle : Drizzle.Logic/Rendering/LevelRenderer.RenderCore.cs`.
EFX = `https://github.com/pkhead/rained : assets/drizzle-cast/Drought_393537_baseEffectsInit.txt`.
RDOC = `https://github.com/pkhead/rained : docs/en/`.
VT = [vanilla-branch tile list](https://raw.githubusercontent.com/SlimeCubed/Drizzle.Data/master/Graphics/Init.txt), VP = [vanilla-branch prop list](https://raw.githubusercontent.com/SlimeCubed/Drizzle.Data/master/Props/Init.txt), CT = [community tile list](https://raw.githubusercontent.com/SlimeCubed/Drizzle.Data/community/Graphics/Init.txt), CP = [community prop list](https://raw.githubusercontent.com/SlimeCubed/Drizzle.Data/community/Props/Init.txt), CM = [community material list](https://raw.githubusercontent.com/SlimeCubed/Drizzle.Data/community/Materials/Init.txt).
Line numbers for function starts are exact; numbers for positions inside a function are close but may be a few lines off.
"Vanilla" and "community" labels are partly my inference; see Gaps in the counts section.

**Shared vocabulary (needed by every section).**
- Grid cell = 20x20 px. A level has 3 work layers; each is 10 depth slices ("sublayers"), so the scene is a stack of 30 images, slice 0 in front (CORE RenderLayers; `renderLayers.ls`; RDOC`props.md`:7).
- Artwork is not painted in final colours. It uses three pure tone codes: red = shadow, green = base, blue = highlight, white = empty; magenta and cyan (with a light and a dark variant each) mean "effect colour A / B". The final pass turns code + depth + lit/unlit into a palette index (RC `newFrame`, the case block on `getColor`). The [tile notes gist](https://gist.github.com/EtiTheSpirit/7513dbd4ac84afea746abf7625320894) gives the same mapping: 30 depth steps each for highlight, base and undertone, times shade/sun.
- Each slice has three companion images: a decal-colour image, and two greyscale "gradient" images holding the strength of effect colours A and B (`renderLayers.ls`; CORE RenderLayers).
- `random(n)` in Lingo returns 1..n. Randomness is reseeded per cell from `seed + x + y*width` (SP `seedForTile`), so output is repeatable and local edits do not reshuffle the whole level.

---

## What are the materials, and which algorithm draws each one?

### Takeaway
There are 23 original materials but only about seven drawing algorithms: autotiled extruded block, connected-sprite pipes, distance-to-air debris, clot dirt, volumetric hash pipes, tile packing, and ceramic squares. Two ideas do most of the work: art is placed in depth (not just on the face), and density or recession depends on the distance to open air.

### Cited Findings

**Inventory**
- Original "Materials" category, 23 entries with their render type (SU:138-162):
  - *unified*: Standard, Concrete, RainStone, Bricks, BigMetal, Tiny Signs, Scaffolding, SuperStructure, SuperStructure2
  - *pipeType*: Small Pipes, Trash
  - *densePipeType*: Dense Pipes, Circuits
  - *tiles*: Tiled Stone, Chaotic Stone, 3DBricks, Random Machines, Temple Stone
  - *single-purpose*: LargeTrash, Dirt, Ridge, Ceramic Tile, Invisible
- "LB Materials", 17 community entries (SU:164-183): Steel, 4Mosaic, Color A Ceramic, Color B Ceramic, Random Pipes, Rocks, Rough Rock, Random Metal, Cliff, Non-Slip Metal, Stained Glass, Sandy Dirt, MegaTrash, Shallow Dense Pipes, Sheet Metal, Chaotic Stone 2, Asphalt.
- "Community Materials", 11 entries (SU:184-200): Shallow Circuits, Random Machines 2, Small Machines, Random Metals, ElectricMetal, Grate, CageGrate, BulkMetal, MassiveBulkMetal, Dune Sand, Chaotic Greeble.
- User-defined materials are data only. A `Materials/Init.txt` line becomes one of three kinds: customUnified (own block/slope/floor/texture art), customAutofit (a tile pool to pack), customPattern (a repeating tile pattern) (SU:200-232; LM:42, LM:207, LM:672).

- A separate "Special" group holds rectangle tools that fill a dragged box with a patterned kit: pattern box, two grate boxes, vent box, random-machine box, clear (SU:276 onwards).

**(a) Autotiled extruded block** (*unified*; LR:486-820)
- Each solid cell is split into four 10x10 quadrants. A quadrant looks at its two orthogonal neighbours, plus the diagonal when both are present, and picks one of five pieces: outer corner, horizontal edge, vertical edge, inner corner, fill.
- Each 10x10 quadrant is pasted as a 20x20 patch, so the art overdraws 5 px into neighbours on every side.
- The front piece goes on slice 0 of the layer. A separate "side/depth" version of the tile set is stamped on slices 1-9. The block is therefore an extrusion with its own edge profile.
- Neighbours only connect when they use the same material (LR:473, LR:823), so material borders get real edges.
- Slopes are drawn as two half pieces; half-height floors use a 10-slice mini object with profile 6,1,1,1,1.
- Optional face texture, aligned to world position and applied to the front slice only. Repeat periods in cells: Concrete 45 (900 px), Cliff 45, Asphalt 45, MassiveBulkMetal 10, RainStone 6, Non-Slip Metal 5, BulkMetal 5, Bricks 1 (LR:560-680).
- Scaffolding uses the same route but its slope pieces fill only a few slices, so it reads as open framework. Community Stained Glass adds a socket plus effect-colour gradients on slices 0-1.
- Tiny Signs generates its texture at render time: an 8 px grid of glyphs from two alphabets, switching "language" with chance 1/50 or 1/80 and inserting special symbols 1 time in 7. Each glyph is embossed by drawing a red copy up-left, a blue copy down-right, then green on top (LR:3818).

```
for quadrant in cell:
  piece = pick(neighbourH, neighbourV, diagonal)     # 5 cases
  stamp(front[piece], slice 0,   margin 5px)
  stamp(side[piece],  slice 1-9, margin 5px)
face texture: slice 0 only, uv = worldPos mod period
```

**(b) Connected sprites** (*pipeType*; LR:2124)
- The four neighbours give a 4-bit mask (16 shapes), each with 4 random versions. A neighbour that is solid but another material counts as connected 50% of the time, so the network does not stop at the border.
- The sprite is 40x40 on a 20 px cell, overhanging 10 px on all sides.
- It is drawn on two separate depth slabs (slices 2-3 and 7-8), each with its own random version, which gives parallax inside the material.
- Small Pipes adds a lattice "framework" on slice 5. Trash adds three 50x50 debris sprites per cell (48 versions) with free rotation, +/-10 px jitter, random slice, and a flat random tone.

**(c) Distance-to-air debris** (LargeTrash LR:2414; MegaTrash LR:2688; Rough Rock LR:2492; Ridge LR:844)
- Compute `d` = distance (1..5 cells, 4 axes) to the nearest open cell.
- `d < 5`: draw Trash as filler. `d < 3`: queue `d + random(2) - 1` real library props with random rotation and jitter, biased to the front slices. `d > 2`: with chance `d/5`, fill the cell with a shadow-tone backing and 60x60 junk sprites (14 versions), plus `d` more at random depths.
- So the silhouette is made of small readable objects, and the interior of large flat shapes.
- The prop pool is every standard prop below 5x5 cells; items under 3 cells in a dimension count twice (SU:470-548).
- Ridge uses 60 px rocks (30 versions) rotated at most 15 degrees, `d` per cell. Rough Rock uses 120 px rocks (6 versions).

**(d) Dirt: many small clots** (LR:2753, clot at LR:2834)
- 8-direction distance to air (1..6) with +/-1 noise. Deep cells (5 or more) or cells hidden by a solid front layer get only a flat square and one blob.
- Near-surface cells get about `15 x lerp(d,3,0.5)` clots on layer 1 (about `10 x d` on others) at random depth, +/-10 px jitter.
- A clot is three stacked, rotated blobs growing with depth; an optional highlight blob is offset (-4,-4) and a shadow blob (+4,+4).
- Dirt spills onto the next layer back, up to 3 cells outward, where that layer is solid and this one is open.

**(e) Volumetric pipe maze** (Dense Pipes, Circuits; LR:3568, 3754, 3774, 3799)
- The start slice is pushed back near air: about `6 - distance` slices (distance 1..8), less on layer 1. Edges look rounded and eroded; interiors come forward.
- From the start slice to the back of the layer, each cell gets a 4-bit connection shape from a hash of (cell, depth/2). A pipe therefore lasts about 2 slices, then the routing changes. In half the cases right and down connect independently at random; in the other half exactly one does.
- 16 shapes, 40x40 sprites; Circuits has 5 sheet versions.
- Community "Random Pipes" keeps one shape through all 10 slices but walks through a rounded profile (0,1,2,3,3,3,3,4,5,6), giving real cylinders (LR:3665).

**(f) Tile packing** (*tiles*; LR:3871-5180)
- **Chaotic Stone**: visit cells in random order; put a 2x2 stone where it fits; fill the rest with 1x1.
- **Tiled Stone**: 2x2 stones on odd rows, column offset flipping every other course (running bond); 1x1 filler (LR:4027).
- **3DBricks**: one brick object per cell.
- **Random Machines**: the pool is every tile from the machinery categories up to 8x8, minus a blacklist. For each cell in random order, shuffle the pool and place the first tile whose required geometry matches and whose cells are free (pools and blacklists CEU:330-355).
- **Temple Stone**: large stones on a staggered lattice (row mod 4 = 0 with column mod 6 = 0; row mod 4 = 2 with column mod 6 = 3), then wedges in the corners, then 3x2, 2x1 and 1x1 filler (LR:4877-5180, 5182).

```
cells = shuffle(cells of this material)
for cell in cells if free:
  for tile in shuffle(pool):
    if geometryMatches(tile, cell) and allFree(tile, cell):
      place; markUsed; break
```

**(g) Ceramic squares** (LR:2866)
- Each cell = backing block, socket, thin side tiles on open edges, and an 18x18 front tile.
- A painted "Ceramic Chaos" matrix gives `c` in 0..1. Side tiles vanish with chance about `100c^3/120`; front tiles shift up to `6c^3` px, tilt slightly, or go missing with chance `1/(300 - 298c^3)`. The cubic means light painting is subtle and full strength is ruinous.

**Pre-pass for all layers** (LR:44-470): layers render 3, 2, 1 (back to front). Within a layer: tiles, then materials, shortcuts, "draw last" tiles, box side walls, then the front face is composited, then cracks, then poles.

### Inferences
- "Distance to air" is the most reusable idea in the library. One scalar field drives recession, density, object size and detail level.
- The five-piece quadrant scheme can be replaced by a signed distance field in a code-drawn library: edge highlight, bevel and inner shadow become functions of distance and normal, with no sprite sheet.
- Materials spend detail near openings and almost none in deep interiors, which also saves work.

### Gaps
- I read the texture and tile-set names but did not measure each sheet's internal layout.

---

## How are tiles defined, and how does a flat strip become a layered object?

### Takeaway
A tile is a text record plus one tall image. The image is a stack of cross-sections, and `repeatL` says how many depth slices each one fills. Extruding 1-10 flat drawings this way is the whole trick behind the 3D look.

### Cited Findings

**File format**
- `Graphics/Init.txt`: a line starting with `-` opens a category (`-["Name", color(r,g,b)]`); each other line is one tile record (VT; SU tile loading).
- Fields (VT; LR:893-2045; gist for the image layout):

| Field | Meaning |
|---|---|
| `nm` | name, also the image file name |
| `sz` | size in cells |
| `specs` | required geometry per cell, column by column: -1 any, 0 air, 1 solid, 2-5 slopes, 6 half floor, etc. |
| `specs2` | same for the next work layer; makes a 20-slice object |
| `tp` | construction type (below) |
| `repeatL` | slices each drawing is repeated on; sums to 10, or 20 with `specs2` |
| `bfTiles` | extra margin in cells on every side, so art can overhang its footprint |
| `rnd` | number of random versions side by side |
| `ptPos` | preview position (tool bookkeeping) |
| `tags` | behaviour switches |

- Image layout: cross-sections stacked vertically, versions horizontally, editor wireframe icon (16 px per cell) at the bottom; "effect colour" tiles double the width, the right half being the intensity gradient ([gist](https://gist.github.com/EtiTheSpirit/7513dbd4ac84afea746abf7625320894)).

**Construction types** (LR:893-2045)
- `voxelStruct`: paste drawing *i* on the next `repeatL[i]` slices. 624 of 642 vanilla tiles use it (my count from VT).
- `voxelStructRockType`: one drawing for all 10 (or 20) slices, re-rolling the version at slices 4, 8 and 12. Cheap irregular rock. 7 tiles.
- `voxelStructRandomDisplaceHorizontal/Vertical`: the art is cut at a random offset and wrapped; the offset is seeded per row or column, so repeats of a long beam stay continuous but parallel beams differ. 4 tiles.
- `box`: separate front, top and side art; side strips are stretched across the 10 slices (LR:2047, 2076). 7 tiles.
- Community additions: sand type (new version every slice) and seamless displacement types.

```
slice = layerStart
for i, n in enumerate(repeatL):
  repeat n times: stamp(strip[i][version], slice); slice += 1
```

**Common depth profiles in the vanilla list** (my count from VT; names are mine)

| `repeatL` | Uses | Reads as |
|---|---|---|
| 1 x10 | 150 | fully sculpted, every slice drawn |
| 1,1,1,1,6 | 57 | front relief on a solid backing |
| 1,1,1,6,1 | 43 | front relief, deep body, back plate |
| 1,1,1,4,1,1,1 | 31 | symmetric tube |
| 1,1,1,1,1,5 | 32 | relief with backing |
| 1,9 / 1,8,1 | 24 / 20 | thin face plus extrusion / hollow box |
| 10 | (e.g. "Plate 2") | flat plate |

**Size and footprint** (my count from VT, 642 tiles): 209 are 1x1; 170 are 2-4 cells; 91 are 5-9; 106 are 10-25; 49 are 26-100; 17 are over 100. 22 span two work layers. 289 have a buffer margin. 137 require no solid cell at all (openwork and background pieces). 190 are tagged non-solid.

**Vanilla categories (32)** with counts (VT):
- *Masonry*: Stone 9, Temple Stone 17, SU patterns 37, SU grates 32
- *Metal*: Metal 24, Metal construction 30, Plate 14, Ramps 12, Fences and grates 17
- *Machines*: Machinery 32, Machinery2 26, Small machine 7, Ventilation 36
- *Conduits*: Thin Pipes 17, Pipes 19, Special Pipes 25, Wall wires 21, Pipish 24
- *Passages*: Shelters 12, Crawl Holes 18, Crawl Spaces 29, Gate Tiles 11
- *Region kits*: Sky Islands 28, Strip Farms 28, The Wall 30, Underhang 5, Trains 12, Superstructure 11
- *Other*: Misc 28, Misc 2 27, Glass 3, Lights & Lanterns 1

**Notable large pieces** (VT, size in cells): AI chamber border 33x33; SuperStructure Leg 35x29; AI chamber screen 29x29; Water Tank 36x23; mega chimney A/B/C 22-30x10; Harvester B 14x17; Gravity Disruptor 13x13; Train Connector 6x27; Very Large Beam 12x12; Big Dome 11x11; mega wall vent 11x11; Monster Fan 10x10; Huge Fan 10x6; Pillar Machine 6x10; Huge Tank 13x3.

**Machine vocabulary** (VT; CEU:330-355): fans of several sizes, piston top/segment/head/bottom, conveyor segment/wheel/ends, drill head/shell/rim, compressor left/segment/right, vent boxes with nine edge pieces, tank top/segment/bottom, elevator track, giant screw, gear, valve, door and pole holders. Most long machines are *start + repeatable middle + end* kits.

**Tags that add generated parts** (LR:893-2045)
- `fanBlade`: a blade sprite at a random angle on two depths behind the grille.
- `Big Wheel`: 180 px wheel at a random rotation, on two depth bands.
- `Chain Holder`: a chain of 12 px links, alternating wide and narrow, to a second point.
- `randomCords`: a hanging cord sprite, 7 versions, +/-30 degrees, random depth.
- Sign tags: random glyphs from a set, built as shadow/highlight outline, base outline, then an effect-colour face with a radial glow gradient.
- `harvester`: adds eyes and joins the arm tile below (LR:5264).
- Others: `ramp` (version by slope), `glass`, `drawLast`, `nonSolid`, `notProp`, `notTrashProp`, and `effectColorA/B` / `colored` for extra colour art.

**Autotiles**: path autotiles map straight, bend, T, cross and cap slots to tile names (`https://github.com/pkhead/rained : config/autotiles.txt`); rectangle autotiles use nine slots (SU). Overlapping a tile body cuts it away while the rest still renders (RDOC`tiles.md`:36).

### Inferences
- Six to eight depth profiles cover almost everything. A code-drawn library can offer them as named presets and only vary silhouettes per slice.
- The `repeatL` idea is also a memory saver: 4-7 drawings instead of 10.
- Most of the visual range comes from modular kits, not one-off art. The large one-offs give each region its identity.

### Gaps
- The wiki pages on custom tiles could not be read (see final Gaps list). `ptPos` meaning is from code context and could be incomplete.

---

## What prop types exist, and how are they shaded, settled and coloured?

### Takeaway
Props are the off-grid tool. They reuse the tile slice idea, but can be warped to any quadrilateral and sit on any slice. Four extra mechanisms matter: height-map "soft" props, subtractive "antimatter" props, colour-only decals, and rope props that are physically settled in the editor.

### Cited Findings

**Placement and settings**
- Off-grid, any of 30 slices, free rotation and corner-by-corner warp (RDOC`props.md`:6-7, 36). Settings: render order, seed, render time (before or after effects), variation, custom depth, custom colour, rope release and thickness (RDOC`props.md`:84-121; RP:85).
- 577 of 642 vanilla tiles are also offered as props automatically (my count from VT using the rule at SU:470-500), so the tile library doubles as set dressing and as the debris pool.

**Types** (vanilla counts from VP, 59 file-defined props)

| Type | Count | Construction |
|---|---|---|
| standard | 21 | slice stack like a tile, pasted into a quad (RP:324) |
| variedStandard | 1 | same, with side-by-side versions |
| soft / variedSoft | 4 / 10 | height map converted to depth and shading |
| simpleDecal / variedDecal | 15 / 3 | colours existing surfaces only |
| antimatter | 5 | removes material |
| rope | 14, in code | rope simulation, then swept segments (SU:552-567) |
| long | 5, in code | repeated segments between two points (SU:590-596) |

- Vanilla prop categories: Cogs and Gears 9, Graffiti 13, Misc 4, Rust 5, Plants 10, Destruction 5, Debris 2, Statues 3, Super Structure 8 (VP).

**Two shading modes for rigid props**
- *standard*: light and shadow are drawn into the art, so a large rotation looks wrong. *bevel*: only the silhouette is stored; the renderer draws it, then stamps the inverse shape at offsets of 1..bevel px, shadow tone toward one side and highlight toward the other. Shading stays correct at any angle (RP:324; LR:5311). 14 vanilla props use bevel, mostly 2-3 px (VP).

**Soft props: height map to relief** (RP:1382, 1458, 1644)
- The green channel is height. For each pixel: `d = (1 - height)^contourExp`, `cut = d x depth`.
- *round = 0* (relief): fill slices from `start + cut` to the back. *round = 1* (lens): cut half from the front and half from the back.
- Self-shading compares heights along right, down-right and down over 1..`smoothShading` px. A pixel becomes highlight or shadow when the average slope passes `highLightBorder` or `shadowBorder`; `depthAffectHilites` weakens highlights on low areas. With self-shading off, the blue channel supplies painted light.
- Typical vanilla values: depth 4-10, contourExp 1-1.2, smoothShading 5, highlight border 1.0, shadow border 0.8 (VP).

**Antimatter (destruction)** (RP:1458-1640)
- Same height-map maths, but it erases slices from the front down to `depth x (1-height)`. At the deepest cut it paints shadow on the up-left rim and highlight on the down-right rim, so the hole looks bevelled. Render order matters because it only cuts what is already drawn (RDOC`props.md`:52, 84).

**Decals** (RP:425, 485)
- A decal writes only to the decal-colour images, on each slice in its depth range. It never changes shape, so colour shows only where something solid exists.
- Its four corners drift in random directions a little more on each slice, scaled by size, so paint smears naturally along side walls instead of extruding straight.
- At the end each distinct decal colour is added to a per-level list of up to 255 colours, and the pixel stores an index to it. Pixels in effect colour A or B ignore decals (RC `newFrame`).

**Rope physics** (ROPE:6-190)
- Points = distance / segment length x slack factor. Each update: optional push away from anchors or along an edge direction; pin the ends unless released; move by velocity x air friction plus gravity; satisfy segment lengths forward then backward; apply rigidity to neighbours at +/-2, 3 and 4; optional self-repulsion; collide with solid cells using the rope radius.
- The author runs the simulation until it settles and the resulting points are saved. The render uses each point averaged with its neighbours' midpoint (ROPE:138).
- Vanilla ropes and key values (SU:552-567):

| Rope | Segment px | Radius | Gravity | Stiff | Rigidity | Depth |
|---|---|---|---|---|---|---|
| Wire | 3 | 1 | .5 | no | 0 | 0 |
| Thick wire | 4 | 2 | .5 | yes | .2 | 3 |
| Tube | 10 | 4.5 | .5 | yes | 1.6 | 4 |
| Ridged tube | 5 | 5 | .5 | yes | .1 | 4 |
| Fuel hose (and broken version) | 16 | 7 | .5 | yes | .2 | 5-6 |
| Large chain x2 | 28 | 9.5 | .9 | yes | 0 | 9 |
| Bike chain | 38 | 16.5 | .9 | yes | 0 | 9 |
| Fat hose | 40 | 20 | .9 | yes | .2 | 6 |
| Wire bunch x2 | 50 | 20 | .9 | yes | .2 | 9 |
| Zero-gravity tube / wire | 10 / 8 | 4.5 / 1 | 0 | yes | .6 / .5 | 4 / 0 |

- Rendering per segment (RP:512, 773): a tube is a quad on several slices with different widths (round section); chains alternate wide and narrow links over mirrored depth bands; the bike chain alternates plates on different slices with bolts through; the wire bunch is 19 bezier strands arranged on rings and shuffled at every joint.

- Community ropes (12) are variations on the same themes: more chain sizes, vents, ducts, decorated and light-string wires (SU:573-588).

**Long props** (RP:1770-2268)
- Repeat a short segment from A to B with a random starting phase. Drill: 20 px segments with 10 distinct slices. Thick chain: 12 px links alternating wide and narrow. Piston: a rod drawn wider on deeper slices plus a head. Drill suspender: two rods, clamps and bolts whose width follows a sine over 6 slices. Cabinet clamp: segments centred, remainder filled, bolts at both ends.

### Inferences
- For a web tool, soft props are the best route to organic art: one procedural height function gives shape, depth and shading together.
- Ropes only need settling once, at generation. For a "living" scene the same solver could keep running for a few hero ropes.

### Gaps
- `renderESoftProp` (RP:1656) and the community procedural trees were only skimmed.

---

## What effects exist, how do they behave, and how do the ten most important ones work?

### Takeaway
Effects are painted strength maps (0-100 per cell) that drive small random agents. They fall into four behaviours: pixel smears, edge eaters, scattered or walking plants, and strung man-made lines. Erosion effects act on finished pixels, whatever drew them, which is what fuses the library into one surface.

### Cited Findings

**Original effects (42), grouped by behaviour** (EFX; the category names are the editor's, the grouping is mine)
- *Smears*: Slime, SlimeX3, DecalsOnlySlime, DarkSlime, Melt, Super Melt, Destructive Melt
- *Edge eaters and surface marks*: Erode, Super Erode, Roughen, Rust, Barnacles
- *Ground scatter*: Root Grass, Grass, Seed Pods, Cacti, Rain Moss, Rubble, Horse Tails, Circuit Plants, Feather Plants
- *Growing lines*: Growers, Arm Growers, Thorn Growers, Rollers, Garbage Spirals, Hang Roots, Thick Roots, Shadow Plants
- *Single plants*: Fungi Flowers, Lighthouse Flowers, Fern, Giant Mushroom, Sprawlbush, featherFern, Fungus Tree
- *Man-made*: Wires, Chains
- *Mould and mask*: DaddyCorruption, BlackGoo
- *Material modifiers*: Restore As Scaffolding, Ceramic Chaos
- Four "Watcher" effects follow (Fez Tree, Meat Blobs, Brain Growers, Upside Down Brain Growers), then 70 community effects in 18 categories.
- **Correction to the brief:** Horror Growers, Reeds, Impacts, Sand, and all "Colored ..." versions are community additions, not vanilla (EFX category names).

**Shared machinery**
- Painting: brush strength 10 (or 100) x (1 - distance/size), clamped to 0-100. Single-plant effects paint only 0 or 100 with a one-cell brush (EE:770; RDOC`effects.md`:63-64).
- Effects run one at a time in list order, visiting painted cells row by row (RE:30-87). The random seed is reset per cell from the effect's seed (RE:88; SP `seedForTile`).
- Plants spawn when `random(100) < strength`, usually with an extra odds gate: Growers and Arm Growers 1/2, Thorn Growers 2/3, Shadow Plants 1/3, Rollers 1/5, Garbage Spirals 1/6, Wires and Chains 1/2; Hang Roots gets 3 tries (RE:88-460).
- Colour: the plant is drawn in the code for effect colour A, B or "Dead" (plain base tone). A greyscale gradient sprite is multiplied into the matching gradient image and bled into the slices directly in front and behind at reduced strength (SP `copyPixelsToEffectColor`). The final palette fades from base to effect colour by that value (RC). This is why plants can be dark at the root and vivid at the tip.
- Depth: a "Layers" option limits which work layers are touched. Curling plants set to "All" pick a starting slice and are then confined to slices 0-5 or 6-29, so a stem never crosses the play plane (JE:389-797). Slime has a "3D" option that lets drips move one slice either way, also without crossing slices 5-6 (SE:1085).
- Erosion loop (SE:6-150): for slices 29 to 0, samples per cell = `strength/100 x repeats x k`. `k` = 1 on each layer's front face and in open cells, 0.2 on other slices of a solid cell, where only the cell border is hit. Open cells are further scaled by the effect's open-area factor.

| Effect | Repeats | Open-area factor |
|---|---|---|
| Slime / SlimeX3 | 130 / 390 | .5 |
| Melt / Super Melt / Destructive Melt | 60 / 50 / 50 | .5 |
| Rust / Barnacles | 60 / 60 | .2 / .3 |
| Erode / Super Erode | 80 / 60 | .5 |
| Roughen | 30 | .05 |

(EE:349-505)

**The ten that matter most visually** (my selection)
1. **Slime** (SE:144-250). Pick a random pixel; if solid, draw a 1 px wide drip of the same colour, length `3 + random(random(random(6)))`; half the time add a shorter 1 px companion. It lands on the same slice or one in front. The Rained manual says it is used in virtually every level (RDOC`effects.md`:17).
2. **BlackGoo** (RE:535-590, 808; JE:1749). Starts as a full mask on slice 0. Blobs of about 6-17 px radius are punched out wherever the cell is unpainted or the slice-0 pixel is empty, tested every 2 px. A second mask with slightly bigger holes leaves a thin base-tone rim around a flat shadow fill. Result: solid interiors vanish into darkness with an organic edge. New BlackGoo starts filled (RDOC`effects.md`:63).
3. **Melt family** (SE:754, 893, 966). Copy a 4x4 patch without its corners and paste it 1 px lower, 60 times per cell. Super Melt stretches a larger patch down by up to about 7 px; Destructive Melt also drags empty pixels, opening holes.
4. **Erode / Super Erode** (SE:86-105, 523-573, 654-703). Start from an *empty* pixel (or rarely, 1 in 108, a solid one), then take a 6-step walk of +/-2 px stamping 4 px empty dots; 1 time in 6 on the next slice back. Because walks start in air, only edges are eaten. Super Erode uses an 8 px mask, +/-3 px steps, and up to one slice either way.
5. **Rust** (SE:292-335). Jitter 4 px, stamp a 4 px dot of the sampled colour. Straight edges become crusty.
6. **Barnacles** (SE:336-398). Half the time a 7 px ring in the sampled colour with a 5 px shadow centre, otherwise a 4 px dot.
7. **Grass and scatter plants** (SE:1116-1595). Need an open cell above solid ground. Count = `strength x amount` (Root Grass 12, Rubble 11, Grass 10, Rain Moss 9, Feather Plants 4, Cacti 3). Each picks a ground position that follows slopes, a random slice, version and flip, then copies its gradient sprite.
8. **Growers family** (JE:94, 169, 267, 588). A head in open space, then a stem stepping *down* until it hits ground: 1 px steps with +/-1 px drift (Growers), 30 px smoothed segments (Arm Growers), or +/-60 degree segments drawn towards more strongly painted cells (Thorn Growers). Rollers curl with a constant turn and a slowly growing gravity, shedding seed dots early on.
9. **Roots** (JE:797, 867, 1000). Hang Roots climb from open space to the ceiling in 3-8 px steps, staying in their column. Thick Roots walk up with slow depth drift and are drawn as tapered tubes on three slices (widths 1, .7, .3). Shadow Plants do the same downwards with a sine curl. Both avoid the play-plane slices.
10. **Wires and Chains** (JE:1395, 1476). Pick an open point and a random sag, trace a catenary both ways, and keep it only if *both* ends reach something solid. Chains place links every 7 or 12 px, alternating face-on and edge-on.

Also distinctive:
- **Sprawling plants** (SE:1597-1950): 10-35 branches per plant. Each step mixes a general direction, noise, growing droop and wall avoidance, smoothed 1:2 with the last step, and drifts in depth.
- **Corruption** (JE:1189; RE:808): many bulbs up to 20 px radius, only on or beside solid pixels; a third get an "eye", whose holes are punched after all bulbs are placed.
- **Roughen** (SE:874): touches only base-tone pixels, stamping 7x7 speckles (20 versions) in shadow and highlight. This is the "texture" effect for flat faces.
- **Restore As Scaffolding** (JE:1763): redraws painted solid cells as a three-slice beam frame, with corner beams running between work layers, then redraws the poles. It gives a clean skeleton after heavy erosion.
- **Garbage Spirals** (JE:389): start as a tight coil that relaxes, then gravity takes over.
- **Single-sprite plants** (JE:1617, 1698, 1929): versions come from a shuffled list that reshuffles when used up, so neighbours rarely match.

### Inferences
- All the walkers share one skeleton: start rule, direction field, noise, stop rule, cross-section, colour ramp. One parametrised "agent" could cover about 15 of them.
- "Accept only if both ends connect" and "shuffle-bag versions" are cheap rules with a large quality payoff.
- Sampling the pixel's own colour makes erosion automatically match any artwork or palette.

### Gaps
- I did not read the community effect scripts closely, so their parameters are not listed.

---

## How do the parts combine to hide the grid, and what order gives the look?

### Takeaway
No single trick hides the 20 px grid. Overhang, world-scale textures, distance-based variation, off-grid props and pixel-level erosion each remove one kind of repetition. The order matters: build hard, then weather everything together, then add a few clean things on top.

### Cited Findings
- **Fixed pipeline** (CORE RenderLayers to Finalize): layers 3, 2, 1 (tiles, materials, cracks, poles) -> props set to "before effects" (plus queued trash props) -> effects in list order -> props set to "after effects" -> light -> flatten with parallax -> palette encoding.
- **Within a layer**: LR:44-470 (listed in the materials section). Cracks add three rubble stamps per slice on open sides and random ones inside, narrowing with depth; poles are drawn after, at slice +4.
- **Parallax**: each slice is scaled about a point at (700, 267) of the 1400x800 frame, by about 0.25% per slice, with slice 5 (the play plane) unscaled (SP `depthPnt`; FIN). Extruded sides therefore become visible away from the centre.
- **Overlap**: 5 px overdraw on autotiles (LR:486); 10 px on pipe sprites (LR:2124); `bfTiles` margins on 289 of 642 vanilla tiles (VT).
- **Long periods**: 900 px world-aligned textures (LR:560-680).
- **Broken alignment**: per-slice version re-rolls (LR:893-2045); random order for packed materials (LR:3871); per-line offsets on beams.
- **False connections**: pipes join other solids 50% of the time (LR:2124).
- **Rained's own advice**: BlackGoo and Slime are the two most used effects (RDOC`effects.md`:17).

### Inferences
- Recipe for the characteristic look:
  1. Block out geometry on all three layers; keep the back layers busier and more open.
  2. One or two base materials per area.
  3. Large tiles as landmarks, then medium kits along edges, then small detail.
  4. Beams, pipes and poles that cross material borders.
  5. Off-grid props, destruction cuts and decals.
  6. Erosion everywhere (light Slime, local Melt, Rust or Erode).
  7. Wires, chains and roots across gaps.
  8. Plants last, in one effect colour, clustered.
  9. BlackGoo over interiors to simplify the silhouette.
  10. A few late props left clean (signs, cloth, lamps).
- Which trick hides what: overhang hides seams; distance-to-air hides uniform fill; world textures hide repetition; erosion hides the join between different asset types; strung lines hide layer separation; BlackGoo hides everything not worth looking at.
- Growth placed *before* erosion looks old and embedded; placed after, it looks fresh. This is a useful user-facing control.

### Gaps
- I found no first-hand statement from the game's artists on their preferred order. The recipe is inferred from the pipeline, the Rained manual and the tile vocabulary.

---

## How big is the library, vanilla against community?

### Takeaway
The original look comes from roughly 640 tiles, 80 props, 42 effects and 23 materials. Community packs multiply tiles by about 2.5 and effects by nearly 3, but reuse the same construction methods.

### Cited Findings

| Resource | Vanilla | With community content | Source |
|---|---|---|---|
| Tiles | 642 in 32 categories | 1,583 in 74 categories | VT, CT (my count of records) |
| File-defined props | 59 in 9 categories | 238 in 19 categories | VP, CP |
| Rope props | 14 | 26 | SU:552-588 |
| Long props | 5 | 15 | SU:590-615 |
| Tiles usable as props | 577 | 1,507 | rule at SU:470-500 applied to VT, CT |
| Materials (built in) | 23 | 51, plus 17 file-defined | SU:138-200; CM |
| Effects | 42 | 116 (42 + 4 Watcher + 70) | EFX |

- 97% of vanilla tiles (624) and 98% of community tiles (1,556) are plain slice stacks (VT, CT).
- Community tiles grow in size as well: the biggest are 80x60 cells, used as whole background scenes (CT, "Ridgeworks").

### Inferences
- I treat the `master` branch of Drizzle.Data as vanilla because it has none of the community categories, no author tags on any tile, and matches the original machine names used in the renderer. The branch does not say so itself.
- Breadth comes from kits: about 32 categories averaging 20 pieces. An original library of 45-60 parametrised generators can match that range.

### Gaps
- Counts are of list records. I did not check that every record has an image, and one vanilla name appears twice.
- Other packs exist outside these two branches; I could not count them.
- **Sources I could not open:** `rainworldmodding.miraheze.org` (the wiki named in the brief, including its Level Editor, tile and prop pages) and `solaristheworstcatever.github.io` (asset warehouse) are blocked by this session's network settings. Wiki content above is therefore *not* cited. The source code, the init files, the Rained manual and one public gist were used instead.

---

## Library blueprint (my recommendation, not a finding)

### Takeaway
Build about 57 parametrised generators on six shared drawing primitives, all writing to one stack of tone-coded depth slices. Every silhouette and texture should be drawn by original code; only the general techniques above are borrowed.

### Cited Findings
- Techniques this section relies on, all sourced above: slice stacks with depth profiles (LR:893), code bevels (LR:5311), height maps to relief (RP:1458), distance to air (LR:3799), first-fit packing (LR:3871), agents with spawn/stop rules (JE), strung lines that must connect (JE:1395), and drift per slice for paint (RP:425).
- Memory reference: the original allocates four images of 2000x1200 for each of 30 slices (CORE RenderLayers).

### Inferences

Everything below is my design proposal.

**Foundations**
- *Data per voxel*: 2 bytes. Byte 1 = tone (empty, shadow, base, highlight) + colour slot (none, accent A, accent B, paint) + flags. Byte 2 = accent strength or paint index. At 480x270 and 30 slices that is 7.8 MB (480 x 270 x 30 x 2), against roughly 720 MB if the original's buffers were held as 32+32+8+8 bits.
- *Six primitives*:
  1. `extrude(silhouettes[], profile)` - slice stack with a named depth profile
  2. `bevel(silhouette, px)` - rotation-proof edge light
  3. `relief(heightFn, depth, round, contour)` - organic forms with self-shading
  4. `sweep(path, crossSection, taper)` - pipes, roots, ropes, chains
  5. `scatter(field, stamp, rules)` - counts driven by paint strength and distance to air
  6. `agent(start, field, noise, stop, brush)` - growth and drips
- *Fields computed once per edit*: distance to air (4 and 8 way), surface normal, floor/ceiling/wall flags, distance to the next layer's solids.
- *Named depth profiles*: sculpted, relief, tube, shell, plate, slab, lens, recessed.
- *Parameters every generator shares*: seed, scale, depth, wear (0-1), accent slot, density, plus one or two of its own. Expose three at most by default on a phone.
- *Order*: structure -> weathering -> growth -> clean extras, with a per-item "before or after weathering" switch.

**A. Material generators (12)**

| # | Generator | Method | Key parameters |
|---|---|---|---|
| 1 | Cast block | distance-field autotile + long-period stain texture | edge width, bevel, stain scale, seams |
| 2 | Coursed masonry | row/brick pattern, each brick its own depth and tilt | brick size, bond, gap, missing % |
| 3 | Rubble stone | greedy packing of 3x3, 2x2, 1x1 rounded polygons | size mix, roundness, depth jitter |
| 4 | Lattice ashlar | staggered large lozenges or hexes, wedge filler | period, stagger, relief |
| 5 | Riveted plate | panel split tree, rivets, overlap lips | panel size, rivet step, dents |
| 6 | Openwork frame | beams on cell edges, braces, hollow centre | brace type, thickness, bays |
| 7 | Pipe maze | hashed routing per depth pair, rounded section, recedes near air | pipe radius, persistence, recession |
| 8 | Circuit relief | as 7, with thin traces, pads and chips | trace step, chip density, accent glow |
| 9 | Machine pack | first-fit packing of kit pieces from B | max size, families, tightness |
| 10 | Scrap heap | distance to air: small objects outside, big flat junk inside | object pool, spill, size ramp |
| 11 | Soil and clots | stacked blobs, layer spill, embedded stones | clot size, moisture, spill |
| 12 | Glazed squares | grid tiles with a chaos field (cubic) | tile size, chaos, accent % |

**B. Structural and machine kit (25)**
- *Beams and frames (5)*: solid beam; I/C-section beam; lattice truss; cross-brace box; giant beam frame (12+ cells).
- *Supports (4)*: pillar with base/middle/cap; fluted or segmented column; cable-stayed mast; bracket and corbel.
- *Openings and screens (4)*: grille or grate; fence and railing; round porthole or window with optional glow; doorway or gate frame.
- *Conduits (4)*: thin pipe path set; thick flanged pipe; duct with vents (nine-piece box); wall cable tray.
- *Rotating and moving (4)*: fan (any size, blade angle and speed); gear or wheel; piston or ram; conveyor or track.
- *Vessels and engines (4)*: tank (top/segment/bottom); stack or chimney; compressor or ribbed engine block; dome or dish.
- Each is a *start + repeatable middle + end* kit where possible, takes a length and a depth profile, and may reach two work layers.
- Signs, lamps, statues and other focal items should be a small extra set. Use an invented glyph system, not the game's.

**C. Weathering and growth (12)**

| # | Generator | Method |
|---|---|---|
| 1 | Drip | same-colour vertical smears, 3-9 px |
| 2 | Sag | patch copy shifted down, optional hole drag |
| 3 | Nibble | empty dots walking in from air; size and depth reach |
| 4 | Crust | same-colour dots and rings (rust to barnacle) |
| 5 | Speckle | recolours base pixels to light and dark grain |
| 6 | Interior dark | organic mask keeping a rim near openings |
| 7 | Ground cover | scatter on floors: blades, tufts, pebbles, pods |
| 8 | Stalks | upward agents with a head; straight, jointed or thorny |
| 9 | Hanging roots | agents from ceilings; thin to tapered thick |
| 10 | Sprawler | branching plant with droop and wall avoidance |
| 11 | Curlers | constant-turn agents: vines, spirals, tendrils |
| 12 | Colony | bulbs or caps on surfaces, with optional glowing pits |

**D. Hanging and strung things (8)**: single wire (catenary, must connect at both ends); cable bundle (woven strands); smooth or ridged hose, optionally broken; link chain (thin to huge, alternating links); plate chain; hanging cloth or banner (soft relief + sway); lamp or bucket on a cord; ladder, net or rope bridge.

**Making it alive (from the same data)**
- Tag voxels with a motion class at generation: sway (tips more than roots), spin (fans, gears), drip, flicker, crawl (accent strength travelling along a path).
- Keep each moving item in its own small sprite stack so the static slices are never rebuilt.
- Pre-settle ropes, then keep a light simulation only for the nearest few.

**Build order if time is short**
1. The six primitives, fields and depth profiles.
2. Materials 1, 2, 5, 7, 10.
3. Kit: beam, truss, pillar, grille, pipe set, fan, tank.
4. Drip, Nibble, Interior dark, Ground cover, Hanging roots.
5. Wire and chain.

This subset already covers build, weather, grow and hang.

**Originality guardrails**
- No game images, tile names, glyphs, region motifs or creature-derived forms (for example the eyed corruption).
- Choose own proportions, palettes and shape language; use the numbers above as starting points, not targets.

### Gaps
- Generator counts, parameters and the memory layout are design judgement. None has been prototyped or timed on a phone.
