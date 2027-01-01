# Lowbeam NV-97 freeway navigator

From Quay Line I can choose a meet, spot the first fork on the way there and return to the same piece of road with a route to follow.

## The head unit

The NV-97 is a dashboard navigator with a recessed colour LCD, a map disc slot and an illuminated bank of keys. The left wheel browses the directory. Turn its ribbed collar, scroll over it or drag up from the cap. Press the cap or the green readout to set GPS. When Places is open on a small screen, the first press returns to the preview so the driver can check the route before committing.

The lamps above Car, Route and Fit show which camera view is selected. Moving or zooming the chart manually releases that view. The blue pump key also shows when the nearest station is selected. The buttons move and light up when operated, including by keyboard and gamepad. On a narrow dashboard, two shorter rows of keys sit beside the wheel.

## Reading the map

The chart faces north. A yellow dart shows the car and its heading. Mint brackets mark the preview destination and the mint line follows the available carriageways in traffic order. A driver can compare destinations without losing an existing route. The route display names the first road to aim for, side of the fork and distance to it. Setting GPS closes the chart. The driver still makes every turn.

The chart uses the freeway survey in metres and the city's own harbour banks. Roof blocks inside those outlines are schematic. The uploaded navigation reference guided the road contrast and hierarchy. The roads, signs, letter placement and small harbour prints use Lowbeam's own geography and artwork.

## Integration

- Open from a paused drive with `openMap(host, nav, { x, yaw, units, touch, pad }, close)`. Supply the lateral offset in metres to the right and driver yaw in radians to the left.
- Continue calling `tick(dt)` with elapsed seconds for controller input and drawing. The map owns no frame loop. Call `dispose()` in the close callback and on unmount.
- The callback receives `undefined` to dismiss, `null` to clear GPS, or the chosen `Place`. The chart reads the navigation snapshot and never moves the vehicle.
- If there is an active GPS route it opens selected. Otherwise the first meet is suggested. Each distance comes from the directed itinerary. A destination just passed can require a long trip around the network. The first and last spans are clipped separately even if they share a link ID.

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

At overview scale a pin can sit beside its carriageway with a fine line back to the actual milepost. In tight groups the lower-priority sites become dots. Zoom in or use the directory to select them. At close range the two sides of a fork narrow to the single-lane widths from the road survey. A crossing with a gap underneath is a flyover. A gap in the GPS trace there does not require a turn.

The map repaints after input, a change in size or a new selection. It has no idle animation. The game’s zero-motion option and the system’s reduced-motion preference both remove camera travel and switch transitions. Buttons held when the map opens must be released before they can trigger it again.

## Finding fuel

The blue pumps mark 13 Night Owl stations. The Fuel key compares the directed driving routes, clears the current directory filter and frames the route to the closest reachable station. Choosing a station is still a preview. Confirm to change GPS, or dismiss to keep the current destination. From All destinations, go one category left to compare Gas stations. The shortcut is omitted if there are no reachable pumps.

At street scale, the left edge of the road widens according to the same service bay profile used by the freeway. The pump marker sits in the bay. Its driving distance ends at the station's milepost on that road.

## On arrival

A mint check on a pin or list entry means the driver has passed that place. It comes from the destination's saved stamp. The separate links-driven count tracks road exploration. A sprint can be stamped without a clean time.

| Place | What happens |
| --- | --- |
| Garage, meet or vista | After reaching the landmark, press E, press RB or tap the prompt to enter the garage, join the meet or take a photo. |
| Sprint | The marker starts a flying kilometre. The LCD shows the saved clean best in seconds when one exists. A first clean run or a new best pays ¥250. A clean repeat pays ¥110. |
| Toll gate | Pass without contact for ¥60. |
| Rest stop | The engine cools and boost refills. |
| Gas station | Pull into the left bay. Use E, RB or the touch prompt at the pump for a free refuel and repairs. |

## Verification and handover

The release survey has 54 links, 18 splits, 18 merges, 15 grade-separated crossings, 10 bridges and 8 tunnels. At Quay Line the suggested meet is 15.3 km away. The first split sends the driver right to E3 Glass Mile in 620 m. The westbound alternative to Signal Ridge goes left to W2 Foundry.

The first pass hid the first stretch of GPS under the garage marker. Pins now yield to the car, chosen route and junctions. Short screens gained a separate Places list and the Route control frames the actual driven journey. Compact markers that did not fit became dots, with every destination still available through the list.

The isolated survey check compared 5,508 previews, covering three starting positions on every link and all 34 destinations. It verified endpoint coordinates, link order, total distance, first fork and 46 journeys that used the current link twice. The private fixture uses the real layout and itinerary. It runs from a local file with no server.

In the first input checks, keyboard, mouse, touch and simulated standard controller input all selected destinations. Tests also covered held View on entry, dragging, two-finger zoom, clearing a route, preserving a route on dismissal, miles and feet, an empty directory and disposal. Screen checks included 320 × 568, 390 × 844, 568 × 320, 844 × 390, tablet, laptop and 1920 × 1080. The desktop and mobile directory use the same places.

The first integrated studio pass opened the map from cruise at Quay Line, checked the overview and the local junction, resized to 390 × 844, chose Signal Ridge by touch and framed its route. Dismissing the preview returned to the driving HUD with the original link, local distance, speed, lateral position and GPS target. The studio's Tuning button covered Back in that build. The map now reserves space for both controls whenever the editor is present.

After the first studio build, private checks covered 36 viewport sizes, with and without a simulated studio button. They verified the sprint best, visited stamps, rewards and input prompts. The chart measures the available height after the activity text takes its space, including on the first frame.

With the first 13 station sites, the test selected Nearest Fuel from just past each pump and from three other positions. It compared the result against the shortest directed itinerary, preserved the prior target until confirmation and checked touch and controller activation. A fixture with the original 21 destinations and no saved stamps or times still worked. The test also checked that an unreachable station does not become the nearest choice.

## Head unit review

The first tablet proof gave the directory more height than it needed. In portrait on a tablet, the chart now spans the LCD and the directory and preview share the space below. The directory sizes its rows to the available height. On a short phone in landscape, Places uses the full LCD while the hardware stays available.

A touch test turned the dial and tapped it again immediately. Chromium sent both touch events but skipped the second click. The cap now accepts one clean touch release directly, suppresses the emulated mouse click and ignores release after a drag. The repeated test passed. A wheel turn, mouse drag around the rim, drag across the centre and press all worked. The key lights followed camera modes, controller buttons and the zoom rocker.

The head unit passed 46 layout checks from 310 × 427 to 1920 × 1200, including 320 × 568 and 568 × 320. The check also simulated the studio control in the top corner. Keyboard focus wrapped within the navigator and returned to the previous control on dismissal. Both motion settings, rotating the device with Places open, keeping the route in view, and disposal passed in the private build with production fonts and styles. Gamepad input was simulated.

A human playtest should compare the two first exits in rain, follow the short return from Foundry Row and check the physical controller prompts at a meet. On a phone, try a one-handed turn of the dial and compare the high crossing over the launch straight before and after zooming in. At Night Owl, check the turn into the left bay and the service prompt on arrival.
