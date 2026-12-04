# Ebblight art bible, pitch A: Silhouette and fog

Frames: `key1@4x.png` (sluice gallery, ebb), `key2@4x.png` (cistern, flood).

## Pillars

1. **Cut-out depth.** A room is flat silhouette layers dissolving into one coloured fog. Near is black, far is pale.
2. **Fog is the eye of the room.** A body against pale fog is seen; against black it is hidden. Hunters read the same picture.
3. **One fog hue, one accent, one warm lamp.** Masonry has no colour until the player's lantern touches it.
4. **Glow is rare.** Emitter pixels stay under 0.2% of the frame.
5. **The tide is drawn on the walls.** One high-water line crosses every layer at one height.

## Palette (at most 26 colours on screen)

- **Fog, verdigris room** (fog-lit pixels in air): `050708 0a1011 111a1a 1a2726 263835 365048 4c6a5e 6a8774 93a98c bcc8a4`
- **Fog, rose-ash room**: `070507 100a0f 1b1219 291b25 3b2834 513846 6c4d5b 8c6a74 b08f92 d4bab0`
- **Drowned** (the same pixels under water): `04080a 06121a 092029 0c303a 11464f 196066 278482`
- **Accent, lime** (emitters, their bloom, what they light): `27381a 4d7322 8fc034 d3f56a f6ffc4`
- **Accent, cyan**: `3fb9ad 7dece0 d6fff6`
- **Lantern** (the player's organ and its bloom): `e0853a ffc86e fff4d6`
- **True materials** (only where lantern light lands): brick `3a1c17 6a2f23 a04e37`, verdigris `245c50 4f9e86`, stone `5c5444 a89a78`, rust `9a5826`

- A room owns one fog ramp (10 steps, OKLCH chroma at most 0.055), one drowned ramp, one accent. Lantern and materials never change.
- Everything that glows in a room glows in its accent: animals glow with what they ate. Accent light is monochrome (surface luminance times accent). The lantern is the only warm emitter.
- The composite writes a 2-bit class per pixel (fog-lit, lantern-lit, accent-lit, emitter); the grade pass snaps to that class's sub-palette in OKLab.
- Dither: 4x4 Bayer between the two nearest colours, only in the middle 28% between them. Fog values are first pulled toward the nearest ramp step (gain 2.2): flat bands, 1 to 2 px dithered edges.

## Value structure

- At least 55% of the frame is below L* 20 (key1 57%, key2 73%).
- Play-plane solids: fog steps 0 and 1 plus a 1 px rim. Far layers: steps 3 to 7. Steps 8 and 9 only in shaft cores and the far well, under 5% of the frame.
- Nothing unlit exceeds L* 75. The lantern's coloured pool is under 5% of the frame.

## Lighting: four named sources

1. **Fog light**, baked per room into one R8 texture: `A` = 0.3 plus a Gaussian (radius about 100 px) around the room's light well. A layer shows `k * A`: open fog 1.00, far-far 0.90, far 0.74, mid 0.40 to 0.58, nearest hall 0.38, back wall `0.16 * A + 0.10`, play plane 0.012, foreground 0.
2. **Shafts**, baked: a roof slot casts parallel rays at one angle per room, marched against play-plane solids, adding 0.19 to 0.22 behind the play plane. Under water: a cone of half-width `13 + 0.2 * depth`, broken by fbm rays.
3. **The lantern**, analytic: radius `18 + 36 * glow` px, quadratic falloff in 6 to 7 Bayer-edged bands, marched shadows. With true albedo it lights the back wall (Lambert against 4 px brick courses) and the first 3 px of solid faces (`exp(-0.9 * depth)`).
4. **Accent emitters**: growth crust feeds the static cascades; animals are unshadowed 10 to 12 px lamps.

- Rim: a play-plane edge pixel facing lit fog takes `fog behind * (0.22 + 0.5 * n.l)`.
- Bloom: emitters only (sigma 1 px at 0.34 plus sigma 3.2 px at 0.20), never over the body carrying the light, cut by foreground.
- The AI samples `A` behind a target: step 5 or lighter means seen, whatever its glow.

## Shape language

- **Architecture:** piers, round arches, slabs, wheels, pipes. Verticals and semicircles; diagonals only for braces. Forms measure 10 to 120 px; nothing between 2 and 9 px except chains. The gate is 112 px wide, the player 13.
- **Growth:** crust that records water: broken 1 px lines on tide strata, clumps where bed meets wall, dotted weep threads under lips. Under 60 emissive pixels per room at rest.
- **Creatures:** flat step-0 bodies of tapered capsules on a spine; one translucent part (membrane at 0.3 to 0.5 of what is behind it); glow organs of 1 to 6 px. Each must read as a black silhouette.
  - Player: 13 x 8, low newt-like quadruped, paddle tail, throat lantern (4 x 4 inflated, 2 x 2 dimmed), back edge in stone tone.
  - Grazer ("hood"): 7 x 6, dark cap over a glowing belly on three stilts. The cap blocks its light upward.
  - Hunter ("ribbon"): trunk 14 to 19 px thick, spined sail, forceps jaws, 1 px photophores. Waits in culverts at ebb, swims free at flood.

## Layers, far to near

0. Open fog.
1. Far halls: the room's own architecture redrawn at scales 0.22 to 0.72 toward a vanishing point on the waterline.
2. Mid: one colossal machine; seams one step darker.
3. Back wall of the play space: brick relief and pipes. The only layer the lantern colours.
4. Play plane: tiles, black, rim-lit. Creatures live here.
5. Foreground: black chains and columns over the creatures, under 10% of the frame.

Mist (64 x 36 grid) lies between 3 and 4, banded with the fog.

## Water and tide

- High-water line: below it, layers 1 to 3 are multiplied by 0.76, with a 1 px pale mineral line on it. Lantern-lit albedo below it shifts green-dark.
- Surface: 1 px in the fog colour of the air above, 1 px dark beneath, bright dashes where drips land.
- Under water: same layers on the drowned ramp, far glow falling by `exp(-depth / 120)`. Rows slip 1 px sideways on a stepped sine. The air scene is mirrored into the first 6 rows at 0.42. Specks on 0.25% of pixels.
- Ebb: clear air, mist on exposed beds. Flood: `A` drops by 0.07, mist lies on the surface.

## Motion

- The room is still. Only water, mist, drips, dust and animals move.
- Bodies are dragged along a path; limbs, sail and tail arrive late. Speed pulses: kick, glide.
- Intent shows first: head turns, sail rises, photophores light head to tail, 2 to 6 ticks before a lunge. Glow dims before a bolt.
- Silhouette is state: lantern size is glow level, sail height is hunger, a tilted hood is alarm.

## UI

No HUD inside the frame. Tide is read from water, wet line and animal traffic; lantern level from the sac. Touch pad and menus follow `DESIGN.md`, sit outside the canvas where possible and use fog-ramp colours only.

## Never

- Smooth gradients, alpha blends, dither wider than 2 px.
- Colour on masonry the lantern is not touching; a second accent hue in a room at rest.
- Mushrooms, vines, crystals, stalactites, organic cave walls.
- Detail on far layers; texture on black; outlines on creatures.
- Light without a named source; moving emitters in the cascades.
- Any shape, creature, glyph or layout from the reference games.
