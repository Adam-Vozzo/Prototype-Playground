# Kogane Tobi 16T cockpit

In [Lowbeam](http://127.0.0.1:5273/#/lowbeam), enter **Radio relay → Soundcheck**. Light at least three of the four aerials and reach the finish within 58 seconds. Select **Tobi 16T** in the garage. Press **C** twice from the default chase camera. After saving that choice, the [tunnel shortcut](http://127.0.0.1:5273/#/lowbeam?at=3130&cam=2) opens directly in the car.

[Six-second drive](../../lowbeam.local/cockpit3/d-drive.mp4) · [Tunnel](../../lowbeam.local/cockpit3/f-tiles.jpg) · [Bridge](../../lowbeam.local/cockpit3/f-bridge.jpg) · [Rain](../../lowbeam.local/cockpit3/f-rainBridge.jpg) · [Phone](../../lowbeam.local/cockpit3/f-phone-ui.jpg) · [Cabin detail](../../lowbeam.local/cockpit3/f-trim.png)

## At the wheel

The Tobi is a 1988 front-wheel-drive rally hatch from the port. Its 205 hp turbocharged 1.6-litre four moves 900 kg through five short gears. The stock gear ends are 15, 27, 41, 57 and 81 m/s, giving indicated speeds of 54, 97, 148, 205 and 292 km/h.

The short bonnet leaves a strip of Citrus above the wipers. A red band marks straight ahead on the 324 mm steering wheel. The two clocks straddle the steering axis, with the gear and speed directly below the driver’s sightline. The boost gauge occupies the inboard vent beside the hazard key. The [layout study](../../lowbeam.local/cockpit3/layout.png) compares this with putting boost between the main dials.

The [centre stack](../../lowbeam.local/cockpit3/f-stack.png) carries a six-preset radio set to Nao’s 88.7 FM, a cassette slot and a heater slider. The radio display commemorates Soundcheck. It does not change the music station. A spring clip holds a 潮浜 club card under the passenger badge. Its forked kite, the enamel horn button, tartan seat fronts and red piping echo the [body model](../../src/prototypes/lowbeam/cars/tobi-cabin.ts). The head restraints and seat backs are part of the exterior model. The driving mesh ends behind the front cushions.

The [shell](../../src/prototypes/lowbeam/cockpit/tobi-shell.ts) uses the [exterior bonnet surface](../../src/prototypes/lowbeam/cars/tobi-panels.ts) and [body dimensions](../../src/prototypes/lowbeam/cars/tobi-spec.ts). Moving the eye 60 mm back and 22 mm down from the model’s seat position keeps the dial tops inside the wheel. The adjusted eye is (0.310, 1.131, −0.077) m, 446 mm behind and 260 mm above the steering boss. The road camera stays at (0.297, 1.171, −0.466) m. The cockpit root mounts at identity under that camera.

### Instruments and controls

- The [two 112 mm ivory faces](../../lowbeam.local/cockpit3/f-cluster.png) cover 264°. The tach runs to 9,000 rpm. Its striped red sector starts at the [7,600 rpm engine limit](../../src/prototypes/lowbeam/chassis.ts). The speed dial changes from 0–300 km/h to 0–200 MPH with the units preference. Its needle, scale, digital speed and odometer all change together.
- Five lamps come on at 6,380, 6,660, 6,940, 7,220 and 7,500 rpm. The red [HOT warning](../../lowbeam.local/cockpit3/f-imperial.jpg) takes over the whole strip until the engine cools. The 58 mm boost gauge estimates −0.5 to +1.5 bar from throttle, revs and overboost. Its needle drops during a shift and recovers as the turbo spools.
- The [three slotted spokes](../../lowbeam.local/cockpit3/f-wheel.png), six fasteners, leather seams, thread and thumb grips turn together. Steering tapers to ±74° at full input. A spoke can cross a dial, leaving the digital speed, gear and warning strip visible. The [five-speed lever](../../lowbeam.local/cockpit3/f-shift.png) leaves its gate, passes through neutral and enters the next gate in 148 ms. The gaiter follows the shaft with a small damped rebound.
- The odometer starts at 1,616.0 km to echo the standard plate. It accumulates distance only while this cockpit is updating and resets on remount. It is a cabin detail independent of the driver’s saved distance.

The [atlas](../../src/prototypes/lowbeam/cockpit/tobi-print.ts) is generated once at 1024 × 1024. One [instanced mesh](../../src/prototypes/lowbeam/cockpit/tobi-instruments.ts) carries three independently rotating hands behind convex lenses. The eleven display quads occupy the last 352 bytes of the UV buffer. A unit change includes the speed plate for a total of 1,520 bytes. No canvas repaints or DOM instruments run during driving.

## Integration and wipers

[createCockpit('tobi')](../../src/prototypes/lowbeam/cockpit/index.ts) returns the same root, update, reflect and dispose methods as the other cars. The no-argument call still selects Aster. Keep the exterior car and the cabin out of each other’s reflection passes. The [world](../../src/prototypes/lowbeam/world.ts) updates the camera, applies the cockpit state, captures the rear view, then draws the film pass. Speed is in m/s, time in seconds and steering ranges from −1 to +1.

The [interior shader](../../src/prototypes/lowbeam/cockpit/finishes.ts) admits light through the sloping windscreen and side glass. Light from the two dials reaches the underside of the rim. The lacquer response projects onto the tunnel and bridge lamp rows. The [two mirrors](../../lowbeam.local/cockpit3/d-tobi-direction.png) use one rear camera aligned to the car. A narrow view reframes the whole interior mirror with its bracket and lever. The side mirror falls outside the portrait crop.

| Graphics | Rear image | Refresh rate |
| --- | --- | ---: |
| Fast | [Procedural reflection](../../lowbeam.local/cockpit3/f-low.jpg) | No rear capture |
| High | 336 × 112 | 15 Hz |
| Ultra | 504 × 168 | 30 Hz |

The hatch pillars, lower sill, rear wiper and sliver of flank in the door glass are shaded masks. The road, lamps and following vehicles come from the scene on High and Ultra. Sharing a viewpoint limits parallax very close to the door. The [rear camera](../../src/prototypes/lowbeam/cockpit/rearview.ts) freezes when paused, renders once after a seek and restores the previous target even if drawing fails.

Pass `movingWipers: true` while the [windscreen rig](../../src/prototypes/lowbeam/windscreen/linkage.ts) owns the moving arms. Omit it or pass false to park them. [Parts.last](../../src/prototypes/lowbeam/cockpit/geometry.ts) moves only the parked arm and blade indices to the tail of the existing trim batch. The draw range changes on a transition. Dry driving keeps the original draw count, vertex order and material. For matching motion the rig needs the transform on `root.children[0]`, including the 98 mm narrow-screen translation, body lean, heave and shake.

The table gives pivot coordinates in cabin-local metres before that transform. Positive X points towards the driver and negative Z points forwards.

| Model | Pivot 1 (X, Y, Z) | Pivot 2 (X, Y, Z) | Parked triangles hidden |
| --- | --- | --- | ---: |
| Aster | −0.956, −0.29706, −0.98741 | −0.362, −0.28702, −1.04990 | 1,104 |
| Ibis | 0.308, −0.26326, −0.92161 | Single arm | 1,172 |
| Tobi | −0.31901, −0.33000, −0.91699 | 0.35464, −0.32217, −0.84729 | 1,516 |

The [dry and wet checks](../../lowbeam.local/cockpit3/d-wipers.json) rendered six states per car with antialiasing disabled, matching the game renderer. Each dry return matched the initial framebuffer exactly. A second control build placed the parked hardware in the original index order and gave the same pixels. No buffer versions changed on toggles. The route fixtures cover [both Tobi arms](../../lowbeam.local/cockpit3/f-rain.jpg), [portrait](../../lowbeam.local/cockpit3/f-rainPhone.jpg), [Aster](../../lowbeam.local/cockpit3/f-rainAster.jpg) and [Ibis](../../lowbeam.local/cockpit3/f-rainIbis.jpg).

## Verification

The [six-frame contact sheet](../../lowbeam.local/cockpit3/d-drive-sheet.jpg) follows a real [Drive run](../../lowbeam.local/cockpit3/pilot.mjs) on the second duel, seed 123. The pilot sends steering, throttle, boost and brake commands at 120 Hz. Four simulation steps produce each captured frame. The [trace](../../lowbeam.local/cockpit3/d-drive.json) covers 403.25 m in six seconds at 30 fps, with two passes, zero impacts and a peak of 263 km/h. All 180 gear and speed readings decoded from mesh UVs matched the driving simulation. The [fourth-to-fifth sequence](../../lowbeam.local/cockpit3/d-drive-shift.jpg) shows frames 21–25 and 27. The gear changes at frame 22, the lever traverses neutral at 23 and the tip settles into fifth.

The [route stills](../../lowbeam.local/cockpit3/f-road.json) use positioned traffic. In the [same tunnel view](../../lowbeam.local/cockpit3/f-family.jpg), Aster, Ibis and Tobi appear from top to bottom. Look for the yellow car at the left of the centre mirror, the red car in the middle and the blue rival on the right and in the door mirror. The [direction test](../../lowbeam.local/cockpit3/d-mirrors.json) moves two markers from 14 to 7 metres behind each car. Both spread apart in the centre glass and only the right marker appears in the door. Tests also cover refresh rate, paused seeks, restoring the target after an injected render failure and dropping to Fast.

### Sightlines

The [first steering sweep](../../lowbeam.local/cockpit3/a-visibility.json) found that a spoke could mask 91% of the tach’s warning lamp at half lock and an entire speed digit at full lock. Moving HOT to the centre strip and tapering the steering travel cleared all lit gear, speed and warning pixels at all 41 sampled inputs in [four viewports](../../lowbeam.local/cockpit3/d-visibility.json). The test repeats at full lock with lean, vibration, both pedal extremes and both unit systems. None of the 32 motion cases lost a lit display pixel.

| Viewport | Vertical field | Open width at half height | Clear centre, measured down from top |
| --- | ---: | ---: | ---: |
| 1600 × 900 | 65° | 93.0% | 13.0–66.7% |
| 1024 × 768 | 69.5° | 90.9% | 14.2–66.0% |
| 430 × 932 | 87° | 100% | 25.9–64.0% |
| 360 × 720 | 87° | 100% | 25.9–64.0% |
| 2100 × 900 | 65° | 94.6% | 13.0–66.7% |

The [projection test](../../lowbeam.local/cockpit3/d-measure.json) uses a 1000 × 1000 mask without the game HUD. Open width includes side glass. Sixteen narrow-to-wide changes at each mount restored the mirror positions and normals bit for bit. The same test checks finite buffers, zero degenerate triangles, all five gates, a pause during a shift, exact unit reversals, display upload size, shift thresholds and odometer carry.

The [first tunnel shot](../../lowbeam.local/cockpit3/a-tiles.jpg) showed a bright patch of yellow under the windscreen. Reducing the bonnet’s diffuse response and the dial backlight kept the moving specular highlights. In [linear HDR](../../lowbeam.local/cockpit3/d-photometry.json), the red channel on the bonnet under sodium lamps fell from [0.860](../../lowbeam.local/cockpit3/a-photometry.json) to 0.415. The peak channel anywhere in the cabin was 1.289. At most 0.089% of its pixels exceeded 1.0 before bloom. Switching the paint to [red](../../lowbeam.local/cockpit3/f-red.jpg) changed the bonnet sample and left the speed readout unchanged.

### Cost and game checks

The dry Tobi submits seven draws and 59,834 triangles. The cockpit has 2,472,228 bytes of geometry attributes and indices plus 192 bytes for the three needle transforms. The renderer reports seven geometries and two textures without the rear feed. Five alternating mounts of Tobi, Aster, Tobi, Ibis and Tobi each returned to zero geometries and textures after disposal.

On this RTX 4090 desktop with muted headless Chromium, ANGLE D3D11 and the shared CPU limiter, the isolated update took a median 0.9 µs. Initial construction took 44.5 ms. Three Tobi remounts took 278.9, 21.7 and 17.6 ms, so the small update cost does not describe the worst switch time. Across [48 route frames at 1280 × 720](../../lowbeam.local/cockpit3/f-cost.json) each rear refresh added 33–35 draws at the median. Median rear-pass CPU submission was 0.4 ms under streetlights, 0.4 ms in the tunnel and 0.3 ms on the bridge. Exterior views, parked mode and Fast made zero rear captures. These figures measure CPU work on this machine.

The [garage test](../../lowbeam.local/cockpit3/f-game.json) switched Aster → Tobi → Ibis → Tobi → Aster, reached [second gear](../../lowbeam.local/cockpit3/f-game-tobi.jpg) with **W** on both Tobi runs and cycled all four cameras with **C**. It verified that each outgoing root, material, texture, geometry, instanced needle mesh and render target was released. The game can run physics one step ahead of the screen. The [test](../../lowbeam.local/cockpit3/game.mjs) compares the units, speed and gear with the exact input to each road render. All 254 Tobi frames in the recorded garage run matched.

The [phone test](../../lowbeam.local/cockpit3/f-touch.json) used Gas, rotated through [landscape](../../lowbeam.local/cockpit3/f-landscape-ui.jpg) and [small portrait](../../lowbeam.local/cockpit3/f-small-ui.jpg), then returned to 430 × 932. A separate [high-speed rain case](../../lowbeam.local/cockpit3/f-wet-speed-ui.jpg) sets the initial speed and position through the development fixture. The phone captures use touch emulation on desktop.

## Design references

A [September 1987 road test](https://www.motorsportmagazine.com/archive/article/september-1987/36/a-practical-fun-car/) describes a substantial wheel rim, two clear main gauges and prominent control stalks. An [archived 1987 brochure](https://autocatalogarchive.com/wp-content/uploads/2019/05/Toyota-Starlet-1987-NL.pdf#page=14) helped place the vent slats and upholstery panels. The [FIA’s Group A record](https://historicdb.fia.com/car/toyota-starlet-turbo-ep71) provided context for a Japanese front-wheel-drive turbo rally hatch in the late eighties.

The [local reference sheet](../../three-nights.local/reference/lowbeam/sheet.jpg), stills 03, 09 and 20, and the earlier Ibis [bridge](../../lowbeam.local/cockpit2/g-bridge.jpg) and [tunnel](../../lowbeam.local/cockpit2/g-tiles.jpg) runs guided the night values and clear view of the road. All in-game shapes, dial art, lettering and fabric are generated from source. Reference images and captures stay outside the game.

## Repeating the checks

Use the existing development server on port 5273. Run the [harness](../../lowbeam.local/cockpit3/run.mjs) from the project root with the shared limiter. Each invocation closes its single muted headless browser before returning. The [evidence check](../../lowbeam.local/cockpit3/verify.mjs) reads the saved results and checks the local links.

```powershell
./three-nights.local/limit.exe 3 node node_modules/typescript/bin/tsc -p lowbeam.local/cockpit3/tsconfig.json --pretty false
./three-nights.local/limit.exe 3 node lowbeam.local/cockpit3/run.mjs visibility,photometry,measure,wipers,mirrors sample
./three-nights.local/limit.exe 3 node lowbeam.local/cockpit3/run.mjs road sample tiles bridge phone rainBridge
./three-nights.local/limit.exe 3 node lowbeam.local/cockpit3/verify.mjs
```

