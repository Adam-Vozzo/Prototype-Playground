# Freeway traffic

A courier starts 150 m ahead in the other lane on Quay Line. Stay left to pass it on the way to Foundry. To take Glass Mile, cross early and brake behind it. In the slips, follow the brake lights through the narrowing and look for space as the second lane opens.

## Drive integration

[Flow](../../src/prototypes/lowbeam/freeway/traffic/index.ts) owns a single seeded population for the drive, mirrors, paused photos and replay. The existing [fleet](fleet.md) draws it. Times are seconds, distances are metres and speeds are m/s. Links, stations and signs follow the [survey](../../src/prototypes/lowbeam/freeway/layout/index.ts). Positive x is right.

1. Create `new Flow(links, seed)`. Call `spawn(player)` at the initial camera cut and after deliberate fast travel. The first update also seeds an unstarted flow. The player supplies `{link, s, x, speed}` with **local** s. Keep the existing population when crossing a seam.
2. Call `update(1/120, player)` once per physics tick. Take candidates for all views from `nearby`. Keep one render transform per live car. Cull for each camera before passing its selection to the fleet.
3. For each close car, `sample(car, player)` returns signed longitudinal distance `dz` and absolute lateral `x` in the player's road frame. Skip missing samples. A car overhead can be a draw candidate without being a driving obstacle.
4. Keep the live car and both original proxy coordinates. Resolve passes and bumps on the proxy. Call `commit` with the old coordinates even when the collision changed the player's own station. The difference moves the car in its own link and can undo a crossing. The flow counts down `touched`.
5. Use `copy()` for each two-second checkpoint. Drivers, turn choices, brake state, pending decisions, population timing and the random stream belong to each copy. The road survey is shared.

```ts
const hit = flow.sample(car, player);
if (hit && Math.abs(hit.dz) <= 85) {
  const s = drive.s + hit.dz;
  const x = hit.x;
  const proxy = { ...car, s, x };
  // Resolve the drive's contacts and pass credit on the proxy.
  flow.commit(car, proxy, s, x);
}
```

## Decisions on the road

- The [lane centres](../../src/prototypes/lowbeam/freeway/traffic/drivers.ts) are ±2.4 m on a full deck. Cars use the actual half-width through a taper and meet the centre of the 4.8 m slip. At a fork the current lane determines the exit. At a merge the approach determines the receiving lane.
- Drivers start opening gaps 370 m before a single-lane end, ahead of the 190 m taper and throat. A car checks the space ahead and behind before starting a four-second lane change. The move slows with the wheels below 15 m/s. Both lanes are reserved throughout. Drivers allow for the player's closing speed.
- The fleet uses the six existing bodies, with slower freight, brisk taxis and individual cruise speeds. [Turn speed](../../src/prototypes/lowbeam/freeway/traffic/survey.ts) comes from the road curvature sampled every 20 m. The braking calculation works back from each bend. Drivers also respond to slower traffic, a stopped player and the next connected deck.
- The two arms share a plane before the divider. Nearby vehicles on either arm are [projected from their actual positions](../../src/prototypes/lowbeam/freeway/traffic/geometry.ts) up to the 60 m divider. Direct connections use the frame at the seam. An unrelated crossing never supplies a collision or pass.

## Population and replay cost

One set of entry stations covers all carriageways. A quarter-second scan uses world distance, so nearby bridges and the opposite shore stay active through a route choice. The 810 m candidate radius leaves a margin around the 620 m forward and 345 m rear views. During ordinary driving cars enter around the 980–1,190 m band and retire beyond 1,280 m. If a stopped player holds up three drivers, the upstream entrances pause. Cars already on the road continue driving and unrelated roads stay active. The simulation has a hard limit of 192 active cars. On the launch straight a second slow car cannot start alongside the courier. That pair had closed the starting lane just before the first fork on seed 86860.

## Checks on the release survey

The surveyed layout has 54 directed links covering 145.97 km, with 18 forks and 18 merges. These are Node simulations at 120 Hz. The launch tests use [Drive](../../src/prototypes/lowbeam/drive.ts), [Journey](../../src/prototypes/lowbeam/freeway/journey.ts) and [Tape](../../src/prototypes/lowbeam/tape.ts). The clearance checks use the game's bumper and flank dimensions.

| Check | Observed |
| --- | --- |
| Connections | Observers at every fork and merge recorded 942 crossings across all 72 directed connections. Each car used the correct exit and receiving lane. No car disappeared at a seam. Travel across each seam matched the distance calculated from speed to within 1 mm. |
| Spacing | Six runs at 50, 66 and 88 m/s averaged one car per 157 m. Each of the 2,383 samples covered 560 m ahead within one link. The sample included 131 distinct drivers in the left lane and 124 in the right. |
| Grade separation | The draw list included traffic on both decks. A car on Channel Spur above Quay Line station 321 m produced no contact sample. |
| Start positions | Six seeds at each of 21 places left at least 138 m to the nearest car on a connected path. Another 144 starts checked both sides of shared openings. |
| Foundry | All 24 full-throttle starts across three chassis and eight seeds passed the courier once and took the left branch without contact. A deliberate drive into the van produced one impact and a 1.6 s touch timer. |
| Glass Mile | All six right exits with scripted steering, countersteering and early braking cleared the fork. The closest gap ahead was 34.7 m. |
| Taper | 756 pairs tried different closing speeds, initial gaps and reaction times. No overlap. Drivers initially braked up to 7.5 m/s² for a car still in a separate lane. Reserving emergency braking for a shared path cut that peak to 3.5 m/s². |
| Shared merge opening | 108 stops across the stripe on the neighbouring arm. The correct stream stopped with at least 6.7 m of bumper clearance. The other stream kept moving. |
| Long stops | At four blocked slips, the smallest bumper gaps were 5 m between drivers and 5.06 m to the player. All four queues moved again when the player left. Metering cut the 210 s peak at Basin Wall from 119 cars within 745 m to 59. |
| Replay | The 180 s drive crossed nine seams and included 65 injected proxy corrections. Restoring the 90 checkpoints in reverse order and replaying each interval reproduced every saved traffic state. |

On Node 24.16.0 the moving replay test measured 2.3 µs median and 18.9 µs at the 95th percentile for the update, projection and proxy work. Copying took 4.5 µs median. A separate three-minute stationary run at Basin Wall retained about 4.1 MB of heap across 90 checkpoints after garbage collection. It peaked at 119 simulated cars and 63 draw candidates. That run averaged 10.1 µs of process CPU per tick. The CPU guard interrupted some wall-clock samples for hundreds of milliseconds. These measurements cover the traffic simulation only.

### Local reproduction

The test scripts live in the ignored `lowbeam.local/freeway-traffic/` folder. In the release checkout, set `$guard` to the path of the shared `gentle.exe` and run each command separately.

```powershell
& $guard 2 node node_modules/typescript/bin/tsc --project lowbeam.local/freeway-traffic/tsconfig.json --noEmit --pretty false
& $guard 2 node lowbeam.local/freeway-traffic/batch.mjs network verify branches queue density drive
& $guard 2 node lowbeam.local/freeway-traffic/batch.mjs merge straddle
& $guard 2 node --expose-gc lowbeam.local/freeway-traffic/batch.mjs fork behaviour replay budget
```

**Human playtest pending.** Take both Quay Line exits in rain. Check whether the courier leaves enough time to read both arrows, whether the right exit gives enough warning to brake, and whether the first taper is legible in the mirrors. Rendering, physical input devices and mobile frame rates were outside these Node checks.
