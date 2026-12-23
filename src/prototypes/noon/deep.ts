/**
 * What moves under yesterday. A thing the size of a street keeps level with you,
 * because it swims through the hours and so do you, and crosses beneath your
 * feet every so often. Small fish go about in between.
 */
import { InstancedMesh, Matrix4, Mesh, Quaternion, Vector3 } from 'three';
import { Kit } from './kit';
import { mat, U } from './materials';
import type { World } from './world';

export function createDeep(world: World) {
  const swim = 'p.x+=sin(p.z*.11-uHour*26.)*pow(clamp((p.z+6.)/26.,0.,1.),1.5)*3.4;';
  const k = new Kit();
  const c = '#0f3f4a', pale = '#d9ead8';
  const hull: [number, number][] = [[0.01, 0], [1.6, 0.8], [3.4, 4], [4.6, 10], [4.4, 17], [3, 26], [1.4, 35], [0.7, 41], [0.01, 43]];
  k.lathe(c, 0, 0, -20, hull, 48, [Math.PI / 2, 0, 0]);
  k.ball(pale, 0, -1.4, -9, 4.3, [0.9, 0.72, 2.3], 0, 40);
  for (const s of [-1, 1]) {
    k.slab(c, s * 3.6, -0.6, -8, [[0, -2.4], [s * 9, 2.6], [s * 10.4, 5], [s * 7, 4.4], [0, 2.4]], 0.5, [Math.PI / 2, 0, 0]);
    k.slab(c, 0, 0, 21, [[0, -1], [s * 6.4, 3.4], [s * 6.9, 5], [s * 3, 3.6], [0, 2.6]], 0.4, [Math.PI / 2, 0, 0]);
    k.ball(pale, s * 3.55, 0.7, -14.4, 0.42, 1, 0, 14);
  }
  const wm = mat({ vertex: swim, side: 2 });
  const whale = new Mesh(k.build(), wm);
  whale.frustumCulled = false;
  const fk = new Kit().slab('#e9f2dc', 0, 0, 0, [[-0.9, 0], [-0.2, 0.3], [0.6, 0], [1, 0.3], [1, -0.3], [0.6, 0], [-0.2, -0.3]], 0.06, [Math.PI / 2, 0, 0]);
  const fm = mat({ side: 2, vertex: 'p.z+=sin(p.x*2.4-uHour*300.-float(gl_InstanceID))*.14*(p.x+1.);' });
  const N = 90, fish = new InstancedMesh(fk.build(), fm, N);
  fish.frustumCulled = false;
  for (const m of [whale, fish]) {
    m.visible = false;
    m.userData.noShadow = true;
    world.extras.add(m);
  }
  const M = new Matrix4(), q = new Quaternion(), p = new Vector3(), one = new Vector3(1, 1, 1), Y = new Vector3(0, 1, 0);
  const path = (h: number) => 120 * Math.sin(h * 2.6) + 90 * Math.sin(h * 1.1 + 1);
  return {
    update(x: number) {
      const on = world.day === 0;
      whale.visible = fish.visible = on;
      if (!on) return;
      const h = U.uHour.value, z = path(h), vz = path(h + 0.01) - z;
      // Deep enough to clear the hills under it.
      const bed = world.land.height(x, z);
      whale.position.set(x + 7 * Math.sin(h * 5), Math.max(bed + 5.5, 3.2 + 1.6 * Math.sin(h * 7)), z);
      whale.visible = whale.position.y < 9.2;
      whale.rotation.set(0, Math.atan2(-1, -vz), 0.12 * Math.sin(h * 9));
      for (let i = 0; i < N; i++) {
        const shoal = i % 3, t = h * (3.2 + shoal * 0.7) + shoal * 2.1, a = i * 2.39996, r = 1.2 + Math.sqrt(i) * 1.1;
        const cx = x + Math.sin(t) * 46, cz = path(h * 0.7 + shoal) * 0.6 + Math.cos(t * 1.3) * 34;
        p.set(cx + Math.cos(a) * r, 9.4 - (i % 7) * 0.35, cz + Math.sin(a) * r);
        const dir = Math.atan2(-(-Math.sin(t * 1.3) * 1.3 * 34), Math.cos(t) * 46);
        q.setFromAxisAngle(Y, dir + Math.PI);
        fish.setMatrixAt(i, M.compose(p, q, one));
      }
      fish.instanceMatrix.needsUpdate = true;
    },
  };
}
