# Nami Pass roadside

The first businesses awake are the ice works on the waterfront, the sawmill and the inn kitchen. Follow the utility wires uphill and the lights change from cold white to amber. The road goes quiet after the last house. Near the summit, the porch of a thatched tea room looks back across the bay.

## From the car

Stations are metres uphill from Breakwater. For the return journey use `6000 - distance driven`. All plots are on the left of the ascent, so they pass the right window on the way down.

| Metres | What to look for |
| --- | --- |
| −160–130 | [Breakwater](../../src/prototypes/lowbeam/ridge/hamlet/breakwater.ts). Net racks, a boat shed and a stack of fish boxes lead into the blue stripe of the ice works. Beyond the delivery truck, a cabin skiff rests under a davit. |
| 600–694 | [Mill Village](../../src/prototypes/lowbeam/ridge/hamlet/village.ts). Wood and plaster homes step up the grade. White diagonal joints cross the dark tiled base of a storehouse. |
| 694–769 | [Sugisawa timber works](../../src/prototypes/lowbeam/ridge/hamlet/mill.ts). Logs, cribbed boards and a forklift mark the receiving yard. Follow the silver duct from the open saw hall to the cyclone. On the descent, look under the clerestory for the overhead hoist and roller bed. |
| 769–916 | Joinery shutters and a clipped hedge give way to [Namioto inn](../../src/prototypes/lowbeam/ridge/hamlet/inn.ts). A red lantern, two storeys of guest rooms and an indigo split curtain face the road. Steam rises behind the balcony and over the bath beside the boiler room. |
| 916–1,170 | A red drinks machine lights the pull-in at 952 m. Cross gables, garden walls and small balconies lead to Yamaguchi store with its striped curtain. |
| 4,950–5,100 | [Old Shrine](../../src/prototypes/lowbeam/ridge/hamlet/shrine.ts). Four poles stop short of the torii. The rope and folded paper frame a stair to a timber prayer hall. A rack of wooden plaques and a roofed washing basin flank the stair. |
| 5,770–6,140 | [Sunrise Point](../../src/prototypes/lowbeam/ridge/hamlet/summit.ts). A pair of viewing scopes, a red and white radio mast, then a stove chimney above the tea room. Look for the louvres, roof ladder and covered cable tray linking the [equipment room](../../src/prototypes/lowbeam/ridge/hamlet/relay.ts) to the first crossbar. Three cups and a pot wait on the tea room bench. The last shelter stands beyond the finish. |

## Light on the road

These eight lights correspond to the village and landmark entries in [frontage](../../src/prototypes/lowbeam/ridge/asphalt.ts). Coordinates are the arguments of `ridge.at(s, x, h)` in metres. Colours are sRGB. If a fixture moves, update the pavement cue with it. The buildings bake their own local light spill into the vertex data.

| Fixture | s | x | h | Colour |
| --- | ---: | ---: | ---: | --- |
| Ice works vending | 28 | −6.68 | 1.43 | `#b8eeff` |
| Lower lane lamp | 654 | −6.62 | 4.72 | `#ffbd72` |
| Sawmill yard lamp | 748 | −6.62 | 4.72 | `#ffcc84` |
| Inn lantern | 873 | −6.68 | 2.42 | `#ff8e40` |
| Village vending | 952 | −6.68 | 1.43 | `#b8eeff` |
| General store lamp | 1,112 | −6.62 | 4.72 | `#ffd390` |
| Lower shrine lantern | 5,030 | −6.68 | 1.59 | `#ffab54` |
| Tea room vending | 5,932 | −6.68 | 1.43 | `#b8eeff` |

## Placement and rendering

Await [prepareHamlet()](../../src/prototypes/lowbeam/ridge/hamlet/index.ts) alongside the other pass assets. It decodes two WebP textures and builds the geometry in batches. Create one instance per scene with `createHamlet(scene, air)`. Call `update(view, camera)` after setting the main camera and air, then `dispose()` on exit. Each visit owns its own draw ranges, materials and GPU textures. Prepared CPU arrays can serve the next race.

[Site](../../src/prototypes/lowbeam/ridge/hamlet/model.ts) places a level floor at a route station. Local X follows the road uphill, Y is vertical and Z faces the road. Front yards follow the grade in strips beside a concrete gutter. The [contact map](../../src/prototypes/lowbeam/ridge/hamlet/contact.ts) stores shadows on those strips in four rows, one per settlement. Power lines follow straight chords in plan and sag in elevation. Every span and service drop stays on the uphill left shoulder. Check the inside of each chord against the nearest bend when moving a pole.

[One shader](../../src/prototypes/lowbeam/ridge/hamlet/dawn.ts) shares the pass sky, sun, wetness and fog, and writes scene-linear HDR for film. The 1,024 px print sheet holds original shop lettering, the mountain and wave crest, cabinet artwork and a condenser grille. The 256 px material texture carries weathering, grain and fibres in RGB and the garden leaf silhouette in alpha. Roof tiles, cut timber rings, shutters and window lattices use patterns filtered for distance. Steam, curtains and the mast beacon follow the replay clock. Setting motion to zero holds them still.

Sixteen opaque meshes cover the four locations. The nearest point of each mesh's bounds selects a prefix of its index buffer. Roofs, major windows, signs, lamps and three conductors survive at the longest range. A separate transparent draw carries steam at each of three sites. The layer fades into the pass mist between 398 and 592 m.

| Quality | Fine fittings | Joinery and utility details |
| --- | ---: | ---: |
| Fast | 44 m | 115 m |
| High | 76 m | 174 m |
| Ultra | 108 m | 225 m |

The cockpit mirror uses its own detail setting. It draws joinery within 44 m and the building silhouettes beyond that, even if the opposite end of the row is in the windscreen. Each camera culls the row independently. Fast skips the rear view. The [utility wires](../../src/prototypes/lowbeam/ridge/hamlet/lines.ts) face the current camera. The shader uses the viewport height to keep each thin cable about one pixel wide, reducing contrast in proportion to its apparent thickness.

## Checks on the release route

The three cases from the handover are at 272, 278 and 662 m on the descent. At each station the edge of the mirror frustum touches the bounds of a village block beyond the old 344 m cutoff. The original sweep now retains all 1,730 intersecting boxes. A box can reach into the frame without a visible building, so the second check uses the [cockpit camera](../../src/prototypes/lowbeam/cockpit/rearview.ts) and reads the render target.

- Across 12,604 cockpit poses in both directions, all 16 blocks appeared in the sweep and none was culled early. At 20 selected positions, the test compared the normal image with a second render that drew all blocks at the same detail settings. The images matched at all 2,446,080 pixels across High (336 × 112) and Ultra (504 × 168).
- On the 32 m span by the fishery, five viewing distances from 14 to 92 m exposed gaps in the power lines. Before the width adjustment, the High mirror drew the strand in 241 of 842 expected pixel columns. It now covers all 842, with full coverage at 168, 360, 720 and 1,080 pixels high too.
- Three visits with one renderer drew and released all 19 meshes, four materials and three textures each time. Geometry, texture and shader program counts returned to baseline. All 32 repeated views matched the first visit. An additional reload of the complete pass reproduced the inn view.
- The plume above the tea room chimney, split curtain and mast beacon changed between two replay times. Returning to the first timestamp or advancing with motion set to zero gave identical pixels.

These peaks count only the roadside layer. The chase sweep sampled every 2 m in each direction at 16:9. The cockpit columns include the main and mirror passes on the same update. Call and triangle maxima can occur in different frames.

| Quality | Chase calls | Chase triangles | Cockpit calls | Cockpit triangles |
| --- | ---: | ---: | ---: | ---: |
| Fast | 7 | 57,228 | No rear pass | — |
| High | 8 | 62,834 | 12 | 91,832 |
| Ultra | 8 | 72,342 | 12 | 93,306 |

Between 2,500 and 3,700 m the chase views submitted no roadside geometry. These measurements came from headless Chromium on a desktop RTX 4090. The Fast review used an 844 × 390 viewport. The hardest view for the wires is the 112 px mirror against the dark treetops near the inn. Check it on the way up and down. Sustained frame rate and legibility on a physical phone still need a playtest.

## Visual references

The structures, layouts, lettering and props were built for this road. The reference images informed proportions, materials and sightlines.

- [Hatajuku](https://tomozoaruku.blog89.fc2.com/blog-entry-1041.html) for the way utility poles and workshops follow the bend. [Hōshi Onsen](https://1onsen.com/housionsen.html) for the rhythm of timber bays and deep eaves. [Shimoda](https://www.guidoor.jp/en/places/620) for the diagonal storehouse joints.
- [A Wachi sawmill](https://ameblo.jp/fm7811/entry-12824031582.html) for the relationship between the log yard, ductwork and sheds. [East Izu](https://pony3.hateblo.jp/entry/2022/10/19/180732) and [Futō harbour](https://ameblo.jp/resort129futo/entry-12962669898.html) for boat storage and compact delivery vehicles.
- [The Hara shrine approach](https://www.okayama-jinjacho.or.jp/search/16948/) and [a wooded roadside shrine](https://ameblo.jp/330yen330yen/entry-12464716771.html) for the stepped terrace, rope and gate. [Izu's mountain tea room](https://kanko.city.izu.shizuoka.jp/sightseeing/togenochaya/) for the depth and silhouette of the thatch.
