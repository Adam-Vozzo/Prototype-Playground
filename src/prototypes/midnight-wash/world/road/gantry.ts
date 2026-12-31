import { FORK_RUN, type Leg } from '../../core/leg';
import { hash, Rng } from '../../core/rng';
import { K, type Brush } from '../../paint/mesher';
import type { ChunkCtx } from '../chunk';
import { digit, signs, type Uv } from '../signs';
import { PAINT } from './edges';
import { quiet } from './isle';
import { board, cut, decal, post, put, tube, type Cut } from './kit';
import { crossings, hillSide, wallHeight } from './layout';

const POST: Brush = { color: [0.5, 0.54, 0.58], kind: K.STEEL }, BACK: Brush = { color: [0.3, 0.33, 0.36], kind: K.METAL };
const LIT = (glow: number): Brush => ({ color: [1, 1, 1], kind: K.SIGN, glow });

/** Legs and a lattice beam across the road. */
function truss(c: ChunkCtx, q: Cut, h0: number, h1: number): void {
  const m = c.solid, o = q.half + 0.62;
  for (const side of [-1, 1]) { tube(m, q, [[side * o, 0, 0.35], [side * o, h1 + 0.25, 0.35]], 0.2, 0.17, POST, 6); post(m, q, side * o, 0, 0.75, 0.5, 0.75, PAINT.concrete, 0.35); }
  for (const h of [h0, h1]) for (const ds of [0.1, 0.65]) tube(m, q, [[-o, h, ds], [o, h, ds]], 0.075, 0.075, POST, 4);
  const n = Math.round((o * 2) / 1.7); for (let i = 0; i < n; i++) { const a = -o + (2 * o * i) / n, b = -o + (2 * o * (i + 1)) / n; tube(m, q, [[a, i % 2 ? h1 : h0, 0.65], [b, i % 2 ? h0 : h1, 0.65]], 0.04, 0.04, POST, 3); }
}
/** One green panel: name above; what's down there and which way below. Centre d, bottom h, width w; height is 2/3 of that. */
function panel(c: ChunkCtx, q: Cut, next: Leg, way: Uv, d: number, h: number, w: number): void {
  const m = c.solid, S = signs(), u = w / 3, b = 0.09, ds = -0.24, lit = LIT(0.62);
  m.use(BACK); { const [x, y, z] = put(q, d, h - b, 0.02); m.near(q.s, 98, h).box(x, y, z, q.heading, w + b * 2, u * 2 + b * 2, 0.3); }
  m.use(LIT(0.8)); const W = S.uv('white');
  for (const [x0, y0, x1, y1] of [[-w / 2 - b, -b, w / 2 + b, 0], [-w / 2 - b, u * 2, w / 2 + b, u * 2 + b], [-w / 2 - b, 0, -w / 2, u * 2], [w / 2, 0, w / 2 + b, u * 2]] as const) board(m, q, d + x0, h + y0, d + x1, h + y1, W, ds);
  m.use(lit); board(m, q, d - w / 2, h + u, d + w / 2, h + u * 2, S.name(next.spec.sign), ds);
  // The arrow sits on the side it points to.
  const left = next.offset < 0, k = S.uv(`kind:${next.spec.kind}`);
  board(m, q, d - w / 2 + (left ? u : 0), h, d + w / 2 - (left ? 0 : u), h + u, k, ds); board(m, q, left ? d - w / 2 : d + w / 2 - u, h, left ? d - w / 2 + u : d + w / 2, h + u, way, ds);
  // Lamps on arms below, shining up at it.
  for (const x of [-0.3, 0.3]) { tube(m, q, [[d + x * w, h - 0.25, 0], [d + x * w, h - 0.42, -1.1]], 0.03, 0.03, POST, 3); post(m, q, d + x * w, h - 0.48, 0.5, 0.12, 0.2, BACK, -1.15); }
}

/** All lettering beside and above the road on this stretch. */
export function furniture(c: ChunkCtx): void {
  const { leg, from, to, solid: m, glows } = c, L = leg.length, S = signs(), place = leg.spec.place, fast = place === 'bayshore' || place === 'inner';
  const here = (s: number): boolean => s >= from && s < to && s < L;
  const busy = (s: number): boolean => quiet(leg, s) || leg.inTunnel(s - 5) || leg.inTunnel(s + 5) || crossings(leg).some((k) => Math.abs(k.s - s) < 26);
  const stand = (s: number, side: -1 | 1, key: string, w: number, h: number, low: number, glow = 0.12, flip = false): void => {
    const q = cut(leg, s), d = side * (q.half + 0.45 + w / 2), [u0, v0, u1, v1] = S.uv(key);
    tube(m, q, [[d, -0.6, 0.06], [d, low + h, 0.06]], 0.05, 0.05, POST, 4);
    m.use(LIT(glow)); board(m, q, d - w / 2, low, d + w / 2, low + h, flip ? [u1, v0, u0, v1] : [u0, v0, u1, v1], -0.02);
  };

  // ── The fork: told at 500 m, again at 250, then over the split itself.
  if (leg.next.length > 1) {
    const [a, b] = leg.next as [Leg, Leg];
    for (const [at, tag] of [[500, '500m'], [250, '250m'], [16, '']] as const) {
      const s = L - at; if (!here(s) || leg.inTunnel(s)) continue;
      const q = cut(leg, s), last = !tag, w = last ? Math.min(9.6, q.half * 0.74) : Math.min(9.2, q.half * 1.12), d = last ? q.half * 0.56 : w / 2 + 0.2, low = 5.5;
      truss(c, q, low + 0.6, low + (w * 2) / 3 - 0.5);
      panel(c, q, a, S.uv(`way:${tag}L`), -d, low, w); panel(c, q, b, S.uv(`way:${tag}R`), d, low, w);
      if (!last) { m.use(LIT(0.7)); board(m, q, -2, low + (w * 2) / 3 + 0.25, 2, low + (w * 2) / 3 + 0.92, S.uv('exit'), -0.24); }
    }
    // Arrows on the tarmac: which side each lane feeds.
    m.use({ color: [0.82, 0.82, 0.78], kind: K.DECAL });
    for (const back of [420, 330, 205, 130, 70]) { const s = L - back; if (!here(s)) continue; const half = leg.at(s).half, k = (half - leg.half) / Math.max(0.1, leg.at(L).half - leg.half), d = (leg.half * 0.5) * (1 - k) + leg.next[1]!.offset * k; decal(m, leg, s, 5.4, -d, 1.75, S.uv('paint:left')); decal(m, leg, s, 5.4, d, 1.75, S.uv('paint:right')); }
  }

  // ── Speed limits, kilometres, warnings.
  const limit = place === 'bayshore' ? '80' : place === 'inner' ? '60' : place === 'coast' ? '50' : '40';
  for (let s = 180; s < L - 600; s += 640) if (here(s) && !busy(s)) { if (fast) for (const side of [-1, 1] as const) stand(s, side, `limit:${limit}`, 1.1, 1.1, 2.5, 0.2); else { stand(s, -1, `limit:${limit}`, 0.8, 0.8, 2.1, 0.14); } }
  for (let s = 100; s < L; s += 100) if (here(s) && !leg.inTunnel(s) && !(leg.twin && s < 200)) {
    const q = cut(leg, s), km = Math.round((leg.start + s) / 100), d = -(q.half + 0.72), text = [Math.floor(km / 100) % 10, Math.floor(km / 10) % 10, km % 10], w = 0.2;
    tube(m, q, [[d, -0.4, 0.05], [d, 1.62, 0.05]], 0.035, 0.035, POST, 3); m.use(LIT(0.12)); text.forEach((n, i) => board(m, q, d - w / 2, 1.5 - i * 0.3, d + w / 2, 1.78 - i * 0.3 + 0.02, digit(n), -0.02));
  }
  // ── Bends: chevrons round the outside, a warning before the sharp ones, and mirrors on the mountain.
  const sharp = place === 'touge' ? 1 / 105 : place === 'inner' ? 1 / 260 : place === 'coast' ? 1 / 300 : 1 / 900, gap = place === 'touge' ? 8 : place === 'bayshore' ? 32 : 16, size = fast ? 0.95 : 0.72;
  const calm = L - (leg.next.length > 1 ? FORK_RUN + 20 : 60);
  for (let i = Math.ceil(from / gap); i * gap < to; i++) {
    const s = i * gap; if (s < 60 || s > calm || leg.inTunnel(s)) continue;
    const q = cut(leg, s), k = Math.abs(q.curv); if (k < sharp) continue;
    const side = q.curv > 0 ? -1 : 1, wall = place === 'touge' && side === hillSide(leg), d = side * (q.half + (wall ? -0.02 : 0.3)), low = wall ? Math.min(1.0, wallHeight(leg, s) + 0.1) : fast ? 1.15 : 0.95, [u0, v0, u1, v1] = S.uv('chevron');
    if (!wall) post(m, q, d, 0.3, 0.07, low + size - 0.3, 0.05, POST, 0.05);
    m.use(LIT(0.16)); board(m, q, d - size / 2, low, d + size / 2, low + size, side < 0 ? [u0, v0, u1, v1] : [u1, v0, u0, v1], -0.03);
  }
  for (let s = Math.ceil(from / 10) * 10; s < to; s += 10) {
    if (s < 90 || s > calm - 60) continue;
    const a = Math.abs(leg.at(s + 50).curv), b = Math.abs(leg.at(s + 60).curv), peak = Math.abs(leg.at(s).curv) >= Math.abs(leg.at(s - 10).curv) && Math.abs(leg.at(s).curv) > Math.abs(leg.at(s + 10).curv);
    if (a < sharp * 1.25 && b >= sharp * 1.25 && !busy(s)) {
      stand(s, -1, 'warn:curve', 1, 1, 1.9, 0.14);
      if (place === 'touge') { m.use({ color: [0.82, 0.82, 0.78], kind: K.DECAL }); decal(m, leg, s + 6, 6.6, leg.lane(0), 2.3, S.uv('paint:slow')); }
    }
    if (place === 'touge' && peak && Math.abs(leg.at(s).curv) > 1 / 80) mirror(c, cut(leg, s), leg.at(s).curv > 0 ? -1 : 1);
  }
  // ── Odd ones, a few per leg.
  const rng = new Rng(leg.spec.seed ^ 0x99), extra = place === 'touge' ? ['warn:deer', 'place:pass', 'warn:rocks', 'warn:deer'] : place === 'coast' ? ['place:sea', 'place:tsunami', 'warn:deer'] : [];
  extra.forEach((key, i) => { const s = 150 + ((L - 700) * (i + rng.next() * 0.7)) / extra.length; if (here(s) && !busy(s)) { const big = key.startsWith('place'); stand(s, -1, key, big ? 2.6 : 1, big ? 1.19 : 1, big ? 1.8 : 1.9, big ? 0.3 : 0.14); } });
  if (!fast) for (let s = 260; s < L - 500; s += 520) if (here(s) && !leg.inTunnel(s)) { m.use({ color: [0.85, 0.44, 0.1], kind: K.DECAL }); decal(m, leg, s, 5, leg.lane(0), 1.8, S.uv(`paint:${limit === '50' ? '40' : limit}`)); }

  // ── Message boards in amber lamps.
  if (fast) for (const u of [0.3, 0.62]) {
    const s = Math.round((L * u) / 10) * 10 + 5; if (!here(s) || busy(s) || s > L - 640) continue;
    const w = leg.spec.weather, key = w.fog > 0.4 ? 'fog' : w.rain > 0.4 ? 'rain' : u < 0.5 && w.wet > 0.3 ? 'wet' : (['sleep', 'clear', 'night'] as const)[hash('vms', leg.spec.seed + (u > 0.5 ? 1 : 0)) % 3]!;
    const q = cut(leg, s), W = Math.min(6.4, q.half * 1.05), H = W * 0.375, low = 5.6, d = -q.half + W / 2 + 0.7, o = -(q.half + 0.62);
    tube(m, q, [[o, 0, 0.3], [o, low + H, 0.3]], 0.2, 0.16, POST, 6); for (const h of [low + 0.4, low + H - 0.4]) tube(m, q, [[o, h, 0.3], [d + W / 2, h, 0.3]], 0.07, 0.07, POST, 4);
    m.use(BACK); { const [x, y, z] = put(q, d, low - 0.12, 0.1); m.near(s, 98, low).box(x, y, z, q.heading, W + 0.3, H + 0.24, 0.4); }
    m.use(LIT(1)); board(m, q, d - W / 2, low, d + W / 2, low + H, S.uv(`vms:${key}`), -0.12); glows.add(put(q, d, low + H * 0.6, -0.5), [0.5, 0.26, 0.06], W * 0.42, 0.7);
  }
}

/** An orange pole with a round convex mirror, turned to face the bend. */
function mirror(c: ChunkCtx, q: Cut, side: -1 | 1): void {
  const m = c.solid, d = side * (q.half + 0.65), O: Brush = { color: [0.95, 0.4, 0.06], kind: K.METAL }, h = Math.max(2.5, side === hillSide(c.leg) ? wallHeight(c.leg, q.s) + 0.9 : 0);
  tube(m, q, [[d, -0.4, 0], [d, h + 0.75, 0]], 0.06, 0.06, O, 5);
  const N = 12, r = 0.48, dish = (rad: number, ds: number): [number, number, number][] => Array.from({ length: N + 1 }, (_, i) => [d + Math.cos((i / N) * 6.283) * rad, h + Math.sin((i / N) * 6.283) * rad, ds]);
  const a = dish(r, -0.1), b = dish(r + 0.09, -0.12), z = dish(r + 0.09, 0.02);
  m.near(q.s, d, h);
  for (let i = 0; i < N; i++) {
    const P = (v: [number, number, number]): number[] => put(q, v[0], v[1], v[2]);
    // Two tones, like the sky over a dark road.
    m.use({ color: i < N / 2 ? [0.6, 0.72, 0.92] : [0.16, 0.18, 0.28], glow: i < N / 2 ? 0.16 : 0 }); m.quad(P([d, h - 0.06, -0.16]), P(a[i]!), P(a[i + 1]!), P(a[i + 1]!));
    m.use(O); m.quad(P(a[i]!), P(b[i]!), P(b[i + 1]!), P(a[i + 1]!)); m.quad(P(b[i]!), P(z[i]!), P(z[i + 1]!), P(b[i + 1]!));
  }
  tube(m, q, [[d, h + r + 0.05, 0.1], [d, h + r + 0.2, -0.35]], 0.12, 0.16, O, 4);
  c.glows.add(put(q, d, h + 0.12, -0.2), [0.9, 0.9, 0.8], 0.22, -1);
}
