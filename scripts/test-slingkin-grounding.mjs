import assert from 'node:assert/strict';
import test from 'node:test';
import { grove, landscape, settlement, Valley } from './slingkin-renderer.mjs';
import { journey } from '../src/prototypes/slingkin/course.ts';
import { terrainFor, voxel } from '../src/prototypes/slingkin/terrain.ts';

function checkFootings(name, land, props) {
  for (const { p, yaw, model, solid } of props) {
    if (!solid) continue;
    const { w, bottom, data } = model.bake();
    const c = Math.cos(yaw), s = Math.sin(yaw);
    const r = w >> 1;
    // Test each corner of every occupied block at the base, transformed
    // exactly as in the renderer. Overhanging branches are allowed.
    for (let x = -r; x <= r; x++) for (let z = -r; z <= r; z++) {
      if (!data[(-bottom * w + z + r) * w + x + r]) continue;
      for (const a of [x - .5, x + .5]) for (const b of [z - .5, z + .5]) {
        const u = p.x + (a * c + b * s) * voxel, v = p.z + (b * c - a * s) * voxel;
        if (land.wet(u, v) || land.height(u, v) < p.y + bottom * voxel - .001) {
          assert.fail(`${name} has an unsupported block at ${u}, ${v}`);
        }
      }
    }
  }
}

test('every course has a grounded landmark, cottage and solid scenery', () => {
  for (const course of journey) {
    const land = terrainFor(course);
    const world = settlement(course, land, new Valley(course, land));
    assert.equal(world.props.filter(p => p.solid && p.shadow > 1).length, 2, course.name);
    checkFootings(course.name, land, world.props);
  }
});

test('the Orchard remains grounded from saplings to fully laden trees', () => {
  for (const full of [false, true]) {
    const { land, props } = grove(journey.map(() => full ? { shots: 4, gems: 3, rescued: true, fruit: true } : null));
    landscape(land, props);
    checkFootings('Orchard', land, props);
  }
});

test('a bridge post blocks a landing and reserves takeoff clearance around the cap', () => {
  const course = journey[0], land = terrainFor(course);
  const { props } = settlement(course, land, new Valley(course, land));
  const posts = props.filter(p => p.solid && p.shadow === .24);
  assert.equal(posts.length, 4);
  for (const { p } of posts) {
    assert.ok(land.blocked(p.x, p.y, p.z));
    assert.ok(land.unsafeRest(p.x + .6, p.y, p.z));
    assert.ok(!land.blocked(p.x, p.y + 1, p.z));
  }
});
