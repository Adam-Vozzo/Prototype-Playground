import { LAMPS, type Leg } from '../../core/leg';
import { Rng, hash, lerp, smooth } from '../../core/rng';
import { landmarks, quarter } from '../places/inner';

/**
 * Where the road's own structure is, so scenery can stand beside it. Pure sums: no meshes, safe to call from anywhere.
 * "Out" is metres beyond the barrier, i.e. |d| - leg.at(s).half. The barrier face is at out = 0.
 *
 * - bayshore, inner: a viaduct. The deck's edge is at out = 1, its underside at h = -2.2, and piers go down from there. Ground or water
 *   belongs to the place, at h = -14 or so. Bayshore also has the opposite carriageway on its right.
 * - touge: one side is a bank with a retaining wall, the other a drop with a guardrail. See hillSide() and wallHeight().
 * - coast: one side is the sea (white parapet, sea wall down to h = -5, wave blocks out to 13), the other is land.
 * - Tunnels: the bore and the mound of earth over it are the road's, out to 36. Plant things on it if you like: moundHeight().
 */

/** Metres out from the barrier the road needs for itself at s. Keep scenery beyond this. */
export function verge(leg: Leg, s: number, side: -1 | 1): number {
  if (leg.inTunnel(s)) return 36;
  switch (leg.spec.place) {
    case 'bayshore': return side > 0 ? (opposite(leg, s) ? 19 : 3) : 3;
    case 'inner': return 3;
    case 'touge': return 1.3;
    case 'coast': return side === seaSide(leg) ? 13 : 1.3;
  }
}

const spans = new WeakMap<Leg, [number, number][]>();
/** Where the opposite carriageway of the Bayshore line runs. It hides behind a sound wall near forks, joins and tunnels (see veiled). */
export function oppositeSpans(leg: Leg): [number, number][] {
  let out = spans.get(leg);
  if (out) return out;
  spans.set(leg, (out = []));
  if (leg.spec.place !== 'bayshore') return out;
  let from = leg.offset < 0 ? 340 : leg.from ? 100 : -1;
  for (const [a, b] of [...leg.spec.tunnels, [leg.length, 0] as [number, number]].sort((p, q) => p[0] - q[0])) { if (a - 90 > from + 200) out.push([from, a - 90]); from = b + 90; }
  return out;
}
export const opposite = (leg: Leg, s: number): boolean => oppositeSpans(leg).some(([a, b]) => s >= a && s <= b);
/** A low wall on the median hides each end of the opposite carriageway. */
export const veiled = (leg: Leg, s: number): boolean => oppositeSpans(leg).some(([a, b]) => (s > a - 95 && s < a + 20) || (s > b - 150 && s < b + 10));

/** Touge: which side the mountain rises on. At a fork it's the outside of each branch, so the wedge between stays open. */
export const hillSide = (leg: Leg): -1 | 1 => (leg.offset ? (leg.offset < 0 ? -1 : 1) : hash('hill', leg.spec.seed) & 1 ? 1 : -1);
/** Coast: which side the sea is on. Also the outside of a fork. */
export const seaSide = (leg: Leg): -1 | 1 => leg.sea;

const curves = new WeakMap<Leg, { a: number; b: number; side: -1 | 1 }[]>();
/** The bends of a leg worth looking out of, each with its outside: what stands there is where the road points you, so nothing solid should stand in front of it. */
export function outsides(leg: Leg): { a: number; b: number; side: -1 | 1 }[] {
  let out = curves.get(leg); if (out) return out; curves.set(leg, (out = []));
  const least = leg.spec.place === 'touge' ? 1 / 260 : 1 / 620;
  for (const { s, len, k } of [...leg.line.bends].sort((p, q) => p.s - q.s)) {
    if (Math.abs(k) < least || len < 30) continue; const side = k > 0 ? -1 : 1, a = Math.max(leg.offset ? 420 : 200, s - 30), b = Math.min(leg.length - 320, s + len), last = out.at(-1); if (b - a < 40 || leg.spec.tunnels.some(([p, q]) => a < q + 20 && b > p - 20)) continue;
    if (last && last.side === side && a - last.b < 50) last.b = Math.max(last.b, b); else out.push({ a: last ? Math.max(a, last.b) : a, b, side });
  }
  return out;
}
/** Coast: the sea wall gives way to a rail, so the water comes right up to the road. */
export const railed = (leg: Leg, s: number): boolean => { const sea = seaSide(leg); return outsides(leg).some((o) => o.side === sea && s > o.a && s < o.b); };

/** Touge: height of the retaining wall on the hill side, whose face is at out = 0. Ground behind it starts at this height, at out = 0.5. */
export function wallHeight(leg: Leg, s: number): number {
  const seed = leg.spec.seed % 997, w = (f: number, p: number): number => Math.sin(s * f + p + seed);
  const own = 0.9 + 3.6 * smooth(0.1, 0.75, w(0.021, 0) * 0.6 + w(0.0083, 2.1) * 0.6); if (own < 0.95) return own;
  // Knee-high round the outside of a bend: you look over it, up into the trees.
  const hill = hillSide(leg); let low = 0; for (const o of outsides(leg)) if (o.side === hill && s > o.a - 45 && s < o.b + 45) low = Math.max(low, smooth(o.a - 45, o.a, s) * (1 - smooth(o.b, o.b + 45, s)));
  return lerp(own, 0.9, low);
}

/** Height of the ground over a tunnel, `out` metres from its wall. */
export const moundHeight = (out: number): number => (out < 4 ? 10.5 : out < 16 ? 10.5 - (out - 4) * 0.3 : 6.9 - (out - 16) * 1.05);

/** Inner loop: another expressway passes over (h > 0) or under. */
export interface Crossing { s: number; /** Its direction relative to ours. */ angle: number; /** Height of its deck above our road. */ h: number; /** Half its width. */ half: number }
/** How far it's drawn each way from where it meets ours. */
export const REACH = 132;
/** A point of it in the world: t metres along, o to its right, h over our road where they meet. And which way it heads there. */
export function crossing(leg: Leg, x: Crossing): { at(t: number, o: number, h: number): [number, number, number]; heading(t: number): number } {
  const { x: X, y, z: Z, heading } = leg.at(x.s), a = heading + x.angle, bend = new Rng(Math.round(x.s * 31) ^ leg.spec.seed).range(-1, 1) / 900, turned = (t: number): number => a + bend * t * 2;
  return { heading: turned, at: (t, o, h) => { const g = turned(t), u = a + bend * t; return [X + Math.sin(u) * t + Math.cos(g) * o, y + h + (Math.abs(t) / REACH) ** 2 * (x.h > 0 ? 1.4 : -1.2), Z - Math.cos(u) * t + Math.sin(g) * o]; } };
}
/** How high the road is that a thing of radius r would stand in at p: in its lanes, or the ones coming the other way. Null if it's in nobody's. */
export function inRoad(roads: readonly Leg[], near: number, p: readonly number[], r: number): number | null {
  for (const l of roads) for (let s = Math.max(0, near - 200); s < Math.min(l.length, near + 200); s += 4) {
    const f = l.at(s), dx = p[0]! - f.x, dz = p[2]! - f.z, sin = Math.sin(f.heading), cos = Math.cos(f.heading); if (Math.abs(dx * sin - dz * cos) > 2.4) continue;
    const d = dx * cos + dz * sin, { half, y } = f; if (Math.abs(d) < half + verge(l, s, d < 0 ? -1 : 1) + r) return y;
  }
  return null;
}
const cache = new WeakMap<Leg, Crossing[]>();
export function crossings(leg: Leg): Crossing[] {
  let out = cache.get(leg);
  if (out) return out;
  cache.set(leg, (out = []));
  if (leg.spec.place !== 'inner') return out;
  const rng = new Rng(leg.spec.seed ^ 0x3c3c);
  for (let s = rng.range(240, 420); s < leg.length - 620; s += rng.range(260, 520)) {
    if (leg.spec.tunnels.some(([a, b]) => s > a - 90 && s < b + 90)) continue;
    const over = rng.chance(0.72);
    out.push({ s, angle: rng.sign() * rng.range(0.75, 1.45), h: over ? rng.range(7.6, 9.4) : -rng.range(6.5, 7.5), half: rng.range(4.2, 5.4) });
  }
  // Just after a fork the other way out may be right at the height of its deck: no crossing there.
  const other = leg.twin; if (other) cache.set(leg, (out = out.filter((x) => { const q = crossing(leg, x); for (let t = -REACH; t <= REACH; t += 6) { const p = q.at(t, 0, x.h), y = inRoad([other], x.s, p, x.half); if (y !== null && p[1] + 1 > y && p[1] - 1.5 < y + 5) return false; } return true; })));
  return out;
}

/** True if a thing of radius r at (s, d) would stand in a crossing road, the opposite carriageway or the road itself. */
export function roadTakes(leg: Leg, s: number, d: number, r = 0): boolean {
  const side = d < 0 ? -1 : 1;
  if (Math.abs(d) - leg.at(s).half < verge(leg, s, side) + r) return true;
  for (const c of crossings(leg)) {
    if (Math.abs(s - c.s) > 160) continue;
    // Distance from the crossing road's centre line, taking ours as straight nearby.
    const across = Math.abs((s - c.s) * Math.sin(c.angle) - d * Math.cos(c.angle));
    if (across < c.half + 1.5 + r) return true;
  }
  return false;
}

/** Short sound walls of clear panels on the Inner loop, now and then: only beside offices and homes, never before a landmark or an open view. */
const screens = new WeakMap<Leg, { a: number; b: number; side: -1 | 1 }[]>();
function clearWalls(leg: Leg): { a: number; b: number; side: -1 | 1 }[] {
  let out = screens.get(leg); if (out) return out; screens.set(leg, (out = []));
  if (leg.spec.place !== 'inner') return out;
  for (let i = 2; (i + 1) * 160 < leg.length - 480; i++) for (const side of [-1, 1] as const) {
    const h = hash(`wall${i}${side}`, leg.spec.seed), a = i * 160 + 30 + (h >> 8) % 60, b = a + 44, q = quarter(leg, i, side);
    if (h % 100 >= 26 || (q !== 'offices' && q !== 'homes') || out.some((w) => a - w.b < 260)) continue;
    if (leg.spec.tunnels.some(([t0, t1]) => b > t0 - 40 && a < t1 + 40) || crossings(leg).some((c) => c.s > a - 60 && c.s < b + 60) || landmarks(leg).some((l) => l.s > a - 40 && l.s < b + 230)) continue;
    out.push({ a, b, side });
  }
  return out;
}
/** What stands on the barrier: nothing, a low wall you can see over (the ends of the opposite carriageway), or a tall clear one. */
export function walled(leg: Leg, s: number, side: -1 | 1): 'low' | 'clear' | null {
  if (leg.inTunnel(s)) return null;
  if (side > 0 && veiled(leg, s)) return 'low';
  return clearWalls(leg).some((w) => w.side === side && s > w.a && s < w.b) ? 'clear' : null;
}
/** Every place along the leg where what stands beside the road may change: a cross-section has to fall there. */
export function changes(leg: Leg): number[] {
  const out: number[] = [];
  for (const [a, b] of oppositeSpans(leg)) out.push(a - 95, a, a + 20, b - 150, b, b + 10);
  for (const [a, b] of leg.spec.tunnels) out.push(a, b);
  for (const w of clearWalls(leg)) out.push(w.a, w.b);
  if (leg.spec.place === 'coast') for (const o of outsides(leg)) if (o.side === seaSide(leg)) out.push(o.a, o.b);
  return out;
}

// ── The green panels that say where a fork goes, and the air that has to stay clear in front of them.
/** One pair: metres along, how far out the middle of each is, bottom edge, width (two thirds of that high), and from how far off you can count on reading it. */
export interface Panels { s: number; tag: '500m' | '250m' | ''; d: number; low: number; w: number; reach: number }
/** Air to leave empty across the road at one place: from d0 to d1 (right is positive, measured from the middle), h0 to h1 above the road. */
export interface Clear { d0: number; d1: number; h0: number; h1: number }
interface Hung { next: readonly Leg[]; list: Panels[]; view: (Clear | null)[] | null }
const hung = new WeakMap<Leg, Hung>(), EVERY = 4;
function hang(leg: Leg): Hung {
  let e = hung.get(leg); if (e && e.next === leg.next) return e;
  const gap = LAMPS[leg.spec.place].gap, list: Panels[] = [];
  if (leg.next.length > 1) for (const [at, tag, reach] of [[500, '500m', 120], [250, '250m', 120], [16, '', 234]] as const) {
    // All but the last go where the road up to them is straightest, within a fifth of what they say (the first at most 40 m further out than it says), and just before a lamp: one close in front hangs right across the writing.
    let s = leg.length - at, best = 1e9; const room = at === 500 ? 100 : Math.max(gap * 0.5, 34);
    if (tag) for (let i = Math.ceil((at === 500 ? s - 40 : s - room) / gap), mid = s; i * gap <= mid + room; i++) {
      const q = i * gap - 1.5; if (leg.inTunnel(q)) continue; const a = leg.at(q - 120), ax = a.x, az = a.z, b = leg.at(q), bx = b.x, bz = b.z; let off = 0;
      for (const k of [0.25, 0.5, 0.75]) { const m = leg.at(q - 120 * (1 - k)); off = Math.max(off, Math.abs((m.x - ax - (bx - ax) * k) * Math.cos(m.heading) + (m.z - az - (bz - az) * k) * Math.sin(m.heading))); }
      const cost = off + Math.abs(q - mid) * (at === 500 ? 0.012 : 0.03); if (cost < best) { best = cost; s = q; }
    }
    if (leg.inTunnel(s)) continue; const half = leg.at(s).half, w = tag ? Math.min(9.2, half) : Math.min(9.6, half * 0.74); list.push({ s, tag, w, d: tag ? w / 2 + 0.2 : half * 0.56, low: 5.5, reach });
  }
  hung.set(leg, (e = { next: leg.next, list, view: null })); return e;
}
export const panels = (leg: Leg): readonly Panels[] => hang(leg).list;
/** What the view to the next panels needs at s, or null. Trees, poles, lamps, shop signs: keep all of it out of here, leaves included. Worked out once a road. */
export function clearView(leg: Leg, s: number): Clear | null {
  const e = hang(leg); if (!e.list.length) return null;
  if (!e.view) {
    const view: (Clear | null)[] = (e.view = new Array<Clear | null>(Math.ceil(leg.length / EVERY) + 1).fill(null)), P = (q: number, d: number, h: number): number[] => { const f = leg.at(q); return [f.x + Math.cos(f.heading) * d, f.y - f.bank * d + h, f.z + Math.sin(f.heading) * d]; };
    for (const g of e.list) for (let back = g.reach; back > 20; back -= 15) for (const lane of [-0.55, 0.55]) {
      const a = P(g.s - back, lane * leg.at(g.s - back).half, 2.2), o = g.d + g.w / 2;
      for (const d of [-o, o]) for (const h of [g.low, g.low + (g.w * 2) / 3]) {
        const b = P(g.s, d, h);
        for (let i = Math.ceil((g.s - back) / EVERY); i * EVERY < g.s; i++) {
          const f = leg.at(i * EVERY), c = Math.cos(f.heading), n = Math.sin(f.heading), pa = (a[0]! - f.x) * n - (a[2]! - f.z) * c, pb = (b[0]! - f.x) * n - (b[2]! - f.z) * c, t = Math.abs(pb - pa) < 1e-3 ? 0 : Math.min(1, Math.max(0, -pa / (pb - pa)));
          const d1 = (a[0]! + (b[0]! - a[0]!) * t - f.x) * c + (a[2]! + (b[2]! - a[2]!) * t - f.z) * n, h1 = a[1]! + (b[1]! - a[1]!) * t - f.y, v = view[i];
          if (!v) view[i] = { d0: d1, d1, h0: h1, h1 }; else { v.d0 = Math.min(v.d0, d1); v.d1 = Math.max(v.d1, d1); v.h0 = Math.min(v.h0, h1); v.h1 = Math.max(v.h1, h1); }
        }
      }
    }
  }
  return e.view[Math.round(s / EVERY)] ?? null;
}
