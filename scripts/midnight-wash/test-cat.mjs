// Does the cat ever come through the back of a car? For every car you can own: poses it behind the back window for two minutes, through all it does (looks about, nods, leans, sweeps its tail,
// moves over for a parcel and back), and measures how far every corner of it stays from the glass, the roof and the sides. The parcel beside it is measured too.
//   node scripts/midnight-wash/test-cat.mjs [car…]      about half a minute. Fails if anything is nearer than NEAR mm, or already outside.
import { URL_BASE, withPage } from './browser.mjs';
const NEAR = 3, only = process.argv.slice(2);
const rows = await withPage({}, async (page) => {
  await page.route('**/cat.html', (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html><title>Cat</title>' })); await page.goto(`${URL_BASE}cat.html`);
  return page.evaluate(async (only) => {
    const B = '/src/prototypes/midnight-wash/', [THREE, L, C, { STYLES }, { PLAYER_CARS }] = await Promise.all([import('/@id/three'), import(`${B}cars/load.ts`), import(`${B}cars/cat.ts`), import(`${B}cars/looks.ts`), import(`${B}run/cars.ts`).then((m) => ({ PLAYER_CARS: Object.values(m).find((v) => Array.isArray(v) && v[0]?.id === 'hachi') ?? [] }))]);
    await L.load(); await Promise.all(Object.values(STYLES).map((s) => L.need(s.body))); const out = [], STEP = 0.01, BACK = 0, UP = 1, IN = 2;
    const ids = [...new Set((PLAYER_CARS.length ? PLAYER_CARS.map((c) => c.id) : Object.keys(STYLES)).map((id) => STYLES[id]?.body))].filter((b) => b && L.info(b)?.cat && (!only.length || only.includes(b)));
    for (const id of ids) {
      const i = L.info(id), spot = i.cat[1], g = [L.geometry(id, ['body']), L.geometry(id, ['glass'])];
      /** How far you can go from the cat's middle, along one axis, at each place across it. */
      const map = (u, v, w, from, sign, flat) => {
        const M = new Map(); for (const q of g) {
          const P = q.attributes.position.array, I = q.index.array; for (let k = 0; k < I.length; k += 3) {
            const a = I[k] * 3, b = I[k + 1] * 3, c = I[k + 2] * 3, ax = P[a + u], ay = P[a + v], bx = P[b + u] - ax, by = P[b + v] - ay, cx = P[c + u] - ax, cy = P[c + v] - ay, d = bx * cy - cx * by, e = Math.hypot(...[0, 1, 2].map((n) => { const m = (n + 1) % 3, o = (n + 2) % 3; return (P[b + m] - P[a + m]) * (P[c + o] - P[a + o]) - (P[b + o] - P[a + o]) * (P[c + m] - P[a + m]); }));
            if (Math.abs(d) < e * flat || Math.max(P[a + w] * sign, P[b + w] * sign, P[c + w] * sign) < from * sign) continue; // edge-on, or behind you
            for (let x = Math.ceil(Math.min(ax, ax + bx, ax + cx) / STEP); x * STEP <= Math.max(ax, ax + bx, ax + cx); x++) for (let y = Math.ceil(Math.min(ay, ay + by, ay + cy) / STEP); y * STEP <= Math.max(ay, ay + by, ay + cy); y++) {
              const px = x * STEP - ax, py = y * STEP - ay, s = (px * cy - cx * py) / d, t = (bx * py - px * by) / d; if (s < -1e-6 || t < -1e-6 || s + t > 1 + 1e-6) continue;
              const z = P[a + w] * (1 - s - t) + P[b + w] * s + P[c + w] * t, key = x * 4096 + y, old = M.get(key); if (z * sign > from * sign && !(v !== 2 && w !== 1 && (v === 1 ? y * STEP : 9) < floor) && (old === undefined || z * sign < old * sign)) M.set(key, z);
            }
          }
        } return M;
      }, floor = i.cat[1][1] + 0.02;     // what it lies on doesn't count
      const mid = [spot[0], spot[1] + 0.1 * spot[3], spot[2]], back = map(0, 1, 2, mid[2], 1, 0.12), roof = map(0, 2, 1, mid[1], 1, 0.2), side = map(2, 1, 0, 0, 1, 0.2);
      const near = [9, 9, 9], where = ['', '', '']; let what = '', bad = 0, seen = 0;
      const check = (x, y, z) => {
        seen++; for (const [n, M, a, b, v] of [[BACK, back, x, y, z], [UP, roof, x, z, y], [IN, side, z, y, Math.abs(x)]]) { const w = M.get(Math.round(a / STEP) * 4096 + Math.round(b / STEP)); if (w === undefined) continue; if (w - v < 0) bad++; if (w - v < near[n]) { near[n] = w - v; where[n] = what; } }
      };
      // the cat, two minutes of it
      const bones = Array.from({ length: C.CAT_BONES }, () => new THREE.Matrix4()), cat = new C.Cat(bones, 0, i.cat), G = L.assemble(C.catPieces(0), {}), P = G.attributes.position, A = G.attributes.aBone, v = new THREE.Vector3(), a = new THREE.Vector3(), part = ['sitting', 'body', 'head', 'lids', 'tail', 'tip'];
      const uniq = [...new Map(Array.from({ length: P.count }, (_, k) => [`${P.getX(k).toFixed(3)} ${P.getY(k).toFixed(3)} ${P.getZ(k).toFixed(3)} ${A.getX(k)}`, k])).values()].filter((k) => A.getX(k) !== 0 && A.getX(k) !== 3);
      for (let f = 0; f < 120 * 12; f++) {
        const t = f / 12, over = t % 9 > 5, hard = Math.sin(t * 0.9); cat.pose('shelf', 1 / 12, 12 * Math.sin(t * 1.7), hard * 14, over); if (f < 3) continue;
        if (f % 3 && !(t % 9 > 4.9 && t % 9 < 5.8) && !(t % 9 < 0.8)) continue; // every picture of the jump, one in three of the rest
        for (const k of uniq) { const w = A.getZ(k) / 255; v.fromBufferAttribute(P, k); a.copy(v).applyMatrix4(bones[A.getX(k)]); if (w > 0) a.lerp(v.applyMatrix4(bones[A.getY(k)]), w); what = `${part[A.getX(k)]}, ${t.toFixed(1)} s${over ? ', moved over' : ''}`; check(a.x, a.y, a.z); }
      }
      const cat_ = near.map((n) => n), at = [...where], out1 = bad; near.fill(9); bad = 0;
      // the parcel, sitting still (world/parcel.ts has the same numbers)
      const k = 0.38 * Math.min(1, spot[3] * 1.1), W = 0.94 * k / 2, H = 0.68 * k, D = 0.74 * k / 2, yaw = -0.08; what = 'parcel';
      for (let n = 0; n <= 10; n++) for (let m = 0; m <= 10; m++) for (const e of [-1, 1]) for (const [x, y, z] of [[(n / 5 - 1) * W, (m / 10) * H, e * D], [e * W, (m / 10) * H, (n / 5 - 1) * D], [(n / 5 - 1) * W, e > 0 ? H : 0, (m / 5 - 1) * D]]) check(spot[0] - 0.04 + x * Math.cos(yaw) + z * Math.sin(yaw), spot[1] + y, spot[2] - x * Math.sin(yaw) + z * Math.cos(yaw));
      out.push({ car: id, glass: cat_[0], roof: cat_[1], side: cat_[2], out: out1, where: at[cat_.indexOf(Math.min(...cat_))], parcel: Math.min(...near), 'parcel out': bad, looked: seen }); for (const q of g) q.dispose();
    }
    return out;
  }, only);
});
const mm = (v) => Math.round(v * 1000); console.table(rows.map((r) => ({ car: r.car, 'glass mm': mm(r.glass), 'roof mm': mm(r.roof), 'side mm': mm(r.side), 'corners out': r.out, nearest: r.where, 'parcel mm': mm(r.parcel), 'parcel out': r['parcel out'] })));
const broken = rows.filter((r) => r.out || r['parcel out'] || mm(Math.min(r.glass, r.roof, r.side, r.parcel)) < NEAR); if (!rows.length || broken.length) { console.error(`BROKEN: ${broken.map((r) => r.car).join(', ') || 'no cars'}`); process.exit(1); }
console.log('The cat stays in the car.');
