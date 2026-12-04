# Research: implementation techniques for Ebblight

Researcher notes. Scope: how to build the game in TypeScript + WebGL2 at 320x180 and hold 60 fps on a
phone. Two companion files cover what the reference games do and why: `rain-world.md` (cited here as
RW §x) and `animal-well.md` (cited as AW §x). This file decides how we build it and does not repeat them.

## 0. How to read this file

### 0.1 Evidence labels

- **[V]** Verified here. I ran it in this environment. Numbers are from this machine (0.3).
- **[C]** Read in our own code, `src/prototypes/pixel-room`.
- **[S]** Search-result text only. The page itself could not be opened.
- **[M]** From my own knowledge of a well-known paper or article. The URL is from memory and was not
  opened in this session.
- **[I]** My inference, estimate or decision for Ebblight.

### 0.2 What could not be fetched

Every page fetch failed with "host did not resolve": `rwmodding.github.io`, `gafferongames.com`,
`jason.today`, `chromium.googlesource.com`. After four hosts failed the same way I stopped fetching.
Nothing in this file comes from a fully opened external page. External claims are [S] or [M]. No images
were downloaded or viewed. If a later agent gets network access, the pages worth opening first are listed
in section 11 with the label "open first".

### 0.3 Test machine for [V] numbers

Intel Xeon 2.30 GHz VM, 4 cores. Node 22.23.5. Playwright 1.63.0 with its bundled Chromium, launched with
`--use-gl=angle --use-angle=swiftshader --enable-unsafe-swiftshader --ignore-gpu-blocklist`. WebGL2
renderer string: `ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero)), SwiftShader driver)`.

- CPU numbers: one core, typed arrays, no allocation in the loop, median of 300 or more runs after warm-up.
- Phone planning rule [I]: multiply CPU numbers by 4. This is an assumption, not a measurement.
- GPU numbers are from a software rasteriser. They rank the passes correctly by fragment work. They say
  nothing about pass overhead on a phone GPU. Nobody has measured this project on a phone (section 7).

---

## 1. The existing pipeline (`pixel-room`): reuse, change, limits

### 1.1 What it does, exactly [C]

One room, 384x216, 48x27 tiles of 8 px. Every frame runs 23 full-screen passes:

| # | Pass | Target | Work per texel |
| --- | --- | --- | --- |
| 1 | scene | 384x216 RGBA16F | radiance = static emission (4 flicker groups in the shader) + dynamic emission + "sky" layer as a dim area light + one bounce (albedo x last frame's irradiance, for wall pixels less than 2.5 px deep). Alpha = "is a surface" (sky, solid, or emitting) |
| 2 | JFA init | RG16I | seed = own coordinate where scene alpha is set |
| 3-12 | jump flood x10 | RG16I ping-pong | 9 integer fetches each. Steps 256,128,64,32,16,8,4,2,1,1 |
| 13-17 | radiance cascades x5 | about 384x216 RGBA16F each | one ray per texel, up to 40 steps of 2 fetches, then 16 fetches to merge with the cascade above. Probe spacing 2 px at cascade 0, 4 rays per probe, x4 rays and x4 reach per level (reach 2, 10, 42, 170, infinity px) |
| 18 | resolve | 192x108 | average 4 rays per probe, blend 60% with last frame |
| 19 | composite | 384x216 RGBA16F | albedo x (ambient + GI + lamps) + emission. Up to 8 lamps, each with a marched shadow of up to 72 fetches per pixel. Stepped falloff (6 bands) with Bayer dither |
| 20-22 | bloom | 96x54 | extract from emitting pixels only (alpha flag), 9-tap blur H and V |
| 23 | grade | canvas | luminance tonemap, 32x32x32 LUT to two palette colours + 4x4 Bayer pick, debug views |

Other facts that matter:

1. Static G-buffer, baked on the CPU once: `albedo` (sRGB), `emis` (rgb + alpha = flicker group << 6 |
   strength 0..63), `aux` (r,g = direction to open air, b = depth into wall in px, a = layer: 0 sky,
   1 back wall, 2 solid, 3 decoration).
2. Dynamic layer: two 384x216 RGBA8 buffers (albedo, emission) cleared, drawn on the CPU and uploaded whole
   every frame. Emission alpha = mode << 6 | strength, mode = seen and lights / seen only / lights only.
3. Rock is lit "from the air next to it": irradiance is sampled 1.5 to 5.5 px out along the baked normal
   and fades with depth (`exp(-depth * 0.22)`). The back wall takes half the light.
4. The simulation runs at a fixed 120 Hz, frame time clamped to 0.1 s. Rendering uses the latest state
   with no interpolation.
5. Palette: 58 colours in 11 ramps. The LUT picks the nearest colour and a second colour within OKLab
   distance 0.16, with a dead zone so flat areas do not speckle.
6. Canvas stays at native resolution and is scaled by CSS with `image-rendering: pixelated`, at a whole
   number of device pixels when it fits.

### 1.2 Measured limits [V]

**Whole frame, headless Chromium (SwiftShader), 384x216, everything on:** 14 to 15 fps free-running,
about 66 ms per frame.

**Per pass.** `gl.finish()` does not block in this setup and `EXT_disjoint_timer_query_webgl2` is not
exposed, so I timed each draw with a 1x1 `readPixels` after it. That adds about 0.45 ms per pass (the
three 96x54 bloom passes cost 0.47 to 0.50 ms each, which is almost all sync cost). "Net" subtracts it.

| Pass | ms with sync | ms net | Share of net |
| --- | --- | --- | --- |
| scene | 2.33 | 1.9 | 3% |
| JFA init | 0.56 | 0.1 | 0% |
| jump flood x10 | 26.74 | 22.2 | 36% |
| cascade 4 (far) | 3.49 | 3.0 | 5% |
| cascade 3 | 7.71 | 7.3 | 12% |
| cascade 2 | 7.17 | 6.7 | 11% |
| cascade 1 | 5.30 | 4.8 | 8% |
| cascade 0 (near) | 4.73 | 4.3 | 7% |
| resolve | 0.61 | 0.15 | 0% |
| composite (3 lamps) | 9.10 | 8.6 | 14% |
| bloom x3 | 1.46 | 0.1 | 0% |
| grade | 2.30 | 1.85 | 3% |
| **total** | **71.5** | **about 61** | |

7. 79% of the frame is the static light solve (jump flood + cascades). It is recomputed every frame even
   though walls and static emitters do not move. This is the first thing to fix.
8. The composite pass is next (14%), and its cost is the lamp shadow march.

**CPU side:**

| What | Result |
| --- | --- |
| `bakeRoom()` 384x216, first call in the browser | 75 to 98 ms (the fps label reports it) |
| `bakeRoom()` warm, Node | 29 ms |
| `buildPaletteLUT()` 32x32x32 | 95 to 115 ms. More than the bake. It sorts 58 distances for each of 32,768 cells |
| Upload of both dynamic layers (2 x 331,776 bytes) | 0.1 ms per frame in total |
| JS per frame (about 8 sim steps at 120 Hz + one draw, at 15 fps) | 0.5 to 0.7 ms |
| The 7x7 blur for normals, 320x180, as written (49 taps) | 6.4 ms |
| Same blur done separably (7 + 7 taps) | 1.0 ms |
| Chamfer distance inside and outside walls, 320x180 | 0.84 ms |

**Reproducibility:** with `requestAnimationFrame`, `performance.now` and `Math.random` replaced by driven
versions, three separate runs of 120 frames gave bit-identical PNGs at frames 40, 80 and 120. The GPU path
under SwiftShader is deterministic, so exact image comparison between rounds is possible. With Playwright's
own `page.clock` and nothing else, two runs gave different frames (time keeps flowing unless paused, and the
frames before the pause differ). See section 8.

**Hard limits in the code [C]:** one room, baked from a module constant; static textures uploaded once
with no way to swap them; 8 lamps; emission strength 0..63; 4 flicker groups; 5 cascades; 40 ray steps;
lamp shadow 72 steps of 1.5 px (beyond 108 px the step grows); jump flood step list fits up to 512 px;
tile-only collision with one-way planks; no water, no layers in front of the player; light never crosses
the screen edge.

**Not measured:** any phone. Any count of lamps above 3. Treat every phone number in this file as [I].

### 1.3 Reuse without change [I]

1. All GL plumbing in `gfx.ts`: the full-screen triangle from `gl_VertexID`, `program` / `texture` /
   `target` helpers, the uniform cache, `dispose`, and the context-lost handling in `index.ts`.
2. The G-buffer idea and its three static textures, including "direction to open air" and "depth into
   wall". RW §8.8 items 33 to 36 show the same depth channel can also give cheap lamp relief and creature
   shadows.
3. The scene pass, jump flood, cascade trace and merge, and resolve shaders. They are correct and
   resolution-independent apart from two constants.
4. Lamps as analytic lights with stepped, Bayer-dithered falloff and a short halo. Keep the rule from the
   brief: small moving emitters never feed the cascades.
5. Emitter-only bloom (the alpha flag in the HDR target), the luminance tonemap, and the OKLab
   two-colour palette snap with its dead zone.
6. The dynamic layer and its three emission modes.
7. `hash2`, `vnoise`, `fbm`, `pick(ramp, i)`, and the bake order: occupancy, organic edges, depth,
   normals, paint by material, decorations.
8. The local tone-grid then outline pass used to draw the player (section 2.8).
9. The verlet point, `constrain()` and the pendulum, as the seed of the body code (section 2.2).
10. `fit()` (whole-number scaling), the fixed-step accumulator, the debug view switch.

### 1.4 Must change [I]

1. **Size.** `W`, `H`, `TILE`, `COLS`, `ROWS` become 320, 180, 5, 64, 36. Cascade targets become 320x180,
   320x180, 320x184, 320x192, 320x192 (296,960 rays per solve, down from 420,864). Bloom becomes 80x45.
   Every art constant in `bakeRoom()` that assumes 8 px tiles goes.
2. **Rooms as data.** `bakeRoom(room, tideRange)` returns the three layers plus CPU copies the game needs:
   pixel solid mask and signed distance (57,600 bytes each). The pipeline gets `setRoom(layers)`: three
   `texSubImage2D` calls (691,200 bytes), one jump flood, and a history reset.
3. **Stop solving static light every frame.** Section 7.3.
4. **Lamps.** 8 marched lamps do not cover a room full of glowing animals. Section 7.4.
5. **Emission groups.** "Light is food" needs each growth patch to dim as it is eaten. Repack so each
   emitting pixel names one of 16 groups, and drive gain and flicker per group from uniforms
   (`u_groupGain[16]`). Do not rebake or re-flood when a patch dims.
6. **Aux packing.** `aux.a` uses 2 of 8 bits. Use the rest: bit 2 = draws in front of creatures (pipes,
   gratings: the hiding places of RW §8.8 item 35), bit 3 = takes caustics, bits 4-7 spare. For air
   pixels, put distance to the nearest solid in `aux.b` (it is 0 today). One channel then holds a signed
   distance field split by layer, at no extra texture cost.
7. **Dynamic layer flags.** `dAlb.a` is only 0 or 255 today. Use it: 0 = empty, otherwise bits 0-3 = a
   16-step facing direction (0 = flat), bit 4 = wet or glossy, bit 5 = thin (membrane, lets back light
   through). The composite can then rim-light creatures from the lamp side (AW §1.3 item 21 calls rim
   light the single change that turned that game's look).
8. **No garbage per frame.** Today `drawPlayer` allocates a 32x32 grid, `parts.filter` allocates per tick,
   `lamps()` allocates arrays per frame. Preallocate everything.
9. **No `Math.random`, no wall clock in the sim.** Section 4.1.
10. **Bake speed.** Separable blur, and build the palette LUT once at boot with a top-6 selection instead
    of a full sort. Twelve rooms baked up front at today's cost would be about 12 x 30 ms warm on this
    machine, so on a phone [I] 1.5 s plus the LUT. Bake the start room and its neighbours first, the rest
    in idle slices.
11. **Water, mist, layers in front, light across room edges.** Sections 5, 6, 7.5.

### 1.5 Decision: the Ebblight frame [I]

Every frame (5 passes):

1. CPU: clear and draw the dynamic layer; update the water surface row and the mist grid.
2. Upload: 2 x 230,400 bytes (dynamic), 160x1 (water surface), 64x36 (mist, only on the ticks it changes).
3. `composite`: G-buffer + dynamic layer + irradiance + lamps + water + mist, to HDR.
4. `bloom`: extract, blur H, blur V at 80x45.
5. `grade`: add reflection in water, tonemap, palette snap, to the canvas.

Amortised (2 to 3 passes on most frames):

6. `scene` + cascades + `resolve`, spread over 3 frames: frame A scene + cascades 4 and 3, frame B
   cascades 2 and 1, frame C cascade 0 + resolve. GI updates at 20 Hz. Static emitters only flicker
   slowly, and resolve already blends over time.

On entering a room only:

7. Three static uploads, jump flood (10 passes), one full cascade solve with history blend at 0.

Estimated cost in SwiftShader from the table above, scaled by 0.694 for the pixel count: about 14 ms per
frame against 42 ms if the old pipeline were only resized. That also makes captures 3 times faster.

---

## 2. Procedural creature animation in a pixel raster

RW §1 is the reference for how Rain World does it. In short: a body is a few physics points the AI drags
along; legs and skin are drawn afterwards so the motion looks earned. The decisions below turn that into
code at our scale, where the player is about 5 px wide and a limb is one pixel thick (RW §8.1).

### 2.1 Two layers per creature [I]

1. **Sim body.** 1 to 4 "chunks" (circles with a radius and a mass) joined by distance bonds. It collides
   with tiles and water, and it is all the AI, combat and saving ever see. It runs every tick, on screen
   or not.
2. **Cosmetic rig.** Spine chain, legs, fins, feelers, eyes, glow. Derived from the chunks. It runs only
   for creatures in the visible room, never writes back to the sim body, and uses its own random stream.
3. This split is what makes off-screen simulation cheap (section 4) and keeps the sim deterministic.

### 2.2 The base primitive: chunk + bond

4. Position verlet [M: Jakobsen, "Advanced Character Physics", GDC 2001; S]. Per tick:
   `x' = x + (x - xPrev) * drag + a * dt * dt`. Then relax bonds 3 or 4 times. Then project out of solids.
5. Bond between a and b with rest length L: `d = |b - a|`, `c = (d - L) / d * stiffness`,
   `a += (b - a) * c * wa`, `b -= (b - a) * c * wb`, with `wa = mb / (ma + mb)`. The mass ratio decides
   who drags whom (RW §8.2 item 5). `pixel-room` already has the equal-mass version in `constrain()`.
6. One-sided bonds give three more tools from the same code: "not closer than" (collision between two
   animals), "not farther than" (a bite or a carried item), and a bend limit. For two segments of length
   L, keeping `|p[i+2] - p[i]| >= 2 * L * cos(maxBend / 2)` limits the bend at joint i+1.
7. Tile collision: use the baked signed distance. If `sdf(p) < r`, move p along the gradient by
   `r - sdf(p)` and remove the velocity into the wall. One lookup per chunk. Friction is a scale on the
   tangential part of `x - xPrev`.
8. Known weakness [S]: with more than 2 or 3 linked points, fixing one bond breaks another; more
   iterations hide it. Keep sim bodies at 4 chunks or fewer and chains at 12 points or fewer.
9. Cost [V]: 40 chains of 10 points, 4 iterations, tile test: 22 microseconds per tick.

### 2.3 Chains: two kinds

10. **Verlet rope**, for anything that hangs or trails and should react to gravity, draught, water drag and
    being brushed past: tails, feelers, hanging growth, weed, the ends of fins.
11. **Follow-the-leader chain**, for spines of anything that swims or slithers. No velocity:
    `p[i] = p[i-1] + normalize(p[i] - p[i-1]) * L`, then clamp the turn between neighbouring segments to
    25 to 35 degrees. The head moves; the body follows its path. Add a small sine to the head's heading
    with a phase that advances with speed and the travelling body wave appears on its own. Cheaper and
    much easier to control than a rope [M: a widely used hobbyist technique; no single source].
12. Rule: a chain attached to a sim chunk is pinned at that chunk each tick (as the scarf is pinned in
    `pixel-room`).

### 2.4 FABRIK, for limbs with 3 or more bones [S, M]

13. Aristidou and Lasenby, 2011: no angles or matrices, each joint is found by "locating a point on a
    line". Two sweeps per iteration: put the tip on the target and walk back to the root restoring bone
    lengths, then put the root back and walk out to the tip [S].
14. If the target is farther than the total length, skip the solver and lay the chain straight at it.
15. It starts from last tick's pose, so 2 or 3 iterations per tick are enough. A secondary source says 2
    to 4 for short chains [S].
16. Use for: reaching tentacles, necks, long many-jointed legs. Add a bend-side preference by nudging
    joints toward a "pole" point before the sweeps.
17. Cost [V]: 24 limbs of 4 bones, 3 iterations: 8 microseconds.

### 2.5 Two-bone IK, for every ordinary leg [V for the code path]

18. Closed form, one square root and no trigonometry. Hip H, foot F, bone lengths a and b:
    `d = clamp(|F - H|, |a - b| + e, a + b - e)`, `u = (F - H) / |F - H|`,
    `p = (a*a - b*b + d*d) / (2*d)`, `h = sqrt(max(0, a*a - p*p))`,
    `knee = H + u * p + perp(u) * h * side`. `side` (+1 or -1) is the bend direction, fixed per leg.
19. Keep `e` at about 0.3 px so a leg never goes fully straight and pops [S: The Orange Duck, "Simple Two
    Joint IK", makes the same point].
20. Cost [V]: 120 legs in 2 microseconds.

### 2.6 Gait: feet plant, the body follows

RW §1.3 and §1.4 give Rain World's version: the body is driven, limbs are "told to keep up", each limb
has an ideal point, a temporary point and a current grip, and tests one random sample per tick. Our
version at 5 px tiles [I]:

21. Each foot has a **planted** world position and a **home**: hip position plus a stride offset in the
    travel direction, then snapped to the nearest surface. The snap is one lookup:
    `home -= gradient(sdf, home) * sdf(home)`. It works for floors, walls and ceilings alike, so climbers
    need no special case.
22. A foot **steps** when `|planted - home| > 0.6 * reach`, or it is over-stretched, and no other foot in
    its group is in the air. Target = home + body velocity x step time (so it lands ahead, not behind).
23. A step takes 5 to 8 ticks, follows a straight line plus a lift of 1 to 3 px at the middle, and gets
    shorter in time and longer in distance as speed rises.
24. Groups: two legs alternate; four legs move as diagonal pairs; six as two tripods [S: course notes say
    most insects use a tripod gait for faster movement]; many legs as a wave with a fixed phase step per
    pair. From RW §8.2 item 7: the longest-held grip releases first, and a little unevenness is good.
25. The body is then adjusted to look carried: ride height = mean planted foot height minus a constant,
    through a spring (2.7); pitch from front feet versus hind feet; a 1 px dip when a foot lands.
26. If a planted foot would exceed its reach, the body is held back for that tick. That one rule is what
    gives weight.
27. Footing as a number (RW §8.2 item 6): count planted feet over total. Below a threshold the animal
    stops being driven and falls as a rag doll. Currents, hits and drops all work by breaking footing.
28. Sight line for the player: a wind-up pose before any lunge (2 to 6 ticks). Telegraphing is a design
    need, not decoration.

### 2.7 Springs for everything secondary

29. **Second-order follower** [M: t3ssel8r, "Giving Personality to Procedural Animations using Math"; S for
    the parameter names]. Output y chases input x with three knobs: frequency f, damping z, initial
    response r. Constants: `k1 = z / (pi * f)`, `k2 = 1 / (2 * pi * f)^2`, `k3 = r * z / (2 * pi * f)`.
    Per tick: `y += T * yd; yd += T * (x + k3 * xd - y - k1 * yd) / k2s`, with
    `k2s = max(k2, T*T/2 + T*k1/2, T*k1)` for stability. r below 0 gives anticipation, r above 1
    overshoots. One function drives head look-at, ride height, squash, fin lag and glow level.
30. **Exact damper** [S: The Orange Duck, "Spring-It-On"]: `x = lerp(x, goal, 1 - 2^(-dt / halflife))`.
    Frame-rate independent. Use it wherever "ease toward" is wanted, with the half-life as the tuning unit.
31. Squash and stretch: a scale spring fed by vertical acceleration, as `pixel-room` does on landing.
32. Signs of life that cost nothing: breathing (radius +0.3 px on a slow sine), head turning to whatever
    the AI attends to, feelers twitching when a sound is logged, glow pulsing with mood (RW §8.8 item 41).

### 2.8 Rasterising: thick lines, polygons, outline

33. Draw each creature into a shared scratch **tone grid** (one byte per pixel, at most 64x48), in local
    coordinates relative to the creature's root rounded to a whole pixel. Tones are roles (shadow, mid,
    light, belly, organ), not colours. A per-species ramp turns tones into palette colours at blit time.
    Individuals vary by ramp and proportions from their seed.
34. **1 px lines:** Bresenham, then drop the corner pixel of any L-shaped triple, so diagonals stay one
    pixel wide [M: the "pixel perfect" rule used by pixel editors].
35. **Thick lines and limbs (2 to 6 px):** tapered capsule. For each pixel centre in the bounding box,
    `h = clamp(dot(q - a, b - a) / |b - a|^2, 0, 1)`, radius `r = mix(ra, rb, h)`, inside if
    `|q - a - (b - a) * h| < r`. For widths under 3 px, snap the end points to half pixels first, or the
    width flickers between 1 and 2 as the limb moves.
36. **Bodies:** the union of tapered capsules along the spine, radii from a per-species profile (a list of
    6 to 10 numbers). The same test gives shading for free: pixels within 1 px of the capsule edge are
    "edge" tones, upper edge light, lower edge dark.
37. **Polygons (fins, jaws, membranes):** convex triangles and quads with three or four edge functions per
    pixel and a top-left fill rule, so shared edges neither gap nor double [M: Pineda 1988; Giesen's
    rasteriser notes].
38. **Small parts (eyes, teeth, 3 px discs):** hand-written bit patterns. A computed 3 px circle looks
    wrong; a stamped one does not.
39. **Outline pass:** every empty grid cell with a filled 4-neighbour takes the outline tone, exactly as
    `drawPlayer` does now. Options per species: near-black body and outline with one emissive organ
    (RW §8.8 item 41), or a darker tone of the neighbouring body colour. The player is the exception: its
    outline has to stay readable in the dark (RW §8.8 item 38), so give that outline a faint "seen only"
    emission instead of relying on light falling on it.
40. **Organs last:** glow pixels are written after the outline as "seen only" emission. The light they
    cast is a lamp (7.4).
41. **Stability rules.** Round the root, not the parts. Where a part sits near a half-pixel, only move it
    when it passes 0.6 px off, not 0.5, so it does not flicker. Mirror by flipping local x for rigid
    parts; never mirror world-space chains.
42. **Order.** Back to front by a per-species layer number. Static pixels flagged "in front" (1.4 item 6)
    win in the shader, so an animal can pass behind a grating.

### 2.9 Costs and budget

43. [V] 30 creatures, each 6 tapered capsules into a 32x24 grid, outline, blit to the two layers: 148
    microseconds. Clearing both 320x180 layers: 7 microseconds.
44. Budget [I]: at most 8,000 dynamic pixels per frame and 40 drawn creatures per room. On a phone, by the
    x4 rule, about 0.6 ms.

### 2.10 Which tool for which body [I]

| Body plan | Sim body | Cosmetic |
| --- | --- | --- |
| Tiny flyer or swimmer, 2 to 4 px | 1 point, boids (3.6) | 2 poses toggled by vertical acceleration; one glow pixel |
| Grazer, 6 to 10 px | 1 or 2 chunks | 2 to 6 legs with two-bone IK and gait; feeler ropes; body as 2 or 3 capsules |
| Long swimmer, 20 to 40 px | head chunk + 1 or 2 more | follow-the-leader spine, fin ropes, jaw polygon |
| Climbing hunter, 20 to 40 px | 2 or 3 chunks | 4 to 8 legs, gait with surface-snapped homes, head on a second-order follower |
| Reaching ambusher | 1 anchored chunk | FABRIK arms, tips seek grips by the RW §1.4 sampling rule |
| The player, about 5 x 8 px | 2 chunks | one-pixel limbs with two-bone IK, one trailing rope part if the design has one, organ on a spring |

---

## 3. Ecosystem AI

RW §2 describes Rain World's design: a coordinator with plug-in modules, a utility comparer with a bias to
keep going, a one-way relationship table, soft visibility, "ghost" memory of lost targets, and per-body
path maps. Search results this session confirm the outline [S]: relationship types such as Eats, Afraid,
Attacks, Ignores, Pack, each with a float intensity; a threat tracker fed by Afraid and a prey tracker fed
by Eats and Attacks; six personality traits per individual. The decisions below are ours.

### 3.1 Shape and rates [I]

1. Per creature, per tick: `sense -> remember -> decide -> steer -> drive the body`. Only the last two run
   every tick.
2. Sense and decide run at 10 Hz per creature, on tick `(id + tick) % 6 == 0`, so the load is flat.
3. Path planning runs when the goal changes, at most twice a second.
4. State is struct-of-arrays in typed arrays, capacity 256 creatures: position, velocity, room, species,
   behaviour, four needs, target id, seed.

### 3.2 Needs and utility

5. Needs, each 0..1: **hunger** (rises with time, falls on eating), **threat** (from senses and memory),
   **tide** (how soon this animal's current ground becomes illegal for its body type, plus distance to
   refuge: RW §8.4 item 17), **rest**. Optional fifth: **light drive**, positive for grazers, negative
   for ambushers.
6. Each behaviour has a score: `urgency(need) * opportunity * speciesWeight`. Urgency is a response curve,
   not a straight line: `hunger^2` so mild hunger loses to anything, a logistic for threat so it snaps on.
   Curves and "considerations multiplied together" are the core of Dave Mark's utility systems [S for the
   existence and outline; M for the detail].
7. Inertia: the current behaviour gets +0.08 to +0.15, and a minimum hold of 0.5 s. Without it animals
   dither (RW §2.3).
8. Starting behaviour set: graze or hunt, flee, hide, go to refuge, rest, wander, investigate.
9. Species character is the weights and curves, stored as data.
10. Cost [V]: 240 creatures, 6-way scoring, with feeding and room moves: 11 microseconds per tick.

### 3.3 Relationship matrix

11. Two byte tables indexed `[observer species][target species]`: type and intensity (0..255). One-way:
    A eats B does not imply B fears A.
12. Types we need: ignores, eats, afraid, rival, uneasy (keeps distance), curious, pack.
13. Filters applied each decision, cheap multiplies: hunger scales "eats"; target size or group size can
    flip "eats" to "uneasy"; a full mouth cancels "eats"; and **target glow scales everything**, because a
    target that cannot be seen is not in the table at all.
14. Per-individual memory overrides the table for one target ("this one hurt me").
15. Individuals: three base traits from the seed (bold, energetic, aggressive), a weak link to looks
    (RW §8.4 item 16).

### 3.4 Senses

16. **Light at a point** has to exist on the CPU. Reading the GPU back every frame is too slow and
    asynchronous. Decision: a 64x36 light grid per room. Static part: flood from each emitter group with
    a falloff of about 0.86 per tile, blocked by solid tiles, scaled by the group's current gain.
    Dynamic part: lamps added analytically with a tile line-of-sight test. Cost [V]: flood for 12
    emitters 34 microseconds; recompute at 2 Hz or when a group's gain moves by 5%.
17. **Sight.** `stimulus = (targetGlow + lightAt(target)) * size * (0.4 + 0.6 * moving) * cone(angle)
    / (1 + (dist / d0)^2)`, zeroed if the tile line of sight is blocked, and scaled down across the water
    surface. Line of sight is a DDA walk on the tile grid [M: Amanatides and Woo 1987]. Cost [V]: 200 rays
    in 5.5 microseconds.
18. **Awareness, not a switch.** Each observer keeps a level per remembered target:
    `a += (stimulus - leak) * dt`. Thresholds: 0.3 turn the head, 0.7 investigate, 1.0 pursue. The head
    turn at 0.3 is what tells the player they are being noticed. Thief used the same idea of graded
    awareness fed by light and sound [S for the game's use of senses; M for Leonard's article].
19. **Sound.** Events `{x, y, loudness, kind, tick}` in a per-room list. Hearers within
    `loudness * hearing` get a memory entry with a position error that grows with distance. Halve through
    a wall, quarter across the water surface. Splashes are loud.
20. **Pressure sense for water hunters.** Any body moving faster than a threshold in water is detected
    within a radius, light or no light. Underwater the way to hide is to hold still; in air it is to go
    dark. That gives the player two different rules (RW §8.3 item 11).
21. Species should differ mainly by which senses they have.

### 3.5 Memory

22. Per creature, 1 to 4 **ghosts** `{target id, last seen position, velocity, tick, confidence}`. While
    the target is seen the ghost sits on it. When sight is lost the ghost keeps moving, slower than the
    real target, along its last heading and then along the path field toward where that target type
    usually goes; confidence decays. The hunter chases the ghost. Dimming and turning behind cover then
    works as a real trick (RW §8.3 item 12).
23. Spatial memory: home den, 2 or 3 known feeding sites, and a small decaying "bad place" score per room
    node.

### 3.6 Flocking for small flyers and swimmers

24. Reynolds' three rules [S]: separation, alignment, cohesion. Add: avoid walls by steering along the
    signed-distance gradient when `sdf < 12 px`; seek light or food; flee a threat with twice the weight
    and let alignment carry the panic through the flock.
25. Neighbours: with 40 or fewer per room, test all pairs. Cost [V]: 40 boids 4.5 microseconds, 120
    boids 48 microseconds. No grid needed until above about 200.
26. Use the nearest 6 or 7 neighbours rather than everything within a radius; real flocks behave that way
    and it keeps density from changing the look [M: Ballerini et al., PNAS 2008].
27. States outside flocking: land and feed on a growth, roost, startle. A flock that only ever flies looks
    like particles.
28. Off-screen they are a count per room node, not individuals (4.4).

### 3.7 Path finding per body type

29. **Classify tiles** per room: floor (solid below), wall (solid beside), ceiling (solid above), corridor
    (one tile wide), open, underwater, surface. Also clearance: distance to the nearest solid in tiles.
30. **Body types** as cost tables over those classes: walker, climber, flyer, swimmer, amphibian, plus a
    minimum clearance. This is Rain World's approach in outline [S: its devlog describes a mapper that
    "pretends to be each of the creatures" and a Dijkstra map per exit per creature type].
31. **Jump and drop links for walkers:** from each floor tile, simulate the creature's own jump arc for 3
    launch speeds in both directions on the tile grid and add a link to where it lands. About 2,304 x 6
    short simulations per room, a one-off of about 1 ms [I]. Branicki's platformer A* series handles jumps
    by adding a jump counter to each node instead [S]; baked links are simpler for us because our rooms
    are small and static.
32. **Fields, not paths.** For each (room, body type, goal) store one distance field over the 2,304
    tiles. Goals are the room's exits, dens and feeding sites. An animal steps to the lowest neighbour.
    Any number of animals share a field. Cost [V]: uniform-cost field 5.3 microseconds; weighted field
    with a binary heap 87 microseconds. Memory: 4.6 KB each as Int16. Build on first use.
33. **Tide.** In the visible room, rebuild the tile classes and drop that room's fields each time the
    water crosses a tile row. At about 2.6 px per second that is once every 2 seconds [I], and the fields
    rebuild lazily in well under a millisecond. For off-screen rooms use RW §8.5 item 18: a few quantised
    tide levels with exit-to-exit costs per body type baked at load.
34. **Fleeing.** Take the distance field from the threat, multiply by -1.2, and relax it again: animals
    then run toward far, open places instead of into the nearest corner [S: the roguelike "Dijkstra maps"
    article]. One extra field per active predator, only for prey that are fleeing.
35. **Steering along a field:** aim at the centre of the next tile, let the gait or the fins do the rest.
    Flyers add the field direction to their boid sum.

### 3.8 AI cost summary [V]

| Job | Size | Time |
| --- | --- | --- |
| Utility decision | 240 creatures | 11 us |
| Line of sight | 200 rays | 5.5 us |
| Light grid flood | 12 emitters, 64x36 | 34 us |
| Distance field, uniform | 64x36 | 5.3 us |
| Distance field, weighted | 64x36 | 87 us |
| Boids | 40 / 120 | 4.5 us / 48 us |

AI is not the bottleneck. A full room of 40 animals costs under 0.1 ms per tick here, about 0.4 ms on a
phone by the x4 rule.

---

## 4. Simulating the whole map

RW §3 covers Rain World's abstract world: a node per room exit, abstract creatures that only do
whole-world actions, arrivals through exits and never in open view. STALKER's A-Life describes the same
split as "offline behaviour is the level of detail of online behaviour" [S].

### 4.1 Determinism rules [I, V for the last point]

1. One fixed tick. All constants are in ticks. Time is the tick counter, never the clock.
2. One seeded generator per purpose: world events, each creature (seeded from world seed and id), and
   cosmetics. Adding a spark must not change what an animal decides. `mulberry32` is enough [M].
3. No `Math.random`, `Date`, `performance.now` inside the sim. `pixel-room` breaks this in its particles.
4. Iterate arrays in index order. No dependence on frame rate, on how many ticks ran this frame, or on
   whether a room was visible.
5. `Math.sin` and friends are only "implementation-approximated" in the language standard, so results
   may differ between browser engines [M]. We only need same-engine repeatability (captures run in
   Chromium). Do not promise cross-browser replays.
6. [V] Rendering is bit-repeatable under SwiftShader when time and randomness are driven (1.2).

### 4.2 The loop

7. Tick rate: **60 Hz**. Rain World uses 40 with interpolated drawing (RW §1.1 item 8; a community wiki
   also gives 40 [S]). At 40 Hz every drawn point of every procedurally drawn animal needs a previous
   value, a current value and a blend, and what is shown lags one tick; without the blend, 40 Hz on a
   60 Hz screen repeats every third frame. At 60 Hz on a 60 Hz screen we draw the tick as it is. The sim
   is cheap enough (section 9) that the extra ticks do not matter. The player may run 2 sub-steps per
   tick to keep the feel `pixel-room` tuned at 120 Hz.
8. Accumulator loop as in `pixel-room` [C] and as in "Fix Your Timestep" [S]: add frame time, run ticks
   while a tick's worth remains. Cap at 5 ticks per frame and drop the rest (slow motion, not a death
   spiral).
9. Render only on frames where at least one tick ran. On 120 Hz phones that halves GPU work for free.
   On 90 Hz screens the cadence is uneven (two frames, then one); accept that for round 1.
10. Order inside a tick: input, tide, coarse rooms (one per tick), senses and decisions (staggered),
    bodies, water surface, mist (every third tick), events.

### 4.3 Three levels of detail

11. **Real:** the room on screen. Full bodies, senses, cosmetics.
12. **Abstract:** the other 11 rooms. A creature is `{species, seed, node, route, timer, needs, carried,
    home, memory of the player}` (RW §8.6 item 23). Nodes are exits, dens and feeding sites.
13. **Counts:** tiny grazers and flyers off-screen are a number per node.
14. Only the visible room is real. Rooms are one screen, the camera never scrolls, and nothing in a
    neighbouring room is visible except light through openings (7.5). That is simpler than Rain World's
    case and we should use the saving.

### 4.4 The abstract tick

15. One abstract room per tick, round robin: each room updates every 11 ticks (5.5 Hz) with
    `dt = 11 / 60 s`. Cost [V] for 240 creatures in one pass: 11 microseconds, so the cadence is a design
    choice, not a performance one.
16. In an abstract room: needs change at their normal rates; each creature runs the same utility pick with
    "opportunity" taken from room stocks; travel is a timer along node-to-node costs for its body type
    and the current tide level; an encounter between two creatures on the same node is one roll per tick,
    weighted by relationship intensity, the prey's cover and the light level.
17. **Stocks:** each feeding site has a glow biomass 0..1. It regrows logistically,
    `b += r * b * (1 - b) * dt` with a small floor so it can recover from zero, and grazers draw it down.
    The same number drives that emitter group's gain when the room is on screen, so a grazed-out room is
    visibly darker. This is the "light is food" loop in one variable.
18. Clamp populations by rule (minimum and maximum per species, restock from dens) rather than trusting
    the food web to balance (RW §8.6 item 26).

### 4.5 Becoming real, becoming abstract

19. On entering a room: for each abstract creature there, place the sim body at its node, or part-way
    along its route by elapsed time, snapped to a tile legal for its body type. Never in open view of the
    entry point; if the only legal spot is in view, hold it at the nearest exit or den and let it walk in.
20. Run the cosmetic rig for 20 ticks before the first visible frame so tails and legs are settled.
21. On leaving: snap each creature to its nearest node, store the Manhattan distance as a timer (it must
    "walk back" that long before it can use the node), keep needs and memory.
22. A hunter that was chasing the player follows through the same exit after its travel time. It arrives
    behind the player a beat later, not at once.
23. A creature waiting at a node on the far side of an opening into the visible room is drawn as an
    off-screen lamp (7.5). The player sees the glow coming before the animal.
24. Keep an overlay of the abstract world (nodes, counts, routes, stocks) from the first build
    (RW §8.6 item 28). It is part of the debug API (8.1).

### 4.6 Memory

25. Per room on the CPU: tile grid 2.3 KB, pixel solid mask and signed distance 115 KB, light grid 9 KB,
    mist 9 KB, fields built on demand at 4.6 KB each. Three baked G-buffer layers 691 KB. Twelve rooms:
    about 10 MB. No need to evict.

---

## 5. Water

### 5.1 Tide level per room [I]

1. One world level `Lw(t)` in world pixels from the pump clock. Not a sine: rise, hold, fall, hold, with
   the pump's beat on top as small surges (5.2 item 9).
2. Each room has its own level that follows the world level through its openings:
   `L += (target - L) * (1 - 2^(-dt / halflife))`, half-life 0 to 20 s by how narrow the inlet is. Rooms
   behind a narrow culvert lag, so routes open and close at different times in different rooms.
3. Sills: a room keeps water up to its lowest outlet when the tide falls below it. That gives low-tide
   pools, which are the feeding grounds the brief asks for, and strands deep hunters in them (RW §8.5
   item 20).
4. Trapped air (optional, good for secrets): a pocket whose only openings are below the surface stays
   dry. Decide it on the 64x36 tile grid when the level crosses a tile row: a tile below the level is
   water only if water can reach it without rising above the level and its air can escape upward.
5. Currents: while the level is moving, a per-room flow field (tile resolution, pointing through the
   openings) scaled by the rate of change pushes swimmers. Narrow culverts become one-way during the ebb.
6. Rate check: tide range about 260 px over about 100 s is 2.6 px per second, half a tile. Animals swim at
   40 to 60 px per second, so the tide is a deadline, not a chase.

### 5.2 Surface: a row of springs [S, V]

7. 160 columns, 2 px each. Per tick, per column: `v += -k * h - c * v; h += v`, then a few passes where
   each column passes a fraction of its height difference to its neighbours. Starting values per
   60 Hz tick: tension 0.025, damping 0.025, spread 0.1 [S: defaults quoted for a port of the usual
   tutorial]; the tutorial itself, as I remember it, uses spread 0.25 and 8 passes [M]. Low tension gives
   slow big waves; high damping looks like syrup [S].
8. Splash: a body crossing the surface adds `vy * width` to the columns under it, spread over its width
   (divide by the number of columns so wide bodies do not explode the surface [S]). Spawn 3 to 10 droplet
   particles and log a sound event.
9. The pump's beat: every beat, add a small velocity to every column in every flooded room. The whole
   world's water twitches together. Cheap, and it is ours.
10. Columns whose surface point is inside a solid tile are walls: they reflect.
11. Cost [V]: 160 columns, 8 passes: 7.7 microseconds.
12. Upload as a 160x1 two-channel texture: height offset and foam.

### 5.3 Buoyancy and swimming [I]

13. Per chunk: `sub = clamp((y + r - surfaceY(x)) / (2 * r), 0, 1)`. Gravity becomes
    `g * (1 - sub * buoyancy)`. Velocity is scaled by `1 - sub * drag * dt`. Buoyancy above 1 floats, 1 is
    neutral, below 1 sinks. Because it is per chunk, a half-submerged body tilts correctly.
14. Swimming is impulses, not constant thrust: a kick every 12 to 20 ticks, then glide. Speed pulses read
    as an animal; constant speed reads as a cursor.
15. At the surface: a bob state, and a boost when leaving upward so a breach clears one tile.
16. Verlet ropes in water: gravity near zero, drag high, plus the current. Tails and feelers then trail
    correctly with no extra code.
17. Body types carry a water relationship: air only, surface, amphibious, aquatic (RW §8.5 item 19).

### 5.4 Rendering, with no extra pass [I]

All of this goes in the composite and grade shaders. Inputs: room level, the 160x1 surface row, time.

18. **Under or over:** `depth = y - surfaceY(x)`; under water if `depth > 0`.
19. **Refraction:** for underwater pixels, read the G-buffer and the dynamic layer at `x + wob`, where
    `wob` is -1, 0 or +1 px from a sine over y and time. Step the time at 8 to 12 Hz so it moves like
    hand-drawn water, not like a smooth filter.
20. **Absorption:** multiply light by `exp(-depth * k)` with k larger for red. Add a little in-scatter:
    water tint x local irradiance x `(1 - exp(-depth * ks))`. Deep water goes dark and cool; near a
    light it turns to murk you can see into.
21. **Surface line:** one bright pixel at the surface coloured by the light arriving there, one darker
    pixel under it. Foam pixels where the column's speed is high.
22. **Reflection:** in the grade pass, for underwater pixels within about 30 px of the surface, add the
    lit colour from the mirrored position above the surface, displaced sideways by the ripple, fading
    with depth. One extra fetch. A lamp above water then lays a broken streak down into it. A fan
    re-creation of Animal Well's water shader uses the same class of trick (AW §1.4 item 37); the
    parameters and look must be ours.
23. **Caustics:** a 64x64 one-channel tiling pattern made in code at boot. Sample it twice at different
    scales and scroll directions and take the minimum, not the average [S: Zucconi]. Threshold to one or
    two steps, multiply by the light arriving at the surface above that column, fade with depth. Apply to
    underwater pixels, and to walls and ceilings within about 12 px above the surface (light dappling up
    from the water). Use nearest sampling and stepped time.
24. **Wet tide mark, moving:** per room keep `wetY`, the highest the water has been recently, creeping
    back down at about 0.5 px per second. Pixels between the surface and `wetY` are darker (albedo x
    0.72) and catch lamps more sharply. Break the top edge with a per-column hash so it is ragged.
25. **Tide marks, permanent:** baked into the albedo. The bake knows each room's low and high water, so
    it paints strata: slime and growth below low water, banded mineral and algae streaks between, dry
    brick with rust runs above. This is where the waterworks setting does its work; it costs nothing at
    run time.
26. **Particles:** slow dim specks drifting under water. A dark volume only reads as water if something
    hangs in it.

---

## 6. Mist, smoke and spores

Animal Well runs a full-screen fluid solver on the GPU with separate velocity, pressure and divergence
targets (AW §1.4 items 31 to 33). A solver of that kind usually needs 20 or more small passes per frame for the pressure
iterations [I], and pass count is what a phone GPU punishes (7.1). Our rooms are 64x36 tiles, so the CPU can do it.

### 6.1 Options, measured [V]

| Method | Grid | Time per update |
| --- | --- | --- |
| Advect density through a given velocity field + one diffusion pass | 64x36 | 35 us |
| Same | 80x45 | 121 us |
| Same | 160x90 | 514 us |
| Full stable-fluids step (advect velocity and density, 10 Gauss-Seidel pressure iterations) | 64x36 | 174 us |
| Same | 80x45 | 385 us |
| Same | 160x90 | 1,618 us |

### 6.2 Decision [I]

1. Grid: 64x36, one cell per tile, so solid tiles mask it with no extra data. Two channels: **mist** (not
   luminous, visible only where light hits it) and **spores** (luminous, and food).
2. Update at 20 Hz (every third tick).
3. Round 1: no pressure solve. Velocity is the sum of (a) a curl-noise field, which has no divergence by
   construction and can be made to slide along walls by scaling its potential with distance to the wall
   [S: Bridson et al. 2007], (b) the air the tide pushes: rising water drives air up shafts, (c) wakes:
   each moving body adds its velocity to the cells it passes, decaying over about a second.
4. Advect with the semi-Lagrangian step from Stam's stable fluids (trace back along the velocity, sample
   bilinearly). It is stable at any step size [S].
5. If wakes do not curl convincingly, switch on the full solver at 64x36: 174 microseconds per update
   here, so about 0.7 ms on a phone at 20 Hz, 0.23 ms averaged per frame.
6. Sources and sinks: growths shed spores when bright; water absorbs mist; spores that land on water
   float as scum for a while.
7. The AI reads the same grid: filter feeders climb the spore gradient. No GPU read-back.
8. Draw: upload as 64x36, sample with linear filtering, then quantise to 2 or 3 steps with the Bayer
   pattern so it is pixels, not a blur. Mist colour = density x (irradiance + lamp halo). Spores add
   "seen only" emission. Reviewers singled out exactly this in Animal Well: smoke that lights up where
   light crosses it (AW §1.4 item 36).
9. Near-field detail: up to 256 single-pixel particles (drips, motes, sparks) advected by the same field.

---

## 7. GPU cost on mobile

### 7.1 What costs what

1. 320x180 is 57,600 pixels, about 1/36 of a 1080p phone screen. Fragment work per pass is small. Two
   things are not small: loops of dependent texture reads (cascade rays, shadow marches), and the number
   of passes. Phone GPUs are tile-based; every change of render target has a fixed cost for loading and
   storing tiles [S: Mozilla's mobile GPU notes, the Vulkan guide on tile-based rendering, MDN]. 23
   passes of 57,600 pixels are mostly overhead.
2. Estimated texture fetches per frame, from the loop bounds [I]:

| | `pixel-room` now, 384x216 | Resized only, 320x180 | Ebblight plan (1.5) |
| --- | --- | --- | --- |
| Passes per frame | 23 | 23 | 7 to 9 |
| Jump flood | 7.5 M | 5.2 M | 0 (once per room) |
| Cascades | 12 to 39 M | 9 to 28 M | about 3 M (a third per frame) |
| Composite and lamps | 2 to 4 M | 1.5 to 3 M | about 1 M |
| Everything else | 1 M | 0.7 M | 0.5 M |

3. Measured ranking under SwiftShader agrees: flood 36%, cascades 43%, composite 14% (1.2).

### 7.2 Rules [I]

4. Keep `highp`. At this resolution it costs nothing, and coordinate maths in `mediump` is a known source
   of phone-only bugs.
5. Keep RGBA16F targets. They need `EXT_color_buffer_float` or the half-float variant; the pipeline
   already checks and fails with a message [C].
6. Never read back from the GPU during play. Do not call `finish` or `readPixels` outside the debug tools
   [S: MDN's WebGL best practices advise against blocking syncs].
7. Upload small. The two dynamic layers are 460 KB per frame in total; measured cost here 0.1 ms.
8. Compile all shaders at start behind the loading state. The composite shader is long; expect a visible
   pause on a phone if it is compiled on first use.
9. Stop the loop when the tab is hidden. The host unmounts on navigation; return everything in `mount`'s
   cleanup as `CLAUDE.md` requires.

### 7.3 Static light: three steps

10. **Step 1, round 1: cache the flood.** Walls do not move. Seeds are solid pixels, the "sky" layer and
    every pixel that can ever emit. A dark emitter must not block rays, so mark emitter seeds separately
    from wall seeds in the scene alpha and let the ray step through an emitter whose current radiance is
    zero. The flood then runs once per room, or again if a gate moves.
11. **Step 2, round 1: spread the cascades** over three frames (1.5 item 6).
12. **Step 3, if a phone needs it: bake light per emitter group.** Light adds up linearly. For each of up
    to 12 groups, solve once with that group alone at strength 1 and store the result at 160x90. At run
    time, irradiance is the sum of gain x group colour x stored map: 3 fetches (4 one-channel maps per
    texture), no cascades, no flicker, no crawl, and captures need no settling. The price: bounce light
    loses the tint of the wall it bounced off. Build maps for neighbouring rooms in the background, one solve per frame.
    Memory 173 KB per room. Bonus: read the maps back once when they are built and the CPU light grid of
    3.4 is then exactly what is on screen. This is my recommended end state; steps 1 and 2 get us running
    with code that already exists.

### 7.4 Lamps

13. Animal Well shades up to 16 point lights per screen against an occlusion buffer (AW §1.3 item 22).
    Same number for us: `MAX_LAMPS = 16`.
14. **Tiers.** Up to 4 "hero" lamps with shadows: the player's organ, the largest glowers, a swinging
    work lamp. Up to 12 small lamps without shadows, radius 20 px or less: grazers, spores in a clump.
    Everything smaller is just emission pixels and bloom.
15. **Shadows by distance field, not fixed steps.** With distance-to-solid in `aux.b` (1.4 item 6), march
    from the pixel toward the lamp by `max(d - 0.7, 1)` each step. Open air is crossed in a few steps:
    cap the loop at 14 fetches, against up to 72 today. Track `min(k * d / t)` along the way for a soft edge
    [S: Quilez, soft shadows in distance fields], then quantise it to three levels (lit, half, dark) as
    AW §1.3 item 23 reports.
16. **Relief for the small lamps:** compare a pixel's wall depth with the pixel one or two steps toward
    the lamp. Deeper neighbour: highlight. Nearer: contact shadow. Two reads, no march (RW §8.8 item 36).
17. **Creature shadows:** one read of the dynamic layer at an offset toward the lamp, scaled by wall
    depth (RW §8.8 item 34).
18. Lamp radius and strength follow the organ: for the player, radius about `18 + 54 * glow` px.

### 7.5 Light across room edges [I]

19. Screen-space light stops at the screen edge. Two cheap fixes. (a) At bake, each opening on a room
    edge becomes a strip of the existing "sky" layer, tinted and scaled by the neighbouring room's mean
    light, driven by a uniform so it follows that room's stocks. (b) A glowing animal waiting beyond an
    opening is sent as a lamp positioned off-screen; the shader already clamps its lookups to the edge.

### 7.6 Output

20. Canvas stays 320x180; CSS scales it with `image-rendering: pixelated` at a whole number of device
    pixels (`fit()` in `index.ts`). The browser's compositor does the upscale.
21. If the art bible wants scan lines (AW §1.6 item 40), do them as a CSS overlay on the canvas, not a
    full-resolution shader pass.

### 7.7 How we will know [I]

22. A debug HUD with a frame-time graph, tick time split (sim, AI, raster), counts (lamps, dynamic
    pixels, passes), and GPU pass times from `EXT_disjoint_timer_query_webgl2` where the browser has it.
    It is not available under SwiftShader [V]; desktop Chrome usually has it.
23. First phone test at the end of round 1. Pass: 60 fps for 5 minutes in the busiest room, with frame
    work at or under 8 ms so thermal throttling has room. If it fails, do 7.3 step 3 before cutting art.

---

## 8. Testing tools

### 8.1 Debug API on `window` [I]

Attach `window.__ebb` only in dev builds or when the route has `?debug=1` (the app uses hash routes with
queries already, as in `#/wiki-chat?article=`).

```ts
interface EbbDebug {
  ready: Promise<void>;                       // boot bake finished, first frame drawn
  // time
  freeze(on?: boolean): void;                 // the frame loop stops advancing the sim
  step(ticks?: number): void;                 // advance exactly n ticks, synchronously, no render
  render(): void;                             // draw the current state now
  settle(n?: number): void;                   // run light solves n times without advancing the sim
  tick(): number;
  reset(seed?: number): void;                 // new world from a seed
  setTide(phase: number | null): void;        // pin the tide phase 0..1, or release
  timeScale(k: number): void;
  // space
  rooms(): { id: string; gx: number; gy: number }[];
  teleport(room: string, x?: number, y?: number): void;
  // creatures
  spawn(species: string, x: number, y: number): number;
  kill(id: number): void;
  list(room?: string): { id: number; species: string; room: string; x: number; y: number; behaviour: string; needs: number[] }[];
  follow(id: number | null): void;            // the view follows this creature from room to room
  input(state: Partial<Input>, ticks: number): void; // scripted input held for n ticks
  setGlow(v: number): void;
  invulnerable(on: boolean): void;
  // views
  view(name: 'final' | 'albedo' | 'normals' | 'emitters' | 'distance' | 'light' | 'water' | 'mist'): void;
  overlay(o: { nav?: boolean; senses?: boolean; ids?: boolean; abstract?: boolean; lightGrid?: boolean }): void;
  // capture and checks
  snapshot(scale?: number): string;           // PNG data URL, native pixels x scale, nearest
  sheet(o: { frames: number; every: number; cols: number; scale: number }): string; // steps the sim itself
  hash(): string;                             // hash of the sim state, for determinism tests
  stats(): object;                            // tick, ms split, counts, lamps, dynamic pixels
}
```

Notes:

1. `snapshot` must call `render()` and then `canvas.toDataURL()` in the same task. [V] That works without
   `preserveDrawingBuffer`: the buffer is still valid until the task ends. Playwright's own
   `locator.screenshot()` also works [V], but it captures the CSS-scaled canvas, not the native pixels.
2. `sheet` builds a motion contact sheet inside the page on a 2D canvas with smoothing off, so the Node
   script needs no image library.
3. `step` without render is what makes captures fast: ticks cost microseconds, rendered frames cost
   milliseconds.
4. Overlays are drawn in the dynamic layer or on a second 2D canvas, never in the game's shaders.

### 8.2 Playwright capture script [V unless marked]

5. No server is needed. Answer every request for a made-up origin from `dist/`:

```js
await page.route('http://ebb.test/**', async (route) => {
  const u = new URL(route.request().url());
  const file = path.join(DIST, u.pathname === '/' ? 'index.html' : u.pathname);
  await route.fulfill({ body: await readFile(file), contentType: TYPES[path.extname(file)] });
});
await page.goto('http://ebb.test/#/ebblight?debug=1');
```

   This loaded the built site and ran `pixel-room` here. It also satisfies the "no long-running servers"
   rule. (`route.fulfill` also takes a `path` option that infers the content type [S].)
6. Launch flags, confirmed working here: `--use-gl=angle --use-angle=swiftshader
   --enable-unsafe-swiftshader --ignore-gpu-blocklist`. Chrome is removing the automatic software
   fallback for WebGL (from version 139 context creation fails instead); `--enable-unsafe-swiftshader` is
   the opt-in, meant for trusted content such as our own build [S].
7. Playwright is installed globally, not in the repo. Resolve it with
   `createRequire('/opt/node22/lib/node_modules/')`. Do not add it to `package.json`; the deploy build
   does not need it.
8. Speed today: about 66 ms per rendered frame for `pixel-room`. With the plan in 1.5, an estimated 14 ms.
9. A capture run: `reset(seed)`, `freeze()`, `teleport`, `setTide`, `step(n)` to warm up, `settle(8)`,
   `snapshot(4)`; then `sheet(...)` for motion. Write PNGs and a JSON of `stats()` and `hash()` per shot.
10. Shots come from a scenario list in the repo (room, tide phase, seed, scripted input, frames), so every
    round captures the same views and critics compare like with like.
11. Because output is bit-repeatable [V], store the PNG hash per shot. A hash that changes when nobody
    touched that room is a regression. A hash that does not change after an art change means the change
    did not land.
12. Do not rely on Playwright's `page.clock` to make an unmodified loop repeatable. [V] Two runs of 120
    virtual frames produced different images, and it still took 70 ms of real time per frame. The game's
    own `freeze` and `step` are the tool.
13. Collect `console` errors and `pageerror`; fail the run on any shader compile or link error.
14. Also capture the full page at a phone viewport for the interface critics (`DESIGN.md` §11): touch
    pad, labels, focus states.
15. Per-pass GPU timing in headless: timer queries are not available and `finish` does not block. Read one
    pixel back after each draw, and subtract about 0.45 ms per pass. Use an integer read format for the
    jump-flood targets and a float format for the HDR ones.
16. Headless speed is not phone speed. Use it for pictures, determinism and relative pass cost only.
17. Critics should get motion sheets as well as stills. Darkness reads differently in motion and a still
    under-sells it (RW §8.8 item 38).

---

## 9. Budgets at a glance [I, from V numbers]

Per tick or frame, visible room with 30 animals, this machine, then x4 for a phone.

| Item | Here | Phone (x4) |
| --- | --- | --- |
| Bodies, chains, IK | 0.04 ms | 0.15 ms |
| Senses, decisions, flocking, fields | 0.10 ms | 0.4 ms |
| Coarse rooms | 0.01 ms | 0.05 ms |
| Water surface | 0.01 ms | 0.03 ms |
| Mist (20 Hz, averaged) | 0.01 to 0.06 ms | 0.05 to 0.25 ms |
| Clear + draw 30 creatures | 0.16 ms | 0.6 ms |
| Uploads | 0.1 ms | 0.4 ms |
| **CPU total** | **about 0.5 ms** | **about 2 ms** |
| GPU | 7 to 9 passes, about 5 M fetches | unknown; measure in round 1 |

Hard caps to enforce in code: 256 creatures in the world, 40 drawn per room, 16 lamps (4 with shadows),
8,000 dynamic pixels per frame, 256 particles, 16 emitter groups per room, 5 ticks per frame.

## 10. Open risks

1. No phone measurement exists. The pass plan is built on fetch counts and a software rasteriser.
2. The CPU light grid (flood) and the GPU light (cascades) are different models and will disagree in
   places. An animal may "see" the player in a spot that looks dark. Mitigate with the overlay
   (`overlay({ lightGrid: true })`) and close it for good with 7.3 step 3.
3. Sixteen emitter groups per room may be too few once growth patches, flicker groups and edge strips
   all want one. Decide the packing before the first room is baked.
4. Per-species tuning time. Rain World's figure is a week or more per species (RW §8.2 item 9). The
   toolbox in section 2 lowers that but does not remove it. Start with few species.
5. One global palette versus per-room palettes: each LUT costs about 100 ms to build today. If the art
   bible wants per-room palettes, the LUT builder must get 5 to 10 times faster or run in a worker.
6. Water is one level per room. Two separate basins at different heights in one room need the trapped-air
   rule (5.1 item 4) extended, or a room split.

---

## 11. Sources

Status per entry: [S] seen as search-result text only; [M] cited from memory, URL not opened this
session. "Open first" marks pages a later agent with network access should read to check this file.

Our own code and files

- `src/prototypes/pixel-room/{gfx,room,actors,index}.ts` [C]
- `docs/ecosystem-world/research/rain-world.md`, `animal-well.md` (companion research)

Rain World (technique context; details are in `rain-world.md`)

- Jakobsson and Therrien, "The Rain World Animation Process", GDC 2016, as reported by Game Developer:
  https://gamedeveloper.com/art/video-animating-i-rain-world-i-and-its-many-squishy-stretchy-creatures [S]
- Unity blog, "Exploring procedural design in Rain World: The Watcher" (two-chunk body, modular AI,
  relationship table): https://unity.com/blog/exploring-procedural-design-rain-world [S]
- Rain World devlog archive, pages on abstract rooms, the connectivity mapper and per-creature Dijkstra
  maps: https://candlesign.github.io/Rain-World-Devlog/Pages/032 , `/033` , `/037` [S]
- Rain World Wiki, "Behavior" (relationship types, trackers, personality traits):
  https://rainworld.miraheze.org/wiki/Behavior [S]
- Modding API reference, relationship type list:
  https://rwmodding.github.io/api/Global.CreatureTemplate.Relationship.Type.html [S; fetch failed]
- Community tech wiki (40 ticks per second): https://rwtechwiki.github.io [S]
- PlayStation Blog, "Rain World: Surviving in a Living Ecosystem":
  https://blog.playstation.com/2017/01/16/rain-world-surviving-in-a-living-ecosystem/ [S]

Animal Well (details are in `animal-well.md`)

- PlayStation Blog rendering breakdown: https://blog.playstation.com/?p=367113 [S]
- Game Developer, "Why Animal Well's home-brewed engine was key to its success":
  https://gamedeveloper.com/design/why-animal-well-s-home-brewed-engine-was-key-to-its-success [S]

Light

- Sannikov, Radiance Cascades (paper repository): https://github.com/Raikiri/RadianceCascadesPaper [M]
- Freeman, Sannikov, Margel, "Holographic Radiance Cascades for 2D Global Illumination", 2025:
  https://arxiv.org/abs/2505.02041 [S]
- Walkthroughs: https://jason.today/rc [M; fetch failed, open first],
  https://otaviopeixoto1.github.io/portfolio/2DRadianceCascades [S],
  https://tlegoc.github.io/blogs/radiance-cascade [S]
- Rong and Tan, "Jump Flooding in GPU", 2006: https://www.comp.nus.edu.sg/~tants/jfa.html [M]
- Quilez, soft shadows in distance fields: https://iquilezles.org/articles/rmshadows [S; open first]
- Quilez, 2D distance functions (capsules and more): https://iquilezles.org/articles/distfunctions2d/ [M]

Animation

- Jakobsen, "Advanced Character Physics", GDC 2001:
  https://gamedeveloper.com/programming/advanced-character-physics [S];
  copy at https://edelkas.github.io/n/files/bib/jakobsen.pdf [S]
- Aristidou and Lasenby, "FABRIK: a fast, iterative solver for the inverse kinematics problem", Graphical
  Models 73(5), 2011: https://www.andreasaristidou.com/FABRIK [S]
- Holden, "Simple Two Joint IK": https://theorangeduck.com/page/simple-two-joint [S]
- Holden, "Spring-It-On: The Game Developer's Spring-Roll-Call":
  https://theorangeduck.com/page/spring-roll-call [S; open first]
- t3ssel8r, "Giving Personality to Procedural Animations using Math" (second-order dynamics); summary at
  https://hackaday.com/2022/06/30/a-math-based-personality-for-games [S]; the constants in 2.7 are [M]
- Gait background: https://cseweb.ucsd.edu/classes/wi17/cse169-a/slides/CSE169_13.pdf [S],
  https://80.lv/articles/free-blender-tool-for-procedural-spider-walks [S],
  https://www.alanzucconi.com/2017/04/17/procedural-animations/ [S]
- Giesen, "Triangle rasterization in practice":
  https://fgiesen.wordpress.com/2013/02/08/triangle-rasterization-in-practice/ [M]
- Bresenham's line algorithm: https://en.wikipedia.org/wiki/Bresenham%27s_line_algorithm [M]

AI

- Mark, Infinite Axis Utility System: https://gameai.com/iaus.php [S]; talk listing
  https://gdcvault.com/play/1018040/Architecture-Tricks-Managing-Behaviors [S]
- Graham, "An Introduction to Utility Theory", Game AI Pro ch. 9; book site https://www.gameaipro.com/ [S]
- Reynolds, "Flocks, Herds, and Schools", SIGGRAPH 1987:
  https://www.cs.toronto.edu/~dt/siggraph97-course/cwr87 [S]; https://en.wikipedia.org/wiki/Boids [S];
  Reynolds' own pages https://www.red3d.com/cwr/boids/ [M]
- Ballerini et al., "Interaction ruling animal collective behavior depends on topological rather than
  metric distance", PNAS 2008: https://www.pnas.org/doi/10.1073/pnas.0711437105 [M]
- Leonard, "Building an AI Sensory System: Examining the Design of Thief: The Dark Project", 2003 [M];
  summary of the game's senses: https://modl.ai/?p=1997 [S]
- "Dijkstra Maps Visualized": https://roguebasin.com/index.php/Dijkstra [S]; "The Incredible Power of
  Dijkstra Maps", same site [S via a forum copy]
- Branicki, "How to Adapt A* Pathfinding to a 2D Grid-Based Platformer":
  https://code.tutsplus.com/how-to-adapt-a-pathfinding-to-a-2d-grid-based-platformer-theory--cms-24662t [S]
- Amanatides and Woo, "A Fast Voxel Traversal Algorithm for Ray Tracing", 1987 [M]

Whole-map simulation

- Fiedler, "Fix Your Timestep!": https://gafferongames.com/post/fix_your_timestep/ [S; fetch failed]
- Interview on STALKER's A-Life (offline as level of detail of online):
  https://www.gamedeveloper.com/game-platforms/interview-inside-the-ai-of-i-s-t-a-l-k-e-r-i- [S]
- Seeded generators for JavaScript (mulberry32 and others):
  https://github.com/bryc/code/blob/master/jshash/PRNGs.md [M]

Water and mist

- Hoffman, "Make a Splash With Dynamic 2D Water Effects":
  https://code.tutsplus.com/make-a-splash-with-dynamic-2d-water-effects--gamedev-236t [S; open first]
- Prime31, "Modeling 2D Water with Springs": https://prime31.github.io/water2d-part1 [S]
- Default spring values quoted in 5.2: https://wiki.gdevelop.io/gdevelop5/extensions/dynamic-water/ [S]
- Zucconi, "Believable Caustics Reflections":
  https://www.alanzucconi.com/2019/09/13/believable-caustics-reflections/ [S]
- Stam, "Real-Time Fluid Dynamics for Games", GDC 2003:
  https://www-pt.autodesk.com/research/publications/real-time-fluid-dynamics [S]
- Bridson, Hourihan, Nordenstam, "Curl-Noise for Procedural Fluid Flow", SIGGRAPH 2007:
  https://history.siggraph.org/?p=115355 [S]

GPU and tools

- MDN, "WebGL best practices":
  https://developer.mozilla.org/en-US/docs/Web/API/WebGL_API/WebGL_best_practices [S]
- Mozilla wiki, mobile GPUs: https://wiki.mozilla.org/Platform/GFX/MobileGPUs [S]
- Vulkan guide, tile-based rendering best practices:
  https://docs.vulkan.org/guide/latest/tile_based_rendering_best_practices.html [S]
- Chromium, "Using Chromium with SwiftShader":
  https://chromium.googlesource.com/chromium/src/+/main/docs/gpu/swiftshader.md [S; fetch failed]
- "Intent to Remove: SwiftShader Fallback":
  https://groups.google.com/a/chromium.org/g/blink-dev/c/yhFguWS_3pM [S]
- Playwright `Route`: https://playwright.dev/docs/api/class-route [S]

Measurements in this file were made with three throwaway scripts (pass timing, CPU micro-benchmarks,
repeatability). They are not in the repository; sections 1.2 and 8.2 describe the method closely enough to
rebuild them as part of the capture tool.

---

## 12. What we should take

Principles and techniques only.

1. A body is a few simulated points; limbs and skin are drawn afterwards to make the motion look earned.
2. A hard wall between the sim body and the cosmetic rig. Cosmetics never feed back and are skipped
   off-screen.
3. One small toolbox reused for every species: verlet point and bond, follow-the-leader chain, FABRIK,
   two-bone IK, a step-when-stretched gait, second-order springs.
4. Feet find holds by snapping to the nearest surface; the body is held back when a planted foot runs
   out of reach. Footing is a number, and losing it turns a driven animal into a falling one.
5. Wind-up before a lunge, head turn before pursuit: the animal's intent is always readable.
6. Draw in tone roles on a local grid, add the outline, colour by ramp, then let the GPU light it.
7. Needs-driven utility with a bias to keep going; species character as data.
8. A one-way species relationship table with intensity, filtered by context, with glow as a multiplier.
9. Soft, graded awareness from light, movement, distance and cover. Different species sense differently.
10. Memory as a moving guess ("ghost") that the hunter chases after losing sight.
11. Shared distance fields per body type instead of per-animal paths; a negated field for fleeing.
12. The whole map simulated coarsely on a node graph; arrivals through exits, never in open view; chases
    continue across rooms after a travel delay.
13. Food as a stock that drives both behaviour and brightness.
14. A fixed tick, seeded randomness per purpose, no clocks in the sim, and bit-repeatable captures.
15. Light in layers: static glow solved rarely or baked per emitter group; moving lights as analytic lamps
    with banded falloff; shadows quantised to a few levels; bloom from emitters only.
16. Up to 16 lights per screen, few of them shadowed.
17. Water as a row of springs, drawn in the existing passes: stepped refraction, absorption by depth,
    mirrored reflection, min-of-two caustics, wet marks that dry, tide strata baked into the walls.
18. Smoke that exists to make light visible, simulated coarsely and quantised to pixels.
19. Few passes per frame. Count passes, not just pixels.
20. A debug API and a scenario-driven capture script from the first build, with an overlay of the
    off-screen world.

## 13. What we must not take

1. Any character, creature or species design from either game: body plans, proportions, silhouettes,
   colourings, behaviours that identify a specific creature, or their names.
2. Any symbol, glyph, icon, HUD element, menu, map marker or font treatment from either game.
3. Any room, region or map layout, any puzzle, any item or tool and its use.
4. Any image, sprite, tile, palette file, texture, sound or music from either game. No screenshots as
   textures or as bake input. Never download game images.
5. Code. Nothing from decompiled game code, from modding API listings, or from fan re-creations of
   shaders (AW §0.1 marks those as evidence of technique class only). Class names seen in search results
   (trackers, relationship type names and so on) describe a design; our module and type names must be
   our own.
6. Shader parameters, constants or noise recipes copied from a fan re-creation. Ours are tuned against
   our own reference frames.
7. Signature set pieces and story devices: the specific cyclic event, the specific shelter ritual, the
   specific collectables and their meanings.
8. The items the brief rules out by name: no white long-eared slug-like hero, no lizards with coloured
   heads, no karma glyphs, no blob hero, no bunny, egg or animal-statue motifs.
9. Tutorial art or demo assets from any article cited in section 11. Those articles are for method only.
