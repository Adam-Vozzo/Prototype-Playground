// Replay the verified inputs against the same occupied cells as the renderer.
// Every canonical shot also gets a small aiming or power error. This catches
// trees that leave exactly one pixel of clearance on the intended approach.
import assert from 'node:assert/strict';
import test from 'node:test';
import { Valley, settlement } from './slingkin-renderer.mjs';
import { campaign, journey } from '../src/prototypes/slingkin/course.ts';
import { terrainFor } from '../src/prototypes/slingkin/terrain.ts';
import { contains, simulate, touchesGem } from '../src/prototypes/slingkin/physics.ts';
import { solutions, rescues, shortcuts } from './slingkin-solutions.mjs';

function populated(course) {
  const land = terrainFor(course);
  settlement(course, land, new Valley(course, land));
  assert.equal(typeof land.blocked, 'function');
  return land;
}

test('a shot into the mill drops outside the wall and can return to the tee', () => {
  const course = journey[0], tee = course.stops[0], land = populated(course);
  const shot = simulate(course, land, tee, -4.4, -.6, .55);
  const feet = shot.frames.at(-1);
  assert.ok(feet.x < -1 && feet.x > -4.4);
  assert.ok(shot.frames.every(p => !land.blocked(p.x, p.y, p.z)));
  assert.equal(feet.y, land.height(feet.x, feet.z));
  assert.equal(simulate(course, land, feet, -feet.x, -feet.z, .25).landed, 0);
});

test('off-course shots near landmarks leave room to launch again', () => {
  for (let id = 0; id < journey.length; id += 16) {
    const course = journey[id], land = populated(course);
    const launch = (p, a, power) => simulate(course, land, p, Math.cos(a), Math.sin(a), power);
    const origins = [course.stops[0], course.stops.at(-1), ...land.crossings];
    for (const start of origins) for (const power of [.25, .45, .7]) for (let i = 0; i < 24; i++) {
      const shot = launch(start, i * Math.PI / 12, power);
      assert.ok(shot.frames.every(p => !land.blocked(p.x, p.y, p.z)), course.name);
      if (shot.landed < 0) continue;
      const p = shot.frames.at(-1);
      assert.ok(!land.unsafeRest(p.x, p.y, p.z), course.name);
      const back = Math.atan2(start.z - p.z, start.x - p.x);
      let open = false;
      for (let j = 0; j < 24 && !open; j++) {
        const next = launch(p, back + j * Math.PI / 12, j % 2 ? .6 : .25);
        const q = next.frames.at(-1);
        open = next.landed >= 0 && Math.hypot(p.x - q.x, p.z - q.z) > 1;
      }
      assert.ok(open, course.name + ' trapped at ' + [p.x, p.z]);
    }
  }
});

function replay(course, land, route, label) {
  const bare = { ...land, blocked: undefined, unsafeRest: undefined };
  let feet = course.stops[0];
  for (const [i, [destination, power]] of route.entries()) {
    const target = destination === 'friend' ? course.cache : course.stops[destination];
    const angle = Math.atan2(target.z - feet.z, target.x - feet.x);
    const context = course.name + ', ' + label + ' pull ' + (i + 1);
    const launch = (field, aim = 0, pull = 0) =>
      simulate(course, field, feet, Math.cos(angle + aim), Math.sin(angle + aim), (power + pull) / 100);
    const planned = launch(bare), shot = launch(land);
    for (const path of [planned, launch(bare, Math.PI / 90), launch(bare, -Math.PI / 90),
      launch(bare, 0, 4), launch(bare, 0, -4)]) {
      const hit = path.frames.find(p => land.blocked(p.x, p.y, p.z));
      if (hit) assert.fail(context + ' obstructed at ' + [hit.x, hit.y, hit.z].map(n => n.toFixed(2)).join(', '));
      const end = path.frames.at(-1);
      assert.ok(!land.unsafeRest(end.x, end.y, end.z), context + ' needs takeoff room');
    }
    assert.equal(shot.landed, planned.landed, context);
    assert.deepEqual(shot.frames.at(-1), planned.frames.at(-1), context);
    feet = shot.frames.at(-1);
  }
}

test('the precision lines trade distance for accuracy and still meet the level objective', () => {
  const zones = new Set();
  let fruit = 0, tradeoffs = 0;
  const islands = new Set();
  for (const [id, route] of shortcuts.entries()) {
    if (!route) continue;
    (campaign.includes(id) ? zones : islands).add(Math.floor(id / 16));
    const course = journey[id], land = populated(course);
    const { stops, gems, cache, name, goal, trails } = course;
    assert.ok(route.length < course.par, name);
    const fork = trails.at(-1).filter(index => !trails[0].includes(index));
    assert.ok(fork.length > 0, name);
    const taken = new Set(), visited = new Set();
    let feet = stops[0], rescued = false;
    for (const [i, [destination, power]] of route.entries()) {
      const target = destination === 'friend' ? cache : stops[destination];
      const shot = simulate(course, land, feet, target.x - feet.x, target.z - feet.z, power / 100);
      const context = name + ', shortcut pull ' + (i + 1);
      assert.ok(shot.landed >= 0, context);
      assert.equal(shot.landed === stops.length - 1, i === route.length - 1, context);
      for (const p of shot.frames) {
        if (touchesGem(p, cache)) rescued = true;
        for (const [j, gem] of gems.entries()) {
          if ((goal !== 'relay' || j === taken.size) && touchesGem(p, gem)) taken.add(j);
        }
      }
      for (const event of shot.events) {
        const p = shot.frames[event.frame];
        for (const index of fork) {
          const q = stops[index];
          if (q.kind === event.kind && contains(q, p.x, p.z)) visited.add(index);
        }
      }
      visited.add(shot.landed);
      feet = shot.frames.at(-1);
    }
    assert.ok(fork.every(i => visited.has(i)), name + ' missed a shortcut stop');
    if (goal === 'friend' || goal === 'all') assert.ok(rescued, name);
    if (goal !== 'flag' && goal !== 'friend') assert.equal(taken.size, 3, name);
    if (!campaign.includes(id)) continue;
    if (taken.size < 3) tradeoffs++;
    else if (rescued) fruit++;
  }
  assert.equal(zones.size, 12);
  assert.equal(islands.size, 12);
  assert.ok(fruit >= 8 && tradeoffs >= 8);
});

for (let zone = 0; zone < 12; zone++) {
  test('zone ' + (zone + 1) + ' has clear par and rescue routes through solid scenery', () => {
    for (let n = zone * 16; n < (zone + 1) * 16; n++) {
      const course = journey[n], land = populated(course);
      replay(course, land, solutions[n], 'par');
      replay(course, land, rescues[n], 'rescue');
    }
  });
}
