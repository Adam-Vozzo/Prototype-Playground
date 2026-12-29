import test from 'node:test';
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import { rangerStep } from '../src/prototypes/wildstride/gait.ts';
import { makeHero } from '../src/prototypes/wildstride/hero.ts';

function ranger() {
  const old = globalThis.document;
  globalThis.document = { createElement: () => ({ getContext: () => ({ fillRect() {} }) }) };
  try {
    return makeHero();
  } finally {
    if (old) globalThis.document = old;
    else delete globalThis.document;
  }
}

test('both boot soles touch a slope from heel strike through toe off, including diagonal travel', () => {
  const h = ranger();
  const v = new Vector3();
  const boots = ['Right boot', 'Left boot'].map((name) => h.root.getObjectByName(name));
  for (const [across, along, yaw] of [[0.4, 0, 0], [0.22, 0.19, 1.3], [0.15, -0.38, -0.8]]) {
    const ground = (x, z) => across * x + along * z;
    h.root.rotation.y = yaw;
    for (let i = 0; i < 160; i++) {
      const metres = rangerStep * i / 80;
      const x = -Math.sin(yaw) * metres, z = -Math.cos(yaw) * metres;
      h.root.position.set(x, ground(x, z), z);
      h.pose(5 + i / 100, 0, 0, 0, 0, 0, false, 0, 0, false, null, 0, undefined, false, {
        metres, moving: true, ground,
      });
      if (i % 80 > 60) continue;
      const foot = boots[Math.floor(i / 80)];
      foot.updateWorldMatrix(true, false);
      const vertices = foot.geometry.getAttribute('position');
      let closest = Infinity;
      for (let j = 0; j < vertices.count; j++) {
        v.fromBufferAttribute(vertices, j).applyMatrix4(foot.matrixWorld);
        closest = Math.min(closest, v.y - ground(v.x, v.z));
      }
      assert.ok(Math.abs(closest) < 0.002, `${foot.name} at step ${i / 80} missed by ${closest} m`);
    }
  }
});

test('the spyglass travels in the glove and sits against the moving eye throughout a scan', () => {
  const h = ranger();
  h.root.position.set(21, 3, 15);
  h.root.rotation.y = 2.3;
  const tube = h.root.getObjectByName('Spyglass');
  const eyes = h.root.getObjectByName('Ranger eyes');
  const palm = h.root.getObjectByName('Axe blade').parent;
  const support = h.root.getObjectByName('Folded wool').parent;
  for (let i = 0; i <= 100; i++) {
    h.pose(1 + i / 35, 0, 0, 0, 0, 0, false, 0, 0, false, 'gather', i / 100, undefined, true, {
      ground: () => 3, action: 'scope',
    });
    const grip = tube.worldToLocal(palm.getWorldPosition(new Vector3()));
    assert.ok(grip.length() < 0.04, `tube left the glove at frame ${i}`);
    if (i < 15 || i > 85) continue;
    const other = tube.worldToLocal(support.localToWorld(new Vector3(0, -0.336, -0.018)));
    assert.ok(Math.hypot(other.x, other.y) < 0.11 && other.z < 0 && other.z > -0.25);
    const eye = tube.worldToLocal(eyes.localToWorld(new Vector3(0.088, 0, 0)));
    assert.ok(Math.hypot(eye.x, eye.y) < 0.001 && eye.z > 0.11 && eye.z < 0.15);
  }
});
