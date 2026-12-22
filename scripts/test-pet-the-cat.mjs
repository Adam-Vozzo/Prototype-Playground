// node scripts/test-pet-the-cat.mjs (Node 22.18+)
// The browser's skeleton must match the one the cat was sculpted on, and its paws must stay put.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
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
  let done = false, slide = 0, float = 0, leap = 0, t = 0;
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
    now.forEach((p, i) => {
      const d = Math.hypot(p.x - was[i].x, p.z - was[i].z);
      if (p.planted && was[i].planted) { slide = Math.max(slide, d); float = Math.max(float, Math.abs(p.up - 1.3)); }
      leap = Math.max(leap, d * hz);
    });
    was = now;
  }
  const end = path.at(path.length), nose = { x: body.x + Math.sin(body.heading) * 5.8, z: body.z + Math.cos(body.heading) * 5.8 };
  return { t, done, slide, float, leap, miss: Math.hypot(nose.x - end.x, nose.z - end.z), path };
}
for (const [what, pts, v, stop] of [
  ['strolls in', [{ x: 60, z: -150 }, { x: 40, z: -80 }, { x: 5, z: -40 }, { x: 0, z: 6 }], 60, true],
  ['trots out', [{ x: 0, z: 6 }, { x: 12, z: 20 }, { x: 34, z: 14 }, { x: 44, z: -20 }, { x: 66, z: -200 }], 130, false],
  ['bolts', [{ x: 0, z: 6 }, { x: 40, z: 0 }, { x: 66, z: -200 }], 230, false],
]) {
  const r = walk(pts, v, stop);
  assert.ok(r.done, `${what}: never got there`);
  assert.ok(r.slide < 0.05, `${what}: a planted paw slid ${r.slide.toFixed(2)} cm in a frame`);
  assert.ok(r.float < 0.05, `${what}: a planted paw hung ${r.float.toFixed(2)} cm off the floor`);
  assert.ok(r.leap < v * 6 + 120, `${what}: a paw flew at ${r.leap.toFixed(0)} cm/s`);
  assert.ok(r.miss < 0.1, `${what}: missed by ${r.miss.toFixed(2)} cm`);
  console.log(`ok  ${what}: ${r.path.length.toFixed(0)} cm in ${r.t.toFixed(1)} s, planted paws slide ${r.slide.toFixed(3)} cm, swing up to ${r.leap.toFixed(0)} cm/s`);
}
