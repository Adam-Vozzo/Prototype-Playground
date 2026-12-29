// node --test scripts/test-slingkin.mjs (Node 22.18+)
import assert from 'node:assert/strict';
import test from 'node:test';
import { solutions, rescues, routes, detours, originals } from './slingkin-solutions.mjs';
import { campaign, journey } from '../src/prototypes/slingkin/course.ts';
import { contains, radiusOf, safeLanding, simulate as predict, STEP, touchesGem } from '../src/prototypes/slingkin/physics.ts';
import { hiddenAt } from '../src/prototypes/slingkin/stack.ts';
import { terrainFor as field } from '../src/prototypes/slingkin/terrain.ts';

const terrainFor = course => field(course, journey);
const simulate = (course, ...args) => predict(course, terrainFor(course), ...args);

const rescue = 'friend';

function play(course, route) {
  const { stops, gems, cache } = course;
  const surface = terrainFor(course);
  let position = stops[0];
  const collected = new Set();
  for (const [destination, power, springs = 0] of route) {
    const index = destination === rescue ? stops.length : destination;
    const target = destination === rescue ? cache : stops[index];
    const bearing = Math.atan2(target.z - position.z, target.x - position.x);
    const shoot = (angle, pull) => simulate(course, position, Math.cos(angle), Math.sin(angle), pull / 100);
    const { frames, landed, bounces } = shoot(bearing, power);
    assert.equal(landed, index);
    assert.equal(bounces.length, springs);
    for (const contact of bounces) {
      const { x, y, z } = frames[contact];
      assert.ok(stops.some(i => i.kind === 'spring' && contains(i, x, z)));
      assert.equal(y, surface.height(x, z));
      assert.ok(frames[contact - 1].y > y && frames[contact + 1].y > y);
    }
    // A small direction or distance error should still clear the gap.
    for (const sign of [-1, 1]) {
      assert.equal(shoot(bearing + sign * Math.PI / 90, power).landed, index);
      assert.equal(shoot(bearing, Math.min(100, power + sign * 4)).landed, index);
    }
    for (const gem of gems) {
      if (frames.some(p => touchesGem(p, gem))) collected.add(gem);
    }
    position = frames.at(-1);
    assert.equal(position.y, surface.height(position.x, position.z));
    assert.ok(!surface.wet(position.x, position.z));
    if (destination !== rescue) assert.ok(contains(target, position.x, position.z));
    if (destination === rescue) {
      assert.ok(Math.abs(position.y + 0.5 - cache.y) < 1e-6);
      assert.ok(touchesGem(position, cache));
    } else if (route.length === course.par) {
      assert.ok(!frames.some(p => touchesGem(p, cache)), 'The direct path should bypass the rescue');
    }
  }
  assert.equal(route.at(-1)[0], stops.length - 1);
  return collected.size;
}

// Hand-authored opening routes and generated shot plans use separate solvers.
function checkRoute(course, route, includeRescue) {
  const { stops, cache, gems, goal, name } = course;
  const surface = terrainFor(course);
  const claimed = new Set(), kinds = new Set();
  let feet = stops[0], saved = false, last;
  if (includeRescue) assert.ok(route.length <= course.par + 2, name + ' must support earning golden fruit');
  else assert.equal(route.length, course.par, name);
  for (const [i, [target, power]] of route.entries()) {
    const context = name + ', pull ' + (i + 1);
    const mark = target === rescue ? cache : stops[target];
    const angle = Math.atan2(mark.z - feet.z, mark.x - feet.x);
    const shoot = (tilt = 0, delta = 0) =>
      predict(course, surface, feet, Math.cos(angle + tilt), Math.sin(angle + tilt), (power + delta) / 100);
    const { frames, events, landed, bounces } = shoot();
    assert.ok(landed >= 0, context);
    assert.equal(landed === stops.length - 1, i === route.length - 1, context);
    const hit = [...gems, cache].filter(g => frames.some(p => touchesGem(p, g)));
    // A two-degree error or a four-point slip on the pull must still
    // land on the same target and preserve any pickups along that arc.
    for (const sign of [-1, 1]) {
      for (const slight of [shoot(sign * Math.PI / 90), shoot(0, 4 * sign)]) {
        assert.equal(slight.landed, landed, context);
        for (const gem of hit) assert.ok(slight.frames.some(p => touchesGem(p, gem)), context);
      }
    }
    assert.deepEqual(bounces, events.filter(e => ['bank', 'spring', 'fan'].includes(e.kind)).map(e => e.frame));
    for (const { frame, kind } of events) {
      const p = frames[frame];
      const at = stops.findIndex(s => s.kind === kind && contains(s, p.x, p.z));
      assert.ok(at >= 0, context);
      assert.equal(p.y, surface.height(p.x, p.z), context);
      kinds.add(kind);
      if (kind === 'portal') {
        const exit = stops[stops[at].to ?? at + 1];
        assert.ok(contains(exit, frames[frame + 1].x, frames[frame + 1].z), context);
      }
      if (kind === 'ice') {
        for (const v of frames.slice(frame, frame + 70)) assert.equal(v.y, surface.height(v.x, v.z), context);
      }
    }
    for (const p of frames) {
      if (touchesGem(p, cache)) saved = true;
      for (const [j, gem] of gems.entries()) {
        if ((goal !== 'relay' || j === claimed.size) && touchesGem(p, gem)) claimed.add(j);
      }
    }
    last = landed;
    feet = frames.at(-1);
    assert.equal(feet.y, surface.height(feet.x, feet.z));
    assert.ok(!surface.wet(feet.x, feet.z), context);
  }
  assert.equal(last, stops.length - 1, name);
  assert.equal(claimed.size, 3, name);
  if (goal === 'all' || goal === 'friend' || includeRescue) assert.ok(saved, name);
  return kinds;
}

test('the full atlas has distinct routes, objectives, mechanics and a final summit', () => {
  assert.equal(journey.length, 12 * 16);
  const total = journey.reduce((n, c) => n + c.par, 0);
  assert.ok(total >= 2000 && total <= 2700, 'atlas par ' + total);
  assert.equal(new Set(journey.map(c => c.name)).size, journey.length);
  assert.equal(new Set(journey.map(c => c.lesson)).size, journey.length);
  assert.ok(journey.filter(c => c.trails.length > 1).length >= 48);
  const shapes = new Set();
  for (const [i, c] of journey.entries()) {
    assert.equal(c.world, Math.floor(i / 4));
    assert.equal(c.gems.length, 3);
    assert.ok(c.lesson && c.lesson.length < 100, c.name);
    // Disregard position, heading, scale and the exact length of each shot.
    const bearings = c.trails[0].slice(1).map((v, j) => {
      const a = c.stops[c.trails[0][j]], b = c.stops[v];
      return Math.atan2(b.z - a.z, b.x - a.x);
    });
    const shape = bearings.slice(1).map((a, j) =>
      (Math.round((a - bearings[j]) * 4 / Math.PI) + 8) % 8).join('');
    assert.ok(!shapes.has(shape), c.name + ' duplicates another course');
    shapes.add(shape);
  }
  for (const goal of ['flag', 'friend', 'all', 'relay', 'gems']) {
    assert.ok(journey.filter(c => c.goal === goal).length > 20, goal);
  }
  const finale = journey.at(-1);
  assert.equal(finale.goal, 'all');
  assert.ok(finale.par >= 10 && finale.par <= 15);
  assert.equal(new Set(finale.stops.map(s => s.kind).filter(Boolean)).size, 7);
});

test('the story selects four purposeful courses per zone and keeps the rest optional', () => {
  assert.equal(campaign.length, 48);
  assert.equal(campaign[0], 0);
  assert.equal(campaign.at(-1), 191);
  assert.equal(new Set(campaign).size, campaign.length);
  for (const [order, id] of campaign.entries()) {
    assert.equal(Math.floor(id / 16), Math.floor(order / 4));
    const course = journey[id];
    const points = [...course.stops, course.cache];
    // Keep the early lessons compact. The later stages have room for
    // wider connected crossings while bounding the terrain raster size.
    const act = Math.floor(order / 16);
    assert.ok(course.par <= [10, 10, 13][act], course.name);
    for (const [i, p] of points.entries()) {
      for (const q of points.slice(i + 1)) {
        const span = Math.hypot(q.x - p.x, q.z - p.z);
        assert.ok(span > 3 && span < [60, 80, 96][act], course.name);
      }
    }
  }
});

test('the story builds from short hops to longer routes with tighter launch plates', () => {
  // Measure the travelled line. A switchback can finish near the tee.
  function distance(course) {
    const trail = course.trails[0].map(i => course.stops[i]);
    return trail.slice(1).reduce((n, p, i) =>
      n + Math.hypot(p.x - trail[i].x, p.z - trail[i].z), 0);
  }
  let previous = 0;
  for (let zone = 0; zone < 12; zone++) {
    const stages = campaign.slice(zone * 4, zone * 4 + 4).map(i => journey[i]);
    const lengths = stages.map(distance);
    const mean = lengths.reduce((a, b) => a + b) / stages.length;
    assert.ok(mean > previous, 'zone ' + (zone + 1));
    // Two opening chapters teach forks and shortcuts. From the Kilns
    // onward each chapter grows from its first lesson to its set piece.
    if (zone >= 2) lengths.slice(1).forEach((n, i) => assert.ok(n > lengths[i], stages[i + 1].name));
    previous = mean;
  }
  const fan = course => course.stops.find(p => p.kind === 'fan');
  const firstFan = journey[campaign[16]], summit = journey.at(-1);
  assert.ok(radiusOf(fan(summit)) < radiusOf(fan(firstFan)) * .9);
  assert.ok(distance(summit) > 200 && summit.stops.at(-1).y - summit.stops[0].y > 16);
});

test('the final throw climbs five launchers to reach the mother tree', () => {
  const course = journey.at(-1);
  let feet = course.stops[0], shot;
  for (const [target, power] of solutions.at(-1)) {
    const mark = target === rescue ? course.cache : course.stops[target];
    shot = simulate(course, feet, mark.x - feet.x, mark.z - feet.z, power / 100);
    feet = shot.frames.at(-1);
  }
  assert.deepEqual(shot.events.map(e => e.kind), ['fan', 'bank', 'spring', 'fan', 'fan']);
  assert.equal(shot.landed, course.stops.length - 1);
});

for (let zone = 0; zone < 12; zone++) {
  test('zone ' + (zone + 1) + ' has 16 all-gem par lines and 16 full rescue lines on individual terrain', () => {
    const seen = new Set();
    for (let id = zone * 16; id < (zone + 1) * 16; id++) {
      const course = journey[id];
      for (const kind of checkRoute(course, solutions[id], false)) seen.add(kind);
      checkRoute(course, rescues[id], true);
      checkField(id, course);
      checkBanks(course);
      for (const pad of course.stops) {
        if (pad.kind !== 'thorn') continue;
        const shot = simulate(course, pad, 1, 0, .05);
        assert.equal(shot.landed, -1, course.name);
        assert.equal(shot.events.at(-1)?.kind, 'thorn');
        seen.add('thorn');
      }
    }
    const introduced = ['', 'spring', 'thorn', 'ice', 'fan', 'bank', 'portal', 'brake'][zone];
    if (introduced) assert.ok(seen.has(introduced), introduced);
    if (zone === 11) assert.equal(seen.size, 7);
  });
}

test('a portal preserves the entry direction without sweeping through the space between doors', () => {
  const course = journey.find(c => c.stops.some((p, i) =>
    p.kind === 'portal' && c.stops[p.to ?? i + 1].kind === 'ice'));
  const gate = course.stops.find((p, i) => p.kind === 'portal' && course.stops[p.to ?? i + 1].kind === 'ice');
  const next = course.stops[gate.to ?? course.stops.indexOf(gate) + 1];
  const midpoint = { x: (gate.x + next.x) / 2, z: (gate.z + next.z) / 2 };
  const origin = { x: gate.x - .5, y: gate.y, z: gate.z };
  const shot = simulate(course, origin, 1, 0, .05);
  assert.equal(shot.events[0].kind, 'portal');
  assert.equal(shot.events[1].kind, 'ice');
  assert.equal(shot.events[0].frame + 1, shot.events[1].frame);
  assert.ok(shot.frames.every(p => Math.hypot(p.x - midpoint.x, p.z - midpoint.z) > 2));
  const after = shot.frames[shot.events[1].frame + 1];
  assert.ok(after.x > next.x && Math.abs(after.z - next.z) < .01);
});

// The collider reports overlap with the whole character at a feet position.
function obstacleShot(blocked, kind, from = { x: 0, y: 0, z: 0 }, dx = 1) {
  const stop = { kind, x: 5, y: 0, z: 0, size: 4 };
  const target = { x: 20, y: 0, z: 0, size: 4 };
  const devices = kind ? [{ stop, target }] : [];
  const flat = { height: () => 0, wet: () => false, devices, blocked };
  const course = { stops: kind ? [stop, target] : [] };
  const result = predict(course, flat, from, dx, 0, kind ? .5 : 1);
  assert.ok(result.frames.length >= 2);
  assert.ok(result.frames.every(p => !blocked(p.x, p.y, p.z)));
  assert.equal(result.frames.at(-1).y, 0);
  return result;
}

test('a solid stops the arc, drops the sprout clear, and permits a shot away', () => {
  const wall = x => x >= 4 && x < 6;
  const impact = obstacleShot(wall);
  const foot = impact.frames.at(-1);
  assert.ok(foot.x > 3.9 && foot.x < 4);
  assert.ok(impact.frames.some(p => p.x === foot.x && p.y > 3));
  assert.deepEqual(obstacleShot(wall), impact);
  assert.deepEqual(obstacleShot(wall, undefined, foot).frames.at(-1), foot);
  assert.ok(obstacleShot(wall, undefined, foot, -1).frames.at(-1).x < 0);
});

test('low objects can be cleared but touching a roof cannot strand the sprout inside', () => {
  const low = obstacleShot((x, y) => x > 3 && x < 7 && y < 2);
  assert.ok(Math.abs(low.frames.at(-1).x - 10) < 1e-5);
  const roof = obstacleShot((x, y) => x > 6 && x < 10 && y < 2);
  assert.ok(roof.frames.at(-1).x > 5.9 && roof.frames.at(-1).x <= 6);
});

test('landings and slides keep launch clearance under overhangs without blocking high arcs', () => {
  const flat = { height: () => 0, wet: () => false, devices: [] };
  const origin = { x: 0, y: 0, z: 0 };
  function overhang(edge, height) {
    const unsafeRest = x => x >= edge && x < edge + 2;
    return { ...flat, unsafeRest, blocked: (x, y) => unsafeRest(x) && y >= height - .82 && y <= height };
  }
  for (const edge of [8, 9.8]) {
    // A high awning covers the landing or just the last part of the skid.
    const land = overhang(edge, 6);
    const shot = predict({ stops: [] }, land, origin, 1, 0, 1);
    const feet = shot.frames.at(-1);
    assert.ok(feet.x < edge && feet.x > edge - .1);
    assert.ok(!land.unsafeRest(feet.x));
    assert.ok(shot.frames.every(p => !land.blocked(p.x, p.y)));
    assert.ok(predict({ stops: [] }, land, feet, -1, 0, 1).frames.at(-1).x < 0);
  }
  const clear = predict({ stops: [] }, overhang(4, 2), origin, 1, 0, 1);
  assert.ok(Math.abs(clear.frames.at(-1).x - 10) < 1e-5);
  const ice = { x: 5, y: 0, z: 0, size: 4, kind: 'ice' };
  const land = { ...overhang(8, 3), devices: [{ stop: ice }] };
  const skid = predict({ stops: [ice] }, land, origin, 1, 0, .5);
  assert.ok(skid.frames.at(-1).x > 7.8 && skid.frames.at(-1).x < 8);
});

test('covered checkpoints recover to a nearby dry launch spot clear of hazards', () => {
  const origin = { x: 0, y: 0, z: 0 };
  const thorn = { x: 1, y: 0, z: 0, size: 1.5, kind: 'thorn' };
  const land = { height: () => 0, wet: x => x < 0, devices: [{ stop: thorn }],
    unsafeRest: (x, y, z) => Math.hypot(x, z) < 1 };
  const recovered = safeLanding(land, origin);
  assert.ok(recovered.x >= 0 && Math.hypot(recovered.x, recovered.z) <= 1.01);
  assert.ok(!contains(thorn, recovered.x, recovered.z));
  assert.equal(safeLanding(land, recovered), recovered);
  assert.equal(safeLanding(land, { ...origin, y: 4 }), undefined);
  assert.equal(safeLanding(land, { ...origin, x: -2 }), undefined);
  assert.equal(safeLanding({ ...land, unsafeRest: () => true }, origin), undefined);
});

test('ice and launched shots respect solids, portals only test their exit', () => {
  const wall = x => x >= 8 && x < 9;
  for (const kind of ['ice', 'spring', 'bank', 'fan']) {
    const shot = obstacleShot(wall, kind);
    assert.deepEqual(shot.events.map(e => e.kind), [kind]);
    assert.ok(shot.frames.at(-1).x > 7.8 && shot.frames.at(-1).x < 8, kind);
  }
  assert.equal(obstacleShot(wall, 'portal').landed, 1);
  const closed = obstacleShot(x => x >= 19, 'portal');
  assert.equal(closed.landed, 0);
  assert.equal(closed.events.length, 0);
});

test('brakes damp the next pull and an ordinary landing restores full range', () => {
  const level = journey.find(c => c.stops.some(s => s.kind === 'brake'));
  const honey = level.stops.find(s => s.kind === 'brake');
  const flat = { height: () => honey.y, wet: () => false, devices: [{ stop: honey }] };
  const course = { ...level, stops: [honey] };
  const launch = from => predict(course, flat, from, 1, 0, 1).frames.at(-1);
  const a = launch(honey), b = launch(a);
  assert.ok(Math.abs(a.x - honey.x - 6.2) < .01);
  assert.ok(Math.abs(b.x - a.x - 10) < .01);
});

test('landings coast in the launch direction and slow to rest within the aimed range', () => {
  const flat = { height: () => 0, wet: () => false, devices: [] };
  const origin = { x: 0, y: 0, z: 0 };
  let lastDistance = 0, lastDuration = 0;
  for (const power of [.12, .5, 1]) {
    const { frames, slides } = predict({ stops: [] }, flat, origin, 3, -4, power);
    assert.equal(slides.length, 1);
    const [{ start, end }] = slides;
    assert.ok(frames[start - 1].y > 0);
    assert.equal(end, frames.length - 1);
    const distance = frames[end].x / .6 - frames[start].x / .6;
    const duration = (end - start) * STEP;
    assert.ok(distance > lastDistance && distance < 2.3);
    assert.ok(duration > lastDuration && duration <= .56);
    if (power === .12) assert.ok(distance < .12 && duration <= .12);
    if (power === .5) assert.ok(distance > 1 && duration > .35);
    assert.ok(Math.abs(frames[end].x - 6 * power) < 1e-5);
    assert.ok(Math.abs(frames[end].z + 8 * power) < 1e-5);
    let previous = Infinity;
    for (let i = start; i <= end; i++) {
      assert.equal(frames[i].y, 0);
      assert.ok(Math.abs(4 * frames[i].x + 3 * frames[i].z) < 1e-6);
      if (i === start) continue;
      const step = frames[i].x - frames[i - 1].x;
      assert.ok(step > 0 && step < previous);
      previous = step;
    }
    lastDistance = distance;
    lastDuration = duration;
  }
  assert.ok(lastDistance > 2);
  assert.ok(lastDuration >= .5);
});

test('a slide respects solid edges, water and pads between contact and rest', () => {
  const launch = (overrides, stops = []) => predict({ stops }, {
    height: () => 0, wet: () => false, devices: stops.map(stop => ({ stop })), ...overrides,
  }, { x: 0, y: 0, z: 0 }, 1, 0, 1);
  const edge = x => x >= 9.85;
  for (const shot of [launch({ blocked: edge }), launch({ height: x => edge(x) ? .75 : 0 })]) {
    assert.ok(shot.frames.at(-1).x > 9.8 && shot.frames.at(-1).x < 9.85);
    assert.equal(shot.frames.at(-1).y, 0);
  }
  const splash = launch({ wet: edge, height: x => edge(x) ? -.75 : 0 });
  assert.equal(splash.landed, -1);
  assert.equal(splash.frames.at(-1).y, -.75);
  const pad = { x: 10.35, y: 0, z: 0, size: 1.3 };
  for (const kind of ['brake', 'thorn', 'spring']) {
    const shot = launch({}, [{ ...pad, kind }]);
    assert.equal(shot.events[0].frame, shot.slides[0].end);
    assert.equal(shot.events[0].kind, kind);
    if (kind === 'spring') assert.equal(shot.slides.length, 2);
    else assert.equal(shot.landed, kind === 'thorn' ? -1 : 0);
  }
  // The same brake can now be picked up a frame into the longer skid.
  const brake = x => launch({}, [{ ...pad, x, kind: 'brake' }]);
  const early = brake(10);
  assert.equal(early.events[0].frame, early.slides[0].end);
  assert.deepEqual(brake(9.9).slides, []);
});

originals.forEach((index, i) => {
  const course = journey[index];
  test(`${course.name} can finish on par with all three gems`, () => {
    assert.equal(course.world, Math.floor(index / 4));
    assert.equal(routes[i].length, course.par);
    assert.equal(play(course, routes[i]), 3);
  });
  test(`${course.name} can visit the friend and finish with all three gems`, () => {
    const [stroke, ...detour] = detours[i];
    const route = routes[i].toSpliced(stroke, 1, ...detour);
    assert.ok(route.length > course.par);
    assert.equal(play(course, route), 3);
  });
});

test('every trail links its tee and flag, including both forks', () => {
  for (const { name, stops, trails } of journey) {
    const visited = new Set();
    for (const branch of trails) {
      assert.equal(branch[0], 0, name);
      assert.equal(branch.at(-1), stops.length - 1, name);
      for (const i of branch) {
        assert.ok(stops[i], name);
        visited.add(i);
      }
    }
    assert.equal(visited.size, stops.filter(p => p.kind !== 'thorn').length, name);
  }
});

test('the first gem is a single jump away and the bank permits small corrections', () => {
  const course = journey[0], tee = course.stops[0], gem = course.gems[0];
  const flat = { height: () => 0, wet: () => false, devices: [] };
  const reach = predict(course, flat, tee, 1, 0, 1).frames.at(-1).x;
  assert.ok(Math.hypot(tee.x - gem.x, tee.z - gem.z) < reach);
  const meadow = simulate(course, tee, 1, 0, .3);
  assert.equal(meadow.landed, course.stops.length);
  const p = meadow.frames.at(-1);
  assert.equal(simulate(course, p, -p.x, -p.z, .3).landed, 0);
  assert.equal(simulate(course, tee, 0, 1, .8).landed, -1);
});

function checkField(index, course) {
  const surface = terrainFor(course);
  assert.equal(surface, terrainFor(course));
  const other = journey[index % 4 ? index - 1 : index + 1];
  assert.notEqual(surface, terrainFor(other), course.name);
  assert.deepEqual(surface.devices.map(d => d.stop), course.stops.filter(p => p.kind));
  for (const { stop, target } of surface.devices) {
    if (target) assert.equal(target, course.stops[stop.to ?? course.stops.indexOf(stop) + 1]);
  }
  const points = [...course.stops, { ...course.cache, y: course.cache.y - .5 }];
  for (const p of points) {
    assert.ok(Math.abs(surface.height(p.x, p.z) - p.y) < 1e-5, course.name);
    assert.ok(surface.waterDistance(p.x, p.z) > 1.5, course.name);
    for (const axis of ['x', 'z']) for (const dir of [-1, 1]) {
      const bound = dir * Math.max(...points.map(q => q[axis] * dir)) + 10 * dir;
      const outside = { ...p, [axis]: bound };
      assert.ok(surface.wet(outside.x, outside.z), course.name);
    }
  }
}

test('the opening jump carries its speed onto the bank and glides through the first gem', () => {
  const course = journey[0], [tee, bank] = course.stops;
  const { frames, slides, landed } = simulate(course, tee, bank.x - tee.x, bank.z - tee.z, .91);
  assert.equal(landed, 1);
  assert.equal(slides.length, 1);
  const [{ start, end }] = slides;
  const span = (i, j) => Math.hypot(frames[i].x - frames[j].x, frames[i].z - frames[j].z);
  assert.ok(span(start, end) > 1.85 && (end - start) * STEP >= .5);
  // The contact sample can fall part-way through a tick. Compare complete ticks.
  assert.ok(span(start, start + 1) > .9 * span(start - 2, start - 1));
  assert.ok(frames.slice(start).some(p => touchesGem(p, course.gems[0])));
});

test('the first bridge is a landing surface and a launch point', () => {
  const course = journey[0], surface = terrainFor(course);
  const deck = surface.crossings[0];
  const hop = simulate(course, course.stops[0], deck.x, deck.z, .93);
  assert.ok(hop.landed >= 0);
  const p = hop.frames.at(-1);
  assert.ok(Math.hypot(deck.x - p.x, deck.z - p.z) < .1);
  assert.ok(Math.abs(p.y - deck.y) < 1e-5);
  const onward = simulate(course, p, deck.dx, deck.dz, .36);
  assert.ok(onward.landed >= 0 && onward.frames.length > 30);
  assert.ok(onward.frames.at(-1).z < deck.z - 2.5);
});

// Launches along both banks must clear the uphill side of the shore.
function checkBanks(course) {
  const surface = terrainFor(course);
  const [a, b] = course.stops;
  let launches = 0;
  for (let i = -10; i <= 10; i += .5) for (let j = -10; j <= 10; j += .5) {
    const x = i + (a.x + b.x) / 2, z = j + (a.z + b.z) / 2;
    const distance = surface.waterDistance(x, z);
    if (distance < 0 || distance > .5) continue;
    const start = { x, y: surface.height(x, z), z };
    const dx = surface.height(x + .1, z) - start.y;
    const dz = surface.height(x, z + .1) - start.y;
    const shot = simulate(course, start, dx || .001, dz, .65);
    assert.ok(shot.frames.length > 3, course.name + ' at ' + [x, z]);
    const end = shot.frames.at(-1);
    assert.equal(end.y, surface.height(end.x, end.z));
    assert.equal(shot.landed === -1, surface.wet(end.x, end.z) || shot.events.at(-1)?.kind === 'thorn');
    launches++;
  }
  assert.ok(launches > 10, course.name);
}

test('alternate routes can trade gems for easier jumps or fewer shots', () => {
  assert.equal(play(journey[18], [[8, 78, 1], [7, 100], [10, 94]]), 0);
  assert.equal(play(journey[34], [[1, 88], [2, 83], [4, 86, 1], [5, 90], [10, 89]]), 1);
});

test('creek misses contact the water and preserve the last takeoff', () => {
  const course = journey[0], surface = terrainFor(course);
  const tee = course.stops[0], before = { ...tee };
  const miss = simulate(course, tee, 0, -1, .46);
  const end = miss.frames.at(-1);
  assert.equal(miss.landed, -1);
  assert.ok(surface.wet(end.x, end.z));
  assert.equal(end.y, surface.height(end.x, end.z));
  assert.deepEqual(simulate(course, tee, 0, -1, .46), miss);
  assert.deepEqual(tee, before);
  assert.equal(surface.wet(0, -5), true);
  assert.equal(surface.wet(-10, -5), true);
  assert.equal(surface.wet(6.9, -5), false);
  assert.equal(surface.wet(-30, 0), true);
  const short = simulate(course, tee, 0, -1, .1);
  assert.equal(short.landed, 0);
  assert.ok(short.frames.length * STEP < .5);
  assert.ok(Math.abs(short.frames.at(-1).z + 1) < 1e-5);
});

test('the edges of a flag or spring trigger use their circular radii', () => {
  for (const course of journey) {
    const targets = [course.stops.at(-1), ...course.stops.filter(i => i.kind === 'spring')];
    for (const p of targets) {
      const r = radiusOf(p);
      assert.ok(contains(p, p.x + r * .7, p.z + r * .7));
      assert.ok(!contains(p, p.x + r * .72, p.z + r * .72));
    }
  }
});

test('prediction samples round to the nearest pixel without wrapping across rows', () => {
  const depth = new Float32Array([0, 2, 2, 0]);
  assert.equal(hiddenAt(depth, 2, .49, 0, 1), false);
  assert.equal(hiddenAt(depth, 2, .51, 0, 1), true);
  assert.equal(hiddenAt(depth, 2, 0, .51, 1), true);
  assert.equal(hiddenAt(depth, 2, -1, 1, 1), false);
  assert.equal(hiddenAt(depth, 2, 2, 0, 1), false);
});
