import type { Fit } from './sheet';
import { BRUSH, curve, disc, stroke, type Pen, type Pt } from './pen';

/**
 * What's painted on the cars. Everything here is our own: no real maker, team, sponsor or character, and no rising sun.
 * Each design gets a pen and the car's measurements (Fit) and draws in metres. `side`: the left one, nose to the left, x = z, y up. `top`: from behind and above, x right, y towards the nose (y = -z).
 * `tail`: from behind. `nose`: from in front, so x is the other way round. The tail matters most: it's what you look at all night.
 */
type Draw = (p: Pen, f: Fit) => void;
export interface Design { /** One picture right round each half of the car, in the side's metres (Livery.round): it's drawn first, and the others go over it. */ round?: Draw; side?: Draw; top?: Draw; tail?: Draw; nose?: Draw; /** How much of its colour shines by itself. */ glow?: number; /** Only its very brightest colours do (one channel all the way up): little lamps, windows, neon. */ lamps?: boolean }

const INK = '#1b1730', WHITE = '#faf6ea', CREAM = '#f3e7c6', RED = '#d6361f', CORAL = '#ef6b47', GOLD = '#dfa23a', BRONZE = '#a8692a', YELLOW = '#f6c634', INDIGO = '#26336d', SEA = '#2c6ca6', SKY = '#8fc4d6', FOAM = '#eef3ea', TEAL = '#17908a', ROSE = '#c8336a', GREEN = '#1c5a45';
const { PI, cos, sin, min, max } = Math, TAU = PI * 2;
/** `n` numbers from `a` to `b`. */
const span = (a: number, b: number, n: number): number[] => Array.from({ length: n }, (_, i) => a + ((b - a) * i) / (n - 1));
const polar = (x: number, y: number, r: number, a: number): Pt => [x + cos(a) * r, y + sin(a) * r];

/** Where one thing can sit in the middle of the tail: between the lamps if there's room, or else over the number plate. */
const middle = (f: Fit): { y: number; w: number; between: boolean } => (f.lampIn > 0.2 ? { y: (f.lampLow + f.lampTop) / 2, w: f.lampIn * 2, between: true } : { y: f.lampLow - 0.13, w: 1.1, between: false });

/* ── Cherry blossom ── */
const PETAL: Pt[] = [[0, 0], [0.3, 0.32], [0.3, 0.74], [0.1, 1], [0, 0.84], [-0.1, 1], [-0.3, 0.74], [-0.3, 0.32]];
const petal = (p: Pen, x: number, y: number, s: number, a: number, col: string): void => { p.at(x, y, s, a, () => p.fill(col, curve(PETAL, true, 4), { shake: 0 })); };
function blossom(p: Pen, x: number, y: number, s: number, a: number, col: string, heart: string): void {
  p.at(x, y, s, a, () => { for (let i = 0; i < 5; i++) p.at(0, 0, 1, (i * TAU) / 5, () => p.at(0, 0.1, 0.94, 0, () => p.fill(col, curve(PETAL, true, 5), { shake: 0 }))); for (let i = 0; i < 5; i++) { const [u, v] = polar(0, 0, 0.42, (i + 0.25) * (TAU / 5)); p.pull(heart, [[0, 0], [u, v]], 0.05, { shake: 0 }); p.dot(heart, u, v, 0.06, { shake: 0 }); } p.dot(heart, 0, 0, 0.13, { shake: 0 }); });
}
const sakura: Design = (() => {
  const pale = '#fff3f1', rose = '#e4567f', soft = (f: Fit): string => (f.dark ? '#f2a3b9' : '#f6b3c2'), deep = (f: Fit): string => (f.dark ? '#7c2f63' : '#dd6f8f'), bark = (f: Fit): string => (f.dark ? '#1c1029' : '#54283a');
  const drift = (p: Pen, f: Fit, n: number, at: () => Pt, dir: number): void => { for (let i = 0; i < n; i++) { const [x, y] = at(); petal(p, x, y, p.some(0.045, 0.1), dir + p.some(-0.9, 0.9), i % 4 === 0 ? rose : i % 4 === 1 ? soft(f) : pale); } };
  const bunch = (p: Pen, x: number, y: number, s: number): void => { blossom(p, x + s * 0.9, y + s * 0.7, s * 0.72, 0.5, '#f9c3cf', ROSE); blossom(p, x - s * 0.95, y + s * 0.35, s * 0.66, 1.2, '#fbd5da', ROSE); blossom(p, x, y, s, 0.1, pale, rose); };
  return {
    side: (p, f) => { const L = f.end - f.nose;
      p.fill(deep(f), [[f.end + 0.2, 0], [f.zr - 0.5, 0], [f.zr - 0.62, 0.3], [f.zr - 0.2, 0.55], [f.zr - 0.1, 0.8], [f.zr + 0.45, f.belt], [f.zr + 0.5, f.h + 0.1], [f.end + 0.2, f.h + 0.1]], { soft: true });
      drift(p, f, 64, () => [f.end - L * p.some(0, 1) ** 1.7, p.some(0.24, f.belt + 0.02)], PI / 2);
      const y = f.belt - 0.13; p.pull(bark(f), [[f.end + 0.1, 0.5], [f.zr + 0.3, y - 0.02], [f.zr - 0.35, y - 0.12], [f.zr - 0.95, y - 0.03]], [0.07, 0.05, 0.028, 0.006]); p.pull(bark(f), [[f.zr + 0.1, y - 0.05], [f.zr - 0.25, y + 0.08], [f.zr - 0.5, y + 0.09]], [0.03, 0.006]);
      bunch(p, f.zr - 0.42, y - 0.12, 0.13); bunch(p, f.zr + 0.28, y, 0.15); blossom(p, f.zr - 0.85, y - 0.02, 0.1, 0.4, pale, rose); blossom(p, f.zr + 0.5, 0.5, 0.15, 0.7, pale, rose); blossom(p, f.zf + 0.5, 0.56, 0.13, 0.2, pale, rose); blossom(p, f.zf + 0.85, f.belt - 0.1, 0.1, 0.9, '#fbd5da', rose); blossom(p, f.zf - 0.3, f.belt - 0.18, 0.09, 0.5, pale, rose); },
    top: (p, f) => { const back = -f.end;
      p.fill(deep(f), [[-1.1, back - 0.1], [1.1, back - 0.1], [1.1, back + 0.55], [0.5, back + 0.34], [0.1, back + 0.5], [-0.4, back + 0.3], [-1.1, back + 0.6]], { soft: true });
      drift(p, f, 110, () => [p.some(-f.w, f.w), back + (f.end - f.nose) * p.some(0, 1) ** 1.5], PI);
      for (const s of [-1, 1]) { bunch(p, s * f.w * 0.72, back + 0.28, 0.15); } const r = -f.roof1; bunch(p, -0.34, r + 0.2, 0.15); blossom(p, 0.36, r + 0.36, 0.13, 0, pale, rose); if (!f.van) { bunch(p, 0.34, -f.screen + 0.4, 0.2); bunch(p, -0.42, -f.screen + 0.72, 0.16); blossom(p, 0.05, -f.nose - 0.28, 0.13, 0.3, pale, rose); } },
    tail: (p, f) => { p.box(deep(f), -1, 0.1, 1, f.belt + 0.12); p.pull(bark(f), [[-1, f.lampLow - 0.2], [-0.35, f.lampLow - 0.04], [0.15, f.lampLow - 0.1], [0.62, f.lampLow + 0.04]], [0.09, 0.055, 0.035, 0.008]);
      drift(p, f, 34, () => [p.some(-0.85, 0.85), p.some(0.26, f.belt + 0.06)], PI);
      bunch(p, -0.62, f.lampLow - 0.1, 0.17); bunch(p, 0.5, f.lampLow - 0.06, 0.15); blossom(p, -0.2, f.lampLow - 0.05, 0.12, 0.6, pale, rose); blossom(p, 0.1, f.lampTop + 0.06, 0.1, 0.2, pale, rose); },
    nose: (p, f) => drift(p, f, 12, () => [p.some(-0.8, 0.8), p.some(0.3, 0.9)], 0),
  };
})();

/* ── Flames ── */
/** A row of licks burning towards +x out of x = 0, between two heights. */
function licks(y0: number, y1: number, lens: readonly number[], rise = 0, loose = false): Pt[] {
  const n = lens.length, h = (y1 - y0) / n, out: Pt[] = loose ? [] : [[-0.5, y1 + 0.02]], bez = (a: Pt, b: Pt, c: Pt, d: Pt): void => { for (let i = 1; i <= 12; i++) { const t = i / 12, u = 1 - t, k = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t]; out.push([a[0] * k[0]! + b[0] * k[1]! + c[0] * k[2]! + d[0] * k[3]!, a[1] * k[0]! + b[1] * k[1]! + c[1] * k[2]! + d[1] * k[3]!]); } };
  let y = y1, x = 0; out.push([x, y]);
  // Each lick swells, pinches and turns up at its tip; between two of them the gap ends in a round drop, as a sign painter would do it.
  lens.forEach((L, i) => { const top = y, low = y1 - h * (i + 1) + h * 0.14, tip: Pt = [L, (top + low) / 2 + h * (i % 2 ? 0.5 : 0.3) + rise * L];
    bez([x, top], [x + L * 0.24, top + h * 0.34], [L * 0.52, tip[1] - h * 0.62], tip);
    const last = i === n - 1, nx = last ? 0 : L * 0.2, drop = h * 0.17; bez(tip, [L * 0.56, tip[1] - h * 1.02], [nx + L * 0.3, low - h * 0.1], [nx + drop, low + drop * 0.5]);
    if (last) { bez([nx + drop, low + drop * 0.5], [drop * 0.5, low], [0, low], [0, low]); y = low; x = 0; } else { const c: Pt = [nx, low - drop * 0.5]; for (let k = 0; k <= 8; k++) out.push(polar(c[0], c[1], drop, PI * (0.35 + (1.25 * k) / 8))); y = c[1] - drop * 0.95; x = nx + drop * 0.25; } });
  if (loose) bez([x, y], [-h * 1.1, y], [-h * 1.1, y1], [0, y1]); else out.push([-0.5, y]); return out;
}
function fire(p: Pen, f: Fit, y0: number, y1: number, lens: readonly number[], rise = 0, loose = false): void {
  const m = (y0 + y1) / 2, k = 0.86; if (!f.dark) { p.fill('#8f1420', licks(y0, y1, lens, rise, loose), { ink: '#3a0c1c', w: 0.014 }); p.fill('#d8301c', licks(m + (y0 - m) * k, m + (y1 - m) * k, lens.map((l) => l * 0.8 - 0.03), rise, loose)); p.fill('#f07a22', licks(m + (y0 - m) * 0.7, m + (y1 - m) * 0.7, lens.map((l) => l * 0.5 - 0.05), rise, loose)); return; }
  p.fill('#c42a17', licks(y0, y1, lens, rise, loose), { ink: '#f7d24a', w: 0.013 });
  p.fill('#ee7420', licks(m + (y0 - m) * k, m + (y1 - m) * k, lens.map((l) => l * 0.74 - 0.03), rise, loose)); p.fill('#fbd04a', licks(m + (y0 - m) * 0.7, m + (y1 - m) * 0.7, lens.map((l) => l * 0.44 - 0.05), rise, loose));
}
const flames: Design = {
  glow: 0.16,
  side: (p, f) => { const t = f.belt - 0.03; p.at(f.nose + 0.06, 0, 1, 0, () => fire(p, f, 0.22, t, [1.35, 2.25, 2.75, 1.5], 0.01)); p.at(f.zr - 0.02, 0, 1, 0, () => fire(p, f, 0.34, t - 0.02, [1.0, 1.3, 1.0], 0.02, true)); },
  top: (p, f) => { const row = (z: number, w: number, lens: number[]): void => { p.at(0, -z, 1, -PI / 2, () => fire(p, f, -w, w, lens)); }, hood = f.screen - f.nose;
    if (!f.van) row(f.nose + 0.12, f.w * 0.96, [0.75, 1.05, 0.9, 1.2, 0.9, 1.05, 0.75].map((v) => v * hood * 0.72)); const r = f.roof1 - f.roof0; row(f.roof0 - 0.05, 0.56, [0.7, 1, 0.8, 1, 0.7].map((v) => v * (r + 0.25)));
    for (const s of [-1, 1]) p.at(s * f.w * 0.78, -f.deck + 0.55, 1, -PI / 2, () => fire(p, f, -0.2, 0.2, [0.9, 0.7].map((v) => v * (f.end - f.deck + 0.6)))); },
  tail: (p, f) => { const low = f.lampLow, t = f.belt + 0.05; for (const s of [-1, 1]) { const side = (): void => { p.at(-f.w - 0.02, 0, 1, 0, () => { fire(p, f, 0.24, low + 0.02, [0.5, 0.78, 0.6], 0.04); fire(p, f, f.lampTop - 0.02, t, [0.72], 0); }); }; if (s < 0) side(); else p.flip(side); } },
  nose: (p, f) => { p.box(f.dark ? '#c42a17' : '#8f1420', -1, 0.1, 1, f.belt); p.box(f.dark ? '#ee7420' : '#d8301c', -1, f.head[1]! - 0.1, 1, f.belt); },
};

/* ── Tofu shop ── */
/** The shop's mark: bean, in a ring. */
const beanMark = (p: Pen, x: number, y: number, r: number, col: string): void => { p.ring(col, x, y, r * 0.9, r * 0.17); p.text('豆', x, y, r * 1.12, col, { font: BRUSH }); };
/** A wet white block on its board, and the moon it's named after. */
function block(p: Pen, x: number, y: number, s: number): void { p.at(x, y, s, 0, () => { const line = '#39405e';
  p.fill('#dcecef', [[-0.5, 0], [0.2, -0.1], [0.2, 0.42], [-0.5, 0.5]], { ink: line, w: 0.025, shake: 0.01 }); p.fill('#a9cbd3', [[0.2, -0.1], [0.55, 0.06], [0.55, 0.53], [0.2, 0.42]], { ink: line, w: 0.025, shake: 0.01 }); p.fill('#ffffff', [[-0.5, 0.5], [0.2, 0.42], [0.55, 0.53], [-0.12, 0.62]], { ink: line, w: 0.025, shake: 0.01 });
  p.fill('#4f8f4f', [[-0.2, 0.56], [-0.02, 0.5], [0.1, 0.56], [-0.05, 0.7]], { soft: true, shake: 0.01 }); p.fill(CREAM, [[-0.12, 0.64], [0, 0.6], [0.02, 0.72], [-0.1, 0.74]], { soft: true }); p.fill('#b4733a', [[-0.72, -0.06], [0.16, -0.19], [0.76, 0.02], [0.72, -0.08], [0.18, -0.3], [-0.72, -0.16]], { ink: line, w: 0.02 }); }); }
const TOFU = '満月とうふ店';
const tofu: Design = {
  side: (p, f) => { const a = f.zf + f.r + 0.14, b = f.zr - 0.02, line = f.belt - (f.van ? 0.18 : 0.17), h = min(0.25, (b - a) / 6.1);
    p.text(TOFU, (a + b) / 2, line, h, INK, { font: BRUSH, max: b - a, edge: INK, w: 0.0015 }); p.text('手づくり 毎晩とどけます', (a + f.zr - f.r) / 2 - 0.02, 0.36, h * 0.5, f.van ? INK : WHITE, { font: BRUSH, max: f.zr - f.r - a - 0.08 });
    block(p, f.zr + 0.42, f.belt - 0.26, 0.3); },
  top: (p, f) => { const z = (f.roof0 + f.roof1) / 2; beanMark(p, 0, -z, min(0.42, (f.roof1 - f.roof0) * 0.46), RED); if (!f.van) p.at(0, -(f.nose + f.screen) / 2, 1, PI, () => { beanMark(p, 0, 0, (f.screen - f.nose) * 0.37, RED); }); },
  tail: (p, f) => { const gap = f.lampIn * 2 - 0.1, mid = (f.lampLow + f.lampTop) / 2; if (gap > 0.5) p.text(TOFU, 0, mid, min(0.15, gap / 5.4), WHITE, { font: BRUSH, max: gap, edge: INK, w: 0.02 }); else p.text(TOFU, 0, f.lampLow - 0.1, 0.13, INK, { font: BRUSH });
    // The shop's short curtain hangs across the bumper.
    const n = 6, w = (f.w * 2) / n, t = f.lampLow - 0.05; for (let i = 0; i < n; i++) p.fill('#27407e', [[-f.w + i * w + 0.008, t + 0.02], [-f.w + (i + 1) * w - 0.008, t + 0.02], [-f.w + (i + 1) * w - 0.012, 0.26], [-f.w + i * w + 0.012, 0.25]]); p.box('#27407e', -1, t - 0.03, 1, t + 0.025); for (const q of [-1, 1]) beanMark(p, q * (f.w - w), t - 0.06, 0.052, WHITE); p.box(WHITE, -1, t - 0.125, 1, t - 0.115); p.box(WHITE, -1, f.lampTop + 0.02, 1, f.belt + 0.2); },
};

/* ── Cat courier ── */
const CAT = { white: '#fbf4e3', ginger: '#e08a34', black: '#2b2433', line: '#2b2433', cap: '#1f4f78', nose: '#e8788a' };
/** Our calico courier's face, ears and cap. About one unit across. */
function calico(p: Pen, x: number, y: number, s: number, turn = 0): void { p.at(x, y, s, turn, () => { const o = { ink: CAT.line, w: 0.022, shake: 0.01 };
  p.fill(CAT.ginger, [[-0.5, 0.16], [-0.44, 0.62], [-0.1, 0.4]], o); p.fill(CAT.black, [[0.5, 0.16], [0.44, 0.62], [0.1, 0.4]], o); p.fill('#f4b3a8', [[-0.4, 0.3], [-0.38, 0.5], [-0.22, 0.4]]); p.fill('#f4b3a8', [[0.4, 0.3], [0.38, 0.5], [0.22, 0.4]]);
  const head: Pt[] = [[0, 0.44], [0.34, 0.37], [0.54, 0.06], [0.46, -0.26], [0.2, -0.42], [0, -0.44], [-0.2, -0.42], [-0.46, -0.26], [-0.54, 0.06], [-0.34, 0.37]];
  p.fill(CAT.white, head, { soft: true, ...o }); p.inside(head, () => { p.fill(CAT.ginger, [[-0.7, 0.6], [-0.06, 0.6], [-0.1, 0.16], [-0.3, 0.02], [-0.7, 0.06]], { soft: true }); p.fill(CAT.black, [[0.14, 0.6], [0.7, 0.6], [0.7, 0.1], [0.42, 0.06], [0.2, 0.22]], { soft: true }); }, true);
  p.fill(CAT.cap, [[-0.36, 0.3], [-0.3, 0.58], [0, 0.68], [0.3, 0.58], [0.36, 0.3], [0, 0.38]], { soft: true, ...o }); p.fill('#143a5b', [[-0.4, 0.26], [0, 0.37], [0.4, 0.26], [0.34, 0.2], [0, 0.28], [-0.34, 0.2]], { ink: CAT.line, w: 0.015 }); p.fill(YELLOW, [[-0.09, 0.42], [0.09, 0.42], [0.09, 0.58], [-0.09, 0.58]]);
  for (const q of [-1, 1]) { p.oval('#2a2130', q * 0.23, 0.0, 0.085, 0.115, 0); p.dot('#ffffff', q * 0.23 - 0.025, 0.045, 0.032); p.oval('#f0a08c', q * 0.37, -0.17, 0.075, 0.045, 0); for (const k of [0, 1]) p.pull(CAT.line, [[q * 0.42, -0.1 - k * 0.09], [q * 0.68, -0.05 - k * 0.14]], [0.02, 0.008]); }
  p.fill(CAT.nose, [[-0.05, -0.09], [0.05, -0.09], [0, -0.15]], { soft: true }); p.pull(CAT.line, [[-0.14, -0.2], [-0.06, -0.24], [0, -0.16], [0.06, -0.24], [0.14, -0.2]], 0.024); }); }
function parcel(p: Pen, x: number, y: number, s: number, turn = 0): void { p.at(x, y, s, turn, () => { p.box('#c98a4b', -0.5, -0.36, 0.5, 0.36, { ink: CAT.line, w: 0.03, shake: 0.01 }); p.box('#e2b173', -0.5, 0.12, 0.5, 0.36); p.box(RED, -0.09, -0.36, 0.09, 0.36); p.box(WHITE, 0.16, -0.24, 0.42, 0.0); p.pull(RED, [[0, 0.36], [-0.22, 0.56], [-0.26, 0.4], [0, 0.36], [0.22, 0.56], [0.26, 0.4], [0, 0.36]], 0.06); }); }
/** Flat out, parcel on its back. Two units long, facing -x. */
function runner(p: Pen, x: number, y: number, s: number): void { p.at(x, y, s, 0.05, () => { const o = { ink: CAT.line, w: 0.024, shake: 0.006, round: true };
  p.pull(CAT.black, [[0.62, 0.02], [0.98, 0.16], [1.1, 0.46], [1.34, 0.6]], [0.15, 0.13, 0.12, 0.07], o); for (const [a, b, c, d, col] of [[0.5, -0.02, 1.02, -0.36, CAT.ginger], [-0.4, -0.06, -1.0, -0.32, CAT.white]] as const) p.pull(col, [[a, b], [(a + c) / 2, (b + d) / 2 - 0.02], [c, d]], [0.22, 0.17, 0.12], o);
  p.fill(CAT.white, [[-0.62, 0.12], [-0.1, 0.24], [0.5, 0.24], [0.76, 0.02], [0.56, -0.22], [0, -0.22], [-0.5, -0.2]], { soft: true, ...o }); p.inside([[-0.6, 0.1], [-0.1, 0.24], [0.5, 0.24], [0.76, 0.02], [0.56, -0.22], [0, -0.2], [-0.5, -0.2]], () => { p.dot(CAT.ginger, 0.62, 0.16, 0.24); p.dot(CAT.black, 0.02, 0.26, 0.16); }, true);
  for (const [a, b, c, d, col] of [[0.62, -0.08, 0.82, -0.52, CAT.white], [-0.3, -0.12, -0.72, -0.48, CAT.white]] as const) p.pull(col, [[a, b], [(a + c) / 2 + 0.03, (b + d) / 2], [c, d]], [0.24, 0.17, 0.12], o);
  parcel(p, 0.2, 0.46, 0.52, -0.1); p.pull(RED, [[-0.52, -0.1], [-0.3, 0.12], [-0.02, 0.3]], 0.07, { ink: CAT.line, w: 0.014 }); calico(p, -0.72, 0.24, 0.72, -0.06); }); }
const paw = (p: Pen, x: number, y: number, s: number, a: number, col: string): void => { p.at(x, y, s, a, () => { p.fill(col, [[-0.32, -0.2], [0, 0.16], [0.32, -0.2], [0.16, -0.36], [-0.16, -0.36]], { soft: true }); for (const [u, v] of [[-0.42, 0.14], [-0.15, 0.36], [0.15, 0.36], [0.42, 0.14]] as const) p.oval(col, u, v, 0.11, 0.15, -u * 0.6); }); };
const cat: Design = {
  side: (p, f) => { const t = f.van ? 0.86 : f.belt, m = (f.zf + f.zr) / 2; p.fill(CAT.cap, [[f.end + 0.1, 0.1], [f.nose - 0.1, 0.1], [f.nose - 0.1, 0.36], [m, 0.4], [f.zr + 0.1, t - 0.08], [f.end + 0.1, t + 0.1]], { soft: false });
    p.pull(YELLOW, [[f.nose - 0.1, 0.38], [m, 0.42], [f.zr + 0.1, t - 0.05], [f.end + 0.1, t + 0.13]], 0.035); for (const [i, y] of [0.58, 0.68, 0.5].entries()) p.pull(WHITE, [[m + 0.62, y], [m + 1.0 + i * 0.08, y + 0.01]], [0.02, 0.006]);
    runner(p, m - 0.08, f.van ? 0.66 : 0.6, 0.46); if (f.van) { p.text('ミケ運送', f.zr + 0.16, 0.97, 0.13, CAT.cap, { max: 0.6 }); for (let i = 0; i < 9; i++) paw(p, f.nose + 0.3 + i * 0.33, f.h - 0.12 + (i % 2) * 0.05, 0.085, PI / 2, CAT.cap); } else p.text('ミケ運送', f.zr + 0.35, f.belt - 0.14, 0.11, WHITE, { max: 0.5 }); },
  top: (p, f) => { for (let i = 0; i < 16; i++) paw(p, 0.34 * (i % 2 ? 1 : -1) + sin(i * 0.9) * 0.16, -f.end + 0.18 + i * 0.25, 0.2, sin(i) * 0.25, i % 3 ? CAT.cap : CORAL); },
  tail: (p, f) => { const t = f.van ? f.belt - 0.03 : f.belt; p.box(CAT.cap, -1, 0.1, 1, 0.46); p.box(YELLOW, -1, 0.455, 1, 0.49); if (f.van) { p.at(0, (0.5 + t) / 2, min(1, (t - 0.5) / 0.52), 0, () => { calico(p, -0.2, -0.04, 0.46); parcel(p, 0.27, -0.12, 0.4, 0.06); p.fill(CAT.white, [[0.08, -0.2], [0.2, -0.14], [0.2, -0.06], [0.06, -0.08]], { soft: true, ink: CAT.line, w: 0.01 }); }); p.text('ミケ運送', 0, f.h - 0.16, 0.13, CAT.cap); } else { calico(p, 0, f.lampLow - 0.06, 0.36); p.text('ミケ運送', 0, t, 0.08, CAT.cap); } },
  nose: (p, f) => { // The lamps are its eyes.
    const y = f.head[1]! - 0.1; p.fill(CAT.nose, [[-0.06, y], [0.06, y], [0, y - 0.07]], { soft: true, ink: CAT.line, w: 0.012 }); p.pull(CAT.line, [[-0.14, y - 0.12], [-0.06, y - 0.15], [0, y - 0.08], [0.06, y - 0.15], [0.14, y - 0.12]], 0.022); for (const s of [-1, 1]) for (const k of [0, 1]) p.pull(CAT.line, [[s * 0.3, y - 0.05 - k * 0.06], [s * 0.5, y - 0.03 - k * 0.1]], [0.016, 0.006]);
    if (f.van) { p.fill(CAT.ginger, [[-0.9, 1.1], [-0.9, 0.72], [-0.5, 0.8], [-0.2, 0.95], [-0.24, 1.1]], { soft: true }); p.fill(CAT.black, [[0.9, 1.1], [0.9, 0.74], [0.55, 0.78], [0.3, 0.92], [0.3, 1.1]], { soft: true }); } },
};

/* ── The idol: ours, called nothing but what she is. Coral bob, two buns, a crescent in her hair, freckles. ── */
const IDOL = { skin: '#ffe2cb', shade: '#f2b79d', hair: '#ee6e55', dark: '#b93f45', light: '#ffa17c', eye: '#3f7f6b', line: '#4a2238', coat: '#2a3470' };
const star = (p: Pen, x: number, y: number, r: number, a: number, col: string, o = {}): void => { const q: Pt[] = []; for (let i = 0; i < 10; i++) q.push(polar(x, y, i % 2 ? r * 0.47 : r, a + PI / 2 + (i * PI) / 5)); p.fill(col, q, { shake: r * 0.03, ...o }); };
/** Head and shoulders; the face is about one unit wide, its middle at (x, y). */
function idol(p: Pen, x: number, y: number, s: number, turn = 0, bust = true): void { p.at(x, y, s, turn, () => { const o = { ink: IDOL.line, w: 0.014, shake: 0.006 };
  for (const q of [-1, 1]) { p.dot(IDOL.hair, q * 0.5, 0.58, 0.2, o); p.ring(IDOL.dark, q * 0.5, 0.58, 0.1, 0.03, 0.1, 0.8); }
  p.fill(IDOL.dark, [[0, 0.68], [0.5, 0.5], [0.68, 0], [0.62, -0.5], [0.3, -0.42], [-0.3, -0.42], [-0.62, -0.5], [-0.68, 0], [-0.5, 0.5]], { soft: true, ...o });
  if (bust) { p.fill(IDOL.coat, [[-0.16, -0.46], [-0.62, -0.66], [-0.82, -1.2], [0.82, -1.2], [0.62, -0.66], [0.16, -0.46]], { soft: true, ...o }); p.fill(IDOL.shade, [[-0.13, -0.3], [0.13, -0.3], [0.16, -0.58], [-0.16, -0.58]]); p.fill(WHITE, [[-0.2, -0.5], [0, -0.68], [0.2, -0.5], [0.34, -0.66], [0.08, -0.86], [-0.08, -0.86], [-0.34, -0.66]], o); p.fill(YELLOW, [[0, -0.72], [-0.26, -0.6], [-0.26, -0.92]], { soft: true, ...o }); p.fill(YELLOW, [[0, -0.72], [0.26, -0.6], [0.26, -0.92]], { soft: true, ...o }); p.dot(CORAL, 0, -0.76, 0.06, o); for (const q of [-1, 1]) p.pull(GOLD, [[q * 0.66, -0.74], [q * 0.56, -1.2]], 0.05); }
  const face: Pt[] = [[-0.5, 0.2], [-0.5, -0.06], [-0.4, -0.3], [-0.16, -0.47], [0, -0.5], [0.16, -0.47], [0.4, -0.3], [0.5, -0.06], [0.5, 0.2], [0.3, 0.5], [-0.3, 0.5]]; p.fill(IDOL.skin, face, { soft: true, ...o });
  for (const q of [-1, 1]) { const e = q * 0.235; p.oval('#ffffff', e, -0.03, 0.115, 0.15, 0); p.oval(IDOL.eye, e, -0.04, 0.092, 0.135, 0); p.oval('#1d3a3a', e, 0.02, 0.085, 0.075, 0); p.oval('#9fe0b8', e, -0.11, 0.055, 0.04, 0); p.dot('#ffffff', e - 0.035, 0.035, 0.036); p.dot('#ffffff', e + 0.035, -0.07, 0.018);
    p.pull(IDOL.line, [[e - q * 0.12, 0.05], [e - q * 0.05, 0.135], [e + q * 0.06, 0.14], [e + q * 0.16, 0.06]], [0.016, 0.045, 0.05, 0.018]); p.pull(IDOL.line, [[e - q * 0.08, 0.245], [e, 0.27], [e + q * 0.09, 0.245]], 0.018); p.oval('#ff9f92', q * 0.36, -0.2, 0.085, 0.042, 0); for (const k of [-1, 0, 1]) p.dot('#d9826a', q * 0.36 + k * 0.035, -0.195 + (k ? 0 : 0.012), 0.009); }
  p.fill('#a62f3c', [[-0.12, -0.24], [0, -0.265], [0.12, -0.24], [0.06, -0.37], [-0.06, -0.37]], { soft: true, ink: IDOL.line, w: 0.01 }); p.oval('#ff8f88', 0, -0.345, 0.045, 0.022, 0); p.dot(IDOL.shade, 0, -0.155, 0.012);
  // Fringe, side locks, the light on them.
  p.fill(IDOL.hair, [[-0.56, -0.44], [-0.62, 0.1], [-0.48, 0.52], [0, 0.72], [0.48, 0.52], [0.62, 0.1], [0.56, -0.44], [0.42, -0.2], [0.44, 0.12], [0.34, 0.27], [0.24, 0.2], [0.16, 0.33], [0.02, 0.17], [-0.1, 0.33], [-0.22, 0.19], [-0.32, 0.29], [-0.44, 0.1], [-0.42, -0.2]], o); p.pull(IDOL.light, [[-0.42, 0.42], [-0.16, 0.52], [0.14, 0.53], [0.4, 0.42]], [0.01, 0.06, 0.06, 0.01]); p.pull(IDOL.dark, [[0, 0.68], [0.04, 0.42], [0.02, 0.24]], [0.014, 0.008]);
  p.at(0.36, 0.42, 0.18, -0.4, () => p.fill(YELLOW, [[0, 1], [-0.8, 0.5], [-0.9, -0.4], [0, -1], [0.5, -0.9], [-0.25, -0.4], [-0.25, 0.4], [0.5, 0.9]], { soft: true, ink: IDOL.line, w: 0.07 })); star(p, -0.4, 0.38, 0.11, 0.2, WHITE, { ink: IDOL.line, w: 0.01 });
  p.pull(INK, [[0.55, -0.02], [0.5, -0.26], [0.26, -0.36]], 0.025); p.dot(INK, 0.24, -0.36, 0.04); p.oval(INK, 0.57, 0.02, 0.06, 0.1, 0); }); }
const ribbon = (p: Pen, pts: readonly Pt[], w: number, col: string, back: string): void => { p.pull(back, pts.map(([x, y], i) => [x + 0.02, y - w * (0.35 + 0.3 * (i % 2))] as Pt), w * 0.9); p.pull(col, pts, [w * 0.7, w, w * 0.8, w * 1.1, w]); };
const itasha: Design = (() => {
  const CY = '#58c4cf', HOT = '#f0568c';
  const sky = (p: Pen, n: number, x0: number, x1: number, y0: number, y1: number, r = 0.07): void => { for (let i = 0; i < n; i++) star(p, p.some(x0, x1), p.some(y0, y1), p.some(r * 0.4, r), p.some(-0.5, 0.5), [WHITE, YELLOW, WHITE, HOT][i % 4]!); };
  return {
    side: (p, f) => { const t = f.belt; p.fill(HOT, [[f.end + 0.1, 0], [f.nose - 0.1, 0], [f.nose - 0.1, 0.3], [f.zf + 0.4, 0.36], [f.zr - 0.6, 0.52], [f.zr, t + 0.05], [f.end + 0.1, t + 0.12]], { soft: false }); p.pull(WHITE, [[f.nose - 0.1, 0.32], [f.zf + 0.4, 0.38], [f.zr - 0.6, 0.545], [f.zr, t + 0.08]], [0.02, 0.05]); ribbon(p, [[f.nose, 0.5], [f.zf, t - 0.16], [f.zf + 0.7, t - 0.34], [f.zr - 0.7, t - 0.14], [f.zr + 0.2, t - 0.3], [f.end + 0.1, t - 0.1]], 0.09, CY, '#2f8c9c'); sky(p, 26, f.nose, f.end, 0.28, t);
      const s = f.van ? 0.5 : 0.48, x = f.zr - f.r - s * 0.78; p.inside([[x - 0.9, 0.18], [x + 0.9, 0.18], [x + 0.9, f.van ? 1.04 : t + 0.1], [x - 0.9, f.van ? 1.04 : t + 0.1]], () => idol(p, x, f.van ? 0.64 : t - s * 0.66, s, -0.08)); if (f.van) p.text('まよなかアイドル', f.zf - 0.12, 0.93, 0.1, HOT, { edge: WHITE, w: 0.014, align: -1, max: x - s * 0.72 - f.zf + 0.1 }); else p.text('まよなかアイドル', f.zf + f.r + 0.1, 0.34, 0.12, WHITE, { edge: INK, w: 0.012, align: -1, max: x - s * 0.9 - f.zf - f.r }); },
    top: (p, f) => { sky(p, 60, -f.w, f.w, -f.end, -f.nose, 0.1); p.fill(HOT, [[-1, -f.end - 0.1], [1, -f.end - 0.1], [1, -f.end + 0.5], [-1, -f.end + 0.24]]); const hood = f.screen - f.nose; if (!f.van) { p.at(0, -(f.nose + f.screen) / 2 - 0.02, hood * 0.62, PI, () => { p.ring(WHITE, 0, 0.06, 0.82, 0.05); idol(p, 0, -0.02, 0.92, 0, false); }); } const r = (f.roof0 + f.roof1) / 2; if (!f.van) { star(p, 0, -r, 0.36, 0, YELLOW, { ink: WHITE, w: 0.03 }); star(p, 0, -r, 0.2, 0, HOT); } else { star(p, 0, -r, 0.5, 0, YELLOW); star(p, 0, -r, 0.28, 0, HOT); } sky(p, 14, -f.w, f.w, -f.end, -f.end + 0.45, 0.08); },
    tail: (p, f) => { p.box(HOT, -1, 0.1, 1, f.belt + 0.1); if (f.van) { p.pull(WHITE, [[-0.8, 0.44], [0, 0.4], [0.8, 0.52]], 0.04); ribbon(p, [[-0.8, 0.84], [-0.4, 0.94], [0.1, 0.84], [0.5, 0.94], [0.8, 0.86]], 0.07, CY, '#2f8c9c'); sky(p, 12, -0.6, 0.6, 0.4, 0.98, 0.07); p.inside([[-0.6, 0.4], [0.6, 0.4], [0.6, 1.06], [-0.6, 1.06]], () => idol(p, 0, 0.69, 0.5, 0.05, true)); p.text('まよなかアイドル', 0, f.h - 0.17, 0.12, HOT, { edge: WHITE, w: 0.014, max: 0.95 }); return; }
      const y = f.lampLow - 0.11; ribbon(p, [[-0.95, y + 0.12], [-0.5, y - 0.06], [0, y + 0.1], [0.5, y - 0.02], [0.95, y + 0.12]], 0.07, CY, '#2f8c9c'); sky(p, 26, -0.85, 0.85, 0.26, f.belt + 0.06, 0.07); idol(p, 0.56, y - 0.02, 0.27, -0.08, false); idol(p, -0.56, y - 0.02, 0.27, 0.08, false); p.text('まよなかアイドル', 0, f.lampTop + 0.07, 0.1, WHITE); },
    nose: (p) => { p.box(HOT, -1, 0.1, 1, 0.42); sky(p, 12, -0.8, 0.8, 0.3, 0.8); },
  };
})();

/* ── Fox ── */
const FOX = { white: '#fbf5e6', red: '#cf2f1d', line: '#4b1a1c', deep: '#b3481a' };
/** One tail: orange, then white towards its tip. */
const brush = (p: Pen, pts: readonly Pt[], w: number): void => { const q = curve(pts), m = q.slice(Math.floor(q.length * 0.42)); p.pull(FOX.deep, pts, [w * 0.25, w * 0.8, w * 1.12, w * 0.95, 0.01], { ink: FOX.line, w: 0.009 }); p.pull('#f0702a', q.map(([x, y]) => [x, y + w * 0.14] as Pt), [w * 0.1, w * 0.3, w * 0.5, w * 0.3, 0.01]); p.pull(FOX.white, m, [0.004, w * 0.72, w * 1.0, w * 0.7, 0.008]); p.pull('#dcc9bd', m.map(([x, y]) => [x, y - w * 0.3] as Pt), [0.002, w * 0.08, w * 0.16, w * 0.06, 0.002]); };
function foxMask(p: Pen, x: number, y: number, s: number, turn = 0): void { p.at(x, y, s, turn, () => { const o = { ink: FOX.line, w: 0.02, shake: 0.008 };
  for (const q of [-1, 1]) { p.fill(FOX.white, [[q * 0.16, 0.3], [q * 0.44, 0.92], [q * 0.56, 0.18]], o); p.fill(FOX.red, [[q * 0.28, 0.36], [q * 0.42, 0.74], [q * 0.47, 0.3]]); }
  p.fill(FOX.white, [[0, 0.4], [0.36, 0.38], [0.58, 0.1], [0.46, -0.2], [0.14, -0.62], [0, -0.7], [-0.14, -0.62], [-0.46, -0.2], [-0.58, 0.1], [-0.36, 0.38]], { soft: true, ...o });
  for (const q of [-1, 1]) { p.pull(FOX.line, [[q * 0.1, -0.1], [q * 0.24, 0.05], [q * 0.44, 0.13]], [0.02, 0.085, 0.01]); p.pull(FOX.red, [[q * 0.16, 0.09], [q * 0.32, 0.2], [q * 0.5, 0.21]], [0.01, 0.05, 0.01]); for (const k of [0, 1]) p.pull(FOX.red, [[q * 0.2, -0.28 - k * 0.1], [q * 0.4, -0.18 - k * 0.1]], [0.035, 0.008]); }
  p.fill(FOX.red, [[0, 0.34], [0.07, 0.2], [0, 0.04], [-0.07, 0.2]], { soft: true }); p.fill(FOX.line, [[-0.08, -0.54], [0.08, -0.54], [0, -0.64]], { soft: true }); }); }
const fox: Design = {
  side: (p, f) => { const t = f.belt; p.fill(FOX.white, [[f.nose - 0.1, 0.1], [f.end + 0.1, 0.1], [f.end + 0.1, 0.34], [f.zr, 0.42], [(f.zf + f.zr) / 2, 0.32], [f.zf, 0.5], [f.nose - 0.1, 0.58]], { soft: false });
    const a = f.zf + f.r + 0.34, y = t - 0.3; brush(p, [[a, y - 0.1], [a + 0.5, 0.34], [f.zr - 0.5, 0.38], [f.zr - 0.12, 0.62]], 0.19); brush(p, [[a, y], [a + 0.5, y + 0.02], [f.zr, t - 0.3], [f.end - 0.06, 0.52]], 0.2); brush(p, [[a, y + 0.08], [a + 0.5, t - 0.07], [f.zr - 0.1, t - 0.17], [f.end - 0.02, t - 0.02]], 0.2); foxMask(p, a, y, 0.44, 0.1); },
  top: (p, f) => { const e = -f.end; for (const [x, y, w] of [[0.62, 0.5, 0.2], [0.36, 0.62, 0.2], [0.1, 0.7, 0.2]] as const) for (const s of [-1, 1]) brush(p, [[s * x * 0.3, e - 0.25], [s * x * 0.95, e + y * 0.3], [s * x * 1.25, e + y * 0.72], [s * x * 1.05, e + y * 1.15]], w); const r = -(f.roof0 + f.roof1) / 2; foxMask(p, 0, r, 0.5); if (!f.van) foxMask(p, 0, -(f.nose + f.screen) / 2, (f.screen - f.nose) * 0.72, PI); },
  tail: (p, f) => { const q = middle(f); // Its mask in the middle, its tails fanned out behind.
    for (const k of [-1, 1]) for (const [x0, y0, x1, y1, w] of [[0.5, -0.24, 1.02, -0.2, 0.17], [0.5, 0.06, 1.0, 0.24, 0.17], [0.55, -0.1, 1.08, 0.04, 0.2]] as const) brush(p, [[0, q.y - 0.1], [k * x0 * 0.5, q.y + y0 * 0.7], [k * x0 * 1.3, q.y + y0], [k * x1, q.y + y1]], w);
    foxMask(p, 0, q.y + (q.between ? 0.02 : 0), min(0.42, q.w * 0.72)); },
  nose: (p) => { p.fill(FOX.white, [[-1, 0.1], [1, 0.1], [1, 0.52], [0.5, 0.5], [0, 0.72], [-0.5, 0.5], [-1, 0.52]]); for (const s of [-1, 1]) for (const k of [0, 1]) p.pull(FOX.red, [[s * 0.4, 0.42 - k * 0.07], [s * 0.8, 0.48 - k * 0.07]], [0.03, 0.008]); p.fill(FOX.red, [[0, 0.72], [0.06, 0.62], [0, 0.54], [-0.06, 0.62]], { soft: true }); },
};

/* ── Works team ── */
/** Parallel bands leaning by `lean` metres for each metre up. */
const bands = (p: Pen, x: number, y0: number, y1: number, lean: number, list: readonly (readonly [string, number])[]): void => { let a = x; for (const [col, w] of list) { if (col) p.fill(col, [[a + y0 * lean, y0], [a + w + y0 * lean, y0], [a + w + y1 * lean, y1], [a + y1 * lean, y1]]); a += w; } };
const WORKS = [[GREEN, 0.26], ['', 0.05], [TEAL, 0.16], ['', 0.05], [YELLOW, 0.16], ['', 0.05], [CORAL, 0.16]] as const, WORKW = 0.89;
const roundel = (p: Pen, x: number, y: number, r: number, n: string, back = WHITE, ink = INK, turn = 0): void => { p.dot(back, x, y, r, { ink, w: r * 0.07 }); p.text(n, x, y, r * 1.18, ink, { max: r * 1.45, turn }); };
const works: Design = {
  side: (p, f) => { const x = f.zr - 0.72; bands(p, x, 0, f.h + 0.1, 0.55, WORKS); p.fill(GREEN, [[f.nose - 0.1, 0.1], [x + 0.2, 0.1], [x + 0.28, 0.3], [f.nose - 0.1, 0.34]]); p.box(CORAL, f.nose - 0.1, 0.36, x + 0.22, 0.385); roundel(p, f.zf + f.r + 0.34, f.belt - 0.21, 0.17, '8'); p.text('WORKS', f.zf + f.r + 0.98, f.belt - 0.13, 0.11, GREEN, { lean: 0.2 }); p.text('湾岸', f.zf + f.r + 0.94, f.belt - 0.27, 0.1, CORAL); },
  top: (p, f) => { const k = (y: number): number => y * 0.5; // Across the roof and the boot, still leaning.
    const band = (y: number): void => { let a = y; for (const [col, w] of WORKS) { if (col) p.fill(col, [[-1.2, a + k(-1.2)], [1.2, a + k(1.2)], [1.2, a + w + k(1.2)], [-1.2, a + w + k(-1.2)]]); a += w; } }; band(-f.end - 0.35); band(-(f.roof0 + f.roof1) / 2 - WORKW / 2); if (!f.van) { band(-f.nose - 0.66); roundel(p, 0.12, -f.screen + 0.38, 0.24, '8', WHITE, INK, PI); } },
  tail: (p, f) => { bands(p, -0.95, 0, f.h, 0.7, WORKS); p.fill(GREEN, [[-1.2, 0], [-0.96, 0], [0.1, f.h], [-1.2, f.h]]); roundel(p, 0.58, f.lampLow - 0.13, 0.115, '8'); p.fill(CORAL, [[0.9, 0.2], [1, 0.2], [1, f.belt + 0.1], [0.96, f.belt + 0.1]]); },
  nose: (p, f) => { p.box(GREEN, -1, 0.1, 1, 0.36); p.box(CORAL, -1, 0.38, 1, 0.41); p.box(YELLOW, 0.5, 0.41, 0.7, f.belt); },
};

/* ── Thunder god ── */
/** Three commas chasing each other, as on a drum's skin. */
function tomoe(p: Pen, x: number, y: number, r: number, col: string): void { for (let i = 0; i < 3; i++) p.at(x, y, r, (i * TAU) / 3, () => { p.dot(col, 0, 0.44, 0.31, { shake: 0 }); p.pull(col, span(0, 1, 6).map((t) => polar(0, 0, 0.47 + 0.3 * t, PI / 2 + 0.1 + t * 1.9)), [0.56, 0.48, 0.36, 0.24, 0.12, 0.01], { shake: 0 }); }); }
function drum(p: Pen, x: number, y: number, r: number, skin = true): void { p.dot('#7c2130', x, y, r * 1.18, { ink: GOLD, w: r * 0.08 }); for (let i = 0; i < 12; i++) { const [u, v] = polar(x, y, r * 1.06, (i * TAU) / 12); p.dot(GOLD, u, v, r * 0.06, { shake: 0 }); } if (skin) { p.dot(CREAM, x, y, r * 0.92); tomoe(p, x, y, r * 0.86, '#2a2450'); } }
const bolt = (p: Pen, x: number, y: number, s: number, a: number): void => { p.at(x, y, s, a, () => { const q: Pt[] = [[-1, 0.1], [-0.42, 0.24], [-0.5, 0.06], [0.06, 0.2], [0, 0.0], [1, 0.04], [0.06, -0.2], [0.12, -0.02], [-0.44, -0.16], [-0.36, 0.02]]; p.fill(GOLD, q, { ink: '#fdf0c0', w: 0.022, shake: 0.004 }); }); };
/** A bank of curling cloud along a line, humps upwards. */
function cloud(p: Pen, x0: number, x1: number, y: number, r: number, col: string, line: string, low = -0.2): void { const n = Math.ceil((x1 - x0) / (r * 1.3)), at = span(x0, x1, n + 1).map((x, i) => [x, y + (i % 2 ? r * 0.35 : 0), r * (0.85 + 0.3 * ((i * 7) % 5) / 4)] as const); for (const [x, h, q] of at) p.dot(col, x, h, q, { ink: line, w: 0.012 }); p.fill(col, [[x0, low], [x1, low], ...at.slice().reverse().map(([x, h]) => [x, h] as Pt)]); for (const [x, h, q] of at) p.ring(line, x, h, q * 0.55, 0.014, 0.02, 0.62); }
const thunder: Design = {
  glow: 0.12,
  side: (p, f) => { const t = f.belt; cloud(p, f.nose, f.end, 0.3, 0.13, '#3f5f93', '#0f0d24'); cloud(p, f.zr - 0.75, f.end + 0.1, 0.5, 0.17, '#8fb3c4', '#0f0d24'); const q = curve([[f.zf + 0.5, t - 0.28], [0, t - 0.08], [f.zr - 0.2, t - 0.1], [f.end, t - 0.24]]); p.pull(GOLD, q, 0.022);
    bolt(p, f.zf + 0.72, 0.6, 0.66, 0.14); bolt(p, f.zr - 0.3, 0.5, 0.4, 0.3); for (const [x, y] of [[f.zr - 0.34, t - 0.17], [f.zr + 0.22, t - 0.16]] as const) drum(p, x, y, 0.145); },
  top: (p, f) => { const r = -(f.roof0 + f.roof1) / 2, e = -f.end; drum(p, 0, r, 0.36); p.ring(GOLD, 0, r, 0.52, 0.02); cloud(p, -1, 1, e + 0.1, 0.13, '#8fb3c4', '#0f0d24', e - 0.3); if (!f.van) { const m = -(f.nose + f.screen) / 2; for (let i = 0; i < 7; i++) { const a = PI * (1.04 + (0.92 * i) / 6), [x, y] = polar(0, m + 0.26, 0.62, a); if (i) { const [u, v] = polar(0, m + 0.26, 0.62, PI * (1.04 + (0.92 * (i - 1)) / 6)); p.pull(GOLD, [[u, v], [x, y]], 0.02); } drum(p, x, y, 0.125); } bolt(p, 0.14, m + 0.2, 0.42, -PI / 2 + 0.3); bolt(p, -0.16, m + 0.14, 0.36, -PI / 2 - 0.25); } },
  tail: (p, f) => { const m = (f.lampLow + f.lampTop) / 2, d = (f.lampOut - f.lampIn) / 2, c = (f.lampOut + f.lampIn) / 2; cloud(p, -1, 1, 0.4, 0.12, '#8fb3c4', '#0f0d24'); cloud(p, -1, 1, 0.26, 0.12, '#3f5f93', '#0f0d24');
    p.ring(GOLD, 0, m - 1.55, 1.72, 0.022, 0.16, 0.34); for (const s of [-1, 1]) { if (d > 0.1) for (const k of [-0.5, 0.5]) p.ring(GOLD, s * (c + k * d * 1.08), m, d * 0.62, 0.022); bolt(p, s * 0.6, f.lampLow - 0.12, 0.34, s > 0 ? -0.35 : PI + 0.35); } const q = middle(f); if (q.between) { const r = min(0.17, q.w * 0.3); p.ring(GOLD, 0, q.y, r * 1.5, 0.018); drum(p, 0, q.y, r); } },
  nose: (p, f) => { cloud(p, -1, 1, 0.34, 0.12, '#3f5f93', '#0f0d24'); bolt(p, 0, f.head[1]!, 0.3, 0.1); },
};

/* ── Touring car ── */
const touring: Design = (() => {
  const LEMON = '#f4dc3c', HOT = '#ee4a35';
  return {
    side: (p, f) => { const t = f.belt, s = (k: number): Pt[] => [[f.nose - 0.1, 0.3 + k], [f.zf + 0.3, 0.3 + k], [f.zf + 1.1, 0.42 + k], [f.zr - 0.5, t - 0.1 + k], [f.zr + 0.2, t + 0.12 + k], [f.zr + 0.7, f.h + 0.3 + k]], a = curve(s(0)); p.fill(LEMON, [...a, [f.end + 0.2, f.h + 0.3], [f.end + 0.2, 0], [f.nose - 0.1, 0]]); p.pull(WHITE, s(0.035), [0.05, 0.05, 0.09, 0.15]); p.pull(HOT, s(-0.07), [0.03, 0.03, 0.07, 0.12]);
      p.box(WHITE, f.zf + f.r + 0.1, t - 0.36, f.zf + f.r + 0.56, t - 0.04, { ink: INK, w: 0.01 }); p.text('26', f.zf + f.r + 0.33, t - 0.2, 0.27, INK, { max: 0.38 }); p.text('BAYSHORE', f.zr + 0.42, 0.66, 0.1, INK, { lean: 0.2, max: 0.6 }); p.text('珈琲 夜船', f.zf + f.r + 1.0, t - 0.11, 0.11, WHITE, { max: 0.55 }); p.text('だるまタイヤ', f.zr - f.r - 0.34, 0.33, 0.11, HOT); },
    top: (p, f) => { const e = -f.end; p.fill(LEMON, [[-1.1, e - 0.1], [1.1, e - 0.1], [1.1, e + 1.0], [0.3, e + 0.62], [-0.4, e + 0.32], [-1.1, e + 0.24]], { soft: false }); p.pull(WHITE, [[-1.1, e + 0.26], [-0.4, e + 0.35], [0.3, e + 0.65], [1.1, e + 1.05]], [0.05, 0.1]); const r = -(f.roof0 + f.roof1) / 2; p.text('26', 0, r, 0.52, WHITE, { max: 0.8 }); if (!f.van) { const n = -f.nose, h = -f.screen; p.fill(LEMON, [[-1.1, n + 0.1], [-1.1, h + 0.2], [-0.5, n - 0.55], [0.3, n - 0.25], [1.1, n - 0.2], [1.1, n + 0.1]]); p.pull(WHITE, [[-1.1, h + 0.18], [-0.5, n - 0.57], [0.3, n - 0.27], [1.1, n - 0.22]], [0.1, 0.05]); p.text('26', 0.42, h + 0.35, 0.36, WHITE, { turn: PI }); } },
    tail: (p, f) => { const y = f.lampLow; p.fill(LEMON, [[-1, 0], [1, 0], [1, f.belt + 0.3], [0.62, f.belt + 0.1], [0.2, y + 0.06], [-0.3, y - 0.12], [-1, y - 0.16]]); p.pull(WHITE, [[-1, y - 0.14], [-0.3, y - 0.1], [0.2, y + 0.08], [0.64, f.belt + 0.14]], [0.04, 0.09]); p.pull(HOT, [[-1, y - 0.2], [-0.25, y - 0.16], [0.3, y + 0.03], [0.76, f.belt + 0.1]], [0.03, 0.06]); p.text('26', -0.02, (f.lampLow + f.lampTop) / 2 + 0.01, f.lampIn > 0.24 ? 0.17 : 0.1, WHITE, { edge: INK, w: 0.014 }); p.text('BAYSHORE', 0.6, y - 0.11, 0.07, INK, { lean: 0.2, max: 0.4 }); p.text('珈琲 夜船', -0.6, f.lampTop + 0.075, 0.075, WHITE); },
    nose: (p, f) => { p.box(LEMON, -1, 0, 1, 0.4); p.box(WHITE, -1, 0.4, 1, 0.44); p.fill(LEMON, [[0.3, 0.4], [1, 0.4], [1, f.belt]]); },
  };
})();

/* ── Great wave ── */
/** A breaker curling towards -x, its foot at (0, 0), about one unit tall. */
function breaker(p: Pen, x: number, y: number, s: number, turn = 0): void { p.at(x, y, s, turn, () => { const o = { ink: '#16234f', w: 0.016, shake: 0.006 };
  p.fill(INDIGO, [[1.5, -0.3], [1.3, 0.3], [0.9, 0.82], [0.35, 1.06], [-0.2, 0.98], [-0.52, 0.66], [-0.44, 0.5], [-0.2, 0.7], [0.06, 0.66], [0.16, 0.4], [-0.02, 0.1], [-0.5, -0.06], [-0.9, -0.3]], { soft: true, ...o });
  for (const k of [0, 1, 2, 3]) p.pull(k % 2 ? SKY : SEA, [[1.3 - k * 0.2, -0.3], [1.08 - k * 0.17, 0.3], [0.72 - k * 0.11, 0.7 - k * 0.05], [0.28 - k * 0.03, 0.9 - k * 0.055], [-0.1, 0.9 - k * 0.07]], [0.13, 0.1, 0.075, 0.05, 0.01]);
  // The claws of foam: one white mass, hooked all along its edge.
  const lip = curve([[0.62, 1.03], [0.2, 1.1], [-0.24, 1.02], [-0.54, 0.76], [-0.56, 0.5]]), n = lip.length - 1, claws: Pt[][] = [stroke(lip, [0.02, 0.12, 0.17, 0.17, 0.1], true)];
  for (let i = 3; i <= n; i += 3) { const [u, v] = lip[i]!, [a, b] = lip[i - 1]!, way = Math.atan2(v - b, u - a), big = 0.5 + (0.5 * i) / n; claws.push(disc(u + cos(way - PI / 2) * 0.05, v + sin(way - PI / 2) * 0.05, 0.05 + 0.03 * big));
    for (const side of i > 8 ? [1, -1] : [-1]) { const t = way + side * 1.15, q = polar(u, v, (0.22 + 0.1 * ((i * 5) % 3)) * big, t), e = polar(q[0], q[1], 0.14 * big, t - side * 1.5); claws.push(stroke([[u, v], q, e], [0.12 * big, 0.07 * big, 0.012])); } }
  p.mass(FOAM, '#16234f', 0.013, claws); p.pull('#c5dde0', lip.slice(4).map(([a, b]) => [a + 0.02, b - 0.03] as Pt), [0.006, 0.035, 0.03, 0.006]);
  for (const [u, v, r] of [[-0.72, 0.5, 0.028], [-0.8, 0.72, 0.02], [-0.66, 0.92, 0.026], [-0.9, 0.58, 0.015], [-0.76, 0.34, 0.022], [-0.5, 1.12, 0.02], [-0.98, 0.78, 0.018], [-0.64, 0.24, 0.016], [-1.05, 0.5, 0.02]] as const) p.dot(FOAM, u, v, r, { ink: '#16234f', w: 0.006, shake: 0 }); }); }
/** Rolling water from x0 to x1 with a foam edge. */
function swell(p: Pen, x0: number, x1: number, y: number, h: number, n: number, col: string, low: number): void { const q: Pt[] = curve(span(x0, x1, n * 2 + 1).map((x, i) => [x, y + (i % 2 ? h : 0)] as Pt)); p.fill(col, [...q, [x1, low], [x0, low]], { ink: '#16234f', w: 0.008 }); p.pull(FOAM, q, 0.03); for (const k of [1, 2]) p.pull(SKY, q.map(([a, b]) => [a + 0.04 * k, b - 0.055 * k] as Pt), 0.011); }
const wave: Design = {
  side: (p, f) => { const t = f.belt; swell(p, f.nose - 0.1, f.end + 0.1, 0.42, 0.1, 5, SEA, 0); breaker(p, f.zr + 0.02, 0.24, (t - 0.16) * 0.98); breaker(p, f.zf + 0.62, 0.2, 0.42); swell(p, f.nose - 0.1, f.end + 0.1, 0.27, 0.07, 7, INDIGO, 0); for (let i = 0; i < 16; i++) p.dot(FOAM, p.some(f.zf + 0.2, f.zr - 0.5), p.some(0.5, t - 0.04), p.some(0.008, 0.02), { ink: '#16234f', w: 0.005 }); },
  top: (p, f) => { const e = -f.end; swell(p, -1, 1, e + 0.34, 0.1, 3, SEA, e - 0.2); breaker(p, 0.1, -f.roof1 + 0.06, 0.66); for (let i = 0; i < 40; i++) p.dot(f.dark || !i ? FOAM : i % 2 ? FOAM : SEA, p.some(-0.8, 0.8), p.some(e + 0.5, -f.nose - 0.2), p.some(0.01, 0.028), { ink: '#16234f', w: 0.005 }); if (!f.van) { p.at(0, -(f.nose + f.screen) / 2 - 0.02, 1, PI, () => { swell(p, -1, 1, -0.3, 0.1, 3, SEA, -1); breaker(p, 0.22, -0.42, 0.72); swell(p, -1, 1, -0.5, 0.08, 4, INDIGO, -1); }); } },
  tail: (p, f) => { const y = f.lampLow; swell(p, -1, 1, y - 0.1, 0.09, 3, SEA, 0); p.inside([[-1, 0.1], [1, 0.1], [1, f.belt + 0.06], [-1, f.belt + 0.06]], () => { if (middle(f).between) breaker(p, 0.46, 0.2, f.belt - 0.18); else { breaker(p, 0.6, 0.24, y - 0.2); breaker(p, -0.5, 0.26, y - 0.26); } }); swell(p, -1, 1, 0.34, 0.08, 4, INDIGO, 0); for (let i = 0; i < 12; i++) p.dot(FOAM, p.some(-0.8, 0.1), p.some(y - 0.02, f.belt), p.some(0.01, 0.022), { ink: '#16234f', w: 0.005 }); },
  nose: (p) => { swell(p, -1, 1, 0.4, 0.08, 4, INDIGO, 0); },
};

/* ── Drift team ── */
const sticker = (p: Pen, t: string, x: number, y: number, w: number, h: number, back: string, ink: string, turn = 0): void => { p.at(x, y, 1, turn, () => { p.fill(back, [[-w / 2 - h * 0.2, -h / 2], [w / 2 - h * 0.1, -h / 2], [w / 2 + h * 0.2, h / 2], [-w / 2 + h * 0.1, h / 2]], { ink: WHITE, w: 0.012 }); p.text(t, 0, 0, h * 0.72, ink, { max: w * 0.9, lean: 0.15 }); }); };
const drift: Design = (() => {
  const MINT = '#27d3c2', INKY = '#1c1530', LEMON = '#ffe14a';
  const check = (p: Pen, x0: number, y0: number, nx: number, ny: number, s: number, lean = 0): void => { for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) if ((i + j) % 2 === 0) { const a = x0 + i * s + j * s * lean, b = y0 + j * s; p.fill(INKY, [[a, b], [a + s, b], [a + s + s * lean, b + s], [a + s * lean, b + s]], { shake: 0.003 }); } };
  return {
    side: (p, f) => { const t = f.belt, a = f.zf + f.r; p.fill(INKY, [[f.nose - 0.1, 0], [f.end + 0.1, 0], [f.end + 0.1, 0.5], [f.zr - 0.3, 0.44], [f.zf, 0.26], [f.nose - 0.1, 0.26]]); p.fill(MINT, [[f.zf - 0.1, 0.24], [f.zr - 0.2, 0.42], [f.end + 0.1, 0.48], [f.end + 0.1, 0.66], [f.zr - 0.1, 0.56], [f.zf - 0.1, 0.28]]); p.fill(WHITE, [[f.zr - 0.55, 0.38], [f.zr - 0.1, t + 0.15], [f.zr + 0.12, t + 0.15], [f.zr - 0.36, 0.38]]); p.fill(LEMON, [[f.zr - 0.28, 0.4], [f.zr + 0.18, t + 0.15], [f.zr + 0.3, t + 0.15], [f.zr - 0.16, 0.42]]); check(p, f.zr + 0.36, t - 0.22, 8, 3, 0.075, 0.5);
      p.text('ヨコスベリ', (a + f.zr - f.r) / 2 - 0.06, t - 0.2, 0.23, WHITE, { edge: INKY, w: 0.02, max: 1.3, turn: 0.03, lean: 0.15 }); sticker(p, 'だるまタイヤ', a + 0.36, 0.33, 0.52, 0.1, LEMON, INKY); sticker(p, 'BUS ENGINE', a + 1.0, 0.33, 0.5, 0.1, MINT, INKY); sticker(p, '夜船珈琲', f.nose + 0.34, 0.6, 0.4, 0.1, WHITE, RED); },
    top: (p, f) => { const e = -f.end, r = -(f.roof0 + f.roof1) / 2; p.fill(INKY, [[-1, e - 0.1], [1, e - 0.1], [1, e + 0.24], [-1, e + 0.12]]); p.fill(MINT, [[-1, e + 0.14], [1, e + 0.26], [1, e + 0.38], [-1, e + 0.2]]); p.fill(LEMON, [[0.1, r - 0.9], [0.3, r - 0.9], [0.9, r + 0.9], [0.7, r + 0.9]]); p.fill(MINT, [[-0.2, r - 0.9], [0.06, r - 0.9], [0.66, r + 0.9], [0.4, r + 0.9]]); if (!f.van) { const n = -f.nose; p.fill(INKY, [[-1, n + 0.1], [1, n + 0.1], [1, n - 0.5], [0.2, n - 0.3], [-1, n - 0.75]]); p.fill(MINT, [[-1, n - 0.78], [0.2, n - 0.33], [1, n - 0.53], [1, n - 0.66], [0.2, n - 0.45], [-1, n - 0.95]]); p.text('横', 0.36, -f.screen + 0.34, 0.42, WHITE, { turn: PI + 0.12, edge: INKY, w: 0.025 }); } },
    tail: (p, f) => { const y = f.lampLow; p.box(INKY, -1, 0, 1, y - 0.06); p.fill(MINT, [[-1, y - 0.1], [1, y - 0.02], [1, y + 0.04], [-1, y - 0.05]]); p.fill(LEMON, [[0.62, 0.2], [0.74, 0.2], [0.98, f.belt + 0.2], [0.86, f.belt + 0.2]]); p.fill(WHITE, [[0.5, 0.2], [0.59, 0.2], [0.83, f.belt + 0.2], [0.74, f.belt + 0.2]]); check(p, -0.9, f.lampTop + 0.02, 7, 2, 0.06); sticker(p, 'ヨコスベリ', -0.5, y - 0.16, 0.56, 0.14, '#ee4f80', WHITE, 0.05); sticker(p, 'だるまタイヤ', 0.42, y - 0.12, 0.34, 0.08, LEMON, INKY); p.text('夜露', 0.2, f.lampTop + 0.08, 0.11, WHITE); },
    nose: (p, f) => { p.box(INKY, -1, 0, 1, 0.4); p.fill(MINT, [[-1, 0.4], [1, 0.4], [1, 0.5], [-1, 0.44]]); sticker(p, 'ヨコスベリ', 0, 0.62, 0.5, 0.1, LEMON, INKY); void f; },
  };
})();

/* ── Dragon ── */
const DRAGON = { back: '#1f8f7c', belly: '#f0d79a', line: '#2a1606', gold: '#e3ab42', mane: '#d6401f' };
/** A length of dragon through some points: scales on its back, a pale belly below, a red crest. */
function coil(p: Pen, pts: readonly Pt[], w: number, ends: readonly number[] = [1, 1]): void {
  const q = curve(pts, false, 14), n = q.length, at = (i: number): [number, number, number, number, number] => { const a = q[max(0, i - 1)]!, b = q[min(n - 1, i + 1)]!, l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, t = (i / (n - 1)) * (ends.length - 1), j = min(ends.length - 2, Math.floor(t)); return [q[i]![0], q[i]![1], -(b[1] - a[1]) / l, (b[0] - a[0]) / l, w * (ends[j]! + (ends[j + 1]! - ends[j]!) * (t - j))]; };
  for (let i = 2; i < n - 2; i += 4) { const [x, y, u, v, r] = at(i), [x2, y2] = at(min(n - 1, i + 5)); p.fill(DRAGON.mane, [[x + u * r * 0.4, y + v * r * 0.4], [x2 + u * r * 0.82, y2 + v * r * 0.82], [x2 + u * r * 0.35, y2 + v * r * 0.35]], { ink: DRAGON.line, w: 0.005 }); }
  p.pull(DRAGON.gold, q, ends.map((e) => e * w), { ink: DRAGON.line, w: 0.01 });
  const off = (k: number): Pt[] => q.map((_, i) => { const [x, y, u, v, r] = at(i); return [x + u * r * k, y + v * r * k]; }); p.pull(DRAGON.belly, off(-0.3), ends.map((e) => e * w * 0.34)); p.pull(DRAGON.back, off(0.15), ends.map((e) => e * w * 0.52));
  for (let i = 1; i < n - 1; i += 2) { const [x, y, u, v, r] = at(i), g = 1; for (const k of i % 4 === 1 ? [0.02, 0.28] : [0.15]) p.ring(DRAGON.gold, x + u * r * k, y + v * r * k, r * 0.1 * g, r * 0.045, Math.atan2(v, u) / TAU + 0.02, Math.atan2(v, u) / TAU + 0.5); if (i % 4 === 1) p.pull('#b98a45', [[x - u * r * 0.16, y - v * r * 0.16], [x - u * r * 0.46, y - v * r * 0.46]], r * 0.03, { shake: 0 }); }
}
/** Its head, looking towards -x. About one unit long. */
function dragonHead(p: Pen, x: number, y: number, s: number, turn = 0): void { p.at(x, y, s, turn, () => { const o = { ink: DRAGON.line, w: 0.018, shake: 0.006 };
  for (const [a, b, c, d] of [[0.5, 0.35, 0.95, 0.5], [0.52, 0.2, 1.05, 0.22], [0.5, 0.02, 1.02, -0.06], [0.42, -0.14, 0.86, -0.32]] as const) p.pull(DRAGON.mane, [[0.1, 0.06], [a, b], [c, d]], [0.26, 0.17, 0.01], o);
  for (const k of [0, 1]) p.pull(DRAGON.belly, [[0.16, 0.22], [0.42 + k * 0.04, 0.52 - k * 0.08], [0.86, 0.66 - k * 0.14]], [0.09, 0.07, 0.01], o);
  p.fill(DRAGON.back, [[0.36, 0.1], [0.2, 0.32], [-0.06, 0.3], [-0.2, 0.18], [-0.5, 0.2], [-0.64, 0.08], [-0.6, -0.04], [-0.3, -0.06], [-0.02, -0.1], [0.06, -0.24], [0.3, -0.2]], { soft: true, ...o }); p.fill('#8c1d22', [[-0.56, -0.03], [-0.02, -0.08], [0.06, -0.2], [-0.42, -0.24]], o);
  p.fill(DRAGON.gold, [[-0.5, -0.24], [-0.1, -0.24], [0.12, -0.14], [0.26, -0.26], [0.08, -0.4], [-0.36, -0.36]], { soft: true, ...o }); for (const u of [-0.5, -0.38, -0.26, -0.14]) p.fill(WHITE, [[u, -0.02], [u + 0.08, -0.03], [u + 0.05, -0.13]], { ink: DRAGON.line, w: 0.006 }); for (const u of [-0.4, -0.26]) p.fill(WHITE, [[u, -0.25], [u + 0.08, -0.25], [u + 0.03, -0.14]], { ink: DRAGON.line, w: 0.006 });
  p.fill(DRAGON.gold, [[-0.2, 0.16], [0.12, 0.34], [0.22, 0.24], [0, 0.18]], { soft: true, ...o }); p.oval(YELLOW, -0.02, 0.13, 0.08, 0.058, 0.2, { ink: DRAGON.line, w: 0.014 }); p.dot(INK, -0.04, 0.125, 0.03); p.dot(DRAGON.line, -0.54, 0.1, 0.025); p.pull(DRAGON.gold, [[-0.56, 0.12], [-0.86, 0.3], [-0.74, 0.56], [-0.5, 0.56]], [0.045, 0.035, 0.03, 0.01], { ink: DRAGON.line, w: 0.007 }); p.pull(WHITE, [[-0.3, -0.36], [-0.42, -0.56], [-0.26, -0.66]], [0.1, 0.05, 0.01], { ink: DRAGON.line, w: 0.006 }); }); }
const claw = (p: Pen, x: number, y: number, s: number, turn: number): void => { p.at(x, y, s, turn, () => { p.pull(DRAGON.gold, [[0.5, 0.3], [0.1, 0.1], [0, 0]], [0.34, 0.24, 0.2], { ink: DRAGON.line, w: 0.03 }); for (const a of [2.4, 3.1, 3.8, 5]) { const [u, v] = polar(0, 0, 0.44, a), [c, d] = polar(u, v, 0.18, a + 0.7); p.pull(a === 5 ? DRAGON.gold : DRAGON.belly, [[0, 0], [u, v], [c, d]], [0.16, 0.13, 0.01], { ink: DRAGON.line, w: 0.02 }); } }); };
const puff = (p: Pen, x: number, y: number, s: number, f: Fit): void => { const col = f.dark ? '#33607a' : '#cfe0dc'; for (const [a, b, r] of [[0, 0, 0.16], [0.24, 0.05, 0.13], [-0.22, -0.02, 0.11]] as const) p.ring(col, x + a * s, y + b * s, r * s, 0.03 * s, -0.05, 0.75); p.pull(col, [[x - 0.5 * s, y - 0.14 * s], [x + 0.6 * s, y - 0.14 * s]], [0.01, 0.05 * s, 0.01]); };
const dragon: Design = {
  side: (p, f) => { const t = f.belt; for (const [x, y, s] of [[f.zf + 0.9, 0.3, 0.5], [f.zr - 0.1, 0.32, 0.5], [0.1, t - 0.06, 0.4], [f.nose + 0.3, 0.38, 0.4]] as const) puff(p, x, y, s, f);
    coil(p, [[f.zf - 0.06, t - 0.16], [f.zf + 0.4, t - 0.16], [f.zf + 0.8, 0.42], [f.zf + 1.3, 0.4], [f.zr - 0.6, t - 0.16], [f.zr - 0.1, t - 0.1], [f.zr + 0.4, t - 0.34], [f.end + 0.15, 0.55]], 0.25, [0.66, 1, 1, 0.95, 0.9]); claw(p, f.zf + 0.72, 0.34, 0.24, 0.2); claw(p, f.zr - 0.5, t - 0.34, 0.22, 0.4); dragonHead(p, f.zf - 0.22, t - 0.17, 0.52, 0.06); },
  top: (p, f) => { const e = -f.end, r0 = -f.roof1, r1 = -f.roof0; coil(p, [[-1, e + 0.62], [-0.4, e + 0.34], [0.2, e + 0.2], [1.05, e + 0.36]], 0.24); coil(p, [[1.0, r0 - 0.1], [0.4, r0 + 0.1], [-0.1, (r0 + r1) / 2], [-0.5, r1 - 0.1], [-1, r1 + 0.1]], 0.28); if (!f.van) { const n = -(f.nose + f.screen) / 2; p.at(0, n, 1, PI, () => { puff(p, -0.5, -0.24, 0.6, f); coil(p, [[1.0, -0.44], [0.5, -0.34], [0.5, 0.1], [0.2, 0.2]], 0.28); dragonHead(p, -0.06, 0.0, 0.92, 0); }); } },
  tail: (p, f) => { const q = middle(f), y = f.lampLow; puff(p, -0.66, 0.38, 0.5, f); puff(p, -0.5, f.belt - 0.03, 0.34, f); // Its head between the lamps, the rest of it wound round them.
    coil(p, [[1.05, 0.4], [0.66, 0.38], [0.36, 0.42], [0.2, q.y - 0.08], [0.1, q.y]], 0.24, [0.8, 0.9, 1, 0.9, 0.8]); coil(p, [[1.05, f.belt - 0.08], [0.72, f.belt + 0.02], [0.4, f.belt + 0.1]], 0.2); coil(p, [[-1.05, y - 0.08], [-0.8, y - 0.16], [-0.5, 0.4], [-0.3, 0.2]], 0.2, [0.7, 0.9, 1, 1]); claw(p, 0.5, 0.34, 0.2, 0.2); dragonHead(p, -0.02, q.y + 0.02, min(0.56, q.w * 1.05)); },
  nose: (p, f) => { puff(p, -0.5, 0.42, 0.5, f); puff(p, 0.5, 0.42, 0.5, f); },
};

/* ── Rally team ── */
const PEAKS: Pt[] = [[-1, 0], [-0.72, 0.42], [-0.6, 0.34], [-0.3, 0.86], [-0.12, 0.62], [0.06, 0.74], [0.3, 0.4], [0.52, 0.58], [1, 0]];
/** A range with snow on it. */
function peaks(p: Pen, x: number, y: number, w: number, h: number, col: string, snow: string): void { const q = PEAKS.map(([a, b]) => [x + (a * w) / 2, y + b * h] as Pt); p.fill(col, q); for (const [i, d] of [[3, 0.26], [5, 0.15], [7, 0.17], [1, 0.14]] as const) { const [a, b] = q[i]!, l = q[i - 1]!, r = q[i + 1]!, k = d * h, go = (e: Pt): Pt => { const t = min(0.92, k / max(0.01, b - e[1])); return [a + (e[0] - a) * t, b + (e[1] - b) * t]; }, L = go(l), R = go(r); p.fill(snow, [[a, b], R, [a + (R[0] - a) * 0.5, R[1] + k * 0.25], [a, b - k * 1.15], [a + (L[0] - a) * 0.5, L[1] + k * 0.2], L], { shake: 0.003 }); } }
const flake = (p: Pen, x: number, y: number, r: number, col: string): void => { for (let i = 0; i < 3; i++) { const a = (i * PI) / 3 + 0.2; p.pull(col, [polar(x, y, r, a), polar(x, y, r, a + PI)], r * 0.22, { shake: 0 }); } };
const rally: Design = (() => {
  const LIME = '#d8f03c', HOT = '#ff5a36';
  return {
    side: (p, f) => { const t = f.belt, a = f.zf + f.r, way = curve([[f.nose - 0.1, 0.36], [f.zf + 0.5, 0.3], [0.1, 0.33], [f.zr - 0.1, 0.5], [f.end + 0.2, t - 0.22]]); for (let i = 0; i < 16; i++) flake(p, p.some(f.nose + 0.1, f.end), p.some(0.5, t - 0.02), p.some(0.018, 0.045), WHITE);
      peaks(p, f.zr - 0.1, 0.3, 2.5, t - 0.26, '#8c1f2c', WHITE); p.fill(HOT, [...way, [f.end + 0.2, 0], [f.nose - 0.1, 0]]); p.pull(LIME, way.filter((_, k) => k % 6 === 0 || k === way.length - 1).map(([x, y]) => [x, y + 0.04] as Pt), [0.03, 0.05, 0.08, 0.1, 0.12]);
      p.box(WHITE, a + 0.12, t - 0.42, a + 0.62, t - 0.03, { ink: INK, w: 0.012 }); p.text('5', a + 0.37, t - 0.2, 0.3, INK); p.box(HOT, a + 0.13, t - 0.415, a + 0.61, t - 0.36); p.text('霧見峠', a + 0.36, 0.19 + 0.06, 0.1, WHITE, { max: 0.5 }); },
    top: (p, f) => { const e = -f.end, r = -(f.roof0 + f.roof1) / 2; p.fill(HOT, [[-1, e - 0.1], [1, e - 0.1], [1, e + 0.3], [-1, e + 0.3]]); p.box(LIME, -1, e + 0.3, 1, e + 0.38); p.box(WHITE, -0.3, r - 0.3, 0.3, r + 0.3, { ink: INK, w: 0.015 }); p.text('5', 0, r, 0.5, INK); for (let i = 0; i < 26; i++) flake(p, p.some(-0.8, 0.8), p.some(e + 0.4, -f.nose), p.some(0.02, 0.06), WHITE); if (!f.van) { const n = -f.nose; p.at(0, n, 1, PI, () => { peaks(p, 0, 0.16, 1.9, 0.72, HOT, WHITE); p.box(HOT, -1, -0.1, 1, 0.2); p.box(LIME, -1, 0.14, 1, 0.2); }); } },
    tail: (p, f) => { const y = f.lampLow, base = y - 0.1; for (let i = 0; i < 16; i++) flake(p, p.some(-0.85, 0.85), p.some(y, f.belt + 0.02), p.some(0.016, 0.04), WHITE); peaks(p, 0, base, 1.5, f.belt - base + 0.04, '#8c1f2c', WHITE); p.box(HOT, -1, 0, 1, base + 0.02); p.pull(LIME, [[-1, base + 0.02], [0, base + 0.05], [1, base + 0.02]], 0.05); p.text('霧見峠', -0.56, base - 0.1, 0.12, WHITE); p.text('5', 0.56, base - 0.1, 0.18, WHITE); },
    nose: (p) => { p.box(HOT, -1, 0, 1, 0.42); p.box(LIME, -1, 0.42, 1, 0.46); },
  };
})();

/* ── Demon mask ── */
const ONI = { red: '#c52a1e', deep: '#7c1219', line: '#1a0a12', gold: '#eab040', hair: '#e9e2d2' };
const fang = (p: Pen, x: number, y: number, w: number, h: number): void => { p.fill(WHITE, [[x - w / 2, y], [x + w / 2, y], [x + w * 0.1, y + h]], { ink: ONI.line, w: 0.01 }); };
function oniMask(p: Pen, x: number, y: number, s: number, turn: number): void { p.at(x, y, s, turn, () => { const o = { ink: ONI.line, w: 0.022, shake: 0.008 };
  for (const q of [-1, 1]) for (const [a, b] of [[0.95, 0.5], [1.05, 0.2], [1.0, -0.12], [0.86, -0.4]] as const) p.pull(ONI.hair, [[q * 0.3, 0.1], [q * 0.68, b * 0.8 + 0.1], [q * a, b]], [0.3, 0.2, 0.01], o);
  for (const q of [-1, 1]) { p.pull(ONI.gold, [[q * 0.28, 0.38], [q * 0.46, 0.62], [q * 0.42, 0.96]], [0.24, 0.16, 0.01], o); for (const k of [0, 1]) p.pull(BRONZE, [[q * (0.28 + k * 0.05), 0.56 + k * 0.1], [q * (0.48 + k * 0.01), 0.54 + k * 0.1]], 0.02); }
  const head: Pt[] = [[0, 0.5], [0.36, 0.46], [0.56, 0.18], [0.5, -0.2], [0.36, -0.5], [0, -0.6], [-0.36, -0.5], [-0.5, -0.2], [-0.56, 0.18], [-0.36, 0.46]]; p.fill(ONI.red, head, { soft: true, ...o }); p.pull(ONI.deep, [[-0.16, 0.36], [0, 0.28], [0.16, 0.36]], 0.03); p.pull(ONI.deep, [[-0.13, 0.43], [0, 0.37], [0.13, 0.43]], 0.025);
  for (const q of [-1, 1]) { p.pull(ONI.line, [[q * 0.08, 0.1], [q * 0.24, 0.26], [q * 0.5, 0.3]], [0.07, 0.15, 0.02]); p.oval(ONI.gold, q * 0.25, 0.07, 0.13, 0.085, q * 0.25, o); p.dot(ONI.line, q * 0.23, 0.06, 0.042); p.pull(ONI.deep, [[q * 0.2, -0.1], [q * 0.36, -0.12], [q * 0.44, -0.3]], [0.01, 0.04, 0.01]); }
  p.fill(ONI.deep, [[-0.14, -0.1], [0, 0.0], [0.14, -0.1], [0, -0.17]], { soft: true, ...o }); p.fill(ONI.line, [[-0.34, -0.22], [0, -0.26], [0.34, -0.22], [0.26, -0.46], [0, -0.5], [-0.26, -0.46]], { soft: true }); for (const u of [-0.1, 0, 0.1]) p.box(WHITE, u - 0.045, -0.34, u + 0.045, -0.26, { shake: 0.003 }); for (const q of [-1, 1]) { fang(p, q * 0.24, -0.43, 0.11, 0.24); fang(p, q * 0.17, -0.25, 0.08, -0.13); } }); }
const oni: Design = {
  side: (p, f) => { const t = f.belt, a = f.nose + 0.1; // Its hair streams all the way back.
    for (let i = 0; i < 9; i++) { const y = 0.3 + i * ((t - 0.3) / 8.5), l = [0.72, 0.9, 0.78, 1, 0.84, 0.97, 0.76, 0.92, 0.7][i]! * (f.end - a), red = i % 3 === 1; p.pull(red ? ONI.red : i % 3 === 2 ? '#a99db0' : ONI.hair, [[a - 0.3, y * 0.9 + 0.04], [a + l * 0.3, y + 0.05 * sin(i * 2)], [a + l * 0.65, y - 0.05 * cos(i * 1.7)], [a + l, y + 0.03]], [0.12, 0.1, 0.055, 0.004]); }
    p.text('鬼', f.zr - f.r - 0.34, t - 0.24, 0.36, ONI.gold, { font: BRUSH, edge: ONI.line, w: 0.02 }); },
  top: (p, f) => { const e = -f.end; if (!f.van) oniMask(p, 0, -(f.nose + f.screen) / 2 - 0.04, (f.screen - f.nose) * 0.74, PI); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) p.pull(i % 2 ? ONI.red : ONI.hair, [[s * (0.1 + i * 0.14), -f.roof0 + 0.1], [s * (0.14 + i * 0.13), -f.roof1 + 0.1], [s * (0.2 + i * 0.17), -f.roof1 - 0.3]], [0.09, 0.07, 0.004]); p.fill(ONI.red, [[-1, e - 0.1], [1, e - 0.1], [1, e + 0.3], [0.55, e + 0.16], [0, e + 0.34], [-0.55, e + 0.16], [-1, e + 0.3]], { ink: ONI.line, w: 0.014 }); },
  tail: (p, f) => { const q = middle(f), n = 7; // The mask again, its hair blown out past the lamps to both corners.
    for (const k of [-1, 1]) for (let i = 0; i < n; i++) { const y = 0.3 + (i * (f.belt - 0.22)) / (n - 1); p.pull(i % 3 === 1 ? ONI.red : i % 3 === 2 ? '#a99db0' : ONI.hair, [[0, q.y + (y - q.y) * 0.4], [k * 0.36, y + 0.03], [k * 0.7, y - 0.03], [k * (0.99 - (i % 2) * 0.12), y + 0.04]], [0.14, 0.12, 0.08, 0.006]); }
    oniMask(p, 0, q.y - 0.02, min(0.42, q.w * 0.78), 0); },
  nose: (p, f) => { for (const s of [-1, 1]) for (let i = 0; i < 4; i++) p.pull(i % 2 ? ONI.red : ONI.hair, [[s * 0.3, 0.3 + i * 0.1], [s * 0.7, 0.34 + i * 0.1], [s * 1, 0.4 + i * 0.09]], [0.01, 0.07, 0.07]); void f; },
};

/* ── Race number ── */
const number: Design = (() => {
  const inkOf = (f: Fit): string => (f.dark ? '#f0e6c8' : '#1d3b6e'), second = (f: Fit): string => (f.dark ? CORAL : CORAL), N = '14';
  const pair = (p: Pen, f: Fit, y0: number, y1: number): void => { p.box(inkOf(f), 0.05, y0, 0.25, y1); p.box(inkOf(f), -0.25, y0, -0.05, y1); p.box(second(f), 0.275, y0, 0.3, y1); p.box(second(f), -0.3, y0, -0.275, y1); };
  return {
    side: (p, f) => { const t = f.belt, x = (f.zf + f.zr) / 2 + 0.06, r = min(0.27, (t - 0.24) / 2); p.box(inkOf(f), f.nose - 0.1, 0.27, f.end + 0.1, 0.34); p.box(second(f), f.nose - 0.1, 0.36, f.end + 0.1, 0.38); roundel(p, x, t - r - 0.05, r, N); p.text('SHIOKAZE RC', f.zr + 0.2, t - 0.07, 0.07, inkOf(f), { max: 0.6 }); },
    top: (p, f) => { pair(p, f, -f.end - 0.1, -f.nose + 0.1); if (!f.van) roundel(p, 0, -(f.nose + f.screen) / 2, 0.36, N, WHITE, INK, PI); },
    tail: (p, f) => { pair(p, f, 0.1, f.belt + 0.2); roundel(p, 0.56, f.lampLow - 0.12, 0.125, N); p.box(inkOf(f), -1, 0.27, 1, 0.33); p.text('潮風', -0.56, f.lampLow - 0.11, 0.13, inkOf(f)); },
    nose: (p, f) => { pair(p, f, 0.1, f.belt); },
  };
})();

/* ── Ramune ── */
const ramune: Design = (() => {
  const AQUA = '#3fb6cf', DEEP = '#1f6fb0', HOT = '#e8433f';
  const bubble = (p: Pen, x: number, y: number, r: number): void => { p.dot('#d9f5f4', x, y, r, { ink: DEEP, w: r * 0.09 }); p.ring(WHITE, x, y, r * 0.66, r * 0.2, 0.28, 0.45); p.dot(WHITE, x + r * 0.34, y - r * 0.34, r * 0.13, { shake: 0 }); };
  const fizz = (p: Pen, n: number, at: () => Pt, r: number): void => { for (let i = 0; i < n; i++) { const [x, y] = at(); bubble(p, x, y, p.some(r * 0.25, r)); } };
  /** The bottle, its marble in its neck. One unit tall. */
  const bottle = (p: Pen, x: number, y: number, s: number, a: number): void => { p.at(x, y, s, a, () => { const o = { ink: DEEP, w: 0.02, shake: 0.006 }; p.fill('#9fe3e2', [[-0.2, -0.5], [0.2, -0.5], [0.22, 0.02], [0.12, 0.12], [0.14, 0.3], [0.09, 0.4], [0.1, 0.5], [-0.1, 0.5], [-0.09, 0.4], [-0.14, 0.3], [-0.12, 0.12], [-0.22, 0.02]], o); p.box(HOT, -0.21, -0.36, 0.21, -0.08); p.box(HOT, -0.11, 0.42, 0.11, 0.52); p.text('ラムネ', 0, -0.22, 0.13, WHITE, { max: 0.38 }); p.dot(WHITE, 0, 0.22, 0.085, o); p.pull(WHITE, [[-0.14, -0.04], [-0.14, 0.02], [-0.07, 0.1]], 0.03); }); };
  return {
    side: (p, f) => { const t = f.belt; swellPlain(p, f.nose - 0.1, f.end + 0.1, 0.44, 0.09, 4, WHITE); swellPlain(p, f.nose - 0.1, f.end + 0.1, 0.39, 0.09, 4, AQUA); fizz(p, 26, () => [f.end - (f.end - f.nose) * p.some(0, 1) ** 1.5, p.some(0.3, t)], 0.085); bottle(p, f.zf + f.r + 0.3, t - 0.33, 0.6, 1.1); p.text('ラムネ', f.zr - f.r - 0.38, t - 0.19, 0.3, HOT, { edge: WHITE, w: 0.028, max: 0.95, lean: 0.12 }); },
    top: (p, f) => { const e = -f.end; fizz(p, 46, () => [p.some(-f.w, f.w), e + (f.end - f.nose) * p.some(0, 1) ** 1.3], 0.13); if (!f.van) { bottle(p, 0, -(f.nose + f.screen) / 2, (f.screen - f.nose) * 0.86, PI - 0.5); } bubble(p, 0, -(f.roof0 + f.roof1) / 2, 0.3); },
    tail: (p, f) => { const y = f.lampLow, q = middle(f); p.box(AQUA, -1, 0, 1, y - 0.02); swellPlain(p, -1, 1, y - 0.06, 0.07, 3, WHITE); swellPlain(p, -1, 1, y - 0.11, 0.07, 3, AQUA); fizz(p, 26, () => [p.some(-0.85, 0.85), p.some(0.26, f.belt + 0.04)], 0.08);
      if (q.between) { p.text('ラムネ', 0, q.y, min(0.24, q.w * 0.4), HOT, { edge: WHITE, w: 0.026, max: q.w + 0.1 }); p.text('ひえてます', 0.52, y - 0.13, 0.11, WHITE, { edge: DEEP, w: 0.016, max: 0.46 }); } else { p.text('ラムネ', -0.53, y - 0.1, 0.2, HOT, { edge: WHITE, w: 0.022, max: 0.5 }); bottle(p, 0.5, y - 0.1, 0.52, 1.25); } },
    nose: (p) => { swellPlain(p, -1, 1, 0.42, 0.08, 3, WHITE); swellPlain(p, -1, 1, 0.37, 0.08, 3, AQUA); },
  };
})();
function swellPlain(p: Pen, x0: number, x1: number, y: number, h: number, n: number, col: string): void { p.fill(col, [...curve(span(x0, x1, n * 2 + 1).map((x, i) => [x, y + (i % 2 ? h : 0)] as Pt)), [x1, -0.2], [x0, -0.2]]); }

/* ── Ladybird ── */
const ladybird: Design = (() => {
  const K = '#17131c';
  return {
    side: (p, f) => { const t = f.belt, a = f.screen + 0.05; p.fill(K, [[f.nose - 0.1, 0], [a - 0.5, 0], [a - 0.36, 0.4], [a + 0.1, t + 0.1], [a + 0.1, f.h], [f.nose - 0.1, f.h]], { soft: false }); p.pull(CREAM, [[a - 0.34, 0.2], [a - 0.27, 0.44], [a + 0.14, t + 0.1]], 0.03); p.box(K, a - 0.5, 0, f.end + 0.1, 0.27); for (const [x, y, r] of [[f.zf + f.r + 0.52, t - 0.18, 0.15], [f.zr - f.r + 0.0, t - 0.32, 0.17], [(f.zf + f.zr) / 2 + 0.06, 0.38, 0.12], [f.zr + 0.44, t - 0.1, 0.15], [f.end - 0.05, 0.5, 0.13]] as const) p.dot(K, x, y, r); },
    top: (p, f) => { const e = -f.end, s0 = -f.screen; p.box(K, -1, s0 - 0.05, 1, -f.nose + 0.2); p.box(CREAM, -1, s0 - 0.07, 1, s0 - 0.035); for (const s of [-1, 1]) { p.oval(CREAM, s * 0.48, (-f.nose + s0) / 2 + 0.1, 0.19, 0.24, s * 0.5); const r0 = -f.roof1, r1 = -f.roof0; p.dot(K, s * 0.34, (r0 + r1) / 2 + 0.06, 0.17); p.dot(K, s * 0.5, r0 - 0.5, 0.16); p.dot(K, s * 0.36, e + 0.16, 0.16); p.dot(K, s * 0.78, e + 0.42, 0.14); } p.box(K, -0.022, e - 0.1, 0.022, s0); },
    tail: (p, f) => { const y = f.lampLow; p.pull(K, [[0, f.belt + 0.2], [0, y - 0.06], [-0.1, y - 0.16]], [0.04, 0.035, 0.01]); p.pull(K, [[0, y - 0.06], [0.1, y - 0.16]], [0.035, 0.01]); p.fill(K, [[-1, 0], [1, 0], [1, 0.3], [0.5, 0.27], [0.1, 0.33], [0, y - 0.1], [-0.1, 0.33], [-0.5, 0.27], [-1, 0.3]]); for (const s of [-1, 1]) { p.dot(K, s * 0.3, y - 0.1, 0.1); p.dot(K, s * 0.74, y - 0.12, 0.11); p.dot(K, s * 0.34, f.lampTop + 0.08, 0.1); p.dot(K, s * 0.76, f.belt + 0.03, 0.09); } },
    nose: (p, f) => { p.box(K, -1, 0, 1, f.belt + 0.2); for (const s of [-1, 1]) p.pull(CREAM, [[s * 0.1, 0.4], [s * 0.3, 0.34], [s * 0.5, 0.4]], [0.01, 0.03, 0.01]); },
  };
})();

/* ── Koi ── */
/** A koi from above, swimming towards -x. One unit long. */
function fish(p: Pen, x: number, y: number, s: number, turn: number, kind: number, line: string): void { p.at(x, y, s, turn, () => { const o = { ink: line, w: 0.011, shake: 0.006 }, white = '#fdf6e6', red = '#e0431f', black = '#231c2b';
  p.fill('#f6dcc4', [[0.44, 0], [0.62, 0.16], [0.84, 0.2], [0.7, 0.04], [0.82, -0.14], [0.6, -0.1]], { soft: true, ...o }); for (const q of [-1, 1]) { p.fill('#f6dcc4', [[-0.22, q * 0.13], [-0.1, q * 0.34], [0.1, q * 0.36], [0.02, q * 0.14]], { soft: true, ...o }); p.fill('#f6dcc4', [[0.2, q * 0.09], [0.3, q * 0.2], [0.42, q * 0.18], [0.34, q * 0.05]], { soft: true, ...o }); }
  const body: Pt[] = [[-0.5, 0], [-0.42, 0.11], [-0.2, 0.175], [0.08, 0.15], [0.34, 0.07], [0.5, 0], [0.34, -0.07], [0.08, -0.15], [-0.2, -0.175], [-0.42, -0.11]]; p.fill(kind === 2 ? red : white, body, { soft: true, ...o });
  p.inside(body, () => { const c = kind === 2 ? white : red; if (kind < 2) { p.fill(c, [[-0.46, 0.04], [-0.3, 0.14], [-0.2, 0.02], [-0.32, -0.1]], { soft: true }); p.fill(c, [[-0.1, 0.2], [0.14, 0.2], [0.1, -0.02], [-0.06, -0.06]], { soft: true }); p.fill(c, [[0.16, 0.06], [0.34, 0.1], [0.38, -0.08], [0.2, -0.12]], { soft: true }); } if (kind === 1) { p.fill(black, [[-0.16, -0.04], [-0.04, -0.06], [-0.06, -0.2], [-0.2, -0.16]], { soft: true }); p.dot(black, 0.14, 0.08, 0.04); p.dot(black, -0.26, 0.12, 0.035); } for (let i = 0; i < 7; i++) p.ring('#d9a48c', -0.1 + i * 0.07, 0.05 - (i % 2) * 0.1, 0.04, 0.007, -0.25, 0.25); }, true);
  p.pull(line, [[-0.1, 0], [0.16, 0]], [0.01, 0.03, 0.01]); for (const q of [-1, 1]) { p.dot(black, -0.385, q * 0.085, 0.02, { shake: 0 }); p.pull(line, [[-0.49, q * 0.03], [-0.56, q * 0.07]], [0.014, 0.004]); } }); }
const koi: Design = (() => {
  const C = (f: Fit): { deep: string; mid: string; ring: string; line: string } => (f.dark ? { deep: '#173a5e', mid: '#2d6a87', ring: '#7fc2c9', line: '#0c1222' } : { deep: '#2a7fa6', mid: '#6cbccb', ring: '#e8f6f0', line: '#1f2b4d' });
  const ripple = (p: Pen, x: number, y: number, r: number, col: string): void => { p.ring(col, x, y, r, 0.014, 0.03, 0.8); p.ring(col, x, y, r * 0.66, 0.012, 0.4, 1.2); p.ring(col, x, y, r * 0.34, 0.01, 0.1, 0.9); };
  const pond = (p: Pen, c: ReturnType<typeof C>, q: readonly Pt[]): void => { p.fill(c.mid, q.map(([x, y]) => [x, y + 0.035] as Pt), { soft: true }); p.fill(c.deep, q, { soft: true }); };
  const pad = (p: Pen, x: number, y: number, r: number, a: number): void => { p.at(x, y, r, a, () => { const q: Pt[] = [[0, 0]]; for (let i = 0; i <= 16; i++) q.push(polar(0, 0, 1, 0.3 + (i / 16) * (TAU - 0.6))); p.fill('#3f8a5a', q, { ink: '#1b4a3c', w: 0.05, shake: 0.02 }); for (let i = 1; i < 6; i++) p.pull('#1b4a3c', [[0, 0], polar(0, 0, 0.8, 0.3 + i)], [0.05, 0.02]); }); };
  return {
    side: (p, f) => { const c = C(f), t = f.belt; pond(p, c, [[f.zf + 0.1, 0.3], [0, 0.5], [f.zr - 0.5, t - 0.16], [f.zr, t + 0.06], [f.end + 0.4, t + 0.1], [f.end + 0.4, 0], [f.zf + 0.1, 0]]); ripple(p, f.zr - 0.05, t - 0.14, 0.15, c.ring); ripple(p, f.zf + 0.9, 0.36, 0.14, c.ring); ripple(p, f.end - 0.1, 0.5, 0.2, c.ring); const m = (f.zf + f.zr) / 2; fish(p, m + 0.26, t - 0.31, 0.86, -0.16, 0, c.line); fish(p, f.zf - 0.16, t - 0.14, 0.44, -0.3, 2, c.line); fish(p, f.zr + 0.46, t - 0.16, 0.42, 0.2, 1, c.line); },
    top: (p, f) => { const c = C(f), e = -f.end, r = -(f.roof0 + f.roof1) / 2; pond(p, c, [[-1.3, e - 0.3], [1.3, e - 0.3], [1.3, e + 0.7], [0.5, e + 0.4], [-0.3, e + 0.6], [-1.3, e + 0.5]]); ripple(p, 0.4, e + 0.18, 0.2, c.ring); ripple(p, -0.6, e + 0.3, 0.16, c.ring); pad(p, 0.68, e + 0.2, 0.13, 0.6); ripple(p, 0.1, r + 0.1, 0.4, c.ring); fish(p, 0.02, r, 0.9, -PI / 2 - 0.5, 1, c.line); fish(p, -0.1, e + 0.2, 0.62, 0.15, 0, c.line); if (!f.van) { const n = -(f.nose + f.screen) / 2; ripple(p, -0.2, n + 0.1, 0.42, c.mid); fish(p, 0.14, n, 1.02, PI / 2 + 0.55, 0, c.line); fish(p, -0.46, n + 0.1, 0.6, PI / 2 - 0.5, 2, c.line); } },
    tail: (p, f) => { const c = C(f), y = f.lampLow; p.box(c.deep, -1, 0, 1, f.belt + 0.2); ripple(p, 0.66, y - 0.12, 0.16, c.ring); ripple(p, -0.05, y - 0.05, 0.14, c.ring); ripple(p, -0.8, 0.34, 0.12, c.ring); fish(p, -0.5, y - 0.13, 0.62, 0.12, 0, c.line); fish(p, 0.52, y - 0.12, 0.5, PI + 0.2, 1, c.line); fish(p, 0.08, f.lampTop + 0.085, 0.36, 0.06, 2, c.line); pad(p, -0.86, f.belt, 0.1, 2); },
    nose: (p, f) => { const c = C(f); ripple(p, 0.3, 0.4, 0.16, c.mid); ripple(p, -0.5, 0.5, 0.12, c.mid); },
  };
})();

/* ── Taxi ── */
const taxi: Design = (() => {
  const G = '#16604c', K = INK;
  /** The company's mark: a crescent cupping a star. */
  const mark = (p: Pen, x: number, y: number, r: number, col: string, back: string): void => { p.dot(back, x, y, r); p.dot(col, x, y, r * 0.8); p.dot(back, x + r * 0.3, y + r * 0.14, r * 0.62); star(p, x + r * 0.3, y + r * 0.14, r * 0.34, 0.1, col); };
  return {
    side: (p, f) => { const t = f.belt; p.box(G, f.nose - 0.1, t - 0.34, f.end + 0.1, t - 0.1); p.box(WHITE, f.nose - 0.1, t - 0.36, f.end + 0.1, t - 0.335); p.box(WHITE, f.nose - 0.1, t - 0.105, f.end + 0.1, t - 0.08); const a = f.zf + f.r; mark(p, a + 0.3, t - 0.22, 0.14, G, WHITE); p.text('宵月交通', a + 0.94, t - 0.22, 0.17, WHITE, { max: 0.95 }); p.text('403', f.zr + 0.2, t - 0.22, 0.14, WHITE); p.text('TAXI', f.nose + 0.34, t - 0.22, 0.13, WHITE); for (let i = 0; i < 26; i++) { const x = f.zf + f.r + 0.1 + i * 0.06; if (x < f.zr - f.r - 0.1) p.box(K, x, 0.33 + (i % 2) * 0.05, x + 0.06, 0.38 + (i % 2) * 0.05, { shake: 0.002 }); } },
    top: (p, f) => { const r = -(f.roof0 + f.roof1) / 2; mark(p, 0, r, 0.34, G, WHITE); p.box(G, -1, -f.end - 0.1, 1, -f.end + 0.2); p.box(WHITE, -1, -f.end + 0.2, 1, -f.end + 0.225); if (!f.van) { p.box(G, -0.34, -f.screen, 0.34, -f.nose + 0.1); p.box(WHITE, -0.37, -f.screen, -0.34, -f.nose + 0.1); p.box(WHITE, 0.34, -f.screen, 0.37, -f.nose + 0.1); mark(p, 0, -(f.nose + f.screen) / 2, 0.25, G, WHITE); } },
    tail: (p, f) => { const y = f.lampLow; p.box(G, -1, y - 0.03, 1, f.belt + 0.2); p.box(WHITE, -1, y - 0.055, 1, y - 0.03); if (middle(f).between) { p.box(G, -f.lampIn, f.lampLow, f.lampIn, f.lampTop); p.text('宵月交通', 0, middle(f).y, 0.14, WHITE, { max: f.lampIn * 1.8 }); } p.text('TAXI', 0, f.lampTop + 0.07, 0.11, WHITE, { squash: 1.3 }); for (const q of [-1, 1]) mark(p, q * 0.42, f.lampTop + 0.07, 0.052, G, WHITE); const n = Math.round((f.w * 2) / 0.07); for (let i = 0; i < n; i++) p.box(K, -f.w + i * 0.07, y - 0.13 + (i % 2) * 0.035, -f.w + (i + 1) * 0.07, y - 0.095 + (i % 2) * 0.035, { shake: 0.002 }); p.text('TAXI', -0.55, 0.37, 0.12, K); p.text('403', 0.56, 0.37, 0.12, K); },
    nose: (p, f) => { p.box(G, -1, f.belt - 0.34, 1, f.belt - 0.1); p.text('TAXI', -0.5, 0.42, 0.09, K); },
  };
})();

/* ── Street racer ── */
const kaido: Design = (() => {
  const L = '#f4ecd6', O = '#f08a1e', Y = '#f9d14a', D = '#2b1046';
  return {
    side: (p, f) => { const t = f.belt, x = f.zr - 0.5; p.fill(L, [[f.nose - 0.1, 0], [f.end + 0.1, 0], [f.end + 0.1, 0.46], [x + 0.62, 0.46], [x + 0.9, t + 0.2], [x + 0.5, t + 0.2], [x + 0.1, 0.46], [f.zf + 0.2, 0.46], [f.zf - 0.08, t + 0.2], [f.nose - 0.1, t + 0.2]].map(([a, b]) => [a!, b!] as Pt)); // the chops: everything turns at the same slant
      p.fill(O, [[f.nose - 0.1, 0.39], [f.zf + 0.24, 0.39], [f.zf - 0.04 + 0.08, 0.46], [f.zf - 0.2, t + 0.2], [f.zf - 0.32, t + 0.2], [f.zf + 0.06, 0.46], [f.nose - 0.1, 0.46]]); bands(p, x - 0.62, 0.46, t + 0.2, 0.7, [[Y, 0.1], ['', 0.05], [O, 0.16], ['', 0.05], [D, 0.07]]); p.box(O, f.zf + 0.2, 0.3, f.end + 0.1, 0.38); p.box(D, f.nose - 0.1, 0.24, f.end + 0.1, 0.275); p.text('流', f.zf + f.r + 0.42, t - 0.2, 0.28, Y, { edge: D, w: 0.018 }); },
    top: (p, f) => { const e = -f.end, v = (y: number, h: number, col: string): void => { p.fill(col, [[-1.1, y - 0.5], [0, y], [1.1, y - 0.5], [1.1, y - 0.5 + h], [0, y + h], [-1.1, y - 0.5 + h]]); }; v(e + 0.42, 0.16, L); v(e + 0.64, 0.07, O); const r = -f.roof1; v(r + 0.5, 0.2, L); v(r + 0.76, 0.09, O); v(r + 0.9, 0.05, Y); if (!f.van) { const s = -f.screen, n = -f.nose; v(s + 0.5, 0.3, L); v(s + 0.86, 0.12, O); v(s + 1.02, 0.06, Y); p.box(L, -1, n - 0.12, 1, n + 0.1); } },
    tail: (p, f) => { const y = f.lampLow, t = f.belt + 0.2, v = (a: number, w: number, y0: number, y1: number, col: string): void => { for (const s of [-1, 1]) p.fill(col, [[s * (a + y0), y0], [s * (a + w + y0), y0], [s * (a + w + y1), y1], [s * (a + y1), y1]]); };
      p.box(L, -1, 0, 1, y - 0.02); v(-0.34, 0.12, 0, y - 0.02, O); v(-0.17, 0.05, 0, y - 0.02, Y); v(-0.07, 0.3, 0, y - 0.02, D); v(0.28, 0.1, 0, y - 0.02, O); p.box(D, -1, y - 0.05, 1, y - 0.02); v(-0.86, 0.14, f.lampLow, t, O); v(-0.66, 0.06, f.lampLow, t, Y); v(-0.54, 0.4, f.lampLow, t, L); v(-0.06, 0.1, f.lampLow, t, O); },
    nose: (p, f) => { p.box(L, -1, 0, 1, f.belt + 0.2); p.box(O, -1, 0.38, 1, 0.46); p.box(D, -1, 0.3, 1, 0.34); },
  };
})();

/* ── Gold crest ── */
const crest: Design = (() => {
  const G = '#d9a544', H = '#f6d98a', B = '#8a5f24';
  /** Our own: three crescents back to back in a ring, a crown point between each. */
  const mon = (p: Pen, x: number, y: number, r: number, col = G, back = '#14131c'): void => { p.at(x, y, r, 0, () => { p.ring(col, 0, 0, 0.93, 0.11); for (let i = 0; i < 3; i++) p.at(0, 0, 1, (i * TAU) / 3, () => { p.dot(col, 0, 0.42, 0.33, { shake: 0.01 }); p.dot(back, 0, 0.56, 0.28, { shake: 0.01 }); p.dot(col, 0, 0.58, 0.085, { shake: 0 }); p.fill(col, [[-0.1, -0.44], [0, -0.78], [0.1, -0.44], [0, -0.34]]); }); p.dot(col, 0, 0, 0.13, { shake: 0 }); }); };
  /** Fish-scale waves in fine gold line, thinning out along +-x. */
  const scales = (p: Pen, x0: number, x1: number, y0: number, y1: number, r: number, keep: (x: number) => number): void => { let j = 0; for (let y = y1; y > y0 - r; y -= r * 0.5, j++) for (let x = x0 + (j % 2) * r; x < x1; x += r * 2) { if (p.some(0, 1) > keep(x)) continue; for (const k of [0.94, 0.62, 0.3]) p.ring(k > 0.9 ? G : B, x, y - r * 0.5, r * k, 0.009, 0, 0.5); } };
  return {
    side: (p, f) => { const t = f.belt; scales(p, 0, f.end + 0.1, 0.24, t - 0.1, 0.11, (x) => max(0, min(1, (x - 0.2) / (f.zr - 0.2)))); p.pull(G, [[f.nose, t - 0.1], [0, t - 0.05], [f.end + 0.1, t - 0.06]], 0.018); p.pull(H, [[f.nose, t - 0.135], [0, t - 0.085], [f.end + 0.1, t - 0.095]], 0.007); p.box(G, f.nose - 0.1, 0.3, f.end + 0.1, 0.312); mon(p, f.zf + 0.74, t - 0.3, 0.15); },
    top: (p, f) => { const e = -f.end, r = -(f.roof0 + f.roof1) / 2; mon(p, 0, r, 0.44); for (const s of [-1, 1]) { p.pull(G, [[s * f.w * 0.84, e], [s * f.w * 0.86, 0], [s * f.w * 0.72, -f.nose]], 0.016); p.pull(H, [[s * f.w * 0.8, e], [s * f.w * 0.82, 0], [s * f.w * 0.68, -f.nose]], 0.007); } for (let y = e; y < e + 0.4; y += 0.055) { const i = Math.round((y - e) / 0.055); for (let x = -0.77 + (i % 2) * 0.11; x < 0.8; x += 0.22) for (const k of [0.94, 0.6]) p.ring(k > 0.9 ? G : B, x, y - 0.05, 0.11 * k, 0.009, 0, 0.5); } if (!f.van) mon(p, 0, -(f.nose + f.screen) / 2, 0.34); },
    tail: (p, f) => { const y = f.lampLow; scales(p, -1.1, 1.1, 0.24, y - 0.05, 0.11, (x) => min(1, 0.25 + Math.abs(x) * 1.3)); p.box(G, -1, y - 0.035, 1, y - 0.015); p.box(G, -1, f.lampTop + 0.015, 1, f.lampTop + 0.03); mon(p, 0, f.lampIn > 0.2 ? (f.lampLow + f.lampTop) / 2 : f.belt - 0.005, f.lampIn > 0.2 ? 0.12 : 0.085); for (const s of [-1, 1]) { p.pull(G, [[s * 0.16, f.belt], [s * 0.5, f.belt + 0.01], [s * 0.9, f.belt]], [0.022, 0.014, 0.004]); mon(p, s * 0.55, y - 0.17, 0.115); } },
    nose: (p, f) => { p.box(G, -1, 0.3, 1, 0.315); scales(p, -1, 1, 0.3, 0.44, 0.11, (x) => Math.abs(x)); void f; },
  };
})();

/* ── Ghost ── */
const ghost: Design = (() => {
  const N = '#1d2256', M = '#4a5aa6', P = '#9fb6e6', W = '#f4f8ff', B = '#7ff0e6';
  /** A wandering flame, tail streaming along +x. */
  const wisp = (p: Pen, x: number, y: number, s: number, turn: number, face = false): void => { p.at(x, y, s, turn, () => { p.dot(M, -0.16, 0, 0.35); p.pull(M, [[-0.2, 0], [0.3, 0.08], [0.8, -0.06], [1.25, 0.1]], [0.7, 0.5, 0.24, 0.01]); p.pull(B, [[-0.16, 0], [0.26, 0.06], [0.66, -0.04], [0.95, 0.06]], [0.5, 0.36, 0.16, 0.01]); p.dot(B, -0.14, 0, 0.27); p.dot(W, -0.16, 0, 0.2); p.pull(W, [[-0.14, 0], [0.2, 0.05], [0.5, -0.01]], [0.34, 0.2, 0.01]); if (face) { for (const q of [-1, 1]) p.oval(N, -0.17 + q * 0.075, 0.03, 0.028, 0.045, 0); p.oval(N, -0.17, -0.07, 0.03, 0.022, 0); } }); };
  /** Mist torn into fingers, reaching along +x from x0. */
  const mist = (p: Pen, col: string, x0: number, x1: number, y0: number, y1: number, n: number): void => { const h = (y1 - y0) / n; for (let i = 0; i < n; i++) { const y = y0 + (i + 0.5) * h, e = x1 - p.some(0, 0.4) * (x1 - x0); p.pull(col, [[x0 - 0.25, y], [x0 + (e - x0) * 0.4, y + p.some(-0.04, 0.05)], [x0 + (e - x0) * 0.7, y + p.some(-0.05, 0.04)], [e, y + p.some(-0.03, 0.06)]], [h * 1.7, h * 1.15, h * 0.6, 0.004]); } };
  return {
    glow: 0.3,
    side: (p, f) => { const t = f.belt + 0.06, x = f.zf + 0.3; p.box(N, x, 0, f.end + 0.2, f.h + 0.1); mist(p, M, x, f.end + 0.1, 0.1, t, 7); mist(p, P, x, f.zr - 0.2, 0.1, t, 8); mist(p, f.paint, x, f.zr - 0.75, 0.05, t + 0.1, 7); p.box(f.paint, x - 0.3, 0, x + 0.02, f.h); p.fill(f.paint, [[x, t - 0.1], [f.zr - 0.6, t - 0.1], [f.zr + 0.1, f.h + 0.1], [x, f.h + 0.1]]);
      wisp(p, f.zf + 1.05, t - 0.34, 0.5, 0.14, true); wisp(p, f.zr + 0.46, t - 0.2, 0.26, 0.2, true); wisp(p, f.zr - 0.2, t - 0.1, 0.16, 0.1); wisp(p, f.nose + 0.5, t - 0.24, 0.15, 0.06); },
    top: (p, f) => { const e = -f.end; p.at(0, 0, 1, -PI / 2, () => { const x = f.roof0 + 0.1; p.box(N, x, -1, f.end + 0.2, 1); mist(p, M, x, f.end, -0.95, 0.95, 9); mist(p, P, x, f.deck + 0.2, -0.95, 0.95, 8); mist(p, f.paint, x, f.deck - 0.1, -1, 1, 9); p.box(f.paint, x - 0.6, -1, x + 0.05, 1); }); wisp(p, -0.5, e + 0.3, 0.16, -1.4, false); if (!f.van) { const m = -(f.nose + f.screen) / 2; for (const [x, y, s, a] of [[0.38, m + 0.12, 0.42, -0.3], [-0.36, m + 0.26, 0.34, 0.25]] as const) p.at(x, y, 1, PI, () => wisp(p, 0, 0, s, PI / 2 + a, false)); } },
    tail: (p, f) => { const y = f.lampLow; p.box(N, -1, 0, 1, f.belt + 0.2); for (const s of [-1, 1]) { const side = (): void => { mist(p, M, -0.95, -0.2, 0.2, f.belt + 0.1, 6); }; if (s < 0) side(); else p.flip(side); } wisp(p, -0.52, y - 0.12, 0.3, 0.3, true); wisp(p, 0.56, y - 0.1, 0.24, 0.9, true); wisp(p, 0.06, f.lampTop + 0.07, 0.12, 0.1); },
    nose: (p, f) => { mist(p, '#b9c9ee', -0.9, 0.9, 0.3, f.belt, 3); },
  };
})();

/* ── Night circuit ── */
const circuit: Design = (() => {
  const C = ['#3ce6ff', '#ff4fa0', '#ffb53c', '#8d7bff'];
  /** A line that only ever turns by 45°, ending in a stop. */
  const wire = (p: Pen, col: string, q: readonly Pt[], w = 0.016): void => { for (let i = 0; i < q.length - 1; i++) p.pull(col, [q[i]!, q[i + 1]!], w, { shake: 0.001 }); for (const [x, y] of q.slice(1, -1)) p.dot(col, x, y, w / 2, { shake: 0 }); };
  const stop = (p: Pen, col: string, x: number, y: number, r = 0.028): void => { p.dot(col, x, y, r, { shake: 0.001 }); p.dot('#0d1024', x, y, r * 0.55, { shake: 0 }); };
  /** Lines running side by side along x, stepping up or down together now and then. */
  const loom = (p: Pen, x0: number, x1: number, y: number, n: number, gap: number, steps: readonly (readonly [number, number])[]): void => { for (let i = 0; i < n; i++) { const col = C[i % 4]!, k = i - (n - 1) / 2, q: Pt[] = [[x0, y + k * gap]]; let h = y + k * gap; for (const [x, d] of steps) { const a = x - Math.sign(d) * k * gap * 0.42; q.push([a, h], [a + Math.abs(d), h + d]); h += d; } const e = x1 - (i % 3) * 0.13; q.push([e, h]); wire(p, col, q); stop(p, col, e, h); } };
  return {
    glow: 1.15,
    side: (p, f) => { const t = f.belt; loom(p, f.nose, f.end + 0.4, 0.5, 5, 0.05, [[f.zf + 0.55, -0.1], [f.zr - 0.95, 0.3]]); loom(p, f.zf + 0.3, f.zr - 0.9, t - 0.1, 2, 0.05, [[f.zf + 0.9, -0.1]]); for (const [x, y, c] of [[f.zf + 1.1, 0.4, 0], [f.zf + 1.3, 0.35, 1], [f.zr - 0.3, 0.75, 2], [f.zr + 0.2, 0.7, 0], [f.nose + 0.5, 0.5, 2]] as const) stop(p, C[c]!, x, y); wire(p, C[0]!, [[f.zf + f.r, 0.27], [f.zr - f.r, 0.27]], 0.02); },
    top: (p, f) => { const e = -f.end; p.at(0, 0, 1, -PI / 2, () => { for (const s of [1, -1]) { const go = (): void => { loom(p, f.nose + 0.25, f.end + 0.3, f.w * 0.62, 4, 0.055, [[f.nose + 0.7, 0.12], [f.deck + 0.05, -0.28]]); }; if (s > 0) go(); else { p.c.save(); p.c.scale(1, -1); go(); p.c.restore(); } } wire(p, C[1]!, [[f.roof0, 0.1], [f.roof0 + 0.3, 0.1], [f.roof0 + 0.5, -0.1], [f.roof1, -0.1]], 0.02); wire(p, C[0]!, [[f.roof0, 0.17], [f.roof0 + 0.34, 0.17], [f.roof0 + 0.54, -0.03], [f.roof1, -0.03]], 0.02); }); stop(p, C[1]!, 0.1, -f.roof0, 0.035); void e; },
    tail: (p, f) => { const y = f.lampLow; for (const s of [-1, 1]) { const go = (): void => { for (let i = 0; i < 6; i++) { const h = 0.28 + i * 0.052, a = 0.24 + i * 0.05; wire(p, C[i % 4]!, [[-1, h + 0.12], [-0.86 + i * 0.012, h + 0.12], [-0.74 + i * 0.012, h], [-a, h]], 0.017); stop(p, C[i % 4]!, -a, h, 0.024); } for (let i = 0; i < 3; i++) { const h = f.lampTop + 0.035 + i * 0.045; wire(p, C[(i + 1) % 4]!, [[-1, h], [-0.2 - i * 0.12, h]], 0.016); stop(p, C[(i + 1) % 4]!, -0.2 - i * 0.12, h, 0.022); } }; if (s < 0) go(); else p.flip(go); } p.ring(C[0]!, 0, y - 0.1, 0.0, 0.01); },
    nose: (p) => { for (let i = 0; i < 3; i++) { const h = 0.34 + i * 0.05; wire(p, C[i]!, [[-1, h], [-0.5, h], [-0.4, h + 0.1], [0.4, h + 0.1], [0.5, h], [1, h]], 0.016); } },
  };
})();

/* ── After dark ── */
const mirror = (p: Pen, job: () => void): void => { job(); p.flip(job); };
/** One sweep of a wide brush: a point at either end, and a hook off its back. */
function sickle(p: Pen, col: string, pts: readonly Pt[], w: number, hook = 0, at = 0.5): void {
  p.pull(col, pts, [0.003, w * 0.5, w * 0.95, w, w * 0.7, w * 0.34, 0.003], { shake: 0.002 }); if (!hook) return;
  const q = curve(pts), i = Math.floor((q.length - 1) * at), [x, y] = q[i]!, [u, v] = q[min(q.length - 1, i + 3)]!, a = Math.atan2(v - y, u - x), s = hook > 0 ? 1 : -1, L = Math.abs(hook); const m = polar(x, y, L * 0.55, a + s * 0.55), e = polar(m[0], m[1], L * 0.6, a + s * 1.35); p.pull(col, [[x, y], m, e], [w * 0.9, w * 0.52, 0.003], { shake: 0.002 });
}
const swoop: Design = (() => {
  const K = '#14101c', S = '#d9d7dc', R = '#a3260f';
  const twice = (p: Pen, pts: readonly Pt[], w: number, hook = 0, at = 0.5): void => { sickle(p, R, pts.map(([x, y]) => [x + 0.02, y - 0.028] as Pt), w, hook, at); sickle(p, K, pts, w, hook, at); };
  return {
    side: (p, f) => { const t = f.belt, a = f.zf + f.r, b = f.zr - f.r;
      const low: Pt[] = [[f.nose - 0.1, 0.34], [a, 0.25], [a + 0.6, 0.3], [b, 0.46], [f.zr, t - 0.14], [f.end + 0.3, t + 0.04]]; p.pull(K, low, [0.02, 0.1, 0.17, 0.3, 0.3, 0.16]); p.box(K, a - 0.1, 0, b + 0.3, 0.3); p.pull(S, low.map(([x, y], i) => [x - 0.04, y + [0.05, 0.075, 0.11, 0.18, 0.17, 0.1][i]!] as Pt), [0.006, 0.016, 0.02, 0.006]);
      twice(p, [[f.zr + 0.3, t - 0.02], [b, t - 0.03], [(a + b) / 2, t - 0.13], [a + 0.2, t - 0.07], [f.zf + 0.1, t - 0.2]], 0.11, 0.3, 0.42); twice(p, [[b - 0.1, 0.52], [(a + b) / 2 + 0.1, 0.5], [a + 0.3, 0.59], [a + 0.02, 0.7]], 0.1, -0.24, 0.3); twice(p, [[a - 0.2, 0.56], [f.zf - 0.1, t - 0.16], [f.nose + 0.3, t - 0.28], [f.nose, 0.5]], 0.08, 0.16, 0.4);
      twice(p, [[f.end + 0.1, 0.42], [f.zr + 0.5, 0.5], [f.zr + 0.3, 0.66]], 0.1); },
    top: (p, f) => { const e = -f.end, r0 = -f.roof1, r1 = -f.roof0, h = -f.screen, n = -f.nose;
      mirror(p, () => { twice(p, [[0.95, e - 0.05], [0.72, e + 0.34], [0.36, e + 0.42], [0.1, e + 0.16], [0, e + 0.02]], 0.17, 0.22, 0.45); twice(p, [[0.06, r0 - 0.1], [0.3, r0 + 0.14], [0.46, (r0 + r1) / 2], [0.3, r1 - 0.06], [0.05, r1 + 0.05]], 0.14, -0.22, 0.4); if (!f.van) { twice(p, [[0.12, h - 0.02], [0.52, h + 0.24], [0.56, n - 0.42], [0.3, n - 0.16], [0.02, n - 0.05]], 0.18, 0.26, 0.5); twice(p, [[0.02, h + 0.2], [0.22, h + 0.42], [0.16, n - 0.4], [0.02, n - 0.3]], 0.09); } }); },
    tail: (p, f) => { const y = f.lampLow, t = f.belt; p.pull(K, [[-1.1, 0.24], [0, 0.28], [1.1, 0.24]], [0.2, 0.1, 0.2]);
      mirror(p, () => { p.pull(K, [[1.1, 0.34], [0.84, 0.36], [0.6, 0.44], [0.34, y - 0.08], [0.1, y - 0.03]], [0.34, 0.27, 0.17, 0.1, 0.004]); p.pull(S, [[1.1, y - 0.02], [0.78, y - 0.06], [0.52, y - 0.05], [0.28, y - 0.0]], [0.02, 0.022, 0.014, 0.003]); sickle(p, K, [[0.72, 0.42], [0.42, 0.34], [0.34, 0.44], [0.46, 0.5]], 0.07);
        twice(p, [[1.0, t + 0.02], [0.7, t + 0.01], [0.4, f.lampTop + 0.05], [0.16, f.lampTop + 0.05], [0.02, t + 0.06]], 0.12, 0.16, 0.45); if (middle(f).between) twice(p, [[f.lampIn + 0.02, y + 0.01], [0.16, y + 0.03], [0.02, f.lampTop + 0.0]], 0.08); }); },
    nose: (p, f) => { mirror(p, () => { p.pull(K, [[1.1, 0.3], [0.6, 0.3], [0.2, 0.42], [0.02, 0.5]], [0.3, 0.2, 0.09, 0.004]); twice(p, [[1, f.head[1]! - 0.08], [0.6, f.head[1]! - 0.14], [0.3, f.head[1]!]], 0.07); }); },
  };
})();

/* ── Drift king ── */
/** A long straight sliver: its broad end at (x, y), its point `l` away at angle `a`, a notch cut in the back of it. */
const shard = (p: Pen, col: string, x: number, y: number, l: number, w: number, a: number): void => { p.at(x, y, 1, a, () => p.fill(col, [[-w * 0.9, w * 0.5], [l * 0.34, w * 0.42], [l, 0], [l * 0.2, -w * 0.5], [-w * 0.2, -w * 0.12]], { shake: 0.002 })); };
const blade: Design = (() => {
  const S = '#dfe1ea', V = '#8a55e6', D = '#41297c', L = '#c5a8ff';
  return {
    side: (p, f) => { const t = f.belt, e = f.end + 0.1, L0 = e - f.nose;
      for (const [y, l, w, a, col] of [[t + 0.02, 0.8, 0.3, 0.09, D], [0.5, 0.86, 0.26, -0.03, D], [t - 0.1, 0.66, 0.2, 0.06, V], [0.4, 0.62, 0.14, 0, V], [t - 0.02, 0.5, 0.15, 0.09, S], [0.58, 0.72, 0.1, 0.005, S], [0.36, 0.36, 0.09, 0.02, L], [t - 0.16, 0.4, 0.05, 0.05, L]] as const) shard(p, col, e, y, l * L0, w, PI + a);
      for (const [x, y, l, w, col] of [[f.zf + 0.25, 0.3, 0.9, 0.1, V], [f.zf + 0.1, 0.24, 1.3, 0.05, S], [f.nose + 0.3, t - 0.34, 0.5, 0.05, L]] as const) shard(p, col, x, y, l, w, 0.03); p.text('影', f.zf + f.r + 0.34, t - 0.24, 0.32, S, { font: BRUSH }); },
    top: (p, f) => { const e = -f.end, r0 = -f.roof1, n = -f.nose, h = -f.screen; for (const [x, y, l, w, a, col] of [[0.9, e - 0.05, 1.1, 0.3, 2.2, D], [0.95, e + 0.1, 0.95, 0.16, 2.35, V], [-0.9, e - 0.02, 0.8, 0.16, 0.75, V], [0.6, e - 0.05, 0.8, 0.09, 2.1, S], [-0.6, e, 0.5, 0.07, 0.9, S], [0.5, r0 - 0.15, 1.2, 0.26, 1.9, D], [0.34, r0 - 0.1, 1.15, 0.13, 1.85, V], [0.16, r0 - 0.1, 1.0, 0.07, 1.82, S]] as const) shard(p, col, x, y, l, w, a);
      if (!f.van) { const H = n - h; for (const [x, l, w, a, col] of [[0.5, 1.15, 0.3, 1.95, D], [0.3, 1.1, 0.16, 1.9, V], [0.1, 0.9, 0.09, 1.85, S], [-0.35, 0.95, 0.14, 1.45, V], [-0.5, 0.7, 0.06, 1.5, S]] as const) shard(p, col, x, h - 0.05, l * H, w, a); } },
    tail: (p, f) => { const y = f.lampLow, t = f.belt; // Blades drawn from both sides, crossing over the plate.
      const m = (y + f.lampTop) / 2; for (const [x, v, l, w, a, col] of [[1.02, m + 0.06, 1.5, 0.13, 0.06, V], [-1.02, m - 0.06, 1.35, 0.1, -0.06, D], [1.02, m - 0.05, 1.2, 0.05, 0.02, L], [-1.02, m + 0.05, 1.1, 0.045, 0.03, S], [1.02, 0.3, 1.5, 0.22, 0.14, D], [-1.02, 0.34, 1.2, 0.2, -0.12, D], [1.02, 0.42, 1.25, 0.13, 0.06, V], [-1.02, 0.46, 0.96, 0.12, -0.09, V], [1.02, y - 0.03, 0.9, 0.055, 0.02, S], [-1.02, 0.3, 0.9, 0.07, -0.04, S], [1.02, 0.28, 0.7, 0.05, 0.05, L], [-1.02, y - 0.02, 0.66, 0.035, 0, L], [1.0, t + 0.06, 1.35, 0.1, 0.05, V], [-1, t + 0.05, 0.9, 0.06, -0.04, S], [0.9, t + 0.0, 0.8, 0.035, 0.03, S]] as const) shard(p, col, x, v, l, w, x > 0 ? PI - a : -a);
      const q = middle(f); if (q.between) p.text('影', 0, q.y, min(0.21, q.w * 0.7), WHITE, { font: BRUSH, edge: '#1a1128', w: 0.022 }); else p.text('影', 0.62, y - 0.13, 0.2, WHITE, { font: BRUSH, edge: D, w: 0.02 }); },
    nose: (p) => { for (const [x, v, l, w, col] of [[1, 0.34, 1.3, 0.2, D], [-1, 0.3, 1, 0.14, V], [1, 0.44, 0.8, 0.06, S]] as const) shard(p, col, x, v, l, w, x > 0 ? PI : 0); },
  };
})();

/* ── Black slash ── */
/** A rip: a band with torn edges, its white backing showing. */
function rip(p: Pen, pts: readonly Pt[], w: readonly number[], col = '#15121c', back = '#f2ece0', edge = 0.045): void {
  const q = curve(pts, false, 12), n = q.length, rough = Array.from({ length: n * 2 }, () => p.some(0, 1) ** 3 * 0.85 - p.some(0, 1) ** 2 * 0.24), side = (k: number, grow: number): Pt[] => q.map(([x, y], i) => { const a = q[max(0, i - 1)]!, b = q[min(n - 1, i + 1)]!, l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, t = (i / (n - 1)) * (w.length - 1), j = min(w.length - 2, Math.floor(t)), W = w[j]! + (w[j + 1]! - w[j]!) * (t - j), r = (W / 2) * (1 + rough[i + (k > 0 ? 0 : n)]!) + grow * (W > 0.03 ? 1 + rough[(i * 7 + 3) % n]! : 0.2), slip = 0.05 * k * rough[i + (k > 0 ? 0 : n)]!; return [x - ((b[1] - a[1]) / l) * r * k + slip, y + ((b[0] - a[0]) / l) * r * k]; });
  p.fill(back, [...side(1, edge), ...side(-1, edge * 0.6).reverse()], { shake: 0.004 }); p.fill(col, [...side(1, 0), ...side(-1, 0).reverse()], { shake: 0.003 });
}
const slash: Design = {
  side: (p, f) => { const t = f.belt, a = f.zf + f.r; rip(p, [[f.nose - 0.1, 0.24], [a, 0.3], [(f.zf + f.zr) / 2 + 0.1, 0.44], [f.zr - 0.1, t - 0.16], [f.end + 0.2, t + 0.12]], [0.02, 0.16, 0.3, 0.46, 0.6]); rip(p, [[a + 0.16, t - 0.1], [a + 0.7, t - 0.12], [f.zr - 0.4, t + 0.03]], [0.004, 0.07, 0.004], undefined, undefined, 0.02); rip(p, [[f.nose + 0.2, 0.56], [f.zf, t - 0.14], [a + 0.5, t - 0.3]], [0.004, 0.07, 0.004], undefined, undefined, 0.02); p.text('悪', f.zr + f.r + 0.2, t - 0.15, 0.24, RED, { font: BRUSH }); },
  top: (p, f) => { const e = -f.end, h = -f.screen, n = -f.nose, r = -(f.roof0 + f.roof1) / 2; rip(p, [[-1.1, e + 0.1], [0, e + 0.3], [1.1, e + 0.72]], [0.5, 0.34, 0.2]); rip(p, [[-0.9, r - 0.5], [0, r], [0.9, r + 0.46]], [0.2, 0.4, 0.14]); if (!f.van) { rip(p, [[-1.1, h + 0.16], [0, (h + n) / 2], [1.1, n - 0.1]], [0.16, 0.42, 0.66]); rip(p, [[-0.9, h + 0.62], [-0.2, n - 0.24], [0.1, n - 0.1]], [0.004, 0.08, 0.004], undefined, undefined, 0.02); } },
  tail: (p, f) => { const y = f.lampLow, t = f.belt; rip(p, [[-1.1, 0.26], [-0.4, 0.38], [0.2, (y + f.lampTop) / 2], [1.1, t + 0.12]], [0.42, 0.3, 0.24, 0.3]); rip(p, [[0.06, 0.34], [0.5, 0.42], [1.05, y + 0.02]], [0.004, 0.11, 0.06], undefined, undefined, 0.025); rip(p, [[-0.95, y + 0.04], [-0.5, f.lampTop + 0.02], [0.1, t + 0.06]], [0.05, 0.08, 0.004], undefined, undefined, 0.022); p.text('悪', -0.6, 0.42, 0.21, RED, { font: BRUSH }); },
  nose: (p) => { rip(p, [[-1.1, 0.5], [0, 0.4], [1.1, 0.3]], [0.16, 0.2, 0.32]); },
};

/* ── Twin stripes ── */
/** The whale it's named after, swimming towards -x. Two units long. */
function whale(p: Pen, x: number, y: number, s: number, col: string, line: string): void { p.at(x, y, s, 0, () => {
  p.fill(col, [[-1, 0.02], [-0.92, 0.3], [-0.5, 0.44], [0.1, 0.36], [0.6, 0.12], [0.82, 0.12], [0.96, 0.4], [1.2, 0.46], [1.1, 0.2], [1.3, 0.06], [1.02, -0.02], [0.6, -0.1], [0.1, -0.3], [-0.5, -0.36], [-0.9, -0.24]], { soft: true }); p.pull(line, [[-0.98, -0.02], [-0.66, 0.0], [-0.42, 0.1]], [0.04, 0.05, 0.02]); for (const k of [0, 1, 2]) p.pull(line, [[-0.8 + k * 0.1, -0.12 - k * 0.07], [-0.3, -0.12 - k * 0.07], [0.02, -0.06 - k * 0.07]], 0.028); p.dot(line, -0.42, 0.2, 0.045);
  p.fill(col, [[-0.3, -0.24], [-0.02, -0.56], [0.12, -0.52], [0.02, -0.2]], { soft: true }); for (const q of [-1, 1]) p.pull(col, [[-0.5, 0.48], [-0.5 + q * 0.06, 0.7], [-0.5 + q * 0.24, 0.72]], [0.05, 0.05, 0.02]); }); }
const stripes: Design = (() => {
  const S = '#f4efdf', pair = (p: Pen, y0: number, y1: number): void => { mirror(p, () => { p.box(S, 0.07, y0, 0.37, y1, { shake: 0.004 }); p.box(S, 0.4, y0, 0.418, y1, { shake: 0.002 }); }); };
  return {
    side: (p, f) => { const a = f.zf + f.r, b = f.zr - f.r; p.box(S, a - 0.2, 0.27, b + 0.2, 0.36); p.box(S, a - 0.2, 0.385, b + 0.2, 0.4); whale(p, a + 0.28, f.belt - 0.2, 0.2, S, '#16382a'); },
    top: (p, f) => pair(p, -f.end - 0.1, -f.nose + 0.1), tail: (p, f) => { pair(p, 0, f.belt + 0.3); whale(p, 0.66, f.lampLow - 0.13, 0.14, S, '#16382a'); }, nose: (p, f) => pair(p, 0, f.belt + 0.2),
  };
})();

/* ── Mountain pass ── */
const pass: Design = (() => {
  const FAR = '#4a86bd', MID = '#1f4f80', NEAR = '#12294e', ROAD = '#e9dfc2', TAR = '#6c7690', EDGE = '#0c1a36', MOON = '#f8e7a6';
  const ridge = (p: Pen, x0: number, x1: number, y: number, h: number, n: number, col: string, k: number): void => { const q = span(x0, x1, n * 2 + 1).map((x, i) => [x, y + (i % 2 ? h * (0.7 + 0.5 * ((i * k) % 4) / 3) : h * 0.16 * ((i * k) % 3))] as Pt); p.fill(col, [...q, [x1, -0.2], [x0, -0.2]], { shake: 0.012 }); };
  const trees = (p: Pen, x0: number, x1: number, y: number, h: number): void => { const n = Math.round((x1 - x0) / (h * 0.62)); for (let i = 0; i <= n; i++) { const x = x0 + ((x1 - x0) * i) / n, t = h * p.some(0.7, 1.15); p.fill(EDGE, [[x - h * 0.34, y - 0.02], [x, y + t], [x + h * 0.34, y - 0.02]], { shake: 0.003 }); } };
  /** The road up: hairpin after hairpin, thinner the higher it gets, and somebody's lamps on it. */
  const climb = (p: Pen, x0: number, x1: number, y0: number, y1: number, turns: number, w: number): void => { const pts: Pt[] = [], W: number[] = []; let y = y0; const sum = span(1, 0.55, turns).reduce((a, b) => a + b, 0);
    for (let i = 0; i < turns; i++) { const t = i / turns, dy = ((y1 - y0) * (1 - 0.45 * (i / max(1, turns - 1)))) / sum, in_ = (x1 - x0) * 0.07 * i, go = i % 2 ? [x0 + in_, x1 - in_] : [x1 - in_, x0 + in_], d = i % 2 ? 1 : -1, q = w * (1 - 0.62 * t), [a, b] = [go[0]!, go[1]!]; pts.push([a, y], [(a + b) / 2, y + dy * 0.24], [b, y + dy * 0.4], [b + d * dy * 0.3, y + dy * 0.68]); W.push(q, q, q * 0.96, q * 0.9); y += dy; }
    pts.push([pts[pts.length - 2]![0], y1]); W.push(W[W.length - 1]! * 0.8); p.pull(EDGE, pts, W.map((v) => v * 1.7)); p.pull(ROAD, pts, W.map((v) => v * 1.3)); p.pull(TAR, pts, W.map((v) => v * 0.94));
    const q = curve(pts), step = 4; for (let i = 1; i < q.length - step; i += step) { const s = 1 - 0.62 * (i / q.length); p.pull(ROAD, [q[i]!, q[i + 2]!], w * 0.13 * s, { shake: 0 }); }
    const c = q[14]!, e = q[9]!, v = Math.atan2(e[1] - c[1], e[0] - c[0]); p.fill('#fbe9a0', [c, polar(c[0], c[1], 0.2, v + 0.2), polar(c[0], c[1], 0.22, v - 0.04)], { shake: 0 }); for (const k of [0, 1]) p.dot('#fff8d0', c[0], c[1] + k * 0.028 - 0.006, 0.016, { shake: 0 }); };
  return {
    glow: 0.1,
    side: (p, f) => { const t = f.belt, a = f.zf + f.r, b = f.zr - f.r; p.dot(MOON, f.zr + 0.5, t - 0.14, 0.085); ridge(p, f.nose - 0.1, f.end + 0.1, t - 0.42, 0.28, 6, FAR, 5); ridge(p, f.nose - 0.1, f.end + 0.1, t - 0.56, 0.26, 7, MID, 7); p.fill(NEAR, curve([[f.nose - 0.1, 0.34], [f.zf + 0.1, 0.38], [a + 0.4, t - 0.2], [(a + b) / 2 + 0.1, t - 0.02], [b, t - 0.2], [f.zr + 0.3, 0.46], [f.end + 0.1, 0.5], [f.end + 0.1, -0.2], [f.nose - 0.1, -0.2]], true)); trees(p, f.nose, f.zf + 0.2, 0.34, 0.12); trees(p, f.zr + 0.1, f.end, 0.46, 0.13); climb(p, a + 0.16, b - 0.02, 0.28, t - 0.05, 4, 0.1); p.text('峠', f.zr + f.r + 0.12, 0.56, 0.17, ROAD, { font: BRUSH }); },
    top: (p, f) => { const e = -f.end, r = -(f.roof0 + f.roof1) / 2; p.at(0, e, 1, 0, () => { ridge(p, -1.1, 1.1, 0.16, 0.3, 4, FAR, 5); ridge(p, -1.1, 1.1, 0.06, 0.24, 5, MID, 7); trees(p, -1, 1, 0.02, 0.16); }); p.dot(MOON, 0.24, r, 0.24); p.dot('#e9d28a', 0.17, r + 0.06, 0.05); p.dot('#e9d28a', 0.3, r - 0.08, 0.035); if (!f.van) { const m = f.screen - f.nose; p.at(0, -f.nose, 1, PI, () => { ridge(p, -1.1, 1.1, m * 0.34, m * 0.42, 4, FAR, 5); ridge(p, -1.1, 1.1, m * 0.12, m * 0.4, 5, MID, 7); trees(p, -1, 1, m * 0.1, 0.16); p.box(EDGE, -1, -0.1, 1, m * 0.11); }); } },
    tail: (p, f) => { const y = f.lampLow, t = f.belt; ridge(p, -1.1, 1.1, y - 0.06, t - y, 4, FAR, 5); p.fill(NEAR, curve([[-1.1, 0.36], [-0.7, y - 0.04], [-0.3, f.lampTop], [0.04, t + 0.08], [0.32, f.lampTop - 0.02], [0.7, y - 0.06], [1.1, 0.4], [1.1, -0.2], [-1.1, -0.2]], true)); p.dot(MOON, -0.62, t - 0.0, 0.07); climb(p, -0.66, 0.66, 0.3, t + 0.05, 4, 0.1); trees(p, -0.98, -0.66, 0.3, 0.14); trees(p, 0.72, 1, 0.3, 0.14); },
    nose: (p, f) => { ridge(p, -1, 1, 0.3, 0.2, 5, NEAR, 5); void f; },
  };
})();

/* ── Loop runner ── */
const checks = (p: Pen, col: string, x0: number, x1: number, y: number, s: number, rows: number): void => { for (let i = 0, n = Math.round((x1 - x0) / s); i < n; i++) for (let j = 0; j < rows; j++) if ((i + j) % 2 === 0) p.box(col, x0 + i * s, y + j * s, x0 + (i + 1) * s, y + (j + 1) * s, { shake: 0.003 }); };
const loop: Design = (() => {
  const B = '#1c4fa8', R = '#e0321f', N = '37';
  /** Round and round: a road closed on itself, with an arrow on the end of it. */
  const round = (p: Pen, x: number, y: number, r: number): void => { p.dot(WHITE, x, y, r * 1.42); p.at(x, y, r, 2.1, () => { p.ring(B, 0, 0, 1, 0.3, 0.12, 0.96); p.at(1, -0.1, 1, PI / 2, () => p.fill(B, [[0.5, 0], [-0.2, 0.46], [-0.2, -0.46]])); }); p.text('環', x, y, r * 1.05, INK); };
  return {
    side: (p, f) => { const t = f.belt, a = f.zf + f.r, L = f.nose - 0.1, E = f.end + 0.1; p.fill(B, [[L, 0], [E, 0], [E, t + 0.1], [f.zr + 0.44, t + 0.1], [f.zr - 0.1, 0.42], [L, 0.27]]); p.fill(R, [[f.zr - 0.2, 0.41], [f.zr + 0.34, t + 0.1], [f.zr + 0.2, t + 0.1], [f.zr - 0.38, 0.4]]); p.fill(R, [[L, 0.3], [f.zr - 0.38, 0.4], [f.zr - 0.34, 0.43], [L, 0.34]]); p.box(INK, L, 0.16, E, 0.21); p.box(WHITE, L, 0.21, E, 0.28); checks(p, INK, L, E, 0.21, 0.035, 2);
      roundel(p, a + 0.4, t - 0.24, 0.2, N); p.text('環状', a + 0.94, t - 0.15, 0.15, INK, { max: 0.34 }); p.text('LOOP LINE', a + 0.96, t - 0.29, 0.075, R, { lean: 0.2, max: 0.42 }); p.text(N, f.zr + 0.6, 0.6, 0.18, WHITE); },
    top: (p, f) => { const e = -f.end, n = -f.nose, r = -(f.roof0 + f.roof1) / 2; for (const [x, w, c] of [[-0.62, 0.2, B], [-0.38, 0.07, R]] as const) p.box(c, x, e - 0.1, x + w, n + 0.1); round(p, 0.16, r, 0.3); if (!f.van) roundel(p, 0.16, -(f.nose + f.screen) / 2, 0.28, N, WHITE, INK, PI); p.box(WHITE, -1, e - 0.1, 1, e + 0.16); checks(p, INK, -1, 1, e, 0.08, 2); },
    tail: (p, f) => { const y = f.lampLow, t = f.belt; p.box(B, -1.1, 0, 1.1, y - 0.16); p.box(WHITE, -1.1, y - 0.16, 1.1, y - 0.02); checks(p, INK, -1.05, 1.05, y - 0.155, 0.067, 2); p.box(R, -1.1, y - 0.19, 1.1, y - 0.165); const q = middle(f); if (q.between) round(p, 0, q.y, min(0.13, (f.lampTop - y) * 0.6, q.w * 0.3)); roundel(p, 0.62, y - 0.1, 0.125, N); p.text('環状', -0.62, f.lampTop + 0.075, 0.1, INK); p.fill(R, [[0.3, t + 0.3], [0.4, t + 0.3], [0.4, f.lampTop], [0.3, f.lampTop]]); },
    nose: (p, f) => { p.box(B, -1, 0, 1, 0.34); p.box(WHITE, -1, 0.34, 1, 0.42); checks(p, INK, -1, 1, 0.34, 0.04, 2); void f; },
  };
})();

/* ── Patrol ── */
const patrol: Design = (() => {
  const K = '#17161f', G = '#dba640', WORD = '夜間パトロール';
  /** Nobody's police: a moon and a cat's paw on a shield. */
  const badge = (p: Pen, x: number, y: number, s: number): void => { p.at(x, y, s, 0, () => { p.fill(G, [[0, 1], [0.5, 0.86], [0.84, 0.9], [0.8, 0.1], [0.5, -0.56], [0, -1], [-0.5, -0.56], [-0.8, 0.1], [-0.84, 0.9], [-0.5, 0.86]], { ink: K, w: 0.05, shake: 0.01 }); p.fill('#1f3f7c', [[0, 0.82], [0.5, 0.7], [0.68, 0.72], [0.64, 0.1], [0.4, -0.46], [0, -0.8], [-0.4, -0.46], [-0.64, 0.1], [-0.68, 0.72], [-0.5, 0.7]]); p.dot('#f7dc8a', 0, 0.16, 0.46); p.dot('#1f3f7c', 0.2, 0.26, 0.36); paw(p, 0.18, 0.1, 0.34, 0, WHITE); }); };
  return {
    side: (p, f) => { const t = f.belt, a = f.zf + f.r, b = f.zr - f.r, m = t - 0.24, L = f.nose - 0.1, E = f.end + 0.1; p.box(WHITE, L, 0, E, f.h + 0.1); p.fill(K, [[L, 0], [E, 0], [E, m + 0.04], [f.zr, m + 0.04], [b - 0.1, m], [L, m]]); p.box(G, L, m + 0.012, b - 0.1, m + 0.028); p.text(WORD, (a + b) / 2 + 0.1, m - 0.15, 0.16, WHITE, { max: b - a - 0.5 }); badge(p, a + 0.16, m - 0.15, 0.12); p.text('14', f.zr + f.r + 0.16, t - 0.1, 0.13, K); },
    top: (p, f) => { const e = -f.end, r = -(f.roof0 + f.roof1) / 2; p.box(WHITE, -1.1, e - 0.1, 1.1, -f.nose + 0.1); if (!f.van) { p.fill(K, [[-1.1, -f.nose + 0.1], [1.1, -f.nose + 0.1], [1.1, -f.screen + 0.06], [0.7, -f.screen + 0.16], [-0.7, -f.screen + 0.16], [-1.1, -f.screen + 0.06]]); badge(p, 0, -(f.nose + f.screen) / 2, 0.01); p.at(0, -(f.nose + f.screen) / 2, 1, PI, () => badge(p, 0, 0, 0.26)); } p.text('14', 0, r, min(0.62, (f.roof1 - f.roof0) * 0.9), K, { max: 0.8 }); },
    tail: (p, f) => { const y = f.lampLow, t = f.belt, q = middle(f); p.box(WHITE, -1.1, 0, 1.1, t + 0.4); p.box(K, -1.1, 0, 1.1, f.lampTop + 0.02); p.box(G, -1.1, f.lampTop + 0.032, 1.1, f.lampTop + 0.046); if (q.between) { badge(p, 0, q.y, min(0.12, (f.lampTop - y) * 0.62)); } p.text(WORD, 0, f.lampTop + 0.1, 0.085, K, { max: 1.0 }); p.text('14', 0.52, y - 0.12, 0.13, WHITE); p.text('PATROL', -0.52, y - 0.12, 0.085, WHITE, { max: 0.44 }); },
    nose: (p, f) => { p.box(WHITE, -1, 0, 1, f.belt + 0.2); p.box(K, -1, 0, 1, f.head[1]! - 0.05); },
  };
})();

/* ── Dawn winner ── */
const argyle: Design = (() => {
  const O = '#ee6a1f', G = '#0f6b45', L = '#f6ead0', D = '#0b3a2a', N = '91';
  const diamonds = (p: Pen, x0: number, x1: number, y: number, w: number, h: number, rows: number, col: string, line = L): void => { for (let j = 0; j < rows; j += 2) for (let x = x0; x < x1; x += w) p.fill(col, [[x, y + (j * h) / 2], [x + w / 2, y + ((j + 1) * h) / 2], [x, y + ((j + 2) * h) / 2], [x - w / 2, y + ((j + 1) * h) / 2]], { shake: 0.004 }); for (const s of [-1, 1]) for (let x = x0 - w * rows; x < x1 + w * rows; x += w) { const Y = y + ((rows + 1) * h) / 2, k = ((rows + 1) * w) / 4; p.pull(line, [[x - s * k + w / 4, y], [x + s * k + w / 4, Y]], 0.011, { shake: 0.002 }); } };
  const plate = (p: Pen, x: number, y: number, s: number, turn = 0): void => { p.at(x, y, s, turn, () => { p.box(WHITE, -0.58, -0.5, 0.58, 0.5, { ink: D, w: 0.05 }); p.text(N, 0, 0, 0.84, D, { max: 0.98 }); }); };
  return {
    side: (p, f) => { const t = f.belt + 0.06, m = (f.zf + f.zr) / 2; p.fill(G, [[m + 0.1, 0], [f.end + 0.1, 0], [f.end + 0.1, f.h + 0.1], [m + 0.7, f.h + 0.1]]); p.inside([[m + 0.1, 0], [f.end + 0.1, 0], [f.end + 0.1, t], [m + 0.56, t]], () => diamonds(p, m - 0.1, f.end + 0.4, 0.1, 0.42, 0.44, 3, O)); p.inside([[f.nose - 0.1, 0], [m + 0.1, 0], [m + 0.56, t], [f.nose - 0.1, t]], () => diamonds(p, f.nose, m + 0.7, 0.1, 0.42, 0.44, 3, G)); p.pull(L, [[m + 0.1, 0], [m + 0.58, t + 0.04]], 0.05); plate(p, f.zf + f.r + 0.34, t - 0.28, 0.4); p.box(D, f.nose - 0.1, 0, f.end + 0.1, 0.24); p.text('夜明', f.zr + 0.02, t - 0.1, 0.12, WHITE, { edge: D, w: 0.018 }); },
    top: (p, f) => { const e = -f.end, r = -(f.roof0 + f.roof1) / 2; p.box(G, -1.1, e - 0.1, 1.1, -f.deck + 0.2); p.at(0, 0, 1, 0, () => p.inside([[-1.1, e - 0.1], [1.1, e - 0.1], [1.1, -f.deck + 0.2], [-1.1, -f.deck + 0.2]], () => diamonds(p, -1.2, 1.3, e - 0.14, 0.44, 0.5, 5, O))); plate(p, 0, r, 0.44); if (!f.van) { p.inside([[-1.1, -f.screen], [1.1, -f.screen], [1.1, -f.nose + 0.1], [-1.1, -f.nose + 0.1]], () => diamonds(p, -1.2, 1.3, -f.screen - 0.1, 0.44, 0.5, 6, G)); plate(p, 0, -(f.nose + f.screen) / 2, 0.42, PI); } },
    tail: (p, f) => { const y = f.lampLow, t = f.belt; p.box(G, -1.1, 0, 1.1, t + 0.3); diamonds(p, -1.05, 1.06, 0.14, 0.35, 0.36, 5, O); p.box(D, -1.1, 0, 1.1, 0.27); plate(p, 0.64, y - 0.11, 0.21); p.at(-0.62, y - 0.11, 1, 0, () => { p.box(D, -0.2, -0.075, 0.2, 0.075, { ink: L, w: 0.01 }); p.text('夜明', 0, 0, 0.11, L); }); },
    nose: (p, f) => { diamonds(p, -1.05, 1.05, 0.1, 0.35, 0.36, 4, G); void f; },
  };
})();

/* ── Feathers ── */
/** One feather, lying from (x, y) at angle `a`, `l` long. */
const plume = (p: Pen, x: number, y: number, l: number, w: number, a: number, col: string, edge: string): void => { p.at(x, y, 1, a, () => { const q = curve([[0, 0.12 * w], [l * 0.3, 0.46 * w], [l * 0.75, 0.48 * w], [l, 0.04 * w], [l * 0.8, -0.4 * w], [l * 0.3, -0.42 * w], [0, -0.12 * w]]); p.fill(col, q, { ink: edge, w: 0.01, shake: 0.003 }); p.pull(edge, [[0, 0], [l * 0.5, 0.05 * w], [l * 0.93, 0.02 * w]], [0.015, 0.01, 0.002], { shake: 0 }); }); };
const feather: Design = (() => {
  const A = '#10121f', B = '#213568', C = '#3a5b9c', G = '#e6b04a';
  /** A wing held out towards +x from its shoulder: long feathers below, three rows of shorter ones over them. */
  const wing = (p: Pen, x: number, y: number, l: number, spread: number, drop: number, w: number): void => { for (const [k, n, col] of [[1, 9, A], [0.66, 8, B], [0.4, 6, C]] as const) for (let i = 0; i < n; i++) { const t = i / (n - 1); plume(p, x + t * spread * (0.4 + 0.6 * k) * 0.5, y + (1 - t) * -drop * 0.1, l * k * (0.72 + 0.34 * sin(0.5 + t * 2.1)), w * (0.7 + 0.3 * k), -(1 - t) * drop + 0.07, i % 2 ? col : k === 1 ? '#171b30' : col, G); } };
  return {
    side: (p, f) => { const t = f.belt, a = f.zf + f.r; p.pull(G, [[f.nose - 0.1, 0.52], [f.zf, t - 0.14], [a, t - 0.08]], [0.003, 0.022, 0.03]); wing(p, a + 0.12, t - 0.14, f.end - a - 0.1, 0.9, 0.62, 0.17); for (let i = 0; i < 9; i++) plume(p, a + 0.02 + (i % 3) * 0.12, t - 0.06 - i * 0.03, 0.3, 0.11, -0.05 - (i % 3) * 0.16 - i * 0.03, i % 2 ? C : '#37548a', G); for (const [x, y, s] of [[f.nose + 0.3, 0.42, 0.3], [f.zf - 0.16, 0.66, 0.24]] as const) plume(p, x, y, s, 0.08, 0.4, B, G); },
    top: (p, f) => { const e = -f.end, r0 = -f.roof1, r1 = -f.roof0; mirror(p, () => { for (const [k, n, col] of [[1, 7, A], [0.6, 6, B]] as const) for (let i = n - 1; i >= 0; i--) plume(p, 0.06 + i * 0.05, e + 0.78 - i * 0.03, k * 0.85, 0.2, -PI / 2 + 0.06 + i * 0.16, col, G); for (const [k, n, col] of [[0.85, 5, A], [0.5, 4, C]] as const) for (let i = n - 1; i >= 0; i--) plume(p, 0.03 + i * 0.05, r1 - 0.02, k * (r1 - r0 + 0.3), 0.2, -PI / 2 + 0.05 + i * 0.13, col, G); if (!f.van) { const h = -f.screen, H = -f.nose - h; for (const [k, n, col] of [[1, 7, A], [0.66, 6, B], [0.36, 5, C]] as const) for (let i = n - 1; i >= 0; i--) plume(p, 0.03 + i * 0.04, h + H * 0.96, H * k * 0.95, 0.22, -PI / 2 + 0.06 + i * 0.15, col, G); } }); },
    tail: (p, f) => { const q = middle(f), t = f.belt, y = q.between ? q.y - 0.04 : f.lampLow - 0.1; // Both wings spread, tip to tip.
      mirror(p, () => { for (const [k, n, col] of [[1, 9, A], [0.7, 8, B], [0.44, 6, C]] as const) for (let i = 0; i < n; i++) { const u = i / (n - 1), a = -0.5 + u * (0.56 + 0.5 * (t - y)); plume(p, 0.03, y, k * (0.86 + 0.24 * u), 0.15 * (0.7 + 0.3 * k), a, i % 2 || k < 1 ? col : '#171b30', G); } }); for (const [x, v, a] of [[-0.06, 0, -1.9], [0.06, 0, -1.24], [0, 0.03, -PI / 2]] as const) plume(p, x, y + 0.1 + v, 0.2, 0.1, a, '#37548a', G); },
    nose: (p, f) => { mirror(p, () => { for (let i = 0; i < 5; i++) plume(p, 0.2, 0.4, 0.8, 0.13, -0.3 + i * 0.14, i % 2 ? B : A, G); }); void f; },
  };
})();

/* ── Crane ── */
/** A red-crowned crane on the wing, going towards -x. About two units from beak to toe. `lift`: how far back its wings are laid. */
function bird(p: Pen, x: number, y: number, s: number, turn = 0, lift = 0): void { p.at(x, y, s, turn, () => { const L = '#1f2a4c', W = '#fffdf4', SH = '#c9d6e4', o = { ink: L, w: 0.013, shake: 0.004 };
  const quill = (u: number, v: number, l: number, w: number, a: number, col: string): void => { p.at(u, v, 1, a, () => { p.fill(col, curve([[0, w * 0.34], [l * 0.5, w * 0.5], [l * 0.9, w * 0.3], [l, 0], [l * 0.8, -w * 0.42], [l * 0.4, -w * 0.46], [0, -w * 0.3]]), o); }); };
  /** Shoulder, elbow, wrist; black feathers along the arm, long white ones fanned from the hand, and a soft white arm over them. */
  const wing = (u: number, v: number, a: number, k: number, far: boolean): void => { p.at(u, v, k, a - lift, () => { const arm: Pt[] = [[0, 0], [-0.16, 0.3], [-0.06, 0.62], [0.06, 0.8]], q = curve(arm), hand = arm[3]!; for (let i = 0; i < 8; i++) { const c = q[Math.round((i / 7) * (q.length - 1) * 0.86)]!; quill(c[0], c[1], 0.5 + 0.05 * i, 0.15, -0.16 + i * 0.1, L); } for (let i = 0; i < 7; i++) quill(hand[0] - 0.02 * i, hand[1] - 0.04 + 0.01 * i, 0.5 + 0.06 * i - (i > 5 ? 0.08 : 0), 0.13, 0.62 + i * 0.15, far ? SH : W); for (let i = 0; i < 7; i++) { const c = q[Math.round((i / 6) * (q.length - 1))]!; quill(c[0] - 0.05, c[1], 0.3, 0.15, 0.06 + i * 0.13, far ? SH : i % 2 ? '#e9eef0' : W); } p.pull(far ? SH : W, arm.map(([a, b]) => [a + 0.02, b] as Pt), [0.2, 0.17, 0.12, 0.05], { round: true }); p.pull(L, arm.map(([a, b]) => [a - 0.06, b] as Pt), [0.01, 0.022, 0.02, 0.01], { shake: 0.002 }); }); };
  for (const k of [0, 1]) p.pull(L, [[0.34, -0.06 - k * 0.03], [0.8, -0.1 - k * 0.05], [1.16, -0.06 - k * 0.07]], [0.03, 0.022, 0.016], { shake: 0.002 });
  wing(-0.16, 0.05, 0.62, 0.92, true); for (const k of [0, 1, 2]) quill(0.26, -0.02, 0.36, 0.12, -0.24 + k * 0.16, L);
  p.pull(L, [[-0.22, 0.02], [-0.52, 0.02], [-0.74, 0.12], [-0.96, 0.13]], [0.17, 0.09, 0.07, 0.07], o); p.fill(W, [[-0.34, 0.04], [-0.16, 0.13], [0.2, 0.1], [0.44, -0.02], [0.16, -0.14], [-0.16, -0.13]], { soft: true, ...o }); p.fill(W, [[-0.9, 0.17], [-1.0, 0.19], [-1.07, 0.13], [-1.02, 0.08], [-0.88, 0.1]], { soft: true, ...o }); p.fill('#d8301f', [[-0.93, 0.18], [-1.0, 0.205], [-1.05, 0.165], [-0.98, 0.15]], { soft: true }); p.fill('#b9a05e', [[-1.04, 0.15], [-1.28, 0.1], [-1.05, 0.1]], { ink: L, w: 0.008 }); p.dot(L, -1.0, 0.135, 0.012, { shake: 0 });
  wing(0.02, 0.04, -0.12, 1.05, false); }); }
/** Only its head and neck, for where there's no room for the rest. About one unit tall, its middle at (x, y). */
function craneHead(p: Pen, x: number, y: number, s: number): void { p.at(x, y, s, 0, () => { const L = '#141a33', o = { ink: '#f3ead0', w: 0.022, shake: 0.006 };
  p.pull(L, [[0.62, -0.62], [0.3, -0.42], [0.34, -0.12], [0.44, 0.12], [0.3, 0.3], [0.1, 0.3]], [0.4, 0.26, 0.2, 0.19, 0.22, 0.2], o); p.pull('#fffdf4', [[0.6, -0.5], [0.45, -0.2], [0.5, 0.1], [0.34, 0.33], [0.12, 0.3]], [0.16, 0.08, 0.09, 0.13, 0.05]);
  p.fill('#dcb45c', [[-0.1, 0.38], [-0.86, 0.1], [-0.08, 0.17]], { ink: L, w: 0.018 }); p.pull(L, [[-0.7, 0.135], [-0.08, 0.27]], [0.01, 0.022], { shake: 0 }); p.fill('#fffdf4', [[-0.14, 0.28], [0, 0.44], [0.24, 0.46], [0.36, 0.3], [0.16, 0.16], [-0.08, 0.17]], { soft: true }); p.fill('#dc2c1c', [[-0.08, 0.38], [0.02, 0.52], [0.22, 0.53], [0.3, 0.42], [0.1, 0.38]], { soft: true }); p.dot(L, 0.05, 0.3, 0.032, { shake: 0 }); }); }
const crane: Design = (() => {
  const N = '#233a72', G = '#d9aa48', PALE = '#f2d993', SKY2 = '#9dbfd3';
  /** Mist as screens have it: flat gold bars with round ends. */
  const haze = (p: Pen, x: number, y: number, l: number, h: number, col = G): void => { p.pull(col, [[x - l / 2, y], [x + l / 2, y]], h, { round: true, shake: 0.003 }); p.pull(col, [[x - l * 0.1, y + h * 0.9], [x + l * 0.34, y + h * 0.9]], h * 0.9, { round: true, shake: 0.003 }); p.pull(PALE, [[x - l * 0.4, y + h * 0.22], [x + l * 0.06, y + h * 0.22]], h * 0.12, { round: true, shake: 0 }); };
  const flakes = (p: Pen, n: number, at: () => Pt): void => { for (let i = 0; i < n; i++) { const [x, y] = at(), s = p.some(0.008, 0.022); p.at(x, y, 1, p.some(0, 3), () => p.box(i % 3 ? G : PALE, -s, -s * 0.7, s, s * 0.7, { shake: 0.002 })); } };
  return {
    side: (p, f) => { const t = f.belt, a = f.zf + f.r, E = f.end + 0.1, L = f.nose - 0.1; p.fill(N, [...curve([[L, 0.3], [f.zf, 0.38], [a + 0.5, 0.44], [f.zr - 0.5, t - 0.28], [f.zr + 0.1, t - 0.02], [E, t + 0.2]]), [E, 0], [L, 0]]); p.pull(SKY2, [[L, 0.33], [f.zf, 0.41], [a + 0.5, 0.47], [f.zr - 0.5, t - 0.25], [f.zr + 0.1, t + 0.01], [E, t + 0.23]], [0.03, 0.02, 0.035, 0.02]); flakes(p, 40, () => [p.some(a, E), p.some(0.28, t)]); haze(p, f.zr + 0.5, 0.5, 0.7, 0.07); haze(p, a + 0.42, 0.285, 0.8, 0.055); haze(p, f.nose + 0.4, 0.54, 0.5, 0.05); bird(p, (a + f.zr) / 2 - 0.2, t - 0.38, 0.58, -0.03, 0.62); },
    top: (p, f) => { const e = -f.end, h = -f.screen, n = -f.nose, r = -(f.roof0 + f.roof1) / 2; p.fill(N, [[-1.1, e - 0.1], [1.1, e - 0.1], ...curve([[1.1, e + 0.5], [0.3, e + 0.3], [-0.3, e + 0.42], [-1.1, e + 0.24]])]); flakes(p, 26, () => [p.some(-0.85, 0.85), p.some(e, e + 0.6)]); haze(p, 0.4, e + 0.22, 0.6, 0.07); bird(p, -0.02, r - 0.16, 0.44, -0.1, 0.2); if (!f.van) p.at(0, 0, 1, PI, () => { const m = -(h + n) / 2; p.fill(N, [[-1.1, f.nose * 1 + 0], [1.1, f.nose], ...curve([[1.1, f.nose + 0.5], [0, f.nose + 0.28], [-1.1, f.nose + 0.44]])].map(([x, y]) => [x!, y!] as Pt)); flakes(p, 20, () => [p.some(-0.8, 0.8), p.some(f.nose + 0.1, f.screen)]); bird(p, -0.02, m - 0.2, 0.62, 0.06, 0.4); }); },
    tail: (p, f) => { const y = f.lampLow, t = f.belt; p.box(N, -1.1, 0, 1.1, y - 0.03); p.pull(SKY2, [[-1.1, y - 0.03], [1.1, y - 0.03]], 0.022); flakes(p, 26, () => [p.some(-0.9, 0.9), p.some(0.27, t + 0.05)]); haze(p, -0.62, y - 0.17, 0.5, 0.055); haze(p, 0.66, 0.32, 0.5, 0.05); const q = middle(f); if (q.between && q.w > 0.85) bird(p, -0.05, y + 0.02, min(0.42, q.w * 0.46), 0.08, 0.7); else if (q.between) craneHead(p, 0.02, q.y + 0.01, min(0.3, q.w * 0.62)); else bird(p, 0.56, y - 0.16, 0.28, 0.1, 0.6); },
    nose: (p) => { p.box(N, -1, 0, 1, 0.42); haze(p, 0.4, 0.34, 0.6, 0.05); },
  };
})();

/* ── Monster patrol ── */
const squad: Design = (() => {
  const R = '#d9281d', B = '#1d3f93', K = '#1a1b2a', W2 = '#f7f5ee', G = '#f1b52c';
  /** The squad's wings: ours. A star with a comet's tail, a wing on either side. */
  const wings = (p: Pen, x: number, y: number, s: number, turn = 0): void => { p.at(x, y, s, turn, () => { mirror(p, () => { for (const [i, l] of [1, 0.84, 0.62].entries()) p.fill(i % 2 ? W2 : G, [[0.24, 0.2 - i * 0.2], [l, 0.32 - i * 0.2], [l - 0.16, 0.14 - i * 0.2], [0.24, 0.02 - i * 0.2]], { ink: K, w: 0.028, shake: 0.006 }); }); p.dot(B, 0, 0, 0.36, { ink: K, w: 0.035 }); p.ring(W2, 0, 0, 0.29, 0.04); star(p, 0, -0.01, 0.23, 0, G); }); };
  /** Arrows pointing to -x from `b`. */
  const dart = (p: Pen, x0: number, x1: number, y: number, h: number, col: string): void => { p.fill(col, [[x0, y], [x0 + h * 1.5, y + h], [x0 + h * 1.5, y + h * 0.42], [x1, y + h * 0.42], [x1 + h * 0.5, y], [x1, y - h * 0.42], [x0 + h * 1.5, y - h * 0.42], [x0 + h * 1.5, y - h]], { shake: 0.004 }); };
  return {
    side: (p, f) => { const t = f.belt, a = f.zf + f.r, E = f.end + 0.2, y = (t + 0.3) / 2 - 0.02; p.box(K, f.nose - 0.1, 0, E, 0.26); dart(p, f.nose + 0.26, E, y, 0.23, W2); dart(p, f.nose + 0.34, E, y, 0.18, R); p.fill(B, [[f.zr - 0.9, y - 0.13], [f.zr - 0.62, y + 0.02], [f.zr - 0.9, y + 0.14], [E, y + 0.14], [E, y - 0.13]].map(([u, v]) => [u!, v!] as Pt)); p.fill(W2, [[f.zr - 1.0, y - 0.13], [f.zr - 0.72, y + 0.02], [f.zr - 1.0, y + 0.14], [f.zr - 0.92, y + 0.14], [f.zr - 0.64, y + 0.02], [f.zr - 0.92, y - 0.13]]); p.text('怪獣係', a + 0.34, y, 0.145, W2, { max: 0.5 }); wings(p, f.zr + f.r + 0.16, t - 0.13, 0.2); },
    top: (p, f) => { const e = -f.end, n = -f.nose, r = -(f.roof0 + f.roof1) / 2; p.at(0, 0, 1, -PI / 2, () => { const go = (x0: number, x1: number, h: number): void => { dart(p, x0, x1, 0, h * 1.14, W2); dart(p, x0 + 0.05, x1, 0, h, R); }; if (!f.van) go(f.nose + 0.1, f.screen + 0.2, 0.42); go(f.deck - 0.1, f.end + 0.2, 0.36); }); p.box(B, -1.1, e - 0.1, -0.62, n + 0.1); p.box(B, 0.62, e - 0.1, 1.1, n + 0.1); p.box(W2, -0.61, e - 0.1, -0.58, n + 0.1); p.box(W2, 0.58, e - 0.1, 0.61, n + 0.1); wings(p, 0, r, 0.5); },
    tail: (p, f) => { const y = f.lampLow, t = f.belt, q = middle(f); p.box(K, -1.1, 0, 1.1, 0.28); mirror(p, () => { p.fill(W2, [[1.1, 0.26], [1.1, y + 0.05], [0.44, t + 0.04], [0, t + 0.3], [0, t + 0.02], [0.36, 0.26]]); p.fill(R, [[1.1, 0.26], [1.1, y - 0.02], [0.44, t - 0.03], [0, t + 0.24], [0, t + 0.06], [0.44, 0.26]]); p.fill(B, [[0.3, 0.26], [0, y + 0.04], [0, 0.26]]); }); wings(p, 0, q.between ? q.y : t + 0.02, q.between ? min(0.3, q.w * 0.42) : 0.15); p.text('怪獣係', 0.66, y - 0.14, 0.13, W2, { max: 0.44 }); p.text('3', -0.66, y - 0.14, 0.17, W2); },
    nose: (p, f) => { p.box(R, -1, 0.2, 1, 0.36); p.box(W2, -1, 0.36, 1, 0.385); void f; },
  };
})();

/* ── Sunset stripes ── */
const retro: Design = (() => {
  const C = ['#f9c63a', '#f28a26', '#dd4a21', '#9c2318'] as const;
  /** Four stripes side by side along some points, the brightest on the left of the way they go. */
  const four = (p: Pen, pts: readonly Pt[], w: number): void => { const q = curve(pts, false, 14), n = q.length; C.forEach((col, k) => { const off = (1.5 - k) * w * 1.16; p.pull(col, q.filter((_, i) => i % 3 === 0 || i === n - 1).map((_, j, all) => { const i = j === all.length - 1 ? n - 1 : j * 3, a = q[max(0, i - 1)]!, b = q[min(n - 1, i + 1)]!, l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [q[i]![0] - ((b[1] - a[1]) / l) * off, q[i]![1] + ((b[0] - a[0]) / l) * off] as Pt; }), w, { shake: 0.003 }); }); };
  const bear = (p: Pen, x: number, y: number, s: number, col: string, hole: string): void => { p.at(x, y, s, 0, () => { mirror(p, () => { p.dot(col, 0.56, 0.56, 0.3); p.dot(hole, 0.56, 0.56, 0.14); }); p.oval(col, 0, 0, 0.84, 0.72); p.oval(hole, 0, -0.24, 0.36, 0.28); p.oval(col, 0, -0.12, 0.14, 0.1); mirror(p, () => p.dot(hole, 0.34, 0.12, 0.08)); p.pull(col, [[0, -0.16], [0, -0.3]], 0.05); }); };
  return {
    side: (p, f) => { const t = f.belt, a = f.zf + f.r; four(p, [[f.nose - 0.2, t - 0.2], [f.zf + 0.1, t - 0.2], [a + 0.2, t - 0.24], [a + 0.62, 0.5], [a + 1.0, 0.44], [f.zr - 0.5, 0.48], [f.zr - 0.12, t - 0.16], [f.zr + 0.4, t - 0.1], [f.end + 0.2, t - 0.1]], 0.058); p.text('熊', a + 0.16, 0.4, 0.2, CREAM); },
    top: (p, f) => { const e = -f.end, r = -(f.roof0 + f.roof1) / 2; four(p, [[-1.1, e + 0.16], [-0.3, e + 0.16], [0.1, e + 0.34], [0.4, e + 0.7], [0.42, r]], 0.085); four(p, [[0.42, r - 0.1], [0.42, -f.roof0 + 0.3]], 0.085); if (!f.van) four(p, [[0.42, -f.screen - 0.1], [0.42, -f.screen + 0.4], [0.2, -f.nose - 0.42], [-0.3, -f.nose - 0.22], [-1.1, -f.nose - 0.2]], 0.085); },
    tail: (p, f) => { const y = f.lampLow, t = f.belt, q = middle(f); if (q.between) { four(p, [[-1.1, t - 0.08], [-0.66, t - 0.1], [-0.4, y + 0.0], [-0.1, y - 0.13], [0.3, y - 0.13], [1.1, y - 0.13]], 0.05); p.text('熊', 0.02, f.lampTop - 0.03, min(0.19, q.w * 0.4), CREAM); } else { four(p, [[-1.1, y - 0.13], [0, y - 0.13], [1.1, y - 0.13]], 0.05); p.text('熊', 0, f.lampTop + 0.08, 0.12, CREAM); } bear(p, 0.62, f.lampTop + 0.08, 0.075, CREAM, INK); },
    nose: (p, f) => { four(p, [[1.1, f.head[1]! - 0.2], [-1.1, f.head[1]! - 0.2]], 0.045); },
  };
})();

/* ── Decorated truck ── */
function peony(p: Pen, x: number, y: number, s: number, turn: number, col: readonly [string, string, string]): void { p.at(x, y, s, turn, () => { const o = { ink: '#3b0b1c', w: 0.022, shake: 0.008 };
  for (const a of [0.5, 2.4, 4.3]) p.at(0, 0, 1, a, () => { p.fill('#2f7d57', [[0.5, 0.24], [0.95, 0.3], [1.34, 0], [0.95, -0.3], [0.5, -0.24]], { soft: true, ink: '#12301f', w: 0.02 }); p.pull('#8cc08a', [[0.6, 0], [1.2, 0]], [0.03, 0.01]); });
  for (const [r, n, w, c, o0] of [[0.66, 8, 0.42, col[0], 0], [0.44, 7, 0.34, col[1], 0.4], [0.22, 5, 0.26, col[2], 0.1]] as const) for (let i = 0; i < n; i++) p.at(0, 0, 1, o0 + (i * TAU) / n, () => p.fill(c, [[r - w * 0.8, 0.14], [r, w * 0.72], [r + w * 0.6, w * 0.44], [r + w * 0.46, 0], [r + w * 0.6, -w * 0.44], [r, -w * 0.72], [r - w * 0.8, -0.14]], { soft: true, ...o })); p.dot(GOLD, 0, 0, 0.13, o); for (let i = 0; i < 5; i++) { const [u, v] = polar(0, 0, 0.07, i * 1.26); p.dot('#fbe08a', u, v, 0.028, { shake: 0 }); } }); }
const deko: Design = (() => {
  const LIT = ['#ffe45c', '#ff5b47', '#7dffb6', '#ffb02e', '#7ad9ff'] as const, RED3 = ['#a81c34', '#d8364f', '#f27c86'] as const, PINK3 = ['#c9517f', '#ec87a6', '#fbd0d4'] as const, DK = '#7a4d12';
  const bulbs = (p: Pen, x0: number, x1: number, y: number, step: number, r: number): void => { p.pull('#d9a23a', [[x0, y], [x1, y]], r * 3.1, { ink: '#2a1a10', w: 0.006, shake: 0.002 }); const n = Math.round((x1 - x0) / step); for (let i = 0; i < n; i++) { const x = x0 + ((i + 0.5) * (x1 - x0)) / n; p.dot('#3a1d12', x, y, r * 1.24, { shake: 0 }); p.dot(LIT[i % LIT.length]!, x, y, r, { shake: 0 }); p.dot('#ffffff', x - r * 0.25, y + r * 0.25, r * 0.34, { shake: 0 }); } };
  const sea = (p: Pen, x0: number, x1: number, y: number): void => { swell(p, x0, x1, y, 0.08, Math.round((x1 - x0) / 0.5), SEA, 0); swell(p, x0, x1, y - 0.13, 0.06, Math.round((x1 - x0) / 0.4), INDIGO, 0); };
  const gold = (p: Pen, t: string, x: number, y: number, h: number, w: number): void => { p.text(t, x + 0.012, y - 0.016, h, DK, { max: w, edge: '#1c0f14', w: 0.02 }); p.text(t, x, y, h, '#f7cf58', { max: w, edge: '#1c0f14', w: 0.006 }); };
  return {
    glow: 1.3, lamps: true,
    side: (p, f) => { const a = f.zf + f.r, b = f.zr - f.r, t = f.belt, L = f.nose - 0.1, E = f.end + 0.1; sea(p, L, E, 0.42); breaker(p, f.zr + 0.5, 0.34, (t - 0.3) * 0.72); peony(p, a + 0.16, t - 0.27, 0.23, 0.2, RED3); peony(p, a + 0.46, t - 0.44, 0.15, 1, PINK3); peony(p, b + 0.2, t - 0.2, 0.17, 0.7, PINK3); gold(p, '大黒丸', (a + b) / 2 + 0.24, t - 0.26, 0.26, b - a - 0.72); bulbs(p, a, b, 0.26, 0.115, 0.028); bulbs(p, L, E, t - 0.02, 0.13, 0.023); },
    top: (p, f) => { const e = -f.end, r = -(f.roof0 + f.roof1) / 2; for (let i = 0; i < 3; i++) p.at(0, e + 0.34 - i * 0.16, 1, 0, () => swell(p, -1.1, 1.1, 0, 0.08, 4, i % 2 ? SEA : INDIGO, -0.3)); bulbs(p, -0.85, 0.85, e + 0.03, 0.11, 0.022); peony(p, 0, r, 0.32, 0.2, RED3); peony(p, -0.42, r + 0.24, 0.18, 0.2, PINK3); peony(p, 0.42, r - 0.24, 0.18, 0.9, PINK3); if (!f.van) { const m = -(f.nose + f.screen) / 2; peony(p, 0.3, m, 0.3, 0.2, RED3); peony(p, -0.3, m + 0.1, 0.22, 0.2, PINK3); } },
    tail: (p, f) => { const y = f.lampLow, t = f.van ? max(f.belt - 0.08, f.lampTop + 0.16) : f.belt + 0.04, q = middle(f); sea(p, -1.1, 1.1, y - 0.1); peony(p, -0.6, y - 0.06, 0.2, 0.3, RED3); peony(p, 0.6, y - 0.06, 0.2, 0.8, RED3); peony(p, -0.32, y - 0.15, 0.12, 0.1, PINK3); peony(p, 0.32, y - 0.15, 0.12, 0.5, PINK3); const w = q.between ? q.w - 0.06 : 0.6; if (q.between) gold(p, '大黒丸', 0, (y + t) / 2 - 0.02, min(0.24, t - y - 0.06), w); bulbs(p, -0.86, 0.86, t, 0.108, 0.029); bulbs(p, -0.86, 0.86, 0.29, 0.108, 0.027); if (f.van) { p.text('夜露死苦', 0, t + 0.09, 0.11, '#f7cf58', { max: 0.8, edge: '#1c0f14', w: 0.01 }); } },
    nose: (p, f) => { sea(p, -1.1, 1.1, 0.42); bulbs(p, -0.85, 0.85, f.head[1]! + 0.13, 0.1, 0.022); if (f.van) gold(p, '大黒丸', 0, f.head[1]! + 0.26, 0.15, 0.7); },
  };
})();

/* ── Getaway ── */
const notes: Design = (() => {
  const G1 = '#a9cf9b', G2 = '#5f9a72', D = '#1d4a3c', P1 = '#f2e4b4';
  const mouse = (p: Pen, x: number, y: number, s: number, col: string, hole: string): void => { p.at(x, y, s, 0, () => { mirror(p, () => { p.dot(col, 0.6, 0.56, 0.44); p.dot(hole, 0.6, 0.56, 0.24); }); p.fill(col, [[-0.6, 0.3], [0, 0.56], [0.6, 0.3], [0.44, -0.3], [0, -0.74], [-0.44, -0.3]], { soft: true }); mirror(p, () => p.dot(hole, 0.24, 0.04, 0.1)); p.dot(hole, 0, -0.56, 0.12); }); };
  /** A made-up banknote, bent by the wind. One unit long. */
  const note = (p: Pen, x: number, y: number, s: number, a: number, k: number): void => { p.at(x, y, s, a, () => { const b = k % 2 ? 0.09 : -0.07, edge = (v: number): Pt[] => [[-0.5, v], [-0.25, v + b], [0, v], [0.25, v - b], [0.5, v]], q = [...curve(edge(0.25)), ...curve(edge(-0.25)).reverse()], c = k % 3 === 0 ? P1 : G1; p.fill(c, q, { ink: D, w: 0.022, shake: 0.004 }); p.pull(G2, edge(0.17), 0.022); p.pull(G2, edge(-0.17), 0.022); p.dot(G2, 0, 0, 0.14); mouse(p, 0, -0.01, 0.1, c, D); p.text('千', -0.33, b * 0.7, 0.16, D); p.text('千', 0.33, -b * 0.7, 0.16, D); }); };
  const gust = (p: Pen, n: number, at: (i: number) => readonly [number, number, number]): void => { for (let i = 0; i < n; i++) { const [x, y, s] = at(i); note(p, x, y, s, p.some(-0.9, 0.9) + (i % 4 === 0 ? 1.2 : 0), i); } };
  return {
    side: (p, f) => { const t = f.belt, L = f.end - f.zf; for (const [y, l] of [[t - 0.1, 0.8], [0.56, 1.1], [0.4, 0.7]] as const) p.pull('#fff6d2', [[f.zf + 0.4, y - 0.02], [f.zf + 0.4 + l * 0.6, y + 0.02], [f.zf + 0.4 + l * 1.5, y - 0.03]], [0.003, 0.024, 0.003]); gust(p, 15, (i) => { const u = 1 - (i / 15) ** 1.3; return [f.zf + 0.55 + L * u * 0.86, 0.34 + (t - 0.42) * ((i * 0.618) % 1), 0.24 + 0.2 * u]; }); },
    top: (p, f) => { const e = -f.end, L = f.end - f.nose; gust(p, 17, (i) => [(((i * 0.618) % 1) - 0.5) * 1.5, e + 0.1 + L * 0.74 * (i / 17) ** 1.5, 0.46 - 0.012 * i]); },
    tail: (p, f) => { const y = f.lampLow, t = f.belt; gust(p, 12, (i) => [(i % 2 ? 1 : -1) * (0.34 + 0.58 * ((i * 0.618) % 1)), 0.34 + (t - 0.32) * ((i * 0.38) % 1), 0.4]); const m = middle(f), c = m.between ? m.y - 0.03 : y - 0.07, s = m.between ? min(0.3, m.w * 0.5) : 0.22; // The sack they're coming out of.
      p.at(0, c, s, 0, () => { const o = { ink: '#3a2415', w: 0.035, shake: 0.008 }; p.fill('#d9b878', [[-0.16, 0.42], [-0.34, 0.66], [0, 0.58], [0.34, 0.66], [0.16, 0.42]], { soft: true, ...o }); p.fill('#c89a56', [[-0.18, 0.42], [0.18, 0.42], [0.6, -0.1], [0.56, -0.56], [0, -0.66], [-0.56, -0.56], [-0.6, -0.1]], { soft: true, ...o }); p.pull('#8a5a2a', [[-0.2, 0.42], [0.2, 0.42]], 0.1, { round: true, ...o }); p.dot(CREAM, 0, -0.16, 0.34, { ink: '#3a2415', w: 0.02 }); mouse(p, 0, -0.18, 0.26, '#4a3324', CREAM); }); },
    nose: (p, f) => { mouse(p, 0, f.head[1]!, 0.1, D, '#f2d27a'); },
  };
})();

/* ── Comic book ── */
const pop: Design = (() => {
  const H = '#e3256f', C = '#2fbfe6', Y = '#ffdf3d', K = '#1a1420', PALE = '#ffd3e2';
  const burst = (p: Pen, x: number, y: number, a: number, b: number, n: number, col: string, turn = 0, w = 0.016): void => { const q: Pt[] = []; for (let i = 0; i < n * 2; i++) { const t = turn + (i * PI) / n, r = i % 2 ? 0.64 : 0.88 + 0.24 * (((i * 5) % 7) / 6); q.push([x + cos(t) * a * r, y + sin(t) * b * r]); } p.fill(col, q, { ink: K, w, shake: 0.003 }); };
  /** Printer's dots, smaller the further they are from where they start. */
  const dots = (p: Pen, x0: number, x1: number, y0: number, y1: number, s: number, big: (x: number, y: number) => number, col: string): void => { for (let j = 0, y = y0; y < y1; j++, y += s * 0.8) for (let x = x0 + (j % 2 ? s / 2 : 0); x < x1; x += s) { const r = big(x, y) * s * 0.56; if (r > 0.005) p.dot(col, x, y, r, { shake: 0 }); } };
  const word = (p: Pen, t: string, x: number, y: number, h: number, w: number, turn: number, col = Y): void => { p.text(t, x + h * 0.07, y - h * 0.08, h, K, { turn, lean: 0.16, max: w, edge: K, w: h * 0.1 }); p.text(t, x, y, h, col, { turn, lean: 0.16, max: w, edge: K, w: h * 0.07 }); };
  return {
    side: (p, f) => { const t = f.belt, a = f.zf + f.r, b = f.zr - f.r, E = f.end + 0.1; p.fill(H, [[b - 0.5, 0], [E, 0], [E, t + 0.3], [b + 0.26, t + 0.3]]); dots(p, f.nose, b + 0.2, 0.24, t + 0.04, 0.075, (x) => max(0, min(1, (x - f.zf) / (b - f.zf))) * 0.95, H); dots(p, b, E, 0.24, t + 0.04, 0.09, (x) => max(0, min(1, (x - b - 0.1) / (E - b))) * 0.8, PALE);
      const m = (a + b) / 2 + 0.06, r = (t - 0.24) / 2; burst(p, m, t - r, (b - a) * 0.5, r * 1.08, 11, '#ffffff', 0.1); burst(p, m, t - r, (b - a) * 0.4, r * 0.84, 11, C, 0.24, 0.01); word(p, 'ブーン', m, t - r, r * 0.84, (b - a) * 0.52, 0.06); p.pull(K, [[b + 0.3, t - 0.14], [E, t - 0.1]], [0.003, 0.03]); p.pull(K, [[b + 0.5, t - 0.22], [E, t - 0.2]], [0.003, 0.02]); },
    top: (p, f) => { const e = -f.end, h = -f.screen, n = -f.nose, r = -(f.roof0 + f.roof1) / 2; dots(p, -0.95, 0.95, e, e + 1.1, 0.1, (_, y) => 1 - (y - e) / 1.1, H); star(p, 0, r, 0.34, 0.1, Y, { ink: K, w: 0.02 }); if (!f.van) { dots(p, -0.95, 0.95, h, n, 0.1, (_, y) => (n - y) / (n - h), H); const m = (h + n) / 2; burst(p, 0, m, 0.72, (n - h) * 0.46, 12, Y, 0.1); burst(p, 0, m, 0.56, (n - h) * 0.34, 12, '#ffffff', 0.2, 0.01); word(p, 'ドン', 0, m, 0.32, 0.7, PI, H); } },
    tail: (p, f) => { const y = f.lampLow, t = f.belt; p.box(H, -1.1, 0, 1.1, y - 0.04); dots(p, -0.95, 0.95, y - 0.04, t + 0.1, 0.07, (_, v) => max(0, 1 - (v - y + 0.04) / (t - y + 0.14)) * 0.95, H); dots(p, -0.95, 0.95, 0.24, y - 0.05, 0.075, (_, v) => max(0, 1 - (v - 0.24) / (y - 0.29)) * 0.8, PALE); const q = middle(f);
      if (q.between) { burst(p, 0, q.y, q.w * 0.56, max(0.14, (f.lampTop - y) * 0.95), 11, Y, 0.1, 0.014); word(p, 'ドン', 0, q.y, min(0.19, q.w * 0.34), q.w * 0.66, 0.06, '#ffffff'); burst(p, 0.64, y - 0.14, 0.2, 0.11, 9, C, 0.2, 0.012); } else { burst(p, 0.6, y - 0.13, 0.36, 0.155, 11, Y, 0.1, 0.014); word(p, 'ドン', 0.6, y - 0.13, 0.15, 0.36, 0.06, '#ffffff'); burst(p, -0.62, y - 0.13, 0.26, 0.13, 10, C, 0.2, 0.012); star(p, -0.62, y - 0.13, 0.08, 0.1, '#ffffff', { ink: K, w: 0.01 }); } },
    nose: (p, f) => { dots(p, -1, 1, 0.2, f.belt, 0.08, (_, y) => max(0, 1 - (y - 0.2) / 0.5), H); },
  };
})();

/* ── Tokyo nights ── */
const nights: Design = (() => {
  const D = '#0c1230', D2 = '#1a2352', M = '#ff3d9a', C = '#35e0ff', Y = '#ffe08a', O = '#ff8a3d';
  const city = (p: Pen, x0: number, x1: number, low: number, top: (t: number) => number, n: number, col: string, lit: number): void => { let x = x0; for (let i = 0; x < x1; i++) { const w = ((x1 - x0) / n) * p.some(0.7, 1.35), h = top((x - x0) / (x1 - x0)) * p.some(0.55, 1), y = low + h; p.box(col, x, low - 0.3, x + w + 0.004, y, { shake: 0.002 }); if (i % 4 === 1) p.pull(col, [[x + w / 2, y], [x + w / 2, y + 0.06]], 0.01); const s = 0.03; for (let v = y - 0.03; v > low - 0.05; v -= s) for (let u = x + 0.022; u < x + w - 0.014; u += s * 0.86) if (p.some(0, 1) < lit) p.box(p.some(0, 1) < 0.16 ? C : Y, u - 0.007, v - 0.009, u + 0.007, v + 0.009, { shake: 0 }); x += w; } };
  const sign = (p: Pen, t: string, x: number, y: number, h: number, col: string): void => { const n = [...t].length; p.box('#140d28', x - h * 0.66, y - h * (n * 1.02 + 0.12), x + h * 0.66, y + h * 0.14, { ink: col, w: 0.008 }); p.column(t, x, y - h * 0.5, h * 0.94, col); };
  /** A lattice tower, lit from inside. */
  const tower = (p: Pen, x: number, y: number, h: number): void => { const w = h * 0.2; mirrorAt(p, x, () => p.pull(O, [[w, y], [w * 0.4, y + h * 0.4], [w * 0.14, y + h * 0.75], [0, y + h]], [0.026, 0.02, 0.012, 0.005], { shake: 0.001 })); for (const k of [0.16, 0.34, 0.52, 0.68]) { const u = w * (1 - k) ** 1.5; p.pull(O, [[x - u, y + h * k], [x + u, y + h * k]], 0.011, { shake: 0 }); } p.box('#fff0c0', x - w * 0.42, y + h * 0.46, x + w * 0.42, y + h * 0.5, { shake: 0.001 }); };
  const mirrorAt = (p: Pen, x: number, job: () => void): void => { p.at(x, 0, 1, 0, () => mirror(p, job)); };
  /** What the lights leave on a wet road, pulled sideways with a dry brush. */
  const wet = (p: Pen, x0: number, x1: number, y0: number, y1: number, n: number): void => { for (let i = 0; i < n; i++) { const y = y0 + ((y1 - y0) * (i + 0.5)) / n, a = p.some(x0, x1), l = p.some(0.2, 0.7); p.pull([M, C, O, '#7a5cff'][i % 4]!, [[a, y], [a + l / 2, y + 0.006], [a + l, y]], [0.002, p.some(0.014, 0.03), 0.002]); } };
  return {
    glow: 0.55, lamps: true,
    side: (p, f) => { const t = f.belt, L = f.nose - 0.1, E = f.end + 0.1, a = f.zf + f.r, b = f.zr - f.r, low = 0.42; for (let i = 0; i < 9; i++) p.pull(i % 2 ? '#7f2f9c' : '#c73a8c', [[a - 0.5 + i * 0.1, low + 0.02 + i * 0.045], [b, low + 0.06 + i * 0.05], [E, low + 0.04 + i * 0.05]], [0.003, 0.05, 0.05]); city(p, f.zf + 0.2, E, low, (u) => (t - low) * (0.5 + 0.6 * u), 17, D2, 0.2); city(p, f.zf - 0.2, E, low - 0.02, (u) => (t - low) * (0.16 + 0.6 * u), 20, D, 0.42); p.fill(D, [[L, 0], [E, 0], [E, low], [f.zf, low - 0.02], [L, 0.3]]); wet(p, f.nose, f.end - 0.3, 0.24, low - 0.03, 15); tower(p, b - 0.08, low, t - low + 0.02); sign(p, 'ラーメン', a + 0.8, t - 0.03, 0.082, M); sign(p, '酒', b + 0.34, t - 0.05, 0.13, C); },
    top: (p, f) => { const e = -f.end, r0 = -f.roof1, h = -f.screen, n = -f.nose; const view = (y: number, H: number, k: number): void => { city(p, -1, 1, y, () => H, 11, D2, 0.2); city(p, -1, 1, y - 0.02, () => H * 0.62, 13, D, 0.4); wet(p, -0.8, 0.5, y - 0.26, y - 0.04, k); }; p.box(D, -1.1, e - 0.2, 1.1, e + 0.24); view(e + 0.26, 0.34, 8); tower(p, 0.3, e + 0.26, 0.46); p.box(D, -0.9, r0 - 0.3, 0.9, r0 + 0.2); city(p, -0.9, 0.9, r0 + 0.2, () => 0.3, 9, D, 0.4); if (!f.van) p.at(0, 0, 1, PI, () => { const H = n - h; p.box(D, -1.1, -n - 0.1, 1.1, -n + H * 0.3); view(-n + H * 0.3, H * 0.42, 8); tower(p, -0.3, -n + H * 0.3, H * 0.6); }); },
    tail: (p, f) => { const y = f.lampLow, t = f.belt, low = y - 0.06; for (let i = 0; i < 6; i++) p.pull(i % 2 ? '#7f2f9c' : '#c73a8c', [[-1.1, low + i * 0.05], [0, low + 0.02 + i * 0.05], [1.1, low + i * 0.05]], 0.045); city(p, -1.02, 1.02, low, () => t - low + 0.1, 13, D2, 0.24); city(p, -1.02, 1.02, low, (u) => (t - low) * (0.34 + 0.5 * Math.abs(u - 0.5)), 15, D, 0.5); p.box(D, -1.1, 0, 1.1, low); wet(p, -0.9, 0.5, 0.25, low - 0.02, 12); const q = middle(f); if (q.between) { tower(p, 0, low, t - low + 0.08); if (q.w > 0.5) { sign(p, '酒', -q.w * 0.3, f.lampTop + 0.02, 0.11, C); sign(p, '夜', q.w * 0.3, f.lampTop + 0.02, 0.11, M); } } else { sign(p, '酒', -0.6, y - 0.04, 0.12, C); sign(p, '夜', 0.6, y - 0.04, 0.12, M); } },
    nose: (p) => { p.box(D, -1, 0, 1, 0.4); wet(p, -0.8, 0.5, 0.24, 0.4, 7); },
  };
})();

/* ── Blue streaks ── */
const streaks: Design = (() => {
  const B = '#1a45c4', L1 = '#58a6f5', N = '#101a44';
  /** A streak that breaks step twice on its way, like lightning lying down. Its point at x0, its tail at x1, `step` higher. */
  const streak = (p: Pen, col: string, x0: number, x1: number, y: number, h: number, step: number): void => { const L = x1 - x0, j = (0.1 + h * 0.5) / Math.abs(L), q = ([[0, 0, 0], [0.36, 0.06, 0.34], [0.36 - j, 0.36, 0.5], [0.7, 0.44, 0.7], [0.7 - j, 0.78, 0.86], [1, 0.9, 1]] as const).map(([u, v, w]) => [x0 + u * L, y + v * step, (w * h) / 2] as const); p.fill(col, [...q.map(([u, v, w]) => [u, v + w] as Pt), ...q.slice().reverse().map(([u, v, w]) => [u, v - w] as Pt)], { shake: 0.002 }); };
  return {
    side: (p, f) => { const t = f.belt, E = f.end + 0.2, n = f.nose; streak(p, N, f.zf + 0.1, E, 0.42, 0.3, t - 0.52); streak(p, B, n + 0.04, E, 0.5, 0.2, t - 0.58); streak(p, L1, f.zf + 0.6, E, 0.5, 0.07, t - 0.46); streak(p, WHITE, f.zf + 0.8, E, 0.42, 0.03, t - 0.46); streak(p, B, f.zf + f.r, E, 0.28, 0.1, 0.16); streak(p, L1, n + 0.2, f.zr, t - 0.2, 0.05, 0.14); },
    top: (p, f) => { const e = -f.end - 0.1, L = f.end - f.nose; p.at(0, 0, 1, PI / 2, () => { for (const [x, h, c, l, s] of [[-0.02, 0.44, N, 0.94, 0.42], [0.06, 0.32, B, 1, 0.4], [0.0, 0.08, L1, 0.84, 0.3], [0.1, 0.035, WHITE, 0.8, 0.42], [-0.44, 0.12, B, 0.66, -0.16], [-0.56, 0.05, L1, 0.56, -0.12]] as const) streak(p, c, e + L * l, e, x, h, s); }); },
    tail: (p, f) => { const y = f.lampLow, t = f.belt, d = t - y; streak(p, L1, 1.0, -1.1, t, 0.13, -0.05); streak(p, N, -1.08, 1.1, y - 0.19, 0.36, d + 0.1); streak(p, B, -1.05, 1.1, y - 0.15, 0.26, d + 0.08); streak(p, L1, -0.7, 1.1, y - 0.18, 0.09, 0.14); streak(p, WHITE, -0.84, 1.1, y - 0.12, 0.035, d + 0.05); streak(p, B, 0.9, -1.1, 0.33, 0.1, 0.06); },
    nose: (p) => { streak(p, B, -0.9, 1.1, 0.34, 0.16, 0.06); streak(p, L1, 0.8, -1.1, 0.42, 0.06, 0.02); },
  };
})();

/* ── Quarter mile ── */
/** A white tiger, roaring. Its face is about one unit wide. */
function tiger(p: Pen, x: number, y: number, s: number, turn = 0): void { p.at(x, y, s, turn, () => { const K = '#17131d', W = '#f7f2e6', SH = '#b9bfcc', o = { ink: K, w: 0.022, shake: 0.007 };
  for (const q of [-1, 1]) { p.fill(W, [[q * 0.26, 0.4], [q * 0.36, 0.68], [q * 0.56, 0.7], [q * 0.6, 0.36]], { soft: true, ...o }); p.fill('#5b4a58', [[q * 0.36, 0.44], [q * 0.42, 0.6], [q * 0.53, 0.56], [q * 0.52, 0.42]], { soft: true }); for (const [a, b] of [[0.8, 0.14], [0.86, -0.1], [0.78, -0.34], [0.62, -0.56]] as const) p.pull(W, [[q * 0.3, b * 0.6], [q * a * 0.72, b * 0.92], [q * a, b - 0.05]], [0.36, 0.22, 0.01], o); }
  p.fill(W, [[0, 0.52], [0.38, 0.48], [0.56, 0.2], [0.54, -0.16], [0.4, -0.5], [0.2, -0.68], [-0.2, -0.68], [-0.4, -0.5], [-0.54, -0.16], [-0.56, 0.2], [-0.38, 0.48]], { soft: true, ink: K, w: 0.006 });
  for (const q of [-1, 1]) { p.pull(K, [[q * 0.04, 0.4], [q * 0.2, 0.44], [q * 0.32, 0.36]], [0.07, 0.05, 0.004]); p.pull(K, [[q * 0.05, 0.27], [q * 0.17, 0.33], [q * 0.3, 0.27]], [0.06, 0.05, 0.004]); for (const [a, b, c, d] of [[0.62, 0.2, 0.38, 0.16], [0.68, 0.03, 0.42, 0.02], [0.68, -0.14, 0.42, -0.1], [0.62, -0.32, 0.42, -0.24]] as const) p.pull(K, [[q * a, b], [q * (a + c) * 0.5, (b + d) / 2 + 0.025], [q * c, d]], [0.075, 0.055, 0.004]);
    p.pull(K, [[q * 0.07, 0.02], [q * 0.2, 0.15], [q * 0.42, 0.22]], [0.06, 0.13, 0.01]); p.fill('#c9f03a', [[q * 0.1, 0.02], [q * 0.22, 0.1], [q * 0.37, 0.11], [q * 0.26, -0.01]], { ink: K, w: 0.014 }); p.dot(K, q * 0.235, 0.055, 0.032); p.pull(SH, [[q * 0.08, 0.0], [q * 0.13, -0.12], [q * 0.3, -0.2]], [0.01, 0.045, 0.01]); }
  p.pull(K, [[0, 0.5], [0, 0.36]], [0.06, 0.02]); p.fill('#e58a8e', [[-0.13, -0.08], [0.13, -0.08], [0.06, -0.19], [-0.06, -0.19]], { soft: true, ...o }); p.fill('#7c1520', [[-0.3, -0.24], [0, -0.21], [0.3, -0.24], [0.27, -0.52], [0.13, -0.64], [-0.13, -0.64], [-0.27, -0.52]], { soft: true, ...o }); p.fill('#e2606c', [[-0.13, -0.6], [0.13, -0.6], [0.09, -0.42], [-0.09, -0.42]], { soft: true });
  for (const q of [-1, 1]) { fang(p, q * 0.2, -0.24, 0.1, -0.22); fang(p, q * 0.15, -0.6, 0.08, 0.15); for (const k of [0, 1]) p.pull(W, [[q * 0.3, -0.18 - k * 0.07], [q * 0.66, -0.16 - k * 0.14], [q * 0.94, -0.24 - k * 0.2]], [0.012, 0.014, 0.004], { shake: 0.002 }); for (const u of [0.04, 0.1]) p.box(WHITE, q * u - 0.026, -0.3, q * u + 0.026, -0.24, { shake: 0.002 }); } }); }
const mural: Design = (() => {
  const K = '#15121c', LIME = '#b7e22c', DK = '#3e7a1e';
  const gash = (p: Pen, pts: readonly Pt[], w: number, hook = 0): void => { sickle(p, DK, pts.map(([x, y]) => [x + 0.015, y - 0.03] as Pt), w, hook); sickle(p, LIME, pts, w, hook); };
  return {
    side: (p, f) => { const t = f.belt, a = f.zf + f.r, b = f.zr - f.r, m = a + 0.5; p.fill(K, [...curve([[f.nose - 0.1, 0.3], [f.zf, 0.42], [a, t - 0.16], [a + 0.5, t + 0.05], [b, t - 0.04], [f.zr + 0.2, t - 0.1], [f.end + 0.1, t - 0.22]]), [f.end + 0.1, 0.4], [f.zr, 0.5], [b, 0.3], [b, 0], [f.nose - 0.1, 0]]);
      gash(p, [[f.end + 0.05, t - 0.06], [f.zr, t - 0.14], [b - 0.1, t - 0.1], [m + 0.3, t - 0.22]], 0.1, 0.24); gash(p, [[f.end, 0.5], [f.zr + 0.2, 0.62], [b - 0.1, 0.5], [m + 0.4, 0.42]], 0.09, -0.2); gash(p, [[b, 0.3], [(a + b) / 2, 0.27], [a + 0.1, 0.32], [f.zf + 0.2, 0.3]], 0.05); gash(p, [[f.zf + 0.1, t - 0.2], [f.zf - 0.1, t - 0.26], [f.nose + 0.1, 0.5]], 0.05); tiger(p, m + 0.02, t - 0.33, (t - 0.24) * 1.02, -0.06); p.text('402 M', b - 0.16, 0.64, 0.17, WHITE, { lean: 0.22, max: 0.5, edge: K, w: 0.016 }); },
    top: (p, f) => { const e = -f.end, h = -f.screen, n = -f.nose, r0 = -f.roof1, r1 = -f.roof0; p.fill(K, [[-1.1, e - 0.1], [1.1, e - 0.1], ...curve([[1.1, e + 0.6], [0.5, e + 0.3], [0, e + 0.46], [-0.5, e + 0.3], [-1.1, e + 0.6]])]); mirror(p, () => { gash(p, [[1, e + 0.1], [0.6, e + 0.16], [0.36, e + 0.44], [0.4, e + 0.8]], 0.12, -0.18); gash(p, [[0.06, r0], [0.34, (r0 + r1) / 2], [0.16, r1]], 0.1); }); if (!f.van) { mirror(p, () => { p.fill(K, [[0, n + 0.1], [1.1, n + 0.1], [1.1, n - 0.4], [0.6, h + 0.5], [0.3, h + 0.1], [0, h + 0.24]], { soft: false }); gash(p, [[1, n - 0.1], [0.72, n - 0.4], [0.56, h + 0.3], [0.66, h]], 0.1, 0.2); }); tiger(p, 0, (h + n) / 2 + 0.02, (n - h) * 0.72, PI); } },
    tail: (p, f) => { const y = f.lampLow, t = f.belt, q = middle(f); p.fill(K, curve([[-1.1, 0], [-1.1, y - 0.1], [-0.6, y - 0.04], [-0.3, f.lampTop + 0.02], [0, t + 0.08], [0.3, f.lampTop + 0.02], [0.6, y - 0.04], [1.1, y - 0.1], [1.1, 0]], true)); mirror(p, () => { gash(p, [[1.0, 0.44], [0.72, 0.42], [0.5, 0.5], [0.34, y + 0.02]], 0.09, 0.14); gash(p, [[0.98, 0.3], [0.7, 0.3], [0.44, 0.36]], 0.06); gash(p, [[1.02, t + 0.02], [0.7, t + 0.03], [0.4, t - 0.02]], 0.06); }); tiger(p, 0, q.between ? q.y + 0.02 : q.y + 0.04, q.between ? min(0.44, q.w * 0.8) : 0.3); },
    nose: (p) => { p.box(K, -1, 0, 1, 0.4); mirror(p, () => gash(p, [[0.95, 0.36], [0.5, 0.34], [0.16, 0.42]], 0.07)); },
  };
})();

/* ── Midnight blue ── */
const devil: Design = (() => {
  const S = '#cbd9f6', G = '#e0b65a';
  /** A line from a sword brush: a fat belly of paint where it lands, then thinner and thinner. */
  const line = (p: Pen, pts: readonly Pt[], w = 0.02, col = S): void => { p.pull(col, pts, [0.006, w, w * 0.8, w * 0.62, w * 0.55, 0.003], { shake: 0.0012 }); };
  const drop = (p: Pen, x: number, y: number, s: number, a: number, col = G): void => { p.at(x, y, s, a, () => p.fill(col, [[0, 0.5], [0.2, -0.1], [0, -0.34], [-0.2, -0.1]], { soft: true, shake: 0 })); };
  /** Scrolls that mirror each other, standing on (0, y), one unit tall: a flame with nothing in it. */
  const scroll = (p: Pen, y: number, s: number, w: number): void => { p.at(0, y, s, 0, () => { const k = w / s; mirror(p, () => { line(p, [[0, 0], [0.19, 0.2], [0.11, 0.5], [0.17, 0.74], [0.01, 1.1]], k); line(p, [[0.06, 0.02], [0.42, 0.08], [0.46, 0.36], [0.72, 0.66]], k); line(p, [[0.1, -0.02], [0.62, -0.04], [0.92, 0.2], [1.36, 0.22]], k); line(p, [[0.2, 0.26], [0.3, 0.5], [0.3, 0.84]], k * 0.8); }); drop(p, 0, 0.34, 0.2, 0); mirror(p, () => drop(p, 0.7, 0.24, 0.11, -0.9)); }); };
  return {
    side: (p, f) => { const t = f.belt, a = f.zf + f.r, b = f.zr - f.r; line(p, [[f.nose + 0.08, t - 0.24], [f.zf, t - 0.13], [a + 0.3, t - 0.12], [b, t - 0.1], [f.zr + 0.3, t - 0.08], [f.end - 0.04, t - 0.14]], 0.018);
      // Licks that peel off under it behind the front wheel, each longer than the last, and two more over the back one.
      for (const [x, l, d] of [[a - 0.06, 0.5, 0.2], [a + 0.16, 0.86, 0.28], [a + 0.46, 1.1, 0.24], [f.zr + 0.02, 0.5, 0.13]] as const) line(p, [[x, t - 0.125], [x + l * 0.3, t - 0.14 - d * 0.28], [x + l * 0.62, t - 0.13 - d], [x + l, t - 0.1 - d * 0.82]], 0.018); for (const [x, y] of [[a + 0.34, t - 0.42], [a + 0.86, t - 0.48]] as const) drop(p, x, y, 0.055, 1.2); line(p, [[a, 0.28], [(a + b) / 2, 0.265], [b, 0.28]], 0.013); },
    top: (p, f) => { const e = -f.end, h = -f.screen, n = -f.nose; scroll(p, e + 0.1, 0.5, 0.016); mirror(p, () => { line(p, [[0.14, e + 0.06], [0.5, e + 0.05], [0.74, e + 0.2], [0.72, e + 0.62]], 0.016); }); if (!f.van) { p.at(0, n - 0.08, 1, PI, () => scroll(p, 0, (n - h) * 0.72, 0.018)); mirror(p, () => line(p, [[0.2, n - 0.05], [0.5, n - 0.12], [0.62, n - 0.5], [0.6, h + 0.06]], 0.017)); } },
    tail: (p, f) => { const y = f.lampLow, t = f.belt, q = middle(f); mirror(p, () => { line(p, [[0.06, t + 0.0], [0.4, t + 0.005], [0.7, t - 0.01], [0.88, t - 0.1], [0.9, y]], 0.018); line(p, [[0.3, 0.44], [0.56, y - 0.15], [0.8, y - 0.07], [0.9, y - 0.2], [0.74, y - 0.24], [0.7, y - 0.15]], 0.018); line(p, [[0.3, 0.38], [0.6, 0.35], [0.92, 0.4]], 0.014); drop(p, 0.58, y - 0.09, 0.06, 1.2); }); if (q.between) { const s = min(0.25, (t - y) * 0.95, q.w * 0.4); scroll(p, y + 0.01, s, 0.016); } else scroll(p, f.lampTop + 0.03, 0.12, 0.011); },
    nose: (p, f) => { mirror(p, () => line(p, [[0.1, 0.4], [0.5, 0.36], [0.85, f.head[1]! - 0.1]], 0.015)); },
  };
})();

export const ART: Record<string, Design> = { tofu, sakura, flames, cat, itasha, fox, works, thunder, touring, wave, drift, dragon, rally, oni, number, ramune, ladybird, koi, taxi, kaido, crest, ghost, circuit, swoop, blade, slash, stripes, pass, loop, patrol, argyle, feather, crane, squad, retro, deko, notes, pop, nights, streaks, mural, devil };
