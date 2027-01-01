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

## Release checks

All five cars passed a replay from tick 17 to 40. Returning to the earlier
wheel pose reproduced the 210 × 210 rear wheel crop pixel for pixel at
both shutter settings. At 54 m/s the [hatchback](../../lowbeam.local/opponent-tyres/rv-02-seek.png)
and [targa](../../lowbeam.local/opponent-tyres/rv-04-seek.png) show a sharp
change of spoke angle with the shutter closed and a smooth arc when open.
The locked rear wheels and stationary wheels stayed sharp. Changing rim
tint left every sampled rubber pixel unchanged.

The D3D11 comparison used the same side camera and lighting for both
versions. Each car still used 14 draw calls. Triangle counts were unchanged
at 18,448 to 19,480 per car. The [render report](../../lowbeam.local/opponent-tyres/visual.json)
records each model. A human playtest should check for strobing when
overtaking a rival and watching its rear quarter.
