# Rain on the windscreen

Choose the cabin camera and turn wetness above 85%. The [bridge shortcut](http://127.0.0.1:5273/#/lowbeam?at=1495&cam=2) gives the drops bright cables and lamps to refract. The [Narrows approach](http://127.0.0.1:5273/#/lowbeam?at=2770&cam=2) takes the car from rain into cover.

[Silent drive](../../lowbeam.local/windscreen/proof/windscreen.mp4) · [Aster](../../lowbeam.local/windscreen/proof/aster.png) · [Ibis](../../lowbeam.local/windscreen/proof/ibis.png) · [Tobi](../../lowbeam.local/windscreen/proof/tobi.png) · [Tunnel entry](../../lowbeam.local/windscreen/proof/tile.png) · [Fast](../../lowbeam.local/windscreen/proof/fast.png) · [Phone](../../lowbeam.local/windscreen/proof/portrait.png) · [Ultrawide](../../lowbeam.local/windscreen/proof/wide.png)

## Integration

[World](../../src/prototypes/lowbeam/world.ts) sets `movingWipers` when the driving cabin is visible in rain. This hides the parked parts in the trim mesh. The [film pass](../../src/prototypes/lowbeam/film.ts) supplies matching scene colour and depth to [`createScreen(renderer, hdr)`](../../src/prototypes/lowbeam/windscreen/index.ts). Use the texture returned by `draw(source, state)` for both the first bloom level and the final grade. All colour remains linear until the existing film response. Dispose the pass on leaving this mode and at teardown. The source and its depth belong to the caller.

| State | Behaviour |
| --- | --- |
| `wet <= .85`, dry cabin, photo or exterior view | The game omits the pass. Direct calls below the threshold or without depth return the input texture without rendering. |
| `rain` | Use `world.rainAt(s, wet)` with the [road shelter mask](weather.md) already applied. Zero stops new impacts immediately. Existing water drains and a stroke in progress finishes. |
| `speed`, `clock` | Metres per second and simulated seconds. A stationary car still collects rain. A paused clock freezes water and motor. Rewinds, car changes and gaps of at least 450 ms restart the simulation. |
| `frame`, `car`, `near`, `far` | Supply the cabin’s animated local matrix, car index and camera clipping distances. The projection follows the driving camera’s 65° to 87° vertical field of view. Revisit both if that camera changes. |
| `motion = 0` | The arms park. Drops stay pinned, arrive more sparsely and reflect less light. |
| `quality = 0` | Fast releases any previous lamp texture, uses about half as many arrivals, samples the scene directly and skips the wipe-film draw. Rubber still clears drops on both strokes. |

## Contact and visibility

Each [pane](../../src/prototypes/lowbeam/windscreen/linkage.ts) has the cowl curvature, pillar endpoints and spindle locations of its cabin. Water and rubber share coordinates in metres across and up the glass. Aster uses two left pivots with sliding guides. Ibis lifts one long counter-rotating carrier on a pair of stays. Tobi’s pair sweeps from the right. A common crank slows at each reversal. These paths are fitted to the glazing and parked spans, with the [projected parts](../../src/prototypes/lowbeam/windscreen/blades.ts) at several heights over it. The visible arm links approximate the mechanism.

The [water model](../../src/prototypes/lowbeam/windscreen/water.ts) holds up to 6,144 contacts. Small beads pin to the surface. On heavier drops gravity competes with drag that increases with speed squared. A little sideways drift and varying release times break up the streamlines. A moving segment test removes water crossed between frames. Some of the displaced drops ride the leading lip, slide along the rubber and separate at the tip or at reversal. During a stroke a mesh of blade positions carries the time since contact, giving the pressure ridge and quickly fading traces their actual paths. Rain refills each cleared area independently.

The [optics](../../src/prototypes/lowbeam/windscreen/optics.ts) trace the eye ray through a flat entry surface and a curved, asymmetric water cap. Refraction samples the actual scene. The exit angle is damped to keep distant traffic readable, with lower contrast near the vanishing point. A filtered lamp field softens glints before bloom. Very oblique rays use a limited fallback, and light outside the rendered frame cannot appear in the drops. Depth rejects the dashboard, roof, instruments and both mirrors. Projected A-pillars exclude rays through side windows.

## Review

The private harness and footage live under `lowbeam.local/windscreen/`. In `proof/`, each `-before.png` uses the very same captured colour and depth, camera transform, traffic, airborne rain, grain time and film settings as its paired PNG. Both have the cabin’s static wipers hidden, so the pair isolates the entire windscreen pass. Compare [before](../../lowbeam.local/windscreen/proof/aster-before.png) with [the outward stroke](../../lowbeam.local/windscreen/proof/aster.png), then check [the top of the stroke](../../lowbeam.local/windscreen/proof/crest.png), [a short overpass](../../lowbeam.local/windscreen/proof/underpass.png) and [reduced motion](../../lowbeam.local/windscreen/proof/reduced.png).

The [checks](../../lowbeam.local/windscreen/proof/checks.json) cover 12–120 updates per second, forward and backward clock changes, parked and moving cars, rain intensity, full cover, rewetting, an identical paused PNG, and 12 disposal cycles alternating half-float and 8-bit output. A deliberately thrown render error also restored the previous target. The test follows a 96 mm diameter patch on each blade’s path. On the first pass the five blades removed 96–100% of the summed drop opacity in those patches. Each patch refilled before the return stroke cleared it again.

The [mask test](../../lowbeam.local/windscreen/proof/visibility.json) renders the actual cabin geometry again with separate ID colours. It compares the raw HDR output with the untouched input, before bloom and colour grading. Across all three cars in four viewport and quality combinations, 4,651,951 foreground samples, including 360,743 mirror samples, remained unchanged. The [live test](../../lowbeam.local/windscreen/proof/live.json) simulated a hidden document while deliberately keeping animation callbacks alive. Eight callbacks produced no draws or change to the clock. Switching to the other three cameras or opening photo mode stopped the pass.

The [14.5-second clip](../../lowbeam.local/windscreen/proof/windscreen.mp4) follows scripted controls in the 120 Hz drive simulation through Lantern Bridge, North Quay and both ends of Narrows Tunnel. The production film path rendered every second simulation tick at 1280 × 720. On entry the Ibis finished its stroke and the glass drained in 1.4 seconds. The Tobi emerged into rain with 7, 31, 77 and 138 drops in successive frames. The [video audit](../../lowbeam.local/windscreen/proof/audit.json) decoded 870 frames. Within shots, no two consecutive frames were identical and mean luma changed by at most 1.80 code values per frame on an 8-bit scale. The 60 fps export uses fixed simulation time and does not measure real-time throughput.

## Performance

The [timings](../../lowbeam.local/windscreen/proof/timings.json) use muted headless Chromium, ANGLE D3D11, a GeForce RTX 4090 and a 1600 × 900 HDR scene. Fast uses the game’s 1319 × 742 internal resolution. The GPU values bracket the windscreen pass on a captured scene with moving drops and motor, using 64 WebGL timer queries per setting after warm-up. CPU medians cover the water simulation alone, from 24 batches of ten updates. Draw counts are medians.

| Setting | Draws | CPU median | GPU median | GPU p95 |
| --- | ---: | ---: | ---: | ---: |
| Aster, High | 5 | 0.16 ms | 0.345 ms | 2.131 ms |
| Ibis, High | 5 | 0.15 ms | 0.356 ms | 0.543 ms |
| Tobi, High | 5 | 0.15 ms | 0.373 ms | 0.402 ms |
| Aster, Fast | 3 | 0.08 ms | 0.074 ms | 0.106 ms |
| Ibis, Ultra | 5 | 0.15 ms | 0.353 ms | 0.369 ms |
| Tobi, drained under cover | 2 | <0.01 ms | 0.088 ms | 0.089 ms |
| Tobi, reduced motion | 4 | 0.05 ms | 0.268 ms | 0.276 ms |
| Dry | 0 | — | 0 ms | 0 ms |

Under cover the two remaining draws copy the source and show the parked arms. High retains the lamp texture across a tunnel to avoid allocating it at the exit. Four High → Fast → High checks released one texture and returned to the original geometry, texture and program counts. The film manages the scene depth allocation and release separately.

Timing on the CPU-limited shared workstation had long outliers. The [first run](../../lowbeam.local/windscreen/waterline/timings.json) and the 64-sample run both included individual queries above 500 ms. A separate [control run](../../lowbeam.local/windscreen/proof/control.json) alternated each High draw with five plain HDR copies, then forced a one-pixel readback every eight pairs. Among 288 windscreen draws, GPU medians were 0.343–0.368 ms per car, p95 was 0.374–0.390 ms and the maximum was 2.43 ms. The readbacks themselves occasionally stalled for up to 591.5 ms. This comparison cannot isolate the cause of the original stalls or predict frame pacing on other hardware. The [local study guide](../../lowbeam.local/windscreen/README.md) gives the commands to reproduce the checks with the shared server and CPU limiter.

The [limiter samples](../../lowbeam.local/windscreen/proof/limiter.csv) show a peak whole-machine CPU reading of 64% during the four final captures and 78% in an earlier tunnel study. These are the limiter’s sampled peaks over the listed jobs.

## Visual grounding

The local night-driving and cabin studies in [research](research.md) informed the balance between wet highlights, dark trim and the readable road centre. The geometry, trajectories and shaders are original. No reference pixels ship with the effect.

The contact model draws on [wind and gravity on partially wetting drops](https://journals.aps.org/prfluids/abstract/10.1103/PhysRevFluids.7.033601) and [droplet movement on inclined windscreens](https://www.mdpi.com/2076-3417/14/9/3763). [Marcó and colleagues’ driving visibility study](https://www.virvig.eu/publications.php#:~:text=Accurate%20Water%20Simulation%20for%20Visibility%20Driving) informed the two refracting surfaces, and [wiper linkage design](https://webbut.unitbv.ro/index.php/Series_I/article/view/4103) informed the swept sectors and reversal behaviour.
