/**
 * Small solids left lying about: the only things here near your own size. They
 * give the open ground a scale, and the evening something to stretch.
 */
import { BoxGeometry, ConeGeometry, Color, InstancedMesh, Matrix4, Quaternion, SphereGeometry, Vector3, type BufferGeometry } from 'three';
import { dress } from './kit';
import { plaster } from './materials';
import { palette } from './palette';
import type { World } from './world';

const CELL = 9, REACH = 13, MAX = 240;
const hash = (x: number, y: number, s: number) => {
  let n = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(s, 1442695041);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
};

export function createLitter(world: World) {
  const shapes: BufferGeometry[] = [
    new SphereGeometry(0.5, 20, 14).translate(0, 0.32, 0),
    new ConeGeometry(0.42, 1.5, 24).translate(0, 0.7, 0),
    new BoxGeometry(0.8, 0.8, 0.8).translate(0, 0.34, 0),
    new ConeGeometry(0.1, 2.6, 10).translate(0, 1.25, 0),
  ];
  const meshes = shapes.map((g) => {
    const m = new InstancedMesh(dress(g, '#ffffff'), plaster, MAX);
    m.setColorAt(0, new Color(1, 1, 1));
    m.count = 0;
    m.frustumCulled = false;
    world.extras.add(m);
    return m;
  });
  const quiet = world.places.filter((p) => p.flat || !p.quiet);
  const M = new Matrix4(), q = new Quaternion(), p = new Vector3(), s = new Vector3(), Y = new Vector3(0, 1, 0), c = new Color();
  let key = '';
  return {
    update(x: number, z: number) {
      const cx = Math.floor(x / CELL), cz = Math.floor(z / CELL), now = `${world.day}:${cx >> 1}:${cz >> 1}`;
      if (now === key) return;
      key = now;
      const n = meshes.map(() => 0);
      if (world.day === 1 || world.day === 2)
        for (let j = -REACH; j <= REACH; j++)
          for (let i = -REACH; i <= REACH; i++) {
            if (i * i + j * j > REACH * REACH) continue;
            const gx = cx + i, gz = cz + j;
            // Clusters, with long bare stretches between.
            const crowd = hash(gx >> 2, gz >> 2, 5);
            if (hash(gx, gz, 1) > (crowd > 0.62 ? 0.42 : 0.05)) continue;
            const px = (gx + hash(gx, gz, 2)) * CELL, pz = (gz + hash(gx, gz, 3)) * CELL;
            if (px < 130 || px > 2270 || Math.abs(pz) > 392 || world.land.inPit(px, pz, 3)) continue;
            if (world.day === 2 && world.land.kept(px, pz) < 0.62) continue;
            if (quiet.some((a) => Math.hypot(a.x - px, a.z - pz) < Math.max(a.flat ?? 0, a.r * 0.8))) continue;
            const k = Math.floor(hash(gx >> 2, gz >> 2, 7) * 3.2 + hash(gx, gz, 8) * 0.8) % 4;
            if (n[k] >= MAX) continue;
            const size = 0.35 + 1.25 * hash(gx, gz, 4) ** 3;
            p.set(px, world.land.height(px, pz) + (world.day === 2 ? 0.4 + 2.4 * hash(gx, gz, 11) : 0), pz);
            meshes[k].setMatrixAt(n[k], M.compose(p, q.setFromAxisAngle(Y, hash(gx, gz, 9) * 6.28), s.setScalar(size)));
            const [r, g, b] = palette(world.day, (['gC', 'gB', 'gA', 'ink'] as const)[Math.floor(hash(gx, gz, 10) * 4)], px / 100);
            meshes[k].setColorAt(n[k]++, c.setRGB(r, g, b));
          }
      meshes.forEach((m, k) => {
        m.count = n[k];
        m.instanceMatrix.needsUpdate = true;
        m.instanceColor!.needsUpdate = true;
      });
    },
    dispose: () => shapes.forEach((g) => g.dispose()),
  };
}
