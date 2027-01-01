# Kogane Aster 26R driver’s view

[Drive Lowbeam](http://127.0.0.1:5273/#/lowbeam) and press **C** twice from the default chase view. The [tunnel shortcut](http://127.0.0.1:5273/#/lowbeam?at=3128&cam=2) goes straight to the cockpit in development.

[Silent drive, 7.5 s](../../lowbeam.local/cockpit/v6-drive.mp4) · [Truck pass](../../lowbeam.local/cockpit/v6-drive-038.jpg) · [Tunnel](../../lowbeam.local/cockpit/v6-tiles.jpg) · [Sodium light](../../lowbeam.local/cockpit/v6-sodium.jpg) · [Phone](../../lowbeam.local/cockpit/v6-portrait.jpg)

## At the wheel

The road gets the brightest, widest part of the frame. A single amber pressure pod sits below the sightline, left of two mint-green clocks. The 12 o’clock leather stripe shows the steering angle in peripheral vision. A small gold wing on the horn button echoes the Aster’s tail.

I drew the [initial study](../../lowbeam.local/cockpit/study.png) from the proportions of the [Aster sheet](../../lowbeam.local/cars/sheet.png). The local night references in `three-nights.local/reference/lowbeam/` (stills 01, 03, 09, 14 and 20) informed the black levels and short pools of light. All meshes, dial outlines, numerals, screen graphics, grain and shaders are generated locally. The cockpit ships without reference images or downloaded assets.

The [first cluster](../../lowbeam.local/cockpit/v1-cluster.png) crowded the bottom of the scales. The [final cluster](../../lowbeam.local/cockpit/v6-cluster.png) has 128 mm main faces on 142 mm centres, a separate 68 mm gauge, and the gear above the wheel boss. The [early mirror](../../lowbeam.local/cockpit/v1-lamplit.png) had a support clipping the lens. Its [revised mount](../../lowbeam.local/cockpit/v6-mirror.png) ends behind the glass. Inspect the [off-axis dash](../../lowbeam.local/cockpit/v6-profile.png) and [centre stack](../../lowbeam.local/cockpit/v6-console.png) to see the depth of the air vents, receiver, glovebox and shrouds. These detail views use the simple mock street and a separate exposure.

## Integration

The [factory](../../src/prototypes/lowbeam/cockpit/index.ts) exports this interface.

```ts
export interface CockpitState {
  rpm: number
  speed: number
  throttle: number
  brake: number
  gear: number
  steer: number
  boost: number
  light: number
  tunnel: number
  shake: number
  aspect: number
}

export declare function createCockpit(): {
  root: THREE.Group
  update(dt: number, state: CockpitState): void
  dispose(): void
}
```

Attach `root` once to the perspective camera at local identity. Keep the camera in the scene, looking along −Z, with Y up, near plane 0.028 m and eye height about 1.1 m. The parent drives camera motion and projection, hides the exterior for view 2, excludes the cabin from road reflections and runs HDR bloom and tonemapping. The cabin adds no lights, render targets, event handlers or render loop. Call `dispose()` on teardown to detach and release all owned resources.

- Pass seconds as `dt` and viewport width divided by height as `aspect`. The model caps each integration step at 0.1 s. For narrow screens the inner frame advances up to 98 mm toward the eye while the game opens its vertical field from 65° to 87°. The camera and root transforms stay under the parent’s control.
- Send 850–8100 rpm, 0–95 m/s, whole gears 1–6 and steering −1 to +1. Positive turns the wheel clockwise. The rim is 356 mm across, centred 495 mm forward and 284 mm below the eye, with 20.6° rake and ±110° travel. The three needles are pivoted meshes with a 264° sweep. The fixed scales cover 0–9000 rpm, 0–360 km/h and −0.5 to +1.5 bar. Pressure is inferred from boost and throttle.
- Throttle, brake, boost, lamp strength, tunnel enclosure and shake use 0–1. Changes in lamp strength move the light across the trim and curved instrument covers. The interior shaders mix warm street light with cool tunnel light, with separate grain and specular response for leather, felt, vinyl, glass and metal. The parent supplies the final film treatment.
- The odometer starts at a fictional 12,863.7 km. It integrates only distance received during updates, with no persistence. Gear and drum changes update a 224-byte UV range on the shared atlas. The radio, switches and vents are decorative. The mirrors show receding lights, lane markings and the car’s flank procedurally. They do not display rear traffic. The mirror casing and cowl retain neutral silver regardless of garage paint.

## Verification

The [input-only drive](../../lowbeam.local/cockpit/journey.mjs) uses the second duel, seed 122, four simulation steps per captured frame and no car pose edits. The [225-frame trace](../../lowbeam.local/cockpit/v6-motion.json) covers 482.83 m, reaches 72.7 m/s, records one pass with zero impacts and changes to sixth at frame 69 and fifth at frame 183. [Greyscale sequence](../../lowbeam.local/cockpit/v6-values.png) · [Approach](../../lowbeam.local/cockpit/v6-drive-000.jpg) · [Shift](../../lowbeam.local/cockpit/v6-drive-070.jpg) · [Lane change](../../lowbeam.local/cockpit/v6-drive-138.jpg) · [Braking](../../lowbeam.local/cockpit/v6-drive-182.jpg)

A separate run applied handbrake and right lock to check the [178 km/h scrape](../../lowbeam.local/cockpit/v6-scrape-258.jpg) and [recovery nine frames later](../../lowbeam.local/cockpit/v6-scrape-267.jpg). The live route also passed [steering](../../lowbeam.local/cockpit/v6-steering.jpg), [boost](../../lowbeam.local/cockpit/v6-pull.jpg), [braking to rest](../../lowbeam.local/cockpit/v6-idle.jpg), [hood](../../lowbeam.local/cockpit/v6-hood.jpg), [return to cockpit](../../lowbeam.local/cockpit/v6-return.jpg) and pause/resume checks. The HUD’s Gas button overlaps the BOOST bar on the [430 × 932](../../lowbeam.local/cockpit/v6-phone.jpg) and [360 × 720](../../lowbeam.local/cockpit/v6-mini.jpg) touch captures. The [landscape controls](../../lowbeam.local/cockpit/v6-landscape.jpg) clear the bar. HUD layout lives outside the cockpit.

The [isolated checks](../../lowbeam.local/cockpit/v6-check-measurements.json) cover six gear UVs, wheel and needle angles at both limits and intermediate values, 300 m of odometer travel across the 9→0 carry, finite geometry, zero degenerate triangles, and three repeated remounts. Each disposal returned renderer counts from eight geometries and two textures to zero.

| Surface | Vertical field | Clear at half height | Open centre, from top | Clear pixels |
| --- | ---: | ---: | ---: | ---: |
| 1600 × 900 | 65° | 91.0% | 16.7–66.4% | 45.2% |
| 1024 × 768 | 69.51° | 88.5% | 17.4–65.6% | 41.0% |
| 430 × 932 | 87° | 100% | 17.6–63.4% | 46.8% |
| 1920 × 800 | 65° | 93.3% | 16.8–66.3% | 51.5% |

The mask samples a 1000 × 1000 grid against a white background with no HUD. Clear pixels include the side windows. In the driving position the model submits **8 draws and 46,298 triangles**. Geometry buffers occupy 1,913,468 bytes. The 1536 × 1024 dial atlas and 128 × 128 grain texture together need about 8.08 MiB with mipmaps.

The [linear half-float readback](../../lowbeam.local/cockpit/v6-hdr.json) found a peak channel value of 2.24. Only 482 of 786,834 cabin pixels (0.061%) exceeded 1.0 in any channel before bloom. The passenger dash averaged linear RGB (0.008, 0.013, 0.021) between lamps, (0.064, 0.046, 0.038) beneath a sodium lamp and (0.047, 0.064, 0.068) in the tunnel.

Two isolated 1600 × 900 runs on Chromium, D3D11 ANGLE and an RTX 4090 measured a 0.09–0.11 ms median increase against an empty scene. Each run used nine eight-frame batches and one readback per batch. The update loop measured about 0.6 µs per call. Cold construction varied from 47.5 to 537.6 ms across the [first run](../../lowbeam.local/cockpit/v6-measurements.json) and [repeat](../../lowbeam.local/cockpit/v6-check-measurements.json) under the CPU budget, with 13.8–24 ms warm remounts. These measurements apply only to the isolated test. Phone checks use viewport and touch emulation on this desktop.

## Repeat locally

Use the existing server on port 5273. Run each command separately from the repository root. The [runner](../../lowbeam.local/cockpit/runner.mjs) opens one muted headless Chromium instance and closes it on completion. The `road` mode uses fixed poses in the actual world. The `detail` and `metrics` modes use the small standalone harness. The `game` and `phone` modes use the playable route.

```powershell
./three-nights.local/budget.exe 4 node node_modules/typescript/bin/tsc -p lowbeam.local/cockpit/tsconfig.json
./three-nights.local/budget.exe 4 node lowbeam.local/cockpit/runner.mjs metrics review-
./three-nights.local/budget.exe 4 node lowbeam.local/cockpit/runner.mjs hdr review-
./three-nights.local/budget.exe 4 node lowbeam.local/cockpit/runner.mjs detail review-
./three-nights.local/budget.exe 4 node lowbeam.local/cockpit/runner.mjs road review-
./three-nights.local/budget.exe 4 node lowbeam.local/cockpit/runner.mjs game review-
./three-nights.local/budget.exe 4 node lowbeam.local/cockpit/runner.mjs phone review-
./three-nights.local/budget.exe 4 node lowbeam.local/cockpit/runner.mjs scrape review-
./three-nights.local/budget.exe 4 node lowbeam.local/cockpit/runner.mjs drive review-
./three-nights.local/budget.exe 4 node lowbeam.local/cockpit/check-drive.mjs review-
./three-nights.local/budget.exe 4 ffmpeg -hide_banner -loglevel error -threads 2 -f mjpeg -framerate 30 -i lowbeam.local/cockpit/review-drive.mjpg -vf format=yuv420p -filter_threads 2 -c:v libx264 -preset fast -crf 16 -threads 2 -an -movflags +faststart lowbeam.local/cockpit/review-drive.mp4
```

