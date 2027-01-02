import { Rng, lerp } from '../../core/rng';
import type { Rgb } from '../../core/types';
import { K } from '../../paint/mesher';
import { opposite } from '../road/layout';
import { LEAF } from '../../paint/surfaces/nature-atlas';
import { hoarding } from './inner-buildings';
import { PALE, RED, SODIUM, STEEL, TUBE, WARM, beam, shade, type Lot, type Site } from './inner-kit';
import type { SignArt } from './inner-signs';
import { GREEN, broad, root } from './touge-plants';

/** Gives a plot at (e along, d out) of the stretch being dressed. */
type At = (e: number, d: number) => Lot;
type V = [number, number, number];
/** Made ground stands this far over the water. */
export const DRY = 6.2;

// ── The great bridge ──

/** Towers astride both carriageways and their cables going by overhead. `stayed`: straight cables in a fan; otherwise one long sag with hangers. */
export function* bridgeSpan(site: Site, middle: number, reach: number, stayed: boolean): Generator<void, void> {
  const { leg, from, to, m, glows } = site, at = reach * 0.52, H = 66, gap = 11.5, paint: Rgb = stayed ? [0.78, 0.8, 0.8] : [0.7, 0.24, 0.14];
  // Where each cable plane meets the deck: beyond the barrier on the left, beyond the opposite carriageway on the right.
  const edge = (s: number, side: number): number => side * (leg.at(s).half + (side > 0 ? (opposite(leg, s) ? 20.6 : 4.2) : 3.6)), P = (s: number, d: number, h: number): V => { const f = leg.at(s); return [f.x + Math.cos(f.heading) * d, f.y + h, f.z + Math.sin(f.heading) * d]; };
  const seat = 13.5, top = H - 3, towers = [middle - at, middle + at];
  for (const side of [-1, 1]) {
    yield;
    // A steel edge beam carries the cables, with a lamp at every one.
    for (let s = Math.max(from, middle - reach); s < Math.min(to, middle + reach) - 0.1; s += 20) {
      const e = Math.min(s + 20, to, middle + reach), a = edge(s, side), b = edge(e, side); m.use({ color: shade(paint, 0.7), kind: K.WALL, seed: 0.3 }).near(s, a, 0);
      for (const [y0, y1, o0, o1] of [[-2.4, 0.4, 0.5, 0.5], [0.4, 0.4, 0.5, -1.6], [0.4, -2.4, -1.6, -1.6]] as const) m.quad(P(s, a + side * o0, y0), P(e, b + side * o0, y0), P(e, b + side * o1, y1), P(s, a + side * o1, y1));
    }
    const cable = (s: number): number => { // height of the main cable, for the sagging kind
      const u = (s - middle) / at; return Math.abs(u) <= 1 ? lerp(6, top, u * u) : lerp(top, 1, Math.min(1, (Math.abs(s - middle) - at) / (reach - at)));
    };
    // At each end the cable goes down into a great block of concrete.
    for (const end of [-1, 1]) { const s = middle + end * reach; if (s < from || s >= to) continue; const d = edge(s, side) + side * 2.4, p = P(s, d, site.lot(s, 0, 1).ground - 1), h = -site.lot(s, 0, 1).ground, y = leg.at(s).heading; m.use({ color: shade(PALE, 0.8), kind: K.BLOCKS, seed: 0.6 }).near(s, d, 0).box(p[0], p[1], p[2], y, 5.6, h + 1.4, 19); m.use({ color: shade(PALE, 0.72), kind: K.CONCRETE, seed: 0.3 }).box(p[0], p[1] + h + 1.4, p[2], y, 2.6, 2.6, 7); m.use({ color: shade(PALE, 0.9), kind: K.CONCRETE, seed: 0.2 }).box(p[0], p[1] + h + 1.4, p[2], y, 6, 0.4, 19.4); }
    const first = Math.ceil((from - middle) / gap), last = Math.ceil((to - middle) / gap);
    for (let i = first; i < last; i++) {
      const s = middle + i * gap; if (Math.abs(s - middle) > reach) continue; const d = edge(s, side), foot = P(s, d, 0.4); m.use({ color: shade(paint, 0.95), kind: K.PLAIN, glow: 0.05 });
      if (stayed) { const tw = towers[i < 0 ? 0 : 1]!, far = Math.abs(s - tw); if (far > 8 && far < at + 4) { const h = lerp(27, top, Math.min(1, far / at)), t = P(tw, edge(tw, side) * 0.985, h); beam(m, foot, t, 0.34, [s, d, 20]); } }
      else { const a = P(s, d, cable(s)); if (cable(s) > 2.4 && Math.abs(Math.abs(s - middle) - at) > 4) beam(m, foot, a, 0.16, [s, d, 10]); const n = s + gap; if (Math.abs(n - middle) <= reach + 0.1) beam(m, a, P(n, edge(n, side), cable(n)), 0.55, [s, d, 30]); glows.add(a, [0.5, 0.78, 0.7], 0.9, 0.4); }
      m.use({ color: [0.85, 1, 0.9], glow: 0.9 }).near(s, d, 1).box(foot[0], foot[1] + 0.05, foot[2], 0, 0.35, 0.45, 0.35); glows.add([foot[0], foot[1] + 0.4, foot[2]], [0.42, 0.62, 0.52], 0.8, 0.5);
    }
  }
  yield;
  for (const s of towers) if (s >= from && s < to) {
    const l = edge(s, -1), r = edge(s, 1), foot = site.lot(s, 0, 1).ground, w = 3.8, f = leg.at(s), leanIn = stayed ? 0.985 : 0.96;
    const leg4 = (y0: number, y1: number, d0: number, d1: number): void => { // a tapering box, lit from the deck upwards
      m.use({ color: paint, kind: K.TOWER, seed: 0.2, glow: 0.62 }); const q = (d: number, y: number, a: number, e: number, k: number): V => { const g = P(s, d + a * w * k * 0.5, y); return [g[0] + Math.sin(f.heading) * e * w * 0.62 * k, g[1], g[2] - Math.cos(f.heading) * e * w * 0.62 * k]; };
      const k0 = 1 - Math.max(0, y0) * 0.005, k1 = 1 - Math.max(0, y1) * 0.005, C = [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const;
      for (let i = 0; i < 4; i++) { const a = C[i]!, b = C[(i + 1) % 4]!; m.quad(q(d0, y0, a[0], a[1], k0), q(d0, y0, b[0], b[1], k0), q(d1, y1, b[0], b[1], k1), q(d1, y1, a[0], a[1], k1), { roads: [[s, d0, y0], [s, d0, y0], [s, d1, y1], [s, d1, y1]] }); }
    };
    const inwards = (d: number, y: number): number => { const c = (l + r) / 2; return c + (d - c) * lerp(1, leanIn, Math.max(0, y) / H); };
    for (const d of [l - 1.6, r + 1.6]) { leg4(foot, 0, d, d); for (let y = 0; y < H; y += H / 4) leg4(y, y + H / 4, inwards(d, y), inwards(d, y + H / 4)); m.use({ color: PALE, kind: K.CONCRETE }).near(s, d, -14); const p = P(s, d, foot); m.box(p[0], p[1] - 1, p[2], f.heading, 13, 5, 17); }
    for (const [y, h] of [[seat, 4], [H * 0.62, 3], [H - 4, 4]] as const) { const a = P(s, inwards(l - 1.6, y), y), b = P(s, inwards(r + 1.6, y), y); m.use({ color: paint, kind: K.TOWER, seed: 0.2, glow: 0.62 }).near(s, 0, y + 1); const n: V = [Math.sin(f.heading) * 1.5, 0, -Math.cos(f.heading) * 1.5];
      for (const k of [-1, 1]) m.quad([a[0] + n[0] * k, a[1], a[2] + n[2] * k], [b[0] + n[0] * k, b[1], b[2] + n[2] * k], [b[0] + n[0] * k, b[1] + h, b[2] + n[2] * k], [a[0] + n[0] * k, a[1] + h, a[2] + n[2] * k]);
      for (const up of [0, h]) m.quad([a[0] - n[0], a[1] + up, a[2] - n[2]], [b[0] - n[0], b[1] + up, b[2] - n[2]], [b[0] + n[0], b[1] + up, b[2] + n[2]], [a[0] + n[0], a[1] + up, a[2] + n[2]]); }
    for (const d of [l - 1.6, r + 1.6]) { const p = P(s, inwards(d, H), H); m.use({ color: RED, kind: K.BLINK, seed: 0.4 }).near(s, d, H).box(p[0], p[1], p[2], 0, 1, 1.2, 1); glows.add([p[0], p[1] + 0.6, p[2]], [0.75, 0.09, 0.05], 3.6, 0); glows.add([p[0], p[1] + 0.6, p[2]], [0.4, 0.05, 0.03], 3, 10 + H - foot); for (const y of [8, 28]) glows.add(P(s, inwards(d, y), y), stayed ? [0.16, 0.24, 0.27] : [0.3, 0.13, 0.06], 13, 0); }
  }
}

// ── The terminal ──

/** Boxes in blocks, five along and up to five high, lanes between them. The rows step in height so the edge is a skyline. */
export function* containers(site: Site, at: At, half: number, r: Rng): Generator<void, void> {
  const L = 12.4, H = 2.7, W = 2.5;
  for (let row = 0; row < 4; row++) for (let e = -half + 8; e < half - 8; ) {
    const n = r.int(2, 3), long = n * L, mid = e + long / 2; if (e + long > half - 2) break; const t = at(mid, 4 + row * 22), across = r.int(3, 5), g = t.ground + DRY;
    if (site.free(t.s, t.d, t.side, across * W, long)) {
      // Each block is a few steps, so tops never line up.
      let o = 0; for (let k = 0; k < across; k++) { const up = Math.max(2, r.int(4, 8) - (k === 0 ? r.int(0, 2) : 0)), cut = r.chance(0.35) ? 1 : 0, l = long - cut * L, z = -long / 2; t.use({ color: [0.5, 0.5, 0.5], kind: K.CONTAINER, seed: r.next(), glow: 0 });
        t.sides(o, o + W - 0.08, z, z + l, g, g + up * H, 'r', [n - cut, 1, up]); t.sides(o, o + W - 0.08, z, z + l, g, g + up * H, 'nf', [n - cut, 0.2, up]); t.flat(o, o + W - 0.08, z, z + l, g + up * H); o += W; }
    }
    e += long + r.range(3, 7); yield;
  }
  // A straddling gantry over one block, lamps on.
  const t = at(r.range(-10, 10), 3), g = t.ground + DRY, c: Rgb = r.pick([[0.72, 0.3, 0.08], [0.14, 0.34, 0.5], [0.72, 0.56, 0.14]] as Rgb[]); if (!site.free(t.s, t.d, t.side, 22, 14)) return;
  t.use({ color: c, kind: K.PLAIN, seed: 0.2, glow: 0.06 }); for (const e of [-5, 5]) { for (const o of [-1.2, 19]) t.box(o - 0.5, o + 0.5, e - 0.5, e + 0.5, g, g + 27, 'nrfo'); t.box(-3, 21, e - 0.6, e + 0.6, g + 27, g + 28.8, 'nrfotb'); } t.box(-1.6, -0.8, -5, 5, g + 5, g + 6, 'ronfb').box(18.6, 19.4, -5, 5, g + 5, g + 6, 'ronfb');
  t.use({ color: [0.8, 0.78, 0.7], kind: K.PLAIN }).box(7, 10, -4, 4, g + 28.8, g + 31.4, 'nrfot').use({ color: WARM, glow: 0.8 }).box(8, 9.6, -5.8, -4.6, g + 23.2, g + 25.4, 'nrfob'); t.light(-1.2, -5.8, g + 26.6, [0.9, 0.62, 0.32], 2).light(19, -5.8, g + 26.6, [0.9, 0.62, 0.32], 2).light(8.8, -6, g + 24.4, [0.4, 0.28, 0.14], 2);
}

/** A ship-to-shore crane, its long arm over the water or lifted against the sky. */
export function crane(site: Site, t: Lot, o: number, e: number, r: Rng): void {
  if (!site.clear(t, o, e, 34)) return; const g = t.ground + DRY, c: Rgb = r.pick([[0.78, 0.26, 0.1], [0.74, 0.72, 0.66], [0.16, 0.36, 0.5]] as Rgb[]), H = 34, W = 24, up = r.chance(0.5);
  t.use({ color: c, kind: K.PLAIN, seed: 0.3, glow: 0.1 });
  for (const z of [-9, 9]) { t.bar([o, e + z, g], [o + 1.5, e + z * 0.72, g + H], 1.7).bar([o + W, e + z, g], [o + W - 1.5, e + z * 0.72, g + H], 1.7).bar([o + 0.6, e + z * 0.9, g + 13], [o + W - 0.6, e + z * 0.9, g + 13], 1.3).bar([o + 0.8, e + z * 0.9, g + 14], [o + W - 1.4, e + z * 0.72, g + H], 0.9); }
  t.bar([o + 0.3, e - 9, g + 6], [o + 0.3, e + 9, g + 6], 1.1).bar([o + W - 0.3, e - 9, g + 6], [o + W - 0.3, e + 9, g + 6], 1.1).bar([o + 1.5, e - 6.5, g + H], [o + 1.5, e + 6.5, g + H], 1.4).bar([o + W - 1.5, e - 6.5, g + H], [o + W - 1.5, e + 6.5, g + H], 1.4);
  // Girder, arm (out over the water), mast and stays.
  const tip: V = up ? [o + W + 11, e, g + H + 47] : [o + W + 50, e, g + H + 1.5], root: V = [o + W, e, g + H + 1.5], mast: V = [o + W - 3, e, g + H + 21];
  for (const z of [-2.6, 2.6]) { t.bar([o - 16, e + z, g + H + 1.5], [root[0], e + z, root[2]], 1.5).bar([root[0], e + z, root[2]], [tip[0], e + z, tip[2]], 1.3).bar([o + 1.5, e + z * 2, g + H], [mast[0], e + z * 0.5, mast[2]], 0.8).bar([o + W - 1.5, e + z * 2, g + H], [mast[0], e + z * 0.5, mast[2]], 1); t.bar([mast[0], e + z * 0.5, mast[2]], [lerp(root[0], tip[0], 0.86), e + z, lerp(root[2], tip[2], 0.86)], 0.35).bar([mast[0], e + z * 0.5, mast[2]], [lerp(root[0], tip[0], 0.45), e + z, lerp(root[2], tip[2], 0.45)], 0.35).bar([mast[0], e + z * 0.5, mast[2]], [o - 14, e + z, g + H + 2], 0.35); }
  t.use({ color: shade(PALE, 0.9), kind: K.CORRUGATED, seed: 0.4 }).box(o - 12, o - 2, e - 4, e + 4, g + H + 2.3, g + H + 7.4).use({ color: WARM, glow: 0.85 }).box(o + W - 9, o + W - 6.6, e - 1.4, e + 1.4, g + H - 3, g + H - 0.6, 'nrfob');
  for (const k of [0.04, 0.32, 0.6, 0.9]) t.lightOver(lerp(root[0], tip[0], k), e, lerp(root[2], tip[2], k) - 1, k > 0.8 ? [0.9, 0.12, 0.07] : [1, 0.74, 0.42], k > 0.8 ? 2.4 : 2.2); t.light(o + 2, e - 9, g + 13.6, [0.9, 0.62, 0.3], 2).light(o + W, e - 9, g + 13.6, [0.9, 0.62, 0.3], 2).light(o - 8, e - 4.4, g + H + 8.6, [0.8, 0.8, 0.7], 1.5); t.light(o + W / 2, e, g + 3, [0.2, 0.11, 0.04], 17, 0);
}

/** Sheds: long roofs, big stencilled numbers, a lit dock and one door open. */
/** `art`: something painted across its gable end, long ago. */
export function* shed(site: Site, at: At, half: number, r: Rng, art: SignArt | null = null): Generator<void, void> {
  const l = half * 2 - 9, w = 34, t = at(0, r.range(5, 12)); if (!site.free(t.s, t.d, t.side, w, l)) return;
  const g = t.ground + DRY, H = art ? 20.5 : r.range(13, 19), rise = 4.5, c: Rgb = r.pick([[0.42, 0.48, 0.46], [0.5, 0.36, 0.28], [0.36, 0.4, 0.5], [0.52, 0.48, 0.38]] as Rgb[]), z0 = -l / 2, z1 = l / 2, L = t.side > 0, m = t.m;
  t.use({ color: c, kind: K.CORRUGATED, seed: r.next() }).sides(0, w, z0, z1, g, g + H, 'nrfo'); for (const z of [z0, z1]) m.quad(t.at(0, z, g + H), t.at(w, z, g + H), t.at(w / 2, z, g + H + rise), t.at(w / 2, z, g + H + rise));
  t.use({ color: shade(c, 0.72), kind: K.CORRUGATED, seed: r.next() }).flat(-0.8, w / 2, z0 - 0.6, z1 + 0.6, g + H - 0.2, g + H + rise).flat(w / 2, w + 0.8, z0 - 0.6, z1 + 0.6, g + H + rise, g + H - 0.2); for (let e = z0 + 8; e < z1; e += 14) t.use({ color: PALE, kind: K.METAL }).tube(w / 2, e, g + H + rise - 0.4, g + H + rise + 1.4, 0.9, 1.1, 7);
  const no = r.int(0, 11), num = site.signs.number[no]!, let2 = site.signs.number[12 + r.int(0, 5)]!;
  if (art) { t.sign(art, 'n', w * 0.46, z0 - 0.06, g + H - 10.4, 21, 0.2); for (const o of [4, 15.6, 27]) { t.use({ color: STEEL, kind: K.METAL }).bar([o, z0, g + H + 0.3], [o, z0 - 2, g + H + 0.7], 0.14).use({ color: [1, 0.86, 0.6], glow: 1 }).box(o - 0.5, o + 0.5, z0 - 2.2, z0 - 1.8, g + H + 0.45, g + H + 0.7, 'nrfob'); t.light(o, z0 - 1.8, g + H - 1, [0.4, 0.26, 0.12], 5, 0); } }
  else t.sign(num, 'n', w * 0.5, z0 - 0.06, g + H - 8.6, 8.4, 0.16);
  t.sign(num, 'r', -0.08, z0 + 8, g + H - 7.6, 6.6, 0.16).sign(let2, 'r', -0.08, z1 - 9, g + H - 7.6, 6.6, 0.16);
  yield; // High windows, some with a light left on; the dock; floodlights under the eaves.
  t.use({ color: c, kind: K.WINDOWS, seed: r.next(), glow: 0.35 }).wall(L ? [-0.05, z1 - 16] : [-0.05, z0 + 16], L ? [-0.05, z0 + 16] : [-0.05, z1 - 16], g + H - 5, g + H - 2.6, [0, 0, Math.round((l - 32) / 2.2), 1]);
  t.use({ color: shade(c, 0.6), kind: K.METAL }).box(-4.4, 0, z0 + 4, z1 - 4, g + 5.4, g + 5.8, 'nrftb').use({ color: [1, 0.74, 0.4], glow: 0.62 }).wall(L ? [-0.07, 6] : [-0.07, -2], L ? [-0.07, -2] : [-0.07, 6], g, g + 5);
  for (let e = z0 + 8; e < z1 - 4; e += 13) { t.use({ color: [1, 0.86, 0.6], glow: 1 }).box(-0.9, -0.2, e - 0.4, e + 0.4, g + H - 1.6, g + H - 1.2, 'nrfob'); t.light(-0.9, e, g + H - 1.5, [0.95, 0.6, 0.28], 1.8).light(-2, e, g + 4, [0.18, 0.1, 0.04], 8, 0); }
  const ad = !art && r.chance(0.8) ? site.poster() : null; if (ad) hoarding(t, 'n', w * 0.42, z0 + 6, g + H + 2.4, 15, ad, r);
}

/** Pipes, columns, tanks and stacks, and a small light on every landing. */
export function* refinery(site: Site, at: At, half: number, r: Rng, flare = false): Generator<void, void> {
  const base = at(0, 2); if (!site.free(base.s, base.d, base.side, 60, half * 2)) return; const g = base.ground + DRY;
  // Everything is one black-green tangle. What tells you it's there is the lamps, and each hangs on a rail or a landing.
  const lamp = (t: Lot, o: number, e: number, y: number, k = 1): void => { const c = r.next(), hue = c < 0.66 ? SODIUM : c < 0.92 ? TUBE : WARM; t.use({ color: hue, glow: 1 }).box(o - 0.14, o + 0.14, e - 0.14, e + 0.14, y - 0.12, y + 0.14, 'nro'); t.light(o, e, y, shade(hue, r.range(0.6, 0.95) * k), r.range(0.7, 1.25), 0.6); };
  const iron = (): Rgb => r.pick([[0.13, 0.17, 0.17], [0.1, 0.14, 0.17], [0.17, 0.15, 0.15], [0.12, 0.13, 0.2]] as Rgb[]), beam = { color: [0.09, 0.11, 0.14] as Rgb, kind: K.METAL };
  // The pipe rack along the front: thin portals, a dozen pipes of every size, loops where they must have room to stretch.
  for (let e = -half + 4; e < half; e += 9) { base.use(beam); for (const o of [0, 7.6]) base.bar([o, e, g], [o, e, g + 15], 0.34); for (const y of [8.4, 11.6, 14.6]) base.bar([-0.4, e, g + y], [8, e, g + y], 0.3); base.bar([0, e, g + 1], [7.6, e, g + 8.4], 0.16); if (r.chance(0.85)) lamp(base, -0.45, e, g + r.pick([9.3, 12.5, 15.4])); }
  for (let i = 0; i < 12; i++) { const y = [8.9, 12.1, 15.1][i % 3]!, o = 0.6 + Math.floor(i / 3) * 1.9 + r.range(-0.2, 0.2), d = r.range(0.24, 0.72); base.use({ color: iron(), kind: K.METAL, seed: r.next() }); if (i % 4 === 1) { const c = r.range(-half * 0.5, half * 0.5); base.bar([o, -half, g + y], [o, c, g + y], d).bar([o, c, g + y], [o, c, g + y + 2.6], d).bar([o, c, g + y + 2.6], [o, c + 3.4, g + y + 2.6], d).bar([o, c + 3.4, g + y + 2.6], [o, c + 3.4, g + y], d).bar([o, c + 3.4, g + y], [o, half, g + y], d); } else base.bar([o, -half, g + y], [o, half, g + y], d); }
  // Behind it, open steel frames with vessels in them, and columns ringed with landings.
  for (let i = 0; i < 6; i++) {
    yield; const t = at(-half + (i + r.range(0.3, 0.7)) * (half / 3), 15 + (i % 2) * 17 + r.range(0, 6)), color = iron(), seed = r.next();
    if (i % 2 === 0) { // a frame: decks, crossed bracing, two drums, a stair zigzagging up the near side
      const w = r.range(8, 11), l = r.range(9, 12), n = r.int(4, 6), H = 5.2, Y = (k: number): number => g + k * H; t.use(beam); for (const o of [0, w / 2, w]) for (const e of [-l / 2, l / 2]) t.bar([o, e, g], [o, e, Y(n) + (o ? 0 : 2.4)], 0.42);
      for (let k = 1; k <= n; k++) { const y = Y(k); t.use(beam).box(-0.6, w + 0.6, -l / 2 - 0.6, l / 2 + 0.6, y - 0.14, y, 'nrtb').bar([-0.6, -l / 2 - 0.6, y + 1.1], [w + 0.6, -l / 2 - 0.6, y + 1.1], 0.1).bar([-0.6, -l / 2 - 0.6, y + 1.1], [-0.6, l / 2 + 0.6, y + 1.1], 0.1); const up = k % 2 ? 1 : -1; t.bar([0, (-l / 2) * up, y - H], [0, (l / 2) * up, y], 0.2).bar([w / 2 - (w / 2) * up, -l / 2, y - H], [w / 2 + (w / 2) * up, -l / 2, y], 0.2);
        t.use({ color: [0.2, 0.2, 0.22], kind: K.METAL }).bar([w * (up > 0 ? 0.15 : 0.85), -l / 2 - 1, y - H], [w * (up > 0 ? 0.85 : 0.15), -l / 2 - 1, y], 0.4); lamp(t, r.range(0, w), -l / 2 - 0.7, y - 0.6, 0.9); lamp(t, -0.7, r.range(-l / 2, l / 2), y - 0.5, 0.8); if (r.chance(0.6)) lamp(t, w * r.range(0.2, 0.8), r.range(-l / 2, l / 2), y - 0.5, 0.8); }
      yield; for (const k of [1, Math.max(2, n - 2)]) { const y = Y(k) + 1.9, q = r.range(1.1, 1.6); t.use({ color, kind: K.METAL, seed }); for (const [da, db] of [[0, 1], [0.71, 0.71], [1, 0], [0.71, -0.71]] as const) t.bar([w * 0.3 + da * q * 0.1, -l * 0.42, y + db * q * 0.5], [w * 0.3 + da * q * 0.1, l * 0.42, y + db * q * 0.5], q * 1.3); }
      for (let k = 0; k < 5; k++) { const o = r.range(0.5, w - 0.5), y = Y(r.int(1, n)); t.use({ color: iron(), kind: K.METAL }).bar([o, -l / 2 - 0.35, g + 2], [o, -l / 2 - 0.35, y + 1.6], r.range(0.22, 0.5)).bar([o, -l / 2 - 0.35, y + 1.6], [Math.min(w, o + r.range(1, 4)), -l / 2 - 0.35, y + 1.6], 0.3); }
    } else { const h = r.range(28, 58), rad = r.range(1.2, 2.3), slim = r.range(0.55, 0.75); t.use({ color, kind: K.WALL, seed }).tube(0, 0, g, g + h * 0.6, rad, rad, 9, false).tube(0, 0, g + h * 0.6, g + h * 0.66, rad, rad * slim, 9, false).tube(0, 0, g + h * 0.66, g + h, rad * slim, rad * slim, 9);
      for (let y = 7, k = 0; y < h; y += r.range(6, 9), k++) { const q = (y > h * 0.62 ? rad * slim : rad) + 0.9, a = 2.2 + (k % 3) * 0.95; t.use(beam).tube(0, 0, g + y, g + y + 0.24, q, q, 8).tube(0, 0, g + y + 1.05, g + y + 1.13, q, q, 8, false); lamp(t, Math.cos(a) * q, Math.sin(a) * q, g + y + 1.5); if (k % 2) lamp(t, Math.cos(a + 1.5) * q, Math.sin(a + 1.5) * q, g + y + 1.5, 0.7); }
      t.use({ color: iron(), kind: K.METAL }).bar([-rad - 0.6, 0.5, g], [-rad - 0.6, 0.5, g + h * 0.93], 0.45).bar([-rad - 0.6, 0.5, g + h * 0.93], [0, 0, g + h * 0.98], 0.45).bar([rad + 0.5, -0.6, g + h * 0.3], [rad + 0.5, -0.6, g + h * 0.9], 0.3); t.light(0, 0, g + h + 0.8, [0.6, 0.07, 0.04], 1.6, 0); }
  }
  // One tall stack, its bands gone nearly black. Tanks far enough back to be only shapes, a string of lamps going up round each.
  yield; const st = at(r.range(-half * 0.5, half * 0.5), r.range(62, 88)), h = r.range(80, 108); for (let i = 0; i < 6; i++) { const y0 = i / 6, y1 = (i + 1) / 6; st.use({ color: i % 2 ? [0.17, 0.17, 0.2] : [0.2, 0.07, 0.07], kind: K.WALL, seed: 0.3 }).tube(0, 0, g + h * y0, g + h * y1, 3.4 - y0 * 1.6, 3.4 - y1 * 1.6, 9, i === 5); }
  for (const y of [0.55, 0.985]) for (const a of [2.2, 4.2]) { st.use({ color: RED, kind: K.BLINK, seed: r.next() }).box(Math.cos(a) * 2.4 - 0.4, Math.cos(a) * 2.4 + 0.4, Math.sin(a) * 2.4 - 0.4, Math.sin(a) * 2.4 + 0.4, g + h * y, g + h * y + 0.9, 'nrfotb'); st.light(Math.cos(a) * 2.4, Math.sin(a) * 2.4, g + h * y + 0.5, [0.75, 0.09, 0.05], 2.2, 0); }
  { const t = at(half * 0.3, 112), rad = r.range(12, 15); if (site.clear(t, 0, 0, rad)) { t.use({ color: [0.13, 0.17, 0.18], kind: K.WALL, seed: r.next() }).tube(0, 0, g, g + 13, rad, rad, 14, false).tube(0, 0, g + 13, g + 15.4, rad, 0.4, 14, false).use(beam).tube(0, 0, g + 12.4, g + 12.8, rad + 0.7, rad + 0.7, 14, false); for (let i = 0; i < 9; i++) { const a = 2 + i * 0.26, q = rad + 0.7, y = g + 1.6 + i * 1.45; t.use(beam).bar([Math.cos(a) * q, Math.sin(a) * q, y - 1.1], [Math.cos(a + 0.26) * q, Math.sin(a + 0.26) * q, y + 0.35], 0.3); if (i % 2 === 0) lamp(t, Math.cos(a) * q, Math.sin(a) * q, y); } } }
  if (!flare) return; yield; // the flame: one to a works, and the brightest thing on this shore
  const t = at(0, 50), y = g + 58; t.use({ color: [0.12, 0.14, 0.18], kind: K.LATTICE }).sides(-1.5, 1.5, -1.5, 1.5, g, y, 'nrfo', [1, 1, 18]).use(beam).bar([0, 0, g], [0, 0, y], 0.6);
  t.use({ color: [1, 0.5, 0.14], glow: 1, sway: 0.8, seed: 0.3 }).tube(0, 0, y, y + 4, 0.7, 2, 7, false).tube(0, 0, y + 4, y + 12, 2, 0.05, 7, false).use({ color: [1, 0.86, 0.5], glow: 1, sway: 0.6 }).tube(0, 0, y + 0.3, y + 3.4, 0.5, 1.1, 6, false).tube(0, 0, y + 3.4, y + 7.6, 1.1, 0.05, 6, false);
  t.lightOver(0, 0, y + 5, [1.7, 0.7, 0.2], 11).light(0, 0, y + 7, [0.42, 0.15, 0.05], 34, 0.4).light(0, 0, g + 17, [0.26, 0.09, 0.03], 22, 0); // and what it does to the steel under it
}

/** Two great spheres on legs, pale green, lit from beneath. */
export function gasHolders(site: Site, at: At, half: number, big: boolean, r: Rng): void {
  const t = at(0, 34), R = big ? 19 : 13, g = t.ground + DRY; if (!site.free(t.s, t.d - t.side * R, t.side, R * 2, R * 2)) return; const cy = g + R * 1.16, m = t.m, N = 14, M = 8, c: Rgb = [0.5, 0.62, 0.52];
  for (let i = 0; i < M; i++) { const a0 = (i / M - 0.5) * Math.PI, a1 = ((i + 1) / M - 0.5) * Math.PI, band = i === 4; t.use({ color: band ? [0.7, 0.3, 0.14] : c, kind: K.WALL, seed: 0.3, glow: i < 3 ? 0.12 : 0.04 });
    for (let j = 0; j < N; j++) { const b0 = (j / N) * Math.PI * 2, b1 = ((j + 1) / N) * Math.PI * 2, v = (a: number, b: number): void => { const p = t.at(Math.cos(b) * Math.cos(a) * R, Math.sin(b) * Math.cos(a) * R, cy + Math.sin(a) * R), q = t.at(0, 0, cy); m.vert(p[0], p[1], p[2], (p[0] - q[0]) / R, (p[1] - q[1]) / R, (p[2] - q[2]) / R, b * R, a * R, [t.s, t.d, cy + Math.sin(a) * R]); };
      v(a0, b0); v(a0, b1); v(a1, b1); v(a0, b0); v(a1, b1); v(a1, b0); } }
  t.use({ color: STEEL, kind: K.METAL }); for (let j = 0; j < 10; j++) { const b = (j / 10) * Math.PI * 2, b2 = ((j + 1) / 10) * Math.PI * 2; t.tube(Math.cos(b) * R * 1.01, Math.sin(b) * R * 1.01, g, cy, 0.7, 0.7, 6, false); t.bar([Math.cos(b) * R, Math.sin(b) * R, g + 1], [Math.cos(b2) * R, Math.sin(b2) * R, cy - 1], 0.25); }
  for (let j = 0; j < 9; j++) { const a = -0.7 + (j / 8) * 2.1; t.light(Math.cos(3.6) * Math.cos(a) * (R + 0.6), Math.sin(3.6) * Math.cos(a) * (R + 0.6), cy + Math.sin(a) * (R + 0.6), [0.9, 0.6, 0.3], 0.7); } // the stair over the top
  t.light(0, 0, g + 2, [0.4, 0.24, 0.1], R * 1.2, 0).light(0, 0, cy + R + 1.2, [0.7, 0.09, 0.05], 2, 0); if (r.chance(0.6)) shed(site, (e, d) => at(e, d + 74), half, r);
}

/** A windbreak of black pines, all leaning the way the sea wind goes. */
export function* pines(site: Site, at: At, half: number, thick: number, r: Rng): Generator<void, void> {
  for (const [row, d] of [6, 17, 30].entries()) for (let e = -half + 3 + row * 2; e < half; e += (row ? 9 : 12) / thick) {
    if (r.chance(0.16)) continue; const t = at(e + r.range(-2, 2), d + r.range(-2, 3)); if (!site.free(t.s, t.d - t.side * 3, t.side, 7, 6)) continue; const g = t.ground + DRY, h = r.range(15, 23), [x, y, z] = t.at(0, 0, g), lean = r.range(1.6, 4);
    root(t.s, t.d, g, y); broad(t.m, r, x, y, z, h, GREEN.pine, { near: row < 2, cells: LEAF.PINE, lean: [t.c * t.side * lean, t.n * t.side * lean] }); yield;
  }
}

/** The wheel: its lights go round in three colours, and lie on the water. */
export function ferrisWheel(site: Site, t: Lot, o: number, e: number, r: Rng): void {
  const R = 42, g = t.ground + DRY, cy = g + R + 7; if (!site.clear(t, o, e, R * 0.6)) return; const m = t.m, turn = 0.62, co = Math.cos(turn), si = Math.sin(turn), P = (a: number, k: number, z: number): V => [o + Math.cos(a) * R * k * co - z * si, e + Math.cos(a) * R * k * si + z * co, cy + Math.sin(a) * R * k]; void m;
  const N = 24, hues: Rgb[] = [[1, 0.3, 0.55], [0.35, 0.9, 0.95], [1, 0.72, 0.3]];
  for (let i = 0; i < N; i++) { const a = (i / N) * Math.PI * 2, b = ((i + 1) / N) * Math.PI * 2, c = hues[i % 3]!; t.use({ color: c, kind: K.PLAIN, glow: 0.4 }); for (const z of [-1.8, 1.8]) t.bar(P(a, 1, z), P(b, 1, z), 0.45); t.bar(P(a, 0.8, 0), P(b, 0.8, 0), 0.3); if (i % 2 === 0) t.use({ color: c, glow: 0.8 }).bar(P(a, 0.06, 0), P(a, 1, 0), 0.32);
    t.use({ color: c, kind: K.BLINK, seed: (i % 6) / 6 }).bar(P(a, 1.02, -2), P((a + b) / 2, 1.02, -2), 0.5); const p = P(a, 1.02, 0); if (i % 2 === 0) t.lightOver(p[0], p[1], p[2], shade(c, 1.1), 2.9); else t.light(p[0], p[1], p[2], shade(c, 0.9), 2.4);
    const q = P(a, 1.06, 0); t.use({ color: shade(hues[(i + 1) % 3]!, 0.6), kind: K.PLASTER, glow: 0.25 }).box(q[0] - 1.1, q[0] + 1.1, q[1] - 1.1, q[1] + 1.1, q[2] - 3.4, q[2] - 0.9, 'nrfotb'); }
  t.use({ color: [0.76, 0.74, 0.76], kind: K.PLAIN, glow: 0.18 }); for (const z of [-4.5, 4.5]) for (const s of [-1, 1]) t.bar([o + s * 17 * co - z * si, e + s * 17 * si + z * co, g], P(0, 0, z * 0.5), 1.5); t.bar(P(0, 0, -4), P(0, 0, 4), 2.4);
  t.use({ color: [0.7, 0.5, 0.4], kind: K.WINDOWS, glow: 1, seed: r.next() }).sides(o - 14, o + 14, e - 5, e + 5, g, g + 5, 'nrfo', [5, 12, 1]).use({ color: [0.6, 0.2, 0.2], kind: K.CORRUGATED }).flat(o - 15, o + 15, e - 6, e + 6, g + 5); t.light(o, e, cy, [0.3, 0.16, 0.2], 40, 0);
}

/** A freighter at anchor: long, low, a lit house at the stern, lamps along the derricks. */
export function ship(site: Site, t: Lot, r: Rng): void {
  const L = r.range(74, 118), B = 9, g = t.ground, H = 9.5, c: Rgb = r.pick([[0.18, 0.24, 0.36], [0.36, 0.14, 0.12], [0.2, 0.32, 0.3]] as Rgb[]); if (!site.clear(t, 0, 0, L * 0.6)) return; const m = t.m, hull = (e: number): number => B * (e > L * 0.28 ? Math.max(0.04, 1 - ((e - L * 0.28) / (L * 0.22)) ** 2) : 1), N = 7; m.near(t.s, 200, -10);
  t.use({ color: c, kind: K.HULL, seed: 0.3 }); for (const s of [-1, 1]) for (let i = 0; i < N; i++) { const a = -L / 2 + (i / N) * L, b = -L / 2 + ((i + 1) / N) * L, sheer = (e: number): number => H + Math.max(0, e / L - 0.2) * 9; m.quad(t.at(s * hull(a) * 0.86, a, g - 0.5), t.at(s * hull(b) * 0.8, b, g - 0.5), t.at(s * hull(b), b, g + sheer(b)), t.at(s * hull(a), a, g + sheer(a)), { uv: [i, 0, i + 1, 1] }); if (s > 0) m.quad(t.at(-hull(a), a, g + sheer(a) - 0.9), t.at(hull(a), a, g + sheer(a) - 0.9), t.at(hull(b), b, g + sheer(b) - 0.9), t.at(-hull(b), b, g + sheer(b) - 0.9)); }
  m.quad(t.at(-B * 0.86, -L / 2, g - 0.5), t.at(B * 0.86, -L / 2, g - 0.5), t.at(B, -L / 2, g + H), t.at(-B, -L / 2, g + H), { uv: [0, 0, 0.5, 1] });
  const z = -L / 2 + 6; t.use({ color: [0.72, 0.68, 0.6], kind: K.WINDOWS, seed: r.next(), glow: 1 }).sides(-7.5, 7.5, z, z + 11, g + H, g + H + 13, 'nrfo', [4, 6, 5]).use({ color: PALE, kind: K.WALL, glow: 0.1 }).flat(-7.5, 7.5, z, z + 11, g + H + 13).box(-9, 9, z + 8, z + 11.4, g + H + 13, g + H + 15.6).box(-2.4, 2.4, z + 1, z + 6, g + H + 13, g + H + 20).use({ color: [0.7, 0.2, 0.12], kind: K.PLAIN }).box(-2.5, 2.5, z + 0.9, z + 6.1, g + H + 16.4, g + H + 18, 'nrfo');
  t.use({ color: [0.7, 0.6, 0.4], kind: K.METAL, glow: 0.06 }); for (const e of [-L * 0.12, L * 0.12, L * 0.34]) { t.bar([0, e, g + H], [0, e, g + H + 17], 0.9).bar([0, e, g + H + 4], [3, e + 11, g + H + 15], 0.5).bar([0, e, g + H + 17], [3, e + 11, g + H + 15], 0.15); t.lightOver(0, e, g + H + 17.4, [0.95, 0.72, 0.42], 1.7); }
  t.lightOver(-8, z + 5, g + H + 6, [0.8, 0.52, 0.26], 2.4).lightOver(0, z + 5, g + H + 22, [0.9, 0.9, 0.8], 1.6); t.use({ color: STEEL }).bar([0, z + 5, g + H + 20], [0, z + 5, g + H + 22.5], 0.3);
}

/** A monorail keeping us company beyond the other carriageway for a while. */
export function monorail(site: Site, r: Rng): void {
  const { leg, from, to } = site;
  for (let s = from; s < to; s += 20) {
    const e = Math.min(to, s + 20), mid = (s + e) / 2, z = Math.floor(s / 960), lit = z % 2 === 1; if (!lit || mid < 420 || mid > leg.length - 420 || !opposite(leg, s) || !opposite(leg, e) || leg.inTunnel(mid)) continue;
    const y = 5.5, t = site.lot(mid, leg.at(mid).half + 21.6, 1), hl = (e - s) / 2 + 0.6; if (!site.clear(t, 0, 0, 1.2)) continue;
    t.use({ color: PALE, kind: K.CONCRETE, seed: 0.4 }).box(-0.5, 0.5, -hl, hl, y, y + 1.5, 'nrotb').box(-0.9, 0.9, -1.1, 1.1, t.ground, y, 'nrfo').box(-1.7, 1.7, -0.9, 0.9, y - 1.6, y, 'nrfob');
    const run = Math.floor(s / 20) % 48; if (run >= 20 && run < 24) { t.use({ color: [0.72, 0.24, 0.12], kind: K.TRAIN, seed: r.next() }).sides(-1.45, 1.45, -hl + 0.5, hl - 0.2, y + 0.6, y + 4.6, 'nrfo', [5, 1, 1]).use({ color: PALE, kind: K.METAL }).flat(-1.45, 1.45, -hl + 0.5, hl - 0.2, y + 4.6); t.lightOver(-2, 0, y + 3, [0.35, 0.27, 0.14], 6); }
  }
}
