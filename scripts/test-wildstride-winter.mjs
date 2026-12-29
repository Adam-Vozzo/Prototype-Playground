import assert from 'node:assert/strict';
import test from 'node:test';
import { firstJourney, loadValley, roam } from '../src/prototypes/wildstride/roam.ts';
import {
  climate,
  front,
  seasonLength,
  stormCount,
  yearLength,
} from '../src/prototypes/wildstride/seasons.ts';
import {
  canCook,
  canPlant,
  cropRate,
  cropReady,
  cropYield,
  logsPerCut,
  reserves,
  storeBatch,
} from '../src/prototypes/wildstride/winter.ts';

function until(v, condition, timeout, step = 0.25) {
  const { s } = v;
  const end = s.time + timeout;
  while (!condition() && s.time < end) v.tick(step);
  assert.ok(condition(), JSON.stringify([s.seed, s.time, s.home.intent, s.farm, v.target?.kind]));
}

function resume(v) {
  const saved = loadValley(JSON.stringify(v.s), 0);
  assert.equal(saved.seed, v.s.seed);
  assert.deepEqual(saved.farm, v.s.farm);
  assert.deepEqual(climate(saved), climate(v.s));
  return roam(saved);
}

test('a seeded year has four seasons, a wet spring, distinct winter storms and a gradual thaw', () => {
  const seed = 719;
  const at = (time) => climate({ seed, time });
  assert.deepEqual([0, 1, 2, 3, 4].map((i) => at(i * seasonLength).season), [
    'autumn', 'winter', 'spring', 'summer', 'autumn',
  ]);
  assert.equal(at(yearLength).year, 2);
  assert.ok(at(seasonLength * 1.5).snow > at(seasonLength).snow);
  assert.ok(at(2 * seasonLength).snow > at(2.5 * seasonLength).snow);
  assert.ok(at(2.5 * seasonLength).bloom > 0);
  let wet = false;
  for (let t = 0; t < yearLength; t += 3) {
    const c = at(t);
    if (c.season === 'winter') assert.equal(c.rain, 0);
    else assert.equal(c.storm, -1);
    if (c.season === 'spring' && c.rain > 0.5) {
      assert.ok(cropRate(firstJourney(seed), c) > cropRate(firstJourney(seed), { ...c, rain: 0 }));
      wet = true;
    }
  }
  assert.ok(wet);
  const starts = [];
  for (let year = 0; year < 2; year++) {
    let previous = seasonLength;
    starts.push([]);
    for (let i = 0; i < stormCount; i++) {
      const { start, end } = front(seed, year, i);
      assert.ok(start > previous && end > start && end < 2 * seasonLength);
      const t = year * yearLength + start;
      const forecast = at(t - 1);
      assert.equal(forecast.nextStorm, i);
      assert.equal(forecast.untilStorm, 1);
      assert.equal(at(t).storm, i);
      assert.ok(at(t).flurry > 0);
      assert.equal(at(year * yearLength + end).storm, -1);
      previous = end;
      starts[year].push(start);
    }
  }
  assert.notDeepEqual(...starts);
});

test('an existing homestead gets its own first autumn, retaining buildings, gear and elapsed play', () => {
  const old = firstJourney(35);
  delete old.farm;
  old.time = yearLength * 2 + seasonLength * 1.5;
  old.home.built = ['leanTo', 'hearth'];
  old.worn = ['crag'];
  old.parts = ['crag'];
  const migrated = loadValley(JSON.stringify(old), 0);
  assert.equal(migrated.time, old.time);
  assert.deepEqual(migrated.home.built, old.home.built);
  assert.deepEqual(migrated.parts, old.parts);
  assert.equal(climate(migrated).season, 'autumn');
  assert.equal(climate(migrated).remaining, seasonLength);
  const v = roam(migrated);
  v.tick(35);
  assert.equal(climate(resume(v).s).year, 1);
  assert.ok(climate(migrated).remaining < seasonLength);
});

test('stocking up charges once at home and resumes the pinned project, even across two reloads', () => {
  const start = firstJourney(51);
  start.bag.wood = 3;
  start.bag.berries = 6;
  let v = roam(start);
  assert.ok(v.pursue('leanTo'));
  assert.ok(v.focus('prepare'));
  until(v, () => start.farm.job === 'stock' && start.work > 0, 30);
  assert.equal(v.target.kind, 'home');
  assert.equal(start.farm.food + start.farm.wood, 0);
  assert.ok(v.focus('roam'));
  assert.equal(start.farm.job, null);
  assert.equal(start.bag.wood, 3);
  assert.equal(start.bag.berries, 6);
  assert.ok(v.focus('prepare'));
  until(v, () => v.s.farm.job === 'stock' && v.s.work > 0, 30);
  v = resume(v);
  const batch = storeBatch(v.s);
  until(v, () => v.s.farm.food > 0, 15);
  assert.equal(v.s.farm.food, batch.food);
  assert.equal(v.s.farm.wood, batch.logs);
  assert.equal(v.s.bag.wood, 3 - batch.wood);
  assert.ok(v.s.bag.berries > 0 && v.s.bag.berries < 6);
  assert.equal(v.s.home.project, 'leanTo');
  assert.equal(v.s.home.drive, 'prepare');
  v = resume(v);
  until(v, () => reserves(v.s).full, seasonLength * 0.75);
  assert.equal(v.s.home.drive, 'free');
  until(v, () => v.s.home.built.includes('leanTo'), seasonLength * 0.5);
});

test('sowing and harvesting use the garden work point and a ripe crop can only be collected once', () => {
  let v = roam(firstJourney(218));
  assert.ok(v.pursue('garden'));
  until(v, () => v.s.home.built.includes('garden'), 240);
  assert.ok(canPlant(v.s));
  assert.ok(v.tend('sow'));
  until(v, () => v.s.work > 0, 30);
  const bed = [v.target.x, v.target.z];
  const house = v.sites.find((p) => p.kind === 'home');
  assert.notDeepEqual(bed, [house.x, house.z]);
  assert.ok(v.nav.clear(v.s.x, v.s.z));
  v = resume(v);
  assert.deepEqual([v.target.x, v.target.z], bed);
  until(v, () => v.s.farm.planted, 15);
  assert.equal(v.tend('harvest'), false);
  assert.equal(v.tend('sow'), false);
  assert.ok(v.focus('roam'));
  until(v, () => cropReady(v.s), seasonLength / 2);
  assert.ok(v.tend('harvest'));
  until(v, () => v.s.work > 0, 300);
  v = resume(v);
  assert.deepEqual([v.target.x, v.target.z], bed);
  until(v, () => v.s.farm.harvests === 1, 15);
  assert.equal(v.s.farm.food, cropYield(v.s));
  assert.equal(v.s.farm.planted, false);
  assert.equal(v.s.farm.growth, 0);
  assert.equal(v.tend('harvest'), false);
});

test('ordinary roots wait through winter, while recovered snowroot keeps growing under snow', () => {
  const s = firstJourney(321);
  const expedition = roam(s);
  expedition.choose('frost');
  until(expedition, () => s.parts.includes('frost'), seasonLength);
  assert.equal(s.opening.mill, false);
  assert.equal(s.opening.choice, null);
  for (const hardy of [false, true]) {
    const garden = firstJourney(321);
    garden.home.built = ['garden'];
    garden.time = seasonLength + 1;
    garden.home.drive = 'roam';
    if (hardy) {
      garden.worn = [...s.worn];
      garden.parts = [...s.parts];
    }
    assert.equal(canPlant(garden), hardy);
    Object.assign(garden.farm, { growth: 0.5, planted: true });
    const v = roam(garden);
    v.tick(60);
    if (hardy) assert.ok(garden.farm.growth > 0.5);
    else {
      assert.equal(garden.farm.growth, 0.5);
      v.tick(2 * seasonLength - garden.time + 10);
      assert.ok(garden.farm.growth > 0.5);
    }
  }
  const basic = firstJourney(321);
  const equipped = firstJourney(321);
  equipped.parts = ['fen', 'crag'];
  assert.ok(cropYield(equipped) > cropYield(basic));
  assert.ok(logsPerCut(equipped) > logsPerCut(basic));
});

test('the same bush yields less fruit and takes longer to recover in winter', () => {
  const fruit = {};
  const cooldowns = {};
  const visited = new Set();
  for (let i = 0; i < 4; i++) {
    const s = firstJourney(712);
    s.time = i * seasonLength;
    s.bag.berries = 0;
    const v = roam(s);
    assert.ok(v.focus('forage'));
    const bush = v.target;
    assert.equal(bush.kind, 'berries');
    visited.add(bush.id);
    until(v, () => s.bag.berries > 0, 90);
    const { season } = climate(s);
    fruit[season] = s.bag.berries;
    cooldowns[season] = s.harvested[bush.id] - s.time;
  }
  assert.equal(visited.size, 1);
  assert.ok(fruit.winter < fruit.autumn && fruit.winter < fruit.spring && fruit.autumn < fruit.summer);
  assert.ok(cooldowns.winter > cooldowns.autumn && cooldowns.autumn > cooldowns.summer);
});

test('the wool coat reduces cold fatigue and hot stew protects food on the same exposed walk', () => {
  function walk(protection) {
    const s = firstJourney(712);
    s.time = front(s.seed, 0, 0).start + 2;
    s.home.drive = 'roam';
    s.bag.berries = 3;
    if (protection === 'coat') s.worn.push('frost');
    if (protection === 'stew') Object.assign(s.farm, { fire: 50, served: 1 });
    const v = roam(s);
    assert.ok(v.directSupply(v.nearest('berries')));
    const energy = s.home.energy;
    const range = s.foodAt;
    v.tick(4);
    assert.ok(s.metres > 0);
    return {
      energy: (energy - s.home.energy) / s.metres,
      food: (range - s.foodAt) / s.metres,
      distance: s.metres,
    };
  }
  const exposed = walk('none');
  const coat = walk('coat');
  const meal = walk('stew');
  assert.ok(coat.energy < exposed.energy && meal.energy < exposed.energy);
  assert.ok(meal.food < exposed.food);
  assert.ok(meal.distance > exposed.distance);
});

test('one hot meal spends two servings and a log only once, and stays warm through a save and the storm', () => {
  const s = firstJourney(720);
  const storm = front(s.seed, 0, 0);
  s.time = storm.start;
  Object.assign(s.farm, { food: 8, wood: 4 });
  let v = roam(s);
  until(v, () => s.farm.job === 'warm' && s.work > 0, 20);
  assert.equal(s.farm.food, 8);
  assert.equal(s.farm.wood, 4);
  v = resume(v);
  until(v, () => v.s.farm.fire > 0, 20);
  assert.equal(v.s.farm.food, 6);
  assert.equal(v.s.farm.wood, 3);
  assert.equal(v.s.farm.sheltered, 1);
  assert.equal(canCook(v.s), false);
  assert.equal(v.tend('warm'), false);
  v = resume(v);
  v.tick(storm.end - v.s.time - 1);
  assert.ok(v.s.farm.fire > 0);
  assert.equal(v.s.farm.sheltered, 1);
  v.tick(2);
  assert.equal(v.s.farm.fire, 0);
  assert.equal(v.s.farm.wood, 3);
});

test('unattended winters consume stored supplies and leave the optional crossing decision untouched', () => {
  for (const seed of [1, 7, 123, 2102985368]) {
    const s = firstJourney(seed);
    const v = roam(s);
    v.tick(seasonLength - 1);
    assert.ok(reserves(s).full, 'insufficient stores for seed ' + seed);
    const travelled = s.metres;
    v.tick(seasonLength + 2);
    assert.equal(climate(s).season, 'spring');
    assert.equal(s.farm.winters, 1);
    assert.equal(s.farm.lastWinter, stormCount, 'missing a storm with full stores in seed ' + seed);
    assert.equal(s.farm.fire, 0);
    assert.ok(s.farm.food >= 0 && s.farm.wood >= 0 && s.metres > travelled);
    assert.equal(s.opening.mill, false);
    assert.equal(s.opening.choice, null);
    assert.equal(s.opening.convoy, 0);
    if (seed === 1) {
      const w = resume(v);
      w.tick(yearLength);
      assert.equal(climate(w.s).year, 2);
      assert.equal(w.s.farm.winters, 2);
      assert.ok(w.s.farm.lastWinter > 0);
    }
  }
});
