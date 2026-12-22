// node --test scripts/test-meltagerie-ground.mjs (Node 22.18+)
import assert from 'node:assert/strict';
import test from 'node:test';
import { Vector3 } from 'three';
import { Game, floorHeight } from '../src/prototypes/meltagerie/game.ts';

function game(seed = 1) {
  return new Game(() => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32);
}

// Independently trace visible bonds from the dish and hand. Internal
// braces, positional springs and cosmetic strands cannot suspend material.
function checkSupport(g, held) {
  const reached = new Set(g.particles.filter(p => {
    const r = Math.hypot(p.pos.x, p.pos.z);
    const slope = 3.8 * floorHeight(r) / (r || 1);
    return p === held || p.pos.y < floorHeight(r) + p.radius * Math.hypot(1, slope) + 0.04;
  }));
  let count;
  do {
    count = reached.size;
    for (const { a, b } of g.bonds) {
      if (reached.has(a)) reached.add(b);
      if (reached.has(b)) reached.add(a);
    }
  } while (reached.size > count);
  assert.equal(reached.size, g.particles.length, 'a detached piece is hovering');
}

test('cutting a support drops both isolated tips and whole forks while the hand holds the cut', () => {
  for (const index of [39, 15, 9]) {
    const g = game();
    const grip = g.particles[index], tip = g.particles[40];
    const start = tip.pos.y;
    g.drag(grip, new Vector3(-3, 4.5, 2));
    g.step(2);
    assert.ok(grip.piece && grip.pos.y > 4);
    assert.ok(tip.pos.y < start - 0.2);
    checkSupport(g, grip);
    g.release();
    g.step(2);
    checkSupport(g);
  }
});

test('a new fold can lose its root before it finishes growing', () => {
  const g = game();
  g.toss(0, 0);
  g.step(1.5);
  const grip = g.bonds.find(l => l.kind === 'growth').b;
  g.drag(grip, new Vector3(-3, 4.5, 2));
  g.step(2);
  assert.ok(grip.piece);
  checkSupport(g, grip);
  g.release();
  g.step(2);
  checkSupport(g);
});

test('a growing seam cannot propel a peeled deposit upwards', () => {
  const g = game();
  g.reset(true);
  g.toss(0, 0);
  g.step(2);
  g.toss(0, 0);
  g.step(0.98);
  assert.ok(g.bonds.some(l => l.kind === 'growth'));
  // Release the joined deposit from rest while the fold is still growing.
  for (const p of g.particles) {
    p.adhered = false;
    p.pos.y += 1.6;
    p.memory.copy(p.pos);
    p.vel.set(0, 0, 0);
  }
  const height = () => g.particles.reduce((sum, p) => sum + p.pos.y, 0) / g.particles.length;
  const start = height();
  g.step(0.4);
  assert.ok(height() < start - 0.5);
  g.step(1);
  checkSupport(g);
});

test('an absorbed deposit releases the material it was supporting', () => {
  const g = game();
  const support = g.particles[39], tip = g.particles[40];
  const start = tip.pos.y;
  // Age just the penultimate segment of a known high branch.
  support.cast = 1;
  g.throws = 8;
  g.drag(support, support.pos);
  g.release();
  g.step(2);
  assert.ok(!g.particles.includes(support) && g.particles.includes(tip));
  assert.ok(tip.pos.y < start - 0.4);
  checkSupport(g);
});
