# Style research: Easy Delivery Co. (A), Peripeteia (B), PS1 rendering in WebGL (C)

Evidence tags: [SAW] = in official Steam trailer frames I opened. [MEASURED] = computed from those frames.
[READ] = search excerpt, store page or Wikipedia, not checked against the full article. [EST] = my estimate by eye.
[KNOW] = general knowledge, no source opened today.

Blocked here: 80.lv, kotaku, pcgamer, and the Steam still-screenshot host. So "saw" means 1080p/720p trailer frames,
not the store stills, and the 80.lv interview was only read through search excerpts.
Frames and contact sheets are in this folder: edc-*/sheet*.jpg, peri-*/sheet*.jpg, frames/*.

--------------------------------------------------------------------
## A. Easy Delivery Co. (Sam C / Oro Interactive, Sept 2025, Unity)

### Rendering
- Internal resolution: author says it is built to read on an imagined 456x256 screen [READ, 80.lv excerpt].
  Edge-grid analysis gave 454-456.5 x 256 in seven of eight 1080p frames [MEASURED; the eighth, a hazy lake shot, gave no clear grid], so it checks out: about 4.2 screen px per
  game px at 1080p. The scale is non-integer.
- Lighting: no shadows, no sun; one ambient colour that shifts with time of day [READ]. On top: headlight pools on the
  road, lamp cones, glow sprites, fire light on faces [SAW]. Heads show smooth stepped gradients [SAW].
- Dither: fine checker visible in dark flat areas (sky, walls, floor) at game-pixel scale [SAW in zooms].
  Colour depth: I could not measure it through video compression.
- Vertex jitter and affine warp: NOT confirmed. The stills look mostly perspective-correct. Don't claim it as a feature.
- Textures: a mix. Terrain/buildings use photo textures, soft and blurry; truck, characters and items use hard pixel
  art [READ Wikipedia + SAW]. A CRT monitor's face has texels about 9 game px wide up close, so the texture is only
  a couple of dozen texels across [EST]. The mixed texel density is not hidden.
- Foliage: alpha-cut cards with ragged edges; cables: thin polylines sagging between poles [SAW].
- Models made in Blockbench [READ].
- Snow: mesh follows the vehicle in world space, sampling height from a moving texture, so triangles exist only where
  visible [READ].

### Numbers from frames [MEASURED, 0-255 luminance]
- Day/fog: median 121-153, 99th percentile about 175 in three of four. White is almost never used. Fog and sky are the
  same colour (about #a8a6a7).
- Night: median 23-43, 90th percentile 42-76. Only lamps go above 125. Base colours #242229, #1a181d, #35323a.
- Triangles [EST by eye]: character 200-400; truck 500-900; shop building under 100 plus card signs; room interior 400-900.

### Why it feels lived-in on few polygons
- One textured box for a shop, then 3-6 cheap identity props: awning, crooked sign, wall lamp, A-board, bin, bench.
- Cables and guard rails lead the eye and give depth in fog. Viaducts and pylons are pure fog silhouettes.
- Interiors are cut-away boxes seen from high up: near wall removed, flat dark void outside, 6-10 props, one lit spot.
  This is very close to our camera and proof that it works.
- Shelves are one busy pixel-art texture, which makes a room feel stocked with no geometry.

### Camera and UI
- Chase cam outside, bonnet view, high three-quarter for on-foot and interiors [SAW].
- UI is bare white wide pixel lettering with a soft glow, straight on the picture: no panels, bars or boxes. Money and
  clock sit in a corner; dialogue types on beside the speaker [SAW].

### Cosy + uncanny
- Cosy: tiny warm light in a big cold dark; a small routine; toy-scale people; a radio.
- Uncanny: cheerful corporate voice over an empty place; blank unmoving faces; fog hiding what the road does next;
  jokes that deny there is a secret.
- Sound: lo-fi, drum and bass and jungle through in-game radio stations; sparse foley: engine loop, crunching snow,
  rattling parcels [READ, reviews].

### Stay clear of
- Cats/animal shopkeepers; the huge teardrop head FLOATING off a small bell body with detached mitten hands; white dash
  eyes and pixel mouth; the brown dog by a fire.
- White kei truck; carrying goods stacked on top of the head; tyre-and-plant stack.
- Hexagon parcel logo, tight lowercase wordmark, "easyCo", "EZ" shop names, "Profit Sector".
- MK, Seb, Mountain Town, Snowy Peaks, Fishing Town, Easton, the hydro dam.
- Snow, mountain road, arched viaduct; the vending machine alone in the dark; "+ $34.94" floating pay text with white
  jigsaw/flower sparkles; "definitely no secrets" joke; radio station 101.7.
- Also skip copying its bare glowing-white type treatment: use our own form/label voice.

--------------------------------------------------------------------
## B. Peripeteia (Ninth Exodus, Early Access Feb 2025)

### What it is [READ: store page, Wikipedia]
First/third-person immersive sim in alternate-history Poland; vast vertical city levels, no markers; Cold War surplus;
breakcore/drum and bass; "brutalism in the grit of the early 2000s with modern lighting". Reviewers praise dread and
scale; the common complaint is that levels are too big, empty and hard to navigate. That is the trap for us.

### Composition and scale cues [SAW]
- Slot views: two windowless slabs with a thin strip of lit sky or fog between them, often looking down.
- Oversized round/square columns running out of frame top AND bottom. Never show both ends of a big thing.
- Human ruler beside the giant: a railing, grille walkway, ladder, tile grid. Small tiles on a huge column is the best
  single trick in the footage.
- Light sits at the far end of a dark space; the figure is a black cut-out against it.
- Long parallel lines (cables, gantries, roof trusses) converge on the next destination.

### Light and colour at night [SAW + MEASURED]
- One hue per place, nearly monochrome: sea-green fog, deep blue, blood red, rust orange, and one violet/cyan club.
- One warm accent: yellow lit windows inside green haze.
- Very dark: median luminance 10-37, 90th percentile 35-101 in most frames (the club: 77 / 155). Too dark for a high-camera brawler on a phone.
- Rain as thin slanted streaks caught only near light; wet floors as long smeared highlights.
- Heavy blur, colour fringing and scanlines in the trailers. Skip these: they fight legibility and comfort.
- CRT green is everywhere in its UI. For us, limit it to screens the Authority speaks through.

### Tone [SAW]
Bleak setting, dry item notes (an idle joke about official art and food shortages), a prank message board, a man who
speaks only in railway rolling-stock facts. Humour comes from people carrying on with obsessions while the place
collapses. Steam's content note mentions self-harm and political extremism: don't borrow that layer.

### Panel-block facts we can build from
- Falowiec, Gdansk: one block about 860 m long, 11 storeys, 1,792 flats, close to 6,000 people [READ]. "One building the
  size of a town" is real, so ours is only exaggerating.
- WBS 70: 6 x 6 m grid, 2.8 m storeys, depths 10.8 / 12 / 14.4 m [READ].
- Outer panels often square, room-sized, one central window; the visible joint grid IS the look; seams open up with age [READ].
- 2-4 flats, usually 4, round a central two-flight stair [READ]. Ceilings 2.5-2.7 m [READ].
- Five-storey blocks had no lift and no chute; 9-17 storey ones had both; 14-storey ones had passenger + freight lifts [READ].
- Small window between bathroom and kitchen in some plans; kitchens 4.6-7.9 m2 [READ].
- Stairwell kit [KNOW]: two-tone gloss paint with a hand-ruled line at chest height, terrazzo steps, dented letterbox
  bank, chute hatch on the half-landing, meter cupboard with little dials, caged lamp, lift door with a porthole,
  burnt buttons, stencilled floor numbers, exposed heating pipes with thick lagging, taped notices.
- Outside/decks [KNOW]: washing lines, enclosed balconies each glazed differently, jars and skis stored outside,
  carpet-beating frame, sandbox, tile mosaic on a blank end wall, kiosk with a tiny hatch, bin store, satellite dish.

### Modular kit suggestion
Bay 6 m wide, 2.8 m high (render walls cut at 1.2-1.4 m on the camera side), panel 3 m, chamfered joint 6-8 cm drawn
dark in vertex colour. Repeat 90% identical, 10% personal: the personal 10% tells the story.

### Field-kit language [KNOW, limited reading]
Construct from: canvas haversack with two straps, ribbed tin canister, corrugated hose, bakelite handset, hand crank,
whip aerial, butterfly catch, gasketed cast box, wing nut, quilted channels, ear flaps, dented steel bowl, stencilled
serials, lead seals, webbing with too many buckles. Rule: municipal first (lift, plumbing, post, heating, cleaning),
surplus second. That alone moves us away from Peripeteia, whose heroine is described as living military surplus.

### Stay clear of
- Heroine: slim young anime-style woman, pale chin-length messy bob, violet eyes with bright spiral/ring irises and
  heavy dark lids, long dark coat silhouette, cropped top/trousers in the key art. No close-up eye on a CRT either.
- Her story: amnesiac ex-super-soldier waking in a rubbish heap as a scrapper is about to dismantle her; "surplus"
  as identity; the "My blood is surplus" line.
- Her tricks: sabre jammed in a wall to climb, spy drone, possession, ledge-grab anywhere, night vision wireframe.
- Names: Marie, Captain Tomasz, Balthazar, Irena, Indrid Cold; Polish Solidarity Republic, Second Union, Joy Cult,
  "Joychan", International Disputed Zone, its Warsaw, the hidden bunker.
- UI: rusted cast-metal CRT housings with cables in the bottom corners, green phosphor portrait of the heroine, compass
  strip on top, ten-slot hotbar, grid inventory inside a cabled machine, running-figure icon, on-screen keyboard hack.
- Type: slanted, sliced 90s sci-fi capitals; red italic wordmark.
- Pictures: black-coated figures with single glowing eyes, tracked AA-gun sunset, green alley key art.
- Real weapon models (its HUD shows PKM, SPAS-12, MAC-10, PTRS-41, PP2000 and more). Its commissioned music.

### Taste
- No real party, state or army emblems: hammer and sickle, red star, eagles, wreath-and-globe, swastika. No unit
  insignia, rank tabs, medals, real flags, or leader portraits (Peripeteia shows one as loot).
- No real countries, armies, wars, massacres, deportations, Chernobyl. No fake-Cyrillic lettering.
- No drunk/squatting stereotypes. Residents are never the punchline; the Authority's paperwork is.
- Prosthetics: laugh at the municipal fitting, never at missing limbs.
- Invent one Authority mark from housing shapes (stairs, key, stacked windows), in a colour that isn't flag red.

--------------------------------------------------------------------
## C. PS1 look in WebGL / three.js

### Low-res target + nearest upscale
Render scene to a WebGLRenderTarget with Nearest min/mag, no mipmaps, samples 0, then one fullscreen pass.
scale = max(1, round(shortSideDevicePx / 270)); target = ceil(canvas / scale). 1080p -> 480x270 at exactly 4x.
Phone with a 1170 px short side -> scale 4 -> 293. Integer scale only, or neighbouring pixels differ in width.
HUD and text: DOM at native resolution.

### Vertex snap
After projection: g = targetSize * 0.5 * k;  p.xy = floor(p.xy / p.w * g + 0.5) / g * p.w.  Skip when p.w <= near.
k = 1 is authentic whole-pixel snap (the hardware had fixed-point geometry and no sub-pixel raster [READ]); k = 2 is
half-pixel and gentler. In three.js, patch gl_Position after the project_vertex chunk with onBeforeCompile, and share one
uniform object. Coincident vertices snap the same, but T-junctions crack: keep modular edges vertex-matched.

### Affine texture mapping
Send vec3(uv * w', w') from the vertex shader and divide xy by z in the fragment, w' = mix(1.0, p.w, amount). amount 1
cancels the GPU's perspective correction (GLSL ES 3.0 has no `noperspective`); amount 0 is normal mapping. A blend slider
is what commercial PSX shader packs moved to [READ].
Size of the effect for us: a 6 m panel seen at 55 degrees from 20 m spans w about 18.3-21.7, so the worst error is about
4% of the quad, i.e. 2-3 texels of 64. So it is safe at full strength on small tiles at our camera; it only gets ugly on
big quads near the lens. PS1 studios subdivided for the same reason [READ].

### Ordered dither + 15-bit
In display (sRGB-encoded) values, at target resolution:
 d = M[y & 3][x & 3];  out = floor(clamp(c * 255 + d * strength, 0, 255) / 8) / 31
 M = [-4 0 -3 1 / 2 -2 3 -1 / -3 1 -4 0 / 3 -1 2 -2]  [READ; one page lists it as the hardware table, a gist gives a
 0-15 Bayer table instead. Either looks right.]
Quantising linear values wrecks the darks. 5 bits means only about 4-6 steps under luminance 45, so night scenes become
mostly dither pattern: use strength 0.5-0.75 or 6 bits in very dark places. Keep the pattern locked to target pixels.

### Vertex-colour light
colour = texture * vertexColour * 2 (mid grey = neutral, as the hardware did [KNOW]). Bake contact darkening into vertex
colours. One ambient colour per district. 4-6 dynamic lights evaluated per vertex; lamp pools as additive floor cards;
cones as 6-8 triangle translucent shells; glows as sprites. Floors need vertices every 1-1.5 m or lights pop.

### Fog
f = clamp((d - near) / (far - near), 0, 1), mixed before the dither. With a high camera all of the floor is at nearly the same
distance, so distance fog does almost nothing. Use fog by (a) world height below the walkway and (b) horizontal distance
from the player. Full fog colour by 2-3 storeys down (6-8 m) and 14-20 m out.

### Comfort: what hurts and how to tame it
| Effect | Problem | Fix |
|---|---|---|
| Vertex snap on big static geometry | floor boils whenever the camera moves | off or k=2 for floors/walls, full on small props and enemies |
| Low-res crawl | thin lines sparkle | snap camera to target pixels, make lines 2+ px wide, avoid 1 px railings |
| Dither while scrolling | screen-door shimmer | strength 0.5-0.75, camera snapping, busy textures over flat gradients |
| Affine on large quads | swimming floors, unclear distances | tiles of 3 m or less, amount 0.5-1 |
| Alpha-cut detail | flicker | fewer, larger cutouts |
| Flashing tubes to breakcore | seizure and headache risk | under 3 flashes a second, small areas, never full screen |
| Phones | game pixels shrink to about 0.25 mm, so style turns to noise and mud | short side 240-256, raise floor brightness, hero 32+ px |
Reduced motion: snap off, shake off, flicker steady, dither strength 0.4. I found no study tying PS1 effects to sickness;
the table is craft knowledge plus common shader-pack options, not measured evidence. The flash limit is WCAG 2.3.1 [KNOW].

--------------------------------------------------------------------
## Recommended settings for our game
- Target: short side 270 desktop, 240-256 phone, integer nearest upscale, no AA.
- Camera: perspective, 25-30 degree FOV, 50-55 degree pitch, hero 32-38 target px tall, camera snapped to target pixels.
- Snap: enemies/props k=1, hero k=2, architecture off. Affine 1.0 on props and 3 m tiles, 0.5 on larger floors.
- Colour: 5 bits per channel, dither 0.6.
- Textures: 64x64 props, 128x128 walls/atlases, nearest, mipmaps off for characters; about 32 texels per metre.
- Triangles: hero 350-500 plus 40-120 per kit piece; enemy 150-350; room 1.5-3k; frame under 40k.
- Floor luminance: median 70-110, actors at least 40 brighter or darker than the floor. Neither reference does this at night.
- Palette direction, to stay off both references: plum-brown fog (#4a3540), apricot lamps (#f2a65a), cold tube white
  (#d6e4dc), chalk blue and cream gloss paint, one hazard yellow for lift machinery. CRT green only on Authority screens.
  One accent hue per district.

## Six principles: worn-out cyborg + bolt-on kit
1. Design the top view first. From 50-55 degrees you see hat, shoulders and back. Put most of the unique shape there.
   Every piece must move the outline by at least 4 px on a 34 px hero.
2. One tired ordinary body, one wrong part. Short, stooped, thick-necked, heavy boots, with a single oversized municipal
   arm always on the same side. The lopsidedness gives facing for free, and it's nothing like a sleek super-soldier.
3. Each slot owns a direction. Head = up, back = up and behind, arm = sideways, waist = wide and low, feet = stance.
   Then five finds stack without becoming a blob.
4. Wrong object, correct bracket. Fittings from the building doing a body's job, installed with total seriousness:
   letterbox bank as chest plate, chute hatch as shield, radiator as backpack, intercom as ear, counterweight as fist,
   washing-line pole with someone's laundry still on it. The joke is the permit tag, not a wink.
5. Two big shapes, one material break. Name it in pure black at 34 px from 8 directions, or redesign it. Bright bracket or
   strap at the join, one flat colour plus one accent, at least a two-step value jump from the coat.
6. Weight is the comedy. Kit lags 80-150 ms, sags at idle, swings 8-12 degrees, clanks on stop, hangs loose at low health.
   Heavy kit changes lean and recovery pose, never input delay.

--------------------------------------------------------------------
## Sources
Seen: Steam trailers for apps 3293010 (reveal, launch, EasyRally) and 1437760 (Early Access, Realms Deep 2022, Peripeteia ED).
Read in full or via fetch: Steam store API text for both; Wikipedia: Peripeteia (video game), Easy Delivery Co., Falowiec,
Brezhnevka, Khrushchyovka (first 60%).
Read via search excerpt only: 80.lv inside-the-making-of-easy-delivery-co and check-out-this-cozy-snowy-delivery-sim;
gamegrin, aftermath, siliconera, gameluster, game8, vaporlens; Wikipedia WBS 70; pikuma how-to-make-ps1-graphics;
martink-rsa bitmapped PS1 preset; gist ruby0x1 PS1 dither; github BucketOSoftware/playshader-one;
discourse.threejs.org topic 5945; danielilett.itch.io affine blend devlog; threejs.org RenderPixelatedPass.
