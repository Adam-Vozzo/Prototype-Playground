// Exercise the route planner without graphics. Ignore facade choices and
// handedness when counting distinct plans. A mirrored street is the same stop.
import assert from 'node:assert/strict';
import {
  districts,
  finale,
  finaleFor,
  finish,
  generate,
  itinerary,
  layouts,
  lips,
  nextCourse,
  slabs,
  track,
  shutters,
  hurdles,
} from '../src/prototypes/spillway/course.ts';
import { PerspectiveCamera } from 'three';
import { checkAim, checkSurvey, surveyViews } from './spillway-review.mjs';

for (const style of layouts) {
  const orders = new Set(),
    openings = new Set(),
    ends = new Map(),
    distances = [];
  for (let seed = 1; seed <= 256; seed++) {
    generate(seed, style);
    const { order } = itinerary(seed, style);
    const label = style + ' ' + seed;
    assert(
      order.every((k, i) => k && k !== order[i - 1]),
      label,
    );
    orders.add(order.join('/'));
    openings.add(order[0]);
    distances.push(finish);
    const last = districts.at(-1);
    const signature = [
      lips.filter((s) => s.start >= last.start).length,
      shutters.filter((d) => d > last.start).length,
      hurdles.filter((s) => s.start >= last.start).length,
    ].join('/');
    if (ends.has(finale)) assert.equal(signature, ends.get(finale), label);
    ends.set(finale, signature);
    assert(Math.abs(track(finish).y + 124) < 1e-6, label + ' missed sea level');
    assert(
      slabs.every((s) => s.width > 0 && s.start < s.end && s.dy <= 0 && s.dy >= -0.491 && Number.isFinite(s.x)),
      label,
    );
    const previous = JSON.stringify(slabs);
    const next = nextCourse(style, seed / 257);
    assert.notEqual(finaleFor(next, style), finale, label);
    const reroll = itinerary(next, style);
    for (const i of [0, 1]) assert.notEqual(order[i], reroll.order[i], label);
    generate(next, style);
    generate(seed, style);
    assert.equal(JSON.stringify(slabs), previous, label + ' changed on retry');
    const targets = {};
    const poses = surveyViews(false, targets);
    assert(Object.values(poses).flat().every(Number.isFinite), label);
    checkSurvey(Object.keys(poses));
    if (seed === 1) {
      assert.throws(() => checkSurvey(Object.keys(poses).filter((k) => !k.endsWith('exit'))), /Missing bridge/);
      const name = 'bridge0-exit';
      const [d, offset, pitch, yaw, rise] = poses[name],
        road = track(d);
      const camera = new PerspectiveCamera(69, 1.6, 0.082, 870);
      camera.position.set(
        road.x + road.dx * (d - road.start) + offset,
        road.y + road.dy * (d - road.start) + rise + 1.62,
        -d,
      );
      function inspect(angle) {
        camera.rotation.set(pitch, -angle, 0, 'YXZ');
        camera.updateMatrixWorld();
        checkAim(
          name,
          targets[name],
          camera.projectionMatrix.clone().multiply(camera.matrixWorldInverse).elements,
        );
      }
      inspect(yaw);
      assert.throws(() => inspect(yaw + Math.PI), /Camera misses/);
    }
  }
  assert(orders.size >= 180, style + ' excessive district repetition');
  assert.equal(openings.size, 8, style + ' missing entrance');
  assert.equal(new Set(ends.values()).size, 4, style + ' duplicated final action sequence');
  console.log(
    style,
    orders.size,
    'orders,',
    openings.size,
    'starts,',
    ends.size,
    'finishes,',
    Math.round(Math.min(...distances)) + '–' + Math.round(Math.max(...distances)) + ' m',
  );
}
