import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import test from 'node:test';
import { Group, Mesh, PerspectiveCamera, PlaneGeometry, RingGeometry, Vector3, Raycaster } from 'three';
import { firstJourney, roam } from '../src/prototypes/wildstride/roam.ts';
import { height } from '../src/prototypes/wildstride/geography.ts';

const resolver = registerHooks({
  resolve(name, context, next) {
    const local = context.parentURL?.includes('/src/prototypes/wildstride/') && /^\.\/[\w-]+$/.test(name);
    return next(local ? name + '.ts' : name, context);
  },
});
const { surfaceSampler, drape } = await import('../src/prototypes/wildstride/basin.ts');
const { valleyProps } = await import('../src/prototypes/wildstride/valley-props.ts');
resolver.deregister();

test('target outline and moving contact shadows follow both terrain triangles', () => {
  const terrain = new Mesh(new PlaneGeometry(10, 10, 10, 10).rotateX(-Math.PI / 2));
  const grid = terrain.geometry.attributes.position;
  for (let i = 0; i < grid.count; i++) grid.setY(i, 0.24 * grid.getX(i) + 0.2 * Math.sin(i));
  const sample = surfaceSampler(grid, 10, 10);
  const ray = new Raycaster();
  for (const geometry of [new RingGeometry(0.74, 0.8, 64), new PlaneGeometry(1, 1, 4, 4)]) {
    const patch = new Mesh(geometry);
    patch.rotation.x = -Math.PI / 2;
    patch.scale.set(1.8, 1.8, 1);
    for (const x of [-2.4, 0.42, 1.7]) {
      patch.position.set(x, sample(x, 1.2), 1.2);
      drape(patch, sample, 0.03);
      const p = geometry.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const at = patch.localToWorld(new Vector3().fromBufferAttribute(p, i));
        ray.set(at, new Vector3(0, -1, 0));
        const hit = ray.intersectObject(terrain)[0];
        assert.ok(hit && Math.abs(hit.distance - 0.03) < 1e-5);
      }
    }
  }
});

test('shorn ewes keep their neck attached and their hooves planted while grazing and looking up', () => {
  const s = firstJourney(2102985368),
    valley = roam(s),
    scene = new Group(),
    camera = new PerspectiveCamera();
  const props = valleyProps(valley, scene, () => new Mesh());
  const site = scene.children.find((o) => o.userData.site?.kind === 'wool');
  const { x, z, id } = site.userData.site;
  camera.position.set(x + 3, 1, z);
  s.harvested[id] = 1000;
  const head = site.getObjectByName('Ewe head'),
    neck = site.getObjectByName('Ewe neck');
  const legs = site.getObjectByName('Shorn ewe');
  const foot = new Vector3(),
    pivot = new Vector3(),
    poll = new Vector3();
  const p = legs.geometry.attributes.position;
  let highest = 0,
    lowest = 2;
  for (let i = 0; i < 60; i++) {
    s.x = x + (i < 50 ? 8 : 1);
    s.z = z;
    s.time = 104 + i * 0.2;
    props.update(0, false, camera);
    site.updateMatrixWorld();
    neck.getWorldPosition(pivot);
    head.getWorldPosition(poll);
    const length = pivot.distanceTo(poll) / site.userData.site.size;
    assert.ok(Math.abs(length - 0.352) < 1e-6);
    const y = legs.worldToLocal(poll).y;
    highest = Math.max(highest, y);
    lowest = Math.min(lowest, y);
    let planted = 0;
    for (let j = 0; j < p.count; j++) {
      if (p.getY(j) >= 0) continue;
      legs.localToWorld(foot.fromBufferAttribute(p, j));
      assert.ok(Math.abs(height(foot.x, foot.z) - foot.y) < 0.05);
      planted++;
    }
    assert.ok(planted);
  }
  assert.ok(highest > 0.85 && lowest < 0.46);
});
