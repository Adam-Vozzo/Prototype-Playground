import { bays, hipOver, ROOFS, WALLS } from '../kit';
import { ground } from '../land';
import { Frame, mixHex, rng, type Mesher, type V3 } from '../mesher';
import type { Row } from '../parade';
import type { Brush, P2 } from '../section';
import { M } from '../shaders';
import type { RoofKind, Wall } from '../town';

/** A plain building on any plan without dents: walls, rows of openings on the edges anyone sees, a flat or hipped roof. */
export interface Mass {
  /** From the left end of the front as you face it, to its right end, then on round. */
  p: P2[]; h: number; y?: number;
  wall?: Wall; wc: string; trim?: string; door?: string; dark?: string;
  rc: string; rk?: RoofKind; pitch?: number; over?: number;
  /** Edge number: its rows of openings, lowest first. `y` is where each floor stands. */
  on?: Record<number, Row[]>;
}
export function mass(b: Brush, q: Mass): Frame[] {
  const n = q.p.length, mid = q.p.reduce((t, v): P2 => [t[0] + v[0] / n, t[1] + v[1] / n], [0, 0] as P2), m = b.chunks.at(...mid), wall = WALLS[q.wall ?? 'render'], trim = q.trim ?? '#efe9dc';
  const y = q.y ?? ground((q.p[0][0] + q.p[1][0]) / 2, (q.p[0][1] + q.p[1][1]) / 2), flat = q.pitch === undefined;
  const all = q.p.map((a, i) => {
    const e = q.p[(i + 1) % n], w = Math.hypot(e[0] - a[0], e[1] - a[1]), f = Frame.wall(...a, ...e, y), top = q.h + (flat ? 0.35 : 0);
    m.poly([f.at(0, -3, 0), f.at(w, -3, 0), f.at(w, top, 0), f.at(0, top, 0)], q.wc, wall, [0, -3, w, -3, w, top, 0, top]);
    if (flat) m.box(f, -0.03, top - 0.12, -0.2, w + 0.03, top + 0.04, 0.05, trim, M.PLAIN);
    for (const r of q.on?.[i] ?? []) bays(m, f, (r.from ?? 0.04) * w, (r.to ?? 0.96) * w, r.y ?? 0, r.code, { trim: r.trim ?? trim, door: q.door ?? '#43484c', dark: r.dark ?? q.dark, up: (r.y ?? 0) > 1, high: r.high, panes: r.panes ?? 1, sill: trim });
    return f;
  });
  if (flat) m.poly(q.p.map(([x, z]): V3 => [x, y + q.h, z]), q.rc, ROOFS[q.rk ?? 'flat'], undefined, [0, 1, 0]);
  else hipOver(m, new Frame(0, 0, 0, 1, 0), q.p, y + q.h, q.pitch!, q.over ?? 0.4, q.rc, ROOFS[q.rk ?? 'tile'], trim);
  b.solids.push({ p: q.p, top: y + q.h });
  return all;
}
export const long = ([ax, az]: P2, [bx, bz]: P2) => Math.hypot(bx - ax, bz - az);

/** Points a wall's thickness, or an awning's depth, outside a run of wall. */
function outside(p: P2[], o: number): P2[] {
  const n = p.slice(1).map(([x, z], i): P2 => { const u = x - p[i][0], v = z - p[i][1], l = Math.hypot(u, v); return [-v / l, u / l]; });
  return p.map(([x, z], i): P2 => { const a = n[Math.max(0, i - 1)], c = n[Math.min(n.length - 1, i)], k = o / (1 + a[0] * c[0] + a[1] * c[1]); return [x + (a[0] + c[0]) * k, z + (a[1] + c[1]) * k]; });
}
/** One awning round several walls, left to right. `ys` is the true height of its underside at each point; returns a frame along each outer edge. */
export function skirt(b: Brush, run: P2[], ys: number[], d: number, deep: number, c: string, edge: string, rods = 1.7): { f: Frame; w: number }[] {
  const out = outside(run, d), lip = outside(run, d + 0.03), under = mixHex(edge, '#8b8580', 0.35), T = (p: P2, y: number): V3 => [p[0], y, p[1]];
  const m = b.chunks.at(...run[run.length >> 1]);
  const all = run.slice(1).map((e, i) => {
    const a = run[i], [y0, y1] = [ys[i], ys[i + 1]], [p, q] = [out[i], out[i + 1]], w = long(p, q);
    m.poly([T(p, y0 + deep - 0.03), T(q, y1 + deep - 0.03), T(e, y1 + deep + 0.08), T(a, y0 + deep + 0.08)], c, M.IRON);
    m.poly([T(q, y1 + 0.05), T(p, y0 + 0.05), T(a, y0 + 0.05), T(e, y1 + 0.05)], under, M.RENDER);
    m.poly([T(lip[i], y0), T(lip[i + 1], y1), T(lip[i + 1], y1 + deep), T(lip[i], y0 + deep)], edge, M.PLAIN);
    m.poly([T(lip[i], y0 + deep), T(lip[i + 1], y1 + deep), T(p, y1 + deep), T(p, y0 + deep)], edge, M.PLAIN);
    const f = Frame.wall(...a, ...e, 0), l = long(a, e), n = Math.max(1, Math.round(l / 3.2));
    if (rods) for (let k = 0; k < n; k++) { const t = (k + 0.5) / n, y = y0 + (y1 - y0) * t; m.rod(f.at(l * t, y + deep, d - 0.15), f.at(l * t, y + deep + rods, 0.03), 0.018, 0.018, '#d9d6d0', 3); }
    return { f: Frame.wall(...lip[i], ...lip[i + 1], (y0 + y1) / 2), w };
  });
  // Its two ends.
  for (const [i, s] of [[0, 1], [run.length - 1, -1]]) { const q = [T(run[i], ys[i]), T(out[i], ys[i]), T(out[i], ys[i] + deep), T(run[i], ys[i] + deep)]; m.poly(s > 0 ? q : q.reverse(), edge, M.PLAIN); }
  return all;
}

/** A square market umbrella. */
export function umbrella(b: Brush, x: number, z: number, c: string, r = 1.35, a = 0.2) {
  const m = b.chunks.at(x, z), y = ground(x, z), tip: V3 = [x, y + 2.85, z], P = (k: number, h: number): V3 => [x + Math.cos(a + k * 0.7854) * r, y + h, z - Math.sin(a + k * 0.7854) * r];
  m.rod([x, y, z], [x, y + 2.8, z], 0.03, 0.03, '#8d8478', 5); m.rod([x, y, z], [x, y + 0.08, z], 0.3, 0.28, '#5b5a58', 8);
  for (let k = 0; k < 8; k++) { m.poly([P(k, 2.25), P(k + 1, 2.25), tip], k % 2 ? c : mixHex(c, '#ffffff', 0.25)); m.poly([P(k + 1, 2.24), P(k, 2.24), tip], mixHex(c, '#8d8272', 0.3)); m.poly([P(k, 2.05), P(k + 1, 2.05), P(k + 1, 2.25), P(k, 2.25)], c); }
}
/** A flat round plate on a wall. */
export const dot = (m: Mesher, f: Frame, x: number, y: number, z: number, r: number, c: string) => m.poly(Array.from({ length: 14 }, (_, k): V3 => f.at(x + Math.cos(k * 0.4488) * r, y + Math.sin(k * 0.4488) * r, z)), c);
/** White scribbles all over a dark shopfront. */
export function scribble(m: Mesher, f: Frame, x0: number, x1: number, y0: number, y1: number, z: number, n: number, seed: number) {
  const r = rng(seed);
  for (let i = 0; i < n; i++) {
    let a = r() * 6.28, x = x0 + 0.1 + r() * (x1 - x0 - 0.2), y = y0 + 0.1 + r() * (y1 - y0 - 0.2);
    for (let k = 0; k < 4; k++) {
      const u = Math.min(x1, Math.max(x0, x + Math.cos(a) * 0.13)), v = Math.min(y1, Math.max(y0, y + Math.sin(a) * 0.13)), l = Math.hypot(u - x, v - y) || 1, p = (-(v - y) / l) * 0.022, q = ((u - x) / l) * 0.022;
      m.poly([f.at(x - p, y - q, z), f.at(u - p, v - q, z), f.at(u + p, v + q, z), f.at(x + p, y + q, z)], '#e9e6de');
      a += (r() - 0.35) * 1.9; x = u; y = v;
    }
  }
}
