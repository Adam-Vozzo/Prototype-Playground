# How Rain World's official level editor renders a level (render pipeline spec, from source)

**Method.** Read directly from the editor's Lingo source and its C# port ("Drizzle", `community` branch, commit `6bee04f`), plus the modern editor "Rained" (commit `f103fa8`). All algorithms below are described in my own words. "Read" facts carry file:line. Anything not read directly is under **Inferences** or tagged *(inferred)* / *(derived)*. "Derived" = arithmetic I ran on the read formulas.

**Citation key** (file:line after each fact). Base URLs:
`https://github.com/SlimeCubed/drizzle/blob/6bee04f4a76cb6075fb01111caa25703d98247c4/` and `https://github.com/pkhead/rained/blob/f103fa87cd9a14061b96875dc94bff14fa22cac5/`

| Key | File |
|---|---|
| LR | LingoSource/levelRendering.ls |
| RS | LingoSource/renderStart.ls |
| RP / RPS | LingoSource/renderProps.ls / renderPropsStart.ls |
| RE | LingoSource/renderEffects.ls |
| SE / JE | LingoSource/StandardEffects.ls / JoarEffects.ls |
| RLS / RL | LingoSource/renderLightStart.ls / renderLight.ls |
| FIN / RC / FD | LingoSource/finalize.ls / renderColors.ls / finished.ls |
| SR / FF | LingoSource/spelrelaterat.ls / fiffigt.ls (helpers) |
| LE / CE / SU / EE | LingoSource/lightEditor.ls / cameraEditor.ls / startUp.ls / effectsEditor.ls |
| CRP | LingoSource/cameraRepeatPoint.ls |
| GMD | LingoSource/GLOBAL.md |
| CORE / RCC | Drizzle.Logic/Rendering/LevelRenderer.RenderCore.cs / LevelRenderer.RenderColors.cs |
| CP / RND / IMG | Drizzle.Lingo.Runtime/LingoImage.CopyPixels.cs / LingoRuntime.Random.cs / LingoImage.cs |
| RLDOC / RCDOC | (rained) docs/en/light.md / docs/en/cameras.md |
| RFMT / RPAL | (rained) level-format-docs.txt / src/Rained/LevelData/Palette.cs |

**The idea in one paragraph.** The level is a stack of 30 flat images ("sublayers", 0 = nearest, 29 = farthest). Everything (tiles, materials, props, plants) is stamped into those images using a handful of pure marker colours that mean "shaded / neutral / highlighted surface", not real colours. Shadows are found by sliding a 1-bit light mask through the stack. The stack is then squashed to one image with each sublayer scaled slightly differently (parallax), and each pixel is written as *data* (depth, facing, lit, effect strength). The PNG is an index map; the game colours it later from a small palette.

---

## Q1. What is the data model of a level?

### Takeaway
A level is a cell grid with 3 geometry layers, a parallel tile/material grid, a list of painted 0–100 effect matrices, a 1-bit light map with one angle and one "flatness" number, a list of cameras each with four corner offsets, a free-placed prop list, and a water height that is **not** drawn by the renderer.

### Cited Findings
**Save file.** Nine text lines, in order: geometry matrix, tile data, effects, light settings, level settings, size/seed settings, cameras, environment (water), props. The light map is a separate PNG beside it. — saveProject.ls:18-36, 54-58

**Geometry** (`matrix[x][y][layer]` = `[cellType, [features]]`, 3 layers, 1-indexed, top-left origin) — GMD:4, 15
- Cell types: 0 air, 1 solid, 2 slope filled bottom-left, 3 slope filled bottom-right, 4 slope filled top-left, 5 slope filled top-right, 6 floor (half-height platform), 7 shortcut entrance, 9 invisible wall ("glass"). — GMD:16-27; type 7 used as entrance in LR:108-109 and FF:548-549
- Stackable features: 1 horizontal pole, 2 vertical pole, 3 hive, 4 shortcut entrance, 5 shortcut path, 6 room entrance, 7 den, 9 rock, 10 spear, 11 crack, 12 forbid fly chains, 13 garbage-worm hole, 18 waterfall, 19 whack-a-mole hole, 20 worm grass, 21 scavenger hole. — GMD:28-44

**Tile matrix** — same grid. Each cell is `default`, `material` (name), `tileHead` (points to a tile definition) or `tileBody` (points back to its head and layer). — GMD:53-62; RFMT
- Tile definition: name, size in cells, `specs`/`specs2` (required geometry in this layer / next layer back), render type, `repeatL` (how many sublayers each drawn slice repeats for), `bfTiles` (extra bleed cells on every side), `rnd` (number of random variants), tags. — GMD:70-111
- A "solid matrix" is precomputed: a cell counts as solid if it is type 1 without a crack and its tile/material is not flagged non-solid. — RS:52-102

**Effects** — an ordered list. Each has name, `crossScreen` flag, a per-cell matrix of 0–100 strength, and options (seed, layer filter, colour choice). Erosion types add `repeats` and `affectOpenAreas`. — RFMT; EE:350-500
- Read defaults: Slime 130 repeats / 0.5 open; Rust 60 / 0.2; Barnacles 60 / 0.3; Melt 60 / 0.5. — EE:356-425

**Light map** — a 1-bit image of size `(W*20 + 300) x (H*20 + 300)`. — SU:1042, loadLevel.ls:248
- White = sunlight, black = shadow; the extra space sits only on the top and left. — RLDOC
- Level pixel (0,0) is light-map pixel (300,300) *(derived from the sprite offsets)*. — LE:193-195, 233-237
- `lightAngle` 0–360, default 180; `flatness` integer 1–10, default 1. — SU:1014; LE:112-129
- `lightAngle` is the direction **shadows travel** with depth: the sun icon is drawn at minus that vector. — LE:230
- Angle convention: 0 = up, 90 = right, 180 = down, i.e. `dir = (sin a, -cos a)`. — FF:185-189 *(simplified by me)*
- You paint it by stamping rotated/scaled black or white brush shapes (28 built-in: circles, leaves, blobs, cracks, holes, polygons...). — LE:139, 188-211

**Cameras** — each is the top-left pixel of one 1400x800 (70x40 cell) frame, plus 4 corner offsets `[angle, strength]`, strength normally capped to 0–1 in steps of 0.05. — CE:46-47, 77, 83-104; SU:1035
- The 4:3 safe zone drawn in the editor is cells 9.4–60.6 x 0.8–39.2, i.e. 1024x768 px *(derived)*. — CE:183

**Props** — sorted list. Each: depth stored as a negative sublayer number, name, definition index, 4 free corner points in **16-px-per-cell** units (scaled by 20/16 at render), settings (render order, seed 0–1000, before/after effects, custom depth, colour, variation), optional rope points. — RFMT; RP:58-68, 87; RPS:104-112
- Prop kinds: standard/varied voxel, decal, soft (height map), antimatter (carver), rope, long, trees. — RP:162-182

**Environment** — water level in cells (-1 = none), water in front of/behind, wave length 60, amplitude 5, speed 10. — SR:360-363
- Level defaults: 72 x 43 cells including buffer cells left 12, top 3, right 12, bottom 5; `tileSeed` = random 1–400; sunlight on. — SU:97-98, 1015

### Inferences
- `waterLevel` appears only in the editors, the overlay previews and the text export (grep over all scripts), never in a render stage. So **water is purely a runtime effect**, as are fog, rain and palette. The export writes only level and in-front flag: FF:495-497.

### Gaps
- The `Data/` submodule (tile/prop art and Init files) was not in the clone, so exact source-art sizes come from code, not from images.

---

## Q2. What are the units, buffers and layer mapping?

### Takeaway
20 px per cell. Work area 100x60 cells (2000x1200) per camera; output 1400x800. Each geometry layer owns exactly 10 sublayers. Sublayer 5 is the undistorted reference plane.

### Cited Findings
| Quantity | Value | Source |
|---|---|---|
| Cell | 20x20 px | SR:6-9 |
| Render window per camera | 100x60 cells = 2000x1200 px | LR:21-22; CORE:120-131 |
| Buffer around frame | 15 cells (300 px) left/right, 10 cells (200 px) top/bottom | CORE:115; CRP:46; FIN:41 |
| Sublayer images | 30 colour (32-bit), 30 decal (32-bit), 30 gradient A, 30 gradient B | CORE:125-131 |
| Light work images | 2300x1500 (150 px extra margin per side) | RLS:35-38, 55, 59 |
| Output PNG | 1400x800, one per camera | FIN:32; CORE:61-74 |
| Layer 1 / 2 / 3 | sublayers 0–9 / 10–19 / 20–29 | LR:49-55 |
| Extra sampling border when projecting | 50 px per side (1500x900 source rect) | FIN:37, 51-53 |

- Camera position is split into whole cells plus a 0–19 px remainder; the grid is drawn cell-aligned and the remainder is applied only in the final crop. — CORE:106-115; FIN:41
- An "empty" pixel is pure white everywhere. New images start white, and the main copy mode skips white source pixels. — IMG:105-106; CP:305, 344

### Inferences
- Memory per camera *(derived)*: 30 x 2.4 MP x (4+4+1+1 bytes) = ~720 MB, matching Rained's "a little less than 1 GB per thread" (docs/en/rendering.md).
- Sublayers 0–5 vs 6–29 is a hard divide in several effects: 3D erosion refuses to cross 5<->6 (SE:1102-1106), sprawler plants in layer 1 pick either 0–5 or 6–29 (SE:1632-1637), and the prop editor warns when a prop starts at <=5 and reaches >=6 (propEditor.ls:46). Most likely because the game draws creatures between them.

---

## Q3. What runs, in what order?

### Takeaway
Per camera: layers -> props (early) -> effects -> props (late) -> perspective warp + light -> flatten -> encode -> save.

### Cited Findings
Order from CORE:44-76:

1. **Start** (once): resolve shortcut paths, build solid matrix. — RS:37-102
2. **Camera setup**. — CORE:99-116
3. **Layers**: geometry layer 3, then 2, then 1, so nearer layers overwrite deeper ones where thick tiles overlap. — LR:29-31; CORE:142
4. **Props flagged "before effects"** (also auto-generated trash props). — CORE:170-193; RPS:18-23
5. **Effects** in list order; each runs row by row over the 100x60 window, or over the whole level if `crossScreen`. — RE:43-83
6. **Props flagged "after effects"**. — CORE:227-249
7. **Light start**: hive grass, then per-layer corner warp of all 30 colour / gradient / decal images, then build the light mask. — RLS:16-66
8. **Light pass**, sublayer 0 -> 29. — RL:47-79
9. **Finalize**: project and flatten colour, light, depth, gradient and decal images. — FIN
10. **Colour encode**, per pixel. — RC / RCC
11. **Finished**: write decal palette into row 0, save PNG. — FD:18-20; CORE:59-74
12. After all cameras: write the gameplay text file (size, water, light vector, cameras, per-cell geometry, camera angles). — CORE:89-90; FF:479-607

**Inside one geometry layer (`setUpLayer`)**, base sublayer `B` = 0, 10 or 20:
1. Scan the window. Poles go into a side image (4-px-thick bars, marker red). Every material cell or tile head gets a random sort key. — LR:81-146
2. Sort by key, so overlapping bleed edges interleave naturally instead of in scan order. Multi-cell tiles draw first, in that random order; material cells are only queued. — LR:149-179
3. Draw materials, one material at a time, in catalogue order. — LR:181-337
4. Draw shortcut-path tiles, "draw last" tiles, then shortcut entrances. — LR:343-377
5. Draw box-tile side walls. — LR:385-390
6. Paste the accumulated **front image** onto sublayer `B`, on top of everything already there. — LR:395
7. Carve cracks out of `B..B+8`. — LR:399-447
8. Paste poles onto sublayer `B+4` only (4, 14, 24), so poles survive cracks. — LR:450

### Inferences
- Because the front image is composited last, faces always win over other content on the same sublayer. That gives clean silhouettes with messy depth behind them.

### Gaps
- None for order.

---

## Q4. How are tiles extruded with `repeatL`?

### Takeaway
A tile image is a vertical stack of slices. Slice *i* is stamped unchanged onto the next `repeatL[i]` sublayers. That repetition *is* the extrusion; depth appears later only because sublayers are scaled apart.

### Cited Findings
**"voxelStruct" (the main tile type)** — LR:988-1058
- Destination: tile rect grown by `20*bfTiles` px per side. Slice size: `(sz.h*20 + 40*bf)` by `(sz.v*20 + 40*bf)`.
- Column = random variant, row = slice; the first pixel row of the sheet is skipped (1-px offset). If tagged coloured or effect-coloured, a matching block to the right of all variants holds decal colours or gradient. — LR:1041-1054
- Slice 1 is additionally drawn to the front image. — LR:1026

```
d = B
for i, count in repeatL:
    for n in 1..count:
        if d > 29: stop
        stamp(layer[d], slice[i][variant])         # skip white
        if effectA: stampDarkest(gradA[d], gradient block of slice i)
        if effectB: stampDarkest(gradB[d], ...)
        elif coloured: stamp(decal[d], colour block of slice i)
        d += 1
```
- Examples in code: `[1,9]` shortcut tile, `[10]` solid slab, `[6,1,1,1,1]` floor tile, `[1,7,12]` shortcut entrance reaching through 20 sublayers. — LR:345, 375, 611-615
- Variant = random(1..rnd); special-case `rnd = -1` picks by which neighbour is open; "ramp" tiles pick by slope direction. — LR:1001-1022

**Other tile types**
- `box`: a front picture plus two 20-px-wide strips (side texture horizontal / vertical). For each of 10 sublayers a **different 1-px column (or row)** of the side strip is stretched to a 5-px band just inside the cell edge. As sublayers fan out in parallax, those columns line up into a textured side wall. — LR:937-983, 2047-2102
- `voxelStructRockType`: same picture on all 10 (or 20) sublayers, re-rolling the variant at sublayers 4, 8, 12. — LR:1146-1180
- `voxelStructSandType`: new random variant on every sublayer. — LR:1182-1206
- `RandomDisplace H/V`: picture is cut at a seeded offset and wrapped, so repeats along a run do not look tiled. — LR:1060-1144

**Tile tags add procedural extras** — e.g. chain between holder and a second point, links every 12 px at sublayer `B+2`, alternating face-on (12 px wide) and edge-on (4 px) links, marker red. — LR:1334-1374. Fan blades, wheels (3 sublayers thick, random rotation), signs. — LR:1376-1408, 1881-1922

### Inferences
- "Extruded voxel slices" is the whole trick: most tiles need only 2–5 drawn slices for 10 sublayers of depth.

---

## Q5. How are materials, slopes, poles, cracks and chains drawn?

### Takeaway
Materials are small procedural painters chosen by a `renderType`. The common one is a quarter-tile autotiler with a face image for sublayer 0 and a body image repeated on 1–9. The organic ones scatter rotated junk sprites with density and depth driven by **distance to air**.

### Cited Findings
**Unified (Standard, Concrete, Bricks, Metal, Scaffolding...)** — LR:506-606
- Each solid cell is split into four 10x10 quadrants. For each, check the two side neighbours (and diagonal if both are the same material) to choose outer corner, edge, inner corner or interior. Neighbour must share the material. — LR:508-557, 823-841
- Copies a 20x20 region (10 px core + 5 px bleed on every side). — LR:558, 564
- Face variant goes to the front image (sublayer `B`); the "body" variant, 120 px to the right on the sheet, goes to `B+1..B+9`. — LR:564-567
- Slopes: two stamps per cell, one per adjoining side, choosing open/closed art; same face + 9 body copies. — LR:570-606
- Floor (type 6): drawn as a tile with `repeatL [6,1,1,1,1]`. — LR:607-617
- Large seamless overlay texture on sublayer `B` only, indexed by cell coordinate modulo a period: Concrete 45, RainStone 6, Bricks 1, Tiny Signs 10. — LR:620-638. For slopes the empty half is erased with a white triangle. — LR:639-656

**Other render types** (list: SU:131-187; dispatch: LR:186-334)
| Type | Recipe | Source |
|---|---|---|
| pipe / trash | 40x40 autotile picked by 4-neighbour bits (half the solid neighbours randomly count as connected), one random row per half, on sublayers `B+2,B+3` and `B+7,B+8`; trash adds 3 rotated 50x50 junk sprites in random facings | LR:2124-2249 |
| dense pipes / circuits | each sublayer gets its own seeded connection pattern; **start sublayer = B + 6 - distanceToAir** (1 less on layer 1, 3 less on layer 3; clamped to +0..+4 on layer 1, -4..+9 on layer 2, -9..+9 on layer 3), so mass bulges toward the viewer away from its edges, even into the layer in front | LR:3568-3663, 3754-3795 |
| large trash | distance to air 1–5: near edges = pipes + loose trash props; deep inside = big 60x60 junk at random sublayers, more with distance | LR:2414-2490 |
| dirt | cells near air (jittered distance 0–4) get about 22–52 clots on layer 1, 0–40 on layers 2–3; deeper cells get one flat 28x28 block. A clot is 3 sublayers of a rubble sprite growing 2 px per side each, plus (always at open edges, sometimes elsewhere) a smaller blue copy up-left and red copy down-right | LR:2753-2864 |
| ceramic | flat tile on front sublayers with random chipping from a "chaos" effect matrix; 1-px blue highlight and side faces only where the neighbour is open | LR:2866-3010 |
| "tiles" materials | shuffle all cells of the material; greedily place 2x2 stones where all four cells are free, fill the rest with 1x1 | LR:3871-3984 |

- **Poles**: a 4x20 px bar per cell, marker red, one sublayer only (`B+4`). — LR:92-97, 450
- **Cracks**: stamp white (erasing) rubble silhouettes on `B..B+8`; each deeper sublayer shrinks the hole by 1 px per side and gets sparser, giving a tapered cavity. Openings toward air get extra stamps. — LR:405-446
- **Wires**: catenary `y = a - a*cosh(x/a)` traced pixel by pixel both ways on one random sublayer; kept only if both ends hit solid within 1000 steps. — JE:1395-1474

---

## Q6. What do the marker colours mean while rendering?

### Takeaway
Pixels carry *roles*. Pure red / green / blue = shaded / neutral / highlighted. Magenta/cyan families = the same three facings but tinted by effect colour A/B. Half-bright = "dark" flag. White = nothing.

### Cited Findings
From the encoder's lookup — RC:82-123; RCC:91-154:

| Marker (R,G,B) | Facing | Effect colour | Dark |
|---|---|---|---|
| 255,0,0 | 1 = shaded | - | |
| 0,255,0 | 2 = neutral | - | |
| 0,0,255 | 3 = highlight | - | |
| 150,0,150 / 255,0,255 / 255,150,255 | 1 / 2 / 3 | A | |
| 0,150,150 / 0,255,255 / 150,255,255 | 1 / 2 / 3 | B | |
| 150,0,0 / 0,150,0 / 0,0,150 | 1 / 2 / 3 | - | yes |
| any R, 255, 150 | 1 | 3 = "raw", R copied to blue output | |
| 255,255,255 | empty / sky | | |
| anything else | treated as neutral | | |

- **Blue = lit, red = shade** is confirmed by the height-map shader: slope facing up-left -> blue, away -> red. — RP:1546-1561. Bevels put blue on the top-left rim and red on the bottom-right by shifting the inverse silhouette. — comEditorUtils.ls:357; RP:382-399. Holes do the reverse. — SR:256-257
- **Gradient images A and B** are greyscale, white = 0 strength, black = full. They are written with a "keep darkest" blend and usually bleed at 50% to the sublayers directly in front and behind. — SR:73-103; SE:1218
- **Tinting rule**: output = source + colour, saturating per channel, after the white test. So black art takes the colour exactly; grey art would drift to non-marker values. — CP:843-850
- **Decal images** hold true RGB. They are stamped into a parallel stack, with each corner jittered a little more per sublayer so decals look smeared round edges. — RP:425-482
- Black goo: a mask starting full in painted cells is erased by random blobs (half-size about 7–17 px) wherever there is air or an unpainted cell; what is left is stamped on sublayer 0 as green with a smaller red core. The core also blocks light and wipes decals. — RE:547-600, 808-832; JE:1749-1761; RLS:14-15, 66

### Inferences
- Art must be hard-edged with no anti-aliasing: any blended pixel falls through to "neutral".

### Gaps
- Which art uses the (R,255,150) raw marker was not found in code; it probably comes from image assets.

---

## Q7. How do effects and soft props work?

### Takeaway
Erosion effects are thousands of random *pixel reads followed by tiny stamps*, repeated per sublayer. Plants are sprites on random sublayers. Soft props turn a painted height map into auto-shaded 3D form.

### Cited Findings
**Erosion loop** — SE:6-70
- For every painted cell and all 30 sublayers: `iterations = strength% * repeats * (1.0 on sublayers 0,10,20 or where not solid, else 0.2) * (1 if solid, else affectOpenAreas)`.
- Full-strength sublayers sample anywhere in the cell; the 0.2 ones only along the cell border, because the inside is hidden. — SE:62-70
- Quirk: the "solid here?" value is first set at sublayer 19 (SE:44-48). Until then it is unset, and the port treats unset as equal to 0 (LingoGlobal.cs:402-405), so **sublayers 21–29 also run at full strength**.
- **Slime**: read a pixel; if not empty, smear its colour down as a 1-px line of 4–9 px plus a slightly shorter line beside it, on the same sublayer or the next one **deeper** (`l` or `l+1`). The "3D" option widens this to `l-1..l+1`. — SE:144-250, 1085-1113
- **Rust**: stamp a 4x4 dot of the sampled colour, jittered 4 px. — SE:73-74, 292-323. **Melt**: copy a 4x4 block (corners cut) down 1 px. — SE:754-763. **Erode**: six 4x4 white dots in a random walk. — SE:523-571
- **Dark slime**: vertical streaks up to 40 px in random facing colours, if both ends are solid. — JE:76-86

**Plants** — grow only where a cell is not solid and the cell below is. — SE:1180. Grass: up to 10 blades per cell per layer times strength, 20x30 px sprites from 20 variants, random flip, random sublayer 1–9 within the layer, base point jittered +/-10 px and dropped onto slopes. — SE:1124-1218, 1583-1593. Hanging roots: random walk upward, steps 3–8 px, +/-45 degrees, until solid. — JE:830-855. Vines/sprawlers: wall-avoiding random walk that also drifts through sublayers. — SE:1705-1760

**Soft props (height map -> volume)** — RP:1458-1587. Per pixel, `h = G/255`, `flat = R/255`:
```
remove = (1-h)^contourExp * depth
round:  from = dp + remove/2 ; to = dp + depth - remove/2
else:   from = dp + remove   ; to = dp + depth
from,to = lerp toward (dp+remove) by flat
slope = mean over a=1..smoothShading, dir in {(1,0),(1,1),(0,1)} of h(p+a*dir) - h(p-a*dir), times (1-flat)
facing = highlight if slope*10*h^k > highlightBorder ; shaded if -slope*10 > shadowBorder ; else neutral
write facing to sublayers from..to
```
- "Antimatter" props do the reverse: erase a height-shaped volume and paint red/blue rims at the first solid sublayer hit from behind. — RP:1482-1502

### Inferences
- Order matters: each effect reads what earlier ones wrote. Slime after rust smears the rust. This is why effects are hard to run in parallel.

---

## Q8. How is light projected?

### Takeaway
One 1-bit mask travels front to back. Per sublayer it slides `flatness` pixels along the light angle, is dilated by 1 px, tested against that sublayer, then that sublayer's own silhouette is punched out of it. Result: one boolean per pixel, lit or not.

### Cited Findings
- Setup: mask = light map cropped to the camera (inside = lit where white). Goo core removed. — RLS:59-66
- If "sunlight" is off the pass is skipped entirely (nothing lit). — RLS:74-76; CORE:260-261
- Per sublayer `c = 0..29` — RL:47-79:
```
F = flatness ; dir = (sin angle, -cos angle)
off(c,q) = round((c*F + q) * dir)      for q = 0..F-1
lit   = AND over q of mask shifted by off(c,q)       # RL:56-59
lit   = lit dilated by a 1-px plus shape             # RL:64-67
shadowLayer[c] = lit AND solid[c]                    # RL:69
for q: mask &= NOT solid[c] shifted by -off(c,q)     # RL:71-74
```
- The mask is stored in "light space" (undone by the same offset), so it needs no re-projection. — RL:72
- It runs **after** the camera corner warp, so shadows match warped layers. — RLS:48-58 before RL
- Flattening: walk far to near; each sublayer first paints its silhouette as unlit, then its lit pixels. So visibility and light use the same projection. — FIN:45-60

### Inferences
- **Shadow length** *(derived)*: an occluder on sublayer `a` throws its shadow `(b-a)*F` px on sublayer `b`. Full stack: 29 px at F=1, 290 px at F=10.
- Flatness does not dim or blur anything; it is just px of slide per sublayer. The `F` sub-steps stop gaps from appearing between slices at high flatness.
- **Closed form** (I verified it against the sequential method in a small NumPy test: three angle/flatness pairs, identical output): pixel `x` on sublayer `c` is lit if, for every `q`, the light map is lit at `x - off(c,q)` and no nearer sublayer `a` is solid at `x - off(c,q) + off(a,q')` for any `q'`. That is a plain per-pixel ray march, ideal for a fragment shader.
- Only a 150-px margin is available, so at high flatness off-screen casters further than that are lost.

---

## Q9. How do parallax and the camera quads create depth?

### Takeaway
Two separate effects. (1) Always on: each sublayer is scaled about (700, 266) by `1/(1 + 0.0025*(l-5))`. (2) Optional: camera corner offsets warp each sublayer by up to 3.75 px per sublayer.

### Cited Findings
**Base perspective** — SR:61-65; called with `dp = l - 5` in FIN:46-52, 77-91, 106-142
```
scale(l) = 1 / (1 + 0.0025*(l-5))
x' = 700 + (x-700)*scale ;  y' = 266 + (y-266)*scale      # 800/3 is integer division
```
- Each sublayer's 1500x900 source rect is resampled into the integer rect given by projecting (-50,-50) and (1450,850). — FIN:51-53. Sampling is nearest-neighbour. — CP:877-892

| l | scale | shift at left/right edge | at bottom | at top |
|---|---|---|---|---|
| 0 | 1.0127 | 8.9 px outward | 6.8 | 3.4 |
| 5 | 1 | 0 | 0 | 0 |
| 10 | 0.9877 | 8.6 px inward | 6.6 | 3.3 |
| 20 | 0.9639 | 25.3 | 19.3 | 9.6 |
| 29 | 0.9434 | 39.6 | 30.2 | 15.1 |

*(derived; about 0.25% of the distance to the centre per sublayer: ~1.7 px at a side edge, ~48.5 px across all 30)*

**Corner warp** — RLS:48-58, 79-89
- `corner_i += dir(angle_i) * strength_i * (l-5) * 1.5 * 2.5` px, applied to the 2000x1200 image before lighting, on colour, gradient and decal stacks.
- So 3.75 px per sublayer at strength 1: 90 px at l=29, -18.75 px at l=0 *(derived)*.
- All four corners equal = a sideways lean (oblique view). Corners spread apart = stronger zoom. — RCDOC describes it as warping toward the green quad.

**Draw order** — far to near, white skipped: 29->5, then 5->0. — FIN:106-143. Shortcut symbols are pasted after sublayers 20, 10 and at the very end, using the projection of sublayers 20, 10 and 0, and only onto pixels already covered. — FIN:110-155

### Inferences
- Vanishing point is one third down the frame, so the viewer sits slightly above centre and more floor tops than ceiling undersides are seen.
- Rained's docs call the fixed plane the "fifth closest"; by code it is index 5, i.e. the sixth image.

### Gaps
- `ldEvilCangleLayer` (community option) adds 30 to depth, placing a second 30-layer stack behind the first. Default off (SU:41); not studied further.

---

## Q10. What do `fogImage`, `dptsL`, `fogDptsL` do? Does the render darken with depth?

### Takeaway
No fog is baked in. The "fog image" is a scratch depth buffer: a trick to recover the sublayer index per pixel.

### Cited Findings
- Far to near: stamp the sublayer silhouette white, then blend 5% black over the whole image. A pixel whose frontmost solid sublayer is `l` has been darkened `l+1` times. — FIN:76-95
- `fogDptsL` is the 30-entry list of those grey values, built the same way; list position = `l+1`, 1-based. — FIN:93-94, 102-104
- `dpImage`/`dptsL` is a coarser 4-step version (10% darkening at sublayers 12, 8, 4). It is looked up in the encoder but **never used in the output**. — FIN:85-89, 98-100; RC:52; RCC:61

### Inferences
- Values run ~242 (l=0) to ~48–54 (l=29) and are all distinct *(derived)*, so the lookup is exact. In a rewrite, just keep the integer index.

---

## Q11. What is the exact encoding of the final PNG?

### Takeaway
`R = facing/depth/lit`, `G = flags`, `B = effect strength or decal index`, white = sky. Losslessly decodable.

### Cited Findings
**Encode** (`l` = sublayer 0–29; `facing` 1 shaded, 2 neutral, 3 highlight) — RC:127-206; RCC:156-234
```
R = (facing-1)*30 + (l+1) + (lit ? 90 : 0)          # 1..180
G = effect            # 0 none, 1 = A, 2 = B, 3 = raw
  + 4  if "rainbow/grime" flag
  + 8  if decal colour used          (only when effect = 0)
  + 16 if dark
B = 255 - gradient        for effect 1 or 2   (0 = none, 255 = full)
  = marker's own R        for effect 3
  = 256 - decalIndex      for decals, decalIndex 1..255
  = 0                     otherwise
sky = (255,255,255)
```
**Decode** *(derived; round-trip tested on all 180 R values)*
```
if RGB == white: sky
lit    = R > 90 ; r = R - (lit ? 90 : 0) - 1
l      = r % 30 ; facing = floor(r/30) + 1
dark   = G & 16 ; decal = G & 8 ; rainbow = G & 4 ; effect = G & 3
decalColour = pixel(255 - B, row 0)
```
- **Row 0 holds the decal palette**: colour *i* (1-based, max 255) is stored at x = i-1. — FD:18-20; RC:188-194
- **Shortcut symbols** bypass encoding, fixed values with B = 0: (31,8,0) layer 1 solid; (51,10,0) layer 1 open, layer 2 solid; (41,9,0) layers 1–2 open, layer 3 solid. — FIN:114-152; RC:42. They stay distinct from decals because decals always have B >= 1 *(derived)*.
- An option clamps B to 254 to avoid a clash with full white. — RC:167-169
- **Rainbow/grime flag**: only on sublayers 0–3 *(derived from the <=0.2 threshold)*. Compare with 8 pixels: 2 px left/right/up/down and the 4 diagonals. Each neighbour on a different sublayer scores 1, slightly more if it is nearer; flagged when the score exceeds 5. The flag also spreads to the 4 adjacent pixels. — RC:60-71, 136-152, 223-245
- The first prop colour is special: it sets the rainbow flag instead of a decal colour. — RC:175-185

**How the result maps to a palette** — palette PNG, x = sublayer 0–29; rows 2/3/4 = sunlit highlight/neutral/shaded, rows 5/6/7 = same in shadow; (0,0) sky, (1,0) fog, (2,0) black, (13,0) shortcut symbol. — RPAL:68-91

### Inferences
- The flag needs about 6 of 8 differing neighbours, so it marks 1-px-wide wires and tips, not normal edges.
- Final colour = `palette[x = l, row = (lit ? 2 : 5) + (3 - facing)]`, then mix toward effect colour A/B by `B/255`. The palette part is read from Rained; the mixing happens in the game shader, which is outside this source.
- Depth fade, mood, time of day and colour are all palette choices. One render can be recoloured for free.

### Gaps
- Exact in-game use of "dark" and "rainbow" is in the game's shader, not in these repos.

---

## Q12. What does the seed control? Is a render deterministic?

### Takeaway
Yes, for a given level and camera. Each cell reseeds from its position, so editing one spot does not reshuffle the rest.

### Cited Findings
- `seed(cell) = base + x + y * levelWidth`. — SR:67-71
- Base: `tileSeed + layer` for tiles and materials (LR:164, 2127, 2509); the effect's own Seed option for effects (RE:95-96, 467-477); the prop's own seed for props (RP:68).
- The previous generator state is saved and restored around each cell. — LR:162, 178; RE:95, 463; RP:66, 79
- Generator: 32-bit shift register with feedback constant 0xA3000000 plus an integer hash; `random(n)` returns 1..n. — RND:31-68
- `random(random(n))` nesting is used everywhere to bias toward small values (e.g. slime length, goo blobs). — SE:147; RE:586

### Inferences
- Because the seed is a plain sum, cell (x+1) on layer 1 has the same seed as cell (x) on layer 2. A web version should hash (seed, x, y, layer, purpose) instead.
- Not everything is camera-independent: tile sort keys are drawn while scanning the camera window (LR:81-138), and displaced tiles seed from camera-relative coordinates (LR:903, 1085, 1092). Expect small differences where two cameras overlap.

---

## Q13. Why is it slow, and what suits a GPU?

### Takeaway
It is single-threaded CPU blitting of dozens of 2–3.5 MP images, plus per-pixel scripting. Everything after the effects stage is per-pixel independent and fits in fragment shaders.

### Cited Findings
- Drizzle exists mainly to "make renders faster". — Drizzle README.md
- The original encoder loops all 1.12 M output pixels in script, turning each colour into text to compare it. — RC:36, 82
- Light: per sublayer `2F + 7`-odd full-size copies/silhouettes of 2300x1500. — RL:53-74
- Corner warp: 90 full-image quad warps (120 with decals), done even when all offsets are zero. — RLS:39-58

### Inferences
Work estimates *(derived)*: light = 30 x ~8 x 3.45 MP = ~0.8 G pixel-ops at F=1, ~2.7 G at F=10. Slime at full strength = ~2,000 read+stamp iterations per cell that is solid on all layers (1,300 on sublayers 20–29, ~730 on 0–19), ~12 M for a full 100x60 window.

| Stage | Parallel? | Suggested home |
|---|---|---|
| Tile / material stamping | Yes per sublayer; order matters only within one | Instanced sprites into a layer atlas |
| Voxel props, decals, soft props | Yes | GPU quads; soft props in a shader |
| Erosion (slime, rust, melt) | **No** as written: reads its own output | Worker/WASM on a small buffer, or a ping-pong approximation |
| Plants, wires, roots | Path tracing serial per strand, strands independent | CPU path, GPU draw |
| Corner warp + perspective | Yes | One UV transform per sublayer; no intermediate image |
| Light | Yes (closed form in Q8) | Ray march, or 30 passes on a 1-bit/R8 mask |
| Flatten + encode | Yes | One shader: first non-empty of 30 samples |
| Palette, fog, animation | Yes | Every frame, at runtime |

- Storage: a voxel needs only ~4–5 bits (facing x effect x dark), so one byte per sublayer pixel is enough: 72 MB at 2000x1200x30, ~8 MB at 640x400x30, plus gradient only where used. Phones cannot take the original's ~720 MB.
- Keeping the sublayer atlas on the GPU allows moving the vanishing point every frame for live parallax. The original bakes this in and cannot.

### Gaps
- No measured timings were found in the repos.

---

## Minimal faithful recipe

1. **Grid.** 20 px cells, 3 geometry layers, 30 sublayers (layer n owns `10(n-1)` to `10n-1`). Render at least 15/10 cells beyond the frame horizontally/vertically (scale down for mobile).
2. **Two byte-maps per sublayer.** Marker (empty; shaded/neutral/highlight x none/A/B; dark bit) and gradient strength.
3. **Draw layer 3, then 2, then 1.** For each cell, seeded by hash(seed, x, y, layer), in shuffled order:
   - Tiles: stamp slice *i* on `repeatL[i]` consecutive sublayers. Allow 1 cell of bleed.
   - Materials: quarter-cell autotile, face on the first sublayer, body on the next 9, 5 px bleed.
   - Draw all art as three flat tones, light from the top-left: blue rim top-left, red rim bottom-right, green elsewhere. No anti-aliasing.
4. **Composite the face image last** onto the layer's first sublayer. Then carve cracks (erase, shrinking 1 px per sublayer over 9). Then poles: 4 px thick on sublayer +4.
5. **Props**: free quads at any sublayer. Height-map props per the Q7 formula.
6. **Effects, in user order**, strength 0–100 per cell:
   - Slime: ~130 tries per cell on sublayers 0/10/20, ~26 on buried ones; process far to near; smear the sampled marker down 4–9 px on the same or next deeper sublayer.
   - Plants on non-solid cells above solid ones, on a random sublayer; add gradient A/B and bleed 50% to neighbours.
   - Hanging roots, catenary wires.
   - Optional goo: fill sublayer 0 more than ~7–17 px from air.
7. **Light**: `lit` per Q8 with `dir = (sin a, -cos a)`, `F = 1..10` px per sublayer, 1-px dilation. Default angle 180; about 135 (shadows down-right) best matches top-left-lit art.
8. **Project**: for output pixel p and each l from 0 to 29, sample sublayer l at `c + (p-c)*(1 + 0.0025*(l-5))`, `c = (50%, 33%)` of the frame, nearest-neighbour. Take the first non-empty. Optional corner offsets: up to 3.75 px per sublayer.
9. **Encode**: `R = (facing-1)*30 + l + 1 + 90*lit`; `G = effect + 4*sheen + 8*decal + 16*dark`; `B = strength`; white = sky.
10. **Colour at runtime**: 30 x 6 palette lookup (lit/unlit x highlight/neutral/shaded, by depth), then mix in the effect colour by B. Depth haze lives in the palette: fade columns toward the fog colour as l rises.

If the scale changes, keep these ratios *(derived)*: total parallax at a side edge ~3.5% of frame width; 0.5 sublayers of depth per px of cell width; pole = 1/5 cell.

---

## What surprised me / commonly misunderstood

1. **The PNG has no colours.** Red is not "red"; it is depth + facing + lit. Colour, fog, water, rain and most movement belong to the game.
2. **Facing is painted, not computed.** There are no normals. Artists draw the three tones into tiles, always lit from the top-left. The light map only adds on/off sun. Turning the light angle never changes the rims, so mismatched angles look wrong (RLDOC says the same).
3. **Blue means highlight, red means shade.** Easy to get backwards.
4. **"Fog" in finalize is a depth buffer**, not fog. And the 4-step `dptsL` depth is dead code.
5. **Depth is tiny.** ~0.25% scale per sublayer, ~50 px in total at the frame edge. The solid look comes from 30 slices, not strong perspective.
6. **The zero plane is sublayer 5**, not 0. Sublayers 0–4 are magnified toward the viewer.
7. **Default vanishing point is a third of the way down** the screen, not the middle.
8. **Flatness = px of slide per sublayer.** It is not brightness or softness. All shadows are hard 1-bit edges.
9. **Light comes from the viewer's side** and travels into the screen; the light map is like a cut-out held in front of the lens.
10. **Interior detail is skipped, not hidden.** Buried sublayers in layers 1–2 get only 20% of the erosion, and only at cell borders.
11. **Distance to air is the secret of the organic materials** (trash, dirt, pipes): it sets density, size and how far the mass bulges forward.
12. **The "rainbow/grime" flag** targets 1-px-wide features on the nearest four sublayers, giving wires and tips a sheen.
13. **Apparent bug, kept for compatibility:** in the shared erosion loop, sublayers 0–9 take their solidity from geometry layer 3, not layer 1 (at sublayer 9 the loop counter is 21, which selects index 3). Together with the unset value on 21–29 (Q7), this looks unintended. — SE:12-13, 44-48. Do not copy it.
14. **Leftover sizes:** the edge test still clamps to x = 1339, from an older 1340-px frame. — RC:62; RCC:72
