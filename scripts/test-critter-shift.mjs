// node --test scripts/test-critter-shift.mjs (Node 22.18+)
import assert from 'node:assert/strict';
import test from 'node:test';
import { goalFor, hasMove, isRun, move, moveLimit, newRun, reopenBoard, rescue, rescueCost } from '../src/prototypes/critter-shift/engine.ts';
import { farthest, openJournal, record, travel } from '../src/prototypes/critter-shift/journal.ts';
import { maxLevel, ranks, stageOf, zoneGlows, zones } from '../src/prototypes/critter-shift/scoring.ts';

const directions = ['left', 'down', 'right', 'up'];
const grid = (...values) => [...values, ...Array(16 - values.length).fill(0)];
const sum = board => board.reduce((s, n) => s + n, 0);
const marked = run => run.board.flatMap((n,i) => n && zoneGlows(run.zone,i) ? [i] : []);

function beforeSpawn(result) {
  const board = result.run.board.slice();
  board[result.spawn] = 0;
  return board;
}

function saved(run) {
  const restored = JSON.parse(JSON.stringify(run));
  assert.ok(isRun(restored));
  assert.deepEqual(restored, run);
  return restored;
}

test('each opening direction offers a merge and reports both source tiles for every pair', () => {
  const run = newRun(-1);
  assert.deepEqual(run, newRun(0xffffffff));
  assert.deepEqual(run.board.filter(Boolean), [2, 2, 2, 4]);
  const replay = saved(run);
  Object.freeze(run.board);
  Object.freeze(run.lights);
  Object.freeze(run);
  for (const dir of directions) {
    const result = move(run, dir);
    assert.deepEqual(result, move(replay, dir));
    assert.equal(result.merges.length, 1);
    assert.deepEqual(result.slides.map(s => s.from).sort((a, b) => a - b),
      run.board.flatMap((v, i) => v ? [i] : []));
    for (const merge of result.merges) {
      const sources = result.slides.filter(s => s.to === merge.at);
      assert.deepEqual(sources.map(s => run.board[s.from]), [merge.value / 2, merge.value / 2]);
    }
    assert.equal(result.run.board[result.spawn], run.next);
    assert.equal(result.run.score, result.gain);
    assert.ok(result.gain > 0);
    assert.equal(result.run.streak, 1);
  }
});

test('pairs resolve from the leading edge across gaps and never chain within a turn', () => {
  const run = { ...newRun(1), board: [
    2, 2, 2, 2,
    2, 2, 4, 0,
    2, 2, 2, 0,
    4, 0, 4, 4,
  ] };
  assert.deepEqual(beforeSpawn(move(run, 'left')), [
    4, 4, 0, 0,
    4, 4, 0, 0,
    4, 2, 0, 0,
    8, 4, 0, 0,
  ]);
  assert.deepEqual(beforeSpawn(move(run, 'right')), [
    0, 0, 4, 4,
    0, 0, 4, 4,
    0, 0, 2, 4,
    0, 0, 4, 8,
  ]);
});

test('an invalid slide is free, a repositioning slide costs a turn and resets the streak', () => {
  const run = { ...newRun(42, 1, 'challenge'), board: grid(4, 8), lights:[], streak: 3, turns: 3 };
  const original = saved(run);
  assert.equal(move(run, 'up'), null);
  assert.equal(move(run, 'left'), null);
  assert.deepEqual(run, original);
  const result = move(run, 'down');
  assert.equal(result.gain, 0);
  assert.deepEqual(result.rewards, []);
  assert.equal(result.run.moves, run.moves - 1);
  assert.equal(result.run.turns, run.turns + 1);
  assert.equal(result.run.streak, 0);
  const expired = move({ ...run, moves: 1 }, 'down').run;
  assert.equal(expired.phase, 'expired');
  assert.equal(move(saved(expired), 'up'), null);
});

test('the board can fill with a playable pair, but row boundaries never wrap', () => {
  const run = { ...newRun(9), board: [
    0, 2, 4, 2,
    4, 2, 4, 2,
    2, 4, 2, 4,
    4, 2, 4, 2,
  ] };
  const blocked = move({ ...run, next: 4 }, 'left').run;
  assert.equal(blocked.phase, 'stuck');
  assert.equal(move(saved(blocked), 'left'), null);
  const full = move({ ...run, next: 2 }, 'left').run;
  assert.equal(full.phase, 'play');
  assert.equal(full.board.includes(0), false);
  assert.ok(move(saved(full), 'up'));
});

test('every zone opens on a different small pattern with an immediate match in either mode', () => {
  assert.equal(zones.length, 6);
  const patterns = new Set();
  for (let zone = 1; zone <= zones.length; zone++) {
    const adventure = saved(newRun(71, zone));
    const challenge = saved(newRun(71, zone, 'challenge'));
    assert.equal(adventure.mode, 'adventure');
    assert.equal(adventure.moves, 0);
    assert.equal(challenge.moves, moveLimit(zone));
    patterns.add(adventure.board.join(','));
    const tiles = adventure.board.filter(Boolean);
    assert.ok(tiles.length >= 2 && tiles.length <= 4);
    assert.ok(tiles.every(n => n === 2 || n === 4));
    assert.deepEqual(adventure.lights, marked(adventure));
    assert.ok([2, 4].includes(adventure.next));
    assert.deepEqual(challenge, { ...adventure, mode: 'challenge', moves: moveLimit(zone) });
    for (const dir of directions) {
      const result = move(adventure,dir);
      assert.ok(result.merges.length);
      assert.deepEqual(result.rewards.map(({at,value}) => [at,value]),
        result.merges.map(({at,value}) => [at,value / 2]));
      assert.equal(result.gain,result.rewards.reduce((sum,r) => sum + r.stars,result.sparks));
    }
    const first = move(adventure, 'left');
    const other = move(challenge, 'left');
    assert.equal(first.run.moves, 0);
    assert.equal(other.run.moves, moveLimit(zone) - 1);
    assert.equal(first.run.seed, other.run.seed);
    assert.deepEqual(first.run.board, other.run.board);
    assert.equal(rescue(adventure), adventure);
  }
  assert.equal(patterns.size,zones.length);
});

test('reaching a goal on the last challenge move leaves that board open for free play', () => {
  for (let zone = 1; zone <= zones.length; zone++) {
    const run = { ...newRun(2, zone, 'challenge'), moves: 1 };
    const gain = move(run, 'left').gain;
    const exact = { ...run, score: goalFor(zone) - gain };
    const cleared = move(saved(exact), 'left').run;
    assert.equal(cleared.phase, 'play');
    assert.equal(cleared.moves, 0);
    assert.equal(cleared.score, goalFor(zone));
    const continued = move(saved(cleared), 'right').run;
    assert.equal(continued.zone, zone);
    assert.equal(continued.phase, 'play');
    assert.equal(continued.moves, 0);
    saved(continued);
    const missed = move({ ...exact, score: exact.score - 1 }, 'left').run;
    assert.equal(saved(missed).phase, 'expired');
    assert.equal(move(missed, 'right'), null);
    assert.equal(rescue(missed), missed);
  }
});

test('all zones use the same seeded 90/10 mix of 2 and 4 even late in free play', () => {
  const samples = 4096;
  const arrivals = [];
  for (let zone = 1; zone <= zones.length; zone++) {
    let run = newRun(95,zone);
    for (let turn = 0; turn < samples; turn++) {
      // Use a fixed board to exercise the same RNG stream regardless of
      // the route. The lone 2 and high rank used to force tier changes.
      run = { ...run, board:grid(2,0,8192,8192), lights:[], score:goalFor(zone) };
      const result = move(run,'left');
      assert.equal(result.run.board[result.spawn], run.next);
      assert.ok(run.next === 2 || run.next === 4);
      if (zone === 1) arrivals.push(run.next);
      else assert.equal(run.next, arrivals[turn]);
      run = result.run;
    }
  }
  const share = arrivals.filter(n => n === 4).length / samples;
  assert.ok(share > .085 && share < .115, 'unexpected share of 4s: ' + share);
});

test('free play supports ranks beyond 2048 while new tiles still start at 2 or 4', () => {
  const run = {
    ...newRun(20, 6), score: goalFor(6), board: grid(1024, 1024, 2048, 2048),
  };
  const result = move(saved(run), 'left');
  assert.deepEqual(beforeSpawn(result), grid(2048, 4096));
  assert.equal(result.run.phase, 'play');
  assert.ok([2, 4].includes(result.run.next));
  assert.equal(move(saved(result.run), 'down').run.phase, 'play');
});

test('invalid board, glow, mode and phase data cannot be resumed', () => {
  const run = newRun(5);
  // The journal must be able to read old queued values to migrate them.
  assert.ok(isRun({...run,next:128}));
  assert.equal(isRun(null), false);
  assert.equal(isRun({}), false);
  for (const changes of [
    { board: grid() }, { board: grid(3) }, { board: [2] }, { board: [2, ...Array(15)] },
    { next: 1 }, { next: 256 }, { phase: 'stuck' }, { phase: 'expired' }, { phase: 'unknown' },
    { moves: -1 }, { moves: 1 }, { turns: 1.5 }, { score: Infinity }, { seed: -1 }, { streak: 1 },
    { zone: 0 }, { zone: 2.5 }, { zone: 7 }, { mode: undefined }, { mode: 'easy' },
    { lights: undefined }, { lights: [1, 1] }, { lights: [16] }, { lights: [0] }, { lights: ['1'] },
    { mode: 'challenge', moves: 0 }, { mode: 'challenge', moves: moveLimit(1) + 1 },
  ]) assert.equal(isRun({ ...run, ...changes }), false, JSON.stringify(changes));
});

test('rescue and reopening recalculate positional badges when the tiles move', () => {
  for (let zone = 1; zone <= 5; zone++) {
    const run = { ...newRun(1,zone), board:[2,4,2,4, 4,2,4,2, 2,4,2,4, 4,2,4,2], phase:'stuck' };
    run.lights = marked(run);
    for (const after of [rescue(saved(run)),reopenBoard(saved(run))]) {
      assert.deepEqual(after.lights.slice().sort((a,b) => a-b),marked(after));
      assert.ok(isRun(after));
    }
  }
});

test('rescue charges the quoted stars and keeps eight tiles, arrival badges and moves left', () => {
  const full = saved({
    ...newRun(1,6), phase: 'stuck', board: Array.from({ length: 16 }, (_, i) => 2 ** (i + 1)),
    lights: [0, 9, 15], turns: 52, score: 90,
  });
  const restored = rescue(full);
  assert.deepEqual(restored, { ...full, score:full.score - rescueCost(full),
    board: restored.board, lights: restored.lights, phase: 'play' });
  assert.deepEqual(restored.board.filter(Boolean).sort((a,b) => a - b), full.board.slice(8));
  assert.deepEqual(restored.lights.map(i => restored.board[i]).sort((a,b) => a - b), [1024, 65536]);
  for (const dir of directions) assert.ok(move(saved(restored), dir));
  const challenge = saved({ ...full, mode: 'challenge', moves: 4 });
  const rescued = rescue(challenge);
  assert.equal(saved(rescued).phase, 'play');
  assert.equal(rescued.moves, challenge.moves);
  assert.equal(rescued.score, challenge.score - rescueCost(challenge));
  const cleared = saved({ ...challenge, moves: 0, score: goalFor(challenge.zone) });
  assert.equal(rescue(cleared).phase, 'play');
});

test('a goal earned on a blocked board still unlocks travel and permits rescue', () => {
  const journal = openJournal(5, () => null);
  journal.run = {
    ...journal.run, next: 2,
    board: [
      2, 2, 8, 4,
      8, 4, 2, 4,
      2, 8, 4, 2,
      4, 2, 8, 4,
    ],
  };
  journal.run.score = goalFor(1) - move(journal.run, 'left', journal.xp).gain;
  const event = record(journal, move(journal.run, 'left', journal.xp));
  assert.ok(event.unlocked);
  assert.equal(farthest(journal), 2);
  assert.equal(saved(journal.run).phase, 'stuck');
  const next = rescue(journal.run);
  assert.ok(hasMove(next.board));
  assert.equal(next.score, goalFor(1));
});

// Use only public actions, including rescuing a full board. A blocked swipe
// advances the rotation but does not count as a slide for pacing.
function cycle(journal, finished, observe) {
  let cursor = 0, rescues = 0;
  while (!finished(journal.run)) {
    assert.ok(cursor < 3000, 'rotation failed to make progress');
    if (journal.run.phase === 'stuck') {
      journal.run = rescue(journal.run);
      rescues++;
    }
    const run = journal.run;
    assert.ok(isRun(run));
    assert.equal(run.phase, 'play');
    const result = move(run, directions[cursor++ % 4], journal.xp);
    if (!result) continue;
    assert.equal(result.run.board[result.spawn], run.next);
    assert.equal(sum(result.run.board), sum(run.board) + run.next);
    assert.equal(result.run.score, run.score + result.gain);
    assert.equal(result.run.zone, run.zone);
    const event = record(journal, result);
    observe?.(event);
  }
  return rescues;
}

test('60 seeded journeys reach all six goals and can keep sliding without a menu', t => {
  const counts = zones.map(() => []);
  let rescues = 0, stuckAtGoal = 0;
  const firstEvolution = [], firstMax = [], lit = zones.map(() => []), upgrades = zones.map(() => []);
  for (let seed = 1; seed <= 60; seed++) {
    const journal = openJournal(seed, () => null);
    let turns = 0, evolved = false, max = false;
    for (let zone = 1; zone <= zones.length; zone++) {
      assert.equal(farthest(journal), zone);
      travel(journal, zone, seed);
      assert.equal(journal.run.zone, zone);
      let glowing = 0, occupied = 0, changes = 0;
      rescues += cycle(journal, run => run.score >= goalFor(zone), event => {
        turns++;
        glowing += journal.run.lights.length;
        changes += event.evolved.length;
        occupied += journal.run.board.filter(Boolean).length;
        if (!evolved && event.evolved.length) {
          firstEvolution.push(turns);
          evolved = true;
        }
        if (!max && event.evolved.some(n => stageOf(journal.xp,n) === maxLevel)) {
          firstMax.push(turns);
          max = true;
        }
      });
      lit[zone - 1].push(glowing/occupied);
      upgrades[zone - 1].push(changes);
      assert.ok(changes >= 6, 'upgrades should keep coming through the final zone');
      if (zone < 6) assert.equal(max,false,'common critters still have upgrades to earn');
      const { run } = journal;
      counts[zone - 1].push(run.turns);
      assert.equal(journal.cleared, zone);
      // A naturally full board can coincide with a goal. It must still
      // unlock the next stop and permit the same rescue as any other turn.
      if (run.phase === 'stuck') {
        assert.equal(hasMove(run.board), false);
        stuckAtGoal++;
      }
      const continued = rescue(run);
      assert.equal(continued.phase, 'play');
      assert.equal(continued.score, run.score-rescueCost(run));
      assert.ok(continued.score >= goalFor(zone));
      assert.ok(directions.some(dir => move(continued, dir, journal.xp)));
    }
    // Continuing at Aurora Peak should make the highest entry collectible.
    cycle(journal, run => Math.max(...run.board) >= 2048);
    for (const rank of ranks) assert.ok(journal.sightings[rank], 'missing ' + rank);
  }
  function median(samples) {
    assert.equal(samples.length,60);
    samples.sort((a,b) => a - b);
    return (samples[29] + samples[30]) / 2;
  }
  // Challenge uses the same boards and scoring up to its deadline. A
  // cycling player should see both wins and misses at every stop.
  const inTime = counts.map((samples,i) => samples.filter(n => n <= moveLimit(i+1)).length);
  t.diagnostic('Runs inside Challenge deadlines (out of 60): ' + inTime.join(', '));
  assert.ok(inTime.every(n => n >= 20 && n <= 54));
  const medians = counts.map(median);
  const coverage = lit.map(median);
  t.diagnostic('Median successful slides by zone: ' + medians.join(', ') + '. Rescues before goals: ' + rescues +
    '. Full boards at a goal: ' + stuckAtGoal + '.');
  t.diagnostic('Median slides until first evolution: ' + median(firstEvolution) + ', max: ' + median(firstMax) +
    '. Lit cells by zone: ' + coverage.map(n => (100*n).toFixed(1) + '%').join(', '));
  assert.ok(medians[0] >= 180 && medians[0] <= 220);
  assert.ok(medians[5] >= 400 && medians[5] <= 520);
  assert.ok(median(firstEvolution) >= 35 && median(firstEvolution) <= 55);
  assert.ok(median(firstMax) >= 1600 && median(firstMax) <= 2000);
  t.diagnostic('Median evolutions by zone: ' + upgrades.map(median).join(', '));
  assert.ok(coverage.every(value => value < .6));
  assert.ok(medians.every((n, i) => !i || n > medians[i - 1]));
});
test('Make room costs 2% of the goal rounded up and preserves cleared goals', () => {
  const board = Array.from({ length:16 }, (_, i) => 2 ** (i + 1));
  for (const mode of ['adventure','challenge']) {
    for (let zone = 1; zone <= zones.length; zone++) {
      const goal = goalFor(zone);
      const price = Math.ceil(goal * .02);
      for (const [score, cost] of [[0,0],[price-1,price-1],[goal-1,price],
          [goal,0],[goal+price-1,price-1],[goal+price+1,price]]) {
        const run=saved({...newRun(1, zone, mode),board,phase:'stuck',score});
        assert.equal(rescueCost(run),cost);
        const after=saved(rescue(run));
        assert.equal(after.score,score-cost);
        assert.equal(after.phase,'play');
        assert.equal(rescueCost(after),0);
        assert.equal(rescue(after),after);
        assert.equal(run.score,score);
      }
    }
  }
});
