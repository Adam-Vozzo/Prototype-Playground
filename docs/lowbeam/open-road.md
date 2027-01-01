# Lowbeam on the open road

## First drive

Hold W from the open phone. At 620 m the left lane takes W2 to Foundry Row and the right lane takes E3 to Glass Mile. Pick a lane before the nose. Press M, choose East Gate and press Enter to see this in action. Stay left to make the navigator find another way there. The next direction comes from your position on the road. The GPS has no steering authority.

There are 54 directed roads covering 145,967 m. They meet at 18 forks and 18 merges. A crossing at another height is not a turn. The same road data drives the tyres, rails, traffic, trip computer and map. See [the survey](freeway-layout.md), [traffic](freeway-traffic.md), [signs](freeway-signs.md), [the road surface](freeway-surface.md), [bridges](freeway-bridges.md) and [the city](freeway-city.md).

## Behind the wheel

- A and D turn the front wheels. Release to unwind the rack. To finish a lane change, tap the opposite key to straighten the car. Settings lets you alter steering response.
- W accelerates. S brakes. Shift requests boost and Space pulls the handbrake. Brake before a tight turn and feed the power back in as the car straightens.
- C changes camera, Q looks back, R changes station and Escape pauses. Use the phone to bank the drive. The original closed port circuits and [Nami Pass](pass-handling.md) remain available separately.
- The [driving instruments](driving-hud.md) and [receiver](interface.md) show the active device. A touch-capable desktop starts in keyboard mode. Touching the game brings up the pedals. Driving on the keyboard hides them.

## Fuel and damage

There are 34 destinations on the [navigation map](navigation-map.md). G previews the nearest of the 13 Night Owl stations by actual route distance. Confirm to set the GPS. Approach the blue sign in the left lane and slow to 80 km/h or less. E, RB or the touch prompt pulls in. Pump 02 has a gold fuel handle and a mint repair tool. They work independently and both services are free. Back returns to the road. An empty tank offers a tow.

The map and indicators use the same station list as the extended shoulders, concrete supports, extra light rows and [pump controls](services-art.md). The player can also find [toll gates and flying kilometres](freeway-gates.md), overlooks, the meet and Bay 06.

## Reproduce the checks

From the repository root, run `npm run build` and the following commands. The browser checks need a local Playwright install and Chromium. Use the machine's CPU guard for heavy jobs on the shared Windows PC.

```sh
node --test scripts/test-lowbeam.mjs scripts/test-lowbeam-controls.mjs scripts/test-lowbeam-freeway.mjs
node scripts/build-lowbeam.mjs
node tools/three-nights/lowbeam/freeway-live.mjs release-trip --production
node tools/three-nights/lowbeam/freeway-live.mjs release-branch
node tools/three-nights/lowbeam/services-live.mjs pump-check
node tools/three-nights/lowbeam/commute-live.mjs road-test --quick
```

The standalone production test checks launch, GPS, cockpit, pause, banking and input switching. The Studio drive takes the opposite exit from the one requested to check rerouting. The commute uses keyboard events to reach Market Slip. The controlled runs can catch regressions in the simulation and layout. A human driver should still assess steering effort on their own keyboard, and the game needs testing on physical phones and controllers.
