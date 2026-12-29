import assert from 'node:assert/strict';
import test from 'node:test';
import { isRun, move, newRun } from '../src/prototypes/critter-shift/engine.ts';
import { milestones, pairStars, ranks, train } from '../src/prototypes/critter-shift/scoring.ts';

// Keep the source pairs off the Dock's badge squares. Their position, the
// swipe direction and the streak should have no effect on the payout.
const lanes = [
  ['left',  4, 7],
  ['right', 7, 4],
  ['up',    0, 12],
  ['down', 12, 0],
];

for (const value of ranks) {
  test('matching ' + value + 's triples the reward at each of 11 evolutions in all four directions', () => {
    let stars = value / 2;
    // Start one XP short to include the evolution on this very swipe.
    for (const [index, threshold] of [1, ...milestones(value)].entries()) {
      assert.equal(pairStars(value,index + 1), stars);
      const xp = Object.freeze({[value]:threshold - 1});
      for (const [direction,at,partner] of lanes) {
        const run = newRun(19);
        run.board.fill(0);
        run.board[at] = run.board[partner] = value;
        run.lights = [];
        run.streak = run.turns = at;
        run.score = 37;
        const result = move(run,direction,xp);
        assert.deepEqual(result.merges, [{at,value:value * 2}]);
        assert.deepEqual(result.rewards, [{at,value,stars}]);
        assert.equal(result.run.board[at], value * 2);
        assert.equal(result.sparks, 0);
        assert.equal(result.gain, stars);
        assert.equal(result.run.score, 37 + stars);
        assert.ok(isRun(result.run));
        const {growth,evolved} = train(xp,result.merges);
        assert.equal(growth[value], threshold);
        assert.deepEqual(evolved, index ? [{at,value}] : []);
      }
      stars *= 3;
    }
  });
}

test('several pairs use the levels earned across the entire slide, in either order', () => {
  const xp = Object.freeze({2:21,4:30,8:22});
  const run = {...newRun(4), board:Array(16).fill(0), lights:[]};
  run.board.splice(4,4,2,2,4,4);
  for (const direction of ['left','right']) {
    const {merges,rewards,gain} = move(run,direction,xp);
    // Creating a 4 and matching two 4s each train Gillip. The higher
    // level of the resulting 8 never adds anything to the 4s' payout.
    const {growth,evolved} = train(xp,merges);
    assert.deepEqual(growth, {2:22,4:32,8:23});
    assert.deepEqual(evolved.map(e => e.value).sort(), [2,4]);
    assert.deepEqual(rewards.map(r => r.stars), direction === 'left' ? [3,6] : [6,3]);
    assert.equal(gain, 9);
  }
});

test('eight maximum pairs can pay over a billion stars on one saved swipe', () => {
  const run = {...newRun(31,2),board:Array(16).fill(2048),score:1_000_000_000};
  const xp = {2048:4};
  const {run:after,merges,rewards,gain,sparks} = move(run,'left',xp);
  assert.equal(merges.length, 8);
  assert.deepEqual(train(xp,merges).growth, {2048:12});
  assert.equal(rewards.length, 8);
  assert.ok(rewards.every(r => r.value === 2048 && r.stars === 181_398_528));
  assert.equal(sparks, 40);
  assert.equal(gain, 1_451_188_264);
  assert.equal(after.score, 2_451_188_264);
  assert.ok(isRun(JSON.parse(JSON.stringify(after))));
});
