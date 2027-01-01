# Lowbeam cabin trim and reverse

This pass covers the driving cabins for [Aster](cockpit.md), [Ibis](cockpit-ibis.md) and [Tobi](cockpit-tobi.md). It updates the reverse, selector, radio and lighting notes in those earlier studies. Review images and the file-based test fixture live in the ignored [cabin review folder](../../lowbeam.local/cabin-trim/).

## At the wheel

The [layout study](../../lowbeam.local/cabin-trim/before/study.png) shows the driver’s view, plans and side elevations of the levers, a section through the outlets and the roll at the front of the dash. The rake of the receiver, the deep shadow behind the vent blades and the difference between the sheen of the rim and the matt dash came from [Honda’s right-hand-drive dashboard photograph](https://global.honda/content/dam/site/global-jp/news-new/cq_img/1990/09/dl/am199009_nsx001_02001H.jpg). The Lowbeam night reference sheet informed the black levels and the short pools of light. The game builds its own geometry, masks and surface relief.

The [cockpit factory](../../src/prototypes/lowbeam/cockpit/index.ts) keeps the same root, update, reflect and dispose calls. Pass zero as the gear in reverse. Speed stays a magnitude in metres per second. The speedometer and trip drums keep their usual zero. Tobi’s parked-car print still has a separate neutral mask.

| Car | Wheel | Lever arm | Reverse position |
| --- | ---: | ---: | --- |
| Aster 26R | 356 mm | 174 mm | Left of first, forward |
| Ibis M36 | 342 mm | 173 mm | Left of first, forward |
| Tobi 16T | 324 mm | 177 mm | Below fifth, back |

The six-speed lockout positions are design choices for the two fictional cars. Tobi follows the pattern already engraved on its five-speed knob. The [gates](../../src/prototypes/lowbeam/cockpit/selector.ts) withdraw, cross neutral and seat in 148 ms. Interrupting a shift preserves the current shaft angles. Pausing holds the lever, and a paused seek to a different gear seats it immediately. The old simulated vibration of the entire cabin and the spring at the end of a shift are gone. Steering load and pedal inputs still move the frame smoothly. The existing `shake` field remains accepted.

## Receiver

Pass the optional `station`, `music` and `pass` fields on each update. They default to preset index 0, volume 0.45 and no broadcast override. The [physical display](../../src/prototypes/lowbeam/cockpit/tuner.ts) follows the [driving HUD](../../src/prototypes/lowbeam/identity/driving.ts).

| Input | Face |
| --- | --- |
| Station indices 0–3 | P1–P4, 88.7 FM |
| Station index 4 or active Pass broadcast | P5, 90.2 FM |
| Music at zero | Selected preset, MUTE, dashes and an unlit meter |

Only an active broadcast overrides the selection. Leaving it restores the saved preset. The eight bars use the same thresholds as the HUD. The receiver uses four quads on the instrument sheet, with a lightly bowed window in the existing crystal batch. A retune alone changes 128 bytes of UVs. A second update before an upload preserves any queued changes to the gear, speed, units and drums. Holding a setting or moving within the same volume step leaves the radio untouched.

The [Aster CP-01 capture](../../lowbeam.local/cabin-trim/movement/aster-cp01-hud.jpg) shows P1 and 88.7 on the console and in the top right HUD at 1440 × 900. It uses controlled port traffic and the production camera, menu and gauges. Compare the [Ibis](../../lowbeam.local/cabin-trim/movement/ibis-cp01-hud.jpg) and [Tobi](../../lowbeam.local/cabin-trim/movement/tobi-cp01-hud.jpg). The [Aster](../../lowbeam.local/cabin-trim/movement/aster-radio.png), [Ibis](../../lowbeam.local/cabin-trim/movement/ibis-radio.png) and [Tobi](../../lowbeam.local/cabin-trim/movement/tobi-radio.png) receiver sheets show the installed display beside its masks for P1, P4, Pass and mute. A 240-frame sequence produced 22 writes per receiver, with no change to the steering, selector or cabin transform.

## Trim and lighting

The [dash trim](../../src/prototypes/lowbeam/cockpit/dash-trim.ts) follows each car’s existing pad. The front return carries a line of stitching on the Aster and Ibis. Tobi has a narrower moulded lip. The demisters have a recessed bed, ribs and two deflectors. The Aster and Tobi outlets have a deep sleeve, two banks of vanes and a ridged tab. The Ibis blades end against the curved wall of each round socket. The new Aster selector sits in a square leather boot. All three transmission tunnels extend to the floor.

The [surface shader](../../src/prototypes/lowbeam/cockpit/finishes.ts) reads two slopes, pigment and roughness from one repeating 128² texture. It uses the same three texture samples as before. The grain rotates with the wheel. The window opening bounds the incoming lamp and its softer reflection on the rim. Each instrument cover uses the normals of its own curved surface, including the small off-axis boost pod. No scene lights or extra reflection passes are required.

## Live rear views

The initial paired stills could retain a previous rear image when the test moved the car with time frozen. A pause correctly holds the feed. Only the test fixture changed for this issue. Each static pose now has its own deterministic clock, identical across its before and after pair. The [rear camera](../../src/prototypes/lowbeam/cockpit/rearview.ts), glass framing and driving camera are unchanged.

These are six independent runs with two samples apiece. The [motion trace](../../lowbeam.local/cabin-trim/movement/road.json) records normal quality (1), 1600 × 900, 65° vertical field, exposure 0.85, seed 124, third gear and a 26.9 m/s start. Cruise advances at 120 Hz with four steps per frame. Each run recorded 14 rear renders at 336 × 112 during 28 frames. The shots are at 0.333 s and 0.933 s. Each glass sheet shows the centre mirror on the left and the door on the right, with the later sample below.

| Car | Open bridge | Enclosed tunnel |
| --- | --- | --- |
| Aster | [Glass](../../lowbeam.local/cabin-trim/movement/aster-openRun-glass.png) · [A](../../lowbeam.local/cabin-trim/movement/aster-openRun-a.jpg) · [B](../../lowbeam.local/cabin-trim/movement/aster-openRun-b.jpg) | [Glass](../../lowbeam.local/cabin-trim/movement/aster-tubeRun-glass.png) · [A](../../lowbeam.local/cabin-trim/movement/aster-tubeRun-a.jpg) · [B](../../lowbeam.local/cabin-trim/movement/aster-tubeRun-b.jpg) |
| Ibis | [Glass](../../lowbeam.local/cabin-trim/movement/ibis-openRun-glass.png) · [A](../../lowbeam.local/cabin-trim/movement/ibis-openRun-a.jpg) · [B](../../lowbeam.local/cabin-trim/movement/ibis-openRun-b.jpg) | [Glass](../../lowbeam.local/cabin-trim/movement/ibis-tubeRun-glass.png) · [A](../../lowbeam.local/cabin-trim/movement/ibis-tubeRun-a.jpg) · [B](../../lowbeam.local/cabin-trim/movement/ibis-tubeRun-b.jpg) |
| Tobi | [Glass](../../lowbeam.local/cabin-trim/movement/tobi-openRun-glass.png) · [A](../../lowbeam.local/cabin-trim/movement/tobi-openRun-a.jpg) · [B](../../lowbeam.local/cabin-trim/movement/tobi-openRun-b.jpg) | [Glass](../../lowbeam.local/cabin-trim/movement/tobi-tubeRun-glass.png) · [A](../../lowbeam.local/cabin-trim/movement/tobi-tubeRun-a.jpg) · [B](../../lowbeam.local/cabin-trim/movement/tobi-tubeRun-b.jpg) |

The open span shows the bridge cables. The tunnel has repeating ceiling lamps and an amber wall stripe. The blue car in the right lane closes from about 15.0 m to 11.6–11.8 m behind the player in both mirrors. The truck in the left lane falls back from 12.6 m to about 16.4 m in the centre glass. The [isolated checks](../../lowbeam.local/cabin-trim/movement/audit.json) also cover left and right markers, 15 and 30 Hz capture, pause and seeks, hidden cabins, switching to Fast, restoring the target after a forced failure and returning from portrait to wide.

## Paired driving views

The [fixture](../../lowbeam.local/cabin-trim/board.ts) loads the earlier cockpit source or the current one into the same driving world. It uses the normal driving camera for the pairs. The lighting, traffic, simulation time, camera and cabin transforms are recorded in the [before](../../lowbeam.local/cabin-trim/before/road.json) and [after](../../lowbeam.local/cabin-trim/after/road.json) traces. Portrait uses an emulated 430 × 932 viewport. The other stills are 1600 × 900 apart from the 1440 × 900 HUD check.

| Car | HUD and receiver | Sodium lamps | Open span | Tunnel | Reverse | Portrait |
| --- | --- | --- | --- | --- | --- | --- |
| Aster | [Before](../../lowbeam.local/cabin-trim/before/aster-cp01-hud.jpg) · [After](../../lowbeam.local/cabin-trim/after/aster-cp01-hud.jpg) | [Before](../../lowbeam.local/cabin-trim/before/aster-lamp.jpg) · [After](../../lowbeam.local/cabin-trim/after/aster-lamp.jpg) | [Before](../../lowbeam.local/cabin-trim/before/aster-night.jpg) · [After](../../lowbeam.local/cabin-trim/after/aster-night.jpg) | [Before](../../lowbeam.local/cabin-trim/before/aster-tunnel.jpg) · [After](../../lowbeam.local/cabin-trim/after/aster-tunnel.jpg) | [Before](../../lowbeam.local/cabin-trim/before/aster-parked.jpg) · [After](../../lowbeam.local/cabin-trim/after/aster-parked.jpg) | [Before](../../lowbeam.local/cabin-trim/before/aster-portrait.jpg) · [After](../../lowbeam.local/cabin-trim/after/aster-portrait.jpg) |
| Ibis | [Before](../../lowbeam.local/cabin-trim/before/ibis-cp01-hud.jpg) · [After](../../lowbeam.local/cabin-trim/after/ibis-cp01-hud.jpg) | [Before](../../lowbeam.local/cabin-trim/before/ibis-lamp.jpg) · [After](../../lowbeam.local/cabin-trim/after/ibis-lamp.jpg) | [Before](../../lowbeam.local/cabin-trim/before/ibis-night.jpg) · [After](../../lowbeam.local/cabin-trim/after/ibis-night.jpg) | [Before](../../lowbeam.local/cabin-trim/before/ibis-tunnel.jpg) · [After](../../lowbeam.local/cabin-trim/after/ibis-tunnel.jpg) | [Before](../../lowbeam.local/cabin-trim/before/ibis-parked.jpg) · [After](../../lowbeam.local/cabin-trim/after/ibis-parked.jpg) | [Before](../../lowbeam.local/cabin-trim/before/ibis-portrait.jpg) · [After](../../lowbeam.local/cabin-trim/after/ibis-portrait.jpg) |
| Tobi | [Before](../../lowbeam.local/cabin-trim/before/tobi-cp01-hud.jpg) · [After](../../lowbeam.local/cabin-trim/after/tobi-cp01-hud.jpg) | [Before](../../lowbeam.local/cabin-trim/before/tobi-lamp.jpg) · [After](../../lowbeam.local/cabin-trim/after/tobi-lamp.jpg) | [Before](../../lowbeam.local/cabin-trim/before/tobi-night.jpg) · [After](../../lowbeam.local/cabin-trim/after/tobi-night.jpg) | [Before](../../lowbeam.local/cabin-trim/before/tobi-tunnel.jpg) · [After](../../lowbeam.local/cabin-trim/after/tobi-tunnel.jpg) | [Before](../../lowbeam.local/cabin-trim/before/tobi-parked.jpg) · [After](../../lowbeam.local/cabin-trim/after/tobi-parked.jpg) | [Before](../../lowbeam.local/cabin-trim/before/tobi-portrait.jpg) · [After](../../lowbeam.local/cabin-trim/after/tobi-portrait.jpg) |

The separate bench views use a movable inspection camera to show the assembly behind the driver’s normal crop. The gear sheets start in reverse, then show all the forward positions in order.

| Car | Fitted controls | Bench views |
| --- | --- | --- |
| Aster | [Reverse and HUD](../../lowbeam.local/cabin-trim/after/aster-reverseUI-hud.jpg) · [Selector](../../lowbeam.local/cabin-trim/after/aster-shift.jpg) · [Cluster](../../lowbeam.local/cabin-trim/after/aster-cluster.jpg) · [All gears](../../lowbeam.local/cabin-trim/after/aster-gates.png) | [Side](../../lowbeam.local/cabin-trim/after/aster-profile.jpg) · [Back](../../lowbeam.local/cabin-trim/after/aster-reverse.jpg) · [Under](../../lowbeam.local/cabin-trim/after/aster-under.jpg) · [Unpainted](../../lowbeam.local/cabin-trim/after/aster-clay.jpg) |
| Ibis | [Reverse and HUD](../../lowbeam.local/cabin-trim/after/ibis-reverseUI-hud.jpg) · [Selector](../../lowbeam.local/cabin-trim/after/ibis-shift.jpg) · [Cluster](../../lowbeam.local/cabin-trim/after/ibis-cluster.jpg) · [All gears](../../lowbeam.local/cabin-trim/after/ibis-gates.png) | [Side](../../lowbeam.local/cabin-trim/after/ibis-profile.jpg) · [Back](../../lowbeam.local/cabin-trim/after/ibis-reverse.jpg) · [Under](../../lowbeam.local/cabin-trim/after/ibis-under.jpg) · [Unpainted](../../lowbeam.local/cabin-trim/after/ibis-clay.jpg) |
| Tobi | [Reverse and HUD](../../lowbeam.local/cabin-trim/after/tobi-reverseUI-hud.jpg) · [Selector](../../lowbeam.local/cabin-trim/after/tobi-shift.jpg) · [Cluster](../../lowbeam.local/cabin-trim/after/tobi-cluster.jpg) · [All gears](../../lowbeam.local/cabin-trim/after/tobi-gates.png) | [Side](../../lowbeam.local/cabin-trim/after/tobi-profile.jpg) · [Back](../../lowbeam.local/cabin-trim/after/tobi-reverse.jpg) · [Under](../../lowbeam.local/cabin-trim/after/tobi-under.jpg) · [Unpainted](../../lowbeam.local/cabin-trim/after/tobi-clay.jpg) |

The Ibis gear display now bridges the tach and speed display. In the [first steering sweep](../../lowbeam.local/cabin-trim/movement/audit.json) the left spoke could hide the original gear at the foot of the tach during a low-speed right turn. The [control checks](../../lowbeam.local/cabin-trim/after/audit.json) compare the lit pixels of the R with and without the steering wheel at 41 steering inputs. Deep steering angles can still bring a spoke across the instruments. The HUD gives an independent gear indication.

With reverse selected at 4.71 m/s and steering between −0.5 and +0.5, all three showed the entire lit R on the 1600 × 900 and 1024 × 768 sweeps. At the same angles on the two portrait sizes Aster and Tobi retained the whole R. Ibis retained at least 70%. In fifth the Ibis and Tobi knobs can hide the preset and part of the frequency. The [Pass broadcast](../../lowbeam.local/cabin-trim/after/aster-passOn-hud.jpg) and [saved station](../../lowbeam.local/cabin-trim/after/aster-passOff-hud.jpg) shots use the same P3 selection. Both the physical receiver and HUD switch from P5 at 90.2 to P3 at 88.7 when the broadcast ends.

The three brake-to-reverse and gas-to-first runs recorded the expected gear mask on all 40 sampled frames per car. Under alternating engine speed and shake input for 360 steps the cabin transform held exactly. A probe at 48 angles around the boot in each gear measured minimum overlap with the moving cuff of 4.57 mm on Aster, 2.76 mm on Ibis and 1.66 mm on Tobi.

## Cost

The isolated [before](../../lowbeam.local/cabin-trim/before/cost.json) and [after](../../lowbeam.local/cabin-trim/after/cost.json) measurements use headless Chromium with D3D11 ANGLE on an RTX 4090 under the shared CPU limiter. Each cell goes from before to after.

| Car | Draws | Triangles | Geometry bytes | Render ms | Update µs |
| --- | ---: | ---: | ---: | ---: | ---: |
| Aster | 8 → 7 | 46,298 → 46,152 | 1,913,468 → 1,916,368 | 0.67 → 0.75 | 1.04 → 0.56 |
| Ibis | 7 → 7 | 58,778 → 58,576 | 2,327,104 → 2,351,592 | 0.82 → 1.00 | 1.06 → 0.58 |
| Tobi | 7 → 7 | 59,834 → 58,832 | 2,472,228 → 2,442,800 | 0.56 → 0.44 | 1.18 → 0.76 |

Geometry counts include vertex and index buffers. The three instanced hands use another 192 bytes on Aster and Tobi. Tobi already used those matrices. Each cabin retains two textures. The counts exclude the shared rear target, world and film pass. Removing the parked wipers hides the same 1,104, 1,172 and 1,516 triangles as before and restores the originals without rebuilding the index. All three released their geometry and textures. The highest fraction of lit pixels above 1.0 in the linear readback was 0.066%.

Render times subtract the median empty-scene time from the median visible time over nine batches of ten frames at 1600 × 900 with readback. Update times use nine batches of 5,000 calls. The limiter introduced large timing outliers. Use these as desktop samples. No physical phone was tested.

The [file-based runner](../../lowbeam.local/cabin-trim/run.mjs) writes only inside the ignored review directory. The [private comparison](../../lowbeam.local/cabin-trim/compare.mjs) ran both capture phases and the browser assertions. Its TypeScript API call was unavailable in 7.0.2. Running the compiler directly with `tsc --noEmit -p lowbeam.local/cabin-trim/tsconfig.json` passed. Running [verification](../../lowbeam.local/cabin-trim/verify.mjs) separately produced the [combined report](../../lowbeam.local/cabin-trim/comparison.json) with no failed checks.
