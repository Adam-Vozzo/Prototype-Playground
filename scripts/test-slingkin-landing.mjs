import assert from 'node:assert/strict';
import test from 'node:test';
import { journey } from '../src/prototypes/slingkin/course.ts';
import { catchSlide, firstContact, landingYaw, simulate, touchesGem } from '../src/prototypes/slingkin/physics.ts';
import { terrainFor } from '../src/prototypes/slingkin/terrain.ts';

const start = { x: 0, y: 0, z: 0 };
const flat = { height: () => 0, wet: () => false, devices: [] };
const fire = (land, course = { stops: [] }) => simulate(course, land, start, 1, 0, 1);

test('a guide ends on touchdown, before reaching a pickup on the skid', () => {
  const level = journey[0];
  const shot = simulate(level, terrainFor(level), level.stops[0], 0, -1, .91);
  const preview = firstContact(shot);
  assert.equal(preview.frames.at(-1), shot.frames[shot.slides[0].start]);
  assert.ok(!preview.miss && !preview.pad);
  assert.ok(!preview.frames.some(p => touchesGem(p, level.gems[0])));
  assert.ok(shot.frames.some(p => touchesGem(p, level.gems[0])));
});

test('a late slide into water is recoverable, a direct splash is a miss', () => {
  const splash = at => fire({ ...flat, wet: x => x >= at });
  const late = splash(9.85), early = splash(6);
  assert.equal(late.landed, -1);
  assert.equal(firstContact(late).miss, false);
  assert.equal(firstContact(early).miss, true);
  assert.equal(catchSlide({ stops: [] }, early, 110), undefined);
  const safe = catchSlide({ stops: [] }, late, late.slides[0].end);
  assert.equal(safe.landed, 0);
  assert.ok(safe.frames.at(-1).x < 9.85);
});

test('an early grab waits until touchdown, a later grab keeps the displayed position and actual flag result', () => {
  const course = { stops: [{ x: 9, z: 0, size: 1 }] };
  const shot = fire(flat, course);
  const [{ start, end }] = shot.slides;
  assert.equal(catchSlide(course, shot, start - 13), undefined);
  const early = catchSlide(course, shot, start - 8);
  assert.equal(early.frames.at(-1), shot.frames[start]);
  assert.equal(early.landed, 1);
  const onFlag = shot.frames.findIndex(p => p.x >= 9);
  const caught = catchSlide(course, shot, onFlag + .57);
  assert.equal(caught.frames.at(-1), shot.frames[onFlag]);
  assert.equal(caught.slides.at(-1).end, onFlag);
  assert.equal(caught.landed, 0);
  assert.equal(catchSlide(course, shot, end + 1), undefined);
  assert.equal(shot.landed, 1);
  assert.equal(shot.frames.length, end + 1);
});

test('first-contact pads keep the guide local, and a grab cannot cancel the pad itself', () => {
  for (const kind of ['ice', 'portal', 'fan', 'bank', 'spring', 'brake', 'thorn']) {
    const stop = { ...start, kind, x: 9.9, size: 1.3 };
    const target = { ...start, x: 9.9, z: 11 };
    const course = { stops: [stop] };
    const shot = fire({ ...flat, devices: [{ stop, target }] }, course);
    const preview = firstContact(shot);
    const hit = shot.events[0].frame;
    assert.equal(preview.frames.length, hit + 1, kind);
    assert.equal(preview.miss, kind === 'thorn', kind);
    assert.equal(preview.pad, kind);
    assert.equal(catchSlide(course, shot, hit + .5), undefined);
    assert.equal(landingYaw(shot, hit), Math.PI / 2);
    if (kind === 'portal') assert.equal(landingYaw(shot, hit + 1), undefined);
    if (kind === 'bank' || kind === 'fan') {
      const end = shot.frames.length - 1;
      assert.ok(Math.abs(landingYaw(shot, end)) < .1);
      const stopped = catchSlide(course, shot, end - 3);
      assert.deepEqual(stopped.events, shot.events);
      assert.deepEqual(stopped.bounces, shot.bounces);
    }
  }
});

test('stopping on approach prevents pickups and launch effects beyond the catch', () => {
  const stop = { ...start, x: 10.35, size: 1.3, kind: 'spring' };
  const course = { stops: [stop] };
  const shot = fire({ ...flat, devices: [{ stop }] }, course);
  assert.equal(shot.events[0].kind, 'spring');
  assert.equal(firstContact(shot).pad, undefined);
  const caught = catchSlide(course, shot, shot.slides[0].start + 2);
  assert.deepEqual(caught.events, []);
  assert.deepEqual(caught.bounces, []);
  assert.equal(caught.slides.length, 1);
  assert.ok(caught.frames.length < shot.events[0].frame);
});
