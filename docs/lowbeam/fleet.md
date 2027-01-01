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
| `signal` | Optional turn request in vehicle coordinates. −1 flashes left, +1 flashes right. Zero and missing values leave the signals off. |
| `id` | Optional stable driver identity for the relay cycle. Use the same ID across mirror, chase and replay passes. |
| `visibility` | Optional coverage from 0 to 1 when a chase camera passes through a vehicle |
| `seconds` | Absolute simulation time for this update |

### Models

Widths describe bodywork. Mirrors project beyond those widths. Lengths include the plate and bumper hardware.

| Kind | Body | Length × width | Recognition cues | Triangles |
| --- | --- | --- | --- | ---: |
| 0 | Compact hatch | 4.4 × 1.8 m | Long doors, roof lip, horizontal twin bars, five-spoke alloys | 4,074 |
| 1 | Square sedan | 4.4 × 1.8 m | Notched boot, chrome waist, long split lamps, narrow spokes | 4,130 |
| 2 | Taxi | 4.4 × 1.8 m | Tall cabin, roof lantern, checked belt, wing mirrors, steel wheels | 4,324 |
| 3 | Station wagon | 4.4 × 1.8 m | Long roof, quarter glass, luggage rails, dark cladding, upright lamps | 4,334 |
| 4 | Courier van | 4.8 × 1.95 m | Raised roof and crossbars, sliding door track, twin rear windows, amber stripe | 4,506 |
| 5 | Box truck | 7.4 × 2.4 m | Cab over engine, corrugated box, dual rear tyres, guard rails, door rods, marker lamps | 4,878 |

## Art and lighting

The [design sheet](../../lowbeam.local/fleet/sheet.png) establishes the family at front, side, rear and passing angles. The review caught the split van window, a gap at the rear of its cargo panel and the need to carry the wagon lenses around the corners. Compare the [rendered models](../../lowbeam.local/fleet/final/models.png). The local [night motorway reference](../../three-nights.local/reference/lowbeam/still-01.jpg) informed the scale of the truck beside the chase car, the dark wheel wells and the warm streak across the glass. Its [source list](../../three-nights.local/reference/lowbeam/sources.json) stays with the reference. All meshes, markings and lens treatments are generated locally. No reference pixels are in the fleet.

The shell follows transverse sections clipped around open wheel arches. Flanges connect the folded edges to recessed liners. The cabin uses a cambered roof and bowed glazing with seals, pillars and wiper arms. Matching vertices share indices. Creases, changes of finish and atlas seams keep separate vertices.

A single 1024 × 1024 canvas atlas holds the plates, four wheel faces, taxi marks and two fictional port operators. The glints use the two leading point lights in the game and a view-dependent approximation farther away. The road light still controls the broader body response. Another instanced mesh puts soft contact shadows and four tyre patches in each road frame. Road reflections, projected pools, bloom and the film response belong to the world.

Each pane sees the same pair of front seats and one driver. A ray follows the camera direction through opaque glass to the seat backs, headrests, shoulders and head. Their centres and radii are in vehicle metres. As the eye moves along the car the driver passes behind the B pillar. The courier's cargo windows see the partition. Beyond 24 m the interior detail fades into the tint and reflections. There is no transparent sorting between vehicles.

The [cabins](../../src/prototypes/lowbeam/fleet/cabin.ts) carry the location of the right headrest in each window's three unused tint channels. Adjust `rests` when changing the seat height or moving the cab. The same file places a pair of vinyl panels on opposite sides of the courier door reveal. The door recess passes between the striped emblem and the complete Hamakaze Express wordmark, each on its own section of [the atlas](../../src/prototypes/lowbeam/fleet/atlas.ts).

### Direction signals

[Freeway drivers](freeway-traffic.md) use their own left and right on both decks. To see the difference, follow a sedan passing a slower courier. The amber corner lamps start flashing before the front wheels move across the line. Change to a view facing the same car and the illuminated corner changes sides on screen.

Each front and rear cluster has a separate turn lens. The hatch keeps the inner half of its lower red strip alongside the new lens. The small side repeater sits over the rear edge of the front wheel opening. The truck's amber roof markers and the wagon's lower amber lamps stay steady when turning. The stop lamps brighten independently under braking. Cars in other modes that omit `signal` do not flash.

The [fleet update](../../src/prototypes/lowbeam/fleet/index.ts) derives one signed intensity from driver ID and absolute time. The period ranges from 0.663 to 0.727 s. A short rise and a slower decay soften the filament. The second component of the existing coverage attribute carries the pulse. The [material](../../src/prototypes/lowbeam/fleet/lighting.ts) picks the matching side from the lens position in car space, so road direction, mirrors and visibility sorting need no special case.

To regenerate the model, edit the lens dimensions in [fascia.ts](../../src/prototypes/lowbeam/fleet/fascia.ts) and the truck’s rear beam in [truck.ts](../../src/prototypes/lowbeam/fleet/truck.ts), then recreate the fleet. The shell generator and canvas atlas run locally at construction. There are no baked meshes to export. In an existing review checkout, the [asset library builder](../../tools/three-nights/lowbeam/asset-library/build.mjs) accepts `--stills TR-` to refresh fleet views and the offline viewer. Run it again without that flag when ready to package the entire catalogue.

### Review

For a matched sweep, load TR-02 with [the inspector](../../tools/three-nights/lowbeam/asset-library/viewer.js) and leave exposure at its default. Orbit a point 1.13 m above the road and 4 cm forward of the car centre at a radius of 4.25 m. An eye height of 1.19 m with a 12° vertical field of view isolates the glass. Check the right-hand driving position and empty left seat through both front and side panes. Inspect TR-03 in profile for any duplicate silhouette, TR-06 from the front corner for the taller cab and TR-05 from the rear and side for the sliding door reveal.

A matched road check placed the camera 1.19 m above the right lane at local station 1,778.54 m on link 58 and station 844.13 m on link 83. An opposing wagon 29 m ahead was largely hidden by the steel median. On the revised level decks, both headlamps show over the lower concrete cap. The guard remains taller at exposed grade changes.

The local D3D11 review used 30 cars at 1600 × 900, five of each body, on an RTX 4090. The extra lamp housings and folded panel edges brought the fleet from 130,210 to 131,290 triangles across the same seven draws. Reordering two signalling sedans and stepping the clock backward reproduced the pulse at all 360 sampled instants. All 24 combinations of body, front or rear view and selected side lit the intended corner. All 36 comparisons of the dark interval against an idle signal matched pixel for pixel. Disposal returned geometry and texture counts to zero.

The matched run alternated both fleets in one renderer over 18 pairs of 14 draws per version. The median CPU update for 30 cars rose from about 4.2 to 4.6 µs. GPU times varied from 0.046 to 1.32 ms per pass under the CPU guard. The median paired ratio was 0.995, with too much variation to resolve a small difference. These measurements cover the fleet alone.

## Earlier review

These captures and scripts live in [the local review folder](../../lowbeam.local/fleet/). The first race in [the playable](http://127.0.0.1:5273/#/lowbeam) starts with **W**. From a fresh profile, hold throttle and pass the first truck on its right.

- The live keyboard run includes [approach](../../lowbeam.local/fleet/latest/arrival.png), [closing](../../lowbeam.local/fleet/latest/tail.png), [the 205 km/h truck pass](../../lowbeam.local/fleet/latest/overtake.png), [departure](../../lowbeam.local/fleet/latest/leave.png), [the taxi](../../lowbeam.local/fleet/latest/taxi.png) and [the second pass at 224 km/h](../../lowbeam.local/fleet/latest/alongside.png). The [drive log](../../lowbeam.local/fleet/latest/trip.json) recorded two passes and zero impacts.
- A second live run held the truck's lane. The [impact](../../lowbeam.local/fleet/impact/contact.png) and [braking to a stop](../../lowbeam.local/fleet/impact/stop.png) show the door hardware and the clearance from the chase view.
- At 430 × 932, the [portrait chase](../../lowbeam.local/fleet/narrow/slip.png) and [portrait cockpit](../../lowbeam.local/fleet/narrow/courier.png) exercise the near edges of both camera views in desktop Chromium.
- The [four-second silent pass](../../lowbeam.local/fleet/tunnel-pass.mp4) and [frame strip](../../lowbeam.local/fleet/tunnel-strip.png) use the game's camera, road and film with scripted traffic distances to exercise all six models across the tunnel entrance. The [cockpit view](../../lowbeam.local/fleet/road-4/courier.png) checks the van at arm's length.
- The [early sedan](../../lowbeam.local/fleet/trial/1-quarter.png) shows the clipped corner lens and a split glass highlight. The [revised sedan](../../lowbeam.local/fleet/final/1-quarter.png) follows the fender and uses both lamp directions. The [early wheel blur](../../lowbeam.local/fleet/optics/wheel-speed.png) crossed the centre of the atlas incorrectly. The [revised blur](../../lowbeam.local/fleet/optical-final/wheel-speed.png) is centred on the hub.
- At the same camera position, compare [running lamps](../../lowbeam.local/fleet/optical-final/running.png) with [brakes](../../lowbeam.local/fleet/optical-final/braking.png), and [low light](../../lowbeam.local/fleet/optical-final/dark.png) with [full road light](../../lowbeam.local/fleet/optical-final/lamp.png). The [HDR check](../../lowbeam.local/fleet/optical-final/response.json) measured a 3.47–3.64× rise in summed red radiance above the bright-red threshold. Rolling direction and reduced spoke contrast at speed passed.

### Original fleet cost and limits

The [30-car frame](../../lowbeam.local/fleet/performance.png) and [measurements](../../lowbeam.local/fleet/performance.json) use five of each kind at 1600 × 900 in muted, headless Chromium with ANGLE D3D11 on an RTX 4090. The isolated HDR scene submitted **7 draws and 130,210 triangles per pass**. A full extra reflection pass can draw those same batches again. With fewer kinds visible, empty batches skip drawing.

| Measurement | Median | 95th percentile |
| --- | ---: | ---: |
| Update 30 transforms, colours, lamp and wheel states | 0.0057 ms | 0.0086 ms |
| CPU submission including update | 0.1 ms | 0.2 ms |
| GPU time per pass with four point lights, 10 timed groups of 12 draws of the scene | 0.6293 ms | 0.6923 ms |

The grouped GPU timing reduces interference from browser scheduling under the 4% job cap. Individual frame queries varied with the browser cadence and reported a 7.46 ms median. Neither timing predicts whole-game frame rate. Cold construction reached roughly 0.53 s in the capped browser, while three repeat constructions took 12–18 ms. The test found no zero-area triangles or WebGL errors. After disposal, the seven geometries and single atlas dropped to zero in renderer memory. Empty arrays, capacity truncation, reordered cars, and recreation on the same scene passed.

The closest stationary view exposes the simplified interior and printed wheel faces. Japanese lettering depends on local font coverage. Low-end GPUs and physical mobile devices were not tested.

### Original fleet reproduction

The original review used a separate 4% CPU guard and a local Vite service on port 5273. These archived commands refer to that checkout. Current captures use the asset library builder above.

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
