# Lowbeam · City façades at 2 AM

Start on Quay Line with the chase camera. The driver should see the road through the opening between the two office towers. Check the light on the nearest buildings from the side, then turn back to see the far sides of the signs and roof equipment.

## Sightlines

| View | Check |
| --- | --- |
| Link 0, 136 m | At 1.13 m above the road in the right lane, look −56° with 3° of upward tilt and a 46° field of view. The Hamakaze brackets and the ends of the horizontal sills catch amber light. Bay 06 screens the sign from the left lane. |
| Link 0, 535 m | At 1.13 m above the road, look −71° with a 46° field of view. Look through the fence for individual homes behind the balcony rails. Return to chase and check the fork. |
| CT-53 first view and CT-49 second view | A pool runs down each shutter onto its raised lip. There is a dark strip below the roller housing and shadow at the tracks and buffers. The lamps leave gaps between bays. |
| CT-01 third view, CT-51 and CT-45 | Follow the paint towards the V piers. The displaced streets end at the preceding junction. The lobby threshold opens onto the paved forecourt. |
| CT-11, CT-52 and CT-14 | Pass the balcony dividers and the blade edge. The side walls should hide furniture in the deeper part of a room before hiding the objects near the window. |
| Link 25, 1,460–1,630 m and CT-72 second view | Look down over the roof parapets. Check the stepped landings and the return ducts between the fan units and the screened core. |
| CT-04 and CT-06 | The Glass Mile bridge has three glazed floors. Its two horizontal beams meet the floor slabs. Look up between the Promenade deck struts to check the underside. |

The [city catalogue](../../tools/three-nights/lowbeam/asset-library/city.json) holds the inspection cameras. The [building studies](freeway-city.md#building-studies) cover the office piers, Yōkōdai balconies, Takeshiba terraces and Kawagoe loading doors. The close lighting study used the [harbour shutter treatment](../../src/prototypes/lowbeam/harbour/quays/paint.ts) as a reference.

For a matched comparison use High at 1,152 × 648, exposure 0.85, bloom 0.71 and wetness 0.79. Freeze the Quay Line clock at 6.69 seconds with the eye 2.4 m right of centre at 136 m and 2.4 m left of centre at 535 m. The loading views use 2.3 seconds. CT-53 is the close inspection. From farther back, look from (−2204, 0, −1241) towards (−2221, −1, −1240) at 39° to check the row beside the viaduct.

## How the light stays in place

The [frontage generator](../../src/prototypes/lowbeam/freeway/city/fronts.ts) groups desks into tenancies, keeps a service bay open on hotel floors and varies curtains by dwelling. A full floor uses less light per window than a late worker's desk. The freeway owns its room atlas. Port cladding, containers and the six horizontal signs keep their original pixels. Eight vertical signs share the remaining strip with the numbered dock plates and the two North Quay lobby plaques.

The [city shader](../../src/prototypes/lowbeam/freeway/city/finish.ts) traces a ray from the eye into a single bay. A near plane holds furniture and lamps. A second plane holds the back wall, shelves and doors. Only a lit opening can sample these planes. They fade between 62 and 135 m, leaving the same rooms lit in the distance. The two planes use a 512 × 256 single-channel texture, 128 KiB before mipmaps. Each visit owns its texture handle.

The two Quay Line cases supply their actual centres and heights to the [building stream](../../src/prototypes/lowbeam/freeway/city/blocks.ts). Their spill falls off across the receiving faces. The loading platform carries a signed door spacing so the light stays under the correct tube on either side of a rotated shed. Hotel and dispatch canopies use their own offsets along the pavement. All of these surfaces use the existing opaque draw.

The [tower forecourts](../../src/prototypes/lowbeam/freeway/city/roofs.ts) stay within the surveyed six-metre setback. The west footway narrows to 2.6 m to clear the street at X = −130 m. Low residential blocks with enough roof depth get fan lids and a return duct on the existing condenser bank. The widest terraces have a sheltered door, ventilators and benches with an open route between them.
