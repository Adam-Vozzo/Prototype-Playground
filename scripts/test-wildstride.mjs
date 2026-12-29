// node --test scripts/test-wildstride.mjs (Node 22.18+)
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  action,
  advance,
  adventure,
  alive,
  atCamp,
  build,
  canBuild,
  distance,
  dodge,
  eat,
  focus,
  goal,
  maxHP,
  nearest,
  newSave,
  ore,
  plans,
  power,
  realms,
  rest,
  restore,
  runeCount,
  stop,
  travel,
  unlocked,
} from '../src/prototypes/wildstride/game.ts';

function setup(save = newSave()) {
  const events = [];
  const g = adventure(save, (event) => events.push(event));
  return { g, events };
}

// Keep every simulated walk and fight bounded so a stuck route fails the test.
function until(g, done, description, seconds = 15) {
  for (let i = 0; i < seconds * 30 && !done() && g.s.hp; i++) advance(g, 1 / 30);
  assert.ok(done(), `${description} at (${g.s.x.toFixed(2)}, ${g.s.z.toFixed(2)}), HP ${g.s.hp}`);
}

function tap(g, target) {
  assert.ok(target);
  stop(g);
  g.lock = target;
  until(g, () => !g.lock, `Tap ${target.kind} ${target.id}`);
}

test('ground taps skirt a tree and actor taps harvest or open the right station', () => {
  const { g, events } = setup();
  const tree = nearest(g, 'wood');
  const point = { x: 2 * tree.x, z: 2 * tree.z - g.s.z };
  g.destination = point;
  until(
    g,
    () => {
      assert.ok(distance(g.s, tree) > tree.radius);
      return !g.destination;
    },
    'Walk around tree',
  );
  assert.ok(distance(g.s, point) < 0.2);
  assert.equal(g.s.bag.wood, 0);

  tap(g, nearest(g, 'stone'));
  assert.equal(g.s.bag.stone, 2);
  assert.equal(events.filter((e) => e.cue === 'mine').length, 2);
  tap(g, nearest(g, 'berry'));
  assert.equal(g.s.bag.berry, 3);
  tap(g, nearest(g, 'bench'));
  tap(g, nearest(g, 'fire'));
  assert.deepEqual(
    events.flatMap((e) => e.command ?? []),
    ['craft', 'rest'],
  );
});

test('ground taps near and inside a trunk stop on walkable ground instead of circling it', () => {
  const { g } = setup();
  const tree = nearest(g, 'wood');
  const near = { x: 2.774, z: -1.154 };
  g.destination = { ...near };
  until(g, () => !g.destination, 'Walk near trunk', 3);
  assert.ok(distance(g.s, near) < 0.2);
  g.destination = { x: tree.x, z: tree.z };
  until(g, () => !g.destination, 'Stop at trunk', 2);
  const clearance = distance(g.s, tree) - tree.radius;
  assert.ok(clearance > 0.2 && clearance < 0.5);
  const stopped = { x: g.s.x, z: g.s.z };
  advance(g, 1);
  assert.equal(distance(stopped, g.s), 0);
});

test('actions hit at contact, holding repeats after cooldown, and a saved stump regrows once', () => {
  const { g, events } = setup();
  const pine = nearest(g, 'wood');
  g.destination = { x: pine.x * 0.68, z: g.s.z + (pine.z - g.s.z) * 0.68 };
  until(g, () => !g.destination, 'Walk into axe range');
  assert.equal(focus(g), pine);
  action(g);
  action(g);
  advance(g, 0.15);
  assert.equal(pine.hp, pine.max);
  assert.equal(events.filter((e) => e.cue === 'swing').length, 1);
  advance(g, 0.16);
  assert.equal(pine.hp, 1);
  g.hold = true;
  until(g, () => !alive(g, pine), 'Chop pine', 1);
  stop(g);
  assert.equal(g.s.bag.wood, 2);
  assert.equal(events.filter((e) => e.cue === 'chop').length, 2);

  const loaded = setup(restore(JSON.stringify(g.s))).g;
  const stump = loaded.actors.find((a) => a.id === pine.id);
  assert.equal(alive(loaded, stump), false);
  advance(loaded, loaded.s.harvest[pine.id] - loaded.s.elapsed + 0.1);
  assert.ok(alive(loaded, stump));
  assert.equal(stump.hp, stump.max);
  assert.equal(loaded.s.harvest[pine.id], undefined);
  assert.equal(loaded.s.bag.wood, 2);
});

test('crafting checks materials, station and trophy gates before charging the bag', () => {
  const { g } = setup();
  const s = g.s;
  assert.equal(build(s, 'bench'), false);
  Object.assign(s.bag, { wood: 32, stone: 15, hide: 3, iron: 12, silver: 4 });
  assert.equal(build(s, 'axe'), false);
  assert.ok(build(s, 'bench'));
  assert.equal(build(s, 'bench'), false);
  assert.equal(s.bag.wood, 32 - plans.bench.cost.wood);
  assert.equal(s.bag.stone, 15 - plans.bench.cost.stone);
  assert.ok(build(s, 'axe'));
  assert.equal(build(s, 'pick'), false);
  travel(g, 1);
  assert.equal(s.realm, 0);
  s.won[0] = true;
  assert.ok(build(s, 'pick'));
  assert.ok(build(s, 'forge'));
  assert.equal(build(s, 'cloak'), false);
  assert.equal(build(s, 'silver'), false);
  travel(g, 2);
  assert.equal(s.realm, 0);
  assert.equal(unlocked(s), 1);
});

test('wolf telegraphs lock the aim, a roll evades, and shield and berries protect on later bites', () => {
  const { g, events } = setup();
  Object.assign(g.s.bag, { wood: 16, stone: 6, hide: 2 });
  for (const k of ['bench', 'hall', 'shield']) assert.ok(build(g.s, k));
  assert.equal(g.s.hp, 7);
  eat(g);
  assert.equal(g.s.bag.berry, 1);
  const wolf = nearest(g, 'wolf');
  g.destination = { x: wolf.x, z: wolf.z + 2.1 };
  until(g, () => wolf.windup > 0, 'Wait for wolf windup');
  const aim = { ...wolf.aim };
  g.walk = { x: 1, z: 0 };
  dodge(g);
  dodge(g);
  stop(g);
  assert.equal(events.filter((e) => e.cue === 'roll').length, 1);
  until(g, () => !wolf.windup, 'Dodge the bite');
  assert.deepEqual(wolf.aim, aim);
  assert.ok(distance(g.s, aim) > 2);
  assert.ok(g.s.shield);
  until(g, () => !g.s.shield, 'Block bite');
  assert.equal(g.s.hp, maxHP(g.s));
  until(g, () => g.s.hp < maxHP(g.s), 'Take damage');
  eat(g);
  assert.equal(g.s.hp, maxHP(g.s));
  assert.equal(g.s.bag.berry, 0);
  rest(g);
  assert.ok(g.s.shield);
});

test('a failed guardian attempt respawns at camp and the offering survives a save and retry', () => {
  const { g, events } = setup();
  const altar = nearest(g, 'altar');
  tap(g, altar);
  assert.equal(g.boss, false);
  Object.assign(g.s.built, { bench: true, axe: true });
  action(g, altar);
  assert.equal(g.boss, false);
  g.s.bag.hide = 1;
  action(g, altar);
  assert.ok(g.boss);
  assert.equal(g.s.bag.hide, 0);
  travel(g, 0);
  assert.ok(g.boss, 'Cannot bypass the fight with a travel reset');
  until(g, () => !g.s.hp, 'Lose first encounter');
  assert.equal(events.filter((e) => e.command === 'death').length, 1);
  assert.equal(g.s.won[0], false);
  const elapsed = g.s.elapsed;
  advance(g, 1);
  assert.equal(g.s.elapsed, elapsed);

  rest(g);
  assert.equal(g.s.day, 2);
  assert.equal(g.s.hp, maxHP(g.s));
  assert.ok(atCamp(g.s));
  assert.equal(g.boss, false);
  const retry = setup(restore(JSON.stringify(g.s))).g;
  tap(retry, nearest(retry, 'altar'));
  assert.ok(retry.boss);
  assert.equal(retry.s.bag.hide, 0);
});

test('invalid save data cannot select a locked realm or put the hero outside the map', () => {
  assert.deepEqual(restore('{'), newSave());
  const s = restore(
    JSON.stringify({
      hp: 100,
      x: 80,
      z: -70,
      realm: 2,
      bag: { wood: -4, hide: 1.7 },
      shield: true,
      elapsed: 5,
      harvest: { '0-7': 4, '0-9': 16, invalid: 99 },
    }),
  );
  assert.equal(s.realm, 0);
  assert.equal(s.hp, maxHP(s));
  assert.equal(s.shield, false);
  assert.equal(s.bag.wood, 0);
  assert.equal(s.bag.hide, 1);
  assert.deepEqual(s.harvest, { '0-9': 16 });
  assert.ok(Math.abs(s.x) <= 17 && s.z >= -36);
});

test('a stationary dodge chooses open ground beside the altar', () => {
  const { g } = setup();
  const altar = nearest(g, 'altar');
  g.s.x = altar.x;
  g.s.z = altar.z + 3;
  g.angle = Math.PI;
  dodge(g);
  advance(g, 0.42);
  assert.ok(distance(g.s, { x: altar.x, z: altar.z + 3 }) > 3);
  assert.ok(Math.abs(g.s.x - altar.x) > 3);
});

test('three different standing stones grant one permanent heart per realm', () => {
  const { g } = setup();
  g.s.built.pick = g.s.built.cloak = true;
  for (let i = 0; i < 3; i++) {
    travel(g, i);
    const stones = g.actors.filter((a) => a.kind === 'rune');
    assert.equal(stones.length, 3);
    for (const [j, r] of stones.entries()) {
      g.s.x = r.x;
      g.s.z = r.z + 1;
      action(g, r);
      action(g, r);
      assert.equal(runeCount(g.s), j + 1);
      assert.equal(alive(g, r), false);
    }
    rest(g);
    assert.equal(maxHP(g.s), i + 6);
    assert.equal(runeCount(g.s), 3);
    assert.equal(maxHP(restore(JSON.stringify(g.s))), i + 6);
  }
});

function hunt(g, target) {
  // Tap to attack. Roll out of the warning just before impact, then
  // re-engage. The later guardians can kill a stationary player.
  const before = g.s.hp;
  for (let i = 0; i < 30 * 25 && g.boss && g.s.hp; i++) {
    if (!g.roll && !g.lock) g.lock = target;
    if (target.windup > 0 && target.windup < 0.37 && !g.dodgeWait) dodge(g);
    advance(g, 1 / 30);
  }
  assert.equal(g.s.hp, before);
  assert.ok(g.s.won[g.s.realm]);
}

test('following the actual objectives from an empty camp defeats all three guardians', () => {
  const { g, events } = setup();
  const tools = ['bench', 'axe', 'pick', 'forge', 'cloak', 'silver'];
  for (let realm = 0; realm < realms.length; realm++) {
    assert.equal(g.s.realm, realm);
    assert.equal(ore(g.s), ['stone', 'iron', 'silver'][realm]);
    for (let i = 0; i < 30 && !g.s.won[realm]; i++) {
      const target = goal(g).target;
      assert.ok(target, `Missing target for ${goal(g).title}`);
      if (target.kind === 'boss') hunt(g, target);
      else tap(g, target);
      if (target.kind === 'bench') {
        assert.ok(atCamp(g.s));
        const tool = tools.find((k) => canBuild(g.s, k));
        assert.ok(tool, 'The objective sent the hero to camp without enough materials');
        assert.ok(build(g.s, tool));
      }
      if (g.s.hp <= maxHP(g.s) - 2 && g.s.bag.berry) eat(g);
    }
    assert.ok(g.s.won[realm], realms[realm].boss);
    assert.equal(power(g.s), [2, 4, 6][realm]);
    if (realm === realms.length - 1) break;
    const gate = ['pick', 'cloak'][realm];
    for (let i = 0; i < 12 && !g.s.built[gate]; i++) {
      const target = goal(g).target;
      tap(g, target);
      if (target.kind === 'bench') assert.ok(build(g.s, gate));
    }
    assert.equal(unlocked(g.s), realm + 1);
    travel(g, realm + 1);
  }
  assert.equal(events.filter((e) => e.command === 'victory').length, 3);
  assert.equal(events.filter((e) => e.command === 'death').length, 0);
  const saved = restore(JSON.stringify(g.s));
  assert.deepEqual(saved.won, [true, true, true]);
  assert.deepEqual(saved.bag, g.s.bag);
  assert.deepEqual(saved.built, g.s.built);
  assert.equal(goal(setup(saved).g).target, undefined);
});
