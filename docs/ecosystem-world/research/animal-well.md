# Research: how Animal Well gets its look and its world

Researcher notes for Ebblight. Scope: techniques and principles we can build ourselves. Nothing here is a
licence to copy characters, creatures, names, glyphs, layouts or art (see the last section).

## 0. How to read this file

### 0.1 Evidence labels

Every claim carries one label so nobody mistakes a guess for a fact.

- **[D]** Developer statement (Billy Basso), from an interview, his PlayStation Blog post, his dev blog or
  his GDC 2025 talk. Unless noted, I saw it as search-result text, not the full page.
- **[R]** Community reverse engineering: the fan-made map editor on GitHub, which I could read directly.
  It shows data layouts and a re-creation of the game's shading (the variable naming suggests the shaders
  were decompiled from the game). It is not a developer statement and may be wrong in detail. Use it as
  evidence of *which class of technique* is used, never as code to port.
- **[C]** Critic, reviewer or wiki observation.
- **[U]** Unverified or low-reliability (vendor blogs, SEO pages). Listed only so nobody rediscovers it and
  trusts it.
- **[I]** My inference or my proposal for Ebblight.

Quotation marks reproduce wording as it appeared in search-result text, which sometimes paraphrases. Check
the original page before repeating any quote outside this project.

### 0.2 What could and could not be fetched

Network access was restricted. These hosts failed to resolve, so everything from them is search-result text
only: `blog.playstation.com`, `gamedeveloper.com`, `softwareengineeringdaily.com`,
`animalwell.blogspot.com`, `animalwell.wiki.gg`, `bossrush.net`, `thinkygames.com`, `medium.com`,
`hn.svelte.dev`. I did not attempt the remaining interview and review hosts after that pattern was clear;
they are also search-result text only.

Fetched in full: `en.wikipedia.org` (Animal Well article) and `github.com` /
`raw.githubusercontent.com` (fan editor source: `map.hpp`, `ambient.hpp`, `tile.hpp` and seven shaders).

Not obtained at all: the full text of Basso's PlayStation Blog rendering breakdown, the GDC Vault recording
of "Developing at 5mb per Year", the Software Engineering Daily transcript and the Wookash Podcast episode
on code architecture. Those four are the best primary sources. If a later agent gets network access, read
them first and correct this file.

No images were downloaded or viewed. All statements about colour and value are from text descriptions, so
section 2 gives *proposed* numeric targets, not measurements.

---

## 1. The rendering pipeline

### 1.1 Frame and engine facts

1. Internal resolution is 320x180, 16:9. The tile playfield inside it is 320x176 (see 3.1). [D, dev blog
   "Running at 240p"; confirmed on Steam by the developer and on PCGamingWiki; R for the playfield]
2. The low resolution was chosen at the start to limit scope. [D, PAX West 2023 interview]
3. Custom engine written from scratch in C++ with no engine and almost no libraries (one source names
   `stb_image` as the only one). Tools: Visual Studio, Aseprite, Reaper, Notepad. [D, GDC 2025 talk via
   attendee notes; Wikipedia]
4. Shipping size is about 33 to 40 MB. Basso credits the custom engine, low-resolution art, sparse music,
   procedural content and a binary (no text) data format, and says none of it was a deliberate size goal.
   [D, GDC 2025 via press reports]
5. The engine grew "on a per need basis" alongside the game; rendering systems were layered on over years.
   [D, AVForums interview]
6. The look is not one shader. Basso describes about 50 small separate techniques, and says the game "is
   doing a lot of small things that add up to the final result". [D, GDC 2025 via Sohu report; TechRadar
   quoting the PlayStation Blog]
7. Pixel budget argument: at a 4K output, each of the 320x180 game pixels has about 144 output pixels of
   GPU work behind it (3840x2160 / 320x180 = 144). The art is cheap, so the budget goes to per-pixel
   simulation and lighting. [D, Game Developer "Creature feature"]
8. Input latency: on PS5 the game feeds controller input to the GPU so a frame can be rendered with that
   same frame's input, without buffering. [D, PlayStation Blog]

### 1.2 Layers

9. "Animal Well is rendered in many different layers that all get composited together in fairly
   complicated ways." The blog post walks one scene through those layers to show how lighting is built
   before the final image. [D, PlayStation Blog]
10. The layers named across sources: far background art, background tiles, midground, foreground tiles,
    sprites/particles, light layers, and a fluid layer. [D paraphrased by Noisy Pixel; R]
11. Room tile data has exactly two tile layers (foreground and background), each 40x22 tiles. [R, `map.hpp`]
12. Each tile type carries flags that drive rendering as well as collision: four directional collision
    bits, `additive` (additive blend), `obscures` (hides what is behind), `blocks_light`, `has_normals`,
    `contiguous` / `self_contiguous` (joins neighbours), `hidden`, and a light-related UV flag. [R, `tile.hpp`]
13. A "visibility" buffer packs the coverage (alpha) of the foreground, midground and background tile
    layers into the channels of one texture. Later passes read it to decide what is exposed to light, what
    is occluded and where rim light goes. [R, `visibility.fs`]
14. A claim that the layers scroll at independent parallax rates appears in one vendor blog. Rooms do not
    scroll, so ignore it. [U, ArtStation vendor post]

What it contributes: depth in a flat single-screen room. Layers let the background be lit differently from
the foreground, let foreground cast onto background, and let big dim structures sit behind the play space.

### 1.3 Lighting

15. "All of the lighting in the game is actually dynamic." [D, Boss Rush PAX West 2023, paraphrased by the
    interviewer]
16. There are "probably four or five different ways that shadows are being cast". Named ones: foreground
    casting onto background, ambient shadow in crevices, and shadows thrown by a swinging hand-held light.
    [D, same interview]
17. Shadows come from the tile grid: tiles flagged as light blockers are the occluders ("dynamic shadows
    cast themselves based on tile intersections"). [D paraphrased by Noisy Pixel; R `blocks_light`]
18. Background art has hand-drawn normal maps, authored next to the colour art. A light moving across the
    background lights it differently depending on direction. Background shapes are lit "by the light
    sources defined in the layers in front of it". [D, PlayStation Blog; Game Developer 2022: "I'm using
    normal maps for the background art along with a ton of dynamic lighting stuff"; AVForums]
19. The light result is thresholded: "special care is also taken to threshold the colors to fit in with
    the rest of the pixel art". Lights tint the base art; they do not replace it. [D, PlayStation Blog;
    Unity Discussions thread]
20. Basso rejected stock engine lights because their smooth gradients clash with pixel art, and because in
    Unity you "fight against" built-in lighting. [D, as reported in Game Developer coverage and secondary
    summaries of his talk]
21. A rim-light shader was added about a year in, because until then the game "looked like an NES game,
    where the art wasn't that striking". This is the single change he credits for the look turning.
    [D, Game Developer "home-brewed engine"]
22. Up to 16 point lights are shaded per screen, each with a position and radius, each tested against the
    occlusion buffer. [R, `merge_bg.fs`]
23. The Lambert term against the background normal is quantised to about three levels. The shadow test is
    quantised to three levels (lit, half, dark). [R, `merge_bg.fs`]
24. Band edges are not hard lines. Where a value sits between two bands the shader picks by a checkerboard
    (x parity XOR y parity), so the boundary is a one-pixel dither. [R, `visibility_mask.fs`]
25. Shadow and light lookups are perturbed per pixel cell by a small hash jitter and by a slow sum-of-sines
    wobble over time, plus simplex-noise domain warp on the light mask. Result: band edges breathe slightly
    and never look like a vector circle. [R, `visibility_mask.fs`, `merge_bg.fs`]
26. Foreground sprites and tiles get: a constant base light, the light mask, the room ambient, and a rim
    term in the ambient colour that is switched on only where the visibility buffer says the pixel is an
    exposed edge and not deep in shadow. [R, `merge.fs`]
27. Each room points at one lighting profile (36 bytes): foreground ambient colour, background ambient
    colour, global ambient colour, fog colour (alpha = fog amount), colour gain (RGB), colour saturation,
    and "far background reflectivity" (how much lights affect the far background image). [R, `ambient.hpp`]
28. A final grade applies the room's gain as a per-channel power curve and scales saturation in HSV.
    [R, `color_correction.fs`]
29. Light spreading/bloom is cheap and pixel-friendly: a jittered 5x5 gather that takes the *maximum* of
    lit neighbours (a dilation, not a Gaussian), gated by a neighbour-count threshold; bloom input is the
    colour scaled by its own luminance, so only bright pixels contribute. [R, `light_blur.fs`,
    `bloom_darken.fs`]
30. I found no evidence of global illumination or light bounce. The look is analytic lights + occlusion
    buffers + per-room ambient + banding. [I, from 15 to 29]

What it contributes: light that behaves physically (direction, occlusion, moving shadows) while every lit
pixel still lands on a small number of values, so it reads as pixel art rather than as a filter over it.

### 1.4 Fluid: smoke and water

31. One layer is "dedicated to constantly running a Navier Stokes fluid simulation", used mostly for water
    and smoke. Basso calls it a "full screen Navier-Stokes fluid simulation". [D, PlayStation Blog; Game
    Developer]
32. It follows the classic GPU method (Stam's stable fluids, as written up in GPU Gems, 2004): separate
    render targets for velocity, pressure and divergence, updated by shaders each frame. [D, GDC 2025 via
    Sohu report; Noisy Pixel]
33. The player and objects inject into the velocity field and push smoke around. [D, interview summary]
34. The sim was tuned per platform, including Nintendo Switch. [D paraphrased by Noisy Pixel]
35. His own framing: "I have this high-fidelity physics simulation working, but it's being paired with
    this, in some ways, primitive pixel art." [D]
36. Reviewers single it out: smoke "can draw across the pixels and light them up independently". [C, WCCFTech]
37. Water rendering in the fan re-creation: below the waterline the scene above is sampled mirrored about
    the surface; the horizontal lookup is displaced by a sine ripple whose amplitude grows with depth; the
    result is tinted blue-grey and fades to black within roughly a third of the screen height. Each room
    stores a water level. [R, `water.fs`, `map.hpp`]

What it contributes: the one thing in the frame that moves continuously and unpredictably. It gives the
static room air, and it makes light visible (smoke catches it).

### 1.5 Background effects

38. Some backgrounds are not tile art. They are implicit geometry (signed distance fields) raymarched in a
    shader, with raymarched reflections. Basso notes this is expensive and leans on the GPU. [D,
    PlayStation Blog]
39. The far background is lit by the same foreground lights, scaled by the room's reflectivity value. [R]

What it contributes: scale. A huge dim shape behind a tiny room that brightens faintly when a light passes.

### 1.6 Output treatment

40. A scanline filter is on by default and can be switched off. It disables itself when the output is the
    native 320x180. There is also a reduce-flashing option. [C, Nintendo Life review; PCGamingWiki;
    SteamDeckHQ]
41. Players asked for a scanline strength slider; there is only the toggle. [C, Steam discussions]
42. Basso runs the game on a real CRT at 240p: the 320x180 image sits letterboxed inside 320x240. He
    accepted "a little letter boxing, and squashed aspect ratio". [D, dev blog]
43. Only 16:9 is supported; other aspect ratios get black bars. [C, SteamDeckHQ]
44. A Unity forum thread asks whether the sprites use reflective textures. The replies put the look down
    to a scanline-style effect, thresholded lighting and lights tinting the base art. Nothing found
    supports special reflective textures. [C, Unity Discussions]

What it contributes: the overlay binds crude sprites, smooth smoke and banded light into one surface, and
hides the upscale.

---

## 2. Colour and value

Text evidence only. No screenshots were examined.

1. The default state of the frame is dark. "A lot of things on screen are obscured by darkness, so any
   black tile could be hiding something." Darkness is a gameplay material, not an absence. [D, Game Developer]
2. Reviewers describe "muted neon pixels with cavernous blacks", a "dark and neon aesthetic" with "light
   sources serving as beacons of safety and guidance", and "dark atmospheres punctuated by flourishes of
   bright colors". [C, The Doodle People; Checkpoint Gaming; Console Crusade]
3. The base well is described as "dark blues, purples, and blacks"; one area as "painted in blue hues". So
   a room has one cool ambient family, and the saturated colour arrives through lights and living things. [C]
4. The palette is called "reduced", "striking and harmonious", tying varied areas together. [C]
5. Shapes are minimal. One review compares it to a maximalist Atari 2600 game, with grass and vines drawn
   as a few green lines and dots. Low detail per object, many objects. [C, Digital Trends]
6. Each room has its own grade: three ambient colours, a fog colour, gain and saturation (1.3 item 27).
   Area identity is therefore set by lighting data on top of shared tile art, not only by different tiles.
   [R; I]
7. Lights multiply and tint the authored colours and are then thresholded (1.3 item 19). The authored
   palette is small; the on-screen colour count is larger but banded. [D; I]
8. One vendor blog states 36 to 48 authored colours for the whole game, rigidly zoned by area. Nothing
   corroborates the number. [U]
9. Fan tools expose toggles for "fog of war and darkness" and "spot lights" separately. So darkness is its
   own pass over the room, distinct from the lights that cut into it. [R, MAXWELL readme]

### 2.1 Proposed targets for Ebblight [I]

To be checked by critics against the locked references, then corrected.

10. Value: with the player's organ dim, at least 60% of pixels at or within one step of palette black.
    The brightest value belongs to emitters only and covers under 2% of the frame.
11. Light pools: at most 3 per room at rest. A fourth appears only when something alive brings it.
12. Hue: one ambient hue family per room (the room profile), plus one emitter accent, plus whatever the
    creatures carry. If a room at rest shows more than 3 hue families, it is wrong.
13. Saturation lives in the light, not the masonry. Unlit brick, iron and verdigris stay near-neutral and
    take their colour from whatever shines on them.
14. Bands: 3 light levels plus black, dithered one pixel at the boundaries. No smooth radial gradient
    anywhere in the frame except smoke.
15. Decide early whether we snap the final colour to a palette (our pixel-room pipeline does, in OKLab) or
    only quantise the light term (what Animal Well appears to do). Snapping the light term keeps hue from
    albedo x light tint and gives richer colour per room; snapping the final colour gives a stricter,
    more graphic frame. Test both on the same room.

---

## 3. Rooms and map

### 3.1 The room

1. One room is one screen. The camera never scrolls; crossing an edge replaces the room. [C, Wikipedia
   "flip-screens"; Medium breakdown]
2. A room is 40x22 tiles of 8 px (320x176), two tile layers. That is 880 cells per layer. [R]
3. Each room stores a background id, a water level and a lighting profile index, plus position on the
   world grid. [R]
4. "The first thing that a screen does is establish mood." A room usually serves one purpose, and still
   foreshadows and hides something. [C, Medium breakdown]
5. Basso made "each room as dense as possible" and called the limit "a fun constraint". [D, Game Developer
   on the GDC talk]
6. A room that looks empty is a signal: reviewers learn that a featureless room is hiding something. [C]
7. Foreground overlap gives depth: "each 2D room has real depth thanks to layers of overlapping art that
   make some spaces feel huge". [C, Digital Trends]
8. Entering a room is a hard cut with no slide, as far as I recall; the sources confirm only that the
   camera is fixed per room. Verify before relying on it. [I]

Scale note for us: Ebblight rooms are 64x36 tiles of 5 px, 2304 cells, 2.6 times the cell count on the same
320x180 frame. Finer collision is free, but if we *compose* at 5 px the room turns to noise. Compose in
forms of 10 to 40 px and use the 5 px grid only for edges. [I]

### 3.2 The map

9. 16x16 rooms, 256 total, one seamless grid. The count is literal: a room id is one byte. Basso kept the
   limit on purpose to stop scope creep. [D, GDC 2025 via Game Developer; R `MapHeader` comment]
10. He designed "over 500 rooms" that were cut or changed beyond recognition, at least twice what shipped,
    and played through the whole map "five or six" times, reworking it each time a new item changed what
    was possible. [D, PC Gamer / GamesRadar reports]
11. The map is "tightly packed and contiguous": no long elevators, no teleports used as connective filler.
    "If there's a gap in the map, there's a good chance something is hidden there." [D, Video Games Are
    Good, PAX West 2023]
12. "Every room is, eventually, accessible to every other room." Puzzle clusters are designed so a section
    of the map can be played in isolation around one item. [D, Thinky Games interview]
13. Structure: a central region, four themed branches each ending at a large guardian animal holding one
    of four flames, and the flames return to a central room to open the ending. Branches are themed but
    not walled off from each other. [C, Wikipedia; reviews]
14. Order is open. He "avoided almost all the existing tropes" of the genre he knew. [D, Nintendo Life]
15. Travel aids arrive late and are diegetic: save points that set the return point, a hub room whose
    exits open as areas are found, and pipes that fling the player across rooms and double as puzzle
    parts. [C, wiki and guides]
16. The map file has world-wrap fields for the horizontal axis, and players describe the topology as
    wrapping. [R, `MapHeader`; C, Steam discussion]
17. The in-game map has no legend, and the means to annotate it (stamps) is itself a found item. Marking
    the map is the player's job. [C, reviews]
18. Secrets are layered for three audiences at once: "There's three layers to the game, and I'm always
    designing the game for three different people at any given point." Layer one is the main path; layer
    two is hidden collectibles and rooms; layer three needs a community. [D, Thinky Games; Wikipedia]
19. "I like to guide the player into thinking they fully understand something, and then reveal that they
    don't." [D, Game Developer]

### 3.3 Tools

20. The level editor lives inside the game and toggles on and off. Three modes are reported: a screen
    editor (paint tiles, assign entities), a world builder (place screens on the 16x16 grid) and a sprite
    editor (collision, animation, behaviour). Tools are Photoshop-like: eyedropper, paint bucket. [D, GDC
    2025 via Game Developer; mode names from Noisy Pixel, single source]

---

## 4. Animals and tone

### 4.1 How animals are drawn and moved

1. Two methods mixed: frame animation drawn in Aseprite and imported, and animation generated in code
   ("creative coding": particles and procedurally drawn geometry). [D, Game Developer]
2. Procedural animation began as a way to avoid drawing every state: a creature with many behaviours that
   reacts to every item is "a lot of frames of animation you need to draw". [D, interviews, including This
   Week in Videogames]
3. Side effect he kept: the more code-driven the motion, the more unsettling the animal. He pushed further
   into it for the largest creatures. [D, Game Developer; Wikipedia: he called the result "unsettling"]
4. Large creatures are built from several body segments and limbs animated independently by code, so they
   bend, reach and compress in ways no sprite sheet would. [D, Game Developer "haunting style"]
5. Something entering "from off screen feels very invasive and wrong". Because rooms are fixed frames, a
   creature crossing the frame edge is an event. [D, Game Developer "Creature feature"]
6. A claim that sprite animation runs at 8 to 12 fps inside the 60 fps loop comes only from a vendor blog.
   [U]

### 4.2 How animals behave

7. No combat and no weapons. Animals are hazards, puzzle parts or company, and the same species can be
   more than one of these. [C, GameSpot, Slant]
8. Each animal has behaviour for when the player is absent and a reaction for when the player arrives.
   Learning how each one reacts to you and to each item is the core skill. [C, review]
9. Reactions are specific and legible: one species chases on sight until you break line of sight, one sits
   calm until startled, one goes for any tool you use. [C, reviews]
10. Intent is withheld on purpose. "With any animal or creature I put in the game, I wanted players to be
    a little uneasy." "In real life I don't think there's really good and evil." [D, interviews; Nintendo Life]
11. Loud, bright items scare animals away or banish apparitions for a while. Light and noise are the
    player's only leverage. [C, Wikipedia]

### 4.3 Tone without text

12. No dialogue, no plot text, no stated goal. Only a few item-name bubbles. [C, Gameluster; Wikipedia]
13. Design rules he set himself: no standard weapons, limited resolution, no cutscenes; the environment
    carries all information. [C, Wikipedia]
14. Teaching is one unmistakable cue per screen: a blocked corridor, a glowing interactive thing, an
    animated prop. Loop: problem, simple tool, visual hint, experiment, reward. [C, Critical Videogame
    Studies]
15. His own label: "it's not a cozy game and it's not a horror game". He disagrees with "horror". [D, Time
    Extension]
16. Sound does half the work. Most of the game has no music: room tone, echo, water and animal calls.
    Music appears only for danger or a major event, so its arrival is itself a signal. [C, Nintendo Life,
    PC Gamer, Checkpoint Gaming]
17. He ties mood to the moving hand light: it swings and throws live shadows onto things, and he wants
    players "immersed in this space". [D, interview]
18. He wants players to go in knowing nothing. The world exists for its inhabitants; the player is a
    visitor. [D, Video Games Are Good; C]

---

## 5. Why the art direction is distinctive, and why it works at 320x180

1. The contrast is the style. Crude, low-detail authored pixels are paired with physically behaving light,
   smoke and water. Either half alone is ordinary; together they read as a real place seen through a small
   window. Basso names this pairing himself (1.4 item 35).
2. The low resolution pays for the simulation. A 320x180 frame is 57,600 pixels. Full-screen fluid, 16
   shadowed lights and raymarched backgrounds per pixel are affordable at that size on weak hardware. The
   same budget at 1080p buys almost nothing. (1.1 item 7)
3. Pixel art is treated as native, not retro. "I view pixel art as a style that is sort of native to the
   medium of video games": screens are grids, and most styles spend effort hiding it. No nostalgia quoting
   is needed. [D, Game Developer]
4. Light is forced onto the pixel grid. Thresholded bands, dithered edges and max-filter spread mean the
   lighting never looks like a soft modern filter laid over sprites. This is the difference from most
   "pixel art with 2D lights" games. (1.3 items 19 to 25)
5. Darkness does the composition. With most of the frame black, a few lit pools decide where the eye goes,
   and the low pixel count is hidden because unlit detail is never seen. Dark also carries the secrets. (2
   items 1 and 9)
6. A rim light turns silhouettes into objects. One exposed-edge highlight in the ambient colour separates
   foreground from background at one pixel wide, which is all the resolution allows. He credits this with
   fixing the "NES game" flatness. (1.3 items 21 and 26)
7. Few marks, many things. A vine is three pixels; the room has forty of them. Density comes from count
   and layering, not from rendering each object.
8. Every room has its own grade. A handful of ambient, fog, gain and saturation values per room gives 256
   rooms distinct air from shared tiles. (1.3 item 27)
9. One room is one composition. A fixed frame can be composed like a picture, lit like a set, and
   remembered by shape. Scrolling levels cannot be.
10. Motion comes from systems, not from animation frames: swinging lights, drifting smoke, rippling
    reflections, procedurally bending bodies. The room is still; the things in it are never quite still.
11. Restraint elsewhere. No text, almost no music, no combat. Nothing competes with looking and listening.
12. Many small techniques rather than one (1.1 item 6). The lesson is process: add one effect, judge it on
    screen, keep it only if the frame improves.

---

## 6. Mapping to our pipeline [I]

Our pixel-room prototype already has: a CPU bake to a G-buffer (albedo, emission, direction-to-open-air
normal, depth into wall), a jump-flood distance field, radiance cascades for static glow, analytic lamps
with stepped falloff and marched shadows, emitter-only bloom, and OKLab palette snap with Bayer dither.

1. Our static-glow GI goes beyond anything Animal Well is known to do. Keep it for the growths (light is
   food, so growth light should spill), but the Animal Well evidence says the *look* comes from strict
   banding and darkness, not from bounce. Do not let GI lift the blacks.
2. Their evidence agrees with our lesson: moving lights are analytic, per light, with banded falloff. They
   budget 16 per room; we have 8. Plan for 12 to 16 by making far or dim lamps skip the shadow march.
3. Add a room light profile: foreground ambient, background ambient, fog colour and amount, gain,
   saturation. 12 rooms, 12 profiles. Interpolate between a low-tide and a high-tide profile per room so
   the Ebb changes the air as well as the water.
4. Add a rim term in composite: foreground pixels whose open-air normal is defined and whose depth-into-wall
   is 0 or 1 get the room ambient colour, suppressed in full shadow. We already have both channels.
5. Add foreground-onto-background contact shadow: darken background pixels near foreground coverage using
   the distance field, banded and dithered.
6. Make band edges dither with a checkerboard or Bayer cell and add a per-cell jitter plus a slow wobble to
   lamp shadow lookups. Tie wobble amplitude to the existing `flicker` option so reduced motion turns it off.
7. Fluid: a stable-fluids grid at 160x90 (or 80x45 on weak phones): advect velocity, 8 to 12 Jacobi
   pressure iterations, advect a dye/spore density, render density as banded smoke lit by lamps. Inject
   velocity from the player, creatures, sluice currents and the tide front. Fallback if it costs too much:
   skip the pressure solve and drive dye with curl noise plus injected impulses.
8. Water: below the moving waterline, sample the lit scene mirrored about the surface with a depth-scaled
   sine ripple, tint it, and attenuate with depth. Flooded rooms then get darker with depth for free, which
   suits "darkness is where you hide".
9. Far background: bake a far layer per room (giant pump machinery, arches) with its own normals and a low
   reflectivity so lamps only hint at it. Code-drawn SDF shapes fit our no-image-files rule.
10. Output: optional scanline overlay at display resolution, off at 1x scale, with a strength setting
    (their players asked for one). Integer scale only.
11. Tile flags worth having from day one: blocks light, obscures (draws over actors), has normal, additive
    (glow), contiguous (auto-join edges).
12. Build the room editor into the game, toggled by a key, with eyedropper and fill.

---

## 7. Sources

Primary (developer), search-result text only:

- PlayStation Blog, Basso, "How Animal Well taps into PS5 hardware to elevate 2D pixel-art platforming" (2022):
  https://blog.playstation.com/2022/07/20/how-animal-well-taps-into-ps5-hardware-to-elevate-2d-pixel-art-platforming/
- Dev blog, "Running at 240p": https://animalwell.blogspot.com/2020_06_25_archive.html and https://animalwell.blogspot.com/
- GDC Vault, "Developing at 5mb per Year: The Making of 'Animal Well'" (GDC 2025):
  https://gdcvault.com/play/1035082/Independent-Games-Summit-Developing-at
- Game Developer, "Creature feature: The surreal pixel art and animation of Animal Well":
  https://www.gamedeveloper.com/art/creature-feature-the-surreal-pixel-art-and-animation-of-animal-well
- Game Developer, "Animal Well's haunting style owes much to procedural animation":
  https://www.gamedeveloper.com/art/animal-well-s-haunting-style-owes-much-to-procedural-animation
- Game Developer, "Why Animal Well's home-brewed engine was key to its success":
  https://www.gamedeveloper.com/design/why-animal-well-s-home-brewed-engine-was-key-to-its-success
- Game Developer, "The scratch coding and sharp constraints at the heart of Animal Well":
  https://www.gamedeveloper.com/programming/the-scratch-coding-and-discipline-at-the-heart-of-animal-well
- Software Engineering Daily, "Animal Well with Billy Basso":
  https://softwareengineeringdaily.com/2024/05/15/animal-well-with-billy-basso/
- Wookash Podcast, "Billy Basso on code architecture of Animal Well!":
  https://open.spotify.com/episode/03pQIozlWHn47tjYRWVS0f
- AVForums interview: https://www.avforums.com/threads/avforums-interviews-billy-basso-bigmode-games-mad-god.2508139/
- Boss Rush, PAX West 2023 interview:
  https://bossrush.net/2023/09/03/pax-2023-boss-rush-interview-with-animal-well-developer-billy-basso/
- Video Games Are Good, PAX West 2023 interview:
  https://www.videogamesgood.com/post/billy-basso-beautiful-pixel-platformer-animal-well-pax-west-2023-hands-on-interview
- Thinky Games interview:
  https://thinkygames.com/features/interview-how-animal-well-is-using-secrets-and-mysteries-to-be-a-different-kind-of-metroidvania/
- Nintendo Life, "I Avoided Almost All The Existing Tropes":
  https://www.nintendolife.com/features/i-avoided-almost-all-the-existing-tropes-peeling-back-the-layers-of-animal-well
- Time Extension, "The Making Of Animal Well":
  https://www.timeextension.com/features/best-of-2024-the-making-of-animal-well-2024s-most-unique-metroidvania
- This Week in Videogames interview:
  https://thisweekinvideogames.com/feature/animal-well-creator-talks-solo-dev-dunkey-and-diarrhea/

Reports on the GDC talk and cut content, search-result text only:

- Sohu (Chinese-language GDC report): https://m.sohu.com/a/873806284_628730/
- Attendee notes, "First Day at GDC": https://developeraspirations.com/posts/gdc-day-1/
- Noisy Pixel: https://noisypixel.net/animal-well-2024-indie-game-success/
- TechRadar: https://www.techradar.com/news/how-animal-well-uses-the-ps5-hardware-for-its-new-beautiful-metroidvania-world
- PC Gamer (cut rooms):
  https://www.pcgamer.com/games/action/animal-wells-solo-dev-casually-reveals-that-the-breakout-metroidvania-left-at-least-twice-as-many-rooms-that-are-in-the-game-on-the-cutting-room-floor/
- GamesRadar (file size):
  https://www.gamesradar.com/games/platformer/after-making-a-game-with-a-file-size-so-tiny-it-was-dwarfed-by-its-own-ps5-background-developer-of-hit-metroidvania-animal-well-says-i-didnt-do-anything-clever/

Fetched in full:

- Wikipedia, "Animal Well": https://en.wikipedia.org/wiki/Animal_Well
- Fan map editor (reverse engineering; read for structure, not for code): https://github.com/Redcrafter/Animal-Well-editor
- Fan overlay readme: https://github.com/Dregu/maxwell

Critic and community, search-result text only:

- PCGamingWiki: https://www.pcgamingwiki.com/wiki/Animal_Well
- Animal Well wiki, Map: https://animalwell.wiki.gg/wiki/Map
- Medium, "Animal Well is a Perfect MetroidVania: A Screen-by-Screen Breakdown":
  https://medium.com/@gatherer286/animal-well-is-a-perfect-metroidvania-a-screen-by-screen-breakdown-bb969ba57261
- Critical Videogame Studies, "Learning Without Text":
  https://criticalvideogamestudies.com/learning-without-text-how-animal-well-turns-metroidvania-tropes-into-a-subtle-tutorial/
- Thinky Games, "How Animal Well's invisible layers...":
  https://thinkygames.com/features/how-animal-wells-environmental-design-taps-into-our-need-for-puzzle-solving-satisfaction/
- Unity Discussions, "Animal Well Graphics breakdown":
  https://discussions.unity.com/t/animal-well-graphics-breakdown-reflective-textures-for-sprites/938047
- Steam discussions (240p on CRT, scanline requests, map topology):
  https://steamcommunity.com/app/813230/discussions/0/4365754151471083906/ ,
  https://steamcommunity.com/app/813230/discussions/0/4361250442644735639 ,
  https://steamcommunity.com/app/813230/discussions/0/4365754575398379518/
- Reviews: Digital Trends https://www.digitaltrends.com/gaming/animal-well-review-pc-steam-deck/ ;
  WCCFTech https://wccftech.com/review/animal-well-ps5/ ;
  Nintendo Life https://www.nintendolife.com/reviews/switch-eshop/animal-well ;
  PC Gamer https://www.pcgamer.com/games/puzzle/animal-well-review/ ;
  Checkpoint Gaming https://checkpointgaming.net/reviews/2024/05/animal-well-review-haunting-allure/ ;
  GameSpot https://www.gamespot.com/reviews/animal-well-review-going-deeper/1900-6418225/ ;
  Slant https://www.slantmagazine.com/games/animal-well-review/ ;
  SteamDeckHQ https://steamdeckhq.com/game-reviews/animal-well/ ;
  Gameluster https://gameluster.com/animal-well-review-aint-this-just-the-cats-pajamas/ ;
  Marooners' Rock https://maroonersrock.com/animal-well-pc-review/ ;
  The Doodle People https://www.thedoodlepeople.com/post/why-is-animal-well-so-popular

Low reliability, do not cite as fact:

- ArtStation vendor blog: https://www.artstation.com/blogs/retrostyle-games1/oA22B/animal-well-how-pixel-art-hides-an-entire-world
- bysolopreneurs profile: https://bysolopreneurs.com/billy-basso-founder-story/

---

## 8. What we should take (principles and techniques only)

1. 320x180 as a budget decision: cheap art, expensive per-pixel simulation.
2. A layered frame: far background, background tiles, midground, foreground tiles, actors, fluid, lights,
   each lit by its own rule.
3. All light dynamic and analytic, occluded by the tile grid, with several cheap shadow types combined
   (cast, contact, crevice ambient).
4. Light quantised to a few bands with one-pixel dithered boundaries. No smooth gradients.
5. Slight jitter and slow wobble on light and shadow edges so they feel alive.
6. A rim light on exposed foreground edges in the ambient colour.
7. Normal-mapped backgrounds so a passing light reveals form by direction.
8. A per-room lighting profile (ambient colours, fog, gain, saturation) as the main carrier of area identity.
9. A continuously running low-resolution fluid field for smoke and water that actors push and lights reveal.
10. Mirrored, rippled, tinted, depth-faded water.
11. Max-filter light spread and luminance-gated bloom rather than wide soft blurs.
12. Procedural far-background structures that respond faintly to foreground light, for scale.
13. An optional scanline overlay to unify the frame, with a strength control.
14. Darkness as the default state and as a gameplay material; a few light pools per room.
15. Saturated colour arriving mainly through light and living things over near-neutral dark surfaces.
16. Few marks per object, many objects, depth by overlap.
17. One room, one screen, one composition, one main purpose, plus a foreshadow or a secret.
18. A hard cap on room count, and a willingness to design two or three times that many and cut.
19. A contiguous map with no filler connectors; every room eventually reachable from every other; gaps in
    the map mean something.
20. A hub with themed branches that are not walled off; diegetic shortcuts opened late.
21. Replaying the entire map after each new mechanic and reworking rooms to fit.
22. Secrets in layers for different audiences, including some the player must map for themselves.
23. Creatures animated mostly by code from independent segments; frame animation only where it is cheaper.
24. Creatures with off-screen routines and specific, readable reactions to the player and to each tool.
25. Withheld intent: the player should never be sure what an animal wants.
26. Frame edges as stage wings: something entering from off screen is an event.
27. No text, no cutscenes, one clear visual cue per screen for teaching.
28. Near-silence as the baseline; music only as a danger or event signal.
29. Many small effects judged one at a time on the real frame.
30. An in-game, toggleable room and world editor.

## 9. What we must not take

1. The player character: a small round blob with dot eyes. Ours is a different animal with a different
   silhouette and a visible luminous organ.
2. Any of its creatures as designed: the ghost cat and other ghost animals, the dogs, chameleon, ostrich,
   seahorse, capybara, kangaroo, otters, the manticore, or any of their specific behaviours and set pieces.
3. Eggs, bunnies, animal statues, animal-head warp sculptures, lawn-ornament imagery, and any collectible
   scheme built on them.
4. Its item set and their uses: firecrackers, matches, bubble wand, disc, yo-yo, slinky, flute, lantern,
   and the telephone save point. A hand light that swings is a generic technique; a lantern item is theirs.
5. Its structure as a recognisable template: four flames from four guardian animals returned to a central
   room; the 16x16 grid; any room layout, puzzle or secret location.
6. Its map UI: stamps, pencil, the blank-map presentation, its HUD and menus.
7. Its symbols and writing: glyphs, wingding-style ciphers, murals, the title, the name "the Well", area
   names.
8. Its tile art, sprites, backgrounds, palettes as authored, and its signature blue-purple well look. Our
   rooms are brick, iron and verdigris in a waterworks, lit by living things.
9. Its code and data: no porting of the reverse-engineered shaders, no lifting of their constants, no use
   of dumped assets, and no running modding tools to extract or view assets. Section 1 uses the fan editor
   only to identify technique classes. Every constant in Ebblight is tuned by us on our own frame.
10. Its sounds and music.
11. Any screenshot, GIF or video frame as a paint-over base or a downloaded reference file.
