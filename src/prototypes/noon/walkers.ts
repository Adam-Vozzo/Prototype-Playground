/**
 * Tomorrow, other people use the roads you made. All you can see of them is
 * their shadows.
 */
import { InstancedMesh, Matrix4, Mesh, Vector3 } from 'three';
import { Kit } from './kit';
import { plaster } from './materials';
import type { Save } from './save';
import type { World } from './world';

const N = 14;

export function createWalkers(world: World) {
  const geo = [0, 1, 2].map((i) => {
    const k = new Kit(), h = [1.9, 2.4, 1.3][i];
    k.lathe('#fff', 0, 0, 0, [[0.001, 0.02], [0.34, 0.02], [0.22, h * 0.45], [0.24, h * 0.68], [0.08, h * 0.78], [0.07, h * 0.83], [0.001, h * 0.84]], 14);
    k.ball('#fff', 0, h * 0.92, 0, 0.17, [0.9, 1.15, 0.95], 0, 12);
    if (i === 1) k.bar('#fff', [0.3, h * 0.6, 0], [0.55, 0, 0], 0.025).ring('#fff', 0, h * 0.98, 0, 0.36, 0.03);
    if (i === 2) k.bar('#fff', [-0.2, h * 0.7, 0], [-0.9, h * 1.9, 0], 0.015).ball('#fff', -0.95, h * 2.05, 0, 0.28, 1, 0, 12);
    return k.build();
  });
  const all = Array.from({ length: N }, (_, i) => {
    const mesh = new Mesh(geo[i % 3], plaster);
    mesh.visible = false;
    world.extras.add(mesh);
    return { mesh, seg: null as number[] | null, i: 0, u: 0, dir: 1, pace: 1.6 + (i % 5) * 0.35, step: i };
  });
  // And after dark somebody has put lamps along them.
  const MAX = 90, post = new Kit().cyl('#1c1836', 0, -0.3, 0, 0.07, 4.6, 0.05, 8).ball({ color: '#ffd9a8', glow: 1 }, 0, 4.4, 0, 0.26, 1, 0, 14).cone('#1c1836', 0, 4.55, 0, 0.7, 0.4, 20);
  const posts = new InstancedMesh(post.build(), plaster, MAX);
  posts.frustumCulled = false;
  posts.visible = false;
  posts.userData.noShadow = true;
  world.extras.add(posts);
  let lit = false;
  function light(save: Save) {
    const M = new Matrix4(), spots: [number, number, number][] = [];
    for (const s of save.walks[1])
      for (let i = 2, run = 20; i < s.length - 2 && spots.length < MAX; i += 2) {
        const dx = s[i] - s[i - 2], dz = s[i + 1] - s[i - 1], l = Math.hypot(dx, dz);
        run += l;
        if (run < 34 || l < 0.5 || (s[i] > 500 && s[i] < 1930)) continue;
        const px = s[i] - (dz / l) * 3.4, pz = s[i + 1] + (dx / l) * 3.4;
        if (world.land.kept(px, pz) < 0.6 || spots.some((q) => Math.hypot(q[0] - px, q[2] - pz) < 24)) continue;
        run = 0;
        spots.push([px, world.land.height(px, pz), pz]);
      }
    spots.forEach((p, i) => posts.setMatrixAt(i, M.makeTranslation(...p)));
    posts.count = spots.length;
    posts.instanceMatrix.needsUpdate = true;
    world.loose = spots.map(([x, y, z]) => ({ pos: new Vector3(x, y + 4.4, z), power: 0.55, spec: { x, y: y + 4.4, z, r: 24, color: '#ffc890' }, color: [1, 0.58, 0.28] }));
  }
  const at = new Vector3();
  let wait = 0;
  return {
    update(save: Save, dt: number, time: number, x: number, z: number) {
      const on = world.day === 2;
      wait -= dt;
      if (on !== lit) {
        lit = on;
        if (on) light(save);
        else world.loose = [];
        posts.visible = on;
      }
      for (const w of all) {
        if (!on) {
          world.ghosts.delete(w.mesh);
          w.seg = null;
          continue;
        }
        if (!w.seg) {
          if (wait > 0) continue;
          // Somewhere on your walk, out of the way but not out of sight.
          const segs = save.walks[1].filter((s) => s.length > 16);
          if (!segs.length) continue;
          wait = 0.05;
          const s = segs[Math.floor(Math.random() * segs.length)], i = Math.floor(Math.random() * (s.length / 2 - 2));
          const d = Math.hypot(s[i * 2] - x, s[i * 2 + 1] - z);
          if (d < 25 || d > 170) continue;
          Object.assign(w, { seg: s, i, u: 0, dir: Math.random() < 0.7 ? 1 : -1 });
        }
        const s = w.seg!, j = w.i + w.dir;
        if (j < 0 || j * 2 + 1 >= s.length) {
          w.seg = null;
          world.ghosts.delete(w.mesh);
          continue;
        }
        const ax = s[w.i * 2], az = s[w.i * 2 + 1], bx = s[j * 2], bz = s[j * 2 + 1], l = Math.hypot(bx - ax, bz - az) || 1;
        w.u += (w.pace * dt) / l;
        at.set(ax + (bx - ax) * Math.min(1, w.u), 0, az + (bz - az) * Math.min(1, w.u));
        at.y = world.floor(at.x, at.z, 1e3)?.y ?? -99;
        if (w.u >= 1) {
          w.u = 0;
          w.i = j;
        }
        w.mesh.position.copy(at);
        w.mesh.rotation.set(0, Math.atan2(bx - ax, bz - az), Math.sin(time * w.pace * 2.6 + w.step) * 0.05);
        if (Math.hypot(at.x - x, at.z - z) > 190 || at.y < -50) w.seg = null;
        if (w.seg) world.ghosts.add(w.mesh);
        else world.ghosts.delete(w.mesh);
      }
    },
    dispose: () => geo.forEach((g) => g.dispose()),
  };
}
