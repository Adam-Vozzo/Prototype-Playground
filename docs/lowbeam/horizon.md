# Nami Pass at first light

The driver gets three views of the same bay. At Breakwater, a strip of apricot light opens between the trees and a low bank of cloud. A gap to the right of Kite Bridge frames the split rim of a volcano. On the summit straight the sun clears the cloud bank about six degrees to the right of the road. The wet track leads into the light while the southern peaks and offshore rocks remain visible over the rail.

## From the car

Distances use the uphill centreline on both runs.

| Metres | What to check |
| --- | --- |
| 0–350 | Cool indigo headlands and lavender water under the orange strip. The first ferry is a small moving light in the bay. |
| 1,730–2,010 | Orange light fills the gap at the crest between two tall banks of trees. The sun itself is still below the horizon. |
| 2,880–3,192 | At Kite Bridge, look right past the span for pale streaks down the caldera and the ferry's wake. The light on the sea breaks at the small island. |
| 5,740–6,000 | The road and car catch the sun. Look farther right for the second group of peaks and left across the water for the broken rim. |
| 3,320 and 2,200, descending | Check the tops of the local trees where they overlap the distant hills. The foot of each ridge should dissolve into the valley mist. |

## Looking at real coastlines

The narrow orange strip above the muted water in [dai's view across Sagami Bay](https://dg1217.seesaa.net/article/507691592.html) guided the early palette. [Kawara's drive through Hakone and east Izu](https://grand-touring-japan.travel.coocan.jp/touring/2008tour/november/izu1122/index.htm) suggested the broken reflection and the bright edges of a cloud bank. The [lookouts near Itō](https://itospa.com/feature/detail_165.html) and [Taikanzan above Lake Ashi](https://chafuka.jp/mtfuji/viewspot/detail.html?CN=1338) informed the spacing of the islands and the drop in contrast between successive ridges. The pass, coast and weather are original. Reference photographs stay out of the game.

## Integration

[prepareHorizon()](../../src/prototypes/lowbeam/ridge/horizon/index.ts) decodes the local cloud map and prepares the static coast and wave data. Await it before calling `createHorizon(scene, air)`. Update [air](../../src/prototypes/lowbeam/ridge/air.ts) once per frame, then call `horizon.update(view, camera)`. Reuse the scene for the other cameras. The shaders read the active view and projection, including a shifted lens, and use the shared deterministic clock. Output stays in scene-linear HDR for [film](../../src/prototypes/lowbeam/film.ts).

Car glass borrows `horizon.sheet` and [sheetGLSL](../../src/prototypes/lowbeam/ridge/horizon/light.ts). Use `cloudUvAt(ray, eye, rClock, 0.)` for the lower deck and `1.` for the higher one. Release the glass materials before calling `horizon.dispose()`. The horizon removes its meshes and releases both textures, the geometries and the materials. Decoded source data remains available for the next race. A failed image decode leaves a clear sky and allows the next preparation to retry.

## How the light works

- [Sky](../../src/prototypes/lowbeam/ridge/horizon/sky.ts) reconstructs the eye ray from a single triangle at far depth. Only the lateral projection terms enter the ray, so an oblique reflection clip plane can replace the depth row. A stereographic map allocates extra detail to the eastern sky. Its upper and lower layers drift independently with the wind and camera. Cloud opacity also cuts into the filtered solar disc.
- [Open water](../../src/prototypes/lowbeam/ridge/horizon/bay.ts) is a plane at sea level. Only depth beyond the far plane is clamped. Crossed swells, broad slicks and smaller glints follow world coordinates. Two adjacent wave scales blend according to the pixel footprint. A broad copper reflection develops before the narrow path of light reaches the boat.
- [Headlands](../../src/prototypes/lowbeam/ridge/horizon/coast.ts) use ten hand-shaped profiles, each specified by bearing clockwise from north, range in kilometres and elevation in metres. Their shared survey origin is at X −1,000 m, Z −3,450 m. Each one has real parallax, a broken crest and a short translucent edge below the waterline. The profiles draw far to near at far depth. Inland, the lower sky, sea and ridges approach the forest's `ridgeMist` colour together.
- [Ferry](../../src/prototypes/lowbeam/ridge/horizon/ferry.ts) draws a filtered port profile and a separate wedge of wake in one call. It travels north at 6.9 m/s and fades into the outer channel between 245 and 344 seconds. At driving distance a lit window or the mast lamp can cover less than one pixel.

The only packaged image is [clouds.webp](../../src/prototypes/lowbeam/ridge/horizon/clouds.webp), a 2,048 × 2,048 optical map, 1,280,450 bytes on disk. It uses the default linear data interpretation. Red stores the square root of integrated direct light, green stores opacity and blue stores the wispy upper layer. The original bake marches 82 samples through a warped density field and takes six shadow samples at occupied positions. It uses a 128³ seeded volume and an opening in the cloud cover along the final bearing. The runtime samples this map and a separate seeded 256² texture for water and rock detail. Together the two RGBA8 mip chains occupy about 21.7 MiB.

## Rendering and checks

The horizon adds no render targets. Four opaque-queue calls follow the local geometry and respect its depth. The coast and ferry blend their edges without writing depth. Fast mode switches to a second index range in the same buffer, keeps the surveyed points, omits the ferry and shoreline reflections, and samples both cloud layers together. It also skips the cloud reflection on the water and the finest rock texture. No material recompilation or asset load is needed to change tier.

The table records GPU time for the horizon alone in muted Chromium on an RTX 4090 with ANGLE D3D11. Each row uses 80 WebGL timer queries after warmup, with a half-float target and the clock advancing at 60 Hz. The queries bracket the first and last horizon draws. They exclude clears, depth mask setup, multisample resolve, film and the rest of the world.

| View | Pixels | Calls | Triangles | Median ms | 95th percentile ms |
| --- | --- | ---: | ---: | ---: | ---: |
| Fast | 960 × 540 | 3 | 8,181 | 0.010 | 0.243 |
| High | 1,440 × 810 | 4 | 31,241 | 0.069 | 0.152 |
| High with the lower 56% occluded | 1,440 × 810 | 4 | 31,241 | 0.033 | 0.048 |
| Wide | 2,142 × 918 | 4 | 31,241 | 0.131 | 0.144 |
| Ultra, 4× MSAA | 1,920 × 1,080 | 4 | 31,241 | 0.232 | 0.254 |
| Rear view | 512 × 176 | 4 | 31,241 | 0.010 | 0.035 |

Timing varied on the shared machine. The test flushes the queue every five draws of the scene, then yields to the browser. Before adding that flush, some samples took several milliseconds. Even empty control queries occasionally spiked. All 480 measurements in the table were available with no disjoint events. Integrated and mobile GPUs remain unmeasured.

The camera check compares raw half-float RGB before film. A repeated shot, a return from Fast to Ultra, an oblique projection, a road-plane reflection with and without a second update, and changing the rear camera's far plane from 1,850 to 244 m all produced identical pixels in their respective pairs. A shifted quarter-frame matched the equivalent crop to a mean absolute error of 0.00000027. Eight create, draw and dispose cycles left zero tracked textures, geometries, programs or scene children in the isolated renderer.

Three full turns at 280, 3,010 and 5,900 m returned to the starting image. Between 18-degree steps, the sweep reprojects overlapping pixels and compares approximate display luminance. At the summit the 99th-percentile differences were two levels in the upper sky, five around the ridges and six over the sea on an eight-bit scale. The smallest bright wave facets vary most under resampling.

A long-lens shot from Breakwater initially exposed dark lines under a headland. Displacing the shoreline with the same fine noise as the summit had folded small triangles over each other. The setback now follows the underlying slope. A check every 25 m from −200 to 6,200 m, at the centre and 5 m to either side, found no reversed contours or flipped triangles in either index range. The closest point on the sampled outer coast was 3.08 km away. All driving, photo and reflection cameras are above sea level.

The private harness in `lowbeam.local/horizon/` uses the existing Vite server on port 5273 and muted headless Chromium. The commands below run from the project root. Paths after the test name identify local output folders.

```powershell
./three-nights.local/gentle.exe 3 node lowbeam.local/horizon/run.mjs report check 80
./three-nights.local/gentle.exe 3 node lowbeam.local/horizon/run.mjs proof check east sun low bridge wide tall photo stack
./three-nights.local/gentle.exe 3 node lowbeam.local/horizon/run.mjs drive game 0 352 1880 3020 5740 5900-cabin 5900-rear 5900-photo 3320-return 2200-return
./three-nights.local/gentle.exe 3 node lowbeam.local/horizon/run.mjs drive game 352-blue 3020-sun 5760-point
./three-nights.local/gentle.exe 3 node lowbeam.local/horizon/run.mjs road game climb descent
./three-nights.local/gentle.exe 3 node lowbeam.local/horizon/folds.mjs
./three-nights.local/gentle.exe 3 node node_modules/typescript/bin/tsc --project lowbeam.local/horizon/tsconfig.json --pretty false
```

For a local review, `valley2/climb.png` and `valley2/descent.png` cover 32 driving views each. The matched shots in `valley1/` show the effect of the inland mist at 2,200 and 3,320 m. The `final/` folder has full-resolution driving, photo and water studies, the paired Fast view, and the timing and projection reports. Look at `352-blue.png`, `3020-sun.png` and `5760-point.png` together to see the lighting change through the game's photo lens. The harness also simulates an interrupted cloud decode, checks that the clear sky draws, then retries and checks the restored map.

The cloud source is in the same private folder. `cloud.frag` defines the density, light integration and cirrus. To regenerate the comparison files locally, use the two commands below. The second writes three candidate encodings to the bake folder. The packaged file uses the quality 98 version.

```powershell
./three-nights.local/gentle.exe 3 node lowbeam.local/horizon/run.mjs bake bake 2048 82 28793
./three-nights.local/gentle.exe 3 python -B lowbeam.local/horizon/compress.py bake
```
