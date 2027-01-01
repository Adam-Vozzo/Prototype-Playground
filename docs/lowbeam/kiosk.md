# North Quay 07 · Night Udon

The old ferry ticket window still advertises the 02:04 sailing. An unattended, 24-hour noodle stop has taken over most of the counter. The brass noodle basket lifts behind steamed glass on the left, a red machine serves egg udon in the middle, and a cool bank of drinks lights the right end of the canopy. The end walls retain a timetable and the station number. The locked rear has a service lamp, wired glass, a pair of turning condenser fans and exposed return lines.

## Placing the stop

[The kiosk](../../src/prototypes/lowbeam/kiosk/index.ts) is a single metre-scale group. Put its centre on the deck, Y up, with +Z towards the customers. Rotate the group in yaw at unit scale. The [meet layout](../../src/prototypes/lowbeam/meet/layout.ts) supplies the deck transform, collision and approach.

```ts
const { prepareKiosk, createKiosk } = await import('./kiosk/index.ts')
await prepareKiosk()
const stop = createKiosk()
deck.add(stop.root)

// After updating the visit, before drawing the scene through film.ts
stop.update(dt, state.seconds, state.serve)

// When the deck is released
stop.dispose()
```

- The single solid footprint spans X ±4 and Z ±1.6 m. The canopy ends at Z 3.588 m. Its lowest projecting bracket sits at Y 2.204 m. The fascia ends at 3.271 m, the vent cap at 3.892 m and the illuminated blade at 5.864 m.
- The [visit](../../src/prototypes/lowbeam/meet/visit.ts) owns the E prompt, choice of recipient, eligibility, cues and handoff. The focus point is (0, 1.08, 1.59). The orange order switch is at (0.39, 1.23, 1.59). The bowl centre is (0, 0.93, 1.47). A standing eye at (0, 1.61, 2.50) aimed at the focus point can see the tray and the switch together. The shelf and the bowl stay behind the service face throughout.
- The kiosk adds no scene lights, floor, reflection pass or audio. For apron spill, the tube centres at Z 2.43 and Y 2.524 are X −2.716 m (warm, #ffbc70), −0.26 m (key, #ffba70) and 2.24 m (cool, #c7faff). The drink case is centred at X 2.22 m. The vertical sign stands over the front-left corner at X −3.274 and Z 3.023 m.

## Handoff

Time is in seconds. The external `serve` parameter controls the mechanism, including when the game pauses. Advance it monotonically from zero to one over 1.6 seconds. Hold at one while the player is free to move around. Return to zero over 0.55 seconds on pickup.

| Portion of travel | Visible action |
| --- | --- |
| 0 | Closed, empty, switch lit |
| 0–0.17 | The switch depresses 9 mm and releases |
| 0–0.51 | The strainer rises and settles. The three steam marks light in sequence |
| 0.24–0.59 | The shutter lifts 351 mm into its pocket |
| 0.51–0.92 | The rail tray slides out 409 mm. Steam rises from a striped paper bowl |
| 0.92–1 | The pickup lamp reaches full brightness. At one the visit accepts pickup |
| First decrease from ≥0.92 | The player takes the bowl. The steam clears, the lamp dims and the tray returns empty |
| 0 | Ready for another order |

A reset to zero clears the handoff. A new increase starts serving again. Keep the same instance for the out-and-back motion so it can tell a closing drawer from an opening one. `clock` drives the idle fans, condensation, broth, basket and steam. No timers, event handlers or animation loops are installed by this module.

## Picture and materials

The [Shutoko guide to Tokyo parking areas](https://www.shutoko.jp/ss/shutokodeikou/special/driving_tokyo/en.html) and the private parking photograph informed the small pool of takeaway light among dark parked cars and curving ramps. [Okayama's account of hot-food vending](https://www.okayama-japan.jp/en/25083) informed the short wait, the visible preparation signal and the low collection hatch. The shapes, illustrations, lettering and textures were made for Shiohama. No reference photography is in the asset.

The enamel sign uses hand-drawn うどん, a split 07 and angular North Quay lettering. The ferry, bowl, citrus poster and timetable share one print sheet with the smaller typeset instructions. The [delivery labels](../../src/prototypes/lowbeam/on-foot/labels.ts) wrap around thirty individual cans. The hot and cold shelves carry Nao's black coffee, Kei's Sudachi and Tetsu's milk tea from the [Bay 06 deliveries](../../src/prototypes/lowbeam/on-foot/calls.ts).

[One quad model](../../src/prototypes/lowbeam/kiosk/model.ts) feeds the offline area-light pass and the live indexed meshes. Four diffuse bounces and contact shadows are encoded to the fourth root in a linear texture, with pixel-centred coordinates and no mipmaps. Changes to static geometry, face order, chart density or lights require a fresh pack and bake. The shutter, tray and food use local light approximations. The fans and strainer move against baked indirect light. The [material shaders](../../src/prototypes/lowbeam/kiosk/finish.ts) add worn edges, reflections of the tube lights, wet steel, wired glass and condensation. Eight steam strips share one draw.

Concurrent `prepareKiosk()` calls share work. A failed image decode leaves the module ready for retry. The decoded WebP images, compact label canvas and prepared CPU geometry stay cached for re-entry. Each `createKiosk()` makes independent animation state, GPU buffers, materials and textures. `dispose()` detaches the root and releases those per-instance resources.

## Local verification

The links here point into the ignored authoring folder on the development machine. The checks use muted, headless Chromium with Three r187 and ANGLE D3D11.

- [On the deck](../../lowbeam.local/kiosk/walk-final/ferry.png), the blade stays legible beyond the car and the menu leads into the hatch. [Sixteen cameras](../../lowbeam.local/kiosk/meet-final/site.png) cover both ends, the back, the approach, the underside and the handoff in the actual meet. The floor resolver accepted all sixteen camera positions without adjustment. [Isolated views](../../lowbeam.local/kiosk/proof-final/angles.png) include the roof, low eye and can labels.
- The [walk controller test](../../lowbeam.local/kiosk/walk-final/walk.json) uses the real controller, visit, game styles, deck, camera and film with a new profile. Keyboard input walks in, opens the order list with E, orders, attempts early pickup, waits for the prompt, then collects. The ready bowl stayed clear of the prompt in [1280 × 720](../../lowbeam.local/kiosk/walk-final/desktop-ready.png), [390 × 844](../../lowbeam.local/kiosk/walk-final/portrait-ready.png) and [844 × 390](../../lowbeam.local/kiosk/walk-final/compact-ready.png). The narrow sizes are desktop viewport checks. No phone hardware was profiled.
- The [dispense sequence](../../lowbeam.local/kiosk/verify-final/sequence.png) uses the visit's actual timing. All 18 rays from standing and crouched eyes reached the bowl first. A [clearance check](../../lowbeam.local/kiosk/clearance.json) sampled 81 poses of the door, tray and food against the static parts and each other. A negative control moved the tray through a closed shutter and detected interference.
- The [return comparison](../../lowbeam.local/kiosk/reverse-final/reverse.json) holds time fixed and renders the hatch and kitchen twice at 0.116 travel. On the way out the button and strainer move. On the way back both views match the parked mechanism pixel for pixel, so closing the tray does not replay the order.
- The [exposure sheet](../../lowbeam.local/kiosk/stress-final/exposure.png) holds the camera, clock and film grain still. The centre column is the shipping shader. The other columns warm and cool its diffuse light in the harness only. Exposures of 0.35, 0.85 and 1.65 cover the pickup. A [yaw comparison](../../lowbeam.local/kiosk/stress-final/alignment.json) moved the camera and stop together and found at most one code value of difference per colour channel.
- The [lifecycle test](../../lowbeam.local/kiosk/verify-final/verified.json) mounted two independent instances and disposed one while the other continued drawing. Four further cycles each returned to the harness baseline of one geometry, six textures and two programs. A forced decode failure reached both concurrent callers and a retry succeeded. The scoped strict TypeScript check also passed.

## Cost

The [size estimate](../../lowbeam.local/kiosk/size.json) is 505,328 bytes. The three lossless WebP files account for 487,168 bytes and the minified, gzipped module for 18,160. Three, the workshop quad builder and delivery labels are shared with the game. Vertex and index buffers total 2,619,324 bytes. Four RGBA8 textures including their mip levels take an estimated 16,531,416 bytes before driver overhead.

The [timing run](../../lowbeam.local/kiosk/bench-return/timing.json) recorded 13 GPU timer samples per view after warm-up on an RTX 4090 at 1440 × 810. The first four rows use an isolated half-float target. The last includes the game film at quality 1. These timings exclude other deck objects, traffic and the ground reflection.

| View | Draws | Triangles | Median GPU time |
| --- | ---: | ---: | ---: |
| Front, closed | 5 | 27,234 | 0.256 ms |
| Front, ready | 7 | 31,806 | 0.261 ms |
| At the hatch, ready | 7 | 31,806 | 0.631 ms |
| Across the lot, ready | 7 | 31,806 | 0.143 ms |
| Front, ready with film | 13 | 31,812 | 0.482 ms |

## Local authoring

The working files are under `lowbeam.local/kiosk/`. The printer draws the large lettering as paths and uses local Windows fonts for small print. It writes palette variants there. Copy the 144-colour variant with the extra fixed ink colours to the runtime print sheet. The weather pass writes the four-bit-per-channel grain and bead field. The quad pass shares the workshop's local CUDA tracer. It validates the envelope, triangle area after float conversion, all thirty print plates and non-overlapping charts. The final 2048 × 162 atlas packs 328,820 samples in 15,413 charts. The bake uses 32 area sources, 80 direct samples and four bounces of 128, 128, 128 and 256 rays.

Run only the needed passes from the repository root. All browser checks use the existing Vite instance at `http://127.0.0.1:5273/`.

```powershell
$env:OPENBLAS_NUM_THREADS = '1'
$env:OMP_NUM_THREADS = '1'
$env:PYTHONDONTWRITEBYTECODE = '1'
./three-nights.local/limit.exe 3 python lowbeam.local/kiosk/paint.py
Copy-Item -LiteralPath lowbeam.local/kiosk/transit-144.webp -Destination src/prototypes/lowbeam/kiosk/print.webp -Force
./three-nights.local/limit.exe 3 python lowbeam.local/kiosk/weather.py
./three-nights.local/limit.exe 3 node lowbeam.local/kiosk/pack.mjs
./three-nights.local/limit.exe 3 python lowbeam.local/kiosk/bake.py final
./three-nights.local/limit.exe 3 node node_modules/typescript/bin/tsc --project lowbeam.local/kiosk/tsconfig.json --noEmit
./three-nights.local/limit.exe 3 node lowbeam.local/kiosk/size.mjs
./three-nights.local/limit.exe 3 node lowbeam.local/kiosk/clearance.mjs
./three-nights.local/limit.exe 3 node lowbeam.local/kiosk/verify.mjs verify-final
./three-nights.local/limit.exe 3 node lowbeam.local/kiosk/return.mjs reverse-final
./three-nights.local/limit.exe 3 node lowbeam.local/kiosk/stress.mjs stress-final
./three-nights.local/limit.exe 3 node lowbeam.local/kiosk/proof.mjs proof-final hero front far side opposite behind back corner roof walk eye lean crouch pickup kitchen cans tin under leftEdge rightEdge phone
./three-nights.local/limit.exe 3 node lowbeam.local/kiosk/court.mjs meet-final east late street diner hatch ramp foot drink spoon back left right west across van ceiling
./three-nights.local/limit.exe 3 node lowbeam.local/kiosk/walk.mjs walk-final
./three-nights.local/limit.exe 3 python lowbeam.local/kiosk/sheets.py verify-final stress-final proof-final meet-final
./three-nights.local/limit.exe 3 node lowbeam.local/kiosk/bench.mjs bench-return
```

