# Lowbeam · Cape Zinc and the tidal channel

The first view is the drive north on Beacon Hill. The lantern should rise above the trees and the two red bands should still identify the tower when its beam turns away. On the paired road through Cape Zinc, look across the parapet, then turn back from the water. CT-37 looks along the viaduct. CT-39 puts the camera low enough to see how the rock meets the channel lights.

## Shore section

The [model review](model-review.md) points to jointed basalt at Hokojima and the shallow tidal margins at Yatsu. The northern heads keep the long wooded ridges. Below the trees the rock breaks into larger joints, shorter fallen blocks and a wet apron. On the flats, reed beds break around creeks in the mud.

* The [island survey](../../src/prototypes/lowbeam/freeway/city/shore.ts) still defines the channels, with sea level at −8 m and the quays 3.5 m above it. The two headlands and six marshes share the [terrain generator](../../src/prototypes/lowbeam/freeway/city/coast.ts). It halves the 22 m grid spacing at the banks and the station and cuts the triangles along shore contours. Neighbouring triangles share their cut vertices and the outside edges continue below the tide.
* The [groves](../../src/prototypes/lowbeam/freeway/city/groves.ts) take root on the finished triangles. The crowns and silver grass come from the existing Nami Pass atlas. Near the mud, a second fan uses the strip that would carry a tree trunk. Wind moves the tips and leaves each root in place.
* A red or green channel light stands on a 3.18 × 2.98 m deck. Four piles carry it through the water. The ladder faces the channel and comes up through a gap in the rail. Keep the supports, deck, mast and light together when the close hardware drops out.

## Beacon Hill

The [station](../../src/prototypes/lowbeam/freeway/city/beacons.ts) sits on a rounded bench centred at (1835, −3220). Steps lead through the rail to the keeper’s room and up to the tower. Look under the gallery for the supporting corbels, then through the mullions for the annular lens. The revolving beam and the lamp share a centre at y = 81 m. The turbine foundations use the same rail detail with a landing at the head of the service ladder.

## Across the water

The [distant city](../../src/prototypes/lowbeam/freeway/city/horizon.ts) uses the same eight values per plot and the same room atlas as the nearer city. Low profiles follow the edge of each offshore town. Short overlapping strips pick up the waterfront below occupied city blocks. Projected lots extend down to the tide, with the room grid starting at quay level. The projected layer fades in from 858 to 1,150 m and out from 3,240 to 4,410 m. Short-range mirrors skip that layer.

## Inspection

Use the Aster seat at 4,875 m on link 70, with a 65° lens. For a reverse view along the channel, look from (1371, 15, −5234) towards (1151, 16, −5314) at 44°. Use the same exposure of 0.85 at eight seconds. The red and green lights should sit between the rock shelf and the distant town. Check CT-23, CT-38 and CT-46 for the low shoreline below the roofs.

The private muted fixture checked 4,170 cross-sections at 12 m intervals. All had exposed ground within 2 m of the water. Median widths were 14 m on the heads and 43 m in the marshes. All 68,683 plant roots met the ground. All 224 markers stood on four piles, at least 16.51 m from the nearest exposed shore or rock measured from the marker centre. Removing any one pile made the support check fail.

One diagnostic treated a separate patch of the eastern marsh at (7096, 2597) as an unsupported rock. The patch reaches 0.88 m below the water. Only the northern heads generate separate rock blocks.

The metre-by-metre survey of 108 directed links and all 48 forecourts found no encroachments. The tightest margin beyond a stop was 1.66 m at Bay 06. No instance buffers grew across 5,250 views. The city layer took 7–12 draws over 25 views at 1280 × 720 on High. On an RTX 4090 with D3D11, 100 GPU samples gave a median of 0.324 ms and a 95th percentile of 0.731 ms. These timings include the concurrent city changes and cover the city layer alone.
