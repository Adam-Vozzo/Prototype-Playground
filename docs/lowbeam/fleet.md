# Lowbeam traffic

The important view is the last second before passing. A narrow pair of red bars resolves into a taxi or a hatch, the truck fills one edge of the frame, and the coupe stays legible between them. The glass and paint stay subdued. Brakes, headlamps and the taxi lantern get the brightest values.

## Integration

[The fleet entry point](../../src/prototypes/lowbeam/fleet/index.ts) exports `createFleet(scene, capacity)` and `FleetCar`. Call `update(vehicles, seconds)` once before drawing the scene and any road reflections. Call `dispose()` when removing the world.

The caller supplies a culled array, ordered by priority if it might exceed capacity. The renderer takes the first valid entries up to the limit. An empty array hides the whole fleet. It never advances a vehicle or changes a supplied matrix. Keep the same matrix object for each vehicle when possible, so changes of speed integrate smoothly into wheel rotation across sorting and culling.

| Input | Meaning |
| --- | --- |
| `matrix` | Rigid Three.js transform in metres. The longitudinal centre is at the origin, tyre contact is at Y = 0, right is +X and forward is −Z. |
| `kind` | Model index in the table below |
| `paint` | Packed sRGB hex. The courier van mixes the supplied colour with 66% ivory in linear space to keep dark fleet colours conspicuous. |
| `light` | Road lamp intensity from 0 to 1 |
| `brake` | 0 for running lights, 1 for braking |
| `speed` | Metres per second, used for wheel phase and spoke blur |
| `seconds` | Absolute simulation time for this update |

### Models

Widths describe bodywork. Mirrors project beyond those widths. Lengths include the plate and bumper hardware.

| Kind | Body | Length × width | Recognition cues | Triangles |
| --- | --- | --- | --- | ---: |
| 0 | Compact hatch | 4.4 × 1.8 m | Long doors, roof lip, horizontal twin bars, five-spoke alloys | 4,038 |
| 1 | Square sedan | 4.4 × 1.8 m | Notched boot, chrome waist, long split lamps, narrow spokes | 4,098 |
| 2 | Taxi | 4.4 × 1.8 m | Tall cabin, roof lantern, checked belt, wing mirrors, steel wheels | 4,292 |
| 3 | Station wagon | 4.4 × 1.8 m | Long roof, quarter glass, luggage rails, dark cladding, upright lamps | 4,302 |
| 4 | Courier van | 4.8 × 1.95 m | Raised roof and crossbars, sliding door track, twin rear windows, amber stripe | 4,458 |
| 5 | Box truck | 7.4 × 2.4 m | Cab over engine, corrugated box, dual rear tyres, guard rails, door rods, marker lamps | 4,842 |

## Art and lighting

The [design sheet](../../lowbeam.local/fleet/sheet.png) establishes the family at front, side, rear and passing angles. The review caught the split van window, a gap at the rear of its cargo panel and the need to carry the wagon lenses around the corners. Compare the [rendered models](../../lowbeam.local/fleet/final/models.png). The local [night motorway reference](../../three-nights.local/reference/lowbeam/still-01.jpg) informed the scale of the truck beside the chase car, the dark wheel wells and the warm streak across the glass. Its [source list](../../three-nights.local/reference/lowbeam/sources.json) stays with the reference. All meshes, markings and lens treatments are generated locally. No reference pixels are in the fleet.

The shell follows transverse sections clipped around open wheel arches. Flanges connect the folded edges to recessed liners. The cabin uses a cambered roof and bowed glazing with seals, pillars and wiper arms. Matching vertices share indices. Creases, changes of finish and atlas seams keep separate vertices.

A single 1024 × 1024 canvas atlas holds the plates, four wheel faces, taxi marks and two fictional port operators. The glints use the two leading point lights in the game and a view-dependent approximation farther away. The road light still controls the broader body response. Tinted glass uses shaded seat silhouettes. It is opaque, so there is no transparent sorting between vehicles. Another instanced mesh puts soft contact shadows and four tyre patches in each road frame. Road reflections, projected pools, bloom and the film response belong to the world.

## Evidence

These captures and scripts live in [the local review folder](../../lowbeam.local/fleet/). The first race in [the playable](http://127.0.0.1:5273/#/lowbeam) starts with **W**. From a fresh profile, hold throttle and pass the first truck on its right.

- The live keyboard run includes [approach](../../lowbeam.local/fleet/latest/arrival.png), [closing](../../lowbeam.local/fleet/latest/tail.png), [the 205 km/h truck pass](../../lowbeam.local/fleet/latest/overtake.png), [departure](../../lowbeam.local/fleet/latest/leave.png), [the taxi](../../lowbeam.local/fleet/latest/taxi.png) and [the second pass at 224 km/h](../../lowbeam.local/fleet/latest/alongside.png). The [drive log](../../lowbeam.local/fleet/latest/trip.json) recorded two passes and zero impacts.
- A second live run held the truck's lane. The [impact](../../lowbeam.local/fleet/impact/contact.png) and [braking to a stop](../../lowbeam.local/fleet/impact/stop.png) show the door hardware and the clearance from the chase view.
- At 430 × 932, the [portrait chase](../../lowbeam.local/fleet/narrow/slip.png) and [portrait cockpit](../../lowbeam.local/fleet/narrow/courier.png) exercise the near edges of both camera views in desktop Chromium.
- The [four-second silent pass](../../lowbeam.local/fleet/tunnel-pass.mp4) and [frame strip](../../lowbeam.local/fleet/tunnel-strip.png) use the game's camera, road and film with scripted traffic distances to exercise all six models across the tunnel entrance. The [cockpit view](../../lowbeam.local/fleet/road-4/courier.png) checks the van at arm's length.
- The [early sedan](../../lowbeam.local/fleet/trial/1-quarter.png) shows the clipped corner lens and a split glass highlight. The [revised sedan](../../lowbeam.local/fleet/final/1-quarter.png) follows the fender and uses both lamp directions. The [early wheel blur](../../lowbeam.local/fleet/optics/wheel-speed.png) crossed the centre of the atlas incorrectly. The [revised blur](../../lowbeam.local/fleet/optical-final/wheel-speed.png) is centred on the hub.
- At the same camera position, compare [running lamps](../../lowbeam.local/fleet/optical-final/running.png) with [brakes](../../lowbeam.local/fleet/optical-final/braking.png), and [low light](../../lowbeam.local/fleet/optical-final/dark.png) with [full road light](../../lowbeam.local/fleet/optical-final/lamp.png). The [HDR check](../../lowbeam.local/fleet/optical-final/response.json) measured a 3.47–3.64× rise in summed red radiance above the bright-red threshold. Rolling direction and reduced spoke contrast at speed passed.

### Cost and limits

The [30-car frame](../../lowbeam.local/fleet/performance.png) and [measurements](../../lowbeam.local/fleet/performance.json) use five of each kind at 1600 × 900 in muted, headless Chromium with ANGLE D3D11 on an RTX 4090. The isolated HDR scene submitted **7 draws and 130,210 triangles per pass**. A full extra reflection pass can draw those same batches again. With fewer kinds visible, empty batches skip drawing.

| Measurement | Median | 95th percentile |
| --- | ---: | ---: |
| Update 30 transforms, colours, lamp and wheel states | 0.0057 ms | 0.0086 ms |
| CPU submission including update | 0.1 ms | 0.2 ms |
| GPU time per pass with four point lights, 10 timed groups of 12 draws of the scene | 0.6293 ms | 0.6923 ms |

The grouped GPU timing reduces interference from browser scheduling under the 4% job cap. Individual frame queries varied with the browser cadence and reported a 7.46 ms median. Neither timing predicts whole-game frame rate. Cold construction reached roughly 0.53 s in the capped browser, while three repeat constructions took 12–18 ms. The test found no zero-area triangles or WebGL errors. After disposal, the seven geometries and single atlas dropped to zero in renderer memory. Empty arrays, capacity truncation, reordered cars, and recreation on the same scene passed.

The closest stationary view exposes the simplified interior and printed wheel faces. Japanese lettering depends on local font coverage. Low-end GPUs and physical mobile devices were not tested.

### Reproduction

Run from the project root with the existing Vite service on port 5273. Run one command at a time.

```powershell
./three-nights.local/budget.exe 4 node node_modules/typescript/bin/tsc -p lowbeam.local/fleet/tsconfig.json
./three-nights.local/budget.exe 4 node lowbeam.local/fleet/check.mjs final 0,1,2,3,4,5 quarter,side,front,rear,above 992 .61
./three-nights.local/budget.exe 4 node lowbeam.local/fleet/review.mjs final
./three-nights.local/budget.exe 4 node lowbeam.local/fleet/drive-check.mjs road-4 mixed 1232
./three-nights.local/budget.exe 4 node lowbeam.local/fleet/drive-check.mjs narrow mixed 430 932
./three-nights.local/budget.exe 4 node lowbeam.local/fleet/play.mjs latest 0 1344
./three-nights.local/budget.exe 4 node lowbeam.local/fleet/play.mjs impact 1 1280
./three-nights.local/budget.exe 4 node lowbeam.local/fleet/verify.mjs optical-final
./three-nights.local/budget.exe 4 node lowbeam.local/fleet/bench.mjs performance 1600 120
./three-nights.local/budget.exe 4 node lowbeam.local/fleet/startup.mjs
./three-nights.local/budget.exe 4 node lowbeam.local/fleet/motion.mjs motion 1280 30
./three-nights.local/budget.exe 4 ffmpeg -nostdin -threads 1 -framerate 30 -i "lowbeam.local/fleet/motion/%03d.jpg" -an -c:v libx264 -threads 1 -crf 15 -preset veryfast -pix_fmt yuv420p -movflags +faststart -y "lowbeam.local/fleet/tunnel-pass.mp4"
```
