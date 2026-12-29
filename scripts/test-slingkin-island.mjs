import assert from 'node:assert/strict';
import test from 'node:test';
import { bonusIsland, landscape, projectVolume } from './slingkin-renderer.mjs';
import { campaign, journey } from '../src/prototypes/slingkin/course.ts';
import { simulate } from '../src/prototypes/slingkin/physics.ts';
import { routes, zoneSize } from '../src/prototypes/slingkin/progress.ts';
import { Camera } from '../src/prototypes/slingkin/stack.ts';
import { voxel } from '../src/prototypes/slingkin/terrain.ts';

const paths = routes(campaign, journey.length);
const islands = Array.from({ length: journey.length / zoneSize }, (_, i) => i);
const saved = { shots: 4, gems: 3, rescued: true, fruit: true };
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

test('each island serves its twelve bonus levels in clockwise order with a central way back', () => {
  for (const zone of islands) {
    const book = journey.map((_, i) => campaign.includes(i) ? saved : null);
    const { gates, home, arrival, course, friends } = bonusIsland(zone, book);
    assert.equal(course.world, zone * 4);
    assert.equal(gates.length, 12);
    assert.equal(friends.length, 0);
    assert.equal(distance(home, { x: 0, z: 0 }), 0);
    assert.equal(distance(arrival, course.stops[0]), 0);
    assert.ok(distance(home, arrival) >= 4 && distance(home, arrival) < 5, 'Spawn clear of the portal and its label');
    for (const [i, id] of paths.chapter(zone, true).entries()) {
      const gate = gates[i], next = gates[(i + 1) % gates.length];
      assert.ok(gate.x * next.z - gate.z * next.x > 0);
      assert.ok(gates.every(p => p === gate || distance(gate, p) > 4));
      book[id] = saved;
      const island = bonusIsland(zone, book);
      assert.equal(island.friends.length, i + 1);
      assert.ok(distance(island.friends[i], gate) < 2);
    }
  }
});

test('all bonus shores ground the gates, friends and each base voxel while ripples stay offshore', () => {
  for (const zone of islands) {
    const { land, props, water, friends, home, arrival, gates } = bonusIsland(zone, journey.map(() => saved));
    landscape(land, props);
    assert.ok(water.length && water.every(p => land.wet(p.x, p.z)));
    for (const p of [arrival, home, ...gates, ...friends]) {
      assert.equal(land.height(p.x, p.z), p.y);
      assert.ok(!land.wet(p.x, p.z) && !land.unsafeRest(p.x, p.y, p.z));
    }
    for (const { model, p, yaw } of props) {
      const { bottom, data, w } = model.bake();
      const c = Math.cos(yaw), s = Math.sin(yaw), r = w >> 1;
      for (let x = -r; x <= r; x++) for (let z = -r; z <= r; z++) {
        if (!data[(-bottom * w + z + r) * w + x + r]) continue;
        for (const a of [x - .5, x + .5]) for (const b of [z - .5, z + .5]) {
          const u = p.x + (a * c + b * s) * voxel, v = p.z + (b * c - a * s) * voxel;
          assert.ok(!land.wet(u, v) && land.height(u, v) >= p.y + bottom * voxel - .001,
            'unsupported scenery in zone ' + zone + ' at ' + u + ', ' + v);
        }
      }
    }
  }
});

test('the island scenery leaves each doorway and spawn clear in both camera layouts', () => {
  for (const zone of islands) {
    const { props, gates, home, arrival } = bonusIsland(zone, journey.map(() => null));
    for (const tilt of [.62, .74]) {
      const cam = Object.assign(new Camera(), {
        scale: 40, angle: Math.PI / 4, c: Math.SQRT1_2, s: Math.SQRT1_2, tilt, lift: Math.sqrt(1 - tilt ** 2),
      });
      const doors = [...gates, home, arrival].map(p => cam.point(p));
      for (const { p, yaw, model } of props) {
        const location = cam.point(p);
        const { ink, width, height, ox, oy } = projectVolume(model.bake(), cam, yaw, voxel);
        for (const door of doors) {
          const dx = location.x - door.x - ox, dy = location.y - door.y - oy;
          // Reserve the arch face, threshold and keystone in the arrival view.
          const left = Math.max(0, Math.ceil(-1.15 * cam.scale - dx));
          const top = Math.max(0, Math.ceil(-2.08 * cam.scale - dy));
          const right = Math.min(width, 1.15 * cam.scale - dx);
          const bottom = Math.min(height, .36 * cam.scale - dy);
          for (let y = top; y < bottom; y++) for (let x = left; x < right; x++) {
            assert.equal(ink[y * width + x], 0, 'obstructed doorway in zone ' + zone);
          }
        }
      }
    }
  }
});

test('every bonus gate is a single sling from its neighbours and the central portal in both directions', () => {
  for (const zone of islands) {
    const { land, props, course, home, gates } = bonusIsland(zone, journey.map(() => saved));
    landscape(land, props);
    function sling(a, b, tolerance) {
      const x = b.x - a.x, z = b.z - a.z;
      for (const turn of [-.04, 0, .04]) for (const adjust of [-.04, 0, .04]) {
        const shot = simulate(course, land, a, x - turn * z, z + turn * x, distance(a, b) / 10 + adjust);
        assert.ok(shot.landed >= 0 && distance(shot.frames.at(-1), b) < tolerance,
          'obstructed route on ' + course.name + ' ' + JSON.stringify({ a, b, turn, adjust }));
      }
    }
    for (const path of course.trails) for (let i = 1; i < path.length; i++) {
      const a = course.stops[path[i - 1]], b = course.stops[path[i]];
      sling(a, b, .63);
      sling(b, a, .63);
    }
    // A full pull falls just short of a corner's centre, inside its threshold.
    for (const [i, gate] of gates.entries()) {
      const next = gates[(i + 1) % gates.length];
      sling(gate, next, .63);
      sling(next, gate, .63);
      sling(gate, home, .85);
      sling(home, gate, .85);
    }
  }
});
