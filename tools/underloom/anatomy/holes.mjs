// Where one can look out of the closed rooms: windows and gaps in their outer walls, found by looking through them.
//   node tools/underloom/anatomy/holes.mjs [thrums.stair ...]     only these; the lines of the others stay as they are
// Writes src/prototypes/underloom/world/vistas/holes.ts, from where world/vistas/mound.ts keeps the hill out of the view. Run it again when a window has moved.
import { readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import * as T from 'three';
import { MeshBVH } from 'three-mesh-bvh';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../../..'),
  OUT = join(ROOT, 'src/prototypes/underloom/world/vistas/holes.ts');
const vite = await createServer({
  root: ROOT, configFile: false, logLevel: 'error', appType: 'custom', cacheDir: join(tmpdir(), 'underloom-pink'), optimizeDeps: { noDiscovery: true },
  server: { middlewareMode: true, hmr: false, ws: false, watch: null },
});
const load = (p) => vite.ssrLoadModule('/src/prototypes/underloom/' + p);
const found = [],
  only = process.argv.slice(2);
try {
  const { makeShape, atlas } = await load('world/shapes.ts'),
    { cutouts } = await load('look/paint.ts');
  for (const [id, room] of atlas.rooms) {
    if (only.length && !only.includes(id)) continue;
    if (room.plan.open || !(room.region.id === 'thrums' || id === 'treadles.drygallery')) continue;
    const it = makeShape(id, []);
    let st = await it.next();
    while (!st.done) st = await it.next();
    const s = st.value;
    if (s.bare || s.broken || !s.far) continue;
    const pos = [],
      index = [];
    for (const m of s.meshes) {
      if (cutouts.has(m.tex)) continue;
      const n = pos.length / 3;
      for (const v of m.pos) pos.push(v);
      for (const i of m.index) index.push(i + n);
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3));
    g.setIndex(index);
    const bvh = new MeshBVH(g),
      ray = new T.Ray(),
      mid = room.plan.at,
      size = room.plan.size,
      lo = [mid[0] - size[0] / 2, mid[1], mid[2] - size[2] / 2],
      hi = [mid[0] + size[0] / 2, mid[1] + size[1], mid[2] + size[2] / 2],
      doors = Object.values(atlas.doorways(id));
    // Overhead and underfoot are the slack between a room that isn't square and its box.
    for (const ax of [0, 2])
      for (const way of [-1, 1]) {
        const [u, v] = [0, 1, 2].filter((i) => i !== ax),
          nu = Math.round(hi[u] - lo[u]),
          nv = Math.round(hi[v] - lo[v]),
          open = new Set(),
          face = ax === 1 ? (way > 0 ? 'up' : 'down') : ax === 0 ? (way > 0 ? 'e' : 'w') : way > 0 ? 's' : 'n';
        for (let j = 0; j < nv; j++)
          for (let i = 0; i < nu; i++) {
            const o = [0, 0, 0];
            o[ax] = (way < 0 ? lo : hi)[ax] - way * 2.5;
            o[u] = lo[u] + i + 0.5;
            o[v] = lo[v] + j + 0.5;
            // A way to the next room isn't a window.
            if (doors.some((d) => d.face === face && Math.abs(mid[u] + d.at[u] - o[u]) < d.wide / 2 + 1.2 && (ax === 1 ? Math.abs(mid[v] + d.at[v] - o[v]) < d.wide / 2 + 1.2 : ax === 0 && v === 1 || v === 1 ? o[1] - mid[1] - d.at[1] < d.high + 1.2 && o[1] - mid[1] - d.at[1] > -1.2 : true))) continue;
            ray.origin.fromArray(o);
            ray.direction.set(0, 0, 0).setComponent(ax, way);
            if (bvh.raycastFirst(ray, T.DoubleSide, 0, 4)) continue;
            // In a room that isn't a box this may be behind its wall, where there is nothing either. In the room, the first thing the other way looks at one.
            let hit = null;
            for (const [axis, to] of [[ax, -way], [1, -1]]) {
              ray.direction.set(0, 0, 0).setComponent(axis, to);
              hit = bvh.raycastFirst(ray, T.DoubleSide);
              if (hit) break;
            }
            if (hit && hit.face.normal.dot(ray.direction) < 0) open.add(j * nu + i);
          }
        // Patches of it, each as the box round it.
        while (open.size) {
          const list = [open.values().next().value];
          open.delete(list[0]);
          for (const k of list)
            for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
              const i = (k % nu) + di,
                n = (Math.floor(k / nu) + dj) * nu + i;
              if (i < 0 || i >= nu || !open.has(n)) continue;
              open.delete(n);
              list.push(n);
            }
          if (list.length < 30) continue;
          const I = list.map((k) => k % nu),
            J = list.map((k) => Math.floor(k / nu));
          found.push([id, face, ...[lo[u] + Math.min(...I), lo[u] + Math.max(...I) + 1, lo[v] + Math.min(...J), lo[v] + Math.max(...J) + 1].map((n) => +n.toFixed(1)), list.length]);
        }
      }
  }
} finally {
  await vite.close();
}
for (const f of found) console.log(f.join(' '));
const line = (f) => `  ${JSON.stringify(f.slice(0, 6)).replace(/"/g, "'").replace(/,/g, ', ')},`,
  kept = only.length ? readFileSync(OUT, 'utf8').split(/\r?\n/).filter((l) => l.startsWith('  [') && !only.some((id) => l.startsWith(`  ['${id}'`))) : [];
writeFileSync(OUT, `/** Written by tools/underloom/anatomy/holes.mjs, not by hand: windows and gaps in the outer walls of closed rooms. Which way they look, and from where to where in the two directions along the wall, in world metres. */\nexport const holes: [room: string, face: 'n' | 's' | 'e' | 'w' | 'up' | 'down', a0: number, a1: number, b0: number, b1: number][] = [\n${[...found.map(line), ...kept].map((l) => l + '\n').join('')}];\n`);
process.exit(0);
