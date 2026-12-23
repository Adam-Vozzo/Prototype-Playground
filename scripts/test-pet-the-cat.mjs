// node scripts/test-pet-the-cat.mjs (Node 22.18+)
// The browser's skeleton must match the one the cat was sculpted on, its paws must stay put, and it
// must take being stroked like a cat: head steady, purring only while there's something to purr about.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { Vector3 } from 'three';
import { Brain } from '../src/prototypes/pet-the-cat/brain.ts';
import { Body, Path, POSES } from '../src/prototypes/pet-the-cat/body.ts';
import { groundAt } from '../src/prototypes/pet-the-cat/ground.ts';
import { flattenPose, LEG, LEGS, Rig } from '../src/prototypes/pet-the-cat/rig.ts';

const raw = gunzipSync(readFileSync(new URL('../src/prototypes/pet-the-cat/cat.bin', import.meta.url)));
const data = JSON.parse(raw.subarray(4, 4 + raw.readUInt32LE(0)).toString());
const want = JSON.parse(readFileSync(new URL('../tools/cat/poses.check.json', import.meta.url)));
const rig = new Rig(data);

for (const name of POSES) {
  rig.solve(flattenPose(data.poses[name]));
  const off = (a, b) => Math.max(...b.map((v, i) => Math.abs(v - a[i])));
  assert.ok(off(rig.X, want[name].X) < 0.002, `${name}: joints are ${off(rig.X, want[name].X)} cm out`);
  assert.ok(off(rig.R, want[name].R) < 0.0002, `${name}: bones are turned ${off(rig.R, want[name].R)}`);
}
console.log('ok  the browser skeleton matches the sculpted one in', POSES.join(', '));

// Every pose can be reached from every other, and arriving means matching it.
for (const a of POSES)
  for (const b of POSES) {
    const body = new Body(data);
    body.set(a);
    body.go(b);
    for (let i = 0; i < 60 * 8 && !body.settled; i++) body.update(1 / 60);
    assert.ok(body.settled, `${a} → ${b} never finished`);
    const goal = flattenPose(data.poses[b]);
    assert.ok(body.pose.every((v, i) => Math.abs(v - goal[i]) < 1e-3), `${a} → ${b} ended somewhere else`);
  }
console.log('ok  every pose leads to every other');

/** Walk a path and measure how far planted paws slide, how sharply they jump, and where the cat ends up. */
function walk(points, cruise, stop, hz = 60) {
  const body = new Body(data), path = new Path(points), start = path.at(0);
  body.place(start.x - Math.sin(start.a) * 5.8, start.z - Math.cos(start.a) * 5.8, start.a);
  let done = false, slide = 0, float = 0, leap = 0, short = 0, beats = 0, t = 0, worst = '';
  body.follow(path, cruise, stop, () => (done = true));
  const paws = () => {
    const c = Math.cos(body.heading), s = Math.sin(body.heading), g = groundAt(body.x, body.z);
    return [0, 1, 2, 3].map((i) => {
      const o = LEGS + i * LEG, x = body.pose[o], y = body.pose[o + 1], z = body.pose[o + 2];
      const wx = body.x + x * c + z * s, wz = body.z - x * s + z * c;
      return { x: wx, z: wz, up: y + g - groundAt(wx, wz), planted: !body.feet[i].swing };
    });
  };
  let was = paws();
  while (!done && t < 30) {
    body.update(1 / hz);
    t += 1 / hz;
    if (done) break;
    const now = paws();
    rig.solve(body.pose);
    ['toeFL', 'toeFR', 'toeHL', 'toeHR'].forEach((n, i) => {
      const b = rig.id[n] * 3, o = LEGS + i * LEG;
      const off = Math.hypot(...[0, 1, 2].map((k) => rig.X[b + k] - body.pose[o + k]));
      if (now[i].planted && off > short) { short = off; worst = `${n} at ${t.toFixed(2)} s, paw ${body.pose[o + 2].toFixed(1)}, speed ${body.speed.toFixed(0)}`; }
    });
    beats = body.phase / t;
    now.forEach((p, i) => {
      const d = Math.hypot(p.x - was[i].x, p.z - was[i].z);
      if (p.planted && was[i].planted) { slide = Math.max(slide, d); float = Math.max(float, Math.abs(p.up - 1.3)); }
      leap = Math.max(leap, d * hz);
    });
    was = now;
  }
  const end = path.at(path.length), nose = { x: body.x + Math.sin(body.heading) * 5.8, z: body.z + Math.cos(body.heading) * 5.8 };
  return { t, done, slide, float, leap, short, beats, worst, miss: Math.hypot(nose.x - end.x, nose.z - end.z), path };
}
for (const [what, pts, v, stop] of [
  ['strolls in', [{ x: 60, z: -150 }, { x: 40, z: -80 }, { x: 5, z: -40 }, { x: 0, z: 6 }], 64, true],
  ['trots out', [{ x: 0, z: 6 }, { x: 12, z: 20 }, { x: 34, z: 14 }, { x: 44, z: -20 }, { x: 66, z: -200 }], 130, false],
  ['bolts', [{ x: 0, z: 6 }, { x: 40, z: 0 }, { x: 66, z: -200 }], 175, false],
]) {
  const r = walk(pts, v, stop);
  assert.ok(r.done, `${what}: never got there`);
  assert.ok(r.slide < 0.05, `${what}: a planted paw slid ${r.slide.toFixed(2)} cm in a frame`);
  assert.ok(r.float < 0.05, `${what}: a planted paw hung ${r.float.toFixed(2)} cm off the floor`);
  assert.ok(r.short < (v < 90 ? 0.6 : 1.2), `${what}: a leg fell ${r.short.toFixed(2)} cm short of its paw print (${r.worst})`);
  assert.ok(r.leap < v * 6 + 120, `${what}: a paw flew at ${r.leap.toFixed(0)} cm/s`);
  assert.ok(r.miss < 0.1, `${what}: missed by ${r.miss.toFixed(2)} cm`);
  console.log(`ok  ${what}: ${r.path.length.toFixed(0)} cm in ${r.t.toFixed(1)} s, planted paws slide ${r.slide.toFixed(3)} cm, swing up to ${r.leap.toFixed(0)} cm/s, ${r.beats.toFixed(1)} strides/s, legs ${r.short.toFixed(2)} cm short`);
}

/** Swipe, lift, swipe, lift… and then leave it alone. */
const breed = { mood: { patience: 1.1, chatty: 0, pitch: 1, nerves: 0.3 } };
function fuss(name, x, z0, z1, y, strokes = 10) {
  const body = new Body(data), brain = new Brain(body), dt = 1 / 60, eye = new Vector3(25, 40, 70);
  brain.become(breed);
  let time = 0, was = null, vel = null, fastest = 0, turns = 0, sharpest = 0, purring = 0, stopped = Infinity;
  const last = strokes * 0.85;
  while (time < last + 16) {
    const u = (time % 0.85) / 0.55, on = time > 0 && time < last && u < 1;
    const hit = { x, y, z: z0 + (z1 - z0) * u, nx: 0, ny: 1, nz: 0, t: 1, rx: x, ry: y, rz: z0 + (z1 - z0) * u, vertex: 0 };
    const zone = name === 'back' ? (hit.rz < -8.5 ? 'rump' : 'back') : hit.rz > 19 ? 'forehead' : 'neck';
    brain.nextThought = 99; // this is about how it holds itself, not what it does next
    body.update(dt);
    brain.update(dt, on ? { hit, speed: Math.abs(z1 - z0) / 0.55, along: 1, held: u * 0.55 } : null, on ? zone : null, eye, null, false);
    rig.solve(brain.pose, brain.extra);
    const h = rig.id.head * 9, face = [rig.R[h + 2], rig.R[h + 5], rig.R[h + 8]], at = [Math.atan2(face[0], face[2]), Math.asin(face[1])].map((a) => (a * 180) / Math.PI);
    if (was && time > 2 && time < last) {
      const v = at.map((a, i) => (a - was[i]) / dt);
      fastest = Math.max(fastest, Math.hypot(...v));
      if (vel) { sharpest = Math.max(sharpest, Math.hypot(v[0] - vel[0], v[1] - vel[1]) / dt); if (v[0] * vel[0] < 0) turns++; }
      vel = v;
    }
    if (time < last) purring = Math.max(purring, brain.purr);
    else if (brain.purr > 0.02) stopped = time + dt - last;
    was = at;
    time += dt;
  }
  return { fastest, sharpest, turns, purring, stopped };
}
Math.random = ((n) => () => (n = (n * 16807) % 2147483647) / 2147483647)(20); // the same cat every time
for (const [where, ...a] of [['head', 0.6, 21.5, 14, 32], ['back', 1, 6, -12, 27]]) {
  const r = fuss(where, ...a);
  console.log(`ok  strokes along the ${where}: head turns at ${r.fastest.toFixed(0)}°/s at most, changes its mind ${r.turns} times in 10 strokes, purr reaches ${r.purring.toFixed(2)} and stops ${r.stopped.toFixed(1)} s after the last`);
  assert.ok(r.fastest < 45, 'the head jerks about');
  assert.ok(r.sharpest < 900, `the head starts and stops with a snap (${r.sharpest.toFixed(0)}°/s²)`);
  assert.ok(r.purring > 0.5, 'ten strokes and not much of a purr');
  assert.ok(r.stopped > 2.5 && r.stopped < 8, `it purred for ${r.stopped.toFixed(1)} s with nobody there`);
}
