# Lowbeam NV-97 freeway navigator

From Quay Line I can choose a meet, spot the first fork on the way there and return to the same piece of road with a route to follow.

## The head unit

The NV-97 is a dashboard navigator with a recessed colour LCD, a map disc slot and an illuminated bank of keys. An amber window above the glass reads **North Quay out** or **Southbound**. It identifies the carriageway even with Places covering the whole LCD. The map always faces north. The yellow dart turns with the car.

Turn the ribbed collar, scroll over it or drag up from the cap to browse the directory. Press the cap or the green readout to set GPS. When Places is open on a small screen, the first press returns to the preview so the driver can check the route before committing.

The lamps above Car, Route and Fit show which camera view is selected. Moving or zooming the chart manually releases that view. The blue pump key also shows when the nearest station is selected. The buttons move and light up when operated, including by keyboard and gamepad. On a narrow dashboard, two shorter rows of keys sit beside the wheel.

## Reading the map

**146 km × 2** covers 54 pairs of roads, with 145,967 m on the original side and 145,936 m on the return. The links-driven count covers all 108 directed links. The directory lists the 34 destinations reachable on this drive. Each has a counterpart with its own approach, stamp and sprint time on the other carriageway.

Mint brackets mark the preview destination. The mint line follows traffic through the recommended lane at a fork and into the bay at a stop. The display names the first road to aim for, the side of the fork and the distance to it. Comparing destinations leaves the active GPS untouched. Setting GPS closes the chart. The driver still makes every turn.

At overview scale a single line represents each pair of carriageways. The arrows and driven-road colours follow the current side. A fine leader connects a displaced pin to the stop. In tight groups the lower-priority sites become dots. Zoom in or use Places to select them.

Zoom in until the two centrelines are at least six screen pixels apart to read both decks. The opposing arrows are staggered. A blue-green apron marks a pull-in on the current side. Amber rails show the long walls of an enclosed garage or meet, open at both ends. The pin points to the parking position. Gaps in the route under another road indicate a flyover. Stay on the same road there.

The chart uses the freeway survey in metres and the city's own harbour banks. Roof blocks inside those outlines are schematic. The uploaded navigation reference guided the road contrast and hierarchy. The roads, signs, letter placement and small harbour prints use Lowbeam's own geography and artwork.

## Integration

- Open from a paused drive with `openMap(host, nav, { x, yaw, units, touch, pad }, close)`. Supply the lateral offset in metres to the right and driver yaw in radians to the left.
- Continue calling `tick(dt)` with elapsed seconds for controller input and drawing. The map owns no frame loop. Call `dispose()` in the close callback and on unmount.
- The callback receives `undefined` to dismiss, `null` to clear GPS, or the chosen `Place`. The chart reads the navigation snapshot and never moves the vehicle.
- If there is an active GPS route it opens selected. Otherwise the first meet is suggested. Each distance comes from the directed itinerary. A destination just passed can require a long trip around the network. The first and last spans are clipped separately even if they share a link ID.
- Pass all links and the current `Journey.places` directory. The 68 permanent place IDs index stamps and times across both sides. The position of a row in the distance-sorted list has no save meaning.
- The survey follows each link’s exits to determine which roads belong in the overview. At street scale it paints a lower road, its arrows and GPS before the upper deck. This keeps the return ramps legible at shallow crossings. The 96 surveyed intersections at different heights include the four deck crossings at each of 15 main flyovers and 36 more at the junctions.
- Each visible road gets a cached outline from `Link.half` and `vergeWidth`. The approach uses the workshop and parking positions from the driving model. Lateral movement in the drawing leaves the itinerary’s distances and fork instructions unchanged.

## Controls

| Task | Keyboard | Standard gamepad | Pointer or touch |
| --- | --- | --- | --- |
| Preview another place | Up / Down | D-pad up / down | Turn the dial or choose a pin or row. On compact screens, Places and the arrows beside the preview are also available. |
| Filter the directory by kind | Left / Right | D-pad left / right or LB / RB | Arrows on the directory heading |
| Preview the nearest reachable gas station | G | Menu / Start, button 9 | Blue Fuel key |
| Set GPS and return to the car | Enter | A | Press the dial or its lit readout |
| Clear an active GPS | X | X | Clear GPS |
| Close the directory or go back | Escape | B | Close or Back |
| Dismiss the map | M | View / Select, button 8 | Back from the route preview |
| Move the view | WASD | Left stick | Drag |
| Zoom | Minus / Plus | LT / RT | Scroll over the map, pinch, or press the zoom rocker |
| Find the car | F | Y | Car |
| Frame the route | R | Right stick press | Route |
| See the network | Home / 0 | Left stick press | Fit |

The map repaints after input, a change in size or a new selection. It has no idle animation. The game’s zero-motion option and the system’s reduced-motion preference both remove camera travel and switch transitions. Buttons held when the map opens must be released before they can trigger it again.

## Finding fuel

Each carriageway has 13 Night Owl stations. The Fuel key compares directed driving distances to the pumps on this side, clears the directory filter and frames the shortest route. A pump just behind the car may be a whole loop away. Confirm to change GPS, or dismiss to keep the current destination. From All destinations, go one category left to compare Gas stations. The shortcut is omitted if there are no reachable pumps.

## On arrival

A mint check on a pin or list entry comes from that destination’s saved stamp. Roadside stops require parking. Sprints and toll gates register a forward crossing, so a sprint can be stamped without a clean time.

| Place | What happens |
| --- | --- |
| Garage or meet | Drive into the opening on the left. Stop inside the building to enter the garage or join the meet. |
| Vista | Park on the left to take a photo. |
| Sprint | The marker starts a flying kilometre. The LCD shows the saved clean best in seconds when one exists. A first clean run or a new best pays ¥250. A clean repeat pays ¥110. |
| Toll gate | Pass without contact for ¥60. |
| Rest stop | Park on the left to cool the engine and recharge boost. |
| Gas station | Drive onto the left apron. Stop at pump 02 for free fuel and repairs. |

## Verification and handover

Each direction has 18 splits, 18 merges, 10 bridges and 8 tunnels. From the start of Quay Line the same request gives different directions on each side.

| Carriageway | Overlook 07 | First exit | Nearest Night Owl |
| --- | --- | --- | --- |
| North Quay out | 15.3 km | Right onto E3 Glass Mile in 620 m | Market Slip, 3.7 km |
| Southbound | 1.8 km | Left onto Q1 Quay Line in 621 m | Quay Return, 1.9 km |

The private file fixture loads the production layout, Journey, chart, styles and fonts. From three positions on each of the 108 links, it checked the following.

- All 11,016 previews matched an independent shortest-path calculation. The test checked link order, first fork, start and end coordinates and continuity through the joins. In 86 cases the first and last spans shared a link.
- The other 11,016 candidate destinations were unreachable. The nearest station matched the independent calculation at all 324 starting positions.
- All 48 parking approaches ended on the correct side inside the extra pavement. The four indoor approaches aligned with their entrances before the front wall.
- For each of the 96 crossings, the test drew GPS on the lower road, then on the upper road at three street scales. All 576 canvas samples showed the expected order. Opposing arrowheads on Quay Line faced opposite ways with either carriageway selected.

The directory test inspected all 68 entries, including the stamps and best times on the return. It cycled through every filter, compared fuel choices from just past every pump and selected each station again from eight metres before the stop. It checked the prior GPS before confirmation and exercised an empty directory, an unreachable station and a legacy 21-place directory.

A Chromium touch test opened Places, filtered for Gas stations, selected East Island and confirmed the correct ID on each side. It also checked Nearest Fuel and two-stage confirmation at 320 × 568, 390 × 844, 568 × 320 and 844 × 390.

## Head unit review

Portrait tablets put the chart across the LCD, with the list and preview below. On short landscape phones the list fills the glass and the keys stay available. The tuning panel in the studio needs clear space in the top corner.

The dial accepts one touch release directly and suppresses the emulated mouse click. This keeps a quick tap after a turn responsive, even if Chromium skips the second click. Releasing a drag never confirms the selection.

The file test exercised dial rotation, a drag across the cap, a quick tap after a turn, mouse wheel input, two-finger zoom and the view lamps. Keyboard focus wrapped and returned on dismissal. The two motion preferences, rotation with Places open, held View on entry, miles and feet, and disposal passed. Standard gamepad input was simulated.

A human playtest should compare the first exit to Overlook 07 on both carriageways in rain. On a phone, try turning the dial one-handed and compare the high crossing over Quay Line before and after zooming in. Check whether the chart makes the left entrance to the meet and the stop at Night Owl pump 02 easy to find from the driver’s seat.
