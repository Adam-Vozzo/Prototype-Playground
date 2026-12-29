import assert from 'node:assert/strict';
import test from 'node:test';
import { move, newRun } from '../src/prototypes/critter-shift/engine.ts';
import {
  maxLevel, milestones, pairStars, ranks, stageOf, train, trainingProgress, zoneGlows, zones,
} from '../src/prototypes/critter-shift/scoring.ts';

function boardWith(values, zone, lights) {
  const board = Object.assign(Array(16).fill(0), values);
  const marked = board.flatMap((v,i) => v && zoneGlows(zone,i) ? [i] : []);
  return {...newRun(123,zone),board,lights:lights ?? marked};
}

test('all 11 species have 12 levels and show only the XP earned since their last evolution', () => {
  assert.deepEqual(ranks, [2,4,8,16,32,64,128,256,512,1024,2048]);
  assert.equal(maxLevel, 12);
  for (const value of ranks) {
    const thresholds = milestones(value);
    assert.equal(thresholds.length, maxLevel - 1);
    let start = 0;
    for (const [i,end] of thresholds.entries()) {
      assert.ok(Number.isInteger(end) && end > start);
      const target = end - start;
      for (let total = start; total < end; total++) {
        const growth = total ? {[value]:total} : {};
        const xp = total - start;
        assert.equal(stageOf(growth,value), i + 1);
        assert.deepEqual(trainingProgress(growth,value), {level:i+1,xp,target,total,fraction:xp/target});
      }
      start = end;
    }
    for (const total of [start,start + 500]) {
      const info = trainingProgress({[value]:total},value);
      assert.equal(info.level, maxLevel);
      assert.equal(info.total, total);
      assert.equal(info.target, 0);
      assert.equal(info.fraction, 1);
    }
  }
});

test('free play keeps training the final species only once per pair beyond 2048', () => {
  const xp = {2048:11};
  const result = move(boardWith({4:8192,7:8192},1),'left',xp);
  assert.deepEqual(result.merges, [{value:16384,at:4}]);
  const {growth,evolved} = train(xp,result.merges);
  assert.deepEqual(evolved, [{value:2048,at:4}]);
  assert.deepEqual(growth, {2048:12});
  assert.equal(trainingProgress(growth,8192).level, 12);
  assert.equal(pairStars(8192,12), 181_398_528);
  assert.deepEqual(result.rewards, [{at:4,value:2048,stars:181_398_528}]);
});

test('each fixed zone awards its own amount once per matched badge, independent of level', () => {
  const rules = [
    [1,[1,2],1],
    [2,[0,3,12,15],10],
    [3,[1,5,9,13],50],
    [4,[1,2,4,7,8,11,13,14],500],
    [5,[5,6,9,10],5_000],
  ];
  const cells = Array.from({length:16},(_,i) => i);
  for (const [zone,spots,bonus] of rules) {
    assert.deepEqual(cells.filter(i => zoneGlows(zone,i)), spots);
    assert.equal(zones[zone-1].stars, bonus);
    const start = boardWith(Array(16).fill(2),zone);
    const original = structuredClone(start);
    for (const [xp,payout] of [[0,1],[800,177_147]]) {
      const result = move(start,'left',{2:xp});
      assert.equal(result.sparks, spots.length * bonus);
      assert.equal(result.gain, 8 * payout + result.sparks);
      assert.deepEqual(result.run.lights, spots.filter(i => result.run.board[i]));
      assert.deepEqual(start, original);
    }
  }
});

test('a fixed badge stays on its square when a critter moves, and pays only on the following match', () => {
  const start = boardWith({0:8,3:8,4:4},2);
  assert.deepEqual(start.lights, [0,3]);
  // One 8 moves out of a corner while the other lands in a new corner.
  const slide = move(start,'down');
  assert.equal(slide.gain, 0);
  assert.deepEqual(slide.rewards, []);
  assert.deepEqual(slide.run.lights, [0,3,12,15].filter(i => slide.run.board[i]));
  assert.equal(slide.run.board[15], 8);
  assert.equal(slide.run.board[8], 8);
  assert.ok(!slide.run.lights.includes(8));

  const pair = move(boardWith({1:8,2:8,5:16,12:32},2),'left');
  assert.equal(pair.run.board[0], 16);
  assert.ok(pair.run.lights.includes(0));
  assert.equal(pair.sparks, 0);
  assert.equal(pair.gain, 4);
  const follow = move(pair.run,'up');
  assert.equal(follow.sparks, 10);
  assert.equal(follow.gain, 18);
  assert.equal(follow.run.score, 22);
});

test('Aurora badges follow their owners until a match, then unused ones expire', () => {
  const state = boardWith({2:4,6:8},6,[2]);
  const loose = move(state,'left');
  assert.equal(loose.gain, 0);
  assert.deepEqual(loose.run.lights, [0,loose.spawn]);

  const run = boardWith({1:4,3:4,6:8},6,[1,3,6]);
  const pair = move(run,'left');
  assert.equal(pair.sparks, 100_000);
  assert.equal(pair.gain, 100_002);
  assert.deepEqual(pair.rewards, [{at:0,value:4,stars:2}]);
  assert.deepEqual(pair.run.lights, [pair.spawn]);
  assert.equal(pair.run.board[4], 8);
  assert.deepEqual(run.lights, [1,3,6]);
});
