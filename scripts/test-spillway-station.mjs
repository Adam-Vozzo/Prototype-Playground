import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Runner, idle, step } from '../src/prototypes/spillway/runner.ts';
import { stations, height, generate } from '../src/prototypes/spillway/course.ts';

function run(seed, station, solids, hz) {
  const { ramp, floor, turn, returnRun, exit, side } = station;
  const p = new Runner(solids);
  p.d = ramp.start + 0.1;
  p.y = height(ramp, p.d);
  p.x = ramp.x - 2.65 * side;
  const jumps = [ramp.start + 2.3, ramp.start + 11.54, floor.end - 1.64, turn.end - 0.79];
  const cut = turn.start + 3.65;
  const run = returnRun.end - returnRun.start;
  const points = [
    [ramp.start, -3],
    [ramp.start + 4.64, -6.08],
    [ramp.start + 8, -6.39],
    [floor.end - 1, -6.52],
    [cut, -6.63],
    [turn.end - 2.54, -1.65],
    [returnRun.start + 3.14, -1.55],
    [returnRun.end - 2.65, -8.47],
    [exit.start + 1.11, -8.55],
    [exit.start + 7.5, -0.36],
    [exit.end, 0],
  ];
  const aim = (d) => {
    const index = points.findIndex(([at]) => at > d);
    if (index < 1) return 0;
    const [a, x] = points[index - 1],
      [b, r] = points[index];
    return x + ((r - x) * (d - a)) / (b - a);
  };
  let prev = ramp.start;
  const events = [],
    landed = new Set();
  for (let i = 0; i < hz * 17 && !p.falls && p.d < exit.end - 1; i++) {
    const d = p.d;
    p.yaw = Math.atan2(ramp.x + side * aim(d + 1.84) - p.x, 1.84);
    const keys = { ...idle(), forward: 1, jump: jumps.some((t) => prev < t && d >= t) };
    prev = d;
    for (let k = 0; k < 1 / (hz * step); k++) {
      p.tick(keys, (e) => {
        if (e !== 'gate') events.push(e);
      });
      keys.jump = false;
      if (!p.grounded) continue;
      const h = p.y - floor.y,
        t = p.d;
      if (t < floor.start && Math.abs(h - 5.8) < 0.001) landed.add('entry');
      if (t >= floor.start && t < floor.end && Math.abs(h - 5) < 0.001) landed.add('concourse');
      if (t >= cut && t < turn.end && Math.abs(h - 2.79 + (2.56 * (t - cut)) / (turn.end - cut)) < 0.001)
        landed.add('inner');
      if (
        t >= returnRun.start &&
        t < returnRun.end &&
        Math.abs(h + 5.15 + (4.6 * (t - returnRun.start)) / run) < 0.001
      )
        landed.add('outer');
      if (t >= exit.start && Math.abs(p.x - exit.x) < 2 && Math.abs(p.y - height(exit, t)) < 0.001)
        landed.add('rejoin');
    }
  }
  const label =
    seed + ' at ' + hz + ' fps, ' + p.d.toFixed(1) + ' m, touches ' + [...landed] + ' events ' + events;
  assert.equal(landed.size, 5, label);
  assert.equal(p.falls, 0, label);
  assert.equal(events.filter((e) => e === 'jump').length, 4, label);
}

const worlds = JSON.parse(
  readFileSync(process.env.SPILLWAY_WORLD || 'spillway.local/inspection/worlds.json', 'utf8'),
);
let count = 0;
for (const [seed, solids] of Object.entries(worlds)) {
  generate(+seed);
  for (const station of stations) {
    for (const hz of [30, 60, 120]) run(seed, station, solids, hz);
    count++;
  }
}
assert.ok(count, 'No stations found in the populated worlds');
console.log('Jumped the full high route and rejoined the running deck across ' + count + ' concourses.');
