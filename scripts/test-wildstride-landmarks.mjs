import test from 'node:test';
import assert from 'node:assert/strict';
import { PerspectiveCamera, Vector3 } from 'three';
import { firstJourney, roam } from '../src/prototypes/wildstride/roam.ts';
import { districts, gates, stations } from '../src/prototypes/wildstride/roads.ts';
import { ground } from '../src/prototypes/wildstride/geography.ts';
import { landmarks } from '../src/prototypes/wildstride/valley-shots.ts';

const tops = { frost: [0, 18.05, -8.12], crag: [5.2, 15.85, -5.6], fen: [-4.91, 15.84, -1.45] };

// Exercise the real camera solver without a WebGL context. Test the projected
// ranger separately from the high point that draws the eye on approach.
test('regional landmarks and station beacons frame the ranger above the controls', () => {
  for (const seed of [1, 7, 20, 37, 42, 44, 50, 62, 69, 73, 2102985368]) {
    const s = firstJourney(seed);
    s.worn = [...districts];
    s.opening.tasks.push('post', 'braid');
    const v = roam(s);
    const frame = landmarks(v);
    const woods = v.sites.filter((p) => p.kind === 'wood');
    for (const g of districts) {
      const landmark = v.sites.find((p) => p.kind === g);
      for (const stage of ['landmark', 'crew', 'beacon']) {
        const site = stage === 'landmark' ? landmark : v.destinations.get(gates[g]);
        if (stage === 'crew') s.opening.tasks.push('hut-' + g, 'crew-' + g);
        if (stage === 'beacon') s.opening.tasks.push('light-' + g);
        const [x, z] = site === landmark ? [site.x, site.z] : stations[g];
        const [tx, ty, tz] = site === landmark ? tops[g] : [0, stage === 'crew' ? 7.7 : 10.7, 0];
        const sign = site !== landmark ? 0 : g === 'fen' ? 1 : g === 'crag' ? -1 : 0;
        const context = [seed, g, stage].join(' ');
        s.x = site.x + site.reach * sign;
        s.z = site.z + (sign ? 0 : site.reach);
        assert.ok(v.nav.clear(s.x, s.z), context + ' reachable');
        assert.ok(!v.nav.clear(x - sign * 3, z), context + ' foundation blocks travel');
        const foot = new Vector3(s.x, ground(s.x, s.z), s.z);
        for (const [aspect, portrait] of [
          [1.5, 0],
          [844 / 390, 0],
          [390 / 844, 1],
        ]) {
          const camera = new PerspectiveCamera(51 + portrait * 9, aspect, 0.11, 450);
          const focus = new Vector3();
          s.order = site.id;
          s.wait = 0;
          assert.ok(frame(camera, focus, portrait), context + ' while working');
          const eye = camera.position.clone();
          s.order = -1;
          s.wait = 3;
          assert.ok(frame(camera, focus, portrait), context + ' after working');
          assert.ok(camera.position.distanceTo(eye) < 0.001, context + ' continuous shot');
          camera.lookAt(focus);
          camera.updateMatrixWorld();
          const tip = new Vector3(x + tx, ground(x, z) + ty, z + tz).project(camera);
          assert.ok(tip.y < 1 && tip.y > 0 && Math.abs(tip.x) < 1, context + ' visible skyline');
          const point = foot.clone().project(camera);
          assert.ok(Math.abs(point.x) < 0.85 && point.y > -0.5 && point.y < 0, context + ' visible feet');
          const dx = eye.x - s.x,
            dz = eye.z - s.z;
          for (const tree of woods) {
            const a = tree.x - s.x,
              b = tree.z - s.z;
            const q = (a * dx + b * dz) / (dx * dx + dz * dz);
            if (q < 0 || q > 1 || Math.hypot(a - dx * q, b - dz * q) > 1.9 * tree.size) continue;
            assert.ok(
              foot.y + q * (eye.y - foot.y) > ground(tree.x, tree.z) + 8.28 * tree.size,
              context + ' crown obscures ranger',
            );
          }
        }
      }
    }
  }
});
