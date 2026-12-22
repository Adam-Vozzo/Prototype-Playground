# Build prompt: Strata

> To use it, start a session on this repo and say: **"Build what's in `docs/strata/PROMPT.md`."**
> "Strata" is a working title.

---

Build **Strata**, a new prototype in this repo (`npm run new strata`). It's a phone-first tool for making living pixel-art worlds: ruined, overgrown, layered places with real depth, weather, light and movement.

It works the way Rain World's level editor works. You lay down rough shapes, and the system turns them into dense, weathered, atmospheric art. The original takes nine keyboard-driven screens and a separate slow render. Here you drag a finger, and the world builds itself under it.

The promise to hold every decision against: **you draw the bones, the world grows itself, and nothing you didn't touch ever changes.**

This is a tool for making scenes, not a game. There's no player, score or unlocks.

## Read first

1. `CLAUDE.md` and `DESIGN.md`: repo rules and the interface bar.
2. `docs/strata/test/`: a working test of the core rendering idea. Run `npx vite docs/strata/test` and look at all five PNGs.
3. `docs/strata/research/`, when you reach each part:
   - `renderer-pipeline.md`: how the original builds and lights a level
   - `resource-library.md`: how materials, pieces and effects are made. It ends with a 57-generator blueprint
   - `environment-art.md`: 19 measured scene rules and six original biomes
   - `runtime-and-world.md`: palettes, shading and 12 ranked ways to add life
   - `editor-ux.md`: the full interaction model and anti-patterns

The research is reference, not instructions. Where it conflicts with this prompt, this prompt wins.

## What's proven, and what isn't

The test shows that:

- 30 stacked one-pixel-deep slices, drawn live in one WebGL2 shader, give convincing depth, moving shadows and parallax, in portrait and landscape.
- **Masks in, bevels out.** Generators only decide which pixels are solid. Light and dark edges are derived from the mask, so all the art can be code.
- **Mood comes from values, not detail.** `first-pass-wrong-mood.png` has plenty of detail and looks like toy bricks. The second pass uses the same renderer with tinted near-black foregrounds, three separated haze planes, little sun and one repeated motif, and it works. If a scene looks wrong, fix values and big shapes before adding anything.

Known flaws in the test, all yours to solve: one motif, one brick pattern, blocky far buildings, square erosion, and sky that takes up too much of the frame. Treat its code as a sketch. Reuse ideas, not structure.

Not proven: frame rate on real phones, editing speed, and the fan-out depth control. Test those early.

## The look

Rules every generated scene must pass. The full list and evidence are in `environment-art.md`.

- One dominant structure at least 60% of the frame height, partly cut off or hidden. Fewer, bigger things.
- Near-black mass covers 25–50% of the frame, open sky or haze 15–50%. The darkest colour is always tinted, never pure black, and its hue sits well away from the sky's.
- Three or four planes you can tell apart when squinting, each paler than the one in front. The main motif repeats on at least two of them.
- Everything is held up by something. Cables end on something solid or leave the frame.
- One accent colour on 0.1–2% of pixels.
- At least one calm area of 10% or more. A clean picture of a dirty place.
- Damage runs as a gradient across the scene, from intact to ruined. Plants grow on tops; roots and drips hang from undersides.
- In any row of repeats, at least one is broken, missing or tilted.
- Mostly shade: roughly 20–40% of solid surface in sun, with hard-edged shadows.

Score candidates against the measurable rules, and only show scenes that pass.

**Originality is a hard rule.** Borrow techniques, never content. Don't use Rain World's art, tiles, palettes, sounds, creatures, glyphs, region names or effect names, and don't mention the game in the app. All art and sound is made by code in this repo.

## The engine

**Recipe, not pixels.** A scene is saved as a seed, ordered strokes, painted densities, placed pieces, kept items, removal marks and mood values. Pixels are always rebuilt from that.

**Voxels.** 30 slices in three bands of ten: Front, Middle, Back. Beyond them, an automatic Far layer of sky and silhouettes. Two bytes per voxel cover tone, accent slot, accent strength and a motion class. Start with a 10 px cell and a world of about 720 × 540 art pixels (23 MB).

**Generators** are small pure functions built on six shared primitives: extrude, bevel, relief, sweep, scatter, agent. Each one:

- takes its randomness from a hash of seed, position and generator, never from a running sequence
- declares its maximum reach in pixels, so an edit rebuilds only the area it can affect
- gives exactly the same bytes in a partial rebuild as in a full one. This is the test that keeps the promise above

**Stage order:** masses, then pieces, erosion, thin members, drips, growth, cables, and tones last. Thin members come after erosion because wear chews poles into dashes.

**Baking** runs in a worker and refines in steps: a ghost in the same frame, lit mass within 100 ms, full dressing within 1 s. There is never a Render button.

**Drawing.**

- Sample slice `z` at `c + (p − c) × (1 + 0.003 × (z − 5))`, with `c` at 50% across and 33% down the view. Slice 5 never shifts. Look mode adds a small extra shift that grows with `z − 5`.
- Take the first solid slice, then march back toward the viewer along the light direction for shadow. The test averaged 20–24 texture reads per pixel.
- Cache that result and redo it only when the camera, light or scene changes. The per-frame pass then does only colour, haze and weather.
- About 240 art pixels on the short side, scaled by whole device pixels, nearest-neighbour, no smoothing.

**Colour.** Build palettes from about six swatches (sky, haze, near dark, sun, two accents), blended in OKLab and stepped into flat bands. Nobody edits a palette grid.

**Moving things** (strands, cables, fans, insects, drips) are drawn separately with their own depth, so nearer scenery hides them.

## The library

For the first complete version, all as parametrised generators:

- **8 materials** that differ in silhouette, not just texture
- **24 placeable pieces**: beams, trusses, pillars, grilles, windows, pipes, ducts, fans, wheels, tanks, stacks, engines, lamps, signs in an invented script
- **10 wear and growth effects**: drip, nibble, crust, sag, interior dark, ground cover, stalks, hanging roots, sprawlers, colonies
- **6 hanging things**: wire, cable bundle, hose, chain, cloth, lamp on a cord
- **3 biomes**, chosen for how different they are: **Bell Ravine** (vertical, hanging, awe), **Glasshouse Drift** (humid, overgrown, layered glass) and **Kiln Ward** (enclosed, lit from below, menacing)

A biome is a template: material weights, motif, growth, palette, light, weather and sound. Three excellent biomes beat six thin ones. The test for each: recognisable from a greyscale thumbnail.

## The experience

**First ten seconds.** No menu or tutorial. The app opens on a finished, moving scene with Build selected and one caption: "Drag to build". The first drag drops a mass that lights itself at once, then wears, grows moss and hangs roots.

**Five labelled tools** in a bottom dock:

| Tool | What a finger does |
| --- | --- |
| **Build** | Drag adds mass, tap adds a chunk. 8 live material swatches, 3 sizes |
| **Carve** | Drag removes mass, tap punches a hole. Clean or broken edge |
| **Grow** | Paint where and how much: moss, vines, roots, rust, drips |
| **Place** | Tap drops a piece from the library. Drag between two points hangs a cable or chain that swings and settles |
| **Mood** | Drag the sun, raise the water. Sliders for Overgrown, Ruined, Wet and Foggy; biome, time of day, weather |

**Undo**, **Redo**, **Again**, **Look** and **Share** are always in reach.

**The world responds to context.** A gap between masses gets a cable or walkway. An overhang drips and grows roots. An enclosed pocket goes dark and gets a lamp. A ledge at the waterline grows reeds. If a placed piece needs support, make the support. Never refuse or show red.

**Gestures.** One finger makes; two fingers pan and zoom. A stroke commits only after 8 px or 120 ms, so a pinch never leaves a mark. Two-finger tap also undoes. Press and hold picks up what's under the finger, with its depth. In Look mode, one finger looks around and the controls fade.

**Depth.** A labelled Front, Middle, Back control. The other bands dim to outlines while you work behind them. Also prototype dragging the control to fan the scene apart into sheets. It's unproven, so keep it only if it's clearer than the buttons alone. Never show 30 slices or a layers panel.

**Control over the generator.** Tap any generated item to **Keep**, **Swap** or **Remove** it. Removed things don't grow back. **Again** rerolls dressing only: here, this depth, or everywhere. "Show 4" offers four live variants. Shapes you drew and things you kept never move.

**Portrait is the main case**, with a tall slice of a wider world. Landscape shows more of the same world.

## Alive

At rest the scene should always be doing something quiet, just below the point where you'd name it. In order: hard-edged cloud shadows crossing sunlit surfaces, breathing haze, swaying growth and cables, dust hidden by nearer scenery, drips with a splash, flickering lamps, a few insects, and a rare event such as distant lightning or a passing bird.

Loops have different lengths so the scene never visibly repeats. Motion snaps to whole art pixels at 12–20 steps a second. Sound is synthesised, off until asked for, with one bed and a few spots tied to things you can see. Reduced motion stills it all, and there's always a visible Pause.

## Keep and share

Autosave after every stroke and reopen where they left off. Export a **Picture** (PNG at whole-number scale), a **Loop** (seamless 4–8 s MP4, encoded frame by frame, with a fallback where WebCodecs is missing) and a **Link** that opens the living scene with **Remix**, with the recipe compressed into the URL. Don't promise a live wallpaper; iPhones can't set one from a web page.

## Order of work

Keep it `hidden: true` in `meta.ts` until step 4 is done. Merge each step.

1. **One beautiful scene.** Renderer, palette, five materials, a few pieces, wear, growth, cloud shadow, haze, sway. No editing yet. Don't go on until it beats the second-pass images.
2. **Build and Carve** with partial rebuilds, undo and depth. Settle phone performance here.
3. **The library and three biomes**, with scene scoring.
4. **Grow, Place, Mood, Keep, Swap, Remove, Again.** Autosave. Unhide it.
5. **Full ambience and sound.**
6. **Share.**

At every step, take screenshots at 390 × 844 and in landscape, look at them properly, and write down what's weakest before fixing it. Judge them beside the second-pass images. Use several seeds, not just the best one.

If something has to give, cut from the end of this list: scene depth, touch feel, look, library size, ambience, sound, MP4.

## Done when

- Someone new makes a visible change they like within 10 seconds, and something they'd keep within a minute, with no instructions.
- 20 random seeds per biome all pass the scene rules, and none has a floating object or a cable tied to nothing.
- A partial rebuild matches a full rebuild byte for byte, across 200 random edits.
- Adding a chunk changes no dressing beyond the declared reach.
- Kept items survive 50 rerolls and every slider at both extremes.
- 100 two-finger pinches leave no marks.
- 60 fps is the target on a mid-range phone, and it steps down dust and haze before touch response. If you can't test on a real phone, say so and add `?debug=1` with frame time so I can.
- It passes the `DESIGN.md` §11 checklist, works at 320 px wide, with reduced motion, and with sound off.
- `npm run build` passes, the main chunk hasn't grown beyond the `meta.ts` entry, and the README has an entry.

Make the ordinary decisions yourself. Ask me only if something here turns out to be impossible or two parts of it conflict.
