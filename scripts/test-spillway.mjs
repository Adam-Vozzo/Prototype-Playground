// Node >=22.18: node scripts/test-spillway.mjs
// Optional: SPILLWAY_WORLD=path/to/solids.json (an object mapping seed to view.solids).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { Runner, idle, step, tune } from '../src/prototypes/spillway/runner.ts';
import { neighbourhood } from '../src/prototypes/spillway/neighbourhood.ts';
import { body, sweep } from '../src/prototypes/spillway/collision.ts';
import {
  center,
  districts,
  finish,
  forks,
  gates,
  generate,
  hasIntake,
  layouts,
  height,
  hurdles,
  lips,
  shutterDepth,
  shutters,
  slabs,
  support,
  track,
  walls,
  yards,
} from '../src/prototypes/spillway/course.ts';

// The low service path requires two transverse runs, a vault and a jump.
// Use ordinary movement buttons, with a complete stop in forward movement
// when running across the alley. This is also a check against rail steering.
export function yardInput(yard, x, d, previousD, exit = yard.first.x) {
  const { side, first, last, reach, portal } = yard;
  const u = (x - first.x) * side,
    v = d - first.start;
  const q = first.start + portal + 1.5,
    lip = first.end - 0.88;
  const back = portal + 6.2;
  let forward = 1,
    across = 0;
  if (v < back + 1.09) {
    if (u < reach - 0.52) {
      across = 1;
      if (v > portal - 2.25 && u < reach - 1) forward = 0;
    }
  } else if (d < last.start + 6.74) {
    if (u > -reach + 0.58) {
      forward = 0;
      across = -1;
    }
  } else {
    const delta = side * (exit - x);
    if (Math.abs(delta) > 0.56) across = Math.sign(delta);
    if (Math.abs(delta) > 5.4) forward = 0;
  }
  return {
    forward,
    right: side * across,
    jump: [q, lip].some((j) => previousD < j && d >= j),
    held: [q, lip].some((j) => d >= j && d < j + 2.7),
    slide: false,
  };
}

// Hand-authored City 1 keyboard regression, also used in captures. Keep these
// timings independent of the generated route survey below so a changed first
// course cannot silently change the baseline. No mouse or changes to pose.
export function controls(d, previousD, route = 'wall', x) {
  for (const yard of yards) {
    if (d >= yard.first.start && d < yard.last.end) return yardInput(yard, x, d, previousD);
  }
  const offset = yards.reduce((a, t) => a + (d >= t.last.end ? t.last.end - t.first.start : 0), 0);
  d -= offset;
  previousD -= offset;
  const outside = route === 'steps';
  const jumps = [22, 63, 95.5, 126.4, 171.55, 257.55, 297.2, 316.2, 364.45, 450.45];
  if (outside) jumps.push(182.3, 375.2);
  const turns = [
    [4, 8.5, outside ? -1 : 1],
    [24, 29.7, outside ? 1 : -1],
    [113, 124, 1],
    [152, outside ? 155 : 156.5, outside ? 1 : -1],
    [outside ? 201 : 198, outside ? 214 : 216, 1],
    [219, 232, -1],
    [264, 273, 1],
    [281, 290, -1],
    [322, outside ? 328 : 335, 1],
    [outside ? 395 : 392, outside ? 406 : 407, -1],
    [423, 427, -1],
    [462, 466, -1],
  ];
  return {
    forward: 1,
    right: turns.find(([a, b]) => d >= a && d < b)?.[2] ?? 0,
    jump: jumps.some((j) => previousD < j && d >= j),
    held: jumps.some((j) => d >= j && d < j + 6.5),
    slide: [47, 239.55, 347.45, 439.45].some((g) => d >= g - 4 && d < g + 2),
  };
}

function run(route, hz, inputHz = hz, scenery = []) {
  const p = new Runner(scenery),
    contacts = [],
    steps = [],
    slots = new Set();
  const record = (name) => {
    contacts.push([name, p.time, p.d, p.x]);
    if (name === 'land' && support(p.x, p.d)?.step) steps.push(p.d);
  };
  let last = 0,
    keys;
  for (let frame = 0; frame < hz * 125 && !p.finished && !p.falls; frame++) {
    if (frame % (hz / inputHz) === 0) {
      keys = controls(p.d, last, route, p.x);
      last = p.d;
    }
    for (let tick = 0; tick < 1 / (hz * step); tick++) {
      p.tick(keys, record);
      keys.jump = false;
      for (const g of shutters) {
        if (p.d > g && p.d < g + shutterDepth && p.sliding) slots.add(g);
      }
    }
  }
  const at = `${route}, ${hz} Hz display, ${inputHz} Hz input at ${p.d.toFixed(2)} m, x ${p.x.toFixed(2)} m`;
  assert.ok(p.finished && p.d >= finish && !p.falls, at);
  assert.deepEqual([...slots], shutters, at);
  const count = (kind) => contacts.filter(([event]) => event === kind).length;
  assert.equal(count('kick'), route === 'wall' ? 2 : 0, at);
  assert.equal(count('mantle'), 1, at);
  assert.equal(steps.length, route === 'steps' ? 2 : 0, at);
  assert.equal(count('gate'), gates.length - 1, at);
  assert.equal(count('finish'), 1, at);
  const time = p.time;
  p.tick(keys, record);
  assert.equal(p.time, time);
  p.reset(true);
  assert.deepEqual(p, new Runner(scenery));
  return contacts;
}

const forward = { ...idle(), forward: 1 };
function until(p, done, input) {
  for (let i = 0; i < 10 / step && !done(); i++) p.tick(input, () => {});
  assert.ok(done(), `Did not reach expected state at ${p.d.toFixed(2)} m`);
}

function recovery() {
  const p = new Runner();
  // The original slide could cross every gap without jumping.
  until(p, () => p.falling > 0, { ...forward, slide: true });
  assert.equal(p.gate, 0);
  until(p, () => !p.falling, idle());
  assert.equal(p.d, 0);
  until(p, () => p.d >= 22, forward);
  p.tick({ ...forward, jump: true }, () => {});
  until(p, () => p.blocked, forward);
  assert.ok(Math.abs(p.d - shutters[0] + tune.radius) < 1e-6);
  assert.equal(p.speed, 0);
  until(p, () => p.d > shutters[0], { ...forward, slide: true });
  p.tick(forward, () => {});
  assert.ok(p.sliding, 'Releasing early must keep the head under the shutter');
  until(p, () => !p.sliding, forward);
  assert.ok(p.d >= shutters[0] + shutterDepth);
  const elapsed = p.time;
  until(p, () => p.falling > 0, forward);
  until(p, () => !p.falling, idle());
  assert.equal(p.falls, 2);
  assert.equal(p.d, gates[1]);
  assert.ok(p.grounded && p.time > elapsed && !p.speed);
  p.reset(true);
  assert.deepEqual(p, new Runner());
}

function coyote(delay) {
  const p = new Runner();
  until(p, () => !p.grounded, forward);
  for (let i = 1; i < delay; i++) p.tick(forward, () => {});
  p.tick({ ...forward, jump: true }, () => {});
  return p.vy > 0;
}

function buffer() {
  // Derive airtime from the actual arc, then press on either side of the window.
  function hops(second) {
    const p = new Runner(),
      events = [];
    for (let i = 0; i < 1 / step; i++) {
      p.tick({ ...idle(), jump: i === 0 || i === second }, (e) => events.push([e, i]));
    }
    return events;
  }
  const first = hops();
  const touchdown = first[1][1],
    edge = touchdown + 1 - Math.round(tune.buffer / step);
  assert.deepEqual(hops(edge - 1), first);
  assert.deepEqual(hops(edge + 1), [...first, ['jump', touchdown + 1]]);
}

function firstWall(mode) {
  // One approach, three decisions. Compare a late manual kick with no second
  // press and with deliberately dropping away from the wall.
  const p = new Runner(),
    wall = walls[0];
  let last = 0,
    kicks = 0,
    contact = 0;
  for (let i = 0; i < 56 / step && !p.falls && p.gate < 5; i++) {
    const keys = controls(p.d, last, 'wall', p.x);
    if (p.gate === 4) {
      keys.held = false;
      if (mode === 'manual' && last < wall.lip + 1.45 && p.d >= wall.lip + 1.45) keys.jump = true;
      if (mode === 'release' && p.d > wall.lip + 0.3) keys.slide = true;
    }
    last = p.d;
    p.tick(keys, (e) => {
      if (e === 'kick') kicks++;
    });
    if (p.wallRunning) {
      contact++;
      assert.ok(!keys.slide && Math.abs(Math.abs(p.x - wall.x) - tune.radius) < 1e-5);
    }
  }
  assert.ok(contact > 0);
  assert.equal(kicks, mode === 'manual' ? 1 : 0);
  if (mode === 'manual') assert.equal(p.gate, 5);
  else assert.ok(p.falls === 1 && p.gate === 4);
}

function retryWall(gate) {
  const p = new Runner();
  let previous = -1;
  for (let frame = 0; p.gate < gate && frame < 88 / step; frame++) {
    const keys = controls(p.d, previous, 'wall', p.x);
    previous = p.d;
    p.tick(keys, () => {});
  }
  assert.equal(p.gate, gate);
  p.reset();
  previous = p.d;
  let kicks = 0,
    landed = false;
  // The checkpoint faces the wall. Forward, slide and jump get to the next
  // landing. The player must steer again for the turn after that roof.
  for (let frame = 0; !landed && frame < 10 / step; frame++) {
    const keys = controls(p.d, previous, 'wall', p.x);
    keys.right = 0;
    previous = p.d;
    p.tick(keys, (e) => {
      if (e === 'kick') kicks++;
      if (e === 'land' && kicks) landed = true;
    });
  }
  assert.equal(kicks, 1);
  assert.ok(landed && !p.falls && !support(p.x, p.d)?.step);
}

function geometry() {
  const ramp = new Runner();
  while (ramp.d < 19 && ramp.time < 5) {
    ramp.tick(forward, () => {});
    assert.ok(
      Math.abs(ramp.y - height(track(ramp.d), ramp.d)) < 1e-6,
      'Feet should follow the grade across a seam',
    );
  }
  // Reverse course and jump. The slope rises past the feet between samples.
  const uphill = new Runner();
  let landed = false;
  for (let i = 0; i < 220; i++) {
    uphill.tick({ ...forward, forward: i < 130 ? 1 : -1, jump: i === 135 }, (e) => {
      if (e === 'land') landed = true;
    });
    assert.ok(uphill.y >= height(track(uphill.d), uphill.d) - 1e-6, 'Fell through a rising ramp');
  }
  assert.ok(landed && uphill.grounded);
  // Steering by the rounded distance readout used to stop the player dead
  // against the leading corner at 164.25 m. The flare guides either approach.
  for (const wall of walls) {
    const brush = new Runner();
    brush.d = wall.start - 4;
    brush.x = wall.x - wall.side * 0.08;
    brush.y = height(track(brush.d), brush.d);
    for (let i = 0; i < 120; i++) brush.tick(forward, () => {});
    assert.ok(brush.d > wall.start + 2 && brush.grounded && brush.speed > 6);
    assert.ok((brush.x - wall.x) * wall.side >= body.radius - 1e-5);
  }
  const ledge = { x: 0, y: 1.88, d: 2, width: 3, depth: 3, height: 3 };
  for (const mode of ['climb', 'tap', 'cancel', 'low roof']) {
    const boxes = [ledge];
    if (mode === 'low roof') boxes.push({ ...ledge, y: 3.55, height: 0.32 });
    const p = new Runner(boxes);
    let started = false,
      previous = 0;
    for (let i = 0; i < 150 && p.d < 4; i++) {
      const held = mode !== 'tap' && (mode !== 'cancel' || !started);
      p.tick({ ...forward, jump: i === 5, held: held && i >= 5 }, (e) => {
        if (e === 'mantle') started = true;
      });
      assert.ok(Math.abs(previous - p.y) < 0.26, 'discontinuous movement at the ledge');
      previous = p.y;
    }
    assert.equal(started, mode === 'climb' || mode === 'cancel');
    assert.ok(p.grounded && !p.mantling);
    if (mode === 'climb') assert.ok(p.d >= 4 && p.speed > 6 && p.y === ledge.y);
    else assert.ok(p.d <= ledge.d - body.radius + 1e-6 && p.y === 0);
  }

  const stairs = Array.from({ length: 4 }, (_, i) => ({
    ...ledge,
    d: 1 + 0.75 * i,
    y: (i + 1) * 0.24,
    depth: 0.75,
  }));
  const stairRun = new Runner(stairs);
  until(stairRun, () => stairRun.d >= 3.65, forward);
  assert.ok(stairRun.grounded && stairRun.y === 0.96);

  const ceiling = new Runner([{ ...ledge, d: -2, y: 2.55, height: 0.3, depth: 8 }]);
  let apex = 0;
  for (let i = 0; i < 70; i++) {
    ceiling.tick({ ...idle(), jump: i === 0 }, () => {});
    apex = Math.max(apex, ceiling.y);
  }
  assert.ok(Math.abs(apex + body.stand - 2.25) < 1e-6 && ceiling.grounded);

  const rail = { ...ledge, d: 1, y: 10, height: 15, depth: 0.01 };
  const thin = new Runner([rail]);
  for (let i = 0; i < 120; i++) thin.tick(forward, () => {});
  assert.ok(Math.abs(thin.d - 0.7) < 1e-6 && thin.speed === 0);
  // Force a sweep larger than the thickness of both the player and the rail.
  assert.ok(Math.abs(sweep([rail], 0, 0, 0, 0, 3, body.stand, false).time - 0.7 / 3) < 1e-6);

  const wall = { ...ledge, x: 1, d: -0.5, width: 0.3, y: 9, height: 15, depth: 8, dx: 0.14 };
  const side = new Runner([wall]);
  until(side, () => side.d >= 4, { ...forward, right: 1 });
  const expected = wall.x - wall.width / 2 + wall.dx * (side.d - wall.d) - body.radius * Math.hypot(wall.dx, 1);
  assert.ok(Math.abs(side.x - expected) < 1e-5 && side.vd > 1);
}

function rhythm() {
  const p = new Runner();
  const events = [];
  for (let i = 0; i < 400 && p.d < 23; i++) {
    p.tick({ ...forward, slide: p.d > 4, jump: i === 126, held: i >= 126 }, (e) => events.push(e));
  }
  assert.deepEqual(events, ['jump', 'land', 'jump']);
  assert.ok(p.speed >= 12 && p.speed <= tune.max + 0.01);
}
// The safe takeoff point depends on the physical alley, not the course preset.
// A wall crossing has its own kick timing and the outside step starts 4.25 m in.
export function takeoff(s) {
  if (walls.some((w) => w.lip === s.end)) return s.end - 1;
  const landing = slabs[slabs.indexOf(s) + 1];
  const gap = landing.start - s.end;
  return s.end - Math.max(0.45, Math.min(1, 5.6 - gap));
}

// Exercise generated layouts through public controls. Turn the view at no
// more than 2 rad/s while steering towards a point four metres down the roof.
export function seeded(seed, outside, scenery = [], layout) {
  generate(seed, layout);
  const p = new Runner(scenery);
  const vaults = hurdles.filter((h) => h.width > 5);
  const jumps = lips
    .filter((s) => !s.service)
    .map(takeoff)
    .concat(vaults.map((h) => h.start - 1.9));
  const slots = new Set(),
    climbed = new Set();
  if (outside) jumps.push(...slabs.filter((s) => s.step).map((s) => s.end - 1));
  let last = -1,
    kicks = 0,
    stairs = 0;
  function target(d) {
    const s = track(d);
    let x = center(s, Math.max(s.start, Math.min(d, s.end)));
    // Cross the broad apron to the shutter side before it divides. Reverse
    // that move on the exit, keeping the whole turn inside the view-rate cap.
    for (const { entry, run, back, exit } of forks) {
      if (s === entry) x += ((run.x - x) * (d - entry.start)) / (entry.end - entry.start);
      if (s === exit) x += ((center(back, back.end) - x) * (exit.end - d)) / (exit.end - exit.start);
    }
    if (hasIntake && d < 32)
      x += (outside ? -1 : 1) * Math.max(0, Math.min(4.5, (d - 3) * 0.69, (32 - d) * 0.62));
    for (const w of walls) {
      const tilt = Math.max(0, Math.min(1, (d - w.lip + 23) / 11, (w.end + 8 - d) / 8));
      x += tilt * w.side * (outside ? 2.5 : -4.3);
    }
    for (const h of hurdles) if (h.width < 5 && d > h.start - 7 && d < h.end + 3) x += Math.sign(x - h.x) * 1.3;
    return x;
  }
  // Long routes may cover 770 m before counting transverse yard runs.
  // Budget for those lateral metres while retaining a finite stall timeout.
  const limit = Math.max(125, finish / tune.run + 15 * yards.length);
  for (let i = 0; i < 30 * limit && !p.finished && !p.falls; i++) {
    const d = p.d;
    const yard = yards.find((t) => d >= t.first.start && d < t.last.end);
    const yaw = yard ? 0 : Math.atan2(target(d + 4) - p.x, 4);
    p.yaw += Math.max(-2 / 30, Math.min(2 / 30, yaw - p.yaw));
    const keys = yard
      ? yardInput(yard, p.x, d, last)
      : {
          ...forward,
          slide: shutters.some((g) => d > g - 4 && d < g + 2),
          jump: jumps.some((j) => last < j && d >= j),
          held: jumps.some((j) => d >= j && d < j + 6.5),
        };
    last = d;
    for (let t = 0; t < 4; t++) {
      p.tick(keys, (e) => {
        if (e === 'land' && support(p.x, p.d)?.step) stairs++;
        if (e === 'kick') kicks++;
        if (e === 'mantle') {
          const vault = vaults.find((h) => Math.abs(h.start - body.radius - p.d) < 0.01);
          if (vault) climbed.add(vault.start);
        }
      });
      keys.jump = false;
      for (const g of shutters) {
        if (p.d > g && p.d < g + shutterDepth && p.sliding) slots.add(g);
      }
    }
  }
  const district = districts.find((z) => z.start <= p.d && p.d < z.end);
  const message =
    `${layout ?? 'City'} seed ${seed} via ${outside ? 'steps' : 'walls'}, ` +
    `${district?.kind ?? (yards.some((t) => p.d >= t.first.start && p.d < t.last.end) ? 'yard' : 'fork')} ` +
    `at ${p.d.toFixed(2)} m, x ${p.x.toFixed(2)}, gate ${p.gate} after ${p.time.toFixed(1)} s`;
  assert.ok(p.finished && !p.falls, message);
  assert.equal(p.gate, gates.length - 1, message);
  assert.deepEqual([...slots], shutters, message);
  assert.equal(stairs, outside ? walls.length : 0, message);
  assert.equal(kicks, outside ? 0 : walls.length, message);
  assert.deepEqual(
    [...climbed],
    vaults.map((h) => h.start),
    message,
  );
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  recovery();
  const last = Math.floor(tune.grace / step);
  assert.ok(coyote(last) && !coyote(last + 1));
  buffer();
  geometry();
  rhythm();
  for (const choice of ['manual', 'miss', 'release']) firstWall(choice);
  retryWall(4);
  retryWall(7);
  console.log('Climb, collisions, recovery, shutter, timing, slide hops and wall controls passed.');
  for (const route of ['wall', 'steps']) {
    const baseline = run(route, 30);
    for (const hz of [60, 120]) {
      // Same taps grouped into different numbers of frames must reproduce exactly.
      assert.deepEqual(run(route, hz, 30), baseline);
      const events = run(route, hz);
      console.log(
        `${route} at ${hz} Hz finished in ${events.at(-1)[1].toFixed(2)} s. Fixed inputs match 30 Hz.`,
      );
    }
  }
  for (const layout of layouts)
    for (let seed = 1; seed <= 256; seed++) {
      seeded(seed, false, [], layout);
      seeded(seed, true, [], layout);
      // The inner edge of a side roof must stay outside every adjacent main slab.
      // Both edges are linear, so their closest point is at one of these endpoints.
      for (const t of neighbourhood())
        for (const s of slabs) {
          const a = Math.max(s.start, t.d),
            b = Math.min(s.end, t.d + t.depth);
          if (s.step || b <= a + 1e-7) continue;
          for (const d of [a, b]) {
            const gap = (t.x + t.dx * (d - t.d) - center(s, d)) * t.side - (t.width + s.width) / 2;
            assert.ok(Number.isFinite(gap) && gap > -1e-6, `seed ${seed} ${t.use} overlap at ${d} m`);
          }
        }
    }
  console.log('Both lines cleared on 256 seeds for each course layout before scenery.');
  if (process.env.SPILLWAY_WORLD) {
    const worlds = JSON.parse(readFileSync(process.env.SPILLWAY_WORLD, 'utf8'));
    for (const [id, solids] of Object.entries(worlds)) {
      assert.ok(Array.isArray(solids) && solids.length > 0);
      seeded(+id, false, solids);
      seeded(+id, true, solids);
      if (+id === 1)
        for (const route of ['wall', 'steps']) for (const hz of [30, 60, 120]) run(route, hz, hz, solids);
      console.log('Seed', id, 'passed with', solids.length, 'scenery colliders.');
    }
  }
}
