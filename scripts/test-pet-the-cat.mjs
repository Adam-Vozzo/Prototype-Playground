// node scripts/test-pet-the-cat.mjs (Node 22.18+)
// The browser's skeleton must match the one the cat was sculpted on, its paws must stay put, and it
// must take being stroked like a cat: head steady, purring only while there's something to purr about.
// The camera has to stay out of the furniture.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { Vector3 } from 'three';
import { Brain } from '../src/prototypes/pet-the-cat/brain.ts';
import { Body, Path, POSES } from '../src/prototypes/pet-the-cat/body.ts';
import { clearance, standoff } from '../src/prototypes/pet-the-cat/furniture.ts';
import { groundAt } from '../src/prototypes/pet-the-cat/ground.ts';
import { flattenPose, LEG, LEGS, Rig } from '../src/prototypes/pet-the-cat/rig.ts';

const raw = gunzipSync(readFileSync(new URL('../src/prototypes/pet-the-cat/cat.bin', import.meta.url)));
const data = JSON.parse(raw.subarray(4, 4 + raw.readUInt32LE(0)).toString());
const want = JSON.parse(readFileSync(new URL('../tools/cat/poses.check.json', import.meta.url)));
const rig = new Rig(data);
Math.random = ((n) => () => (n = (n * 16807) % 2147483647) / 2147483647)(20); // the same cat every time

for (const name of POSES) {
  rig.solve(flattenPose(data.poses[name]));
  const off = (a, b) => Math.max(...b.map((v, i) => Math.abs(v - a[i])));
  assert.ok(off(rig.X, want[name].X) < 0.002, `${name}: joints are ${off(rig.X, want[name].X)} cm out`);
  assert.ok(off(rig.R, want[name].R) < 0.0002, `${name}: bones are turned ${off(rig.R, want[name].R)}`);
}
console.log('ok  the browser skeleton matches the sculpted one in', POSES.join(', '));

const TOES = ['toeFL', 'toeFR', 'toeHL', 'toeHR'];
/** How far each paw is from where the pose wants it: more than nothing means a leg wasn't long enough. */
const short = (pose) => TOES.map((n, i) => Math.hypot(...[0, 1, 2].map((k) => rig.X[rig.id[n] * 3 + k] - pose[LEGS + i * LEG + k])));

// Every pose can be reached from every other without a leg coming up short, and arriving means matching it.
let stretch = 0;
for (const a of POSES)
  for (const b of POSES) {
    const body = new Body(data);
    body.set(a);
    body.go(b);
    let was = null;
    for (let i = 0; i < 60 * 8 && !body.settled; i++) {
      body.update(1 / 60);
      rig.solve(body.pose);
      if (a === 'side' || b === 'side') continue; // flopped over, its paws are only loosely placed
      const paws = TOES.map((_, l) => [body.pose[LEGS + l * LEG], body.pose[LEGS + l * LEG + 2]]);
      const moving = was ? paws.filter((p, l) => Math.hypot(p[0] - was[l][0], p[1] - was[l][1]) * 60 > 4).length : 0;
      assert.ok(moving <= 2, `${a} → ${b}: ${moving} paws off the floor at once`);
      was = paws;
      const off = Math.max(...short(body.pose));
      stretch = Math.max(stretch, off);
      assert.ok(off < 1, `${a} → ${b}: a leg fell ${off.toFixed(2)} cm short at ${(i / 60).toFixed(2)} s`);
    }
    assert.ok(body.settled, `${a} → ${b} never finished`);
    const goal = flattenPose(data.poses[b]);
    assert.ok(body.pose.every((v, i) => Math.abs(v - goal[i]) < 1e-3), `${a} → ${b} ended somewhere else`);
  }
console.log(`ok  every pose leads to every other, legs at most ${stretch.toFixed(2)} cm short on the way`);

/** Walk a path and measure how far planted paws slide, how sharply they jump, and where the cat ends up. */
function walk(points, cruise, stop, hz = 60) {
  const body = new Body(data), path = new Path(points), start = path.at(0);
  body.place(start.x - Math.sin(start.a) * 5.8, start.z - Math.cos(start.a) * 5.8, start.a);
  let done = false, slide = 0, float = 0, leap = 0, reach = 0, beats = 0, t = 0, worst = '';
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
    short(body.pose).forEach((off, i) => {
      if (now[i].planted && off > reach) { reach = off; worst = `${TOES[i]} at ${t.toFixed(2)} s, paw ${body.pose[LEGS + i * LEG + 2].toFixed(1)}, speed ${body.speed.toFixed(0)}`; }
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
  return { t, done, slide, float, leap, short: reach, beats, worst, miss: Math.hypot(nose.x - end.x, nose.z - end.z), path };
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

// A stroll the way cats are filmed doing it (Bishop et al. 2008): about a stride and a half a second,
// each hind paw landing first and the front one on its side a quarter-beat later, head level and tail aloft.
{
  const body = new Body(data), brain = new Brain(body), eye = new Vector3(0, 30, 300), nose = new Vector3(), landed = [], seen = { nose: [], chest: [], base: [], tip: [] };
  brain.become({ mood: { patience: 1, chatty: 0, pitch: 1, nerves: 0.3 } });
  brain.leaving = true;
  body.place(0, -5.8, 0);
  body.follow(new Path(Array.from({ length: 30 }, (_, i) => ({ x: 0, z: i * 16 }))), 62, false);
  const air = [false, false, false, false];
  for (let t = 0; t < 6; t += 1 / 60) {
    body.update(1 / 60);
    brain.update(1 / 60, null, null, eye, null, false);
    rig.solve(brain.pose, brain.extra);
    body.feet.forEach((f, i) => { if (air[i] && !f.swing && t > 2) landed.push([i, body.phase, t]); air[i] = f.swing; });
    if (t < 2) continue;
    const at = (n) => [0, 1, 2].map((k) => rig.X[rig.id[n] * 3 + k]), [root, mid, tip] = ['tail0', 'tail3', 'tail8'].map(at);
    rig.point(rig.id.head, 0, 29.2, 21, nose);
    seen.nose.push(nose.y);
    seen.chest.push(at('chest')[1]);
    seen.base.push((Math.atan2(mid[1] - root[1], root[2] - mid[2]) * 180) / Math.PI);
    seen.tip.push(tip[0]);
  }
  const range = (v) => Math.max(...v) - Math.min(...v), mean = (v) => v.reduce((a, b) => a + b) / v.length;
  const strides = landed.at(-1)[2] - landed[0][2], rate = (landed.length - 1) / 4 / strides, order = landed.slice(landed.findIndex(([i]) => i === 2)).slice(0, 4).map(([i]) => TOES[i].slice(-2)).join(' ');
  const lags = landed.flatMap(([i, p], k) => (i === 2 && landed[k + 1] ? landed[k + 1][1] - p : [])), base = mean(seen.base);
  assert.equal(order, 'HL FL HR FR', 'the paws land in the wrong order');
  assert.ok(lags.every((l) => l > 0.18 && l < 0.32), `front paws land ${lags.map((l) => l.toFixed(2))} of a stride after the hind ones`);
  assert.ok(rate > 1.3 && rate < 1.9, `${rate.toFixed(2)} strides a second isn't a stroll`);
  assert.ok(range(seen.nose) < 1.6, `its nose bobs ${range(seen.nose).toFixed(1)} cm`);
  assert.ok(Math.abs(mean(seen.nose) - mean(seen.chest)) < 6, 'its head should be carried about level with its back');
  assert.ok(base > 55 && base < 105, `its tail is at ${base.toFixed(0)}°, not up`);
  assert.ok(range(seen.base) > 6 && range(seen.tip) > 3, 'its tail is stiff');
  console.log(`ok  strolling: ${rate.toFixed(2)} strides/s landing ${order}, nose bobs ${range(seen.nose).toFixed(1)} cm, tail at ${mean(seen.base).toFixed(0)}° rocking ${range(seen.base).toFixed(0)}°, its tip swings ${range(seen.tip).toFixed(1)} cm`);
}

// A resting cat's tail keeps moving, and stays on top of the rug while it does.
for (const pose of POSES.filter((p) => p !== 'stand')) {
  const body = new Body(data), brain = new Brain(body), eye = new Vector3(0, 40, 90), lo = [99, 99], hi = [-99, -99], end = [0, 1, 2].map((k) => rig.J[rig.id.tail8 * 3 + k]), tip = new Vector3();
  brain.become({ mood: { patience: 1, chatty: 0, pitch: 1, nerves: 0.3 } });
  body.set(pose);
  rig.solve(flattenPose(data.poses[pose]));
  const heights = () => Array.from({ length: 9 }, (_, i) => rig.X[rig.id[`tail${i}`] * 3 + 1]), floor = Math.min(1.5, ...heights()) - 0.3;
  for (let t = 0; t < 60; t += 1 / 60) {
    brain.nextThought = brain.nextWash = 99;
    body.update(1 / 60);
    brain.update(1 / 60, null, null, eye, null, false);
    rig.solve(brain.pose, brain.extra);
    assert.ok(Math.min(...heights()) > floor, `${pose}: the tail went through the rug`);
    rig.point(rig.id.tail8, end[0], end[1], end[2] - 3, tip);
    [tip.x, tip.z].forEach((v, k) => { lo[k] = Math.min(lo[k], v); hi[k] = Math.max(hi[k], v); });
  }
  const sweep = Math.hypot(hi[0] - lo[0], hi[1] - lo[1]);
  assert.ok(sweep > 8, `${pose}: the tail only moved ${sweep.toFixed(1)} cm in a minute`);
  console.log(`ok  ${pose}: the tail sweeps ${sweep.toFixed(0)} cm of rug`);
}

// From everywhere a cat goes, every way the camera can look at it from: never inside or behind the furniture.
{
  let views = 0, tight = Infinity;
  for (const [x, z] of [[0, 5], [30, -30], [45, -60], [62, -110], [64, -140], [66, -205], [66, -235]])
    for (let yaw = -Math.PI; yaw < Math.PI; yaw += 0.05)
      for (let pitch = -0.05; pitch <= 1.35; pitch += 0.07) {
        const back = standoff(x, 18, z, yaw, pitch, 150), c = Math.cos(pitch), hit = clearance(x, 18, z, Math.sin(yaw) * c, Math.sin(pitch), Math.cos(yaw) * c);
        assert.ok(back <= hit + 1e-6, `looking at ${x}, ${z} from ${yaw.toFixed(2)}, ${pitch.toFixed(2)} the camera is behind something`);
        if (x === 0) tight = Math.min(tight, back);
        views++;
      }
  assert.ok(tight > 95, `on the rug the camera gets squeezed to ${tight.toFixed(0)} cm`);
  // seeing a cat out, from the rug to the door, there's room to stand well back
  for (const [x, z] of [[0, 5], [45, -60], [64, -140], [66, -205], [66, -235]])
    for (const yaw of [-0.05, 0.05, 0.16]) assert.ok(standoff(x, 18, z, yaw, 0.2, 165) > 140 && clearance(x, 18, z, Math.sin(yaw) * Math.cos(0.2), Math.sin(0.2), Math.cos(yaw) * Math.cos(0.2)) > 165, `the way to the door is blocked at ${x}, ${z}`);
  console.log(`ok  the camera keeps out of the furniture in all ${views} views, never closer than ${tight.toFixed(0)} cm on the rug`);
}

// Habits fade in and out without a leg coming up short, and are dropped as soon as a hand arrives.
for (const [habit, pose] of [['wash', 'sit'], ['stretch', 'stand']]) {
  const body = new Body(data), brain = new Brain(body), eye = new Vector3(0, 40, 90);
  brain.become({ mood: { patience: 1, chatty: 0, pitch: 1, nerves: 0.3 } });
  brain.face = (x, y, z, out) => rig.point(rig.id.head, x, y, z, out);
  body.set(pose);
  let worst = 0, fastest = 0, was = null;
  const step = (touch) => {
    brain.nextThought = brain.nextWash = 99;
    body.update(1 / 60);
    brain.update(1 / 60, touch, touch && 'back', eye, null, false);
    rig.solve(brain.pose, brain.extra);
    worst = Math.max(worst, ...short(brain.pose));
    const paw = [0, 1].map((l) => [0, 1, 2].map((k) => brain.pose[LEGS + l * LEG + k]));
    if (was) fastest = Math.max(fastest, ...paw.map((p, l) => Math.hypot(...p.map((q, k) => q - was[l][k])) * 60));
    was = paw;
  };
  for (let i = 0; i < 30; i++) step(null);
  brain.habits.start(habit);
  let t = 0;
  while ((brain.habits.doing || brain.habits.weight) && t < 30) { step(null); t += 1 / 60; }
  assert.ok(t > 2 && t < 20, `${habit}: took ${t.toFixed(1)} s`);
  assert.ok(worst < 1, `${habit}: a leg fell ${worst.toFixed(2)} cm short`);
  assert.ok(fastest < 160, `${habit}: a paw flew at ${fastest.toFixed(0)} cm/s`);
  brain.habits.start(habit);
  for (let i = 0; i < 90; i++) step(null);
  const hit = { x: 0, y: 27, z: -2, nx: 0, ny: 1, nz: 0, t: 1, rx: 0, ry: 27, rz: -2, vertex: 0 };
  for (let i = 0; i < 90; i++) step({ hit, speed: 10, along: 1, held: 1 });
  assert.ok(!brain.habits.doing && brain.habits.weight < 0.02, `${habit}: carried on under your hand`);
  console.log(`ok  ${habit}: ${t.toFixed(1)} s, paws move at ${fastest.toFixed(0)} cm/s at most, legs ${worst.toFixed(2)} cm short, stops when stroked`);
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
for (const [where, ...a] of [['head', 0.6, 21.5, 14, 32], ['back', 1, 6, -12, 27]]) {
  const r = fuss(where, ...a);
  console.log(`ok  strokes along the ${where}: head turns at ${r.fastest.toFixed(0)}°/s at most, changes its mind ${r.turns} times in 10 strokes, purr reaches ${r.purring.toFixed(2)} and stops ${r.stopped.toFixed(1)} s after the last`);
  assert.ok(r.fastest < 45, 'the head jerks about');
  assert.ok(r.sharpest < 900, `the head starts and stops with a snap (${r.sharpest.toFixed(0)}°/s²)`);
  assert.ok(r.purring > 0.5, 'ten strokes and not much of a purr');
  assert.ok(r.stopped > 2.5 && r.stopped < 8, `it purred for ${r.stopped.toFixed(1)} s with nobody there`);
}
