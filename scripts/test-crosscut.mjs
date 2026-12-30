// node --experimental-transform-types --test scripts/test-crosscut.mjs
// Check the combat clock independently of browser refresh rate and rendering.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Fight, step, direction, distance, point, shift } from '../src/prototypes/crosscut/fight.ts';
import { bearing, centre, court, onSpoke, polar, radial, sector, trees, treesBlock, walkable } from '../src/prototypes/crosscut/court.ts';
import { settings } from '../src/prototypes/crosscut/settings.ts';
import { crushRate, crushSamples } from '../src/prototypes/crosscut/crush.ts';
import { Camera as FlatCamera } from '../src/prototypes/crosscut/camera.ts';
import { Camera as PerspectiveCamera, floorHeight } from '../src/prototypes/crosscut/looks/three/camera.ts';
import { gesture, thrownBlade } from '../src/prototypes/crosscut/looks/gesture.ts';
import { createTuning } from '../src/prototypes/crosscut/tuning/tuning.js';

function duel(seed = 7, round = 1, cue = () => {}) {
  const tuning = createTuning({ game: 'Crosscut', settings });
  const f = new Fight(tuning, seed, round, cue);
  const seconds = duration => {
    for (let i = 0; i < Math.round(duration / step); i++) f.tick();
  };
  const cast = (key, aim) => {
    if (aim) f.aim = point(aim);
    f.press(key);
  };
  return { f, seconds, cast };
}

test('the tilted camera maps the pointer back to the same step on all eight stairs', () => {
  const camera = new PerspectiveCamera();
  for (const [w, h] of [[1024, 768], [1440, 810], [2560, 1080]]) {
    camera.resize(w, h);
    for (let i = 0; i < court.stairs; i++) {
      for (const zoom of [0.45, 1, 1.25]) {
        camera.follow(polar(court.high, i * sector), zoom);
        for (let r = court.low; r <= court.high; r += 10) {
          const p = polar(r, i * sector);
          const projected = camera.screen(p);
          assert.ok(distance(p, camera.world(projected.x, projected.y)) < 0.02);
          const head = camera.project(p, floorHeight(p) + 84);
          assert.ok(camera.onHelmet(p, head.x, head.y));
          assert.ok(!camera.onHelmet(p, head.x + 60 * head.k, head.y));
        }
      }
    }
  }
});

test('both cameras hold at Blink, ease to the moving player and keep the floor pickable', () => {
  const from = polar(court.landing, Math.PI / 2);
  const to = { x: from.x + 265, y: from.y - 620 };
  for (const Lens of [FlatCamera, PerspectiveCamera]) {
    const camera = new Lens();
    camera.resize(1440, 810);
    const pos = () => ({ x: camera.left, y: camera.top });
    camera.follow(from, 1);
    const start = pos();
    camera.follow(to, 1);
    const finish = pos();
    const travel = distance(start, finish);
    assert.ok(travel > 530);
    const progress = age => {
      camera.follow(to, 1, { type: 'blink', owner: 'player', from, ...to, age });
      const cursor = camera.screen(to);
      assert.ok(distance(camera.world(cursor.x, cursor.y), to) < .01);
      return distance(start, pos()) / travel;
    };
    assert.ok(progress(.02) < 1e-8);
    assert.ok(Math.abs(progress(.08) - .5) < 1e-8);
    assert.ok(progress(.04) < .1 && progress(.12) > .9);
    assert.equal(progress(.14), 1);
    for (const fps of [30, 60, 144]) {
      let last = 0;
      for (let i = 0; i / fps < .17; i++) {
        const t = progress(i / fps);
        assert.ok(t >= last && t <= 1);
        last = t;
      }
      assert.equal(last, 1);
    }
    const walking = { x: to.x + 57, y: to.y - 21 };
    camera.follow(walking, 1, { type: 'blink', owner: 'player', from, ...to, age: .14 });
    const caughtUp = pos();
    camera.follow(walking, 1);
    assert.deepEqual(pos(), caughtUp);
    camera.follow(to, .32);
    const island = pos();
    camera.follow(to, .32, { type: 'blink', owner: 'player', from, ...to, age: .06 });
    assert.deepEqual(pos(), island);
  }
});

// Recreate the original short, clear lane for the timing and combat checks.
// Real rounds, including retries, always start on the opposite landings.
function closeDuel(seed = 7, round = 1) {
  const match = duel(seed, round);
  const { f } = match;
  const layout = seed + round - 8;
  const dx = 680 + Math.round(Math.sin(layout * 2.4) * 90);
  const dy = Math.round(Math.sin(layout * 4.1) * 150);
  Object.assign(f.player, { x: centre.x - dx / 2, y: centre.y - dy / 2, facing: Math.atan2(dy, dx) });
  Object.assign(f.opponents[0], { x: centre.x + dx / 2, y: centre.y + dy / 2, facing: Math.atan2(-dy, -dx) });
  return match;
}

test('each retry starts on opposite high landings with one idle rival and no remembered target', () => {
  const roster = new Set();
  for (let round = 1; round <= 12; round++) {
    const { f, seconds, cast } = duel(7 + round, round);
    assert.equal(f.phase, 'ready');
    assert.equal(f.actors.length, 2);
    assert.equal(f.opponents.length, 1);
    const [rival] = f.opponents;
    roster.add(rival.id);
    assert.ok(rival.alive);
    assert.equal(rival.id, round % 2 ? 'warden' : 'hunter');
    assert.deepEqual(point(f.player), { x: centre.x, y: centre.y + court.landing });
    assert.deepEqual(point(rival), { x: centre.x, y: centre.y - court.landing });
    assert.deepEqual(f.aim, centre);
    assert.ok(!f.queuedMove && !f.queuedTarget && !f.projectiles.length);
    for (const actor of f.actors) {
      assert.ok(f.hasHighSight(actor) && walkable(actor));
      assert.equal(actor.facing, Math.atan2(centre.y - actor.y, centre.x - actor.x));
      assert.ok(!actor.goal && !actor.target && !actor.cast && !actor.lastSeen);
    }
    assert.equal(f.attackTargetAt(rival), null);
    assert.ok(!f.canSee(f.player, rival) && !f.canSee(rival, f.player));
    cast('f', rival);
    assert.equal(f.player.cast, null);
    seconds(1);
    assert.equal(f.time, 0);
    assert.equal(rival.walk, 0);
    cast('d');
    seconds(1);
    assert.equal(f.phase, 'fight');
    assert.ok(rival.walk > 0 && !rival.lastSeen);
    assert.equal(f.snapshot().opponents.length, 1);
  }
  assert.deepEqual(roster, new Set(['warden', 'hunter']));
});

test('even maximum vision cannot expose the opposite landing before input', () => {
  const tuning = createTuning({ game: 'Crosscut', settings });
  const vision = settings.find(s => s.id === 'vision.radius');
  for (let range = vision.min; range <= vision.max; range += vision.step) {
    tuning.set(vision.id, range);
    for (const round of [1, 2]) {
      const f = new Fight(tuning, 7, round, () => {});
      const [rival] = f.snapshot().opponents;
      assert.equal(f.visionRadius, range);
      assert.ok(!rival.visible && !rival.seesPlayer && !rival.lastSeen && !f.player.lastSeen);
      assert.equal(f.attackTargetAt(rival), null);
    }
  }
});

test('a centre rush reveals both fighters before either rival opens fire', () => {
  for (const round of [1, 2]) {
    const { f, seconds, cast } = duel(7, round);
    const [rival] = f.opponents;
    f.move(centre);
    seconds(1.55);
    assert.ok(!rival.cast && !rival.lastSeen && !f.player.lastSeen);
    seconds(0.05);
    assert.ok(f.canSee(rival, f.player) && f.canSee(f.player, rival));
    assert.deepEqual(rival.lastSeen, point(f.player));
    assert.equal(f.attackTargetAt(rival), rival);
    // The time spent searching does not count toward a response to first sight.
    const reaction = settings.find(s => s.id === rival.id + '.react').default;
    seconds(reaction - 0.02);
    assert.ok(!rival.cast && !f.projectiles.length);
    seconds(0.10);
    assert.equal(rival.cast?.kind, round === 1 ? 'wave' : 'dagger');
    cast('f', rival);
    assert.equal(f.player.cast?.target, rival.id);
  }
});

test('both rivals search the same route until a hidden player is actually seen', () => {
  for (const round of [1, 2]) {
    const waiting = duel(7, round);
    const circling = duel(7, round);
    waiting.cast('d');
    circling.f.move(polar(court.landing, sector));
    const [rival] = waiting.f.opponents;
    for (let i = 0; i < 40; i++) {
      waiting.seconds(0.1);
      circling.seconds(0.1);
      assert.ok(!rival.lastSeen && !rival.cast && !rival.target);
      assert.deepEqual(rival, circling.f.opponents[0]);
    }
    assert.ok(distance(waiting.f.player, circling.f.player) > 800);
    assert.ok(waiting.f.canSee(waiting.f.player, rival));
    waiting.seconds(1);
    assert.ok(waiting.f.canSee(rival, waiting.f.player));
    assert.deepEqual(rival.lastSeen, point(waiting.f.player));
  }
});

test('a short-sighted patrol checks the far edge of the terrace and the lower ring', () => {
  const tuning = createTuning({ game: 'Crosscut', settings });
  tuning.set('vision.radius', settings.find(s => s.id === 'vision.radius').min);
  for (const round of [1, 2]) {
    // Hide between the final two stairs of the circuit, then inside the grove.
    const angle = (round === 1 ? 2.5 : 1.5) * sector;
    for (const r of [court.outer, court.ring]) {
      const f = new Fight(tuning, 7, round, () => {});
      const [rival] = f.opponents;
      f.move(polar(r, angle));
      for (let i = 0; i < 33 / step && !rival.lastSeen; i++) f.tick();
      assert.ok(f.canSee(rival, f.player) && rival.lastSeen);
    }
  }
});

test('movement first turns through the shortest angle, then runs', () => {
  const { f, seconds } = closeDuel();
  const origin = point(f.player);
  f.move({ x: 240, y: origin.y });
  seconds(0.02);
  assert.equal(f.player.x, origin.x);
  assert.ok(Math.abs(Math.abs(f.player.facing) - 2) < 0.001);
  seconds(0.28);
  const turn = (Math.PI - 11.5 * Math.PI / 180) * 0.03 / 3;
  assert.ok(Math.abs(distance(f.player, origin) - 460 * (0.30 - turn)) < 0.1);
});

test('blink release, queued wave and wave bonus all use the same clock', () => {
  for (const delay of [0, 0.34, 0.36]) {
    const { f, cast, seconds } = closeDuel();
    // Keep the lane clear so a point-blank kill cannot reset the wave timer.
    f.opponents[0].y = 440;
    const origin = point(f.player);
    cast('w', { x: 2200, y: origin.y });
    seconds(0.12 - step);
    assert.equal(distance(f.player, origin), 0);
    if (!delay) cast('e', { x: 2720, y: origin.y });
    seconds(step);
    assert.ok(Math.abs(distance(f.player, origin) - 700) < 0.01);
    assert.equal(f.player.cooldowns.w, 4);
    assert.equal(f.player.boost, 0.5);
    if (delay) {
      seconds(delay);
      cast('e', { x: 2720, y: f.player.y });
    }
    seconds(0.15 - step);
    assert.equal(f.player.cooldowns.e, 0);
    seconds(step);
    const wave = f.projectiles.find(p => p.owner === 'player' && p.kind === 'wave');
    assert.ok(wave);
    assert.equal(wave.boosted, delay < 0.35);
    assert.equal(wave.speed, wave.boosted ? 2370 : 1901);
    assert.equal(f.player.cooldowns.e, 2);
  }
});

test('a wave bypasses guard harmlessly, but one unguarded hit ends the duel', () => {
  for (const guarded of [true, false]) {
    const { f, cast, seconds } = closeDuel();
    const [rival] = f.opponents;
    Object.assign(rival, { x: f.player.x + 235, y: f.player.y, guard: guarded ? 0.7 : 0 });
    Object.assign(f.player.cooldowns, { d: 8, w: 3, f: 4 });
    cast('e', rival);
    seconds(0.07);
    cast('q');
    assert.ok(f.player.guard > 0 && f.player.cast?.kind === 'wave');
    seconds(0.28);
    assert.equal(rival.alive, guarded);
    assert.equal(f.player.kills, guarded ? 0 : 1);
    assert.equal(f.phase, guarded ? 'fight' : 'won');
    if (guarded) assert.ok(f.projectiles[0].x > rival.x);
    else assert.deepEqual(f.player.cooldowns, { q: 0, w: 0, e: 0, d: 0, f: 0 });
  }
});

test('a wave clips the body at its edge and ignores a near miss above the head', () => {
  for (const offset of [145, 147]) {
    const { f, cast, seconds } = closeDuel();
    // Wave radius 120 plus the fighter's 26-unit collision radius.
    Object.assign(f.opponents[0], { x: f.player.x + 255, y: f.player.y + offset });
    cast('e', { x: f.player.x + 600, y: f.player.y });
    seconds(0.32);
    assert.equal(f.opponents[0].alive, offset > 146);
  }
});

test('a blink onto a rival stays within reach without overlapping or exceeding range', () => {
  for (let seed = 1; seed <= 30; seed++) {
    const { f, cast, seconds } = closeDuel(seed);
    const start = point(f.player);
    const [rival] = f.opponents;
    Object.assign(rival, { x: start.x + 620, y: start.y + (seed - 15) * 12 });
    cast('w', rival);
    seconds(0.14);
    assert.ok(distance(start, f.player) <= 700 + 1e-6);
    assert.ok(distance(f.player, rival) >= 84 - 1e-6);
    assert.ok(distance(f.player, rival) <= 94);
  }
});

test('rivals stop and watch without crowding the Stone player', () => {
  for (let seed = 1; seed <= 15; seed++) {
    const { f, cast, seconds } = closeDuel(seed);
    cast('d');
    seconds(3.6);
    const sentries = f.opponents.map(point);
    seconds(2.3);
    assert.ok(f.player.stone > 0);
    for (const [i, rival] of f.opponents.entries()) {
      assert.ok(distance(rival, f.player) > 94);
      assert.ok(distance(rival, sentries[i]) < 2);
    }
  }
});

test('a close blink allows both a wave and a sword attack, with time for a reply', () => {
  // Same two openings as the cold playtest. The gap between input events is 200 ms.
  for (const wave of [true, false]) {
    let kills = 0;
    for (let i = 0; i < 24; i++) {
      const { f, cast, seconds } = closeDuel(7, 1 + 2 * i);
      const [enemy] = f.opponents;
      cast('w', shift(enemy, direction(enemy, f.player), wave ? 264 : 108));
      seconds(0.20);
      assert.ok(f.player.cooldowns.w > 0);
      if (wave) cast('e', enemy);
      else f.move(point(enemy));
      // Less than Warden's 0.22 s reaction time has elapsed since arrival.
      seconds(0.02);
      assert.ok(!enemy.cast && !enemy.guard && !enemy.stone);
      seconds(0.60);
      if (!enemy.alive) kills++;
    }
    assert.ok(kills > 0 && kills < 24, `${wave ? 'Wave' : 'Sword'} killed ${kills}/24`);
  }
});

test('a reflected dagger tracks its sender until blink actually releases', () => {
  for (const early of [true, false]) {
    const { f, seconds, cast } = closeDuel();
    cast('f', f.opponents[0]);
    seconds(0.2 - step);
    assert.equal(f.projectiles.length, 0);
    seconds(step);
    assert.equal(f.player.cooldowns.f, 5);
    seconds(0.70);
    assert.ok(f.projectiles.some(p => p.reflected && p.target === 'player' && p.owner === 'warden'));
    if (!early) {
      // Wait to give the order until the return is too close to disjoint.
      for (let i = 0; i < 200; i++) {
        const blade = f.projectiles.find(p => p.reflected);
        if (!blade || distance(blade, f.player) < 44) break;
        seconds(step);
      }
    }
    cast('w', { x: 370, y: 720 });
    seconds(step);
    assert.ok(f.projectiles.some(p => p.reflected));
    // Allow the 120 ms blink plus up to 30 ms to turn back.
    seconds(0.16);
    if (early) {
      assert.ok(f.player.alive && !f.projectiles.some(p => p.target === 'player'));
    } else {
      assert.equal(f.phase, 'lost');
      assert.match(f.cause, /dagger/i);
    }
  }
});

test('a returned dagger can bounce off another guard, but Stone stops it', () => {
  for (const block of ['q', 'd']) {
    const { f, cast, seconds } = closeDuel();
    cast('f', f.opponents[0]);
    seconds(0.90);
    assert.ok(f.projectiles.some(p => p.reflected && p.owner === 'warden'));
    cast(block);
    seconds(0.43);
    const returned = f.projectiles.find(p => p.reflected);
    if (block === 'q') {
      assert.equal(returned?.owner, 'player');
      assert.equal(returned?.target, 'warden');
      assert.equal(returned?.speed, 1200);
    } else assert.equal(returned, undefined);
    assert.ok(f.player.alive);
  }
});

test('the last movement order wins, without changing a spell in progress', () => {
  for (const key of ['w', 'e', 'f']) {
    const { f, seconds, cast } = closeDuel();
    const start = point(f.player);
    const [rival] = f.opponents;
    if (key !== 'f') rival.y = 400;
    const forward = { x: start.x + 450, y: start.y };
    const west = { x: start.x - 500, y: start.y };
    const north = { x: start.x, y: start.y - 480 };
    cast(key, key === 'f' ? rival : forward);
    seconds(0.01);
    f.move(north);
    f.move(west, false);
    assert.deepEqual(f.snapshot().queuedMove, west);
    assert.equal(distance(start, f.player), 0);
    assert.ok(f.player.cast);
    seconds(0.30);
    assert.equal(f.snapshot().queuedMove, null);
    assert.ok(f.player.cooldowns[key] > 0);
    assert.deepEqual(f.player.goal, west);
    assert.ok(Math.abs(f.player.y - start.y) < 1);
    if (key === 'w') assert.ok(f.player.x > start.x + 275 && f.player.x < forward.x);
    else {
      assert.ok(f.player.x < start.x);
      assert.ok(f.projectiles.some(p => p.owner === 'player' && p.dir.x > 0.9));
    }
  }
});

test('moving during a spell turn waits for release, and S cancels the turn and queue', () => {
  for (const stop of [true, false]) {
    const { f, cast, seconds } = closeDuel();
    const start = point(f.player);
    cast('e', { x: start.x - 500, y: start.y });
    f.move({ x: start.x + 260, y: start.y });
    seconds(0.01);
    if (stop) f.stop();
    seconds(0.15);
    assert.equal(f.player.x, start.x);
    assert.equal(f.projectiles.length, 0);
    seconds(0.12);
    assert.equal(f.player.x > start.x, !stop);
    assert.equal(f.projectiles.length, stop ? 0 : 1);
    assert.equal(f.snapshot().queuedMove, null);
    if (!stop) assert.ok(f.projectiles[0].dir.x < -0.99);
  }
});

test('a follow-up after a blink runs before the buffered escape', () => {
  const { f, cast, seconds } = closeDuel();
  const start = point(f.player);
  const west = { x: start.x - 400, y: start.y };
  f.opponents[0].y = 400;
  cast('w', { x: start.x + 350, y: start.y });
  cast('e', { x: start.x + 1150, y: start.y });
  f.move(west);
  seconds(0.12);
  assert.equal(f.player.cast?.kind, 'wave');
  assert.equal(f.player.x, start.x + 350);
  seconds(0.20);
  assert.ok(f.projectiles.some(p => p.boosted && p.dir.x > 0.99));
  assert.deepEqual(f.player.goal, west);
  assert.ok(f.player.x < start.x + 350);
});

test('pursuit and movement replace each other in the same queue', () => {
  for (const pursue of [true, false]) {
    const { f, cast, seconds } = closeDuel();
    const [rival] = f.opponents;
    const ground = { x: f.player.x - 470, y: f.player.y };
    cast('e', ground);
    f.move(pursue ? ground : point(rival));
    f.move(pursue ? point(rival) : ground);
    assert.equal(f.snapshot().queuedTarget, pursue ? rival.id : null);
    assert.deepEqual(f.snapshot().queuedMove, pursue ? null : ground);
    seconds(0.22);
    assert.equal(f.player.target, pursue ? rival.id : null);
    assert.deepEqual(f.player.goal, pursue ? null : ground);
    assert.ok(f.projectiles.some(p => p.dir.x < -0.99));
    f.stop();
    assert.ok(!f.player.target && !f.player.goal);
  }
});

test('S cancels a pending attack, blink or spell and never retracts a released one', () => {
  for (const key of ['w', 'e', 'f']) {
    const { f, cast, seconds } = closeDuel();
    const start = point(f.player);
    cast(key, f.opponents[0]);
    if (key === 'w') cast('e', f.opponents[0]);
    f.move({ x: start.x - 300, y: start.y });
    seconds(0.01);
    f.stop();
    seconds(0.26);
    assert.ok(!f.player.cast && !f.player.goal && !f.player.target);
    assert.equal(f.snapshot().queuedMove, null);
    assert.equal(distance(start, f.player), 0);
    assert.equal(f.projectiles.length, 0);
    assert.equal(f.player.cooldowns[key], 0);
    assert.equal(f.player.cooldowns.e, 0);
  }
  const { f, cast, seconds } = closeDuel();
  cast('e', f.opponents[0]);
  seconds(0.17);
  f.stop();
  seconds(0.02);
  assert.ok(f.projectiles.length && f.player.cooldowns.e > 0);
});

test('moving away breaks pursuit before reaching the rival or finishing a sword turn', () => {
  for (const close of [false, true]) {
    const { f, seconds } = closeDuel();
    const [rival] = f.opponents;
    if (close) rival.x = f.player.x - 88;
    f.move(point(rival));
    seconds(0.01);
    assert.equal(f.player.target, rival.id);
    if (close) assert.equal(f.player.cast.remaining, f.player.cast.duration);
    else assert.ok(f.player.walk > 0 && !f.player.cast);
    const start = point(f.player);
    const exit = { x: start.x + (close ? 310 : -310), y: start.y };
    f.move(exit);
    assert.ok(!f.player.target && !f.player.cast);
    assert.deepEqual(f.player.goal, exit);
    seconds(0.08);
    assert.ok(distance(f.player, exit) < distance(start, exit));
  }
});

test('one tick before contact, moving breaks off the swing and S stops in place', () => {
  for (const stop of [false, true]) {
    const { f, cast, seconds } = closeDuel();
    const [rival] = f.opponents;
    const exit = point(f.player);
    cast('w', rival);
    seconds(0.12);
    cast('q');
    const start = point(f.player);
    f.move(point(rival));
    assert.ok(Math.abs(f.player.cast.duration - 0.30 * 100 / 110) < 1e-6);
    seconds(81 * step);
    assert.ok(f.player.cast.remaining > 0 && f.player.cast.remaining <= step);
    if (stop) f.stop();
    else f.move(exit);
    assert.ok(!f.player.cast && !f.player.target && !f.queuedMove && !f.queuedTarget);
    assert.deepEqual(f.player.goal, stop ? null : exit);
    seconds(0.12);
    assert.ok(rival.alive && f.player.guard > 0);
    assert.equal(f.player.meleeCooldown, 0);
    assert.equal(f.player.x < start.x, !stop);
  }
});

test('at minimum range the player can click their own feet to break off a swing', () => {
  const { f, seconds, cast } = closeDuel();
  const [rival] = f.opponents;
  cast('w', rival);
  seconds(0.12);
  assert.equal(distance(f.player, rival), 84);
  f.move(point(rival));
  seconds(0.18);
  assert.equal(f.player.cast?.kind, 'melee');
  assert.equal(f.attackTargetAt(point(f.player)), null);
  assert.equal(f.attackTargetAt({ x: rival.x, y: rival.y + 72 }), rival);
  f.move(point(f.player));
  seconds(0.12);
  assert.ok(!f.player.target && !f.player.cast && !f.player.meleeCooldown && rival.alive);
});

test('attacking again after cancelling starts a fresh swing, repeated clicks keep its timing', () => {
  const { f, cast, seconds } = closeDuel();
  const [rival] = f.opponents;
  const exit = point(f.player);
  cast('w', rival);
  f.move(point(rival));
  seconds(0.20);
  assert.equal(f.player.cast.kind, 'melee');
  f.move(exit);
  f.move(point(rival));
  assert.equal(f.player.cast.remaining, f.player.cast.duration);
  seconds(81 * step);
  assert.ok(rival.alive);
  f.move(point(rival));
  f.tick();
  assert.equal(f.phase, 'won');
  assert.equal(f.player.kills, 1);
  f.move(exit);
  assert.ok(!rival.alive && f.player.meleeCooldown > 0);
});

test('the crush starts on contact, leaves an audible spray and fades out without clipping', () => {
  const first = crushSamples(17);
  const other = crushSamples(2026);
  assert.notDeepEqual(first, other);
  for (const samples of [first, other]) {
    const rms = part => Math.sqrt(part.reduce((sum, s) => sum + s * s, 0) / part.length);
    assert.ok(samples.every(s => Math.abs(s) < 0.6), 'leave headroom for the sword and music');
    assert.ok(rms(samples.subarray(0, crushRate * 0.01)) > 0.05);
    assert.ok(rms(samples.subarray(crushRate * 0.3, crushRate * 0.55)) > 0.025);
    assert.ok(rms(samples.subarray(-crushRate * 0.04)) < 0.004);
  }
});

test('sword contact leads the death sound on the same tick, while a guard only rings', () => {
  for (const guarded of [false, true]) {
    const cues = [];
    const { f, seconds } = duel(7, 1, type => cues.push(type));
    Object.assign(f.player, centre, { facing: 0 });
    Object.assign(f.warden, centre, { x: centre.x + 88, guard: guarded ? 0.7 : 0 });
    f.move(point(f.warden));
    seconds(81 * step);
    assert.ok(!cues.includes('melee') && !cues.includes('fall'));
    cues.length = 0;
    f.tick();
    assert.deepEqual(cues, guarded ? ['melee', 'block'] : ['melee', 'fall', 'restore']);
  }
});

test('moving after a blocked swing ends pursuit and keeps the spent cooldown', () => {
  const { f, seconds } = closeDuel();
  const [rival] = f.opponents;
  rival.x = f.player.x + 88;
  rival.guard = f.player.guard = 0.7;
  const start = point(f.player);
  f.move(point(rival));
  seconds(82 * step);
  const cooldown = f.player.meleeCooldown;
  assert.ok(Math.abs(cooldown - (1.33 - 0.30) * 100 / 110) < 1e-6);
  assert.equal(f.player.target, rival.id);
  f.move({ x: start.x - 310, y: start.y });
  assert.equal(f.player.meleeCooldown, cooldown);
  assert.equal(f.player.target, null);
  seconds(0.08);
  assert.ok(f.player.x < start.x);
});

function blinkOntoApproach(seed, wait, click) {
  const match = duel(seed);
  const { f, cast, seconds } = match;
  f.move(point(f.player));
  seconds(wait);
  assert.ok(f.canSee(f.player, f.warden));
  cast('w', f.warden);
  seconds(click);
  assert.equal(f.move(point(f.warden)), false);
  if (click < 0.12) {
    assert.equal(f.queuedTarget, 'warden');
    seconds(0.12 - click);
  }
  assert.equal(f.player.target, 'warden');
  return match;
}

test('Blink and right-click keep a moving Warden in reach and visible across the stair lip', () => {
  for (const [wait, click] of [[3.695, 0.06], [4.46, 0.15]]) {
    const { f } = blinkOntoApproach(7, wait, click);
    const { player, warden } = f;
    const start = point(player);
    let sawContact = false;
    for (let i = 0; i < 0.7 / step && !f.over; i++) {
      const before = point(player);
      f.tick();
      assert.ok(distance(player, before) <= 460 * step + 1e-6);
      assert.ok(f.canSee(player, warden) && f.canSee(warden, player));
      if (player.cast?.kind === 'melee') {
        sawContact = true;
        assert.ok(distance(player, warden) <= 94 + 1e-6);
      }
    }
    assert.ok(sawContact && distance(player, start) > 10);
    assert.equal(f.phase, 'won');
    assert.equal(f.effects.filter(fx => fx.owner === 'player' && fx.type === 'raise').length, 1);
    assert.equal(f.effects.filter(fx => fx.type === 'melee').length, 1);
  }
});

test('a reflex Guard visibly blocks the sword before the rival starts a fresh counter', () => {
  const { f, seconds, cast } = blinkOntoApproach(8, 3.65, 0.06);
  seconds(0.30);
  assert.ok(f.warden.guard && f.player.meleeCooldown > 0);
  assert.ok(f.effects.some(fx => fx.owner === 'warden' && fx.type === 'block' && fx.meleeBlock));
  assert.ok(!f.warden.cast && !f.warden.meleeCooldown);
  seconds(0.18);
  const guard = f.effects.find(fx => fx.type === 'guard');
  const counter = f.effects.find(fx => fx.type === 'raise' && fx.owner === 'warden');
  assert.ok(guard.age - counter.age >= 0.22 - 1e-6);
  cast('q');
  seconds(0.30);
  assert.ok(f.player.alive && f.warden.meleeCooldown > 0);
  assert.ok(f.effects.some(fx => fx.owner === 'player' && fx.meleeBlock));
});

test('when two pursuits enter reach together the earlier order wins either way', () => {
  for (const playerFirst of [false, true]) {
    const { f, seconds, cast } = duel(7, 2);
    Object.assign(f.player, centre, { x: centre.x - 200, facing: 0 });
    Object.assign(f.hunter, centre, { x: centre.x + 200, facing: Math.PI });
    cast('q');
    if (!playerFirst) seconds(0.45);
    assert.equal(f.hunter.target, playerFirst ? null : 'player');
    f.move(point(f.hunter));
    for (let i = 0; i < 1 / step && !f.over; i++) f.tick();
    const swings = f.effects.filter(fx => fx.type === 'raise');
    assert.equal(swings.length, 2);
    assert.equal(swings[0].age, swings[1].age);
    assert.equal(f.phase, playerFirst ? 'won' : 'lost');
  }
});

function incomingSwing(round) {
  const match = duel(7, round);
  const { f, seconds } = match;
  const [rival] = f.opponents;
  Object.assign(f.player, centre, { facing: 0 });
  Object.assign(rival, centre, { x: centre.x - 94, facing: 0 });
  f.move(point(f.player));
  const delay = settings.find(s => s.id === rival.id + '.react').default;
  seconds(delay);
  assert.equal(rival.target, 'player');
  assert.equal(rival.cast, null);
  for (let i = 0; i < 3 && !rival.cast; i++) f.tick();
  assert.equal(rival.cast?.kind, 'melee');
  return match;
}

test('both rivals wait on first sight and follow a running defender at walking speed', () => {
  for (const round of [1, 2]) {
    const { f, seconds } = incomingSwing(round);
    const [rival] = f.opponents;
    const start = point(rival);
    f.move({ x: centre.x + 340, y: centre.y });
    seconds(81 * step);
    assert.ok(!f.over && !rival.meleeCooldown);
    assert.ok(Math.abs(distance(start, rival) - 460 * 81 * step) < 1e-5);
    f.tick();
    assert.equal(f.phase, 'lost');
    assert.match(f.cause, /sword/);
  }
});

test('Blinking through a rival breaks the old swing even when the new spot is in reach', () => {
  for (const round of [1, 2]) {
    const { f, seconds, cast } = incomingSwing(round);
    const [rival] = f.opponents;
    cast('w', { x: rival.x - 90, y: rival.y });
    seconds(0.15);
    assert.ok(f.player.cooldowns.w > 0 && distance(f.player, rival) <= 94);
    assert.ok(!rival.cast && !rival.meleeCooldown);
    seconds(0.14);
    assert.ok(f.player.alive && !rival.cast && !rival.meleeCooldown);
    assert.ok(!f.effects.some(fx => fx.type === 'melee'));
  }
});

test('a real escape costs no sword cooldown and Stone contact spends it', () => {
  for (const escape of [true, false]) {
    const { f, seconds, cast } = incomingSwing(1);
    seconds(81 * step);
    if (escape) f.player.x += 100;
    else cast('d');
    f.tick();
    assert.ok(f.player.alive);
    assert.equal(f.warden.meleeCooldown > 0, !escape);
    assert.equal(f.effects.some(fx => fx.type === 'melee'), !escape);
    assert.equal(f.effects.some(fx => fx.meleeBlock), !escape);
  }
});

test('Stone blocks damage and actions until a move order or six seconds', () => {
  for (const cancel of [true, false]) {
    const { f, cast, seconds } = closeDuel();
    cast('f', f.opponents[0]);
    seconds(0.85);
    cast('d');
    const start = point(f.player);
    assert.equal(f.player.cooldowns.d, 12);
    for (const k of ['q', 'w', 'e', 'f']) cast(k, f.opponents[0]);
    f.stop();
    seconds(1.0);
    assert.ok(f.player.alive && !f.player.cast && !f.player.guard);
    assert.equal(distance(f.player, start), 0);
    if (cancel) {
      f.move({ x: 350, y: start.y });
      seconds(0.15);
      assert.ok(f.player.x < start.x);
    } else {
      seconds(5 - step);
      assert.ok(f.player.stone > 0);
      seconds(step);
    }
    assert.equal(f.player.stone, 0);
    assert.ok(f.player.cooldowns.d >= 5.99);
  }
});

// Isolate the walk from attacks and moving obstacles. Check every simulation
// step, including the segment between the last two steps at a corner.
function walkOrder(f, destination) {
  assert.ok(f.move(destination));
  const goal = point(f.player.goal);
  const path = [];
  for (let i = 0; i < 2400 && f.player.goal; i++) {
    const prev = point(f.player);
    f.tick();
    const p = point(f.player);
    assert.ok(distance(prev, p) <= 460 * step + 1e-6);
    assert.ok(walkable(p) && walkable({ x: (p.x + prev.x) / 2, y: (p.y + prev.y) / 2 }));
    path.push(p);
  }
  assert.ok(distance(f.player, goal) < 1e-5);
  return path;
}

test('all eight stairs carry a round trip across the ring and around the upper path', () => {
  const { f } = duel();
  f.warden.alive = false;
  Object.assign(f.player, centre);
  for (let i = 0; i < court.stairs; i++) {
    const axis = i * sector;
    const outward = walkOrder(f, polar(1160, axis));
    assert.ok(outward.some(p => radial(p) > court.low && radial(p) < court.high && onSpoke(p)));
    const across = walkOrder(f, polar(1160, axis + sector));
    assert.ok(across.every(p => radial(p) >= court.high));
    const back = walkOrder(f, centre);
    assert.ok(back.some(p => radial(p) > court.low && radial(p) < court.high && onSpoke(p)));
  }
});

test('a ledge sends walkers to the near stair, and clicks on the wall or outside snap to floor', () => {
  const { f } = duel();
  f.warden.alive = false;
  const angle = 0.24;
  Object.assign(f.player, polar(650, angle));
  const trip = walkOrder(f, polar(1140, angle));
  const stairs = trip.filter(p => radial(p) > court.low + 1 && radial(p) < court.high - 1);
  assert.ok(stairs.length && stairs.every(p => Math.abs(bearing(p)) <= court.halfAngle + 1e-8));
  for (const [r, expected] of [[4000, court.outer], [920, court.high], [820, court.low]]) {
    walkOrder(f, polar(r, sector / 2));
    assert.ok(Math.abs(radial(f.player) - expected) < 1e-5);
  }
});

test('Blink crosses a cliff, while short casts and distant edge clicks still land in reach', () => {
  for (const [from, to] of [[610, 1170], [1080, 480], [220, 1300], [1310, 3500], [670, 895]]) {
    const { f, cast, seconds } = duel();
    const angle = sector / 2;
    const start = polar(from, angle);
    Object.assign(f.player, start, { facing: angle + (to < from ? Math.PI : 0) });
    cast('w', polar(to, angle));
    seconds(0.12);
    assert.ok(walkable(f.player));
    assert.ok(distance(f.player, start) <= 700 + 1e-6);
    if (to === 1170 || to === 480) assert.ok(distance(f.player, polar(to, angle)) < 1e-5);
    if (to === 3500) assert.ok(Math.abs(radial(f.player) - court.outer) < 1e-5);
  }
});

test('the upper quarter of a stair grants high sight, still bounded by the vision radius', () => {
  const { f } = duel();
  const { player, warden } = f;
  Object.assign(player, polar(680, 0));
  Object.assign(warden, polar(court.high, 0));
  const state = f.snapshot();
  assert.equal(state.visionRadius, 980);
  assert.equal(state.player.elevation, 0);
  assert.equal(state.opponents[0].elevation, 1);
  assert.ok(!state.opponents[0].visible && state.opponents[0].seesPlayer);
  assert.ok(f.canSee(player, polar(court.high - 1, 0)));
  Object.assign(player, polar(924, 0));
  assert.ok(!f.hasHighSight(player) && !f.canSee(player, point(warden)));
  Object.assign(warden, polar(1100, 0));
  assert.ok(!f.canSee(player, warden));
  Object.assign(player, polar(925, 0));
  assert.ok(f.hasHighSight(player) && f.canSee(player, warden));
  assert.ok(f.canSee(player, shift(player, { x: -1, y: 0 }, f.visionRadius)));
  assert.ok(!f.canSee(player, shift(player, { x: -1, y: 0 }, f.visionRadius + 1)));
});

test('contact on an open stair reveals only the fighter, never a point behind the lip', () => {
  const { f } = duel();
  for (let i = 0; i < court.stairs; i++) {
    const angle = i * sector;
    Object.assign(f.player, polar(870, angle));
    Object.assign(f.warden, polar(983, angle));
    assert.ok(f.canSee(f.player, f.warden) && f.canSee(f.warden, f.player));
    assert.equal(f.attackTargetAt(point(f.warden)), f.warden);
    assert.ok(!f.canSee(f.player, point(f.warden)));
    Object.assign(f.warden, polar(1020, angle));
    assert.ok(!f.canSee(f.player, f.warden));
  }
});

test('active and queued pursuit stop at the last visible point, and a hidden rival cannot be targeted', () => {
  for (const queued of [false, true]) {
    const { f, cast, seconds } = duel();
    const last = polar(958, 0);
    Object.assign(f.player, polar(510, 0));
    Object.assign(f.warden, last);
    if (queued) cast('e', centre);
    f.move(last);
    assert.equal(queued ? f.queuedTarget : f.player.target, 'warden');
    seconds(0.04);
    Object.assign(f.warden, polar(1030, 0));
    seconds(0.20);
    assert.ok(!f.queuedTarget && !f.player.target);
    assert.deepEqual(f.player.goal, last);
    assert.equal(f.attackTargetAt(f.warden), null);
    cast('f', f.warden);
    assert.ok(!f.player.cast && !f.player.cooldowns.f);
    assert.ok(f.move(point(f.warden)));
    assert.deepEqual(f.player.goal, point(f.warden));
  }
});

test('losing sight interrupts a Dagger lock, but released shots and ground-aimed waves still hit', () => {
  for (const action of ['lock', 'released', 'wave']) {
    const { f, cast, seconds } = duel();
    // A short shot arrives before Warden can reflect it.
    Object.assign(f.player, polar(780, 0), { facing: 0 });
    Object.assign(f.warden, polar(958, 0));
    if (action !== 'wave') {
      cast('f', f.warden);
      f.move(centre);
      seconds(action === 'released' ? 0.20 : 0.10);
    }
    Object.assign(f.warden, polar(1020, 0));
    assert.ok(!f.canSee(f.player, f.warden));
    if (action === 'wave') cast('e', f.warden);
    seconds(0.40);
    if (action === 'lock') {
      assert.ok(f.warden.alive && !f.player.cooldowns.f && !f.player.cast && !f.projectiles.length);
      assert.deepEqual(f.player.goal, centre);
    } else assert.equal(f.phase, 'won');
  }
});

test('a sword in reach must still step around the lip before swinging', () => {
  const { f, cast, seconds } = duel();
  Object.assign(f.player, polar(court.high, 0.30), { facing: 0 });
  Object.assign(f.warden, polar(court.high, 0.39), { facing: Math.PI });
  assert.ok(distance(f.player, f.warden) < 94);
  cast('q');
  f.move(point(f.warden));
  assert.ok(f.player.target && !f.player.cast);
  seconds(0.10);
  assert.ok(f.player.walk > 0 && f.player.cast?.kind === 'melee');
  seconds(0.30);
  assert.equal(f.phase, 'won');
});

test('every grove blocks vision in both directions while each stair mouth stays open', () => {
  const { f } = duel();
  for (let i = 0; i < court.stairs; i++) {
    const axis = i * sector;
    for (const angle of [axis, axis + sector / 2]) {
      const a = polar(1100, angle), b = polar(590, angle);
      assert.ok(distance(a, b) < f.visionRadius);
      assert.equal(treesBlock(a, b), angle !== axis);
      assert.equal(treesBlock(b, a), angle !== axis);
      // Both actors can look downhill. Moving from a grove to a stair restores sight.
      for (const [observer, target] of [[f.player, f.warden], [f.warden, f.player]]) {
        Object.assign(observer, a);
        Object.assign(target, b);
        assert.equal(f.canSee(observer, target), angle === axis);
        assert.ok(!f.canSee(target, observer));
      }
    }
  }
  for (const tree of trees) {
    assert.ok(!walkable(tree));
    assert.ok(treesBlock(polar(1060, bearing(tree)), polar(610, bearing(tree))));
  }
});

test('two fighters at the same height can break sight on opposite sides of the same grove', () => {
  const { f, cast, seconds } = duel();
  Object.assign(f.player, polar(975, 0));
  Object.assign(f.warden, polar(975, 0.25));
  assert.ok(f.canSee(f.player, f.warden));
  cast('f', f.warden);
  seconds(0.03);
  assert.equal(f.player.cast.kind, 'dagger');
  const last = point(f.warden);
  Object.assign(f.warden, polar(975, sector));
  seconds(0.04);
  assert.ok(distance(f.player, f.warden) < f.visionRadius);
  assert.ok(!f.canSee(f.player, f.warden) && !f.canSee(f.warden, f.player));
  assert.deepEqual(f.player.lastSeen, last);
  assert.ok(!f.player.cast && !f.player.cooldowns.f && !f.attackTargetAt(f.warden));
  Object.assign(f.player, polar(1230, 0));
  assert.ok(f.canSee(f.player, f.warden) && f.canSee(f.warden, f.player));
});

test('neither rival can target or track a fighter through trees even from above', () => {
  for (const round of [1, 2]) {
    const { f, cast, seconds } = duel(7, round);
    const rival = f.opponents[0];
    const watch = polar(1100, sector / 2);
    Object.assign(f.player, polar(690, sector / 2));
    Object.assign(rival, watch, { lastSeen: null });
    cast('q');
    // Keep the sight line fixed past the opening attack delay.
    for (let i = 0; i < 18; i++) {
      Object.assign(rival, watch);
      seconds(0.08);
      assert.ok(!rival.target && !rival.cast && !rival.lastSeen && !f.projectiles.length);
    }
    Object.assign(f.player, polar(690, 0));
    Object.assign(rival, polar(1100, 0));
    seconds(0.1);
    assert.ok(rival.lastSeen && !rival.cast);
    seconds(0.27);
    assert.ok(rival.cast);
  }
});

test('a hidden Warden can fire downhill through a stair opening without giving away the cast by sound', () => {
  const cues = [];
  const { f, cast, seconds } = duel(7, 1, type => cues.push(type));
  Object.assign(f.player, polar(690, 0));
  Object.assign(f.warden, polar(1100, 0));
  cast('q');
  seconds(1.42);
  assert.ok(!f.canSee(f.player, f.warden));
  assert.ok(f.projectiles.some(shot => shot.kind === 'wave' && shot.owner === 'warden'));
  assert.deepEqual(cues, ['guard']);
});

test('rivals hold sight of Stone on the terrace without pacing over the stair lip', () => {
  for (const round of [1, 2]) {
    const { f, cast, seconds } = duel(7, round);
    const [rival] = f.opponents;
    Object.assign(f.player, polar(1060, 0));
    Object.assign(rival, polar(960, 0));
    cast('d');
    seconds(2);
    const watch = point(rival);
    seconds(3);
    assert.ok(f.canSee(rival, f.player) && distance(rival, f.player) > 94);
    assert.ok(distance(rival, watch) < 2);
  }
});

test('a rival without a recent sighting searches other stairs until it finds the player', () => {
  for (const round of [1, 2]) {
    const { f, cast } = duel(7, round);
    const [rival] = f.opponents;
    Object.assign(f.player, polar(1310, 3 * sector));
    Object.assign(rival, centre, { lastSeen: null });
    cast('q');
    assert.ok(!f.canSee(rival, f.player));
    for (let i = 0; i < 16 / step && !f.canSee(rival, f.player); i++) {
      assert.ok(!rival.target && !rival.cast && !rival.lastSeen);
      f.tick();
      assert.ok(walkable(rival));
    }
    assert.ok(f.canSee(rival, f.player) && f.hasHighSight(rival));
  }
});

test('both rivals lose sight on the stairs, check the last sighting and reacquire from above', () => {
  for (const round of [1, 2]) {
    const { f, cast, seconds } = duel(7, round);
    const [rival] = f.opponents;
    Object.assign(f.player, polar(615, 0), { facing: 0 });
    Object.assign(rival, polar(100, 0), { facing: 0 });
    f.move(polar(1220, 0));
    cast('q');
    seconds(1);
    assert.ok(!f.canSee(rival, f.player) && !rival.target && !rival.cast);
    const last = point(rival.lastSeen);
    assert.ok(radial(last) < court.high && radial(last) > court.high - 2);
    assert.deepEqual(rival.goal, last);
    seconds(0.60);
    assert.deepEqual(rival.lastSeen, last);
    seconds(0.90);
    assert.ok(f.hasHighSight(rival) && f.canSee(rival, f.player));
    assert.equal(rival.cast?.kind, round === 1 ? 'wave' : 'dagger');
  }
});

test('a sword draws, accelerates into the real hit, then carries through or springs off a block', () => {
  for (const blocked of [false, true]) {
    const { f, seconds } = closeDuel();
    f.warden.x = f.player.x + 88;
    if (blocked) f.warden.guard = .7;
    const pose = () => gesture(f.player, f.effects, true);
    f.move(point(f.warden));
    assert.ok(pose().load > 0);
    seconds(48 * step);
    assert.equal(pose().load, 1);
    seconds(26 * step);
    assert.ok(pose().drive > .6 && pose().drive < 1);
    assert.equal(pose().follow, 0);
    assert.equal(f.player.meleeCooldown, 0);
    seconds(8 * step);
    assert.ok(f.player.meleeCooldown > 0);
    assert.equal(pose().swordBlocked, blocked);
    assert.equal(pose().drive, 1);
    assert.equal(f.warden.alive, blocked);
    assert.equal(gesture(f.warden, f.effects, true).struck > 0, !blocked);
    seconds(.09);
    assert.equal(gesture(f.warden, f.effects, true).struck, 0);
    assert.ok(pose().follow > .93);
    assert.equal(gesture(f.player, f.effects, false).follow, 0);
    seconds(.135);
    assert.equal(pose().action, blocked ? null : 'melee');
    seconds(.05);
    assert.equal(pose().action, null);
  }
});

test('a late ground cancel leaves no blade or recovery and lets a new swing start', () => {
  const { f, seconds } = closeDuel();
  f.warden.x = f.player.x + 88;
  f.move(point(f.warden));
  seconds(81 * step);
  assert.ok(gesture(f.player, f.effects, true).drive > .99);
  f.move({ x: f.player.x - 200, y: f.player.y });
  assert.equal(gesture(f.player, f.effects, true).action, null);
  assert.equal(f.player.meleeCooldown, 0);
  f.move(point(f.warden));
  const next = gesture(f.player, f.effects, true);
  assert.ok(next.load > 0 && !next.drive && !next.follow);
});

test('casts pose on input and recover only after a real release at 30, 60 and 144 Hz', () => {
  for (const fps of [30, 60, 144]) {
    const { f, seconds, cast } = duel();
    const pose = () => gesture(f.player, f.effects, true);
    cast('e', centre);
    assert.ok(pose().load > 0);
    let frame = 0, ticks = 0, maxLoad = 0, maxDrive = 0, maxFollow = 0;
    while (ticks < 165) {
      const next = Math.round(++frame / fps / step);
      seconds((next - ticks) * step);
      ticks = next;
      const key = pose();
      if (f.player.cast) {
        maxLoad = Math.max(maxLoad, key.load);
        assert.equal(key.follow, 0);
      }
      if (f.projectiles.length) {
        maxDrive = Math.max(maxDrive, key.drive);
        maxFollow = Math.max(maxFollow, key.follow);
      }
    }
    assert.ok(maxLoad > .95 && maxDrive > .95 && maxFollow > .95, 'peak poses at ' + fps);
    assert.equal(pose().action, null);
  }
});

test('stopping the cast cancels the animation and the next order can replace a finish', () => {
  const { f, seconds, cast } = duel();
  const pose = () => gesture(f.player, f.effects, true);
  cast('e', centre);
  seconds(.14);
  f.stop();
  assert.equal(pose().action, null);
  assert.equal(pose().follow, 0);
  cast('w', centre);
  seconds(.09);
  cast('e', centre);
  seconds(.03);
  assert.equal(pose().action, 'wave');
  assert.ok(pose().land > 0 && pose().load > 0);
  seconds(.15);
  assert.ok(f.projectiles[0].boosted);
  assert.equal(pose().drive, 1);
  seconds(.1);
  assert.ok(pose().follow > .7);
  assert.equal(gesture(f.player, f.effects, false).follow, 0);
  cast('d');
  assert.equal(pose().action, null);
});

test('the two defences protect immediately while the character braces or folds', () => {
  const { f, seconds, cast } = duel();
  const pose = () => gesture(f.player, f.effects, true);
  cast('q');
  assert.ok(f.player.guard && pose().guard);
  seconds(.05);
  assert.equal(pose().guard, 1);
  cast('d');
  assert.ok(f.player.stone && !pose().guard);
  assert.equal(pose().seal, 0);
  assert.equal(gesture(f.player, f.effects, false).seal, 1);
  seconds(.065);
  assert.ok(pose().seal > .5 && pose().seal < 1);
  seconds(.06);
  assert.equal(pose().seal, 1);
  f.move(centre);
  assert.equal(pose().seal, 0);
  assert.equal(pose().rise, 1);
  seconds(.25);
  assert.equal(pose().rise, 0);
});

test('the knife leaves the casting hand, joins the true path and reflects at the shield', () => {
  for (const range of [84, 160, 610]) {
    const hand = { x: 95, y: -35, height: 65 };
    const target = { x: range, y: 0 };
    let last = -1;
    for (let x = 0; x < range - 26; x += 4) {
      const s = { x, y: 0, spent: x, reflected: false };
      const blade = thrownBlade(s, target, hand);
      if (!x && range > 210) {
        assert.equal(blade.x, hand.x);
        assert.equal(blade.y, hand.y);
        assert.equal(blade.height, hand.height);
      }
      assert.ok(blade.x > last && blade.x < range, 'tip travels forward without overshooting');
      last = blade.x;
      if (x >= Math.min(210, range - 30)) {
        assert.deepEqual(blade, { x, y: 0, height: 44, size: 1 });
      }
      assert.deepEqual(thrownBlade({ ...s, reflected: true }, target, hand), { x, y: 0, height: 44, size: 1 });
    }
  }
});
