import { test } from 'node:test';
import assert from 'node:assert/strict';
import { firstJourney, roam, loadValley, realms, dist } from '../src/prototypes/wildstride/roam.ts';
import {
  ground,
  biome,
  habitat,
  foothills,
  riverZ,
  snowEdge,
  bogEdge,
  cliffEdge,
} from '../src/prototypes/wildstride/geography.ts';
import { canOfferCable } from '../src/prototypes/wildstride/echo.ts';

function until(v, fn, limit = 1700, step = 1) {
  const deadline = v.s.time + limit;
  while (!fn() && v.s.time < deadline) v.tick(step);
  assert.ok(
    fn(),
    JSON.stringify([v.s.seed, v.s.time, v.s.x, v.s.z, v.s.home?.intent, v.current()?.id, v.target?.kind, v.s.bag]),
  );
}
function reload(v) {
  const s = loadValley(JSON.stringify(v.s), 0);
  const next = roam(s);
  assert.equal(s.seed, v.s.seed);
  assert.ok(dist(s, v.s) < 0.01, 'reload moved the ranger');
  assert.deepEqual(s.opening.tasks, v.s.opening.tasks);
  return next;
}

function work(v, id) {
  assert.ok(v.order(id), 'no job ' + id + ' available in ' + v.options().map((j) => j.id));
  until(v, () => v.s.opening.tasks.includes(id), 540, 0.25);
}
function visit(v, id) {
  assert.ok(v.visit(v.destinations.get(id)), id);
  until(v, () => !v.s.visiting, 280, 0.25);
  assert.ok(v.s.home.seen.includes(id));
}
function help(v, gate) {
  visit(v, 'shear');
  work(v, gate);
  work(v, 'rescue');
  if (!v.s.opening.line) work(v, 'braid');
  until(v, () => !v.busy(), 5, 0.1);
  if (!v.s.opening.tasks.includes('post')) work(v, 'post');
  assert.ok(canOfferCable(v.s));
}
test('A ranger can independently craft a line and rig the posts without story progress', () => {
  const s = firstJourney(123),
    v = roam(s);
  assert.equal(v.nav.clear(2, 12), false);
  assert.equal(v.direct(v.destinations.get('north')), false);
  assert.equal(v.visit(v.destinations.get('north')), false);
  assert.equal(v.commit('ferry'), false);
  assert.ok(v.pursue('line'));
  until(v, () => s.opening.reveal > 0, 300, 0.2);
  assert.equal(v.order('post'), false);
  assert.equal(v.nav.clear(2, 12), false);
  const w = reload(v);
  assert.ok(w.s.opening.line && !w.s.opening.mill);
  assert.equal(w.s.opening.reveal, 0);
  until(w, () => w.s.opening.tasks.includes('post'), 180);
  assert.deepEqual(w.s.opening.tasks, ['braid', 'post']);
  assert.ok(w.nav.clear(2, 12));
  assert.ok(!w.nav.clear(2.45, 12));
  assert.ok(!w.nav.clear(-32, 12));
  assert.ok(!w.nav.clear(32, 12));
});
test('Unattended life continues after a cable becomes available. No automatic purchase or forced choice.', () => {
  let v = roam(firstJourney(9513));
  help(v, 'sluice');
  const distance = v.s.metres;
  v.tick(310);
  assert.equal(v.s.opening.choice, null);
  assert.equal(v.s.opening.built, false);
  assert.ok(v.s.metres > distance + 80);
  v = reload(v);
  assert.ok(canOfferCable(v.s));
  assert.equal(v.commit('ferry'), true);
  assert.equal(v.commit('lift'), false);
  assert.equal(v.s.opening.choice, 'ferry');
  until(v, () => v.s.opening.built);
  assert.equal(v.s.opening.convoy, 0);
  work(v, 'herd');
  until(v, () => v.s.opening.convoy > 0.25);
  const { x, z } = v.s;
  v = reload(v);
  assert.equal(v.order('island'), false);
  v.tick(10);
  assert.equal(v.s.x, x);
  assert.equal(v.s.z, z);
  until(v, () => v.s.opening.convoy === 1);
  assert.equal(v.s.opening.log.filter((e) => e.name === 'Safe crossing').length, 1);
});
for (const route of ['lift', 'ferry'])
  test(route + ' is an opt-in project with traversable routes, a working flock and a saved trail', () => {
    for (const seed of [
      1, 2, 3, 7, 28, 123, 180, 181, 526, 932, 3414, 5001, 8945, 44011, 2102985368, 4294967295,
    ]) {
      const s = firstJourney(seed),
        v = roam(s),
        o = s.opening;
      help(v, seed % 2 ? 'plank' : 'sluice');
      assert.ok(v.commit(route));
      until(v, () => o.built, 650);
      work(v, 'herd');
      until(v, () => o.convoy === 1, 100);
      work(v, 'landing');
      work(v, 'overlook');
      assert.ok(o.finished && o.mill && o.line && o.built);
      assert.equal(o.approach, seed % 2 ? 'walk' : 'sluice');
      assert.ok(o.trail.length > 70);
      assert.equal(o.trail[0][3], 10500);
      const cross = o.trail.filter((p) => p[3] > 500 && p[3] < 1900);
      const x = route === 'lift' ? 3200 : -3200;
      assert.ok(cross.length > 2);
      assert.ok(cross.every((p) => Math.abs(p[1] - 200) < 25 || Math.abs(p[1] - x) < 125));
      for (let i = 1; i < o.trail.length; i++) {
        const [t, x, y, z] = o.trail[i];
        assert.ok(t >= o.trail[i - 1][0]);
        assert.ok(Math.abs(ground(x / 100, z / 100) - y / 100) < 0.06);
      }
      const next = reload(v);
      assert.equal(next.s.opening.choice, route);
      assert.ok(next.nav.clear(x / 100, 12));
      assert.ok(next.nav.clear(2, 12));
      assert.ok(!next.nav.clear(-x / 100, 12));
    }
  });
test('Any biome can be the first expedition. The bell can be repaired without following a single clue.', () => {
  for (const i of [0, 1, 2]) {
    const v = roam(firstJourney(173 + i)),
      s = v.s;
    for (let n = 0; n < 3; n++) {
      const g = realms[(i + n) % 3];
      v.choose(g);
      until(v, () => s.parts.includes(g), 1100);
      assert.ok(s.worn.includes(g));
    }
    assert.ok(v.seek('tower'));
    until(v, () => s.done, 520);
    assert.equal(s.opening.mill, false);
    assert.equal(s.opening.convoy, 0);
  }
});
test('Food, fatigue, resources and daylight change decisions. Roaming never advances a rescue.', () => {
  const seeds = new Set(),
    plans = new Set();
  for (const seed of [1, 2, 3, 4, 6, 123, 9513, 2102985368]) {
    const s = firstJourney(seed),
      v = roam(s);
    seeds.add(v.target.kind);
    v.tick(1200);
    plans.add(s.home.built.slice(0, 3).join('/'));
    assert.ok(s.home.built.length >= 3);
    assert.ok(s.home.seen.length >= 4);
    assert.equal(new Set(s.home.seen).size, s.home.seen.length);
    assert.equal(s.opening.mill, false);
    assert.equal(s.opening.choice, null);
    assert.ok(s.opening.tasks.every((k) => k === 'braid' || k === 'post'));
    assert.ok(s.metres > 800);
  }
  assert.ok(seeds.size >= 3);
  assert.ok(plans.size >= 3);
  const a = firstJourney(3),
    b = firstJourney(3),
    c = firstJourney(3);
  a.bag.berries = 0;
  b.home.energy = 0;
  c.bag.wood = 3;
  c.bag.flax = 2;
  c.time = 520;
  assert.equal(roam(a).target.kind, 'berries');
  assert.equal(roam(b).target.kind, 'home');
  assert.ok(roam(c).target);
  assert.equal(c.home.project, 'leanTo');
});
test('Manual project survives an interruption and save. Materials are spent once at the work site.', () => {
  const s = firstJourney(835);
  s.bag.wood = 2;
  s.bag.flax = 2;
  s.bag.berries = 0;
  let v = roam(s);
  assert.ok(v.pursue('leanTo'));
  assert.equal(v.target.kind, 'berries');
  until(v, () => v.target?.kind === 'wood', 200, 0.25);
  assert.ok(v.focus('roam'));
  assert.equal(s.home.project, 'leanTo');
  v = reload(v);
  assert.equal(v.s.home.drive, 'roam');
  assert.ok(v.focus('free'));
  until(v, () => v.target?.kind === 'home' && v.s.work > 1, 240, 0.1);
  v = reload(v);
  assert.equal(v.s.home.project, 'leanTo');
  assert.equal(v.s.bag.wood, 3);
  until(v, () => v.s.home.built.includes('leanTo'), 10, 0.1);
  assert.equal(v.s.bag.wood, 0);
  assert.equal(v.s.bag.flax, 0);
  assert.equal(v.s.home.energy, 490);
  assert.equal(v.pursue('leanTo'), false);
  assert.deepEqual(reload(v).s.home.built, ['leanTo']);
});
test('A partially used hot meal and dried rations keep their full remaining travel after reload', () => {
  const s = firstJourney(21);
  s.home.built = ['hearth'];
  s.foodAt = 120;
  assert.equal(loadValley(JSON.stringify(s), 0).foodAt, 120);
  s.home.built.push('smoker');
  s.foodAt = 188;
  assert.equal(loadValley(JSON.stringify(s), 0).foodAt, 188);
  s.foodAt = 9999;
  assert.equal(loadValley(JSON.stringify(s), 0).foodAt, 192);
});
test('An earlier valley retains the crossing, notes and inventory and retires the chapter order', () => {
  const s = firstJourney(123);
  delete s.home;
  s.bag.wood = 5;
  s.worn = ['fen'];
  s.opening.tasks = ['woolly', 'plank', 'rescue', 'braid', 'post'];
  s.opening.focus = 'stile';
  s.work = 1;
  s.order = 14;
  const t = loadValley(JSON.stringify(s), 0);
  assert.equal(t.opening.focus, '');
  assert.equal(t.order, -1);
  assert.equal(t.work, 0);
  assert.deepEqual(t.home.seen, ['woolly', 'plank', 'post', 'iva']);
  assert.ok(t.opening.line && t.opening.mill);
  assert.deepEqual(t.worn, ['fen']);
  assert.equal(t.bag.wood, 5);
  assert.deepEqual(t.opening.log, s.opening.log);
  assert.ok(roam(t).nav.clear(2, 12));
});
test('Observing a clue does not redirect a mundane trip, spend supplies or repeat on a second pass', () => {
  const s = firstJourney(32),
    v = roam(s);
  const p = v.sites.find((p) => p.kind === 'flax' && p.x === 3.8);
  assert.ok(v.directSupply(p));
  const order = s.order;
  until(v, () => s.home.seen.includes('woolly'), 20, 0.05);
  assert.equal(s.order, order);
  assert.equal(s.opening.focus, '');
  until(v, () => s.bag.flax === 1, 10, 0.05);
  visit(v, 'woolly');
  assert.equal(s.opening.log.filter((e) => e.name === 'Blue wool').length, 1);
  assert.ok(!s.opening.tasks.length);
});
test('Safe approaches reveal each climate before the expedition needs its gear', () => {
  const s = firstJourney(2102985368),
    v = roam(s);
  for (const [place, area] of [
    ['print', 'frost'],
    ['cog', 'crag'],
    ['reeds', 'fen'],
  ]) {
    const { x, z } = v.destinations.get(place);
    assert.equal(biome(x, z), 'vale');
    assert.equal(foothills(x, z), area);
  }
  for (const area of realms) {
    const p = v.sites.find((item) => item.kind === area);
    assert.equal(biome(p.x, p.z), area);
    assert.deepEqual(v.nav.route(p), []);
  }
  for (let n = -41; n < 42; n++) {
    const edges = [
      [n, snowEdge(n), 'ice'],
      [bogEdge(n), n, 'bog'],
      [cliffEdge(n), n, 'red'],
    ];
    for (const [x, z, key] of edges) {
      const a = habitat(x, z)[key],
        b = habitat(x + 0.01, z + 0.01)[key];
      // At the northwestern confluence snow can completely cover the peat.
      if (key === 'ice' || z >= snowEdge(x)) {
        assert.ok(a > 0.03 && a < 0.97, key + ' should be mixed at the actual travel threshold');
      } else assert.equal(biome(x, z), 'frost');
      assert.ok(Math.abs(a - b) < 0.015, 'visible transition must be gradual');
    }
  }
});
test('The meandering river remains impassable outside the authored crossings', () => {
  const s = firstJourney(8),
    v = roam(s);
  s.worn = [...realms];
  assert.equal(riverZ(-32), 12);
  assert.equal(riverZ(32), 12);
  assert.ok(Math.abs(riverZ(70) - riverZ(-70)) > 8);
  for (let x = -144; x < 145; x += 2) {
    const z = riverZ(x);
    assert.equal(v.nav.clear(x, z), false);
    if (Math.abs(x) > 46) assert.ok(ground(x, z) < -4.5);
  }
});
