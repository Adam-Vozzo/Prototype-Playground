import assert from 'node:assert/strict';
import test from 'node:test';
import { biome } from '../src/prototypes/wildstride/geography.ts';
import {
  accessible,
  available,
  cooldown,
  fresh,
  gear,
  loadValley,
  populate,
  realms,
  requirement,
  roam,
} from '../src/prototypes/wildstride/roam.ts';

const playerSeed = 2102985368;
const restore = (state) => loadValley(JSON.stringify(state), 73);

function until(v, reached, seconds = 90, dt = 0.1) {
  const { s } = v;
  const end = s.time + seconds;
  while (!reached() && s.time < end) {
    v.tick(dt);
    assert.ok(accessible(s, biome(s.x, s.z)), 'crossed a locked biome');
    assert.ok(v.nav.clear(s.x, s.z), 'walked through a solid obstacle');
  }
  assert.ok(reached(), `timeout at seed ${s.seed}, goal ${s.goal}, site ${s.order}`);
}

test('the same seed restores the same sites, with each boundary checked on direct orders and route planning', () => {
  const s = fresh(playerSeed);
  const v = roam(s);
  assert.deepEqual(v.sites, populate(s.seed));
  assert.notDeepEqual(v.sites, populate(s.seed + 1));
  const original = s.order;
  for (const area of realms) {
    const site = v.sites.find((p) => p.kind === area);
    assert.equal(site.area, area);
    assert.ok(!accessible(s, area));
    assert.deepEqual(v.nav.route(site), []);
    assert.ok(!v.direct(site));
    assert.ok(!v.seek(area));
    assert.equal(s.order, original);
    // A save inside a locked region must not bypass the equipment check.
    const loaded = restore({ ...s, x: site.x + site.reach, z: site.z, order: site.id });
    assert.equal(biome(loaded.x, loaded.z), 'vale');
    assert.notEqual(roam(loaded).target?.id, site.id);
  }
  assert.equal(v.direct(v.sites[0]), false);
});

test('all six routes unlock by gear, hold for a new goal after each relic, and end at the tower', () => {
  for (const seed of [15, playerSeed]) {
    for (const first of realms) {
      for (const second of realms.filter((r) => r !== first)) {
        const order = [first, second, realms.find((r) => r !== first && r !== second)];
        const s = fresh(seed);
        const events = [];
        const v = roam(s, (event) => events.push(event));
        const tower = v.sites.find((p) => p.kind === 'tower');
        for (const [i, area] of order.entries()) {
          assert.equal(v.direct(tower), false);
          v.choose(area);
          assert.equal(s.goal, area);
          assert.equal(s.roaming, false);
          until(v, () => s.worn.includes(area), 180);
          assert.deepEqual(s.worn, order.slice(0, i + 1));
          assert.equal(accessible(s, area), true);
          for (const other of order.slice(i + 1)) assert.equal(accessible(s, other), false);
          until(v, () => s.parts.includes(area), 180);
          assert.equal(biome(s.x, s.z), area);
          assert.equal(s.roaming, true);
          const metres = s.metres;
          v.tick(6);
          assert.ok(s.metres > metres, 'the ranger keeps scouting between objectives');
          assert.deepEqual(s.parts, order.slice(0, i + 1));
          assert.equal(s.done, false);
        }
        assert.equal(v.direct(tower), true);
        until(v, () => s.done, 180);
        assert.equal(v.direct(tower), false);
        assert.ok(s.explored.length > 25);
        assert.equal(new Set(s.explored).size, s.explored.length);
        assert.equal(events.filter((e) => e.finished).length, 1);
        const back = roam(restore(s));
        assert.equal(back.s.done, true);
        assert.deepEqual(new Set(back.s.parts), new Set(realms));
        assert.deepEqual(back.s.explored, s.explored);
      }
    }
  }
});

test('reload midway through sewing pays for exactly one coat and keeps the recovered relic while scouting', () => {
  const s = fresh(16);
  const v = roam(s);
  for (const [kind, count] of gear.frost.need) s.bag[kind] = count;
  assert.deepEqual(requirement(s, 'frost'), []);
  v.sew();
  v.tick(0.5);
  assert.ok(s.crafting && s.work > 0);
  assert.ok(!accessible(s, 'frost'));
  const resumed = roam(restore(s));
  assert.equal(resumed.s.work, s.work);
  assert.equal(resumed.s.crafting, true);
  until(resumed, () => accessible(resumed.s, 'frost'), 3);
  for (const [kind] of gear.frost.need) assert.equal(resumed.s.bag[kind], 0);
  assert.deepEqual(resumed.s.worn, ['frost']);
  until(resumed, () => resumed.s.roaming);
  const saved = roam(restore(resumed.s));
  assert.equal(saved.s.wait, resumed.s.wait);
  const metres = saved.s.metres;
  saved.tick(30);
  assert.ok(saved.s.metres > metres);
  assert.equal(saved.s.roaming, true);
  assert.deepEqual(saved.s.parts, ['frost']);
  assert.equal(saved.seek('frost'), false);
  saved.choose('crag');
  assert.equal(saved.s.roaming, false);
  assert.equal(saved.s.goal, 'crag');
});

test('a tree stays depleted at its own position across a reload while another tree remains available', () => {
  const s = fresh(32);
  const hits = [];
  const onSignal = (e) => {
    if (e.hit) hits.push([e.cue, e.hit.id]);
  };
  const v = roam(s, onSignal);
  assert.ok(v.seek('wood'));
  const tree = v.target;
  assert.equal(v.task().act, 'chop');
  until(v, () => hits.length === 1);
  assert.equal(s.bag.wood, 0);
  const hiking = roam(restore(s), onSignal);
  assert.equal(hiking.s.work, s.work);
  assert.equal(hiking.target.id, tree.id);
  until(hiking, () => cooldown(hiking.s, tree), 3);
  assert.deepEqual(hits, [
    ['chop', tree.id],
    ['chop', tree.id],
  ]);
  assert.equal(hiking.s.bag.wood, 1);
  const later = restore(hiking.s);
  const remaining = later.harvested[tree.id] - later.time;
  assert.ok(remaining > 0);
  const loaded = roam(later);
  assert.deepEqual(loaded.sites[tree.id], tree);
  assert.equal(loaded.direct(tree), false);
  assert.notEqual(loaded.nearest('wood')?.id, tree.id);
  assert.ok(loaded.seek('wood'));
  later.time = later.harvested[tree.id] - 0.01;
  assert.equal(available(later, tree), false);
  later.time += 0.02;
  assert.equal(available(later, tree), true);
  assert.ok(loaded.direct(tree));
});

test('a cairn can only be discovered once, including after travelling and reloading', () => {
  const s = fresh(playerSeed);
  const v = roam(s);
  assert.ok(v.seek('cairn'));
  const cairn = v.target;
  v.tick(1.7);
  const resumed = roam(restore(s));
  assert.equal(resumed.target.id, cairn.id);
  assert.equal(resumed.s.metres, s.metres);
  assert.equal(resumed.s.x, s.x);
  assert.equal(resumed.s.z, s.z);
  until(resumed, () => resumed.found() === 1);
  const old = restore({ ...resumed.s, time: resumed.s.time + 86400 });
  const again = roam(old);
  assert.equal(again.found(), 1);
  assert.equal(again.direct(cairn), false);
});

test('revisit an open landmark without taking a second part, then return to the tower to explore', () => {
  const s = fresh(2102985368),
    v = roam(s);
  const shrine = v.sites.find((p) => p.kind === 'frost'),
    tower = v.sites[0];
  assert.equal(v.visit(shrine), false);
  until(v, () => s.parts.length === 1, 180);
  assert.equal(v.visit(tower), true);
  v.tick(3);
  const loaded = roam(restore(s));
  assert.ok(loaded.s.visiting);
  until(loaded, () => !loaded.s.visiting, 90);
  assert.equal(loaded.s.done, false);
  assert.equal(loaded.s.parts.length, 1);
  assert.equal(loaded.visit(shrine), true);
  until(loaded, () => !loaded.s.visiting, 90);
  assert.deepEqual(loaded.s.parts, ['frost']);
});
