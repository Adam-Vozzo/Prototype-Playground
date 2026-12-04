# Ebblight art bible, pitch B: "Jewel dark"

Frames: `key1@4x.png` (low tide), `key2@4x.png` (high tide). Every number below is in `ebb.py`, `key1.py`,
`key2.py`.

## 1. Pillars

1. **Black is the canvas.** At least 60% of a frame is void or the first step of a ramp (key1 64%, key2
   62%). The two brightest jewel steps plus white stay under 2%.
2. **Hue is information.** Each hue means one thing in the food chain.
3. **The glow wears the building.** Growth lives in mortar joints, on rivet heads and along drip lines.
4. **Animals rhyme with hardware.** Each species has converged on a piece of waterworks kit.
5. **Air is crisp, water is dithered.** Hard bands in air; under water they dissolve and drift blue.

## 2. Palette (52 colours, ramps dark to light)

- **void** `040509`: solid interiors, creature bodies, the front layer.
- **brick** `0d0a0e 171014 24161a 351f20 4a2b27`: unlit wall (first step, flat). Upper steps only under
  daylight from the dry works, and where gold dies in water.
- **iron** `0a0d13 121821 1c2531 2b3745 42505e`: rims and UI outlines.
- **patina** `0b1513 13251f 1f3d33 33604e`: masonry in the outer bands of jade light.
- **water** `050c11 08171f 0c2832 124049 1c6166`: murk, far piers, surface line.
- **jade** `06180f 0a2e20 0f4f38 167a55 22b57e 62eab0 cdffe6`: growth, the food. Brightness is biomass.
- **cyan** `071d2a 0c3d55 177a9c 38c4ea a4eeff`: grazers, stored light.
- **gold** `1c1006 3a200a 693b11 a8651a e59d30 ffd272 fff2cc`: the player and its light. Nothing else.
- **magenta** `1f0919 430f2e 7c164e c62378 ff4ea2 ffb2d8`: hunters. Pulse rate is awareness.
- **crimson** `1c0606 400a0a 7a0f0f c21a13 ff472c ffa98a`: the deep apex. Only with the flood.
- **white** `eaf7ff`: water glints, 1 px. Never on anything alive.

Rules. Albedo is near-neutral (brick `0.36, 0.27, 0.25` linear); colour comes from light. A room at rest
shows jade, gold and at most one more jewel. Hues never blend: the brightest hue family owns the pixel, with
a one-step Bayer border where two are level. Final snap: nearest in OKLab, lightness weighted 0.45 so hue
beats value. No snap dithering.

## 3. Value structure

- Dark to light: solid interior, unlit wall (flat), rims, lit masonry, emitters.
- **Floor line:** every walkable top edge carries a 1 px `1c2531` line in zero light; side faces `121821`.
- At most 3 light pools per room at rest, plus what animals carry in.

## 4. Lighting

- Falloff `f = (1 - d/R)^p * I`, p 1.2 to 1.6, cut to 4 levels at f = 0.125, 0.375, 0.625, 0.875 with
  intensities 0.055, 0.17, 0.42, 1.0. Band edges: 4x4 Bayer, 1.5 px wide. A 9 px value-noise wobble of 0.05
  on f keeps bands from being circles.
- Solids block light (marched). Light enters a solid 3 px (`exp(-0.9 * depth)`), copied from the air beside it.
- Back wall and props: relief from a height map (`1 - 1.3 * dot(grad h, toLight)`) plus a three-tap contact
  shadow. Brick courses and rivets appear only where a pool lands.
- Growth is an area light (cascades); animals are lamps. Player lamp R 54 px.
- Emitter pixels are written after the grade at their exact ramp colour. Bloom from emitters only: 2 px
  plus a 1 px sideways smear, strength 0.5.

## 5. Shape language

- **Architecture:** straight-edged masses on the 5 px grid. One brick is 10 x 5 px: the bond is the tile
  grid. Compose in forms of 20 to 90 px. Vaults are corbelled in tile steps. Damage is single missing bricks.
- **Flora, three forms only:** seam-glow (1 px lit joints with 2 px buds; grazed patches go dark),
  rivet-buttons (lit rivet heads), bead-strings (1 px threads, beads every 5 to 10 px; they hang at low tide
  and float up at high tide).
- **Creatures:** void-black body, one organ in the species hue, organ layout unique per species.
  - *Wick* (player, 15 x 8 px): low newt, raised tail, gill fronds, gold throat sac. Sac size is glow level.
  - *Rasp* (grazer, 4 x 3): rivet-sized dome with cyan gut-windows. Clamped dark, it reads as a rivet.
  - *Trivet* (hunter, 150 px tall): three thin legs, keeled lens body, a row of seven magenta pits, a
    plumb-line with a barb. Sees glow.
  - *Shutter* (apex, over 300 px): ribbon of overlapping plates; crimson leaks from the gaps on the outside
    of every bend; blunt head with one vertical slot and five barbels. Blind; feels motion.
  - New species start from a piece of hardware.

## 6. Layers, back to front

1. Far: next vault, far piers, far colonies at half-scale bond. Takes 0.42 of the light.
2. Back wall and mid piers: full light, relief, all growth.
3. Props: gates, gauges, chains.
4. Actors: one 1 px rim from the dominant light only, ambient rim `121821`, organs.
5. Solids: void, lit rim, floor line.
6. Front: void cut-outs drawn over actors (near piers, chains): hiding places.
7. Mist (Bayer veils, visible only inside a pool), water, bloom, grade, snap.
8. Display only, CSS overlay: every 4th output row at 62%, every 4th column at 88%, 35% glow, 22% vignette
   (`*-crt.png`).

## 7. Water and the tide

- Surface: one line (`124049`, or the light arriving there), a darker line under it, white glints only over
  lit water. Low tide adds a mirrored, rippled reflection, compressed 2.6x.
- Under water each lamp loses light per pixel of path: cool hues `(0.040, 0.012, 0.006)`, so jade drifts
  onto the water ramp; warm hues `0.020` flat, so gold and crimson keep their hue and die early.
- Murk is in-scatter by layer (far 1.0, far piers 0.72, mid 0.40, actors 0.10, front 0), band edges
  dithered 11 px wide. Far things haze; front things stay black.
- Caustics: a 9 px cellular net near the surface, only over lit water.
- The tide is read in the world: a baked crust line at high water, enamel staff gauges, bead-strings
  flipping, Rasps going dark, crimson arriving.

## 8. Motion

- The room never moves. Life, water, mist do.
- Bodies are dragged along a path; limbs keep up, one long step at a time.
- Glow is behaviour: Rasps go dark when they clamp; pits pulse faster with awareness and flash twice before
  a strike; the Shutter's slits open with curvature, so it is dark only when straight and still.
- Water wobble and caustics step at 10 Hz.

## 9. UI

No HUD inside the frame. Tide: staff gauge and crust line. Glow: sac size. Hunger: the sac's resting gold
step. Threat: organ pulse. Touch pad and pause are DOM overlays outside the canvas per DESIGN.md, in iron
outlines, never a jewel hue.

## 10. Never

- Smooth gradients, alpha blending or soft shadows in air.
- Brick detail in unlit wall; noise-eroded cave edges.
- A second gold thing. White on a creature. Crimson at low tide.
- Blended hues at pool borders.
- Mushrooms, vines, crystals.
- Rim light on both sides of a limb.
- Small moving emitters in the cascades.
- Text, icons or meters in the frame.
- Another game's animals, glyphs or rooms.
