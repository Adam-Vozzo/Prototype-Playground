import assert from 'node:assert/strict';
import test from 'node:test';
import { campaign, journey } from '../src/prototypes/slingkin/course.ts';
import { simulate, touchesGem } from '../src/prototypes/slingkin/physics.ts';
import { terrainFor } from '../src/prototypes/slingkin/terrain.ts';
import { originals, rescues, solutions } from './slingkin-solutions.mjs';

const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

test('story pickups leave the flag, tee and other objectives readable on the map', () => {
  for (const id of campaign) {
    const { name, stops, gems, cache } = journey[id];
    const marks = [stops[0], ...gems, cache, stops.at(-1)];
    for (const [i, p] of marks.entries()) {
      for (const q of marks.slice(i + 1)) assert.ok(distance(p, q) > 3, name);
    }
  }
});

function throws(id, route) {
  const course = journey[id], land = terrainFor(course);
  let feet = course.stops[0];
  return route.map(([target, pull]) => {
    const aim = target === 'friend' ? course.cache : course.stops[target];
    const shot = simulate(course, land, feet, aim.x - feet.x, aim.z - feet.z, pull / 100);
    feet = shot.frames.at(-1);
    return shot;
  });
}

test('the two trails painted beside each rescue clearing match the actual detour', () => {
  for (const id of campaign) {
    // The opening courses include a bespoke bridge and off-axis leaps.
    if (originals.includes(id)) continue;
    const { name, stops, cache } = journey[id];
    const route = rescues[id], at = route.findIndex(([target]) => target === 'friend');
    assert.ok(at >= 0, name);
    const shots = throws(id, route);
    const arrive = at ? shots[at - 1].landed : 0;
    const rejoin = shots[at + 1].landed;
    const nearest = stops.filter(p => !p.kind).sort((a, b) => distance(a, cache) - distance(b, cache));
    assert.deepEqual(new Set(nearest.slice(0, 2)), new Set([stops[arrive], stops[rejoin]]), name);
  }
});

test('signature set pieces use the full motion of a single sling', () => {
  const runs = [
    [19, ['spring', 'spring']], // Double Drift
    [57, ['spring', 'ice']], // Frozen Spring
    [84, ['bank', 'bank', 'bank']], // Double Tongue
    [122, ['spring', 'fan', 'bank', 'brake']], // Cradle
    [143, ['bank', 'fan', 'ice']], // Rising Tide
    [184, ['fan', 'bank', 'spring']], // Windfall
  ];
  for (const [id, kinds] of runs) {
    const { name, gems } = journey[id];
    const flight = throws(id, solutions[id]).find(shot => shot.events.map(e => e.kind).join() === kinds.join());
    assert.ok(flight, name);
    if (id === 19) {
      // Both airborne gems should be taken on the double bounce.
      for (const gem of gems.slice(0, 2)) assert.ok(flight.frames.some(p => touchesGem(p, gem)), name);
    }
  }
});
