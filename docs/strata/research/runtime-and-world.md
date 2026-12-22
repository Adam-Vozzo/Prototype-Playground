# Rain World at runtime: palettes, level shading, ambience and world structure

How to read these notes:

- "Devlog" means the archived TIGSource posts by the developers, JLJac (Joar Jakobsson) and jamesprimate (James Primate / James Therrien). It is the primary source for design intent, but posts from 2012 to 2016 may describe work in progress rather than the shipped game.
- SILICA and RegionKit are community code. SILICA describes itself as an experimental recreation of the level shader. RegionKit is a modders' dependency pack whose shaders embed a near-identical copy of the level colouring function. Where the two agree, confidence is high.
- "Measured" means I computed the number from files in the public repository linked.
- Formulas are restated in neutral pseudo-maths, not copied. The tool being built is original: use the ideas (packed depth, small palette, thresholded noise) with your own code, palettes, noise and tiles. Do not ship the game's palette PNGs, sounds or tiles.
- Hosts that could not be reached from this session: rainworldmodding.miraheze.org, rain-world-modding.fandom.com, unity.com, gamedeveloper.com. The 2022 GitHub archive of the modding wiki was used instead.

## A1. What is the palette format?

### Takeaway
A palette is a 32x16 PNG made of two stacked 32x8 halves: normal weather on top, pre-rain below. Each half holds one row of special colours, one rainbow row, then six 30-column depth ramps (sunlit up/neutral/down, shaded up/neutral/down).

### Cited findings

**Overall layout**
- All 126 palette files bundled with rained are 32x16. — [rained assets/palettes (126 files measured)](https://github.com/pkhead/rained/blob/main/assets/palettes)
- Top half is the normal cycle, bottom half is before rain. Within a half, the upper three rows are sun and the lower three are shade. The three rows in each group are surfaces facing up, neutral and down. Left to right is near to far, layers 1 to 30. — [Archived modding wiki: Custom Palettes](https://github.com/Rain-World-Modding/Rain-World-Modding.github.io/blob/main/pages/region-development/level-editor/Custom-Palettes,-Tiles-and-Props.md)
- rained reads the same rows: sun at y = 2, 3, 4 and shade at y = 5, 6, 7, for x = 0 to 29. — [rained Palette.cs:60-93](https://github.com/pkhead/rained/blob/main/src/Rained/LevelData/Palette.cs#L60-L93)
- The wiki's palette key marks the "sun and rain" block as never seen, because sunlight is gone by the time it rains. — [Archived modding wiki: Custom Palettes](https://github.com/Rain-World-Modding/Rain-World-Modding.github.io/blob/main/pages/region-development/level-editor/Custom-Palettes,-Tiles-and-Props.md)

**Row-by-row table for one 32x8 half (rows from the top; add 8 for the rain half)**

| Row | Columns | Meaning |
|---|---|---|
| 0 | 0 | Sky colour |
| 0 | 1 | Fog colour (also used to tint decals by depth) |
| 0 | 2 | "Black", the creature/silhouette colour |
| 0 | 3 | Item colour |
| 0 | 4, 5 | Deep water: near, far |
| 0 | 6, 7 | Water surface: near, far |
| 0 | 8 | Water surface highlight |
| 0 | 9 | Fog amount, stored as a grey value |
| 0 | 10, 11, 12 | Shortcut (pipe) colours 1 to 3 |
| 0 | 13 | Shortcut symbol colour |
| 0 | 30 | Darkness value |
| 0 | 31 | Rain flag |
| 1 | 0 to 31 | Rainbow strip, used by grime and the rainbow object |
| 2, 3, 4 | 0 to 29 | Sunlit: up, neutral, down, by depth |
| 5, 6, 7 | 0 to 29 | Shaded: up, neutral, down, by depth |
| 2 to 5 | 30, 31 | Effect colours, written in at runtime |

- Row 0 and row 1 meanings. — [SILICA LevelCommon.cginc:236-255](https://github.com/EtiTheSpirit/SILICA/blob/main/LevelCommon.cginc#L236-L255)
- Sky, fog, black and shortcut symbol positions confirmed independently. — [rained Palette.cs:60-93](https://github.com/pkhead/rained/blob/main/src/Rained/LevelData/Palette.cs#L60-L93)
- Rainbow strip is for the rainbow object or grime. — [Archived modding wiki: Custom Palettes](https://github.com/Rain-World-Modding/Rain-World-Modding.github.io/blob/main/pages/region-development/level-editor/Custom-Palettes,-Tiles-and-Props.md)

**Fog amount**
- Fog strength is 1 minus the red value of pixel (9,0). If that pixel is pure blue with zero red and green, strength is 1 plus the blue value, so fog can exceed 100%. — [SILICA LevelFragment.cginc:274-300](https://github.com/EtiTheSpirit/SILICA/blob/main/LevelFragment.cginc#L274-L300)
- A CPU-side copy of the level colour lookup uses the same `1 - red` rule. — [SBCameraScroll RoomCameraMod.cs:1222-1244](https://github.com/SchuhBaum/SBCameraScroll/blob/v1.11/SourceCode/RoomCameraMod.cs#L1222-L1244)

**Effect colours**
- Each effect colour is a 2x2 block: column 30 is lit, column 31 is shaded, and the two rows are near and far. The shader blends near to far by depth/30, then blends lit to shaded by the shadow value. — [RegionKit ReflectiveWater.shader:91-280](https://github.com/Rain-World-Modding/RegionKit/blob/main/RKShaders/Assets/Shaders/ReflectiveWater.shader#L91-L280)
- The effect colour sheet shipped with SILICA is 44x4 px, that is 22 colours at 2 px wide. — [SILICA LevelCommon.cginc:307-373](https://github.com/EtiTheSpirit/SILICA/blob/main/LevelCommon.cginc#L307-L373)
- A room picks two of them, effect colour A and B, and the editor paints plants, signs and so on with one or the other. — [Archived wiki: Room Settings](https://github.com/Rain-World-Modding/Rain-World-Modding.github.io/blob/main/pages/dev-tools/Room-Settings.md)
- Source conflict on row order: RegionKit's shader copy puts colour index 1 at rows 2-3 and index 2 at rows 4-5, while SILICA and RegionKit's C# reader put A at rows 4-5 and B at rows 2-3. — [RegionKit ReflectiveWater.shader:91-280](https://github.com/Rain-World-Modding/RegionKit/blob/main/RKShaders/Assets/Shaders/ReflectiveWater.shader#L91-L280), {sceff}, {peff}

**Blending**
- Final palette is a two-way mix: clear to rain by a rain-darkness value, and palette A to fade palette B by a fade value. — [SILICA LevelCommon.cginc:260-302](https://github.com/EtiTheSpirit/SILICA/blob/main/LevelCommon.cginc#L260-L302)
- The fade amount is stored per camera screen, so a room can shift colour as you cross it. — [Archived wiki: Room Settings](https://github.com/Rain-World-Modding/Rain-World-Modding.github.io/blob/main/pages/dev-tools/Room-Settings.md)
- The developer blended palettes on the CPU into the small texture rather than in the shader. All shaders pick up the fade for free, and a new fade can start in the middle of another. — [Devlog p.042](https://github.com/candlesign/Rain-World-Devlog/blob/main/Pages/042.html)
- He warned that straight RGB lerps between unrelated hues look desaturated and dull, and wanted them kept to a minimum. — [Devlog p.042](https://github.com/candlesign/Rain-World-Devlog/blob/main/Pages/042.html)
- He later described palette state as a 2D coordinate: palette A to B on one axis, normal to rain on the other. — [Devlog p.061](https://github.com/candlesign/Rain-World-Devlog/blob/main/Pages/061.html)
- One camera mod eases the blend by 1% of the remaining distance per tick during room traversal. — [SBCameraScroll RoomCameraMod.cs:274-281](https://github.com/SchuhBaum/SBCameraScroll/blob/v1.11/SourceCode/RoomCameraMod.cs#L274-L281)
- RegionKit extends this to more than two fade palettes. 38 of the 330 mod settings files I parsed use an extra one. — [The Mast mod: room settings, measured](https://github.com/snoodledev/themast/tree/main/themast/world), {cg}

**What good palettes look like (measured from palette 0)**
- The near ramp is flat for the first 4 depth columns, changes at each layer boundary, and converges on the fog colour from about column 16 (sun, up) to column 23 (neutral). Only a handful of distinct colours appear per row. — [rained assets/palettes (126 files measured)](https://github.com/pkhead/rained/blob/main/assets/palettes)
- The rain half is not a uniform darkening. Sun-up rows keep a light far end, while shade rows collapse to near-black (#0c080e to #1a171e). — [rained assets/palettes (126 files measured)](https://github.com/pkhead/rained/blob/main/assets/palettes)
- The original design reason for so few flat colours: visual harmony, colour should carry level information first, and flat patches hide the joints between hundreds of collaged pieces. — [Devlog p.002](https://github.com/candlesign/Rain-World-Devlog/blob/main/Pages/002.html)
- Underground palettes invert the depth ramp: near is lighter and far is darker. — [Devlog p.005](https://github.com/candlesign/Rain-World-Devlog/blob/main/Pages/005.html)
- The "monochrome" plan was later dropped for more vibrant colours, but backgrounds stay close to monochrome so coloured creatures stand out. — [Devlog p.007](https://github.com/candlesign/Rain-World-Devlog/blob/main/Pages/007.html), {d055}

### Inferences
- For an original tool, a simpler data model works: two "times" (calm, storm) x two light states x three facings x N depth steps, plus about 8 named colours. Generate the ramps from 5 or 6 user-facing swatches (near dark, near lit, far, sky, water, accent), so nobody edits a 32x16 grid by hand.
- Interpolate in a perceptual space such as OKLab, then quantise to 5 to 8 steps per ramp. This avoids the muddy RGB lerps the developer complained about.
- The effect colour sheet's upper two rows are probably the clear variant and the lower two the rain variant, judging by the darker values.

### Gaps
- The exact use of the darkness (30,0) and rain-flag (31,0) pixels at runtime was not found. Names come from SILICA only.
- The live wiki's Palettes page could not be opened.

## A2. How does the level shader decode a level image?

### Takeaway
A level screen is a flat 1400x800 PNG whose red channel packs depth, facing and sunlight into one number. The shader unpacks it and looks up a palette colour. It then adds cloud shadow, creature shadow, grime, decals, effect colour and fog, in that order.

### Cited findings

**Red channel**
- Encoding: `red = depth (0-29) + 1 + 30 x facing (0 down, 1 neutral, 2 up) + 90 if sunlit`. So 1-90 is shaded and above 90 is sunlit. — [EtiTheSpirit color key gist](https://gist.github.com/EtiTheSpirit/97dfdc63f667e19acb6314dc8c1e2d18), {sf}, {rw}
- Decode: if red > 90, subtract 90 and mark as sunlit. Facing is floor((red-1)/30) clamped to 0-2. Depth is (red-1) mod 30. — [EtiTheSpirit color key gist](https://gist.github.com/EtiTheSpirit/97dfdc63f667e19acb6314dc8c1e2d18), {sf}
- Pure white (255,255,255) means open sky and draws the sky colour. — [SILICA LevelFragment.cginc:36-110](https://github.com/EtiTheSpirit/SILICA/blob/main/LevelFragment.cginc#L36-L110)
- Palette lookup: column = depth, row = 4 - facing if sunlit, or 7 - facing if shaded (rows counted from the top of the half). — [SILICA LevelFragment.cginc:36-110](https://github.com/EtiTheSpirit/SILICA/blob/main/LevelFragment.cginc#L36-L110), {palcs}
- Validated: I wrote a decoder from this description and rendered a real level with two palettes. The output was a correct, readable scene in both clear and rain halves. — [The Mast mod: 60 rendered screens, measured](https://github.com/snoodledev/themast/tree/main/themast/world/tm-rooms)
- Across 60 rendered screens the pixel mix was: neutral 55%, down 32%, up 13%. Sunlit pixels had a median share of 44%, and sky a median of 52% (this is an open, high-altitude region). — [The Mast mod: 60 rendered screens, measured](https://github.com/snoodledev/themast/tree/main/themast/world/tm-rooms)
- Depth is not evenly used. 37% of pixels sit at depth 0, with spikes of about 8% at depths 10 and 20, the front faces of the three 10-deep geometry layers. — [The Mast mod: 60 rendered screens, measured](https://github.com/snoodledev/themast/tree/main/themast/world/tm-rooms)

**Green channel (flags, additive)**
- 16: platform colouring. Uses the darkest depth column and halves fog for depths below 10. — [EtiTheSpirit color key gist](https://gist.github.com/EtiTheSpirit/97dfdc63f667e19acb6314dc8c1e2d18), {sffog}
- 8: decal colour. — [EtiTheSpirit color key gist](https://gist.github.com/EtiTheSpirit/97dfdc63f667e19acb6314dc8c1e2d18)
- 4 and up (after the above are removed): grime allowed here. — [EtiTheSpirit color key gist](https://gist.github.com/EtiTheSpirit/97dfdc63f667e19acb6314dc8c1e2d18), {sfgrime}
- 1, 2, 3: blend towards effect colour A, B, or C. C is white and only shows in batfly swarm rooms. — [EtiTheSpirit color key gist](https://gist.github.com/EtiTheSpirit/97dfdc63f667e19acb6314dc8c1e2d18)
- In the 60 measured screens, 91% of pixels had green 0, 8.3% had the grime flag, about 0.7% used effect colours and 0.14% decals. Accent colour is used very sparingly. — [The Mast mod: 60 rendered screens, measured](https://github.com/snoodledev/themast/tree/main/themast/world/tm-rooms)

**Blue channel**
- Blend strength for effect colours, or the decal colour index when the decal flag is set. — [EtiTheSpirit color key gist](https://gist.github.com/EtiTheSpirit/97dfdc63f667e19acb6314dc8c1e2d18)
- Decal colours live in the top pixel row of the level image, up to 256 entries, indexed by 255 minus blue. — [EtiTheSpirit color key gist](https://gist.github.com/EtiTheSpirit/97dfdc63f667e19acb6314dc8c1e2d18), {sfdecal}

**Order of operations**
1. Optional wet-terrain offset applied to the sample position. — [SILICA LevelCommon.cginc:430-444](https://github.com/EtiTheSpirit/SILICA/blob/main/LevelCommon.cginc#L430-L444)
2. Unpack, then compute sunlight with moving cloud shadow. — [SILICA LevelFragment.cginc:91-105](https://github.com/EtiTheSpirit/SILICA/blob/main/LevelFragment.cginc#L91-L105)
3. Creature shadow test. — [SILICA LevelFragment.cginc:112-134](https://github.com/EtiTheSpirit/SILICA/blob/main/LevelFragment.cginc#L112-L134)
4. Palette lookup, mixing sun and shade rows by shadow. — [RegionKit ReflectiveWater.shader:91-280](https://github.com/Rain-World-Modding/RegionKit/blob/main/RKShaders/Assets/Shaders/ReflectiveWater.shader#L91-L280)
5. Grime, then decal or effect colour. — [SILICA LevelFragment.cginc:166-182](https://github.com/EtiTheSpirit/SILICA/blob/main/LevelFragment.cginc#L166-L182), {sfdecal}
6. Fog by depth. — [SILICA LevelFragment.cginc:274-300](https://github.com/EtiTheSpirit/SILICA/blob/main/LevelFragment.cginc#L274-L300)
7. Colour grading: darkness multiply, contrast around 0.5, saturation, hue rotation, brightness add. — [SILICA LevelFragment.cginc:324-331](https://github.com/EtiTheSpirit/SILICA/blob/main/LevelFragment.cginc#L324-L331)

**Moving cloud shadow**
- Only sunlit pixels are affected. A scrolling noise texture is sampled at half the screen UV scale, offset by -0.003 per depth step so farther surfaces shift slightly. — [SILICA LevelFragment.cginc:91-105](https://github.com/EtiTheSpirit/SILICA/blob/main/LevelFragment.cginc#L91-L105)
- The noise value plus time minus screen height feeds a sine. The result is multiplied by 6 and clamped, minus 4 x a global light value. The high gain gives hard-edged bands instead of soft gradients. — [SILICA LevelFragment.cginc:91-105](https://github.com/EtiTheSpirit/SILICA/blob/main/LevelFragment.cginc#L91-L105)
- Scroll direction is (0.1, 0.2) x cloud speed x time. — [SILICA LevelFragment.cginc:91-105](https://github.com/EtiTheSpirit/SILICA/blob/main/LevelFragment.cginc#L91-L105)
- SILICA's editor preview uses time = 0.2 x seconds. At that rate and cloud speed 1, the noise moves 2% of its UV range per second horizontally and 4% vertically, and the banding phase repeats every 50 s. — [SILICA LevelCommon.cginc:91-97](https://github.com/EtiTheSpirit/SILICA/blob/main/LevelCommon.cginc#L91-L97)
- The noise texture bundled with SILICA is only 64x64. — [SILICA LevelFragment.cginc:91-105](https://github.com/EtiTheSpirit/SILICA/blob/main/LevelFragment.cginc#L91-L105)
- Cloud shadows began as a static scrolling image and were changed to evolve as they move. — [Devlog p.042](https://github.com/candlesign/Rain-World-Devlog/blob/main/Pages/042.html)

**Creature shadows on the scenery**
- For a sunlit pixel at depth 5 or more, the shader steps back along the light direction by (depth - 5) pixels, with a slight perspective scale of 1 + (depth-5)/460 about the point (0.5, 0.3). If a sprite was drawn there, the pixel becomes shaded. — [SILICA LevelFragment.cginc:112-134](https://github.com/EtiTheSpirit/SILICA/blob/main/LevelFragment.cginc#L112-L134), {rw}
- The developer stresses this is a single lookup, not raymarching. — [Devlog p.028](https://github.com/candlesign/Rain-World-Devlog/blob/main/Pages/028.html)

**Fog**
- Mix towards the fog colour by depth x fog amount / 30. — [SILICA LevelFragment.cginc:274-300](https://github.com/EtiTheSpirit/SILICA/blob/main/LevelFragment.cginc#L274-L300)

**Wet terrain distortion**
- A noise lookup drives a sine that is thresholded very hard, leaving thin moving bands. Inside a band the sample shifts by 0.001 of the image height, which is about one pixel at 800 px. — [SILICA LevelCommon.cginc:430-444](https://github.com/EtiTheSpirit/SILICA/blob/main/LevelCommon.cginc#L430-L444)
- It is off below the water line, because moving geometry opened gaps along the water edge. — [SILICA LevelCommon.cginc:430-444](https://github.com/EtiTheSpirit/SILICA/blob/main/LevelCommon.cginc#L430-L444), {d042}
- The developer called an early version "maybe more distracting than cool" and planned to dial it down. — [Devlog p.029](https://github.com/candlesign/Rain-World-Devlog/blob/main/Pages/029.html)

**Grime**
- A sine of (time + 4 x noise + depth/12) picks a colour from the rainbow strip and mixes it in at no more than 20% x the grime setting. — [SILICA LevelFragment.cginc:166-182](https://github.com/EtiTheSpirit/SILICA/blob/main/LevelFragment.cginc#L166-L182), {rw}
- Real rooms use low values. The most common grime settings were 0.11 and 0.07, so the mix is around 1% to 2%. — [The Mast mod: room settings, measured](https://github.com/snoodledev/themast/tree/main/themast/world)

**Decals**
- Decal colours are tinted towards fog by depth/60, lightened on up-facing pixels, then mixed as part translucent overlay and part multiply. Near surfaces and shaded surfaces lean on the multiply side. The result looks worn in rather than pasted on. — [SILICA LevelFragment.cginc:184-248](https://github.com/EtiTheSpirit/SILICA/blob/main/LevelFragment.cginc#L184-L248)

**Bloom**
- Bloom only adds light and never darkens. It checks diagonal neighbours, which the developer found nicer than straight ones. — [Devlog p.055](https://github.com/candlesign/Rain-World-Devlog/blob/main/Pages/055.html)
- He considered checking the level texture for sunlit pixels so that only sunlight blooms. A modder's bloom shader does that test (red above 90 and below 255). — [Devlog p.053](https://github.com/candlesign/Rain-World-Devlog/blob/main/Pages/053.html), {tpb}
- Blur is "used sparsely" so the picture does not leave pixel-art territory. — [Devlog p.005](https://github.com/candlesign/Rain-World-Devlog/blob/main/Pages/005.html)

### Inferences
- Every "alive" effect keeps hard edges: thresholded sines, one-pixel shifts, two-step alpha. This is why motion does not break the pixel-art look. Copy that rule.
- For WebGL on mobile, one RGBA texture per screen, one small palette texture and one 64x64 noise texture are enough for the whole effect list above. Sampling must be NEAREST for level and palette, and at pixel centres. The developer lost days to edge sampling differing between editor and build ({d030} describes it; sample at (x + 0.5)/width).
- In WebGL2 the packed values can be stored as an unsigned integer texture (RGBA8UI) to avoid rounding errors, and to keep the browser from applying colour management.
- An original encoding need not match this one. A cleaner option is R = depth, G = facing plus sun bit plus flags, B = accent strength, A = material or motion ID. A motion ID is something the original lacks, and would let plants and cables sway.

### Gaps
- The true runtime rate of the game's time uniform (`_RAIN`) was not found. 0.2 per second is SILICA's preview value.
- The meaning and range of the global light value beyond "raises sunlight, washes out cloud shadow" is not documented in what I could read.

## A3. How do creatures, water and lights combine with level depth?

### Takeaway
Everything dynamic is slotted into the depth stack at about depth 5 to 6 of 30. The front 5 slices always cover sprites and the rest sits behind them. Water, lights, dust and waterfalls each compare their own depth to the level's red channel per pixel.

### Cited findings

**Sprites**
- A level is 30 slices. The first 5 are in front of game sprites and 25 are behind. — [Devlog p.023](https://github.com/candlesign/Rain-World-Devlog/blob/main/Pages/023.html)
- The level shader makes its own pixel transparent where depth is 5 or more and a sprite was drawn there. Sprites are drawn first onto black, and pure black (0,0,0) counts as "nothing here". — [SILICA LevelFragment.cginc:302-321](https://github.com/EtiTheSpirit/SILICA/blob/main/LevelFragment.cginc#L302-L321)
- Because of that test, sprite colours are clamped to at least 1/255. — [RegionKit ColoredSprite2Depth.shader:98-134](https://github.com/Rain-World-Modding/RegionKit/blob/main/RKShaders/Assets/Shaders/ColoredSprite2Depth.shader#L98-L134)
- Depth-aware decoration sprites compare their own depth to the terrain depth, treat creature pixels as depth 6 of 30, then use the palette ramp and fog for their own colour. — [RegionKit ColoredSprite2Depth.shader:98-134](https://github.com/Rain-World-Modding/RegionKit/blob/main/RKShaders/Assets/Shaders/ColoredSprite2Depth.shader#L98-L134)
- Slices are skewed very slightly by distance from slice 5, with zero skew on slice 5 itself so gameplay lines up with collision. The effect is deliberately subtle. — [Devlog p.009](https://github.com/candlesign/Rain-World-Devlog/blob/main/Pages/009.html)

**Camera**
- Screens are fixed. Real-time parallax with 30 separate layers was prototyped and dropped for performance. — [Devlog p.028](https://github.com/candlesign/Rain-World-Devlog/blob/main/Pages/028.html)
- A modern mod adds it back with parallax occlusion mapping from the depth channel. — [TrueParallax README](https://github.com/TheLazyCowboy1/TrueParallax)
- Level textures are 1400x800, larger than the usual 1366x768 view, which leaves a margin for screen shake. — [SBCameraScroll RoomCameraMod.cs:115](https://github.com/SchuhBaum/SBCameraScroll/blob/v1.11/SourceCode/RoomCameraMod.cs#L115)

**Water**
- The surface is a strip that spans depth: its vertical UV is treated as depth and hidden where level geometry is nearer. Creature pixels are treated as depth 6. — [RegionKit ReflectiveWater.shader:305-396](https://github.com/Rain-World-Modding/RegionKit/blob/main/RKShaders/Assets/Shaders/ReflectiveWater.shader#L305-L396)
- Reflections in the RegionKit variant come from a short march through the depth channel: up to 64 steps of 2 units. This is a mod feature. — [RegionKit ReflectiveWater.shader:305-396](https://github.com/Rain-World-Modding/RegionKit/blob/main/RKShaders/Assets/Shaders/ReflectiveWater.shader#L305-L396)
- Water colour is a gradient between two palette colours, near and far. — [Devlog p.041](https://github.com/candlesign/Rain-World-Devlog/blob/main/Pages/041.html), {sc}
- Waterfall shading is quantised to 10 brightness steps, 80% depth and 20% animated sine, with a noise-driven vertical wobble of 1.3% of screen height. — [RegionKit WaterFallDepth.shader](https://github.com/Rain-World-Modding/RegionKit/blob/main/RKShaders/Assets/Shaders/WaterFallDepth.shader)
- Moving glimmer on walls just above water is a separate sprite on top of everything, extending a few hundred pixels up, so it can be switched off on slow devices. — [Devlog p.044](https://github.com/candlesign/Rain-World-Devlog/blob/main/Pages/044.html)

**Lights**
- Each light is one sprite with a shader. It reuses the existing screen grab and needs no extra render target. It fakes shadows from creatures. — [Devlog p.053](https://github.com/candlesign/Rain-World-Devlog/blob/main/Pages/053.html)
- The developer's falloff was about (1 - r)^0.3, which he found too steep. He also added a highlight on corners that face the light. — [Devlog p.053](https://github.com/candlesign/Rain-World-Devlog/blob/main/Pages/053.html)
- He accepts shadows that are physically wrong: "mood and playability trumps optical correctness". — [Devlog p.053](https://github.com/candlesign/Rain-World-Devlog/blob/main/Pages/053.html)
- A sky-only light draws only where the level pixel is sky, with linear falloff, and can be modulated by scrolling cloud noise. — [RegionKit BGFlatLight.shader:60-79](https://github.com/Rain-World-Modding/RegionKit/blob/main/RKShaders/Assets/Shaders/BGFlatLight.shader#L60-L79)
- The light map is painted as a black and white image and cast through the slices at bake time, as if objects behind the camera threw the shadow. Interiors are mostly shadow with a few openings; exteriors mostly light with a few shapes. — [rained docs light.md](https://github.com/pkhead/rained/blob/main/docs/en/light.md)

**Dust**
- Dust is one quad with a noise shader. It is masked to a slab about 6 depth slices thick, so it passes behind and in front of the right scenery. — [RegionKit RKFloatingDust.shader](https://github.com/Rain-World-Modding/RegionKit/blob/main/RKShaders/Assets/Shaders/RKFloatingDust.shader)

### Inferences
- The single best trick to reproduce is "play plane at slice 5". Even with no player, put birds, insects, drips and swinging cables at slice 5 to 6, so foreground scenery crosses in front of them.
- With only a depth texture you can add gentle parallax: shift the sample by (depth - 5) x tilt, keeping slice 5 still. Clamp total shift to 6 to 10 px at the farthest slice to avoid stretched edges.

### Gaps
- The game's own LightSource, LightBeam and LightFixture shaders were not found in readable form. Only developer comments and mod variants were.

## B1. Which room effects, placed objects and moving details exist?

### Takeaway
A room's mood is a small settings file, separate from the baked art: a palette, two accent colours, a few sliders (clouds, grime, drips, waves, rain, rumble), a short list of effects at low strength, and hand-placed lights, decals and sounds.

### Cited findings

**Core sliders**
- Danger type at the end of a cycle: Rain, Flood, Flood and Rain, None, or Thunder. — [Archived wiki: Room Settings](https://github.com/Rain-World-Modding/Rain-World-Modding.github.io/blob/main/pages/dev-tools/Room-Settings.md)
- Rain intensity, rumble intensity, ceiling drips, waves (speed, length, amplitude), clouds, grime, water light. — [Archived wiki: Room Settings](https://github.com/Rain-World-Modding/Rain-World-Modding.github.io/blob/main/pages/dev-tools/Room-Settings.md)
- Clouds are forced to 100% when a room has no sun. — [Archived wiki: Room Settings](https://github.com/Rain-World-Modding/Rain-World-Modding.github.io/blob/main/pages/dev-tools/Room-Settings.md)
- Drips normally show only for a few moments at the start of a cycle, unless wet terrain is on. — [Archived wiki: Room Settings](https://github.com/Rain-World-Modding/Rain-World-Modding.github.io/blob/main/pages/dev-tools/Room-Settings.md)

**Effects described on the archived wiki**

| Group | Effect | What it looks like |
|---|---|---|
| Air | SkyDandelions | Floating puffs drifting through the air |
| Air | Fog | White cloudy layer over the first geometry layer |
| Air | CorruptionSpores | Black specks (needs zero gravity) |
| Air | GreenSparks | Green sparkles of the Underhang and the Leg |
| Light | SkyBloom | Fuzzier, brighter sky light |
| Light | Bloom | Same idea, for lights |
| Light | LightBurn | Baked sunlight becomes overwhelming |
| Light | SunBlock | Whole room treated as shaded, which lets projections show |
| Storm | Lightning | Flashes that make terrain glow, with sound |
| Storm | BkgOnlyLightning | Only the background flashes |
| Storm | ExtraLoudThunder | Heavier thunder sounds |
| Storm | ElectricDeath | Sparks and zaps when the timer ends |
| Machine | SuperStructureProjector, ProjectedScanLines | Glowing lines, circles and slowly scrolling projected bars |
| Machine | ZeroG, BrokenZeroG | Low gravity, or gravity that cuts in and out along with lights |
| Machine | SSSwarmers | Neuron flies through the room |
| View | AboveCloudsView | Sea of clouds and distant buildings, tied to the room's map height |
| View | RoofTopView | City skyline, with dust kicked up by movement |
| View | VoidSea, VoidMelt | Fluid screen distortion of the end-game areas |
| Fauna | Flies, FireFlies, TinyDragonFly, RockFlea, RedSwarmer, Beetle, WaterGlowWorm, Wasp, Moth | Tiny cosmetic creatures. FireFlies grow in number as the cycle goes on |

- Table source. — [Archived wiki: Room Settings](https://github.com/Rain-World-Modding/Rain-World-Modding.github.io/blob/main/pages/dev-tools/Room-Settings.md)
- SkyBloom, SkyAndLightBloom, Lightning, LightBurn, Fog, Bloom and VoidMelt are mutually exclusive in that priority order. — [Archived wiki: Room Settings](https://github.com/Rain-World-Modding/Rain-World-Modding.github.io/blob/main/pages/dev-tools/Room-Settings.md)
- LightRain, HeavyRain, HeavyRainFlux, BulletRain and BulletRainFlux also exist. — [RegionKit RoomRainWithoutDeathRain.cs:114-150](https://github.com/Rain-World-Modding/RegionKit/blob/main/src/Modules/Effects/RoomRainWithoutDeathRain.cs#L114-L150)
- Darkness, Contrast, Brightness, Desaturation, Hue, HeatWave, Coldness, FairyParticles, DayNight and WaterFlux also appear in real room files. — [The Mast mod: room settings, measured](https://github.com/snoodledev/themast/tree/main/themast/world)

**How strongly effects are used (330 settings files from two region mods, so not the base game)**

| Effect | Rooms | Median strength (0-1) |
|---|---|---|
| Fog | 155 | 0.30 |
| Flies | 110 | 0.04 |
| RockFlea | 63 | 0.11 |
| SkyDandelions | 58 | 0.05 |
| LightBurn | 42 | 0.14 |
| TinyDragonFly | 42 | 0.08 |
| SkyAndLightBloom | 41 | 0.13 |
| LightRain | 25 | 0.14 |
| Darkness | 21 | 0.23 |
| FairyParticles | 21 | 0.09 |

- Table source. — [The Mast mod: room settings, measured](https://github.com/snoodledev/themast/tree/main/themast/world), {cg}
- Most placed objects in the same files: LightSource 596, WallSteamer 344, CustomDecal 339, SnowSource 300, DandelionPatch 169, InsectGroup 108. — [The Mast mod: room settings, measured](https://github.com/snoodledev/themast/tree/main/themast/world), {cg}

**Placed objects worth knowing**
- LightSource: radius and strength handles; colour comes from its location by default. — [Archived wiki: Objects](https://github.com/Rain-World-Modding/Rain-World-Modding.github.io/blob/main/pages/dev-tools/Objects.md)
- LightFixture: light with a flicker style, such as fire or a red warning lamp. — [Archived wiki: Objects](https://github.com/Rain-World-Modding/Rain-World-Modding.github.io/blob/main/pages/dev-tools/Objects.md)
- Spotlight and CustomDecal: four-corner quads that can be stretched. — [Archived wiki: Objects](https://github.com/Rain-World-Modding/Rain-World-Modding.github.io/blob/main/pages/dev-tools/Objects.md)
- LightBeam: four-corner quad with per-layer depth and brightness, and a slider from palette colour to white. — [Archived wiki: Objects](https://github.com/Rain-World-Modding/Rain-World-Modding.github.io/blob/main/pages/dev-tools/Objects.md)
- Rainbow: appears by chance at the start of a cycle. — [Archived wiki: Objects](https://github.com/Rain-World-Modding/Rain-World-Modding.github.io/blob/main/pages/dev-tools/Objects.md)
- SuperStructureFuses: blinking lights and flicking dots. DeepProcessing: blue sparkle in far layers. — [Archived wiki: Objects](https://github.com/Rain-World-Modding/Rain-World-Modding.github.io/blob/main/pages/dev-tools/Objects.md)
- ZapCoil: electric arc and sizzle, placed over matching art. — [Archived wiki: Objects](https://github.com/Rain-World-Modding/Rain-World-Modding.github.io/blob/main/pages/dev-tools/Objects.md)
- InsectGroup: insects confined to a circle, with density. — [Archived wiki: Objects](https://github.com/Rain-World-Modding/Rain-World-Modding.github.io/blob/main/pages/dev-tools/Objects.md)
- CoralStem and WallMycelia: soft tendrils. — [Archived wiki: Objects](https://github.com/Rain-World-Modding/Rain-World-Modding.github.io/blob/main/pages/dev-tools/Objects.md)
- Filter: spawns objects only on some difficulties. SuperjumpInstructions: tutorial text area. — [Archived wiki: Objects](https://github.com/Rain-World-Modding/Rain-World-Modding.github.io/blob/main/pages/dev-tools/Objects.md)
- ScavengerOutpost: toll gate with hanging pearls and a skull totem, randomised by seed. — [Archived wiki: Objects](https://github.com/Rain-World-Modding/Rain-World-Modding.github.io/blob/main/pages/dev-tools/Objects.md)

**Motion values taken from mod code (useful starting points)**
- Dust: vertical sine bob of up to 10 px from each of two sines, scaled by (1 - depth) so far dust moves less. — [RegionKit Dust.cs:31-75](https://github.com/Rain-World-Modding/RegionKit/blob/main/src/Modules/FloatingDebrisNew/Dust.cs#L31-L75)
- Butterfly: sits 20 to 90 ticks, flies 30 to 110 ticks, wanders by random steering, then lands on a wall. — [RegionKit Butterfly.cs:49-211](https://github.com/Rain-World-Modding/RegionKit/blob/main/src/Modules/Insects/Butterfly.cs#L49-L211)
- Fan light: idles at 90% to 100% brightness. At random intervals of 0 to 700 ticks it has a flicker burst of 1 to 15 ticks. — [RegionKit FanLightObject.cs:94-122](https://github.com/Rain-World-Modding/RegionKit/blob/main/src/Modules/Objects/FanLightObject.cs#L94-L122)
- Ambient fog: two noise layers scrolling in opposite horizontal directions, combined and cut into just two alpha levels, 0.2 and 0.6. Its strength varies with height, relative to the water line. — [SILICA FogShaderEditor.cginc](https://github.com/EtiTheSpirit/SILICA/blob/main/FogShaderEditor.cginc)
- Underwater warble: horizontal shift of about 0.2% of screen width, rounded to whole pixels. — [RegionKit WaterWarble.shader](https://github.com/Rain-World-Modding/RegionKit/blob/main/RKShaders/Assets/Shaders/WaterWarble.shader)

**Backgrounds**
- Distant scenery elements each have a position and a depth. Screen position is world position divided by depth, which gives parallax between rooms. — [RegionKit BackgroundElementData.cs:774-1329](https://github.com/Rain-World-Modding/RegionKit/blob/main/src/Modules/BackgroundBuilder/BackgroundElementData.cs#L774)
- Distant buildings also have an extra "atmospheric depth" value for haze. — [RegionKit BackgroundElementData.cs:774-1329](https://github.com/Rain-World-Modding/RegionKit/blob/main/src/Modules/BackgroundBuilder/BackgroundElementData.cs#L774)

**What does not move**
- Plants and wires baked into the level are static. The developer worried about this when adding rain ("adamantium ferns") and made heavy rain dense enough to hide it. — [Devlog p.060](https://github.com/candlesign/Rain-World-Devlog/blob/main/Pages/060.html)
- Cables and chains follow a true hanging-rope curve even though they are static. — [Devlog p.005](https://github.com/candlesign/Rain-World-Devlog/blob/main/Pages/005.html)

### Inferences
- The strengths above are very low. Subtlety is the house style: several effects at 5% to 15% beat one at 80%.
- Since baked foliage never moves in the original, swaying plants and cables is an easy way for a new tool to look more alive than its inspiration.
- Likely looks, from names and shader uniforms only: Darkness multiplies the picture down, Contrast, Desaturation and Hue map to the colour-grading step, and HeatWave is a rising distortion.

### Gaps
- SurfaceSwimmers was not described in any source I could open. TerrainHandles is known only from a RegionKit tooltip: two or more handles add curved (Bezier) terrain to a room, with a separate height for the background terrain. — [RegionKit Iggy/_Module.cs:126-162](https://github.com/Rain-World-Modding/RegionKit/blob/main/src/Modules/Iggy/_Module.cs#L126-L162)
- "Ant" and "SporePlant" are marked as unfinished on the wiki page.
- Exact flicker styles of LightFixture were not found.

## B2. How do ambient sound and music work?

### Takeaway
Three audio layers stack: room ambience loops, weather, and music. "Threat" music is a set of synced stems that fade in by danger level, starting with percussion and ending with melody.

### Cited findings

**Ambient sound**
- Three placement types: omnidirectional (same everywhere), directional (fixed pan), and spot (full volume inside a radius with a fade ring). Each has volume and pitch. — [Archived wiki: Sound](https://github.com/Rain-World-Modding/Rain-World-Modding.github.io/blob/main/pages/dev-tools/Sound.md)
- In 330 mod room files there were 886 spot sounds and 616 omni sounds. The median was 5 per file that had any, and the maximum 28. — [The Mast mod: room settings, measured](https://github.com/snoodledev/themast/tree/main/themast/world), {cg}
- Common omni beds are wind, "outside" air, wall hum, cave tone and electric hum. Ducts, generators, drips and vents are also frequent. — [The Mast mod: room settings, measured](https://github.com/snoodledev/themast/tree/main/themast/world)
- Region templates set the bed. One "inside" template has wall hum, utility machinery and light wind; its "outside" sibling has two winds only. — [The Mast mod: Inside template](https://github.com/snoodledev/themast/blob/main/themast/world/tm/tm_settingstemplate_inside.txt)
- Early definition of an ambient sound: a file, a volume and a pan. — [Devlog p.008](https://github.com/candlesign/Rain-World-Devlog/blob/main/Pages/008.html)

**Design intent**
- Three non-effect layers per region: ambience of the room or sub-region, weather, and narrative music. They blend constantly so the same mix rarely repeats. — [Devlog p.057](https://github.com/candlesign/Rain-World-Devlog/blob/main/Pages/057.html)

**Threat music**
- Each region has 8 to 12 layers of threat music in tiers, and each tier draws from a pool of tracks. Early tiers are a pulse or white noise, later ones a melody. — [Devlog p.085](https://github.com/candlesign/Rain-World-Devlog/blob/main/Pages/085.html)
- In play the system goes up to about 5 layers at once. — [Devlog p.082](https://github.com/candlesign/Rain-World-Devlog/blob/main/Pages/082.html)
- Percussion works best for fading because the ear does not notice a cut in mid-phrase. Melodic loops felt awkward when they faded in halfway. — [Devlog p.082](https://github.com/candlesign/Rain-World-Devlog/blob/main/Pages/082.html)
- A fan archive of the stems lists 5 to 10 per base region it covers. — [Threatmixer regions.json, measured](https://github.com/Rotwall72/Threatmixer/blob/main/regions.json)
- The wiki gives 28% as the default "background drone" volume. — [Archived wiki: Sound](https://github.com/Rain-World-Modding/Rain-World-Modding.github.io/blob/main/pages/dev-tools/Sound.md)

**Triggers**
- Triggers are circles or region-entry events with cycle limits, chance, delay in seconds, karma need and entrance. — [Archived wiki: Triggers](https://github.com/Rain-World-Modding/Rain-World-Modding.github.io/blob/main/pages/dev-tools/Triggers.md)
- A music event has volume, fade-in seconds, priority, the threat level at which it gives way, rest cycles, and how many rooms it lasts. — [Archived wiki: Triggers](https://github.com/Rain-World-Modding/Rain-World-Modding.github.io/blob/main/pages/dev-tools/Triggers.md)

### Inferences
- For a scene tool, drive the same system from a single "mood" slider: 1 bed, 2 to 4 spot loops with stereo pan by screen position, and 3 to 5 synced musical stems.
- Synthesise the beds in Web Audio (filtered noise for wind and rain, low oscillators for hum). This avoids shipping sound files. Mobile browsers need a tap before audio starts.

### Gaps
- The crossfade times between rooms were not found.

## B3. How does the rain build up over a cycle?

### Takeaway
Most of a cycle is calm. In the last minute the palette slides to its dark half, small life leaves, then rumble and shake arrive about 30 seconds out, then rain or flood takes over. One variant goes completely silent first.

### Cited findings
- Cycle length is random. The wiki is summarised as giving a maximum of 13 min 20 s and a minimum of 6 min 30 s for the standard character; the sky darkens in the last minute, and vibration is felt about 30 s before rain. — [Rain World Wiki: Rain (search summary only, page not opened)](https://rainworld.miraheze.org/wiki/Rain)
- Mod code starts its night-snow fade 2400 ticks before the end of the cycle in story mode, and 400 ticks before in arena mode. — [RegionKit HSLDisplaySnow.cs:86-104](https://github.com/Rain-World-Modding/RegionKit/blob/main/src/Modules/Effects/HSLDisplaySnow.cs#L86-L104)
- RegionKit insects stop spawning once 1200 to 1600 ticks remain. — [RegionKit Insects/_Module.cs:78-91](https://github.com/Rain-World-Modding/RegionKit/blob/main/src/Modules/Insects/_Module.cs#L78-L91)
- Darkening is a palette swap to the "rain is coming" half, described as a warning to head for shelter. — [Devlog p.042](https://github.com/candlesign/Rain-World-Devlog/blob/main/Pages/042.html)
- Death rain is announced by screen shake and rumble. Light rain can happen at any time for dread, without those cues. — [Devlog p.061](https://github.com/candlesign/Rain-World-Devlog/blob/main/Pages/061.html)
- Two build-ups exist. The common one ramps normal rain into death rain. The other is a "calm before the storm": everything goes still and silent, then single heavy drops, then a wall of water. — [Devlog p.061](https://github.com/candlesign/Rain-World-Devlog/blob/main/Pages/061.html)
- An older sequence used the same contrast: growing rain noise, sudden black with one drum-like hit, silence, first drops, then a deafening wall. — [Devlog p.043](https://github.com/candlesign/Rain-World-Devlog/blob/main/Pages/043.html)
- Rain is masked by a texture the size of the tile grid that marks sheltered tiles. Smoothing that small texture softens the edge of the dry area. — [Devlog p.060](https://github.com/candlesign/Rain-World-Devlog/blob/main/Pages/060.html)
- Underground rooms flood instead, with a fast-rising water level. Semi-underground rooms combine both. — [Devlog p.061](https://github.com/candlesign/Rain-World-Devlog/blob/main/Pages/061.html)
- Intensity scale in one mod: light rain maps to 0 to 0.24, heavy rain to 0.24 to 1.2, with screen shake equal to the heavy rain value. Pulsed rain ramps in and out over 60 ticks. — [RegionKit RoomRainWithoutDeathRain.cs:114-150](https://github.com/Rain-World-Modding/RegionKit/blob/main/src/Modules/Effects/RoomRainWithoutDeathRain.cs#L114-L150)
- Ambient rumble effect: pauses of at least 122 to 500 ticks, then shakes of 75 to 222 ticks at 7% to 15% of the setting, with dust or water falling from ceilings when strong. — [RegionKit Rumbles.cs:29-89](https://github.com/Rain-World-Modding/RegionKit/blob/main/src/Modules/Effects/Rumbles.cs#L29-L89)
- The developer described the intended cue order as: clouds more intense, then dark, then rumbles, then downpour. — [Devlog p.054](https://github.com/candlesign/Rain-World-Devlog/blob/main/Pages/054.html)

**Timeline for a scene tool (my synthesis of the above)**

| Time to storm | Picture | Sound |
|---|---|---|
| Calm | Sun, slow cloud shadow, insects | Bed plus spot loops |
| -60 s | Palette starts to darken, clouds speed up | Wind rises |
| -35 s | Insects land or vanish | Bed thins out |
| -30 s | Short shakes, ceiling drips and dust | Low rumble |
| -5 s | Either steady rain ramps, or everything stops | Rain noise, or silence |
| 0 | Dense rain, splash mist, strong shake; or water rises | Full roar |

### Inferences
- The simulation runs at 40 ticks per second: 2400 ticks matches the wiki's "final minute". So 1200 to 1600 ticks is 30 to 40 s, 60 ticks is 1.5 s, and the rumble effect is 2 to 5.5 s of shaking after a pause of 3 s or more.
- A tool should compress this to a 20 to 40 s loop, or a scrubber the user drags from calm to storm. A scrubber doubles as a poster-frame picker.

### Gaps
- The cycle numbers come from a search summary of the wiki, not the page itself.
- The game's own rain ramp curves were not available.

## C1. How are regions, rooms and connections structured?

### Takeaway
The world is a graph. A region is one text file listing rooms and what each pipe connects to, plus a properties file. Vanilla regions hold about 40 to 70 rooms, most rooms are 1 to 3 screens, and there are several loops.

### Cited findings

**Files**
- `world_XX.txt` lists each room as `ROOM : door0, door1, ... : TAG`, followed by creature spawns and bat migration blocks. Door order matters and DISCONNECTED is a placeholder. — [Archived wiki: World File Format](https://github.com/Rain-World-Modding/Rain-World-Modding.github.io/blob/main/pages/region-development/World-File-Format.md)
- Tags: SHELTER, GATE, SWARMROOM, SCAVOUTPOST, SCAVTRADER, PERF_HEAVY. — [Archived wiki: World File Format](https://github.com/Rain-World-Modding/Rain-World-Modding.github.io/blob/main/pages/region-development/World-File-Format.md)
- A room itself is three files: collision geometry, one image per camera, and settings. — [Archived wiki: Making a Region](https://github.com/Rain-World-Modding/Rain-World-Modding.github.io/blob/main/pages/region-development/Making-A-Region-From-The-Ground-Up.md)
- `properties.txt` holds subregion names, the list of settings templates and per-room creature attraction. — [The Mast mod: properties.txt](https://github.com/snoodledev/themast/blob/main/themast/world/tm/properties.txt)
- The map file stores room positions and one of three map layers. — [Archived wiki: Map tab](https://github.com/Rain-World-Modding/Rain-World-Modding.github.io/blob/main/pages/dev-tools/Map.md)

**Room types and connections**
- Pipes (shortcuts) join rooms. Two pipes from one room to the same neighbour behave as a single pipe, so each exit should lead somewhere different. — [Archived wiki: World File Format](https://github.com/Rain-World-Modding/Rain-World-Modding.github.io/blob/main/pages/region-development/World-File-Format.md)
- Shelters have a single door in the base game. Gates join two regions. — [Archived wiki: World File Format](https://github.com/Rain-World-Modding/Rain-World-Modding.github.io/blob/main/pages/region-development/World-File-Format.md)
- Creatures come from dens in rooms. Flyers, scavengers and leviathans use a virtual OFFSCREEN room and special edges such as sky or water. — [Archived wiki: World File Format](https://github.com/Rain-World-Modding/Rain-World-Modding.github.io/blob/main/pages/region-development/World-File-Format.md), {map}
- Killed creatures can be replaced by tougher ones through a "lineage" chance list. — [Archived wiki: World File Format](https://github.com/Rain-World-Modding/Rain-World-Modding.github.io/blob/main/pages/region-development/World-File-Format.md)
- Attraction per creature and room is one of like, neutral, avoid, stay or forbidden. — [Archived wiki: Map tab](https://github.com/Rain-World-Modding/Rain-World-Modding.github.io/blob/main/pages/dev-tools/Map.md)

**Numbers (vanilla, measured; counts include gates, shelters and the offscreen room)**

| Region | Rooms | Connections | Shelters |
|---|---|---|---|
| SU | 55 | 64 | 3 |
| HI | 51 | 56 | 6 |
| DS | 46 | 48 | 4 |
| GW | 53 | 57 | 8 |
| CC | 38 | 39 | 4 |
| SH | 72 | 79 | 10 |
| SL | 59 | 66 | 10 |
| SI | 39 | 43 | 3 |
| LF | 50 | 52 | 7 |
| UW | 51 | 52 | 7 |
| SS | 70 | 82 | 5 |
| SB | 60 | 69 | 7 |

- Table source. — [Interactive Map vanilla region.json, measured](https://github.com/henpemaz/Rain-World-Interactive-Map/tree/master/docs/tiles/vanilla)
- One large modded region has 116 rooms: 28 with one exit, 37 with two, 29 with three, 16 with four and 4 with five. — [The Mast mod: world_tm.txt, measured](https://github.com/snoodledev/themast/blob/main/themast/world/tm/world_tm.txt)
- The developers' own mid-project count was 7 regions (nearer 6.5), 270 rooms and 359 screens. — [Devlog p.060](https://github.com/candlesign/Rain-World-Devlog/blob/main/Pages/060.html)
- They had expected regions of around 15 screens. One came out at 59. — [Devlog p.050](https://github.com/candlesign/Rain-World-Devlog/blob/main/Pages/050.html)

**Screens and size**
- A default one-screen room is 72 x 43 tiles in the editor, at 20 px per tile. — [Archived wiki: Making a Region](https://github.com/Rain-World-Modding/Rain-World-Modding.github.io/blob/main/pages/region-development/Making-A-Region-From-The-Ground-Up.md), {tilegist}
- The letter in a room name usually gives its number of cameras: A = 1, B = 2, and so on; J = 10. — [Archived wiki: Making a Region](https://github.com/Rain-World-Modding/Rain-World-Modding.github.io/blob/main/pages/region-development/Making-A-Region-From-The-Ground-Up.md)
- By that convention, of 507 lettered vanilla rooms: 40% are one screen, 19% two, 18% three, 10% four and 14% five or more. — [Interactive Map vanilla region.json, measured](https://github.com/henpemaz/Rain-World-Interactive-Map/tree/master/docs/tiles/vanilla)

**Consistency through templates**
- Rooms inherit from region templates and override only what they need. The developer's example was a palette set once per region, with interiors in Sky Islands slightly shadier than exteriors. — [Devlog p.061](https://github.com/candlesign/Rain-World-Devlog/blob/main/Pages/061.html)
- Real templates are named by place: Inside, Outside, TreeInside, Treeside, ground-metal. — [The Mast mod: Inside template](https://github.com/snoodledev/themast/blob/main/themast/world/tm/tm_settingstemplate_inside.txt), {cg}
- A template stores danger type, drips, clouds, grime, palette, two effect colours, effects and ambient sounds. — [The Mast mod: Inside template](https://github.com/snoodledev/themast/blob/main/themast/world/tm/tm_settingstemplate_inside.txt)
- Example: The Mast's Outside has clouds 0.40, Inside 0.73. Both use palette 19 and the same accent colours. — [The Mast mod: Inside template](https://github.com/snoodledev/themast/blob/main/themast/world/tm/tm_settingstemplate_inside.txt)
- The Wall region's recipe on the wiki: palette 19 with a slight fade to 29, effect colours 8 and 7, heavy fog, light bloom, wind plus one signature hum. — [Archived wiki: Architecture](https://github.com/Rain-World-Modding/Rain-World-Modding.github.io/blob/main/pages/region-development/Architecture-of-Rain-World.md)

### Inferences
- Connections minus rooms implies about 3 to 14 independent loops per region, if the offscreen room is unconnected. Regions are webs, not trees, but some (CC, UW, LF, DS) have few loops.
- Recurring room archetypes, from room tags and wiki architecture pages: gate, shelter, connector corridor, vertical shaft, open vista, machine interior, flooded basement, swarm room, outpost.
- For a scene tool, the useful idea is "biome = template". The user picks one biome and gets matching palette, accents, props, effects and sounds, with overrides per scene. A "next room" button could walk to a neighbouring scene with the same template and a small palette fade.

### Gaps
- The connection numbers rely on a third-party map export. Shelter counts are inferred from room names starting with S, so treat them as approximate.
- The camera-letter convention is described as common, not required, so the size split is approximate.

## C2. How are levels designed for an ecosystem as well as for play?

### Takeaway
Rooms are built for creatures with different ways of moving, not only for the player, and the world keeps simulating off screen. Scenery is designed to look like it had a purpose of its own.

### Cited findings
- Unloaded rooms are reduced to a few nodes, one per exit, and creatures keep moving between them. The aim is that the whole region feels alive at once. — [Devlog p.034](https://github.com/candlesign/Rain-World-Devlog/blob/main/Pages/034.html), {d057}
- The developer's reasoning: you should be able to follow a creature and watch it go about its day. — [Devlog p.057](https://github.com/candlesign/Rain-World-Devlog/blob/main/Pages/057.html)
- James Primate describes balancing an open-world "terrarium" against actual gameplay. — [Devlog p.045](https://github.com/candlesign/Rain-World-Devlog/blob/main/Pages/045.html)
- One 10-screen room mixes open space for one predator, mazes for pack hunters, platforms for the player and small floating pieces for grappling. All routes meet at a bottleneck. — [Devlog p.070](https://github.com/candlesign/Rain-World-Devlog/blob/main/Pages/070.html)
- Regions are "mazes within mazes": world, region, sub-region, room. — [Devlog p.045](https://github.com/candlesign/Rain-World-Devlog/blob/main/Pages/045.html)
- The team mostly let the simulation run, then added a tool to make rooms attractive to certain creatures for cohesion. — [Devlog p.052](https://github.com/candlesign/Rain-World-Devlog/blob/main/Pages/052.html), {unity}
- Graffiti needed calmer rooms designed around it. On rooms already full of detail, it just competed. — [Devlog p.062](https://github.com/candlesign/Rain-World-Devlog/blob/main/Pages/062.html)
- Angled props were added because a strict grid made decay hard to show. — [Devlog p.055](https://github.com/candlesign/Rain-World-Devlog/blob/main/Pages/055.html)
- Scenery at the edges faces outward, seen from slightly below or above, to suggest scale. The team calls this the diorama look. — [Devlog p.067](https://github.com/candlesign/Rain-World-Devlog/blob/main/Pages/067.html)
- Palette fades mark height, depth and inside versus outside. — [Devlog p.062](https://github.com/candlesign/Rain-World-Devlog/blob/main/Pages/062.html)

### Inferences
- Life in a scene tool should have goals, however small: a bird that lands on real ledges, insects that gather at lights, a creature that leaves before rain. Goal-directed motion reads as life. Random motion reads as noise.
- Leave quiet areas. One focal structure, one accent colour and plenty of flat silhouette give effects room to be seen.

### Gaps
- Two interviews (Unity, Game Developer) could not be opened, so later-career commentary is thin.

## What makes it feel alive: 12 techniques ranked by impact for cost

**Everything in this section is my recommendation.** Values are starting points for a phone screen at about 60 fps, with a scene around 400 to 700 px wide before scaling. Where a source value informed one, it is noted. Under reduced motion, keep items 2, 5 and 11, and stop the rest or slow them to near still.

| Rank | Technique | Cost | Starting values | Basis |
|---|---|---|---|---|
| 1 | Moving cloud shadow on sunlit pixels only | One noise lookup | 30 to 50 s per pass, hard edge, switches sun ramp to shade ramp rather than darkening | Level shader |
| 2 | Depth fog towards the sky colour | One mix | 30% strength; breathe +/-3% over 20 s | Level shader, median 0.30 |
| 3 | Parallax from tilt, drag or slow drift, pivoting at the play plane | One offset lookup | 0 px at slice 5, up to 6 to 8 px at the far slice; drift period 16 to 24 s | Developer prototype, mod |
| 4 | Dust and motes occluded by depth | 20 to 60 points | 3 to 12 px/s, 5 to 10 px bob over 4 to 8 s, 1 px size, alpha 0.2 to 0.6 | Dust values |
| 5 | Mood slider between two palettes | Small texture update | 8 s ease when tapped, or direct scrub | Palette halves |
| 6 | Swaying plants, cables and chains | Vertex or lookup offset | 1 to 2 px at tips, 3 to 6 s period, phase by x position, occasional gust to 4 px | Missing in the original |
| 7 | Light flicker with rare bursts | One value per light | 90% to 100% idle; burst of 25 to 375 ms, every 5 to 17 s | Fan light values |
| 8 | Insects with goals | 5 to 15 sprites | Rest 0.5 to 2.2 s, fly 0.8 to 2.8 s, gather near lights | Butterfly values |
| 9 | Two-step drifting mist | Two noise lookups | Opposite directions, about 2% of width per second, alpha 0.2 and 0.6 only | Fog effect values |
| 10 | Ceiling drips with a splash and a ripple | Few particles | One every 1 to 3 s per scene; 1 x 3 px streak; 200 ms splash | Drips setting |
| 11 | Ambient sound: one bed and 2 to 4 panned spots | Web Audio | Bed at 30% to 45%, spots at 15% to 35%, 1.5 s fades | Template values |
| 12 | Rare events | Scripted | Distant lightning, a bird crossing, a 2 s rumble at 1 to 2 px; one every 20 to 60 s | Rumble, lightning |

Rules that hold the set together (also recommendation):
- Snap motion to whole art pixels and use hard thresholds. Avoid smooth sub-pixel blur.
- Give every loop a different period, ideally not multiples of each other (for example 7, 11, 17, 23 and 41 s), so the scene never visibly repeats.
- Keep each effect just below the level where a viewer would name it. Median strengths in real rooms were 0.04 to 0.30.
- Start with items 1, 2, 4 and 6. Together they need one small noise texture, the depth channel and fewer than 100 sprites.
- Cap at 30 fps for ambience, pause when the tab is hidden, and step pixel motion at 12 to 20 updates per second. This saves battery and looks closer to pixel animation.
