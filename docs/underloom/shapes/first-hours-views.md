# First hours · the views that break the spell

## Where one change would help most

1. **Keep the rest of the hillside** (1, 3, 4). The [hill test](../../../src/prototypes/underloom/world/vistas/regions.ts#L191) hides a whole triangle when it clips the inside of an open room. Rays through all three holes hit hidden hill faces first. At West Fray the next surface in the far view is a window more than 200 m away. Keep the outside portion right down to the cut, then check both sides of the 200 post.
2. **Keep the roof attached to the gable** (2, 5). [Pitched roofs](../../../src/prototypes/underloom/world/vistas/regions.ts#L524) overhang the room by 80 cm. The [second cut](../../../src/prototypes/underloom/world/vistas/regions.ts#L220) can hide a much larger piece where the eaves cross into a neighbour. Fit the eaves to that boundary and bed the gable into the wall. The Mooring (6) is a different case where an outside face stays up alone.
3. **Show the turn from the doorway** (11–13). In each room the light or the climb is there, just out of sight on entry. Give the player a glimpse of it from the threshold.

[![The ten worst views in rank order](first-hours/ten.jpg)](first-hours/ten.jpg)

Surveyed at `e4bcd5a7557d` across 52 rooms (17 Thrums, 5 Selvage, 15 Drifts, 15 Creel), excluding `thrums.tollroad`. I sampled the hero’s walks, reset at doors and revisited edges looking across, back and down. The ranking favours breaks you see on the way through. I left the White-Out off the list because its flags still give the eye a way forward.

Each picture opens at full size. Positions are the hero’s feet in room metres `x, y, z`. Angles are yaw in degrees (0 south, 90 east) and pitch in radians (positive down), at 60° field of view. The door in parentheses is the starting side of the walk.

## 01 · The West Fray — Daylight under the bank

On the pink patch beside the lantern, halfway along the way from the Ropewalk to Mothwood, turn north across the torn edge.

`thrums.westfray` (th-9) · `-6, -0.04, 1.2` · `180°, 0.13`

[![Daylight under the bank](first-hours/01-west-fray.jpg)](first-hours/01-west-fray.jpg)

The entire bank hangs above a horizontal slit, with a loose shelf in the gap and a black needle pointing down into it. The [open-room test](../../../src/prototypes/underloom/world/vistas/regions.ts#L191) hides whole hill triangles here, including the turf at world `−45.2, −64.5, 6.3` that would close the slit. Let the bank hang in one heavy fold and save the drop for the torn cloth underfoot.

## 02 · Selvage — The split gable

Halfway up the open stairs from the square to the Berth, turn southwest over the handrail towards the stove chimney.

`selvage.town` (th-gate) · `15.82, 8.09, 34.06` · `-39°, 0.04`

[![The split gable](first-hours/02-selvage.jpg)](first-hours/02-selvage.jpg)

The sky cuts clear through the big gable, leaving a tapering blade of roof above a second, ruler-straight crack. The [roof builder](../../../src/prototypes/underloom/world/vistas/regions.ts#L530) starts the gable 5 cm above the wall and assigns the eaves to no room, so the [town cut](../../../src/prototypes/underloom/world/vistas/regions.ts#L220) also takes a wedge out of the slope. The chimney should sit snug against one steep, continuous roof that shelters the smaller house.

## 03 · The Fringe — White teeth along the hill

Climb the braid out of the Jaw Run until the side braid meets it by the 200 mark, then look west and down past the rope.

`thrums.fringe` (th-13) · `15.89, 6.86, -10.92` · `-99°, 0.48`

[![White teeth along the hill](first-hours/03-fringe-bank.jpg)](first-hours/03-fringe-bank.jpg)

A brilliant sawtooth of daylight runs between two pieces of what should be the same hillside. The [hill mask](../../../src/prototypes/underloom/world/vistas/regions.ts#L193) removes turf beside the post at world `51.5, −56.8, 11.3`, well beyond the part of the triangle that intrudes on the path. Have the loose fibres bank up against the gauge so the eye follows the rising braid.

## 04 · The Fringe — A hole above the latch

From the same braid junction, turn north and look back down at the Jaw Run latch.

`thrums.fringe` (th-13) · `15.89, 6.86, -10.92` · `172°, 0.24`

[![A hole above the latch](first-hours/04-fringe-latch.jpg)](first-hours/04-fringe-latch.jpg)

A square chunk of the hill is missing directly over the door, exposing a flat green wall and a bright white hole above it. Where the [hill grows back over its neighbours](../../../src/prototypes/underloom/world/vistas/mound.ts#L71), the [same cut](../../../src/prototypes/underloom/world/vistas/regions.ts#L194) takes off the covering at world `73.4, −48.8, 10` and leaves the Jaw Run’s outer face in view. Let the bank roll over the lintel like a low burrow mouth, with the red tie leading inside.

## 05 · First Field — The White Den above the walk

On the high north gallery, stop before the gap on the way to Teasel Thicket and look east past the doorway.

`drifts.field` (dr-1) · `15.86, 26, -40.97` · `84°, 0.21`

[![The White Den above the walk](first-hours/05-white-den.jpg)](first-hours/05-white-den.jpg)

The bright house beside the ruins has a square bite out of its roof and a whole storey that seems to float above a separate white sheet. The [Drifts roof](../../../src/prototypes/underloom/world/vistas/regions.ts#L584) is split by the [room cut](../../../src/prototypes/underloom/world/vistas/regions.ts#L220) at Teasel Thicket, while the White Den’s brick face stops above the lower roof. Give the mill one deep snow cap and take its piers down into the drift so the little doorway stays the destination.

## 06 · The Mooring — The flying wall

Leave the top brass button and follow the hanging walk almost to the Harness, looking south along the last boards.

`selvage.mooring` (se-mooring) · `11.98, 88.08, 14.65` · `20°, 0.1`

[![The flying wall](first-hours/06-mooring.jpg)](first-hours/06-mooring.jpg)

Two wide wings of plaster stick out into open air either side of the door, with sky under their square ends. The [outside panels](../../../src/prototypes/underloom/world/vistas/regions.ts#L780) keep the Mooring Head’s low [north wall](../../../src/prototypes/underloom/world/regions/harness/front.ts#L35) visible from outside, while the [approach](../../../src/prototypes/underloom/world/regions/selvage/mooring.ts#L180) carries only the walk. The bridge should land against the deep wooden underside of a gallery that visibly bears the parapet.

## 07 · The Drowned Landing — Braces in the mist

From the first high tread above the bed, look north along the broken flight towards the latch.

`thrums.landing` (th-17) · `16.84, 14, 3.15` · `-159°, -0.04`

[![Braces in the mist](first-hours/07-landing.jpg)](first-hours/07-landing.jpg)

The brackets under the next jumps end in flat turquoise air, as though the steps had come loose from a painted backdrop. The [north and east panels](../../../src/prototypes/underloom/world/regions/thrums/landing.ts#L46) stand in for distant mist, but the [climb](../../../src/prototypes/underloom/world/regions/thrums/landing.ts#L218) puts the player and every brace right against them. Let dark wet piers catch the feet of the braces, with the green light still coming through between them.

## 08 · The Thread Bridge — The end of the red thread

On the red thread just east of midspan, look east down its length at the door to the Perch.

`creel.threadbridge` (cr-9) · `3.4, 13.47, 0` · `90°, 0.16`

[![The end of the red thread](first-hours/08-bridge.jpg)](first-hours/08-bridge.jpg)

Nine coloured lines converge on a towering blank plank face that dwarfs the little landing and swallows its door. The [bridge walls](../../../src/prototypes/underloom/world/regions/creel/west.ts#L68) give the north side posts and crosspieces but leave the 36 m east face almost entirely in one coat. The threads should look drawn tight against a great anchorage framing the small door.

## 09 · The Undercroft — The door at the end of the ropes

At the east end of the sagging rope walk, look east across the rollers towards the wool door.

`selvage.undercroft` (cr-waiter) · `9.35, -0.04, -1.05` · `90°, 0.21`

[![The door at the end of the ropes](first-hours/09-undercroft.jpg)](first-hours/09-undercroft.jpg)

A door stands alone against the sky at the end of a plank, with nothing on either side to suggest where it goes. The [east walk](../../../src/prototypes/underloom/world/regions/selvage/undercroft.ts#L288) ends in a [freestanding frame](../../../src/prototypes/underloom/world/regions/selvage/undercroft.ts#L312) and the [other end](../../../src/prototypes/underloom/world/plan/places.ts#L364) is a long way away, so there is no adjoining wall to meet it. Let it be the mouth of a little wool hoist slung under the town, as legible from here as the shed at the west hatch.

## 10 · First Field — A staircase on the skyline

Coming down from Lint Gate, turn southwest beside the red flag and look across the slope at the wall.

`drifts.field` (dr-1) · `-24.32, 17.63, 1.27` · `-33°, 0.08`

[![A staircase on the skyline](first-hours/10-field.jpg)](first-hours/10-field.jpg)

A long procession of square steps climbs the skyline in lockstep with the snow, making the whole hill look terraced. The [perimeter ruins](../../../src/prototypes/underloom/world/regions/drifts/arrival.ts#L249) follow the slope, but [each vertical strip](../../../src/prototypes/underloom/world/regions/drifts/mill.ts#L495) gets a single flat top. Leave a few tall broken piers standing clear and let snow spill over low breaches between them.

## 11 · The Dowager’s Perch — The first look at the arena

Step through the door from the Thread Bridge and look straight east along the mat.

`creel.dowager` (cr-10) · `-20.1, 0, -11.7` · `90°, 0.21`

[![The first look at the arena](first-hours/11-perch.jpg)](first-hours/11-perch.jpg)

The first sight of the Dowager’s room is a brown service aisle with the side of a rack across the view and no hint of the height of the fight. The [raised octagon](../../../src/prototypes/underloom/world/regions/creel/west.ts#L231) puts its 2.4 m apron in the doorway’s sightline, with the near stair off to the right and the perch high across the room. Catch the light on the stair and carry it up the chandelier’s red line towards her rail.

## 12 · Wray’s Fold — A dark wall at the door

Enter the loft from First Field and look straight north over the rail.

`drifts.fold` (dr-2) · `-6.77, 6, 10.11` · `180°, 0.21`

[![A dark wall at the door](first-hours/12-fold.jpg)](first-hours/12-fold.jpg)

The brickwork, rail and joists merge in deep brown, with only a sliver of the warm room visible below. The [loft](../../../src/prototypes/underloom/world/regions/drifts/west.ts#L81) faces across the cellar while the stove sits downstairs and the stair starts at the opposite end of the gallery from the entrance. A stroke of stove light on the teasel and the stairhead would lead down into Wray’s warmth.

## 13 · The Wind Gap — The climb behind you

Enter from the High Racks and face south along the mat.

`creel.windgap` (cr-7) · `-1.7, 0, -12.1` · `0°, 0.21`

[![The climb behind you](first-hours/13-wind-gap.jpg)](first-hours/13-wind-gap.jpg)

The mat ends at a post in an expanse of brown shelving, with almost nothing to tell you that this is a climb. The [drawer stair](../../../src/prototypes/underloom/world/regions/creel/high.ts#L320) wraps around the north and west walls, behind and to the right of the first look through the door. Let the wind lift a bright rag from the first open drawer into sight.
