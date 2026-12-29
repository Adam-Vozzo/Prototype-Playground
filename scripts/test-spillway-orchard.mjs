import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { Runner, idle, step } from '../src/prototypes/spillway/runner.ts';
import { center, height, track, generate, districts, layout } from '../src/prototypes/spillway/course.ts';

function climb(seed, zone, solids, inward) {
  const road = track(zone.start + 1),
    d = road.end,
    hall = track(d + 1),
    side = -zone.side;
  const decks = solids.filter((s) => s.d >= d && s.d < d + 21 && s.width === 8.11 && s.height === 0.43);
  assert.ok(decks.length === 2 || decks.length === 3);
  // Approach from the running surface, jump sideways onto the terrace,
  // then turn up the sheared stair and cut in toward the open glazing.
  const p = new Runner(solids);
  p.d = d - 8.39;
  p.x = center(road, p.d) + 4 * side;
  p.y = height(road, p.d);
  p.yaw = 0;
  const jumps = decks.map((s) => s.d - d + s.depth - 0.45);
  let phase = 0;
  const touched = new Set();
  let previous = -10,
    previousU = 100;
  for (let frame = 0; frame < 600 && !p.falls; frame++) {
    const t = p.d - d,
      u = side * (p.x - hall.x),
      k = Math.abs(road.dx);
    const foot = 19.38 + k * 8.39;
    if (phase === 0 && u >= foot - 0.61) phase = 1;
    if (inward && t > 16.67) phase = 2;
    if ((inward ? u < 10.59 : t > 25) && p.grounded && phase) break;
    p.yaw =
      phase === 0
        ? (side * Math.PI) / 2
        : phase === 2
          ? (-side * Math.PI) / 2
          : Math.atan2(side * ((t < -1.7 ? 19.27 - k * (t + 1.2) : t < -0.4 ? 18.21 : 16.05) - u), 1.2);
    const jump =
      frame === 0 ||
      jumps.some((j, i) => (i !== decks.length - 1 || !inward) && previous < j && t >= j) ||
      (phase === 2 && previousU > 14.4 && u <= 14.4);
    const keys = { ...idle(), forward: 1, jump, held: frame < 50 || (inward && phase === 2) };

    previous = t;
    previousU = u;
    for (let i = 0; i < 1 / (60 * step); i++) {
      p.tick(keys, () => {});
      keys.jump = false;
      if (p.grounded)
        for (const s of decks)
          if (Math.abs(s.y - p.y) < 1e-4 && p.d >= s.d && p.d < s.d + s.depth) touched.add(s);
    }
  }
  const u = side * (p.x - hall.x),
    t = p.d - d;
  const ok =
    !p.falls &&
    p.grounded &&
    touched.size === decks.length &&
    (inward ? u < 10.59 && p.y - hall.y > 5.8 : t > 25 && p.y - hall.y < 2);
  assert.ok(
    ok,
    layout +
      ' seed ' +
      seed +
      ', ' +
      (inward ? 'arch' : 'stairs') +
      ' exit at ' +
      p.d.toFixed(1) +
      ' m, crossed ' +
      touched.size +
      '/' +
      decks.length +
      ' upper decks',
  );
}

// Use the populated worlds emitted by qa-spillway.mjs, including every
// existing garden, overlooking tree, hall rib and pier beside the crossing.
const worlds = JSON.parse(
  readFileSync(process.env.SPILLWAY_WORLD || 'spillway.local/inspection/worlds.json', 'utf8'),
);
let count = 0;
for (const [seed, solids] of Object.entries(worlds)) {
  generate(+seed);
  if (+seed === 1) continue;
  for (const zone of districts.filter((z) => z.kind === 'atrium')) {
    climb(seed, zone, solids, true);
    climb(seed, zone, solids, false);
    count++;
  }
}
assert.ok(count, 'No generated atriums in the populated worlds');
console.log('Reached the main arch and landed on the far stairs across ' + count + ' upper gardens.');
