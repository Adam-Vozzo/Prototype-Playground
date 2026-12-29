import test from 'node:test';
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import { makeHero, workContact } from '../src/prototypes/wildstride/hero.ts';

// The mantle paints pixels into a canvas. The rig and its contact geometry
// run on the CPU, so no WebGL context is needed for these tests.
function rig() {
  const old = globalThis.document;
  globalThis.document = {
    createElement: () => ({ getContext: () => ({ fillRect() {} }) }),
  };
  try {
    return makeHero();
  } finally {
    if (old) globalThis.document = old;
    else delete globalThis.document;
  }
}

function pose(hero, activity, phase, coat = false) {
  hero.pose(phase, 0, 0, 0, 0, 0, false, 0, 0, false, activity, phase, undefined, coat);
  hero.root.updateMatrixWorld(true);
  const names = new Set();
  hero.root.traverseVisible((o) => {
    if (o.name) names.add(o.name);
  });
  return names;
}

test('each job uses its own tool and lands its edge on the hit frame', () => {
  const hero = rig();
  const blades = [
    ['chop', 'Axe blade', [0.271, 0.531, 0], [0, 0.94, -1.12]],
    ['mine', 'Pick head', [0.41, 0.36, 0], [0, 0.51, -1.05]],
    ['craft', 'Crafting hammer', [0, 0.384, -0.172], [0.08, 0.52, -1.01]],
  ];
  for (const [activity, name, edge, goal] of blades) {
    const tool = hero.root.getObjectByName(name);
    const tip = () => tool.localToWorld(new Vector3(...edge));
    for (const p of [0.04, 0.29, workContact, 0.82]) {
      const names = pose(hero, activity, p, true);
      for (const [, other] of blades) assert.equal(names.has(other), other === name);
      if (p === workContact) assert.ok(tip().distanceTo(new Vector3(...goal)) < 0.035);
      if (p === 0.29) assert.ok(tip().y > goal[1] + 0.6);
    }
  }
  const glove = hero.root.getObjectByName('Axe blade').parent;
  const bare = pose(hero, 'gather', workContact);
  assert.ok(glove.getWorldPosition(new Vector3()).distanceTo(new Vector3(0.08, 0.21, -0.72)) < 0.04);
  const sewing = pose(hero, 'sew', workContact);
  assert.ok(sewing.has('Folded wool'));
  for (const [, tool] of blades) assert.ok(!bare.has(tool) && !sewing.has(tool));
});

test('clothing, waxed gaiters and climbing picks are visible independently', () => {
  const hero = rig();
  for (const [coat, boots, picks] of [
    [false, false, false],
    [true, true, false],
    [false, false, true],
    [true, true, true],
    [false, true, false],
  ]) {
    hero.equip(boots, picks);
    const visible = pose(hero, null, 0, coat);
    assert.equal(visible.has('Fur coat'), coat);
    assert.equal(visible.has('Waxed gaiter'), boots);
    assert.equal(visible.has('Climbing picks'), picks);
  }
});
