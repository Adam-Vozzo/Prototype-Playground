// node scripts/test-four-paws.mjs (Node 22.18+)
import assert from 'node:assert/strict';
import { OrthographicCamera, Vector3 } from 'three';
import { Walk, rest, platform } from '../src/prototypes/four-paws/game.ts';
import { hillside } from '../src/prototypes/four-paws/hillside.ts';
import { centerCamera, dragStep, groundPoint } from '../src/prototypes/four-paws/view.ts';

function tick(g, seconds, hz = 90) {
  for (let i = 0; i < Math.ceil(seconds * hz); i++) g.update(1 / hz);
}

// Stances along the winding route. Use only the same lift, drag, release
// interface as the phone. No teleporting, scripted contacts or checkpoints.
const route = [
  [1, 0],
  [1.85, -0.08],
  [2.67, -0.13],
  [3.45, -0.18],
  [4.27, -0.21],
  [5.15, -0.3],
  [6.12, -0.27],
  [7, -0.16],
  [7.75, -0.04],
  [8.5, 0],
  [9.25, 0.15],
  [10, 0.22],
  [10.82, 0.3],
  [11.31, 0.24],
  [12.3, 0.17],
  [12.84, 0.12],
  [13.67, 0.1],
  [14.36, 0.07],
  [15.2, 0],
];
function stride(g, batch, x, z, hz = 90) {
  for (const i of batch) assert(g.lift(i));
  tick(g, 0.16, hz);
  for (const i of batch) {
    g.move(i, x + rest[i].x - g.feet[i].x, z + rest[i].z - g.feet[i].z);
    assert(g.legs[i].safe, 'Missed board at x=' + x + ' with leg ' + i);
  }
  tick(g, 0.12, hz);
  for (const i of batch) g.release(i);
  tick(g, 0.56, hz);
}

for (const hz of [30, 60, 120]) {
  for (const location of [undefined, hillside]) {
    const g = new Walk(location);
    // The default still lets all four players lift together indefinitely.
    for (const i of [0, 1, 2, 3]) assert(g.lift(i));
    tick(g, 2.5, hz);
    assert.equal(g.slips, 0);
    for (const i of [0, 1, 2, 3]) g.release(i);
    tick(g, 0.5, hz);

    g.balanceMode = true;
    for (const i of [0, 1, 2]) assert(g.lift(i));
    tick(g, 1.5, hz);
    g.release(1);
    tick(g, 2.5, hz);
    assert.equal(g.slips, 0);
    assert(g.lift(1));
    tick(g, 2, hz);
    assert.equal(g.slips, 0, 'A second planted paw resets the two-second allowance');
    g.update(1 / hz);
    assert(g.falling && !g.lift(3));
    tick(g, 1.5, hz);
    assert(g.legs.every((leg) => leg.state === 'planted' && leg.pos.y === leg.floor));

    // Releasing a paw does not restore support until it touches down.
    for (const i of [0, 1, 2]) assert(g.lift(i));
    tick(g, 0.25, hz);
    g.release(0);
    g.lift(3);
    g.update(1 / hz);
    assert(g.falling && g.slips === 2);
    tick(g, 1.5, hz);
    for (const i of [0, 1, 2, 3]) g.lift(i);
    g.update(1 / hz);
    assert(g.falling && g.slips === 3);
  }

  for (const order of [
    [[1], [2], [3], [0]],
    [
      [1, 2],
      [0, 3],
    ],
    [[0, 1, 2, 3]],
  ]) {
    const g = new Walk();
    g.balanceMode = order.length > 1;
    for (const [x, z] of route) for (const batch of order) stride(g, batch, x, z, hz);
    assert(g.won);
    assert.equal(g.slips, 0);
    assert(g.feet.every((p) => platform(p.x, p.z).kind === 'finish'));
    assert(!g.lift(2));
  }
}

{
  const g = new Walk();
  const planted = g.feet.map((p) => p.clone());
  assert(g.lift(1));
  assert(!g.lift(1));
  tick(g, 0.2);
  const height = g.feet[1].y;
  g.move(1, 0.955, -0.07);
  tick(g, 2);
  assert(Math.abs(g.feet[1].x - planted[1].x - 0.955) < 1e-6);
  assert(Math.abs(g.feet[1].z - planted[1].z + 0.07) < 1e-6);
  assert.equal(g.feet[1].y, height);
  assert(g.legs[1].floor > planted[1].y);
  g.release(1);
  tick(g, 0.7);
  assert.equal(g.feet[1].y, g.legs[1].floor);
  assert(g.body.x > 0.2 && g.yaw > 0);
  for (const i of [0, 2, 3]) assert(planted[i].equals(g.feet[i]));
}

{
  const g = new Walk();
  // The same index keeps its foot through a full turn around the torso.
  for (let n = 1; n <= 12; n++) {
    const a = (n * Math.PI) / 6;
    rest.forEach(({ x, z }, i) => {
      g.lift(i);
      g.move(
        i,
        x * Math.cos(a) - z * Math.sin(a) - g.feet[i].x,
        x * Math.sin(a) + z * Math.cos(a) - g.feet[i].z,
      );
    });
    tick(g, 0.3);
    g.legs.forEach((_, i) => g.release(i));
    tick(g, 0.8);
    assert(Math.abs(g.yaw - a) < 0.01);
    assert(g.body.length() < 1);
    // Check the HUD and a screen-space drag against Three's actual projection.
    const camera = new OrthographicCamera(-6, 6, 3, -3, 0.1, 65);
    centerCamera(camera, g.body, g.yaw);
    camera.updateMatrixWorld();
    assert(camera.position.y > g.body.y);
    assert(Math.hypot(camera.position.x - g.body.x, camera.position.z - g.body.z) < 1e-6);
    assert(camera.getWorldDirection(new Vector3()).distanceTo(new Vector3(0, -1, 0)) < 1e-6);
    const project = (point) => {
      const v = point.clone().project(camera);
      return { x: v.x * 600, y: -v.y * 300 };
    };
    const body = project(g.body);
    assert(Math.hypot(body.x, body.y) < 1e-6);
    g.feet.forEach((foot, i) => {
      const marker = groundPoint(g, i, 100, g.yaw);
      // Lifting a paw must leave it centred on its landing ring.
      const screen = project(foot.clone().setY(foot.y + 0.25 * (i + 1)));
      const ground = project(foot);
      assert(Math.hypot(screen.x - ground.x, screen.y - ground.y) < 1e-6);
      assert(Math.hypot(screen.x - marker.x, screen.y - marker.y) < 1e-6);
      assert(Math.sign(screen.x) === Math.sign(rest[i].x) && Math.sign(screen.y) === Math.sign(rest[i].z));
      for (const [right, down] of [[25, 0], [0, 25], [15, -20]]) {
        const delta = dragStep(right / 100, down / 100, g.yaw);
        assert(Math.abs(Math.hypot(delta.x, delta.z) - 0.25) < 1e-6);
        const moved = project(foot.clone().add(new Vector3(delta.x, 0, delta.z)));
        assert(Math.hypot(moved.x - screen.x - right, moved.y - screen.y - down) < 1e-6);
      }
    });
  }
}

{
  const g = new Walk();
  for (const [x, z] of route.slice(0, 10)) stride(g, [0, 1, 2, 3], x, z);
  const atBridge = g.body.clone();
  function miss(i) {
    g.lift(i);
    g.move(i, 0.34, 0);
    tick(g, 0.22);
    assert(!g.legs[i].safe);
    g.release(i);
  }
  miss(1);
  tick(g, 0.8);
  assert.equal(g.legs[1].state, 'dangling');
  stride(g, [1], 8.5, 0);
  assert.equal(g.slips, 0);
  miss(1);
  miss(3);
  tick(g, 0.5);
  assert(g.falling);
  tick(g, 1.5);
  assert.equal(g.slips, 1);
  assert(g.body.x > 0 && g.body.x < atBridge.x && g.body.y < atBridge.y);
  assert(g.legs.every((l) => l.state === 'planted' && l.floor === l.pos.y));
  assert(g.lift(1));
}

console.log(
  'Four Paws passed full traversal, independent and simultaneous steps, balance mode, turning and recovery.',
);
