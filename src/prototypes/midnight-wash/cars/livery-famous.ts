import { BRUSH, curve, disc, type Pen, type Pt, stroke, type Words } from './pen';
import { between, type Design, GOLD, INK, max, min, mirror, polar, ragged, RED, roundel, shoulder, sin, soft, span, star, sweep, TAU, WHITE } from './livery-kit';

/**
 * Cars everybody knows from the films, the games and the race tracks, painted our way. What makes each one itself is here: its colours, its big shapes and where they sit.
 * What isn't: anybody's badge, maker, sponsor, team or character. The words and numbers are ours, in the same place and at the same weight.
 * The rivals race in the first fourteen (run/rivals.ts). Same axes as livery-art.ts.
 */
const K = '#15131d', PAPER = '#f4efe2';
/** Words on the bonnet, read from in front of the car. */
const bonnet = (p: Pen, t: string, x: number, y: number, h: number, col: string, o: Words = {}): void => { p.text(t, x, y, h, col, { ...o, turn: (o.turn ?? 0) + Math.PI }); };
/** Small words stacked behind the front wheel, as a tuner's car wears them. */
const stack = (p: Pen, x: number, y: number, col: string, ...words: string[]): void => words.forEach((t, i) => p.text(t, x, y - i * 0.085, 0.06, col, { lean: 0.12, max: 0.34 }));

/* ── Wanted: a silver racer in deep blue scythes ── */
const wanted: Design = (() => {
  const B = '#1d4c9c', D = '#122a5e', L = '#4f8fd8';
  const scythe = (p: Pen, front: readonly Pt[], back: readonly Pt[]): void => { const ys = front.map((q) => q[1]), g = p.wash([0, max(...ys)], [0, min(...ys)], B, B, D); p.fill(g, between(front, back)); p.pull(L, back.map(([x, y]) => [x - 0.035, y] as Pt), [0.002, 0.016, 0.02, 0.012, 0.002], { shake: 0.002 }); };
  return {
    round: (p, f) => { const s = f.belt, lo = 0.1;
      // The wing and the arch, with the first blade coming down out of them across the door.
      scythe(p, [[f.nose + 0.62, shoulder(f, f.nose + 0.6) + 0.06], [f.zf - 0.38, 0.5], [f.zf - 0.1, 0.3], [f.zf + 0.3, lo]], [[f.screen + 0.06, s + 0.08], [f.zf + 0.72, s - 0.2], [f.zf + 1.02, 0.42], [f.zf + 1.55, lo]]);
      scythe(p, [[-0.06, s + 0.1], [0.2, s - 0.22], [0.56, 0.4], [1.0, lo]], [[0.34, s + 0.1], [0.5, s - 0.16], [0.86, 0.42], [1.5, lo]]);
      scythe(p, [[f.roof0 + 0.5, f.h + 0.34], [f.roof1 - 0.12, f.h], [f.roof1 + 0.2, s], [f.end - 0.42, 0.5], [f.end + 0.3, 0.3]], [[f.roof0 + 1.05, f.h + 0.34], [f.roof1 + 0.3, f.h - 0.02], [f.zr + 0.3, s + 0.02], [f.end - 0.02, 0.66], [f.end + 0.5, 0.52]]);
      // Bonnet: blue to either side, and a silver V down the middle.
      const a = f.nose + 0.06, b = f.screen + 0.3; p.fill(p.wash([a, 0], [b, 0], D, B, B), [[a, f.hood0 + 0.3], [f.screen - 0.5, f.hood1 + 0.1], [b, f.hood1 + 0.16], [b, f.hood1 + f.w * 0.55], [a + 0.5, f.hood0 + f.w * 0.78], [a, f.hood0 + f.w * 0.84]]); p.pull(L, [[a, f.hood0 + 0.33], [f.screen - 0.5, f.hood1 + 0.13], [b, f.hood1 + 0.19]], [0.002, 0.016, 0.002]); },
    top: (p, f) => mirror(p, () => { p.fill(B, [[-f.roofW - 0.05, -f.roof0 + 0.1], [-f.roofW + 0.12, -f.roof0 + 0.1], [-f.roofW + 0.09, -f.roof1 - 0.05], [-f.roofW - 0.05, -f.roof1 - 0.05]]); }),
    tail: (p, f) => { mirror(p, () => p.fill(p.wash([-1, 0], [-0.3, 0], D, B), [[-1, 0.1], [-0.34, 0.1], [-0.46, f.lampLow - 0.06], [-1, f.lampLow + 0.02]])); p.text('77', 0, f.lampLow - 0.12, 0.13, D, { lean: 0.12 }); },
  };
})();

/* ── Street hound: an orange coupé with black claws over its back wheel, and the dog ── */
/** A snarling dog's head in cut paper, facing -x, its ruff flying out behind. About 1.3 units long. */
function hound(p: Pen, x: number, y: number, s: number, turn: number, body: string, line: string): void { p.at(x, y, s, turn, () => {
  const o = { ink: line, w: 0.03, shake: 0.004 };
  p.fill(body, [[-0.66, 0.06], [-0.6, 0.17], [-0.36, 0.22], [-0.2, 0.33], [-0.02, 0.4], [0.02, 0.56], [0.24, 0.74], [0.24, 0.52], [0.36, 0.44], [0.78, 0.56], [0.6, 0.38], [1.06, 0.34], [0.72, 0.2], [1.1, 0.08], [0.66, 0.02], [0.92, -0.2], [0.5, -0.16], [0.56, -0.46], [0.26, -0.3], [0.1, -0.5], [0.02, -0.28], [-0.16, -0.32], [-0.44, -0.28], [-0.5, -0.17], [-0.2, -0.12], [-0.06, 0.0], [-0.2, 0.0], [-0.3, -0.05], [-0.56, -0.04]], o);
  p.fill(line, [[-0.2, 0.17], [0.0, 0.23], [-0.06, 0.13]]); p.dot('#f6c634', -0.1, 0.178, 0.022, { shake: 0 });
  for (const [a, b] of [[-0.54, -0.04], [-0.42, -0.04], [-0.3, -0.04]] as const) p.fill(line, [[a, b + 0.01], [a + 0.08, b + 0.01], [a + 0.03, b - 0.1]], { shake: 0 }); for (const a of [-0.42, -0.31, -0.2]) p.fill(line, [[a, -0.2], [a + 0.08, -0.19], [a + 0.05, -0.1]], { shake: 0 });
  p.dot(line, -0.62, 0.1, 0.03); for (const q of [[[-0.34, 0.14], [-0.46, 0.1], [-0.58, 0.02]], [[0.06, 0.4], [0.16, 0.5], [0.18, 0.62]], [[0.12, 0.28], [0.36, 0.3], [0.62, 0.34]], [[0.1, 0.12], [0.36, 0.14], [0.66, 0.12]], [[0.06, -0.04], [0.28, -0.06], [0.52, -0.1]], [[0, -0.18], [0.14, -0.22], [0.3, -0.3]]] as Pt[][]) p.pull(line, q, [0.004, 0.034, 0.004], { shake: 0.003 }); }); }
const houndArt: Design = {
  round: (p, f) => { const b = f.belt, E = f.end;
    // The slab: climbs off the sill behind the door, goes over the arch and round onto the tail. Torn along the top.
    p.fill(p.wash([0, 0], [E, 0], '#1b1822', '#26222e', K), [[0.16, 0], [0.14, 0.34], [0.36, 0.52], [0.44, b - 0.16], ...ragged(p, [0.5, b - 0.02], [E - 0.1, b + 0.14], 6, 0.13, 0.9), [E + 0.5, b + 0.02], [E + 0.34, 0.66], [E + 0.5, 0.5], [E + 0.2, 0.42], [E - 0.1, 0.52], [f.zr + 0.5, 0.4], [f.zr + 0.3, 0.1]], { ink: PAPER, w: 0.022 });
    for (const [x, y, l] of [[f.zr + 0.44, 0.58, 0.7], [f.zr + 0.5, 0.68, 0.5]] as const) p.fill('#f08a2c', [[x, y], [x + l, y + 0.02], [x + l * 0.7, y + 0.045], [x + 0.03, y + 0.05]]); },
  side: (p, f) => { const b = f.belt; p.text('NIGHTDOGS', 1.06, b - 0.13, 0.19, PAPER, { turn: 0.13, lean: 0.14, edge: K, w: 0.03, max: 1.2 }); hound(p, 0.02, 0.44, 0.5, 0.06, '#1b1822', PAPER); stack(p, f.zf + 0.62, 0.72, PAPER, 'KAZE', 'TORQUE', 'B SIDE'); },
  top: (p, f) => { const n = -f.nose, s = -f.screen - 0.12;
    mirror(p, () => { p.fill(p.wash([0, s], [0, n], '#2a2732', K), [[0, n - 0.04], [-0.34, n - 0.06], [-f.w * 0.74, n - 0.3], ...ragged(p, [-f.w * 0.78, n - 0.4], [-f.w * 0.5, s], 4, 0.1, 0.8), [0, s]]); p.fill('#f08a2c', [[-0.1, s], [-0.2, n - 0.62], [-0.32, s]]); p.fill('#f08a2c', [[-0.4, s + 0.1], [-0.42, n - 0.5], [-0.5, s + 0.3]]); });
    bonnet(p, 'NIGHTDOGS', 0, n - 0.3, 0.19, PAPER, { max: 1.0, lean: 0.12 }); },
  tail: (p, f) => { p.fill(K, [[-1, 0.1], [1, 0.1], [1, 0.42], ...ragged(p, [0.7, 0.46], [-0.7, 0.46], 9, -0.1, 0.5), [-1, 0.42]]); const y = (f.lampLow + f.lampTop) / 2; p.text('NIGHTDOGS', 0, y, 0.12, K, { max: f.lampIn * 2 - 0.06, lean: 0.12 }); },
};

/* ── Jade dragon: green, with a white dragon breathing violet fire back down the door ── */
/** A dragon's head in white line and wash, facing -x: whiskers, open jaws, horns laid back, a mane of hooks. About 1.5 units long. */
function wyrm(p: Pen, x: number, y: number, s: number, turn: number, col: string, line: string): void { p.at(x, y, s, turn, () => {
  const o = { ink: line, w: 0.02, shake: 0.004 }, hook = (pts: readonly Pt[], w: number): void => sweep(p, col, pts, w, 0.25, o);
  for (const q of [[[0.3, 0.3], [0.6, 0.5], [0.86, 0.48], [1.06, 0.62]], [[0.36, 0.14], [0.7, 0.24], [0.98, 0.16], [1.24, 0.28]], [[0.34, -0.02], [0.66, -0.02], [0.9, -0.14], [1.14, -0.08]], [[0.28, -0.16], [0.52, -0.26], [0.7, -0.44], [0.94, -0.46]], [[0.16, -0.26], [0.26, -0.46], [0.36, -0.66], [0.58, -0.74]]] as Pt[][]) hook(q, 0.15);
  hook([[0.06, 0.34], [0.24, 0.56], [0.5, 0.68], [0.8, 0.9]], 0.11); hook([[-0.04, 0.36], [0.02, 0.58], [0.2, 0.74], [0.4, 1.02]], 0.1); // horns
  p.fill(col, [[-0.72, 0.16], [-0.64, 0.28], [-0.5, 0.25], [-0.42, 0.32], [-0.24, 0.28], [-0.1, 0.4], [0.16, 0.4], [0.4, 0.24], [0.42, -0.06], [0.2, -0.3], [-0.06, -0.46], [-0.36, -0.52], [-0.5, -0.42], [-0.3, -0.36], [-0.14, -0.2], [-0.16, -0.06], [-0.36, -0.02], [-0.56, -0.02], [-0.7, 0.04]], o);
  p.fill(line, [[-0.62, -0.02], [-0.16, -0.05], [-0.12, -0.19], [-0.3, -0.34], [-0.48, -0.4], [-0.3, -0.22], [-0.4, -0.12]]); for (const [a, h] of [[-0.58, 0.15], [-0.44, 0.1], [-0.3, 0.09]] as const) p.fill(col, [[a, 0.0], [a + 0.09, 0.0], [a + 0.03, -h]], { shake: 0 }); for (const [a, b] of [[-0.44, -0.4], [-0.32, -0.33]] as const) p.fill(col, [[a, b], [a + 0.08, b + 0.04], [a + 0.0, b + 0.13]], { shake: 0 });
  p.fill(line, [[-0.24, 0.2], [0.0, 0.28], [-0.04, 0.16]]); p.dot('#f6c634', -0.1, 0.215, 0.026, { shake: 0 }); p.dot(line, -0.6, 0.2, 0.026);
  for (const q of [[[-0.5, 0.1], [-0.3, 0.1], [-0.16, 0.06]], [[0.08, 0.26], [0.2, 0.12], [0.18, -0.06]], [[0.24, 0.24], [0.3, 0.08], [0.28, -0.1]], [[0.0, 0.1], [0.06, -0.06], [0.0, -0.24]]] as Pt[][]) p.pull(line, q, [0.003, 0.026, 0.003]);
  hook([[-0.62, 0.22], [-0.86, 0.34], [-0.86, 0.6], [-0.62, 0.7], [-0.52, 0.56]], 0.05); hook([[-0.66, 0.08], [-0.9, -0.04], [-0.94, -0.26], [-0.78, -0.4]], 0.045); // whiskers
}); }
const jade: Design = (() => {
  const V = '#b23cc4', D = '#5a1a86', H = '#ea8ae6';
  /** Long hooked licks, each from one root, thin enough for the green to show between them. */
  const licks = (x: number, y: number, list: readonly (readonly [number, number, number])[]): Pt[][] => list.flatMap(([l, a, w], i) => { const c = Math.cos(a), d = sin(a), b = i % 2 ? -0.1 : 0.1, at = (u: number, v: number): Pt => [x + (u * c - v * d) * l, y + (u * d + v * c) * l]; return [stroke([at(0, 0), at(0.28, b), at(0.58, -b * 0.5), at(0.82, b * 0.3), at(1, b * 1.7)], [w * 0.7, w, w * 0.62, w * 0.34, 0.002]), stroke([at(0.4, b * 0.3), at(0.56, b * 1.5), at(0.66, b * 3.1)], [w * 0.5, w * 0.34, 0.002])]; });
  return {
    round: (p, f) => { const b = f.belt, z = f.zf, x = 0.26;
      p.mass(p.wash([z - 0.3, 0], [z + 1.3, 0], V, H, V, D), '#2c0a48', 0.014, licks(z - 0.34, b - 0.12, [[1.5, -0.02, 0.13], [1.2, 0.2, 0.11], [1.05, 0.42, 0.1]]));
      // Behind the dragon the fire opens out over the door, the arch and the tail.
      p.mass(p.wash([x, 0], [f.end + 0.4, 0], H, V, V, D), '#2c0a48', 0.014, [soft([x - 0.1, 0.4], [x - 0.1, b - 0.14], [x + 0.16, b - 0.2], [x + 0.26, 0.56], [x + 0.14, 0.36]), ...licks(x + 0.1, 0.56, [[2.3, 0.07, 0.12], [1.9, 0.2, 0.11], [1.7, 0.34, 0.1], [1.5, -0.07, 0.11], [0.9, -0.32, 0.1]])]); },
    side: (p, f) => wyrm(p, -0.06, f.belt - 0.35, 0.5, 0.04, '#f6f4ee', '#1a2f16'),
    top: (p, f) => { const n = -f.nose, s = -f.screen - 0.1; mirror(p, () => p.fill(p.wash([0, s], [0, n], '#8b929d', '#4a505c', '#9aa2ac'), [[0, n - 0.06], [-0.4, n - 0.1], [-0.58, n - 0.45], [-0.6, s + 0.14], [-0.36, s], [0, s]], { ink: K, w: 0.012 })); for (const q of [-0.3, 0, 0.3]) p.pull('#343844', [[q, n - 0.14], [q * 0.9, (n + s) / 2], [q * 0.8, s + 0.02]], [0.004, 0.018, 0.004], { shake: 0.002 }); },
    tail: (p, f) => mirror(p, () => { const y = f.belt; p.mass(p.wash([-0.9, 0], [0, 0], D, V, H), '#2c0a48', 0.012, [soft([-1.1, 0.2], [-1.1, y], [-0.84, y], [-0.78, 0.5], [-0.86, 0.2]), ...licks(-0.95, y - 0.14, [[0.95, 0.02, 0.13]]), ...licks(-0.95, 0.42, [[0.8, 0.02, 0.13]])]); }),
  };
})();

/* ── Masterpiece: midnight blue, and one orange wedge with a white edge ── */
const sash: Design = (() => {
  const O = '#ee7a1e', O2 = '#c94f12';
  return {
    round: (p, f) => { const b = f.belt, E = f.end;
      const up: Pt[] = [[f.zf + 0.1, 0.5], [0, b - 0.16], [f.roof1 + 0.1, b + 0.02], [f.deck + 0.2, f.boot + 0.16], [E + 0.7, f.boot + 0.3]], low: Pt[] = [[f.zf + 0.1, 0.34], [0.1, 0.38], [f.zr - 0.34, 0.56], [f.zr + 0.32, 0.68], [E + 0.7, 0.72]];
      const grow = (q: Pt[], d: number): Pt[] => q.map(([x, y]) => [x, y + d]);
      p.fill(K, between(grow(up, 0.085), grow(low, -0.085))); p.fill(WHITE, between(grow(up, 0.07), grow(low, -0.07))); p.fill(K, between(grow(up, 0.035), grow(low, -0.035))); p.fill(p.wash([f.zf, 0], [E, 0], O2, O, '#f7992e', O), between(up, low));
      // It carries on round the front bumper.
      for (const [d, col] of [[0.06, K], [0.046, WHITE], [0.022, K], [0, O]] as const) p.fill(col, [[f.nose - 1, 0.1], [f.nose - 1, 0.34 + d], [f.nose + 0.1, 0.34 + d], [f.zf - 0.3, 0.24 + d], [f.zf - 0.3, 0.1]]); },
    side: (p, f) => { p.text('ORCHESTRA', f.zr + 0.02, f.belt - 0.12, 0.09, K, { lean: 0.1, turn: 0.1, max: 0.6 }); p.text('MIDNIGHT', 0.4, 0.27, 0.11, PAPER, { lean: 0.1, max: 0.66 }); },
    top: (p, f) => { bonnet(p, 'ORCHESTRA', 0, -f.screen + 0.2, 0.15, PAPER, { max: 1.1, lean: 0.1 }); },
    tail: (p, f) => { for (const x of [-0.5, 0.5]) p.text('ORCHESTRA', x, f.lampLow - 0.1, 0.08, PAPER, { max: 0.44, lean: 0.1 }); },
  };
})();

/* ── Oil can: white, in green and red swooshes that hug the wheels ── */
const oil: Design = (() => {
  const G = '#12734a', R = '#d3231f', G2 = '#0b4c33';
  /** Green crescent, white line, red crescent. */
  const hug = (p: Pen, pts: readonly Pt[], w: number, off: Pt): void => { const to = (k: number): Pt[] => pts.map(([x, y]) => [x + off[0] * k, y + off[1] * k]); sweep(p, WHITE, to(0.5), w * 2.6, 0.5); sweep(p, p.wash(pts[0]!, pts.at(-1)!, G2, G, G), pts, w * 1.25, 0.5); sweep(p, R, to(1), w * 0.95, 0.5); };
  return {
    round: (p, f) => { const b = f.belt, E = f.end;
      hug(p, [[f.zf + 0.3, 0.08], [f.zf + 0.56, 0.3], [f.zf + 0.56, 0.62], [f.zf + 0.2, b - 0.02], [f.zf - 0.4, b + 0.06]], 0.16, [0.2, 0.03]);
      // From the sill up in front of the back wheel, along under the window and off the tail.
      p.fill(p.wash([0.5, 0], [E, 0], G, G2), between([[0.5, 0.05], [0.72, 0.4], [1.0, b - 0.06], [E - 0.1, b + 0.1], [E + 0.7, b + 0.08]], [[1.0, 0.05], [1.02, 0.35], [f.zr + 0.2, 0.6], [E - 0.1, 0.62], [E + 0.7, 0.5]])); p.fill(WHITE, between([[0.28, 0.05], [0.52, 0.42], [0.86, b - 0.02], [E - 0.1, b + 0.17], [E + 0.7, b + 0.16]], [[0.52, 0.05], [0.75, 0.4], [1.02, b - 0.08], [E - 0.1, b + 0.09], [E + 0.7, b + 0.07]]));
      p.fill(R, between([[0.1, 0.05], [0.4, 0.44], [0.74, b + 0.01], [E - 0.1, b + 0.27], [E + 0.7, b + 0.27]], [[0.42, 0.05], [0.63, 0.41], [0.92, b - 0.04], [E - 0.1, b + 0.14], [E + 0.7, b + 0.13]]));
      const a = f.nose - 0.1, s = f.screen + 0.1; p.fill(p.wash([a, 0], [s, 0], G2, G), between([[a, f.hood0 + 0.5], [-1.5, f.hood1 + 0.26], [s, f.hood1 + 0.16]], [[a, f.hood0 - 0.04], [-1.4, f.hood1 - 0.06], [s, f.hood1 - 0.02]])); p.fill(R, between([[a, f.hood0 + 0.66], [-1.5, f.hood1 + 0.38], [s, f.hood1 + 0.24]], [[a, f.hood0 + 0.55], [-1.5, f.hood1 + 0.3], [s, f.hood1 + 0.19]])); },
    side: (p, f) => { const b = f.belt, x = (f.zf + 1.16) / 2; p.text('36', x + 0.02, 0.5, 0.34, K, {}); p.text('MIDORI', x + 0.13, b - 0.12, 0.13, R, { lean: 0.16, max: 0.72 }); p.text('OIL', f.zr + 0.28, b - 0.1, 0.13, WHITE, { lean: 0.16, turn: 0.1 }); },
    top: (p, f) => { const n = -f.nose; bonnet(p, 'MIDORI', 0, n - 0.42, 0.22, R, { max: 0.84, lean: 0.14 }); bonnet(p, '36', 0, -f.screen + 0.26, 0.2, K); p.fill(G, [[-f.roofW, -f.roof0 + 0.06], [f.roofW, -f.roof0 + 0.06], [f.roofW, -f.roof0 - 0.06], [-f.roofW, -f.roof0 - 0.06]]); },
    tail: (p, f) => { p.box(G, -1, 0.1, 1, 0.4); p.box(R, -1, 0.43, 1, 0.49); p.text('MIDORI', 0, (f.lampLow + f.lampTop) / 2, 0.13, R, { lean: 0.14, max: 0.62 }); },
    nose: (p) => { p.box(G, -1, 0.1, 1, 0.3); p.box(R, -1, 0.33, 1, 0.38); },
  };
})();

/* ── Noodle run: black and white, and the shop's name down the door in a brush ── */
const soba: Design = {
  side: (p, f) => { const a = f.zf + f.r + 0.08, b = f.end - 0.12, m = (a + b) / 2, cut = 0.5;
    p.fill(p.wash([0, 0], [0, cut], '#0f0e17', '#23202d'), [[f.nose - 0.1, 0], [f.end + 0.1, 0], [f.end + 0.1, cut], [f.nose - 0.1, cut]]); p.box(PAPER, f.nose - 0.1, cut - 0.045, f.end + 0.1, cut - 0.03, { shake: 0.002 });
    // The egg sits in the middle of the name, where Aoi has her own moon.
    const o = { font: BRUSH, edge: INK, w: 0.005 }; p.text('月見    そば', 0.18, 0.7, 0.32, INK, { ...o, max: 1.6 }); crescent(p, 0.18, 0.6, 0.19); p.column('出前', b, 0.78, 0.13, INK, { font: BRUSH }); p.text('手打ち 夜中までやってます', m - 0.1, 0.36, 0.12, PAPER, { font: BRUSH, max: 0.98 }); moon(p, f.zf - 0.3, 0.72, 0.13, true); },
  top: (p, f) => moon(p, 0, -(f.roof0 + f.roof1) / 2, 0.44, true),
  tail: (p, f) => { p.fill(p.wash([0, 0], [0, 0.6], '#0f0e17', '#23202d'), [[-1, 0], [1, 0], [1, 0.5], [-1, 0.5]]); p.box(PAPER, -1, 0.455, 1, 0.47, { shake: 0.002 }); crescent(p, -0.05, 0.69, 0.16); p.text('月見   そば', -0.05, 0.71, 0.21, INK, { font: BRUSH, edge: INK, w: 0.005, max: 1.1 }); p.text('出前迅速', 0, 0.38, 0.12, PAPER, { font: BRUSH, max: 0.8 }); p.text('月見そば', 0, f.h - 0.14, 0.12, INK, { font: BRUSH }); },
  nose: (p) => { p.box('#1b1924', -1, 0, 1, 0.56); p.box(PAPER, -1, 0.515, 1, 0.53, { shake: 0.002 }); moon(p, 0, 0.86, 0.15, true); },
};
/** The other kind of moon. */
const crescent = (p: Pen, x: number, y: number, r: number): void => { p.fill('#f3d58a', soft([x + r * 0.5, y + r * 0.9], [x - r * 0.35, y + r * 0.95], [x - r * 1.02, y], [x - r * 0.35, y - r * 0.95], [x + r * 0.5, y - r * 0.9], [x - r * 0.12, y - r * 0.35], [x - r * 0.12, y + r * 0.35]), { ink: INK, w: 0.008 }); };
/** An egg for a moon, with a wisp across it. `ring`: the shop's mark. */
function moon(p: Pen, x: number, y: number, r: number, ring = false): void { if (ring) p.ring(RED, x, y, r, r * 0.16); p.dot(p.glow(x - r * 0.15, y + r * 0.15, r * 0.8, '#fbd869', '#f0a42c'), x, y, r * 0.6); p.pull(PAPER, [[x - r * 0.85, y - r * 0.2], [x - r * 0.2, y - r * 0.06], [x + r * 0.5, y - r * 0.24]], [0.002, r * 0.13, 0.002]); }

/* ── Yellow hornet: taxi yellow, black below, one enormous word ── */
const hornet: Design = (() => {
  const Y = '#f6c21c', lower = (p: Pen, x0: number, x1: number): void => { p.fill(p.wash([0, 0.1], [0, 0.44], '#0f0e16', K), [[x0, 0], [x1, 0], [x1, 0.4], [x0, 0.4]]); for (const [y, h] of [[0.43, 0.03], [0.485, 0.022], [0.53, 0.014]] as const) p.box(K, x0, y, x1, y + h, { shake: 0.002 }); };
  return {
    round: (p, f) => { lower(p, f.nose - 1, f.end + 1); },
    side: (p, f) => { const a = f.zf + f.r + 0.02, b = f.zr - f.r + 0.02, t = f.belt; p.text('HORNET', (a + b) / 2 - 0.16, 0.73, 0.3, K, { max: b - a - 0.3 });
      // The plate: red on top, white below.
      p.at(b - 0.02, 0.74, 1, 0.05, () => { p.box(WHITE, -0.14, -0.2, 0.15, 0.2, { ink: K, w: 0.01 }); p.box(RED, -0.14, 0.12, 0.15, 0.2); }); p.text('7', b - 0.01, 0.71, 0.27, K); p.text('ヨル石油', 0, 0.27, 0.11, Y, { max: 0.8, lean: 0.1 });
      p.text('TEAM OGAWA', f.zr + 0.36, t - 0.06, 0.06, K, { lean: 0.12, max: 0.5 }); bolt7(p, f.zf - 0.52, t - 0.1, 0.13); },
    top: (p, f) => { const n = -f.nose, s = -f.screen; bonnet(p, 'HORNET', 0, s + 0.28, 0.32, K, { max: 1.34 }); bolt7(p, 0, n - 0.42, 0.3); p.box(K, -f.w, n - 0.08, f.w, n + 0.1); p.text('7', 0, -(f.roof0 + f.roof1) / 2, 0.62, K); for (const x of [-1, 1]) for (const d of [0.9, 0.82, 0.76]) p.box(K, x * (f.w * d) - 0.014, -f.roof0, x * (f.w * d) + 0.014, n); },
    tail: (p, f) => { lower(p, -1, 1); const y = (f.lampLow + f.lampTop) / 2; p.box(Y, -f.lampIn + 0.03, f.lampLow - 0.05, f.lampIn - 0.03, f.lampTop + 0.05); p.text('HORNET', 0, y, 0.18, K, { max: f.lampIn * 2 - 0.1 }); p.box(RED, -1, f.lampTop + 0.03, 1, f.lampTop + 0.05); },
    nose: (p) => lower(p, -1, 1),
  };
})();
/** A red and black bolt on its side. */
function bolt7(p: Pen, x: number, y: number, s: number): void { p.at(x, y, s, -0.12, () => p.fill('#d6261c', [[-1.5, 0.1], [-0.1, 0.5], [0, 0.16], [1.5, 0.32], [0.3, -0.5], [0.16, -0.14]], { ink: K, w: 0.09 })); }

/* ── West coast and East coast: the twins' racers, one the other's colours turned inside out ── */
const coastal = (side: string, high: string, name: string, no: string): Design => { const B = '#1f4fa6', line = side === WHITE ? RED : WHITE, W = '#f7f3e8';
  return {
    round: (p, f) => { const b = f.belt, s = f.screen, E = f.end;
      // Everything above the shoulder in one colour, a blue band under it with a white line either side, and the flanks in the other.
      const edge: Pt[] = [[f.nose - 1, 0.66], [f.nose, 0.68], [f.zf, b - 0.13], [0.2, b - 0.13], [f.zr, b - 0.1], [E, b - 0.02], [E + 1, b - 0.02]], up = (d: number): Pt[] => edge.map(([x, y]) => [x, y + d]);
      p.fill(p.wash([f.nose, 0], [E, 0], high, high), [...curve(up(0.06)), [E + 1, 3], [f.nose - 1, 3]]); p.fill(W, between(up(0.075), up(-0.135))); p.fill(p.wash([f.nose, 0], [E, 0], '#173c86', B, B, '#173c86'), between(up(0.045), up(-0.105))); void s; },
    side: (p, f) => { const x = 0.06; if (side !== WHITE) p.fill(p.wash([0, 0.1], [0, 0.8], '#a3160f', RED), [[f.nose - 0.1, 0], [f.end + 0.1, 0], [f.end + 0.1, 0.52], [f.nose - 0.1, 0.52]]); p.dot(W, x, 0.56, 0.245, { ink: INK, w: 0.012 }); p.text(no, x, 0.56, 0.3, INK, { max: 0.36 }); p.text(name, (f.zf + x) / 2 + 0.05, 0.28, 0.1, line, { lean: 0.1, max: 0.56 }); p.text('九条', f.zr + 0.47, f.belt - 0.24, 0.12, line); },
    top: (p, f) => { const h = f.screen - f.nose, y = -(f.nose + f.screen) / 2 + 0.06, ink = high === RED ? W : RED; p.dot(W, 0, y, min(0.34, h * 0.24), { ink: INK, w: 0.012 }); bonnet(p, no, 0, y, min(0.34, h * 0.24) * 1.2, INK, { max: 0.5 }); bonnet(p, name, 0, -f.nose - 0.24, 0.12, ink, { max: 0.9 }); for (const q of [-1, 1]) p.box('#1f4fa6', q * 0.5 - 0.035, -f.screen - 0.2, q * 0.5 + 0.035, -f.nose); },
    tail: (p, f) => { p.box(side === WHITE ? W : RED, -1, 0, 1, 0.5); p.text(name, 0, f.lampLow - 0.14, 0.12, line, { max: 0.9, lean: 0.1 }); p.box(B, -1, f.lampTop + 0.03, 1, f.lampTop + 0.1); p.text(no, 0.66, f.lampLow - 0.14, 0.14, side === WHITE ? INK : W); },
  }; };
const west = coastal(WHITE, RED, 'WEST COAST', '46'), coast = coastal(RED, WHITE, 'EAST COAST', '64');

/* ── Squall: sea green in front, torn into long ribbons by royal blue behind ── */
const squall: Design = (() => {
  const B = '#2438b0', D = '#141d6b', T = '#22b59b', T2 = '#8be6cf';
  return {
    round: (p, f) => { const E = f.end, top = 2.4, n = 15, x = -0.02; p.fill(p.wash([x, 0], [E, 0], B, B, D), [[x + 0.6, 0], [E + 1, 0], [E + 1, top], [x + 0.6, top]]);
      // Row by row, each tears off somewhere else: blue run forward into the green, green back into the blue.
      for (let i = 0; i < n * 2; i++) { const y = 0.08 + i * 0.066, h = 0.05, k = p.some(0, 1), d = sin(i * 1.9) * 0.25; if (i % 2) sweepBar(p, B, x + 0.72, x - 0.5 - k * 0.7 + d, y, h * 1.25); else sweepBar(p, i % 6 === 0 ? T2 : T, x + 0.45, x + 1.1 + k * 0.9 + d, y, h); } },
    side: (p, f) => { const b = f.belt; p.at(-0.06, b - 0.3, 1, 0, () => { p.box(WHITE, -0.18, -0.21, 0.19, 0.21, { ink: INK, w: 0.008 }); p.box(B, -0.18, 0.13, 0.19, 0.21); }); p.text('19', -0.055, b - 0.345, 0.27, INK, { max: 0.28 }); p.text('SQUALL', f.zr + 0.08, b - 0.1, 0.14, WHITE, { lean: 0.14, max: 0.8 }); p.text('雨宮', 0.42, 0.28, 0.14, WHITE); stack(p, f.zf - 0.54, b - 0.26, WHITE, 'SQUALL', 'RAIN 19'); },
    top: (p, f) => { const n = -f.nose; bonnet(p, 'SQUALL', 0, n - 0.56, 0.24, WHITE, { max: 1.2, lean: 0.14 }); p.at(0.34, -f.screen + 0.3, 1, 0.1, () => p.box(B, -0.2, -0.14, 0.2, 0.14)); bonnet(p, '19', 0.34, -f.screen + 0.3, 0.2, WHITE, { turn: 0.1 }); },
    tail: (p, f) => { p.box(p.wash([0, 0.1], [0, f.belt], D, B), -1, 0, 1, f.belt + 0.3); for (let i = 0; i < 7; i++) { const s = i % 2 ? 1 : -1, y = 0.24 + i * 0.1; sweepBar(p, T, s * 1.1, s * p.some(0.15, 0.6), y, 0.036); } for (const x of [-0.5, 0.5]) p.text('SQUALL', x, f.lampLow - 0.1, 0.1, WHITE, { lean: 0.14, max: 0.44 }); },
  };
})();
/** A ribbon that starts square at x0 and is torn off in a point at x1. */
function sweepBar(p: Pen, col: string, x0: number, x1: number, y: number, h: number): void { const d = x1 - x0; p.fill(col, [[x0, y - h / 2], [x0 + d * 0.72, y - h / 2], [x1, y - h * 0.3], [x0 + d * 0.82, y + h * 0.2], [x0 + d * 0.68, y + h / 2], [x0, y + h / 2]], { shake: 0.003 }); }

/* ── Ocean blue: one orange stripe over the top of a pale blue van ── */
const tide: Design = (() => {
  const O = '#f0731c', N = '#1c2f5e', W = '#f7f3e8';
  const stripe = (p: Pen, pts: readonly Pt[], w: number): void => { p.pull(N, pts, w * 1.2); p.pull(p.wash([-1, 0], [1, 0], '#f58a2c', O), pts, w); };
  return {
    side: (p, f) => { const E = f.end, pts: Pt[] = [[f.nose - 0.2, 0.52], [f.zf, 0.56], [0, 0.5], [f.zr, 0.52], [E + 0.2, 0.6]];
      stripe(p, pts, 0.17); p.text('鮮魚直送', 0.13, 0.65, 0.25, W, { edge: N, w: 0.012, max: 0.94 }); p.dot(W, f.zr + 0.1, 0.84, 0.18, { ink: N, w: 0.012 }); p.text('20', f.zr + 0.1, 0.84, 0.2, INK, { max: 0.25 }); bream(p, f.zf - 0.02, 0.84, 0.17); for (const [x, y, s] of [[0.55, 0.3, 0.1], [0.42, 0.25, 0.07]] as const) fishlet(p, x, y, s, W); },
    top: (p, f) => { p.box(N, -0.32, -f.end - 0.1, 0.32, -f.nose + 0.1); p.fill(p.wash([0, -f.end], [0, -f.nose], O, '#f58a2c', O), [[-0.26, -f.end - 0.1], [0.26, -f.end - 0.1], [0.26, -f.nose + 0.1], [-0.26, -f.nose + 0.1]]); const y = -(f.roof0 + f.roof1) / 2; p.dot(W, 0, y + 0.3, 0.38, { ink: N, w: 0.014 }); p.text('20', 0, y + 0.3, 0.46, INK, { max: 0.56 }); },
    tail: (p, f) => { p.box(N, -0.32, 0.3, 0.32, f.h + 0.2); p.box(p.wash([0, 0.3], [0, f.h], O, '#f58a2c'), -0.26, 0.3, 0.26, f.h + 0.2); p.text('磯部', -0.09, 0.69, 0.2, W, { edge: N, w: 0.012, max: 0.42 }); for (const s of [-1, 1]) { p.box(N, s * 0.46, 0.42, s, 0.62); p.box(O, s * 0.46, 0.45, s, 0.59); } },
    nose: (p, f) => { p.fill(N, [[-0.32, f.h], [0.32, f.h], [0.32, 0.7], [0.9, 0.62], [0.9, 0.4], [-0.9, 0.4], [-0.9, 0.62], [-0.32, 0.7]]); p.fill(O, [[-0.26, f.h], [0.26, f.h], [0.26, 0.66], [0.9, 0.58], [0.9, 0.44], [-0.9, 0.44], [-0.9, 0.58], [-0.26, 0.66]]); p.dot(W, 0, 0.84, 0.2, { ink: N, w: 0.012 }); p.text('20', 0, 0.84, 0.24, INK, { max: 0.28 }); },
  };
})();
/** The catch of the day, facing -x. */
function bream(p: Pen, x: number, y: number, s: number): void { p.at(x, y, s, 0, () => { const o = { ink: '#1c2f5e', w: 0.05, shake: 0.01 }; p.fill('#e2543a', [[0.5, 0.06], [1.02, 0.5], [0.86, 0], [1.02, -0.5], [0.5, -0.06]], o); p.fill('#e2543a', [[-0.5, 0.3], [-0.1, 0.72], [0.5, 0.36], [0.4, 0.2]], o); p.fill(p.wash([0, 0.45], [0, -0.45], '#d9402c', '#f08a6a', '#fbe3cf'), soft([-0.96, -0.02], [-0.6, 0.34], [-0.05, 0.46], [0.6, 0.1], [0.6, -0.08], [-0.05, -0.42], [-0.62, -0.32]), o); p.dot('#fff8e8', -0.62, 0.08, 0.1); p.dot('#1b1730', -0.64, 0.08, 0.055); p.pull('#1c2f5e', [[-0.4, 0.26], [-0.3, 0], [-0.42, -0.24]], [0.01, 0.05, 0.01]); }); }
function fishlet(p: Pen, x: number, y: number, s: number, col: string): void { p.at(x, y, s, 0, () => p.fill(col, [[-1, 0], [-0.3, 0.4], [0.5, 0.1], [1, 0.45], [0.8, 0], [1, -0.45], [0.5, -0.1], [-0.3, -0.4]], { soft: true })); }

/* ── Comet: rally blue, with a great electric-yellow comet and its stars ── */
const comet: Design = (() => {
  const Y = '#e6f02a', Y2 = '#b9d41a';
  /** The comet: a curl like a C whose tail tears off into streaks. Opens towards +x; about 2 units long. */
  const curl = (p: Pen, x: number, y: number, s: number, turn: number): void => { p.at(x, y, s, turn, () => {
    p.fill(p.wash([-0.6, 0], [1.3, 0], Y, Y, Y2), [...curve([[0.1, -0.62], [-0.28, -0.56], [-0.58, -0.24], [-0.52, 0.16], [-0.18, 0.44], [0.3, 0.56], [0.9, 0.6], [1.56, 0.74]]), ...curve([[1.56, 0.74], [1.0, 0.5], [0.62, 0.44]]), ...curve([[0.62, 0.44], [1.0, 0.44], [1.42, 0.5]]), ...curve([[1.42, 0.5], [0.9, 0.34], [0.48, 0.3]]), ...curve([[0.48, 0.3], [0.86, 0.26], [1.18, 0.28]]), ...curve([[1.18, 0.28], [0.5, 0.16], [0.08, 0.08], [-0.16, -0.14], [-0.14, -0.4], [0.1, -0.62]])]);
    for (const [u, v, r] of [[0.16, -0.14, 0.2], [0.5, -0.04, 0.12], [0.44, -0.32, 0.13], [0.78, -0.2, 0.1], [0.74, 0.06, 0.07], [0.96, 0.0, 0.055]] as const) spark(p, u, v, r, Y); }); };
  return { glow: 0.12,
    side: (p, f) => { const b = f.belt; curl(p, f.zr - 0.16, b - 0.31, 0.68, 0.02); p.at(f.zf + 0.78, b - 0.34, 1, 0, () => { p.box(WHITE, -0.2, -0.27, 0.2, 0.27, { ink: INK, w: 0.008 }); p.box('#16307c', -0.2, 0.18, 0.2, 0.27); }); p.text('7', f.zf + 0.78, b - 0.39, 0.36, INK, { lean: 0.1 }); p.text('NIGHT RALLY', f.zf + 0.78, b - 0.115, 0.055, WHITE, { max: 0.36 }); p.text('HOSHINO', f.zr + 0.38, 0.5, 0.1, Y, { lean: 0.14, max: 0.5 }); },
    top: (p, f) => { const c = -(f.nose + f.screen) / 2; curl(p, -0.16, c - 0.02, 0.72, 0.06); bonnet(p, 'HOSHINO', 0.12, -f.screen + 0.16, 0.13, Y, { max: 0.84, lean: 0.14 }); p.text('7', 0, -(f.roof0 + f.roof1) / 2, 0.5, WHITE, { lean: 0.1 }); for (const [x, z, r] of [[-0.36, 0.1, 0.09], [0.36, 0.5, 0.11], [0.3, 0.02, 0.06], [-0.3, 0.66, 0.06]] as const) spark(p, x, -(f.roof0 + z), r, Y); },
    tail: (p, f) => { curl(p, -0.5, 0.48, 0.34, 0.06); p.text('HOSHINO', 0.34, 0.44, 0.12, Y, { lean: 0.14, max: 0.72 }); const y = (f.lampLow + f.lampTop) / 2; spark(p, -0.2, y, 0.05, Y); spark(p, 0.06, y + 0.01, 0.07, Y); spark(p, 0.25, y - 0.02, 0.04, Y); },
    nose: (p) => { p.pull(Y, [[-0.8, 0.5], [0, 0.44], [0.8, 0.5]], [0.01, 0.05, 0.01]); },
  };
})();
/** A star with four long points. */
function spark(p: Pen, x: number, y: number, r: number, col: string): void { const q: Pt[] = []; for (let i = 0; i < 8; i++) q.push(polar(x, y, i % 2 ? r * 0.26 : r * (i % 4 ? 0.78 : 1), (i * TAU) / 8)); p.fill(col, q, { shake: 0 }); }

/* ── Pinstripe: black lacquer, and gold lines that follow every edge ── */
const pinstripe: Design = (() => {
  const G = '#e0b257', G2 = '#a87a2c';
  /** Twin gold lines along a path: a broad one and a hair. */
  const twin = (p: Pen, pts: readonly Pt[], up: number, closed = false): void => { const q = curve(pts, closed, 8), r = closed ? [...q, q[0]!] : q; p.pull(G, r.filter((_, i) => i % 2 === 0 || i === r.length - 1), 0.024, { shake: 0.001 }); p.pull(G, r.map(([x, y]) => [x, y + up] as Pt).filter((_, i) => i % 2 === 0 || i === r.length - 1), 0.008, { shake: 0.001 }); };
  const line = (p: Pen, x0: number, y0: number, x1: number, y1: number, w: number): void => { p.pull(G, [[x0, y0], [(x0 + x1) / 2, (y0 + y1) / 2], [x1, y1]], w, { shake: 0.001 }); };
  /** A panel's frame, with its corners cut in. */
  const frame = (p: Pen, x0: number, y0: number, x1: number, y1: number, r: number, w: number): void => { const q: Pt[] = []; for (const [x, y, a] of [[x1, y1, 3], [x0, y1, 4], [x0, y0, 5], [x1, y0, 6]] as const) for (let i = 6; i >= 0; i--) q.push(polar(x, y, r, ((a - 1) * Math.PI) / 2 + (i * Math.PI) / 12)); void q; const c: Pt[] = [[x0 + r, y0], [x1 - r, y0], [x1 - r * 0.3, y0 + r * 0.3], [x1, y0 + r], [x1, y1 - r], [x1 - r * 0.3, y1 - r * 0.3], [x1 - r, y1], [x0 + r, y1], [x0 + r * 0.3, y1 - r * 0.3], [x0, y1 - r], [x0, y0 + r], [x0 + r * 0.3, y0 + r * 0.3]]; c.forEach((a, i) => { const b = c[(i + 1) % c.length]!; line(p, a[0], a[1], b[0], b[1], w); }); };
  return { glow: 0.1,
    round: (p, f) => p.fill(p.wash([0, 0], [0, 1.2], '#0c0b12', '#1b1a26', '#14131c'), [[f.nose - 1, 0], [f.end + 1, 0], [f.end + 1, 3], [f.nose - 1, 3]]),
    side: (p, f) => { const b = f.belt, n = f.nose, E = f.end;
      twin(p, [[n - 0.1, 0.6], [f.zf, b - 0.09], [0, b - 0.07], [f.zr, b - 0.06], [E + 0.1, b - 0.1]], 0.035); twin(p, [[f.zf + f.r + 0.06, 0.26], [0, 0.25], [f.zr - f.r - 0.06, 0.26]], 0.035);
      for (const z of [f.zf, f.zr]) { const q: Pt[] = []; for (let i = 0; i <= 12; i++) q.push(polar(z, 0.3, f.r + 0.075, (i * Math.PI) / 12)); p.pull(G, q, 0.018, { shake: 0.001 }); }
      const a = f.zf + f.r + 0.16, c = f.zr - f.r - 0.16; frame(p, a, 0.34, c, b - 0.15, 0.07, 0.014); p.text('KURODA', (a + c) / 2, 0.6, 0.27, G, { max: c - a - 0.24 }); p.text('特 別 仕 様', (a + c) / 2, 0.41, 0.07, G2, { max: 0.5 }); for (const s of [-1, 1]) line(p, (a + c) / 2 + s * 0.36, 0.41, (a + c) / 2 + s * 0.62, 0.41, 0.01); p.text('1', f.zr + 0.56, 0.7, 0.2, G); frame(p, f.zr + 0.44, 0.57, f.zr + 0.68, 0.83, 0.04, 0.012); },
    top: (p, f) => { const n = -f.nose, s = -f.screen; for (const [d, w] of [[0, 0.022], [0.045, 0.008]] as const) { frame(p, -f.w * 0.72 + d, s + 0.12 + d, f.w * 0.72 - d, n - 0.1 - d, 0.14, w); frame(p, -f.roofW + 0.06 + d, -f.roof1 + 0.08 + d, f.roofW - 0.06 - d, -f.roof0 - 0.06 - d, 0.12, w); frame(p, -f.w * 0.7 + d, -f.end + 0.06 + d, f.w * 0.7 - d, -f.deck - 0.1 - d, 0.08, w); }
      p.at(0, (n + s) / 2 - 0.02, 1, Math.PI, () => crown(p, 0, 0, 0.26, G)); bonnet(p, 'KURODA', 0, (n + s) / 2 + 0.36, 0.2, G, { max: 0.8 }); },
    tail: (p, f) => { const hi = f.belt + 0.03, y = f.lampLow - 0.14; line(p, -1, f.lampTop + 0.05, 1, f.lampTop + 0.05, 0.024); line(p, -1, f.lampTop + 0.085, 1, f.lampTop + 0.085, 0.008); line(p, -1, 0.34, 1, 0.34, 0.024); line(p, -1, 0.305, 1, 0.305, 0.008); void hi; for (const s of [-1, 1]) { frame(p, s * 0.53 - 0.24, y - 0.09, s * 0.53 + 0.24, y + 0.09, 0.04, 0.012); } p.text('KURODA', -0.53, y, 0.1, G, { max: 0.4 }); p.text('黒田', 0.53, y, 0.12, G); },
    nose: (p) => { line(p, -1, 0.4, 1, 0.4, 0.024); line(p, -1, 0.365, 1, 0.365, 0.008); },
  };
})();
function crown(p: Pen, x: number, y: number, s: number, col: string): void { p.at(x, y, s, 0, () => { p.fill(col, [[-0.8, -0.5], [0.8, -0.5], [1, 0.45], [0.46, 0], [0, 0.7], [-0.46, 0], [-1, 0.45]], { shake: 0.002 }); p.fill(K, [[-0.66, -0.34], [0.66, -0.34], [0.69, -0.2], [-0.69, -0.2]]); for (const [a, b] of [[-1, 0.55], [0, 0.82], [1, 0.55]] as const) p.dot(col, a, b, 0.11); }); }

/* ── Mountain king: red in front, black behind, and the white slash where they meet ── */
const summit: Design = (() => {
  const R = '#d4241a';
  return {
    round: (p, f) => { const b = f.belt, E = f.end, top = 2.4;
      const cut = (d: number): Pt[] => curve([[-0.5 + d, 0], [-0.24 + d, 0.36], [0.24 + d, b - 0.14], [0.5 + d, f.h], [0.78 + d, f.h + 0.4], [0.9 + d, top]]);
      p.fill(p.wash([0, 0], [E, 0], K, '#211e2a', K), [...cut(0), [E + 1, top], [E + 1, 0]]); p.fill(WHITE, [...cut(-0.075), ...cut(0).reverse()]);
      p.fill(p.wash([f.nose, 0], [0, 0], K, '#26222e'), between([[f.nose - 1, 0.44], [f.nose, 0.42], [f.zf, 0.36], [f.zf + 0.9, 0.16]], [[f.nose - 1, 0], [f.nose, 0], [f.zf, 0], [f.zf + 0.9, 0]]));
      // A red tongue runs back along the boot, so you know her from behind.
      sweep(p, R, [[E + 0.9, b + 0.1], [E, b - 0.08], [f.zr, b - 0.22], [0.66, 0.34]], 0.13, 0.3); },
    side: (p, f) => { const b = f.belt; p.text('SUMMIT', f.zf + 0.74, b - 0.22, 0.25, WHITE, { lean: 0.16, max: 0.84 }); p.text('八木', f.zr + 0.02, b - 0.06, 0.15, WHITE); p.text('SUMMIT', f.zr + 0.42, 0.52, 0.1, WHITE, { lean: 0.16, max: 0.46 }); p.text('8', 0.42, 0.56, 0.32, WHITE, { lean: 0.16 }); },
    top: (p, f) => { const n = -f.nose, s = -f.screen; bonnet(p, 'SUMMIT', 0, (n + s) / 2 + 0.16, 0.3, WHITE, { lean: 0.16, max: 1.2 }); mirror(p, () => p.fill(K, [[-0.86, s], [-0.3, s], [-0.86, n - 0.34]])); },
    tail: (p, f) => { p.box(p.wash([0, 0], [0, f.belt], K, '#211e2a'), -1, 0, 1, f.belt + 0.3); p.text('SUMMIT', 0, (f.lampLow + f.lampTop) / 2, 0.16, WHITE, { lean: 0.16, max: f.lampIn * 2 - 0.05 }); mirror(p, () => p.fill(R, [[-1, 0.2], [-0.52, 0.2], [-0.26, f.lampLow - 0.06], [-1, f.lampLow - 0.06]])); },
  };
})();

/* ── After dark: orange hips, and everything between them black ── */
const swoop: Design = (() => {
  const B = '#121019', B2 = '#2a2733';
  return {
    round: (p, f) => { const b = f.belt, E = f.end;
      // The cabin, running back over the boot and narrowing as it goes.
      p.fill(p.wash([0, b], [0, f.h + 0.6], B, B2), [[f.screen - 0.1, b + 0.06], [0.3, b + 0.05], [f.roof1 + 0.2, b + 0.07], [f.deck - 0.13, b + 0.1], [f.deck - 0.13, 3], [f.screen - 0.1, 3]]); p.fill(B, [...curve([[f.deck - 0.16, f.boot + 0.05], [f.deck + 0.3, f.boot + 0.3], [E, f.boot + 0.42], [E + 0.2, f.boot + 0.36], [E + 1, f.boot + 0.3]]), [E + 1, 3], [f.deck - 0.16, 3]]);
      // The scoop cut into the door, and the black sill it runs out of.
      p.fill(p.wash([-0.3, 0], [f.zr, 0], B2, B), [...curve([[-0.52, 0.2], [-0.12, 0.44], [0.4, 0.6], [f.zr - 0.1, b - 0.09]]), ...curve([[f.zr - 0.1, b - 0.09], [f.zr - 0.38, 0.52], [f.zr - 0.42, 0.24], [f.zr - 0.4, 0]]), [-0.7, 0]]); p.pull('#ffc06a', [[-0.56, 0.235], [-0.14, 0.475], [0.4, 0.64], [f.zr - 0.06, b - 0.05]], [0.002, 0.016, 0.022, 0.002], { shake: 0.002 });
      p.fill(B, between([[f.zf + 0.34, 0.24], [0, 0.26], [0.6, 0.2]], [[f.zf + 0.34, 0], [0, 0], [0.6, 0]])); },
    top: (p, f) => { const n = -f.nose, s = -f.screen - 0.12; mirror(p, () => { p.fill(p.wash([0, s], [0, n], B2, B, B), [[0, n + 0.2], ...curve([[-0.66, n + 0.1], [-0.6, n - 0.2], [-0.4, n - 0.66], [-0.36, s + 0.3], [-0.5, s]]), [0, s]]); p.pull('#ffc06a', [[-0.68, n + 0.06], [-0.63, n - 0.2], [-0.43, n - 0.66], [-0.39, s + 0.3], [-0.53, s]], [0.002, 0.02, 0.014, 0.002], { shake: 0.002 }); }); },
    nose: (p, f) => p.fill(p.wash([0, 0], [0, 0.7], B, B2), soft([-0.5, 0.9], [-0.42, 0.5], [-0.62, 0.14], [0.62, 0.14], [0.42, 0.5], [0.5, 0.9])) && void f,
    tail: (p, f) => { p.fill(B, soft([-0.62, 0.05], [-0.5, f.lampLow - 0.04], [-0.56, f.belt + 0.3], [0.56, f.belt + 0.3], [0.5, f.lampLow - 0.04], [0.62, 0.05])); p.text('流', 0, f.lampLow - 0.13, 0.13, '#f08a2c'); },
  };
})();

/* ── Drift king: graphite and gloss black, with a beast drawn in fine line down the door ── */
const blade: Design = (() => {
  const B = '#0d0c13', L = '#a9b0be';
  const fan = (p: Pen, x: number, y: number, r: number, a: number, b: number, n: number): void => { for (let i = 0; i < n; i++) { const t = a + ((b - a) * i) / (n - 1), q = polar(x, y, r, t), m = polar(x, y, r * 0.55, t + 0.1); p.fill(B, soft([x, y], polar(x, y, r * 0.6, t - 0.16), polar(x, y, r, t - 0.05), polar(x, y, r, t + 0.05), polar(x, y, r * 0.6, t + 0.1)), { ink: L, w: 0.01 }); p.pull(L, [[x, y], m, [q[0], q[1]]], [0.002, 0.007, 0.002], { shake: 0.001 }); } };
  return {
    round: (p, f) => { const b = f.belt, E = f.end;
      p.fill(p.wash([f.nose, 0], [0, 0], B, '#1d1b26'), [...curve([[f.nose - 0.1, f.hood0 + 0.12], [f.zf, f.hood1 + 0.02], [f.screen - 0.1, f.hood1 - 0.06], [-0.4, b - 0.14], [-0.2, b + 0.1]]), [-0.2, 3], [f.nose - 0.1, 3]]); p.fill(B, [[-0.3, b + 0.06], [E, b + 0.1], [E, 3], [-0.3, 3]]);
      for (const z of [f.zf, f.zr]) p.ring(B, z, 0.32, f.r + 0.1, 0.24, 0, 0.5); p.fill(B, between([[f.zf, 0.28], [0, 0.24], [f.zr, 0.3]], [[f.zf, 0], [0, 0], [f.zr, 0]]));
      // Its back goes over the arch in hooped scales, and its tail whips round the lamps.
      const spine: Pt[] = [[0.1, 0.6], [0.5, 0.8], [1.0, 0.86], [1.5, 0.7], [E + 0.1, 0.58], [E + 0.8, 0.62]]; p.pull(B, spine, [0.34, 0.3, 0.22, 0.16, 0.1, 0.01], { ink: L, w: 0.014 }); const q = curve(spine, false, 12); for (let i = 4; i < q.length - 8; i += 3) { const [x, y] = q[i]!, w = 0.15 - i * 0.0019; p.pull(L, [[x - 0.03, y + w * 0.8], [x + 0.05, y + w * 0.2], [x + 0.03, y - w * 0.6]], [0.002, 0.009, 0.002], { shake: 0.001 }); }
      fan(p, 0.42, 0.74, 0.5, 0.5, -0.9, 7); fan(p, f.zr + 0.42, 0.72, 0.36, 1.3, -0.1, 5); },
    side: (p, f) => wyrm(p, -0.14, 0.58, 0.52, 0.02, '#15131c', L) as unknown as void ?? void f,
    top: (p, f) => { const s = -f.screen; mirror(p, () => { p.pull(L, [[-0.34, -f.nose - 0.2], [-0.4, s + 0.5], [-0.3, s + 0.1]], [0.002, 0.012, 0.002]); p.pull(L, [[-0.4, -f.roof0], [-0.42, -f.roof1]], [0.002, 0.012, 0.002]); }); bonnet(p, '影', 0, (s - f.nose) / 2, 0.34, L, { font: BRUSH }); },
    tail: (p, f) => { mirror(p, () => p.pull(B, [[-1, 0.56], [-0.5, 0.52], [-0.2, 0.62], [0.02, 0.56]], [0.16, 0.14, 0.08, 0.005], { ink: L, w: 0.012 })); p.text('影', 0, f.lampLow - 0.02, 0.16, L, { font: BRUSH }); },
  };
})();

/* ── Black slash: red, split by black blades, with a word the size of the door thrown across them ── */
const slash: Design = (() => {
  const B = '#15121b', S = '#c9ccd2';
  return {
    round: (p, f) => { const b = f.belt, E = f.end, z = f.zf;
      // Blades off the front wheel, up over the door and back along the shoulder.
      p.fill(p.wash([z, 0], [E, 0], '#2a2530', B, B), [[z + 0.36, 0.3], [z + 0.5, 0.62], [z + 0.24, b - 0.1], [-0.4, b - 0.08], [0.3, b + 0.02], [1.0, b - 0.03], [E - 0.1, b + 0.06], [1.5, b - 0.15], [1.14, b - 0.2], [1.3, b - 0.33], [0.86, b - 0.3], [1.0, b - 0.48], [0.58, b - 0.42], [0.66, b - 0.62], [0.2, b - 0.54], [0.2, b - 0.72], [-0.2, b - 0.62], [-0.34, 0.22], [-0.56, 0.44], [-0.78, 0.2]], { ink: PAPER, w: 0.014 });
      for (const [x, y, l, h] of [[E - 0.9, 0.5, 1.5, 0.07], [E - 0.62, 0.62, 1.3, 0.05]] as const) sweep(p, B, [[x, y], [x + l * 0.5, y + 0.05], [x + l, y + 0.02]], h, 0.5);
      // Claws off the foot of the windscreen, and a dark jaw under the lamps.
      const s = f.screen + 0.2; p.fill(B, [[s, f.hood1 + 0.1], ...ragged(p, [s - 0.12, f.hood1 + 0.16], [s - 0.5, 3], 7, 0.5, 0.2).filter((q) => q[1] < 3), [s, 3]]); p.fill(B, [[f.nose - 1, 0.34], [f.nose, 0.34], [f.nose + 0.5, 0.44], [f.nose + 0.3, 0.52], [f.nose, 0.48], [f.nose - 1, 0.5]]); },
    side: (p, f) => { const b = f.belt; p.text('AKUMA', -0.02, b - 0.28, 0.35, S, { turn: 0.13, lean: 0.2, edge: B, w: 0.035, max: 1.24 }); p.text('悪魔走行会', 0.1, 0.235, 0.085, B, { max: 0.9 }); p.text('OVERHEAT', f.zr + 0.4, 0.74, 0.07, B, { lean: 0.15, max: 0.42 }); },
    top: (p, f) => { bonnet(p, 'AKUMA', 0, -f.nose - 0.3, 0.17, B, { lean: 0.2, max: 0.9 }); p.text('悪', 0, -(f.roof0 + f.roof1) / 2, 0.6, B); },
    tail: (p, f) => { const y = (f.lampLow + f.lampTop) / 2; p.fill(B, [[-1, 0.1], [1, 0.1], [1, 0.48], ...ragged(p, [0.8, 0.52], [-0.8, 0.52], 8, -0.12, 0.3), [-1, 0.48]], { ink: PAPER, w: 0.012 }); p.text('AKUMA', 0, f.lampLow - 0.11, 0.13, B, { lean: 0.2 }); void y; },
  };
})();

/* ── Twin stripes: dark green, two broad white stripes from grille to tail ── */
const stripes: Design = {
  side: (p, f) => { const a = f.zf + f.r, c = f.zr - f.r; for (const [y, h] of [[0.27, 0.045], [0.215, 0.022]] as const) p.box(PAPER, a, y, c, y + h, { shake: 0.002 }); fluke(p, f.zf + 0.02, f.belt - 0.14, 0.13, PAPER); p.text('1967', f.zr + 0.5, f.belt - 0.2, 0.09, PAPER, { lean: 0.12 }); },
  top: (p, f) => mirror(p, () => p.fill(p.wash([0, -f.end], [0, -f.nose], '#f4efe2', '#fffaf0', '#e9e2d0'), [[-0.34, -f.end - 0.1], [-0.045, -f.end - 0.1], [-0.045, -f.nose + 0.1], [-0.3, -f.nose + 0.1]], { ink: '#0c2418', w: 0.006 })),
  tail: (p, f) => { const y0 = f.lampLow - 0.01, y1 = f.lampTop + 0.01, w = f.lampIn - 0.04; mirror(p, () => { p.box(PAPER, -w, y0, -0.05, y1); p.box(PAPER, -0.34, y1, -0.045, f.belt + 0.3); p.box(PAPER, -0.34, 0.1, -0.045, y0); }); },
  nose: (p, f) => mirror(p, () => { p.box(PAPER, -0.3, 0.1, -0.045, f.belt + 0.2); }),
};
/** A whale's tail going under. */
const fluke = (p: Pen, x: number, y: number, s: number, col: string): void => { p.at(x, y, s, 0, () => { p.fill(col, [...curve([[-1, 0.62], [-0.5, 0.5], [-0.1, 0.12]]), ...curve([[0.1, 0.12], [0.5, 0.5], [1, 0.62], [0.72, 0.1], [0.18, -0.22], [0.1, -0.7]]), ...curve([[-0.1, -0.7], [-0.18, -0.22], [-0.72, 0.1], [-1, 0.62]])]); p.pull(col, [[-0.7, -0.72], [-0.3, -0.6], [0, -0.78], [0.3, -0.6], [0.7, -0.72]], [0.02, 0.1, 0.02]); }); };

/* ── Blue streaks: silver, two blue stripes over the top and a comb of blue slats climbing to the tail ── */
const streaks: Design = (() => {
  const B = '#1c59c4', D = '#123a8a';
  return {
    round: (p, f) => { const E = f.end, z = f.zf + f.r - 0.02, top = (x: number): number => 0.34 + (max(0, x - z) / (E - z)) ** 1.5 * (f.belt - 0.3), low = (x: number): number => 0.1 + (max(0, x - 0.3) / (E - 0.3)) ** 2 * 0.3;
      // One long wedge from behind the front wheel to the boot, cut by slanting gaps that widen as they go.
      let x = z; for (let i = 0; i < 24 && x < E + 0.7; i++) { const w = 0.07 + i * 0.011, g = 0.035 + i * 0.004, l = 0.34; p.fill(p.wash([x, 0.1], [x + l, f.belt], D, B, B), [[x, low(x)], [x + w, low(x + w)], [x + w + l, top(x + w + l * 0.6)], [x + l, top(x + l * 0.6)]], { shake: 0.003 }); x += w + g; }
      sweep(p, B, [[z - 0.1, 0.42], [0.1, 0.5], [0.9, 0.78], [E, f.belt + 0.05], [E + 0.6, f.belt + 0.1]], 0.1, 0.75); sweep(p, D, [[z + 0.3, 0.5], [0.4, 0.64], [1.1, 0.88], [E, f.belt + 0.14]], 0.028, 0.6); },
    side: (p, f) => stack(p, f.zf - 0.52, f.belt - 0.28, D, 'RAIJIN', 'N2 KIT'),
    top: (p, f) => { mirror(p, () => p.fill(p.wash([0, -f.end], [0, -f.nose], D, B, B, D), [[-0.36, -f.end - 0.1], [-0.06, -f.end - 0.1], [-0.06, -f.nose + 0.1], [-0.3, -f.nose + 0.1]])); for (const [i, t] of ['RAIJIN', 'NIGHT LINE', 'TURBO', 'WANGAN', 'N2 KIT', 'B SIDE'].entries()) bonnet(p, t, 0.56, -f.nose - 0.34 - i * 0.145, 0.085, D, { max: 0.34, lean: 0.1 }); },
    tail: (p, f) => { mirror(p, () => { p.box(B, -0.36, 0.1, -0.06, f.belt + 0.2); }); mirror(p, () => { for (let i = 0; i < 4; i++) p.fill(D, [[-1 + i * 0.13, 0.28], [-0.93 + i * 0.13, 0.28], [-0.87 + i * 0.13, f.lampLow - 0.05], [-0.94 + i * 0.13, f.lampLow - 0.05]]); }); },
    nose: (p, f) => mirror(p, () => { p.box(B, -0.3, 0.1, -0.06, f.belt + 0.2); }),
  };
})();

/* ── Touring car: one blue from end to end, and white words as tall as the doors ── */
const touring: Design = (() => {
  const B = '#1c3fc0', D = '#122a86';
  return {
    round: (p, f) => p.fill(p.wash([0, 0.1], [0, f.belt + 0.5], D, B, '#2b55dc'), [[f.nose - 1, 0], [f.end + 1, 0], [f.end + 1, 3], [f.nose - 1, 3]]),
    side: (p, f) => { const b = f.belt, a = f.zf + f.r + 0.06, c = f.end - 0.1; p.box(WHITE, a, 0.38, a + 0.34, b - 0.08, { ink: INK, w: 0.008 }); p.text('26', a + 0.17, 0.62, 0.3, INK, { max: 0.3 }); p.text('YOZORA', (a + 0.44 + c) / 2, b - 0.13, 0.22, WHITE, { max: c - a - 0.42, lean: 0.06 }); p.text('NIGHT ENDURANCE', 0.46, 0.35, 0.1, WHITE, { lean: 0.1, max: 0.84 }); stack(p, f.zf - 0.54, 0.62, WHITE, 'RAIJIN', 'YOZORA'); },
    top: (p, f) => { const n = -f.nose; bonnet(p, 'YOZORA', 0, n - 0.52, 0.3, WHITE, { max: 1.3, lean: 0.06 }); bonnet(p, 'RAIJIN', 0, n - 0.22, 0.14, WHITE, { max: 0.9 }); p.at(0.42, -f.screen + 0.2, 1, 0, () => p.box(WHITE, -0.19, -0.14, 0.19, 0.14)); bonnet(p, '26', 0.42, -f.screen + 0.2, 0.2, INK); p.box('#f5cf2c', -f.roofW, -f.roof0 - 0.08, f.roofW, -f.roof0 + 0.08); p.text('26', 0, -(f.roof0 + f.roof1) / 2 - 0.1, 0.5, WHITE); },
    tail: (p, f) => { p.text('YOZORA', 0, (f.lampLow + f.lampTop) / 2, 0.17, WHITE, { max: f.lampIn * 2 - 0.06 }); p.box(WHITE, -0.84, f.lampLow - 0.22, -0.56, f.lampLow - 0.04); p.text('26', -0.7, f.lampLow - 0.13, 0.15, INK); p.text('RAIJIN', 0.64, f.lampLow - 0.13, 0.11, WHITE, { max: 0.42 }); },
  };
})();

/* ── Quarter mile: orange, a silver bird of blades on the door, and acid green torn across the back wheel ── */
const mural: Design = (() => {
  const S = '#c3c9d3', D = '#4b5261', G = '#8fd11c', G2 = '#4f9a12';
  /** A falcon of steel: hooked beak, and a wing made of knives. */
  const hawk = (p: Pen, x: number, y: number, s: number): void => { p.at(x, y, s, 0.04, () => { const o = { ink: K, w: 0.024, shake: 0.004 };
    for (const [a, l, w] of [[0.62, 1.2, 0.2], [-0.42, 0.86, 0.15], [0.46, 1.36, 0.2], [-0.27, 1.08, 0.16], [0.3, 1.44, 0.2], [-0.12, 1.28, 0.17], [0.13, 1.44, 0.19]] as const) { const at = (r: number, d: number): Pt => polar(-0.3, 0, r, a + d); p.fill(p.wash(at(0.2, 0), at(l + 0.2, 0), '#f4f6f9', S, D, K), stroke([at(0.06, 0), at(l * 0.5, 0.1), at(l * 0.85, 0.05), at(l + 0.22, -0.06)], [w * 0.6, w, w * 0.62, 0.003]), o); }
    p.fill(p.wash([-0.9, 0.2], [0.1, -0.1], '#ffffff', S, D), [...curve([[-0.98, 0.02], [-0.8, 0.22], [-0.46, 0.3], [-0.02, 0.24], [0.26, 0.06]]), ...curve([[0.26, 0.06], [-0.06, -0.14], [-0.36, -0.26], [-0.6, -0.2], [-0.72, -0.06]]), [-0.86, -0.06]], o);
    p.fill(D, [...curve([[-0.98, 0.04], [-1.16, -0.02], [-1.22, -0.2], [-1.12, -0.34]]), ...curve([[-1.12, -0.34], [-1.06, -0.18], [-0.86, -0.12], [-0.72, -0.06]])], o); p.fill(K, [[-0.86, 0.1], [-0.56, 0.2], [-0.62, 0.06], [-0.74, 0.05]]); p.dot('#f2c230', -0.66, 0.105, 0.034, { shake: 0 }); p.pull(K, [[-0.5, 0.02], [-0.3, -0.06], [-0.2, -0.16]], [0.003, 0.03, 0.003]); p.pull(K, [[-0.34, 0.16], [-0.12, 0.1], [0.02, 0.0]], [0.003, 0.03, 0.003]); }); };
  return {
    round: (p, f) => { const b = f.belt, E = f.end, x = f.zr - 0.64;
      const tear: Pt[] = [...ragged(p, [x + 0.2, 0.1], [x + 0.1, b - 0.26], 4, 0.3, 0.5), ...ragged(p, [x + 0.3, b - 0.1], [E + 0.06, b + 0.02], 8, 0.14, 1.1), ...ragged(p, [E + 0.06, b - 0.04], [E + 0.62, 0.5], 4, 0.16, 0.4), [E + 0.5, 0]]; p.fill(p.wash([x, 0], [E + 0.4, 0], G, '#a8e22e', G2), tear, { ink: '#17390a', w: 0.012 });
      // The orange comes back through it in flecks.
      for (let i = 0; i < 16; i++) { const u = p.some(x + 0.5, E + 0.3), v = p.some(0.3, b - 0.1), l = p.some(0.07, 0.2); p.fill(i % 3 ? '#ee7a1e' : G2, [[u, v], [u + l, v + p.some(0.0, 0.07)], [u + l * 0.5, v - 0.035]]); }
      for (const [y, l, w] of [[0.62, 1.5, 0.05], [0.53, 1.15, 0.035], [0.72, 1.0, 0.025], [0.45, 0.9, 0.03]] as const) sweep(p, y === 0.53 ? K : S, [[f.zf + 0.3, y + 0.06], [f.zf + 0.3 + l * 0.5, y], [f.zf + 0.3 + l, y + 0.03]], w, 0.7); },
    side: (p, f) => { hawk(p, -0.1, f.belt - 0.38, 0.56); p.text('402 METRES', 0, 0.235, 0.075, K, { lean: 0.12, max: 0.7 }); },
    top: (p, f) => { const e = -f.end; p.fill(G, [...ragged(p, [-0.95, e + 0.34], [0.95, e + 0.3], 11, 0.2, 0.4), [0.95, e - 0.2], [-0.95, e - 0.2]], { ink: '#17390a', w: 0.01 }); bonnet(p, 'TATSU', 0, -f.nose - 0.3, 0.16, K, { max: 0.7, lean: 0.12 }); },
    tail: (p, f) => { mirror(p, () => { p.fill(p.wash([-1, 0], [-0.2, 0], G2, G), [[-1, 0.1], ...ragged(p, [-0.42, 0.1], [-0.3, f.belt + 0.1], 5, -0.16, 0.4), [-1, f.belt + 0.1]], { ink: '#17390a', w: 0.01 }); }); p.text('TATSU', 0, f.lampLow - 0.12, 0.11, K, { lean: 0.12 }); },
  };
})();

/* ── Works team: a red rally car with a black bonnet, straight out of the dust ── */
const works: Design = (() => {
  const B = '#1a171f', dust = ['#e2b777', '#c48a4c', '#f0d3a0'];
  return {
    side: (p, f) => { const b = f.belt; p.fill(p.wash([0, b], [0, 0], '#d92a1c', '#c01f16', '#8e1410'), [[f.nose - 0.1, 0], [f.end + 0.1, 0], [f.end + 0.1, 2], [f.nose - 0.1, 2]]);
      // Dust thrown up behind the wheels, and along the sill.
      for (const z of [f.zf, f.zr]) for (let i = 0; i < 26; i++) { const t = p.some(0, 1), x = z + f.r * 0.9 + t * 0.7, y = 0.24 + p.some(0, 0.42) * (1 - t * 0.6); p.fill(dust[i % 3]!, soft([x - 0.06, y], [x, y + p.some(0.02, 0.05)], [x + p.some(0.06, 0.16), y + 0.03], [x + 0.03, y - 0.03])); }
      p.dry(dust[0]!, [[f.end, 0.3], [0.4, 0.27], [f.zf + 0.3, 0.25]], 0.13, 0.5); for (let i = 0; i < 50; i++) p.dot(dust[i % 3]!, p.some(f.zf + 0.3, f.end), 0.28 + p.some(0, 1) ** 2 * 0.5, p.some(0.006, 0.018), { shake: 0 });
      const x = f.zf + f.r + 0.34; p.box(WHITE, x - 0.25, 0.42, x + 0.25, b - 0.06, { ink: INK, w: 0.01 }); p.text('11', x, 0.58, 0.28, INK); p.text('KOGEN RALLY', x, b - 0.11, 0.055, RED, { max: 0.44 }); p.text('FOX WORKS', f.zr + 0.02, b - 0.07, 0.1, WHITE, { lean: 0.1, max: 0.7 }); },
    top: (p, f) => { const n = -f.nose, s = -f.screen - 0.06; p.box('#cf261a', -2, -f.end - 0.2, 2, n + 0.2); p.fill(p.wash([0, s], [0, n], '#2b2733', B), [[-0.66, n - 0.04], [0.66, n - 0.04], [0.74, s], [-0.74, s]]); p.at(0, (n + s) / 2 + 0.16, 1, 0, () => p.box(WHITE, -0.25, -0.17, 0.25, 0.17)); bonnet(p, '11', 0, (n + s) / 2 + 0.16, 0.26, INK); p.at(0, -(f.roof0 + f.roof1) / 2, 1, 0, () => p.box(WHITE, -0.27, -0.2, 0.27, 0.2)); p.text('11', 0, -(f.roof0 + f.roof1) / 2, 0.3, INK); },
    tail: (p, f) => { p.box('#c8231a', -1, 0, 1, f.belt + 0.3); for (let i = 0; i < 44; i++) { const x = p.some(-0.85, 0.85), y = 0.24 + p.some(0, 1) ** 1.6 * 0.5; p.fill(dust[i % 3]!, soft([x - 0.05, y], [x, y + p.some(0.03, 0.09)], [x + 0.05, y], [x, y - 0.03])); } const q = f.lampIn; p.box(WHITE, -q + 0.04, f.lampLow, q - 0.04, f.lampTop + 0.02); p.text('11', 0, (f.lampLow + f.lampTop) / 2 + 0.01, 0.15, INK); },
    nose: (p, f) => p.box('#cf261a', -1, 0, 1, f.belt),
  };
})();

/* ── Dawn winner: orange and green patches, sewn together with white stitches ── */
const argyle: Design = (() => {
  const G = '#0f7a4e', G2 = '#0a5537', O = '#f0641e';
  const sew = (p: Pen, a: Pt, b: Pt): void => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = max(1, Math.round(l / 0.115)); for (let i = 0; i < n; i++) { const t = (i + 0.18) / n, u = (i + 0.8) / n, at = (v: number): Pt => [a[0] + (b[0] - a[0]) * v, a[1] + (b[1] - a[1]) * v]; p.pull(WHITE, [at(t), at(u)], 0.036, { shake: 0.001 }); } };
  const patch = (p: Pen, col: readonly [string, string], pts: readonly Pt[]): void => { const c = [0, 1].map((k) => pts.reduce((v, q) => v + q[k]!, 0) / pts.length) as unknown as Pt; p.fill(p.glow(c[0], c[1], 1.1, ...col), pts); pts.forEach((a, i) => sew(p, a, pts[(i + 1) % pts.length]!)); };
  return {
    round: (p, f) => { const N = f.nose, E = f.end, b = f.belt; p.fill(p.wash([N, 0], [E, 0], O, '#f5813a', O), [[N - 1, 0], [E + 1, 0], [E + 1, 3], [N - 1, 3]]);
      patch(p, [G, G2], [[N - 0.9, 0.05], [N + 0.16, 0.5], [f.zf - 0.02, b + 0.62], [N - 0.9, b + 0.9]]);
      patch(p, [G, G2], [[f.zf + 0.5, 0.02], [-0.02, b + 0.3], [0.94, 0.02]]); patch(p, [G, G2], [[-0.3, b + 1.5], [0.56, b + 0.06], [1.42, b + 1.5]]); patch(p, [G, G2], [[E - 0.74, b + 0.9], [E - 0.28, 0.5], [E + 0.24, 0.02], [E + 1, 0.3], [E + 0.6, b + 0.9]]); },
    side: (p, f) => { p.at(0.7, 0.5, 1, 0, () => p.box(WHITE, -0.17, -0.16, 0.17, 0.16, { ink: INK, w: 0.01 })); p.text('57', 0.7, 0.5, 0.24, INK, { max: 0.3 }); p.text('YOAKE', 0.22, 0.38, 0.17, WHITE, { edge: G2, w: 0.02, max: 0.66 }); p.text('24 HOURS', f.zf + 0.7, 0.66, 0.08, INK, { lean: 0.1 }); },
    top: (p, f) => { p.at(0, -f.nose - 0.56, 1, 0, () => p.box(WHITE, -0.24, -0.19, 0.24, 0.19, { ink: INK, w: 0.01 })); bonnet(p, '57', 0, -f.nose - 0.56, 0.28, INK); p.text('YOAKE', 0, -f.end + 0.32, 0.26, INK, { max: 1.3, edge: WHITE, w: 0.02 }); },
    tail: (p, f) => { p.text('YOAKE', 0, (f.lampLow + f.lampTop) / 2, 0.16, WHITE, { max: f.lampIn * 2 - 0.1, edge: G2, w: 0.014 }); },
  };
})();

/* ── Comic book: hot pink, and a girl in white and violet ink with her hair streaming back to the tail ── */
const pop: Design = (() => {
  const W = '#fff6fb', V = '#7a3fc0', V2 = '#b88be8', N = '#3a1450', SKIN = '#ffe3ee';
  const curl = (p: Pen, x: number, y: number, s: number, a: number, w = 0.05): void => { p.at(x, y, s, a, () => { p.pull(W, [[-1, -0.1], [-0.5, 0.26], [0, 0.0], [0.4, -0.3], [0.72, -0.1], [0.56, 0.16], [0.36, 0.04]], [0.004, w * 1.3, w, w * 1.5, w, w * 0.7, 0.004]); p.pull(W, [[-0.4, 0.2], [-0.1, 0.42], [0.2, 0.34]], [0.004, w, 0.004]); }); };
  const bubbles = (p: Pen, n: number, at: () => Pt): void => { for (let i = 0; i < n; i++) { const [x, y] = at(), r = p.some(0.012, 0.045); if (i % 3) p.ring(W, x, y, r, 0.009); else p.dot(W, x, y, r * 0.7); } };
  /** Her face, turned a little towards the nose of the car. One unit tall. */
  const face = (p: Pen, x: number, y: number, s: number): void => { p.at(x, y, s, -0.06, () => { const o = { ink: N, w: 0.018, shake: 0.004 };
    p.fill(V, soft([-0.5, 0.1], [-0.34, 0.6], [0.16, 0.72], [0.62, 0.4], [0.64, -0.2], [0.4, -0.56], [-0.1, -0.4]), o);
    p.fill(SKIN, [...curve([[-0.44, 0.2], [-0.45, -0.02], [-0.4, -0.24], [-0.14, -0.5], [0.12, -0.36], [0.32, -0.06], [0.36, 0.28]]), [0.1, 0.5], [-0.3, 0.44]], o); p.fill(SKIN, [[0.04, -0.36], [0.3, -0.2], [0.3, -0.56], [0.06, -0.52]], { shake: 0.003 });
    for (const [e, w] of [[-0.27, 0.085], [0.1, 0.11]] as const) { p.oval(W, e, 0.0, w, 0.13, 0); p.oval('#3bb7d8', e - 0.01, -0.02, w * 0.74, 0.115, 0); p.oval(N, e - 0.01, 0.01, w * 0.42, 0.07, 0); p.dot(W, e - 0.035, 0.05, 0.028); p.pull(N, [[e - w * 1.15, 0.05], [e, 0.15], [e + w * 1.3, 0.07]], [0.012, 0.042, 0.016]); p.pull(N, [[e - w, 0.23], [e, 0.27], [e + w, 0.22]], [0.004, 0.02, 0.004]); }
    p.pull(N, [[-0.15, -0.14], [-0.18, -0.17], [-0.14, -0.185]], 0.01); p.fill('#e8447c', soft([-0.24, -0.29], [-0.16, -0.27], [-0.06, -0.3], [-0.14, -0.35])); p.oval('#ff9fc4', 0.18, -0.17, 0.08, 0.035, 0);
    // Fringe.
    p.fill(p.wash([-0.4, 0.5], [0.5, 0], V2, V), [[-0.5, 0.06], [-0.48, 0.5], [0, 0.76], [0.5, 0.56], [0.6, 0.1], [0.44, -0.2], [0.36, 0.16], [0.24, 0.3], [0.2, 0.12], [0.02, 0.36], [-0.06, 0.16], [-0.2, 0.36], [-0.34, 0.14], [-0.4, 0.28]], o); p.pull(W, [[-0.3, 0.5], [0, 0.58], [0.34, 0.46]], [0.004, 0.05, 0.004]); }); };
  const hair = (p: Pen, x: number, y: number, E: number): void => { for (const [y0, y1, y2, l, w, c] of [[0.24, 0.34, 0.2, 1.0, 0.16, V], [0.1, 0.06, 0.16, 1.14, 0.17, V2], [-0.06, -0.16, -0.02, 1.08, 0.15, V], [0.18, 0.2, 0.34, 0.95, 0.07, W], [0.0, -0.04, 0.06, 1.2, 0.06, W], [-0.14, -0.28, -0.18, 0.9, 0.06, W]] as const) { const L = (E - x + 0.5) * l; p.pull(c, [[x, y + y0 * 0.7], [x + L * 0.33, y + y1], [x + L * 0.66, y + y2], [x + L, y + y1 * 0.9 + 0.06]], [w, w * 1.1, w * 0.6, 0.003], { ink: N, w: 0.01 }); } };
  return {
    round: (p, f) => hair(p, f.zr - 0.5, f.belt - 0.26, f.end),
    side: (p, f) => { const b = f.belt; face(p, f.zr - 0.58, b - 0.3, 0.6); p.at(-0.14, b - 0.32, 1, 0.14, () => { p.text('MOMO', 0, 0, 0.26, W, { lean: 0.3, max: 0.6 }); p.pull(W, [[-0.34, -0.17], [0, -0.14], [0.3, -0.18], [0.42, -0.08]], [0.004, 0.026, 0.004]); }); curl(p, f.zf - 0.44, b - 0.16, 0.26, 0.2); bubbles(p, 14, () => [p.some(f.nose + 0.1, f.zr - 0.9), p.some(0.3, b)]); },
    top: (p, f) => { const n = -f.nose, s = -f.screen; for (const [x, y, k, a] of [[-0.42, n - 0.5, 0.36, 1.2], [0.4, n - 0.42, 0.34, 2.0], [-0.3, s + 0.34, 0.34, 0.5], [0.36, s + 0.5, 0.36, -2.4], [0.04, n - 0.72, 0.3, 1.5]] as const) curl(p, x, y, k, a); bubbles(p, 34, () => [p.some(-f.w, f.w) * 0.9, p.some(s, n)]); bonnet(p, 'MOMO', 0, n - 0.2, 0.14, W, { lean: 0.3 }); const e = -f.end; curl(p, -0.5, e + 0.34, 0.3, 0.1); curl(p, 0.5, e + 0.34, 0.3, 3.0); },
    tail: (p, f) => { mirror(p, () => { p.pull(V, [[-1, 0.62], [-0.6, 0.52], [-0.2, 0.6], [0.04, 0.5]], [0.14, 0.12, 0.07, 0.003], { ink: N, w: 0.01 }); p.pull(W, [[-1, 0.5], [-0.6, 0.42], [-0.3, 0.46]], [0.06, 0.05, 0.003]); }); p.text('MOMO', 0, (f.lampLow + f.lampTop) / 2, 0.15, W, { lean: 0.3 }); bubbles(p, 12, () => [p.some(-0.7, 0.7), p.some(0.3, f.belt)]); },
  };
})();

/* ── Drift team: torn slashes of colour, every one on the same slant ── */
const drift: Design = (() => {
  const night = ['#7b2fb0', '#16a07a', '#e63c8c', '#0f0d17', '#3b1d78', '#35c9a0'], day = ['#15264f', '#b9e04a', '#f4f0e6', '#15264f', '#e8447c', '#0e6f8f'];
  const dash = (p: Pen, x: number, y: number, l: number, w: number, a: number, col: string): void => { p.at(x, y, 1, a, () => p.fill(col, [[-l / 2, -w * 0.1], [-l * 0.32, w * 0.5], [-l * 0.06, w * 0.38], [l * 0.1, w * 0.56], [l / 2, w * 0.14], [l * 0.3, -w * 0.06], [l * 0.36, -w * 0.5], [l * 0.02, -w * 0.34], [-l * 0.2, -w * 0.56], [-l * 0.3, -w * 0.18]], { shake: 0.004 })); };
  return {
    round: (p, f) => { const c = f.dark ? night : day, L = f.end - f.nose; for (let i = 0; i < 46; i++) { const t = (i * 0.7549) % 1, x = f.nose - 0.5 + t * (L + 1), y = 0.16 + ((i * 0.5698) % 1) ** 1.25 * 1.9; dash(p, x, y, p.some(0.4, 0.95), p.some(0.12, 0.26), 0.62 + p.some(-0.08, 0.08), c[i % c.length]!); } },
    side: (p, f) => { const a = f.zf + f.r + 0.06, c = f.zr - f.r; p.text('YOKOSUBERI', (a + c) / 2, f.belt - 0.2, 0.25, WHITE, { lean: 0.16, max: c - a, edge: '#120f1a', w: 0.03 }); p.text('横滑', f.zr + 0.44, f.belt - 0.18, 0.17, WHITE, { edge: '#120f1a', w: 0.024 }); stack(p, f.zf - 0.52, 0.64, WHITE, 'NIGHT OIL', 'TYRES'); p.text('D2', 0, 0.36, 0.2, WHITE, { lean: 0.16, edge: '#120f1a', w: 0.02 }); },
    top: (p, f) => { bonnet(p, 'YOKOSUBERI', 0, -f.nose - 0.5, 0.26, WHITE, { lean: 0.16, max: 1.3, edge: '#120f1a', w: 0.03 }); p.text('横滑', 0, -(f.roof0 + f.roof1) / 2, 0.42, WHITE, { edge: '#120f1a', w: 0.03 }); },
    tail: (p, f) => { const q = f.lampIn > 0.2 ? { y: (f.lampLow + f.lampTop) / 2, w: f.lampIn * 2 } : { y: f.lampLow - 0.13, w: 1.1 }; p.text('YOKOSUBERI', 0, q.y, 0.15, WHITE, { lean: 0.16, max: q.w - 0.06, edge: '#120f1a', w: 0.02 }); },
  };
})();

/* ── Redline: a red racer clawed in black, with silver smoke along its flank ── */
const tribal: Design = (() => {
  const S = '#c9ced8', D = '#565d6c', B = '#1d1218';
  return {
    round: (p, f) => { const b = f.belt, z = f.zf, E = f.end, w = (pts: Pt[], k: number, col: string): void => { sweep(p, p.wash(pts[0]!, pts.at(-1)!, col, S, D), pts, k, 0.3, { ink: B, w: 0.012 }); };
      // Hooked streamers from the front wheel to the tail, each one crossing the last.
      w([[z + 0.34, 0.6], [-0.36, b - 0.16], [0.4, b - 0.12], [1.3, b - 0.04], [E + 0.6, b - 0.1]], 0.12, '#f4f5f8'); w([[z + 0.44, 0.44], [-0.3, 0.54], [0.5, 0.56], [1.2, b - 0.18], [E + 0.3, b - 0.24]], 0.085, S); w([[z + 0.6, 0.32], [0.0, 0.38], [0.5, 0.42], [0.86, 0.56]], 0.06, D);
      // Barbs, every one swept back the way the wind goes.
      for (const [x, y, l, up] of [[-0.66, b - 0.3, 0.7, 0.2], [-0.1, b - 0.16, 0.8, 0.22], [0.5, b - 0.14, 0.8, 0.24], [1.1, b - 0.08, 0.7, 0.18], [-0.5, 0.5, 0.62, -0.2], [0.1, 0.55, 0.62, -0.22], [1.3, b - 0.2, 0.7, -0.16]] as const) sweep(p, p.wash([x, y], [x + l, y], S, D), [[x, y], [x + l * 0.4, y + up * 0.2], [x + l * 0.7, y + up * 0.6], [x + l, y + up * 1.3]], 0.075, 0.3, { ink: B, w: 0.01 }); },
    side: (p, f) => { const x = -0.16, y = f.belt - 0.3; p.dot('#3f8a3a', x, y, 0.15, { ink: B, w: 0.016 }); p.ring(S, x, y, 0.115, 0.014); star(p, x, y, 0.085, 0, WHITE); p.text('REDLINE', 0.42, 0.25, 0.08, S, { lean: 0.14 }); },
    top: (p, f) => { const n = -f.nose, s = -f.screen - 0.08; p.fill(p.wash([0, s], [0, n], '#7d8594', D), [[-0.17, n - 0.06], [0.17, n - 0.06], [0.21, s], [-0.21, s]], { ink: B, w: 0.01 }); mirror(p, () => { for (let i = 0; i < 9; i++) { const x = -0.27 - i * 0.065, y = n - 0.12 - i * 0.03 - (i % 2) * 0.12; sweep(p, B, [[x, y], [x - 0.02, y - 0.22], [x + 0.06, y - p.some(0.44, 0.74)]], 0.06, 0.25); } }); bonnet(p, 'REDLINE', 0, n - 0.3, 0.07, WHITE, { max: 0.3 }); },
    tail: (p, f) => { mirror(p, () => { sweep(p, S, [[-0.96, f.belt - 0.08], [-0.6, f.belt - 0.02], [-0.22, f.belt - 0.06]], 0.06, 0.3, { ink: B, w: 0.01 }); sweep(p, S, [[-0.96, 0.54], [-0.6, 0.47], [-0.36, 0.56]], 0.08, 0.3, { ink: B, w: 0.01 }); }); },
  };
})();

/* ── Undercover: lime, a blue blade down the shoulder and two big windows outlined on the doors ── */
const lime: Design = (() => {
  const B = '#1b4fa8', W = '#f7f6ea';
  const win = (p: Pen, x0: number, x1: number, y0: number, y1: number, lean: number): void => { const r = 0.09, q = (d: number): Pt[] => { const a = x0 + d, c = x1 - d, e = y0 + d, g = y1 - d, k = r; return [[a + k, e], [c - k, e], [c - k * 0.2, e + k * 0.3], [c, e + k], [c, g - k], [c - k * 0.3, g - k * 0.3], [c - k, g], [a + k, g], [a + k * 0.3, g - k * 0.3], [a, g - k], [a, e + k], [a + k * 0.3, e + k * 0.3]].map(([x, y]) => [x! + (y! - y0) * lean, y!] as Pt); }; p.fill(B, q(0)); p.fill(W, q(0.022)); p.fill(B, q(0.036)); p.fill(p.wash([x0, y1], [x1, y0], '#d9e44e', '#f4f6d8', '#c3d83a'), q(0.05)); };
  return {
    round: (p, f) => { const b = f.belt, E = f.end, top: Pt[] = [[f.nose + 0.5, b - 0.18], [-0.6, b - 0.05], [0.8, b - 0.02], [E, b + 0.02], [E + 0.8, b + 0.02]], low: Pt[] = [[f.nose + 0.5, b - 0.19], [-0.6, b - 0.12], [0.8, b - 0.13], [E, b - 0.14], [E + 0.8, b - 0.14]], g = (q: Pt[], d: number): Pt[] => q.map(([x, y]) => [x, y + d]);
      p.fill(W, between(g(top, 0.018), g(low, -0.018))); p.fill(p.wash([f.nose, 0], [E, 0], '#3f86d8', B, '#143a80'), between(top, low)); for (const x of [-0.05, 0.07, 0.92, 1.04]) p.fill('#bcd22c', [[x, b - 0.2], [x + 0.05, b - 0.2], [x + 0.17, b + 0.06], [x + 0.12, b + 0.06]]); },
    side: (p, f) => { const b = f.belt, a = f.zf + f.r + 0.1, c = f.zr - f.r + 0.02, m = (a + c) / 2; win(p, a, m - 0.03, 0.33, b - 0.2, 0.22); win(p, m + 0.02, c - 0.08, 0.33, b - 0.2, 0.22); for (const x of [a + 0.06, m + 0.1]) for (const [d, w] of [[0.1, 0.09], [0.24, 0.035]] as const) p.fill('#9fb9c9', [[x + d, 0.385], [x + d + w, 0.385], [x + d + w + 0.2, b - 0.255], [x + d + 0.2, b - 0.255]]); p.text('UNDERCOVER', m, 0.25, 0.07, B, { lean: 0.1, max: 0.9 }); stack(p, f.zr + 0.48, 0.66, B, 'AKUMA', 'TURBO'); },
    top: (p, f) => { const n = -f.nose, s = -f.screen - 0.06; mirror(p, () => { p.fill(W, [[-0.2, s], [-0.44, s], [-0.66, n - 0.1], [-0.54, n - 0.1]]); p.fill(B, [[-0.23, s], [-0.41, s], [-0.63, n - 0.1], [-0.56, n - 0.1]]); }); bonnet(p, 'AKUMA', 0, n - 0.3, 0.14, B, { max: 0.7, lean: 0.1 }); },
    tail: (p, f) => { p.box(W, -1, f.lampLow - 0.19, 1, f.lampLow - 0.05); p.box(B, -1, f.lampLow - 0.175, 1, f.lampLow - 0.065); for (const x of [-0.5, -0.4, 0.3, 0.4]) p.fill('#bcd22c', [[x, f.lampLow - 0.2], [x + 0.045, f.lampLow - 0.2], [x + 0.12, f.lampLow - 0.04], [x + 0.075, f.lampLow - 0.04]]); p.text('AKUMA', 0, (f.lampLow + f.lampTop) / 2, 0.13, B, { lean: 0.1, max: f.lampIn * 2 - 0.1 }); },
  };
})();

/* ── Borrowed: acid green, its skin torn open down the side to show the blue beneath ── */
const borrowed: Design = (() => {
  const B = '#41688e', B2 = '#24405f', P = '#f0d9b4', G = '#1c4a12';
  return {
    round: (p, f) => { const b = f.belt, E = f.end, rip: Pt[] = [[f.zf + 0.24, 0.55], [-0.52, 0.53], [-0.68, 0.43], [-0.06, 0.52], [-0.2, 0.38], [0.44, 0.58], [0.4, 0.5], [0.94, b - 0.2], [1.5, b - 0.13], [E - 0.1, b - 0.15], [1.5, b - 0.04], [E - 0.3, b + 0.03], [1.1, b + 0.09], [0.66, b + 0.06], [0.3, b + 0.1], [0.34, b - 0.02], [-0.16, b + 0.02], [-0.06, b - 0.11], [-0.66, b - 0.14], [-0.46, 0.66]];
      p.fill(p.wash([-0.9, 0], [E, 0], '#7ba3bf', B, B2), rip, { ink: G, w: 0.012 });
      // Skin curling back from the edges, every curl pointing at the nose.
      for (const t of [[[-0.52, 0.53], [-0.68, 0.43], [-0.06, 0.52], [-0.4, 0.58]], [[-0.06, 0.52], [-0.2, 0.38], [0.44, 0.58], [0.1, 0.62]], [[-0.06, b - 0.11], [-0.66, b - 0.14], [-0.46, 0.66], [-0.3, 0.68]], [[0.34, b - 0.02], [-0.16, b + 0.02], [-0.06, b - 0.11], [0.1, b - 0.12]], [[f.zf + 0.24, 0.55], [-0.52, 0.53], [-0.46, 0.66], [-0.6, 0.62]], [[0.66, b + 0.06], [0.3, b + 0.1], [0.34, b - 0.02], [0.5, b - 0.03]]] as Pt[][]) p.fill(p.wash(t[0]!, t[2]!, '#fff3d8', P), t, { ink: G, w: 0.01 });
      for (const [x, y, l, w] of [[1.1, b - 0.02, 1.2, 0.035], [1.3, b - 0.16, 1.1, 0.03], [1.5, b + 0.04, 0.9, 0.022], [1.2, b - 0.24, 1.0, 0.022], [1.66, b - 0.1, 0.9, 0.03], [1.5, b - 0.3, 0.7, 0.016]] as const) sweep(p, B2, [[x, y], [x + l * 0.5, y + 0.012], [x + l, y]], w, 0.3); },
    side: (p, f) => { p.text('BORROWED', 0, 0.235, 0.08, RED, { lean: 0.14, max: 0.8 }); p.text('KIRIN', f.zr + 0.48, 0.56, 0.08, RED, { lean: 0.14 }); },
    top: (p, f) => { const n = -f.nose, s = -f.screen; mirror(p, () => { p.fill(p.wash([0, s], [0, n], B, '#6f97b6'), [[-0.9, s + 0.08], [-0.6, s + 0.2], [-0.5, s + 0.56], [-0.38, s + 0.4], [-0.3, n - 0.3], [-0.5, n - 0.5], [-0.66, n - 0.36], [-0.72, s + 0.6], [-0.9, s + 0.5]], { ink: G, w: 0.01 }); p.fill(P, [[-0.5, s + 0.56], [-0.38, s + 0.4], [-0.3, n - 0.3], [-0.34, s + 0.5]], { ink: G, w: 0.01 }); }); },
    tail: (p, f) => { mirror(p, () => { for (const [y, l, w] of [[f.belt - 0.03, 0.62, 0.035], [f.belt - 0.1, 0.4, 0.022], [f.lampLow - 0.06, 0.66, 0.035], [f.lampLow - 0.13, 0.5, 0.024], [f.lampLow - 0.2, 0.3, 0.02]] as const) sweep(p, B2, [[-1, y], [-1 + l * 0.6, y + 0.006], [-0.95 + l, y]], w, 0.3); }); p.text('KIRIN', 0, f.lampLow - 0.13, 0.09, RED, { lean: 0.14 }); },
  };
})();

export const FAMOUS: Record<string, Design> = { wanted, hound: houndArt, jade, sash, oil, soba, hornet, west, coast, squall, tide, comet, pinstripe, summit, swoop, blade, slash, stripes, streaks, touring, mural, works, argyle, pop, drift, tribal, lime, borrowed };
void [disc, GOLD, roundel, span];
