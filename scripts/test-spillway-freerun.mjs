// Node >=22.18: node scripts/test-spillway-freerun.mjs
// Set SPILLWAY_WORLD to the QA worlds.json to exercise both intake wings.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Runner, idle, tune } from '../src/prototypes/spillway/runner.ts';
import { body, top } from '../src/prototypes/spillway/collision.ts';
import {
  center,
  finish,
  gates,
  generate,
  hasIntake,
  height,
  shutters,
  shutterDepth,
  track,
  walls,
} from '../src/prototypes/spillway/course.ts';

const close = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-6, `${actual} != ${expected}`);
const noop = () => {};
const pad = { x: 64, d: -12, width: 32, depth: 24, height: 10, y: 0 };
const wall = { ...pad, d: -2, width: 18, depth: 4, y: 7 };

// Jump diagonally into a facade, then run parallel without holding into it.
// The camera can turn independently while the runner keeps the same footing.
function wallRun(box, x, d, nx, nd, direction, assisted = false) {
  const tx = -nd * direction,
    td = nx * direction;
  const p = new Runner([pad, box]);
  Object.assign(p, {
    x: x + nx * (body.radius + 0.05),
    d: d + nd * (body.radius + 0.05),
    vx: tx * 7 - nx * 2,
    vd: td * 7 - nd * 2,
    yaw: Math.atan2(tx, td),
  });
  const events = [];
  const record = (event) => events.push(event);
  for (let i = 0; i < 20; i++) p.tick({ ...idle(), forward: 1, jump: i === 0, held: assisted }, record);
  assert.ok(p.wallRunning);
  close(p.kickSide, direction);
  close((p.x - x) * nx + (p.d - d) * nd, body.radius);
  p.yaw += Math.PI;
  close(p.kickSide, -direction);
  for (let i = 0; i < 40 && !events.includes('kick'); i++)
    p.tick({ ...idle(), forward: -1, jump: !assisted, held: assisted }, record);
  assert.deepEqual(events, ['jump', 'kick']);
  assert.ok(!p.wallRunning && p.vy > 0 && p.vx * tx + p.vd * td > 11);
  close(p.vx * nx + p.vd * nd, 5.65);
}
for (const direction of [-1, 1]) {
  wallRun(wall, wall.x, wall.d, 0, -1, direction);
  wallRun(wall, wall.x, wall.d + wall.depth, 0, 1, direction, true);
  const angled = { ...wall, x: 53, d: -5, depth: 10, dx: 2, width: 2 };
  wallRun(angled, 64, 0, 1 / Math.sqrt(5), -2 / Math.sqrt(5), direction);
}

// Looking directly at the wall while strafing makes camera roll zero,
// even though the runner is in contact. Steering away releases the wall.
{
  const p = new Runner([pad, wall]);
  Object.assign(p, { x: wall.x, d: wall.d - body.radius, vx: 7 });
  p.tick({ ...idle(), right: 1, jump: true }, noop);
  assert.ok(p.wallRunning);
  close(p.kickSide, 0);
  p.tick({ ...idle(), forward: -1 }, noop);
  assert.ok(!p.wallRunning);
}

// At a glancing corner the expanded collision planes extend beyond the wall.
// A queued jump can only kick if the runner's side reaches the real face.
for (const x of [wall.x, wall.x + wall.width / 2 + 0.1]) {
  const p = new Runner([wall]);
  Object.assign(p, { x, d: wall.d - body.radius - 0.01, y: 1, grounded: false, vx: 7, vd: 3 });
  const events = [];
  p.tick({ ...idle(), jump: true }, (e) => events.push(e));
  assert.deepEqual(events, x === wall.x ? ['kick'] : []);
}

for (const [vx, vd] of [
  [8, 0],
  [-8, 0],
  [0, -8],
  [6, -6],
  [-10, 10],
]) {
  const p = new Runner([pad]);
  Object.assign(p, { x: pad.x, y: 0.02, grounded: false, vy: -10, vx, vd });
  const events = [];
  for (let i = 0; i < 2; i++) p.tick({ ...idle(), slide: true, held: true }, (e) => events.push(e));
  assert.deepEqual(events, ['land', 'jump']);
  close(p.vx * vd - p.vd * vx, 0);
  assert.ok(p.vx * vx + p.vd * vd > 0 && p.speed > 8 && p.speed <= tune.max + 1e-6);
}

// The far foot placement on a downhill roof is lower than the leading edge.
{
  const slope = { ...pad, d: 2, depth: 6, y: 2.1, dy: -0.36 };
  const p = new Runner([pad, slope]);
  p.x = pad.x;
  const events = [];
  for (let i = 0; i < 150 && p.d < 4; i++) {
    p.tick({ ...idle(), forward: 1, jump: i === 5, held: true }, (e) => events.push(e));
    if (p.d >= slope.d) assert.ok(p.y >= top(slope, p.d) - 1e-6);
  }
  assert.ok(events.includes('mantle') && p.grounded && p.d >= 4);
}

const gate = gates[1];
const level = height(track(gate), gate);
for (const offset of [-4, 6]) {
  const roof = { ...pad, d: gate, depth: 9, dx: 0.5, dy: -0.18, y: level + offset };
  const canopy = { ...roof, depth: 1, height: 0.3, y: roof.y + 1.5 };
  const pit = { ...roof, x: -pad.x, y: level - 8 };
  const p = new Runner([roof, canopy, pit]);
  Object.assign(p, { x: roof.x, d: gate, y: roof.y, yaw: 0.45 });
  for (let i = 0; i < 60 && !p.gate; i++) p.tick({ ...idle(), forward: 1 }, noop);
  assert.ok(p.gate === 1 && p.d >= gate + canopy.depth + body.radius - 1e-5);
  const pose = () => [p.x, p.d, p.y, p.yaw, p.groundGrade];
  const saved = pose();
  close(p.y, top(roof, p.d));
  p.reset();
  assert.deepEqual(pose(), saved);
  assert.ok(p.grounded && !p.speed && !p.tucked);
  Object.assign(p, { x: pit.x, y: top(pit, p.d), yaw: -1 });
  p.tick(idle(), noop);
  assert.equal(p.falls, 1, 'A deep landing on scenery must still recover');
  for (let i = 0; i < 50 && p.falling; i++) p.tick(idle(), noop);
  assert.deepEqual(pose(), saved);
  p.reset(true);
  assert.deepEqual(p, new Runner([roof, canopy, pit]));
}

const apron = track(finish);
for (const x of [pad.x, center(apron, finish)]) {
  const platform = { ...pad, x, d: finish - 2, y: apron.y + 2 };
  const p = new Runner([platform]);
  Object.assign(p, { x, d: finish, y: platform.y });
  p.tick(idle(), noop);
  assert.ok(!p.finished);
}
const p = new Runner();
Object.assign(p, { x: center(apron, finish), d: finish, y: height(apron, finish) });
p.tick(idle(), noop);
assert.ok(p.finished);
console.log(
  'Transverse and angled wall kicks, slide hops, sloped mantles, alternate retries and finish bounds passed.',
);

// Run out to the high garden or the low steps, retry inside the gallery,
// then return to the street and check the next normal checkpoint.
function intake(solids, side) {
  const p = new Runner(solids);
  const jumps = side < 0 ? [22, 55] : [];
  let last = -1,
    retried = false;
  for (let i = 0; i < 2000 && p.gate < 2 && !p.falls; i++) {
    const d = p.d;
    const target = side * Math.max(0, Math.min(14.5, 1.1 * d + 2.4, 14.5 - 1.5 * (d - 62)));
    p.yaw = Math.atan2(target - p.x, 4);
    const jump = jumps.some((j) => last < j && d >= j);
    const held = jumps.some((j) => d >= j && d < j + 5);
    p.tick({ ...idle(), forward: 1, jump, held }, noop);
    last = d;
    if (p.gate === 1 && !retried) {
      p.reset();
      assert.ok(p.x * side > 13 && p.grounded && !p.speed);
      retried = true;
    }
  }
  assert.ok(retried && !p.falls && p.gate === 2);
  p.reset();
  close(p.x, center(track(gates[2]), gates[2]));
  close(p.d, gates[2]);
}
// Replay two early taps at keyboard cadence. These are intentionally short
// presses, separated from takeoff by enough frames to release Space.
function keyboard(solids) {
  const p = new Runner(solids);
  const events = [];
  function frame(right, forward, jump, held, slide = false) {
    const keys = { ...idle(), right, forward, jump, held, slide };
    p.tick(keys, (e) => events.push(e));
    keys.jump = false;
    p.tick(keys, (e) => events.push(e));
  }
  return { p, events, frame };
}
function climbTap(solids) {
  const { p, events, frame } = keyboard(solids);
  // Enter the west garden sideways. Start a climb after 200 ms of contact
  // and tap again 400 ms later while the climb still owns the controller.
  let left = true,
    start = Infinity;
  for (let i = 0; i < 420 && p.d < 32 && !p.falls; i++) {
    if (p.x < -4) left = false;
    if (p.d >= 22 && p.ledge && p.vx === 0 && !Number.isFinite(start)) start = i + 12;
    const t = i - start;
    // The straight jump lands against the nearest column plinth. Round
    // its left edge once we have confirmed contact with the next roof.
    const pastGap = p.grounded && p.d >= 26.6 && p.x > -9.5;
    frame(
      left || pastGap || (p.d >= 22 && (t < 0 || p.d < 23.45)) ? -1 : 0,
      p.d < 22 || t >= 0 ? 1 : 0,
      t === 0 || t === 24,
      (t >= 0 && t < 17) || (t >= 24 && t < 31),
    );
  }
  assert.deepEqual(events.slice(0, 4), ['jump', 'mantle', 'jump', 'land']);
  assert.ok(!p.falls && p.grounded && p.d >= 32);
}

function wallTap(solids, w, seed) {
  // Tap again a quarter-second after takeoff, on the painted face but
  // before a kick would carry the player safely across the channel.
  const { p, events, frame } = keyboard(solids);
  p.gate = gates.findLastIndex((g) => g < w.lip);
  p.reset();
  let start = Infinity;
  for (let i = 0; i < 480 && !p.falls && !(p.d > w.end + 3 && p.grounded); i++) {
    if (p.d >= w.lip - 2 && !Number.isFinite(start)) start = i;
    const t = i - start;
    const slide = shutters.some((d) => p.d > d - 3 && p.d <= d + shutterDepth);
    frame(0, 1, t === 0 || t === 15, (t >= 0 && t < 5) || (t >= 15 && t < 20), slide);
  }
  assert.ok(
    !p.falls && p.d > w.end + 3 && p.grounded && events.includes('kick'),
    `Seed ${seed}, wall at ${w.lip} m`,
  );
}
if (process.env.SPILLWAY_WORLD) {
  const worlds = JSON.parse(readFileSync(process.env.SPILLWAY_WORLD, 'utf8'));
  let climbs = 0,
    kicks = 0;
  for (const [id, solids] of Object.entries(worlds)) {
    generate(+id);
    for (const wall of walls) {
      wallTap(solids, wall, id);
      kicks++;
    }
    if (hasIntake) {
      climbTap(solids);
      for (const side of [-1, 1]) intake(solids, side);
      climbs++;
    }
  }
  assert.ok(kicks > 0);
  assert.ok(!worlds[1] || climbs > 0, 'Missing reference intake');
  console.log(
    `Early taps passed on ${kicks} walls. Climb, both wings and retries passed on ${climbs} intakes.`,
  );
}
