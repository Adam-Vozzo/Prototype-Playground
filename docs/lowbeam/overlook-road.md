# Overlook 07 on Quay Line

A driver should be able to recognise Mako's coupe under the roof lights, come in under the same green parking boards seen on foot, and pull up by the night window with traffic still visible on the right. Someone staying on Q1 sees the line of cars through the upper rails. The lower aisle is open at both ends.

## Fit study

The [Hibiya garage photographs](https://times-info.net/info/park24service/location/underground/tokyo/) informed the long banks of ceiling fittings, service runs under the slab and a colour break near the base of each column. [Tatsumi No. 1](https://www.shutoko-sv.jp/pa/tatsumi-1) puts an outdoor stop among high roads. The reference for the layer above is the game's [walkable meet](../../src/prototypes/lowbeam/meet/deck.ts). Keep the low concrete edge, open bars with amber reflectors, the two colours of floodlight, the dark teal signs with a cream keyline and the observation wheel on the skyline. Carry the wheel down to the stop as a printed motif. All graphics and geometry are original to Lowbeam.

```
PLAN     increasing station →                     cameras A to D
            −20.5       −10         0         10        20.5
 −15.2     ┏━┯━━━━━━━━━━┯━━━━┯ WINDOW ┝┯━━━━━━┯━━━━━━━━━━┯━┓
 −14.7     ┗━┷━━━━━━━━━━┷━━━━┷━━━━━━━━━┷━━━━━━┷━━━━━━━━━━┷━┛
 −12.55       ·     ·      ·    ·      ·    ·    ·     ·    warm row above
 −10.55  A →           B →   ┌─────────┐                     ← D
                            └─────────┘
  −8.55       ·     ·      ·    ·      ·    ·    ·     ·    cool row above
  −6.70    ┏━┯━━━━━━━━━━┯━━━━┯━━━━━━━━━┯━━━━━━┯━━━━━━━━━━┯━┓
  −6.15    ┗━┷━━━━━━━━━━┷━━━━┷━━━━━━━━━┷━━━━━━┷━━━━━━━━━━┷━┛
  −2.40   C →          through lanes →                    →

SECTION     outer edge                      traffic side
               ┌───┐                     ╲____
     night     │ P │    ┏━━━━━━━━┓         ║
     office    └─╥─┘    ┃ ▦ ▦ ▦  ┃   ___   ║
               ──╫──────┨        ┃__/   ╲__╫──     upper rail
  5.18 m      █══╩══════╩════════╩═◉══════◉╩═█     roof
              ╚═╤══════════════════════════╤═╝
  4.56 m        ┃    ▬               ▬     ┃      glass
  4.22 m        ┃┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┃      keep clear below
                ┃                          ┃
                ▦           ____           ┃
                ╞═        _/____╲_         ║
              ▀▀╨─────────▙──────▟─────────╨▀▀
        −15.2  −14.7       −10.55        −6.7 −6.15 m

A  ARRIVE                          D  LOOK BACK
      ┌───┐     ___     ╱━                 ━╲      ___     ┌───┐
      │ P │ ──╱____╲─╥──┐               ┌──╥───╱____╲───│ P │
      ┝━━━┷━━━━━━━━━━━━━┥               ┝━━━━━━━━━━━━━━━┷━━━┥
      │ ◒  OVERLOOK  07 │               │ ◒   OVERLOOK   07 │
      ╞═╤═════════════╤═╡               ╞═╤═══════════════╤═╡
      │ ║╲   ▬   ▬   ╱║ │               │ ║╲  ▬     ▬   ╱║ │
      │ ║ ╲  ·   ·  ╱ ║ │               │ ║ ╲  ·   ·   ╱ ║ │
      │ ║  ╲       ╱  ║ │               │ ║  ╲        ╱  ║ │
      │ ║   ╲═════╱   ║ │               │ ║   ╲══════╱   ║ │
```

**What the reverse view changes.** Both ends need a readable face and a return on the light box. A tall parapet would hide the cars when looking up from the main road. Use a low kick wall and separate rails. There is only half a metre for equipment at driver level. Put the occupied room upstairs, with a shallow intercom, pass return and notices below. A 4.28 m player coupe and a 1.75 m standing adult set the scale. A crossbeam above the aisle must clear a 4.22 m envelope including its flange.

The [site list](../../src/prototypes/lowbeam/freeway/service-sites.ts) puts the two stops on Q1 links 29 and 83 at 1,130 m and about 1,162.03 m. The approaches turn opposite ways. A single rigid frame would miss the ends by 339 and 343 mm respectively. Sample both edges along the curve to keep the column feet, the guard rail and the lamp glass in place. The other carriageway is the only nearby road in the initial 116 m survey. Its nearest outer hardware lies over 16 m from the centre of the aisle. Shared traffic furniture stays on the median side through this section.

## From the approach to the roof

The [two entrances](../../src/prototypes/lowbeam/freeway/overlook/deck.ts) sit inside the longitudinal limits in [visit.ts](../../src/prototypes/lowbeam/freeway/visit.ts). Neither end has a shutter. The stopping test, the visit and the return to the road belong to the journey. There is no second parking trigger. The deck has an open bay across the centre so a car pulling in remains visible from the main road. Pairs of posts at stations −20, −10, −5, +5, +10 and +20 m carry the transverse steel. The room above them has a 5.18 m floor.

The [night window](../../src/prototypes/lowbeam/freeway/overlook/window.ts) faces the car from the outer edge of the parking lane. One pass has already gone from the rack. A cable hangs from the intercom next to a Last Ferry print. The handset and ticket return sit between glazed notice cases. On High and Ultra, the reflection of the amber ceiling row moves across those cases with the camera. The wheel on the harbour print echoes the one visible from the [walkable roof](roof-detail.md).

Beside the [radio studio](../../src/prototypes/lowbeam/freeway/overlook/terrace.ts) two bundles of newspapers on the bench carry the number on Kei's estate. Look in through the open sash to see the desk, microphone, chair and equipment rack. The two level displays use the simulation clock and respect reduced motion. These fittings are scenery. A deliberate stop in the aisle leads to the existing meet.

Mako, Tetsu and Kei park on the first roof. Yuri and Rei park on the other side. The [meet car builder](../../src/prototypes/lowbeam/cars/meet.ts) supplies their paint, running gear, lights, body kits and registrations at its across-the-lot detail. Each car gets its own rigid frame and contact height on the curve. After placement the bodies, lights and printed details each combine into one mesh per roof. From inside the arcade the slab hides all three.

The [layer](../../src/prototypes/lowbeam/freeway/overlook/index.ts) reuses the Night Owl station kit for clipped sheet metal, tubing and printed panels. The curved buildings share an index, original station coordinates, pigment, print addresses and one [sign sheet](../../src/prototypes/lowbeam/freeway/overlook/print.ts). Only the bent positions differ. The 16 overhead fittings per stop follow [roofLights](../../src/prototypes/lowbeam/freeway/surface/plan.ts), with amber diffusers at x = −12.55 m and blue-white ones at x = −8.55 m. Glass sits at 4.56 m. The road owns the emitters, parking lines and lane arrows. The [material](../../src/prototypes/lowbeam/freeway/overlook/finish.ts) models those strips, the three roof lamps, the night window and the moving headlights without adding scene lights.

Call `prepareOverlook()` alongside the other freeway jobs. `createOverlook(scene, grain)` can also take over an unfinished preparation. The group is named `Freeway / Overlook 07`. Disposing the layer releases the structures, cars and sign canvas and returns the car graphics to the meet's shared pool. The pavement retains its grain texture.

## Review from the car

The first installed example on link 29 showed three problems in the game film. From a 1.78 m eye, the entrance box obscured most of the nose of Mako's car and the handrail crossed the Q1 lettering. From a 0.51 m eye, an exposed end of the rail broke the warning stripe across the foot of the post. Looking down past the radio studio showed triangles of interior light on the roof. The lighting calculation had switched between the two floors exactly at the roof surface.

The red notchback and the purple targa now park side-on at the approach. The P boards sit 58 cm higher, the low rails terminate inside the posts and the light fields change inside the slab. Pairs of sloped, bolted wheel stops mark the three upper spaces, including Tetsu's empty place on the return side.

For [asset library](asset-library.md) review, use FO-01 for the approach and exit, FO-02 for the intercom, FO-03 for the studio, FO-04 for the cars, FO-05 for a driver's view of the steelwork and FO-06 for the guard at the road edge.

### Installed checks

The 8 m aisle runs from x = −14.7 to −6.7 m. The low orange plate on each beam is set at 4.2655 m on its underside, leaving 45.5 mm above the required 4.22 m. Each building uses one draw for its architecture. A visible car group adds three. The pilot comparison on link 29 measured 25,642 triangles under the roof and 40,340 with the three cars in view, before the final fittings.

The scoped type check passed. The final private film run captured 70 views, including a wet 480 × 854 portrait run with reduced motion. The Aster drove from the through lanes into both aisles, left via the far end and backed through each separately. Those four runs had no impacts, scrapes or unintended arrivals. Both P boards clear the handrails and the upper surface now takes a continuous pool of light. Full world teardown counted zero geometries, textures and WebGL errors.

Two scripted stops applied the brake 13.7 m early and failed to register a visit. Check a deliberate stop within 3.36 m of the [parking centre](../../src/prototypes/lowbeam/freeway/parking-box.ts) on each side during playtesting. A separate audit expected zero textures before disposing the renderer and counted one, consistent with Three.js retaining its physical lighting lookup texture. That assertion prevented the detailed vertex survey and GPU timings from being saved.
