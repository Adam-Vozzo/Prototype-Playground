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
