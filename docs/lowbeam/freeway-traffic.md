# Freeway traffic

A courier starts 150 m ahead in the other lane on Quay Line. Look across the median for opposing headlights. At flying junctions that stream can pass above or below you. Stay left to pass it on the way to Foundry. To take Glass Mile, cross early and brake behind it. In the slips, follow the brake lights through the narrowing and look for space as the second lane opens.

## Drive integration

[Flow](../../src/prototypes/lowbeam/freeway/traffic/index.ts) owns a single seeded population for the drive, mirrors, paused photos and replay. The existing [fleet](fleet.md) draws it. Times are seconds, distances are metres and speeds are m/s. Links, stations and signs follow the [survey](../../src/prototypes/lowbeam/freeway/layout/index.ts). Positive x is right.

1. Create `new Flow(allLinks, seed)` for the two-way network. Passing `links` still runs the 54 original links alone. Call `spawn(player)` at the initial camera cut and after deliberate fast travel. The first update also seeds an unstarted flow. The player supplies `{link, s, x, speed}` with **local** s. Use `drive.signedSpeed` so approaching drivers see a reversing player close the gap. Drivers travelling on the opposite deck have positive speed in their own direction. Keep the existing population when crossing a seam.
2. Call `update(1/120, player)` once per physics tick. Take candidates for all views from `nearby`. Keep one render transform per live car. Cull for each camera before passing its selection to the fleet.
3. For each close car, `sample(car, player)` returns signed longitudinal distance `dz` and absolute lateral `x` in the player's road frame. Skip missing samples. Opposing and elevated vehicles appear in the same draw list. They never count as a contact, a draft or a pass across the median.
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
- Drivers start opening gaps 370 m before a single-lane end, ahead of the 190 m taper and throat. A driver reserves the target lane and signals for 0.61–0.76 s before steering. If a gap closes during that warning, the turn cancels. Steering takes 3.32 s at speed. The move slows with the wheels below 15 m/s. Both lanes are reserved throughout. Following distances vary by driver and vehicle. A truck leaves extra room to brake. A stopped queue keeps 5 m between bumpers.
- `signal` is −1 for left, 1 for right and 0 when the lamps are off. `indicator` is the signed steering movement used for body yaw. Use `id` for a stable blink cycle across camera cuts and visibility sorting.
- The fleet uses the six existing bodies, with slower freight, brisk taxis and individual cruise speeds. [Turn speed](../../src/prototypes/lowbeam/freeway/traffic/survey.ts) comes from the road curvature sampled every 20 m. The braking calculation works back from each bend. The calculation continues across seams. Drivers also respond to slower traffic, a stopped player and the next connected deck.
- The two arms share a plane before the divider. Nearby vehicles on either arm are [projected from their actual positions](../../src/prototypes/lowbeam/freeway/traffic/geometry.ts) up to the 60 m divider. Direct connections use the frame at the seam. An unrelated crossing never supplies a collision or pass.

## Population and replay cost

One set of entry stations covers all carriageways. Their staggered spacing avoids pairs of drivers arriving together from opposite directions. Populate from the eye out at a cut so a busy junction leaves room for nearby traffic in either direction. A quarter-second scan uses world distance, so nearby bridges and the opposite shore stay active through a route choice. The 810 m candidate radius leaves a margin around the 620 m forward and 345 m rear views. During ordinary driving cars enter around the 980–1,190 m band and retire beyond 1,280 m. If a stopped player holds up three drivers, the upstream entrances pause. Cars already on the road continue driving and unrelated roads stay active. The simulation has a hard limit of 192 active cars. On the launch straight a second slow car cannot start alongside the courier. That pair had closed the starting lane just before the first fork on seed 86860.

## Checks on the paired survey

Run the [traffic tests](../../scripts/test-lowbeam-traffic.mjs) from the checkout with `node --test scripts/test-lowbeam-traffic.mjs` on Node 24. They cover both directions, median isolation, the original courier, all 144 connections, backward contact corrections, signal cancellation, reversing, stationary queues and checkpoint restoration.

The following longer simulations ran at 120 Hz on the 108 directed links. The player used scripted positions and speeds, including brief deliberate contact corrections on the replay pass.

| Check | Observed |
| --- | --- |
| Connections | Observers at 36 forks and 36 merges recorded 4,077 crossings on all 144 connections. No car disappeared at a seam. Travel matched the expected distance to within 1 mm. |
| Starts | Six seeds at each of 68 destinations left at least 138 m clear on connected paths. Another 288 cuts checked both sides of shared openings. |
| Visibility | During ten 47 s drives at 52 m/s, the nearest entry to the draw list was over 778 m away. New drivers appeared at least 962 m away. |
| Spacing | Six runs at 50, 66 and 88 m/s averaged one car per 144 m in the same direction. Each of 2,383 samples covered 560 m ahead within one link. The sample included 142 distinct drivers in the left lane and 129 in the right. |
| Taper | 1,512 pairs tried different closing speeds, initial gaps and reaction times. The largest deceleration was 3.5 m/s². No pair overlapped. |
| Shared merge opening | In 216 stops across the stripe on the neighbouring arm the correct stream stopped with at least 6.39 m of bumper clearance. The other stream kept moving. |
| Stationary queues | During eight 210 s stops in single-lane slips, the smallest gaps were 5 m between drivers and 5.06 m to the player. All eight queues moved again when the player left. |
| Replay | A 180 s drive crossed nine seams and included 67 proxy corrections. Restoring 90 checkpoints in reverse order and replaying each interval reproduced every saved traffic state. |

On Node 24.16.0, the moving replay test measured 8.2 µs median and 41.3 µs at the 95th percentile for the update, projection and proxy work. Copying took 9.2 µs median. A separate three-minute stationary run at Basin Wall retained about 7.6 MB of heap across 90 checkpoints after garbage collection. It peaked at 192 simulated cars and 95 draw candidates and averaged 24.6 µs of process CPU per tick. The CPU guard interrupted some wall-clock samples for hundreds of milliseconds. These figures cover the simulation alone.

A human playtest in rain is still useful to judge the time available to read the first two arrows, brake for the right exit and check the taper in the mirrors.
