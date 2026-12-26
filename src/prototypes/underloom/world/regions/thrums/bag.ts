/**
 * NOT IN USE YET. The Heap as the inside of a rag bag: its neck is tied high above, and somebody has been through the side of it with a pair
 * of shears. Written, type checked, never drawn. What is missing to switch it on is in docs/underloom/handover/thrums.md, under "What I was
 * in the middle of".
 */
import { blend } from './dress';
import { c, k, type Coat, type Mason, type P, type ShapeKit } from './bits';
import { heapAt } from './opening';

const TAU = Math.PI * 2,
  smooth = (a: number, b: number, v: number) => {
    const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };
/** Half its width by height: full below, drawn together at the cord, and out again above it. */
const belly: [y: number, r: number][] = [[-0.2, 10.9], [7, 11.15], [12, 10.7], [16, 9], [19, 7.2], [21.6, 5], [23.3, 3.4], [24.2, 2.6], [25.2, 3.2], [26.2, 4], [27.4, 4.7]];
/** Where the neck is, over the floor: over the hollow the hero wakes in. */
const NECK = [-4.2, 1.6] as const,
  TIE = 24.2,
  /** The cut ends here, under the screw of the shears. */
  CUT = 17.2;
const wide = (y: number) => {
    const i = Math.max(1, belly.findIndex((q) => q[0] >= y)),
      [[a, p], [b, q]] = [belly[i - 1], belly[i]];
    return c.mix(p, q, (y - a) / (b - a));
  },
  /** Half the width of the cut: a door's below, then closing. */
  cut = (y: number) => (y < 3.6 ? 1.65 : y > CUT ? 0 : 1.65 * (1 - (y - 3.6) / (CUT - 3.6)) ** 0.75);
/** A point of the cloth: `u` once round, from one lip of the cut to the other by way of the south; `off` metres into the room. */
export function cloth(u: number, y: number, off = 0): P {
  const r0 = wide(y),
    deep = c.mix(0.004, 0.2, smooth(12.5, TIE, y)),
    // Drawn over towards its neck, but never out through the wall of the room.
    s = Math.min(smooth(8, TIE, y), Math.max(0, 11.3 - r0 * (1 + deep)) / -NECK[0]),
    a0 = Math.asin(Math.min(1, cut(y) / r0)),
    a = a0 + (TAU - 2 * a0) * u,
    // It hangs in folds from the cord, and between its seams it is full.
    r = r0 * (1 + Math.cos(a * 18) * deep - Math.abs(Math.cos(a * 6)) ** 6 * 0.035) - off;
  return [NECK[0] * s + Math.cos(a) * r, y, NECK[1] * s + Math.sin(a) * r];
}
const ROWS = [-0.2, 2.2, 4.5, 6.6, 8.6, 10.6, 12.4, 14.2, 15.8, 17.2, 18.8, 20.4, 21.8, 23.2, TIE, 25.2, 26.2, 27.4],
  SEAMS = [[4.5, 8.6, 12.4, 15.8, 18.8], [2.2, 6.6, 10.6, 14.2, 17.2]],
  RAGS = [0xb0584a, 0x4f79ac, 0xdcc698, 0x8a4440, 0xd29a3c, 0x6f8f5c, 0xb8674e, 0x3f5f8c];
/** The patch that isn't there, panel and rows: what it lets in falls on the top of the heap. */
export const GAP = { panel: 4, from: 14.2, to: 17.2 };

export function bag(m: Mason, r: ShapeKit) {
  const N = 72,
    PANELS = 12,
    rnd = c.chance(m, 3, 0, 7, 11),
    // What is outside it is daylight, wherever one gets to see any.
    day: Coat = { tex: 'plain', tint: 0xffd890, glow: 0.8, cell: 99, solid: 'cloth' };
  r.walls(day);
  r.ceiling(day);
  const patches = Array.from({ length: PANELS * 7 }, (_, i) => ({ tint: RAGS[(i * 5 + Math.floor(rnd() * 3)) % RAGS.length], tex: c.pick(rnd, ['folded', 'folded', 'weave', 'wound']), thin: 0.45 + rnd() * 0.55 }));
  // Beside the cut hangs the one that is redder than all others.
  patches[(PANELS - 1) * 7 + 2] = { tint: 0xe02a1c, tex: 'weave', thin: 1 };
  for (let j = 1; j < ROWS.length; j++)
    for (let i = 0; i < N; i++) {
      const [y0, y1] = [ROWS[j - 1], ROWS[j]],
        [u0, u1] = [i / N, (i + 1) / N],
        panel = Math.floor((i / N) * PANELS),
        up = SEAMS[panel % 2].filter((q) => q <= y0 + 0.01).length;
      if (panel === GAP.panel && y0 >= GAP.from - 0.01 && y1 <= GAP.to + 0.01) continue;
      const p = patches[panel * 7 + up],
        q = cloth((u0 + u1) / 2, (y0 + y1) / 2),
        a = Math.atan2(q[2], q[0]),
        // Low in the south west stands the sun, on the other side of it.
        sun = Math.max(0, Math.cos(a - 2.32)) ** 1.4 * smooth(1, 9, y0),
        neck = smooth(18, TIE, y0) * 0.55,
        lit = Math.min(0.95, (sun * 0.62 + neck) * p.thin),
        fold = 1 - (Math.cos(((u0 + u1) / 2) * TAU * 18) * 0.5 + 0.5) * smooth(12, 20, y0) * 0.45;
      m.quad(cloth(u0, y0), cloth(u1, y0), cloth(u1, y1), cloth(u0, y1), { tex: p.tex, tint: c.shade(blend(p.tint, 0xffcf80, lit * 0.45), fold), glow: lit * fold, solid: 'cloth', cell: 99 }, [[u0 * 23, y0 / 3], [u1 * 23, y0 / 3], [u1 * 23, y1 / 3], [u0 * 23, y1 / 3]]);
    }
  // Its seams, in thread as thick as an arm: a line to every panel, and stitches over it.
  const thread = c.deco({ tex: 'twist', tint: 0xf0e2c0 });
  for (let i = 1; i < PANELS; i++)
    for (let y = 1.2 + (i % 3) * 0.3; y < 21; y += 1.35) {
      if ((i === GAP.panel || i === GAP.panel + 1) && y > GAP.from - 0.6 && y < GAP.to) continue;
      const w = 0.5 / (TAU * wide(y));
      m.bar(cloth(i / PANELS - w, y - 0.22, 0.05), cloth(i / PANELS + w, y + 0.22, 0.05), 0.085, thread, 4);
    }
  // Across, where one patch ends and the next begins; not everywhere, some of it is only tacked.
  for (let i = 0; i < PANELS; i++)
    for (const y of SEAMS[i % 2])
      for (let q = 0; q < 5; q++) {
        if (rnd() < 0.25 || (i === GAP.panel && y >= GAP.from - 0.1 && y <= GAP.to + 0.1)) continue;
        const u = (i + (q + 0.5) / 5) / PANELS;
        m.bar(cloth(u, y - 0.34, 0.05), cloth(u + 0.2 / 60, y + 0.34, 0.05), 0.07, thread, 4);
      }
  // The lips of the cut, frayed.
  for (const u of [0.0001, 0.9999]) {
    c.tube(m, [0, 2, 3.6, 6, 9, 12, 15, CUT].map((y) => cloth(u, y, 0.04)), 0.12, c.deco({ tex: 'twist', tint: 0xe2c48c }), { n: 5 });
    for (let y = 4; y < 15; y += 1.1) {
      const p = cloth(u, y, 0.02);
      m.bar(p, [p[0] - 0.1, p[1] - 0.5 - rnd() * 0.6, p[2] + (u < 0.5 ? -1 : 1) * (0.2 + rnd() * 0.4)], 0.03, thread, 3);
    }
  }
  // The cord round its neck, and the two ends of it, which don't come down far enough.
  const [X, Z] = NECK,
    red = c.deco({ tex: 'twist', tint: 0xb8432f });
  c.tube(m, c.ring(X, TIE - 0.1, Z, 2.35, { turns: 2, rise: 0.5, n: 40 }), 0.26, red, { n: 6 });
  for (const [dx, dz, low] of [[1.6, 1.2, 14.6], [1.1, 1.9, 16.4]]) {
    c.tube(m, [[X + dx, TIE, Z + dz], [X + dx * 1.1, 21, Z + dz * 1.1], [X + dx * 0.9, low, Z + dz]], 0.2, red, { n: 6 });
    k.tassel(m, X + dx * 0.9, low - 1.5, Z + dz, 1.7, { tint: 0xd8543a, solid: false });
  }
}
/** One blade: planted at `foot`, its cutting edge straight up to the screw, its back turned away to `side` along z. */
export function blade(m: Mason, foot: P, screw: P, side: -1 | 1) {
  const steel: Coat = { tex: 'iron', tint: 0xdfe8ea, solid: 'metal', cell: 3 },
    edge: Coat = { tex: 'plain', tint: 0xf6fbff, glow: 0.42, solid: 'metal', cell: 99 },
    L = c.dist(foot, screw),
    d = screw.map((v, i) => (v - foot[i]) / L),
    // Away from the way through, square to its length.
    along = side * d[2],
    o = [-d[0] * along, -d[1] * along, side - d[2] * along],
    ol = Math.hypot(...o),
    out = o.map((v) => v / ol),
    n = [d[1] * out[2] - d[2] * out[1], d[2] * out[0] - d[0] * out[2], d[0] * out[1] - d[1] * out[0]],
    at = (t: number, w: number, h: number) => [0, 1, 2].map((i) => foot[i] + d[i] * L * t + out[i] * w + n[i] * h) as unknown as P,
    W = (t: number) => 0.12 + 2.3 * Math.sin(Math.min(1, t) * 1.5) ** 0.8 * (t > 1 ? 1 - (t - 1) * 1.6 : 1),
    ts = [0, 0.06, 0.14, 0.26, 0.4, 0.56, 0.72, 0.88, 1, 1.12, 1.24],
    thick = 0.24,
    bevel = 0.3;
  for (let i = 1; i < ts.length; i++) {
    const [a, b] = [ts[i - 1], ts[i]],
      [wa, wb] = [W(a), W(b)];
    for (const s of [-1, 1]) {
      const face = (p: P, q: P, u: P, v: P, coat: Coat) => (s * side > 0 ? m.quad(p, q, u, v, coat) : m.quad(q, p, v, u, coat)),
        h = s * thick;
      face(at(a, wa * bevel, h), at(a, 0, 0), at(b, 0, 0), at(b, wb * bevel, h), edge);
      face(at(a, wa, h), at(a, wa * bevel, h), at(b, wb * bevel, h), at(b, wb, h), steel);
    }
    const spine: [P, P, P, P] = side > 0 ? [at(a, wa, thick), at(b, wb, thick), at(b, wb, -thick), at(a, wa, -thick)] : [at(b, wb, thick), at(a, wa, thick), at(a, wa, -thick), at(b, wb, -thick)];
    m.quad(...spine, { ...steel, tint: 0x9aa8ae });
  }
}
/** The room itself: what `heap` in opening.ts would be. Its marks are the old ones, so the scene, the boot and the Nibs need nothing new. */
export function bagged(m: Mason, r: ShapeKit) {
  r.floor({ ...k.floor, cell: 3 });
  bag(m, r);
  c.lie(m, 0, 0, 22.8, 22.8, 34, 34, (u, v) => heapAt(u * 11.4, v * 11.4), { ...k.litter, tint: 0xb39c80, solid: 'cloth' });
  k.cord(m, [-10.6, 6.3, -2.7], [-6.1, 6.4, -1.7], { r: 0.5, sag: 0.2, solid: true, tint: 0xb4574a });
  // It stands in its cut: the point in the heap, the edge along the lip, the screw where the cut ends.
  const foot = cloth(0, 1, 1.1),
    screw = cloth(0, CUT + 0.6, 0.9);
  blade(m, [foot[0], heapAt(foot[0], -1.8) - 0.5, -1.8], [screw[0], screw[1], -1.1], -1);
  c.tube(m, [[screw[0] + 0.3, screw[1] - 0.3, -1.2], [screw[0] - 0.5, screw[1] - 0.4, -1.2]], 0.55, { tex: 'brass', tint: 0xe8b860, solid: false }, { n: 10, caps: true });
}
