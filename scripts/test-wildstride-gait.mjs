import test from 'node:test';
import assert from 'node:assert/strict';
import {
  bootContact,
  bootPose,
  pupPoint,
  pawContact,
  pupStep,
  rangerStep,
} from '../src/prototypes/wildstride/gait.ts';

const terrain = {
  path: (d) => 3.4 * Math.sin(d * 0.109) + 0.32 * Math.cos(d * 0.227),
  height: (_, z) => 1.12 * Math.sin(z * 0.133),
};

test('each stance stays on the footprint made at the instant of heel strike', () => {
  for (let index = 0; index < 400; ++index) {
    const side = index % 2 ? -1 : 1,
      print = bootContact(terrain, index);
    for (const progress of [0, 0.17, 0.42, 0.71]) {
      const pose = bootPose(terrain, (index + progress) * rangerStep, side);
      assert.ok(Math.hypot(print.x - pose.x, print.z - pose.z) < 1e-8);
      assert.ok(Math.abs(terrain.height(print.x, print.z) + 0.115 - pose.y) < 0.055);
    }
    const striding = bootPose(terrain, (index + 1.4) * rangerStep, side);
    assert.ok(striding.y - terrain.height(striding.x, striding.z) > 0.24);
  }
});

test('each diagonal pair of paw prints is centered on Moss’s own winding path', () => {
  for (let i = 0; i < 400; i++) {
    const pup = pupPoint(terrain, i * pupStep),
      front = pawContact(terrain, i, true),
      hind = pawContact(terrain, i, false);
    assert.ok(Math.abs(Math.hypot(pup.x - front.x, pup.z - front.z) - Math.hypot(0.09, 0.367)) < 1e-8);
    assert.ok(Math.abs(Math.hypot(pup.x - hind.x, pup.z - hind.z) - Math.hypot(0.125, 0.09)) < 1e-8);
    const across = (p) => Math.cos(p.yaw) * (p.x - pup.x) - Math.sin(p.yaw) * (p.z - pup.z);
    assert.ok(across(front) * across(hind) < 0);
    assert.equal(Math.sign(across(front)), i % 2 ? 1 : -1);
  }
});
