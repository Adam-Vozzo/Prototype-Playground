# Lowbeam chassis dynamics

The three cars share the fixed 120 Hz solver in `src/prototypes/lowbeam/handling.ts`. Positions are metres, speeds are metres per second and angles are radians. The HUD converts speed to km/h. The figures below describe the fictional cars in this game.

## What to feel

With the same keyboard input, a short press builds less steering lock at motorway speed. Holding it gives access to the full rack. Releasing the key centres the wheels while the car continues on its current course. The driver needs to unwind and sometimes countersteer to finish a lane change.

The Aster carries more front weight than the Ibis and sends power to the rear. The mid-engine Ibis has the lowest centre of gravity, a tighter suspension and more rear traction on launch. The lighter Tobi carries most of its static weight on the front tyres. Asking them for acceleration as well as steering opens the line, especially on wet exits. Lifting gives steering grip back.

## Solver

- The steering rack has a velocity and a limited rate of change. It brakes as it approaches the requested angle. The same speed-dependent lock governs the rendered wheels. The input response setting scales steering effort.
- Contact patch slip builds over a rolling distance at each axle. A blend into rolling geometry near rest avoids dividing by a vanishing speed. Tyre force rises to a rounded peak and falls gently as the tyre slides.
- Longitudinal load transfer follows the filtered acceleration at the centre of gravity. Body roll divides the lateral load transfer between axles using each chassis's roll stiffness distribution and track widths. The two tyre loads contribute separately to axle capacity. The loaded outside tyre gains less than the unloaded inside tyre loses.
- Acceleration, braking and cornering on each axle draw from one friction budget. A front drive car spends its steering reserve under power. A rear handbrake lock removes rear cornering reserve. Pitch and roll use damped springs so the body can settle through a pedal lift or steering reversal.
- The selected ratio, engine speed and clutch engagement shape wheel torque. Engine drag on lift differs by chassis. At full freeway damage the engine delivers 26% of nominal torque and boost is unavailable. Lesser damage retains the previous proportional reduction.
- Road curvature changes the coordinate frame after the forces have been integrated. The forces use the wheel angle, vehicle motion, load, surface grip and grade. There is no automatic bend following. The pace-note driver in the tests is a separate input generator.

## Measurement

The same input traces were measured before and after tuning at the default wetness of 0.79. Each cell gives the previous value followed by the current one. Acceleration starts from rest. All runs use the stock car without boost.

| Car | 0–100 km/h (s) | 0–200 km/h (s) | 100–0 km/h (m) | Coasting after 5 s (km/h) |
| --- | ---: | ---: | ---: | ---: |
| Aster 26R | 6.00 → 6.17 | 14.83 → 14.88 | 39.31 → 39.55 | 74.9 → 80.4 |
| Ibis M36 | 4.28 → 4.38 | 10.72 → 10.72 | 36.24 → 36.45 | 73.0 → 78.2 |
| Tobi 16T | 5.84 → 5.79 | 14.99 → 14.63 | 36.89 → 37.23 | 73.8 → 78.0 |

With the Aster coasting at 100 km/h, a 100 ms press moved the car 0.39 → 0.40 m after two seconds. At 252 km/h, that same press moved it 0.51 → 0.38 m. A 250 ms press at 252 km/h moved it 3.83 → 3.02 m. Both probes release the key without countersteering. The longer 600 ms press at 100 km/h produced 1.52° → 2.10° of peak body roll. Over the first upshift, the Aster's nose dropped from 0.87° to 0.58° and then rose to 0.88°.

The scripted Nami Pass driver makes a new keyboard decision every 18 simulation ticks. In the stock Aster at 110% of posted pace, both stages earned gold with all 20 apexes and no impacts. At 100%, the Ibis and Tobi each earned silver on both stages, also with all 20 apexes and no impacts. These are repeatable simulation checks. A human drive is still useful for judging cadence, controller response and perceived body motion.

## Reverse and replay

The selector keeps speed as a magnitude and stores reverse separately. The rack is shared between forward driving and the low-speed reversing model. The 15 Hz ghost stores the actual trajectory, including backing up. Split times refer to the first pass through each distance. Between the last sample and the finish, the ghost reaches the line at the recorded crossing time. The 20 Hz mountain film retains its 40-byte frame layout and uses the formerly unused gear code zero for reverse. Older forward-only ghosts and films stay readable.

## Reproduction

Run from the release worktree on Node 24 or later. On the shared Windows machine prefix each command with the usual `gentle.exe 2` CPU guard.

```sh
node scripts/test-lowbeam-dynamics.mjs --measure
node --test --test-isolation=none scripts/test-lowbeam-controls.mjs scripts/test-lowbeam-dynamics.mjs scripts/test-lowbeam.mjs scripts/test-lowbeam-freeway.mjs
node tools/three-nights/lowbeam/ridge-line.mjs dynamics --check
```

The flat strip excludes traffic and bends. The test sets the initial gear and revs for each rolling start and uses stock upgrades. A stop starts at 100 km/h and ends below 0.05 m/s. Coast speed is measured five seconds after lifting from 100 km/h. The steering probe reports speed in m/s, press duration in ticks, rack position at 100 ms, lateral position after 0.5, 1 and 2 seconds, final heading, peak yaw rate, peak roll, peak lateral acceleration and peak sideslip. Angles in this diagnostic are degrees.
