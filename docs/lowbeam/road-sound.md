# Lowbeam road sound

## What to listen for

Hold the brake through a full stop. The selector clicks once when R engages. The whir should rise as the wheels turn backwards, fall as the car slows and disappear at rest, even with the engine revving. Hold the accelerator to return to first. Tapping the brake or changing the camera should leave the gearbox alone.

Accelerate on an open stretch of freeway. The wind opens slightly while boost is delivering torque. Try again with an empty charge. On either carriageway, move closer to the median and listen for tyre wash and a lower engine note as opposing headlights pass. Check the same stretch from the driver's seat and compare it with a flying junction and a tunnel.

## Signal path

- The [mixer](../../src/prototypes/lowbeam/sound.ts) passes wheel speed as a magnitude and maps the separate reverse selector to gear −1. [Drive's selector](../../src/prototypes/lowbeam/reverse.ts) owns both direction changes and their shift cues. The motor infers shifts only between forward gears.
- The [motor](../../src/prototypes/lowbeam/engine-audio/index.ts) uses the car's redline and the 14 m/s reverse ratio. A 13-tooth mesh, weak neighbouring orders and a second harmonic sit under the existing transmission noise. The first backward movement starts one reusable oscillator. Delivered pressure from `Drive.push` raises the existing wind gain by up to 12% and opens its filter by up to 155 Hz at speed.
- The [freeway sampler](../../src/prototypes/lowbeam/freeway/road-sound.ts) checks the traffic visible to the mirrors in world space. It rejects stopped traffic, other headings, separate decks and enclosed bores. Signed closing speed, separation and bearing drive one shared pair of sources within 36 m. The strongest pass sets the level even in a group. It awards no pass credit and triggers no event during a seek.
- Both layers use the existing motor's glass filter, output ceiling, effects gain and source cleanup. The radio has its own signal path.
