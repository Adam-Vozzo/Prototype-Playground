// Does one branch of a fork stand in the other's ground? Builds every pairing of places without a browser and looks for:
//   buried   the other branch's buildings (or trees) more than 1.5 m under this one's hillside, or its hillside over their road
//            (flat streets on the ground far below may run on underneath: nobody sees those)
//   walls    a slope that doesn't meet the top of its retaining wall (over 0.3 m off), at any height of wall; or things sticking out through its face
//   on road  anything between 0.5 and 5.5 m over the lanes of either branch
//   signs    anything but traffic between you and the green panels: for the last 250 m before the split, and for the last 120 m up to the two before it, at 250 and 500 m.
//            Bends and crests may hide them for longer (counted, not a fault): that's the road, not something standing in the way.
//            One point in fifteen may go: a lamp head far off is that small. And one look in a hundred: a lamp post in a bend, for a moment
// node scripts/midnight-wash/test-ground.mjs [seeds=3, or 'signs' for only the signs] [reach=400]
import { rolldown } from 'rolldown';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const src = fileURLToPath(new URL('../../src/prototypes/midnight-wash/', import.meta.url));
// The painted signs need a canvas; what's on them doesn't matter here.
const ctx = new Proxy({}, { get: (_, k) => (k === 'measureText' ? () => ({ width: 40, actualBoundingBoxAscent: 8, actualBoundingBoxDescent: 2 }) : k === 'canvas' ? canvas : k === 'getImageData' ? (_x, _y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4), width: w, height: h }) : /^create/.test(String(k)) ? () => ({ addColorStop() {} }) : () => undefined), set: () => true });
const canvas = { width: 1, height: 1, style: {}, getContext: () => ctx };
globalThis.document ??= { createElement: () => canvas, fonts: { load: async () => [], ready: Promise.resolve() } };
globalThis.Path2D ??= class { moveTo() {} lineTo() {} closePath() {} rect() {} arc() {} addPath() {} };
globalThis.FontFace ??= class { load() { return new Promise(() => {}); } };
globalThis.requestAnimationFrame ??= () => 0;
globalThis.OffscreenCanvas ??= class { getContext() { return ctx; } };

const dir = mkdtempSync(join(tmpdir(), 'mw-ground-')), entry = join(dir, 'entry.ts'), from = (names, f) => `export { ${names} } from ${JSON.stringify(join(src, f))};`;
writeFileSync(entry, [from('Leg, follow, forkHalf', 'core/leg'), from('Rng', 'core/rng'), from('Mesher, Glows, K', 'paint/mesher'), from('PLACES', 'world/places/index'), from('legSpec', 'run/run'), from('wallHeight, hillSide, panels', 'world/road/layout'), from('roadJobs', 'world/road')].join('\n') + `\nexport { Vector3 } from 'three';`);
const asUrl = { name: 'url', resolveId: (id) => (id.endsWith('?url') ? { id: `\0${id}` } : null), load: (id) => (id.endsWith('?url') ? 'export default ""' : null) };
const bundle = await rolldown({ input: entry, plugins: [asUrl], logLevel: 'silent', moduleTypes: { '.css': 'text', '.bin': 'empty', '.woff2': 'empty' }, resolve: { modules: [fileURLToPath(new URL('../../node_modules', import.meta.url)), 'node_modules'] } });
const file = join(dir, 'ground.mjs'); await bundle.write({ file, format: 'esm', codeSplitting: false });
const { Leg, follow, forkHalf, Rng, Mesher, Glows, K, PLACES, legSpec, wallHeight, hillSide, roadJobs, panels, Vector3 } = await import(pathToFileURL(file).href);

const SEEDS = +(process.argv[2] ?? 3) || 3, REACH = +(process.argv[3] ?? 400), P = ['bayshore', 'inner', 'touge', 'coast'], CELL = 6;
const LAND = new Set([K.SOIL, K.FIELD]), FLAT = new Set([K.SOIL, K.FIELD, K.ROCK, K.BRINE, K.SEA, K.YARD, K.CONCRETE, K.ASPHALT, K.WIRE]);
const name = Object.fromEntries(Object.entries(K).map(([n, k]) => [k, n]));

function dress(leg, reach = REACH) {
  const tris = [], o = new Vector3(0, 0, 0);
  for (let a = 0; a < reach; a += 160) {
    const c = { leg, from: a, to: Math.min(leg.length, a + 160), twin: leg.offset < 0 ? 1 : -1, rng: new Rng(leg.spec.seed).fork(`chunk${a}`), solid: new Mesher(o), glows: new Glows(o) }, g = PLACES[leg.spec.place](c); if (g) while (!g.next().done);
    const b = c.solid.build(), p = b.getAttribute('position').array, u = b.getAttribute('uv').array, t = b.getAttribute('aTint').array; tris.push({ p, u, t, n: p.length / 9 });
  }
  return tris;
}
/** Height of a leg's own land at any point, looked up in a grid of its triangles. */
function surface(tris) {
  const grid = new Map();
  for (const { p, t, n } of tris) for (let i = 0; i < n; i++) if (LAND.has(t[i * 12 + 3])) {
    const q = p.subarray(i * 9, i * 9 + 9), x0 = Math.min(q[0], q[3], q[6]), x1 = Math.max(q[0], q[3], q[6]), z0 = Math.min(q[2], q[5], q[8]), z1 = Math.max(q[2], q[5], q[8]);
    for (let a = Math.floor(x0 / CELL); a <= x1 / CELL; a++) for (let b = Math.floor(z0 / CELL); b <= z1 / CELL; b++) { const k = a * 65537 + b; (grid.get(k) ?? grid.set(k, []).get(k)).push(q); }
  }
  return (x, z) => {
    let best = -Infinity;
    for (const q of grid.get(Math.floor(x / CELL) * 65537 + Math.floor(z / CELL)) ?? []) {
      const d = (q[5] - q[8]) * (q[0] - q[6]) + (q[6] - q[3]) * (q[2] - q[8]); if (Math.abs(d) < 1e-6) continue;
      const a = ((q[5] - q[8]) * (x - q[6]) + (q[6] - q[3]) * (z - q[8])) / d, b = ((q[8] - q[2]) * (x - q[6]) + (q[0] - q[6]) * (z - q[8])) / d; if (a < 0 || b < 0 || a + b > 1) continue;
      best = Math.max(best, a * q[1] + b * q[4] + (1 - a - b) * q[7]);
    }
    return best;
  };
}
function road(leg) { const r = []; for (let s = 2; s < REACH; s += 3) { const f = leg.at(s); r.push([f.x, f.y, f.z, f.half, Math.cos(f.heading), Math.sin(f.heading), s]); } return r; }

let bad = 0, runs = 0;
if (process.argv[2] !== 'signs') for (const parent of P) for (const l of P) for (const r of P) if (l !== r) for (let seed = 1; seed <= SEEDS; seed++) {
  const specs = [legSpec('l', seed * 31 + 5, l, 'cruise', 150), legSpec('r', seed * 17 + 9, r, 'cruise', 150)], up = new Leg(legSpec('up', seed * 7, parent, 'cruise', 100, { length: 1200 }), { x: 0, y: 0, z: 0, heading: 0 }, { endHalf: forkHalf(specs[0], specs[1]) });
  follow(up, specs, () => undefined); runs++;
  const legs = up.next, built = legs.map(dress), land = built.map(surface), roads = legs.map(road), found = new Map();
  const note = (what, s, by) => { const e = found.get(what) ?? { n: 0, s0: 1e9, s1: 0, by: 0 }; e.n++; e.s0 = Math.min(e.s0, s); e.s1 = Math.max(e.s1, s); e.by = Math.max(e.by, by); found.set(what, e); };
  for (const i of [0, 1]) {
    const other = 1 - i;
    for (const q of roads[i]) { const y = land[other](q[0], q[2]); if (y > q[1] - 0.05) note(`${legs[other].spec.place} land over the ${legs[i].spec.place} road`, q[6], y - q[1]); }
    for (const { p, u, t, n } of built[i]) for (let k = 0; k < n * 3; k++) {
      const kind = t[k * 4 + 3], x = p[k * 3], y = p[k * 3 + 1], z = p[k * 3 + 2], leaf = kind === K.CARD;
      if (!FLAT.has(kind) && kind !== K.BARK && !leaf) {
        const top = land[other](x, z); if (top > y + 1.5) { let s = 0, m = 1e9, at = 0; for (const q of roads[i]) { const d = (q[0] - x) ** 2 + (q[2] - z) ** 2; if (d < m) { m = d; s = q[6]; at = q[1]; } } if (kind !== K.PLAIN || at - y < 11) note(`${legs[i].spec.place} ${name[kind]} under ${legs[other].spec.place} land`, s, top - y); } }
      if (kind === K.SOIL || kind === K.FIELD || kind === K.WIRE) continue;
      const w = leaf ? Math.abs(u[k * 2]) * 0.8 : 0, h = leaf ? Math.abs(u[k * 2 + 1]) * 0.8 : 0;
      // Along each edge as well: a pole's foot is under this band and its top over it.
      const o = k % 3 === 2 ? -2 : 1, ex = p[(k + o) * 3] - x, ey = p[(k + o) * 3 + 1] - y, ez = p[(k + o) * 3 + 2] - z, n2 = leaf ? 1 : Math.max(1, Math.min(8, Math.ceil(Math.hypot(ex, ey, ez) / 1.5)));
      for (let c = 0; c < n2; c++) { const X = x + (ex * c) / n2, Y = y + (ey * c) / n2, Z = z + (ez * c) / n2;
        for (const j of [0, 1]) for (const q of roads[j]) { const dx = X - q[0], dz = Z - q[2], lat = Math.abs(dx * q[4] + dz * q[5]); if (Math.abs(dx) + Math.abs(dz) > 20 || Math.abs(dx * q[5] - dz * q[4]) > 1.6 || lat - w > q[3] - 0.3) continue; if (Y - h - q[1] < 5.5 && Y + h - q[1] > 0.5) note(`${legs[i].spec.place} ${name[kind]} over the ${legs[j].spec.place} road`, q[6], q[3] - lat + w); } }
    }
  }
  if (found.size) { bad++; console.log(`${parent} -> ${l} | ${r}, seed ${seed}`); for (const [k, e] of found) console.log(`   ${k}: ${e.n}, s ${e.s0}-${e.s1}, by ${e.by.toFixed(1)} m`); }
}
console.log(`${runs - bad} of ${runs} forks clean`);

// The pass's retaining walls, whole legs, by height of wall.
const bins = [0, 0, 0, 0, 0], off = [0, 0, 0, 0, 0], through = new Map();
if (process.argv[2] !== 'signs') for (let seed = 1; seed <= SEEDS * 2; seed++) {
  const leg = new Leg(legSpec('wall', seed * 37 + 1, 'touge', 'cruise', 150), { x: 0, y: 0, z: 0, heading: 0 }), side = hillSide(leg), tris = dress(leg, leg.length), land = surface(tris), F = [];
  for (let s = 0; s < leg.length; s++) { const f = leg.at(s); F.push([f.x, f.y, f.z, f.half, Math.cos(f.heading), Math.sin(f.heading), s, f.bank]); }
  for (const [x, y, z, half, c, n, s, bank] of F) {
    if (s < 20 || s > leg.length - 20 || leg.inTunnel(s)) continue; const h = wallHeight(leg, s), b = Math.min(4, Math.floor(h));
    for (const o of [0.75, 1.25]) { const d = side * (half + o), e = land(x + c * d, z + n * d) - (y - bank * d + h + 0.05); bins[b]++; if (Math.abs(e) > 0.3) off[b]++; }
  }
  tris.forEach(({ p, t, n }, i) => { for (let k = 0; k < n * 3; k++) { const kind = t[k * 4 + 3]; if (kind === K.CARD || LAND.has(kind)) continue; const x = p[k * 3], y = p[k * 3 + 1], z = p[k * 3 + 2];
    for (const q of F.slice(i * 160, i * 160 + 161)) { const dx = x - q[0], dz = z - q[2]; if (Math.abs(dx * q[5] - dz * q[4]) > 0.6) continue; const o = (dx * q[4] + dz * q[5]) * side - q[3], h = wallHeight(leg, q[6]), up = y - q[1] + q[7] * side * (q[3] + o); if (o > -3 && o < h * 0.06 && up > -0.3 && up < h) { const w = `seed ${seed}: ${name[kind]} at ${q[6]}`; through.set(w, (through.get(w) ?? 0) + 1); } break; } } });
}
const poor = off.some((v) => v > 0) || through.size > 0;
console.log(`walls, slope off its top: ${bins.map((v, i) => `${i}-${i + 1} m ${off[i]}/${v}`).join(', ')}; through a wall: ${through.size ? [...through].slice(0, 12).map(([w, v]) => `${w} (${v})`).join(', ') : 'nothing'}`);

// Can you read the way? From the camera's place in any lane, to fifteen points on each panel.
let hidden = 0; const LIE = new Set([...FLAT, K.VERGE, K.PARAPET, K.UNDERSIDE, K.DECAL, K.REFLECT]);
for (const place of P) {
  const by = new Map(); let looks = 0, lost = 0, crest = 0, worst = { part: 0 };
  for (let seed = 1; seed <= SEEDS * 4; seed++) {
    const others = P.filter((q) => q !== place), specs = [0, 1].map((i) => legSpec(`n${i}`, seed * 13 + i, others[(seed + i) % 3], 'cruise', 150)), leg = new Leg(legSpec('way', seed * 41 + 3, place, 'cruise', 150), { x: 0, y: 0, z: 0, heading: 0 }, { endHalf: forkHalf(specs[0], specs[1]) });
    follow(leg, specs, () => undefined); const grid = new Map(), o = new Vector3(0, 0, 0), f = {};
    for (let a = Math.floor((leg.length - 760) / 160) * 160; a < leg.length; a += 160) {
      const c = { leg, from: a, to: Math.min(leg.length, a + 160), twin: leg.offset < 0 ? 1 : 0, rng: new Rng(leg.spec.seed).fork(`chunk${a}`), solid: new Mesher(o), glows: new Glows(o) };
      for (const job of roadJobs(c, new Mesher(o))) { const g = job(); if (g) while (!g.next().done); } const g = PLACES[place](c); if (g) while (!g.next().done);
      const b = c.solid.build(), p = b.getAttribute('position').array, u = b.getAttribute('uv').array, t = b.getAttribute('aTint').array;
      for (let i = 0; i < p.length; i += 9) {
        const kind = t[(i / 3) * 4 + 3], leaf = kind === K.CARD; if (kind === K.SIGN) continue;
        // A leaf picture turns to face you: a round thing as wide as four fifths of it.
        const e = leaf ? [p[i], p[i + 1], p[i + 2], Math.abs(u[(i / 3) * 2]) * 0.8, Math.abs(u[(i / 3) * 2 + 1]) * 0.8] : p.subarray(i, i + 9); e.kind = kind; const m = leaf ? e[3] : 0;
        const x0 = leaf ? e[0] - m : Math.min(e[0], e[3], e[6]), x1 = leaf ? e[0] + m : Math.max(e[0], e[3], e[6]), z0 = leaf ? e[2] - m : Math.min(e[2], e[5], e[8]), z1 = leaf ? e[2] + m : Math.max(e[2], e[5], e[8]);
        for (let q = Math.floor(x0 / CELL); q <= x1 / CELL; q++) for (let w = Math.floor(z0 / CELL); w <= z1 / CELL; w++) { const k = q * 65537 + w; (grid.get(k) ?? grid.set(k, []).get(k)).push(e); }
      }
    }
    const at = (s, d, h) => { leg.at(s, f); return [f.x + Math.cos(f.heading) * d, f.y - f.bank * d + h, f.z + Math.sin(f.heading) * d]; };
    /** What's in the way from a to b, or nothing. */
    const blocked = (a, b) => {
      const X = b[0] - a[0], Y = b[1] - a[1], Z = b[2] - a[2], len = Math.hypot(X, Z), n = Math.ceil(len / 2); let was = null;
      for (let i = 0; i <= n; i++) {
        const k = Math.floor((a[0] + (X * i) / n) / CELL) * 65537 + Math.floor((a[2] + (Z * i) / n) / CELL); if (k === was) continue; was = k;
        for (const e of grid.get(k) ?? []) {
          if (e.kind === K.CARD) { const r = ((e[0] - a[0]) * X + (e[2] - a[2]) * Z) / (len * len); if (r <= 0.01 || r > 0.99) continue; const side = ((e[0] - a[0]) * Z - (e[2] - a[2]) * X) / len, up = a[1] + Y * r - e[1]; if ((side / e[3]) ** 2 + (up / e[4]) ** 2 < 1) return e; continue; }
          const ux = e[3] - e[0], uy = e[4] - e[1], uz = e[5] - e[2], vx = e[6] - e[0], vy = e[7] - e[1], vz = e[8] - e[2], hx = Y * vz - Z * vy, hy = Z * vx - X * vz, hz = X * vy - Y * vx, det = ux * hx + uy * hy + uz * hz; if (Math.abs(det) < 1e-9) continue;
          const sx = a[0] - e[0], sy = a[1] - e[1], sz = a[2] - e[2], q = (sx * hx + sy * hy + sz * hz) / det; if (q < 0 || q > 1) continue;
          const jx = sy * uz - sz * uy, jy = sz * ux - sx * uz, jz = sx * uy - sy * ux, w = (X * jx + Y * jy + Z * jz) / det; if (w < 0 || q + w > 1) continue; const r = (vx * jx + vy * jy + vz * jz) / det; if (r > 0.001 && r * len < len - 1.6) return e;
        }
      }
      return null;
    };
    for (const g of panels(leg)) for (let back = g.reach; back >= 25; back -= 5) for (const lane of [-0.5, 0, 0.5]) for (const side of [-1, 1]) {
      const eye = at(g.s - back, lane * leg.at(g.s - back).half, 2.2); let n = 0, over = 0; looks++;
      for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) { const e = blocked(eye, at(g.s - 0.4, side * g.d + (i / 4 - 0.5) * g.w * 0.96, g.low + ((j + 0.15) / 2.3) * (g.w * 2) / 3)); if (!e) continue; if (LIE.has(e.kind)) { over++; continue; } n++; const k = `${g.tag || 'exit'} ${name[e.kind]}`, v = by.get(k) ?? { n: 0, back: 0 }; v.n++; v.back = Math.max(v.back, back); by.set(k, v); }
      if (n > 1) lost++; if (over) crest++; if (n / 15 > worst.part) worst = { part: n / 15, seed, sign: g.tag || 'exit', back };
    }
  }
  if (lost > looks * 0.01) hidden++; console.log(`signs, ${place}: something in front of a panel in ${lost} of ${looks} looks (the road itself in ${crest})${lost ? `; worst seed ${worst.seed}, ${worst.sign}, ${worst.back} m off, ${Math.round(worst.part * 100)}% hidden; ${[...by].sort((a, b) => b[1].n - a[1].n).map(([k, v]) => `${k} ${v.n} (to ${v.back} m)`).join(', ')}` : ''}`);
}
process.exitCode = bad || poor || hidden ? 1 : 0;
