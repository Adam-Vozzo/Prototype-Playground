import assert from 'node:assert/strict';
import test from 'node:test';
import { makeCompanion } from '../src/prototypes/wildstride/companion.ts';
import { height } from '../src/prototypes/wildstride/geography.ts';
import { fresh, navigator, populate, realms } from '../src/prototypes/wildstride/roam.ts';

const flat = { height: () => 0 };
const { PI, hypot, abs, sin } = Math;
test('Moss keeps his side through a U-turn, waits before sitting and ignores camera changes', () => {
  const pup = makeCompanion(flat);
  let last = { ...pup.update(0, 0, 0, 0) },
    rotation = 0;
  for (let i = 1; i <= 600; i++) {
    const z = Math.min(i, 600 - i) / 30;
    const m = pup.update(1 / 60, sin(i) * 0.00001, z, i < 300 ? 0 : PI);
    assert.ok(m.x < -0.94);
    const turn = abs(m.yaw - last.yaw);
    assert.ok(turn <= 5.4 / 60 + 1e-8);
    rotation += turn;
    assert.ok(m.stride >= last.stride);
    assert.ok(abs(m.distance - last.distance - hypot(m.x - last.x, m.z - last.z)) < 1e-6);
    assert.equal(m.resting, false);
    last = { ...m };
  }
  assert.ok(abs(rotation - PI) < 0.02);
  for (let i = 0; i < 240; i++) last = pup.update(1 / 60, 0, 0, 8 * sin(i));
  assert.equal(last.resting, true);
  assert.equal(last.speed, 0);
  assert.ok(last.gait < 1e-6);
  const sleeping = { ...last };
  assert.deepEqual(pup.update(0, 0, 0, PI), sleeping);
  const awake = pup.update(1 / 60, 0.04, 0, PI);
  assert.ok(hypot(awake.x - sleeping.x, awake.z - sleeping.z) < 0.01);
});
test('Moss stays grounded on slopes and travels consistently across long and short frames', () => {
  function sample(rate) {
    const pup = makeCompanion({ height: (x, z) => 0.12 * x + 0.23 * z });
    pup.update(0, 0, 0, 0);
    let m;
    for (let i = 1; i <= rate * 9; i++) m = pup.update(1 / rate, 0, (2 * i) / rate, 0);
    assert.ok(abs(m.y - (0.12 * m.x + 0.23 * m.z)) < 1e-8);
    assert.ok(abs(m.pitch - Math.atan(0.23)) < 1e-8);
    assert.ok(abs(m.roll + Math.atan(0.12)) < 1e-8);
    return m;
  }
  const smooth = sample(60),
    slow = sample(4);
  assert.ok(abs(smooth.distance - slow.distance) < 1e-6);
  assert.ok(abs(smooth.stride - slow.stride) < 1e-6);
});
test('a blind right-angle passage gets the wolf to the other side without clipping', () => {
  const walkable = (x, z) => (abs(x) < 0.35 && z < 4) || (abs(z - 4) < 0.35 && x > -0.35);
  const pup = makeCompanion({ ...flat, walkable });
  let m = pup.update(0, 0, 0, 0);
  for (let i = 1; i <= 270; i++) {
    const x = Math.max(0, i / 30 - 4),
      z = Math.min(4, i / 30);
    m = pup.update(1 / 60, x, z, x === 0 ? 0 : PI / 2);
    assert.ok(walkable(m.x, m.z));
    assert.ok(hypot(m.x - x, m.z - z) < 2);
  }
  assert.ok(m.x > 3.5);
});
test('a follower can navigate a seeded valley through each biome under irregular timing', () => {
  for (const seed of [2102985368, 15]) {
    const s = fresh(seed);
    s.worn = [...realms];
    const world = populate(seed),
      nav = navigator(s, world);
    const pup = makeCompanion({ height, walkable: nav.clear });
    let m = pup.update(0, s.x, s.z, s.yaw),
      i = 0;
    for (const kind of ['wool', 'wood', 'flint', 'frost', 'fen', 'crag', 'tower']) {
      const target = world.find((point) => point.kind === kind);
      const path = nav.route(target);
      assert.ok(path.length);
      for (const pt of path) {
        let length = hypot(pt.x - s.x, pt.z - s.z);
        while (length > 1e-6) {
          const dt = Math.min([0.033, 0.125, 0.045, 0.016, 0.095, 0.2][i++ % 6], length / 2.6);
          const dx = pt.x - s.x,
            dz = pt.z - s.z;
          s.x += (dx * dt * 2.6) / length;
          s.z += (dz * dt * 2.6) / length;
          const yaw = m.yaw;
          m = pup.update(dt, s.x, s.z, Math.atan2(dx, dz));
          assert.ok(nav.clear(m.x, m.z));
          assert.ok(hypot(m.x - s.x, m.z - s.z) < 3.5);
          assert.ok(abs(m.yaw - yaw) <= dt * 5.4 + 1e-8);
          assert.equal(m.y, height(m.x, m.z));
          length = hypot(pt.x - s.x, pt.z - s.z);
        }
      }
    }
  }
});
