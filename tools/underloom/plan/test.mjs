// Small plans whose answers are known, so that the solver can be trusted: node tools/underloom/plan/test.mjs
import assert from 'node:assert/strict';
import { Atlas } from '../../../src/prototypes/underloom/world/atlas.ts';
import { met, readNeed } from '../../../src/prototypes/underloom/world/need.ts';
import { compile, fewest, locks, search } from './solve.mjs';
import { walk } from './walk.mjs';

process.removeAllListeners('warning');
/** rooms: 'a b:stitch1,stitch2 c:key1<need'; doors: [a, b, kind, extra] */
function world(rooms, doors) {
  const plan = { id: 'r', rooms: {}, doors: [] };
  for (const r of rooms.split(' ')) {
    const [id, things = ''] = r.split(':');
    plan.rooms[id] = { name: id, role: 'way', idea: '', mins: 1, secs: 10, items: things.split(',').filter(Boolean).filter((t) => t[0] !== '#').map((t) => ({ id: id + '-' + t, kind: 'stitch', what: t.split('<')[0], needs: t.split('<')[1] })) };
    plan.rooms[id].events = things.split(',').filter((t) => t[0] === '#').map((t) => ({ flag: t.split('<')[0], what: '', needs: t.split('<')[1] }));
  }
  doors.forEach(([a, b, kind = 'arch', more = {}], i) => plan.doors.push({ id: more.id ?? 'd' + i, a, b, kind, ...more }));
  const atlas = new Atlas([plan]);
  assert.deepEqual(atlas.faults, []);
  return compile(atlas, { start: 'r.a' });
}
const goalOf = (w, flag) => {
  const end = w.things.find((t) => t.gives === flag);
  return (s) => s.home.has(end.room) && end.alts.some((all) => all.every((t) => s.K.has(t)));
};
const wins = (w, flag = '#end') => !!search(w, w.start, w.have, goalOf(w, flag));
const stuck = (w) => locks(w, goalOf(w, '#end'), 'finish').locks.map((l) => [l.edge.door.id, [...(l.lacks ?? ['nothing helps'])].sort().join('+')]);
const T = {
  'needs: + binds tighter than |'() {
    assert.deepEqual(readNeed('line+glide|wire'), [['line', 'glide'], ['wire']]);
    const has = (...h) => (t) => h.includes(t);
    assert.ok(met('line+glide|wire', has('wire')));
    assert.ok(!met('line+glide|wire', has('line')));
    assert.ok(met('', has()) && met(undefined, has()) && !met('never', has('never')));
  },
  'a gate behind its own key'() {
    assert.ok(!wins(world('a b:line c:#end', [['a', 'b', 'seal', { needs: 'line' }], ['b', 'c']])));
    assert.ok(wins(world('a:line b c:#end', [['a', 'b', 'seal', { needs: 'line' }], ['b', 'c']])));
  },
  'skill adds an alternative without reversing a drop'() {
    const w = world('a:dash pit:#end', [['a', 'pit', 'drop', { needs: 'line', orBySkill: 'dash' }]]);
    const skilled = compile(w.atlas, { start: 'r.a', skill: true });
    assert.ok(!wins(w) && wins(skilled));
    assert.equal(skilled.out[1].length, 0);
    assert.deepEqual(skilled.out[0][0].alts.map(([t]) => skilled.terms[t]), ['line', 'dash']);
  },
  'a skilled entry can strand somebody even when the ordinary route is safe'() {
    const w = world('a:line,dash b c:#end', [
      ['a', 'b', 'arch', { needs: 'line', orBySkill: 'dash', back: 'line' }],
      ['a', 'c'],
    ]);
    const skilled = compile(w.atlas, { start: 'r.a', skill: true });
    assert.ok(wins(w) && wins(skilled));
    assert.deepEqual(stuck(w), []);
    assert.deepEqual(stuck(skilled), [['d0', 'line']]);
  },
  'an item that needs another'() {
    assert.ok(!wins(world('a:line<dash b:#end<line', [['a', 'b']])));
    assert.ok(wins(world('a:line<dash,dash b:#end<line', [['a', 'b']])));
  },
  'a pit you can only leave with something you may have walked past'() {
    const w = world('a:line pit c:#end', [['a', 'pit', 'drop', { id: 'hole' }], ['pit', 'a', 'arch', { needs: 'line', back: 'never', id: 'out' }], ['a', 'c']]);
    assert.deepEqual(stuck(w), [['hole', 'line']]);
  },
  'the same pit with the thing lying in it is fair'() {
    const w = world('a pit:line c:#end', [['a', 'pit', 'drop'], ['pit', 'a', 'arch', { needs: 'line', back: 'line' }], ['a', 'c']]);
    assert.deepEqual(stuck(w), []);
  },
  'a pit with two ways out needs both to be missed'() {
    const w = world('a:line,wire pit c:#end', [['a', 'pit', 'drop', { id: 'hole' }], ['pit', 'a', 'arch', { needs: 'line|wire', back: 'never' }], ['a', 'c']]);
    assert.deepEqual(stuck(w), [['hole', 'wire']]); // either would have done
  },
  'a gate before the pit makes it fair'() {
    const w = world('a:line b pit c:#end', [['a', 'b', 'seal', { needs: 'line' }], ['b', 'pit', 'drop'], ['pit', 'a', 'arch', { needs: 'line', back: 'never' }], ['a', 'c']]);
    assert.deepEqual(stuck(w), []);
  },
  'a latch only opens from its side, and forgetting it matters'() {
    // Down the hole, the only way out is the latch, which was to be opened from above.
    const w = world('a pit c:#end', [['a', 'pit', 'drop', { id: 'hole' }], ['a', 'pit', 'latch', { from: 'a', id: 'bar' }], ['a', 'c']]);
    assert.deepEqual(stuck(w), [['hole', '@bar']]);
    const fair = world('a pit c:#end', [['a', 'pit', 'drop', { id: 'hole' }], ['a', 'pit', 'latch', { from: 'pit', id: 'bar' }], ['a', 'c']]);
    assert.deepEqual(stuck(fair), []);
    assert.ok(!wins(world('a b:#end', [['a', 'b', 'latch', { from: 'b' }]])));
  },
  'one-way choices are searched, not guessed'() {
    // Two holes; only one leads on, and the other leads back. A greedy fall down the first would lose.
    const w = world('a l r:line c:#end', [['a', 'l', 'drop'], ['a', 'r', 'drop'], ['l', 'a', 'drop'], ['r', 'a', 'drop'], ['a', 'c', 'seal', { needs: 'line' }]]);
    assert.ok(wins(w));
    assert.deepEqual(stuck(w), []);
    const trap = world('a l r:#end', [['a', 'l', 'drop', { id: 'left' }], ['a', 'r', 'drop']]);
    assert.ok(wins(trap));
    assert.deepEqual(stuck(trap), [['left', 'nothing helps']]);
  },
  'a way back that asks for more than the way in'() {
    const w = world('a:line b c:#end', [['a', 'b', 'arch', { needs: '', back: 'line', id: 'ledge' }], ['a', 'c']]);
    assert.deepEqual(stuck(w), [['ledge', 'line']]);
  },
  'the smallest set leaves out what has another way'() {
    const w = world('a:line,wire b:#end', [['a', 'b', 'seal', { needs: 'line|wire' }]]);
    const every = w.things.filter((t) => t.term >= 0).map((t) => t.term);
    const least = fewest(every, (keep) => !!search(w, w.start, w.have, goalOf(w, '#end'), { leave: new Set(every.filter((t) => !keep.has(t))) }));
    assert.equal(least.size, 1);
  },
  'the walk finds its way to the end and counts its time'() {
    const w = world('a b:line c d:#end', [['a', 'b'], ['a', 'c', 'seal', { needs: 'line' }], ['c', 'd']]);
    const end = w.things.find((t) => t.gives === '#end');
    const r = walk(w, { style: 'typical', goal: goalOf(w, '#end'), end, wants: new Set() });
    assert.ok(r.finished);
    assert.deepEqual(r.order, ['r.a', 'r.b', 'r.c', 'r.d']);
    assert.equal(r.explored, 240);
    assert.equal(r.gains[0].doors.length, 1);
  },
};
for (const [name, f] of Object.entries(T)) {
  f();
  console.log('  ✓ ' + name);
}
