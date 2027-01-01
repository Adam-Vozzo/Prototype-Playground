// CPU-only tests. Node 24 natively strips TS types from the simulation.
import test from 'node:test';
import { strict as assert } from 'node:assert';
import {
  callGuardian, canEnterWinter, canReroll, createGame, enterWinter, evolve, fruit, guardians, nextFeast, reroll, spawn, tick, tuning, WINTER_DAWN,
} from '../src/prototypes/moltwood/game.ts';
import { allParts, blankBuild, dawnTraits, familyRank, pairs, partner, power, traits } from '../src/prototypes/moltwood/traits.ts';
import { HEIGHT, HOME, WIDTH, sq, wet, habitat } from '../src/prototypes/moltwood/world.ts';
import { archiveLabel, readArchive, remember, watchLabel } from '../src/prototypes/moltwood/history.ts';
import { readJournal, saveJournal } from '../src/prototypes/moltwood/journal.ts';
import { weather } from '../src/prototypes/moltwood/migration.ts';
import { crownLean, fall, FALL_TIME, fruitPose, ripen, shake } from '../src/prototypes/moltwood/windfall.ts';
import { Breath, distress, kitVoice, windup } from '../src/prototypes/moltwood/voices.ts';
import { BattleBalance, clusterGain, layer, interval, WarningQueue } from '../src/prototypes/moltwood/mix.ts';
import { callHome, ROOT_TRAVEL, offered, REST_TIME, inWake, takeFlight, visit, weirBird } from '../src/prototypes/moltwood/wild.ts';
import { launch } from '../src/prototypes/moltwood/shell.ts';
import { BILL_RADIUS, fishingGrounds, fish, THRUST } from '../src/prototypes/moltwood/heron.ts';
import { fishingLane, GOLD_RADIUS, SAW_GOLD, SAW_RADIUS } from '../src/prototypes/moltwood/sawfish.ts';
import { advanceTide, nextBed, takePearl, TIDE_PERIOD } from '../src/prototypes/moltwood/tide.ts';
import { crossingAt, RIPPLE_TIME } from '../src/prototypes/moltwood/crossing.ts';
import { followComet, launchComet, newComet, nextRing, routePoint, school } from '../src/prototypes/moltwood/comet.ts';
import { addKits, CROSSING, KIT_RING, lampRise, nextKit, shelter, spark, tend, TEND_TIME, wickPoint } from '../src/prototypes/moltwood/lantern.ts';
import { memory, sceneFor, trailName } from '../src/prototypes/moltwood/journey.ts';
import { advanceEcho, dominant, echoTrail, echoVisible } from '../src/prototypes/moltwood/afterimage.ts';

const dt = 1/60;
const still = { x: 0, y: 0, pounce: false };
const east = { ...still, x: 1 };
function step(game, frames, action = still) {
  for (let i = 0; i < frames; i++) tick(game, action, dt);
}
function empty(seed = 55) {
  const game = createGame(seed);
  game.beasts.length = game.fruits.length = 0;
  game.call = game.forage = 1e6;
  return game;
}
function take(g, part) {
  g.phase = 'molt';
  g.options = [part];
  g.hero.xp = nextFeast(g.hero);
  evolve(g, part);
}
function freshSummary(seed) {
  const g = createGame(seed);
  const grass = g.land.terrain.slice(21000,21036);
  const actors = g.beasts.slice(-18).map(b=>[b.x,b.y,b.kind]);
  return { grass, actors, hero:g.hero, food:g.fruits.slice(0,3), props:g.land.props.slice(120,129) };
}
test('same seed is reproducible, different seeds yield distinct maps', () => {
  assert.deepEqual(freshSummary(9), freshSummary(9));
  assert.notDeepEqual(freshSummary(9), freshSummary(8));
});
test('the opening trail offers a fair choice, freezes, and resumes intact', () => {
  const g = createGame(55);
  step(g, 100, east);
  assert.equal(g.phase, 'molt');
  assert.equal(new Set(g.options).size, 3);
  assert.equal(g.hero.hp, 6);
  assert(g.time < 1.5);
  const elapsed = g.time;
  step(g, 60, east);
  assert.equal(g.time, elapsed);
  for (let i=0; i<3; i++) reroll(g);
  assert.equal(g.rerolls, 0);
  const pick = g.options[1];
  evolve(g, pick);
  assert.equal(g.phase, 'roam'); assert.equal(g.hero.parts[pick], 1);
  evolve(g, pick);
  assert.equal(g.hero.parts[pick], 1);
  step(g, 3, east); assert(g.time > elapsed);
});
test('each pinned part appears exactly once in a three-part opening draw and supplies an attack option', () => {
  for (const key of allParts) {
    const g = createGame(51, key);
    step(g, 82, east);
    assert.equal(g.phase,'molt');
    assert.equal(g.options[0], key);
    assert.equal(new Set(g.options).size, 3);
    assert(g.options.some(p => ['horn','tongue','tail'].includes(p)));
    assert.equal(g.pinned, null);
  }
});
test('pounce starts immediately, never double-hits, and buffers the next press', () => {
  const g = empty();
  const b = spawn(g, {x: HOME.x + 27,y:HOME.y}, 'fox');
  step(g,1,{ ...east, pounce:true });
  assert(g.hero.leap > 0 && g.hero.x > HOME.x + 4);
  step(g, 9, east);
  assert.equal(b.hp, 2);
  step(g, 33);
  assert.equal(g.hero.serial, 1);
  step(g, 1, { ...east, pounce:true });
  step(g, 10);
  assert.equal(g.hero.serial, 2);
  assert.equal(g.hero.hp, g.hero.max);
});
test('a locked forecast does not turn with the victim, a counter cancels it', () => {
  const g = empty();
  const b = spawn(g, {x: HOME.x + 47, y:HOME.y}, 'fox');
  b.wait = 0;
  step(g, 9);
  assert.equal(b.mode, 'warn');
  const position = { ...b.target };
  step(g, 8, { ...still, y:1 });
  assert.deepEqual(b.target, position);
  g.hero.y = HOME.y;
  step(g, 8, { ...east, pounce:true });
  assert.equal(g.score.parries,1);
  assert.equal(g.hero.recharge,0);
  assert.equal(g.hero.hp,6);
  assert(b.hp <= 0);
});
test('a reflected spore clears a whole boss volley without invalidating the iterator', () => {
  const g = empty();
  callGuardian(g);
  const b = g.boss;
  b.hp = 1;
  const shot = {id:3,x:b.x, y:b.y, vx:1, vy:0, life:1, good:true, hue:'#fff',damage:8};
  g.shots.push({...shot}, {...shot}, {...shot});
  step(g,1);
  assert.equal(g.day, 1); assert.equal(g.boss,null); assert.equal(g.shots.length,0);
  assert.equal(g.score.victories,1);
  assert(g.fruits.some(f=>f.kind==='moon'));
});
test('each guardian can be outlasted without attacking', () => {
  const g = empty();
  for (const name of guardians) {
    g.freeze = 0;
    g.timer = .001;
    step(g,1);
    assert.equal(g.boss?.kind, name);
    g.timer = .001;
    step(g,1);
  }
  assert.equal(g.phase,'won');
  assert.equal(g.score.avoided,3);
  assert.equal(g.score.victories,0);
});
test('second and third dawn offer different rescues and a homecoming protects against spores', () => {
  const g=empty();
  const seasons = [];
  const nests = [];
  for(let day=0;day<2;day++) {
    g.freeze=0;
    callGuardian(g);
    assert.equal(g.flight,null);
    g.timer=.001; step(g,1);
    const f=g.flight;
    assert(f && !f.joined);
    const sky=weather(g);
    seasons.push(sky);
    nests.push(f.home.region);
    Object.assign(g.hero,{x:f.bird.x,y:f.bird.y});
    g.freeze=0;step(g,2);
    assert(f.joined);
    Object.assign(g.hero,{x:f.home.x,y:f.home.y});
    step(g,1);
    assert.equal(g.flight,null);
    assert.equal(g.flock.length,day+1);
  }
  assert.deepEqual(seasons.sort(),['rain','wind']);
  assert.notEqual(nests[0],nests[1]);
  const b=g.flock[1];
  g.shots.push({id:5,x:b.x,y:b.y,vx:10,vy:4,life:1,good:false,hue:'#fff',damage:1});
  step(g,1);
  assert(g.shots[0].good);
  assert.equal(g.shots[0].damage,9);
  assert(g.flock.some(b=>b.rest>4));
});
test('each guardian changes pattern, forecasts an exact place and clears all threats at dawn', () => {
  for (const [day, kind] of ['cap', 'quill', 'pool'].entries()) {
    const g = empty();
    g.day = day;
    callGuardian(g);
    g.encounter.pulse = 0;
    step(g, 1);
    const count = g.encounter.strikes.length;
    assert(count > 2);
    assert(g.encounter.strikes.every(p => p.kind === kind && p.timer > 1));
    const marks = g.encounter.strikes.map(p => [p.x, p.y]);
    step(g, 20, east);
    assert.deepEqual(g.encounter.strikes.map(p => [p.x, p.y]), marks);
    g.encounter.strikes.length = 0;
    g.boss.hp = g.boss.max * .4;
    g.encounter.pulse = 0;
    step(g, 1);
    assert(g.encounter.frenzied);
    assert(g.encounter.strikes.length > count);
    g.timer = .001;
    step(g, 1);
    assert.equal(g.boss, null);
    assert.equal(g.encounter.strikes.length, 0);
  }
});
test('pouncing through a ripe root strike sends a shot back and immediately restores pounce', () => {
  const g = empty();
  callGuardian(g);
  const p = () => ({ ...HOME, kind:'cap', radius:21, timer:.28, delay:1.24 });
  g.encounter.strikes.push(p());
  step(g,1,{...east,pounce:true});
  assert.equal(g.score.parries,1);
  assert.equal(g.hero.recharge,0);
  assert.equal(g.encounter.strikes.length,0);
  assert.equal(g.shots.length,1); assert.equal(g.shots[0].good,true);
  const b = empty();
  callGuardian(b);
  b.encounter.strikes.push(p());
  step(b,19);
  assert.equal(b.hero.hp,5);
  assert.equal(b.hero.hurtBy,'Hollowback');
});
test('hostile projectiles can be deflected and cannot chain deaths', () => {
  const g = empty();
  const shot = {...HOME,id:4,vx:20,vy:0,life:1,good:false,hue:'#fff',damage:1};
  g.shots.push({...shot});
  step(g, 1, {...east,pounce:true});
  assert.equal(g.shots[0]?.good,true);
  assert.equal(g.hero.hp,6);
  assert(g.freeze >= .06);
  step(g,4);
  assert(g.freeze <= 0);
  g.hero.hp = 1; g.hero.invincible = g.hero.leap = 0;
  g.hero.vx = g.hero.vy = 0;
  shot.x = g.hero.x; shot.y = g.hero.y;
  g.shots.push({...shot},{...shot});
  step(g,1);
  assert.equal(g.hero.hp,0); assert.equal(g.phase,'lost');
  assert.equal(g.effects.filter(e=>e.cue==='lost').length,1);
  const frozen = g.time;
  step(g,60); assert.equal(g.time, frozen);
});
test('independent ecology includes animals taking food and predators hunting prey', () => {
  const g = empty();
  const p = {x: 341,y: 220};
  const grazer = spawn(g,p,'peep');
  const morsel = fruit(g,{x:p.x + 3,y:p.y},'sun');
  morsel.age=2;
  step(g,30);
  assert.equal(grazer.fed,1); assert.equal(g.fruits.length,0);
  const enemy = spawn(g,{x:p.x-39,y:p.y},'fox');
  enemy.wait=0;
  step(g,70);
  assert(grazer.hp <= 0);
  assert.equal(g.score.hunts+g.score.prey,0);
  assert(g.fruits.length>0);
});
test('a fed ray brings a heart, a startled hare drops a morsel, a forager grows stronger', () => {
  const g = empty();
  g.hero.hp = 4;
  const ray = spawn(g, { x:HOME.x+20, y:HOME.y }, 'ray');
  ray.fed = 1;
  step(g, 8);
  assert.equal(g.hero.hp,5);
  assert.equal(ray.gifted,true);
  step(g, 50);
  assert.equal(g.hero.hp,5);
  const hare = spawn(g, {x: HOME.x-48, y:HOME.y}, 'hare');
  hare.wait=0;
  step(g,9);
  assert.equal(hare.mode, 'flee');
  assert(g.fruits.length > 0);
  const grazer = spawn(g, {x:202, y:231}, 'snail');
  grazer.fed=1;
  const food=fruit(g,{x:202,y:232},'pear');
  food.age=3;
  step(g,8);
  assert.equal(grazer.fed,2);
  assert.equal(grazer.max,7);
});
test('all traits and second ranks attach, health stays bounded and no third rank is offered', () => {
  const g=empty();
  for (const key of allParts) {
    take(g,key); take(g,key);
    assert.equal(g.hero.parts[key],2);
    assert(g.hero.hp<=g.hero.max);
  }
  assert.equal(power(g.hero.parts),32);
  for(const f of ['Hunter','Skipper','Keeper','Gatherer'])assert.equal(familyRank(g.hero.parts,f),8);
  assert.equal(g.bees.length,2);
  assert.equal(g.hero.max,8);
  g.hero.xp=50000; step(g,2);
  assert.equal(g.phase,'roam');
  assert.equal(power(blankBuild()),0);
});
test('every trait has one reciprocal pairing and couriers bring a distant meal home', () => {
  assert.deepEqual(pairs.flatMap(pair => pair.parts).sort(), [...allParts].sort());
  for (const pair of pairs) {
    const [a,b] = pair.parts;
    const build = blankBuild();
    assert.equal(partner(build,a),undefined);
    build[b] = 1;
    assert.equal(partner(build,a),pair);
    build[a] = 1;
    assert.equal(partner(build,a),undefined);
  }
  const g = empty();
  take(g, 'crown'); take(g, 'whisker');
  fruit(g, { x: HOME.x + 89, y: HOME.y }, 'sun');
  step(g, 135);
  assert.equal(g.score.fruit,1);
  assert.equal(g.fruits.length,0);
  assert.equal(g.bees[0].carrying,false);
});
test('a luminous wing lure lingers behind a pounce and bursts at expiry', () => {
  const g = empty();
  take(g,'glow'); take(g,'moth');
  const closest = spawn(g, {x: HOME.x - 28,y:HOME.y}, 'mole');
  closest.mode='dazed'; closest.timer=2;
  step(g,1,{...east,pounce:true});
  assert(g.decoy);
  step(g,65);
  assert.equal(g.decoy,null);
  assert(closest.hp < closest.max);
});
test('roosts match terrain, stay out of trees and wake only on a pounce', () => {
  for (const seed of [1, 9, 55, 3328, 14942]) {
    const g = empty(seed);
    for (const p of g.land.sites) {
      assert.equal(habitat(g.land, p.x, p.y), p.region);
      assert.equal(wet(g.land, p.x, p.y), p.region === 1);
      assert(g.land.props.every(a => Math.abs(a.x-p.x) >= 49 || Math.abs(a.y-p.y) >= 65));
    }
  }
  for (let i = 0; i < 4; i++) {
    const g = empty();
    const p = g.land.sites[i];
    g.marker = i;
    g.hero.x = p.x - 22; g.hero.y = p.y;
    step(g, 2);
    assert.equal(p.awake, false);
    assert.equal(g.near, p);
    step(g, 1, { ...east, pounce: true });
    assert.equal(g.marker, -1);
    assert.equal(p.awake, true);
    assert.equal(g.near, null);
    assert.equal(g.rerolls, 3);
    assert.equal(g.rebirth, i === 3);
    assert.equal(g.chime > 0, i === 0);
    step(g, 5);
    assert.equal(g.effects.filter(e => e.cue === 'awaken').length, 1);
  }
});
test('edge and diagonal control are bounded at a fixed step', () => {
  const a = empty(), b = empty();
  step(a, 20, east); step(b, 20, { ...east,y:-1 });
  assert(Math.abs(Math.sqrt(sq(a.hero, HOME))-Math.sqrt(sq(b.hero, HOME)))<.1);
  b.hero.x = WIDTH - 30; b.hero.y = HEIGHT - 30;
  step(b,6,{x:1,y:1,pounce:true});
  assert(b.hero.x <= WIDTH-30 && b.hero.y <= HEIGHT-30);
  assert.equal(tuning.speed,94);
});

test('winter requires every roost, grants one extra encounter, and preserves the ordinary ending', () => {
  const g = empty();
  g.day = 2;
  callGuardian(g);
  assert.equal(g.boss.kind, 'toad');
  g.timer = .001;
  step(g, 1);
  assert.equal(g.phase, 'won');
  assert.equal(enterWinter(g), false);
  for (const p of g.land.sites) p.awake = true;
  assert(canEnterWinter(g));
  g.hero.hp = 1;
  assert(enterWinter(g));
  assert(!canEnterWinter(g));
  assert.equal(g.hero.hp, g.hero.max);
  assert.equal(g.phase, 'roam');
  assert.equal(weather(g), 'snow');
  assert.equal(g.timer, WINTER_DAWN);
  g.timer = .001;
  step(g, 1);
  assert.equal(g.boss.kind, 'stag');
  assert.equal(g.timer, tuning.endurance + 8);
  g.encounter.pulse = .01;
  step(g, 1);
  assert.equal(g.encounter.strikes.length, 10);
  assert(g.encounter.strikes.every(p => p.kind === 'ice' && p.timer > 1 && sq(g.hero,p) > p.radius ** 2));
  g.timer = .001;
  step(g, 1);
  assert.equal(g.day, 4);
  assert.equal(g.phase, 'won');
  assert.equal(g.score.avoided, 2);
  assert.equal(g.encounter.strikes.length, 0);
  assert(!enterWinter(g));
});

test('frozen streams carry momentum, keep fins useful, and do not trigger swimming', () => {
  const g = empty();
  g.phase = 'won'; g.day = 3;
  for (const p of g.land.sites) p.awake = true;
  assert(enterWinter(g));
  const idx = g.land.terrain.findIndex(d => d < -55);
  assert(idx >= 0);
  const x = idx % (WIDTH/4) * 4, y = Math.floor(idx / (WIDTH/4)) * 4;
  const trial = () => {
    Object.assign(g.hero, { x, y, vx:100, vy:0, recharge:1 });
    step(g, 6);
    return g.hero.vx;
  };
  assert(trial() > 60);
  assert.equal(g.hero.swimming, false);
  g.hero.parts.fin = 1;
  assert(trial() < 35);
  assert(g.hero.recharge < .8);
});

test('a launched Thimble bowls over hunters and redirects spores without becoming prey', () => {
  const g = empty();
  take(g, 'horn'); // Avoid the opening three-fruit pause while the shell is still moving.
  g.land.props = [];
  const snail = spawn(g,{x:g.hero.x+14,y:g.hero.y},'snail');
  const fox = spawn(g,{x:g.hero.x+76,y:g.hero.y},'fox');
  fox.mode = 'rest';fox.timer = 2;
  g.shots.push({x:g.hero.x+52,y:g.hero.y,vx:-30,vy:0,life:3,id:37,hue:'red',damage:1,good:false});
  step(g,1,{...east,pounce:true});
  assert(snail.roll?.player);
  step(g,12);
  assert(fox.hp <= 0);
  assert.equal(g.score.prey,0);
  assert.equal(g.score.hunts,1);
  assert(g.effects.some(e=>e.cue==='bonk'));
  assert(!g.shots.some(s=>!s.good));
  step(g,90);
  assert(!snail.roll);
  assert(snail.hp>0);
});

test('a Lotus shell restores its shield when launching a Thimble and a log reflects the roll', () => {
  const g = empty();
  take(g, 'shell'); g.hero.shield = false; g.hero.shieldClock = 10;
  g.land.props = [{ x:g.hero.x+56, y:g.hero.y, type:'log', variant:1, biome:0 }];
  const snail = spawn(g,{x:g.hero.x+11,y:g.hero.y},'snail');
  step(g,1,{...east,pounce:true});
  assert(snail.roll?.gilded);
  assert(g.hero.shield);
  step(g,11);
  assert(snail.roll?.rebounded);
  assert(snail.vx < 0);
});

test('an attacking fox can start a roll without help from Rye', () => {
  const g = empty();
  g.land.props = [];
  const fox=spawn(g,{x:g.hero.x+130,y:g.hero.y},'fox');
  const snail=spawn(g,{x:fox.x+12,y:fox.y},'snail');
  Object.assign(fox,{mode:'rush',timer:.25,vx:150,vy:0,dx:1,dy:0});
  step(g,1);
  assert.equal(snail.mode,'roll');
  assert.equal(snail.roll?.player,false);
  assert.equal(g.score.hunts,0);
  assert(snail.hp > 0);
});

function guarded(kind) {
  const g=empty();
  g.day=['boar','owl','toad','stag'].indexOf(kind);
  g.winter=kind==='stag';
  callGuardian(g);
  const b=g.boss;
  Object.assign(b,{x:g.hero.x+99,y:g.hero.y,mode:'rest',timer:3});
  Object.assign(g.encounter,{age:7,pulse:10,next:0});
  step(g,1);
  assert.equal(b.mode,'guard');
  return g;
}
test('Hollowback roots reduce damage and can be pulled up with a tail-assisted pounce',()=>{
  const g=guarded('boar');
  const b=g.boss, root=g.encounter.tactic.wards[0];
  assert.equal(g.encounter.tactic.kind,'roots');
  g.shots.push({id:4,x:b.x,y:b.y,vx:0,vy:0,life:1,good:true,hue:'',damage:15});
  step(g,10); assert(b.hp < b.max && b.hp > b.max - 6);
  g.hero.parts.tail=1;
  Object.assign(g.hero,{x:root.x-38,y:root.y});
  step(g,1,{...east,pounce:true});
  assert.equal(g.encounter.tactic,null);
  assert.equal(b.mode,'dazed'); assert.equal(g.hero.recharge,0);
  assert.equal(g.score.parries,1);
});

test('a winged pounce reaches Nightkite at the peak of its high flight',()=>{
  const g=guarded('owl');
  step(g,95);
  assert(g.encounter.tactic.lift>25);
  g.hero.parts.moth=1;
  Object.assign(g.hero,{x:g.boss.x-18,y:g.boss.y});
  step(g,1,{...east,pounce:true});
  assert.equal(g.encounter.tactic,null);
  assert.equal(g.boss.mode,'dazed');
});

test('the Gullet inhales nearby food before a moth decoy interrupts it',()=>{
  const g=guarded('toad');
  const b=g.boss;
  b.hp-=20;
  fruit(g,{x:b.x-39,y:b.y},'pear');
  step(g,25);
  assert.equal(g.encounter.tactic.swallowed,1);
  assert.equal(b.hp,b.max-16);
  g.decoy={x:b.x-38,y:b.y,ttl:.9};
  step(g,3);
  assert.equal(g.decoy,null);
  assert.equal(g.encounter.tactic,null);
  assert.equal(g.boss.mode,'dazed');
  assert(g.fruits.some(f=>f.kind==='rose'));
});

test('a chilled ice tower can only count once, and the active guard expires even if ignored',()=>{
  const g=guarded('stag');
  const ward=g.encounter.tactic.wards[0];
  step(g,10);
  Object.assign(g.hero,{x:ward.x-14,y:ward.y});
  step(g,1,{...east,pounce:true});
  assert.equal(g.encounter.tactic.need,1);
  assert.equal(ward.broken,true);
  step(g,5);
  assert.equal(g.encounter.tactic.need,1);
  g.hero.invincible=99;
  step(g,346);
  assert.equal(g.encounter.tactic,null);
  assert.equal(g.score.parries,0);
  assert(g.encounter.next>g.encounter.age);
});

test('a new guardian move waits until the locked charge finishes',()=>{
  const g=empty();
  callGuardian(g);
  Object.assign(g.boss,{mode:'warn',timer:.30,windup:.8,attack:'rush'});
  g.encounter.age=8;
  step(g,12);
  assert.equal(g.encounter.tactic,null);
  step(g,10);
  assert.equal(g.boss.mode,'rush');
  assert.equal(g.encounter.tactic,null);
});


test('a full local store cannot overrule fresher session data after the next same-tab reload', () => {
  const previous=globalThis.window, media=globalThis.matchMedia;
  const now=Date.now;
  let local=JSON.stringify({revision:700,known:['horn'],pinned:'horn',wins:1});
  let session=local, full=true;
  globalThis.window={
    localStorage:{getItem:()=>local,setItem:(_,v)=>{if(full) throw Error('quota');local=v;}},
    sessionStorage:{getItem:()=>session,setItem:(_,v)=>{session=v;}}
  };
  globalThis.matchMedia=()=>({matches:false});
  Date.now=()=>700;
  try {
    const journal=readJournal();
    assert.equal(journal.pinned,'horn');
    journal.known.push('fin');journal.pinned='fin';
    saveJournal(journal);
    const s1=JSON.parse(session);
    assert(s1.revision>700);
    assert.equal(JSON.parse(local).pinned,'horn');
    assert.equal(readJournal().pinned,'fin');
    journal.music=.27;saveJournal(journal);
    assert(JSON.parse(session).revision>s1.revision);
    assert.equal(readJournal().music,.27);
    full=false;saveJournal(journal);
    assert.equal(session,local);
    session=JSON.stringify({known:['moth'],pinned:'moth',wins:-1,revision:9999999});
    assert.equal(readJournal().pinned,'fin');
  } finally {
    Date.now=now;
    if(previous===undefined)delete globalThis.window;else globalThis.window=previous;
    if(media===undefined)delete globalThis.matchMedia;else globalThis.matchMedia=media;
  }
});

const dart = (x = HOME.x, good = false) => ({
  id:90, x, y:HOME.y, vx:-90, vy:0, life:1, good, hue:'#ff695a', damage:good ? 3 : 1,
});
test('lethal incoming and outgoing darts resolve once in either order on every night', () => {
  for (const day of [0,1,2,3]) for (const reverse of [true,false]) {
    const g = empty();
    g.day = day;
    g.winter = day === 3;
    callGuardian(g);
    const b = g.boss;
    b.hp = g.hero.hp = 1;
    b.x = HOME.x + 65; b.y = HOME.y;
    g.shots.push(dart(b.x,true), dart());
    if (reverse) g.shots.reverse();
    g.effects.length = 0;
    step(g, 1);
    const frozen = g.time;
    step(g, 6, { ...east, pounce:true });
    assert.equal(g.time, frozen);
    assert.equal(g.phase, 'lost');
    assert.equal(g.hero.hp, 0);
    assert.equal(g.day, day);
    assert.equal(g.score.victories,0);
    assert.equal(b.hp, 1);
    assert.deepEqual(g.effects.map(e=>e.cue), ['hurt','lost']);
  }
});
test('a successful rebirth clears the simultaneous volley before the last strike', () => {
  const g = empty();
  callGuardian(g);
  g.boss.hp = g.hero.hp = 1;
  g.boss.x = HOME.x+128; g.boss.y = HOME.y;
  g.rebirth = true;
  g.shots.push(dart(), dart(g.boss.x,true));
  step(g, 1);
  assert.equal(g.phase,'roam');
  assert.equal(g.hero.hp,3);
  assert.equal(g.boss.hp,1);
  assert.equal(g.shots.length,0);
  assert.deepEqual(g.effects.slice(-2).map(e=>e.cue),['revive','burst']);
});

function returnVolley(kinds) {
  const g = empty(), h = g.hero;
  h.hp = 2;
  h.parts.horn = h.parts.sail = 1;
  const b = g.boss = spawn(g, {x:h.x+100, y:h.y}, 'boar');
  b.mode='rest'; b.timer=2;
  for (const kind of kinds) {
    if (kind==='charge') {
      b.x = h.x + 34; b.mode='warn'; b.timer=.31; b.windup=.71;
    } else if (kind==='cap') {
      g.encounter.strikes.push({...HOME,kind:'cap',radius:21,timer:.33,delay:1.2});
    } else if (kind==='spore') {
      g.shots.push(dart(h.x+17));
    } else if (kind==='guard') {
      b.mode='guard';
      g.encounter.tactic={kind:'roots', age:.4, span:3.4, start:{x:b.x,y:b.y},
        wards:[{...HOME,broken:false,angle:0}], need:1, swallowed:0, lift:0};
    }
  }
  step(g,1,{...east,pounce:true});
  return g;
}
test('Feather ears, recharge and Gale reward every kind of counter exactly once', () => {
  for (const kind of ['charge','cap','spore','guard']) {
    const g = returnVolley([kind]);
    assert.equal(g.score.parries,1,kind);
    assert.equal(g.hero.hp,3,kind);
    assert.equal(g.hero.recharge,0,kind);
    assert.equal(g.effects.filter(e=>e.cue==='counter').length,1,kind);
    if (kind==='charge') assert.equal(g.boss.max-g.boss.hp,31);
    else assert.equal(g.shots.filter(s=>s.good&&s.damage===4).length,3,kind);
    if (kind==='guard') assert.equal(g.boss.max-g.boss.hp,20);
    if (kind==='cap') assert.equal(g.shots.filter(s=>s.damage===11).length,1);
    if (kind==='spore') assert.equal(g.shots.filter(s=>s.damage===7).length,1);
  }
});
test('one pounce breaks a guard, counters two caps and reverses three spores for one reward', () => {
  const g = returnVolley(['cap','spore','guard','spore','cap','spore']);
  assert.equal(g.hero.hp,3);
  assert.equal(g.score.parries,1);
  assert.equal(g.shots.filter(s=>s.good&&s.damage===4).length,3);
  assert.equal(g.shots.filter(s=>s.good&&s.damage===11).length,2);
  assert.equal(g.shots.filter(s=>s.good&&s.damage===7).length,3);
  assert.equal(g.boss.max-g.boss.hp,20);
  assert.equal(g.encounter.strikes.length,0);
  assert.equal(g.encounter.tactic,null);
  g.freeze=0;
  g.shots.push(dart(g.hero.x + 13));
  step(g,1);
  assert.equal(g.hero.hp,3);
  assert.equal(g.score.parries,1);
  assert.equal(g.shots.filter(s=>s.good&&s.damage===7).length,4);
});

test('spores catch grazing prey and feed their hunter, while a still Thimble reflects them', () => {
  const g=empty();
  const spitter=spawn(g,{x:HOME.x+58,y:HOME.y},'spitter');
  const prey=spawn(g,{x:HOME.x+100,y:HOME.y},'peep');
  g.shots.push({...dart(prey.x), owner:spitter.id}, {...dart(prey.x), owner:spitter.id});
  step(g,1);
  assert.equal(g.shots.length,0);
  assert.equal(g.beasts.includes(prey),false);
  assert.equal(g.score.prey,0);
  assert.equal(spitter.fed,1);
  const shell=spawn(g,{x:HOME.x+80,y:HOME.y},'snail');
  const hit={...dart(shell.x), owner:spitter.id};
  g.shots.push(hit);
  step(g,1);
  assert.equal(hit.good,true);
  assert.equal(hit.damage,7);
  assert.equal(shell.hp,shell.max);
  assert.equal(g.score.parries,0);
});

test('distant Thimbles can remove hunters and break guards without an unearned reward or hit stop', () => {
  for (const player of [false,true]) for (const method of ['shell','dart','ward','gulp']) {
    const g=empty(), h=g.hero;
    const x=h.x+520,y=h.y;
    const b=spawn(g,{x,y},'snail');
    h.parts.horn=2;h.parts.tongue=1;h.parts.sail=1;h.hp=3;h.recharge=.72;
    launch(g,b,{x:0,y:1},player);
    const guard=method==='ward' || method==='gulp';
    if (guard) {
      const gulp=method==='gulp';
      const boss=g.boss=spawn(g,{x:x+(gulp?43:50),y},gulp?'toad':'boar');
      boss.face=-1;boss.mode='guard';
      g.encounter.tactic={kind:gulp?'gulp':'roots',age:.3,span:3.4,start:{x:boss.x,y},angle:0,
        wards:gulp?[]:[{x,y,angle:0,broken:false}],need:1,swallowed:0,lift:0};
    } else {
      const fox=spawn(g,{x:x+(method==='shell'?16:26),y},'fox');
      fox.mode='rest';fox.timer=2;
      if (method==='dart') g.shots.push({...dart(x+14),y:y+1});
    }
    step(g,1);
    const tag = String(player)+' '+method;
    assert.equal(g.freeze,0,tag);
    assert.equal(g.score.parries,Number(guard && player),tag);
    assert.equal(g.score.hunts,Number(!guard && player),tag);
    assert.equal(h.hp,guard && player ? 4 : 3,tag);
    assert.equal(h.recharge===0,player,tag);
    assert.equal(h.invincible>0,player && guard,tag);
    if (guard) {
      assert.equal(g.boss.max-g.boss.hp,20,tag);
      assert.equal(g.encounter.tactic,null,tag);
    } else {
      assert(!g.beasts.some(b=>b.kind==='fox'),tag);
      assert.equal(g.fruits.length,player?2:1,tag);
    }
  }
});
test('a mixed pair of ice spire breaks counts a real assist from either position', () => {
  for (const initiator of [false,true]) {
    const g=empty(),x=HOME.x+180,y=HOME.y;
    const b=g.boss=spawn(g,{x:x+50,y},'stag');
    b.mode='guard';
    const wards = [x,x+86].map(x=>({x,y,angle:0,broken:false}));
    g.encounter.tactic={kind:'ice',age:.5,span:5,start:{x:b.x,y},angle:0,wards,need:2,swallowed:0,lift:0};
    launch(g,spawn(g,wards[0],'snail'),{x:0,y:1},initiator);
    launch(g,spawn(g,wards[1],'snail'),{x:0,y:1},!initiator);
    step(g,1);
    assert.equal(g.encounter.tactic,null);
    assert.equal(g.score.parries,1);
    assert.equal(g.boss.max-g.boss.hp,20);
  }
});
test('a full grove only disperses mature offscreen shells outside a roll', () => {
  const g=empty();
  const x=HOME.x+560,y=HOME.y;
  const near=spawn(g,{x:HOME.x+34,y},'snail');
  const rolling=spawn(g,{x,y},'snail');
  launch(g,rolling,{x:0,y:1},false);
  near.fed=rolling.fed=2;
  const elder=spawn(g,{x:x+65,y},'snail');
  elder.fed=2;
  for (let i=0;i<18;i++) spawn(g,{x,y:y+i*10},'snail');
  g.time=35;g.call=0;
  step(g,1);
  assert(g.beasts.includes(near));
  assert(g.beasts.includes(rolling));
  assert(!g.beasts.includes(elder));
  assert(g.beasts.some(b=>b.peaceful&&b.kind!=='snail'&&sq(b,elder)<4));
});

test('redraw offers three fresh cards even on the opening duplicates and Horn II cases', () => {
  for (const seed of [19,76,137]) {
    const g=createGame(seed);
    step(g,100,east);
    for (const state of ['opening','horn']) {
      if (state==='horn') {
        take(g,'horn');
        g.hero.xp=nextFeast(g.hero);
        step(g,1);
      }
      g.rerolls=24;
      for (let n=0;n<24;n++) {
        const prior=[...g.options];
        reroll(g);
        assert.equal(new Set([...prior,...g.options]).size,6);
        if (state==='opening') assert(g.options.some(p=>['horn','tongue','tail'].includes(p)));
      }
    }
  }
});
test('the final redraw surfaces the remaining rank and cannot charge for a rearrangement', () => {
  const g=empty();
  for (const key of allParts) g.hero.parts[key]=2;
  for (const key of ['horn','fin','sail','tail']) g.hero.parts[key]=1;
  g.hero.level=20;
  g.hero.xp=nextFeast(g.hero);
  step(g,1);
  const missing=allParts.find(p=>g.hero.parts[p]===1&&!g.options.includes(p));
  assert(canReroll(g));
  reroll(g);
  assert(g.options.includes(missing));
  evolve(g,missing);
  g.hero.xp=nextFeast(g.hero);
  step(g,1);
  assert.equal(g.options.length,3);
  assert.equal(canReroll(g),false);
  const before=g.rerolls;
  reroll(g); assert.equal(g.rerolls,before);
});
test('the same molt can complete a family and a paired ability', () => {
  const g=empty();
  for (const key of ['tail','horn','moth','sail','fin']) take(g,key);
  assert.equal(g.banner,'Stormwater + Skipper unlocked');
  assert.equal(familyRank(g.hero.parts,'Skipper'),3);
});

test('a winning shape replays the actual trail with a delay and pauses during a molt', () => {
  const parts={...blankBuild(),fin:2,tail:1,glow:1};
  const g=createGame(21,null,parts), e=g.echo;
  assert.equal(g.hero.max,5);
  assert.equal(e.family,'Skipper');
  parts.fin=0;
  assert.equal(e.parts.fin,2);
  g.beasts=[];g.fruits=[];g.call=g.forage=1e5;
  step(g,1,east);
  const firstX=g.hero.x;
  step(g,108,east);
  assert.equal(echoVisible(e),false);
  g.phase='molt';
  const index=e.index;
  step(g,120,east);
  assert.equal(e.index,index);
  g.phase='roam';
  step(g,1,east);
  assert.equal(echoVisible(e),true);
  assert.equal(e.x,firstX);
  assert(e.x<g.hero.x-130);
});
test('Hunter echoes telegraph a copied leap before shooting a spore at the landing', () => {
  const g=empty(),e=echoTrail({...blankBuild(),horn:1});
  const sequence=[];
  for (let i=0;i<256;i++) {
    g.hero.x=HOME.x+(i<150?0:96);
    g.hero.leap=i>80&&i<90?.1:0;
    advanceEcho(g,e,dt,v=>sequence.push(v));
  }
  assert.deepEqual(sequence,['release','windup','shoot']);
  assert.equal(e.casts,1);
});
test('the Gatherer steals ordinary meals and a counter returns the actual fruit', () => {
  const g=empty(),h=g.hero;
  const parts={...blankBuild(),whisker:2};
  assert.equal(dominant(parts),'Gatherer');
  const e=g.echo=echoTrail(parts);
  step(g,202);
  h.x+=70;
  const plum=fruit(g,HOME,'plum');
  const heart=fruit(g,HOME,'rose');
  step(g,1);
  assert.equal(e.stolen[0],plum);
  assert(g.fruits.includes(heart));
  h.x=e.x+14;
  e.count=2;
  step(g,1,{...east,pounce:true});
  assert.equal(e.stolen.length,0);
  assert(g.fruits.includes(plum));
  assert.equal(g.rerolls,3);
  assert.equal(g.score.parries,1);
  assert.equal(echoVisible(e),false);
  assert(e.rest>5);
});
test('a Keeper hits a loitering player only after a tell and recovers sooner on a scatter', () => {
  const g=empty(), h=g.hero;
  const e=g.echo=echoTrail({...blankBuild(),crown:2});
  step(g,211);
  assert(e.contact>0);
  assert.equal(h.hp,6);
  step(g,15);
  assert.equal(h.hp,5);
  assert.equal(h.hurtBy,'your echo');
  step(g,53);
  step(g,1,{...east,pounce:true});
  assert.equal(g.score.parries,1);
  assert.equal(e.rest,2.8);
  assert.equal(h.recharge,0);
});

test('a wet wall cannot grant phantom pounces, decoys, immunity or distance', () => {
  const g=empty(2718),h=g.hero;
  h.x=WIDTH-30;h.y=655;
  h.swimming=wet(g.land,h.x,h.y);
  assert(h.swimming);
  h.parts.fin=2;h.parts.moth=2;h.parts.tail=1;
  step(g,600,{...east,pounce:true});
  assert.equal(g.score.steps,0);
  assert.equal(h.stride,0);
  assert.equal(h.serial,0);
  assert.equal(h.invincible,0);
  assert.equal(g.decoy,null);
  assert.equal(h.vx,0);
  assert(!g.effects.some(e=>e.cue==='dash'||e.cue==='burst'));
  step(g,6,{x:1,y:1,pounce:true});
  assert.equal(h.serial,1);
  assert.equal(h.x,WIDTH-30);
  assert(Math.abs(g.score.steps-(h.y-655))<1e-8);
  assert(h.leap>0);
});
test('a fast Skipper crossing open water still has a response gap between pounces', () => {
  const g=empty(),h=g.hero;
  g.land.terrain.fill(-1);
  h.swimming=true;h.parts.fin=1;h.parts.moth=2;
  const leaps=[];
  let exposed=0,previous=0;
  for (let k=0;k<300;k++) {
    tick(g,{x:Math.floor(k/60)%2===0?1:-1,y:0,pounce:true},dt);
    if (h.serial!==previous) { leaps.push(k); previous=h.serial; }
    if (!h.leap && !h.invincible) exposed++;
  }
  assert(leaps.length>=11);
  assert(exposed>42);
  assert(leaps.every((f,i)=>!i||f-leaps[i-1]>=21));
});

test('both kinds of redirected dart leave a locked day-three rush inside its rounded lane', () => {
  for (const credit of [true,false]) {
    const g=empty(),x=HOME.x+240,y=HOME.y;
    g.day=2;
    const fox=spawn(g,{x,y},'fox');
    const prey=spawn(g,{x:x+43,y},'peep');
    Object.assign(g.hero,{x:x+78,y:y+38});
    Object.assign(fox,{wait:0,timer:0});
    Object.assign(prey,{mode:'rest',timer:1.2});
    for(let i=0;i<9&&fox.mode!=='warn';i++)step(g,1);
    assert.equal(fox.mode,'warn');
    const target={...fox.target};
    for (let i=0;i<70&&fox.mode==='warn';i++) step(g,1);
    assert.equal(fox.mode,'rush');
    g.shots.push({...dart(x+4.61,true),y:y-10,vx:0,vy:220,damage:7,credited:credit});
    for(let i=0;i<38 && fox.mode==='rush';i++){
      step(g,1);
      assert.equal(fox.y,y);
      assert(fox.x<=target.x);
    }
    // The dart deals seven and the successful hunt restores two.
    assert.equal(fox.x,target.x);assert.equal(fox.fed,1);assert.equal(fox.hp,fox.max-5);
    assert.equal(g.hero.hp,g.hero.max);
  }
});
test('the last partial rush step ends exactly at the mark and leaps only hurt on landing', () => {
  for (const kind of ['fox','mole']) for (const expected of [false,true]) {
    const g=empty(),x=HOME.x+240,y=HOME.y;
    const b=spawn(g,{x,y},kind),leap=kind==='mole';
    const end=x+(leap?120:94);
    Object.assign(b,{mode:'warn',attack:leap?'leap':'rush',timer:.02,windup:.52,dx:1,dy:0,target:{x:end,y}});
    g.hero.x=end+(leap?expected?-34:-41:expected?16:18);g.hero.y=y;
    step(g,2);
    for(let i=0;i<35&&b.mode==='rush';i++) {
      step(g,1);assert(b.x<=end);
      if (leap&&b.mode==='rush') assert.equal(g.hero.hp,g.hero.max);
    }
    assert.equal(b.x,end);
    assert.equal(g.hero.hp,g.hero.max-Number(expected));
  }
});
test('fast pressure opens a readable early guard, while Echo bosses ask for both roots', () => {
  for(const echo of [false,true]) {
    const g=empty();
    if(echo) g.echo=echoTrail({...blankBuild(),crown:1});
    callGuardian(g);
    const b=g.boss;
    b.x=HOME.x+110; b.y=HOME.y;
    if(!echo) b.hp*=.8;
    step(g,35);
    assert.equal(b.mode,'guard');
    assert.equal(g.encounter.tactic.kind,'roots');
    assert.equal(g.encounter.tactic.need,echo?2:1);
  }
});

test('Cometwings use all six route pairs and either travel direction leads to its own family', () => {
  const g=empty();
  const pairs=new Set();
  for(let seed=0;seed<96;seed++){
    const c=newComet(seed,g.land.sites);
    pairs.add([c.from.region,c.to.region].sort().join('/'));
    assert.notEqual(school(c.from),school(c.to));
    const reverse=newComet(seed,g.land.sites);
    assert(launchComet(reverse,c.to));
    assert.equal(reverse.to,c.from);
    for(let i=0;i<5;i++){
      assert(sq(reverse.gates[i],c.gates[4-i])<1e-6);
      assert(sq(reverse.gates[i],routePoint(reverse,(i+1)/6))<1e-6);
    }
  }
  assert.equal(pairs.size,6);
});
test('catching three blue rings targets the next molt and leaves an unrestricted redraw', () => {
  const g=empty();
  const c=g.comet;
  g.hero.level=1;
  Object.assign(g.hero,{x:c.to.x-15,y:c.to.y});
  step(g,1,{...east,pounce:true});
  assert.equal(c.stage,'flying');
  assert(c.from.awake);
  assert(!c.to.awake);
  assert(nextRing(g));
  const count=g.rerolls;
  for(const ring of c.gates.slice(0,3)){
    Object.assign(g.hero,{x:ring.x,y:ring.y});
    followComet(g,dt,()=>{});
    followComet(g,dt,()=>assert.fail('repeated ring'));
  }
  assert.equal(c.count,3);
  assert.equal(nextRing(g),c.to);
  Object.assign(g.hero,{x:c.to.x-15,y:c.to.y,xp:nextFeast(g.hero),leap:0,recharge:0});
  step(g,1,{...east,pounce:true});
  assert.equal(c.stage,'home');
  assert.equal(g.rerolls,count+2);
  assert.equal(c.reward,'pending');
  assert(g.hero.leap>0);
  step(g,15);
  assert.equal(g.phase,'molt');
  assert.equal(c.reward,'offered');
  assert(g.options.every(k=>traits[k].family===school(c.to)));
  const original=g.options;
  reroll(g);
  assert.equal(c.reward,'spent');
  assert(g.options.every(k=>!original.includes(k)));
});
test('the Cometwing route expires without taking away an ordinary roost', () => {
  const g=empty(), c=g.comet;
  launchComet(c,c.from);
  c.remaining=.005;
  step(g,1);
  assert.equal(c.stage,'gone');
  assert.equal(c.reward,'none');
  assert.equal(nextRing(g),null);
  Object.assign(g.hero,{x:c.to.x-15,y:c.to.y});
  step(g,1,{...east,pounce:true});
  assert.equal(c.to.awake,true);
});

function incomingEcho() {
  const g=empty(), h=g.hero;
  g.echo=echoTrail({...blankBuild(),fin:1});
  step(g,162);
  h.x+=132;
  g.echo.gap=0;
  step(g,1);
  assert(g.echo.chase);
  return g;
}
test('a pink interception locks its endpoint and lets a moving player sidestep it', () => {
  const hit=incomingEcho(), dodge=incomingEcho();
  const target={...dodge.echo.chase.to};
  step(hit,41);step(dodge,41,{...still,y:1});
  assert.equal(hit.hero.hp,6);
  assert.equal(dodge.hero.hp,6);
  assert.deepEqual(dodge.echo.chase.to,target);
  step(hit,24);step(dodge,24,{...still,y:1});
  assert.equal(hit.hero.hp,5);
  assert.equal(dodge.hero.hp,6);
  assert.equal(hit.echo.chase,null);
});
test('scattering a shade grants one longer companion pounce which can strike beyond the landing', () => {
  const g=empty(),h=g.hero,e=g.echo=echoTrail({...blankBuild(),tail:2});
  step(g,208);
  step(g,1,{...east,pounce:true});
  assert.equal(e.ready,true);
  step(g,21);
  const b=spawn(g,{x:h.x+115,y:h.y},'fox');
  b.mode='rest';b.timer=2;
  step(g,1,{...east,pounce:true});
  assert(e.partner);
  assert.equal(e.ready,false);
  step(g,35);
  assert.equal(e.partner,null);
  assert.equal(g.score.hunts,1);
  assert(h.x<b.x-18);
  assert.equal(g.effects.filter(e=>e.cue==='smack'&&e.value===12).length,1);
});

test('a meal in flight postpones the molt until the existing tail and ember have fired once', () => {
  const g=empty(19),h=g.hero;
  h.level=1;h.parts.tail=1;h.xp=nextFeast(h)-1;
  g.land.sites[2].awake=true;
  const fox=spawn(g,{x:h.x+75,y:h.y+35},'fox');
  fox.mode='rest';fox.timer=2;
  fruit(g,{x:h.x+16,y:h.y},'sun');
  step(g,1,{...east,pounce:true});
  assert(h.xp>=nextFeast(h));
  assert.equal(g.phase,'roam');
  for(let i=0;i<20&&g.phase==='roam';i++)step(g,1,east);
  assert.equal(g.phase,'molt');
  assert.equal(h.leap,0);
  assert.equal(fox.max-fox.hp,5);
  assert.equal(g.shots.filter(s=>s.hue==='#ff9437').length,1);
  assert.equal(g.effects.filter(e=>e.cue==='burst' && e.tint==='#ffdb70').length,1);
  evolve(g,g.options[0]);
  step(g,7,east);
  assert.equal(g.effects.filter(e=>e.cue==='burst' && e.tint==='#ffdb70').length,1);
  assert.equal(g.effects.filter(e=>e.cue==='spit' && e.tint==='#ff9437').length,1);
});

test('Snare binds walking and winding-up hunters but cannot cancel a guardian or an uncovered attack', () => {
  for (const mode of ['stalk','warn','rush','guard','uncovered']) {
    const g=empty(),h=g.hero;
    h.parts.hood=1; h.parts.tongue=1; h.still=mode==='uncovered'?0:.57;
    const enemy=spawn(g,{x:h.x+61,y:h.y},mode==='guard'?'boar':'fox');
    const expected = !enemy.boss && mode!=='uncovered';
    enemy.mode=mode==='uncovered'?'warn':mode;
    enemy.timer=.57;enemy.windup=.72;enemy.wait=1;
    enemy.target={...HOME};
    step(g,1);
    assert.equal(enemy.hp,enemy.max-4);
    assert.equal(enemy.mode==='dazed',expected);
    assert.equal(g.effects.filter(f=>f.cue==='bind').length,Number(expected));
    assert.equal(g.brambles.length,0);
    assert.equal(g.score.parries,0);
  }
});
test('a lethal covered snap leaves a single short-lived bramble for a second hunter', () => {
  for (const reaches of [true,false]) {
    const g=empty(),h=g.hero;
    h.parts.hood=1;h.parts.tongue=2;h.still=.92;
    const point={x:h.x+65,y:h.y}, victim=spawn(g,point,'fox');
    step(g,1);
    assert(victim.hp<=0);
    assert.equal(g.brambles.length,1);
    assert.equal(g.effects.filter(f=>f.cue==='sprout').length,1);
    h.tongue=8;
    const bird=spawn(g,point,'peep'), second=spawn(g,{x:point.x+(reaches?24:30),y:point.y},'mole');
    bird.mode=second.mode='rest';bird.timer=second.timer=5;
    step(g,6);
    assert.equal(g.brambles.length,Number(!reaches));
    assert.equal(second.mode==='dazed',reaches);
    assert.notEqual(bird.mode,'dazed');
    assert.equal(g.effects.filter(f=>f.cue==='bind').length,Number(reaches));
    step(g,150);
    assert.equal(g.brambles.length,0);
    assert.equal(g.effects.filter(f=>f.cue==='bind').length,Number(reaches));
  }
});
test('Briar rose breaks once and sends a complete radial fan of petal blades', () => {
  for(const linked of [false,true]) {
    const g=empty(),h=g.hero;
    h.parts.shell=1;h.parts.thorn=Number(linked);h.shield=true;
    g.shots.push(dart(),dart());
    step(g,1);
    assert.equal(h.hp,h.max);
    assert(!h.shield);
    assert.equal(g.effects.filter(f=>f.cue==='briar').length,Number(linked));
    const petals=g.shots.filter(s=>s.petal);
    assert.equal(petals.length, linked?12:0);
    assert(petals.every(s=>s.good&&s.damage===4&&s.credited));
    const radial=new Set(petals.map(s=>Math.round(Math.atan2(s.vy,s.vx)*60)));
    assert.equal(radial.size,petals.length);
    assert(Math.abs(petals.reduce((sum,s)=>sum+s.vx,0))<.01);
    assert(Math.abs(petals.reduce((sum,s)=>sum+s.vy,0))<.01);
  }
});
test('a Hunter entering range during an unannounced copied leap whispers once and flashes on release', () => {
  const g=empty(),e=g.echo=echoTrail({...blankBuild(),tongue:1});
  e.grace=0;
  e.tape=Array.from({length:e.length},(_,i)=>({
    x:HOME.x+(i<3?248:i<9?199:74),y:HOME.y,face:-1,pose:0,aim:0,leap:i<=8,running:true,
  }));
  step(g,3);
  assert(!g.effects.some(f=>f.cue==='whisper'));
  step(g,1);
  assert(g.effects.some(f=>f.cue==='whisper'));
  step(g,6);
  assert.equal(e.casts,1);
  assert.equal(g.effects.filter(f=>f.cue==='whisper').length,1);
  assert.equal(g.effects.filter(f=>f.cue==='flare').length,1);
});


test('a spent snare flowers, attracts peaceful visitors and opens a single patch of food', () => {
  const g=empty(),h=g.hero;
  h.parts.hood=1;
  const p={x:h.x+160,y:h.y};
  g.brambles.push({...p,ttl:.01});
  const a=spawn(g,{x:p.x+38,y:p.y},'hare');
  const b=spawn(g,{x:p.x+39,y:p.y},'peep');
  step(g,10);
  assert.equal(g.brambles.length,0);
  assert.equal(g.blooms.length,1);
  assert.equal(a.target,g.blooms[0]);
  assert.equal(b.target,g.blooms[0]);
  step(g,66);
  assert.equal(g.blooms.length,0);
  assert.equal(a.fed+b.fed,1);
  assert.equal(g.effects.filter(e=>e.cue==='cache').length,1);
  assert.deepEqual(g.fruits.map(f=>f.kind).sort(),['pear','pear','plum']);
  assert.equal(g.score.hunts,0);
});
test('predators still scare a grazer away from a bloom and an abandoned plant ripens once', () => {
  const g=empty(),h=g.hero;
  h.parts.hood=1;
  const p={x:h.x+220,y:h.y};
  g.brambles.push({...p,ttl:.01});
  step(g,1);
  const bird=spawn(g,{x:p.x+34,y:p.y},'peep');
  const fox=spawn(g,{x:p.x-10,y:p.y},'fox');
  fox.mode='rest';fox.timer=2;
  step(g,10);
  assert.equal(bird.mode,'flee');
  assert.notEqual(bird.target,g.blooms[0]);
  g.beasts.length=0;
  step(g,540);
  assert.equal(g.blooms.length,0);
  assert.deepEqual(g.fruits.map(f=>f.kind),['pear']);
});


test('Hunter announces a landing beyond the harmless fade but leaves safe landings silent', () => {
  for (const [grace,armed] of [[.15,true],[.23,false]]) {
    const g=empty(),e=g.echo=echoTrail({...blankBuild(),tongue:1});
    e.grace=grace;
    e.tape=Array.from({length:e.length},(_,i)=>({
      x:HOME.x+157-Math.min(i,10)*5,y:HOME.y,face:-1,pose:0,aim:0,leap:i<=9,running:true,
    }));
    step(g,1);
    assert.equal(g.effects.some(f=>f.cue==='whisper'),armed);
    assert.equal(e.casts,0);
    step(g,10);
    assert.equal(g.effects.filter(f=>f.cue==='whisper').length,Number(armed));
    assert.equal(e.casts,Number(armed));
  }
});


test('the Lantern trail places six dry, spaced camps without changing the ordinary grove', () => {
  for (const seed of [1,11,55,137,314,2718,4093,1143083303]) {
    const ordinary=createGame(seed),g=createGame(seed,null,null,true),p=g.lantern;
    assert(!ordinary.lantern && !ordinary.echo && p && !g.echo);
    assert.equal(g.comet.stage,'gone');
    assert.equal(p.kits.length,2);
    assert.deepEqual(g.fruits,ordinary.fruits);
    assert.deepEqual(g.beasts,ordinary.beasts);
    addKits(p,g.land);addKits(p,g.land);addKits(p,g.land);
    assert.equal(p.kits.length,6);
    for(const kit of p.kits){
      assert(!wet(g.land,kit.x,kit.y));
      assert(g.land.sites.every(q=>sq(kit,q)>96**2));
      assert(p.kits.every(q=>q===kit||sq(kit,q)>191**2));
    }
    assert.notEqual(nextKit(p,HOME),nextKit(p,HOME,true));
  }
});

test('three sparks light one shelter after a deliberate pause, interrupted tending resets', () => {
  const path=createGame(55,null,null,true).lantern, k=nextKit(path,HOME);
  const events=[];
  const signal=cue=>events.push(cue);
  assert.equal(spark(path,k),'spark');assert.equal(spark(path,k),'spark');
  for(let i=0;i<60;i++)tend(path,k,true,dt,signal);
  assert.equal(path.tending,0);
  assert.equal(spark(path,k),'charge');assert.equal(spark(path,k),undefined);
  for(let i=0;i<20;i++)tend(path,k,true,dt,signal);
  assert(path.tending>0 && path.tending<TEND_TIME);
  tend(path,k,false,dt,signal);
  assert.equal(path.tending,0);
  for(let i=0;i<25;i++)tend(path,k,true,dt,signal);
  tend(path,{x:k.x+KIT_RING+1,y:k.y},true,dt,signal);
  assert.equal(path.tending,0);
  for(let i=0;i<75;i++)tend(path,k,true,dt,signal);
  assert.equal(events.filter(e=>e==='tend').length,1);
  assert(k.lit&&!k.gold&&path.lit===1&&!path.origin&&path.sparks===0);
  assert.equal(shelter(path,{x:k.x+80,y:k.y}),k);
  assert.equal(shelter(path,{x:k.x+84,y:k.y}),undefined);
  assert.notEqual(nextKit(path,k),k);
});

test('golden light uses displacement, keeps its charge and grants one shield and one redraw', () => {
  const g=createGame(137,null,null,true),h=g.hero,p=g.lantern,k=nextKit(p,h);
  g.beasts=[];g.fruits=[];g.forage=g.call=1e5;
  const count=g.rerolls;
  h.hp=2;
  for(let i=0;i<3;i++)spark(p,h);
  const events=[];
  for(let i=0;i<80;i++)tend(p,{x:h.x+(i%2?22:-22),y:h.y},false,dt,e=>events.push(e));
  assert.equal(p.reach,22);
  tend(p,{x:h.x+CROSSING+5,y:h.y},false,dt,e=>events.push(e));
  tend(p,h,false,dt,e=>events.push(e));
  assert.equal(p.reach,CROSSING);assert.equal(events.filter(e=>e==='gild').length,1);
  h.x=k.x;h.y=k.y;
  step(g,45);
  assert(k.lit&&k.gold&&h.shield);assert.equal(g.rerolls,count+1);assert.equal(h.hp,3);
  assert.deepEqual(g.effects.find(e=>e.cue==='tend')?.resident,{coat:k.coat,gold:true});
  assert.equal(shelter(p,{x:k.x+113,y:k.y}),k);
  step(g,60);
  assert.equal(p.gold,1);assert.equal(g.rerolls,count+1);
  const hunter=spawn(g,{x:k.x+50,y:k.y},'fox');
  step(g,12);assert.equal(hunter.mode,'flee');
});

test('the first three meals light the wick, and each dawn introduces one more pair', () => {
  const g=createGame(137,null,null,true),p=g.lantern;
  g.beasts=[];g.fruits=[];g.forage=g.call=1e5;
  for(let i=0;i<3;i++)fruit(g,g.hero,'sun');
  step(g,2);
  assert.equal(p.sparks,3);
  assert.equal(g.phase,'molt');
  evolve(g,g.options[0]);
  for(let i=1;i<=2;i++){
    callGuardian(g);g.timer=.001;
    step(g,15);
    assert.equal(g.day,i);
    assert.equal(g.flight,null);
    assert.equal(p.kits.length,2+i*2);
  }
});


test('a lit shelter welcomes one peaceful visitor and shares one meal', () => {
  const g=createGame(55,null,null,true), p=g.lantern, lamp=p.kits[0];
  g.beasts=[];g.fruits=[];g.forage=g.call=1e4;
  lamp.lit=true;lamp.gold=true;p.lit=p.gold=1;
  const a=spawn(g,{x:lamp.x-29,y:lamp.y},'peep');
  const b=spawn(g,{x:lamp.x+63,y:lamp.y},'snail');
  step(g,114);
  assert.equal(a.fed+b.fed,1);
  assert(lamp.visitor && lamp.heart>0);
  assert.equal(g.fruits.filter(f=>f.kind==='plum').length,1);
  assert.equal(g.score.fruit,0);
  assert.equal(p.sparks,0);
});


test('a fresh pair resets a completed watch crossing and preserves an unfinished one', () => {
  for(const finished of [false,true]) {
    const g=createGame(55,null,null,true),p=g.lantern;
    g.beasts=[];g.fruits=[];g.forage=g.call=1e4;
    p.kits[0].lit=true;p.kits[1].lit=finished;
    p.lit=finished?2:1;
    for(let i=0;i<3;i++)spark(p,{x:g.hero.x-CROSSING,y:g.hero.y});
    const pickup=p.origin;
    callGuardian(g);g.timer=.001;
    step(g,15);
    assert.equal(g.day,1);assert.equal(p.kits.length,4);
    assert.equal(p.sparks,3);
    assert.equal(p.reach,finished?0:CROSSING);
    if(finished)assert.deepEqual(p.origin,{x:g.hero.x,y:g.hero.y});
    else assert.equal(p.origin,pickup);
  }
});


test('kit voices retain their registers and direct calls up or down, with a bell for gold', () => {
  const tones=(coat,dir,awake=false,gold=false) => {
    const taps=[];
    kitVoice(coat, dir, awake, gold, (...event)=>taps.push(event), ()=>{});
    return taps;
  };
  assert.equal(new Set([0,1,2].map(i=>tones(i,0)[0][0])).size,3);
  for(const coat of [0,1,2]){
    const [a,b]=tones(coat,1)[0], [x,y]=tones(coat,-1)[0];
    assert(a<b && x>y);
    assert(tones(coat,0,true,true).length>tones(coat,0,true).length);
  }
});


function returnedHome(family,settle=true) {
  const g=createGame(137,null,null,false,true),h=g.hero;
  g.beasts=[];g.fruits=[];g.forage=g.call=1e6;
  g.comet.stage='gone';
  const site=g.land.sites.find(s=>school(s)===family);
  const names=allParts.filter(k=>traits[k].family===family);
  for(const key of [names[0],names[0],names[1]]) {
    g.phase='molt';g.options=[key];evolve(g,key);
  }
  site.awake=true;
  Object.assign(h,{x:site.x,y:site.y});
  assert(offered(g,site));
  if(settle) {
    step(g,Math.ceil(REST_TIME/dt)+5);
    assert.equal(g.wild.form,family);
    g.fruits=[];g.shots=[];g.effects=[];
  }
  return g;
}
test('a post-spring grove offers one wild form at the home of a rank-three family',()=>{
  assert.equal(createGame(44).wild,null);
  assert.equal(createGame(44,null,blankBuild(),false,true).wild,null);
  assert.equal(createGame(44,null,null,true,true).wild,null);
  const g=returnedHome('Hunter',false),h=g.hero;
  const site=g.land.sites.find(s=>school(s)==='Hunter');
  assert.equal(g.wild.formsReady,1);
  step(g,33);
  assert(g.wild.rest>0 && !g.wild.form);
  step(g,1,east);
  assert.equal(g.wild.rest,0);
  step(g,84);
  assert.equal(g.wild.form,'Hunter');
  assert.equal(g.effects.filter(e=>e.cue==='change').length,1);
  assert(!offered(g,site));
  h.parts.hood=2;h.parts.glow=1;callHome(g);
  const orchard=g.land.sites[0];orchard.awake=true;
  Object.assign(h,{x:orchard.x,y:orchard.y});step(g,90);
  assert.equal(g.wild.form,'Hunter');
});
test('Foxfire requires a return pass through the last real takeoff',()=>{
  const g=returnedHome('Hunter'),h=g.hero,w=g.wild;
  Object.assign(h,HOME);
  step(g,1,{...east,pounce:true});step(g,18);
  assert(w.print && sq(w.print,HOME)<1);
  const x=w.print.x;
  step(g,38);
  const target=spawn(g,{x,y:h.y+43},'fox');
  target.mode='rest';target.timer=10;
  const health=target.hp;
  step(g,1,{x:-1,y:0,pounce:true});step(g,23);
  assert.equal(w.count,1);assert(target.hp<health);
  assert.equal(g.effects.filter(e=>e.cue==='ignite').length,1);
  assert(w.print.x>x+30);
  step(g,239);
  assert.equal(w.print,null);
});
test('River kite turns a dart in a moving wake, leaving the bow exposed',()=>{
  const g=returnedHome('Skipper'),h=g.hero,w=g.wild;
  Object.assign(h,HOME);
  step(g,1,{...east,pounce:true});step(g,12,east);
  assert(w.feather && w.feather.x>h.x);
  step(g,35,east);assert(w.ride>0 && !w.feather);
  const bolt=(x)=>({id:34,x,y:h.y,vx:0,vy:0,life:1,good:false,hue:'#f00',damage:1});
  const astern=bolt(h.x-19),ahead=bolt(h.x+32);
  g.shots.push(astern,ahead);
  step(g,1,east);
  assert(astern.good && astern.credited);
  assert.equal(ahead.good,false);
  assert.equal(g.score.parries,0);
  g.shots.length=0;step(g,30);
  const stillBolt=bolt(h.x-22);
  g.shots.push(stillBolt);step(g,1);assert(!stillBolt.good);
});
test('Ironbark absorbs one hit before the ordinary shield and needs displacement to regrow',()=>{
  const g=returnedHome('Keeper'),h=g.hero,w=g.wild;
  h.shield=true;h.invincible=0;
  step(g,25);
  const dart=()=>g.shots.push({id:3,x:h.x,y:h.y,vx:0,vy:0,life:1,good:false,hue:'',damage:1});
  dart();step(g,1);
  assert(h.shield && w.stump);
  assert.equal(w.count,1);
  step(g,40);dart();step(g,1);
  assert.equal(h.shield,false);
  for(let i=0;i<90;i++){
    h.x=w.stump.x+(i%2?36:-36);
    step(g,1);
  }
  assert(w.stump && w.root===0);
  h.x=w.stump.x+ROOT_TRAVEL+5;
  step(g,30);assert(!w.stump && w.root>0);
});
test('a Sunseed flower belongs to either a leaping player or the first grazer',()=>{
  for(const leap of [true,false]) {
    const g=returnedHome('Gatherer'),h=g.hero;
    Object.assign(h,HOME);
    h.xp=0;
    for(let i=0;i<6;i++)fruit(g,h,'sun');
    step(g,3);
    const patch=g.blooms.find(p=>p.sun);
    assert(patch);assert.equal(g.wild.meals,0);
    if(g.phase==='molt')evolve(g,g.options[0]);
    if(leap){
      step(g,1,{...east,pounce:true});step(g,3);
      assert.equal(g.shots.filter(s=>s.petal).length,7);
    }else{
      h.x-=105;
      const grazer=spawn(g,patch,'peep');step(g,44);
      assert.equal(grazer.fed,1);
      assert(g.fruits.some(f=>f.kind==='rose'));
    }
    assert.equal(g.wild.count,1);
    assert.equal(g.blooms.length,0);
  }
});


test('the moving wick reaches the lantern glass and the grown arch stays raised when a visitor arrives',()=>{
  const g=createGame(137,null,null,true),h=g.hero,p=g.lantern;
  for(const k of p.kits) {
    p.near=k;p.tending=TEND_TIME;
    assert.deepEqual(wickPoint(p,h,0,1),{x:k.x+(k.number%2?21:-21),y:k.y-31});
    assert.equal(lampRise(k),0);
    k.lit=k.gold=true;
    k.joy=1.45;
    assert.equal(lampRise(k),0);
    k.joy=.88;assert.equal(lampRise(k),24);
    k.joy=0;assert.equal(lampRise(k),24);
  }
});


test('combat balance prioritizes sequential threats while quiet interactions stay at full gain',()=>{
  const balance=new BattleBalance();
  assert.equal(layer('ready'),'signals');
  assert.equal(layer('counter'),'contacts');
  assert.equal(layer('decoy'),'details');
  for(const cue of ['kit','spark','bite','charge','kit','tend','share'])balance.hear(cue,.1,.92);
  assert.equal(balance.level(.11),1);
  assert(interval('ready')<.2 && interval('warning')<.2);
  for(const cue of ['burst','decoy','dash','spit','smack','burst','dash'])balance.hear(cue,.17,.92);
  assert(balance.level(.18)<=.60);
  balance.hear('ready',.19,1);
  assert(balance.level(.26)<=.49);
  assert.equal(balance.level(1.8),1);
  assert.equal(clusterGain('smack',3,4),1);
  assert(clusterGain('smack',.12,4)>clusterGain('spit',.12,4));
});


function boughFixture(offset=34) {
  const g=empty();
  const tree={type:'tree',biome:2,variant:2,x:g.hero.x+offset,y:g.hero.y};
  g.orchard=ripen({...g.land,props:[tree]});
  const branch=g.orchard.get(tree);
  return {g,tree,branch};
}
test('fruiting trees wait for first dawn, move with their weather and lose their crop before winter',()=>{
  const g=empty();
  assert.equal(g.orchard.size,0);
  callGuardian(g);g.timer=0;step(g,1);
  assert.equal(g.day,1);
  assert(g.orchard.size>8);
  const tree=g.orchard.keys().next().value;
  const trace=['rain','fair','wind'].map(sky=>Array.from({length:180},(_,i)=>crownLean(tree,sky,i*.1)));
  for(const samples of trace){
    assert(samples.every(n=>Number.isInteger(n)&&Math.abs(n)<=2));
    assert(new Set(samples).size>=2);
  }
  const sum=a=>a.reduce((n,q)=>n+q,0);
  assert(sum(trace[0])<sum(trace[1])&&sum(trace[1])<sum(trace[2]));
  g.phase='won';g.day=3;g.land.sites.forEach(s=>s.awake=true);
  assert(enterWinter(g));assert.equal(g.orchard.size,0);
});
test('one pounce shakes a bough once, with food available to wildlife only after the bounce',()=>{
  const {g,branch}=boughFixture();
  assert.equal(branch.kind,'plum');
  const hanging=fruitPose(branch,0);
  assert(hanging.height>=13);
  step(g,1,{...east,pounce:true});step(g,9,east);
  assert.equal(g.effects.filter(e=>e.cue==='shake').length,1);
  assert.equal(g.fruits.length,0);assert(branch.elapsed>0);
  g.hero.x-=190;
  step(g,32);
  assert.equal(g.orchard.size,0);assert.equal(g.fruits.length,1);
  const f=g.fruits[0];
  assert.equal(f.x,branch.landing.x);assert.equal(f.y,branch.landing.y);
  assert.equal(f.kind,branch.kind);
  step(g,106); // Fresh windfalls keep the same grace period as ordinary fruit.
  const b=spawn(g,f,'hare');
  step(g,45);
  assert.equal(b.fed,1);assert.equal(g.fruits.length,0);assert.equal(g.score.fruit,0);
  assert.equal(g.effects.filter(e=>e.cue==='drop').length,1);
});
test('Thunder tail, orchard bells and an unassisted rush can knock down fruit without awarding a counter',()=>{
  for(const method of ['tail','bell','rush']) {
    const {g,tree,branch}=boughFixture(method==='tail'?105:68);
    if(method==='tail'){
      g.hero.parts.tail=1;step(g,1,{...east,pounce:true});step(g,12,east);
    }else if(method==='bell'){
      const bell=g.land.sites[0];bell.awake=true;bell.elapsed=5.997;step(g,1);
      assert(g.chime>0);
    }else{
      const b=spawn(g,{x:tree.x+12,y:tree.y},'fox');
      Object.assign(b,{mode:'rush',attack:'rush',target:tree,timer:.02});step(g,1);
    }
    assert(branch.elapsed>=0,method);
    assert.equal(g.score.parries,0);assert.equal(g.freeze,0);
  }
});
test('branch fruit lands on a stable point and cannot be collected twice',()=>{
  const {g,tree,branch}=boughFixture();
  const when=[];
  assert.equal(shake(g.orchard,tree,1,b=>when.push(b)),1);
  assert.equal(shake(g.orchard,tree,1,b=>when.push(b)),0);
  const dropped=[];
  fall(g.orchard,FALL_TIME,b=>dropped.push(b));
  fall(g.orchard,FALL_TIME,b=>dropped.push(b));
  assert.deepEqual(when,[branch]);assert.deepEqual(dropped,when);
  assert.deepEqual(fruitPose(branch,0),{...branch.landing,height:2});
});


test('a first weir visitor gives one real ride and no permanent wild form or second feather',()=>{
  const g=empty(),h=g.hero,s=g.land.sites[1];
  assert(g.kite);assert.equal(g.wild,null);
  h.x=s.x-29;h.y=s.y;
  step(g,1,{...east,pounce:true});
  assert(s.awake);assert(g.kite.aim);
  g.fruits.length=0;
  step(g,14,east);
  assert.equal(g.kite.feather,null);
  step(g,6,east);
  assert(g.kite.feather || g.kite.ride>0);
  step(g,14,east);
  assert(g.kite.ride>1.9);assert.equal(g.kite.feather,null);
  assert(g.hero.vx>135);
  assert.equal(g.effects.filter(e=>e.cue==='wing').length,1);
  assert.equal(g.effects.filter(e=>e.cue==='surf').length,1);
  assert(inWake(g.kite,h,{x:h.x-25,y:h.y}));
  assert(!inWake(g.kite,h,{x:h.x+25,y:h.y}));
  g.fruits.length=0;
  step(g,176);
  assert.equal(g.kite,null);assert.equal(g.wild,null);
});
test('a missed feather fades, while later groves save the ride for a chosen form',()=>{
  const g=empty(),s=g.land.sites[1];
  const k=weirBird(s),h=g.hero,heard=[];
  takeFlight(k,h);
  let done=false;
  for(let i=0;i<270;i++)done=visit(k,h,dt,c=>heard.push(c));
  assert(done);assert.equal(k.feather,null);assert.equal(k.ride,0);
  assert.deepEqual(heard,['wing']);
  assert.equal(createGame(9,null,null,false,true).kite,null);
  assert.equal(createGame(9,null,null,true).kite,null);
  assert.equal(createGame(9,null,h.parts).kite,null);
});


test('the first dawn opens four deeper traits, with a fresh choice and room for a family promise',()=>{
  for(const seed of [9,19,37,55,76,137,314,2718]){
    const g=empty(seed);
    g.hero.xp=nextFeast(g.hero);step(g,1);
    assert.equal(g.options.length,3);assert(!g.options.some(p=>dawnTraits.includes(p)));
    evolve(g,g.options[0]);g.day=1;
    g.hero.xp=nextFeast(g.hero);step(g,1);
    assert(g.options.some(p=>dawnTraits.includes(p)));
    const shown=g.options.slice();reroll(g);
    assert(g.options.every(p=>!shown.includes(p)));
    evolve(g,g.options[0]);
    g.comet.reward='pending';g.hero.xp=nextFeast(g.hero);step(g,1);
    assert.equal(g.options.length,3);
    assert(g.options.every(p=>traits[p].family===school(g.comet.to)));
  }
});
test('a silk hook stretches to a single cut and a Glass spinner stores the snapped thread',()=>{
  const g=empty(),h=g.hero;
  h.parts.thread=h.parts.scale=1;
  const fox=spawn(g,{x:h.x+106,y:h.y},'fox');
  Object.assign(fox,{mode:'rest',timer:6,hp:30,max:30});
  step(g,12,{...east,pounce:true});
  assert.equal(g.dawn.thread,fox);
  assert.equal(fox.hp,30);
  step(g,62,{...still,x:-1});
  assert.equal(g.dawn.thread,null);assert.equal(fox.hp,20);
  assert.equal(g.effects.filter(e=>e.cue==='tear').length,1);
  assert.equal(g.dawn.darts,1);
  assert.equal(g.score.parries,0);
  step(g,1,{...east,pounce:true});
  assert.equal(g.dawn.darts,0);
  assert.equal(g.shots.filter(s=>s.good && s.damage===8).length,1);
});
test('a double silk hook stuns nearby hunters once, a dead captive cannot fuel a scale',()=>{
  for(const alive of [false,true]){
    const g=empty(),h=g.hero;
    h.parts.thread=2;h.parts.scale=1;
    const a=spawn(g,{x:h.x+124,y:h.y},'fox'),b=spawn(g,{x:h.x+140,y:h.y},'fox');
    for(const target of [a,b])Object.assign(target,{hp:37,max:37,mode:'rest',timer:4});
    g.dawn.thread=a;g.dawn.slack=1;
    if(!alive)a.hp=0;
    step(g,1);
    assert.equal(g.dawn.thread,null);assert.equal(g.dawn.darts,Number(alive));
    assert.equal(b.hp,alive?31:37);
    if(alive)assert.equal(b.mode,'dazed');
  }
});
test('Mirror scales hold their capacity, launch real shots, and keep a pounce counter first',()=>{
  const g=empty(),h=g.hero;
  h.parts.scale=2;
  const shot=id=>({id,x:h.x+9,y:h.y,vx:-12,vy:0,life:1,good:false,hue:'#fff',damage:1});
  g.shots.push(shot(1),shot(2));step(g,1);
  assert.equal(g.dawn.darts,2);assert.equal(h.hp,6);assert.equal(g.shots.length,0);
  g.shots.push(shot(3));step(g,1);
  assert.equal(h.hp,5);assert.equal(g.dawn.darts,2);
  g.freeze=0;g.shots.push(shot(4));step(g,1,{...east,pounce:true});
  assert.equal(g.dawn.darts,0);assert.equal(g.score.parries,1);
  assert.equal(g.shots.filter(s=>s.good&&s.damage===8&&s.facet).length,2);
  assert.equal(g.shots.filter(s=>s.good&&s.damage===7).length,1);
});
test('Spring heels wind on real running distance and restore just one landing',()=>{
  const g=empty(),h=g.hero;
  h.parts.heel=1;h.x=WIDTH-30;
  step(g,200,east);
  assert.equal(g.dawn.coil,0);
  const west={...still,x:-1};
  step(g,206,west);
  assert.equal(g.dawn.coil,1);assert.equal(g.effects.filter(e=>e.cue==='primed').length,1);
  step(g,1,{...west,pounce:true});step(g,11,west);
  assert.equal(h.recharge,0);assert(g.dawn.coil<.02);
  step(g,1,{...west,pounce:true});step(g,11,west);
  assert(h.recharge>.3);assert(g.dawn.coil<.04);
  assert.equal(g.effects.filter(e=>e.cue==='spring').length,1);
});
test('a scent is a real buried cache and Leapfrog winds the heels on the digging pounce',()=>{
  for(const rank of [1,2]){
    const g=empty(),h=g.hero;
    take(g,'snout');h.parts.snout=rank;h.parts.heel=1;
    assert(g.dawn.pantries.length>=14);
    step(g,1);assert(g.dawn.scent);
    const pantry={x:h.x+38,y:h.y};
    g.dawn.scent=null;g.dawn.pantries=[pantry];
    step(g,20);assert.equal(g.dawn.scent,pantry);assert.equal(g.fruits.length,0);
    step(g,1,{...east,pounce:true});step(g,11,east);
    assert.equal(g.dawn.pantries.length,0);assert.equal(g.dawn.scent,null);
    assert.equal(g.effects.filter(e=>e.cue==='dig').length,1);
    assert.equal(g.fruits.length+g.score.fruit,rank===2?5:4);
    assert.equal(g.effects.filter(e=>e.cue==='spring').length,1);
    assert.equal(h.recharge,0);
  }
});


test('a credited takedown plants a short-lived knot, with one pull through the line and no second hunt',()=>{
  for(const credit of [false,true]){
    const g=empty(),h=g.hero,d=g.dawn;
    h.parts.thread=1;h.parts.scale=1;
    const fox=spawn(g,{x:h.x+45,y:h.y},'fox');
    Object.assign(fox,{mode:'rest',timer:5,hp:1});
    d.thread=fox;d.slack=3;
    g.shots.push({x:fox.x,y:fox.y,vx:0,vy:0,id:42,good:true,life:1,hue:'#ffcf89',damage:4,credited:credit});
    step(g,1);
    assert.equal(g.score.hunts,Number(credit));assert.equal(d.thread,null);assert.equal(!!d.knot,credit);
    const passing=spawn(g,{x:h.x+20,y:h.y},'fox');
    const aside=spawn(g,{x:h.x+20,y:h.y+40},'fox');
    for(const b of [passing,aside])Object.assign(b,{hp:26,max:26,mode:'rest',timer:4});
    h.x-=52;step(g,8);
    assert.equal(passing.hp,credit?16:26);assert.equal(aside.hp,26);
    assert.equal(d.knot,null);assert.equal(d.darts,Number(credit));
    assert.equal(g.score.hunts,Number(credit));
  }
});


test('independent flanks keep their own warning and one attack cannot fill the mix',()=>{
  const warnings=new WarningQueue();
  assert.equal(warnings.admit(1,{x:10,y:10}),0);
  assert.equal(warnings.admit(1,{x:20,y:21}),-1);
  assert.equal(warnings.admit(1,{x:70,y:-75}),1);
  assert.equal(warnings.admit(1.03,{x:70,y:60}),2);
  assert.equal(warnings.admit(1.08,{x:140,y:130}),-1);
  assert.equal(warnings.admit(1.2,{x:20,y:21}),0);
});


test('every predator windup shares its onset and keeps a distinct response within the forecast',()=>{
  const gestures=new Set();
  for(const kind of ['fox','newt','spitter','mole','bat','heron','stag']) {
    const calls=[];
    const tone=(...args)=>calls.push(['tone',...args]);
    const air=(...args)=>calls.push(['air',...args]);
    windup(kind,tone,air,.058);
    assert.deepEqual(calls[0],['tone',337,503,.153,.253,.058,'triangle']);
    assert(calls.length<=5);
    for(const [,f0,f1,duration,gain,at] of calls) {
      assert(f0>0&&f1>0&&duration>0&&gain>0);
      assert(at>=.058&&at+duration<.29);
    }
    gestures.add(JSON.stringify(calls));
  }
  assert.equal(gestures.size,7);
});

test('understory keeps its distance from collision geometry and lower tree trunks',()=>{
  for(const seed of [25,137,314,1143083303]){
    const props=createGame(seed).land.props;
    const bushes=props.filter(p=>p.type==='shrub'&&sq(p,HOME)>=186**2);
    assert(bushes.length>45);
    for(const p of bushes)for(const q of props){
      if(q===p)continue;
      if(q.type==='shrub'&&sq(q,HOME)>=186**2)assert(sq(p,q)>=39**2);
      if(q.type==='stone'||q.type==='log')assert(sq(p,q)>=26**2);
      if(q.type==='tree'||q.type==='fungus')assert(sq(p,q)>=30**2);
    }
  }
});


function foamLane({player=true,ice=false,water=true,shell=false,storm=false,offset=50}={}) {
  const g=empty(),h=g.hero;
  g.winter=ice;g.land.props=[];g.land.terrain.fill(water?-12:20);
  h.swimming=water&&!ice;
  if(shell)h.parts.shell=1;
  if(storm)h.parts.tail=h.parts.fin=1;
  const b=spawn(g,{x:h.x+offset,y:h.y},'snail');
  launch(g,b,east,player);step(g,18);
  return g;
}
test('only player-launched Thimbles leave sheltered wet tracks and each end recedes in turn',()=>{
  for (const opt of [{player:false},{water:false}]) {
    const empty=foamLane(opt);assert.equal(empty.crossings.length,0);
    assert(!empty.effects.some(e=>e.cue==='spray'));
  }
  const g=foamLane(),lane=g.crossings[0];
  const start=lane.line[0];
  assert.equal(g.effects.filter(e=>e.cue==='spray').length,1);
  assert(lane.line.length>=8&&lane.line.length<=10);
  assert(crossingAt(g,start));assert(!crossingAt(g,{x:start.x,y:start.y+14}));
  step(g,Math.ceil(RIPPLE_TIME/dt));
  assert(!crossingAt(g,start));assert(crossingAt(g,lane.line.at(-1)));
  step(g,90);assert.equal(g.crossings.length,0);
});

test('Thimble tracks catch exactly their share of spore volleys without credit or hit stop',()=>{
  for(const [shell,storm,count] of [[false,false,1],[false,true,3],[true,false,3],[true,true,5]]){
    const g=foamLane({shell,storm}),lane=g.crossings[0],p=lane.line[2];
    for(let i=0;i<=count;i++)g.shots.push({id:i,x:p.x,y:p.y,vx:0,vy:.2,good:false,hue:'red',life:2,damage:1});
    step(g,1);
    assert.equal(g.shots.length,1);assert.equal(lane.blocks,0);
    assert.equal(g.effects.filter(e=>e.cue==='fizz').length,count);
    assert.equal(g.score.parries,0);assert.equal(g.score.hunts,0);assert.equal(g.freeze,0);
    assert(crossingAt(g,p));
  }
});

test('a finished passage assists a swimmer and grips the ice even after the last glint',()=>{
  for(const ice of [true,false]){
    const a=foamLane({ice,offset:0}),b=foamLane({ice,offset:0});
    b.crossings.length=0;
    a.crossings[0].blocks=0;
    if(ice)a.hero.vx=b.hero.vx=100;
    step(a,6,ice?still:east);step(b,6,ice?still:east);
    assert(ice?a.hero.vx<b.hero.vx*.48:a.hero.vx>b.hero.vx*1.65);
  }
});

test('a real pounce or empty Mirror scale takes priority where a shell wake overlaps the player',()=>{
  for(const pounce of [true,false]){
    const g=foamLane({offset:0}),h=g.hero;
    h.parts.scale=1;
    g.shots.push({id:1,x:h.x+6,y:h.y,vx:0,vy:0,good:false,hue:'red',life:1,damage:1});
    step(g,1,{...east,pounce});
    assert.equal(g.score.parries,Number(pounce));
    assert.equal(g.dawn.darts,Number(!pounce));
    assert.equal(g.crossings[0].blocks,1);
  }
});


function shallowFixture(){
  const g=empty(),h=g.hero;
  g.day=1;g.land.props=[];g.land.terrain.fill(-3);
  h.swimming=true;
  const bird=spawn(g,{x:h.x+70,y:h.y},'heron');
  bird.wait=0;bird.timer=0;
  return {g,bird,h};
}
test('two Needlebills arrive after the opening guardian and leave before winter',()=>{
  for(const seed of [137,55,2718,314,71,25,1143083303]){
    const g=empty(seed);
    const perches=fishingGrounds(g.land);
    assert.equal(perches.length,2);
    assert(!g.beasts.some(b=>b.kind==='heron'));
    g.timer=.001;step(g,1);g.timer=.001;step(g,1);
    assert.equal(g.day,1);
    const birds=g.beasts.filter(b=>b.kind==='heron');
    assert.deepEqual(birds.map(b=>b.perch),perches);
    assert(perches.every(p=>wet(g.land,p.x,p.y)));
    assert(sq(perches[0],perches[1])>=312**2);
    g.phase='won';g.day=3;
    for(const site of g.land.sites)site.awake=true;
    assert(enterWinter(g));
    assert(!g.beasts.some(b=>b.kind==='heron'));
  }
});
test('a quiet swimmer or finned paddler can pass the bird, a splash locks a point in the water',()=>{
  const {g,h,bird}=shallowFixture();
  assert.equal(fish(g,bird),null);
  h.vx=65;
  assert.equal(fish(g,bird),h);
  h.parts.fin=1;
  assert.equal(fish(g,bird),null);
  h.leap=.12;assert.equal(fish(g,bird),h);
  g.land.terrain.fill(5);assert.equal(fish(g,bird),null);
  g.land.terrain.fill(-3);h.leap=0;h.parts.fin=0;
  step(g,8,east);
  assert.equal(bird.mode,'warn');
  assert.equal(bird.attack,'jab');
  const locked={...bird.target},base={x:bird.x,y:bird.y};
  step(g,30,{x:0,y:1,pounce:false});
  assert.deepEqual(bird.target,locked);
  step(g,31,{x:0,y:1,pounce:false});
  assert.equal(h.hp,6);assert.equal(bird.mode,'rest');
  assert.equal(sq(bird,base),0);
});
test('a Needlebill only harms the ring at the end of its thrust',()=>{
  for(const d of [0,BILL_RADIUS-1,BILL_RADIUS+1,48]){
    const {g,bird,h}=shallowFixture();
    Object.assign(bird,{mode:'rush',attack:'jab',target:{x:h.x+d,y:h.y},timer:THRUST});
    step(g,7);assert.equal(h.hp,6);
    step(g,4);assert.equal(h.hp,d<BILL_RADIUS?5:6);assert.equal(bird.mode,'rest');
  }
});
test('pouncing through the gold tip counters without body contact, a wake can carry the hit instead',()=>{
  const {g,bird,h}=shallowFixture();
  Object.assign(bird,{mode:'warn',attack:'jab',target:{x:h.x,y:h.y},timer:.18});
  step(g,1,{...east,pounce:true});
  assert.equal(g.score.parries,1);assert(bird.hp<=0);assert.equal(g.score.hunts,1);assert.equal(h.hp,6);
  const pond=foamLane({offset:4}), p=pond.crossings[0].line[0];
  const visitor=spawn(pond,{x:p.x-53,y:p.y},'heron');
  visitor.wait=0;
  const lead=fish(pond,visitor);assert(lead && crossingAt(pond,lead));
  Object.assign(visitor,{mode:'rush',attack:'jab',target:{x:p.x,y:p.y},timer:dt});
  step(pond,1);assert.equal(pond.hero.hp,6);
  assert.equal(visitor.hp,visitor.max-7);assert.equal(visitor.mode,'dazed');
  assert.equal(pond.crossings[0].blocks,0);assert.equal(pond.score.parries,0);
  assert.equal(visitor.gifted,true);
});


test('watch records count survival and faster victories once, including across a winter extension',()=>{
  const archive={};
  const old={kind:'owl',seconds:5.677,defeated:true};
  const later={...old,seconds:7.21};
  const faster={...old,seconds:2.18};
  const survived={...old,defeated:false,seconds:35};
  assert(remember(archive,old));assert(!remember(archive,old));
  assert(remember(archive,survived));assert(!remember(archive,survived));
  assert(remember(archive,later));assert(remember(archive,faster));
  assert(old.record&&faster.record&&!later.record&&!survived.record);
  assert.deepEqual(archive.owl,{best:2.18,outlasted:1,defeated:3});
  assert.match(watchLabel(faster),/Nightkite defeated in 2.2 s · New best/);
  assert.match(archiveLabel(archive,'owl'),/3 defeated · 1 outlasted · Best 2.2 s/);
  const data=readArchive({...archive,boar:{best:'x',outlasted:0,defeated:3},fox:archive.owl,stag:null});
  assert.deepEqual(data,archive);
});
test('the same watch ledger reaches the winter finish with the first three memories intact',()=>{
  const g=empty();
  for (const site of g.land.sites)site.awake=true;
  for (const kind of ['boar','owl','toad','stag']) {
    if(kind==='stag')assert(enterWinter(g));
    g.freeze=0;g.timer=.001;step(g,1);assert.equal(g.boss.kind,kind);
    g.timer=.3;step(g,20);
    const last=g.watches.at(-1);
    assert.equal(last.kind,kind);
    assert.equal(last.defeated,false);
    assert(last.seconds>=.3 && last.seconds<.34);
  }
  assert.equal(g.watches.length,4);
  assert.equal(g.watches.length,g.score.avoided);
  assert.equal(g.phase,'won');
});


function tidal(seed=137) {
  const game=createGame(seed,null,null,false,true,true);
  game.beasts.length=game.fruits.length=0;
  game.call=game.forage=1e6;
  return game;
}
test('only a returning player can enter the tidal strand, with a new pair of visiting hunters at dawn',()=>{
  assert(!createGame(137,null,null,false,false,true).tide);
  assert(!createGame(137,null,blankBuild(),false,true,true).tide);
  assert(!createGame(137,null,null,true,true,true).tide);
  const g=createGame(137,null,null,false,true,true);
  assert(g.tide&&!g.wild&&!g.kite&&!g.echo&&!g.lantern);assert.equal(g.hero.hp,5);
  assert.equal(g.comet.stage,'gone');
  assert.equal(g.beasts.filter(b=>b.kind==='heron').length,2);
  g.timer=.001;step(g,1);g.timer=.001;step(g,1);
  assert.equal(g.day,1);assert.equal(g.flight,null);assert.equal(g.orchard.size,0);
  assert.equal(g.beasts.filter(b=>b.kind==='heron').length,4);
});
test('all four beds rise from dry sand and go underwater in the same direction as the painted wave',()=>{
  for(const seed of [137,55,19,25,314,2718,4467019,1143083303]){
    const g=tidal(seed),t=g.tide,l=g.land;
    assert.equal(t.clams.length,4);
    for(const q of t.clams) {
      assert(!wet(l,q.x,q.y));
      assert(sq(q,HOME)>155**2);
      assert(l.sites.every(s=>sq(s,q)>=104**2));
      assert(t.clams.every(other=>other===q||sq(other,q)>=228**2));
    }
    for(const n of [0,6,7.1,10.9,14.3,16,20,22,26.8,31.7,32,34]){
      advanceTide(t,l,n,dt);
      for(const q of t.clams) {
        assert.equal(q.submerged,t.rows[q.y>>2]>(q.x>>2));
        assert.equal(wet(l,q.x,q.y),q.submerged);
        if(n>=16&&n<=22)assert(q.submerged);
      }
      if(n===16)assert.deepEqual(l.terrain,t.high);
    }
    assert.deepEqual(l.terrain,t.low);
    assert.equal(t.stage,'low');
  }
});
test('a crest can move under a still swimmer and a completed seal survives the winter freeze',()=>{
  const g=tidal(),t=g.tide,h=g.hero,q=nextBed(t,h);
  Object.assign(h,{x:q.x,y:q.y});
  step(g,1);assert(!h.swimming);
  g.time=16;step(g,1);assert(h.swimming);
  g.time=32;step(g,1);assert(!h.swimming);
  for(const p of t.clams)assert(takePearl(t,p,'feet'));
  assert.equal(t.pearls,4);assert.equal(nextBed(t,h),null);
  g.day=3;g.phase='won';for(const site of g.land.sites)site.awake=true;
  assert(enterWinter(g));
  const before=g.land.terrain.slice();
  g.time=TIDE_PERIOD+16;step(g,2);
  assert.deepEqual(g.land.terrain,before);assert(!h.swimming);assert.equal(t.pearls,4);
});
test('pouncing opens only a dry shell and each pearl earns one redraw',()=>{
  for(const wet of [true,false]){
    const g=tidal(),t=g.tide,h=g.hero,q=t.clams[0];
    Object.assign(h,{x:q.x-17,y:q.y});
    if(wet)g.time=16;
    step(g,1,{...east,pounce:true});step(g,18,east);
    assert.equal(q.opened,!wet);assert.equal(t.pearls,wet?0:1);
    assert.equal(g.rerolls,wet?2:3);
    assert.equal(g.effects.filter(e=>e.cue==='pearl'&&e.value>0).length,wet?0:1);
  }
});
test('player rolls can crack a flooded shell and wildlife rolls never take a pearl',()=>{
  for(const player of [false,true]) {
    const g=tidal(),t=g.tide,q=t.clams[1];g.time=16;
    const b=spawn(g,{x:q.x-44,y:q.y},'snail');
    launch(g,b,east,player);step(g,20);
    assert.equal(q.opened,player);assert.equal(t.pearls,Number(player));
  }
});
test('tricking a Needlebill into a wet shell yields an opening and diverts damage, wild jabs do not',()=>{
  for(const baited of [false,true]){
    const g=tidal(),t=g.tide,q=t.clams[2],h=g.hero;g.time=16;
    Object.assign(h,{x:q.x,y:q.y});
    const bird=spawn(g,{x:h.x+38,y:h.y+12},'heron');
    Object.assign(bird,{mode:'rush',attack:'jab',target:{x:q.x,y:q.y},baited,timer:dt});
    step(g,1);assert.equal(q.opened,baited);
    assert.equal(h.hp,baited?5:4);
    if(baited){assert.equal(bird.mode,'dazed');assert.equal(bird.hp,bird.max-7);}
  }
  const g=tidal(),t=g.tide,q=t.clams[2],h=g.hero;g.time=16;
  Object.assign(h,{x:q.x-5,y:q.y});
  const bird=spawn(g,{x:h.x+38,y:h.y+12},'heron');
  bird.wait=0;step(g,8,east);assert(bird.baited);assert.equal(bird.mode,'warn');
  step(g,57);assert(q.opened);assert.equal(h.hp,5);
});
test('water landings conserve the string until a hunter is nearby and it only refills once at high tide',()=>{
  const g=tidal(),t=g.tide,h=g.hero,q=t.clams[2];
  for(const clam of t.clams)takePearl(t,clam,'feet');
  assert.equal(t.charge,4);assert(!takePearl(t,q,'feet'));
  Object.assign(h,{x:q.x,y:q.y,leap:dt/2});
  step(g,1);assert.equal(t.charge,4);
  g.time=16;h.leap=dt/2;step(g,1);assert.equal(t.charge,4);
  spawn(g,{x:q.x-122,y:q.y},'fox');
  h.leap=dt/2;step(g,1);assert.equal(t.charge,0);
  assert.equal(g.shots.filter(s=>s.pearl&&s.good&&s.credited).length,4);
  step(g,5);assert.equal(t.charge,0);
  g.time=32;step(g,1);assert.equal(t.charge,0);
  g.time=16+TIDE_PERIOD;step(g,1);assert.equal(t.charge,4);
});


function sawFixture(ebb=false) {
  const g=tidal(),t=g.tide,h=g.hero;
  g.day=1;g.time=ebb?27:11;
  for(const a of [t.low,t.high,g.land.terrain])a.fill(-19);
  advanceTide(t,g.land,g.time,dt);
  h.swimming=true;
  const s=fishingLane(g);assert(s);
  t.saw=s;t.visited=true;
  return {g,t,h,s};
}
test('a Glintsaw waits for dawn and chooses one continuous wet shelf in either direction',()=>{
  for(const ebb of [false,true]){
    const {g,t,s}=sawFixture(ebb);
    assert.equal(s.face,ebb?-1:1);assert.equal(Math.sign(s.to.x-s.from.x),s.face);
    assert.equal(s.from.y,s.to.y);
    t.saw=null;assert.equal(fishingLane(g),null);
    t.visited=false;g.day=0;assert.equal(fishingLane(g),null);
    g.day=1;g.timer=3;assert.equal(fishingLane(g),null);g.timer=25;
    assert(fishingLane(g));
    if(ebb)t.low.fill(20);
    else g.land.terrain.fill(20);
    assert.equal(fishingLane(g),null);
  }
});
test('only the moving bill deals damage, even when the player crosses the forecast',()=>{
  for(const offset of [0,SAW_RADIUS-1,SAW_RADIUS+1,33]){
    const {g,h,s}=sawFixture();
    h.y=s.y+offset;
    step(g,54);
    assert.equal(h.hp,5);assert.equal(s.mode,'warn');
    const aim={...s.to};step(g,55);
    assert.deepEqual(s.to,aim);
    assert.equal(h.hp,offset<SAW_RADIUS?4:5);
    if(offset<SAW_RADIUS)assert.equal(h.hurtBy,'Glintsaw');
    step(g,82);assert.equal(g.tide.saw,null);assert.equal(g.tide.turns,0);
  }
  const {g,h,t}=sawFixture();
  for(const a of [t.low,t.high,g.land.terrain])a.fill(16);
  step(g,126);assert.equal(h.hp,5);
});
test('only a timed leap at the bill reverses a cut and earns the common counter once',()=>{
  for(const gold of [true,false]){
    const {g,h,t,s}=sawFixture();
    s.timer=gold?SAW_GOLD-.02:SAW_GOLD+.12;
    Object.assign(h,{x:s.x+GOLD_RADIUS-4,y:s.y,hp:4});
    h.parts.sail=1;t.pearls=2;t.charge=0;
    step(g,1,{x:-1,y:0,pounce:true});
    assert.equal(s.flipped,gold);assert.equal(t.turns,Number(gold));
    assert.equal(g.score.parries,Number(gold));
    assert.equal(h.hp,gold?5:4);
    assert.equal(t.charge,gold?2:0);
    if(gold){
      step(g,4);assert.equal(g.score.parries,1);assert.equal(h.recharge,0);
    }
  }
});
test('foam turns a Glintsaw without claiming a pounce, and its return reaches a hunter only once',()=>{
  const {g,t,s,h}=sawFixture();
  s.timer=.001;t.pearls=2;
  const foe=spawn(g,{x:s.x-62,y:s.y+6},'newt');
  foe.hp=foe.max=39;foe.mode='rest';foe.timer=4;
  const line=[{x:s.x+7,y:s.y,index:0,nx:0,ny:1,born:g.time}];
  const path={line,blocks:1,gilded:false,storm:false};
  g.crossings.push(path);
  step(g,2);assert.equal(path.blocks,0);
  assert.equal(s.mode,'turn');assert.equal(t.turns,1);
  assert.equal(g.score.parries,0);assert.equal(t.charge,2);
  step(g,47);assert.equal(foe.hp,23);assert.equal(h.hp,5);
  assert.equal(s.hits.size,1);assert(s.hits.has(foe.id));
  assert.equal(g.score.hunts,0);
});
test('a visitor leaves the field before a guardian chase starts',()=>{
  const {g,t}=sawFixture();
  callGuardian(g);
  assert.equal(t.saw,null);assert.equal(fishingLane(g),null);
});


function rescueScene(kind='peep',predatorFirst=false) {
  const g=empty(),h=g.hero;
  const hunter=()=>spawn(g,{x:h.x+68,y:h.y},'fox');
  const grazer=()=>spawn(g,{x:h.x+22,y:h.y},kind);
  const first=predatorFirst?hunter():grazer();
  const a=predatorFirst?grazer():first,b=predatorFirst?first:hunter();
  b.wait=0;b.timer=0;
  // One real AI decision. The animal is closer to the fox than Rye.
  g.step=(6-b.id%7+7)%7;
  step(g,1);
  return {g,h,a,b};
}
test('a committed hunt signals its actual prey once, with a locked warning independent of movement',()=>{
  const {g,a,b}=rescueScene();
  assert.equal(b.mode,'warn');
  assert.equal(g.refuge.call.animal,a);
  assert.equal(b.quarry,a);
  assert.notEqual(b.target,a);
  const target={...b.target};
  a.y+=36;
  step(g,12);
  assert.deepEqual(b.target,target);
  assert.equal(g.effects.filter(e=>e.cue==='cry').length,1);
  assert.deepEqual(g.effects.filter(e=>e.cue==='cry').map(e=>e.actor),['peep']);
});
test('leaping over a calling grazer takes the same living animal to safety before pounce damage',()=>{
  for(const reverse of [false,true]){
    const {g,h,a}=rescueScene('hare',reverse);
    const hp=a.hp;
    step(g,1,{...east,pounce:true});
    assert.equal(g.refuge.saved,1);assert.equal(g.refuge.call,null);
    assert.equal(g.refuge.escort.animal,a);assert(!g.beasts.includes(a));
    assert.deepEqual(g.refuge.guests,['hare']);
    assert.equal(memory(g),'Came to a Windhare’s rescue');
    assert.equal(g.score.prey,0);assert.equal(a.hp,hp);
    step(g,6);
    assert.equal(g.refuge.escort.stage,'follow');
    assert.equal(g.refuge.escort.taken,h.serial);
    assert.equal(g.effects.filter(e=>e.cue==='rescue').length,1);
  }
});
test('a direct gold counter can save the threatened animal beyond reach, but not a passing bystander',()=>{
  const {g,h,a,b}=rescueScene();
  a.y+=42; b.timer=.22;
  h.x=b.x-16;
  const other=spawn(g,{x:h.x+4,y:h.y},'hare');
  step(g,1,{...east,pounce:true});
  assert.equal(g.refuge.escort.animal,a);assert.equal(a.hp,a.max);
  assert.equal(g.score.parries,1);
  assert(other.hp<=0);assert.equal(g.score.prey,1);
});
test('a Thimble always rolls, and calm grazing remains a genuine hunt',()=>{
  const {g,a}=rescueScene('snail');
  assert.equal(g.refuge.call,null);
  step(g,1,{...east,pounce:true});
  assert(a.roll?.player);assert.equal(g.refuge.saved,0);
  const f=empty(),p=spawn(f,{x:f.hero.x+17,y:f.hero.y},'peep');
  step(f,1,{...east,pounce:true});
  assert(p.hp<=0);assert.equal(f.score.prey,1);assert.equal(f.refuge.saved,0);
});
function rescueGift(kind){
  const {g,h,a,b}=rescueScene(kind);
  step(g,1,{...east,pounce:true});
  g.beasts.length=0;
  step(g,65);
  step(g,1,{...east,pounce:true});
  step(g,55);
  assert.equal(g.refuge.escort.stage,'follow','a peaceful leap must keep the companion');
  assert.equal(g.refuge.saved,1);
  Object.assign(b,{x:h.x+98,y:h.y,mode:'rest',timer:6,hp:55,max:55});
  g.beasts.push(b);
  step(g,1,{...east,pounce:true});
  assert.equal(g.refuge.escort.stage,'jump');
  step(g,15);
  return {g,h,a,b};
}
test('the Skypip turns a nearby enemy spore and strikes once without a second counter',()=>{
  const {g,h,a,b}=rescueGift('peep');
  const dart={x:b.x+33,y:b.y+2,hue:'#ffc777',life:2,vx:-15,vy:0,damage:1,good:false};
  g.shots.push(dart);
  step(g,3);
  assert.equal(g.refuge.escort.stage,'away');assert(dart.good&&dart.credited);
  assert.equal(g.score.parries,0);assert.equal(b.hp,47);
  step(g,42);
  assert.equal(g.refuge.escort,null);assert(g.beasts.includes(a));assert(a.hp>0);
  assert.equal(g.effects.filter(e=>e.cue==='answer').length,1);
  assert.equal(g.score.prey,0);assert(h.hp>0);
});
test('Windhare digs a feast while Lotus ray protects or mends a shield bearer',()=>{
  const {g}=rescueGift('hare');
  step(g,3);
  assert.equal(g.effects.filter(e=>e.cue==='answer').length,1);
  assert.equal(g.fruits.filter(f=>f.kind==='moon').length,1);
  assert.equal(g.fruits.filter(f=>f.kind==='plum').length,2);
  for(const shield of [false,true]){
    const scene=rescueGift('ray');
    Object.assign(scene.h,{shield,hp:3});
    step(scene.g,3);
    assert(scene.h.shield);assert.equal(scene.h.hp,shield?4:3);
  }
});
test('calls stay out of guardian warnings, lanterns, the echo and the flood',()=>{
  const {g}=rescueScene();
  callGuardian(g);step(g,1);
  assert.equal(g.refuge.call,null);
  assert.equal(createGame(55,null,blankBuild()).refuge,null);
  assert.equal(createGame(55,null,null,true).refuge,null);
  assert.equal(createGame(55,null,null,false,true,true).refuge,null);
});


test('if another attack settles the danger first, a Skypip returns with the gust intact',()=>{
  const {g,h,a,b}=rescueGift('peep');
  b.hp=0;
  step(g,3);
  assert.equal(g.refuge.escort.animal,a);
  assert.equal(g.refuge.escort.stage,'follow');
  assert.equal(g.refuge.escort.taken,h.serial);
  assert.equal(g.effects.filter(e=>e.cue==='answer').length,0);
  assert.equal(g.refuge.saved,1);
});


test('Glintsaw gives one panned gold call, then falls quiet immediately after the turn',()=>{
  const {g,h,s}=sawFixture();
  const samples=[];
  const param={setTargetAtTime:(v,t)=>samples.push([v,t])};
  const air=Object.assign(Object.create(Breath.prototype), {
    filter:{frequency:param},gain:{gain:param},pan:{pan:param},
    root:null,gold:false,next:0
  });
  h.x=s.x+65;h.y=s.y;
  s.timer=.55;
  assert.equal(air.sample(g,1),null);assert.equal(air.root,s);
  assert(samples.some(([v])=>v<0),'bill to the left');
  s.timer=SAW_GOLD;
  assert.equal(air.sample(g,1.22),s);
  s.timer=.3;assert.equal(air.sample(g,1.26),null);
  s.mode='turn';
  assert.equal(air.sample(g,1.30),null);assert.equal(air.root,null);
  assert.equal(air.gold,false);assert.deepEqual(samples.at(-1),[0,1.3]);
});
test('falling rescue calls climb after a catch, in three distinct registers',()=>{
  const pitches=new Set();
  for(const animal of ['hare','ray','peep']){
    for(const safe of [false,true]){
      const notes=[];
      distress(animal,safe,(...args)=>notes.push(args),()=>{});
      pitches.add(notes[0][0]);
      assert.equal(notes[1][1]>notes[1][0],safe);
    }
  }
  assert.equal(pitches.size,3);
});


test('the portrait reflects an earned deed even on an early loss',()=>{
  const g=createGame(131);
  g.phase='lost';
  assert.equal(sceneFor(g),'night');
  assert.equal(memory(g),'Entered the grove as a sprout');
  g.score.fruit=1;
  assert.equal(memory(g),'Gathered one fruit');
  g.hero.level=3;
  assert.equal(memory(g),'Grew through 3 molts');
  g.score.parries=1;
  assert.equal(memory(g),'Countered one attack');
  g.comet.reward='pending';
  assert.equal(memory(g),'Crossed the rings with Cometwing');
  g.refuge.saved=2;
  g.refuge.guests=['hare','peep'];
  assert.equal(memory(g),'Sheltered 2 animals from hunters');
  g.phase='won';
  assert.equal(sceneFor(g),'bloom');
  assert.equal(trailName(g),'Woodland trail');
  g.winter=true;
  g.phase='lost';
  assert.equal(sceneFor(g),'ice');
  assert.equal(memory(g),'Sheltered 2 animals from hunters');
  g.phase='won';
  g.watches.push({kind:'stag',defeated:false,seconds:35});
  assert.equal(memory(g),'Outlasted Rimeheart until dawn');
  Object.assign(g.watches.at(-1),{defeated:true,seconds:9.65});
  assert.equal(memory(g),'Defeated Rimeheart in 9.7s');
});
test('each spring trail remembers its own animals and rewards',()=>{
  const sea=createGame(55,null,null,false,true,true);
  assert.equal(sceneFor(sea),'harbour');
  sea.tide.pearls=1;
  assert.equal(memory(sea),'Gathered one tidal pearl');
  sea.tide.pearls=4;
  assert.equal(memory(sea),'Found all four tidal pearls');
  sea.tide.turns=1;
  assert.equal(memory(sea),'Turned Glintsaw back into the tide');
  sea.tide.turns=3;
  assert.equal(memory(sea),'Turned Glintsaw 3 times');
  const lights=createGame(55,null,null,true);
  assert.equal(sceneFor(lights),'glow');
  lights.lantern.lit=6;
  assert.equal(memory(lights),'Woke all six sleeping kits');
  lights.lantern.gold=1;
  assert.equal(memory(lights),'Carried gold light to one kit');
  lights.lantern.gold=6;
  assert.equal(memory(lights),'Carried gold light to all six kits');
  const echo=createGame(55,null,{...blankBuild(),horn:2,tail:1});
  assert.equal(sceneFor(echo),'echo');
  echo.echo.count=1;
  assert.equal(memory(echo),'Scattered the Hunter echo once');
  echo.echo.count=18;
  assert.equal(memory(echo),'Scattered the Hunter echo 18 times');
});

