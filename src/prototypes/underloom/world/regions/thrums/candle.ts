/**
 * What they went to bed by. It was put down on the broad landing of the Dripping Stair one night, half way, and it has burnt since: a pan with a
 * ring to carry it by, and the end of a candle in it, hollow round its wick, that has run down on one side over the socket and set in the pan.
 */
import { smooth } from './fleece';
import { blend } from './dress';
import { skin } from './cloth';
import { c, type Mason, type P, type ShapeKit } from './bits';

const TAU = Math.PI * 2,
  /** The side it has burnt down on, and run out of. */
  RUN = 3.6,
  /** Where the socket holds it, the melted wax in its hollow, and its rim where that is whole. */
  [FOOT, MELT, RIM] = [0.72, 2.08, 2.3],
  R = 0.45;
/** How far round from `a` to `b`, the short way. */
const off = (a: number, b: number) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
/** Once round: `r` from the middle and `y` up, by the angle and by how far along the line. Seen from outside while the line goes up, from above while it goes in. */
const round = (f: (a: number, t: number) => [r: number, y: number]) => (u: number, v: number): P => {
  const [r, y] = f(u * TAU, v);
  return [Math.sin(u * TAU) * r, y, Math.cos(u * TAU) * r];
};

/** How high the rim is on this side: low where it ran out. */
const rim = (a: number) => RIM + 0.035 * Math.sin(a * 2 + 1) - 0.15 * Math.exp(-((off(a, RUN) / 0.42) ** 2));
/** Every run of wax down its side: where, how far down it got, how wide, how thick. */
const RUNS: [a: number, to: number, wide: number, thick: number][] = [
  [0.35, 1.2, 0.1, 0.055], [0.85, 1.62, 0.075, 0.045], [1.75, 0.95, 0.12, 0.06], [2.5, 1.45, 0.08, 0.05], [3.25, 0.72, 0.11, 0.05], [RUN, 0.6, 0.15, 0.085], [4.1, 1.05, 0.1, 0.06], [4.75, 1.7, 0.075, 0.04], [5.5, 1.3, 0.11, 0.055],
];
/** Its side: the candle, what ran down it with a drop at the end of each, and what has gathered on the socket. */
function side(a: number, y: number) {
  let r = R + 0.012 * Math.sin(a * 3 + y * 2) + 0.05 * Math.exp(-(((rim(a) - y) / 0.1) ** 2)) + 0.15 * (0.75 + 0.25 * Math.sin(a * 4 + 1)) * Math.exp(-(((y - 0.78) / 0.085) ** 2));
  for (const [at, to, wide, thick] of RUNS) {
    const drop = 1 + 0.55 * Math.exp(-(((y - to - 0.07) / 0.08) ** 2));
    r += thick * drop * Math.exp(-(((off(a, at) * R) / wide) ** 2)) * smooth(to - 0.04, to + 0.07, y);
  }
  return r;
}

/** Stands with its foot at (x, y, z). The flame is alive, and is hung where the mark 'flame' is (`flame` below). */
export function candlestick(m: Mason, r: ShapeKit, x: number, y: number, z: number) {
  const brass = 0xd69a3e;
  m.at(x, y, z, 0, () => {
    // The pan, its rolled edge, and the socket out of the middle of it: one line.
    const line = c.spline(([[1.12, 0], [1.2, 0.04], [1.42, 0.2], [1.6, 0.42], [1.68, 0.5], [1.66, 0.57], [1.58, 0.55], [1.48, 0.42], [1.3, 0.27], [1.05, 0.18], [0.76, 0.16], [0.6, 0.2], [0.52, 0.32], [0.5, 0.52], [0.55, 0.64], [0.68, 0.69], [0.7, 0.74], [0.64, 0.77], [0.44, 0.76]] as const).map(([r, h]): P => [r, h, 0]), 36);
    skin(m, 40, 36, round((_, t) => {
      const at = t * (line.length - 1),
        i = Math.min(line.length - 2, Math.floor(at)),
        [r, h] = c.mixP(line[i], line[i + 1], at - i);
      return [r, h];
    }), (u, t) => {
      const h = line[Math.round(t * (line.length - 1))],
        // Rubbed bright where hands and other pans have been, dark in the corner round the socket; and the flame in all that looks up at it.
        worn = Math.max(Math.exp(-(((h[0] - 1.66) / 0.08) ** 2)), Math.exp(-(((h[1] - 0.73) / 0.06) ** 2))),
        dull = Math.exp(-(((h[0] - 0.66) / 0.16) ** 2)) * smooth(0.5, 0.25, h[1]);
      return [blend(blend(c.shade(brass, 0.94 + 0.06 * Math.sin(u * TAU * 3 + 1)), 0xffd684, worn * 0.8), 0x7a4a24, dull * 0.75), t > 0.34 ? 0.34 : 0.1];
    }, { tex: 'plain', solid: 'metal' });
    // The ring one carries it by, through the edge of the pan, and on top of it the rest for a thumb.
    m.at(Math.sin(1.22) * 1.62, 0, Math.cos(1.22) * 1.62, 1.22 - Math.PI / 2, () => {
      const metal = { tex: 'plain', tint: brass, solid: false, cell: 99, glow: 0.12 } as const;
      c.tube(m, Array.from({ length: 29 }, (_, i): P => [0.4 - Math.cos((i / 28) * TAU) * 0.42, 0.72 + Math.sin((i / 28) * TAU) * 0.42, 0]), 0.085, metal, { n: 10, smooth: true, caps: false });
      m.at(0.4, 1.2, 0, 0, () => skin(m, 20, 8, round((a, t) => [Math.sin(t * Math.PI * 0.98 + 0.03) * (0.27 + 0.05 * Math.cos(a - Math.PI / 2)), -Math.cos(t * Math.PI) * 0.05]), (_, t) => [blend(brass, 0xf2cf86, t * 0.7), 0.16], { tex: 'plain' }));
      m.clip(0.4, 0.3, 0, 0.9, 0.95, 0.2, 'metal');
    });

    /* The wax: up its side, over the rim, and down into the hollow to the wick. Thin at the top, and the light stands in it. */
    const TOP = 0.72;
    skin(m, 64, 40, round((a, t) => {
      const top = rim(a);
      if (t <= TOP) {
        const h = c.mix(FOOT, top - 0.03, t / TOP);
        return [side(a, h), h];
      }
      const k = (t - TOP) / (1 - TOP),
        out = side(a, top - 0.03);
      // Over the edge in a half round, down the inside, and out flat over what is melted.
      if (k < 0.4) return [out - 0.045 + Math.cos((k / 0.4) * Math.PI) * 0.045, top - 0.03 + Math.sin((k / 0.4) * Math.PI) * 0.04];
      if (k < 0.7) return [c.mix(out - 0.09, 0.3, (k - 0.4) / 0.3), c.mix(top - 0.03, Math.min(MELT, top - 0.05), smooth(0.4, 0.7, k))];
      return [c.mix(0.3, 0.03, (k - 0.7) / 0.3), Math.min(MELT, top - 0.05) * (1 - smooth(0.7, 0.8, k)) + MELT * smooth(0.7, 0.8, k)];
    }), (u, t) => {
      const h = c.mix(FOOT, rim(u * TAU), Math.min(1, t / TOP)),
        lit = smooth(1.05, RIM, h),
        proud = Math.min(1, Math.max(0, side(u * TAU, Math.min(h, RIM - 0.1)) - R) / 0.09);
      if (t > 0.93) return [0xffb850, 0.95];
      return [blend(blend(0xe8bc80, 0xffc878, lit), 0xffeac4, proud * 0.6), 0.34 + 0.4 * lit * lit + (t > TOP ? 0.1 : 0)];
    }, { tex: 'plain', solid: 'stone' });
    // Where it ran out it went over the socket too, hung down from it, and has stood in the pan ever since.
    const at = (d: number, h: number, a = RUN): P => [Math.sin(a) * d, h, Math.cos(a) * d],
      set = { tex: 'plain', tint: 0xf2cc94, solid: false, cell: 99, glow: 0.36 } as const;
    c.tube(m, c.spline([at(0.5, 0.98), at(0.6, 0.84), at(0.715, 0.77), at(0.77, 0.66), at(0.775, 0.45), at(0.8, 0.27), at(0.86, 0.14)], 22), (t) => 0.105 - 0.035 * Math.sin(t * Math.PI) + 0.05 * smooth(0.75, 1, t), set, { n: 12, smooth: true });
    c.tube(m, c.spline([at(0.55, 0.85, 3.17), at(0.7, 0.77, 3.17), at(0.755, 0.66, 3.17), at(0.755, 0.5, 3.17)], 12), (t) => 0.065 * (1 - 0.35 * Math.sin(t * Math.PI)) * (t > 0.95 ? 0.4 : 1), set, { n: 10, smooth: true });
    m.at(...at(0.92, 0.13), 0, () =>
      skin(m, 32, 7, round((a, t) => {
        const long = 0.3 + 0.05 * Math.sin(a * 2 + 0.6) + 0.035 * Math.sin(a * 3 + 2);
        return [Math.max(0.002, long * Math.cos((t * Math.PI) / 2)), 0.06 + 0.12 * Math.sin((t * Math.PI) / 2)];
      }), (_, t) => [blend(0xe0ae70, 0xf6d4a0, t), 0.4], { tex: 'plain', solid: 'stone' }),
    );
    // The wick, bent over, and its end alight.
    const wick = c.spline([[0, MELT - 0.03, 0], [0.01, MELT + 0.1, 0], [0.045, MELT + 0.2, 0.01], [0.1, MELT + 0.25, 0.02]], 9);
    c.tube(m, wick, 0.03, { tex: 'plain', tint: 0x2e2220, solid: false, cell: 99 }, { n: 6, smooth: true });
    c.tube(m, wick.slice(-2), 0.034, { tex: 'plain', tint: 0xff7a30, solid: false, cell: 99, glow: 1 }, { n: 6 });
  });
  r.mark('flame', x + 0.03, y + MELT + 0.07, z);
  // From over the rim, or the pan it stands in would lie in its shadow.
  m.lamp(x, y + RIM + 0.6, z, 0xffa448, 14, 4.6);
  r.halo(x + 0.03, y + MELT + 0.36, z, 0xffb858, 1.9, 0.5, 0.12);
}

/** Its flame, from the wick up: dark and hollow at the foot, all light above that, and a point. Built round (0, 0, 0), for something that moves it. */
export function flame(m: Mason) {
  skin(m, 14, 14, round((a, t) => [Math.max(0.004, 0.128 * Math.sin(Math.PI * Math.min(1, t) ** 0.62) ** 0.85 * (1 + 0.05 * Math.sin(a * 2))), t * 0.66]), (_, t) => [blend(blend(0xc8502c, 0xff9a2c, smooth(0, 0.25, t)), 0xffd878, smooth(0.14, 0.4, t) * smooth(1, 0.55, t)), 1], { tex: 'plain' });
}
