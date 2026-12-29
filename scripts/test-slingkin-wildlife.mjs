import assert from 'node:assert/strict';
import test from 'node:test';
import { journey } from '../src/prototypes/slingkin/course.ts';
import { Camera } from '../src/prototypes/slingkin/stack.ts';
import { terrainFor } from '../src/prototypes/slingkin/terrain.ts';
import { Valley, grove, landscape, settlement, wildlife, wildlifePaths } from './slingkin-renderer.mjs';

test('all six species keep to dry, level paths clear of props, bridges and pickups', () => {
  const kinds = new Set(), home = grove(journey.map(() => null));
  for (const course of [...journey, home.course]) {
    const garden = course === home.course;
    const land = garden ? home.land : terrainFor(course);
    if (garden) landscape(land, home.props);
    else settlement(course, land, new Valley(course, land));
    const paths = wildlifePaths(course, land, garden);
    assert.ok(paths.length >= 1 && paths.length <= (garden ? 2 : Math.floor((course.stops.length + 1) / 4)), course.name);
    assert.ok(paths.every(p => paths.every(q => p === q || Math.hypot(p.x - q.x, p.z - q.z) >= (garden ? 10 : 14))));
    assert.deepEqual(paths, wildlifePaths(course, land, garden), 'restarting should keep the same neighbours');
    for (const path of paths) {
      kinds.add(path.kind);
      for (let j = -20; j <= 20; j++) {
        const x = path.x + path.dx * j / 20, z = path.z + path.dz * j / 20;
        assert.equal(land.height(x, z), path.y, course.name);
        assert.ok(!land.wet(x, z) && !land.blocked(x, path.y, z) && !land.unsafeRest(x, path.y, z), course.name);
        for (const p of [course.cache, ...course.gems, ...course.stops, ...land.crossings]) {
          assert.ok(Math.hypot(x - p.x, z - p.z) > 1.5, course.name);
        }
      }
    }
  }
  assert.equal(kinds.size, 6);
});

test('unusable terrain never spawns animals, even when no safe fallback exists', () => {
  const course = journey[0], land = terrainFor(course);
  for (const obstacles of [{ waterDistance: () => -1 }, { blocked: () => true }, { unsafeRest: () => true }]) {
    assert.deepEqual(wildlifePaths(course, { ...land, ...obstacles }), []);
  }
});

test('First Flight wildlife follows the world clock in both views and respects depth and reduced motion', () => {
  const course = journey[0], land = terrainFor(course);
  settlement(course, land, new Valley(course, land));
  for (const portrait of [false, true]) {
    const angle = portrait ? .12 : Math.PI / 4, tilt = portrait ? .69 : .54;
    const cam = Object.assign(new Camera(), {
      angle, c: Math.cos(angle), s: Math.sin(angle), tilt, lift: Math.sqrt(1 - tilt ** 2),
      cx: portrait ? 80 : 270, cy: portrait ? 250 : 230, scale: 24,
    });
    const draw = wildlife(course, land);
    const frame = (time, reduced = false, hidden = () => false) => {
      const spans = [];
      draw({
        canvas: { width: portrait ? 195 : 640, height: portrait ? 422 : 360 },
        fillRect(x, y, w, h) {
          assert.ok([x, y, w, h].every(Number.isInteger));
          spans.push([x, y, w, h, this.fillStyle]);
        },
      }, cam, hidden, course.stops[0], time, reduced);
      return spans;
    };
    const initial = frame(0), moving = frame(.7);
    assert.ok(initial.some(([x, y]) => Math.hypot(x - cam.cx, y - cam.cy) < 80), 'visible near the tee');
    assert.notDeepEqual(moving, initial);
    assert.notDeepEqual(frame(4), moving);
    assert.deepEqual(frame(6, true), frame(18, true));
    assert.deepEqual(frame(20, false, () => true), []);
  }
});
