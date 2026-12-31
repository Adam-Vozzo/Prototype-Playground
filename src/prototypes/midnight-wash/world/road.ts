import { FORK_RUN, LAMPS, LANE } from '../core/leg';
import { K } from '../paint/mesher';
import type { Dresser } from './chunk';

/** Tarmac, markings, barriers, lamps, tunnels, gantries. */
export const dressRoad: Dresser = ({ leg, from, to, solid, glows }) => {
  const P = (s: number, d: number, h: number): number[] => leg.place(s, d, h) as number[];
  const STEPS = 8, spec = leg.spec;
  for (let s = from; s < to; s += STEPS) {
    const e = Math.min(to, s + STEPS), a = leg.at(s).half, b = leg.at(e).half;
    const strip = (d0: number, h0: number, d1: number, h1: number, off = 0): void => {
      const f0 = off ? Math.sign(off) * a : 0, f1 = off ? Math.sign(off) * b : 0;
      solid.quad(P(s, f0 + d0, h0), P(s, f0 + d1, h1), P(e, f1 + d1, h1), P(e, f1 + d0, h0), { uv: [d0, s, d1, e], roads: [[s, f0 + d0, h0], [s, f0 + d1, h1], [e, f1 + d1, h1], [e, f1 + d0, h0]] });
    };
    solid.use({ color: [0.2, 0.2, 0.24], kind: K.ASPHALT });
    const n = 4;
    for (let i = 0; i < n; i++) solid.quad(P(s, -a + (2 * a * i) / n, 0), P(s, -a + (2 * a * (i + 1)) / n, 0), P(e, -b + (2 * b * (i + 1)) / n, 0), P(e, -b + (2 * b * i) / n, 0), { roads: [[s, -a + (2 * a * i) / n, 0], [s, -a + (2 * a * (i + 1)) / n, 0], [e, -b + (2 * b * (i + 1)) / n, 0], [e, -b + (2 * b * i) / n, 0]] });
    solid.use({ color: [0.85, 0.84, 0.78], kind: K.MARKING });
    strip(0.55, 0.012, 0.75, 0.012, -1e-6 as number); strip(-0.75, 0.012, -0.55, 0.012, 1e-6 as number);
    if (Math.floor(s / 8) % 2 === 0) for (let i = 0; i < spec.lanes - 1; i++) { const d = leg.lane(i) + LANE / 2; strip(d - 0.08, 0.012, d + 0.08, 0.012); }
    solid.use({ color: [0.42, 0.42, 0.46], kind: K.CONCRETE });
    strip(0, 0, 0, 1.05, 1); strip(0, 1.05, 0.35, 1.05, 1); strip(0, 1.05, 0, 0, -1); strip(-0.35, 1.05, 0, 1.05, -1);
    if (leg.inTunnel(s)) {
      solid.use({ color: [0.62, 0.6, 0.56], kind: K.TILE });
      strip(0.35, 1.05, 0.35, 5.6, 1); strip(-0.35, 5.6, -0.35, 1.05, -1);
      solid.quad(P(s, a + 0.35, 5.6), P(s, -a - 0.35, 5.6), P(e, -b - 0.35, 5.6), P(e, b + 0.35, 5.6), { roads: [[s, a, 5], [s, -a, 5], [e, -b, 5], [e, b, 5]] });
    }
  }
  const L = LAMPS[spec.place];
  for (let i = Math.ceil(from / L.gap); i * L.gap < to; i++) {
    const s = i * L.gap, f = leg.at(s);
    if (leg.inTunnel(s)) continue;
    for (const side of L.both ? [-1, 1] : [-1]) {
      const [x, y, z] = P(s, side * (f.half + 0.25), 0) as [number, number, number];
      solid.near(s, side * (f.half + 0.25), 4).use({ color: [0.3, 0.33, 0.36], kind: K.METAL }).box(x, y, z, f.heading, 0.16, L.h, 0.16);
      const p = P(s, side * (f.half - 1.4), L.h);
      solid.use({ color: [1, 0.8, 0.5], glow: 1 }).box(p[0]!, p[1]!, p[2]!, f.heading, 0.9, 0.12, 0.3, { top: true, bottom: true });
      glows.add(p, [1, 0.62, 0.3], 1.7);
    }
  }
  const g = leg.length - FORK_RUN;
  if (leg.next.length > 1 && g >= from && g < to) {
    const f = leg.at(g);
    leg.next.forEach((n, i) => {
      const side = i ? 1 : -1, c = side * f.half * 0.52, w = f.half * 0.46;
      solid.near(g, c, 6).use({ color: [0.04, 0.3, 0.2], kind: K.PLAIN, glow: 0.25 });
      solid.quad(P(g, c - w, 5.6), P(g, c + w, 5.6), P(g, c + w, 8.4), P(g, c - w, 8.4));
      void n;
    });
    solid.use({ color: [0.4, 0.42, 0.45], kind: K.METAL });
    for (const side of [-1, 1]) { const [x, y, z] = P(g, side * (f.half + 0.3), 0) as [number, number, number]; solid.box(x, y, z, f.heading, 0.35, 8.6, 0.35); }
  }
};
