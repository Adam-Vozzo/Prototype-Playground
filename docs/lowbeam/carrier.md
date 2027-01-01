# Lantern Strait gas carrier

From the high span of E3, look left for four pale covers and the low line of amber lamps. The wings of the bridge project beyond the accommodation decks. From the stern quarter the gap under each wing, the launch on its falls and the sloping glass should still read separately.

## Construction

The [inspection notes](model-review.md) set the hull dimensions and camera targets. [Kawasaki’s carrier cutaway](https://answers.khi.co.jp/en/mobility/20171031e-01/) informed the connection between the top of each tank and the pipe tower. The geometry, lighting and painted surfaces are original.

The [anchorage](../../src/prototypes/lowbeam/freeway/city/anchorage.ts) fixes the centre at (7074, −2469) in the XZ plane. The harbour kit rotates by −0.16 radians about Y and rises 6 m to the freeway datum. The [carrier](../../src/prototypes/lowbeam/freeway/city/carrier.ts) points along local +X. Starboard is +Z. Sea level is −8 m in the game.

* The 217 m hull reaches 2 m beneath the water. At midships the deck sits 11.5 m above the sea and spans 36 m. The flared bow carries two windlasses. The starboard anchor cable descends through the water while the other anchor stays in its hawse.
* Each Moss tank has a 30 m weather cover. The skirt meets a spherical crown at 6.5 m above deck. With the centres 35 m apart, each support frame has a 5 m bay. The 3 m strip on either side of a skirt takes the deck mains, a walking lane and lamp brackets.
* The pipe walk stands 23.8 m above deck. Its underside clears the nominal spherical crown by 1.81 m. A flanged trunk and two connections rise through this gap. The hose cranes are secured inboard at anchor. Each fall runs over the end sheave to a lug on deck.
* Seven 3.4 m deck intervals bring the watch station level with the walk. Its windows rake outward under a visor. Pads between the doors and windows take the wing braces. The radar mast bears on the roof. The starboard companionway alternates between two tracks outside the galleries. The last flight comes through a railed opening in the wing.
* The [paint shader](../../src/prototypes/lowbeam/freeway/city/carrier-paint.ts) reconstructs each cover normal from its centre. Seams, the shadow of the walk and the sodium spill follow the plating. The reflection changes with the eye. The hull uses the city's shared grain for runs below the rail and salt at the waterline.

## Light and movement

The ship uses one opaque harbour batch. The two sets of four deck lamps, both mast lights and the two sidelights feed the city reflection list. The orange launches hang from paired davits. Lamps under the crossbeams have a local glow only. The water layer owns the reflected streaks.

At the opposite terminal, the [yard cranes](../../src/prototypes/lowbeam/freeway/city/depot.ts) separate their trolleys, cables, spreaders and loads from the fixed gantries. The [port layer](../../src/prototypes/lowbeam/freeway/city/port.ts) updates one small moving batch for all three. The outer cranes lift 5.8 m above their waiting positions before crossing the stacks. In the clear centre bay the load travels 22.21 m vertically, settling on 0.32 m stools at each end of the 42 m traverse.

Each crane follows the simulation clock. Pausing holds the pose, seeking restores it and reducing motion to zero holds the starting position. Each visit owns its moving vertices and ship material. Both the city and the ship borrow the freeway’s pavement texture.

## Repeatable views

The [asset library](asset-library.md) uses world coordinates for the CT views. Driver views use metres on the named carriageway. For matched comparisons use High at 1440 × 810, exposure 0.85, wetness 0.79 and full motion. The close views use 0 s unless a time is given.

| View | Eye or road position | Target or turn | Vertical field |
| --- | --- | --- | --- |
| CT-23 | (7163, 54, −2282) | (7079, 14, −2468) | 43° |
| CT-24 | (7123, 54, −2377) | (7069, 10, −2472) | 44° |
| CT-62 | (6965, 29, −2429) | (6991, 21, −2481) | 44° |
| Under the wing | (6997.31, 24.5, −2452.00) | (6995.24, 28.5, −2470.57) | 40° |
| Launch | (6971.68, 12.5, −2450.06) | (6986.20, 11.5, −2471.01) | 41° |
| Waterline | (7210.90, −4.5, −2413.48) | (7149.70, 1.5, −2454.76) | 33° |
| Stern quarter | (6790.08, 10.5, −2373.01) | (7063.14, 11.5, −2470.75) | 27° |
| Port quarter | (7188.76, 35.5, −2627.74) | (7078.94, 12.5, −2468.20) | 44° |
| Approach | Link 21 at 650 m, 2.4 m left, 6.69 s | Chase at 54 m/s | 55.06° |
| FW-03 | Link 21 at 1090 m, 2 m left, 4 m high, 6 s | Yaw −86°, tilt −12° | 58° |
| Looking back | Link 21 at 1540 m, 2.4 m left, 6 s | Reverse chase at 54 m/s | 55.06° |
| Yard hoist | (6843, 36, −1674) | (6793, 18, −1672) at 0, 24, 66 and 108 s | 43° |
| Transfer pads | (6803, 9, −1639) | (6789, −0.4, −1651) at 24 s | 43° |
