// node scripts/test-meltagerie-swimmers.mjs (Node 22.18+)
import assert from 'node:assert/strict';
import test from 'node:test';
import { Vector3 } from 'three';
import { Game } from '../src/prototypes/meltagerie/game.ts';
import { Swimmers } from '../src/prototypes/meltagerie/swimmers.ts';
import { Tissue } from '../src/prototypes/meltagerie/surface.ts';

function setup() {
  let seed = 23561;
  const swimmers = new Swimmers(() => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32);
  const shader = { uniforms: {}, vertexShader: '', fragmentShader: '' };
  swimmers.bind(shader);
  const centres = shader.uniforms.shoal.value;
  const trail = shader.uniforms.spine.value;
  const count = () => centres.filter(c => c.w > 0).length;
  return { swimmers, centres, trail, count, passing: shader.uniforms.passing };
}

// One channel through a weld, with a dead end at either side.
function channel() {
  const particles = Array.from({ length: 7 }, (_, i) => ({
    pos: new Vector3(i * 0.44, 0, 0), radius: 0.26, cast: 1,
  }));
  const bonds = particles.slice(1).map((p, i) => ({
    a: particles[i], b: p, kind: i === 3 ? 'weld' : 'fiber',
  }));
  const s = setup();
  const step = (reduced = false) => s.swimmers.update(1 / 60, particles, bonds, reduced);
  return { ...s, step, particles, bonds };
}

test('a long body passes slowly through a weld, turns at the end and returns', () => {
  const { step, trail, count } = channel();
  let crossed = false, returned = false, extended = 0;
  for (let i = 0; i < 1200; ++i) {
    step();
    assert.equal(count(), 1);
    if (i < 270) assert.ok(trail[0].x < 1.7, 'the head should take several seconds to reach the weld');
    if (trail[0].x - trail.at(-1).x > 1.4) extended++;
    if (trail[0].x > 2.4) crossed = true;
    if (crossed && trail[0].x < 0.3) returned = true;
  }
  assert.ok(returned && extended >= 120);
});

test('cutting a channel trims the tail and prevents a return across the severed weld', () => {
  const { step, bonds, trail, count } = channel();
  for (let i = 0; i < 600 && trail[0].x < 1.95; ++i) step();
  assert.ok(trail[0].x >= 1.95 && trail.at(-1).x < 1.4);
  bonds.splice(3, 1);
  for (let i = 0; i < 360; ++i) {
    step();
    assert.equal(count(), 1);
    assert.ok(trail.every(p => p.x > 1.54));
  }
});

test('swimmers return after a neck is pulled too thin and then reforms', () => {
  const { step, particles, count } = channel();
  step();
  assert.equal(count(), 1);
  for (const p of particles) p.radius = 0.085;
  for (let i = 0; i < 60; i++) step();
  assert.equal(count(), 0);
  for (const p of particles) p.radius = 0.26;
  for (let i = 0; i < 60; i++) step();
  assert.equal(count(), 1);
});

test('sustained passes switch only while fully buried, with irregular breaks and reduced motion support', () => {
  const { swimmers, passing, trail, count } = setup();
  const game = new Game(), tissue = new Tissue();
  tissue.rebuild(game.particles, game.bonds, 0.057);
  const eye = new Vector3(0, 8.6, 12.7);
  const step = reduced => swimmers.update(1 / 30, game.particles, game.bonds, reduced, tissue, eye);
  const starts = [], visitors = new Set(), durations = [];
  let last = -1, lastWidth = 0, hidden = 0, extended = 0;
  for (let i = 0; i < 1200; ++i) {
    step(false);
    const id = passing.value;
    const width = Math.max(...trail.map(p => p.w));
    if (id >= 0 && last < 0) {
      assert.ok(width < 0.001, 'the entire body starts at the centre of the fold');
      starts.push(i);
      assert.ok(id < count());
      visitors.add(id);
      extended = 0;
    }
    if (last >= 0 && id < 0) {
      assert.ok(lastWidth < 0.001, 'the tail must return to the core before the next pass');
      assert.ok(extended > 4 * 30, 'the body should emerge for several seconds');
      durations.push((i - starts.at(-1)) / 30);
    }
    if (id < 0) hidden++;
    else {
      assert.ok(last < 0 || id === last);
      if (width > 0.035) extended++;
    }
    last = id;
    lastWidth = width;
  }
  assert.ok(hidden >= 45 && hidden < 300 && starts.length >= 4 && visitors.size >= 2);
  assert.ok(durations.length >= 4 && durations.every(t => t >= 6.1 && t < 8));
  assert.ok(new Set(starts.slice(1).map((t, i) => t - starts[i])).size > 1);
  for (let i = 0; i < 180; i++) {
    step(true);
    assert.equal(passing.value, -1);
  }
  swimmers.reset();
  assert.equal(count(), 0);
  tissue.dispose();
});

test('the head dives and resurfaces before the tail follows, within one sustained pass', () => {
  const { swimmers, passing, trail } = setup();
  const tissue = new Tissue(), eye = new Vector3(0, 0, 12);
  // A straight fold parallel to the screen makes depth independent of
  // changes in the underlying shape. Positive Z points towards the eye.
  const particles = new Game().particles.slice(0, 12);
  particles.forEach((p, i) => {
    p.cast = 1;
    p.radius = 0.39;
    p.pos.set(-2.4 + i * 0.44, 0, 0);
  });
  const bonds = particles.slice(1).map((b, i) => ({ a: particles[i], b, kind: 'fiber' }));
  tissue.rebuild(particles, bonds, 0.057);
  let rose = false, dived = false, returned = false, receding = false, buried = false;
  for (let f = 0; f < 540; ++f) {
    swimmers.update(1 / 60, particles, bonds, false, tissue, eye);
    if (passing.value < 0) {
      if (rose) break;
      continue;
    }
    const head = trail[0].z, tail = trail.at(-1).z;
    if (head > 0.22 && tail < 0.1) rose = true;
    if (rose && head < 0.1 && tail > 0.15) dived = true;
    if (dived && head > 0.22 && tail < 0.12) returned = true;
    // The distant end is still shallow as the head reaches the middle.
    if (returned && head < 0.01 && tail > 0.25 && trail.at(-1).w > 0.01) receding = true;
    if (receding && trail.every(p => Math.abs(p.z) < 0.01)) buried = true;
  }
  assert.ok(returned && receding && buried);
  tissue.dispose();
});

test('trails follow the moving material with reduced motion and cannot span an air gap', () => {
  const { step, trail, particles } = channel();
  for (const p of particles.slice(4)) p.pos.x += 1.5;
  step(true);
  const before = trail.map(p => p.clone());
  for (const p of particles) p.pos.z += 1.25;
  for (let i = 0; i < 30; ++i) step(true);
  for (let i = 0; i < trail.length; ++i) {
    before[i].z += 1.25;
    assert.ok(before[i].sub(trail[i]).length() < 1e-6 && trail[i].w > 0);
  }
  for (let i = 0; i < 360; ++i) {
    step();
    assert.ok(trail.every(p => p.x < 1.54));
  }
});

test('empty dish, fresh throws, absorption and restart keep a bounded live school', () => {
  const game = new Game(() => 0.37);
  const { swimmers, centres, trail, count } = setup();
  const step = () => swimmers.update(1 / 60, game.particles, game.bonds, false);
  step();
  assert.ok(count() > 1);
  game.reset(true);
  swimmers.reset();
  step();
  assert.equal(count(), 0);
  for (let i = 0; i < 12; ++i) {
    game.toss(0, 0);
    game.step(1.4);
    for (let k = 0; k < 40; k++) step();
    assert.ok(count() > 0 && count() <= 10);
    assert.ok([...centres, ...trail].every(c => c.toArray().every(Number.isFinite)));
  }
  swimmers.reset();
  assert.equal(count(), 0);
});
