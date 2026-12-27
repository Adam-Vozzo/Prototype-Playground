/**
 * Does world/hollow.ts still hold water? It makes rooms nobody would build, from chance, and looks for light coming through their walls.
 *
 *   node tools/underloom/hollow.mjs            forty of them: about half a minute
 *   node tools/underloom/hollow.mjs 0 200      numbers 0 to 199. The same number always gives the same room
 *
 * `gap`: looks out of a room that ended nowhere, of 35,000 for every room; `pin`: the same, but the looks beside it did hit something.
 * Four in a million are left, most where a folded wall leans into a steep vault. `stray`: a surface that stands in the open, or in the rock.
 * Run it after every change to hollow.ts. For a real room there is room.mjs.
 */
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import * as T from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import { createServer } from 'vite';

const vite = await createServer({
  configFile: false,
  logLevel: 'error',
  appType: 'custom',
  cacheDir: join(tmpdir(), 'underloom-room'),
  optimizeDeps: { noDiscovery: true },
  server: { middlewareMode: true, hmr: false, ws: false, watch: null },
});
const { Hollow, bent, oval, curve, vault } = await vite.ssrLoadModule('/src/prototypes/underloom/world/hollow.ts'),
  [from = 0, to = 40] = process.argv.slice(2).map(Number),
  sum = { rooms: 0, rays: 0, gap: 0, pin: 0, stray: 0, triangles: 0, ms: 0 },
  TAU = Math.PI * 2,
  LOOKS = 2500;

for (let n = from; n < to; n++) {
  let a = n * 7919 + 1;
  const R = (lo = 0, hi = 1) => {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return lo + (((t ^ (t >>> 14)) >>> 0) / 2 ** 32) * (hi - lo);
    },
    pos = [],
    index = [],
    // All a Hollow asks of the Mason and of the room.
    mason = {
      quad(a, b, c, d) {
        const k = pos.length / 3;
        for (const p of [a, b, c, d]) {
          if (!p.every(Number.isFinite)) throw new Error('not a number');
          pos.push(...p);
        }
        index.push(k, k + 1, k + 2);
        if (d.some((v, i) => v !== c[i])) index.push(k, k + 2, k + 3);
      },
    },
    doors = {
      w: { id: 'w', at: [-20, R() < 0.5 ? 0 : 3, R(-12, 12)], face: 'w', wide: 2.6, high: 3 },
      n: { id: 'n', at: [R(-12, 12), R() < 0.5 ? 0 : 6, -20], face: 'n', wide: 2.6, high: 3 },
      e: { id: 'e', at: [20, 0, R(-12, 12)], face: 'e', wide: 4, high: 3.4 },
    };
  if (R() < 0.4) doors.d = { id: 'd', at: [R(-4, 4), 0, R(-4, 4)], face: 'down', wide: 3, high: 3 };
  // One in three of the wide ones is a hole of a shape of its own.
  for (const q of Object.values(doors)) q.plan = { a: `chance ${n}`, outline: q.id === 'e' && n % 3 === 0 ? [[-1, 0], [-1, 0.34], [-0.62, 0.6], [-0.2, 0.97], [0.42, 0.9], [0.72, 0.42], [0.86, 0.2], [0.8, 0]] : undefined };
  const h = new Hollow(mason, { id: `chance ${n}`, w: 40, h: 24, d: 40, doors, mark() {}, rand: R }, { wall: { tex: 'plaster' }, floor: { tex: 'slab' } }),
    ring = (x, z, r, k) =>
      Array.from({ length: k }, (_, i) => {
        const [t, q] = [(i / k) * TAU + R(-0.2, 0.2), r * R(0.7, 1.25)];
        return [x + Math.cos(t) * q, z + Math.sin(t) * q];
      }),
    line = (x, z, r) => {
      const k = R();
      if (k < 0.35) return curve(ring(x, z, r, 5 + Math.floor(R(0, 5))));
      if (k < 0.7) return bent(ring(x, z, r, 4 + Math.floor(R(0, 4))).map((p) => (R() < 0.4 ? p : [...p, R(0.5, 8)])));
      return oval(x, z, r, r * R(0.5, 1), R(0, 3));
    },
    clock = performance.now(),
    [main, up, over] = [R(9, 13), R(5, 9), R(3, 9)];
  h.space({
    line: line(R(-3, 3), R(-3, 3), main),
    floor: R() < 0.6 ? 0 : (x, z) => 1.4 + 0.6 * Math.sin(x / 5) + 0.05 * z,
    roof: R() < 0.4 ? up : (_x, _z, d) => up + vault(d, over, 4, n % 2 === 0),
    wall: R() < 0.5 ? undefined : [[R(-0.5, 0.8), -1], [0, 2], [R(-0.6, 1.4), up]],
    bulge: R() < 0.5 ? undefined : (s, y, long) => 0.3 * Math.cos((s / long) * TAU * 7) * (1 + 0.05 * y),
  });
  if (R() < 0.7) {
    const [r, low, high] = [R(3, 7), R(0, 6), R(12, 20)];
    h.space({
      line: line(R(-7, 7), R(-7, 7), r),
      wall: [[0, low], [R(-0.4, 0.4), low + 4], [R(0, r * 0.35), high]],
      roof: R() < 0.5 ? high : (_x, _z, d) => high - 2 + vault(d, r, 5),
      bulge: R() < 0.5 ? undefined : (s, _y, long) => 0.35 * Math.cos((s / long) * TAU * 6),
    });
  }
  if (R() < 0.7) h.mass({ line: line(R(-4, 4), R(-4, 4), R(1.5, 3.5)), from: -1.5, to: R() < 0.5 ? R(1, 18) : (_x, _z, d) => 3 + d });
  if (R() < 0.6) h.way({ path: [[-9, R() < 0.5 ? 0 : 0.5, R(-6, 6)], [0, 0, R(-3, 3)], [9, 0, R(-6, 6)]], wide: [R(2, 4), R(2, 5)], high: R(3, 5), section: ['arch', 'tent', 'box', 'round'][Math.floor(R(0, 4))] });
  for (const { id, at, face } of Object.values(doors)) {
    if (face === 'down') continue;
    const [x, z] = [at[0] * 0.3, at[2] * 0.3];
    h.mouth(id, { to: [x, h.open(x, at[1] + 1, z) > 0 ? at[1] : 0.3, z], section: R() < 0.5 ? 'arch' : 'tent' });
  }
  if (doors.d && h.open(doors.d.at[0], 1.5, doors.d.at[2]) > 0.3) h.mouth('d');
  else delete doors.d;
  const eyes = [];
  for (let i = 0; i < 4000 && eyes.length < 14; i++) {
    const p = [R(-19.5, 19.5), R(0.3, 19), R(-19.5, 19.5)];
    if (h.open(...p) > 0.4) eyes.push(p);
  }
  // What it knows about itself is gone once it is built, and here it is still wanted.
  const known = h.pieces;
  h.done();
  sum.ms += performance.now() - clock;
  h.pieces = known;

  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3));
  g.setIndex(index);
  const bvh = new MeshBVH(g),
    cast = (o, d) => bvh.raycastFirst(new T.Ray(o, d), T.FrontSide),
    found = { gap: 0, pin: 0, stray: 0 },
    where = [],
    out = (p) =>
      Object.values(doors).some((q) =>
        q.face === 'down'
          ? p.y < 0.01 && Math.abs(p.x - q.at[0]) < 1.52 && Math.abs(p.z - q.at[2]) < 1.52
          : Math.hypot(p.x - q.at[0], p.z - q.at[2]) < q.wide / 2 + 0.02 && p.y > q.at[1] - 0.02 && p.y < q.at[1] + q.high + 0.02,
      );
  for (const e of eyes)
    for (let i = 0; i < LOOKS; i++) {
      const y = 1 - (2 * (i + 0.5)) / LOOKS,
        q = Math.sqrt(1 - y * y),
        d = new T.Vector3(Math.cos(i * 2.399963) * q, y, Math.sin(i * 2.399963) * q),
        o = new T.Vector3(...e),
        hit = cast(o, d);
      sum.rays++;
      if (hit) {
        if (Math.abs(h.open(...hit.point.toArray())) > 0.12) {
          found.stray++;
          where[1] ??= `stray at ${hit.point.toArray().map((v) => v.toFixed(2))}`;
        }
        continue;
      }
      const t = Math.min(...d.toArray().map((v, k) => ((v > 0 ? [20, 24, 20][k] : [-20, 0, -20][k]) - e[k]) / v));
      if (out(o.clone().addScaledVector(d, t))) continue;
      found[[0.004, -0.004].some((k) => !cast(o, d.clone().applyAxisAngle(new T.Vector3(0, 1, 0), k))) ? 'gap' : 'pin']++;
      if (!where[0]) {
        let t = 0;
        while (t < 60 && h.open(...o.clone().addScaledVector(d, t).toArray()) > 0) t += 0.002;
        where[0] = `out at ${o.clone().addScaledVector(d, t).toArray().map((v) => v.toFixed(2))}`;
      }
    }
  sum.rooms++;
  sum.triangles += index.length / 3;
  for (const k in found) sum[k] += found[k];
  if (where.length) console.log(`${n}: ${Object.entries(found).map(([k, v]) => `${k} ${v}`).join(', ')}, ${where.filter(Boolean).join(', ')}`);
}
console.log(`${sum.rooms} rooms, ${Math.round(sum.triangles / sum.rooms)} triangles and ${Math.round(sum.ms / sum.rooms)} ms each. In ${(sum.rays / 1e6).toFixed(1)} million looks: ${sum.gap} gaps, ${sum.pin} pinholes, ${sum.stray} strays.`);
await vite.close();
