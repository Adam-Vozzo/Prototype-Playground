# The working waterfront

Use free drive in `#/lowbeam`. The distances below follow the centreline of the 6,912 m loop. All four views open to the left. A wide chase camera in the left lane gives the longest view over the rail. The train runs on the game clock, so its position on arrival varies with lap pace.

| Metres | What to watch | Local review |
| --- | --- | --- |
| 870–1,008 | The Foundry hoist comes out from behind the stacks. Look beyond the containers for vans crossing in front of the warm loading bays and the cooler dispatch windows. | `foundry-run.mp4` from 2.4 to 3.6 s. Hold at 1,001 m for `foundry-fixed.mp4`. |
| 4,475–4,748 | Freight Basin opens under the next flyover. The storage rows give way to the cold store, parked trailers and two tanks connected over the access road. | `basin-run.mp4` from 1 to 4 s. See `after/4525.jpg` and `after/4630.jpg`. |
| 5,400–6,108 | Just beyond the wet-surface sign, the train draws alongside through Salt Market. Its tail lamps, lit coaches and roof boxes slide past the nearer road lamps. | `market-run.mp4` begins at 5,430 m. `market-fixed.mp4` holds at 5,558 m. |
| 6,768–6,912 | The city opens beneath the first overpass. A two-deck ferry is tied up behind the promenade lamps. A shuttle waits at the lit shelter below the bend. | `pier-run.mp4` around 2.4 s and `after/6860.jpg`. The water-level views in `berths/` are diagnostic cameras. |

Review files live under `lowbeam.local/quays/`. Start with `waterfront-pairs.mp4`. The left side hides the additions, including their points and sea reflections. The right side shows the same scene with them enabled. Each half keeps the left 640 pixels of a 960 × 540 chase frame. The comparison opens on the Foundry drive, stops at the mill at 4.4 s and cuts to the train pass at 7.6 s. Each pair uses identical camera and projection matrices.

The four rows in `after-pairs.jpg` and `after-pairs-detail.jpg` use 1,001, 5,610, 4,630 and 6,860 m. The first revisits the empty ground in the earlier city critique. The train shot is at 60 m/s. The other three use the slower left-side chase view to show the ground beyond the rail.

## Construction

[The harbour builder](../../src/prototypes/lowbeam/harbour/index.ts) registers the new [quays](../../src/prototypes/lowbeam/harbour/quays/index.ts) with the existing occupied-area tests. The old building berth, wheel, skyline and bridge remain in their own modules. There are no new downloads or changes to driving physics, road traffic or collision rules.

- The buildings and service roads sit on the existing reclaimed land at −10.5 m. The ferry is 53 m long and 11 m across. Its hull meets the sea at −14 m. Seven of the new practical lights feed the existing wave-distorted reflection pass. The hull, its moorings and the bus stay still.
- The [Foundry yard](../../src/prototypes/lowbeam/harbour/quays/foundry.ts) uses the four loading hoods of two existing sheds. Four vans share one draw. Two are backed into bays and two run in opposite directions at 8.85 and 7.41 m/s on a 218 m service street. Their short light pools and tyre shadows follow the vehicles. Each wraps inside a covered gate.
- The [railway](../../src/prototypes/lowbeam/harbour/quays/line.ts) occupies three 276 m sections of the route. Its 22 m offset gives 832.64 m of actual track. The grade rises 0.8 percent. The ends close into covered approaches. [Two eight-car trains](../../src/prototypes/lowbeam/harbour/quays/train.ts) use one shared coach geometry and one draw per visible train. Each rigid car is aligned to two bogie positions sampled 11.92 m apart. There is an 18.25 m pitch and a 550 m headway at 21.5 m/s.
- The [paint and light map](../../src/prototypes/lowbeam/harbour/quays/paint.ts) is one 1,024 × 1,024 sRGB canvas with mipmaps. The game draws the markings, wet patches, signs, shutters, windows and passengers locally. The railway crosses each world X coordinate once. A narrow row of the map therefore holds the work-light colours at the real masts. Passing windows also light the near lip of the girder.
- All vehicle positions come from the replay clock. A seek reconstructs their transforms directly. A paused frame can change the camera without uploading the same instance matrices again. Nearby cells remain eligible for the cockpit rear glass, whose diagonal view extends beyond the forward camera. The harbour disposes shared geometry once and the quays release the instance buffers, material and map.

The city critique and local night-driving references informed the interval between bright pools, the gaps in building silhouettes and how long the passing lights stay visible at speed. Every shape and surface in this pass is generated in the project.

## Review and cost

The local harness uses the game’s cameras and film pass in muted Chromium on ANGLE D3D11. The driving clips start at chosen locations and times. The game steps the car and traffic at 120 Hz and captures a frame at 20 Hz. The fixed shots leave the car in place and advance traffic and the clock. Water-level inspection uses a separate camera. See `proof.json` in the review folder for the measurements, clip timing and CPU log identifiers.

- The driver catches the train at 208 km/h in `market-run.mp4`. With the camera and clock held equal, hiding just the coaches changed pixels in each of 34 successive samples from 0.0 to 6.6 s, taken every 0.2 s. More than 10,000 pixels changed in each sample from 2.6 to 6.4 s at 960 × 540. The threshold was a difference over 16 in any 8-bit colour channel. `market-cab.mp4` shows a second approach from inside the car with the train visible for 5.8 s. `last-train.mp4` shows a later encounter at 212 km/h, where the noise wall gradually closes the view.
- The same test at Foundry Row hides just the two moving vans, keeping their light pools and both parked vehicles. The bodies registered in seven consecutive samples in the moving shot and all 26 samples of the fixed shot. The maximum in the latter was 1,270 pixels at 1120 × 630.
- At the ferry, switching off only the seven new reflection sources changed 94,814 pixels in `berths/landing.jpg` and 53,799 in `berths/mooring.jpg` above an 8-level threshold at 1120 × 630. Repeating the same time with the sources restored gave identical raw pixels. The sea reflects lights. It does not render a second copy of the hull.
- The narrow 390 × 844 chase view still catches the train and mill sign. Much of the loading yard and the ferry fall outside that crop. The menu, wheel, Narrows and both bridge shots were identical with the additions hidden or shown. The start, crane and Cutting views picked up small distant changes.

The table counts additional draws and submitted triangles per camera. Each sweep includes locations every 24 m or 48 m plus hand-picked views. The 75 glow points and seven reflected strips use existing draws. The triangle counts include the 14 triangles in those strips. Where enabled, the wet-road camera had the same peak as the main view.

| Camera and quality | Views | Mean draws | Mean triangles | Peak draws | Peak triangles |
| --- | ---: | ---: | ---: | ---: | ---: |
| Chase 1280 × 720, medium | 299 | 1.46 | 4,175 | 6 | 18,588 |
| Cockpit 1050 × 450, medium | 299 | 1.59 | 4,513 | 6 | 18,588 |
| Rear glass in the cockpit | 299 | 0.74 | 2,116 | 4 | 14,274 |
| Bonnet 1050 × 450, medium | 299 | 1.59 | 4,521 | 6 | 18,588 |
| Chase 390 × 844, low | 156 | 1.21 | 3,397 | 6 | 18,588 |
| Close chase 1280 × 720, high | 156 | 1.58 | 4,532 | 6 | 18,588 |

Eight unique geometries plus instance matrices use 1,723,516 bytes. The RGBA8 map with mipmaps uses about 5.33 MiB. On a GeForce RTX 4090, seven GPU timer samples ranged from 0.008 to 0.508 ms per isolated 1280 × 720 view. Each was the mean of 21 renders of the additional scenery, glow points and water strips into a cleared half-float target. This excludes the rest of the world, separate cameras and post-processing. Use the draw counts to compare profiles. The timing varies with machine load.

## Regression checks

- `geometry.mjs` compares 19,464 static triangles and vehicle bounds at 24 Hz over a complete 51.16 s railway cycle against 2,030 road volumes, 2,107 flyover parts and 581 building footprints. Only the two attached shed fronts allow fixtures to penetrate up to 1.4 m. The lowest overhead gaps were 5.28 m above the carriages, 2.32 m above railway hardware and 7.42 m above the vans. The checks covered 14,238 active coach poses and 4,916 van poses.
- `surroundings.mjs` checks transverse intersections against the original harbour meshes, including projecting columns. The expected contacts are the apron and pier foundations meeting existing posts, and doors, ducts and brackets mounted on the two sheds. The far service gate fits between the projecting ribs of the neighbouring office.
- `runtime.mjs` compares repeated construction, 80 seeks through the timetable, movement at constant speed, unchanged instance buffers during pause and 91 resource releases. The browser also checks the renderer after leaving the world. Its geometry and texture counts returned to zero.
- `visibility.mjs` compares the normal harbour with the new cells forced on and their per-mesh frustum tests disabled. At 49 positions each, the chase and cockpit views, both wet-road views and cockpit rear glass gave 245 matching pixel comparisons.
- `gate.mjs` compares frames immediately inside the ends of the track and on either side of each van’s return. In 81 chase views, suppressing the relevant vehicle and the van light pools changed no pixels. The same test in the open changed 12,412 pixels for one coach and 280 for one van above a threshold of 16.

The shared machine briefly exceeded the 80 percent CPU target during the first cockpit capture. At 17:38:33 UTC on 31 December 2026, `three-nights.local/logs/cpu-6428.csv` recorded 83 percent total and zero percent for the limited job. The following reading was 65 percent. The log does not identify a cause. The repeated cockpit capture peaked at 43 percent total.

Run from the project root with the local Vite server on port 5273. These are local review files. The game runs without them. Run one at a time. The capture script exits if another headless session is active.

```powershell
./three-nights.local/limit.exe 4 node node_modules/typescript/bin/tsc --noEmit --pretty false
./three-nights.local/limit.exe 4 node lowbeam.local/quays/geometry.mjs
./three-nights.local/limit.exe 4 node lowbeam.local/quays/surroundings.mjs
./three-nights.local/limit.exe 4 node lowbeam.local/quays/runtime.mjs
./three-nights.local/limit.exe 4 node lowbeam.local/quays/compare.mjs all 1280x720 1
./three-nights.local/limit.exe 4 node lowbeam.local/quays/inspect.mjs berths 1120x630
./three-nights.local/limit.exe 4 node lowbeam.local/quays/pair-motion.mjs foundry
./three-nights.local/limit.exe 4 node lowbeam.local/quays/pair-motion.mjs market
./three-nights.local/limit.exe 4 node lowbeam.local/quays/motion.mjs market-run rail 960x540 20 1 4
./three-nights.local/limit.exe 4 node lowbeam.local/quays/motion.mjs foundry-fixed street 1120x630 20 1 4
./three-nights.local/limit.exe 4 node lowbeam.local/quays/visibility.mjs visibility-final 2 1050x450
./three-nights.local/limit.exe 4 node lowbeam.local/quays/gate.mjs
./three-nights.local/limit.exe 4 node lowbeam.local/quays/cost.mjs final-chase 1280x720 0 24 1 1
./three-nights.local/limit.exe 4 node lowbeam.local/quays/sheets.mjs
```
