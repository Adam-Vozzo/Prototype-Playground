import assert from 'node:assert/strict';
import test from 'node:test';
import { campaign, journey } from '../src/prototypes/slingkin/course.ts';
import { contains, simulate, touchesGem } from '../src/prototypes/slingkin/physics.ts';
import { routes, zoneSize } from '../src/prototypes/slingkin/progress.ts';
import { terrainFor } from '../src/prototypes/slingkin/terrain.ts';
import { solutions } from './slingkin-solutions.mjs';

const { chapter } = routes(campaign, journey.length);
const islands = Array.from({ length: journey.length / zoneSize }, (_, zone) => chapter(zone, true));

test('each island showcases a different opening stunt and a longer mixed-mechanic run', () => {
  const openers = new Set();
  for (const ids of islands) {
    const courses = ids.map(id => journey[id]);
    const opener = courses[0], start = opener.stops[0];
    const [[aim, power]] = solutions[ids[0]], mark = opener.stops[aim];
    const shot = simulate(opener, terrainFor(opener), start, mark.x - start.x, mark.z - start.z, power / 100);
    assert.ok(opener.par <= 6 && shot.events.length >= 2, opener.name);
    assert.ok(shot.landed >= 0, opener.name);
    const stunt = shot.events.map(event => event.kind).join('/');
    assert.ok(!openers.has(stunt), opener.name);
    openers.add(stunt);
    if (opener.name === 'Jack in a Box') {
      for (const gem of opener.gems) assert.ok(shot.frames.some(p => touchesGem(p, gem)), 'one pull, three gems');
    }
    const pads = course => new Set(course.stops.map(p => p.kind).filter(Boolean));
    const available = new Set(courses.flatMap(course => [...pads(course)]));
    assert.deepEqual(available, new Set(['brake', 'ice', 'portal', 'spring', 'fan', 'bank', 'thorn']));
    assert.ok(courses.some(c => c.par >= 12 && pads(c).size >= 4), opener.name);
  }
});

test('each bonus island has a well that returns to a playable junction with another way out', () => {
  for (const ids of islands) {
    let returns = 0;
    for (const id of ids) {
      const { name, stops, cache, trails: [route] } = journey[id];
      const anchors = [...stops, cache];
      for (const [i, a] of anchors.entries()) {
        for (const b of anchors.slice(i + 1)) {
          assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > 3, name + ' has overlapping stops');
        }
      }
      for (const [i, index] of route.entries()) {
        const first = route.indexOf(index);
        if (i === first) continue;
        const portal = stops[route[i - 1]], junction = stops[index];
        assert.equal(portal.kind, 'portal', name);
        assert.equal(portal.to, index, name);
        assert.equal(junction.kind, undefined, name);
        assert.notEqual(route[i + 1], route[first + 1], name);
        returns++;
      }
    }
    assert.ok(returns > 0);
  }
});

test('World Tour ends its long combination with a real slide across the ice', () => {
  const id = islands.at(-1).at(-1), course = journey[id], terrain = terrainFor(course);
  let feet = course.stops[0], sequence = [];
  for (const [aim, power] of solutions[id]) {
    const point = aim === 'friend' ? course.cache : course.stops[aim];
    const shot = simulate(course, terrain, feet, point.x - feet.x, point.z - feet.z, power / 100);
    feet = shot.frames.at(-1);
    if (shot.events.length > sequence.length) sequence = shot.events.map(e => e.kind);
  }
  assert.deepEqual(sequence, ['bank', 'fan', 'bank', 'spring', 'fan', 'ice']);
  assert.ok(contains(course.stops.at(-1), feet.x, feet.z));
});
