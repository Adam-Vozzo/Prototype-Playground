# The driving sat-nav

The small NAVI receiver keeps the road ahead at the top. The amber dart shows where the bonnet points, even when the car is angled across a lane. The letters beside the compass give that heading and the white tip of the needle points north. The [full navigator](navigation-map.md) keeps north at the top.

**North and South** in Free roam choose which carriageway to join. Each has 54 directed links and its own 34 places. At cruising scale, the 11.4 m between centrelines fits inside one LCD pixel. A single trace follows the reachable side. White marks the current road and mint follows the GPS itinerary. The return trip uses its own survey, junctions and distance along each link.

**Reverse** gives the road behind the car more space. Both carriageways come into view. A white chevron lights at the tail of the dart. The compass, road and left shoulder keep their orientation.

## Finding the entrance

A **P** or a petrol-blue pump sits to the left of its road. A short leader locates the stop and an arrow points into the slip. A selected sign turns mint. When the district and place share a name, the upper line gives the type of stop. This separates the Lantern Strait vista from the Night Owl on the same road. A toll bar or chequer runs across the road, where the driver can pass through at speed.

A selected stop opens a lane diagram over the last 116 m, or 160 m at a Night Owl. Without GPS, slowing in the left lane or pulling off the road brings up the same view. A normal drive past leaves the chart visible. The road code stays in place. One short instruction takes the district's place and a separate line keeps the destination and distance in the driver's units. Pulling in elsewhere preserves an active route.

- **Enter** through the tapered opening. The dart moves across the lanes with the car. The diagram compresses distance ahead and behind so the car and the stopping box fit on the LCD together.
- **Line up** with the box. At Bay 06 and Overlook 07, enter between the posts at either end. Solid walls run down the sides. An amber bar at Bay 06 clears when the shutter is high enough for the car.
- **Stop** inside the box and release the throttle. The visit registers after the car settles. There is no extra parking control.
- **Leave** through the open end of a hall, then merge right. If you pass the entrance, the GPS keeps the actual return distance. Backing toward a nearby bay restores its local guidance.

## Implementation

The receiver reads `nav.places` on the current carriageway. Its chart cache follows the links and the directory, so changing side on the same network also changes the signs. Only the first close reverse view needs the second carriageway survey. The housing and mount remain the [driving HUD's](driving-hud.md) existing equipment.

The diagram uses four LCD units per lateral metre. The receiver and the simulation share the bay centre and stopping tolerances in `freeway/parking-box.ts`. The apron limits, wall positions and shutter clearance in `instruments/approach.ts` mirror `freeway/service-sites.ts` and `freeway/visit.ts`. Check these together when changing road geometry. The instrument reads the live shutter, collision, interior and stopped states. Only the simulation registers a visit. This keeps the freeway layout out of the initial instrument imports.

## Checks

The local canvas fixture in `lowbeam.local/driver-map/` checked forward and reverse bearings on all 108 links, left-side signs and stopping positions at all 48 parking sites, and 3,404 samples of the apron edge against the drivable width. Forward renders of Duel, Time Trial, Relay and Ridge matched the previous receiver pixel for pixel.

Two scripted drives used the actual controls and vehicle simulation with traffic disabled. Both entered Bay 06, registered the visit and returned to the left lane without contact. The South run went 16.5 m beyond the centre before backing in. Eight Fast HUD layouts over existing road stills covered 320 × 560 through 1360 × 768, including touch controls and cabin view. A live drive with traffic and a physical phone or controller remains a separate play check.
