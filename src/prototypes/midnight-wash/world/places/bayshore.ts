import { lerp } from '../../core/rng';
import type { Leg } from '../../core/leg';
import type { Rgb } from '../../core/types';
import { K } from '../../paint/mesher';
import type { Dresser } from '../chunk';
import { DRY as QUAY, bridgeSpan, crane, containers, ferrisWheel, gasHolders, monorail, pines, refinery, shed, ship } from './bayshore-buildings';
import { dressSight, sights } from './bayshore-moments';
import { SEA, SODIUM, STEEL, Site, fixed, shade } from './inner-kit';

/**
 * 湾岸線: a wide road on legs in the bay. Mostly water and air. Every 320 m one side (seldom both) comes ashore: a container terminal, sheds with numbers,
 * a refinery, gas holders, a park with a wheel, or only pines. Once or twice a leg the road climbs onto a great bridge.
 */
type Shore = 'sea' | 'boxes' | 'sheds' | 'refinery' | 'holders' | 'park' | 'ships' | 'pines';
const PAIRS: [Shore, Shore][] = [['sea', 'boxes'], ['ships', 'refinery'], ['park', 'sea'], ['sea', 'sheds'], ['boxes', 'sea'], ['ships', 'holders'], ['pines', 'boxes'], ['refinery', 'sea'], ['sea', 'pines']];
export const ZONE = 320;
/** The middle of each great bridge, and how far its cables reach. */
export const REACH = 230;
const spans = new WeakMap<Leg, number[]>();
export function bridges(leg: Leg): number[] {
  let out = spans.get(leg); if (out) return out; spans.set(leg, (out = []));
  for (let s = 620 + fixed(leg, 'bridge', 0) * 380; s < leg.length - 620; s += 1150 + fixed(leg, 'bridge', out.length + 1) * 500) if (!leg.spec.tunnels.some(([a, b]) => s > a - 420 && s < b + 420) && s > 420) out.push(s);
  return out;
}
export function shoreAt(leg: Leg, s: number, side: -1 | 1): Shore {
  if (bridges(leg).some((b) => Math.abs(b - s) < REACH + 60)) return Math.abs(s % 640) < 320 ? 'ships' : 'sea';
  const z = Math.max(0, Math.floor(s / ZONE)), at = Math.floor(fixed(leg, 'shore', 0) * 9), step = [1, 2, 4, 5][Math.floor(fixed(leg, 'shore', 1) * 4)]!, p = PAIRS[(at + z * step) % 9]!;
  return side < 0 ? p[0] : p[1];
}
const DRY = new Set<Shore>(['boxes', 'sheds', 'refinery', 'holders', 'park', 'pines']);

export const dressBayshore: Dresser = function* (ctx) {
  const site = new Site(ctx), { leg, from, to } = ctx, r = site.rng;
  const small = sights(leg), alone = (s: number, side: number): boolean => !small.some((p) => p.side === side && Math.abs(p.s - s) < 100);
  water(site); yield;
  for (const side of [-1, 1] as const) for (let s0 = from; s0 < to; s0 += 80) {
    const s1 = Math.min(to, s0 + 80), mid = (s0 + s1) / 2, what = shoreAt(leg, mid, side); if (leg.inTunnel(mid)) continue;
    const near = side > 0 ? 21 : 5; // the opposite carriageway is on the right
    if (DRY.has(what)) {
      const deep = what === 'refinery' ? 210 : what === 'pines' ? 60 : 150, before = s0 > 0 && DRY.has(shoreAt(leg, s0 - 1, side)), after = s1 < leg.length && DRY.has(shoreAt(leg, s1 + 1, side)); // at a join the quay always gets its end wall
      if (!land(site, side, s0, s1, deep, !before, !after)) continue;
      const lot = (e: number, d: number): ReturnType<Site['lot']> => site.lot(mid + e, side * (leg.at(mid + e).half + near + d), side), half = (s1 - s0) / 2;
      yield; if (what === 'boxes') yield* containers(site, lot, half, r); else if (what === 'sheds') yield* shed(site, lot, half, r, painted(leg, s0, side) ? site.signs.mural[painted(leg, s0, side) === 1 ? 8 : 9]! : null); else if (what === 'refinery') yield* refinery(site, lot, half, r, Math.floor(s0 / 80) % 4 === 1); else if (what === 'holders') gasHolders(site, lot, half, s0 % ZONE < 160, r); else yield* pines(site, lot, half, what === 'park' ? 0.55 : 1, r); yield;
      if (what === 'boxes' && s0 % 160 === 0) crane(site, lot(r.range(8, 30), side < 0 ? 118 : 100), 0, 0, r);
      if (what === 'park' && Math.floor(s0 / 80) % 4 === 2) ferrisWheel(site, lot(0, 74), 0, 0, r);
      masts(lot, what, r); yield;
    } else if (what === 'ships' && Math.floor(s0 / 80) % 3 === 1 && alone(mid, side)) ship(site, site.lot(mid, side * (leg.at(mid).half + near + r.range(90, 260)), side, r.range(-0.7, 0.7)), r);
    else if (alone(mid, side) && r.chance(0.35)) buoy(site, mid, side, near + r.range(20, 120));
  }
  for (const b of bridges(leg)) if (Math.abs(b - (from + to) / 2) < REACH + 100) yield* bridgeSpan(site, b, REACH, fixed(leg, 'kind', Math.round(b)) < 0.5);
  for (const p of small) if (p.s >= from && p.s < to) { yield; dressSight(site, p); }
  yield; if (fixed(leg, 'mono', 0) < 0.6) monorail(site, r);
};

/** Once a leg a warehouse has a whale on it, and another says 安全第一: 1 and 2. */
const walls = new WeakMap<Leg, [number, number, number][]>();
function painted(leg: Leg, s0: number, side: -1 | 1): number {
  let out = walls.get(leg);
  if (!out) { walls.set(leg, (out = [])); for (let s = 240; s < leg.length - 160 && out.length < 2; s += 80) for (const d of [-1, 1] as const) if (out.length < 2 && shoreAt(leg, s + 40, d) === 'sheds' && out.every((o) => s - o[0] > 500)) out.push([s, d, out.length + 1]); }
  return out.find((o) => o[0] === s0 && o[1] === side)?.[2] ?? 0;
}

/** The bay, laid along the road in long strips. */
function water(site: Site): void {
  const { leg, from, to, m } = site, y = leg.at(0).y + SEA;
  m.use({ color: [0.1, 0.16, 0.24], kind: K.SEA, glow: 1 }).near(0, 999, 0);
  for (let s = from; s < to; s += 80) {
    const e = Math.min(to, s + 80), a = leg.at(s), b = leg.at(e), k = Math.max(a.curv, b.curv, -Math.min(a.curv, b.curv)), turn = Math.sign(a.curv + b.curv);
    for (const side of [-1, 1]) { // no further round a bend than its own centre
      const out = side === turn && k > 5e-4 ? Math.min(1500, 0.96 / k) : 1500, P = (f: typeof a, d: number): [number, number, number] => [f.x + Math.cos(f.heading) * d, y, f.z + Math.sin(f.heading) * d];
      m.quad(P(a, 0), P(a, side * out), P(b, side * out), P(b, 0));
    }
  }
}

/** Made ground: a flat apron over a stone wall. False if a road is in the way. */
function land(site: Site, side: -1 | 1, s0: number, s1: number, deep: number, start: boolean, end: boolean): boolean {
  const { leg, m } = site, mid = (s0 + s1) / 2, f = leg.at(mid), y = leg.at(0).y + SEA + QUAY, near = f.half + 3.2;
  if (!site.free(mid, side * (f.half + (side > 0 ? 21 : 5)), side, 60, s1 - s0)) return false;
  let lim = Math.max(20, Math.min(deep, side * f.curv > 0 ? 0.8 / Math.abs(f.curv) - near : deep));
  if (leg.twin && s0 < 900) while (lim > 20 && ![s0, mid, s1].every((s) => site.clear(site.lot(s, side * (near + lim + 6), side), 0, 0, 4))) lim -= 10; // the quay stops at the other branch's half
  const A = leg.at(s0), a = { ...A }, b = { ...leg.at(s1) };
  const P = (q: typeof a, d: number, up: number): [number, number, number] => [q.x + Math.cos(q.heading) * side * d, y + up, q.z + Math.sin(q.heading) * side * d];
  const R = (s: number, d: number, up: number): [number, number, number] => [s, side * d, y + up - f.y];
  m.use({ color: [0.3, 0.29, 0.34], kind: K.YARD, seed: 0.3 });
  const o0 = -2, o1 = near + lim; m.quad(P(a, o0, 0), P(a, o1, 0), P(b, o1, 0), P(b, o0, 0), { roads: [R(s0, o0, 0), R(s0, o1, 0), R(s1, o1, 0), R(s1, o0, 0)] });
  m.use({ color: [0.34, 0.33, 0.36], kind: K.WALL, seed: 0.5 }).near(mid, side * o1, -14); m.quad(P(a, o1, -QUAY - 0.8), P(b, o1, -QUAY - 0.8), P(b, o1, 0.5), P(a, o1, 0.5));
  if (start) m.quad(P(a, o0, -QUAY - 0.8), P(a, o1, -QUAY - 0.8), P(a, o1, 0), P(a, o0, 0)); if (end) m.quad(P(b, o0, -QUAY - 0.8), P(b, o1, -QUAY - 0.8), P(b, o1, 0), P(b, o0, 0));
  for (let k = 0; k < 4; k++) { const t = (k + 0.5) / 4, p = P(a, o1 - 1, 5), q = P(b, o1 - 1, 5), c: Rgb = shade(SODIUM, 0.75), at = [lerp(p[0], q[0], t), p[1], lerp(p[2], q[2], t)]; site.glows.add(at, c, 1, 0.5); site.glows.add(at, c, 1, 15 + QUAY); m.use({ color: STEEL, kind: K.METAL }).box(at[0]!, y, at[2]!, f.heading, 0.2, 5, 0.2); }
  return true;
}

/** Floodlight masts over the yards: the light that makes the haze glow. */
function masts(lot: (e: number, d: number) => ReturnType<Site['lot']>, what: Shore, r: Site['rng']): void {
  const n = what === 'pines' || what === 'park' ? 0 : 1;
  for (let i = 0; i < n; i++) {
    const t = lot(r.range(-24, 24), r.range(26, 44)), g = t.ground + QUAY, h = 27; t.use({ color: STEEL, kind: K.METAL }).tube(0, 0, g, g + h, 0.45, 0.22, 6);
    t.box(-2.2, 2.2, -0.25, 0.25, g + h, g + h + 0.3, 'nrfotb'); for (const o of [-1.7, -0.6, 0.6, 1.7]) t.use({ color: [1, 0.9, 0.7], glow: 1 }).box(o - 0.4, o + 0.4, -0.6, -0.25, g + h - 0.7, g + h + 0.1, 'nrfob');
    t.light(0, -0.7, g + h, [1, 0.74, 0.42], 5.5, 0.6); t.light(0, 0, g + 2, [0.24, 0.13, 0.05], 24, 0);
  }
}
function buoy(site: Site, s: number, side: -1 | 1, out: number): void { const t = site.lot(s, side * (site.leg.at(s).half + out), side), g = t.ground, red = out % 2 < 1; if (!site.clear(t, 0, 0, 2)) return; t.use({ color: red ? [0.7, 0.14, 0.1] : [0.1, 0.45, 0.3], kind: K.PLAIN }).tube(0, 0, g - 0.4, g + 0.8, 1.5, 1.3, 8).bar([0, 0, g + 0.8], [0, 0, g + 4], 0.3); t.use({ color: red ? [1, 0.12, 0.08] : [0.2, 1, 0.5], kind: K.BLINK, seed: site.rng.next() }).tube(0, 0, g + 4, g + 4.6, 0.35, 0.35, 6); t.lightOver(0, 0, g + 4.3, red ? [0.8, 0.1, 0.06] : [0.1, 0.7, 0.35], 1.1); }
