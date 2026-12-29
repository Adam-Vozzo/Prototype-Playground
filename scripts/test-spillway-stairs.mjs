// Use the populated worlds captured by scripts/qa-spillway.mjs. Both
// generations of the arcade may occur on either side of the main roof.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Runner, idle, step } from '../src/prototypes/spillway/runner.ts';
import { center, districts, generate, height, track } from '../src/prototypes/spillway/course.ts';

function ascend(seed, zone, solids, path) {
  const mantle = path !== 'loggia';
  const d = zone.start,
    s = track(d + 1),
    origin = center(s, d),
    side = -zone.side;
  const p = new Runner(solids);
  const events = [];
  // Start on the ordinary street, transfer to the upper court, climb
  // both flights, then choose either a level exit or the higher handhold.
  p.d = d + 1;
  p.x = origin + side * 3;
  p.y = height(s, p.d);
  p.yaw = 0;
  let phase = 0,
    jumped = false,
    rises = 0;
  const turn = mantle ? 8.92 : 12.27;
  for (let frame = 0; frame < 300 && !p.falls; frame++) {
    const u = side * (p.x - origin),
      t = p.d - d;
    if (phase === 0 && u >= 18.05) phase++;
    if (phase === 1 && t >= 6.92) phase++;
    if (phase === 2 && u <= turn + 0.54) phase++;
    if (phase === 3 && t >= 13 && p.grounded) break;
    const jump = phase === 3 && mantle && t >= 10 && !jumped;
    jumped ||= jump;
    const keys = {
      ...idle(),
      right: phase === 0 ? side : phase === 2 ? -side : 0,
      forward: phase % 2,
      jump,
      held: jumped,
    };
    for (let i = 0; i < 1 / (30 * step); i++) {
      const previous = p.y;
      p.tick(keys, (e) => {
        if (e !== 'gate') events.push(e);
      });
      keys.jump = false;
      if ((phase === 1 || phase === 2) && p.grounded && p.y > previous + 0.1) rises++;
    }
  }
  const label = 'Seed ' + seed + ', ' + path + ' at ' + p.d.toFixed(2) + ' m, x ' + p.x.toFixed(2);
  assert.ok(p.grounded && !p.falls && p.d >= d + 13, label);
  assert.equal(rises, 28, label);
  assert.deepEqual(events, mantle ? ['jump', 'mantle'] : [], label);
  assert.ok(p.y - height(s, d) > (mantle ? 6.45 : 4.0), label);
  if (!mantle) return;

  // Turn across the service grating or carry a little farther and drop
  // through the open side of the lantern onto the running deck below.
  const bridge = path === 'bridge';
  const limit = bridge ? 17 : 18.8;
  events.length = 0;
  for (let frame = 0; frame < 135 && !p.falls; frame++) {
    const u = side * (p.x - origin),
      t = p.d - d;
    if (bridge ? u < -8 : events.includes('land')) break;
    const keys = t < limit ? { ...idle(), forward: 1 } : { ...idle(), right: -side };
    for (let i = 0; i < 1 / (30 * step); i++) p.tick(keys, (e) => events.push(e));
  }
  const exit = label + ' to ' + p.x.toFixed(2) + ', ' + p.d.toFixed(2);
  assert.ok(p.grounded && !p.falls, exit);
  assert.deepEqual(events, bridge ? [] : ['land'], exit);
  if (bridge) {
    assert.ok(side * (p.x - origin) < -8, exit);
    assert.ok(p.y - height(s, d) > 6.45, exit);
  } else {
    assert.ok(Math.abs(p.y - height(track(p.d), p.d)) < 0.005, exit);
  }
}
const path = process.env.SPILLWAY_WORLD || 'spillway.local/inspection/worlds.json';
const worlds = Object.entries(JSON.parse(readFileSync(path, 'utf8')));
let count = 0;
for (const [id, solids] of worlds) {
  generate(+id);
  for (const zone of districts.filter((z) => z.kind === 'arcade')) {
    for (const path of ['loggia', 'bridge', 'drop']) ascend(id, zone, solids, path);
    count++;
  }
}
assert.ok(count, 'Missing populated arcade districts.');
console.log(
  'Reached the gallery, crossed the grating and dropped through the skylight in ' +
    count +
    ' arcades on ' +
    worlds.length +
    ' courses.',
);
