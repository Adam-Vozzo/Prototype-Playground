import { BRUSH, curve, disc, type Pen, type Pt, stroke, type Words } from './pen';
import { between, type Design, GOLD, INK, max, min, mirror, polar, ragged, RED, roundel, shoulder, sin, soft, span, star, sweep, TAU, tongue, WHITE } from './livery-kit';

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
    p.fill(p.wash([0, 0], [E, 0], '#1b1822', '#26222e', K), [[-0.12, 0.1], [0.06, 0.34], [0.36, 0.52], [0.44, b - 0.16], ...ragged(p, [0.5, b - 0.02], [E - 0.1, b + 0.14], 6, 0.13, 0.9), [E + 0.5, b + 0.02], [E + 0.34, 0.66], [E + 0.5, 0.5], [E + 0.2, 0.42], [E - 0.1, 0.52], [f.zr + 0.5, 0.4], [f.zr + 0.3, 0.1]], { ink: PAPER, w: 0.022 });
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
  const V = '#a432b8', D = '#4a1470', H = '#e07ae0';
  const blaze = (p: Pen, list: readonly (readonly [number, number, number, number, number?, number?])[], x0: number, x1: number): void => { const t = list.map((q) => tongue(...q)); p.mass(p.wash([x0, 0], [x1, 0], H, V, V, D), '#2c0a48', 0.016, t); };
  return {
    round: (p, f) => { const b = f.belt, z = f.zf;
      blaze(p, [[z - 0.5, b - 0.14, 1.3, 0.2, 0.1, 0.07], [z - 0.3, b - 0.3, 1.0, 0.15, 0.02, -0.06], [z - 0.56, b + 0.02, 1.2, 0.16, 0.2, 0.05], [z - 0.6, b + 0.16, 1.1, 0.14, 0.3, -0.05]], z - 0.6, z + 0.9);
      // Behind the dragon the fire opens out over the door, the arch and the tail.
      const x = 0.12; blaze(p, [[x, b - 0.2, 2.1, 0.26, 0.1, 0.09], [x + 0.1, b - 0.4, 1.7, 0.22, 0.12, -0.08], [x - 0.05, 0.36, 1.35, 0.2, -0.02, 0.08], [x + 0.2, b - 0.04, 1.9, 0.16, 0.3, 0.06], [x + 0.7, 0.5, 1.5, 0.16, 0.16, 0.07], [x - 0.02, 0.22, 0.95, 0.12, 0.02, 0.04]], x - 0.1, f.end + 0.3); },
    side: (p, f) => wyrm(p, -0.02, f.belt - 0.33, 0.52, 0.04, '#f6f4ee', '#1a2f16'),
    top: (p, f) => { const n = -f.nose, s = -f.screen - 0.1; mirror(p, () => p.fill(p.wash([0, s], [0, n], '#8d949c', '#3f444e', '#a9b0b6'), [[0, n - 0.06], [-0.4, n - 0.1], [-0.58, n - 0.45], [-0.6, s + 0.14], [-0.36, s], [0, s]], { ink: K, w: 0.012 })); for (let i = 0; i < 9; i++) p.pull('#2c303a', [[-0.5, s + 0.1 + i * 0.14], [0.5, s + 0.2 + i * 0.14]], 0.012); },
    tail: (p, f) => { mirror(p, () => { p.mass(p.wash([-1, 0], [0, 0], V, V, H), '#2c0a48', 0.012, [tongue(-0.95, 0.34, 0.85, 0.16, 0.04, 0.05), tongue(-0.95, 0.5, 0.62, 0.12, 0.02, -0.04)]); }); void f; },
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
    tail: (p, f) => { p.text('ORCHESTRA', 0, f.lampLow - 0.1, 0.1, PAPER, { max: 0.8, lean: 0.1 }); },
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
const SOBA = '月見そば';
const soba: Design = {
  side: (p, f) => { const a = f.zf + f.r + 0.08, b = f.end - 0.12, m = (a + b) / 2, cut = 0.5;
    p.fill(p.wash([0, 0], [0, cut], '#0f0e17', '#23202d'), [[f.nose - 0.1, 0], [f.end + 0.1, 0], [f.end + 0.1, cut], [f.nose - 0.1, cut]]); p.box(PAPER, f.nose - 0.1, cut - 0.045, f.end + 0.1, cut - 0.03, { shake: 0.002 });
    p.text(SOBA, m - 0.14, 0.7, 0.3, INK, { font: BRUSH, edge: INK, w: 0.005, max: (b - a) * 0.8 }); p.column('出前', b - 0.02, 0.77, 0.13, INK, { font: BRUSH }); p.text('手打ち 夜中までやってます', m, 0.38, 0.12, PAPER, { font: BRUSH, max: 1.2 }); moon(p, f.zf - 0.3, 0.72, 0.13, true); },
  top: (p, f) => moon(p, 0, -(f.roof0 + f.roof1) / 2, 0.44, true),
  tail: (p, f) => { p.fill(p.wash([0, 0], [0, 0.6], '#0f0e17', '#23202d'), [[-1, 0], [1, 0], [1, 0.5], [-1, 0.5]]); p.box(PAPER, -1, 0.455, 1, 0.47, { shake: 0.002 }); moon(p, -0.38, 0.76, 0.16, true); p.text(SOBA, 0.12, 0.76, 0.24, INK, { font: BRUSH, max: 0.7, edge: INK, w: 0.004 }); p.text('出前迅速', 0, 0.38, 0.12, PAPER, { font: BRUSH, max: 0.8 }); p.text('月見そば', 0, f.h - 0.14, 0.12, INK, { font: BRUSH }); },
  nose: (p) => { p.box('#1b1924', -1, 0, 1, 0.56); p.box(PAPER, -1, 0.515, 1, 0.53, { shake: 0.002 }); moon(p, 0, 0.86, 0.15, true); },
};
/** An egg for a moon, with a wisp across it. `ring`: the shop's mark. */
function moon(p: Pen, x: number, y: number, r: number, ring = false): void { if (ring) p.ring(RED, x, y, r, r * 0.16); p.dot(p.glow(x - r * 0.15, y + r * 0.15, r * 0.8, '#fbd869', '#f0a42c'), x, y, r * 0.6); p.pull(PAPER, [[x - r * 0.85, y - r * 0.2], [x - r * 0.2, y - r * 0.06], [x + r * 0.5, y - r * 0.24]], [0.002, r * 0.13, 0.002]); }

/* ── Yellow hornet: taxi yellow, black below, one enormous word ── */
const hornet: Design = (() => {
  const Y = '#f6c21c', lower = (p: Pen, x0: number, x1: number): void => { p.fill(p.wash([0, 0.1], [0, 0.44], '#0f0e16', K), [[x0, 0], [x1, 0], [x1, 0.4], [x0, 0.4]]); for (const [y, h] of [[0.43, 0.03], [0.485, 0.022], [0.53, 0.014]] as const) p.box(K, x0, y, x1, y + h, { shake: 0.002 }); };
  return {
    round: (p, f) => { lower(p, f.nose - 1, f.end + 1); void Y; },
    side: (p, f) => { const a = f.zf + f.r + 0.02, b = f.zr - f.r + 0.02, t = f.belt; p.text('HORNET', (a + b) / 2 - 0.16, 0.73, 0.3, K, { max: b - a - 0.3 });
      // The plate: red on top, white below.
      p.at(b - 0.02, 0.74, 1, 0.05, () => { p.box(WHITE, -0.14, -0.2, 0.15, 0.2, { ink: K, w: 0.01 }); p.box(RED, -0.14, 0.12, 0.15, 0.2); }); p.text('7', b - 0.01, 0.71, 0.27, K); p.text('ヨル石油', 0, 0.27, 0.11, Y, { max: 0.8, lean: 0.1 });
      p.text('TEAM OGAWA', f.zr + 0.36, t - 0.06, 0.06, K, { lean: 0.12, max: 0.5 }); bolt7(p, f.zf - 0.52, t - 0.1, 0.13); },
    top: (p, f) => { const n = -f.nose, s = -f.screen; bonnet(p, 'HORNET', 0, s + 0.28, 0.32, K, { max: 1.34 }); bolt7(p, 0, n - 0.42, 0.3); p.box(K, -f.w, n - 0.08, f.w, n + 0.1); p.text('7', 0, -(f.roof0 + f.roof1) / 2, 0.62, K); for (const x of [-1, 1]) for (const d of [0.9, 0.82, 0.76]) p.box(K, x * (f.w * d) - 0.014, -f.roof0, x * (f.w * d) + 0.014, n); },
    tail: (p, f) => { lower(p, -1, 1); const y = (f.lampLow + f.lampTop) / 2; p.text('HORNET', 0, y, 0.17, K, { max: f.lampIn * 2 - 0.04 }); p.box(RED, -1, f.lampTop + 0.03, 1, f.lampTop + 0.05); },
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
    tail: (p, f) => { p.box(p.wash([0, 0.1], [0, f.belt], D, B), -1, 0, 1, f.belt + 0.3); for (let i = 0; i < 7; i++) { const s = i % 2 ? 1 : -1, y = 0.24 + i * 0.1; sweepBar(p, T, s * 1.1, s * p.some(0.15, 0.6), y, 0.036); } p.text('SQUALL', 0, f.lampLow - 0.14, 0.15, WHITE, { lean: 0.14, max: 0.9 }); },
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
      stripe(p, pts, 0.17); p.dot(W, 0.02, 0.66, 0.29, { ink: N, w: 0.014 }); p.text('20', 0.02, 0.66, 0.34, INK, { max: 0.42 }); p.text('いそべ水産', f.zr + 0.2, 0.86, 0.14, N, { max: 0.7 }); p.text('朝どれ', f.zf - 0.18, 0.8, 0.12, N, { max: 0.36 }); for (const [x, y, s] of [[0.55, 0.3, 0.1], [0.42, 0.25, 0.07]] as const) fishlet(p, x, y, s, W); },
    top: (p, f) => { p.box(N, -0.32, -f.end - 0.1, 0.32, -f.nose + 0.1); p.fill(p.wash([0, -f.end], [0, -f.nose], O, '#f58a2c', O), [[-0.26, -f.end - 0.1], [0.26, -f.end - 0.1], [0.26, -f.nose + 0.1], [-0.26, -f.nose + 0.1]]); const y = -(f.roof0 + f.roof1) / 2; p.dot(W, 0, y + 0.3, 0.38, { ink: N, w: 0.014 }); p.text('20', 0, y + 0.3, 0.46, INK, { max: 0.56 }); },
    tail: (p, f) => { p.box(N, -0.32, 0.3, 0.32, f.h + 0.2); p.box(p.wash([0, 0.3], [0, f.h], O, '#f58a2c'), -0.26, 0.3, 0.26, f.h + 0.2); p.dot(W, 0, 0.77, 0.21, { ink: N, w: 0.012 }); p.text('20', 0, 0.77, 0.25, INK, { max: 0.3 }); for (const s of [-1, 1]) { p.box(N, s * 0.46, 0.42, s, 0.62); p.box(O, s * 0.46, 0.45, s, 0.59); } },
    nose: (p, f) => { p.fill(N, [[-0.32, f.h], [0.32, f.h], [0.32, 0.7], [0.9, 0.62], [0.9, 0.4], [-0.9, 0.4], [-0.9, 0.62], [-0.32, 0.7]]); p.fill(O, [[-0.26, f.h], [0.26, f.h], [0.26, 0.66], [0.9, 0.58], [0.9, 0.44], [-0.9, 0.44], [-0.9, 0.58], [-0.26, 0.66]]); p.dot(W, 0, 0.84, 0.2, { ink: N, w: 0.012 }); p.text('20', 0, 0.84, 0.24, INK, { max: 0.28 }); },
  };
})();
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

export const FAMOUS: Record<string, Design> = { wanted, hound: houndArt, jade, sash, oil, soba, hornet, west, coast, squall, tide, comet, pinstripe, summit };
void [disc, stroke, GOLD, roundel, soft, span, star];
