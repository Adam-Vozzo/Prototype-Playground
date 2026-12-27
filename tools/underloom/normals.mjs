// node tools/underloom/normals.mjs thrums.slipway [region ...] [--flags a,b] [--json file]
// Static rooms only. The camera culls by vertex order, but the light follows the normals.
// Compare the actual triangles after tessellation and transforms. A whole patch with all
// three corners opposed is worth a look. One corner on a tight fold often isn't.
import { writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Vector3 } from 'three';
import { createServer } from 'vite';

const names = [], args = process.argv.slice(2);
let flags = [], json;
for (let i = 0; i < args.length; i++) {
  if (args[i] === '--flags') flags = args[++i].split(',');
  else if (args[i] === '--json') json = args[++i];
  else if (args[i] !== '--all') names.push(args[i]);
}

const vite = await createServer({
  root: fileURLToPath(new URL('../../', import.meta.url)),
  configFile: false, logLevel: 'error', appType: 'custom',
  cacheDir: join(tmpdir(), 'underloom-room'), optimizeDeps: { noDiscovery: true },
  server: { middlewareMode: true, hmr: false, ws: false, watch: null },
});
const load = (p) => vite.ssrLoadModule('/src/prototypes/underloom/' + p);

try {
  const { atlas, makeShape } = await load('world/shapes.ts'),
    { Mason } = await load('areas/mason.ts'),
    { paintSelvage } = await load('areas/selvage/paint.ts');
  paintSelvage();
  const rooms = [...atlas.rooms].filter(([id, r]) => r.plan.at && (names.length ? names.some((n) => n === id || id.startsWith(n + '.')) : !id.startsWith('proof.')));
  if (!rooms.length) throw new Error('No rooms matched ' + names.join(', '));

  const notes = new WeakMap(), M = Mason.prototype;
  let result, origin;
  // Keep the call site for suspect faces only. A throwaway batch (e.g. a clip)
  // never reaches bake and will not contribute to the count.
  let batch, start;
  const old = M.batch;
  M.batch = function (coat) {
    batch = old.call(this, coat);
    start = batch.index.length;
    return batch;
  };
  for (const name of ['quad', 'geo']) {
    const make = M[name];
    M[name] = function (...a) {
      batch = null;
      const out = make.apply(this, a);
      if (batch && !batch.double && !this.capture) compare(batch, start, !!a[6]?.nor);
      return out;
    };
  }
  // Only the unlit geometry is needed. Use each final batch once.
  M.bake = function* () {
    for (const b of this.batches.values()) {
      if (b.double) continue;
      result.triangles += b.index.length / 3;
      for (const row of notes.get(b)?.values() ?? []) result.issues.push(row);
    }
    return [];
  };
  const a = new Vector3(), ab = new Vector3(), ac = new Vector3(), n = new Vector3();
  function compare(b, start, supplied) {
    const { index, pos, nor } = b;
    let row;
    for (let i = start; i < index.length; i += 3) {
      const j = index[i] * 3, k = index[i + 1] * 3, l = index[i + 2] * 3;
      a.fromArray(pos, j);
      ab.fromArray(pos, k).sub(a);
      ac.fromArray(pos, l).sub(a);
      n.crossVectors(ab, ac);
      const area = n.length() / 2;
      if (area < 1e-9) continue;
      n.normalize();
      const dot = (t) => n.x * nor[t] + n.y * nor[t + 1] + n.z * nor[t + 2],
        u = dot(j), v = dot(k), w = dot(l);
      if (Math.min(u, v, w) >= -1e-5) continue;
      if (!row) {
        const error = new Error();
        vite.ssrFixStacktrace(error);
        const source = error.stack.replaceAll('\\', '/').split('\n')
          .filter((s) => s.includes('.ts:') && !/\/(mason|unseen)\.ts:/.test(s))
          .slice(0, 2).map((s) => s.trim().replace(/^at /, '').replace(/[^ (]*\/underloom\//, '')).join(' < ');
        let map = notes.get(b);
        if (!map) notes.set(b, map = new Map());
        const key = source + supplied;
        row = map.get(key);
        if (!row) {
          row = { source, tex: b.tex, supplied, all: 0, mean: 0, some: 0, area: 0, at: a.clone().sub(origin).toArray().map((x) => +x.toFixed(2)) };
          map.set(key, row);
        }
      }
      row.some++;
      if (Math.max(u, v, w) < -1e-5) row.all++;
      if (u + v + w < -3e-5) {
        row.mean++;
        row.area += area;
      }
    }
  }

  const report = [];
  for (const [id, room] of rooms) {
    origin = new Vector3(...room.plan.at);
    result = { id, triangles: 0, issues: [] };
    const it = makeShape(id, flags);
    let next = await it.next();
    while (!next.done) next = await it.next();
    if (next.value.broken) throw new Error(next.value.broken);
    result.issues.sort((a, b) => b.area - a.area);
    report.push(result);
    for (const r of result.issues) {
      r.area = +r.area.toFixed(4);
      console.log(id, r.all + '/' + r.mean + '/' + r.some, r.area + ' m2', r.tex, r.supplied ? 'custom' : 'flat', r.at.join(','), r.source);
    }
  }
  console.log(rooms.length, 'rooms,', report.reduce((s, r) => s + r.triangles, 0), 'front-sided triangles. Columns: all three opposed / mean opposed / any opposed, area with mean opposed.');
  if (json) writeFileSync(json, JSON.stringify(report, null, 2));
} finally {
  await vite.close();
}
