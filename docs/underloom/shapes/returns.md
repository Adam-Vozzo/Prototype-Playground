# The way home

From a far end to the first room where one can ring for the shuttle, or to Selvage itself. Only stops actually running count. The Fringe trip is a side errand after the Provost, the Drifts trip follows the Carder with Wray's pin, and the Moon Room trip is on the first visit, before the shuttle starts. The Last Row is before choosing an ending.

| Region and starting point | Short way | Without it, s | With it, s | Back to |
| --- | --- | ---: | ---: | --- |
| Thrums, Jaw Run | Pull the tassel | 54 | 18 | Fringe |
| Selvage, cellar | Lift the latch behind Oakum’s stove | 124 | 10 | Town |
| Drifts, Blow Room | Stop the Carder to free the Belt door, take the two carriers | 154 | 82 | Town |
| Creel, Run | Goods hoist | 122 | 18 | Town |
| Mothwood, Moon Room | Lower the thread to Lantern Hollow | 146 | 108 | Town |
| Harness, Court | Court to Nave, or out of the Crown Stair window | 92 | 44 | Mooring Head |
| Cards, Last Card | Take the side flap to the High Racks, lower the ladder | 92 | 52 | Counting House |
| Dyeworks, Red Room | Lift the latch to the vats | 40 | 10 | Mixing Floor |
| Treadles, Last Pedal | Turn the wheel above the climb | 92 | 46 | Town |
| Roll, Core | Open the stair door, then the stove | 56 | 34 | Town |
| Crown, Roost | With the feather, climb to the Weathercock and jump | 92 | 75 | Town |
| Reed, Last Row | Open the track from the Shed | 203 | 34 | Berth |

These are planning estimates. Run `node tools/underloom/plan/returns.mjs` to see both routes. Count the seconds for each room left, eight more per carrier between rooms and seventeen for the Weathercock fall with the hat shut. Stop at the threshold of the destination. The slower column takes the best other route, which may end at another stop. For the Court it leaves out both short ways. The window is the faster of the two. The washing basket, the clerk’s ladder and the line in the Crown save climbs inside rooms, invisible at this scale.

Only the Blow Room lacked its way out in the merged game. The bar could be raised only from the Belt after stopping the Carder. Somebody actually doing that had to cross Picker Hall, the Needle Room, the Drums, the Mill, the Walk, the Field and the Fold to get to that side. Letting the bar rise when the wind stops saves about 72 seconds to town and keeps the Belt shut until then. The other eleven rows compare existing routes.

## On the map

Open Loose ends for the whole loom or for one region. The gold marks and the first entries on the slip are the same things. Look at a blocked door or something seen and left behind for what it needs. The advice changes with the contents of the save, including the side of the door for a one-way route. Taking the find, going through the door or reaching the machine clears the mark. Dismissing a notice leaves the mark alone.

A latch uses `shortcut` in `ui/known.ts`. An opening within a room uses the existing `changed` with a point to reach and, if different, the thing to look at. The ordinary camera keeps moving. Any key, a tap or turning the view dismisses the glance. Reduced motion keeps the woven picture and the words.

For an old save, a new stitch and the Belt door both ways, run `node tools/underloom/shot.mjs --room selvage.town --script tools/underloom/checks/open-ways.js --film out/ways --size 1152x648`. The test puts the Carder flag into the save before building the room and repeats the flag by the shutter. It checks the change after the fight, skipping the fight itself.

## The main road again

| Quillon to the Last Row | Last walk | This walk |
| --- | ---: | ---: |
| Planned walking time | 26 min 39 s | 26 min 39 s |
| Sum of the walker’s timed legs | 24 min 03 s | 24 min 09 s |
| Different rooms | 89 | 89 |
| Return visits | 15 | 15 |
| Longest stretch without an encounter, choice, find or moving attraction | 28.75 s | 28.5 s |

Twelve rooms are used more than once. Selvage is used three times and Crank Hall four. All 126 legs returned a result. Nine end at a set piece and skip the action itself. Neither time includes playing through fights, lessons or conversations.

Run `node tools/underloom/life-road.mjs --out out/life/returns.json`, then `node tools/underloom/life-road.mjs --gaps out/life/returns.json --marks tools/underloom/plan/main-road-marks.json`. The longest gap starts 11.75 seconds into Underbeam and ends at the Presser. Crank Hall through Right Treadle and the stairs through the cellar tie for second at 27.75 seconds.

The automatic count sees animals, people, pickups, goal stops and the ride. Alone it misses four interruptions in gaps over 30 seconds. The extra marks are quarter seconds checked against the recorded path. They cover the falling roll and hoist in the Creel, the gust at the third deck on both visits to the Mooring and the basket on the second, the rollers of the Presser, the three shop bells and the soup coming down the chimney. On the new shop fronts the bells ring at samples 63, 67 and 73. The five bits of lint on the Underbeam now count directly as pickups. Check the positions again if a way changes.
