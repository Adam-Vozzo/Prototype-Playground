// node --test scripts/test-slingkin-progress.mjs (Node 22.18+)
import assert from 'node:assert/strict';
import test from 'node:test';
import { campaign, journey } from '../src/prototypes/slingkin/course.ts';
import { completionModelStart, models, zoneModelStart } from '../src/prototypes/slingkin/wardrobe.ts';
import { chestMeter, completionProgress, equipModel, canCollect, objective, readProgress, recordClear, routes,
  saveKey, storyFriends, tally, zoneSize } from '../src/prototypes/slingkin/progress.ts';

const load = (data, previous) => readProgress(journey, {
  getItem: key => key === saveKey ? JSON.stringify(data) : key === 'slingkin:save:1' ? JSON.stringify(previous) : null,
});

test('migrates all twelve original clears to stable course ids and prefers the new save', () => {
  const previous = { level: 11, audio: false, zoom: 1.8,
    book: Array.from({ length: 12 }, (_, n) => ({ shots: n + 1, gems: n % 4, rescued: n % 2 === 0 })) };
  const state = load(undefined, previous);
  assert.equal(state.level, 35);
  assert.equal(state.audio, false);
  assert.equal(state.zoom, 1.8);
  assert.equal(state.book.length, journey.length);
  assert.equal(state.book.filter(Boolean).length, 12);
  const indices = [0, 1, 2, 3, 16, 17, 18, 19, 32, 33, 34, 35];
  indices.forEach((n, i) => assert.deepEqual(state.book[n], previous.book[i]));
  state.level = 182;
  assert.deepEqual(load(state, previous), state);
});

test('connected-world scores survive migration while obsolete positions do not', () => {
  const score = { shots: 5, gems: 3, rescued: true, crowned: true };
  const connected = { audio: false, zoom: .85, level: 6, book: [score], runs: {
    6: { shots: 3, gems: [0], feet: { x: 0, y: 0, z: 0 }, rescued: false, angle: 0 },
  } };
  const migrated = readProgress(journey, {
    getItem: key => key === 'slingkin:save:2' ? JSON.stringify(connected) : null,
  });
  assert.equal(migrated.level, 6);
  assert.equal(migrated.audio, false);
  assert.equal(migrated.zoom, .85);
  assert.deepEqual(migrated.book[0], { shots: 5, gems: 3, rescued: true, fruit: true });
  assert.deepEqual(migrated.runs, {});
});

test('the remixed atlas retains earned fruit and only restores unchanged terrain', () => {
  const run = { shots: 2, gems: [0], rescued: false, feet: { x: 0, y: 0, z: 0 }, angle: 0 };
  const fruit = { shots: 24, gems: 3, rescued: true, fruit: true };
  const save = { level: 2, book: [null, null, fruit], runs: { 0: run, 2: run, 4: run }, audio: false };
  const state = readProgress(journey, { getItem: key => key === 'slingkin:save:3' ? JSON.stringify(save) : null });
  assert.deepEqual(state.runs, { 0: run });
  assert.equal(state.audio, false);
  assert.equal(state.music, true);
  state.music = false;
  const restored = load(state);
  assert.deepEqual(restored.book[2], fruit);
  assert.equal(restored.music, false);
});

test('story and bonus routes use their own numbering and never bleed into each other', () => {
  const { chapter, optional, number, bonus, next } = routes(campaign, journey.length);
  const { book } = readProgress(journey);
  assert.equal(campaign.length, 48);
  assert.equal(bonus.length, 144);
  assert.equal(new Set([...campaign, ...bonus]).size, journey.length);
  for (let z = 0; z < 12; z++) {
    assert.equal(chapter(z).length, 4);
    assert.equal(chapter(z, true).length, 12);
    for (const extra of [true, false]) for (const [j, id] of chapter(z, extra).entries()) {
      assert.equal(Math.floor(id / zoneSize), z);
      assert.equal(optional(id), extra);
      assert.equal(number(id), (z + 1) + '-' + (extra ? 'B' : '') + (j + 1));
    }
  }
  for (const seq of [bonus, campaign]) {
    for (const [j, id] of seq.entries()) {
      assert.equal(next(book, id), seq[j + 1] ?? campaign[0]);
    }
  }
});

test('out-of-order story clears and fruit trigger both endings without requiring bonuses', () => {
  const { finale, next, bonus } = routes(campaign, journey.length);
  const state = readProgress(journey);
  const remaining = campaign[1];
  const finish = (id, rescue) => {
    const prior = state.book[id];
    recordClear(state, id, journey[id].par, 3, rescue, journey[id].par);
    return finale(state.book, id, prior);
  };
  for (const id of campaign) if (id !== remaining) assert.equal(finish(id, true), false);
  assert.equal(next(state.book, campaign.at(-1)), remaining);
  assert.ok(finish(remaining, false));
  assert.equal(finish(remaining, false), false);
  assert.ok(finish(remaining, true));
  assert.equal(finish(remaining, true), false);
  assert.ok(bonus.every(i => !state.book[i]));
  assert.equal(finish(bonus[0], true), false);
});

test('storage denial or malformed entries leave the rest of the game playable', () => {
  assert.deepEqual(readProgress(journey, { getItem() { throw Error('blocked'); } }), readProgress(journey));
  const score = { shots: 3, gems: 2, rescued: false };
  const data = { level: 1234, book: [{}, score, { shots: 0 }, { shots: 1, gems: 20, rescued: 'yes' }],
    runs: { 5: { shots: 2, feet: { x: 0, z: 0 }, angle: 0, gems: [1] } }, leaf: 2 ** 54 };
  const state = load(data);
  assert.equal(state.level, 0);
  assert.deepEqual(state.book.slice(0, 4), [null, score, null, { shots: 1, gems: 3, rescued: false }]);
  assert.deepEqual(state.runs, {});
  assert.ok(!('leaf' in state));
  const backup = readProgress(journey, { getItem: k => k === saveKey ? '{' : JSON.stringify({ book: [score] }) });
  assert.deepEqual(backup.book[0], score);
});

test('landings round-trip independently and a clear consumes only its own checkpoint', () => {
  const state = readProgress(journey);
  const run = { shots: 8, gems: [2, 0], rescued: true, angle: -1.25, facing: 2.19, feet: { x: 0, y: .25, z: 8 } };
  const relay = journey.findIndex(c => c.goal === 'relay');
  state.runs[0] = state.runs[relay] = run;
  const restored = load(state);
  assert.deepEqual(restored.runs[0], run);
  assert.deepEqual(restored.runs[relay].gems, [0]);
  recordClear(restored, relay, 10, 3, false, journey[relay].par);
  assert.equal(restored.runs[relay], undefined);
  assert.deepEqual(restored.runs[0], run);
});

test('repeat clears combine personal bests without double counting rewards', () => {
  const state = readProgress(journey), n = 6 * zoneSize;
  for (let i = n; i < n + 4; i++) {
    recordClear(state, i, 5, 1, false, 6);
    recordClear(state, i, 12, 3, false, 6);
    recordClear(state, i, 9, 0, false, 6);
  }
  assert.deepEqual(tally(state.book), { clear: 4, gems: 12, friends: 0, fruit: 0 });
  assert.equal(storyFriends(state.book, 6), 0);
  recordClear(state, n, 10, 0, true, 6);
  assert.deepEqual(state.book[n], { shots: 5, gems: 3, rescued: true });
  assert.equal(storyFriends(state.book, 6), 1);
  assert.equal(storyFriends(state.book, 7), 0);
  assert.deepEqual(state.reunions, []);
});

test('golden fruit requires a single run at par + 2 or better and survives replay and reload', () => {
  const state = readProgress(journey), par = journey[0].par;
  recordClear(state, 0, par, 2, true, par);
  recordClear(state, 0, par + 3, 3, true, par);
  recordClear(state, 0, par + 1, 3, false, par);
  assert.equal(tally(state.book).fruit, 0);
  recordClear(state, 0, par + 2, 3, true, par);
  recordClear(state, 0, par - 1, 0, false, par);
  assert.equal(tally(load(state).book).fruit, 1);
  assert.equal(state.book[0].shots, par - 1);
});

test('a chest rolls once, survives a reload and tracks only newly banked gems', () => {
  const state = readProgress(journey);
  const finish = (id, gems) => recordClear(state, id, 7, gems, true, 6);
  finish(0, 2);
  assert.deepEqual(chestMeter(state.book), { earned: 0, gems: 2, goal: 3, full: false });
  equipModel(state, 1);
  assert.equal(state.model, 0);
  finish(1, 2);
  const first = state.gift;
  assert.ok(first > 0 && first < zoneModelStart);
  assert.deepEqual(state.unlocked, [0, first]);
  assert.deepEqual(load(state), state);
  equipModel(state, first);
  delete state.gift;
  finish(0, 1);
  finish(1, 2);
  assert.equal(state.gift, undefined);
  assert.equal(load(state).model, first);
  assert.deepEqual(chestMeter(state.book), { earned: 1, gems: 1, goal: 6, full: false });
  finish(0, 3);
  finish(1, 3);
  finish(2, 3);
  assert.ok(state.gift > 0 && state.gift !== first);
  assert.equal(load(state).model, first);
});

test('gem chests fill only the original collection and old saves receive gem credit', () => {
  const state = readProgress(journey);
  // The full chest collection costs 141 gems, one course short of Story completion.
  for (const id of campaign.slice(0, -1)) recordClear(state, id, 5, 3, false, 6);
  assert.equal(zoneModelStart, 25);
  assert.deepEqual(new Set(state.unlocked), new Set(Array.from({ length: zoneModelStart }, (_, i) => i)));
  assert.deepEqual(state.reunions, []);
  assert.equal(chestMeter(state.book).full, true);
  delete state.gift;
  recordClear(state, 0, 5, 3, true, 6);
  assert.equal(state.gift, undefined);
  assert.deepEqual(load(state), state);
  const migrated = load({ book: state.book });
  assert.equal(migrated.unlocked.length, zoneModelStart);
  assert.equal(migrated.gift, undefined);
  const corrupt = load({ book: state.book.slice(0, 1), unlocked: [0, 0, 999, 5, 1], gift: 999, model: 1 });
  assert.deepEqual(corrupt.unlocked, [0, 5]);
  assert.equal(corrupt.model, 0);
  assert.equal(corrupt.gift, undefined);
});

test('each zone grants its own model for four distinct Story friends, regardless of rescue order, bonus friends or gems', () => {
  const state = readProgress(journey);
  const { chapter } = routes(campaign, journey.length);
  const rescue = id => recordClear(state, id, 20, 0, true, journey[id].par);
  assert.equal(completionModelStart, zoneModelStart + 12);
  for (let zone = 11; zone >= 0; zone--) {
    const reward = zoneModelStart + zone;
    for (const id of chapter(zone, true)) rescue(id);
    assert.equal(storyFriends(state.book, zone), 0);
    const [last, ...others] = chapter(zone);
    for (const id of others) { rescue(id); rescue(id); }
    recordClear(state, last, 3, 0, false, journey[last].par);
    assert.equal(storyFriends(state.book, zone), 3);
    assert.ok(!state.unlocked.includes(reward));
    equipModel(state, reward);
    assert.notEqual(state.model, reward);
    rescue(last);
    assert.equal(storyFriends(state.book, zone), 4);
    assert.deepEqual(state.reunions, [reward]);
    assert.equal(state.unlocked.at(-1), reward);
    assert.deepEqual(load(state), state);
    equipModel(state, state.reunions.shift());
    assert.equal(state.model, reward);
    rescue(last);
    assert.deepEqual(state.reunions, []);
    assert.deepEqual(load(state), state);
  }
  assert.equal(state.unlocked.filter(id => id < completionModelStart).length, 13);
  assert.equal(state.completions.length, 3);
  assert.equal(state.gift, undefined);
  assert.equal(chestMeter(state.book).earned, 0);
});

test('the fourth Story rescue and a chest survive the same clear and either acknowledgement order', () => {
  const state = readProgress(journey);
  for (const id of campaign.slice(0, 4)) recordClear(state, id, 8, id === campaign[3] ? 3 : 0, true, journey[id].par);
  const chest = state.gift;
  assert.ok(chest > 0 && chest < zoneModelStart);
  assert.deepEqual(state.unlocked, [0, chest, zoneModelStart]);
  assert.deepEqual(state.reunions, [zoneModelStart]);
  assert.deepEqual(load(state), state);
  const chestFirst = load(state);
  delete chestFirst.gift;
  assert.deepEqual(load(chestFirst), chestFirst);
  state.reunions.shift();
  assert.deepEqual(load(state), state);
  delete state.gift;
  for (const id of campaign.slice(4)) recordClear(state, id, 8, 3, true, journey[id].par);
  for (const id of campaign.slice(0, 3)) recordClear(state, id, 8, 3, false, journey[id].par);
  assert.equal(chestMeter(state.book).earned, 24);
  assert.deepEqual(state.completions, [completionModelStart]);
  for (const id of routes(campaign, journey.length).bonus) recordClear(state, id, 8, 3, true, journey[id].par);
  assert.equal(state.unlocked.length, models.length);
  assert.equal(new Set(state.unlocked).size, models.length);
  assert.deepEqual(load(state), state);
});

const storyPrize = completionModelStart, bonusPrize = storyPrize + 1, allPrize = storyPrize + 2;
const { bonus } = routes(campaign, journey.length);

for (const storyFirst of [true, false]) {
  test(`a ${storyFirst ? 'Story' : 'Bonus'} clear followed by the other route grants three one-time models`, () => {
    const state = readProgress(journey);
    assert.equal(models.length, allPrize + 1);
    const [first, second] = storyFirst ? [campaign, bonus] : [bonus, campaign];
    const [a, b] = storyFirst ? [storyPrize, bonusPrize] : [bonusPrize, storyPrize];
    const clear = id => recordClear(state, id, 25, 0, false, journey[id].par);
    for (const id of [...first.slice(1), ...second.slice(1)]) { clear(id); clear(id); }
    assert.deepEqual(completionProgress(state.book, storyPrize), { clear: 47, total: 48 });
    assert.deepEqual(completionProgress(state.book, bonusPrize), { clear: 143, total: 144 });
    assert.deepEqual(completionProgress(state.book, allPrize), { clear: 190, total: 192 });
    assert.deepEqual(state.unlocked, [0]);
    assert.deepEqual(state.completions, []);
    clear(first[0]);
    assert.deepEqual(state.completions, [a]);
    assert.deepEqual(state.unlocked, [0, a]);
    equipModel(state, state.completions.shift());
    assert.deepEqual(load(state), state);
    clear(first[0]);
    assert.deepEqual(state.completions, []);
    clear(second[0]);
    assert.deepEqual(state.completions, [b, allPrize]);
    assert.deepEqual(state.unlocked, [0, a, b, allPrize]);
    assert.deepEqual(completionProgress(state.book, allPrize), { clear: 192, total: 192 });
    assert.equal(state.gift, undefined);
    assert.deepEqual(state.reunions, []);
    assert.deepEqual(load(state), state);
    equipModel(state, state.completions.shift());
    const interrupted = load(state);
    assert.equal(interrupted.model, b);
    assert.deepEqual(interrupted.completions, [allPrize]);
    equipModel(interrupted, interrupted.completions.shift());
    recordClear(interrupted, second[0], 1, 0, false, journey[second[0]].par);
    assert.equal(interrupted.model, allPrize);
    assert.deepEqual(interrupted.completions, []);
    assert.deepEqual(load(interrupted), interrupted);
  });
}

test('previous clears earn the fanfares once and unearned or misplaced model IDs never enter reward queues', () => {
  const book = journey.map(() => ({ shots: 22, gems: 0, rescued: false }));
  const state = load({ book, model: 0, unlocked: [0] });
  assert.deepEqual(state.completions, [storyPrize, bonusPrize, allPrize]);
  assert.deepEqual(load(state), state);
  state.completions.length = 0;
  assert.deepEqual(load(state), state);
  book[campaign[0]] = { shots: 0 };
  const tampered = load({ book, model: allPrize, unlocked: [0, allPrize, storyPrize, bonusPrize, zoneModelStart],
    gift: bonusPrize, reunions: [bonusPrize], completions: [0, bonusPrize, bonusPrize, allPrize, '37', zoneModelStart] });
  assert.deepEqual(tampered.completions, [bonusPrize]);
  assert.deepEqual(tampered.reunions, []);
  assert.deepEqual(tampered.unlocked, [0, bonusPrize]);
  assert.equal(tampered.model, 0);
  assert.equal(tampered.gift, undefined);
});

test('the last Story flag can preserve a chest, a reunion and both completion rewards across reloads', () => {
  const book = journey.map((_, id) => ({ shots: 12, gems: 0, rescued: campaign.slice(1, 4).includes(id) }));
  book[campaign[0]] = null;
  const state = load({ book });
  assert.deepEqual(state.completions, [bonusPrize]);
  state.completions.shift();
  recordClear(state, campaign[0], 5, 3, true, 5);
  assert.ok(state.gift > 0 && state.gift < zoneModelStart);
  assert.deepEqual(state.reunions, [zoneModelStart]);
  assert.deepEqual(state.completions, [storyPrize, allPrize]);
  assert.deepEqual(load(state), state);
  delete state.gift;
  state.reunions.length = 0;
  assert.deepEqual(load(state), state);
  const filtered = load({ ...state, completions: [...state.completions, zoneModelStart] });
  assert.deepEqual(filtered.completions, [storyPrize, allPrize]);
});

test('previous saves get one celebration per completed set while fake, duplicate and acknowledged reunions stay out', () => {
  const book = [];
  for (const id of campaign.slice(0, 8)) book[id] = { shots: 6, rescued: true, gems: id === 0 ? 3 : 0 };
  const old = load({ book, leaf: 1, unlocked: [0, 7], model: 7, gift: 7 });
  const first = zoneModelStart, second = first + 1;
  assert.deepEqual(old.unlocked, [0, 7, first, second]);
  assert.deepEqual(old.reunions, [first, second]);
  assert.equal(old.gift, 7);
  assert.equal(old.model, 7);
  assert.ok(!('leaf' in old));
  assert.deepEqual(load(old), old);
  old.reunions.shift();
  assert.deepEqual(load(old), old);
  const bad = load({ ...old, model: second + 1, unlocked: [...old.unlocked, second + 1, 8],
    gift: second, reunions: [0, 7, second, second, String(second), second + 1, 999] });
  assert.deepEqual(bad.unlocked, old.unlocked);
  assert.deepEqual(bad.reunions, [second]);
  assert.equal(bad.gift, undefined);
  assert.equal(bad.model, 0);
  old.reunions.shift();
  assert.deepEqual(load(old), old);
});

test('every objective guides to the required pickup and opens the flag once satisfied', () => {
  for (const course of journey) {
    const { goal, gems, cache, stops } = course;
    const picked = new Set();
    const start = objective(course, picked, false, gems[2]);
    assert.equal(start.locked, goal !== 'flag');
    if (goal === 'friend') assert.equal(start.next, cache);
    if (goal === 'gems' || goal === 'all') assert.equal(start.next, gems[2]);
    for (const id of [0, 1, 2]) {
      if (goal === 'relay') {
        assert.equal(objective(course, picked, false, cache).next, gems[id]);
        assert.equal(canCollect(goal, picked.size, (id + 1) % 3), false);
      }
      assert.equal(canCollect(goal, picked.size, id), true);
      picked.add(id);
    }
    const remaining = objective(course, picked, false, cache);
    assert.equal(remaining.locked, goal === 'friend' || goal === 'all');
    if (remaining.locked) assert.equal(remaining.next, cache);
    const done = objective(course, picked, true, cache);
    assert.equal(done.next, stops.at(-1));
    assert.equal(done.locked, false);
  }
});
