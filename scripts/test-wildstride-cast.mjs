import test from 'node:test';
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import { makeHero } from '../src/prototypes/wildstride/hero.ts';
import { rangerStep } from '../src/prototypes/wildstride/gait.ts';
import { makeCompanion, poseCompanion } from '../src/prototypes/wildstride/companion.ts';
import { makePup } from '../src/prototypes/wildstride/wonders.ts';
import { Batch } from '../src/prototypes/wildstride/mesh.ts';
import { footropeRail } from '../src/prototypes/wildstride/footrope.ts';

function rig() {
  const old = globalThis.document;
  globalThis.document = { createElement: () => ({ getContext: () => ({ fillRect() {} }) }) };
  try {
    return makeHero();
  } finally {
    if (old) globalThis.document = old;
    else delete globalThis.document;
  }
}
const ground = (x, z) => 0.144 * x + 0.051 * z;
function pose(hero, time, field, task = null, phase = 0.55) {
  hero.pose(time, 0, 0, 0, 0, 0, false, 0, 0, false, task, phase, undefined, false, { ground, ...field });
  hero.root.updateMatrixWorld(true);
}

test('smoothing keeps ring seams, triangle order and the hard cap normals', () => {
  const tube = (round) => {
    const batch = new Batch(round);
    batch.beam([0, 0, 0], [0, 1, 0], 1, 1, 0xffffff, 8);
    return batch.finish().geometry.attributes;
  };
  const flat = tube(false),
    soft = tube(true);
  assert.deepEqual(flat.position.array, soft.position.array);
  const n = (i) => new Vector3().fromBufferAttribute(soft.normal, i);
  assert.ok(n(1).distanceTo(n(6)) < 1e-6);
  assert.equal(n(48).y, -1);
  assert.equal(n(soft.normal.count - 1).y, 1);
  assert.ok(Math.abs(n(0).y) < 1e-6);
});

test('oblique travel locks the ankle, emits one print per landing and survives a camera redraw', () => {
  const hero = rig(),
    yaw = 1.11;
  const events = [];
  let contact;
  for (let i = 0; i <= 150; i++) {
    const metres = (i / 24) * rangerStep;
    const x = 5 - Math.sin(yaw) * metres,
      z = 16 - Math.cos(yaw) * metres;
    hero.root.rotation.y = yaw;
    hero.root.position.set(x, ground(x, z), z);
    const field = { metres, moving: true };
    pose(hero, 12 + i / 60, field);
    const ankle = hero.root.getObjectByName('Right boot').getWorldPosition(new Vector3());
    if (i === 48) contact = ankle;
    if (i > 48 && i < 64) assert.ok(Math.hypot(contact.x - ankle.x, contact.z - ankle.z) < 1e-5);
    for (const print of hero.footfalls) {
      assert.equal(print.y, ground(print.x, print.z));
      assert.ok(Math.abs(print.yaw - yaw) < 1e-6);
      events.push(print.side);
    }
    pose(hero, 12 + i / 60, field);
    assert.equal(hero.footfalls.length, 0);
  }
  assert.deepEqual(events, [-1, 1, -1, 1, -1, 1]);
});

test('the climbing line travels from the glove to the same pack socket after a skip or reload', () => {
  const hero = rig();
  hero.root.position.set(31, 2, 8);
  hero.root.rotation.y = -1.92;
  const item = hero.root.getObjectByName('Climbing line');
  pose(hero, 1, { line: false });
  assert.equal(item.visible, false);
  pose(hero, 1, { line: true, reveal: 1.04 });
  assert.equal(item.visible, true);
  assert.ok(item.position.z < -0.4 && item.position.y > 1.2);
  assert.ok(item.children[0].visible);
  pose(hero, 1, { line: true, reveal: 2.6 });
  const clipped = item.position.clone();
  assert.ok(clipped.z > 0.46 && !item.children[0].visible);
  for (const skip of [{ reveal: 0 }, { reveal: 1.04, reduced: true }]) {
    pose(hero, 1, { line: true, ...skip });
    assert.ok(item.position.distanceTo(clipped) < 1e-6);
  }
});

test('working props match the activity and never survive a redirect', () => {
  const hero = rig();
  const tools = ['Crafting hammer', 'Working braid', 'Spyglass', 'Fleece shears', 'Axe blade', 'Pick head'];
  for (const [place, kind, work, tool] of [
    ['iva', 'story', 'craft', 'Working braid'],
    ['iva', 'story', 'gather', undefined],
    ['glass', 'story', 'gather', 'Spyglass'],
    [undefined, 'wool', 'gather', 'Fleece shears'],
    ['smith', 'story', 'craft', 'Crafting hammer'],
    ['cedar', 'story', 'chop', 'Axe blade'],
    ['counter', 'story', 'mine', 'Pick head'],
    [undefined, undefined, null, undefined],
  ]) {
    pose(hero, 3, { place, kind }, work);
    const names = new Set();
    hero.root.traverseVisible((o) => names.add(o.name));
    assert.deepEqual(
      tools.filter((name) => names.has(name)),
      tool ? [tool] : [],
    );
  }
});

test('Moss sets all four paws on an inclined surface while waiting', () => {
  const dog = makePup(),
    follower = makeCompanion({ height: ground });
  const motion = follower.update(0, 3, 6, 0.4);
  for (let i = 1; i <= 75; i++) poseCompanion(dog, motion, i / 60, ground);
  const paws = [];
  dog.root.traverse((o) => {
    if (o.name.endsWith(' paw')) paws.push(o.getWorldPosition(new Vector3()));
  });
  assert.equal(paws.length, 4);
  for (const p of paws) assert.ok(Math.abs(p.y - ground(p.x, p.z) - 0.044) < 0.005);
});

test('a standing turn lifts one foot while keeping the other heel planted', () => {
  const hero = rig();
  const boot = (name) => hero.root.getObjectByName(name).getWorldPosition(new Vector3());
  pose(hero, 10, {});
  const fixed = boot('Right boot'),
    free = boot('Left boot');
  hero.root.rotation.y = 0.25;
  pose(hero, 10.04, {});
  hero.root.rotation.y = 0.58;
  pose(hero, 10.1, {});
  assert.ok(boot('Right boot').distanceTo(fixed) < 1e-5);
  assert.ok(boot('Left boot').y > free.y + 0.04);
  assert.equal(hero.footfalls.length, 0);
});

test('the glove follows the sagging first rope in both directions', () => {
  const { width, height } = footropeRail(9);
  for (const yaw of [0, Math.PI]) {
    const hero = rig();
    hero.root.position.set(2, 1.5, 12);
    hero.root.rotation.y = yaw;
    pose(hero, 2, { line: true, metres: 9, moving: true, ground: () => 1.5 });
    const hand = hero.root.getObjectByName('Axe blade').parent.getWorldPosition(new Vector3());
    assert.ok(Math.abs(hand.x - (2 + width * Math.cos(yaw))) < 0.07);
    assert.ok(Math.abs(hand.y - (1.5 + height)) < 0.07);
  }
});
