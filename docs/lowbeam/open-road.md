# Lowbeam on the open road

## First drive

Choose North or South in Settings before a Free roam drive. The following route starts northbound. Hold W from the open phone. At 620 m the left lane takes W2 to Foundry Row and the right lane takes E3 to Glass Mile. Pick a lane before the nose. Press M, choose East Gate and press Enter to see this in action. Stay left to make the navigator find another way there. The next direction comes from your position on the road. The GPS has no steering authority.

A concrete median separates the two carriageways. Each direction covers approximately 146 km across 54 links, with 18 forks and 18 merges. The return road has its own traffic, lane geometry, mileages and stops. Only connected junctions permit a turn. The same road data drives the tyres, rails, traffic, trip computer and map. See [the survey](freeway-layout.md), [traffic](freeway-traffic.md), [signs](freeway-signs.md), [the road surface](freeway-surface.md), [bridges](freeway-bridges.md) and [the city](freeway-city.md).

## Behind the wheel

- A and D turn the front wheels. Release to unwind the rack. To finish a lane change, tap the opposite key to straighten the car. Settings lets you alter steering response.
- W accelerates. Hold S or the left trigger through a stop to select R. W or the right trigger brakes the car while reversing, then selects first. Shift requests boost and Space pulls the handbrake. Brake before a tight turn and feed the power back in as the car straightens.
- C changes camera, Q looks back, R changes station and Escape pauses. Use the phone to bank the drive. The original closed port circuits and [Nami Pass](pass-handling.md) remain available separately.
- The [driving instruments](driving-hud.md) and [receiver](interface.md) show the active device. A touch-capable desktop starts in keyboard mode. Touching the game brings up the pedals. Driving on the keyboard hides them.

## Fuel and damage

The [navigation map](navigation-map.md) has 34 destinations per carriageway. Open the map with M. G previews the nearest of the 13 reachable Night Owl stations by driving distance. Confirm to set GPS.

Take the left slip lane, slow down and stop in the marked space by pump 02. Its gold handle refuels the car and the mint wrench repairs it. Both services are free. Back returns to the same parking position. A driver stopped at another pump can pull forward or reverse to reach the marked space.

Damage and fuel follow each car across drives. At zero condition power drops and speed falls to a 20 km/h limit. E, RB or the tow control shows the recovery fee before charging it. Recovery costs ¥180 or the remaining balance, whichever is lower. An empty tank alone qualifies for free assistance. In a saved game, a paid tow resumes at the dispenser if interrupted before repair.

At [Bay 06](workshop-road.md) and [Overlook 07](overlook-road.md), turn in before the side wall and drive through the entrance. Wait for the shutter at Bay 06. Stop between the painted corners to enter. Returning to the motorway keeps the previous recording and any remaining route. The [roadside stops](waysides.md) provide a boost refill at rest areas or photo mode at lookouts. [Toll gates and flying kilometres](freeway-gates.md) trigger as you pass under their equipment.

## Reproduce the checks

From the repository root, run `npm run build` and the following commands. The browser checks need a local Playwright install and Chromium. Use the machine's CPU guard for heavy jobs on the shared Windows PC.

```sh
node --test --test-concurrency=1 scripts/test-lowbeam.mjs scripts/test-lowbeam-controls.mjs scripts/test-lowbeam-dynamics.mjs scripts/test-lowbeam-freeway.mjs scripts/test-lowbeam-road-trip.mjs scripts/test-lowbeam-traffic.mjs
node scripts/build-lowbeam.mjs
node tools/three-nights/lowbeam/freeway-live.mjs release-trip --production
node tools/three-nights/lowbeam/freeway-live.mjs release-branch
node tools/three-nights/lowbeam/services-live.mjs pump-check
node tools/three-nights/lowbeam/commute-live.mjs road-test --quick
node tools/three-nights/lowbeam/road-review.mjs road-review
```

The standalone production test checks launch, GPS, cockpit, pause, banking and input switching. The Studio drive takes the opposite exit from the one requested to check rerouting. The commute uses keyboard events to reach Market Slip. The controlled runs can catch regressions in the simulation and layout. A human driver should still assess steering effort on their own keyboard, and the game needs testing on physical phones and controllers.
