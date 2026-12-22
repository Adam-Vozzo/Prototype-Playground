// node scripts/test-meltagerie.mjs (Node 22.18+)
import assert from 'node:assert/strict';
import test from 'node:test';
import { Vector3 } from 'three';
import { AIM_LIMIT, FLIGHT, Game, floorHeight } from '../src/prototypes/meltagerie/game.ts';
import { Tissue } from '../src/prototypes/meltagerie/surface.ts';
import { Silk } from '../src/prototypes/meltagerie/silk.ts';

function seeded(seed) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32;
}

function connected(nodes, bonds) {
  const reached = new Set([nodes[0]]);
  let count;
  do {
    count = reached.size;
    for (const { a, b } of bonds) {
      if (reached.has(a)) reached.add(b);
      if (reached.has(b)) reached.add(a);
    }
  } while (reached.size > count);
  return reached.size === nodes.length;
}

test('the starter and all procedural projectiles are connected, pigmented material', () => {
  const g = new Game(seeded(138));
  assert.ok(connected(g.particles, g.bonds));
  const profiles = new Set();
  const networks = new Set();
  for (let i = 0; i < 100; ++i) {
    g.reset();
    assert.ok(connected(g.shot, g.shotBonds));
    assert.ok(new Set(g.shot.map(p => p.pigment)).size >= 2);
    assert.ok(g.shot.length >= 10 && g.shot.length <= 17);
    profiles.add(g.shot.length);
    const edges = g.shotBonds.map(b => [g.shot.indexOf(b.a), g.shot.indexOf(b.b)]);
    networks.add(JSON.stringify(edges));
    assert.ok(g.shot.every(p => p.pos.length() + p.radius < 2.1));
  }
  assert.equal(profiles.size, 8);
  assert.ok(networks.size > 65, 'the graph should vary even when shapes have the same number of lobes');
});

test('the rotating launch frame, preview and tumbling centre of mass agree', () => {
  for (const yaw of [0, Math.PI / 2, -1.2]) {
    const g = new Game(seeded(270));
    g.origin.set(-1.2, 3.15, 5);
    const from = g.trajectory(1, -2, yaw, 0);
    const expected = g.trajectory(1, -2, yaw, 1 / 3);
    const end = g.trajectory(30, 10, yaw, 1);
    assert.ok(Math.hypot(end.x, end.z) <= AIM_LIMIT + 1e-8);
    const first = g.shot, tip = first[0].pos.clone().applyAxisAngle(new Vector3(0, 1, 0), yaw);
    const materialPoints = first.map(p => p.pos.clone());
    assert.ok(g.toss(1, -2, yaw));
    assert.ok(first[0].pos.distanceTo(from.add(tip)) < 1e-8);
    assert.equal(g.toss(1, -2, yaw), false);
    g.step(FLIGHT / 3);
    const centre = new Vector3();
    let mass = 0;
    for (const p of first) {
      centre.addScaledVector(p.pos, 1 / p.mobility);
      mass += 1 / p.mobility;
    }
    assert.ok(centre.divideScalar(mass).distanceTo(expected) < 1e-7);
    assert.ok(first[0].pos.clone().sub(centre).distanceTo(tip) > 0.03);
    assert.ok(first.every((p, i) => p.pos.clone().add(p.flow).distanceTo(materialPoints[i]) < 1e-6));
  }
});

test('first contact permanently welds both inputs and extrudes tapered branches from the seam', () => {
  const g = new Game(seeded(5));
  const originals = [...g.particles, ...g.shot];
  g.toss(0, 0);
  for (let i = 0; i < 120 && !g.events.length; i++) g.step(1 / 120);
  assert.deepEqual(g.events.map(e => e.type), ['impact', 'fusion']);
  const weld = g.bonds.find(l => l.kind === 'weld');
  assert.ok(weld && weld.a.cast !== weld.b.cast);
  const initial = weld.rest;
  const buds = g.particles.slice(originals.length);
  assert.ok(buds.length >= 9);
  assert.ok(buds.every(p => p.radius < 0.05));
  g.step(1.2);
  assert.ok(buds.some(p => p.radius > 0.29));
  assert.ok(buds.some(p => p.pos.distanceTo(g.events[1].at) > 1.1));
  assert.ok(weld.rest < initial);
  g.step(2);
  assert.ok(g.bonds.includes(weld));
  assert.ok(originals.every(p => g.particles.includes(p)));
  assert.ok(connected(g.particles, g.bonds));
  assert.equal(g.events.length, 2);
});

test('an empty dish isolates the first two deposits and their collision', () => {
  const g = new Game(seeded(77));
  g.reset(true);
  assert.equal(g.particles.length + g.bonds.length, 0);
  g.toss(0, 0);
  g.step(2);
  assert.deepEqual(g.events.map(e => e.type), ['impact']);
  g.toss(0, 0);
  g.step(2);
  assert.deepEqual(g.events.map(e => e.type), ['impact', 'impact', 'fusion']);
  assert.ok(g.bonds.some(l => l.kind === 'weld' && l.a.cast !== l.b.cast));
  assert.ok(connected(g.particles, g.bonds));
  g.reset();
  assert.ok(g.particles.length && g.particles.every(p => p.cast === 0));
});

test('a new fold cannot lift an unheld deposit off the bowl', () => {
  for (let seed = 0; seed < 12; seed++) {
    const g = new Game(seeded(seed));
    g.reset(true);
    g.toss(0, 0);
    g.step(2);
    g.toss(0, 0);
    for (let i = 0; i < 120; ++i) {
      g.step(1 / 60);
      const clearance = Math.min(...g.particles.map(p =>
        p.pos.y - floorHeight(Math.hypot(p.pos.x, p.pos.z)) - p.radius));
      assert.ok(clearance < 0.055, 'deposit lost contact with dish');
    }
  }
});

test('a deposited mass can be stretched into another mass and released', () => {
  const g = new Game(seeded(2));
  g.toss(0, AIM_LIMIT);
  g.step(1.35);
  assert.deepEqual(g.events.map(e => e.type), ['impact']);
  const tip = g.active[0], start = tip.pos.clone();
  g.drag(tip, new Vector3(0, 0.7, 0));
  g.step(0.5);
  assert.ok(tip.pos.distanceTo(start) > 2);
  assert.ok(g.events.some(e => e.type === 'fusion'));
  assert.equal(g.ready, false);
  g.release();
  g.step(1.5);
  assert.ok(g.ready && connected(g.particles, g.bonds));
});

test('material exchanges dye at hot welds and keeps the stain after cooling', () => {
  const g = new Game(seeded(5));
  const original = g.particles.map(p => p.dye.clone());
  g.toss(0, 0);
  g.step(5);
  const stained = g.particles.findIndex((p, i) => !p.cast && p.dye.distanceTo(original[i]) > 0.08);
  assert.ok(stained >= 0);
  const stain = g.particles[stained].dye.clone();
  g.step(1);
  assert.deepEqual(g.particles[stained].dye, stain);
  assert.ok(g.particles.every(p => p.dye.length() <= 1.000001));
});

test('tension narrows a pulled lobe, which thickens again after release', () => {
  const g = new Game(seeded(3));
  const p = g.particles[3], radius = p.radius;
  g.drag(p, new Vector3(1.2, 4.2, 1.5));
  g.step(0.6);
  assert.ok(p.radius < radius * 0.75 && p.heat > 0.42);
  g.release();
  g.step(1.5);
  assert.ok(p.radius >= radius * 0.95);
});

test('the two source meshes become one continuous surface with a growing film', () => {
  const g = new Game(seeded(1));
  const tissue = new Tissue();
  function components() {
    tissue.rebuild(g.particles, g.bonds, 0.061);
    const groups = new Map();
    function find(i) {
      if (!groups.has(i)) groups.set(i, i);
      while (groups.get(i) !== i) {
        groups.set(i, groups.get(groups.get(i)));
        i = groups.get(i);
      }
      return i;
    }
    const indices = tissue.index.array;
    for (let j = 0; j < tissue.drawRange.count; j += 3) {
      const root = find(indices[j]);
      groups.set(find(indices[j + 1]), root);
      groups.set(find(indices[j + 2]), root);
    }
    for (const attr of Object.values(tissue.attributes)) {
      assert.ok(groups.size <= attr.count);
      assert.ok(attr.array.subarray(0, groups.size * attr.itemSize).every(Number.isFinite));
    }
    return new Set(Array.from(groups.keys(), find)).size;
  }
  g.toss(0, 0);
  g.step(0.32);
  assert.equal(components(), 2);
  g.step(1.8);
  assert.ok(g.bonds.some(b => b.film));
  assert.equal(components(), 1);
  g.reset(true);
  assert.equal(components(), 0);
  tissue.dispose();
});

test('fixed steps produce the same material state at 24 and 120 Hz', () => {
  function run(hz) {
    const g = new Game(seeded(3));
    for (const [x, z, yaw] of [[0, 0, 0], [1.6, -0.9, 0.7]]) {
      g.toss(x, z, yaw);
      for (let i = 0; i < hz * 2; ++i) g.step(1 / hz);
    }
    return g.particles.map(p => [...p.pos.toArray(), p.radius, p.heat]);
  }
  assert.deepEqual(run(24), run(120));
});

test('a fine strand flares into both surfaces and inherits live dye, heat and flow', () => {
  const nodes = new Game(seeded(5)).particles.slice(0, 2);
  const [a, b] = nodes;
  a.pos.set(0, 2, 0);
  b.pos.set(0, 0.5, 0);
  a.radius = b.radius = 0.25;
  a.matter = 'mercury'; b.matter = 'cartilage';
  a.dye.set(1, 0); b.dye.set(0, 1);
  a.heat = 0.8; b.heat = 0.2;
  a.flow.x = 0.1; b.flow.x = -0.1;
  const silk = new Silk(), tissue = new Tissue();
  silk.update(0.6, nodes, []);
  for (const spacing of [0.057, 0.079]) {
    tissue.rebuild(nodes, [], spacing, silk);
    const { position, flow, dye, blend } = tissue.attributes;
    const vertices = new Set(tissue.index.array.subarray(0, tissue.drawRange.count));
    let mid = 0, top = 0, bottom = 0;
    for (const i of vertices) {
      assert.ok(i < position.count);
      const y = position.getY(i);
      // The surrounding skin itself reaches past the original sphere,
      // even at the coarsest grid spacing used by a full bowl.
      if (flow.getW(i) === 1 && y > 0.78 && y < 1.72) {
        if (y > 1.25) top++; else bottom++;
      }
      if (Math.abs(y - 1.25) > 0.1) continue;
      mid++;
      const mix = dye.getX(i);
      assert.ok(mix > 0.2 && mix < 0.8);
      assert.ok(Math.abs(blend.getW(i) - mix) < 1e-5);
      assert.ok(Math.abs(blend.getY(i) - (1 - mix)) < 1e-5);
      assert.ok(Math.abs(dye.getY(i) + mix - 1) < 1e-5);
      assert.ok(Math.abs(dye.getZ(i) - (0.2 + 0.6 * mix)) < 1e-5);
      assert.ok(Math.abs(flow.getX(i) - (0.2 * mix - 0.1)) < 1e-5);
      assert.ok(flow.getW(i) > 0 && flow.getW(i) < 0.2);
    }
    assert.ok(top && bottom && mid);
  }
  a.dye.set(0, -1); b.dye.set(0, -1);
  tissue.rebuild(nodes, [], 0.057, silk);
  const ids = tissue.index.array.subarray(0, tissue.drawRange.count);
  assert.ok(ids.every(i => tissue.attributes.dye.getY(i) < -0.999));
  assert.ok(ids.some(i => tissue.attributes.blend.getW(i) > 0.99));
  assert.ok(ids.some(i => tissue.attributes.blend.getY(i) > 0.99));
  silk.reset();
  tissue.rebuild(nodes, [], 0.057, silk);
  assert.ok(tissue.index.array.subarray(0, tissue.drawRange.count).every(i => tissue.attributes.flow.getW(i) === 1));
  tissue.dispose();
});

test('a passing fold splits an exposed thread and removing its anchors clears it', () => {
  const silk = new Silk(), nodes = new Game(seeded(9)).particles.slice(0, 2);
  nodes[0].pos.set(0, 2, 0);
  nodes[1].pos.set(0, 0.5, 0);
  for (const p of nodes) p.radius = 0.25;
  const lobes = p => Math.abs(p.y - 1.25) > 0.5 ? 2 : 0;
  silk.update(1, nodes, []);
  const count = silk.exposed(lobes).length;
  assert.ok(count);
  const folded = silk.exposed(p => Math.abs(p.y - 1.25) < 0.12 ? 2 : lobes(p));
  assert.equal(folded.length, count * 2);
  assert.ok(folded.every(f => f.length < 0.45 && f.length > 0.33));
  silk.update(1, [], []);
  assert.equal(silk.exposed(lobes).length, 0);
});

test('repeated central and off-axis throws stay bounded, absorb old deposits and reset', () => {
  const random = seeded(42), g = new Game(random);
  const count = g.particles.length;
  for (let i = 0; i < 24; ++i) {
    const [x, z, yaw] = i < 12 ? [0, 0, 0] : [random() * 6 - 3, random() * 6 - 3, random() * 6];
    assert.ok(g.toss(x, z, yaw));
    g.step(1.3);
    assert.ok(g.ready);
    const live = new Set(g.particles);
    assert.ok(live.size <= 300);
    assert.ok(g.bonds.every(l => live.has(l.a) && live.has(l.b)));
    for (const p of live) {
      assert.ok(p.radius > 0 && p.heat >= 0 && p.heat <= 1);
      assert.ok(p.pos.y > 0 && p.pos.y < 5 && Math.hypot(p.pos.x, p.pos.z) < 4.4);
    }
  }
  assert.ok(g.particles.every(p => !p.cast || p.cast > 1));
  g.reset();
  assert.ok(g.ready && !g.events.length && !g.throws && !g.active.length);
  assert.equal(g.particles.length, count);
  assert.ok(g.toss(0, 0));
});
