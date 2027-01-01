# Wet road and rail contact

Lowbeam's wake should read first at the rear tyres and when another car cuts through the headlights. Keep the road markings, gaps between vehicles and unlit sky clear. The brightest brief accents come from metal scraping the parapet.

## Integration

Create [the weather system](../../src/prototypes/lowbeam/weather/index.ts) once with `createWeather(scene)`. Call `weather.update(d, dt, camera, opt, park)` after the road reflection and before the main film pass. Call `weather.dispose()` at teardown. The system owns a mesh on layer 3 and enables that layer on the driving camera. The road's separate reflection camera stays on its original layers. Keep the workshop on its own scene.

| Setting | What to expect |
| --- | --- |
| `wet = 0` | No airborne water. A real rail scrape can still throw sparks. |
| `0 < wet <= 0.85` | Speed and surface water control the wake. At the default `0.79`, the moving cars lift spray from the road and the sky is clear. |
| `wet > 0.85` | Drizzle builds gradually up to `1`. The droplets fall outside the car and follow the road's shelter mask. |
| `quality = 0` | Lower emission density and fewer rain samples. |
| `motion = 0` | Shorter exposure on streaks and dimmer sparks. |

## How the water moves

The Aster, rival and nearby traffic emit from axle locations transformed by their heading. The fleet supplies its axle dimensions, including the truck's longer wheelbase. Births are spaced by metres travelled and interpolated between poses. Each sample keeps its own road position, age and launch velocity. The coarser spray spreads out and falls, while the finer mist experiences more drag and curls into the wake. The particles age with the drive clock so a paused race holds still. A new drive, parking transition or jump in position clears old trails.

The [draw pass](../../src/prototypes/lowbeam/weather/batch.ts) uses the road's exported headlight function. Streetlamp colour and spacing follow the route. Brake light spill follows the rear of the emitting vehicle. The camera's motion relative to each particle sets its projected streak direction. A short exposure, near fade and length cap keep close passes legible. A generated 64 × 64 single-channel noise texture breaks up the mist along the direction of travel. Depth testing hides particles behind the cars, cockpit and walls.

The [rain field](../../src/prototypes/lowbeam/weather/rain.ts) uses a separate random stream and a fixed number of drops. Each drop keeps its road station while falling and drifting sideways. On first use, the system marks the route's tunnels and scans indexed `street` triangles for overhead spans crossing the lane centres. This includes overpasses and the crossbeams above Lantern Bridge. As the camera reaches a portal it can see rain outside the covered section. The road can still carry a much smaller tyre wake inside. A new roof built without route tunnel data or full-width `street` triangles would need to supply cover.

Sparks require the fresh scrape value, the correct rail side, proximity to the parapet and forward speed. The drive's fading scrape timer alone cannot start another burst. Every particle uses the main scene's linear HDR film response. No separate lights, extra render targets, screen drops or external textures are required.

## Review and measurements

The local proof folder is `lowbeam.local/weather/proof/`. Files ending in `-before.png` use the same camera, road wetness, vehicle pose, grain time and film settings as the corresponding PNG, with the weather mesh hidden. Check `quay` for the default, `rain` and `dash` for maximum wetness, `spark` for contact and `tunnel` for cover. The silent 16-second `lowbeam-weather.mp4` uses scripted inputs to the normal 120 Hz drive simulation, captured at 1280 × 720 and 30 fps.

One instanced draw handles all four particle types. The pool allows 1,536 contact samples and 960 airborne drops. Each submitted instance uses 48 bytes and two triangles. There are no weather draws for an empty batch.

Measured at 1440 × 810 in muted headless Chromium on a GeForce RTX 4090 with ANGLE D3D11 and HDR. CPU values are per update, from 32 timed groups of 24 steps after warm-up. They include advancing the test poses and positioning the camera. The four-car stress case holds the rival and two traffic vehicles at fixed gaps. GPU times bracket the weather draw in the live world using WebGL timer queries. The low-quality setting uses the game's lower internal resolution.

| Scenario | Median instances | CPU median | CPU p95 | GPU median |
| --- | ---: | ---: | ---: | ---: |
| Player, default | 374 | 0.117 ms | 0.138 ms | 0.002 ms |
| Four cars, default | 1,063 | 0.329 ms | 0.367 ms | 0.017 ms |
| Four cars, full wet | 1,714 | 0.538 ms | 0.704 ms | 0.026 ms |
| Four cars, full wet, low quality | 1,019 | 0.308 ms | 0.467 ms | 0.024 ms |

The shared machine ran under a CPU limiter. Individual CPU timing groups had outliers, up to 21.05 ms per update in the low-quality run. The complete measurements are in `bench.json`. These numbers describe this workstation and don't predict frame rates on other hardware.

The local `verify.json` records 875 positions across the entrances and exits of both tunnels and 16 overhead crossings. All 315,417 sampled rain positions were outside those roofs. Tests also exercised the wetness threshold, lap wrap, both rail sides, traffic passing a stationary player, pause, a crowded nine-vehicle pass, 10 to 120 updates per second and 24 render/disposal cycles. Geometry, texture and program counts returned to their starting values. No weather draw appeared in the reflection pass.

With the shared development server already running, the private `lowbeam.local/weather/finish.mjs` harness repeats the checks, stills and timings. Run it with `./three-nights.local/limit.exe 4 node lowbeam.local/weather/finish.mjs`.

## Visual grounding

The local night-driving studies guided the exposure and clear sight lines. The [SEVVOS spray study, section 7.8 and appendices](https://www.vinnova.se/globalassets/mikrosajter/ffi/dokument/slutrapporter-ffi/slutrapporter-2025/2021-02580eng.pdf) informed the different motion of heavy droplets and suspended spray. [Garg and Nayar's camera study](https://cave.cs.columbia.edu/Statics/publications/pdfs/Garg_IJCV07.pdf) informed the exposure-dependent visibility of rain. All geometry, texture data and motion are generated locally.
