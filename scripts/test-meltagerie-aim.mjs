import assert from 'node:assert/strict';
import test from 'node:test';
import { PerspectiveCamera, Raycaster, Vector2, Vector3 } from 'three';
import { AIM_LIMIT, Game } from '../src/prototypes/meltagerie/game.ts';
import { aimAtDish, pickFold } from '../src/prototypes/meltagerie/aim.ts';
import { Guide } from '../src/prototypes/meltagerie/guide.ts';

function cameraAt(yaw, pitch, aspect) {
  const camera = new PerspectiveCamera(32, aspect, 0.1, 160);
  camera.position.set(0, 1.11 + 14.7 * Math.sin(pitch), 14.7 * Math.cos(pitch))
    .applyAxisAngle(new Vector3(0, 1, 0), yaw);
  camera.lookAt(0, 1.11, 0);
  camera.updateMatrixWorld();
  return camera;
}

test('a free throw ends under the pointer across the curved dish and after orbiting', () => {
  const game = new Game(() => 0.5);
  const ray = new Raycaster(), aim = new Vector3();
  for (const yaw of [0, 1.7, -2.4]) {
    for (const pitch of [0.412, 0.535, 0.84]) {
      const camera = cameraAt(yaw, pitch, 1.7);
      for (let i = 0; i < 37; i++) {
        const r = AIM_LIMIT * (i / 37);
        const target = game.trajectory(r * Math.cos(i), r * Math.sin(i), yaw, 1);
        const cursor = target.clone().project(camera);
        ray.setFromCamera(cursor, camera);
        aimAtDish(ray.ray, game.shot[0].size, aim);
        assert.ok(game.trajectory(aim.x, aim.z, yaw, 1).distanceTo(target) < 0.00002);
      }
    }
  }
});

test('crossing several grab handles never locks or jumps the throw', () => {
  const game = new Game(() => 0.35), camera = cameraAt(0, 0.535, 1.6);
  const ray = new Raycaster(), aim = new Vector3(), handles = new Set();
  let previous;
  for (let i = -150; i <= 150; i++) {
    const cursor = new Vector2(i / 480, 0);
    ray.setFromCamera(cursor, camera);
    const pick = pickFold(ray.ray, game.particles);
    if (pick) handles.add(pick);
    aimAtDish(ray.ray, game.shot[0].size, aim);
    const landing = game.trajectory(aim.x, aim.z, 0, 1).project(camera);
    assert.ok(Math.abs(cursor.x - landing.x) < 0.00001 && Math.abs(landing.y) < 0.00001);
    if (previous) assert.ok(aim.x > previous.x && previous.distanceTo(aim) < 0.03);
    previous = aim.clone();
  }
  assert.ok(handles.size > 3);
});

test('the reticle tracks even off-dish pointers and the physical throw stays bounded', () => {
  const game = new Game(() => 0.5), camera = cameraAt(0, 0.412, 0.45);
  camera.fov = 84;
  camera.updateProjectionMatrix();
  let marker;
  const ctx = {
    canvas: {}, scale() {}, clearRect() {}, save() {}, restore() {}, beginPath() {},
    arc() {}, fill() {}, stroke() {}, rotate() {}, moveTo() {}, lineTo() {},
    translate(x, y) { marker = [x, y]; },
  };
  const guide = new Guide({ getContext: () => ctx });
  guide.resize(390, 844, 2);
  const ray = new Raycaster(), aim = new Vector3();
  for (const [x, y] of [[2, 1], [389, 839], [195, 425], [152, 470]]) {
    const pointer = new Vector2(x / 195 - 1, 1 - y / 422);
    ray.setFromCamera(pointer, camera);
    aimAtDish(ray.ray, game.shot[0].size, aim);
    assert.ok(aim.length() <= AIM_LIMIT + 1e-7);
    guide.draw(camera, game, aim, 0, undefined, 0, true, false, false, true, pointer);
    assert.ok(Math.abs(marker[0] - x) < 1e-6 && Math.abs(marker[1] - y) < 1e-6);
  }
});
