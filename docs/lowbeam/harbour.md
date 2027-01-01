# Lowbeam harbour

The route passes an active port at 2 AM. A few different kinds of light give the driver bearings. Cold office crowns mark the start, work lamps pick out the cranes, a flare burns across the channel and the wheel comes into view after the long tunnel. The brake lights and the reflective lane markings should stay easier to follow than anything on shore.

## Seeing it from the car

Open `#/lowbeam` and let the menu camera move. Free drive follows the same 6,912 m loop. These distances use the centreline and wrap at the start.

| Metres | What to look for |
| --- | --- |
| 0–540 | Two unequal glass towers at North Quay. The pitched roofs frame a gap above the first overpass. Apartment stairs, rooftop tanks and older offices pass closer to the car. |
| 700–1,150 | A steelworks with paired stacks, expansion bends in the pipes, distillation columns and a lit factory name. |
| 1,370–2,165 | Four rail-mounted container cranes on the left of Lantern Bridge. One boom is down over a feeder ship. Across the water on the right are the tanks and an orange flare. The road, bridge deck, stays and towers are separate scenery. |
| 3,810–4,050 | Three stepped hotels and a 108 m wheel. The first layout put too much of the wheel behind the noise wall. Moving its axle to world coordinates (2134, 53.5, 194) lets it appear through the overpass, then clear the wall at the bend. The menu uses this view near 3,997 m. |
| 4,180–4,650 | A 175 m red travelling crane spans a flooded building berth. The suspended blocks run at different heights. Through the turn, the driver sees the second container terminal across the basin. |
| 5,200–6,912 | Salt Market and Customs Loop close in around the driver. Warm windows and red mast lights return between dark slabs. |

## Looking at real ports

The staggered boom angles and uneven lighting on the [Honmoku waterfront](https://www.nightview.info/detail/yokohama_symbol_tower/) led to the mix of working and stowed cranes. The tiny bright points on the rails matter as much as the striped paint. At [Kitanaka](https://www.nightview.info/detail/kitanaka/), the wheel sits against several different building heights. A short row of descending hotel roofs makes the wheel legible as it turns edge-on. The [Kawasaki works across the water](https://www.nightview.info/detail/higashiougijimaeast_park/) suggested keeping the tank roofs dark and concentrating the brightest colour around a single flare.

The local driving stills from [NIGHT-RUNNERS Prologue](https://store.steampowered.com/app/2707900/) informed the exposure. A few late offices can glow without lighting every floor. The game generates all geometry, lettering and material maps locally. Reference images stay outside the game.

## Integration

[createHarbour](../../src/prototypes/lowbeam/harbour/index.ts) takes the scene and a route exposing `length` and `at(s, x?, h?)`. Call `update(s, seconds, camera)` after setting the camera and before the wet-road reflection. Call `dispose()` when leaving the world. This removes the group and releases its materials, maps, geometry and cabin instance buffer.

- The reclaimed land, berths and landmark sites follow this particular route. Sea level is −14 m and the wharves are at −10.5 m. Bare land and water continue beneath raised roadways. The building plots keep at least 32 m from the sampled centreline before adding eaves, balconies and fixtures.
- [Districts](../../src/prototypes/lowbeam/harbour/districts.ts) use independent seeds for plots, details and lighting. A mipmapped texture array stores room light in RGB and wall reflectance in alpha. Whole banks of office windows share occupancy. Residential windows vary individually. Signs occupy a seventh layer drawn once with system fonts.
- The opaque geometry is grouped into 66 spatial batches. Smaller boxes around occupied parts of each batch keep empty corners from triggering a draw, with extra vertical space for the reflected camera. Fog and a dithered fade soften distant blocks from 645 to 850 m. Shader output is scene-linear, with high-intensity lamps for the game's bloom pass.
- [Water](../../src/prototypes/lowbeam/harbour/water.ts) uses two draws. Selected lamps project a streak onto the sea at the reflected eye ray. Moving waves break up the streaks. This approximates lamp reflections and does not mirror ships or the skyline. One additional point draw supplies the glows, aviation pulses and moving flare.
- In the first skyline pass, only the [wheel](../../src/prototypes/lowbeam/harbour/wheel.ts) moved solid geometry. Its rim turns once every 810 seconds. The 40 cabins change position without rotating. The other skyline batches use static buffers. The later [waterfront pass](quays.md) adds moving vans and an eight-car commuter.

## Checks

The local harness lives in `lowbeam.local/harbour/`. It uses the existing Vite server on port 5273 and muted headless Chromium with ANGLE D3D11. Run one command at a time from the project root.

```powershell
./three-nights.local/budget.exe 4 node lowbeam.local/harbour/journey.mjs journey 1344x756
./three-nights.local/budget.exe 4 node lowbeam.local/harbour/play.mjs comparison 0h,0,1540h,1540,3970h,3970,4250h,4250,6300h,6300 1280x720 1
./three-nights.local/budget.exe 4 node lowbeam.local/harbour/gallery.mjs comparison 2 440
./three-nights.local/budget.exe 4 node lowbeam.local/harbour/clearance.mjs
./three-nights.local/budget.exe 4 node lowbeam.local/harbour/motion.mjs
./three-nights.local/budget.exe 4 node lowbeam.local/harbour/visibility.mjs
./three-nights.local/budget.exe 4 node lowbeam.local/harbour/cost.mjs finalChase 1280x720 0 12 1
./three-nights.local/budget.exe 4 node lowbeam.local/harbour/cost.mjs finalHood 1280x720 3 12 0
./three-nights.local/budget.exe 4 node lowbeam.local/harbour/cost.mjs wideAreas 1680x720 3 12 0
```

The three sweeps used the game renderer at 60 m/s, quality 1, every 12 m for 576 viewpoints per camera. Numbers count harbour objects only. Each column records its own maximum.

| Camera | Main draws | Main triangles | Draws with road mirror | Triangles with road mirror |
| --- | ---: | ---: | ---: | ---: |
| Chase, 1280 × 720 | 16 | 48,124 | 32 | 96,248 |
| Bonnet, 1280 × 720 | 17 | 52,266 | 34 | 104,532 |
| Bonnet, 1680 × 720 | 17 | 53,374 | 34 | 106,748 |

A WebGL timer query on a GeForce RTX 4090 measured 0.012–0.560 ms per isolated harbour pass across six stations, averaging 18 renders at each station to a 1280 × 720 half-float target. Those samples exclude the road mirror, postprocessing, vehicles and the rest of the world. They do not predict performance on integrated or mobile GPUs.

The first ultrawide sweep submitted 122,856 triangles across both passes near Freight Basin. Testing the occupied parts of each block brought that peak below budget. A separate check compared all 66 static batches enabled against the new visibility test from 33 stations, using both the bonnet camera and the wet-road camera. All 66 pairs gave identical RGB pixels at 420 × 180.

The nearest sampled harbour structure was the corner of the second quay, 31.05 m from the road centreline near 3,884 m. The check sampled vertices and edges against the 2 m route frames, excluding continuous land and sea surfaces. Repeated renders at one timestamp gave identical water pixels. Advancing one second changed 78,205 pixels in the 960 × 540 diagnostic. The first cabin returned to its original position after a full revolution and stayed upright at the quarter-turn.

The keyboard test launches from the menu, then starts free drive at 1,280 m via the local debug hook. It keeps normal traffic and controls through both bridge towers, a barrier scrape and hard braking. The narrow portrait camera naturally crops the side cranes on the bridge. The menu still shows the wheel behind the car. Thin spokes and wire stays are the first details to lose definition at reduced rendering resolution.

Local review images are in `journey/` for the moving approach, `comparison/gallery.jpg` for matched views with the harbour hidden and visible, `portlight/` for the dock and water, `finalGame/` for the desktop game, and `vertical/` for a 390 × 844 viewport. The original layout studies are `sheet.png`, `study.png` and `dock.png`.
