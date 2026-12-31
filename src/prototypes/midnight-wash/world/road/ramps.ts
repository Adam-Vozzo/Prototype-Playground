import { cut, type Cut } from './kit';
import { LINE } from './lines';
import { Rng } from '../../core/rng';
import { K, type Brush } from '../../paint/mesher';
import type { ChunkCtx } from '../chunk';
import { PAINT, TARMAC } from './edges';
import { crossings } from './layout';

/** Other expressways passing over and under the Inner loop, on piers, with green light caught beneath. */
export function ramps(c: ChunkCtx): void {
  const { leg, from, to, solid: m, glows } = c;
  for (const x of crossings(leg)) {
    if (x.s < from || x.s >= to) continue;
    const q: Cut = cut(leg, x.s), a = q.heading + x.angle, rng = new Rng(Math.round(x.s * 31) ^ leg.spec.seed), bend = rng.range(-1, 1) / 900, REACH = 132, STEP = 12, base = q.y;
    /** A point t metres along the crossing road, o to its right, at height h over ours. */
    const at = (t: number, o: number, h: number): [number, number, number] => { const g = a + bend * t * 2, u = Math.abs(t) > 1e-6 ? a + bend * t : a, X = q.x + Math.sin(u) * t, Z = q.z - Math.cos(u) * t; return [X + Math.cos(g) * o, base + h + (Math.abs(t) / REACH) ** 2 * (x.h > 0 ? 1.4 : -1.2), Z + Math.sin(g) * o]; };
    // Where that is in our road's terms, near enough, for the lamps.
    const road = (t: number, o: number, h: number): [number, number, number] => { const ds = Math.cos(x.angle) * t - Math.sin(x.angle) * o, d = Math.sin(x.angle) * t + Math.cos(x.angle) * o; return Math.abs(d) > 60 ? [x.s, 99, h] : [x.s + ds, d, h]; };
    const W = x.half, H = x.h;
    const slab = (o0: number, h0: number, o1: number, h1: number, b: Brush, uv?: (t: number) => [number, number, number, number]): void => {
      m.use(b);
      for (let t = -REACH; t < REACH; t += STEP) m.quad(at(t, o0, h0), at(t, o1, h1), at(t + STEP, o1, h1), at(t + STEP, o0, h0), { uv: uv ? uv(t) : [0, 0, 1, 1], roads: [road(t, o0, h0), road(t, o1, h1), road(t + STEP, o1, h1), road(t + STEP, o0, h0)] });
    };
    // uv runs (across, along) in quad(); these kinds want (along, round), so lay them as strips by hand.
    const strip = (o0: number, h0: number, o1: number, h1: number, b: Brush, w: number, t0 = 0): void => {
      m.use(b);
      for (let t = -REACH; t < REACH; t += STEP) m.quad(at(t, o0, h0), at(t + STEP, o0, h0), at(t + STEP, o1, h1), at(t, o1, h1), { uv: [t, t0, t + STEP, t0 + w], roads: [road(t, o0, h0), road(t + STEP, o0, h0), road(t + STEP, o1, h1), road(t, o1, h1)] });
    };
    // Tarmac on top, only worth its lines when we look down on it.
    slab(-W, H, 0, H, { color: TARMAC.inner, kind: K.ASPHALT, glow: (LINE.EDGE * 16) / 255, seed: 0.1 }, (t) => [-0.8, t, W - 0.8, t + STEP]); slab(0, H, W, H, { color: TARMAC.inner, kind: K.ASPHALT, glow: (LINE.LANE * 16) / 255, seed: 0.1 }, (t) => [0, t, W, t + STEP]);
    for (const e of [-1, 1]) {
      strip(e * W, H + 1.05, e * W, H, PAINT.concrete, 1); strip(e * (W + 0.35), H + 1.05, e * W, H + 1.05, PAINT.concrete, 0.4); strip(e * (W + 0.35), H - 1.5, e * (W + 0.35), H + 1.05, { color: [0.36, 0.4, 0.42], kind: K.PARAPET }, 2.5);
    }
    // Belly: two box girders and the shadow between, lit green from below where we pass.
    const lit = H > 0 ? 0.5 : 0.1, under: Brush = { color: [0.3, 0.35, 0.33], kind: K.UNDERSIDE, glow: lit };
    strip(-W - 0.35, H - 1.5, W + 0.35, H - 1.5, under, W * 2 + 0.7, -W - 0.35);
    // Piers: pairs of round-shouldered columns with a beam, never in our lanes.
    for (let t = -REACH + 12; t < REACH; t += 6) {
      const d = Math.abs(Math.sin(x.angle) * t), clear = q.half + 3.2 + W * Math.abs(Math.cos(x.angle));
      if ((d > clear && d < clear + 5.2) || (d > clear && Math.round((t + REACH - 12) / 6) % 6 === 0)) {
        const g = a + bend * t * 2, p = at(t, 0, H - 3.1); m.near(...road(t, 0, 0)).use(PAINT.dark).box(p[0], p[1], p[2], g, W * 2 + 0.2, 1.65, 2);
        const r = at(t, 0, -34); m.use({ color: [0.33, 0.35, 0.38], kind: K.CONCRETE }).box(r[0], r[1], r[2], g, 2.6, H - 3 + 34, 2);
        t += 5;
      }
    }
    // Sodium battens on the fascia and lamps up on the deck.
    if (H > 0) for (const t of [-7, 0, 7]) for (const e of [-1, 1]) { const p = at(t, e * (W - 0.6), H - 1.62); m.near(x.s, 99, 6).use({ color: [0.8, 1, 0.6], glow: 0.9 }).box(p[0], p[1], p[2], a, 0.25, 0.1, 1.3, { top: false, bottom: true }); glows.add(p, [0.5, 0.8, 0.34], 0.95, 0.6); }
    for (let t = -REACH + 20; t < REACH; t += 28) { if (H < 0 && Math.abs(Math.sin(x.angle) * t) < q.half + 6 + W) continue; const p = at(t, -W - 0.1, H + 0.9), g = a + bend * t * 2; m.near(x.s, 99, 9).use({ color: [0.3, 0.33, 0.36], kind: K.METAL }).box(p[0], p[1], p[2], g, 0.16, 7, 0.16); const h = at(t, -W + 1.1, H + 7.8); m.box((p[0] + h[0]) / 2, h[1] + 0.06, (p[2] + h[2]) / 2, g, 1.5, 0.1, 0.1); m.use({ color: [1, 0.8, 0.5], glow: 1 }).box(h[0], h[1] - 0.05, h[2], g, 0.7, 0.1, 0.3); glows.add(h, [1, 0.56, 0.24], 1.5); }
  }
}
