// node --test scripts/test-wildstride-journey.mjs (Node 22.18+)
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  advance,
  hostile,
  adventure,
  alive,
  atCamp,
  distance,
  maxHP,
  nearest,
  newSave,
  realms,
  requirement,
  restore,
  unlocked,
} from '../src/prototypes/wildstride/game.ts';
import { canHunt, journey } from '../src/prototypes/wildstride/journey.ts';

function setup(hz = 60) {
  const events = [];
  const s = newSave();
  const g = adventure(s, (event) => events.push(event));
  const j = journey(g);
  function play(seconds) {
    for (let i = 0; i < seconds * hz; i++) j.tick(1 / hz);
  }
  function until(done, description, seconds = 15) {
    for (let i = 0; i < seconds * hz && !done(); i++) j.tick(1 / hz);
    const where = `${realms[s.realm].name} at (${s.x.toFixed(1)}, ${s.z.toFixed(1)})`;
    assert.ok(
      done(),
      `${description} timed out at ${hz} Hz in ${where} after ${s.elapsed.toFixed(2)}s, ${j.status}`,
    );
  }
  return { g, j, s, events, play, until };
}

test('the ranger gathers and crafts unattended but leaves the guardian decision to the player', () => {
  const { g, j, s, events, play, until } = setup();
  play(30);
  assert.ok(s.built.bench);
  assert.ok(events.some((e) => e.good === 'wood'));
  assert.ok(events.some((e) => e.good === 'stone'));
  until(() => s.built.axe, 'Equip the first axe', 15);
  assert.ok(canHunt(g));
  assert.equal(j.options().up.text, 'Challenge');
  play(120);
  assert.equal(s.camp.sites.den, 2);
  // The first project now uses timber previously reserved for the longhouse.
  until(() => s.built.hall, 'Expand the hut after settling in', 150);
  assert.ok(s.bag.hide >= 1, 'Keep a hide for the altar');
  assert.deepEqual(s.summoned, [false, false, false]);
  assert.deepEqual(s.won, [false, false, false]);
  assert.equal(g.boss, false);
  assert.equal(s.realm, 0);
});

test('left pursues a fleeing stag, then the ranger resumes work on his own', () => {
  const guided = setup();
  const free = setup();
  const { j, g, s, events, until } = guided;
  const stag = nearest(g, 'stag');
  const left = j.options().left;
  assert.equal(left.kind, 'stag');
  left.run();
  assert.equal(j.intent, stag);
  assert.equal(j.directed, true);
  until(() => stag.cooldown > 0 && distance(stag.home, stag) > 3, 'Flush the stag');
  until(() => !alive(g, stag), 'Catch the stag');
  assert.equal(events.filter((e) => e.target === stag && e.good === 'hide').length, 1);
  assert.ok(s.bag.hide > 0);
  assert.equal(j.directed, false);
  free.play(8);
  assert.ok(nearest(free.g, 'stag'));
  assert.equal(free.s.bag.hide, 0);
  assert.ok(free.s.bag.wood > 0);
  until(() => s.built.bench && s.built.axe, 'Resume crafting after the hunt', 50);
});

test('up searches the ruins once and the reward and cooldown survive a reload', () => {
  const { g, j, s, events, until } = setup();
  const ruin = nearest(g, 'ruin');
  const berries = s.bag.berry;
  const up = j.options().up;
  assert.equal(up.kind, 'ruin');
  up.run();
  assert.equal(j.intent, ruin);
  until(() => !alive(g, ruin), 'Search the ruins');
  assert.equal(s.bag.stone, 3);
  assert.equal(s.bag.berry, berries + 2);
  assert.equal(events.filter((e) => e.target === ruin && e.good === 'stone').length, 1);
  assert.notEqual(j.options().up.kind, 'ruin');
  const loaded = adventure(restore(JSON.stringify(s)), () => {});
  assert.equal(nearest(loaded, 'ruin'), undefined);
  assert.deepEqual(loaded.s.bag, s.bag);
});

test('redirecting during a swing cancels the pending hit without spending the next action', () => {
  const { g, j, s, events, until } = setup();
  const pine = nearest(g, 'wood');
  until(() => g.attack === pine && g.swing > 0, 'Start the first swing');
  assert.ok(g.swing < 0.45);
  const right = j.options().right;
  assert.equal(right.kind, 'stone');
  right.run();
  assert.equal(g.attack, null);
  assert.equal(g.swing, 0);
  assert.equal(g.cooldown, 0);
  until(() => s.bag.stone > 0, 'Mine instead');
  assert.equal(pine.hp, pine.max);
  assert.equal(s.bag.wood, 0);
  assert.equal(
    events.some((e) => e.cue === 'chop'),
    false,
  );
  j.options().down.run();
  assert.equal(s.bag.stone, 2, 'Keep completed harvests when redirected');
});

test('down during a challenge breaks pursuit, heals at camp and keeps the paid offering', () => {
  const { g, j, s, events, until } = setup();
  until(() => canHunt(g), 'Prepare a challenge', 60);
  j.options().up.run();
  until(() => g.boss, 'Awaken the first guardian');
  assert.ok(!atCamp(s));
  // Isolate healing at the fire from berry use and respawn healing.
  s.hp = maxHP(s) - 1;
  s.bag.berry = 0;
  const down = j.options().down;
  assert.equal(down.text, 'Retreat');
  down.run();
  assert.equal(j.intent, nearest(g, 'fire'));
  until(() => !g.boss, 'Leave the arena');
  assert.ok(s.hp < maxHP(s));
  until(() => events.some((e) => e.cue === 'rest'), 'Reach the fire');
  assert.ok(atCamp(s));
  assert.equal(s.hp, maxHP(s));
  assert.equal(s.load, 0);
  assert.equal(
    events.some((e) => e.command === 'death'),
    false,
  );
  assert.equal(s.won[0], false);
  assert.equal(s.summoned[0], true);
  assert.ok(canHunt(g));
});

test('a new order immediately after travel survives the first update in the new realm', () => {
  for (const command of ['hunt', 'forge']) {
    const { g, j, s } = setup();
    Object.assign(s.built, { bench: true, axe: true, pick: true });
    s.won[0] = true;
    j.options().up.run();
    assert.equal(s.realm, 1);
    if (command === 'hunt') j.options().left.run();
    else j.order('forge');
    const target = j.intent;
    assert.ok(g.actors.includes(target));
    if (command === 'hunt') assert.equal(target.kind, 'stag');
    j.tick(1 / 60);
    assert.equal(j.intent, target);
    assert.equal(g.lock, target);
    assert.equal(j.directed, true);
  }
});

// Each realm gets a single challenge command and, if applicable, a single
// travel command. Never steer, choose a recipe or issue combat commands.
function campaign(hz) {
  const { g, j, s, events, until } = setup(hz);
  for (const [id, realm] of realms.entries()) {
    assert.equal(s.realm, id);
    until(() => canHunt(g), `Prepare for ${realm.boss}`, 90);
    assert.ok(s.built[requirement[id]]);
    const challenge = j.options().up;
    assert.equal(challenge.text, 'Challenge');
    challenge.run();
    until(() => g.boss, `Summon ${realm.boss}`, 30);
    until(() => s.won[id], `Defeat ${realm.boss}`, 30);
    assert.equal(g.boss, false);
    if (id + 1 === realms.length) break;
    until(() => unlocked(s) > id, 'Prepare to travel', 90);
    const onward = j.options().up;
    assert.equal(onward.text, realms[id + 1].name);
    onward.run();
    assert.ok(atCamp(s));
  }
  assert.equal(events.filter((e) => e.command === 'victory').length, 3);
  assert.equal(events.filter((e) => e.command === 'death').length, 0);
  assert.equal(events.filter((e) => e.cue === 'travel').length, 2);
  assert.deepEqual(s.won, [true, true, true]);
  assert.deepEqual(s.summoned, [true, true, true]);
  return { built: s.built, bag: s.bag, hp: s.hp, realm: s.realm, elapsed: s.elapsed };
}

test('five up commands complete the same campaign at 30, 60 and 120 Hz', () => {
  const { elapsed, ...expected } = campaign(60);
  for (const hz of [30, 120]) {
    const { elapsed: time, ...actual } = campaign(hz);
    assert.deepEqual(actual, expected);
    // Contact and arrival are sampled on frame boundaries.
    assert.ok(Math.abs(time - elapsed) < 0.2, `Campaign took ${time}s at ${hz} Hz vs ${elapsed}s`);
  }
});

test('the ranger can navigate between stationary destinations in all three clearings', () => {
  for (let realm = 0; realm < realms.length; realm++) {
    const s = newSave();
    s.realm = realm;
    const g = adventure(s, () => {});
    // Isolate the routes from moving animals. Keep all the trees, rocks
    // and buildings in place, including the previously blocked east pass.
    const sites = g.actors.filter((a) => !hostile(a) && a.kind !== 'stag');
    g.actors = sites;
    for (const a of sites)
      for (const b of sites) {
        if (a === b) continue;
        s.x = a.x;
        s.z = a.z + 1.18 + a.radius;
        g.lock = b;
        g.cooldown = g.swing = 0;
        g.attack = null;
        s.runes[realm] = 0;
        s.harvest = {};
        b.hp = b.max;
        for (let i = 0; i < 60 && g.lock; i++) advance(g, 0.2);
        assert.equal(g.lock, null, 'Blocked route from ' + a.id + ' to ' + b.id);
      }
  }
});
