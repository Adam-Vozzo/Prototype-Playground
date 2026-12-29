import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import test from 'node:test';
import { Group, Mesh, PerspectiveCamera } from 'three';
import { height, riverZ } from '../src/prototypes/wildstride/geography.ts';
import { firstJourney, roam } from '../src/prototypes/wildstride/roam.ts';
import { climate, seasonLength } from '../src/prototypes/wildstride/seasons.ts';

// These renderer modules use the playground's extensionless TS imports.
const resolver = registerHooks({
  resolve(name, context, next) {
    const local = context.parentURL?.includes('/src/prototypes/wildstride/') && /^\.\/[\w-]+$/.test(name);
    return next(local ? name + '.ts' : name, context);
  },
});
const { wildRange } = await import('../src/prototypes/wildstride/wild-range.ts');
const { ravens } = await import('../src/prototypes/wildstride/basin-flight.ts');
resolver.deregister();

test('browsing deer and hares react to approach, keep clear of rails and leave tracks in fresh snow', () => {
  const s = firstJourney(2102985368),
    v = roam(s);
  const stage = new Group(),
    camera = new PerspectiveCamera();
  camera.position.set(0, 5, 100);
  const update = wildRange(v, stage, () => new Mesh());
  const animate = (dt) => {
    s.time += dt;
    update(dt, climate(s), false, camera);
  };
  animate(0);
  const herd = stage.children.filter((o) => o.visible && o.name === 'Deer');
  const rabbit = stage.children.find((o) => o.visible && o.name === 'Mountain hare');
  const tracks = stage.getObjectByName('Tracks in fresh snow');
  assert.ok(herd.length && rabbit && tracks);
  assert.equal(tracks.visible, false);
  const body = rabbit.children[0].geometry.attributes.color;
  const summer = body.array.slice();
  const origin = herd[0].position.clone();
  s.x = origin.x;
  s.z = origin.z + 4;
  s.time = seasonLength * 1.25;
  for (let i = 0; i < 350; i++) {
    animate([1 / 60, 0.05, 0.1, 0.24, 0.3][i % 5]);
    for (const actor of stage.children) {
      if (!(actor instanceof Group) || !actor.visible) continue;
      const { x, y, z } = actor.position;
      assert.ok(v.nav.clear(x, z), actor.name + ' struck an obstacle');
      assert.ok(Math.abs(z - riverZ(x)) > 10);
      assert.equal(y, height(x, z));
    }
    if (i === 32) {
      assert.ok(herd[0].position.distanceTo(origin) > 2.5);
      assert.ok(tracks.visible && tracks.count > 0);
      assert.ok(body.array.some((n, index) => n > summer[index] + 0.3));
    }
  }
  assert.ok(tracks.count <= tracks.instanceMatrix.count);
  // Look away long enough for fresh snow to cover the tracks.
  camera.position.set(280, 6, 280);
  for (let i = 0; i < 210; i++) animate(0.3);
  assert.equal(tracks.count, 0);
  camera.position.set(0, 5, 100);
  s.time = seasonLength * 2.35;
  animate(0.05);
  assert.deepEqual(body.array, summer);
  assert.equal(tracks.visible, false);
  assert.deepEqual(s.opening.tasks, []);
});

test('migratory birds cross the valley in opposing seasons while the local ravens remain', () => {
  const birds = ravens(31);
  const sample = (time) => {
    birds.update(time, false, climate({ time, seed: 31 }));
    const g = birds.mesh.geometry;
    return [g.drawRange.count, g.attributes.position.getZ(g.drawRange.count - 1)];
  };
  const [winter] = sample(seasonLength + 41),
    [summer] = sample(seasonLength * 3 + 41);
  assert.ok(winter > 0 && winter === summer);
  const spring = seasonLength * 2;
  assert.ok(sample(41)[0] > winter && sample(spring + 41)[0] > winter);
  assert.ok(sample(44)[1] > sample(41)[1]);
  assert.ok(sample(spring + 44)[1] < sample(spring + 41)[1]);
});
