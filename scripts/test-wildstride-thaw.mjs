import { fieldNotes } from '../src/prototypes/wildstride/field-notes.ts';
import test from 'node:test';
import assert from 'node:assert/strict';
import { newSave, restore } from '../src/prototypes/wildstride/game.ts';
import { chapters, regions, recollection } from '../src/prototypes/wildstride/chronicle.ts';
import { parcel, sendParcel, countAid } from '../src/prototypes/wildstride/relief.ts';
import {
  affinities,
  arrivalWarmth,
  automatic,
  eat,
  preview,
  reserve,
  supplyCamp,
  bells,
  bonds,
  can,
  chart,
  chapter,
  chill,
  continueRoad,
  decide,
  depart,
  expedition,
  finish,
  foodCost,
  supperText,
  guide,
  improve,
  limits,
  offers,
  revisit,
  takeRoad,
  titles,
} from '../src/prototypes/wildstride/expedition.ts';

const save = (s) => restore(JSON.stringify(s));
const start = (seed) => {
  const s = newSave();
  depart(s, seed);
  return s;
};
const engine = (s) => expedition(s, () => {});
function completed(seed = 231, ending = 'kin') {
  const s = start(seed);
  s.road.auto = true;
  engine(s).tick(12 * 3600);
  finish(s, ending);
  return save(s);
}

test('48 playable scenes, 96 distinct choices, each callback comes from a past chapter', () => {
  assert.equal(regions.length, 8);
  assert.equal(chapters.length, 48);
  assert.equal(fieldNotes.length, chapters.length);
  assert.equal(new Set(fieldNotes).size, 48);
  const titlesSeen = new Set();
  let echoes = 0;
  for (const [index, c] of chapters.entries()) {
    assert.ok(c.hook && c.scene && titles[c.site]);
    assert.ok(!titlesSeen.has(c.title));
    titlesSeen.add(c.title);
    assert.equal(c.choices.length, 2);
    assert.notEqual(c.choices[0].label, c.choices[1].label);
    if (index % 6 === 5) assert.equal(c.site, 'bell');
    for (const pick of c.choices) assert.ok(pick.result && bonds.includes(pick.bond));
    const text = recollection(index, (i) => {
      assert.ok(i < index);
      return 0;
    });
    if (text) {
      echoes++;
      assert.notEqual(
        text,
        recollection(index, () => 1),
      );
    }
  }
  assert.ok(echoes >= 30);
});
test('each seed produces 384 distinct, reproducible roads with ordered interactions and a marked destination', () => {
  for (const seed of [1, 672, 4294967295]) {
    const r = start(seed).road,
      seen = new Set(),
      counts = new Set(),
      opening = new Set();
    for (let leg = 0; leg < 192; leg++)
      for (const lane of [0, 1]) {
        const path = chart(r, lane, leg);
        assert.deepEqual(path, chart(save({ road: r }).road, lane, leg));
        assert.ok(!seen.has(path.seed));
        seen.add(path.seed);
        if (leg < 4) {
          assert.ok(path.length >= 58 && path.length <= 136);
          path.sites.forEach((a) => opening.add(a.kind));
        } else assert.ok(path.length >= 208 && path.length <= 388);
        counts.add(path.sites.length);
        assert.equal(new Set(path.sites.map((s) => s.kind)).size, path.sites.length);
        assert.ok(path.sites.every((s) => s.story || s.kind !== 'beast'));
        assert.equal(path.sites.filter((s) => s.story).length, Number(leg % 4 === 3));
        assert.equal(path.sites.at(-1).at, path.length);
        assert.equal(path.sites.at(-1).story, leg % 4 === 3);
        assert.ok(path.sites.every((x, i) => titles[x.kind] && x.at > (path.sites[i - 1]?.at || 0)));
      }
    assert.deepEqual([...counts].sort(), [2, 3, 4, 5, 6]);
    assert.ok(opening.size >= 8);
  }
});
test('an interrupted old route keeps its old landmarks until the next fork', () => {
  const s = start(2102985368);
  takeRoad(s, 1);
  delete s.road.oldPass;
  s.road.distance = 15;
  const copy = save(s),
    r = copy.road;
  assert.ok(r.oldPass);
  assert.equal(r.distance, 15);
  const trail = chart(r);
  assert.ok(trail.length >= 265 && trail.length <= 333);
  assert.deepEqual(trail, chart(save(copy).road));
  r.stop = trail.sites.length - 1;
  r.distance = trail.length - 0.1;
  r.warmth = 100;
  engine(copy).tick(17);
  assert.equal(r.phase, 'fork');
  assert.equal(r.oldPass, false);
  assert.ok(chart(r).length <= 136);
});
test('food, camp stores and selected orders have consistent costs, even across saves', () => {
  const s = start(2102985368),
    r = s.road;
  takeRoad(s, 0);
  r.warmth = 40;
  r.meals = 1;
  guide(r, 2);
  assert.equal(offers(s, chart(r))[2].name, 'Hot meal');
  assert.equal(eat(s), 0);
  assert.equal(r.meals, 1);
  guide(r, 0);
  assert.equal(eat(s), 28);
  assert.equal(r.warmth, 68);
  assert.equal(r.meals, 0);
  guide(r, 2);
  assert.equal(offers(s, chart(r))[2].name, 'Forage');
  assert.equal(reserve(r).food, 0);
  s.bag.berry = 4;
  assert.equal(supplyCamp(s, 'food', false), 3);
  assert.equal(s.bag.berry, 4);
  assert.equal(supplyCamp(s, 'food'), 3);
  assert.equal(s.bag.berry, 1);
  const copy = save(s);
  assert.equal(offers(copy, chart(copy.road))[2].name, 'Forage');
  assert.equal(reserve(copy.road).food, 0);
  engine(copy).tick(18);
  assert.equal(copy.road.meals, 4);
  s.bag.wood = 2;
  s.bag.stone = 1;
  const before = r.parts;
  assert.equal(supplyCamp(s, 'parts'), 3);
  assert.equal(s.bag.wood + s.bag.stone, 0);
  assert.equal(r.parts, before + 3);
  r.parts = limits(r).parts - 1;
  s.bag.wood = 3;
  s.bag.stone = 2;
  assert.equal(supplyCamp(s, 'parts'), 0);
  assert.equal(s.bag.wood + s.bag.stone, 5);
});
test('a full food bag disables buying and the plan uses projected arrival warmth', () => {
  const s = start(2102985368),
    r = s.road;
  takeRoad(s, 0);
  r.meals = limits(r).meals;
  r.parts = 5;
  r.warmth = 48;
  for (let leg = 4; leg < 192; leg++) {
    r.leg = leg;
    const p = chart(r);
    const k = p.sites.findIndex((s) => s.kind === 'traveler' && !s.story);
    if (k === -1) continue;
    r.stop = k;
    r.distance = Math.max(0, p.sites[k].at - 37);
    const menu = offers(s, p);
    assert.equal(menu[0].name, 'Buy food');
    assert.equal(can(r, menu[0]), false);
    assert.equal(preview(s, p, menu[0]), 'Food full');
    const arrival = arrivalWarmth(s, p);
    const planned = automatic(r, menu, arrival);
    assert.notEqual(planned, 0);
    r.warmth = arrival;
    r.distance = p.sites[k].at;
    assert.equal(automatic(r, offers(s, p)), planned);
    return;
  }
  assert.fail('Expected a courier');
});
test('digging a keepsake never reserves a meal', () => {
  const s = start(2102985368),
    r = s.road;
  r.leg = 2;
  takeRoad(s, chart(r, 1).hidden ? 1 : 0);
  const p = chart(r);
  r.stop = p.sites.findIndex((s) => s.treasure >= 0);
  guide(r, 2);
  assert.equal(offers(s, p)[2].name, 'Dig here');
  assert.equal(reserve(r).food, 0);
});
test('legacy camp upgrades, sound and a journey survive saving through an interrupted task', () => {
  const s = newSave();
  s.built.hall = true;
  s.camp.sites.dock = 2;
  s.sound = false;
  s.speed = 4;
  const legacy = save({ ...s, road: undefined });
  assert.equal(legacy.road.started, false);
  depart(legacy, 12);
  assert.equal(legacy.road.meals, 8);
  takeRoad(legacy, 1);
  engine(legacy).tick(11);
  assert.equal(legacy.road.phase, 'work');
  const copy = save(legacy);
  assert.deepEqual(copy.road, legacy.road);
  assert.equal(copy.sound, false);
  assert.equal(copy.speed, 4);
  copy.road.active = false;
  engine(copy).tick(10000);
  assert.deepEqual(copy.road, { ...legacy.road, active: false });
  depart(copy, 303);
  assert.equal(copy.road.seed, 12);
  engine(copy).tick(211);
  engine(legacy).tick(211);
  assert.deepEqual(copy.road, legacy.road);
});
test('a chosen third action stays the same as warmth drops, switching jobs preserves work fraction', () => {
  const s = start(1),
    r = s.road;
  takeRoad(s, 1);
  const sim = engine(s),
    p = sim.current();
  r.warmth = 70;
  const pick = offers(s, p)[2];
  guide(r, 2);
  sim.tick(p.sites[0].at / 2.02 + 1);
  assert.equal(r.phase, 'work');
  assert.ok(r.warmth < 69);
  assert.equal(offers(s, p)[r.choice].name, pick.name);
  const f = r.remaining / r.duration,
    option = offers(s, p)[1];
  guide(r, 1, option.seconds);
  assert.equal(r.duration, option.seconds);
  assert.ok(Math.abs(f - r.remaining / r.duration) < 1e-8);
});
test('a missed fire costs supplies, Moss gets the ranger walking again, no resource debt', () => {
  const s = start(67),
    r = s.road;
  takeRoad(s, 0);
  r.warmth = 0.1;
  r.meals = 0;
  r.parts = 1;
  const sim = engine(s);
  sim.tick(1);
  assert.equal(r.phase, 'recover');
  assert.equal(r.parts, 0);
  const restored = save(s);
  engine(restored).tick(18);
  assert.ok(restored.road.distance > r.distance);
  assert.ok(restored.road.warmth > 50);
  assert.equal(restored.road.fires, 1);
});
test('each chapter supper is charged once and saved before the player commits', () => {
  const s = start(77),
    r = s.road;
  r.leg = 3;
  takeRoad(s, 0);
  const p = chart(r);
  r.stop = p.sites.length - 1;
  r.distance = p.length - 1;
  r.dry = true;
  const sim = engine(s);
  sim.tick(2);
  assert.equal(r.phase, 'story');
  assert.equal(r.meals, 4);
  assert.equal(supperText(r), 'Supper −1 food');
  sim.tick(100);
  assert.equal(r.meals, 4);
  assert.ok(s.elapsed > 101);
  decide(s, 0);
  decide(s, 1);
  assert.equal(r.answers.length, 1);
  const copy = save(s);
  assert.equal(copy.road.phase, 'result');
  continueRoad(copy.road);
  assert.equal(copy.road.leg, 4);
  assert.equal(copy.road.phase, 'fork');
});
test('hunger, warmth, deliveries and crafting interact and respect resource reservations', () => {
  const s = start(8),
    r = s.road;
  takeRoad(s, 0);
  assert.equal(sendParcel(r), false);
  r.parts = 7;
  const p = parcel(r);
  assert.ok(p.available);
  const warmth = r.warmth;
  assert.ok(sendParcel(r));
  assert.equal(r.warmth, warmth + 8);
  assert.ok(r.shelter);
  const rainy = { ...chart(r), storm: true };
  assert.equal(foodCost(r, rainy), 1);
  assert.equal(foodCost({ ...r, shelter: false }, rainy), 2);
  assert.equal(r.meals, 2);
  assert.ok(!sendParcel(r));
  assert.equal(countAid(r)[0], 1);
  assert.equal(r.parts, 3);
  assert.ok(!improve(r, 0));
  r.parts = 12;
  const prior = chill(s, chart(r));
  assert.ok(improve(r, 0));
  assert.ok(chill(s, chart(r)) < prior);
  assert.equal(r.parts, 6);
  assert.ok(!improve(r, 0));
  r.leg = 4;
  r.parts = 8;
  r.meals = 8;
  const route = chart(r);
  r.stop = route.sites.findIndex((site) => site.kind === 'shelter');
  assert.ok(r.stop >= 0);
  guide(r, 2);
  assert.ok(can(r, offers(s, route)[2]));
  assert.ok(limits(r).parts >= r.parts);
});
test('a full working day unattended resumes from disk, delegates chapters and holds the last vow', () => {
  for (const seed of [1, 12, 77, 501, 10971, 0xffffffff]) {
    const s = start(seed);
    s.road.auto = true;
    engine(s).tick(8 * 3600);
    assert.ok(chapter(s.road) > 25 && chapter(s.road) < 47);
    const copy = save(s);
    engine(copy).tick(4 * 3600);
    engine(s).tick(4 * 3600);
    const r = copy.road;
    assert.equal(r.phase, 'finale');
    assert.equal(r.finish, null);
    assert.equal(r.delegated.length, 48);
    assert.ok(Math.abs(r.metres - s.road.metres) < 0.00001);
    assert.deepEqual(r.answers, s.road.answers);
    assert.equal(bells(r), 8);
    assert.equal(
      Object.values(affinities(r)).reduce((a, b) => a + b),
      48,
    );
    finish(copy, 'wild');
    assert.equal(save(copy).road.finish, 'wild');
  }
});
test('all three endings persist through all 384 replay paths and every keepsake can be found', () => {
  for (const ending of bonds) {
    const s = completed(54, ending),
      r = s.road;
    const sim = engine(s);
    for (let leg = 0; leg < 192; leg++)
      for (let lane = 0; lane < 2; lane++) {
        revisit(r, leg);
        takeRoad(s, lane);
        let n = 0;
        while (r.phase !== 'home') {
          assert.ok(n++ < 150);
          if (r.phase === 'walk' || r.phase === 'work') {
            const a = offers(s, sim.current())[2];
            if (a.effect === 'find') guide(r, 2, a.seconds);
          }
          sim.tick(5);
        }
        assert.equal(r.finish, ending);
      }
    assert.equal(r.finds.length, 24);
    assert.ok(r.lanes.every((mask) => mask === 3));
    assert.equal(save(s).road.finish, ending);
  }
});
test('malformed campaign values cannot grant an ending or index an unknown region', () => {
  const bad = save({
    road: {
      active: true,
      started: true,
      leg: 1e16,
      phase: 'finale',
      finish: 'wild',
      answers: [],
      lane: 48,
      finds: [3, 3, 28, -1],
      rank: [85],
      warmth: -99,
    },
  });
  assert.deepEqual(bad.road.finds, [3]);
  assert.equal(bad.road.finish, null);
  assert.equal(bad.road.leg, 3);
  assert.equal(bad.road.phase, 'fork');
  engine(bad).tick(37);
  assert.ok(bad.road.time > 0);
});
