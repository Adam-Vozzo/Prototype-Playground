import assert from 'node:assert/strict';
import test from 'node:test';
import { goalFor, isRun, move, moveLimit, newRun } from '../src/prototypes/critter-shift/engine.ts';
import {
  farthest, needsZoneRetry, openJournal, record, savedBoard, stageOf, travel, resumeZone,
} from '../src/prototypes/critter-shift/journal.ts';

const open = data => openJournal(11, () => JSON.stringify(data));
const step = (j, direction = 'left') => record(j,move(j.run,direction,j.xp));

test('first run and blocked or corrupt storage start on the dock without permanent gains', () => {
  for (const read of [() => null, () => '{', () => {throw new Error('private')}]) {
    const j = openJournal(5, read);
    assert.equal(j.run.zone,1);
    assert.equal(j.run.mode,'adventure');
    assert.equal(j.playing,false);
    assert.deepEqual(j.xp,{});
    assert.deepEqual(Object.keys(j.sightings),['2','4']);
    assert.equal(farthest(j),1);
  }
});

test('scores, discoveries, settings and XP are sanitized independently of a bad board', () => {
  const j=open({version:3, run: {board:[1]}, xp:{2:1,4:2.5,32:-1,4000:71}, best:92,
    sightings:{2:8,4:-5,32:4,56:3}, stars:{2:true,128:true}, music:true, motion:false, effects:false});
  assert.deepEqual(j.xp,{2:1});
  assert.deepEqual(j.sightings,{2:8,4:1,32:4});
  assert.equal('stars' in j,false);
  assert.deepEqual([j.best,j.music,j.motion,j.effects],[92,true,false,false]);
});

test('both the ingredients and result train once per pair, and the spawn never trains', () => {
  const j=open();
  j.run.board = [2,2,2,2,4,4,0,0,...Array(8).fill(0)];
  step(j);
  assert.deepEqual(j.xp,{2:2,4:3,8:1});
  assert.deepEqual(open(j).xp,j.xp);
});

test('multi-evolutions survive a reload without a rollback snapshot', () => {
  const j=open();
  j.run.board = [2,2,4,4,8,8,...Array(10).fill(0)];
  j.xp={2:21,4:85,8:21,16:12};
  const {evolved}=step(j);
  assert.deepEqual(evolved.sort((a,b)=>a-b),[2,4,8,16]);
  const copy=open(j);
  assert.equal('previous' in copy,false);
  assert.equal('previousXp' in copy,false);
  assert.deepEqual(copy.xp,j.xp);
  assert.deepEqual(copy.run,j.run);
  assert.equal(stageOf(copy.xp,4),3);
});

test('one species gets only one training credit for a pair beyond the last form', () => {
  const j=open();
  j.run.board=[2048,2048,...Array(14).fill(0)];
  j.run.lights=[];
  assert.deepEqual(step(j).discoveries,[2048]);
  assert.deepEqual(j.xp,{2048:1});
  assert.equal(open(j).sightings[2048],1);
  assert.equal(j.best,1024);
});

test('the winning swipe names a destination even on a replay, but free play never sends you away', () => {
  const j=open();
  j.run.score=goalFor(1)-1;
  const first = step(j);
  assert.equal(first.unlocked,true);
  assert.equal(first.destination,2);
  assert.equal(farthest(j),2);
  assert.equal(j.run.phase,'play');
  assert.equal(j.run.zone,1);
  assert.equal(farthest(open(j)),2);
  travel(j,1,11,'adventure',true);
  j.run.score=goalFor(1)-1;
  const replay = step(j);
  assert.equal(replay.unlocked,false);
  assert.equal(replay.destination,2);
  assert.equal(step(j,'down').destination,undefined);
});

test('the next board is saved in the same mode, even on the last Challenge move', () => {
  for (const mode of ['adventure','challenge']) {
    let j = open();
    travel(j,1,8,mode);
    for (let zone=1; zone<=6; zone++) {
      assert.equal(j.run.zone,zone);
      assert.equal(j.run.mode,mode);
      assert.equal(j.run.score,0);
      j.run.score=goalFor(zone)-1;
      if (mode==='challenge') j.run.moves=1;
      const { destination }=step(j);
      assert.equal(destination,zone<6 ? zone+1 : undefined);
      const finished = j.run;
      assert.equal(finished.phase,'play');
      if (destination) travel(j,destination,21);
      j = open(j);
      assert.deepEqual(savedBoard(j,zone,mode),finished);
      assert.equal(j.previous,undefined);
    }
    assert.ok(move(j.run,'down',j.xp));
    assert.equal(j.cleared,6);
  }
});

test('travel saves independent boards per mode and zone, preserving preview, lights and XP', () => {
  const j=open();
  j.cleared=2;
  step(j);
  const one=structuredClone(j.run);
  travel(j,2,88);step(j,'down');
  const two=structuredClone(j.run);
  travel(j,2,89,'challenge');step(j);
  const challenge=structuredClone(j.run);
  const copy=open(j);
  assert.deepEqual(copy,j);
  travel(copy,1,25,'adventure');
  assert.deepEqual(copy.run,one);
  assert.equal(resumeZone(copy,'challenge'),2);
  assert.deepEqual(savedBoard(copy,2),two);
  assert.deepEqual(savedBoard(copy,2,'challenge'),challenge);
  travel(copy,2,22);
  assert.deepEqual(copy.run,two);
  travel(copy,2,1,'adventure',true);
  assert.deepEqual(copy.run,newRun(1,2));
  assert.deepEqual(copy.xp,j.xp);
  assert.equal(copy.cleared,2);
});

test('locked, fractional and out-of-bounds stops cannot overwrite a run', () => {
  const j=open();
  const before=structuredClone(j);
  for (const stop of [0,NaN,1.5,2,7,99]) travel(j,stop,34);
  assert.deepEqual(j,before);
});

test('a first visit to every zone allows a match in every direction, in either mode', () => {
  for (const mode of ['adventure','challenge']) {
    const j = open();
    j.cleared = 5;
    for (let zone = 1; zone <= 6; zone++) {
      travel(j,zone,77,mode);
      assert.equal(j.run.zone,zone);
      assert.equal(j.run.phase,'play');
      assert.equal(j.run.turns,0);
      for (const dir of ['left','up','right','down']) assert.ok(move(j.run,dir).merges.length);
    }
  }
});

const blocked = mode => ({
  ...newRun(23,2,mode), score:320, turns:93, phase:'stuck', lights:[0,2,3,12,15],
  board:[4,8,4,16, 8,16,32,4, 4,32,8,16, 64,16,4,8],
});

test('automatic travel to a full blocked save makes a pair without charging or changing its tiles', () => {
  for (const mode of ['adventure','challenge']) {
    const j = open();
    j.cleared = 1;
    travel(j,1,15,mode);
    j.run.score = goalFor(1) - 1;
    const {destination} = step(j);
    assert.equal(destination,2);
    const target = blocked(mode);
    const before = structuredClone(target);
    j.parked[mode + '-2'] = target;
    const xp = structuredClone(j.xp);
    travel(j,destination,99);
    assert.deepEqual(target,before);
    assert.deepEqual(j.xp,xp);
    assert.ok(isRun(j.run));
    assert.deepEqual(j.run,{...before,phase:'play',board:[4,4,8,...before.board.slice(3)],lights:[0,3,12,15]});
    assert.ok(move(j.run,'left').merges.length);
    assert.deepEqual(open(j).run,j.run);
    const playable = j.run;
    travel(j,1,37);
    travel(j,2,38);
    assert.deepEqual(j.run,playable);
  }
});

test('travel can reopen free play on a full board even with sixteen distinct ranks', () => {
  const j = open();
  j.cleared = 2;
  const board = Array.from({length:16},(_,i) => 2 ** (i+1));
  const target = {...blocked('challenge'),board,moves:0,score:goalFor(2)+40};
  travel(j,1,15,'challenge');
  j.parked['challenge-2'] = target;
  travel(j,2,25);
  assert.ok(isRun(j.run));
  assert.deepEqual(j.run,{...target,board:[0,...board.slice(1)],lights:[3,12,15],phase:'play'});
  assert.ok(move(j.run,'left'));
});

test('same-zone Continue, reloading and switching modes keep a saved loss for the player to resolve', () => {
  for (const target of [blocked('challenge'),{...newRun(23,2,'challenge'),phase:'expired',moves:0,score:473,turns:260}]) {
    const stored = open();
    stored.cleared = 1;
    travel(stored,2,25,'challenge');
    stored.run = target;
    const j = open(stored);
    assert.equal(needsZoneRetry(j,2),false);
    travel(j,2,26);
    assert.deepEqual(j.run,target);
    travel(j,1,27,'adventure');
    assert.equal(needsZoneRetry(j,2,'challenge'),false);
    travel(j,resumeZone(j,'challenge'),28,'challenge');
    assert.deepEqual(j.run,target);
  }
});

test('travelling to another zone with a spent Challenge starts a playable retry and keeps the record', () => {
  const j = open({version:4,playing:true,cleared:1,xp:{4:27},run:newRun(11,1,'challenge'),
    parked:{'challenge-2':{...newRun(12,2,'challenge'),phase:'expired',moves:0,turns:260,score:825}}});
  assert.equal(needsZoneRetry(j,2),true);
  assert.equal(needsZoneRetry(j,2,'adventure'),false);
  travel(j,2,13);
  assert.deepEqual(j.run,newRun(13,2,'challenge'));
  assert.equal(j.best,825);
  assert.deepEqual(j.xp,{4:27});
  assert.equal(needsZoneRetry(j,2),false);
});

test('a previous draft migrates to a playable route, retaining stars and the old record', () => {
  const old={...newRun(123),shift:2,points:115,quota:100,score:150,turns:16,phase:'draft',offers:['a','b','c']};
  const j=open({run:old,best:320,sightings:{2:6,4:8},stars:{4:true}});
  assert.equal(j.legacyBest,320);
  assert.equal(j.run.score,goalFor(2));
  assert.equal(j.run.phase,'play');
  assert.deepEqual(j.run.board,old.board);
  assert.equal(j.run.next,old.next);
  assert.equal(farthest(j),3);
  assert.ok(j.learned && j.playing);
  assert.ok(!('offers' in j.run));
  assert.deepEqual(open(j),j);
});

test('a legacy timed run keeps move fraction and unlocked zones, and endless maps to the peak', () => {
  const old={...newRun(942),shift:4,points:240,quota:480,score:625,turns:50,moves:9};
  delete old.mode;
  const j=open({run:old});
  assert.equal(j.run.mode,'challenge');
  assert.equal(j.run.moves,Math.ceil(moveLimit(4)/2));
  assert.equal(j.run.score,Math.floor(goalFor(4)/2));
  assert.equal(farthest(j),4);
  const final=open({run:{...old,shift:7,endless:true,moves:0}});
  assert.equal(final.run.zone,6);
  assert.equal(final.cleared,6);
  assert.equal(final.run.phase,'play');
});

test('v2 migrates active and parked boards proportionally and preserves earned stages', () => {
  const old = {
    version: 2, playing: true, learned: true, cleared: 3, best: 640,
    xp: {2:3, 4:6, 8:14, 16:16, 32:200, 64:4, 128:12, 256:6},
    sightings: {2:5,4:6,8:14,16:16,32:200,64:4,128:12,256:6},
    stars: {4:true}, music:true, effects:false, motion:false,
    run: {...newRun(34,3,'challenge'), score:110, turns:50, moves:27, streak:1},
    previous: {...newRun(35,3,'challenge'), score:109, turns:49, moves:28}, previousXp: {2:3},
    parked: {
      'challenge-2': {...newRun(18,2,'challenge'), score:193, turns:68, moves:0},
      'adventure-1': {...newRun(321), score:30},
      'challenge-4': {...newRun(812,4,'challenge'), phase:'expired', moves:0, score:274},
    },
  };
  const j = open(old);
  assert.equal(j.version,4);
  assert.equal(j.cleared,3);
  assert.equal(j.run.score,goalFor(3)/2);
  assert.equal(j.run.moves,Math.ceil(moveLimit(3)*27/77));
  for (const key of ['board','lights','seed','next','turns','streak']) assert.deepEqual(j.run[key],old.run[key]);
  assert.deepEqual(j.xp,{2:11,4:32,8:91,16:130,32:200,64:16,128:80,256:44});
  assert.equal('stars' in j,false);
  assert.deepEqual(j.sightings,old.sightings);
  assert.deepEqual([j.music,j.effects,j.motion],[true,false,false]);
  assert.equal(j.previous,undefined);
  assert.equal(j.previousXp,undefined);
  assert.equal(j.parked['challenge-2'].score,goalFor(2)+18);
  assert.equal(j.parked['challenge-2'].phase,'play');
  assert.equal(j.parked['adventure-1'].score,Math.floor(goalFor(1)*.3));
  assert.equal(j.parked['challenge-4'].phase,'expired');
  assert.equal(j.best,j.parked['challenge-4'].score);
  assert.deepEqual(open(j),j);
  travel(j,2,0,'challenge');
  assert.equal(j.run.moves,0);
  assert.ok(move(j.run,'left',j.xp));
});

test('converting old XP never loses a level or a training credit', () => {
  for (const [value, second, third] of [[2,6,22],[4,6,22],[8,6,22],[16,5,16],[32,5,16],
    [64,4,12],[128,4,12],[256,2,6],[512,2,6],[1024,2,6],[2048,2,6]]) {
    for (let n = 0; n <= third + 2; n++) {
      const j = open({version:2,xp:{[value]:n}});
      assert.ok(stageOf(j.xp,value) >= (n < second ? 1 : n < third ? 2 : 3));
      assert.ok((j.xp[value] || 0) >= n);
    }
  }
});
test('title remembers the most recent zone for each mode, not just the highest', () => {
  const j=open();
  assert.equal(resumeZone(j,'adventure'),undefined);
  assert.equal(resumeZone(j,'challenge'),undefined);
  travel(j,1,7,'challenge');
  assert.equal(resumeZone(j,'adventure'),undefined);
  j.cleared=5;
  travel(j,6,8,'adventure');
  step(j);
  travel(j,2,9,'adventure');
  const adventure = j.run;
  travel(j,3,10,'challenge');
  assert.equal(resumeZone(open(j),'adventure'),2);
  travel(j,2,20,'adventure');
  assert.deepEqual(j.run,adventure);
  assert.equal(resumeZone(open(j),'challenge'),3);
});

test('v3 keeps board, earned XP and fractional goals, retiring oversized previews and recolors', () => {
  const previous = {
    version:3, playing:true, cleared:4, xp:{2:85,4:150,8:72}, stars:{2:true},
    run:{...newRun(111,5), score:1400, turns:15, next:16, lights:[]},
    parked:{'challenge-2':{...newRun(7,2,'challenge'),score:930,moves:0,next:8}},
  };
  const j = open(previous);
  assert.equal(j.version,4);
  assert.deepEqual(j.xp,previous.xp);
  assert.deepEqual(j.run.board,previous.run.board);
  assert.equal(j.run.score,goalFor(5)/2);
  assert.deepEqual(j.run.lights,[5,6,9,10]);
  assert.equal(j.run.next,2);
  assert.equal(j.parked['challenge-2'].score,goalFor(2)+30);
  assert.equal(j.parked['challenge-2'].next,2);
  assert.equal('stars' in j,false);
  assert.deepEqual(open(j),j);
});
