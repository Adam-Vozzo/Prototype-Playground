import test from 'node:test';
import assert from 'node:assert/strict';
import { firstJourney, loadValley, roam } from '../src/prototypes/wildstride/roam.ts';
import { convoySeconds, districts, gates, has, onRoad, stocked } from '../src/prototypes/wildstride/roads.ts';
import {
  front,
  seasonAt,
  seasonLength,
  stormCount,
  yearLength,
} from '../src/prototypes/wildstride/seasons.ts';
import { energyMax } from '../src/prototypes/wildstride/livelihood.ts';

function until(v, done, timeout = 1500, step = 0.5) {
  const { s } = v;
  const end = s.time + timeout;
  while (!done() && s.time < end) v.tick(step);
  assert.ok(
    done(),
    JSON.stringify([s.seed, s.time, s.opening.focus, v.current()?.leg, v.target?.kind, s.home.intent, s.bag]),
  );
}

function reload(v, notify) {
  const s = loadValley(JSON.stringify(v.s), 0);
  assert.deepEqual(s.roads, v.s.roads);
  assert.deepEqual(s.opening.tasks, v.s.opening.tasks);
  assert.equal(s.opening.focus, v.s.opening.focus);
  assert.deepEqual(s.bag, v.s.bag);
  return roam(s, notify);
}

function order(v, id) {
  assert.ok(v.order(id), 'Missing ' + id + ' in ' + v.options().map((j) => j.id));
  until(v, () => has(v.s, id));
  assert.equal(v.s.roads.steps[id], undefined);
  assert.equal(v.order(id), false, id + ' should only pay once');
}

for (const [seed, first, last, second, regions] of [
  [73, 'lift', 'ferry', true, ['fen', 'crag', 'frost']],
  [2102985368, 'ferry', 'lift', true, ['crag', 'frost', 'fen']],
  [15, 'lift', 'lift', false, ['frost', 'fen', 'crag']],
  [42, 'ferry', 'ferry', false, ['frost', 'crag', 'fen']],
]) {
  test('A fresh valley takes the flock by ' + first + ' and the caravan by ' + last, () => {
    let v = roam(firstJourney(seed));
    const other = first === 'lift' ? 'ferry' : 'lift';
    assert.ok(v.visit(v.destinations.get('shear')));
    until(v, () => !v.s.visiting);
    order(v, first === 'lift' ? 'plank' : 'sluice');
    order(v, 'rescue');
    order(v, 'braid');
    until(v, () => !v.busy(), 5);
    order(v, 'post');
    assert.ok(v.commit(first));
    until(v, () => v.s.opening.built);
    order(v, 'herd');
    until(v, () => v.s.opening.convoy === 1, 68);
    order(v, 'landing');
    order(v, 'overlook');
    assert.ok(onRoad(v.s, first));
    assert.equal(onRoad(v.s, other), false);
    assert.equal(v.order('spare'), false);
    for (const project of ['leanTo', 'bench', 'axe', 'garden', 'hearth', 'smoker', 'lodge']) {
      if (v.s.home.built.includes(project)) continue;
      assert.ok(v.pursue(project));
      until(v, () => v.s.home.built.includes(project));
    }
    assert.ok(v.focus('prepare'));
    until(v, () => v.s.home.drive !== 'prepare');

    for (const g of regions) {
      assert.equal(v.order('hut-' + g), false);
      v.choose(g);
      until(v, () => v.s.parts.includes(g));
      assert.equal(v.order('crew-' + g), false);
      order(v, 'hut-' + g);
      assert.equal(v.s.home.energy, energyMax(v.s.home));
      order(v, 'crew-' + g);
      assert.equal(v.order('light-' + g), false);
    }
    assert.ok(v.seek('tower'));
    until(v, () => v.s.done);
    assert.equal(v.traffic(), undefined);
    order(v, 'lens');
    assert.equal(v.traffic().stage, 'ready');
    order(v, 'lantern');
    if (second) {
      // Interrupt after the cable is wound, then reload mid-repair. Neither operation
      // should send the ranger to the start or spend the old materials a second time.
      assert.ok(v.order('spare'));
      until(v, () => v.s.roads.steps.spare === 2);
      assert.ok(v.focus('roam'));
      v = reload(v);
      assert.equal(v.s.opening.focus, '');
      assert.ok(v.order('spare'));
      const piece = v.current().place;
      const charge = v.current().need;
      until(v, () => v.target?.place === piece && v.s.work > 0, 900, 0.1);
      const materials = { ...v.s.bag };
      v = reload(v);
      assert.equal(v.current().leg.index, 2);
      until(v, () => has(v.s, 'spare'), 8, 0.1);
      for (const [k, amount] of charge) assert.equal(v.s.bag[k], materials[k] - amount);
      assert.equal(v.s.opening.choice, first);
    }
    assert.equal(v.nav.clear(32, 12), first === 'lift' || second);
    assert.equal(v.nav.clear(-32, 12), first === 'ferry' || second);
    if (!v.s.home.seen.includes('vane')) order(v, 'wind');
    order(v, 'vane');
    for (const g of regions) {
      assert.equal(v.order('relay'), false);
      order(v, 'light-' + g);
    }
    order(v, 'relay');
    if (!stocked(v.s)) {
      assert.ok(v.focus('prepare'));
      until(v, () => stocked(v.s));
    }
    assert.ok(v.order('freight'));
    until(v, () => v.s.roads.steps.freight === 2);
    const { food, wood } = v.s.farm;
    until(v, () => has(v.s, 'freight'));
    assert.equal(v.s.farm.food, food - 2);
    assert.equal(v.s.farm.wood, wood - 1);
    assert.equal(v.order('guide-' + last), false);
    order(v, 'safe');
    v.tick(80);
    assert.equal(v.s.roads.route, null);
    assert.equal(v.traffic().stage, 'ready');
    if (!second) assert.equal(v.order('guide-' + other), false);
    order(v, 'guide-' + last);
    v.tick(convoySeconds / 2);
    const midway = v.traffic();
    assert.equal(midway.stage, 'travel');
    assert.equal(midway.route, last);
    assert.ok(Math.abs(midway.elapsed - convoySeconds / 2) < 1);
    const finished = [];
    v = reload(v, (event) => {
      if (event.finished) finished.push(event);
    });
    assert.deepEqual(v.traffic(), midway);
    assert.equal(v.focus('roam'), false);
    const { x, z } = v.s;
    v.tick(convoySeconds - midway.elapsed - 0.2);
    assert.deepEqual([v.s.x, v.s.z], [x, z]);
    assert.ok(v.busy());
    v.tick(0.4);
    assert.equal(finished.length, 1);
    assert.equal(v.traffic().stage, 'open');
    assert.equal(v.traffic().route, last);
    assert.equal(v.busy(), false);
    v = reload(v);
    assert.equal(v.order('guide-' + first), false);
    assert.equal(v.order('guide-' + other), false);
    const walked = v.s.metres;
    v.tick(60);
    assert.ok(v.s.metres > walked);
    assert.equal(v.s.opening.tasks.filter((id) => id === 'welcome').length, 1);
    assert.equal(v.s.opening.choice, first);
  });
}

function staffed(seed = 72) {
  const s = firstJourney(seed);
  s.home.built = ['garden', 'leanTo', 'hearth', 'smoker', 'lodge', 'bench', 'axe'];
  s.home.energy = energyMax(s.home);
  s.worn = [...districts];
  s.parts = [...districts];
  s.opening.line = true;
  s.opening.tasks = [
    'braid',
    'post',
    ...districts.map((g) => 'hut-' + g),
    ...districts.map((g) => 'crew-' + g),
  ];
  Object.assign(s.farm, { food: 8, wood: 4 });
  return s;
}

test('Shelters restore the ranger locally and each staffed workshop changes travel', () => {
  function walk(crew) {
    const s = staffed();
    s.time = front(s.seed, 0, 0).start + 1;
    s.opening.tasks = s.opening.tasks.filter((id) => !id.startsWith('crew-') || id === 'crew-' + crew);
    s.home.drive = 'roam';
    s.bag.berries = 3;
    const v = roam(s);
    assert.ok(v.visit(v.destinations.get('shear')));
    const { energy } = s.home;
    const food = s.foodAt;
    v.tick(4);
    return {
      energy: (energy - s.home.energy) / s.metres,
      food: (food - s.foodAt) / s.metres,
      distance: s.metres,
    };
  }
  const plain = walk('');
  assert.ok(walk('frost').energy < plain.energy);
  assert.ok(walk('fen').food < plain.food);
  assert.ok(walk('crag').distance > plain.distance);
  for (const g of districts) {
    const v = roam(staffed());
    assert.ok(v.visit(v.destinations.get(gates[g])));
    until(v, () => !v.s.visiting);
    assert.equal(v.s.home.energy, energyMax(v.s.home));
    v.s.home.energy = 0;
    v.s.bag.berries = 3;
    v.s.wait = 0;
    v.tick(1 / 30);
    assert.equal(v.target.place, gates[g]);
    until(v, () => v.s.home.energy > 0, 10);
  }
});

test('A delivery keeps the season it was accepted in across an interruption, reload and thaw', () => {
  const s = staffed();
  s.time = seasonLength * 2 - 4;
  let v = roam(s);
  const id = 'run-fen';
  const title = () => v.options().find((j) => j.id === id)?.name;
  const winter = title();
  assert.ok(v.order(id));
  until(v, () => v.s.roads.steps[id] === 1);
  assert.equal(seasonAt(v.s), 2);
  assert.ok(v.focus('roam'));
  v = reload(v);
  assert.equal(title(), winter);
  assert.ok(v.order(id));
  assert.equal(v.current().leg.index, 1);
  until(v, () => v.s.roads.delivered.fen === 1);
  assert.deepEqual(v.s.roads.history.fen, [0, 1, 0, 0]);
  assert.equal(v.s.roads.steps[id], undefined);
  assert.equal(v.s.roads.accepted.fen, undefined);
  v = reload(v);
  assert.notEqual(title(), winter);
  assert.ok(v.order(id));
  until(v, () => v.s.roads.delivered.fen === 2);
  assert.deepEqual(v.s.roads.history.fen, [0, 1, 1, 0]);
  assert.equal(v.order(id), false);
  assert.ok(v.s.farm.food <= 12);
});

test('Only opted-in deliveries run unattended, never committing to a crossing or finale', () => {
  const s = staffed();
  let v = roam(s);
  v.tick(280);
  assert.deepEqual(s.roads.delivered, {});
  s.roads.watch = 'all';
  for (let year = 1; year <= 3; year++) {
    v = reload(v);
    v.tick(yearLength);
    // This seed has enough time for all 36 different commissions. Only
    // autumn overlaps the next year, since the watch began 280 s into it.
    for (const g of districts) {
      const history = v.s.roads.history[g];
      assert.deepEqual(history.slice(1), [year, year, year], g);
      assert.ok(history[0] === year || history[0] === year + 1);
      assert.equal(
        v.s.roads.delivered[g],
        history.reduce((total, n) => total + n, 0),
      );
    }
    assert.equal(v.s.farm.winters, year);
    assert.equal(v.s.farm.lastWinter, stormCount);
    assert.ok(v.s.farm.food >= 0 && v.s.farm.wood >= 0);
  }
  assert.equal(v.s.opening.choice, null);
  assert.equal(v.s.roads.route, null);
  assert.equal(v.s.done, false);
  assert.equal(v.s.opening.mill, false);
  assert.deepEqual(reload(v).s.roads, v.s.roads);
});

test('A First Winter home order migrates past the three new shelter IDs without moving resource timers', () => {
  const v = roam(firstJourney(9));
  const old = v.s;
  const log = v.sites.find((p) => p.kind === 'wood' && p.x === -6.1);
  old.harvested[log.id] = old.time + 345;
  old.home.energy = 20;
  assert.ok(v.focus('rest'));
  const homeID = old.order;
  delete old.roads;
  old.order -= 3;
  const restored = roam(loadValley(JSON.stringify(old), 0));
  assert.equal(restored.s.order, homeID);
  assert.equal(restored.target.kind, 'home');
  assert.deepEqual(restored.sites[log.id], log);
  assert.equal(restored.s.harvested[log.id], old.harvested[log.id]);
  assert.equal(restored.s.roads.route, null);
  assert.deepEqual(restored.s.roads.steps, {});
  until(restored, () => restored.s.home.energy === energyMax(restored.s.home), 15);
});

test('Lantern Night needs all 36 distinct jobs and a safe road and survives a mid-display reload', () => {
  const s = staffed();
  Object.assign(s.opening, { mill: true, choice: 'lift', convoy: 1, finished: true, built: true });
  s.opening.tasks.push('rescue', 'cradle', 'herd', 'overlook', 'guide-lift', 'welcome');
  s.roads.route = 'lift';
  for (const g of districts) {
    s.roads.history[g] = [4, 3, 3, 3];
    s.roads.delivered[g] = 13;
  }
  s.roads.history.fen = [4, 3, 3, 2];
  s.roads.delivered.fen = 12;
  const v = roam(s);
  assert.equal(v.order('festival'), false, 'a repeat cannot substitute for an unseen job');
  s.roads.history.fen[3] = 3;
  s.roads.delivered.fen = 13;
  order(v, 'festival');
  assert.ok(s.wait > 20);
  v.tick(6);
  const restored = reload(v);
  assert.equal(restored.s.wait, s.wait);
  assert.equal(restored.order('festival'), false);
  assert.equal(restored.s.opening.log.filter((e) => e.name === 'Hold Lantern Night').length, 1);
  restored.tick(45);
  assert.ok(restored.s.metres > s.metres);
});
