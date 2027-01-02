// Whole nights of road, as they're really laid, looked over for things only a few players ever drive into:
//   apart    the two branches of a fork never come near each other again while either can be seen (the other one's road, cars and walls would cross yours)
//   water    no road goes under the sea of the one before it, beside it or after it: those are flat sheets out to the horizon
//   lanes    nothing solid stands between 0.5 and 3.9 m over the lanes, anywhere along a leg or the other way out of the fork before it (but for the nose of land where it splits, which you're steered round)
//   cliffs   the land beside the road never ends or steps in a wall of its own: 18 m up within 9 m along
//   joins    where one leg hands over to the next nothing steps: the line, its height, heading, slope, bank, width, edges and painted lines, the colour of
//            the tarmac and the pattern in it; and, as built, tarmac right across with no hole in it and no lip
//   buried   no hillside comes over a road: its own further round, or the next one (if both can be there at once: the world is built 1,280 m ahead)
// node scripts/midnight-wash/test-roads.mjs [apart|joins|lanes|all] [nights=60] [first seed=1]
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

const dir = mkdtempSync(join(tmpdir(), 'mw-roads-')), entry = join(dir, 'entry.ts'), from = (names, f) => `export { ${names} } from ${JSON.stringify(join(src, f))};`;
writeFileSync(entry, [from('Leg, follow, forkHalf, wet', 'core/leg'), from('Night', 'run/night'), from('seaLevel, planning', 'world/places/coast-shore'), from('SEA', 'world/places/inner-kit'), from('Rng', 'core/rng'), from('Mesher, Glows, K', 'paint/mesher'), from('PLACES', 'world/places/index'), from('roadJobs', 'world/road'), from('strips', 'world/road/lines'), from('legSpec', 'run/run')].join('\n') + `\nexport { Vector3 } from 'three';`);
const asUrl = { name: 'url', resolveId: (id) => (id.endsWith('?url') ? { id: `\0${id}` } : null), load: (id) => (id.endsWith('?url') ? 'export default ""' : null) };
const bundle = await rolldown({ input: entry, plugins: [asUrl], logLevel: 'silent', moduleTypes: { '.css': 'text', '.bin': 'empty', '.woff2': 'empty' }, resolve: { modules: [fileURLToPath(new URL('../../node_modules', import.meta.url)), 'node_modules'] } });
const file = join(dir, 'roads.mjs'); await bundle.write({ file, format: 'esm', codeSplitting: false });
const { Leg, follow, forkHalf, wet, Night, seaLevel, planning, SEA, Rng, Mesher, Glows, K, PLACES, roadJobs, strips, legSpec, Vector3 } = await import(pathToFileURL(file).href);


const WHAT = process.argv[2] ?? 'all', NIGHTS = +(process.argv[3] ?? 60), FIRST = +(process.argv[4] ?? 1), name = Object.fromEntries(Object.entries(K).map(([n, k]) => [k, n])), faults = new Map();
const fault = (what, where, by) => { const e = faults.get(what) ?? { legs: new Set(), worst: -1e9, where: '' }; e.legs.add(where.split(' at ')[0]); if (by > e.worst) { e.worst = by; e.where = where; } faults.set(what, e); };
/** Every leg of a night along one way through it, each with what leads off it. */
function* legs(seed) {
  const night = new Night(seed), half = (q) => { const n = night.after(q.id); return n.length > 1 ? forkHalf(n[0], n[1]) : undefined; }, sea = (q) => night.after(q.id).some(wet);
  let leg = new Leg(night.first, { x: 0, y: 0, z: 0, heading: 0 }, { endHalf: half(night.first), shore: [false, sea(night.first)] });
  for (let i = 0; ; i++) { const next = night.after(leg.spec.id); if (next.length) follow(leg, next, half, sea); yield leg; if (!next.length) return; leg = leg.next[(seed + i) % leg.next.length]; }
}
const label = (seed, l, s) => `night ${seed}, ${l.spec.place} ${l.spec.id} at ${Math.round(s)}`;

// ── Apart, and dry.
const inside = (x, z, P) => { let pos = false, neg = false; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], c = (b[0] - a[0]) * (z - a[1]) - (b[1] - a[1]) * (x - a[0]); if (c > 0) pos = true; if (c < 0) neg = true; } return !(pos && neg); };
/** The water of a leg, in strips across it: [corners, height, where]. The same sums as water() in bayshore.ts and the sea in coast.ts, at its widest. */
function sheets(l) {
  const out = []; if (!wet(l.spec)) return out; const bay = l.spec.place === 'bayshore', step = 80;
  for (let s = 0; s < l.length; s += step) { const e = Math.min(l.length, s + step), a = l.at(s), b = l.at(e), k = Math.max(a.curv, b.curv, -Math.min(a.curv, b.curv)), turn = Math.sign(a.curv + b.curv);
    for (const side of bay ? [-1, 1] : [l.sea]) { const far = bay ? 1500 : 1100, w = side === turn && k > 5e-4 ? Math.min(far, 0.96 / k) : far, P = (f, d) => [f.x + Math.cos(f.heading) * d * side, f.z + Math.sin(f.heading) * d * side], near = bay ? 0 : a.half + 2.4; out.push([[P(a, near), P(a, w), P(b, w), P(b, near)], bay ? l.at(0).y + SEA : Math.max(seaLevel(l, s), seaLevel(l, e)), s]); } }
  return out;
}
let count = 0, km = 0; const plans = (l) => { if (l.spec.place === 'coast') for (const g = planning(l); !g.next().done;); };
if (WHAT === 'all' || WHAT === 'apart') for (let seed = FIRST; seed < FIRST + NIGHTS; seed++) for (const l of legs(seed)) {
  count++; km += l.length / 1000;
  if (l.twin && l.offset) for (let s = 330; s <= Math.min(l.length, 2400); s += 10) { const p = l.at(s); for (let t = 330; t <= Math.min(l.twin.length, 960); t += 10) { const q = l.twin.at(t), d = Math.hypot(p.x - q.x, p.z - q.z) - p.half - q.half; if (d < 14) fault('branches meet', label(seed, l, s), 14 - d); } }
  for (const w of [l, l.twin]) if (w) { plans(w); const S = sheets(w), others = w === l ? [...l.next, l.twin, l.from] : [l]; for (const o of others) if (o) { const a = o === l.from ? Math.max(0, o.length - 1300) : 0, b = o === l.from ? o.length : Math.min(o.length, 1300); for (let s = a; s < b; s += 15) { const r = o.at(s); for (const [P, y] of S) if (r.y < y + 0.4 && inside(r.x, r.z, P)) fault('road under water', label(seed, o, s), y - r.y); } } }
}

// ── Joins: every leg of those nights against what follows it, and every pair of places, straight on and as either side of a fork.
/** The tarmac of one stretch as it's drawn: [s and d as the lamps know them, place, colour] per corner, and its triangles in the world. */
function tarmac(l, from) {
  const o = new Vector3(0, 0, 0), m = new Mesher(o), c = { leg: l, from, to: Math.min(l.length, from + 160), twin: l.offset ? (l.offset < 0 ? 1 : -1) : 0, rng: new Rng(l.spec.seed).fork(`chunk${from}`), solid: m, glows: new Glows(o) };
  for (const job of roadJobs(c, m)) { const g = job(); if (g) while (!g.next().done); }
  const b = m.build(), p = b.getAttribute('position').array, t = b.getAttribute('aTint').array, r = b.getAttribute('aRoad').array, out = [];
  for (let k = 0; k < p.length; k += 9) if (t[(k / 3) * 4 + 3] === K.ASPHALT) out.push({ p: p.subarray(k, k + 9), r: r.subarray(k, k + 9), t: t.subarray((k / 3) * 4, (k / 3) * 4 + 12) });
  return out;
}
/** Height and colour of the tarmac over a point, or null where there's a hole. */
function over(tris, x, z) {
  let best = null;
  for (const { p: q, t } of tris) { const d = (q[5] - q[8]) * (q[0] - q[6]) + (q[6] - q[3]) * (q[2] - q[8]); if (Math.abs(d) < 1e-9) continue; const a = ((q[5] - q[8]) * (x - q[6]) + (q[6] - q[3]) * (z - q[8])) / d, b = ((q[8] - q[2]) * (x - q[6]) + (q[0] - q[6]) * (z - q[8])) / d, c = 1 - a - b; if (a < -1e-4 || b < -1e-4 || c < -1e-4) continue;
    const y = a * q[1] + b * q[4] + c * q[7]; if (!best || y > best.y) best = { y, tint: [0, 1, 2].map((i) => a * t[i] + b * t[4 + i] + c * t[8 + i]) }; }
  return best;
}
let joins = 0; const most = {}, far = (what, v, limit, where) => { most[what] = Math.max(most[what] ?? 0, v); if (v > limit) fault(`join, ${what}`, where, v); };
function seam(up, n, where, built) {
  joins++; const a = { ...up.at(up.length) }, b = { ...n.at(0) }, P = (f, d) => [f.x + Math.cos(f.heading) * d, f.y - f.bank * d, f.z + Math.sin(f.heading) * d];
  // The same point of the road, asked of both: the left edge, the middle and the right one.
  for (const d of [-b.half, 0, b.half]) { const p = P(a, d + n.offset), q = P(b, d); far('sideways (m)', Math.hypot(p[0] - q[0], p[2] - q[2]), 0.02, where); far('height (m)', Math.abs(p[1] - q[1]), 0.02, where); }
  const turn = (v) => Math.abs(Math.atan2(Math.sin(v), Math.cos(v))); far('heading (rad)', turn(a.heading - b.heading), 0.001, where); far('bank (rad)', Math.abs(a.bank - b.bank), 0.002, where); far('bend (1/m)', Math.abs(a.curv - b.curv), 1e-4, where);
  const grade = (l, s, t) => (l.at(t).y - l.at(s).y) / (t - s); far('slope', Math.abs(grade(up, up.length - 4, up.length) - grade(n, 0, 4)), 0.01, where); far('slope, as the car feels it', Math.abs(a.slope - b.slope), 0.004, where);
  // The outer edge, and every line painted across it. A lane that begins or ends does so with a dash of its own, not at the join's own line: that one may differ by one line.
  const edge = Math.sign(n.offset); for (const side of edge ? [edge] : [-1, 1]) far('width (m)', Math.abs(a.half - (n.offset * side + b.half)), 0.02, where);
  const A = strips(up, up.length, a.half, up.length - 1, false).filter((l) => l.t && l.t !== 6).map((l) => l.d - n.offset).filter((d) => !edge || Math.abs(d) < b.half), B = strips(n, 0, b.half, 1, false).filter((l) => l.t && l.t !== 6).map((l) => l.d);
  for (const d of B) far('painted lines (m)', Math.min(...A.map((q) => Math.abs(q - d))), 0.05, where);
  // The pattern in the tarmac runs on: both sides count it from the same place (uRoute in paint/materials.ts, set by world.ts).
  far('pattern (m)', Math.abs(up.start + up.length - n.start) + Math.abs((up.shift ?? 0) + n.offset - (n.shift ?? 0)), 0.02, where);
  if (!built) return;
  const near = tarmac(up, Math.floor((up.length - 1) / 160) * 160), next = n.twin ? [...tarmac(n, 0), ...tarmac(n.twin, 0)] : tarmac(n, 0), w = a.half - 0.06;
  for (let d = -w; d <= w; d += w / 9) { const f = P(a, d), sin = Math.sin(a.heading), cos = Math.cos(a.heading), p = over(near, f[0] - sin * 0.03, f[2] + cos * 0.03), q = over(next, f[0] + sin * 0.03, f[2] - cos * 0.03);
    if (!p || !q) { far('hole in the tarmac', 1, 0, where); continue; } far('lip (m)', Math.abs(p.y - q.y), 0.025, where); far('colour of the tarmac (of 255)', Math.max(...[0, 1, 2].map((i) => Math.abs(p.tint[i] - q.tint[i]))), 1.5, where); }
}
if (WHAT === 'all' || WHAT === 'joins') {
  for (let seed = FIRST; seed < FIRST + NIGHTS; seed++) for (const l of legs(seed)) for (const n of l.next) seam(l, n, label(seed, n, 0) + ` after ${l.spec.place}`, false);
  const P = ['bayshore', 'inner', 'touge', 'coast'], half = (a, b) => (b ? forkHalf(a, b) : undefined);
  for (const from of P) for (const a of P) for (const b of [null, ...P]) for (let seed = 1; seed <= 4; seed++) {
    if (a === b) continue; const to = [a, b].filter(Boolean).map((p, i) => legSpec(`j${i}`, seed * 31 + i * 7 + 2, p, 'cruise', 150)), up = new Leg(legSpec('join', seed * 13 + 1, from, 'cruise', 100, { length: 1200 }), { x: 40, y: 3, z: -60, heading: seed }, { endHalf: half(...to), start: 3000 });
    follow(up, to, () => undefined, () => seed % 2 === 0); for (const n of up.next) seam(up, n, `${from} to ${to.map((t) => t.place).join(' | ')} ${seed} at ${n.spec.place}`, seed < 3);
  }
  console.log(`${joins} joins; the most anything steps: ${Object.entries(most).map(([k, v]) => `${k} ${+v.toFixed(4)}`).join(', ')}`);
}

// ── Nothing in the lanes, and no cliffs: every stretch of a few legs, built as it's drawn.
const SOFT = new Set([K.BRINE, K.SEA, K.WIRE, K.DECAL, K.MARKING, K.ASPHALT, K.STEAM, K.CARD]), LAND = new Set([K.SOIL, K.FIELD]); let built = 0;
if (WHAT === 'all' || WHAT === 'lanes') for (let seed = FIRST; seed < FIRST + Math.ceil(NIGHTS / 10); seed++) for (const l of legs(seed)) {
  built++; const o = new Vector3(0, 0, 0), grid = new Map(), C = 24, tall = new Map(), near = (r, s, whose) => { const k = Math.floor(r.x / C) * 65537 + Math.floor(r.z / C); (grid.get(k) ?? grid.set(k, []).get(k)).push([r.x, r.y, r.z, r.half, Math.cos(r.heading), Math.sin(r.heading), s, whose]); };
  for (let s = 2; s < l.length; s += 3) if (!l.inTunnel(s)) near({ ...l.at(s) }, s, l.at(s).slope);
  // Nor in the other way out of the fork behind it, once the two are apart: this one's still standing while you drive that.
  if (l.twin) for (let s = 60; s < Math.min(700, l.twin.length); s += 3) { const r = { ...l.twin.at(s) }, q = l.at(s); if (!l.twin.inTunnel(s) && Math.hypot(r.x - q.x, r.z - q.z) > r.half + q.half + 16) near(r, -s, l.twin.at(s).slope); }
  const cells = new Map(); for (const [who, a, b] of [[l, 2, l.length], ...l.next.map((n) => [n, 0, 700])]) for (let s = a; s < b; s += 12) if (!who.inTunnel(s)) { const r = who.at(s), k = Math.floor(r.x / C) * 65537 + Math.floor(r.z / C); (cells.get(k) ?? cells.set(k, []).get(k)).push([r.x, r.y, r.z, who, s]); }
  for (let from = 0; from < l.length; from += 160) {
    const c = { leg: l, from, to: Math.min(l.length, from + 160), twin: l.offset ? (l.offset < 0 ? 1 : -1) : 0, rng: new Rng(l.spec.seed).fork(`chunk${from}`), solid: new Mesher(o), glows: new Glows(o) };
    for (const job of roadJobs(c, new Mesher(o))) { const g = job(); if (g) while (!g.next().done); } const g = PLACES[l.spec.place](c); if (g) while (!g.next().done);
    const b = c.solid.build(), p = b.getAttribute('position').array, t = b.getAttribute('aTint').array, road = b.getAttribute('aRoad').array;
    for (let k = 0; k < p.length; k += 9) if (LAND.has(t[(k / 3) * 4 + 3])) {
      const q = p.subarray(k, k + 9), top = Math.max(q[1], q[4], q[7]), d = (q[5] - q[8]) * (q[0] - q[6]) + (q[6] - q[3]) * (q[2] - q[8]); if (Math.abs(d) < 1e-6) continue;
      for (let X = Math.floor(Math.min(q[0], q[3], q[6]) / C); X <= Math.max(q[0], q[3], q[6]) / C; X++) for (let Z = Math.floor(Math.min(q[2], q[5], q[8]) / C); Z <= Math.max(q[2], q[5], q[8]) / C; Z++) for (const r of cells.get(X * 65537 + Z) ?? []) {
        if (top < r[1] + 0.1) continue; const a = ((q[5] - q[8]) * (r[0] - q[6]) + (q[6] - q[3]) * (r[2] - q[8])) / d, b = ((q[8] - q[2]) * (r[0] - q[6]) + (q[0] - q[6]) * (r[2] - q[8])) / d; if (a < 0 || b < 0 || a + b > 1) continue;
        const up = a * q[1] + b * q[4] + (1 - a - b) * q[7] - r[1]; if (up > 0.1 && Math.abs((r[3] === l ? 0 : l.length) + r[4] - from) < 1500) fault(r[3] === l ? 'hillside over its own road' : 'hillside over the next road', label(seed, r[3], r[4]), up);
      }
    }
    for (let k = 0; k < p.length / 3; k++) {
      const kind = t[k * 4 + 3], x = p[k * 3], y = p[k * 3 + 1], z = p[k * 3 + 2]; if (SOFT.has(kind)) continue;
      if (LAND.has(kind)) { const s = road[k * 3], d = road[k * 3 + 1]; if (Math.abs(d) > 30) { const key = Math.round(s / 5.4) * 4096 + Math.round(d / 4) + 2048; tall.set(key, [x, y, z, s, d]); } continue; }
      const e = k % 3 === 2 ? -2 : 1, ex = p[(k + e) * 3] - x, ey = p[(k + e) * 3 + 1] - y, ez = p[(k + e) * 3 + 2] - z, n = Math.max(1, Math.min(40, Math.ceil(Math.hypot(ex, ez) / 2), Math.ceil(Math.abs(ey) / 2)));
      for (let i = 0; i < n; i++) { const X = x + (ex * i) / n, Y = y + (ey * i) / n, Z = z + (ez * i) / n;
        for (let a = -1; a <= 1; a++) for (let w = -1; w <= 1; w++) for (const q of grid.get((Math.floor(X / C) + a) * 65537 + Math.floor(Z / C) + w) ?? []) { const dx = X - q[0], dz = Z - q[2]; const on = dx * q[5] - dz * q[4]; if (Math.abs(on) > 1.6) continue; const lat = Math.abs(dx * q[4] + dz * q[5]), up = Y - q[1] - on * q[7]; if (lat > q[3] - 0.45 || (q[6] > l.length - 110 && lat < 3.2)) continue; if (up > 0.5 && up < 3.9) fault(`${name[kind]} in the lanes${q[6] < 0 ? ' of the other way out' : ''}`, label(seed, l, Math.abs(q[6])), q[3] - lat); } }
    }
  }
  // Land: from one cross-section to the next, the same way out.
  for (const [key, a] of tall) { const b = tall.get(key + 4096); if (!b) continue; const run = Math.hypot(a[0] - b[0], a[2] - b[2]), up = Math.abs(a[1] - b[1]); if (up > 18 && run < 9) fault('cliff in the land', label(seed, l, a[3]) + `, ${Math.round(a[4])} out`, up); }
}
console.log(`${count} legs, ${Math.round(km)} km laid; ${built} built`);
for (const [k, e] of faults) console.log(`  ${k}: ${e.legs.size} legs, worst ${e.worst.toFixed(1)} m: ${e.where}`);
console.log(faults.size ? 'FAULTS' : 'nothing in the way'); process.exitCode = faults.size ? 1 : 0;
