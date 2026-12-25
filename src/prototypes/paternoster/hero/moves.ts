/** Every pose the Fitter strikes. Pure functions of time: they write numbers into a Pose and know nothing of three.js. */
import { clamp, lerp, smooth } from '../core/math';
import type { Swing } from '../core/types';
import { aim, dir, wheel, type Dir, type Pose } from './pose';

const TAU = Math.PI * 2;
const S = Math.sin;
const C = Math.cos;

/** Standing about, tired. `low` 0–1 is how badly hurt he is. */
export function stand(q: Pose, t: number, low: number): void {
  const breath = S(t * (1.7 + low * 1.4));
  const sway = S(t * 0.55) + 0.4 * S(t * 0.93 + 1);
  q.hx = sway * 0.022 + 0.012;
  q.hy = -0.05 - low * 0.045 - breath * 0.004;
  q.hz = -0.06;
  q.hp = 0.12;
  q.hr = -0.035 - sway * 0.02;
  q.hw = 0.04;
  q.bp = 0.46 + low * 0.18 - breath * (0.012 + low * 0.03);
  q.br = 0.055 + sway * 0.022;
  q.bw = 0.05 + S(t * 0.4) * 0.03;
  q.sr = breath * 0.008 - low * 0.02;
  q.sl = breath * 0.008 - 0.012 - low * 0.03;
  q.qr = 0.02;
  q.ql = 0.02;
  aim(q, 'u', wheel(-1.72 + low * 0.1, -0.16));
  aim(q, 'f', wheel(-1.2 + low * 0.2, -0.05));
  aim(q, 't', [-0.28, -0.1 - low * 0.32 + breath * 0.012, 0.95]);
  aim(q, 'e', [0, -1, 0]);
  aim(q, 'v', wheel(-1.62, 0.17));
  aim(q, 'g', wheel(-1.4 - low * 0.12, 0.04 + S(t * 0.8) * 0.015));
  aim(q, 'p', [-0.25, 0, 1]);
  q.lp = -0.2 + low * 0.34;
  q.lr = -0.07;
  q.lw = 0.05;
  q.nk = low * 0.25;
  q.li = 1.08 + low * 0.42;
  q.lt = 0.2 + low * 0.06;
  q.wk = 1;
}

export interface Look {
  yaw: number;
  pitch: number;
  roll: number;
  lid: number;
  odd: number;
}
/** What he does with himself when nothing's happening: a glance, a longer look, checking his own lamp still works. */
export function glance(n: number, o: Look): void {
  const r = (k: number) => (((S(n * 127.1 + k * 311.7) * 43758.5) % 1) + 1) % 1;
  const kind = r(1);
  o.yaw = kind < 0.25 ? 0.08 : (r(2) - 0.5) * 2.1;
  o.pitch = kind < 0.25 ? 0.12 : kind > 0.8 ? -0.42 : (r(3) - 0.55) * 0.3;
  o.roll = (r(4) - 0.5) * 0.5;
  o.lid = kind > 0.8 ? -0.35 : r(5) * 0.2;
  o.odd = kind > 0.55 ? (r(6) - 0.5) * 0.7 : 0;
}

/** Knuckles on the glass, twice. `k` 0–1 over the whole gesture. */
export function tap(q: Pose, k: number): number {
  const up = smooth(0, 0.22, k) * (1 - smooth(0.74, 1, k));
  const knock = Math.max(0, S(clamp((k - 0.3) / 0.36, 0, 1) * TAU * 1.5 - 0.6));
  const w = up;
  const to = (l: 'u' | 'f' | 't' | 'e', d: Dir) => aim(q, l, [lerp(q[`${l}x`], d[0], w), lerp(q[`${l}y`], d[1], w), lerp(q[`${l}z`], d[2], w)]);
  to('u', [-0.5, -0.42 + knock * 0.05, 0.75]);
  to('f', [0.42 + knock * 0.16, 0.9, 0.1]);
  to('t', [-0.75, 0.62, 0.35]);
  to('e', [0, 0.4, 1]);
  q.sr += 0.03 * w;
  q.lr += 0.24 * w - knock * 0.07 * w;
  q.lw -= 0.28 * w;
  q.li += (knock > 0.5 ? 0.9 : -0.1) * w;
  q.ld += 0.35 * w;
  return knock * up;
}

/** Legs aside, what walking does to the rest of him. `c` is the stride 0–1 (right foot lands at 0), `k` how fast 0–1. */
export function stroll(q: Pose, c: number, k: number, gait: string, low: number, vz: number, vx: number): void {
  const a = c * TAU;
  const right = C(a);
  const slow = Math.min(1, k * 2.2);
  const heavy = gait === 'stomp' ? 1.7 : gait === 'stilt' ? 1.5 : gait === 'bounce' ? 0.6 : 1;
  // sinks onto each foot just after it lands, then lifts off it
  const step = (c * 2) % 1;
  const dip = Math.exp(-(((step - 0.24) / 0.2) ** 2)) + Math.exp(-(((step - 1.24) / 0.2) ** 2));
  const bob = gait === 'bounce' ? 0.15 * S(Math.PI * step) : 0;
  q.hy += (-0.03 * k - dip * (0.05 + 0.02 * low) * heavy + 0.02) * slow + bob * slow;
  if (gait === 'bounce') q.sq = (S(Math.PI * step) - 0.55) * 0.1 * slow;
  q.hx = lerp(q.hx, S(a) * -0.036 * heavy, slow);
  q.hz = lerp(q.hz, -0.05, slow);
  q.hw = lerp(q.hw, right * (0.1 + 0.14 * k), slow);
  q.hr = lerp(q.hr, S(a) * 0.055 * heavy, slow);
  q.hp += 0.06 * k;
  const fwd = clamp(vz / 5.4, -1, 1.3);
  q.bp += (0.2 * fwd + dip * 0.05 * heavy) * slow;
  q.bw = lerp(q.bw, -right * (0.12 + 0.18 * k), slow);
  q.br = lerp(q.br, -S(a) * 0.075 * heavy - clamp(vx / 6, -1, 1) * 0.12, slow);
  q.sr += (0.022 * S(a - 0.6) - dip * 0.012) * slow;
  q.sl += (-0.026 * S(a - 0.6) - dip * 0.014) * slow;
  q.qr += -right * 0.04 * slow;
  q.ql += right * 0.045 * slow;
  // arms: the tool side swings less, the bolt-on lags like the lump it is
  const R = -right * (0.28 + 0.36 * k);
  const L = C(a - 0.35) * (0.34 + 0.5 * k);
  const bend = 0.45 + 0.7 * k;
  const w = slow;
  const to = (l: 'u' | 'f' | 't' | 'v' | 'g', d: Dir) => aim(q, l, [lerp(q[`${l}x`], d[0], w), lerp(q[`${l}y`], d[1], w), lerp(q[`${l}z`], d[2], w)]);
  to('u', wheel(-1.75 + R * 0.8, -0.24));
  to('f', wheel(-1.35 + R + bend * 0.75, 0.02 + 0.1 * k));
  to('t', [-0.34 - 0.1 * k, 0.16 + 0.12 * k - dip * 0.07 * heavy, 0.9]);
  to('v', wheel(-1.7 + L, 0.22));
  to('g', wheel(-1.45 + L * 1.15 + (L > 0 ? L * 0.5 : 0) + 0.25 * k, 0.03 - 0.12 * k));
  q.lp += (-0.04 + dip * 0.05 * heavy) * slow;
  q.lw = lerp(q.lw, -right * 0.03, slow);
  q.lr = lerp(q.lr, S(a) * 0.06 * heavy, slow);
  q.li -= 0.08 * k;
  q.lt -= 0.08 * k;
  if (gait === 'roll') {
    q.hy = lerp(q.hy, -0.03, slow);
    q.hx = q.hr = q.hw = 0;
    q.bw *= 0.15;
    q.br = -clamp(vx / 6, -1, 1) * 0.12;
  }
}

/** Where the boots want to be during a swing: right x, z, left x, z. */
export type Feet = [number, number, number, number];

/**
 * A swing, `s` seconds in, touching at `hit`, over at `end`. `side` is -1 for the tool in his right fist and 1 for the
 * bolt-on that finishes the combo; `back` flips a sweep. Returns how much of him it takes over (0–1).
 */
export function swing(q: Pose, w: Swing, side: -1 | 1, back: boolean, s: number, hit: number, end: number): number {
  const big = side > 0 ? 1.3 : 1;
  const u = clamp(s / hit, 0, 1);
  const after = Math.max(0, s - hit);
  const f = clamp(after / Math.max(0.05, end - hit), 0, 1);
  const flow = 1 - Math.exp(-after / 0.055);
  // the arm doing it, and the one thrown out for balance
  const arm = (up: Dir, fore: Dir, tip: Dir, edge: Dir) => {
    if (side < 0) (aim(q, 'u', up), aim(q, 'f', fore), aim(q, 't', tip), aim(q, 'e', edge));
    else (aim(q, 'v', up), aim(q, 'g', tip), aim(q, 'p', edge));
  };
  const other = (up: Dir, fore: Dir) => {
    if (side > 0) (aim(q, 'u', up), aim(q, 'f', fore), aim(q, 't', [fore[0] * 0.8 - 0.5, fore[1] + 0.45, fore[2] - 0.35]), aim(q, 'e', [0, 1, 0]));
    else (aim(q, 'v', up), aim(q, 'g', fore), aim(q, 'p', [0, 0.2, 1]));
  };
  q.li = 1.2;
  q.lt = -0.3;
  q.ld = 0;
  q.lr = 0;
  q.lw = 0;
  q.lp = -0.12;
  q.wk = 1.08;
  q.sq = 0;
  if (w.shape === 'sweep') {
    const way = back !== side > 0 ? -1 : 1;
    const reach = ((w.arc ?? 110) * Math.PI) / 360;
    const a0 = -(reach + 0.75);
    const a = way * (u < 1 ? a0 * (1 - u ** 1.55) : (reach + 0.55) * flow);
    const b = side * 0.42;
    arm(dir(a * 0.6 + b * 1.2, -0.62), dir(a * 0.85 + b * 0.5, -0.34), dir(a, -0.1 + 0.12 * u - f * 0.12), [way * C(a), 0, -way * S(a)]);
    other(dir(-side * 1.15 - a * 0.25, -0.75), dir(-side * 0.85 - a * 0.5, -0.45));
    q.bw = clamp(a * 0.62, -1.15, 1.15) * Math.min(1.1, big);
    q.hw = q.bw * 0.45;
    q.bp = 0.42 + 0.1 * u;
    q.br = -way * 0.14 * (u < 1 ? u : 1 - flow * 1.6);
    q.hy = -0.09 * big;
    q.hz = -0.05 + 0.12 * u;
    q.hx = way * 0.05 * (u < 1 ? u * 2 - 1 : 1);
    q[side < 0 ? 'qr' : 'ql'] = 0.06;
    q.lw = a * 0.12;
    q.lr = -way * 0.1 * (1 - f);
  } else if (w.shape === 'jab') {
    const x = u < 1 ? -0.55 + 1.55 * u ** 1.4 : 1 + 0.06 * S(after * 60) * Math.exp(-after / 0.05);
    const out = side * 0.42 * (1 - x);
    arm([side * 0.32 + out, lerp(-0.7, -0.18, Math.max(0, x)), x], [out * 0.5, lerp(-0.35, -0.1, Math.max(0, x)), 1], [side * 0.05, -0.05, 1], [0, -1, 0]);
    other(dir(-side * 2.2, -0.5), dir(-side * 2.7, -0.55));
    q.bw = -side * lerp(-0.7, 0.72, (x + 0.55) / 1.55) * Math.min(1.15, big);
    q.hw = q.bw * 0.5;
    q.bp = 0.32 + 0.24 * Math.max(0, x) * big;
    q.hz = -0.12 + 0.3 * Math.max(0, x) * big;
    q.hy = -0.1 - 0.05 * Math.max(0, x) * big;
    q[side < 0 ? 'qr' : 'ql'] = 0.1 * x;
    q.lp = -0.18;
  } else if (w.shape === 'slam') {
    const e = u < 1 ? lerp(2.35, -0.42, u ** 1.7) : -0.42;
    const shudder = S(after * 75) * 0.05 * Math.exp(-after / 0.08);
    arm(wheel(lerp(1.7, -0.55, u ** 1.4), side * 0.24), wheel(lerp(2.0, -0.5, u ** 1.5), side * 0.06), wheel(e + shudder, side * 0.04), [0, u < 1 ? -C(e) : -1, u < 1 ? S(e) : 0.3]);
    if (side < 0) (aim(q, 'v', wheel(lerp(1.4, -0.7, u ** 1.4), 0.3)), aim(q, 'g', wheel(lerp(1.7, -0.6, u ** 1.5), -0.12)), aim(q, 'p', [-1, 0, 0.3]));
    else other(dir(-2.0, -0.4 - 0.4 * u), dir(-2.6, -0.3));
    q.ru = 0.2 * S(Math.PI * Math.min(1, u * 1.02)) * big * (hit > 0.11 ? 1 : 0.6);
    q.bp = lerp(-0.12, 0.82, u ** 1.6) * (side > 0 ? 1.08 : 1);
    q.hp = lerp(-0.05, 0.25, u);
    q.hy = lerp(0.0, -0.2, u ** 2) * big;
    q.hz = lerp(-0.02, -0.12, u);
    q.bw = -side * lerp(-0.2, 0.3, u) * (side > 0 ? 1 : 0.6);
    q.sr = q.sl = lerp(0.07, -0.03, u);
    q.lp = lerp(-0.5, -0.02, u);
    q.nk = -0.25 * u;
    q.li = u < 1 ? 0.95 : 1.35;
  } else if (w.shape === 'spin') {
    const k = clamp(s / (end * 0.86), 0, 1);
    q.ry = TAU * (1 - (1 - k) ** 1.8);
    const o = side * 1.35;
    arm(dir(o, -0.3), dir(o, -0.15), dir(o - side * 0.15, -0.06), [side < 0 ? 1 : -1, 0, 0]);
    other(dir(-side * 1.5, -0.35), dir(-side * 1.5, -0.1));
    if (side < 0) aim(q, 'e', [0, 0, 1]);
    q.bp = 0.26;
    q.br = side * -0.16;
    q.hy = -0.13 * S(Math.PI * Math.min(1, k * 1.1)) - 0.03;
    q.ru = 0.05 * S(Math.PI * k);
    q.li = 1.5;
  } else {
    // grab: reach, close, haul
    const x = u < 1 ? -0.2 + 1.2 * u ** 1.3 : lerp(1, -0.35, smooth(0.1, 0.62, f));
    arm([side * lerp(0.6, 0.2, x), lerp(-0.6, -0.1, x), Math.max(-0.4, x)], [side * 0.15, lerp(-0.2, -0.14, x), 1], [side * 0.03, -0.08 + (1 - x) * 0.25, 1], [0, 1, 0]);
    other(dir(-side * 1.9, -0.6), dir(-side * 2.2, -0.3));
    q.bw = -side * lerp(-0.45, 0.6, x) * big;
    q.hw = q.bw * 0.45;
    q.bp = lerp(0.02, 0.6, x);
    q.hz = lerp(-0.2, 0.16, x);
    q.hy = -0.12 * big;
    q.li = f > 0.1 ? 1.5 : 1;
  }
  // come back up slowly: the spent part is the character
  return 1 - smooth(side > 0 ? 0.62 : 0.55, 1, f);
}
export function swingFeet(w: Swing, side: -1 | 1): Feet {
  if (w.shape === 'spin') return [-0.24, -0.04, 0.24, 0.04];
  if (w.shape === 'slam') return side < 0 ? [-0.24, 0.06, 0.24, 0.12] : [-0.24, 0.24, 0.26, -0.2];
  return side < 0 ? [-0.22, -0.26, 0.2, 0.26] : [-0.2, 0.32, 0.24, -0.32];
}

/** Feet in the air: right x, y, z, pitch, then left. */
export type Air = [number, number, number, number, number, number, number, number];

/** Getting out of the way, `k` 0–1 through it. Fills `a` with where the boots go. */
export function dodge(q: Pose, a: Air, kind: string, k: number): void {
  const mid = S(Math.PI * clamp(k, 0, 1));
  const tuck = (up: Dir, fore: Dir) => (aim(q, 'u', up), aim(q, 'f', fore));
  q.ld = 0;
  q.lt = -0.12;
  if (kind === 'roll') {
    const r = smooth(0, 0.92, k ** 0.86);
    const ball = Math.min(1, k / 0.12) * (1 - smooth(0.72, 1, k));
    q.rp = TAU * r;
    q.rh = 0.6;
    q.ru = 0.04 * ball;
    q.hy = -0.2 * ball - 0.06;
    q.hz = -0.3 * ball - 0.04;
    q.hp = 0.6 * ball;
    q.bp = 0.4 + 1.2 * ball;
    q.br = q.bw = 0;
    q.lp = 0.2 + 1.35 * ball;
    q.nk = -0.5 * ball;
    tuck(wheel(-0.9, -0.3), wheel(-1.9 - ball, 0.55));
    aim(q, 't', [-1, 0.12, 0.25]);
    aim(q, 'e', [0, 0, 1]);
    aim(q, 'v', wheel(-0.9, 0.3));
    aim(q, 'g', wheel(-2.0 - ball * 0.6, -0.45));
    aim(q, 'p', [-1, 0, 0]);
    q.li = 2.25;
    a.splice(0, 8, -0.15, 0.3 * ball + 0.05, 0.16 * ball, 0.5 * ball, 0.15, 0.24 * ball + 0.02, 0.22 * ball + 0.02, 0.4 * ball);
  } else if (kind === 'hop') {
    q.ru = 0.95 * 4 * k * (1 - k);
    const up = 1 - k;
    q.hy = -0.03;
    q.hp = 0.2;
    q.bp = 0.28 + 0.3 * k;
    q.lp = lerp(-0.4, 0.35, k);
    tuck(dir(-1.25, lerp(-0.6, 0.45, mid)), dir(-1.0, lerp(-0.2, 0.6, mid)));
    aim(q, 't', [-0.7, 0.5, 0.5]);
    aim(q, 'v', dir(1.3, lerp(-0.6, 0.4, mid)));
    aim(q, 'g', dir(1.15, lerp(-0.4, 0.55, mid)));
    aim(q, 'p', [0, 0, 1]);
    q.sq = up * 0.1 * mid;
    q.li = 0.8;
    a.splice(0, 8, -0.15, 0.3 * mid, -0.22 + 0.4 * k, 0.6 - 0.8 * k, 0.16, 0.2 * mid, 0.05 + 0.15 * k, 0.4 - 0.6 * k);
  } else if (kind === 'skate') {
    const lean = S(k * TAU) * 0.18;
    q.hy = -0.2;
    q.hz = -0.16;
    q.hp = 0.3;
    q.bp = 0.62;
    q.br = lean;
    q.hx = lean * 0.3;
    q.lp = -0.3;
    tuck(dir(-1.7, -0.35), dir(-2.0, -0.2));
    aim(q, 't', [-0.7, 0.15, -0.7]);
    aim(q, 'v', dir(1.5, -0.2 + lean));
    aim(q, 'g', dir(1.3, 0.05 + lean));
    aim(q, 'p', [0, 0, 1]);
    q.li = 0.95;
    a.splice(0, 8, -0.2, 0.0, -0.3 - 0.06 * mid, 0.0, 0.16, 0, 0.26, 0);
  } else if (kind === 'ram') {
    const c = k * TAU * 1.6;
    q.hy = -0.13;
    q.hp = 0.3;
    q.bp = 0.72;
    q.bw = -0.85;
    q.hw = -0.3;
    q.br = -0.1;
    q.sl = 0.06;
    q.ql = 0.1;
    q.lp = 0.35;
    q.lw = 0.1;
    tuck(dir(-2.6, -0.4), dir(-2.3, -0.5));
    aim(q, 't', [-0.5, 0.2, -0.85]);
    aim(q, 'v', [0.35, -0.35, 0.8]);
    aim(q, 'g', [-0.8, 0.15, 0.55]);
    aim(q, 'p', [0, 0, 1]);
    q.li = 1.7;
    q.lt = -0.4;
    a.splice(0, 8, -0.15, Math.max(0, S(c)) * 0.16, -C(c) * 0.32 - 0.08, 0.3, 0.15, Math.max(0, -S(c)) * 0.16, C(c) * 0.32 - 0.08, 0.3);
  } else {
    // dash: one long flat stride
    q.hy = -0.14;
    q.hz = 0.02;
    q.hp = 0.35;
    q.bp = 0.88 - 0.35 * k;
    q.lp = -0.25;
    q.sq = 0.06 * mid;
    tuck(dir(-2.7, -0.25), dir(-2.9, -0.05));
    aim(q, 't', [-0.45, 0.12, -0.9]);
    aim(q, 'v', dir(2.6, -0.2));
    aim(q, 'g', dir(2.9, 0.05));
    aim(q, 'p', [0, -1, 0]);
    q.li = 1.4;
    a.splice(0, 8, -0.14, 0.16 * mid, -0.42 + 0.2 * k, 0.9 * mid, 0.14, 0.07 * mid, 0.4 - 0.25 * k, -0.3 * mid);
  }
  if (kind !== 'roll') (aim(q, 'e', [0, 1, 0]), (q.rp = 0));
}

/** Soup goes in through the collar of the lamp. `s` seconds; it lands at 0.28. */
export function soup(q: Pose, s: number): void {
  const up = smooth(0, 0.09, s) * (1 - smooth(0.4, 0.52, s));
  const tip = smooth(0.08, 0.2, s);
  const glad = smooth(0.26, 0.32, s);
  const to = (l: 'u' | 'f' | 'v' | 'g', d: Dir) => aim(q, l, [lerp(q[`${l}x`], d[0], up), lerp(q[`${l}y`], d[1], up), lerp(q[`${l}z`], d[2], up)]);
  to('u', [-0.62, 0.05 + 0.2 * tip, 0.72]);
  to('f', [0.5, 0.62 + 0.25 * tip, 0.5]);
  to('v', [0.75, -0.5, -0.1]);
  to('g', [0.55, -0.7, 0.4]);
  q.fk = up > 0.05 ? Math.min(1, up * 1.6) : 0;
  q.hb = up;
  q.sr += 0.05 * up;
  q.bp = lerp(q.bp, 0.06 + 0.3 * glad, up);
  q.bw = lerp(q.bw, 0.2, up);
  q.hy -= 0.03 * up;
  q.lp = lerp(q.lp, -0.62 + 0.5 * glad, up);
  q.lr = lerp(q.lr, 0.34 - 0.3 * glad, up);
  q.lw = lerp(q.lw, -0.2, up);
  q.li = lerp(q.li, glad > 0.5 ? 0.55 : 2.0, Math.min(1, up * 1.5));
  q.lt = lerp(q.lt, glad > 0.5 ? 0.12 : 0.05, up);
  q.wk = 1 + 0.32 * glad * (1 - smooth(0.42, 0.55, s));
  q.sq = 0.05 * S(clamp((s - 0.27) / 0.2, 0, 1) * Math.PI);
}

/** Everything goes. Knees first, then the lamp. After `up` 0–1 he gets himself upright again. Returns weight on the floor. */
export function down(q: Pose, a: Air, s: number, up: number, t: number): number {
  const knees = smooth(0, 0.22, s);
  const fold = smooth(0.08, 0.42, s);
  const land = Math.exp(-Math.max(0, s - 0.24) / 0.09) * S(Math.max(0, s - 0.24) * 34) * 0.03;
  const w = 1 - smooth(0, 0.85, up);
  const push = S(Math.PI * clamp(up * 1.1, 0, 1));
  const k = knees * w;
  const m = fold * (1 - smooth(0.25, 1, up));
  q.hy = lerp(q.hy, -0.47 + land, k);
  q.hz = lerp(q.hz, -0.16, k);
  q.hp = lerp(q.hp, 0.05, k);
  q.hx = lerp(q.hx, 0, k);
  q.bp = lerp(q.bp, 0.98 - 0.2 * push, m);
  q.br = lerp(q.br, 0.16, m);
  q.bw = lerp(q.bw, -0.15 + 0.3 * push, m);
  q.lp = lerp(q.lp, 0.85 + S(t * 2.1) * 0.04, m);
  q.lr = lerp(q.lr, 0.3, m);
  q.lw = lerp(q.lw, 0.25, m);
  q.nk = lerp(q.nk, 1.0, m);
  q.sr = q.sl = -0.03 * m;
  aim(q, 'u', [lerp(q.ux, -0.35, k), lerp(q.uy, -0.9, k), lerp(q.uz, 0.25 + 0.3 * push, k)]);
  aim(q, 'f', [lerp(q.fx, -0.4, k), lerp(q.fy, -0.36, k), lerp(q.fz, 0.85, k)]);
  aim(q, 't', [lerp(q.tx, -0.7, k), lerp(q.ty, -0.03, k), lerp(q.tz, 0.7, k)]);
  aim(q, 'v', [lerp(q.vx, 0.4, k), lerp(q.vy, -0.9, k), lerp(q.vz, 0.1, k)]);
  aim(q, 'g', [lerp(q.gx, 0.5, k), lerp(q.gy, -0.2, k), lerp(q.gz, 0.85, k)]);
  aim(q, 'p', [0, -1, 0.2]);
  q.li = lerp(q.li, 2.35, Math.max(knees * 0.6, m) * (1 - smooth(0.3, 0.6, up)));
  q.lt = lerp(q.lt, 0.08, m);
  q.wk = lerp(1, 0.6, m);
  // kneeling: shins along the floor, toes behind
  a.splice(0, 8, -0.17, 0.05 * k, -0.42 * k, 1.35 * k, 0.21, 0.02 * k, lerp(0.05, -0.36, k), 1.2 * k);
  return k;
}

/** Whatever is bolted on does the waving. */
export function wave(q: Pose, s: number): void {
  const on = smooth(0, 0.14, s) * (1 - smooth(1.36, 1.6, s));
  const flap = S(s * 13);
  const to = (l: 'v' | 'g' | 'p', d: Dir) => aim(q, l, [lerp(q[`${l}x`], d[0], on), lerp(q[`${l}y`], d[1], on), lerp(q[`${l}z`], d[2], on)]);
  to('v', [0.72, 0.42, 0.2]);
  to('g', [0.28 + flap * 0.42, 1, 0.12]);
  to('p', [0, 0, 1]);
  q.sl += 0.05 * on;
  q.bp -= 0.2 * on;
  q.br = lerp(q.br, -0.12 + flap * 0.03, on);
  q.lr = lerp(q.lr, 0.18 - flap * 0.05, on);
  q.lp = lerp(q.lp, -0.4, on);
  q.li = lerp(q.li, 0.62, on);
  q.lt = lerp(q.lt, 0.22, on);
  q.hy += Math.abs(flap) * 0.022 * on;
}

