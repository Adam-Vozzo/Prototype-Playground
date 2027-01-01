# Orca 32T wheels in replay and photo mode

Pause beside Tetsu’s blue hatchback or Yuri’s purple targa. Scrub forward
with the shutter closed, then go back. Each spoke should return to its
earlier angle. Opening the shutter on that frame should soften the spokes
while leaving the rim lip and black sidewall in place. At rest, both
shutter settings should give the same sharp wheel.

The review views are **RV-02-3** and **RV-04-3**. Both look along the
right axle from (5.65, 0.97, 0.19) m towards (0, 0.67, 0) at a 32° vertical
field of view. The broad, swept five-spoke face makes a frozen phase easy
to spot. The ten narrow gold spokes show colour spilling onto the tyre.
The [Orca references](cars.md) and the existing meet cars set the stance,
arch and wheel patterns.

## Fixed-step contract

The [running gear](../../src/prototypes/lowbeam/cars/rival-gear.ts)
is shared by the race and the model. The front axle is at −1.330 m and
the rear at +1.295 m. All five cars have a 2.625 m wheelbase, 320 mm rolling
radius and 350 mm arch radius. Only the GT changes the wheel width.

| Driver | Body | Front / rear half-track (m) | Front / rear width scale | Spokes | Blade width (mm) |
| --- | --- | --- | --- | --- | --- |
| Mako | Notchback | 0.775 / 0.775 | 1 / 1 | 8 | 22 |
| Tetsu | Hatchback | 0.775 / 0.775 | 1 / 1 | 5 | 51 |
| Kei | Estate | 0.775 / 0.775 | 1 / 1 | 6 | 43 |
| Yuri | Targa | 0.775 / 0.775 | 1 / 1 | 10 | 16 |
| Rei | GT | 0.814 / 0.827 | 1.132 / 1.210 | 7 | 39 |

1. Advance `rivalAngles` once per duel tick with
   `advanceRivalWheels(rivalAngles, id, dt, rivalSpeed, rivalSteer * .18)`.
   Speed is in metres per second. The rack input is in radians.
2. Store `rivalAngles.copy()` at a checkpoint. The four phases use rear
   left, rear right, front left, front right order. Keep `rearRolling` too.
3. Call `rival.update(dt, speed, steerRad, brake, load, shutter, angles)`.
   A supplied pose replaces local integration even at zero display time.
   The original five arguments still work for a standalone preview.
   Shutter defaults to 1. Use 0 for a sharp exposure.

## Wheel finish and exposure

The [wheel shader](../../src/prototypes/lowbeam/cars/rival-wheels.ts)
uses one instanced draw for the four corners. Only the alloy receives
the driver’s rim tint. The disc has its own steel finish. The neutral
rubber has zero metalness, a rough sidewall, moulded rings and four
channels across the tread. The parked meet model continues to use its
own surface atlas.

At full shutter the exposure lasts 1/64 s. The shader widens each original
blade by its angular travel, capped at the next spoke pitch. The fraction
of that time covered by metal controls how much of the brake disc shows
through. A locked rear axle stays sharp. The model uses no previous-frame
image or elapsed display time to reconstruct the exposure.

## Handover and remaining checks

I inspected the original [hatchback](../../lowbeam.local/asset-library/renders/RV-02-3.jpg)
and [targa](../../lowbeam.local/asset-library/renders/RV-04-3.jpg) profiles.
Source inspection confirmed the fixed-step call, checkpoint copy and world
arguments. The road wheel keeps its original surfaces, segment counts and
four-instance mesh. The material requests a single pass on both faces.

The private fixture in `lowbeam.local/opponent-tyres/` stopped on a missing
build-mode value before rendering. I supplied the value in the fixture and
released the still-queued rerun at handoff. **Revised frames and measured
budgets remain unverified.** For the next integrated check, compare the
two profiles above at 1440 × 810 with shutter 0 and 1 at 54 m/s. Seek
from tick 17 to 40 and back at zero display time. Compare all four wheel
matrices and the right rear crop at (239, 417), 210 × 210 px. Check each
driver against the prior 14 submissions and fewer than 20,000 triangles.
On a live pass, watch for a warm reflection on the rim, a neutral sidewall
and any strobing or gaps while moving around the rear quarter.
