// Node >=22.18. The full QA pass supplies the city's rendered collision shapes.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as c from '../src/prototypes/spillway/course.ts';
import { boostPads } from '../src/prototypes/spillway/boosts.ts';
import { planYard } from '../src/prototypes/spillway/service.ts';
import { neighbourhood } from '../src/prototypes/spillway/neighbourhood.ts';
import { Runner, idle, step, tune } from '../src/prototypes/spillway/runner.ts';
import { CollisionWorld, top, floor, body } from '../src/prototypes/spillway/collision.ts';
import { takeoff } from './test-spillway.mjs';

const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, a + ' differs from ' + b);

// Probe the real frame edges, ignoring the runner's forgiving heel radius.
function survey(scenery) {
  const world = new CollisionWorld(scenery);
  const pads = boostPads();
  assert.ok(pads.length >= 3);
  let last = -Infinity;
  for (const p of pads) {
    const at = `${c.layout} ${c.seed} ${p.route} at ${p.d}`;
    assert.ok(p.d > last && p.width > 1.2 && p.depth > 2.9, at);
    last = p.d + p.depth;
    for (const d of [p.d, p.d + p.depth / 2, p.d + p.depth]) {
      const y = p.y + p.dy * (d - p.d);
      const near = world.near(d);
      for (const x of [p.x - p.width / 2, p.x, p.x + p.width / 2]) {
        const s = floor(near, x, d, y + 0.025);
        const inside = (b) =>
          d >= b.d && d <= b.d + b.depth && Math.abs(x - b.x - (b.dx ?? 0) * (d - b.d)) <= b.width / 2;
        assert.ok(s && inside(s) && Math.abs(top(s, d) - y) < 1e-5, at);
        assert.ok(
          !near.some((b) => inside(b) && top(b, d) > y + 0.025 && top(b, d) - b.height < y + body.stand),
          at,
        );
      }
    }
  }
  return pads;
}

function timing() {
  c.generate(1);
  const pad = boostPads().find((p) => p.route === 'wall');
  // Extend the wall at its own height so expiry is independent of re-entry.
  const make = () =>
    Object.assign(
      new Runner([{ x: pad.x, d: pad.d + pad.depth, y: pad.y, width: 4, depth: 50, height: 0.5 }]),
      { x: pad.x, d: pad.d, y: pad.y, groundGrade: 0, yaw: 0, vd: tune.run },
    );
  const forward = { ...idle(), forward: 1 };
  const unboosted = (e) => assert.notEqual(e, 'boost');
  for (const pose of [
    { vd: 0 },
    { vd: -tune.run },
    { vx: tune.run, vd: 3 },
    { x: pad.x + pad.width / 2 + 0.05 },
    { y: pad.y + 0.25, grounded: false, vy: 4 },
  ]) {
    const p = Object.assign(make(), pose);
    p.tick(forward, unboosted);
    assert.equal(p.boost, 0);
  }
  function launch() {
    const p = make();
    let hits = 0;
    p.tick(forward, (e) => {
      if (e === 'boost') hits++;
    });
    assert.equal(hits, 1);
    close(p.speed, tune.boostMax);
    assert.ok(p.speed > tune.max);
    return p;
  }
  const p = launch();
  const ticks = Math.round(tune.boostDuration / step);
  for (let i = 1; i <= ticks; i++) {
    const previous = p.speed;
    p.tick({ ...forward, jump: i === ticks - 40 }, unboosted);
    close(p.boost, 1 - i / ticks);
    if (i <= (ticks * 2) / 3) close(p.speed, tune.boostMax);
    assert.ok(p.speed <= previous + 1e-6 && previous - p.speed < 0.2);
  }
  assert.ok(!p.grounded);
  close(p.speed, tune.max);
  // Re-crossing a spent pad cannot restart the timer, even after expiry.
  Object.assign(p, { x: pad.x, d: pad.d, y: pad.y, grounded: true, vy: 0 });
  p.tick(forward, unboosted);
  for (const all of [false, true]) {
    const retry = launch();
    retry.reset(all);
    assert.equal(retry.boost, 0);
    assert.equal(retry.speed, 0);
  }
  const brake = launch();
  brake.tick({ ...forward, forward: -1 }, unboosted);
  assert.ok(brake.speed < tune.max);
  const fall = launch();
  fall.y -= 30;
  fall.tick(forward, unboosted);
  assert.ok(fall.falling > 0 && fall.boost === 0 && fall.speed <= tune.max);
}

// Start at a real checkpoint. After that only keyboard and camera inputs
// may change. Confirm the runner gets back onto safe ground beyond the pad.
function traverse(pad, scenery, hz) {
  const p = new Runner(scenery),
    style = pad.route,
    begin = c.gates.findLastIndex((d) => d < pad.d);
  p.gate = style === 'garden' ? 0 : begin;
  p.reset();
  p.yaw = 0;
  const zone = c.districts.find((z) => pad.d > z.start && pad.d < z.end);
  const wall = c.walls.find((w) => w.lip < pad.d && w.end > pad.d);
  const fork = c.forks.find((q) => q.entry.start < pad.d && q.exit.end > pad.d);
  const yard = c.yards.find((q) => q.first.start < pad.d && q.last.end > pad.d),
    model = yard && planYard(yard);
  let prev = p.d - 1,
    tap = false,
    turn = false,
    boost = 0;
  for (let f = 0; f < 12 * hz && !p.falls; f++) {
    const { d, x } = p;
    const keys = { ...idle(), forward: 1 };
    function aim(target, advance = 3) {
      p.yaw = Math.atan2(target - x, advance);
    }
    function jump(...list) {
      keys.jump = list.some((n) => prev < n && n <= d);
    }
    if (style === 'garden') {
      const target =
        d < 43 ? -Math.min(14.5, 1.1 * d + 2.4) : d < 62 ? pad.x : Math.min(0, pad.x + 1.35 * (d - 61.6));
      aim(target, 4);
      jump(22, 55.3);
    }
    if (style === 'wall') {
      const q = wall.side * (x - wall.x) - 5,
        v = d - wall.lip;
      if (!turn && q <= -8.73) turn = true;
      if (!turn) {
        keys.forward = 0;
        keys.right = -wall.side;
        if (q <= -2.7 && !tap) keys.jump = tap = true;
      } else if (v >= -12 && v < 4) aim(pad.x, 2.35);
      else if (v >= 4) {
        const ahead = d + 5,
          s = c.track(ahead);
        aim(c.center(s, Math.min(s.end, Math.max(s.start, ahead))), 5);
      }
    }
    if (style === 'viaduct') {
      const [cut, mid, back] = fork.shortcut;
      if (d < cut.end - 4) aim(c.center(cut, Math.max(cut.start, d + 2)), 2);
      else if (d < mid.end - 3) aim(pad.x, 3);
      else aim(c.center(back, Math.max(d + 5, back.start)), 5);
      jump(cut.end - 0.5, mid.end - 3.4);
    }
    if (style === 'roofs') {
      const s = c.track(zone.start + 1),
        mid = c.track(pad.d),
        landing = c.track(zone.end - 1);
      if (d < s.end - 3) aim(c.center(s, d + 3) + zone.side * 2.15, 3);
      else if (d < pad.d) aim(pad.x, 3);
      else aim(c.center(landing, Math.max(landing.start, Math.min(landing.end, d + 6))), 6);
      jump(takeoff(s), mid.end - 4.5);
    }
    if (style === 'yard') {
      const { first, side, portal } = yard,
        { port, back, ramp, seam, beyond } = model;
      const v = d - first.start;
      if (v < back - 0.1) aim(first.x + port * side, 1.8);
      else if (v < ramp - 0.4) aim(first.x + (port + 1.9) * side, 1.4);
      else if (v < seam - 4.58) aim(first.x + (yard.late ? -0.55 : -2.2) * side, 3.9);
      else if (v < seam - 2.5 && Math.abs(x - pad.x) > 0.76) aim(pad.x, Math.max(0, seam - 3.93 - v));
      else if (v < beyond + 5.8) aim(pad.x, 1.35);
      // Look through the slot to the next district. Some yards end in a
      // sharp turn and the launch can carry right over their exit ramp.
      else aim(c.center(c.track(d + 8), d + 8), 8);
      jump(first.start + portal - 1.9, first.start + back - 3.45, first.start + ramp - 0.21);
    }
    prev = d;
    for (let j = 0; j < 1 / (hz * step); j++) {
      p.tick(keys, (e) => {
        if (e === 'boost') {
          boost++;
          close(p.speed, tune.boostMax);
          assert.ok(p.d >= pad.d && p.d <= pad.d + pad.depth);
        }
      });
      keys.jump = false;
    }
    if (boost && p.grounded && p.d - pad.d > 15) break;
    if (p.d > pad.d + 60) break;
  }
  assert.ok(
    boost === 1 && !p.falls && p.grounded && p.d - pad.d > 15,
    `${c.layout} ${c.seed} ${style} pad at ${pad.d} (${hz} Hz), reached ${p.d} with ${boost} boosts`,
  );
}

timing();
let fitted = 0,
  runs = 0;
const play = (pad, solids) => {
  for (const hz of [30, 60, 120]) {
    traverse(pad, solids, hz);
    runs++;
  }
};
for (const layout of c.layouts)
  for (let seed = 1; seed <= 256; seed++) {
    c.generate(seed, layout);
    const extras = c.hasIntake
      ? neighbourhood()
          .filter((t) => t.d < 74 && t.side < 0)
          .map((t) => ({ ...t, height: 0.53 }))
      : [];
    const pads = survey(extras);
    fitted += pads.length;
    // Reaching the crown of a wall requires the gantry, which is only
    // present in the populated snapshots below.
    for (const pad of pads) if (pad.route !== 'wall') play(pad, extras);
  }
if (process.env.SPILLWAY_WORLD) {
  const worlds = JSON.parse(readFileSync(process.env.SPILLWAY_WORLD, 'utf8'));
  for (const [seed, solids] of Object.entries(worlds)) {
    c.generate(+seed);
    for (const pad of survey(solids)) play(pad, solids);
  }
}
console.log(
  `Boost timing and fit passed for ${fitted} pads. ${runs} successful approaches and landings at 30, 60 and 120 Hz.`,
);
