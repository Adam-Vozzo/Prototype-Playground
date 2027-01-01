# Lowbeam at two in the morning

On Quay Line the driver needs to see the gap beside the truck. Pools of
sodium light mark the way through the arch. On the open spans there is
room to see a bank of cloud roll past the moon and its reflection break
up on the water.

## What to compare

| Place | Camera | Look for |
| --- | --- | --- |
| Q1, link 0 at 60 and 190 m | Chase | Keep the pockets of darkness between sodium lamps and the cold rooflines above them. |
| Beacon Hill, link 15 at 328 m | Chase and bonnet | The beam should separate from the sea mist and the cliff should still read against the sky. |
| E3, link 21 at 696 and 1,060 m | Chase, then look back | The stays converge on the lantern. The sea shows through the rails and the sky stays behind the cables. |
| E3, link 21 at 1,090 m | Look left over the parapet | Follow each amber light on the carrier down to a single broken reflection. Check the other bank for the opposite row. |
| Tidal Flats, link 32 at 2,435 and 2,910 m | Chase and reverse | The towers and rotors remain separate from the cloud. |
| Original harbour at 1,485, 1,735 and 3,997 m | Chase and menu | The crane booms cross a cold sky. The observation wheel still owns the menu view. |

The [original harbour studies](harbour.md#looking-at-real-ports) show how a
few isolated working lights describe an otherwise dark port. The
[bridge notes](research.md#building-a-place-from-real-parts) put the weight
of the span below its slender stays. The [North Quay study](freeway-city.md) pairs warm
frontages with cool crowns. The glow here follows the industrial wharves and
office districts, leaving open sea between them. The camera and exposure
checks follow the [lighting comparisons](research.md#lighting-and-evidence).
The original game supplies all texture samples.

## Sky and sea

[The sky](../../src/prototypes/lowbeam/sky.ts) uses a single triangle at
far depth. Opaque geometry can reject hidden sky pixels before the film
pass. The active view and projection set the ray, including lens shifts
and the reflected camera. Translation affects the cloud layers and the
districts beneath them. The moon keeps its original bearing. A soft limb
and the darker patches on its face become clearer through a long lens.

Two layers sample filtered levels of the existing pavement map. The
lower bank has a shaded base and a windward edge that catches light
from the moon. The thinner layer crosses it at a different speed. Both
use the eye position and an absolute timestamp, so a replay can seek
backwards. On the freeway the water supplies the motion-scaled time.
The original harbour supplies drive time and the game’s quiet setting
stops the wind.

[The freeway water](../../src/prototypes/lowbeam/freeway/city/water.ts)
stays at −8 m. Longer swells cross the short ripples that already break up
lamp reflections. A steep look into the sea returns dark blue. At a
grazing angle the upper faces of the waves pick up the coastal light.
The water vertices sample cloud cover along the moon’s bearing. This
dims both the broad glow and the narrower glints. The surface fades
into the same fog as the piers and far shore.

The [anchorage](../../src/prototypes/lowbeam/freeway/city/anchorage.ts)
places the carrier at (7,074, −2,469) m in plan, with the bow along local
+X and starboard along +Z. Both rows of four work lamps and both
navigation lights remain in the original light list. The reflection
vertex shader tests the viewing side in ship coordinates and fades the
hidden rail at grazing angles. The two centreline mast lights keep
reflecting from either side. This approximates the hull's obstruction
without tracing the scene or drawing a second image of the port.

## Carrier reflection check

The [CT-24 inspection](model-review.md#sections-and-weakest-cameras)
shows why it matters which rail is visible. Both sets of work lamps
used to paint the water in front of the near rail. Compare the real
ship from the following positions through the game film at 1,920 × 1,080.
Hold exposure at 0.85, the clock at 6 s and all twelve emitters fixed.
Change only the water and reflection materials.

| View | Pose |
| --- | --- |
| FW-03 | Link 21 at 1,090 m, lateral offset −2 m, height 4 m, yaw −86°, tilt −12°, vertical field of view 58°. |
| Return carriageway | Same station in reverse, yaw +94°. The other deck hides the reflections from the low eye. |
| Other bank | Reflect the FW-03 eye and heading across the carrier’s centreline. Check for red in place of green. |
| CT-24 | Eye (7,123, 54, −2,377) m, looking at (7,069, 10, −2,472) m, vertical field of view 44°. |

The isolated lamp pass used the same short waves on both sides. All
four hidden amber sources and the hidden sidelight returned zero light.
The near row, near sidelight and both mast returns matched their
unmasked values on either bank.

## Rendering cost

The sky still takes one draw. A single triangle replaces the 676 triangles
of the dome. The bay keeps its 32 × 32 grid and the existing streams of
glows and streaks. One extra filtered sample per water fragment supplies
the crossed swell. The sky uses seven filtered samples above the horizon
and one more inside the moon. There are no new textures, render targets,
scene passes or external assets.
