import assert from 'node:assert/strict';
import test from 'node:test';
import { firstJourney, loadValley, roam, dist } from '../src/prototypes/wildstride/roam.ts';
import { districts, has } from '../src/prototypes/wildstride/roads.ts';
import { energyMax } from '../src/prototypes/wildstride/livelihood.ts';
import {
  seasonAt,
  seasonLength,
  seasonOf,
  seasons,
  yearLength,
} from '../src/prototypes/wildstride/seasons.ts';
import { stock, treeAt, treeCount, harvestTree } from '../src/prototypes/wildstride/groves.ts';

function settlement(seed = 72, festival = true) {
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
    'welcome',
  ];
  Object.assign(s.farm, { food: 8, wood: 4 });
  if (festival) {
    s.opening.tasks.push('festival');
    s.roads.celebrated = s.time;
  }
  return s;
}

const cairns = (v) => v.sites.filter((p) => p.kind === 'cairn').sort((a, b) => dist(v.s, a) - dist(v.s, b));

function until(v, done, timeout = 450) {
  const end = v.s.time + timeout;
  while (!done() && v.s.time < end) v.tick(0.25);
  assert.ok(done(), JSON.stringify([v.s.time, v.s.home.intent, v.target?.kind, v.s.groves]));
}

function reload(v) {
  const restored = roam(loadValley(JSON.stringify(v.s), 0));
  assert.deepEqual(restored.s.groves.trees, v.s.groves.trees);
  assert.equal(restored.s.groves.watch, v.s.groves.watch);
  assert.equal(stock(restored.s), stock(v.s));
  return restored;
}

test('Lantern Night starts the nursery immediately without credit for earlier seasons', () => {
  const s = settlement(17, false);
  s.time = 4 * yearLength + 15;
  const v = roam(s);
  assert.equal(v.plant(), false);
  assert.equal(stock(s), 0);
  assert.equal(v.order('festival'), false);
  for (const g of districts) s.roads.history[g] = [3, 3, 3, 3];
  assert.ok(v.order('festival'));
  until(v, () => has(s, 'festival'), 800);
  assert.ok(s.time - s.roads.celebrated < 0.26);
  assert.equal(stock(s), 1);
  assert.equal(v.plant(v.sites[0]), false);
  assert.equal(treeCount(s), 0);
  v.tick(25);
  const first = cairns(v)[0];
  assert.ok(v.plant());
  until(v, () => treeCount(s) === 1);
  assert.ok(treeAt(s, first));
  assert.equal(stock(s), 0);
  assert.equal(v.plant(), false);
});

test('Planting a looted cairn survives a detour and reload with no duplicate cost or free tree', () => {
  let v = roam(settlement());
  const [first, next] = cairns(v);
  assert.ok(v.direct(first));
  until(v, () => v.found() === 1);
  assert.equal(treeAt(v.s, first), undefined);
  assert.ok(v.plant(next));
  v.tick(1);
  assert.ok(v.focus('rest'));
  until(v, () => v.s.home.drive !== 'rest');
  assert.equal(treeCount(v.s), 0);
  assert.equal(stock(v.s), 1);
  const berries = v.s.bag.berries;
  assert.ok(v.plant(first));
  v.tick(2);
  v = reload(v);
  until(v, () => treeCount(v.s) === 1);
  assert.ok(treeAt(v.s, first));
  assert.ok(v.s.bag.berries <= berries, 'the original trail cache should not pay twice');
  assert.equal(treeAt(v.s, next), undefined);
  assert.equal(v.plant(next), false);
  assert.equal(v.plant(first), false);
  assert.equal(stock(v.s), 0);
  const firstDate = v.s.groves.trees[first.id].planted;
  v.tick(seasonLength * 2);
  v = reload(v);
  assert.equal(stock(v.s), 2);
  assert.equal(v.plant(v.sites[first.id]), false);
  assert.ok(Math.abs(treeAt(v.s, first).growth - 0.5) < 0.001);
  for (const p of [next, cairns(v).find((p) => p.id !== first.id && p.id !== next.id)]) {
    assert.ok(v.plant(v.sites[p.id]));
    until(v, () => treeAt(v.s, p));
  }
  assert.equal(treeCount(v.s), 3);
  assert.equal(stock(v.s), 0);
  assert.equal(v.s.groves.trees[first.id].planted, firstDate);
});

test('Crossing a season while carrying a seedling preserves its variety', () => {
  const s = settlement();
  s.time = seasonLength - 1;
  const v = roam(s);
  const p = cairns(v)[0];
  const season = seasonOf(s);
  assert.ok(v.plant(p));
  v.tick(2);
  assert.notEqual(seasonOf(s), season);
  const restored = reload(v);
  until(restored, () => treeAt(restored.s, p));
  assert.equal(treeAt(restored.s, p).season, season);
  assert.equal(stock(restored.s), 1);
});

test('Each mature tree rewards a visit once in its own season and regrows next year', () => {
  const s = settlement();
  const [site] = cairns(roam(s));
  const max = energyMax(s.home);
  for (const [i, season] of seasons.entries()) {
    const planted = i * seasonLength + 4;
    s.groves.trees[site.id] = { season, planted, picked: -1 };
    s.time = planted + yearLength - 1;
    assert.equal(treeAt(s, site).ripe, false);
    s.time = planted + yearLength;
    assert.equal(treeAt(s, site).growth, 1);
    assert.equal(treeAt(s, site).ripe, true);
    Object.assign(s.farm, { food: 0, wood: 0 });
    s.home.energy = 0;
    s.bag.berries = 0;
    assert.ok(harvestTree(s, site, max));
    assert.equal(s.groves.trees[site.id].picked, seasonAt(s));
    assert.equal(s.farm.wood, season === 'winter' ? 2 : 0);
    assert.equal(s.farm.food, season === 'spring' ? 3 : 0);
    assert.equal(s.bag.berries, season === 'autumn' ? 6 : 0);
    assert.equal(s.home.energy, season === 'summer' ? max : 0);
    assert.equal(harvestTree(s, site, max), undefined);
    const saved = loadValley(JSON.stringify(s), 0);
    assert.equal(treeAt(saved, site).ripe, false);
    saved.time += seasonLength;
    assert.equal(treeAt(saved, site).ripe, false);
    saved.time += yearLength - seasonLength;
    assert.equal(treeAt(saved, site).ripe, true);
  }
});

test('Invalid saved trees cannot consume stock or leave a pending order at an unrelated landmark', () => {
  const s = settlement();
  const [first, second] = cairns(roam(s));
  const tree = { planted: s.time, picked: -1, season: 'autumn' };
  Object.assign(s.groves.trees, {
    0: tree,
    999999: tree,
    [first.id]: { ...tree, season: 'unknown' },
    [second.id]: { ...tree, planted: s.time + 100 },
  });
  s.groves.target = first.id;
  s.groves.stock = 'autumn';
  const restored = roam(loadValley(JSON.stringify(s), 0));
  assert.equal(stock(restored.s), 1);
  assert.equal(treeCount(restored.s), 0);
  assert.equal(restored.s.groves.target, -1);
  assert.equal(restored.s.groves.stock, null);
  const older = settlement();
  delete older.groves;
  const migrated = roam(loadValley(JSON.stringify(older), 0));
  assert.equal(treeCount(migrated.s), 0);
  assert.equal(migrated.s.groves.watch, false);
  assert.ok(migrated.plant());
});

test('Automatic planting fills all 17 cairns, including old caches, over repeated winters and reloads', () => {
  let v = roam(settlement(2102985368));
  const sites = cairns(v);
  assert.equal(sites.length, 17);
  for (const p of sites) v.s.harvested[p.id] = Number.MAX_SAFE_INTEGER;
  v.tick(90);
  assert.equal(treeCount(v.s), 0);
  v.s.groves.watch = true;
  for (let year = 1; year <= 5; year++) {
    const walked = v.s.metres;
    v.tick(yearLength);
    v = reload(v);
    assert.ok(v.s.metres > walked);
    assert.ok(treeCount(v.s) <= Math.min(17, year * 4 + 1));
    assert.equal(stock(v.s) + treeCount(v.s), Math.min(17, year * 4 + 1));
    assert.equal(v.s.farm.winters, year);
    assert.equal(v.s.farm.lastWinter, 4);
    assert.ok(v.s.farm.food >= 0 && v.s.farm.wood >= 0);
  }
  assert.equal(treeCount(v.s), 17);
  assert.equal(v.s.groves.watch, false);
  assert.equal(v.s.opening.log.filter((e) => e.name === 'A living trail').length, 1);
  assert.equal(stock(v.s), 0);
  assert.equal(v.plant(), false);
  for (const p of sites) assert.ok(treeAt(v.s, p));
  assert.deepEqual(new Set(sites.map((p) => treeAt(v.s, p).season)), new Set(seasons));
  assert.equal(v.s.roads.route, null);
});

test('the replay keeps the first clearing and the latest stop after a long planting career', async () => {
  const { record, note } = await import('../src/prototypes/wildstride/echo.ts');
  const s = settlement();
  for (let i = 0; i <= 36000; i++) {
    s.time = i;
    s.x = 20 - Math.abs(40 - (i % 80));
    s.z = 105;
    if (i === 113) note(s, 'A branch', 'Moss turns east.');
    else record(s, true);
  }
  const t = loadValley(JSON.stringify(s), 0).opening.trail;
  assert.equal(t[0][0], 0);
  assert.equal(t.at(-1)[0], 360000);
  assert.ok(t.some((p) => p[0] === 1130));
  assert.ok(t.length < 36000);
});
