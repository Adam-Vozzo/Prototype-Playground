# Twin turbine road test

[Blockout](grey.mp4) and [rider](ride.mp4) follow the same three seconds of steering input. Hold forward, engage boost on frame 25, then steer full right for frames 31–44 at 30 Hz. The blockout uses a white hull with juice set to zero. The rider pass uses the finished bike, rider, bank, follow camera and curved exhaust with juice set to one. Both clips use a level grid with no atmospheric effects.

[Freeway](freeway.mp4) is a separate in-engine capture on the city road. A test driver aims along the road centre at full throttle. The test uses the game's camera, rain and clearance arches with the HUD hidden. The sky is held at phase 0.17 for the departure. Both rider captures feed speed and bank into the pose at every step, so the rider folds over the handlebars as the bike accelerates and the scarf responds to the turn. These silent videos were encoded from successive Chromium WebGL frames on a fixed simulation clock. Playback speed does not measure device performance.

## Handling measurements

In the grid scene I advanced the bike in Chromium at 30, 60 and 120 simulation updates per second. The three rates gave the same results to three decimal places. Coordinates are metres. The controller divides each update into steps of at most 1/120 second.

| Input and duration | Result |
| --- | --- |
| Forward from rest for 0.5 s | 9.624 m/s after 2.810 m |
| Continue forward with boost for 1.5 s | 22.153 m/s at 30.552 m |
| Brake for 0.5 s | 0.949 m/s after another 3.278 m |
| Boost straight at a wall whose nearest face is 49 m from start for 2 s | Centre stops at 48.120 m, leaving 0.88 m of clearance |
| Reset, hold forward and right for 1 s | x = 5.977, z = −3.567, speed 11.461 m/s |
| Reset, face east and boost 5.5 s across a void from x = 32 to 100 | x = 114.096, altitude 18.000 m on the test landing deck |

The collision footprint is a circle. A long nose can enter a wall. The test measures centre clearance. Steering changes the body heading first, then lateral drag aligns the velocity. A slower lateral response while braking lets the rider swing the tail. The camera shortens its arm against building bounds. The terrain follower samples eight points along velocity so the rider can reach a high deck without an exact vertical approach.
