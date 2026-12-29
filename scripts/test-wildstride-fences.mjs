import assert from 'node:assert/strict';
import test from 'node:test';
import { makeCompanion } from '../src/prototypes/wildstride/companion.ts';
import { places } from '../src/prototypes/wildstride/echo.ts';
import { fences } from '../src/prototypes/wildstride/fences.ts';
import { ground } from '../src/prototypes/wildstride/geography.ts';
import { firstJourney, loadValley, navigator, populate, roam } from '../src/prototypes/wildstride/roam.ts';

// Use the endpoints sent to the renderer, independent of the spatial bins.
const segments = Object.entries(fences).flatMap(([id, runs]) => {
  const [x, z] = places[id];
  return runs.map(([a, b, c, d]) => [x + a, z + b, x + c, z + d]);
});
function separation(x, z) {
  let closest = Infinity;
  for (const [a, b, c, d] of segments) {
    const dx = c - a,
      dz = d - b;
    const along = Math.min(1, Math.max(0, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz)));
    closest = Math.min(closest, Math.hypot(x - a - along * dx, z - b - along * dz));
  }
  return closest;
}
test('all ten fence runs block travellers, with a usable gap in the wool fence', () => {
  const s = firstJourney(2102985368);
  const nav = navigator(s, populate(s.seed, true));
  assert.equal(segments.length, 10);
  for (const [a, b, c, d] of segments) {
    for (let i = 0; i <= 40; i++) assert.ok(!nav.clear(a + ((c - a) * i) / 40, b + ((d - b) * i) / 40));
  }
  assert.equal(nav.clear(7.3, 91.5), false);
  assert.equal(nav.clear(31.6, 81.5), false);
  assert.equal(nav.clear(4, 119.53), false);
  assert.equal(nav.clear(3, 91.5), true);
  assert.equal(nav.clear(0, 99), false);
  assert.equal(nav.clear(0, 101.9), true);
});

test('Moss and the ranger use the gate and go around the pen and croft rails on real gathering orders', () => {
  // Exercise the compressed path and the separate follower under irregular
  // frame timing, including the maximum simulation step at 4x speed.
  for (const [x, z, X, Z, gate] of [
    [0, 104, 6, 82, true],
    [0, 93, -4, 89, false],
    [31, 83, 35, 73, false],
    [4, 121, 3.8, 94, false],
  ]) {
    const s = firstJourney(2102985368);
    s.x = x;
    s.z = z;
    const v = roam(s);
    const target = v.sites.find((p) => p.x === X && p.z === Z);
    assert.ok(target && v.direct(target));
    const pup = makeCompanion({ height: ground, walkable: v.nav.clear });
    let m = pup.update(0, s.x, s.z, s.yaw);
    const before = s.bag[target.kind];
    const through = [false, false];
    for (let i = 0; i < 300 && s.bag[target.kind] === before; i++) {
      const dt = [1 / 60, 0.04, 0.1, 0.24, 0.48][i % 5];
      const previous = [
        { x: s.x, z: s.z },
        { x: m.x, z: m.z },
      ];
      v.tick(dt);
      m = pup.update(dt, s.x, s.z, s.yaw);
      assert.ok(Math.hypot(m.x - s.x, m.z - s.z) < 3.5);
      for (const [j, body] of [s, m].entries()) {
        const last = previous[j];
        assert.ok(v.nav.clear(body.x, body.z));
        assert.ok(separation(body.x, body.z) > 0.8);
        if (last.z > 91.5 && body.z <= 91.5) {
          const crossing = last.x + ((91.5 - last.z) * (body.x - last.x)) / (body.z - last.z);
          through[j] = crossing > 2.7 && crossing < 3.4;
        }
      }
    }
    assert.ok(s.bag[target.kind] > before);
    assert.deepEqual(through, [gate, gate]);
  }
});

test('generated resources leave space for working beside the fences', () => {
  for (const seed of [1, 7, 18, 42, 59, 2102985368]) {
    for (const p of populate(seed, true)) if (!p.place) assert.ok(separation(p.x, p.z) >= 2);
  }
});

test('a save overlapping new geometry is recovered locally and the landmark order resumes', () => {
  for (const [x, z, place] of [
    [7.85, 91.5, 'woolly'],
    [31.6, 81.5, 'stile'],
    [4, 119.53, 'flag'],
    [0, 98.6, 'bells'],
  ]) {
    const before = firstJourney(42);
    const v = roam(before);
    assert.ok(v.visit(v.destinations.get(place)));
    Object.assign(before, { x, z });
    const s = loadValley(JSON.stringify(before), 0);
    const resumed = roam(s);
    assert.ok(resumed.nav.clear(s.x, s.z));
    assert.ok(Math.hypot(x - s.x, z - s.z) < 2.5);
    assert.equal(resumed.target.place, place);
    const site = resumed.target;
    for (let i = 0; i < 800 && s.visiting; i++) {
      resumed.tick(0.1);
      assert.ok(resumed.nav.clear(s.x, s.z));
    }
    assert.ok(!s.visiting);
    assert.ok(Math.hypot(site.x - s.x, site.z - s.z) <= site.reach + 0.05);
  }
});

test('finishing either crossing leaves the earlier rope route available', () => {
  for (const choice of ['lift', 'ferry']) {
    const s = firstJourney(23);
    s.opening.tasks.push('post');
    Object.assign(s.opening, { choice, built: true, convoy: 1 });
    const nav = navigator(s, populate(s.seed, true));
    assert.ok(nav.clear(2, 12));
    assert.ok(nav.clear(choice === 'lift' ? 32 : -32, 12));
  }
});
