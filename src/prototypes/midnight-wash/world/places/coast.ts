import type { Leg } from '../../core/leg';
import { Rng, lerp, smooth } from '../../core/rng';
import type { Rgb } from '../../core/types';
import { K } from '../../paint/mesher';
import { LEAF } from '../../paint/surfaces/nature-atlas';
import type { ChunkCtx, Dresser } from '../chunk';
import { verge } from '../road/layout';
import { LONE, RAIL_H, bankAt, planning, railOut, seaLevel, shoreOf, type Grove, type Shore, type Use } from './coast-shore';
import { FALL, Ground, layGround, lay, type Profile } from './touge-ground';
import { GREEN, HYDRANGEA, PLUME, SUN, above, beyond, broad, card, limb, root, stand, thicket, tone } from './touge-plants';
import { detail, gore, inn } from './touge-details';
import { Clearing } from './touge-clearing';
import { festival } from './touge-scenes';
import { bathhouse, boatyard, carry, mole, platform } from './coast-scenes';
import { INK, STONE, TIMBER, VERMILION, WARM, block, boulder, face, house, lantern, put, torii, type Spot } from './touge-props';

export { shoreOf as planOf };

/** Terraces step up from the road; their risers fall between these columns, so each edge stays crisp. */
const LAND = [0, 0.9, 2.2, 3.89, 4.35, 13.49, 13.95, 23.49, 23.95, 34.49, 34.95, 50, 70, 100, 150, 210], STEPS = [4.95, 14.55, 24.55, 35.55];
const SEA = [0, 2.2, 5.5, 8, 10.5, 13, 17, 22, 28, 36];
const TILES: Rgb[] = [[0.11, 0.135, 0.18], [0.14, 0.15, 0.17], [0.09, 0.14, 0.17], [0.2, 0.11, 0.09]];

const useAt = (p: Shore, s: number): Use => (p.uses.find((u) => s < u.to) ?? p.uses[p.uses.length - 1]!).use;
/** How much of each kind of land is here, blending over 24 m, or `e` either way. */
function share(p: Shore, s: number, want: Use, e = 12): number { let v = 0; for (const u of p.uses) if (u.use === want) v = Math.max(v, smooth(u.from - e, u.from + e, s) * (1 - smooth(u.to - e, u.to + e, s))); return v; }

function profileOf(leg: Leg, p: Shore): Profile {
  return (side, o, s, x, z) => {
    const n = lay(x * 0.012, z * 0.012), f = lay(x * 0.07 + 9, z * 0.07);
    if (side === p.sea) { const under = -5.6 - Math.max(0, o - 12.5) * (0.75 + f * 0.7), k = bankAt(p, s); return k ? lerp(under, Math.max(under, -0.25 + 0.5 * smooth(1.5, 5, o) + (f - 0.5) * 0.7 * smooth(1.5, 4, o) - Math.max(0, o - 8.5) * 0.95), k) : under; }
    // A wood stands on a bank, and the hill behind it is everybody's: a slope that went on climbing would end in a cliff where the fields begin.
    const ends = smooth(0, 200, s) * smooth(0, 260, leg.length - s), v = share(p, s, 'village'), w = share(p, s, 'wood', 12 + 0.35 * Math.max(0, o - 12));
    let steps = 0; for (const a of STEPS) steps += smooth(a - 0.46, a, o + 0.3) * 1.5;
    const hill = (30 * smooth(46, 150, o) * (1 - 0.8 * smooth(140, 210, o)) * (0.4 + n) + (f - 0.5) * 3 * smooth(50, 80, o)) * lerp(0.35, 1, ends), slope = 13 * (1 - Math.exp(-0.026 * Math.max(0, o - 2))) * (0.7 + n * 0.6);
    const flat = steps * (0.35 + 0.65 * ends) * (1 - v * 0.55);
    return -0.32 * smooth(1.2, 2.4, o) * (1 - smooth(3.5, 4.8, o)) + lerp(flat, slope * lerp(0.3, 1, ends), w) + hill;
  };
}

export const dressCoast: Dresser = function* (c: ChunkCtx) {
  // Built in small bites so a frame never waits: count roughly what has been drawn, and pause when it's enough.
  let work = 0; const due = (n: number): boolean => { work += n; if (work < 48) return false; work = 0; return true; };
  const { leg, from, to, rng, solid: m, glows } = c, plan = yield* planning(leg), sea = plan.sea, land = -sea as -1 | 1, g = new Ground(leg, from, to, profileOf(leg, plan), plan.pads);
  const p = [0, 0, 0], half = (s: number): number => leg.at(s).half, wedge = (side: -1 | 1): boolean => c.twin === side && g.limit(to, side) < 7;
  const near = plan.details.filter((q) => q.s > from - 10 && q.s < to + 10);
  const spot = (s: number, side: -1 | 1, out: number, room = 1): number | null => {
    if (side === land && out < 7) for (const q of near) if (Math.abs(q.s - s) < 4.4) return null;
    if (side === land && out < 19) for (const q of plan.lone) if ((Math.abs(q.s - s) < LONE[q.kind].wide && out > 1.6 && out < LONE[q.kind].deep) || (s < q.s && s > q.s - 26 && out < 9 && out > 1.6)) return null;
    if (s < from || s >= to || out + room > g.limit(s, side) || (leg.inTunnel(s) && out < verge(leg, s, side))) return null;
    // On the ground as it's drawn, so nothing sinks where the mesh cuts a corner.
    const y = side === land ? g.drawn(s, side, out, 0.3, p, LAND) : null; let h = g.at(s, side, out, p); if (y !== null) { h += y - p[1]!; p[1] = y; }
    root(s, side * (half(s) + out), h, p[1]!); return h;
  };
  const air = new Clearing(leg), stands = (s: number, side: -1 | 1, out: number, w: number): boolean => !air.blocks(s, side * (half(s) + out), w); // clear of the green signs' view
  const frame = (s: number, side: -1 | 1, out: number, y?: number): Spot => { const h = g.at(s, side, out, p), Y = y ?? p[1]!; root(s, side * (half(s) + out), h + Y - p[1]!, Y); return { x: p[0]!, y: Y, z: p[2]!, heading: leg.at(s).heading, side }; };
  const start = (s: number): number => (leg.inTunnel(s) ? 3 : 0.3);

  // ── Ground: fields in patches on the land side, rock down to the water on the other.
  if (!wedge(land)) yield* layGround(m, g, from, to, land, start, { outs: LAND, fall: FALL, kind: K.FIELD, color: (s, o) => {
    const u = useAt(plan, s), k = Math.sin(Math.floor(s / 38) * 12.9 + Math.floor((o + 5.5) / 10) * 78.2 + leg.spec.seed) * 0.5 + 0.5;
    if (u !== 'wood' && STEPS.some((a) => Math.abs(o - a + 0.83) < 0.12)) return [0.3, 0.28, 0.27]; if (o < 4.5) return [0.1, 0.15, 0.09]; if (o > 36 || u === 'wood') return [0.07, 0.13, 0.09]; if (u === 'village') return [0.17, 0.155, 0.13];
    return k < 0.4 ? [0.17, 0.25, 0.09] : k < 0.7 ? [0.1, 0.2, 0.09] : k < 0.88 ? [0.26, 0.22, 0.09] : [0.16, 0.115, 0.09]; } });
  yield;
  if (!wedge(sea)) {
    yield* layGround(m, g, from, to, sea, (s) => 2.6 - 2.1 * bankAt(plan, s), { outs: SEA, kind: K.ROCK, color: (s, o) => (bankAt(plan, s) > 0.4 && o < 10.5 ? [0.115, 0.1, 0.085] : [0.17, 0.17, 0.2]) });
    // Water, out to where the painted distance takes over.
    const cols = [0, 14, 22, 32, 48, 75, 120, 200, 340, 620, 1100], S = 16; m.use({ color: [0.1, 0.2, 0.3], kind: K.BRINE });
    const row = (s: number): { P: number[][]; U: number[] } => {
      const f = leg.at(s), y = seaLevel(leg, s), drop = f.y - 5.6 - y, shore = 12.5 + Math.max(0, drop) / 1.1, lim = g.limit(s, sea), P: number[][] = [], U: number[] = [];
      for (const o of cols) { const q = Math.min(2.4 + o, lim > 380 ? 1e4 : lim), d = sea * (f.half + q); P.push([f.x + Math.cos(f.heading) * d, y, f.z + Math.sin(f.heading) * d, d, y - f.y]); U.push(Math.max(0, q - shore)); }
      return { P, U };
    };
    let a = row(from);
    for (let s = from; s < to; s += S) {
      const e = Math.min(to, s + S), b = row(e);
      for (let j = 0; j < cols.length - 1; j++) {
        const A = a.P[j]!, B = a.P[j + 1]!, C = b.P[j + 1]!, D = b.P[j]!; if (Math.abs(A[3]! - B[3]!) < 0.01 && Math.abs(C[3]! - D[3]!) < 0.01) break;
        const v = (q: number[], u: number, w: number): void => m.vert(q[0]!, q[1]!, q[2]!, 0, 1, 0, u, w, [u, q[3]!, q[4]!]);
        v(A, s, a.U[j]!); v(B, s, a.U[j + 1]!); v(C, e, b.U[j + 1]!); v(A, s, a.U[j]!); v(C, e, b.U[j + 1]!); v(D, e, b.U[j]!);
      }
      a = b;
    }
  }

  yield;
  // ── Poles and wires, marching.
  const POLE = 34, poleOut = (s: number): number => [2.9, 4.3, 6, 8, 10.5].find((o) => stands(s, land, o, 0.9)) ?? 2.9, pole = (i: number, line: 0 | 1): { x: number; y: number; z: number; heading: number; h: number } => {
    const s = i * POLE; if (line === 0) { g.at(s, land, poleOut(s), p); return { x: p[0]!, y: p[1]!, z: p[2]!, heading: leg.at(s).heading, h: 8.6 }; }
    const f = leg.at(s), d = sea * (f.half + railOut(leg, s) + 3.1); return { x: f.x + Math.cos(f.heading) * d, y: seaLevel(leg, s) + 0.7, z: f.z + Math.sin(f.heading) * d, heading: f.heading, h: 6.6 };
  };
  let first = 1; while (g.split === land && first < 12 && g.limit(first * POLE, land) < 6.5) first++; // none stands in the other branch's lane
  for (const line of [0, 1] as const) {
    if (line === 0 ? wedge(land) : wedge(sea)) continue;
    for (let i = Math.max(line ? 1 : first, Math.ceil(from / POLE)); i * POLE < to; i++) {
      const s = i * POLE, side = line ? sea : land; if (due(12)) yield; if (leg.inTunnel(s) || s > leg.length - 60 || (!line && (near.some((q) => Math.abs(q.s - s) < 4) || plan.lone.some((q) => q.kind === 'yard' && Math.abs(q.s - s) < 12)))) continue;
      const out = line ? railOut(leg, s) + 3.1 : poleOut(s), a = pole(i, line), d = side * (half(s) + out), q: Spot = { x: a.x, y: a.y, z: a.z, heading: a.heading, side }; root(s, d, a.y - leg.at(s).y, a.y);
      if (line && out > 150) continue;
      m.use({ color: line ? [0.13, 0.1, 0.1] : [0.24, 0.2, 0.19], kind: K.BARK, seed: 0.3 }); limb(m, [[a.x, a.y - 1.4, a.z, 0.17], [a.x, a.y + a.h, a.z, 0.11]], 6, 3);
      m.use({ color: [0.12, 0.09, 0.09], kind: K.WOOD, seed: 0.6 }); block(m, q, 0, 0, a.h - 0.75, 0.12, 2.1, 0.13, true); if (!line) { block(m, q, 0, 0, a.h - 1.6, 0.12, 1.7, 0.13, true); if (i % 4 === 1) { m.use({ color: [0.3, 0.32, 0.34], kind: K.METAL }); const t = put(q, 0, 0.42, a.h - 3); limb(m, [[...t, 0.3], [t[0], t[1] + 0.95, t[2], 0.3], [t[0], t[1] + 1.05, t[2], 0.05]], 7); } }
      const next = pole(i + 1, line); if ((i + 1) * POLE > leg.length - 60 || leg.inTunnel(s + POLE)) continue;
      const nq: Spot = { x: next.x, y: next.y, z: next.z, heading: next.heading, side };
      m.use({ color: [0.03, 0.035, 0.06], kind: K.WIRE, seed: 0.1 });
      const arms: [number, number][] = line ? [[-0.9, -0.55], [0.9, -0.55]] : [[-0.95, -0.55], [-0.3, -0.55], [0.95, -0.55], [-0.75, -1.4], [0.75, -1.4]];
      for (const [b, h] of arms) {
        const A = put(q, 0, b, a.h + h), B = put(nq, 0, b, next.h + h), N = 7, sag = 1.0 + Math.abs(b) * 0.5;
        const at = (t: number): [number, number, number] => [lerp(A[0], B[0], t), lerp(A[1], B[1], t) - sag * 4 * t * (1 - t), lerp(A[2], B[2], t)];
        for (let k = 0; k < N; k++) {
          const u = at(k / N), v = at((k + 1) / N), l = Math.hypot(v[0] - u[0], v[1] - u[1], v[2] - u[2]), nx = (v[0] - u[0]) / l, ny = (v[1] - u[1]) / l, nz = (v[2] - u[2]) / l, w = 0.018;
          const V = (o: [number, number, number], x: number): void => m.vert(o[0], o[1], o[2], nx, ny, nz, x, 0, above(o[1]));
          V(u, -w); V(u, w); V(v, w); V(u, -w); V(v, w); V(v, -w);
        }
      }
    }
  }

  yield;
  // ── The railway, on its own low causeway through the shallows.
  if (!wedge(sea)) {
    const cut = (s: number): { at(b: number, y: number): [number, number, number]; out: number } => { const f = leg.at(s), L = seaLevel(leg, s), o = railOut(leg, s), C = Math.cos(f.heading), N = Math.sin(f.heading); return { out: o, at: (b, y) => { const d = sea * (f.half + o + b); return [f.x + C * d, L + y, f.z + N * d]; } }; };
    const S = 8;
    for (let s = from; s < to; s += S) {
      if (due(9)) yield;
      const e = Math.min(to, s + S), a = cut(s), b = cut(e); if (a.out > 190 || g.limit(s, sea) < a.out + 6 || g.limit(e, sea) < b.out + 6) continue;
      const strip = (b0: number, y0: number, b1: number, y1: number): void => { m.near(s, sea * (half(s) + a.out), y0 + seaLevel(leg, s) - leg.at(s).y); m.quad(a.at(b0, y0), a.at(b1, y1), b.at(b1, y1), b.at(b0, y0), { uv: [b0, s, b1 === b0 ? b0 + Math.abs(y1 - y0) : b1, e] }); };
      m.use({ color: [0.22, 0.22, 0.25], kind: K.STONE, seed: 0.4 }); const wall = (b0: number, y0: number, b1: number, y1: number): void => { m.near(s, 60, 0); m.quad(a.at(b0, y0), b.at(b0, y0), b.at(b1, y1), a.at(b1, y1), { uv: [s, 0, e, 1.9] }); }; wall(-2.9, -0.7, -2.3, 1.05); wall(3.9, -0.7, 3.5, 0.75);
      m.use({ color: [0.24, 0.2, 0.2], kind: K.BALLAST, seed: 0.5 }); strip(-2.3, 1.05, -1.5, 1.3); strip(-1.5, 1.3, 1.5, 1.3); strip(1.5, 1.3, 3.5, 0.75);
      m.use({ color: [0.62, 0.6, 0.58], kind: K.METAL, seed: 0.9 }); for (const r of [-0.56, 0.5]) { strip(r, RAIL_H, r + 0.07, RAIL_H); strip(r, 1.3, r, RAIL_H); }
    }
  }

  yield;
  // ── The verge.
  const v = rng.fork('verge'), use = (s: number): Use => useAt(plan, s);
  // Kept low in front of anything lit, so you see it coming.
  const ahead = [...plan.details, ...plan.lone].filter((q) => q.s > from - 14 && q.s < to + 60);
  if (!wedge(land)) for (let s = from + v.next(); s < to; s += v.range(0.5, 1.2)) {
    const u = use(s), out = 1.25 + v.next() ** 2 * 3, k = v.range(0.75, 1.25) * (ahead.some((q) => s < q.s + 12 && s > q.s - 60) ? 0.45 : 1), pick = v.next(), seed = v.next(); if (due(1)) yield; if (spot(s, land, out, 0.2) === null) continue;
    const [x, y, z] = p as [number, number, number];
    if (u === 'flowers' && pick < 0.6) stand(m, x, y - 0.2, z, 1.05 * k, 0.8 * k, v.pick(LEAF.HYDRANGEA), tone(GREEN.fern, v), lay(s * 0.05, 3) * 0.9 + seed * 0.1, 0.15, HYDRANGEA);
    else if (u === 'fields' && pick < 0.34 && lay(s * 0.03, 7) > 0.45) stand(m, x, y - 0.1, z, 0.95 * k, 1.1 * k, v.pick(LEAF.SUNFLOWER), tone(GREEN.grass, v), seed, 0.3, SUN);
    else if (u === 'village' && pick < 0.55) continue;
    else if (pick < 0.5) stand(m, x, y - 0.1, z, 0.8 * k, 0.6 * k, v.pick(LEAF.TUFT), tone(GREEN.grass, v), seed, 0.45);
    else if (pick < 0.62) stand(m, x, y - 0.1, z, 0.95 * k, 1.1 * k, v.pick(LEAF.SUSUKI), tone(GREEN.grass, v), seed, 0.55, PLUME);
    else stand(m, x, y - 0.25, z, 1.1 * k, 0.75 * k, v.pick(LEAF.WEED), tone(GREEN.shrub, v), seed, 0.2);
  }

  // ── What the land is used for.
  const r = rng.fork('land');
  if (!wedge(land)) {
    for (let s = from + r.range(2, 8); s < to; ) {
      if (use(s) !== 'village' || leg.inTunnel(s)) { s += 8; continue; }
      const la = r.range(7, 11), lb = r.range(6, 7.5), mid = s + la / 2;
      if (use(mid + la / 2) === 'village' && mid + la / 2 < to && r.chance(0.86) && g.limit(mid, land) > 16) {
        const out = 6.4 + lb / 2 + r.range(0, 1.2), q = frame(mid, land, out), st = r.chance(0.42) ? 2 : 1, shop = r.chance(0.36);
        house(m, glows, r, q, 0, 0, -0.25, la, lb, { storeys: st, lit: 0.5, shop, roof: r.pick(TILES), hip: r.chance(0.5) ? 0 : 1.4, wall: r.pick([TIMBER, [0.3, 0.29, 0.27], [0.22, 0.16, 0.12], [0.16, 0.18, 0.19]]) });
        if (shop) { m.use({ color: [0.12, 0.16, 0.34], kind: K.PLASTER, seed: r.next() }); for (let k = 0; k < 4; k++) face(m, q, [[-1.7 + k * 0.85, -lb / 2 - 0.35, 1.75], [-0.9 + k * 0.85, -lb / 2 - 0.35, 1.75], [-0.9 + k * 0.85, -lb / 2 - 0.35, 2.5], [-1.7 + k * 0.85, -lb / 2 - 0.35, 2.5]]); m.use({ color: [0.8, 0.07, 0.03], kind: K.PLASTER, glow: 0.6 }); const l = put(q, 2.6, -lb / 2 - 0.7, 1.7); limb(m, [[...l, 0.12], [l[0], l[1] + 0.12, l[2], 0.24], [l[0], l[1] + 0.5, l[2], 0.24], [l[0], l[1] + 0.62, l[2], 0.12]], 7); glows.add([l[0], l[1] + 0.3, l[2]], [0.9, 0.18, 0.06], 1.1, 0.4); }
        else if (r.chance(0.5)) squid(m, r, q, r.range(-1, 1), -lb / 2 - 1.5, -0.2, 3.4);
        for (let k = 0; k < 3; k++) { const a = r.range(-la / 2, la / 2); stand(m, ...put(q, a, -lb / 2 - 0.7, -0.3), 0.55, 0.45, r.pick([...LEAF.WEED, ...LEAF.HYDRANGEA]), tone(GREEN.fern, r), r.next(), 0.1, HYDRANGEA); }
      }
      if (due(40)) yield;
      // The row behind, up a step.
      if (mid < to && r.chance(0.75) && g.limit(mid, land) > 34) { const q = frame(mid, land, 19.5 + r.range(0, 6)); house(m, glows, r, q, 0, 0, 0, r.range(7, 10), r.range(5.5, 7), { lit: 0.42, storeys: r.chance(0.3) ? 2 : 1, roof: r.pick(TILES), hip: r.chance(0.5) ? 0 : 1.3 }); }
      s += la + r.range(1.6, 4.5); if (due(40)) yield;
    }
    // Crops in their beds, a scarecrow or two keeping watch.
    for (let s = from; s < to; s += 0.62) {
      const u = use(s); if (due(1)) yield; if (u === 'village' || u === 'wood') continue; const out = 5.3 + r.next() ** 1.7 * 28.5, bed = STEPS.findIndex((a) => Math.abs(out - a + 0.5) < 0.9), k = r.range(0.8, 1.2); if (bed >= 0 || spot(s, land, out, 0.5) === null) continue;
      const [x, y, z] = p as [number, number, number], patch = lay(s * 0.026 + 50, out * 0.1);
      if (u === 'fields') stand(m, x, y - 0.1, z, 1.35 * k, 0.75 * k, patch > 0.42 ? LEAF.RICE[0] : r.pick(LEAF.TUFT), tone(patch > 0.42 ? [0.2, 0.24, 0.09] : GREEN.grass, r), r.next(), 0.4, PLUME);
      else if (patch > 0.5) stand(m, x, y - 0.1, z, 1.2 * k, 1.25 * k, r.pick(LEAF.SUNFLOWER), tone(GREEN.grass, r), r.next(), 0.3, SUN); else stand(m, x, y - 0.25, z, 1.3 * k, 0.95 * k, r.pick(LEAF.HYDRANGEA), tone(GREEN.fern, r), lay(s * 0.05, 3) * 0.9 + 0.05, 0.12, HYDRANGEA);
    }
    for (let s = from + r.range(10, 40); s < to; s += r.range(45, 80)) if (use(s) === 'fields') { const out = r.pick([9.6, 19.4]); if (spot(s, land, out, 2) !== null) scarecrow(m, r, frame(s, land, out)); }
    for (let s = from; s < to; s += 1.7) { const u = use(s), out = u === 'wood' ? r.range(3.5, 34) : r.range(37, 60), k = r.range(0.8, 1.7), pick = r.next(); if (due(1)) yield; if (spot(s, land, out, 0.6) === null) continue; stand(m, p[0]!, p[1]! - 0.3, p[2]!, 1.4 * k, 0.85 * k, r.pick(pick < 0.25 ? LEAF.FERN : pick < 0.7 ? LEAF.SHRUB : LEAF.WEED), tone(pick < 0.25 ? GREEN.fern : GREEN.shrub, r), r.next(), 0.12); }
    for (const [a, b, gap] of [[5, 16, 5], [16, 40, 5], [38, 70, 7], [70, 118, 9], [118, 165, 9], [165, 208, 11]] as const) for (let s = from + r.next() * gap; s < to; s += gap * r.range(0.6, 1.4)) {
      const u = use(s), out = r.range(a, b), h = u === 'wood' || a >= 38 ? spot(s, land, out, 2) : r.chance(0.06) && u !== 'village' ? spot(s, land, out, 2) : null; if (h === null || !stands(s, land, out, b > 70 ? 9 : 4.5)) continue; if (due(b <= 40 ? 11 : 2)) yield;
      const [x, y, z] = p as [number, number, number];
      if (b > 70) { const k = r.range(10, 14); stand(m, x, y - 4, z, k, k * 0.8, r.pick(LEAF.FOREST), tone(GREEN.pine, r), r.next()); }
      else if (r.chance(0.5)) pine(m, r, x, y, z, r.range(8, 14), b > 40, undefined, out > 9); else broad(m, r, x, y, z, r.range(7, 12), GREEN.broad, { near: b <= 16, ...(out < 10 ? { floor: () => leg.at(s).y + 7.2 } : {}) }); // no leaf low enough to hang over a lane
    }
  }

  if (!wedge(land)) yield* beyond(m, g, rng.fork('beyond'), from, to, land, LAND[LAND.length - 1]!, GREEN.pine);

  yield;
  // ── The bank of pines between you and the sea.
  if (!wedge(sea)) for (const q of plan.groves) if (q.to > from && q.from < to) yield* grove(c, rng.fork('grove'), q, sea, (s, side, out, room) => (stands(s, side, out, 4.2) ? spot(s, side, out, room) : null), p);
  // ── One house with its lights on, and the road going round it.
  if (!wedge(land)) for (const q of plan.lone) if (q.s >= from && q.s < to) { yield; const f = frame(q.s, land, LONE[q.kind].out), R = rng.fork(`${q.kind}${q.s}`); yield* q.kind === 'cottage' ? cottage(c, R, f) : q.kind === 'bath' ? bathhouse(c, R, f) : q.kind === 'yard' ? boatyard(c, R, f) : inn(m, glows, R, f); }

  if (plan.strung && plan.strung.to > from && plan.strung.from < to) { yield; yield* festival(m, glows, g, rng.fork('strung'), Math.max(from, plan.strung.from), Math.min(to, plan.strung.to), land); }

  yield;
  if (g.split === land) yield* gore(m, g, rng.fork('gore'), from, to, land);
  if (g.split === land && !wedge(land)) yield* thicket(m, g, rng.fork('split'), from, to, land, GREEN.pine, spot, p);
  for (const q of near) if (q.s >= from && q.s < to && !wedge(land)) { yield; yield* detail(q.what, m, glows, rng.fork('detail'), frame(q.s, land, 2.5)); }
  // ── Along the water.
  const w = rng.fork('water');
  if (!wedge(sea)) for (let s = from + w.range(0, 10); s < to; s += w.range(7, 18)) {
    if (due(8)) yield;
    const f = leg.at(s), L = seaLevel(leg, s), drop = f.y - 5.6 - L; if (g.limit(s, sea) < 30 || leg.inTunnel(s)) continue;
    if (plan.sights.some((q) => q.kind === 'harbour' && Math.abs(q.s - s) < q.room) || bankAt(plan, s) > 0) continue;
    // Pines hold on where the road runs high; rocks and white water below.
    if (drop > 2 && w.chance(0.42) && !plan.sights.some((q) => (q.kind === 'boat' || q.kind === 'platform' || q.kind === 'mole') && s < q.s && s > q.s - 230)) { const out = w.range(13.5, 16); if (stands(s, sea, out, 4.5) && spot(s, sea, out, 1) !== null) pine(m, w, p[0]!, p[1]!, p[2]!, w.range(11, 15), false, [Math.cos(f.heading) * sea * 2.4, Math.sin(f.heading) * sea * 2.4]); }
    const out = 13 + Math.max(0, drop) / 1.1 + w.range(0, 6), d = sea * (f.half + out), x = f.x + Math.cos(f.heading) * d, z = f.z + Math.sin(f.heading) * d, k = w.range(0.8, 2.6);
    root(s, d, L - f.y, L); m.use({ color: [0.15, 0.155, 0.19], kind: K.ROCK, seed: w.next() }); boulder(m, w, x, L + k * 0.2, z, k * 1.2, k, k);
    for (let i = 0; i < 2; i++) card(m, x + w.range(-1, 1) * k, L + 0.45 * k, z + w.range(-1, 1) * k, k * 1.3, k * 0.62, w.pick(LEAF.FOAM), [0.5, 0.6, 0.7], w.next(), 0, 1, 0, 0.5, 1);
  }
  for (const q of plan.sights) if (q.s >= from && q.s < to && !wedge(sea) && g.limit(q.s, sea) > q.out + 12 && !leg.inTunnel(q.s)) {
    yield; const R = rng.fork(`${q.kind}${Math.round(q.s)}`), L = seaLevel(leg, q.s), f = frame(q.s, sea, q.out, L);
    if (q.kind === 'boat' || q.kind === 'platform' || q.kind === 'mole') { yield* q.kind === 'boat' ? lampBoat(c, R, f) : q.kind === 'mole' ? mole(c, R, f) : platform(c, q.s, sea); continue; }
    if (q.kind === 'harbour') yield* harbour(c, R, f);
    else if (q.kind === 'gate') {
      torii(m, f, 0, 0, -0.6, 7.4, 9.5); yield; for (const a of [-3.7, 3.7]) for (const b of [-1.6, 1.6]) { m.use({ color: VERMILION, kind: K.WOOD, seed: 0.3 }); const t = put(f, a, b, -1), u = put(f, a, b, 5); limb(m, [[...t, 0.24], [...u, 0.2]], 6); block(m, f, a, b * 0.5, 4.2, 0.22, 1.7, 0.3); }
      for (const s of [-1, 1]) { yield; m.use({ color: STONE, kind: K.ROCK, seed: 0.2 }); boulder(m, R, ...put(f, s * 9, 1, 0), 1.6, 1.1, 1.5); lantern(m, glows, f, s * 9, 1, 0.75, 1.5); }
      glows.add(put(f, 0, -2, 5), [0.55, 0.12, 0.05], 5.5, 0);
    } else if (q.kind === 'stacks') for (let i = 0; i < 5; i++) {
      yield; const a = (i - 2) * 13 + R.range(-4, 4), b = R.range(-6, 16), h = R.range(4, 12) * (i === 2 ? 1.4 : 0.8), k = h * 0.6; m.use({ color: [0.16, 0.165, 0.2], kind: K.ROCK, seed: R.next() });
      boulder(m, R, ...put(f, a, b, h * 0.2), k, h * 1.05, k * 0.9); boulder(m, R, ...put(f, a + k * 0.8, b - 1, 0), k * 0.6, h * 0.3, k * 0.6);
      yield; if (h > 6) for (let j = 0; j < 2; j++) pine(m, R, ...put(f, a + R.range(-1, 1), b + R.range(-1, 1), h * 0.86), h * R.range(0.5, 0.7), false);
      yield; for (let j = 0; j < 4; j++) card(m, ...put(f, a + R.range(-1, 1) * k * 1.3, b - k * 0.8, 0.5), 2.2, 0.9, R.pick(LEAF.FOAM), [0.5, 0.6, 0.7], R.next(), 0, 1, 0, 0.5, 1);
    } else {
      m.use({ color: [0.16, 0.165, 0.2], kind: K.ROCK, seed: 0.2 }); boulder(m, R, ...put(f, 0, 0, 0), 11, 4.6, 9); for (let i = 0; i < 7; i++) { if (i % 3 === 0) yield; const a = R.next() * 6.3; boulder(m, R, ...put(f, Math.cos(a) * 11, Math.sin(a) * 8.5, 0), 2.8, R.range(1, 2.4), 2.6); }
      yield; const at = (y: number, rad: number): number[] => [...put(f, 0, 0, y), rad];
      m.use({ color: [0.72, 0.72, 0.7], kind: K.PLASTER, seed: 0.5 }); limb(m, [at(3, 2.4), at(17, 1.7)], 12); m.use({ color: [0.62, 0.1, 0.07], kind: K.PLASTER, seed: 0.7 }); limb(m, [at(8.5, 2.16), at(12, 1.98)], 12); limb(m, [at(17, 1.75), at(17.2, 2.4), at(17.6, 2.4), at(17.6, 1.2)], 12);
      m.use({ color: [1, 0.86, 0.6], kind: K.PLAIN, glow: 1 }); limb(m, [at(17.6, 1.15), at(19.4, 1.15)], 10); m.use({ color: [0.62, 0.1, 0.07], kind: K.PLASTER, seed: 0.7 }); limb(m, [at(19.4, 1.5), at(20.6, 0.25), at(21.6, 0.04)], 10);
      yield; glows.add(at(18.5, 0), [1, 0.82, 0.5], 5, 0); house(m, glows, R, f, 7.4, 1, 3.4, 5.6, 4.6, { lit: 0.7, hip: 0, wall: [0.5, 0.5, 0.48], roof: [0.3, 0.1, 0.08] });
    }
  }
};

/** Coast pine: a trunk bent by the wind and flat dark pads of needles. */
export function pine(m: ChunkCtx['solid'], r: Rng, x: number, y: number, z: number, h: number, far: boolean, lean: [number, number] = [r.range(-1.6, 1.6), r.range(-1.6, 1.6)], foot = true, stout = 1): void { // foot: clear of the road. Close to it no scrub, and no bough low enough to hang over a lane
  const seed = r.next(), c = tone(GREEN.pine, r); if (far) { stand(m, x, y - 0.3, z, h * 0.5, h * 0.5, r.pick(LEAF.PINE), c, seed, 0.1); return; }
  const k = r.range(-0.5, 0.5), rad = 0.029 * h * stout, A: number[][] = [[x - lean[0] * 0.05, y - 1.1, z - lean[1] * 0.05, rad * 1.8], [x, y + 0.3, z, rad * 1.45], [x + lean[0] * 0.5 + k, y + h * 0.34, z + lean[1] * 0.5 - k, rad], [x + lean[0] * 0.6 - k, y + h * 0.66, z + lean[1] * 0.6 + k, rad * 0.7], [x + lean[0], y + h * 0.92, z + lean[1], rad * 0.3]];
  m.use({ color: [0.13, 0.085, 0.085], kind: K.BARK, seed }); limb(m, A, 5, 3);
  // Grass and scrub about the foot, so it grows out of the slope instead of standing on it.
  if (foot) for (let i = 0; i < 3; i++) { const a = seed * 6 + i * 2.1, w = rad * r.range(2.4, 3.8); stand(m, x + Math.cos(a) * rad * 1.7, y - 0.3, z + Math.sin(a) * rad * 1.7, w, w * 0.8, r.pick(i ? LEAF.TUFT : LEAF.SHRUB), tone(i ? GREEN.grass : GREEN.shrub, r), r.next(), 0.15); }
  for (let i = 0; i < 6; i++) {
    const t = Math.max(foot ? 0 : Math.min(0.9, 8 / h), 0.42 + (i / 5) * 0.56), a = i * 2.5 + seed * 6, reach = h * 0.22 * (1.25 - t) + 0.15, bx = x + lean[0] * t, bz = z + lean[1] * t, px = bx + Math.cos(a) * reach, pz = bz + Math.sin(a) * reach, size = h * r.range(0.17, 0.24) * (1.3 - t * 0.5);
    if (i < 4) { m.use({ color: [0.13, 0.085, 0.085], kind: K.BARK, seed }); limb(m, [[bx, y + h * (t - 0.08), bz, rad * 0.45], [px, y + h * t, pz, rad * 0.26]], 3, 3); }
    for (let j = 0; j < 2; j++) card(m, px + r.range(-0.5, 0.5) * size, y + h * t + size * (0.1 + j * 0.24), pz + r.range(-0.5, 0.5) * size, size * (1 - j * 0.25), size * 0.46, r.pick(LEAF.BROAD), c, seed, Math.cos(a) * 0.3, 0.9, Math.sin(a) * 0.3, 0.08);
  }
}
/** Pines on their bank. A screen is planted thick, scrub to the ground; a row is a few old giants you see the water between, leaning out over it, and a red gate among them with its lamps lit. */
function* grove(c: ChunkCtx, r: Rng, q: Grove, sea: -1 | 1, spot: (s: number, side: -1 | 1, out: number, room?: number) => number | null, p: number[]): Generator<void, void> {
  const { solid: m, glows, leg, from, to } = c, a = Math.max(from, q.from), b = Math.min(to, q.to), away = (s: number, k: number): [number, number] => { const f = leg.at(s); return [Math.cos(f.heading) * sea * k + Math.sin(f.heading) * r.range(-1.5, 1.5), Math.sin(f.heading) * sea * k - Math.cos(f.heading) * r.range(-1.5, 1.5)]; };
  if (q.kind === 'row') {
    const mid = (q.from + q.to) / 2; let i = 0;
    for (let s = q.from + 6; s < q.to; s += 12 + ((i * 7) % 5) * 2.1, i++) { if (s < a || s >= b || (s > mid - 13 && s < mid + 6) || spot(s, sea, 2.6 + (i % 3) * 1.1, 1) === null) continue; yield; pine(m, r, p[0]!, p[1]!, p[2]!, r.range(14, 18), false, away(s, r.range(1.5, 4.5)), false, 1.35); }
    if (mid >= a && mid < b && spot(mid, sea, 4.2, 1) !== null) { yield; const f: Spot = { x: p[0]!, y: p[1]!, z: p[2]!, heading: leg.at(mid).heading - sea * 0.95, side: sea }; torii(m, f, 0, 0, 0, 3.1, 4.4); yield; for (const e of [-1, 1]) lantern(m, glows, f, e * 2.5, -0.7, 0, 1.25); const l = put(f, 0, -0.1, 2.55); m.use({ color: [0.95, 0.3, 0.1], kind: K.PLASTER, glow: 0.7, seed: 0.2 }); limb(m, [[...l, 0.12], [l[0], l[1] + 0.1, l[2], 0.3], [l[0], l[1] + 0.55, l[2], 0.3], [l[0], l[1] + 0.68, l[2], 0.12]], 8); glows.add([l[0], l[1] + 0.3, l[2]], [0.6, 0.24, 0.08], 1.6, 3); glows.add(put(f, 0, -0.8, 2), [0.46, 0.18, 0.06], 4.2, 3); }
    for (let s = a, n = 0; s < b; s += r.range(0.9, 2)) { if (++n % 30 === 0) yield; if (spot(s, sea, r.range(0.9, 7.5), 0.4) === null) continue; const k = r.range(0.6, 1.1); stand(m, p[0]!, p[1]! - 0.12, p[2]!, 0.95 * k, 0.6 * k, r.pick(LEAF.TUFT), tone(GREEN.grass, r), r.next(), 0.4); }
    return;
  }
  // Nearest the road the trunks, behind them a wall of leaves down to the ground.
  for (let s = a + r.next() * 3; s < b; s += r.range(3.6, 5.2)) { if (spot(s, sea, r.range(2.4, 4.6), 1) === null) continue; yield; pine(m, r, p[0]!, p[1]!, p[2]!, r.range(10, 15), false, away(s, r.range(-0.6, 1.4)), false, 1.1); }
  for (const [out, gap, k0] of [[6.3, 2.3, 2.7], [8.3, 2.6, 3.4]] as const) for (let s = a, n = 0; s < b; s += gap) { if (++n % 12 === 0) yield; const k = k0 * r.range(0.8, 1.2); if (spot(s + r.next(), sea, out + r.range(-0.5, 0.5), 1) !== null) stand(m, p[0]!, p[1]! - 1.2, p[2]!, k, k * 1.05, r.pick(LEAF.TREE), tone(GREEN.pine, r), r.next(), 0.1); }
  for (let s = a, n = 0; s < b; s += 1.1) { if (++n % 24 === 0) yield; const k = r.range(0.8, 1.4), out = 0.9 + k * 0.7 + r.next() * 2.6; if (spot(s, sea, out, 0.5) !== null) stand(m, p[0]!, p[1]! - 0.3, p[2]!, 1.35 * k, 0.85 * k, r.pick(r.chance(0.7) ? LEAF.SHRUB : LEAF.FERN), tone(GREEN.shrub, r), r.next(), 0.15); }
}
/** Squid hung out to dry on a line between two poles. */
export function squid(m: ChunkCtx['solid'], r: Rng, q: Spot, a: number, b: number, y: number, l: number): void {
  m.use({ color: TIMBER, kind: K.WOOD, seed: 0.4 }); for (const s of [-1, 1]) block(m, q, a + (s * l) / 2, b, y, 0.09, 0.09, 2); for (const h of [1.1, 1.85]) block(m, q, a, b, y + h, l, 0.05, 0.05, true);
  for (const h of [1.1, 1.85]) for (let i = 0; i < 9; i++) { const x = a - l / 2 + 0.25 + (i / 8) * (l - 0.5), w = 0.13, d = b + r.range(-0.03, 0.03); m.use({ color: [0.62, 0.52, 0.42], kind: K.PLASTER, seed: r.next(), sway: 0.05 }); face(m, q, [[x - 0.03, d, y + h - 0.52], [x + 0.03, d, y + h - 0.52], [x + w, d, y + h - 0.12], [x - w, d, y + h - 0.12]]); face(m, q, [[x - w, d, y + h - 0.12], [x + w, d, y + h - 0.12], [x, d, y + h + 0.02], [x, d, y + h + 0.02]]); }
}
function scarecrow(m: ChunkCtx['solid'], r: Rng, q: Spot): void {
  m.use({ color: TIMBER, kind: K.WOOD, seed: 0.4 }); block(m, q, 0, 0, -0.3, 0.08, 0.08, 2.1); block(m, q, 0, 0, 1.25, 1.7, 0.07, 0.07, true);
  m.use({ color: r.pick<Rgb>([[0.14, 0.2, 0.42], [0.45, 0.12, 0.1], [0.4, 0.34, 0.22]]), kind: K.PLASTER, seed: r.next() });
  for (const s of [-1, 1]) { face(m, q, [[-0.34, s * 0.1, 0.55], [0.34, s * 0.1, 0.55], [0.24, s * 0.06, 1.42], [-0.24, s * 0.06, 1.42]]); for (const t of [-1, 1]) face(m, q, [[t * 0.2, s * 0.06, 1.12], [t * 0.78, s * 0.08, 1.05], [t * 0.78, s * 0.05, 1.36], [t * 0.2, s * 0.05, 1.42]]); }
  const h = put(q, 0, 0, 1.45); m.use({ color: [0.5, 0.42, 0.3], kind: K.PLASTER, seed: 0.3 }); limb(m, [[...h, 0.1], [h[0], h[1] + 0.14, h[2], 0.17], [h[0], h[1] + 0.32, h[2], 0.12]], 7);
  m.use({ color: [0.42, 0.32, 0.15], kind: K.GRASS, seed: 0.3 }); limb(m, [[h[0], h[1] + 0.24, h[2], 0.46], [h[0], h[1] + 0.5, h[2], 0.02]], 9);
}
/** A small wooden boat with a lamp up its mast, floating at the spot's own height. */
export function boat(m: ChunkCtx['solid'], glows: ChunkCtx['glows'], r: Rng, q: Spot, a: number, b: number, k: number, lit: boolean, shine = 0): void { // shine: how much light falls on it from a lamp overhead
  const hull = r.pick<Rgb>([[0.5, 0.5, 0.48], [0.12, 0.26, 0.4], [0.42, 0.13, 0.1]]), S = [[-3.4, 0.72, 1.0], [-1.6, 1.0, 0.86], [0.6, 1.05, 0.88], [2.4, 0.72, 1.08], [3.9, 0.04, 1.5]] as const, seed = r.next();
  for (let i = 0; i < 4; i++) {
    const [x0, w0, y0] = S[i]!, [x1, w1, y1] = S[i + 1]!;
    for (const s of [-1, 1]) { m.use({ color: hull, kind: K.PLASTER, seed, glow: shine }); face(m, q, [[a + x0 * k, b + s * w0 * 0.62 * k, -0.3], [a + x1 * k, b + s * w1 * 0.5 * k, -0.3], [a + x1 * k, b + s * w1 * k, y1 * k], [a + x0 * k, b + s * w0 * k, y0 * k]]); m.use({ color: [0.6, 0.58, 0.52], kind: K.WOOD, seed }); face(m, q, [[a + x0 * k, b + s * w0 * 1.03 * k, (y0 - 0.16) * k], [a + x1 * k, b + s * w1 * 1.03 * k, (y1 - 0.16) * k], [a + x1 * k, b + s * w1 * 1.03 * k, y1 * k], [a + x0 * k, b + s * w0 * 1.03 * k, y0 * k]]); }
    m.use({ color: [0.24, 0.17, 0.13], kind: K.WOOD, seed }); face(m, q, [[a + x0 * k, b - w0 * k, (y0 - 0.12) * k], [a + x1 * k, b - w1 * k, (y1 - 0.12) * k], [a + x1 * k, b + w1 * k, (y1 - 0.12) * k], [a + x0 * k, b + w0 * k, (y0 - 0.12) * k]]);
  }
  m.use({ color: hull, kind: K.PLASTER, seed, glow: shine }); face(m, q, [[a - 3.4 * k, b - 0.45 * k, -0.3], [a - 3.4 * k, b + 0.45 * k, -0.3], [a - 3.4 * k, b + 0.72 * k, k], [a - 3.4 * k, b - 0.72 * k, k]]);
  m.use({ color: [0.52, 0.52, 0.5], kind: K.PLASTER, seed: seed * 0.5, glow: shine }); block(m, q, a - 1.5 * k, b, 0.75 * k, 1.7 * k, 1.3 * k, 1.45 * k); m.use({ color: [0.3, 0.36, 0.42], kind: K.PLASTER }); block(m, q, a - 1.5 * k, b, 2.2 * k, 2 * k, 1.6 * k, 0.1 * k, true);
  m.use(lit ? { color: WARM, kind: K.PLAIN, glow: 0.7 } : { color: INK, kind: K.GLASS }); block(m, q, a - 0.63 * k, b, 1.4 * k, 0.05, 0.95 * k, 0.5 * k); block(m, q, a - 1.4 * k, b - 0.65 * k, 1.4 * k, 0.9 * k, 0.05, 0.5 * k);
  m.use({ color: [0.3, 0.24, 0.2], kind: K.WOOD, seed: 0.2 }); const t = put(q, a + 0.4 * k, b, 0.7 * k); limb(m, [[...t, 0.06], [t[0], t[1] + 3.6 * k, t[2], 0.035]], 4);
  if (lit) { m.use({ color: [1, 0.8, 0.5], kind: K.PLAIN, glow: 1 }); block(m, q, a + 0.4 * k, b, 4.1 * k, 0.22, 0.22, 0.24, true); glows.add(put(q, a + 0.4 * k, b, 4.2 * k), [1, 0.66, 0.32], 1.7, 1); glows.add(put(q, a - 0.4 * k, b, 1.6 * k), [0.8, 0.46, 0.2], 1.4, 0.5); }
}
/** A squid boat at work: rows of lamps strung over the deck, so bright that the sea is lit all round it and you see it from round the last bend but one. */
function* lampBoat(c: ChunkCtx, r: Rng, f: Spot): Generator<void, void> {
  // In rain and fog the air takes most of it before it reaches you, so they burn brighter.
  const { solid: m, glows } = c, up = carry(c), lit = (R: number, G: number, B: number): Rgb => [R * up, G * up, B * up], q: Spot = { ...f, heading: f.heading + r.range(-0.35, 0.35) }, H = 9.4; boat(m, glows, r, q, 0, 0, 3.5, true); yield;
  m.use({ color: [0.3, 0.3, 0.32], kind: K.METAL, seed: 0.3 });
  for (const b of [-1.7, 1.7]) block(m, q, 1, b, H + 0.6, 21, 0.1, 0.1, true); for (const a of [-9, 1.6, 11.2]) for (const b of [-1.7, 1.7]) block(m, q, a, b, 2.4, 0.14, 0.14, H - 1.7);
  for (const b of [-1.7, 1.7]) { yield; for (let i = 0; i < 10; i++) { const a = -8.6 + i * 2.13; m.use({ color: [1, 0.93, 0.72], kind: K.PLAIN, glow: 1 }); block(m, q, a, b, H - 0.3, 0.62, 0.62, 0.85, true); if (b < 0) glows.add(put(q, a, b, H), lit(1.6, 1.25, 0.66), 3.4, 0.6); } }
  // On the deck, on the air, and down on the water.
  yield; glows.add(put(q, 1, 0, 7), lit(1.1, 0.78, 0.36), 24, 3); glows.add(put(q, 1, -1, 5), lit(1, 0.72, 0.34), 11, 3); for (const a of [-8, -4, 0, 4, 8]) glows.add(put(q, a, -2, H), lit(1.5, 1.1, 0.52), 6.5, 10 + H);
}
/** A fisherman's cottage by the road, supper late: every window lit, squid on the line, a lamp by the door. */
function* cottage(c: ChunkCtx, r: Rng, at: Spot): Generator<void, void> {
  const { solid: m, glows } = c, q: Spot = { ...at, heading: at.heading - at.side * 0.5 }; house(m, glows, r, q, 0, 0.4, -0.05, 6.8, 4.6, { lit: 0.9, shop: true, roof: r.pick(TILES), hip: r.chance(0.5) ? 1.1 : 0 }); yield;
  glows.add(put(q, 0, -2.9, 1.5), [0.44, 0.22, 0.08], 6.5, 3); lantern(m, glows, q, -4.3, -2.6, 0, 1.2); squid(m, r, q, 5.2, -1.6, 0, 3); yield;
  m.use({ color: [0.32, 0.24, 0.16], kind: K.WOOD, seed: r.next() }); block(m, q, 2.4, -2.7, 0, 0.9, 0.6, 0.45); block(m, q, 2.6, -2.7, 0.45, 0.8, 0.55, 0.4); const b = put(q, -2.7, -2.7, 0.3); m.use({ color: [0.6, 0.2, 0.06], kind: K.PLASTER, seed: 0.4 }); boulder(m, r, ...b, 0.36, 0.36, 0.36, false);
  for (const a of [-3.6, 3.7]) stand(m, ...put(q, a, -2.3, -0.3), 0.7, 0.65, r.pick(LEAF.HYDRANGEA), GREEN.fern, r.next(), 0.1, HYDRANGEA);
}
/** A stone quay under the sea wall with boats tied up, nets, squid drying and a lamp or two. */
function* harbour(c: ChunkCtx, r: Rng, f: Spot): Generator<void, void> {
  const { solid: m, glows } = c, y = 1.35;
  m.use({ color: [0.34, 0.32, 0.31], kind: K.CONCRETE, seed: 0.2 }); block(m, f, 0, 3.6, -2, 58, 9, y + 2); block(m, f, 27, 14, -2, 5, 14, y + 2); m.use({ color: [0.36, 0.34, 0.3], kind: K.CONCRETE, seed: 0.4 }); block(m, f, 0, 7.9, y, 58, 0.45, 0.3); block(m, f, 24.7, 14, y, 0.45, 13, 0.3);
  for (const [a, b, k] of [[-19, 10.7, 1.05], [-8.5, 10.6, 0.95], [3.4, 10.8, 1.15], [14, 10.6, 0.9], [-13, 14.2, 1]] as const) { yield; boat(m, glows, r, f, a + r.range(-1, 1), b, k, r.chance(0.72)); }
  yield; squid(m, r, f, -20, 2.6, y, 4); yield; squid(m, r, f, -14.6, 2.6, y, 4); squid(m, r, f, 6, 2, y, 4);
  yield; house(m, glows, r, f, 13.5, 2.2, y - 0.25, 9, 4.4, { lit: 0.6, hip: 0, wall: [0.24, 0.27, 0.29], roof: [0.2, 0.12, 0.1] }); yield; house(m, glows, r, f, -4.5, 2, y - 0.25, 6, 4, { lit: 0.4, hip: 0 });
  for (const a of [-24, -1, 22]) { m.use({ color: [0.2, 0.22, 0.25], kind: K.METAL }); const p = put(f, a, 7.2, y); limb(m, [[...p, 0.07], [p[0], p[1] + 4, p[2], 0.05]], 5); m.use({ color: [1, 0.8, 0.5], kind: K.PLAIN, glow: 1 }); block(m, f, a, 7.2, y + 4, 0.4, 0.4, 0.22, true); glows.add([p[0], p[1] + 4.1, p[2]], [1, 0.62, 0.3], 2.4, 1); }
  yield;
  // A path carries on over the railway to a little shrine on a rock, with a crossing where it meets the line.
  m.use({ color: [0.32, 0.3, 0.29], kind: K.CONCRETE, seed: 0.5 }); block(m, f, 27, 28.6, -2, 2.6, 15.4, RAIL_H + 2);
  yield; m.use({ color: [0.16, 0.165, 0.2], kind: K.ROCK, seed: 0.3 }); boulder(m, r, ...put(f, 27, 41, 0), 6, 2.6, 5.4); yield; boulder(m, r, ...put(f, 31, 43, 0), 3, 3.6, 3); torii(m, f, 27, 37.4, 1.4, 1.9, 2.6); lantern(m, glows, f, 24.9, 38.6, 1.8, 0.8); pine(m, r, ...put(f, 28.6, 42.6, 1.8), 6.5, false);
  yield;
  for (const [b, s] of [[21.6, -1], [29.6, 1]] as const) {
    for (let i = 0; i < 6; i++) { m.use({ color: i % 2 ? [0.62, 0.42, 0.03] : [0.03, 0.03, 0.035], kind: K.PLASTER, seed: 0.3 }); block(m, f, 25.5, b, RAIL_H + i * 0.5, 0.13, 0.13, 0.5); }
    for (const k of [-1, 1]) { m.use({ color: [0.62, 0.42, 0.03], kind: K.PLASTER, seed: 0.3 }); const z = b + s * 0.09, h = RAIL_H + 2.75; face(m, f, [[25.5 - 0.55, z, h - k * 0.4 - 0.09], [25.5 + 0.55, z, h + k * 0.4 - 0.09], [25.5 + 0.55, z, h + k * 0.4 + 0.09], [25.5 - 0.55, z, h - k * 0.4 + 0.09]]);
      m.use({ color: [0.3, 0.02, 0.02], kind: K.RAILCAR }); const x = 25.5 + k * 0.32; for (const d of [-0.1, 0.12]) face(m, f, [[x - 0.17, b + d, RAIL_H + 1.8], [x + 0.17, b + d, RAIL_H + 1.8], [x + 0.17, b + d, RAIL_H + 2.14], [x - 0.17, b + d, RAIL_H + 2.14]], [50, k > 0 ? 0 : 0.5, 50, k > 0 ? 0 : 0.5]); }
  }
  yield;
  // Buoys, crates, a heap of net.
  for (let i = 0; i < 9; i++) { const a = r.range(-26, 24), b = r.range(4.6, 6.8); if (r.chance(0.5)) { m.use({ color: r.pick<Rgb>([[0.6, 0.2, 0.06], [0.08, 0.28, 0.26], [0.5, 0.44, 0.1]]), kind: K.PLASTER, seed: r.next() }); boulder(m, r, ...put(f, a, b, y + 0.3), 0.42, 0.42, 0.42, false); } else { m.use({ color: [0.32, 0.24, 0.16], kind: K.WOOD, seed: r.next() }); block(m, f, a, b, y, 0.9, 0.6, 0.45); } }
}
