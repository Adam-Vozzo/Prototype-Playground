# Lowbeam on the open road

## First drive

Start on foot inside Bay 06. Use WASD to walk, drag or use the arrow keys to look, C to crouch and E to interact. G opens the key locker and T opens workshop jobs. Walk to the driver's door and press E to get in. Hold W as the shutter opens and use the marked merge to join the road. On the first outbound trip the workshop is 120 m along Quay Line. At 620 m the left lane takes W2 to Foundry Row and the right lane takes E3 to Glass Mile. Pick a lane before the nose. Press M, choose East Gate and press Enter to see this in action. Stay left to make the navigator find another way there. The next direction comes from your position on the road. The GPS has no steering authority.

The two carriageways share level crossings through gaps in the median. Each direction covers approximately 146 km across 54 links, with 18 forks and 18 merges. The return road has its own traffic, lane geometry, mileages and stops. You can turn inside the road, drive against traffic and cross at 129 openings. Guardrails and raised dividers are solid. Other cars can push back. The same road data drives the tyres, rails, traffic, trip computer and map. See [the survey](freeway-layout.md), [traffic](freeway-traffic.md), [signs](freeway-signs.md), [the road surface](freeway-surface.md), [bridges](freeway-bridges.md) and [the city](freeway-city.md).

## Behind the wheel

- A and D turn the front wheels. Release to unwind the rack. To finish a lane change, tap the opposite key to straighten the car. Settings lets you alter steering response.
- W accelerates. Hold S or the left trigger through a stop to select R. W or the right trigger brakes the car while reversing, then selects first. Shift requests boost and Space pulls the handbrake. Brake before a tight turn and feed the power back in as the car straightens.
- C changes camera, Q looks back, R changes station and Escape pauses. Use the phone to bank the drive. The main menu also offers the original closed port circuits and the two timed [Nami Pass](pass-handling.md) stages.
- Chase and Low let the car turn ahead of the camera. Cabin and Bumper follow their mounts. Setting Motion to zero removes the trailing movement.
- Free Roam starts at 02:17. The clock advances as you drive and walk, pauses with the Q6 and gives way to a stopwatch during a sprint. Under Settings, open Picture and choose Small, Normal or Large for UI size. Small restores the original scale.
- The [driving instruments](driving-hud.md) and [receiver](interface.md) show the active device. A touch-capable desktop starts in keyboard mode. Touching the game brings up the pedals. Driving on the keyboard hides them.

## Fuel and damage

The [navigation map](navigation-map.md) covers 34 destinations per carriageway and the road to the summit tea house. Open the map with M. G previews the nearest of the 13 reachable Night Owl stations by driving distance. Confirm to set GPS.

Take the left slip lane, slow down and stop in the marked space by pump 02. Its gold handle refuels the car and the mint wrench repairs it. Both services are free. Back returns to the same parking position. A driver stopped at another pump can pull forward or reverse to reach the marked space.

Damage and fuel follow each car across drives. At zero condition power drops and speed falls to a 20 km/h limit. E, RB or the tow control shows the recovery fee before charging it. Recovery costs ¥180 or the remaining balance, whichever is lower. An empty tank alone qualifies for free assistance. In a saved game, a paid tow resumes at the dispenser if interrupted before repair.

## Where to stop

At [Bay 06](workshop-road.md) or [Overlook 07](overlook-road.md), enter the open aisle, brake in the marked space and press E to step out. At the workshop let the shutter clear the roof first. The car is still below when you climb the stairs to the Overlook radio studio. The two sides have different drivers. [Mako](mako.md), Tetsu and Kei are on Q1 outward. Yuri and Rei are across the road. Walk up to a driver's car and press E to talk. The portrait appears beside the reply choices. Mako also greets you beside the red 71. Choose a destination to copy the driver's tip to the GPS.

Tern Point has a pedestrian bridge between the car parks. The road out of the far end of the outward lot climbs 6.3 km to the tea house. The mountain road handles both directions of travel. The free drive has no ambient mountain traffic. You can turn, descend and rejoin the expressway. The counter at Tern sells coffee and the summit serves tea. Both also offer a single cigarette for ¥30. Step away and use **F** to drink or **Q** to smoke. You can also click the buttons or use **X** and **LB** respectively on a standard controller. Repeating a gesture costs nothing. Use the ashtray to put out the cigarette. Getting into the car clears both hands.

For the submerged highway, follow [E9 beneath the shipping channel](island-tunnel.md). The [roadside stops](waysides.md) include counters and lookout photos. [Toll gates and flying kilometres](freeway-gates.md) trigger as you pass under their equipment.

## Reproduce the checks

From the repository root, run `npm run build` and the following commands. The browser checks need a local Playwright install and Chromium. Use the machine's CPU guard for heavy jobs on the shared Windows PC.

```sh
node --test --test-concurrency=1 "scripts/test-lowbeam*.mjs"
node scripts/build-lowbeam.mjs
node tools/three-nights/lowbeam/freeway-live.mjs release-trip --production
node tools/three-nights/lowbeam/freeway-live.mjs release-branch
node tools/three-nights/lowbeam/roof-route.mjs 30 10
node tools/three-nights/lowbeam/services-live.mjs pump-check
node tools/three-nights/lowbeam/commute-live.mjs road-test --quick
node tools/three-nights/lowbeam/road-review.mjs road-review
```

The standalone production test walks from the locker to the driver's door, boards, selects a route, switches cameras, pauses and banks the drive. The Studio drive takes the opposite exit from the one requested to check rerouting. The commute uses keyboard events to reach Market Slip. The controlled runs can catch regressions in the simulation and layout. A player should still assess steering effort, turning room and the sensation of speed on their own keyboard or controller.

## Beacon Hill and Nami Pass checks

The coastal survey cast against the actual terrain and rocks. All 53,340 sampled road points were clear and all 35,360 trees checked had ground beneath them. The [regression tests](../../scripts/test-lowbeam-headland.mjs) cover both carriageways and the climb. For the original view, take N4 out of Beacon Hill and look towards the split 185 m before the N6 sign. Follow N6 and check the treeline on the left bank as you approach Tern Point.

The [camera tests](../../scripts/test-lowbeam-chase.mjs) cover both turn directions, a paused frame, cuts and refresh rates from 24 to 144 Hz. The [hand tests](../../scripts/test-lowbeam-smoke-break.mjs) check grip placement, gesture timing and reduced motion. The live checks used both Tern's coffee and Nami's tea, the ashtray and the controller prompts. On a manual drive, compare Chase and Low through Cedar Steps in the Ibis. Check whether the side of the car comes into view early enough to judge the apex and whether you can see the reflectors beyond the headlights on your display.
