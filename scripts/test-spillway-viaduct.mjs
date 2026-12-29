import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Runner, idle, step } from '../src/prototypes/spillway/runner.ts';
import { center, forks, generate, height } from '../src/prototypes/spillway/course.ts';
// Reuse the populated City worlds captured by qa-spillway.mjs.
const worlds = JSON.parse(
  readFileSync(process.env.SPILLWAY_WORLD || 'spillway.local/inspection/worlds.json', 'utf8'),
);
function cross(f, scenery, hz, path) {
  const crossing = path !== 'direct';
  const {
    run,
    entry,
    side,
    shortcut: [cut, middle, back],
  } = f;
  const p = new Runner(scenery);
  const a = run.start + 3.8,
    b = run.end - 8.5;
  const x0 = center(run, a) - side * 4.32,
    x1 = center(cut, b) + side * 4.32;
  // Start at the fork checkpoint. Every subsequent metre is covered by
  // forward input and bounded camera turns, including the pivot off the stairs.
  const begin = entry.start + 3;
  Object.assign(p, { d: begin, x: entry.x, y: height(entry, begin), groundGrade: entry.dy, yaw: 0 });
  function aim(d) {
    if (!crossing && d < cut.end) return center(cut, Math.max(cut.start, d));
    if (!crossing && d < back.start) return middle.x;
    if (d < a - 1) return center(run, Math.max(run.start, d)) - 3.34 * side;
    if (d <= b) {
      const u = Math.max(0, (d - a) / (b - a));
      return x0 + (x1 - x0) * (u - 0.091 * Math.sin(2 * Math.PI * u));
    }
    if (d < b + 3.6) return x1 + ((center(cut, b + 3.6) - x1) * (d - b)) / 3.6;
    if (d < back.start) return middle.x;
    return center(back, d);
  }
  let contacted = false,
    steps = 0,
    previous = p.d,
    landed = false,
    jumpCount = 0;
  const jumps = [cut.end - 0.48, middle.end - 0.6];
  if (path === 'hop') jumps.push(run.start + 0.17);
  for (let i = 0; i < 14 * hz && !p.falls; i++) {
    const d = p.d;
    const ahead = 1.53;
    const diff = Math.atan2(aim(d + ahead) - p.x, ahead) - p.yaw;
    p.yaw += Math.max(-3.9 / hz, Math.min(3.9 / hz, diff));
    const keys = {
      ...idle(),
      forward: 1,
      jump: jumps.some((k) => d >= k && previous < k),
      held: jumps.some((k) => d >= k && d < k + 3),
    };
    previous = d;
    for (let j = 0; j < 1 / (hz * step); j++) {
      const y = p.y;
      p.tick(keys, (e) => {
        if (e === 'jump') jumpCount++;
      });
      keys.jump = false;
      if (p.grounded && p.d < a && p.y - y > 0.035) steps++;
      if (p.grounded && Math.abs((a + b) / 2 - p.d) < 0.3 && Math.abs(p.y - height(run, p.d) - 1.67) < 0.01)
        contacted = true;
      if (p.grounded && p.d > back.start && Math.abs(p.y - height(back, p.d)) < 0.02) landed = true;
    }
    if (landed) break;
  }
  return { contacted, landed, steps, jumpCount, falls: p.falls, d: p.d };
}

let count = 0;
for (const [seed, scenery] of Object.entries(worlds)) {
  generate(+seed);
  for (const fork of forks)
    for (const hz of [30, 60, 120])
      for (const path of ['stairs', 'hop', 'direct']) {
        const result = cross(fork, scenery, hz, path);
        const detail = `Seed ${seed}, ${path} at ${hz} Hz, ${result.d.toFixed(2)} m`;
        assert.equal(result.falls, 0, detail);
        assert.ok(result.landed, detail);
        assert.equal(result.contacted, path !== 'direct', detail);
        if (path === 'stairs') assert.ok(result.steps >= 4, detail);
        assert.equal(result.jumpCount, path === 'hop' ? 3 : 2, detail);
        count++;
      }
}
assert.ok(count, 'Missing fork scenery.');
console.log(`${count} viaduct stair, hop and direct shortcut runs passed at 30/60/120 Hz.`);
