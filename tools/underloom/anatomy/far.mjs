// How the open rooms look from elsewhere: node tools/underloom/anatomy/far.mjs [region[.room] ...]
// Builds every room without walls as the game does, throws away what is small, thin paint or part of the loom's frame, pulls the corners of the rest together until few enough triangles are
// left, and writes them to src/prototypes/underloom/world/vistas/stand.ts, from where world/vistas/regions.ts draws them. Run it again when a room's big shapes have changed: what one sees
// from the next hill is then what is there. With names, only those rooms are made anew. Rooms nobody has built yet are left out.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../../..'),
  OUT = join(ROOT, 'src/prototypes/underloom/world/vistas/stand.ts'),
  names = process.argv.slice(2),
  // The town is drawn by vistas/town.ts, with taller houses round its rim than it has.
  byHand = new Set(['selvage.town']),
  most = { 'drifts.field': 1100, 'selvage.mooring': 900, 'selvage.undercroft': 900 },
  // Paint of the rooms, and the sheet of the far world nearest to it; '' for what isn't seen from there.
  as = {
    stone: 'rubble', slab: 'setts', rope: 'twist', cloth: 'weave', grass: 'turf', 'sv-town': 'plaster', 'sv-wound': 'tally', 'sv-setts': 'setts', 'sv-cut': '', lace: '', crate: 'plank', net: '', numeral: '', threads: '', skein: 'thrum', tuft: 'thrum', frayed: '',
    rime: 'brick', trodden: 'lint', lap: 'lint', wool: 'lint', wisps: '', coat: '', frostpane: '', daypane: '', wire: '', brass: 'clay', rack: 'dustboard', beech: 'limewood', wound: 'tally', capskin: 'clay', buttonhorn: 'plaster', gill: '', silk: 'weave', suncoin: '',
    bellmetal: 'verdigris', hush: '', 'plain': 'plain',
  };
const vite = await createServer({
  root: ROOT, configFile: false, logLevel: 'error', appType: 'custom', cacheDir: join(tmpdir(), 'underloom-pink'), optimizeDeps: { noDiscovery: true },
  server: { middlewareMode: true, hmr: false, ws: false, watch: null },
});
const load = (p) => vite.ssrLoadModule('/src/prototypes/underloom/' + p);
const old = existsSync(OUT) ? Object.fromEntries([...readFileSync(OUT, 'utf8').matchAll(/^ {2}'([\w.]+)': '([^']*)',$/gm)].map((m) => [m[1], m[2]])) : {};
try {
  const { makeShape, atlas } = await load('world/shapes.ts'),
    { members } = await load('world/frame.ts'),
    { sheetNames } = await load('world/vistas/brush.ts'),
    made = {};
  for (const [id, room] of atlas.rooms) {
    if (id.startsWith('proof.') || !room.plan.open || byHand.has(id)) continue;
    if (names.length && !names.some((n) => id === n || id.startsWith(n + '.'))) {
      if (old[id]) made[id] = old[id];
      continue;
    }
    const it = makeShape(id, []);
    let st = await it.next();
    while (!st.done) st = await it.next();
    const s = st.value;
    if (s.bare || s.broken) continue;
    const [x, y, z] = room.plan.at,
      framed = members.filter((m) => m.max[0] > x - 80 && m.min[0] < x + 80 && m.max[2] > z - 80 && m.min[2] < z + 80),
      inFrame = (p) => framed.some((m) => [0, 1, 2].every((i) => p[i] > m.min[i] - 0.45 && p[i] < m.max[i] + 0.45));
    // One list of corners that know their neighbours.
    const at = [],
      tris = [],
      key = new Map(),
      weld = (p) => {
        const k = p.map((v) => Math.round(v * 50)).join();
        let i = key.get(k);
        if (i === undefined) key.set(k, (i = at.push(p) - 1));
        return i;
      };
    for (const m of s.meshes) {
      const tex = as[m.tex] ?? (sheetNames.includes(m.tex) ? m.tex : 'plain');
      if (!tex) continue;
      for (let i = 0; i < m.index.length; i += 3) {
        const c = [0, 1, 2].map((k) => m.index[i + k]),
          p = c.map((j) => [m.pos[j * 3], m.pos[j * 3 + 1], m.pos[j * 3 + 2]]);
        if (p.every(inFrame)) continue;
        tris.push({ v: p.map(weld), tex: sheetNames.indexOf(tex), rgb: [0, 1, 2].map((k) => c.reduce((a, j) => a + m.rgb[j * 3 + k], 0) / 3), double: m.double });
      }
    }
    // Pieces: whatever hangs together.
    const up = at.map((_, i) => i),
      root = (i) => {
        while (up[i] !== i) i = up[i] = up[up[i]];
        return i;
      };
    for (const t of tris) {
      up[root(t.v[1])] = root(t.v[0]);
      up[root(t.v[2])] = root(t.v[0]);
    }
    const pieces = new Map();
    for (const t of tris) {
      const r = root(t.v[0]);
      (pieces.get(r) ?? pieces.set(r, []).get(r)).push(t);
    }
    const sticks = [],
      big = [];
    for (const list of pieces.values()) {
      const pts = [...new Set(list.flatMap((t) => t.v))].map((i) => at[i]),
        mid = [0, 1, 2].map((k) => pts.reduce((a, p) => a + p[k], 0) / pts.length),
        far = pts.reduce((a, p) => (Math.hypot(...p.map((v, k) => v - mid[k])) > Math.hypot(...a.map((v, k) => v - mid[k])) ? p : a)),
        len = Math.hypot(...far.map((v, k) => v - mid[k])) || 1,
        dir = far.map((v, k) => (v - mid[k]) / len),
        along = pts.map((p) => p.reduce((a, v, k) => a + (v - mid[k]) * dir[k], 0)),
        off = Math.max(...pts.map((p, i) => Math.hypot(...p.map((v, k) => v - mid[k] - dir[k] * along[i])))),
        [a, b] = [Math.min(...along), Math.max(...along)],
        rgb = [0, 1, 2].map((k) => list.reduce((s, t) => s + t.rgb[k], 0) / list.length);
      if (off < 0.8 && b - a > 3 && off > 0.05) sticks.push({ a: mid.map((v, k) => v + dir[k] * a), b: mid.map((v, k) => v + dir[k] * b), r: off, tex: list[0].tex, rgb, worth: (b - a) * off ** 0.7 });
      else if (len > 1.5) big.push(...list);
    }
    // Corners in one cell become one, in their middle. The cells grow until it's few enough.
    const limit = most[id] ?? 620;
    let out = [],
      spots = [];
    for (let cell = 0.7; ; cell *= 1.18) {
      const cells = new Map(),
        of = new Map();
      for (const t of big)
        for (const i of t.v) {
          if (of.has(i)) continue;
          const k = at[i].map((v) => Math.floor(v / cell)).join(),
            c = cells.get(k) ?? cells.set(k, { n: 0, p: [0, 0, 0], i: cells.size }).get(k);
          c.n++;
          at[i].forEach((v, j) => (c.p[j] += v));
          of.set(i, c);
        }
      const seen = new Set();
      out = [];
      for (const t of big) {
        const [a, b, c] = t.v.map((i) => of.get(i).i);
        if (a === b || b === c || a === c) continue;
        for (const v of t.double ? [[a, b, c], [a, c, b]] : [[a, b, c]]) {
          const lo = v.indexOf(Math.min(...v)),
            turned = [v[lo], v[(lo + 1) % 3], v[(lo + 2) % 3]],
            k = turned.join();
          if (seen.has(k)) continue;
          seen.add(k);
          out.push({ v: turned, tex: t.tex, rgb: t.rgb, double: t.double });
        }
      }
      spots = [...cells.values()].map((c) => c.p.map((v) => v / c.n));
      if (out.length <= limit) break;
    }
    const used = [...new Set(out.flatMap((t) => t.v))],
      place = new Map(used.map((i, n) => [i, n])),
      few = sticks.sort((p, q) => q.worth - p.worth).slice(0, Math.round(limit / 9));
    // Whole numbers of 5 cm from the room's own point; colour as painted, not as light.
    const w = [used.length, out.length, few.length],
      cm = (p) => [p[0] - x, p[1] - y, p[2] - z].map((v) => Math.round(v * 20)),
      ink = (t) => {
        const c = t.rgb.map((v) => Math.min(255, Math.round(Math.max(0, v) ** (1 / 2.2) * 255)));
        return [c[0] | (c[1] << 8), c[2] | ((t.tex | (t.double ? 128 : 0)) << 8)];
      };
    for (const i of used) w.push(...cm(spots[i]));
    for (const t of out) w.push(...t.v.map((i) => place.get(i)), ...ink(t));
    for (const t of few) w.push(...cm(t.a), ...cm(t.b), Math.max(2, Math.round(t.r * 100)), ...ink(t));
    made[id] = Buffer.from(Uint16Array.from(w.map((v) => v & 65535)).buffer).toString('base64');
    console.log(`${id}  ${tris.length} triangles, ${out.length} and ${few.length} sticks seen from afar, ${(made[id].length / 1024).toFixed(1)} kB`);
  }
  writeFileSync(
    OUT,
    `/** Written by tools/underloom/anatomy/far.mjs, not by hand: every room without walls as it looks from elsewhere, made from the room itself. Corners, triangles, sticks. */\nexport const stand: Record<string, string> = {\n${Object.entries(made).map(([k, v]) => `  '${k}': '${v}',\n`).join('')}};\n`,
  );
  console.log(`${OUT}: ${Object.keys(made).length} rooms, ${(Object.values(made).join('').length / 1024).toFixed(0)} kB`);
} finally {
  await vite.close();
}
process.exit(0);
