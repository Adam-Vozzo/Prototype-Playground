// Set SPILLWAY_WORLD to the populated worlds.json from qa-spillway.mjs.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { generate, finish, track, gates } from '../src/prototypes/spillway/course.ts';
import { idle, Runner } from '../src/prototypes/spillway/runner.ts';

// From the last apron run the entire descent, stop near the water and
// return without jumping. Finish only after crossing the mat on foot.
function roundTrip(seed, solids, lane) {
  const p = new Runner(solids);
  const level = track(finish).y;
  Object.assign(p, {
    x: 0,
    y: level,
    d: finish - 8.4 + lane,
    groundGrade: 0,
    yaw: 0,
    gate: gates.length - 1,
  });
  const tick = (right, forward = 0) => p.tick({ ...idle(), right, forward }, () => {});
  const report = () =>
    JSON.stringify({ seed, lane, x: p.x, y: p.y, d: p.d - finish, falls: p.falls, finished: p.finished });

  for (let i = 0; i < 650 && p.x < 25.2; i++) tick(1);
  for (let i = 0; i < 90; i++) tick(0);
  assert.ok(p.grounded && p.x > 25.1 && p.x < 26.8 && Math.abs(p.y + 127.24) < 0.01, report());
  assert.ok(!p.finished && !p.falls, report());
  for (let i = 0; i < 650 && p.x > 1; i++) tick(-1);
  assert.ok(p.x <= 1 && Math.abs(p.y - level) < 0.01 && !p.finished && !p.falls, report());
  for (let i = 0; i < 300 && !p.finished; i++) tick(0, 1);
  assert.ok(p.finished && !p.falls, report());
}

if (process.env.SPILLWAY_WORLD) {
  const worlds = JSON.parse(readFileSync(process.env.SPILLWAY_WORLD, 'utf8'));
  let count = 0;
  for (const [seed, solids] of Object.entries(worlds)) {
    generate(+seed);
    for (let lane = -2.5; lane <= 2; lane += 0.25) {
      roundTrip(seed, solids, lane);
      count++;
    }
  }
  assert.ok(count > 0);
  console.log(count, 'Spillway quay round trips passed.');
} else {
  console.log('Skipped bath steps. Set SPILLWAY_WORLD to a populated worlds.json to run this check.');
}
