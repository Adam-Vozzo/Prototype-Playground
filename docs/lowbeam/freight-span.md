# HB-16 · Freight Basin and North Quay

In the left lane at 4,630 m, the amber curve board should sit in front of a road that continues into the port. The original lit parapet stopped against the flats on the right. From beside the bus shelter the first crossing had the same fault over open water.

## Section study

Use the [Yokohama Bay Bridge study](freeway-bridges.md#section-study) for the depth below the running surface and the change of section at the water. Keep the crossing's own cast piers, steel beams, concrete rails and amber lamps. These are fixed service roads for port traffic, out of reach of the driver's 1.8 m coupe. The closest sightline is up through the seven beams between the noise walls.

~~~
Plan, looking down                              Profile from either bank
                North Quay
 west shore   ferry      shelter  loop    east       light          last bearing
    |           ▱           ▭     ↑                  ┌─                    ↓
    ├───────o───────o──────o──────┼───────┤        ──┴─────────╲           ╷
    |                       B ↖   A                ══╤═══════╤══╲═════════╪╲____
                                                     Y       Y    ╲   Y   ███╲__
               Freight Basin                       ~~╨~~~~~~~╨~~~~~~~╨~~~████████
 flats     |      |     terminal
           |      |                              Across a pier, looking back
   ←───────┼──────┼────── C    4,630 m              ▏←     13.1 m     →▕
           |      |     tanks                        ╘══════════════════╛
  water    |      |                                   ╲_______________╱
 ──────────┴──────┴──────────   far bank                 ▬         ▬
                                                        ═════╤═╤═════
 A sees beams and two clear shoulders.                      ╲│ │╱
 B sees the road descend past the shelter.                   │ │
 C sees the rail drop against the flats.                   ▄▄┴─┴▄▄
~~~

Keep the road open between the first two shafts at ±11.38 m. The lower flanges are 10.04 m above the driving surface. Beyond the lit section, carry a folded box girder on paired bearings down to a solid abutment. Return both retaining walls into the yard at −10.5 m. The water is at −14 m. The ferry, parking island, reefer yard and their lights constrain the two different alignments.

## Placement

At **4,813 m**, following the motorway's curved coordinates across the whole channel would pinch the road to a point before it reached shore. Its northern pier also stood in a block of flats. The [crossing builder](../../src/prototypes/lowbeam/structures.ts) now lays the crossing north–south along the open strip at world X 1,359.74 m. The cold store and pipe bridge stay east of it.

At **93 m**, the original crossing passes through a kerbed opening in the parking island. The lit centre stays in place. The two extensions start at the actual end sections, then follow the gaps between the waterside lamps and the back streets. On each crossing, the arm over water has concrete pile caps that break the surface.

The approaches use the existing two viaduct batches, metal and concrete finishes, and lamp stock. Only the positions in those static meshes change alignment. The original road coordinates still drive the lighting and overhead cover. The game adds no update pass, material, asset fetch or draw batch.

## Matched driving check

Revisit the far left lane in Chase at 1,280 × 720 with the same car, clock, exposure, weather, speed and traffic in each pair. These are stations on the original 6,912 m harbour loop.

| View | What to check |
| --- | --- |
| [4,525 m](../../lowbeam.local/places/quays/after/4525.jpg) through [4,630 m](../../lowbeam.local/places/quays/after/4630.jpg) | Follow the right edge beyond the last amber lamp. The curve warning, lane opening, cold store and two tanks should remain legible. |
| [Cold store](../../lowbeam.local/places/quays/detail2/depot.jpg) | The opposite end was hanging above the water to the left of the trucks. At 4,630 m, approximate the archived frame with eye (1,548, 2, 308), target (1,445, −4, 341.6), vertical FOV 50° at 1,120 × 630. Follow the descending girder past the two outer lamps. |
| [6,815 m](../../lowbeam.local/places/quays/after/6815.jpg) through [6,860 m](../../lowbeam.local/places/quays/after/6860.jpg) | Keep the ferry, shelter and the gap under the crossing. Follow the eastern parapet into the city. |
| [Shelter side](../../lowbeam.local/places/quays/detail2/stop.jpg) | At 58 m, use world eye (−26, −4.3, −11), target (−56, −7.2, −65), vertical FOV 49° and 1,120 × 630. This is an estimate from the archived frame. The west end should continue past the old cutoff. Turn toward (−83, −4, −65) at 55° to see the bank. |
| [Below the crossing](../../lowbeam.local/asset-library/renders/HB-16-1.jpg) | Hold the catalogue's 57 m camera at 41°. Check the beam seats, light clearance and both shoulders. |

For a second look across the south arm at Freight Basin, use station 4,630 m with world eye (1,505, 7, 309), target (1,359, 1, 467) and vertical FOV 53°. Follow the change from open bays to a solid wall on land.
