// node --test scripts/test-sleepwalk-fm.mjs
import assert from 'node:assert/strict';
import test from 'node:test';
import { dreams } from '../src/prototypes/sleepwalk-fm/dreams.ts';
import { Orbit, radius, normalAt } from '../src/prototypes/sleepwalk-fm/orbit.ts';
import { Box3, Group, Raycaster, Vector3 } from 'three';
import { velvet, trio } from '../src/prototypes/sleepwalk-fm/captains.ts';
import { Fold } from '../src/prototypes/sleepwalk-fm/fold.ts';
import { Flock, releaseTime } from '../src/prototypes/sleepwalk-fm/flock.ts';

const dt = 1 / 60;
test('the patterned mantle covers both profiles from shoulder to hem while walking', () => {
  const stage = new Group();
  const game = new Flock(0);
  game.player.x = game.player.z = game.player.angle = game.player.vx = 0;
  game.player.vz = 4.6;
  const draw = velvet(stage);
  for (let i = 0; i < 30; i += 3) {
    draw(game, i * dt, dt * 3, false, false);
    stage.updateMatrixWorld();
    for (const side of [-1, 1]) {
      const panel = stage.getObjectByName(side < 0 ? 'Left wing' : 'Right wing');
      for (const height of [0.62, 0.88, 1.13]) {
        const ray = new Raycaster(new Vector3(2 * side, height, 0), new Vector3(-side, 0, 0));
        const hit = ray.intersectObject(panel)[0];
        assert.ok(hit && side * hit.point.x > 0.46, panel.name + ' has a gap at ' + height);
      }
    }
  }
});

test('Velvet streams, rebounds and settles at different render rates', () => {
  for (const fps of [30, 60, 144]) {
    const stage = new Group(), game = new Flock(0);
    const pose = velvet(stage);
    const wings = ['Left wing', 'Right wing'].map(name => stage.getObjectByName(name));
    const running = [], stopping = [];
    let tick = 0, start;
    for (let frame = 1; frame <= fps * 2; frame++) {
      while (tick < Math.floor(frame * 60 / fps)) {
        game.step(dt, 0, tick < 60 ? -1 : 0, false, false);
        if (++tick === 60) start = game.player.z;
      }
      pose(game, frame / fps, 1 / fps, false, false);
      const [a, b] = wings.map(wing => wing.material.uniforms.bend.value);
      if (frame > fps * 0.4 && frame <= fps) running.push([a, b]);
      if (frame > fps) stopping.push((a + b) / 2);
    }
    assert.ok(running.every(([a, b]) => Math.min(a, b) > 0.1));
    assert.ok(running.some(([a, b]) => a - b > 0.2) && running.some(([a, b]) => b - a > 0.2));
    assert.ok(stopping[0] > 0.2 && Math.min(...stopping) < -0.07);
    assert.ok(Math.abs(stopping.at(-1)) < 0.01);
    assert.ok(Math.abs(start - game.player.z - 0.86) < 0.02);
  }
});

test('coast time affects release without slowing a reversal', () => {
  const quick = new Flock(0), long = new Flock(0);
  for (const direction of [-1, 1]) {
    for (let i = 0; i < 15; i++) {
      quick.step(dt, 0, direction, false, false, 60);
      long.step(dt, 0, direction, false, false, 175);
      assert.deepEqual(quick.player, long.player);
    }
  }
  quick.step(dt, 0, 0, false, false, 60);
  long.step(dt, 0, 0, false, false, 175);
  assert.ok(long.player.vz > quick.player.vz);
});

test('Velvet opens both wing eyes while calling and folds them on release', () => {
  const stage = new Group();
  const game = new Flock(0);
  const pose = velvet(stage);
  const wings = ['Left wing', 'Right wing'].map(name => stage.getObjectByName(name));
  const span = () => wings.map(wing => wing.localToWorld(new Vector3(0.6, -0.8, 0)));
  for (const reduced of [false, true]) {
    pose(game, 0, dt, false, reduced);
    const [left, right] = span();
    for (let i = 0; i < 30; i++) pose(game, i * dt, dt, true, reduced);
    const [a, b] = span();
    assert.ok(a.distanceTo(b) > left.distanceTo(right) + 0.4);
    for (const wing of wings) assert.ok(wing.material.uniforms.openEye.value > 0.99);
    for (let i = 0; i < 30; i++) pose(game, i * dt, dt, false, reduced);
    for (const wing of wings) assert.ok(wing.material.uniforms.openEye.value < 0.01);
  }
});

test('Velvet takes a breath, conducts a held whistle and settles on release', () => {
  const stage = new Group(), game = new Flock(0);
  const pose = velvet(stage);
  const wing = stage.getObjectByName('Right wing').parent;
  const torso = wing.parent.parent;
  const heights = [], beats = [];
  for (let i = 0; i < 130; i++) {
    pose(game, i * dt, dt, i < 90, false);
    heights.push(torso.position.y);
    if (i >= 30 && i < 90) beats.push(wing.rotation.z);
  }
  assert.ok(Math.min(...heights.slice(0, 6)) < 0.52);
  assert.ok(Math.max(...heights.slice(6, 20)) > 0.61);
  assert.ok(Math.max(...beats) - Math.min(...beats) > 0.18);
  assert.ok(Math.abs(wing.rotation.z) < 0.02);
});

test('each launch leaves the raised wing and a volley keeps a supporting boot', () => {
  for (const reduced of [false, true]) {
    const stage = new Group(), game = new Flock(0);
    const pose = velvet(stage);
    const wings = ['Left wing', 'Right wing'].map(name => stage.getObjectByName(name).parent);
    const boots = ['Left boot', 'Right boot'].map(name => stage.getObjectByName(name));
    const box = new Box3(), order = [];
    for (let i = 0; i < 84; i++) {
      game.step(dt, i >= 30 && i < 52 ? 1 : 0, 0, i >= 35, i < 54);
      pose(game, game.time, dt, i >= 35, reduced);
      stage.updateMatrixWorld();
      const soles = boots.map(boot => box.setFromObject(boot, true).min.y);
      assert.ok(Math.abs(Math.min(...soles)) < 0.002);
      for (const { flight } of game.fuzzies) {
        if (!flight || flight.t < releaseTime || flight.t >= releaseTime + dt) continue;
        const { x, z, angle } = game.player;
        const offset = (flight.via.x - x) * Math.cos(angle) - (flight.via.z - z) * Math.sin(angle);
        const side = offset > 0 ? 1 : 0;
        assert.ok(Math.abs(offset) > 0.9);
        assert.ok(wings[side].rotation.z > wings[1 - side].rotation.z + 0.12);
        if (!order.length && !reduced) assert.ok(soles[side] > 0.04);
        order.push(side);
      }
    }
    assert.deepEqual(order, [1, 0, 1, 0, 1, 0]);
  }
});

test('Trio follows the shade in both dreams and peeks out on a theft', () => {
  for (const dream of [2, 8]) {
    const stage = new Group();
    const game = new Flock(dream);
    const pose = trio(stage);
    const coat = stage.getObjectByName('Trio');
    const lookout = stage.getObjectByName('Lookout');
    pose(game, 0, dt, false);
    const resting = lookout.position.y;
    for (let i = 0; i < 300 && !game.stolen; i++) game.step(dt, 0, 0, false, false);
    assert.ok(game.stolen > 0);
    // Hold the idle clock still to isolate the response to a theft.
    pose(game, 0, dt, false);
    assert.ok(lookout.position.y > resting + 0.05);
    for (let i = 0; i < 120; i++) {
      game.step(dt, 0, -1, true, true);
      pose(game, game.time, dt, true);
      assert.equal(coat.position.x, game.rival.x);
      assert.equal(coat.position.z, game.rival.z);
      coat.updateMatrixWorld();
      coat.traverse(node => assert.ok(node.matrixWorld.elements.every(Number.isFinite)));
    }
  }
});

test('both captains plant a boot through each stride and settle when stopped', () => {
  for (const captain of [velvet, trio]) {
    const stage = new Group();
    const game = new Flock(2);
    const walker = captain === velvet ? game.player : game.rival;
    const pose = captain(stage);
    const boots = ['Left boot', 'Right boot'].map(name => stage.getObjectByName(name));
    const bounds = new Box3();
    const lifted = [false, false];
    for (const speed of [1.5, 6.2, 0]) {
      walker.vx = 0;
      walker.vz = speed;
      for (let i = 0; i < (speed ? 90 : 1); i++) {
        pose(game, i * dt, dt, false, false);
        stage.updateMatrixWorld();
        const soles = boots.map(boot => bounds.setFromObject(boot, true).min.y);
        assert.ok(Math.abs(Math.min(...soles)) < 0.002, captain.name + ' lost ground contact');
        if (!speed) assert.ok(Math.max(...soles) < 0.002);
        soles.forEach((y, index) => { if (y > 0.06) lifted[index] = true; });
      }
    }
    assert.ok(lifted.every(Boolean));
  }
});

function play(game, frames, x = 0, z = 0, call = false, fling = false) {
  for (let i = 0; i < frames; i++) game.step(dt, x, z, call, fling);
}

function checkCounts(game) {
  assert.equal(game.fuzzies.length, 300);
  assert.equal(game.following, game.fuzzies.filter((f) => f.state === 'following').length);
  assert.equal(game.tuned, game.fuzzies.filter((f) => f.state === 'tuned').length);
  assert.equal(game.stolen, game.fuzzies.filter((f) => f.stolen).length);
  for (const f of [game.player, ...game.fuzzies]) {
    if (game.width) assert.ok(Math.abs(f.x) <= game.width + 0.001 && Math.abs(f.z) <= 27.001);
    else assert.ok(Math.hypot(f.x, f.z) <= 27.001);
    assert.ok(Number.isFinite(f.vx + f.vz));
  }
}

test('the whistle expands, the crowd warns before scattering, and the edge holds', () => {
  const game = new Flock(0);
  assert.equal(game.following, 12);
  play(game, 10, 0, 0, true);
  assert.ok(game.radius > 1 && game.radius < 7);
  play(game, 410, 0, 0, true);
  assert.equal(game.radius, 7);
  assert.ok(game.following > 45 && game.panic < 1.6);
  assert.ok(game.fuzzies.some((f) => f.state === 'following' && f.y > 0.1));
  const before = game.following;
  play(game, 65, 0, 0, true);
  assert.ok(game.following < 0.75 * before && game.panic > 8);
  play(game, 480, -1, 1);
  assert.ok(Math.hypot(game.player.x, game.player.z) >= 25);
  checkCounts(game);
});

test('a single out-of-range toss arcs forward and calls the nearest strays back', () => {
  const game = new Flock(0);
  play(game, 1, 0, 0, false, true);
  const flier = game.fuzzies.find((f) => f.state === 'flying');
  assert.ok(flier);
  play(game, 23);
  assert.ok(flier.y > 3);
  play(game, 36);
  assert.equal(game.thrown, 1);
  assert.equal(game.tuned, 0);
  assert.equal(flier.state, 'following');
  assert.ok(game.recruited > 1 && Math.abs(game.echo.z - 2) < 0.01);
  checkCounts(game);
});

test('an airborne fuzzy tracks the TV even after the player runs away', () => {
  const game = new Flock(1);
  play(game, 80, 0, -1, true);
  assert.ok(game.inRange);
  play(game, 1, 0, 0, false, true);
  const flier = game.fuzzies.find((f) => f.state === 'flying');
  for (let i = 0; i < 60 && !game.tuned; i++) play(game, 1, -1, 1);
  assert.ok(!game.inRange);
  assert.equal(game.tuned, 1);
  assert.equal(flier.y, 3.5);
  assert.ok(Math.hypot(flier.x - game.tv.x, flier.z - game.tv.z) < 0.001);
});

for (const dream of dreams.keys()) {
  test(`dream ${dream + 1} can be completed through movement and the two actions alone`, () => {
    const game = new Flock(dream);
    let thefts = 0,
      reclaimed = 0;
    const losses = new Set();
    for (let i = 0; i < 165 * 60 && !game.won; i++) {
      // Circle for a fresh group, then chase the screen. Re-whistle every two seconds.
      const angle = game.time * 0.52;
      const target =
        game.orbit ||
        game.following > 18 ||
        (game.inRange && game.following > 0) ||
        game.tuned + game.following >= game.goal
          ? game.tv
          : { x: Math.min(game.width ?? 15, 15) * Math.sin(angle), z: 16 * Math.cos(angle) - 1 };
      const dx = target.x - game.player.x,
        dz = target.z - game.player.z;
      const moving = Math.hypot(dx, dz) > 0.3;
      game.step(dt, moving ? dx : 0, moving ? dz : 0, game.time % 2 > 0.05, game.inRange);
      if (i % 60 === 0) {
        checkCounts(game);
        thefts = Math.max(thefts, game.stolen);
        for (const f of game.fuzzies) {
          if (f.stolen) losses.add(f);
          if (losses.has(f) && f.state === 'following') {
            losses.delete(f);
            reclaimed++;
          }
        }
      }
    }
    assert.ok(game.won);
    assert.equal(game.tuned, dreams[dream].goal);
    assert.equal(
      game.fuzzies.some((f) => f.flight),
      false,
    );
    if (dream === 2) assert.ok(thefts > 15 && reclaimed > 10);
    assert.equal(game.station, (dreams[dream].stations?.length ?? 1) - 1);
    checkCounts(game);
  });
}

test('all five sheets turn past vertical and keep a right-handed walking frame', () => {
  for (let d = 3; d < dreams.length; d++) {
    if (!dreams[d].width) continue;
    const game = new Flock(d),
      fold = new Fold(d);
    for (const radius of [0, 7, 10]) {
      game.radius = radius;
      fold.update(game, 2, 2, false);
      let minUp = 1;
      for (let x = -game.width; x <= game.width; x += 2)
        for (let z = -27; z <= 27; z += 2) {
          const basis = fold.frame(x, z);
          assert.ok(Math.abs(basis.determinant() - 1) < 1e-6);
          minUp = Math.min(minUp, basis.elements[5]);
        }
      assert.ok(minUp < -0.45, 'overhang on dream ' + (d + 1));
    }
  }
});
test('the filing office reacts to the first side the captain chooses', () => {
  for (const side of [-1, 1]) {
    const game = new Flock(3);
    play(game, 45, side, 0);
    game.tuned = 28;
    play(game, 110);
    assert.equal(game.side, side);
    assert.equal(game.tv.x, -22 * side);
    assert.equal(game.changing, false);
  }
});

test('Peach Orbit can cross both poles and return to the starting patch without a seam', () => {
  for (const angle of [0, 1.1, Math.PI / 2]) {
    const globe = new Orbit(),
      sample = { x: 3, z: -5 };
    const home = normalAt(sample.x, sample.z, new Vector3());
    const step = (2 * Math.PI * radius) / 400;
    for (let i = 0; i < 400; i++) {
      globe.travel(step * Math.sin(angle), -step * Math.cos(angle));
      globe.carry(sample);
      const fixed = normalAt(sample.x, sample.z, new Vector3()).applyQuaternion(globe.orientation);
      assert.ok(fixed.distanceTo(home) < 1e-7);
      if (i === 199) assert.ok(new Vector3(0, 1, 0).applyQuaternion(globe.orientation).y < -0.999);
    }
    assert.ok(Math.hypot(sample.x - 3, sample.z + 5) < 1e-7);
  }
});
test('an actual walk around Peach Orbit keeps the herd and throws on the sphere', () => {
  const g = new Flock(7),
    fold = new Fold(7);
  let bottom = false,
    returned = false;
  for (let tick = 0; tick < 460; tick++) {
    g.step(dt, 1, 0, true, tick % 115 === 0);
    fold.update(g, g.time, dt, false);
    const cameraUp = fold.frame(0, 0).elements[5];
    if (cameraUp < -0.99) bottom = true;
    if (bottom && cameraUp > 0.99) returned = true;
    for (const f of g.fuzzies.slice(0, 12)) {
      const basis = fold.frame(f.x, f.z);
      const position = new Vector3().setFromMatrixPosition(basis);
      const up = new Vector3().setFromMatrixColumn(basis, 1);
      assert.ok(Math.abs(position.length() - radius) < 1e-6);
      assert.ok(Math.abs(position.dot(up) - radius) < 1e-6);
    }
  }
  assert.ok(returned);
  assert.ok(g.thrown > 0 && g.recruited > 35);
});
