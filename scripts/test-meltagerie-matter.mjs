// node scripts/test-meltagerie-matter.mjs (Node 22.18+)
import assert from 'node:assert/strict';
import test from 'node:test';
import { Vector3 } from 'three';
import { Game, materials } from '../src/prototypes/meltagerie/game.ts';

function make(seed = 9) {
  return new Game(() => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32);
}

function cast(matter, seed) {
  const g = make(seed);
  g.reset(true);
  g.selectMatter(matter);
  g.toss(0, 0);
  return g;
}

test('a chosen material preserves the queued shape and sticks through throws and resets', () => {
  const g = make();
  assert.equal(g.selection, 'wax');
  for (const matter of [...materials, 'wax']) {
    const shape = g.shot.map(p => [p.pos.clone(), p.radius]);
    g.selectMatter(matter);
    assert.deepEqual(g.shot.map(p => [p.pos, p.radius]), shape);
    assert.equal(new Set(g.shot.map(p => p.pigment)).size, 2);
    for (let i = 0; i < 2; i++) {
      assert.ok(g.shot.every(p => p.matter === matter));
      assert.ok(g.toss(0, 0));
      g.step(1.5);
      assert.ok(g.active.every(p => p.matter === matter));
      assert.ok(g.shot.every(p => p.matter === matter));
    }
    g.reset(true);
    assert.ok(g.shot.every(p => p.matter === matter));
    g.reset();
    assert.equal(g.selection, matter);
    assert.equal(g.shot[0].matter, matter);
  }
});

test('Random independently rolls a material for each shape and respects the visible preview', () => {
  const g = make(31), seen = [];
  const first = g.shot;
  g.selectMatter('random');
  assert.equal(g.shot, first);
  for (let i = 0; i < 20; i++) {
    assert.equal(g.selection, 'random');
    const next = g.shot[0].matter;
    seen.push(next);
    assert.ok(g.toss(0, 0));
    assert.ok(g.active.every(p => p.matter === next));
    g.step(1.2);
    if (i % 3 === 2) g.reset(true);
  }
  assert.deepEqual(new Set(seen), new Set(materials));
  assert.ok(seen.some((v, i) => i && v === seen[i - 1]), 'independent rolls can repeat');
  g.selectMatter('foam');
  g.toss(0, 0);
  assert.equal(g.selection, 'foam');
  assert.equal(g.shot[0].matter, 'foam');
});

test('same shape settles into a pool of metal, expanding foam, set wax or springy cartilage', () => {
  function measure(matter) {
    const g = cast(matter);
    const ps = g.active;
    const radius = () => ps.reduce((s, p) => s + p.radius, 0) / ps.length;
    const initial = radius();
    g.step(1.25);
    const hot = ps[0].stiffness;
    const early = radius();
    g.step(3);
    const cooled = ps[0].stiffness;
    const volumeScale = radius() / initial;
    const centre = ps.reduce((v, p) => v.add(p.pos), new Vector3()).divideScalar(ps.length);
    const spread = ps.reduce((sum, p) => sum + p.pos.distanceTo(centre), 0) / ps.length;
    const tip = ps.reduce((a, b) => a.radius > b.radius ? a : b);
    const start = tip.pos.clone();
    g.drag(tip, start.clone().add(new Vector3(0.5, 1.8, -0.5)));
    g.step(0.31);
    assert.ok(tip.pos.distanceTo(start) > 1.55);
    const reheated = tip.stiffness;
    g.release();
    g.step(0.9);
    assert.ok(!g.events.some(e => e.type === 'tear'));
    return { spread, volumeScale, early: early / initial, displacement: tip.pos.distanceTo(start), hot, cooled, reheated };
  }
  const wax = measure('wax'), cartilage = measure('cartilage');
  const foam = measure('foam'), metal = measure('mercury');
  assert.ok(wax.cooled > wax.hot && wax.reheated < wax.cooled);
  assert.ok(wax.displacement > 0.65 && cartilage.displacement < 0.35);
  assert.ok(foam.early < 1.2 && foam.volumeScale > 1.45);
  assert.ok(metal.spread < wax.spread * 0.8 && foam.spread > wax.spread * 1.1);
});

test('a fusion keeps both parents and grows mixed material along the contact', () => {
  const g = cast('wax');
  const wax = g.active;
  g.step(2);
  g.selectMatter('foam');
  g.toss(0, 0);
  const foam = g.active;
  g.step(2);
  const seam = g.particles.filter(p => !wax.includes(p) && !foam.includes(p));
  assert.ok(wax.every(p => p.matter === 'wax' && g.particles.includes(p)));
  assert.ok(foam.every(p => p.matter === 'foam' && g.particles.includes(p)));
  assert.deepEqual(new Set(seam.map(p => p.matter)), new Set(['wax', 'foam']));
  assert.ok(foam.every(p => p.radius > 1.4 * p.size));
});

test('short stretches leave links intact, prolonged pulling parts every material', () => {
  for (const matter of materials) {
    const g = cast(matter);
    g.step(2.3);
    const p = g.active[0];
    g.drag(p, p.pos.clone().add(new Vector3(0.28, 0.22, 0)));
    g.step(2);
    assert.equal(g.tearProgress, 0);
    g.release();
    const goal = p.pos.clone().add(new Vector3(1.2, 2.1, -0.3));
    g.drag(p, goal);
    g.step(0.35);
    assert.ok(!p.piece && g.tearProgress > 0 && p.tension > 0.5);
    g.step(1);
    const tears = g.events.filter(e => e.type === 'tear');
    assert.equal(tears.length, 1);
    assert.equal(tears[0].a, p);
    assert.ok(p.piece && !p.welds.size && tears[0].b.piece !== p.piece);
    assert.ok(!g.bonds.some(l => l.a === p || l.b === p));
    assert.ok(p.pos.distanceTo(goal) < 0.1);
    g.release();
    g.step(2);
    assert.ok(p.pos.y < 1.5);
    g.reset();
    assert.ok(!g.tearProgress && !g.events.length && g.particles.every(q => !q.piece));
  }
});

test('a torn starter lobe drops without its old pin and can rejoin its own substrate', () => {
  const g = make(3), p = g.particles[3];
  g.drag(p, new Vector3(1.5, 4.1, 1.5));
  g.step(1);
  assert.ok(p.piece && p.pos.y > 4 && !p.welds.size);
  g.release();
  g.step(2);
  assert.ok(p.pos.y < 1.5);
  assert.ok(g.bonds.some(l => l.kind === 'weld' && (l.a === p || l.b === p)));
});

test('ripping an active film removes all references to the severed rib', () => {
  const g = make(1);
  g.toss(0, 0);
  g.step(1.6);
  const p = g.bonds.find(l => l.film).film.opposite.b;
  g.drag(p, new Vector3(-3, 4.4, 1.5));
  g.step(1.25);
  assert.ok(p.piece);
  for (const link of g.bonds) {
    assert.ok(link.a !== p && link.b !== p);
    if (link.film) assert.ok(g.bonds.includes(link.film.opposite));
  }
});
