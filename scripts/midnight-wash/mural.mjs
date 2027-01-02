// Paints the mural on the shrine garage's roller door: two koi going round the moon. Writes assets/mural.webp.
//   node scripts/midnight-wash/mural.mjs [--draft] [--png file.png]
// Needs only Playwright's Chromium (no dev server, no fonts, no pictures): every mark is made by the code below.
// The same seed always gives the same picture. --draft paints at half the detail, --png keeps a lossless copy as well.
import { writeFileSync, mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');

const OUT = fileURLToPath(new URL('../../src/prototypes/midnight-wash/assets/mural.webp', import.meta.url));
const args = process.argv.slice(2), draft = args.includes('--draft'), png = args.includes('--png') ? args[args.indexOf('--png') + 1] : null;
const LIMIT = 335 * 1024;

/* Runs in the page. All places and sizes are in picture units (1560 × 1020); K is how many real pixels each one gets while painting. */
async function paint({ K, LIMIT, wantPng }) {
  const W = 1560, H = 1020, w = W * K, h = H * K, N = w * h, TAU = Math.PI * 2;
  const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * t;
  const sm = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
  const hex = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16) / 255);
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const rng = (s) => { const f = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; f.r = (a, b) => a + (b - a) * f(); return f; };

  /* ---- Noise: one big seamless tile of fbm, read at whatever scale and offset is wanted. ---- */
  const TS = 1024, tile = new Float32Array(TS * TS);
  {
    const r = rng(20), gx = new Float32Array(4096), gy = new Float32Array(4096); for (let i = 0; i < 4096; i++) { const a = r() * TAU; gx[i] = Math.cos(a); gy[i] = Math.sin(a); }
    const perm = new Uint16Array(8192); for (let i = 0; i < 4096; i++) perm[i] = i; for (let i = 4095; i > 0; i--) { const j = Math.floor(r() * (i + 1)), t = perm[i]; perm[i] = perm[j]; perm[j] = t; } for (let i = 0; i < 4096; i++) perm[i + 4096] = perm[i];
    for (let o = 0, n = 16, amp = 1; o < 4; o++, n *= 2, amp *= 0.5) for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) {
      const fx = (x / TS) * n, fy = (y / TS) * n, i = Math.floor(fx), j = Math.floor(fy), a = fx - i, b = fy - j, u = a * a * a * (a * (a * 6 - 15) + 10), v = b * b * b * (b * (b * 6 - 15) + 10);
      const g = (p, q) => { const k = perm[perm[(p % n) + o * 311] + (q % n)]; return gx[k] * (a - (p - i)) + gy[k] * (b - (q - j)); };
      tile[y * TS + x] += amp * 1.15 * lerp(lerp(g(i, j), g(i + 1, j), u), lerp(g(i, j + 1), g(i + 1, j + 1), u), v);
    }
  }
  /** Smooth noise, about −1…1. `size` is how big its blobs are, in picture units. */
  const noise = (x, y, size) => { const q = 64 / size, rx = (x * 0.829 - y * 0.559) * q + 40960.5; y = (x * 0.559 + y * 0.829) * q + 40960.5; x = rx; const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, i0 = i & 1023, i1 = (i + 1) & 1023, j0 = (j & 1023) << 10, j1 = ((j + 1) & 1023) << 10; return (tile[j0 + i0] * (1 - a) + tile[j0 + i1] * a) * (1 - b) + (tile[j1 + i0] * (1 - a) + tile[j1 + i1] * a) * b; };

  /* ---- The picture, and the two ways paint goes on it: over, or as a glaze that only darkens. ---- */
  const IMG = new Float32Array(N * 3), full = [0, 0, W, H];
  const box = (b) => [clamp(Math.floor(b[0] * K), 0, w), clamp(Math.floor(b[1] * K), 0, h), clamp(Math.ceil(b[2] * K), 0, w), clamp(Math.ceil(b[3] * K), 0, h)];
  const over = (i, c, a) => { i *= 3; IMG[i] += (c[0] - IMG[i]) * a; IMG[i + 1] += (c[1] - IMG[i + 1]) * a; IMG[i + 2] += (c[2] - IMG[i + 2]) * a; };
  const glaze = (i, c, a) => { i *= 3; IMG[i] *= 1 + (c[0] - 1) * a; IMG[i + 1] *= 1 + (c[1] - 1) * a; IMG[i + 2] *= 1 + (c[2] - 1) * a; };
  /** The paper: tooth that catches dry paint, and the clumps heavy pigment settles into. */
  const tooth = new Float32Array(N), clump = new Float32Array(N);
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) { const px = x / K, py = y / K; tooth[i] = clamp(0.5 + noise(px, py, 7) * 0.55 + noise(py + 300, px, 3.4) * 0.35); clump[i] = clamp(0.5 + noise(px + 91, py + 17, 17) * 0.5 + noise(px, py + 500, 5) * 0.35); }

  const sheet = () => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true }); x.scale(K, K); x.lineJoin = x.lineCap = 'round'; return x; };
  const scratch = sheet();
  /** Draws with canvas calls and gives back how covered each pixel is, 0…1. */
  const mask = (b, draw) => {
    const [x0, y0, x1, y1] = box(b), m = new Float32Array(N); if (x1 <= x0 || y1 <= y0) return m;
    scratch.save(); scratch.clearRect(0, 0, W, H); scratch.fillStyle = scratch.strokeStyle = '#fff'; draw(scratch); scratch.restore();
    const D = scratch.getImageData(x0, y0, x1 - x0, y1 - y0).data;
    for (let y = y0, o = 3; y < y1; y++) for (let x = x0, i = y * w + x0; x < x1; x++, i++, o += 4) m[i] = D[o] / 255;
    return m;
  };
  const blur = (m, rad, b = full) => {
    const [x0, y0, x1, y1] = box(b), r = Math.max(1, Math.round((rad * K) / 1.7)), t = new Float32Array(N), o = new Float32Array(N), q = 1 / (2 * r + 1); for (let y = y0; y < y1; y++) o.set(m.subarray(y * w + x0, y * w + x1), y * w + x0);
    for (let pass = 0; pass < 2; pass++) {
      for (let y = y0; y < y1; y++) { const a = y * w + x0, e = y * w + x1 - 1; let s = 0; for (let k = -r; k <= r; k++) s += o[clamp(a + k, a, e)]; for (let i = a; i <= e; i++) { t[i] = s * q; s += o[Math.min(e, i + r + 1)] - o[Math.max(a, i - r)]; } }
      for (let x = x0; x < x1; x++) { const a = y0 * w + x, e = (y1 - 1) * w + x; let s = 0; for (let k = -r; k <= r; k++) s += t[clamp(a + k * w, a, e)]; for (let i = a; i <= e; i += w) { o[i] = s * q; s += t[Math.min(e, i + (r + 1) * w)] - t[Math.max(a, i - r * w)]; } }
    }
    return o;
  };
  /** Makes a mask's edge wander the way a wet edge does. */
  const ragged = (m, amp, size, seed = 0, b = full) => { const o = new Float32Array(N), [x0, y0, x1, y1] = box(b); for (let y = y0; y < y1; y++) for (let x = x0, i = y * w + x0; x < x1; x++, i++) { const px = x / K, py = y / K, X = Math.round(x + (noise(px + seed, py, size) + noise(px, py + seed, size * 0.3) * 0.35) * amp * K), Y = Math.round(y + (noise(px, py + 700 + seed, size) + noise(px + 400, py + seed, size * 0.3) * 0.35) * amp * K); if (X >= 0 && Y >= 0 && X < w && Y < h) o[i] = m[Y * w + X]; else o[i] = m[clamp(Y, 0, h - 1) * w + clamp(X, 0, w - 1)]; } return o; };
  const each = (b, f) => { const [x0, y0, x1, y1] = box(b); for (let y = y0; y < y1; y++) for (let x = x0, i = y * w + x0; x < x1; x++, i++) f(i, x / K, y / K); };

  /* ---- Curves and the brush. ---- */
  const spline = (P, n) => {
    const out = [], g = (i) => (i < 0 ? [2 * P[0][0] - P[1][0], 2 * P[0][1] - P[1][1]] : i >= P.length ? [2 * P.at(-1)[0] - P.at(-2)[0], 2 * P.at(-1)[1] - P.at(-2)[1]] : P[i]);
    for (let i = 0; i < P.length - 1; i++) { const p = [g(i - 1), g(i), g(i + 1), g(i + 2)], d = (a, b) => Math.sqrt(Math.hypot(a[0] - b[0], a[1] - b[1])) || 1e-3, t0 = 0, t1 = d(p[0], p[1]), t2 = t1 + d(p[1], p[2]), t3 = t2 + d(p[2], p[3]);
      for (let k = 0; k < 60; k++) { const t = t1 + ((t2 - t1) * k) / 60, q = (a, b, ta, tb) => [0, 1].map((j) => (a[j] * (tb - t) + b[j] * (t - ta)) / (tb - ta)); const A1 = q(p[0], p[1], t0, t1), A2 = q(p[1], p[2], t1, t2), A3 = q(p[2], p[3], t2, t3); out.push(q(q(A1, A2, t0, t2), q(A2, A3, t1, t3), t1, t2)); } }
    out.push(P.at(-1)); return even(out, n);
  };
  const even = (P, n) => { const L = [0]; for (let i = 1; i < P.length; i++) L.push(L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); const all = L.at(-1), out = []; for (let k = 0, i = 0; k <= n; k++) { const s = (all * k) / n; while (i < P.length - 2 && L[i + 1] < s) i++; const t = clamp((s - L[i]) / (L[i + 1] - L[i] || 1)); out.push([lerp(P[i][0], P[i + 1][0], t), lerp(P[i][1], P[i + 1][1], t)]); } out.len = all; return out; };
  const curve = (pts) => (t) => { t = clamp(t) * (pts.length - 1); const i = Math.min(pts.length - 2, Math.floor(t)), f = t - i, a = pts[Math.max(0, i - 1)], b = pts[i], c = pts[i + 1], d = pts[Math.min(pts.length - 1, i + 2)]; return b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a))); };
  /** Reads [position, value] pairs smoothly. */
  const keyed = (ks) => (u) => { let i = 0; while (i < ks.length - 2 && ks[i + 1][0] < u) i++; const m = (j) => { const a = ks[Math.max(0, j - 1)], b = ks[Math.min(ks.length - 1, j + 1)]; return (b[1] - a[1]) / (b[0] - a[0]); }; const a = ks[i], b = ks[i + 1], d = b[0] - a[0], t = clamp((u - a[0]) / d), t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * a[1] + (t3 - 2 * t2 + t) * d * m(i) + (-2 * t3 + 3 * t2) * b[1] + (t3 - t2) * d * m(i + 1); };
  let pulls = 0;
  /** One pull of a pointed brush: `fat` gives its width along the way, 0…1. The hand shakes a little and presses unevenly. */
  const pull = (x, P, fat, shake = 1) => {
    if (P.length < 2) return; const id = (pulls++ % 97) * 31.7, n = Math.max(6, Math.round((P.len ?? even(P, 4).len) / 4)), Q = even(P, n), A = [], B = [];
    for (let i = 0; i <= n; i++) { const a = Q[Math.max(0, i - 1)], b = Q[Math.min(n, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l, at = (i / n) * Q.len, hw = Math.max(0.12, fat(i / n) * 0.5 * (1 + noise(at, id, 130) * 0.7 + noise(at, id + 40, 40) * 0.25)), off = noise(at + 50, id, 90) * 2.2 * shake, e1 = noise(at, id + 9, 9) * 0.35 * shake, e2 = noise(at, id + 19, 9) * 0.35 * shake;
      A.push([Q[i][0] + nx * (off + hw + e1), Q[i][1] + ny * (off + hw + e1)]); B.push([Q[i][0] + nx * (off - hw + e2), Q[i][1] + ny * (off - hw + e2)]); }
    x.beginPath(); A.forEach((p) => x.lineTo(p[0], p[1])); B.reverse().forEach((p) => x.lineTo(p[0], p[1])); x.closePath(); x.fill();
  };
  const swell = (top, a = 0.15, b = 0.3) => (t) => top * (0.16 + 0.84 * sm(0, a, t) * (1 - sm(1 - b, 1, t)));
  const INK = hex('#12123a');
  /** Lays brush lines down as ink: a little thirsty on the tooth of the paper, pooled where the line is fat. */
  const ink = (b, draw, { color = INK, alpha = 0.94, dry = 0.2, clip } = {}) => { const m = mask(b, draw); each(b, (i, px, py) => { let a = m[i]; if (!a) return; if (clip) a *= clip[i]; const d = dry * sm(0.1, 0.7, noise(px + 33, py + 77, 90) * 0.5 + 0.4); over(i, color, a * alpha * (1 - d * sm(0.5, 0.78, tooth[i]))); }); };

  /* ---- Patches: a grid of points turned into per-pixel (t, s) coordinates, so paint can follow a fin or a body. ---- */
  const patch = (nt, ns, at) => {
    const U = new Float32Array(N).fill(NaN), V = new Float32Array(N), P = []; let X0 = 1e9, Y0 = 1e9, X1 = -1e9, Y1 = -1e9;
    for (let i = 0; i <= nt; i++) for (let j = 0; j <= ns; j++) { const p = at(i / nt, j / ns); P.push(p[0] * K, p[1] * K); X0 = Math.min(X0, p[0]); X1 = Math.max(X1, p[0]); Y0 = Math.min(Y0, p[1]); Y1 = Math.max(Y1, p[1]); }
    const tri = (a, b, c, ta, sa, tb, sb, tc, sc) => {
      const ax = P[a * 2], ay = P[a * 2 + 1], bx = P[b * 2], by = P[b * 2 + 1], cx = P[c * 2], cy = P[c * 2 + 1], D = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay); if (Math.abs(D) < 1e-6) return;
      const x0 = Math.max(0, Math.floor(Math.min(ax, bx, cx))), x1 = Math.min(w - 1, Math.ceil(Math.max(ax, bx, cx))), y0 = Math.max(0, Math.floor(Math.min(ay, by, cy))), y1 = Math.min(h - 1, Math.ceil(Math.max(ay, by, cy)));
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const q = ((x - ax) * (cy - ay) - (cx - ax) * (y - ay)) / D, r = ((bx - ax) * (y - ay) - (x - ax) * (by - ay)) / D; if (q < -0.001 || r < -0.001 || q + r > 1.001) continue; const i = y * w + x; U[i] = ta + (tb - ta) * q + (tc - ta) * r; V[i] = sa + (sb - sa) * q + (sc - sa) * r; }
    };
    for (let i = 0; i < nt; i++) for (let j = 0; j < ns; j++) { const a = i * (ns + 1) + j, b = a + ns + 1, t = i / nt, T = (i + 1) / nt, s = j / ns, S = (j + 1) / ns; tri(a, b, a + 1, t, s, T, s, t, S); tri(b, b + 1, a + 1, T, s, T, S, t, S); }
    return { U, V, b: [X0 - 2, Y0 - 2, X1 + 2, Y1 + 2] };
  };
  const paintPatch = (p, f) => each(p.b, (i, px, py) => { const u = p.U[i]; if (u === u) f(i, px, py, u, p.V[i]); });
  const cover = (p) => { const m = new Float32Array(N); paintPatch(p, (i) => { m[i] = 1; }); return m; };

  /* ---- Spray can: a soft cloud that breaks up into specks as it thins, and stray flecks beyond. ---- */
  const haze = (m, rad, color, much, b = full) => { const s = blur(m, rad, b); each(b, (i, px, py) => { const v = s[i] * much; if (v < 0.004) return; const speck = sm(0.62 - v * 0.5, 0.8 - v * 0.5, tooth[i]) * sm(0, 0.25, v) * 0.35; over(i, typeof color === 'function' ? color(px, py) : color, clamp(v * (0.72 + clump[i] * 0.45) + speck * v)); }); };
  const flecks = (r, cx, cy, rad, n, color, size = 1, alpha = 0.9) => { const b = [cx - rad * 2.4, cy - rad * 2.4, cx + rad * 2.4, cy + rad * 2.4]; ink(b, (x) => { for (let k = 0; k < n; k++) { const a = r() * TAU, d = rad * Math.pow(r(), 0.6) * r.r(0.5, 1.9), q = (0.35 + Math.pow(r(), 5) * 3.2) * size; x.globalAlpha = r.r(0.45, 1); x.beginPath(); x.ellipse(cx + Math.cos(a) * d, cy + Math.sin(a) * d, q * r.r(0.85, 1.3), q, a, 0, TAU); x.fill(); } }, { color, alpha, dry: 0 }); };

  /* ================================ The night behind ================================ */
  const CX = 780, CY = 510, MR = 374;
  const C = { night: hex('#10133c'), indigo: hex('#1b2560'), ultra: hex('#37307f'), violet: hex('#5b3a8e'), magenta: hex('#9a3b7f'), teal: hex('#11606f'), sea: hex('#1f8a93'), aqua: hex('#a9ddd6'), cream: hex('#f6e8cd'), gold: hex('#e8ae45'), red: hex('#e0402a'), blush: hex('#f3b3ae') };
  {
    // Bristle streaks that run round the moon like a current: noise smeared along the flow.
    const q = 2, lw = W / q, lh = H / q, F = new Float32Array(lw * lh);
    for (let y = 0; y < lh; y++) for (let x = 0; x < lw; x++) { let s = 0; for (const dir of [1, -1]) { let px = x * q, py = y * q; for (let k = 0; k < 18; k++) { s += noise(px, py, 11); const a = Math.atan2(py - CY, (px - CX) * 0.82) + Math.PI / 2 + noise(px, py, 420) * 0.9 - 0.16; px += Math.cos(a) * 6 * dir; py += Math.sin(a) * 6 * dir; } } F[y * lw + x] = s / 36; }
    const flow = (px, py) => { const X = clamp(px / q, 0, lw - 1.01), Y = clamp(py / q, 0, lh - 1.01), i = Math.floor(X), j = Math.floor(Y), a = X - i, b = Y - j, o = j * lw + i; return lerp(lerp(F[o], F[o + 1], a), lerp(F[o + lw], F[o + lw + 1], a), b); };
    each(full, (i, px, py) => {
      const wx = px + noise(px, py, 300) * 120 + noise(px + 80, py, 70) * 22, wy = py + noise(px, py + 999, 300) * 120 + noise(px, py + 140, 70) * 22, r = Math.hypot(px - CX, py - CY), f = flow(px, py);
      const a = noise(wx, wy, 430), b = noise(wx + 777, wy + 333, 330), m = noise(wx + 50, wy + 1500, 380), side = (px / W - 0.5) * 0.5;
      let c = mix(C.indigo, C.ultra, sm(-0.35, 0.45, a + f * 0.9));
      c = mix(c, C.teal, sm(-0.05, 0.55, b + (py / H - 0.55) * 0.9 + f * 0.7 - side * 0.3) * 0.9);
      c = mix(c, C.magenta, sm(0.02, 0.62, m - (py / H - 0.42) * 0.75 + f * 0.6) * 0.8);
      c = mix(c, C.night, sm(470, 960, r + a * 130) * 0.72);
      // Light spilling off the moon into the wet paint.
      const glow = Math.exp(-Math.max(0, r - MR) / 105); c = mix(c, hex('#8d78c4'), glow * 0.5);
      // Blooms: where water ran back, a pale lake with a dark crinkled shore.
      const lake = noise(wx + 300, wy + 90, 260) + noise(px, py, 26) * 0.07, shore = Math.exp(-Math.abs(lake - 0.34) * 42);
      const lift = 1 + sm(0.34, 0.56, lake) * 0.2 - shore * 0.26 + f * 0.75 + (clump[i] - 0.5) * 0.24 + (tooth[i] - 0.5) * 0.1;
      over(i, [c[0] * lift, c[1] * lift, c[2] * lift], 1);
    });
  }
  const moon = ragged(mask(full, (x) => { x.beginPath(); for (let k = 0; k < 180; k++) { const a = (k / 180) * TAU, r = MR + noise(Math.cos(a) * 200, Math.sin(a) * 200, 150) * 7; x.lineTo(CX + Math.cos(a) * r, CY + Math.sin(a) * r); } x.fill(); }), 3, 40);
  {
    haze(moon, 46, hex('#b9a2dc'), 0.75); haze(moon, 16, hex('#f1d9d8'), 0.6);
    const soft = blur(moon, 26), rim = blur(moon, 5);
    each(full, (i, px, py) => {
      const a = moon[i]; if (!a) return; const dx = (px - CX) / 330, dy = (py - CY) / 190, calm = sm(1.5, 0.7, Math.hypot(dx, dy)), wx = px + noise(px, py, 150) * 50, wy = py + noise(px + 200, py, 150) * 50;
      let c = mix(hex('#f5ead2'), hex('#fbf3df'), calm);
      const sea = sm(0.0, 0.42, noise(wx + 410, wy + 230, 240)) * (1 - calm * 0.72), peach = sm(0.05, 0.5, noise(wx + 900, wy + 610, 300)) * (1 - calm * 0.6);
      c = mix(c, hex('#f2cdb4'), peach * 0.55); c = mix(c, hex('#b6b0d6'), sea * 0.6);
      const shore = Math.exp(-Math.abs(noise(wx + 410, wy + 230, 240) - 0.16) * 60) * (1 - calm) * 0.12;
      const e = 1 - sm(0.42, 1, soft[i]); c = mix(c, hex('#a58ccb'), e * 0.62); const pool = 1 - (1 - rim[i]) * 0.3 - shore + (clump[i] - 0.5) * 0.06;
      over(i, [c[0] * pool, c[1] * pool, c[2] * pool], a);
    });
  }

  /* ================================ Currents, and the gold ring ================================ */
  {
    const r = rng(64), arc = (rad, a0, a1, sq = 0.84) => { const P = []; for (let i = 0; i <= 50; i++) { const a = lerp(a0, a1, i / 50), R = rad * (1 + noise(Math.cos(a) * 300, Math.sin(a) * 300 + rad, 260) * 0.05); P.push([CX + Math.cos(a) * R * (rad > MR + 90 ? 1 / sq : 1), CY + Math.sin(a) * R]); } return P; };
    for (const [n, color, alpha] of [[18, hex('#4f9cc4'), 0.34], [14, hex('#9a78d0'), 0.36], [14, hex('#151848'), 0.5]]) ink(full, (x) => { for (let k = 0; k < n; k++) { const a = r() * TAU; pull(x, arc(MR + 95 + r() * 260, a, a + r.r(0.25, 0.95)), swell(r.r(5, 17), 0.4, 0.6), 1.2); } }, { color, alpha, dry: 0.9 });
    // A wide dry brush loaded with gold, pulled once down each side of the moon.
    for (const [a0, a1] of [[-0.95, 0.75], [2.25, 3.95]]) ink(full, (x) => { for (let k = 0; k < 21; k++) { const q = (k / 20) * 2 - 1, s = r.r(0, 0.16) + q * q * 0.1, e = 1 - Math.pow(r(), 1.4) * 0.4 - q * q * 0.08; pull(x, arc(MR + 34 + q * 15, lerp(a0, a1, s), lerp(a0, a1, e)), swell(r.r(1.2, 3.6), 0.08, 0.3), 0.3); } }, { color: C.gold, alpha: 0.96, dry: 0.3 });
  }

  /* ================================ Splashes ================================ */
  /** A bucket of thin colour thrown at the wall: a ragged pool, pale in the middle with a dark shore, and what flew off it. */
  const splash = (x, y, R, color, seed, much = 0.6) => {
    const r = rng(seed), b = [x - R * 2, y - R * 2, x + R * 2, y + R * 2], arms = []; for (let k = 0; k < 15; k++) { const a = r() * TAU, d = R * r.r(1.02, 1.7); arms.push([Math.cos(a), Math.sin(a), d, R * r.r(0.025, 0.09)]); }
    const m = ragged(mask(b, (X) => { X.beginPath(); for (let k = 0; k < 140; k++) { const a = (k / 140) * TAU, q = R * (0.8 + noise(Math.cos(a) * 100 + seed * 50, Math.sin(a) * 100, 90) * 0.34); X.lineTo(x + Math.cos(a) * q * 1.12, y + Math.sin(a) * q * 0.9); } X.fill(); for (const [c, s, d, q] of arms) { X.beginPath(); X.moveTo(x + c * R * 0.6 - s * q * 1.5, y + s * R * 0.6 + c * q * 1.5); X.lineTo(x + c * d, y + s * d); X.lineTo(x + c * R * 0.6 + s * q * 1.5, y + s * R * 0.6 - c * q * 1.5); X.fill(); X.beginPath(); X.ellipse(x + c * d, y + s * d, q * 1.3, q, Math.atan2(s, c), 0, TAU); X.fill(); if (d > R * 1.3) { X.beginPath(); X.ellipse(x + c * d * 1.16, y + s * d * 1.16, q * 0.6, q * 0.45, Math.atan2(s, c), 0, TAU); X.fill(); } } }), R * 0.05, R * 0.4, seed, b), s = blur(m, 7, b), wide = blur(m, R * 0.3, b);
    each(b, (i, px, py) => { if (!m[i]) return; const shore = 1 - s[i], body = 0.45 + 0.4 * (1 - wide[i]) + noise(px, py, 80) * 0.25 + (clump[i] - 0.5) * 0.35, k = 1 - shore * 0.35; over(i, [color[0] * k, color[1] * k, color[2] * k], m[i] * clamp(body + shore * 0.9) * much * (1 - moon[i] * 0.72)); });
  };
  splash(1120, 190, 150, hex('#c2478f'), 3, 0.62); splash(1450, 560, 130, hex('#6c55c9'), 8, 0.6); splash(330, 860, 130, hex('#1f9aa2'), 14, 0.6); splash(120, 420, 120, hex('#b04a98'), 22, 0.55); splash(1090, 960, 120, hex('#b64c9a'), 27, 0.5); splash(560, 40, 120, hex('#4a66cf'), 35, 0.55);

  /* ================================ Clouds ================================ */
  /** Heaped in three banks from the back to the front, lit along their tops, dissolving into the wet sky below. */
  const cloud = (cx, cy, wd, ht, seed, cols) => {
    const r = rng(seed); for (let bank = 0; bank < 3; bank++) {
      const list = [], W1 = wd * (1 - bank * 0.13), top = ht * (1 - bank * 0.3), ox = (r() - 0.5) * wd * 0.25, peak = r.r(0.35, 0.65);
      for (let k = 0; k < 15; k++) { const t = (k + r() * 0.6) / 15, hump = Math.pow(Math.sin(Math.pow(t, Math.log(0.5) / Math.log(peak)) * Math.PI), 0.7) * (0.72 + 0.28 * Math.sin(k * 2.3 + seed)), R = lerp(0.1, 0.24, hump) * ht * r.r(0.8, 1.25); list.push([cx + ox + (t - 0.5) * W1, cy - hump * top * 0.62 + R * 0.3, R]); for (let j = 0; j < 3; j++) list.push([cx + ox + (t - 0.5) * W1 + r.r(-0.5, 0.5) * R * 2.2, cy - hump * top * 0.62 * r() + R * 0.6, R * r.r(0.5, 1)]); }
      const b = [cx - wd * 0.8, cy - ht * 1.3, cx + wd * 0.8, cy + ht * 0.9], m = ragged(mask(b, (x) => { for (const [X, Y, R] of list) { x.beginPath(); x.arc(X, Y, R, 0, TAU); x.fill(); } }), 5, 34, seed * 7, b), s = blur(m, ht * 0.09, b), far = Math.round(ht * 0.085 * K) * w;
      each(b, (i, px, py) => { const a = m[i]; if (!a) return; const lit = clamp((m[i] - s[i - far < 0 ? i % w : i - far]) * 1.5 + noise(px, py, 50) * 0.25), low = sm(cy - top * 0.34, cy + ht * 0.34, py + noise(px, py, 110) * ht * 0.3), c = mix(mix(cols[1], cols[2], low), cols[0], lit), e = 1 - (1 - s[i]) * 0.16 + (clump[i] - 0.5) * 0.2; over(i, [c[0] * e, c[1] * e, c[2] * e], a * (1 - low * 0.94) * (0.9 - 0.1 * bank)); });
    }
  };
  const PINK = [hex('#f1c3cc'), hex('#a574b4'), hex('#4b3a8c')], BLUE = [hex('#a9c3e6'), hex('#5f6fba'), hex('#2c3a86')];
  cloud(60, 150, 420, 210, 5, PINK); cloud(250, 66, 260, 110, 12, BLUE); cloud(1490, 190, 420, 220, 9, PINK); cloud(1090, 70, 260, 110, 21, BLUE); cloud(1540, 440, 260, 110, 28, BLUE); cloud(20, 560, 240, 110, 33, BLUE);

  /* ================================ Koi ================================ */
  const SHAPE = keyed([[0, 0.2], [0.012, 0.32], [0.03, 0.42], [0.06, 0.56], [0.11, 0.73], [0.17, 0.87], [0.24, 0.96], [0.34, 1], [0.46, 0.965], [0.6, 0.8], [0.74, 0.58], [0.86, 0.38], [0.94, 0.285], [1, 0.27]]);
  const koi = (o) => {
    const M = 480, S = spline(o.spine, M), L = S.len, D = S.map((_, i) => { const a = S[Math.max(0, i - 4)], b = S[Math.min(M, i + 4)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; });
    const pick = (A, u) => { const f = clamp(u) * M, i = Math.min(M - 1, Math.floor(f)), t = f - i; return [lerp(A[i][0], A[i + 1][0], t), lerp(A[i][1], A[i + 1][1], t)]; };
    const wide = (u) => o.w * SHAPE(u) * (u < 0.012 ? Math.sqrt(clamp(u / 0.012)) : 1), roll = typeof o.roll === 'function' ? o.roll : () => o.roll;
    /** A point on the skin. `th` goes round the body: 0 is the ridge of the back. */
    const skin = (u, th) => { const p = pick(S, u), d = pick(D, u), s = Math.sin(clamp(th + roll(u), -Math.PI / 2, Math.PI / 2)) * wide(u); return [p[0] - d[1] * s, p[1] + d[0] * s]; };
    const edge = (u, s) => { const p = pick(S, u), d = pick(D, u), q = wide(u) * s; return [p[0] - d[1] * q, p[1] + d[0] * q]; };
    const back = (u) => { const d = pick(D, u); return Math.atan2(d[1], d[0]); };

    /** A fin: rays from a root, each with its own heading, length and curl. */
    const fin = (f) => {
      const ns = 30, nt = 110, memo = new Map(), ray = (t) => { const k = Math.round(t * 4400); let R = memo.get(k); if (R) return R; R = [f.root(t)]; let [x, y] = R[0]; const a0 = f.head(t), len = f.len(t) * (1 - (f.nick ?? 0.05) * Math.pow(Math.abs(Math.sin(t * Math.PI * f.rays)), 3) + noise(t * 300, f.seed * 40, 60) * 0.1); for (let j = 1; j <= ns; j++) { const s = j / ns, a = a0 + f.curl(t) * s + (f.sway ?? 0) * Math.sin(s * 4.4 + t * 2.4 + f.seed) * s; x += (Math.cos(a) * len) / ns; y += (Math.sin(a) * len) / ns; R.push([x, y]); } memo.set(k, R); return R; };
      const p = patch(nt, ns, (t, s) => ray(t)[Math.round(s * ns)]), pal = f.pal ?? o.fin;
      paintPatch(p, (i, px, py, t, s) => {
        const run = noise(t * 260, s * 40 + f.seed * 90, 46), fold = noise(t * 420 + s * 30, s * 60 + f.seed * 50, 70), wet = s + run * 0.34, e = Math.min(t, 1 - t) * f.width, rim = Math.max(sm(0.93, 1, s), sm(7, 0, e) * 0.7);
        let c = mix(pal.root, pal.mid, sm(0.08, 0.52, wet)); c = mix(c, pal.tip, sm(0.5, 1.02, wet) * 0.85); c = mix(c, pal.fold, sm(0.05, 0.55, fold) * 0.5);
        const line = Math.pow(0.5 + 0.5 * Math.cos(t * TAU * f.rays), 7) * (1 - s * 0.5), dark = 1 - rim * 0.3 - line * 0.16 + (clump[i] - 0.5) * 0.18;
        over(i, [c[0] * dark, c[1] * dark, c[2] * dark], clamp(lerp(0.97, f.thin ?? pal.thin, sm(0.12, 0.9, s)) + rim * 0.22 + run * 0.1) * (f.melt ? sm(0, f.melt, s + run * 0.08) : sm(0, 0.05, s)));
      });
      const line = (t) => { const r = ray(t); r.len = undefined; return r; };
      ink(p.b, (x) => {
        const r = rng(f.seed * 77 + 5); for (let k = 1; k < f.rays; k++) { const R = line(k / f.rays).slice(f.melt ? 3 : 0), cut = Math.round(ns * r.r(0.6, 0.97)); pull(x, R.slice(0, cut), (t) => o.ray * (1 - t * 0.8), 0.3); if (r() < 0.55) pull(x, R.slice(Math.round(ns * r.r(0.35, 0.6)), ns).map((q, j, A) => { const R2 = line((k + 0.42 * (j / A.length)) / f.rays); return R2[Math.min(ns, ns - A.length + j)]; }), (t) => o.ray * 0.6 * (1 - t * 0.7), 0.2); }
      }, { alpha: pal.ray ?? 0.5, color: pal.ink ?? INK });
      ink(p.b, (x) => { const rimLine = []; for (let k = 0; k <= 110; k++) rimLine.push(ray(k / 110)[ns]); const root = (t) => (f.melt ? sm(0, 0.22, t) : sm(-0.05, 0.08, t)); pull(x, line(0), (t) => o.line * (1 - t * 0.55) * root(t), 0.3); pull(x, line(1), (t) => o.line * 0.8 * (1 - t * 0.6) * root(t), 0.3); pull(x, rimLine, (t) => o.line * (0.42 + 0.3 * Math.sin(t * 9 + f.seed)), 0.2); });
    };
    /** A paired fin on one side. `b` is how far back it sweeps: 0 straight out, 90 along the body. */
    const paired = (u0, u1, side, len, b0, b1, curl, rays, seed, extra = {}) => fin({ rays, seed, width: len * 0.9, root: (t) => edge(lerp(u0, u1, t), side * (extra.in ?? 0.72)), head: (t) => back(lerp(u0, u1, t)) + side * (Math.PI / 2 - lerp(b0, b1, Math.pow(t, 0.85)) * (Math.PI / 180)), curl: (t) => -side * curl * lerp(1, 0.4, t), len: (t) => len * curve(extra.shape ?? [0.94, 1, 0.97, 0.88, 0.74, 0.56, 0.4])(t), sway: extra.sway ?? 0.18, ...extra });

    return { skin, edge, back, wide, fin, paired, L, S, pick,
      /** Colour that ran out past the lines: a thin puddle with a dark shore, only here and there. */
      stain: (color, much, seed) => { const m = blur(cover(body()), 52); each(full, (i, px, py) => { const v = m[i] + noise(px + seed * 30, py, 170) * 0.55 + noise(px, py + seed * 30, 30) * 0.05 - 0.3; if (v <= 0 || m[i] < 0.01) return; const in1 = sm(0, 0.03, v), shore = Math.exp(-v * 26); over(i, color, in1 * (0.34 + shore * 0.5) * much * (0.6 + clump[i] * 0.7)); }); },
      spray: (rad, color, much) => { const m = cover(body()); haze(m, rad, color, much); },
      tail: (t) => fin({ rays: t.rays ?? 22, seed: t.seed, width: 260, root: (q) => edge(0.95, (q * 2 - 1) * 0.84), head: (q) => back(1) + t.turn - curve(t.spread)(q), melt: 0.16, nick: 0.012, thin: 0.84, curl: curve(t.curl), len: keyed(t.len), sway: t.sway }),
      dorsal: (d) => fin({ rays: d.rays ?? 15, seed: d.seed, width: 260, root: (t) => skin(lerp(d.from, d.to, t), 0), head: (t) => { const u = lerp(d.from, d.to, t); return back(u) + d.side * (Math.PI / 2 - lerp(d.b0, d.b1, t) * (Math.PI / 180)); }, curl: (t) => -d.side * d.curl, len: curve(d.len), sway: 0.16 }),
      body: () => paintBody(), paintFace: () => face() };

    function body() { return patch(260, 36, (t, s) => edge(t, s * 2 - 1)); }
    /** A place near the snout: `f` back from the tip and `s` across, both in body widths. */
    function nose(f, s) { const T = pick(D, 0.01); return [S[0][0] + T[0] * f * o.w - T[1] * s * o.w, S[0][1] + T[1] * f * o.w + T[0] * s * o.w]; }
    /** The snout and lips, drawn by hand over the blunt end of the body: outline, then the mouth. */
    function muzzle() {
      const q = o.side, n = (f, t) => nose(f, t * q), b = [S[0][0] - 110, S[0][1] - 110, S[0][0] + 110, S[0][1] + 110], T = pick(D, 0.01);
      const rim = spline([[0.3, 0.418], [0.17, 0.37], [0.03, 0.27], [-0.07, 0.14], [-0.115, 0.0], [-0.075, -0.105], [0.0, -0.125], [-0.03, -0.205], [0.035, -0.315], [0.17, -0.385], [0.32, -0.425]].map(([f, t]) => n(f, t)), 90);
      const m = mask(b, (x) => { x.beginPath(); rim.forEach((p) => x.lineTo(p[0], p[1])); x.closePath(); x.fill(); }), soft = blur(m, 6, b);
      each(b, (i, px, py) => { if (!m[i]) return; const f = ((px - S[0][0]) * T[0] + (py - S[0][1]) * T[1]) / o.w, k = 0.72 + 0.36 * soft[i] + noise(px, py, 30) * 0.1; over(i, [o.lips[0] * k, o.lips[1] * k, o.lips[2] * k], m[i] * sm(0.27, 0.03, f + noise(px, py, 26) * 0.05)); });
      ink(b, (x) => {
        pull(x, rim, (t) => o.line * (0.7 + 0.45 * Math.sin(t * 7 + 0.6)) * sm(-0.02, 0.16, t) * sm(1.02, 0.86, t), 0.15);
        pull(x, spline([n(-0.02, -0.12), n(0.09, -0.15), n(0.2, -0.205), n(0.3, -0.31)], 40), swell(o.line * 1.5, 0.3, 0.55), 0.1);
        pull(x, spline([n(0.06, 0.17), n(0.03, 0.03), n(0.1, -0.07)], 30), swell(o.line * 0.5, 0.4, 0.5), 0.1);
        pull(x, spline([n(0.07, -0.21), n(0.1, -0.27), n(0.17, -0.3)], 30), swell(o.line * 0.5, 0.4, 0.5), 0.1);
      }, { dry: 0.05 });
    }
    function paintBody() {
      const p = body(), NQ = o.scales; // How many rows fit: spacing follows the body's width.
      const acc = [0]; for (let i = 1; i <= M; i++) acc.push(acc[i - 1] + L / M / Math.max(16, wide(i / M) * (Math.PI / NQ) * 0.86));
      const rowAt = (u) => { const f = clamp(u) * M, i = Math.min(M - 1, Math.floor(f)); return lerp(acc[i], acc[i + 1], f - i); }, uAt = (row) => { let a = 0, b = M; while (b - a > 1) { const m = (a + b) >> 1; if (acc[m] < row) a = m; else b = m; } return (a + clamp((row - acc[a]) / (acc[b] - acc[a] || 1))) / M; };
      const gill = (th) => 0.196 + 0.03 * Math.cos(th * 1.15) - 0.012 * Math.cos(th * 3);
      paintPatch(p, (i, px, py, u, v) => {
        const s = clamp(v * 2 - 1, -0.999, 0.999), ph = Math.asin(s), th = ph - roll(u), row = rowAt(u), around = (th * NQ) / Math.PI, R = 1.04, g = gill(th), hw = wide(u);
        // The scale on top here is the one nearest the head that still reaches this far.
        let id = null, far = 0, nx = 0;
        for (let k = Math.ceil(row - R); k <= Math.floor(row + 0.2); k++) { const off = (k & 1) * 0.5, j = Math.round(around - off) + off; let dx = around - j; const dy = row - k, d = Math.hypot(dx * 1.62, Math.max(0, dy) * 0.98); if (d <= R && (id === null)) { id = [k, j]; far = d / R; nx = dx; } }
        const onHead = sm(g + 0.006, g - 0.006, u), q = id ? [uAt(id[0]), (id[1] * Math.PI) / NQ] : [u, th], rnd = id ? noise(id[0] * 37.3, id[1] * 53.1, 23) : 0;
        const soft = lerp(0.03, 0.2, sm(0, 0.5, noise(px + 70, py, 130))), cu = lerp(q[0], u, onHead), ct = lerp(q[1], th, onHead);
        let c = o.coat({ u: cu, th: ct, ru: u, rth: th, soft, px, py, head: onHead, ph });
        const cell = ((hw * Math.PI) / NQ) * Math.max(0.25, Math.cos(ph)), tiny = sm(5, 13, cell);
        // Each scale: paint settles at its root, thins to a pale lip, and is drawn round with a brush.
        const shade = (1 - onHead) * tiny, grow = sm(0.25, 0.95, far); const pond = noise(px + 210, py + 870, 190) + noise(px, py, 24) * 0.06; let k = (1 - shade * (1 - grow) * o.deep + shade * rnd * 0.14) * (1 + sm(0.2, 0.5, pond) * 0.16 - Math.exp(-Math.abs(pond - 0.2) * 40) * 0.16);
        c = mix(c, o.lip, shade * sm(0.62, 0.84, far) * o.lipped * (0.6 + rnd * 0.5));
        const weight = (0.07 + 0.1 * clamp(0.5 + noise(px, py, 60)) + 0.05 * nx * 2), net = shade * sm(0.985 - weight, 1.0 - weight * 0.35, far) * (0.55 + 0.45 * sm(-0.3, 0.2, noise(px + 9, py + 400, 80)));
        // Roundness: the belly turns away into cool violet, the back pools darker, one wet light runs along it.
        const turn = sm(0.55, 1, s * -o.side), ridge = sm(0.72, 1, s * o.side), shine = Math.exp(-Math.pow((ph - o.shine) * 3.2, 2)) * (0.5 + 0.5 * noise(px, py, 90));
        c = mix(c, o.belly, turn * 0.5); k *= 1 - ridge * 0.3 - sm(0.9, 1, Math.abs(s)) * 0.16 + (clump[i] - 0.5) * 0.2 + noise(px, py, 120) * 0.08; c = mix(c, hex('#fff6e2'), clamp(shine) * 0.3 * (1 - onHead * 0.4));
        k *= 1 - (1 - onHead) * sm(0.05, 0, u - g) * 0.28; c = mix(c, o.moonlit, sm(0.74, 0.95, -s) * (0.3 + noise(px, py, 110) * 0.35)); // Moonlight along the side that faces in.
        const kk = Math.max(0.05, k); c = [c[0] * Math.pow(kk, o.tone[0]), c[1] * Math.pow(kk, o.tone[1]), c[2] * Math.pow(kk, o.tone[2])]; over(i, mix(c, o.netInk ?? INK, net * o.net), 1);
      });
      ink(p.b, (x) => {
        for (const sd of [-1, 1]) { const line = []; for (let k = 0; k <= 200; k++) line.push(edge(0.024 + (k / 200) * 0.953, sd)); pull(x, line, (t) => o.line * (0.75 + 0.75 * Math.sin(t * Math.PI) + 0.45 * sm(0.3, 0, Math.abs(t - 0.3)) * (sd === o.side ? 0.4 : 1)) * sm(1, 0.86, t) * sm(-0.012, 0.05, t), 0.45); for (const [a, e] of sd === o.side ? [[14, 74], [104, 150]] : [[30, 92], [120, 176]]) { const off = line.slice(a, e).map(([X, Y], k, A) => { const c = pick(S, 0.024 + ((a + k) / 200) * 0.953), f = 1 + sd * o.side * 0.02 + 0.035 * Math.sin((k / A.length) * 3.1); return [c[0] + (X - c[0]) * f, c[1] + (Y - c[1]) * f]; }); pull(x, off, swell(o.line * 0.34, 0.3, 0.5), 0.8); } }
        const gl = []; for (let k = 0; k <= 60; k++) { const ph = lerp(-1.45, 1.45, k / 60), th = ph - roll(0.2); gl.push(skin(gill(th), th)); } pull(x, gl, (t) => o.line * (0.5 + 1.1 * Math.sin(t * Math.PI)), 0.4);
      });
    }
    function face() {
      const near = -o.side, lineOn = (pts) => spline(pts.map(([u, th]) => skin(u, th)), 40), b = [S[0][0] - 280, S[0][1] - 280, S[0][0] + 280, S[0][1] + 280], W0 = o.w;
      const e = skin(0.092, near * 1.02), a = back(0.092), er = W0 * 0.098, at = nose;
      // Soft modelling under the lines: the socket, the hollow of the cheek, the light on the plate.
      const dab = (c, rx, ry, color, much) => each([c[0] - rx * 2, c[1] - rx * 2, c[0] + rx * 2, c[1] + rx * 2], (i, px, py) => { const X = (px - c[0]) * Math.cos(a) + (py - c[1]) * Math.sin(a), Y = -(px - c[0]) * Math.sin(a) + (py - c[1]) * Math.cos(a), d = Math.hypot(X / rx, Y / ry) + noise(px, py, 50) * 0.3; glaze(i, color, sm(1.15, 0.2, d) * much * headOnly[i]); });
      const headOnly = mask(b, (x) => { x.beginPath(); for (let k = 0; k <= 60; k++) { const p = edge(0.001 + (k / 60) * 0.2, 1); x.lineTo(p[0], p[1]); } for (let k = 60; k >= 0; k--) { const p = edge(0.001 + (k / 60) * 0.2, -1); x.lineTo(p[0], p[1]); } x.fill(); });
      dab(e, er * 3.4, er * 2.3, o.socket, 0.6); dab(skin(0.15, near * 1.5), er * 2.2, er * 3, o.socket, 0.35); dab(skin(0.05, 0.1), er * 3, er * 1.6, o.socket, 0.3);
      ink(b, (x) => {
        // Crease behind the eye, and the plate in front of the gill.
        pull(x, lineOn([[0.118, near * 1.95], [0.146, near * 1.62], [0.157, near * 1.2], [0.15, near * 0.82], [0.13, near * 0.6]]), swell(o.line * 0.95, 0.4, 0.6), 0.1);
        pull(x, lineOn([[0.165, near * 1.9], [0.178, near * 1.5], [0.18, near * 1.2]]), swell(o.line * 0.45, 0.4, 0.5), 0.1);
        pull(x, lineOn([[0.066, near * 1.4], [0.082, near * 1.55], [0.104, near * 1.45]]), swell(o.line * 0.5, 0.4, 0.5), 0.1);
        pull(x, lineOn([[0.058, near * 0.48], [0.047, near * 0.6], [0.05, near * 0.78]]), swell(o.line * 0.7, 0.3, 0.4), 0.1);
      }, { dry: 0.15 });
      muzzle();
      const disc = (c, q, sx, color, dx = 0, dy = 0, alpha = 1) => ink([c[0] - 60, c[1] - 60, c[0] + 60, c[1] + 60], (x) => { x.beginPath(); x.ellipse(c[0] + dx, c[1] + dy, q, q * sx, a, 0, TAU); x.fill(); }, { color, dry: 0, alpha });
      disc(e, er * 1.22, 0.9, INK); disc(e, er, 0.86, o.eye, 0, er * 0.04); disc(e, er, 0.5, mix(o.eye, V.deep, 0.4), 0, -er * 0.42, 0.55); disc(e, er * 0.72, 0.96, hex('#0c0c26')); disc(e, er * 0.25, 1, hex('#fff8e8'), -er * 0.28, -er * 0.34); disc(e, er * 0.12, 1, hex('#bfe0ee'), er * 0.3, er * 0.3);
      const c = Math.cos(a), sn = Math.sin(a), lid = (X, Y) => [e[0] + (X * c - Y * sn) * er, e[1] + (X * sn + Y * c) * er], up = o.side * 1; // The heavy upper lid.
      ink(b, (x) => pull(x, spline([lid(-1.75, 0.15 * up), lid(-0.9, 0.95 * up), lid(0.1, 1.2 * up), lid(1.1, 0.8 * up), lid(2.1, -0.25 * up)], 40), swell(er * 0.52, 0.35, 0.6), 0.1), { dry: 0 });
      // Barbels, trailing.
      const wh = (f, s, pts, fat) => whisker([at(f, s), ...pts.map((q) => at(q[0], q[1]))], fat, o.lips);
      wh(0.31, near * 0.32, o.barbels[1], W0 * 0.062); wh(0.12, near * 0.17, o.barbels[0], W0 * 0.048); wh(-0.06, o.side * 0.07, o.barbels[2], W0 * 0.045);
    }
  };
  const whisker = (pts, fat, color) => { const P = spline(pts, 60), b = [Math.min(...P.map((p) => p[0])) - 8, Math.min(...P.map((p) => p[1])) - 8, Math.max(...P.map((p) => p[0])) + 8, Math.max(...P.map((p) => p[1])) + 8]; ink(b, (x) => pull(x, P, (t) => (fat * (1 - t * 0.8) * sm(-0.12, 0.08, t) + 3.6 * (1 - t * 0.5)) * sm(1.02, 0.84, t), 0.2), { dry: 0 }); ink(b, (x) => pull(x, P, (t) => fat * (1 - t * 0.8) * sm(-0.12, 0.08, t) * sm(0.98, 0.8, t), 0.2), { color, dry: 0 }); };

  const V = { ver: hex('#e5442b'), deep: hex('#b3202f'), orange: hex('#f4773f'), cream: hex('#f9ecd2'), cool: hex('#b79cc4') };
  const red = koi({
    spine: [[1012, 280], [912, 199], [745, 150], [570, 164], [412, 246], [296, 378], [246, 530], [262, 672]], w: 116, roll: 0.62, side: 1, scales: 9, shine: 0.15, line: 5.6, ray: 2.4, deep: 0.3, net: 0.72, lipped: 0.35, lip: hex('#fbd9ac'), belly: V.cool, netInk: hex('#5a1236'), tone: [0.55, 1.25, 0.8], eye: C.gold, lips: hex('#f0835c'), moonlit: hex('#fff3dc'), socket: hex('#c0506e'),
    barbels: [[[0.1, -0.42], [0.22, -0.68], [0.42, -0.86]], [[0.44, -0.58], [0.74, -0.78], [1.12, -0.86]], [[-0.22, 0.08], [-0.36, -0.12], [-0.34, -0.44]]],
    fin: { root: V.ver, mid: hex('#f7c3a0'), tip: hex('#fbeed8'), fold: hex('#d98aa6'), thin: 0.66, ray: 0.5, ink: hex('#7d1a3a') },
    coat: ({ u, th, soft, px, py, head }) => {
      const n = noise(u * 900 + 60, th * 95 + 20, 190) * 0.85 + Math.cos(th * 0.9) * 0.62 - 0.34 + head * 0.06, m = sm(-soft, soft, n);
      const r = mix(mix(V.ver, V.orange, sm(-0.3, 0.5, noise(px, py + 60, 110)) * 0.6), V.deep, sm(0.1, 0.6, noise(px + 500, py, 150)) * 0.6); return mix(mix(V.cream, hex('#f3cdb9'), sm(0, 0.5, noise(px, py, 100)) * 0.5), r, m);
    },
  });
  const B = { ind: hex('#1f2b74'), blue: hex('#2b4fa0'), teal: hex('#1f8f9c'), aqua: hex('#a8dfd8'), gold: hex('#eab04a') };
  const blue = koi({
    spine: [[458, 742], [562, 830], [770, 884], [985, 850], [1160, 748], [1276, 600], [1306, 440], [1268, 296]], w: 104, roll: -0.62, side: -1, scales: 9, shine: -0.15, line: 5.4, ray: 2.2, deep: 0.45, net: 0.85, lipped: 0.6, lip: hex('#8fdcd6'), belly: hex('#6f6bb5'), eye: hex('#f6d27a'), lips: hex('#63b9bd'), moonlit: hex('#9fd8ee'), tone: [1.3, 1, 0.6], socket: hex('#4b52a8'),
    barbels: [[[0.1, 0.42], [0.22, 0.68], [0.44, 0.86]], [[0.44, 0.58], [0.76, 0.76], [1.16, 0.84]], [[-0.22, -0.1], [-0.38, 0.06], [-0.42, 0.36]]],
    fin: { root: B.ind, mid: hex('#2f97a4'), tip: hex('#bfe9df'), fold: hex('#4a4aa6'), thin: 0.68, ray: 0.6 },
    coat: ({ u, th, soft, px, py, head }) => {
      const a = Math.abs(th) + noise(u * 800, th * 60, 160) * 0.5 - head * 0.05; let c = mix(B.ind, B.blue, sm(0.1, 0.7, a)); c = mix(c, B.teal, sm(0.55, 1.15, a)); c = mix(c, B.aqua, sm(1.25 - head * 0.25, 1.95 - head * 0.3, a));
      if (head > 0.5) { const n = noise(px + 40, py + 90, 90), crease = 0.157 - 0.05 * (th - 1.2) * (th - 1.2), plate = sm(0.3, 0.85, th + n * 0.5) * sm(-0.003, 0.004, u - crease); c = mix(c, mix(B.gold, hex('#f9dd9a'), sm(0.9, 1.9, th + n * 0.8)), plate * 0.9); } // A gilded gill plate, running wet into the blue above it.
      const g = (1 - head) * sm(0.2 - soft, 0.2 + soft, noise(u * 1100 + 300, th * 80 + 70, 150) - Math.abs(Math.abs(th) - 0.9) * 0.25); return mix(c, B.gold, g * 0.85);
    },
  });

  /* ================================ Water ================================ */
  /** Foam is a crowd of round dabs: first all of them in ink, then in blue shadow, then in cream pushed towards the light. */
  const foam = (dots, b, line = 3.4) => {
    const all = (grow, dx, dy, k = 1) => (x) => { for (const [X, Y, r] of dots) { const q = r * k + grow; if (q < 0.3) continue; x.beginPath(); x.arc(X + dx, Y + dy, q, 0, TAU); x.fill(); } };
    const shape = mask(b, all(0, 0, 0)), lit = ragged(mask(b, all(-1.2, -1.2, -2.6, 0.84)), 2, 24, 40, b);
    ink(b, all(line, 0.8, 1.4), { dry: 0.1 });
    each(b, (i, px, py) => { const a = shape[i]; if (!a) return; const n = noise(px, py, 90), c = mix(mix(hex2.shade, hex2.pink, sm(0, 0.5, n)), hex2.foam, lit[i] * (0.86 + 0.14 * sm(0.2, -0.3, n))), k = 1 + (clump[i] - 0.5) * 0.12; over(i, [c[0] * k, c[1] * k, c[2] * k], a); });
  };
  const hex2 = { shade: hex('#7fa6cf'), pink: hex('#b39ad0'), foam: hex('#f7efdc') };
  const wave = (o) => {
    const A = spline(o.back, 120), Bk = spline(o.hollow, 120), r = rng(o.seed), p = patch(120, 40, (t, v) => { const i = Math.round(t * 120), e = v + Math.sin(v * Math.PI) * 0.06; return [lerp(A[i][0], Bk[i][0], e), lerp(A[i][1], Bk[i][1], e)]; });
    const whole = cover(p); haze(whole, 34, hex('#141a4c'), 0.9); haze(whole, 14, hex('#3c69b4'), 0.35);
    paintPatch(p, (i, px, py, t, v) => {
      const n = noise(t * 200 + o.seed * 9, v * 260, 70), bands = Math.sin((v + n * 0.05) * Math.PI * o.bands), run = noise(t * 420, v * 90 + o.seed, 60);
      let c = mix(hex('#1a7387'), hex('#1b2a72'), sm(0.0, 0.75, v + n * 0.25)); c = mix(c, hex('#8fd3d4'), sm(0.5, 0.78, bands + run * 0.35) * (1 - v * 0.45) * 0.92); c = mix(c, hex('#151a50'), sm(-0.45, -0.8, bands + run * 0.25) * 0.75); c = mix(c, hex('#6f4aa0'), sm(0.1, 0.6, noise(px, py, 260)) * 0.35);
      const k = 1 + (clump[i] - 0.5) * 0.3 - sm(0.05, 0, v) * 0.2 - sm(0.94, 1, v) * 0.3 + noise(px, py, 120) * 0.14; over(i, [c[0] * k, c[1] * k, c[2] * k], 1);
    });
    ink(p.b, (x) => { const at = (v) => { const L = []; for (let i = 0; i <= 120; i++) { const e = v + Math.sin(v * Math.PI) * 0.06; L.push([lerp(A[i][0], Bk[i][0], e), lerp(A[i][1], Bk[i][1], e)]); } return L; }; pull(x, at(1), swell(7, 0.1, 0.1), 0.4); pull(x, at(0), swell(6, 0.1, 0.1), 0.4); for (let k = 1; k < o.bands; k++) { const v = (k + 0.5) / o.bands - 0.012 + r.r(-0.01, 0.01), a = Math.floor(r.r(0, 30)), e = Math.floor(r.r(86, 118)); pull(x, at(v).slice(a, e), swell(r.r(1.6, 3.8), 0.3, 0.6), 0.5); } });
    // The crest: a froth, and fingers that hook the way the wave is turning.
    const dots = [], claw = (x, y, a, len, rad, bend, depth) => { const n = Math.max(6, Math.round(len / 2)); for (let i = 0; i <= n; i++) { const t = i / n; x += (Math.cos(a) * len) / n; y += (Math.sin(a) * len) / n; a += (bend / n) * (0.3 + t * 1.7); dots.push([x, y, rad * (1 - 0.74 * Math.pow(t, 0.8))]); if (depth && (i === Math.round(n * 0.38) || i === Math.round(n * 0.7))) claw(x, y, a - Math.sign(bend) * r.r(0.75, 1.1), len * (i < n / 2 ? 0.5 : 0.34), rad * 0.62, bend * 1.15, depth - 1); } };
    for (let i = Math.round(o.froth * 120); i <= 120; i++) { const t = (i / 120 - o.froth) / (1 - o.froth), a = A[Math.max(0, i - 2)], b = A[Math.min(120, i + 2)], h = Math.atan2(b[1] - a[1], b[0] - a[0]), nx = Math.cos(h + o.turn * 1.57), ny = Math.sin(h + o.turn * 1.57), R = lerp(5, 19, sm(0, 0.55, t)) * o.size;
      dots.push([A[i][0] + nx * R * 0.5 + r.r(-3, 3), A[i][1] + ny * R * 0.5 + r.r(-3, 3), R * r.r(0.55, 1.2)]); if (i % 3 === 0) dots.push([A[i][0] - nx * R * 0.45, A[i][1] - ny * R * 0.45, R * r.r(0.2, 1.05)]);
      if (i % 3 === 0 && t > 0.06) { const big = i % 9 === 0; claw(A[i][0] + nx * R * (big ? 0.9 : 0.4), A[i][1] + ny * R * (big ? 0.9 : 0.4), h + o.turn * lerp(1.3, 0.15, t) + r.r(-0.3, 0.3), lerp(20, big ? 66 : 40, sm(0, 0.7, t)) * r.r(0.8, 1.15) * o.size, R * (big ? 0.62 : 0.46), o.turn * r.r(1.2, 2.1), big ? 2 : 1); } }
    for (let k = 0; k < 9; k++) { const a = r() * TAU, d = r() * 15 * o.size; dots.push([A[118][0] + Math.cos(a) * d, A[118][1] + Math.sin(a) * d, r.r(8, 17) * o.size]); }
    foam(dots, [p.b[0] - 160, p.b[1] - 160, p.b[2] + 160, p.b[3] + 160]);
    const b2 = [0, 0, W, H]; ink(b2, (x) => { for (let k = 0; k < o.drops; k++) { const a = o.fling + r.r(-0.95, 0.95), d = 26 + Math.pow(r(), 1.2) * 210 * o.size, i = 120 - Math.floor(r() * 64), q = 0.9 + Math.pow(r(), 3.5) * 3.9; x.beginPath(); x.ellipse(A[i][0] + Math.cos(a) * d, A[i][1] + Math.sin(a) * d, q * r.r(1, 1.5), q, a, 0, TAU); x.fill(); } }, { color: hex2.foam, dry: 0, alpha: 0.95 });
  };

  wave({ seed: 47, back: [[-330, 1240], [-150, 960], [-10, 848], [102, 852], [186, 908], [220, 986]], hollow: [[640, 1240], [380, 1086], [232, 1060], [164, 1020], [160, 976], [220, 986]], bands: 10, froth: 0.42, turn: 1, size: 0.8, drops: 40, fling: -0.8 });

  // Spray first, so each fish sits in its own light; then the water its colour ran into.
  blue.spray(46, hex('#c04f9f'), 0.95); red.spray(50, hex('#4763d6'), 0.95);
  red.stain(hex('#e0607a'), 0.8, 5); blue.stain(hex('#35a7b4'), 0.75, 60);

  red.paired(0.25, 0.3, 1, 190, 20, 74, 0.5, 13, 3);
  red.paired(0.52, 0.57, -1, 150, 46, 86, 0.3, 10, 4);
  red.body();
  red.tail({ seed: 7, turn: 0.0, spread: [0.5, 0.38, 0.16, 0, -0.14, -0.34, -0.5], curl: [0.75, 0.85, 0.95, 1, 1.15, 1.35, 1.5], len: [[0, 400], [0.045, 424], [0.13, 366], [0.26, 268], [0.42, 196], [0.52, 178], [0.64, 200], [0.78, 272], [0.89, 352], [0.955, 384], [1, 362]], sway: 0.5, rays: 26 });
  red.dorsal({ seed: 9, from: 0.34, to: 0.72, side: 1, b0: 34, b1: 72, curl: 0.5, len: [92, 126, 112, 92, 74, 58, 46] });
  red.paired(0.235, 0.29, -1, 275, 34, 84, 0.5, 15, 5, { in: 0.5 }); red.paintFace();

  blue.paired(0.235, 0.28, 1, 130, 52, 84, 0.3, 11, 13);
  blue.paired(0.235, 0.28, -1, 30, 52, 84, 0.3, 11, 13);
  blue.body();
  blue.tail({ seed: 17, turn: 0.0, spread: [0.62, 0.44, 0.18, 0, -0.16, -0.38, -0.54], curl: [1.15, 1.1, 1.0, 1.0, 1.1, 1.25, 1.35], len: [[0, 372], [0.05, 396], [0.13, 330], [0.26, 240], [0.42, 176], [0.52, 160], [0.64, 190], [0.78, 272], [0.89, 372], [0.955, 410], [1, 390]], sway: 0.72, rays: 26 });
  blue.dorsal({ seed: 19, from: 0.48, to: 0.75, side: -1, b0: 38, b1: 72, curl: 0.5, len: [70, 96, 86, 72, 58, 46, 34] });
  blue.paired(0.235, 0.29, 1, 235, 56, 92, 0.25, 14, 15, { in: 0.35 }); blue.paintFace();

  // This one breaks in front of the blue fish.
  wave({ seed: 31, back: [[1900, 1240], [1740, 800], [1590, 606], [1462, 596], [1366, 664], [1316, 770]], hollow: [[900, 1240], [1130, 1052], [1296, 990], [1388, 908], [1392, 816], [1316, 770]], bands: 11, froth: 0.42, turn: -1, size: 1, drops: 60, fling: -2.5 });

  /* ================================ The cat ================================ */
  {
    const X = 874, Y = 778, q = 1.08, P = (x, y) => [X + x * q, Y + y * q], b = [X - 120, Y - 180, X + 130, Y + 40], tl = -0.3, H2 = (x, y) => P(-5 + x * Math.cos(tl) - y * Math.sin(tl), -98 + x * Math.sin(tl) + y * Math.cos(tl));
    const m = mask(b, (x) => {
      const go = (f, pts) => { x.beginPath(); x.moveTo(...f(...pts[0])); for (const c of pts.slice(1)) x.bezierCurveTo(...f(c[0], c[1]), ...f(c[2], c[3]), ...f(c[4], c[5])); x.closePath(); x.fill(); };
      // Haunches and back, then the head, tipped up to look at the moon.
      go(P, [[-38, 3], [-54, -12, -48, -40, -33, -56], [-25, -66, -23, -76, -24, -88], [-14, -98, 10, -98, 18, -86], [20, -72, 28, -64, 36, -48], [47, -28, 50, -8, 36, 4], [12, 9, -14, 9, -38, 3]]);
      go(H2, [[-27, 4], [-33, -6, -30, -17, -26, -22], [-27, -30, -25, -37, -20, -42], [-14, -38, -9, -34, -6, -30], [-1, -31, 5, -31, 9, -29], [14, -33, 19, -36, 25, -39], [28, -33, 29, -26, 26, -18], [31, -8, 28, 6, 19, 14], [8, 22, -16, 20, -27, 4]]);
      pull(x, spline([P(28, -2), P(58, 3), P(84, -4), P(95, -24), P(84, -42), P(70, -38)], 60), (t) => 14 * (1 - t * 0.45), 0.2); x.beginPath(); x.arc(...P(70, -38), 4.2, 0, TAU); x.fill();
    });
    const s = blur(m, 9, b); haze(m, 14, hex('#8f86cc'), 0.35, b);
    each(b, (i, px, py) => { if (!m[i]) return; const c = mix(hex('#1b1c52'), hex('#4b4396'), sm(0.5, 1, s[i]) * clamp(0.35 + noise(px, py, 50) + (py - Y + 60) / 160)); over(i, c, m[i]); });
  }

  /* ================================ Loose things in the air ================================ */
  /** Paint that ran: thin, uneven, a bead at the bottom. */
  const drip = (x0, y0, len, fat, color, alpha = 0.72) => { const m = mask([x0 - 20, y0 - 10, x0 + 20, y0 + len + 20], (x) => { const P = []; for (let i = 0; i <= 30; i++) P.push([x0 + noise(i * 4, x0 * 7, 90) * 3.4, y0 + (len * i) / 30]); pull(x, P, (t) => fat * (1.25 * sm(0.16, 0, t) + 0.55 + 0.25 * Math.sin(t * 9 + x0)) * (t > 0.96 ? 1.3 : 1), 0.1); const e = P.at(-1); x.beginPath(); x.ellipse(e[0], e[1], fat * 0.62, fat * 0.95, 0, 0, TAU); x.fill(); }), b = [x0 - 20, y0 - 10, x0 + 20, y0 + len + 20], s = blur(m, 2.2, b); each(b, (i, px, py) => { if (m[i]) { const k = 0.62 + 0.5 * s[i], a = alpha * sm(y0 - 4, y0 + 10, py); over(i, [color[0] * k, color[1] * k, color[2] * k], m[i] * a); } }); };
  const r = rng(99);
  for (const [fish, u, side, l, f, c] of [[red, 0.5, -1, 128, 6.5, V.ver], [red, 0.53, -1, 52, 4, V.deep], [red, 0.62, -1, 172, 7.5, V.ver], [red, 0.645, -1, 70, 4.5, V.ver], [red, 0.74, -1, 128, 6, V.ver], [red, 0.3, -1, 40, 4, V.deep], [red, 0.1, -1, 46, 4, V.ver], [blue, 0.3, 1, 60, 6.5, B.teal], [blue, 0.43, 1, 74, 7, hex('#3fb0b4')], [blue, 0.455, 1, 40, 4.5, B.teal], [blue, 0.53, 1, 110, 6.5, hex('#3fb0b4')], [blue, 0.6, 1, 84, 5, B.teal], [blue, 0.94, 1, 110, 5.5, B.teal]]) { const p = fish.edge(u, side * 0.96); drip(p[0], p[1], l, f, c); }
  for (const [x, y, rad, n, c, q] of [[1040, 210, 60, 60, V.ver, 1], [330, 330, 80, 70, V.ver, 1.1], [620, 60, 70, 50, V.orange, 1], [440, 830, 60, 60, B.teal, 1], [1380, 330, 80, 70, hex('#52c2c4'), 1], [1240, 60, 80, 50, B.aqua, 0.9], [1100, 900, 90, 60, B.teal, 1]]) flecks(r, x, y, rad, n, c, q, 0.85);
  // Gold: flung off the brush in arcs, and a few heavier splashes.
  for (const [x, y, rad, n, q] of [[1196, 440, 54, 90, 1.9], [1140, 270, 46, 50, 1.5], [362, 600, 50, 90, 1.9], [398, 720, 44, 50, 1.5], [120, 330, 60, 40, 1.5], [1480, 520, 60, 36, 1.4], [1080, 120, 50, 50, 1.5]]) flecks(r, x, y, rad, n, C.gold, q, 0.97);
  for (const [x, y, q] of [[1206, 392, 11], [1188, 420, 6], [352, 640, 12], [374, 668, 6.5], [1112, 226, 7]]) { const b = [x - 40, y - 40, x + 40, y + 40], m = ragged(mask(b, (X) => { X.beginPath(); X.ellipse(x, y, q * 1.25, q, 0.6, 0, TAU); X.fill(); }), 4, 22, x, b), t = blur(m, 4, b); each(b, (i, px, py) => { if (m[i]) { const k = 0.7 + 0.42 * t[i]; over(i, [C.gold[0] * k, C.gold[1] * k, C.gold[2] * k], m[i]); } }); }

  /** One petal, with its notch. */
  const petal = (x, y, q, a, sq, col) => { const c = Math.cos(a), n = Math.sin(a), P = (u, v) => [x + (u * c - v * sq * n) * q, y + (u * n + v * sq * c) * q], b = [x - q * 1.6, y - q * 1.6, x + q * 1.6, y + q * 1.6], form = (X) => { X.beginPath(); X.moveTo(...P(-1, 0)); X.bezierCurveTo(...P(-0.5, -0.75), ...P(0.45, -0.95), ...P(1, -0.3)); X.lineTo(...P(0.74, 0)); X.lineTo(...P(1, 0.3)); X.bezierCurveTo(...P(0.45, 0.95), ...P(-0.5, 0.75), ...P(-1, 0)); X.closePath(); };
    ink(b, (X) => { form(X); X.lineWidth = 1.9; X.stroke(); X.fill(); }, { dry: 0.5, alpha: 0.72 }); const m = mask(b, (X) => { form(X); X.fill(); }); each(b, (i, px, py) => { if (!m[i]) return; const u = ((px - x) * c + (py - y) * n) / q, k = mix(col, hex('#fdeee0'), sm(-0.8, 0.5, u + noise(px, py, 16) * 0.4)); over(i, k, m[i]); }); };
  for (const [x, y, q, a, sq] of [[92, 92, 23, 0.4, 0.9], [168, 48, 12, 1.9, 0.6], [212, 148, 14, -0.5, 0.8], [58, 214, 13, 2.4, 0.5], [132, 262, 20, 0.9, 1], [46, 372, 12, -0.9, 0.7], [160, 428, 13, 0.2, 0.5], [330, 62, 15, -0.3, 0.9], [404, 30, 10, 1.2, 0.6], [1076, 62, 16, 0.5, 0.9], [1120, 152, 11, -0.7, 0.6], [1408, 48, 14, 2.2, 0.8], [1470, 96, 24, 0.7, 1], [1526, 232, 12, -0.4, 0.5], [1444, 318, 15, 1.1, 0.9], [1520, 392, 13, 0.3, 0.7], [1416, 452, 11, -1, 0.6], [1180, 384, 13, 0.6, 0.8], [350, 560, 12, -0.6, 0.8], [1012, 40, 10, 1.6, 0.6]]) petal(x, y, q * 1.12, a, sq, [hex('#ef8fa6'), hex('#e8688f'), hex('#f3b0a4')][Math.floor(r() * 3)]);

  /* ================================ Out ================================ */
  const big = document.createElement('canvas'); big.width = w; big.height = h; const bx = big.getContext('2d'), im = bx.createImageData(w, h);
  for (let i = 0, j = 0; i < N * 3; i += 3, j += 4) { im.data[j] = IMG[i] * 255 + 0.5; im.data[j + 1] = IMG[i + 1] * 255 + 0.5; im.data[j + 2] = IMG[i + 2] * 255 + 0.5; im.data[j + 3] = 255; }
  bx.putImageData(im, 0, 0);
  const fin = document.createElement('canvas'); fin.width = W; fin.height = H; const fx = fin.getContext('2d', { alpha: false }); fx.imageSmoothingQuality = 'high'; fx.drawImage(big, 0, 0, W, H);
  const save = (type, q) => new Promise((ok) => fin.toBlob(async (b) => { const u = new Uint8Array(await b.arrayBuffer()); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); ok(btoa(s)); }, type, q));
  let q = 0.94, webp; do { q -= 0.02; webp = await save('image/webp', q); } while (webp.length * 0.75 > LIMIT && q > 0.3);
  return { webp, q, png: wantPng ? await save('image/png') : null };
}

const began = Date.now(), browser = await chromium.launch();
try {
  const page = await browser.newPage(); page.on('pageerror', (e) => console.error(e.message));
  const out = await page.evaluate(paint, { K: draft ? 1 : 2, LIMIT, wantPng: !!png }), file = Buffer.from(out.webp, 'base64');
  if (png) { mkdirSync(dirname(png), { recursive: true }); writeFileSync(png, Buffer.from(out.png, 'base64')); }
  if (!draft) { mkdirSync(dirname(OUT), { recursive: true }); writeFileSync(OUT, file); }
  console.log(`${draft ? 'draft' : OUT}: ${Math.round(file.length / 1024)} KB at quality ${out.q.toFixed(2)}, ${((Date.now() - began) / 1000).toFixed(1)} s`);
} finally { await browser.close(); }
