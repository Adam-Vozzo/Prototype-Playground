# Kogane Ibis M36 and live mirrors

[Drive Lowbeam](http://127.0.0.1:5273/#/lowbeam). Beat all five rivals, select **Ibis M36** in the garage and press **C** twice from the default chase view. With that car saved, the [development shortcut](http://127.0.0.1:5273/#/lowbeam?at=3130&cam=2) starts in the tunnel.

[Silent drive, 6 s](../../lowbeam.local/cockpit2/g-drive.mp4) · [Tunnel](../../lowbeam.local/cockpit2/g-tiles.jpg) · [Bridge](../../lowbeam.local/cockpit2/g-bridge.jpg) · [Sodium lamps](../../lowbeam.local/cockpit2/g-sodium.jpg) · [21∶9](../../lowbeam.local/cockpit2/g-ultra.jpg) · [Phone](../../lowbeam.local/cockpit2/g-phone.jpg) · [Aster](../../lowbeam.local/cockpit2/g-aster.jpg)

## The driver’s view

The twin raised headlamp covers bracket the lane. A 138 mm amber tach sits 47 mm left of the steering axis, with a green vacuum fluorescent speed display to its right. This asymmetry leaves room under the same instrument hood for seven shift lights and a 17-segment pressure strip. The [first drawing](../../lowbeam.local/cockpit2/layout.png) compares this layout with paired clocks. The [finished cluster](../../lowbeam.local/cockpit2/g-cluster.png) keeps the gear above the horn pad.

The [body dimensions](../../src/prototypes/lowbeam/cars/ibis-spec.ts) give the two-seater a 1.92 m width and a 1.18 m roof. The [shell](../../src/prototypes/lowbeam/cockpit/ibis-shell.ts) uses the exterior’s deck surface and headlight coordinates relative to the physical eye at (0.335, 1.018, −0.304) m. The road camera uses the separate driving position at (0.310, 1.032, −0.665) m. Both positions sit to the right of the centreline.

The [342 mm wheel](../../src/prototypes/lowbeam/cockpit/ibis-controls.ts) has twin cream index marks, perforated thumb grips, cross-stitching and a split lower spoke. Its centre sits 468 mm ahead of the driver and 274 mm below eye level. The wheel follows steering through ±104°. At large angles a spoke can briefly cross a dial. The [six-speed selector](../../lowbeam.local/cockpit2/g-shift.png) comes out of gear, crosses neutral and seats in the next gate over about 150 ms. The cuff moves with the shaft. A short damped rebound settles the lever.

Speed, gear, rpm, steering, shift lights and the red [HOT warning](../../lowbeam.local/cockpit2/g-imperial.jpg) follow the simulation. The tach’s 270° sweep covers 0–9,000 rpm, with the red sector starting at the Ibis’s 8,100 rpm limit. Pressure is estimated from throttle, rpm and overboost, with a dip at each shift. The [climate display, cassette deck and switches](../../lowbeam.local/cockpit2/g-bridge.png) are decorative. The bonnet, retractable lamp covers and right mirror shell follow garage paint. Light streaks track the 12 m tunnel and 36 m viaduct lamp spacing.

## Integration

The [factory](../../src/prototypes/lowbeam/cockpit/index.ts) accepts `createCockpit('ibis')`, `createCockpit('aster')` or the original no-argument call for the Aster. The live mirror behaviour here supersedes the procedural-only description in the [Aster notes](cockpit.md).

1. Attach `root` at local identity to the driving camera. Keep the camera in the scene with a 0.028 m near plane in cockpit view. On a car change, dispose the old cabin and attach one new root.
2. While driving in view 2, hide the exterior car and keep the cabin out of the wet-road pass. Set `root.visible` and call `update(dt, state)` once per rendered frame. The original inputs use seconds, speed in m/s, rpm, integer gear, signed steering, normalised pedal, boost, lighting and motion values, and width divided by height. The optional fields are `paint` as an sRGB integer, `units` as 0 for km/h or 1 for MPH, and `hot` as a boolean. The Aster retains its printed metric speed scale.
3. Once the driving camera matrices and traffic are current, call `reflect(renderer, scene, camera, drive, dt, quality)` before the film pass. Call this at every graphics level so Fast can release a previous target and the Ibis can locate its paint highlights. Omit both update calls when outside the cockpit.
4. Call `dispose()` on teardown. It detaches the group and releases the instrument atlas, grain, materials, geometry and rear target. The cabin installs no event handlers, lights or animation loop.

## What the mirrors show

| Graphics | Rear image | Updates per simulated second |
| --- | --- | ---: |
| Fast | [Procedural shading](../../lowbeam.local/cockpit2/g-low.jpg), no rear pass | 0 |
| High | 336 × 112 | 15 |
| Ultra | 504 × 168 | 30 |

The [rear camera](../../src/prototypes/lowbeam/cockpit/rearview.ts) follows road grade and vehicle yaw independently of the main camera’s look-ahead. Both mirrors share one low-resolution view. The [glass shader](../../src/prototypes/lowbeam/cockpit/finishes.ts) flips the rear projection once and samples the right lane more widely in the convex door mirror. The Ibis buttresses, parcel shelf and edge of the car’s flank are shaded masks. The route, lights and other drivers come from the world. A shared viewpoint limits exact parallax very close to the door. The game supplies ambient vehicles up to 68 m behind. Camera-local weather and the time-trial ghost stay out of the rear pass.

During capture only the cabin root is hidden. A `finally` block restores visibility and the previous render target, cube face and mip level. An ordinary pause leaves the image still. Seeking while paused refreshes it once. [Narrow layouts](../../src/prototypes/lowbeam/cockpit/mirror-fit.ts) bring the complete centre mirror into view as the game opens the vertical field from 65° to 87°. The door mirror naturally falls outside the portrait crop.

## Verification

The [silent sequence](../../lowbeam.local/cockpit2/g-drive-sheet.jpg) follows the [second duel](../../lowbeam.local/cockpit2/pilot.mjs), seed 124. The driver sends steering, throttle, boost and brake commands at 120 Hz. There are four physics steps per captured frame and no changes to car poses. The [180-frame trace](../../lowbeam.local/cockpit2/g-drive.json) covers 440.36 m, three passes and zero impacts. The [shift sequence](../../lowbeam.local/cockpit2/g-drive-shift.jpg) shows the change to sixth at frame 69 and the selector settling over the next few frames.

The separate [route stills](../../lowbeam.local/cockpit2/g-road.json) use controlled traffic. In the [tunnel](../../lowbeam.local/cockpit2/g-tiles.jpg), look for the yellow car behind on the left, the red car in the middle and the blue rival in both the right side of the centre glass and the door mirror.

- The [direction test](../../lowbeam.local/cockpit2/g-mirrors.json) moves a magenta marker and a green marker from 14 m to 7 m behind the driver. The left marker stays left and only the right marker enters the door mirror, on both the [Ibis](../../lowbeam.local/cockpit2/g-ibis-direction.png) and [Aster](../../lowbeam.local/cockpit2/g-aster-direction.png). At 60 steps per second the test counted 15 and 30 captures. It also checks hidden and paused frames, forward and backward seeks, dropping to Fast and restoring the target and camera after an injected render failure.
- The [steering sweep](../../lowbeam.local/cockpit2/g-visibility.json) compares the projected gear and speed segments in sixth at 288 km/h with the wheel hidden and visible. In the first [41-position test](../../lowbeam.local/cockpit2/e-visibility.json), 35% right steering left only 12% of the lit gear pixels visible. Lowering the spokes, narrowing the hub and moving the gear window up preserved 100% at that angle. The finished wheel exposes at least 98% of each digit at all sampled steering inputs from −0.50 to +0.50. See the [left turn](../../lowbeam.local/cockpit2/g-cover.png) and [right turn](../../lowbeam.local/cockpit2/g-cut.png).
- The [geometry and controls test](../../lowbeam.local/cockpit2/g-measure.json) covers all six gates, steering limits, crossing neutral and pausing mid-shift, speed units, warning state, instrument sweep and shift lights. It found finite buffers and zero degenerate triangles. Sixteen changes between portrait and wide framing per mount restored the original vertex positions and normals exactly. Four alternating mounts with live targets each returned the renderer to zero textures and geometries on disposal.
- The [linear HDR readback](../../lowbeam.local/cockpit2/g-photometry.json) measured a peak channel of 2.18 before bloom. At most 0.073% of cabin pixels exceeded 1.0. Changing the garage paint from [green](../../lowbeam.local/cockpit2/g-tiles.jpg) to [red](../../lowbeam.local/cockpit2/g-red.jpg) changed the lamp-cover sample while the digital display stayed constant.

| Viewport | Vertical field | Clear width at half height | Clear centre, measured from top |
| --- | ---: | ---: | ---: |
| 1600 × 900 | 65° | 92.8% | 18.2–66.7% |
| 1024 × 768 | 69.5° | 90.8% | 18.8–66.0% |
| 430 × 932 | 87° | 100% | 26.0–63.8% |
| 360 × 720 | 87° | 100% | 26.0–63.8% |
| 2100 × 900 | 65° | 94.5% | 18.2–66.7% |

These measurements use a 1000 × 1000 mask of the driver’s view at rest, with the HUD disabled. The open width includes side glass. The cabin submits **seven draws and 58,778 triangles** on the Ibis and **eight draws and 46,298 triangles** on the Aster. The Ibis has 2,327,104 bytes of geometry buffers, a 1024² [instrument atlas](../../src/prototypes/lowbeam/cockpit/ibis-print.ts) and a 128² grain tile. Display changes upload a single 960-byte UV range.

The [garage check](../../lowbeam.local/cockpit2/g-game.json) selected the [Ibis](../../lowbeam.local/cockpit2/g-game-ibis.jpg) from the Aster, accelerated to second with **W**, cycled the four views with **C** and selected the [Aster](../../lowbeam.local/cockpit2/g-game-aster.jpg) again. Both changes removed the old camera child, disposed its materials, maps and geometry, and released the old target. The [touch check](../../lowbeam.local/cockpit2/g-touch.json) exercised Gas and kept a single target through [430 × 932](../../lowbeam.local/cockpit2/g-phone-ui.jpg), [932 × 430](../../lowbeam.local/cockpit2/g-landscape-ui.jpg), [360 × 740](../../lowbeam.local/cockpit2/g-small-ui.jpg) and back to portrait.

On this RTX 4090 desktop with headless Chromium, D3D11 ANGLE and the shared CPU limiter, [48 route frames at 1280 × 720](../../lowbeam.local/cockpit2/g-cost.json) gave median rear-pass submission times of 0.5 ms under streetlights, 0.5 ms in the tunnel and 0.3 ms on the bridge. Each refresh added 33–35 draws at the median. There were zero rear captures in the three exterior views, the parked view and Fast. The isolated Ibis update took about 0.67 µs per call. These figures measure CPU work on this machine. The phone tests use emulated viewports.

The direct-to-cockpit fixture submitted the world through the rear camera first. Its first pass took 1,059 ms under the limiter, including initial scene work. In the normal game the menu had already drawn the world. First submissions across the three mounts took 0.4, 0.5 and 0.1 ms. The [harness](../../lowbeam.local/cockpit2/run.mjs) records those starts separately from warm timings. The [evidence check](../../lowbeam.local/cockpit2/verify.mjs) also verifies local links and the recorded assertions.

## Reference study

Honda’s 1990 [right-hand-drive dashboard](https://global.honda/content/dam/site/global-jp/news-new/cq_img/1990/09/dl/am199009_nsx001_02001H.jpg) and [seat profile](https://global.honda/content/dam/site/global-jp/news-new/cq_img/1990/09/dl/am199009_nsx001_02005H.jpg) informed the rake of the console and the height of the centre tunnel relative to the wheel. Scaled [interior](../../lowbeam.local/cockpit2/reference-seat.jpg) and [side](../../lowbeam.local/cockpit2/reference-side.jpg) studies are in the local review folder. The [SW20 interior](https://commons.wikimedia.org/wiki/File:Toyota_mr2_sw20_interior_left.jpg), attributed to Milkmandan~commonswiki under [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/), provided a second view of the reach to the lever. The [local study copy](../../lowbeam.local/cockpit2/reference-mr2.jpg) is unchanged.

The [night reference sheet](../../three-nights.local/reference/lowbeam/sheet.jpg) and stills 03, 09 and 20 guided the shadow levels. The [Aster at night](../../lowbeam.local/cockpit/v6-sodium.jpg) supplied the baseline for the family emblem and cabin light. All shipped geometry, numerals, textures and shaders are generated from source. Study images and test captures stay outside the game.
