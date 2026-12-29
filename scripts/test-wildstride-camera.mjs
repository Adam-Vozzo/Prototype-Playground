import { strict as assert } from 'node:assert';
import test from 'node:test';
import { cameraGestures, viewpoint } from '../src/prototypes/wildstride/viewpoint.ts';
import { conditions, dayLength } from '../src/prototypes/wildstride/pinewatch.ts';

const follow = { yaw: 0.53, tilt: 0.41 };
test('orbit locks the viewpoint through changes of task and a reset restores automatic framing', () => {
  const camera = viewpoint(false);
  camera.frame(follow, 0);
  camera.orbit(-1, 0.24);
  const frame = camera.frame({ yaw: 1, tilt: 1 }, 1);
  assert.ok(Math.abs(frame.yaw + 0.47) < 0.001);
  assert.ok(Math.abs(frame.tilt - 0.65) < 0.001);
  camera.reset();
  const reset = camera.frame(follow, 1);
  assert.equal(reset.manual, false);
  assert.ok(Math.abs(reset.yaw - follow.yaw) < 0.001);
});
test('ranger and camp retain separate orbits and bounded zoom levels', () => {
  const camera = viewpoint(true);
  camera.frame(follow, 0);
  camera.zoom(1.4);
  camera.orbit(1, 0.2);
  const original = camera.frame(follow, 0.01);
  camera.select('camp');
  assert.equal(camera.zoomLevel, 1);
  assert.equal(camera.frame(follow, 0.01).blend, 1);
  camera.orbit(-2, 300);
  camera.zoom(100);
  assert.equal(camera.canZoomIn, false);
  assert.ok(camera.frame(follow, 0.01).tilt < Math.PI / 2);
  camera.zoom(0.001);
  assert.equal(camera.canZoomOut, false);
  camera.select('ranger');
  assert.equal(camera.zoomLevel, 1.4);
  const back = camera.frame(follow, 0.01);
  assert.equal(back.blend, 0);
  assert.ok(Math.abs(original.yaw - back.yaw) < 0.00001);
  assert.ok(Math.abs(original.tilt - back.tilt) < 0.00001);
});
test('swipes, out-and-back drags, pinch and cancellation never become object taps', () => {
  const camera = viewpoint(false),
    touch = cameraGestures(camera);
  touch.begin(1, 30, 30);
  assert.equal(touch.end(1, 33, 29, 400), true);
  touch.begin(1, 30, 30);
  assert.equal(touch.end(1, 130, 30, 400), false);
  touch.begin(1, 30, 30);
  touch.move(1, 32, 100, 400);
  assert.equal(touch.end(1, 30, 30, 400), false);
  touch.begin(1, 30, 30);
  touch.begin(2, 130, 30);
  touch.move(2, 180, 30, 400);
  assert.equal(camera.zoomLevel, 1.5);
  assert.equal(touch.end(2, 180, 30, 400), false);
  touch.cancel(2);
  assert.equal(touch.end(1, 30, 30, 400), false);
  touch.begin(1, 60, 30);
  touch.cancel(1);
  assert.equal(touch.end(1, 60, 30, 400), false);
  touch.begin(1, 10, 10);
  assert.equal(touch.end(1, 10, 10, 400), true);
});
test('weather labels match the rendered snow and wrap with the time of day', () => {
  for (const realm of [0, 1, 2]) {
    assert.equal(conditions(0, realm).part, 'Dawn');
    assert.equal(conditions(dayLength / 4, realm).part, 'Afternoon');
    assert.equal(conditions(dayLength * 0.75, realm).part, 'Night');
    assert.equal(conditions(dayLength, realm).part, 'Dawn');
    const seen = new Set();
    for (let i = 0; i < dayLength; i++) {
      const { storm, weather } = conditions(i, realm);
      assert.ok(storm >= 0 && storm <= 1);
      if (storm > 0.8) assert.equal(weather, 'Snowstorm');
      if (storm === 0) assert.equal(weather, 'Light snow');
      seen.add(weather);
    }
    assert.equal(seen.size, 3);
  }
});

test('a completed pinch leaves automatic ranger framing intact', () => {
  const camera = viewpoint(true);
  const touch = cameraGestures(camera);
  touch.begin(1, 100, 100);
  touch.begin(2, 200, 100);
  touch.move(1, 80, 100, 320);
  touch.end(2, 200, 100, 320);
  touch.end(1, 80, 100, 320);
  assert.equal(camera.zoomLevel, 1.2);
  assert.equal(camera.frame(follow, 0.01).manual, false);
});
