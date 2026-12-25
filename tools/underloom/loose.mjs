// Looks for what hangs in the air: node tools/underloom/loose.mjs [region[.room] ...]
// "Random platforms floating in the sky" was the first thing anybody said about this place. A piece is loose if nothing it is made of comes near anything else.
//   in a room    every piece of its shape with something to stand on, that touches neither floor, wall, rope nor post. What moves (lifts, swings) isn't in a shape and isn't looked at.
//   from a room  the land and the works as they are drawn when one is in it: what is in the way of the room is put away, and nothing that stood on it may stay behind.
//   --out        only the second; --in only the first; --all rooms that are fine as well
// No browser. Ends with 1 if anything hangs.
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import * as T from 'three';
import { MeshBVH } from 'three-mesh-bvh';

const args = process.argv.slice(2),
  flags = args.filter((a) => a.startsWith('--')),
  names = args.filter((a) => !a.startsWith('--')),
  vite = await createServer({
    root: join(dirname(fileURLToPath(import.meta.url)), '../..'), configFile: false, logLevel: 'error', appType: 'custom', cacheDir: join(tmpdir(), 'underloom-loose'), optimizeDeps: { noDiscovery: true },
    server: { middlewareMode: true, hmr: false, ws: false, watch: null },
  }),
  load = (p) => vite.ssrLoadModule('/src/prototypes/underloom/' + p),
  f = (v) => v.map((x) => x.toFixed(1)).join(', '),
  long = (t) => Math.max(Math.hypot(t[3] - t[0], t[4] - t[1], t[5] - t[2]), Math.hypot(t[6] - t[0], t[7] - t[1], t[8] - t[2]), Math.hypot(t[6] - t[3], t[7] - t[4], t[8] - t[5]));

/** Triangles (nine numbers and a name) in heaps that touch: all that share a cell, or have cells side by side. */
function heaps(tris, cell) {
  const up = Int32Array.from(tris, (_, i) => i),
    top = (i) => {
      while (up[i] !== i) i = up[i] = up[up[i]];
      return i;
    },
    grid = new Map(),
    key = (x, y, z) => (x + 8192) * 268435456 + (y + 8192) * 16384 + z + 8192;
  tris.forEach((t, i) => {
    const n = Math.ceil((long(t) / cell) * 1.5) + 1;
    let last = 0;
    for (let u = 0; u <= n; u++)
      for (let v = 0; u + v <= n; v++) {
        const w = n - u - v,
          c = (k) => Math.floor((t[k] * u + t[k + 3] * v + t[k + 6] * w) / n / cell),
          k = key(c(0), c(1), c(2));
        if (k === last) continue;
        last = k;
        const o = grid.get(k);
        if (o === undefined) grid.set(k, i);
        else up[top(i)] = top(o);
      }
  });
  for (const [k, i] of grid)
    for (const d of [268435456, 16384, 1]) {
      const o = grid.get(k + d);
      if (o !== undefined) up[top(i)] = top(o);
    }
  const out = new Map();
  tris.forEach((t, i) => {
    const r = top(i);
    if (!out.has(r)) out.set(r, { list: [], flat: 0, lo: [1e9, 1e9, 1e9], hi: [-1e9, -1e9, -1e9], of: new Set() });
    const q = out.get(r);
    q.list.push(t);
    q.of.add(t[9]);
    q.flat += Math.max(0, ((t[5] - t[2]) * (t[6] - t[0]) - (t[3] - t[0]) * (t[8] - t[2])) / 2);
    for (let j = 0; j < 9; j++) (q.lo[j % 3] = Math.min(q.lo[j % 3], t[j])), (q.hi[j % 3] = Math.max(q.hi[j % 3], t[j]));
  });
  return [...out.values()].sort((a, b) => b.list.length - a.list.length);
}
const tell = (id, bad, off = [0, 0, 0]) => {
  if (bad.length || flags.includes('--all')) console.log(`${id}  ${bad.length ? `${bad.length} loose` : 'nothing loose'}`);
  for (const q of bad.sort((a, b) => b.flat - a.flat).slice(0, 8))
    console.log(`    ${f(q.lo.map((v, k) => v - off[k]))} to ${f(q.hi.map((v, k) => v - off[k]))}  ${q.flat.toFixed(1)} m2 to stand on, ${[...q.of].slice(0, 4).join(' ')}`);
  return bad.length;
};

let wrong = 0,
  looked = 0;
try {
  const { makeShape, atlas } = await load('world/shapes.ts'),
    wanted = [...atlas.rooms].filter(([id]) => !id.startsWith('proof.') && (!names.length || names.some((n) => n === id || id.startsWith(n + '.'))));
  if (!flags.includes('--out'))
    for (const [id, r] of wanted) {
      const it = makeShape(id, []);
      let s = await it.next();
      while (!s.done) s = await it.next();
      if (s.value.bare || s.value.broken) continue;
      looked++;
      const tris = [];
      for (const m of s.value.meshes) for (let i = 0; i < m.index.length; i += 3) tris.push([...[0, 1, 2].flatMap((k) => [0, 1, 2].map((j) => m.pos[m.index[i + k] * 3 + j])), m.tex]);
      wrong += tell(id, heaps(tris, 0.35).slice(1).filter((q) => q.flat > 0.6), r.plan.at);
    }
  if (!flags.includes('--in')) {
    const { sketch } = await load('world/vistas.ts'),
      { sheetNames } = await load('world/vistas/brush.ts'),
      it = sketch(atlas);
    let s = it.next();
    while (!s.done) s = it.next();
    const { brush: b, ids } = s.value,
      [at, index, misc, tone] = [b.pos.done(), b.index.done(), b.misc.done(), b.tone.done()],
      small = [],
      big = [];
    for (let i = 0; i < index.length; i += 3) {
      if (index[i] === index[i + 1]) continue;
      const t = [...[0, 1, 2].flatMap((k) => [0, 1, 2].map((j) => at[index[i + k] * 3 + j])), sheetNames[tone[index[i] * 4 + 3]], misc[index[i] * 4]];
      (long(t) < 45 ? small : big).push(t);
    }
    const whole = heaps(small, 1),
      room = new Map([...ids].map(([k, v]) => [v, k])),
      away = new Set([...small, ...big].map((t) => t[10]).filter((n) => room.get(n)?.endsWith('!'))),
      v = new T.Vector3();
    const stands = (list) => {
        const g = new T.BufferGeometry();
        g.setAttribute('position', new T.BufferAttribute(Float32Array.from(list.flatMap((t) => t.slice(0, 9))), 3));
        const bvh = new MeshBVH(g);
        return (q) => q.list.some((t) => [0, 3, 6].some((k) => bvh.closestPointToPoint(v.set(t[k], t[k + 1], t[k + 2]), {}, 0, 1.6)));
      },
      held = stands(big);
    for (const q of whole) {
      q.box = new T.Box3(new T.Vector3(...q.lo), new T.Vector3(...q.hi));
      q.firm = q.list.length > 4000 || q.flat < 0.6 || held(q);
    }
    wrong += tell('from anywhere', whole.filter((q) => !q.firm));
    for (const [id, r] of wanted) {
      const own = [id + '!', id.split('.')[0] + '!'].map((k) => ids.get(k)).filter((n) => away.has(n)),
        gone = [...own, ids.get(id), ids.get(id + '+')];
      if (!own.length) continue;
      looked++;
      // Whatever is near what was put away. The rest stands as it did.
      const bare = [...small, ...big].filter((t) => gone.includes(t[10])),
        all = new T.Box3().setFromArray(bare.flatMap((t) => t.slice(0, 9))),
        by = stands(bare),
        near = whole.filter((q) => q.firm && q.flat >= 0.6 && all.intersectsBox(q.box) && (q.list.some((t) => gone.includes(t[10])) || by(q)));
      if (!near.length) continue;
      const still = stands(big.filter((t) => !gone.includes(t[10]))),
        bad = [];
      for (const q of near) {
        const left = q.list.filter((t) => !gone.includes(t[10]));
        if (left.length) for (const h of left.length === q.list.length ? [q] : heaps(left, 1)) if (h.list.length < 4000 && h.flat > 0.6 && !still(h)) bad.push(h);
      }
      wrong += tell(`from ${id}`, bad);
    }
  }
  console.log(wrong ? `${wrong} pieces hang in the air.` : `${looked} looked at. Nothing hangs in the air.`);
} finally {
  await vite.close();
}
process.exit(wrong ? 1 : 0);
