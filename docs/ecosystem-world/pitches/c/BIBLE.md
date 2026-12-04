# Ebblight art bible, pitch C: Wet light

A waterworks drawn as an engineer's cross-section that got wet. Masonry is cut black; light exists only where water or an animal carries it. Frames: `key1@4x.png` (dry rule), `key2@4x.png` (wet rule).

## Pillars

1. **The tide line is the horizon.** One unbroken 1 px line of light crosses every room that holds water. Low tide: lower quarter, under tall black air. High tide: upper quarter, a lit tank under a dark lid.
2. **Two worlds, one line.** Above it you see a thing because light lands on it. Below it you see a thing because it blocks lit water.
3. **Three lights, three ramps.** Food light is mint and turns surfaces verdigris. The player's is amber and turns them rust. Grate light is pale and turns them stone-grey. Nothing else emits.
4. **The wall is a tide chart.** A limescale crust marks high water at one world height in every room (row 44, middle row); mineral rings and slime below. Food grows in the rings.
5. **Section drawing.** Play-plane solids are black with a faint 45° hatch; brick courses mean back wall; flat black means void. Readable with every light off.

## Palette: 31 colours, dark to light

- K void: `#04070a #091216 #101c21`
- M stone: `#1a2729 #283735 #3d4d45 #5d6d5e #8f9a80 #c9cdab`
- R rust: `#24120f #451c12 #742e17 #a94c1d #dc7b2c`
- T organ: `#ffb347 #ffe9a8`
- V verdigris: `#0a221f #0f3832 #19584a #2e886e #6cc6a1`
- W water: `#051219 #08212c #0c3844 #145c68 #2a8a8c`
- E ebblight: `#1fb29b #58ecc8 #c6fff2`
- C carmine: `#6e1230 #ff3f6c`

Usage:

- E: emitting pixels of living food, and the tide line. Never lit surfaces.
- T: the player's organ only. R: rust, plus anything amber-lit. No other warm colour.
- C: sense pits of things that eat the player; at most 16 bright pixels, undithered, no light cast.
- M4 to M6: pale shaft light and limescale only.
- Two LUTs split at the line: dry has no W; wet has no M, R5 or T2. Lit water stops at W5, or V3/V4 within 40 px of food light.
- Dither only between neighbours on one ramp, with the ripple matrix (Bayer 4x4, cells 2 px wide, alternate row pairs shifted 1 px): edges break into horizontal dashes.

## Value

- Dry rooms: at least 75% of pixels in K0-K2, M1, V1, W1, R1; brightest steps (E2, E3, T1, T2, M6, V5, C2) under 1%. key1: 84%, 0.4%.
- Flooded rooms: lit water (W2-W4) up to 45%, dark at least 45%, brightest under 2%. key2: 48%, 1.7%.
- Light is allowed within 30 px of the line, in at most three pools per room at rest, and where an animal brings it. Above high water: black outside a shaft.
- The player's organ is the brightest warm pixel in frame.

## Lighting

1. Food light: baked per emitter group, unshadowed by animals, 5 bands. Rings are line sources: horizontal strata of light, from below.
2. Lamps: falloff `(1-(d/r)^2)^2` in 4 bands. Player: amber, `r = 12 + 32*glow` px, marched shadow. Grazers: mint, r 7, unshadowed. Shaft: pale, 5° off vertical, cut by animals in the play plane; on the back wall an animal costs one offset read (5, 3 px) at 30%.
3. Back wall: N·L from brick relief. Solids: a 2 px rim (weights 1.0, 0.35) sampled 2 px out along the open-air normal.
4. Wet light needs no lamps: a 160x1 row holds `S(x)`, the light reaching the line. Caustics are wavering horizontal filaments (a 64² texture read twice, min) times `S(x)`, up to 46 px up walls. A big body under the line dims `S`: its shadow crosses the vault before it does.
5. Bloom from emitters only. Wall ambient 0.010, 0.016, 0.016 linear, x0.45 above high water.

## Shape language

- **Architecture:** semicircular arches, barrel vaults, round columns, square piers; bricks 10x5 px in running bond; forms 20 to 60 px. Iron is thin and straight (2 px stems, ticked gauge boards) or circular (hand-wheels). No diagonals except the hatch and fallen things.
- **Flora, set by the tide.** *Tide rings*: broken 1-2 px dashes on old waterlines 7, 15 and 26 px above low water, newest brightest. *Bead-lines*: hair threads with 1 px beads hanging from the dry crown, each cut off at high water. *Weir-combs*: upright tines at 3 px pitch in arched clumps on beds that never dry, leaning with the current.
- **Animals: mass and thread.** One closed black mass plus 1 px extremities; no texture. Predators: ribbed, wet-black, lightless, pits in a row. Prey: dark dash, lit gut. Each reads as a flat silhouette at 1x.
  - Player: rust-dark body lit from inside by a throat sac; dimmed, an R2 body and one ember.
  - Skimmer (grazer): lit gut 2 px above the line on two outriggers.
  - Trestle (hunter): three stilts; the body hangs from their hub as a ribbed plumb bob.
  - Bellows (apex): pleated tube, toothed bell mouth, tail threads.

## Layers, far to near

L0 far void: K0, the next gallery one step up. L1 back wall: brick, strata, rings, caustics. L2 fixtures: iron; background columns (water x0.3, far x0.66). L3 play plane: cut solids, animals. L4 water. L5 foreground: flat K0, touches a frame edge, at most 12% of the frame, hides animals. Under water, animals are K1 so foreground K0 separates.

## Water and tide

- Line: W3 plus `S(x)`; the pixel under it at half value. The line lifts up to 3 px over a large body.
- Body: light loses R 3%, G 0.65%, B 0.45% per px travelled. In-scatter in 8 bands. Rows offset up to 2 px by a sine stepped at 10 Hz, so underwater edges waver.
- Mirror: 12 to 26 px under the line, a compressed copy of the lit scene, a quarter of rows dropped.
- Wet band: 16 px above a falling line, albedo x0.7.

## Motion

- The world is still; only water, light on water, threads and animals move.
- Predators commit and hold. Trestle: one stilt at a time, half-second holds; the plumb swings as a pendulum and strikes by dropping. Bellows: squeeze, then glide, every 1.2 s. Skimmers: 6 px darts, then stillness. Player: the sac swells with glow; the tail is a rope.
- Warnings come in light and water first: pits brighten 6 ticks before a strike; swell and dimmed vault precede the Bellows.
- Reduced motion freezes caustic scroll and row wobble only.

## UI

Nothing inside the 320x180 frame. Tide: gauge boards, the wet band, the animals. Health and hunger: organ brightness. Touch pad and menus sit outside the canvas per DESIGN.md.

## Never

- Mushrooms, crystals, vines, fireflies, fire, lamps, sun.
- Purple, white, or warm colour that is not rust or the player.
- Smooth gradients, alpha blending, checkerboard dither, moving emitters in baked light.
- A bright horizontal over 12 px that is not the tide line.
- Lit solid interiors; outlines or texture on predators.
- Text, numerals or glyphs in the world.
- Any creature, symbol, layout or image from Rain World or Animal Well.
