// Creature kit: shared motion helpers for the twelve principles (MOTION.md section 6; RULINGS R14).
// Owner: creature kit (lane E2 reviews it against R14). Node-safe, erasable syntax, no allocation per tick.
//
//   R14                    the thresholds of R14 and MOTION.md section 2, for rigs, tests and capture.
//   eases                  clamp01, span, mix, smooth (flesh), smoother (long moves), easeIn (falling
//                          iron), easeOut (a flap swinging open), ease(kind, u), peakSpacing, pulse.
//   squash and stretch     keepArea, squashPx, areaRatio, about, drawnArea, areaOk: change length by
//                          whole px and keep the drawn area within R14.AREA_TOL.
//   one move               makeMove / moveAt / moveTicks / movePhase: anticipation the other way,
//                          action, overshoot held, smooth settle to exactly 1. jolt: how iron stops.
//   arcs                   liftAt, swing (a foot or tail tip from a to b on a lifted arc), arcAbout.
//   overlap                stagger (start delays), makeLag / lagged (a ring buffer of past values),
//                          FOLLOW presets for spring.follower, lagTicks, overshootShare, settleTicks.
//   individuals and twins  personal, phase0, nextAt, makeTwin / twinTick, untwin.
//
// Pure functions over numbers and caller-owned typed arrays. Only makeMove, makeLag, makeTwin and
// preset allocate, once, at rig creation. Deterministic: hash2 from core/rng, no Math.random, no clock.
// Ticks are integers, u is 0..1, px are world pixels, y grows downward.
import { hash2 } from '../core/rng';
import { follower, type Follower } from './spring';

/** The thresholds of R14 and MOTION.md section 2, for rigs, tests and the capture tool. */
export const R14 = {
  AREA_TOL: 0.15,       // drawn area of flesh within 15 % of rest on every tick
  MIN_PX: 1,            // smallest pose change that counts, px at 1x
  ANT_SMALL: 3, ANT_BIG: 12,                   // ticks: anticipation floors
  ANT_ATTACK_MIN: 18, ANT_ATTACK_MAX: 30,      // ticks: an attack's tell, floor and ceiling (R12)
  LATE_MIN: 2, LATE_MAX: 6,                    // ticks a loose part starts after the body
  PAST_PX: 1,           // a loose part passes rest by this much or more
  SETTLE_MIN: 4, SETTLE_MAX: 30,               // ticks after the body stops for a loose part to be back on its rest pixel
  LIFT_PX: 2,           // a swinging foot point's lift mid-swing
  EASE_END: 0.4,        // first and last tick of an eased move: under 40 % of peak spacing
  EASE_MIN_PX: 3,       // moves shorter than this are not scored on easing
  STEADY: 0.1,          // driven iron: middle ticks equal within 10 %
  TIMING_TOL: 0.15,     // measured phases within 15 % of the phase, or 1 tick, whichever is larger
  TWIN_TICKS: 4,        // matching poses or phases allowed for at most 4 ticks running
  NEIGHBOUR_PX: 40,     // two animals of one species this close are neighbours
  STAGE_OUT: 0.2,       // tell: changed px outside the acting part under 20 % of inside
} as const;

/* ---- eases: u in, 0..1 out; u is clamped first ---- */

export const EASE = { LINEAR: 0, SMOOTH: 1, SMOOTHER: 2, IN: 3, OUT: 4 } as const;
export type Ease = 0 | 1 | 2 | 3 | 4;

/** u limited to [0, 1]; NaN gives 0. */
export function clamp01(u: number): number {
  return u > 0 ? (u < 1 ? u : 1) : 0;
}

/** clamp01((t - t0) / ticks); ticks <= 0 gives 1 from t0 on, else 0. */
export function span(t: number, t0: number, ticks: number): number {
  if (!(ticks > 0)) return t >= t0 ? 1 : 0;
  return clamp01((t - t0) / ticks);
}

/** a + (b - a) u, u not clamped. */
export function mix(a: number, b: number, u: number): number {
  return a + (b - a) * u;
}

/** 3u² - 2u³: flesh moves; peak slope 1.5. */
export function smooth(u: number): number {
  const v = clamp01(u);
  return v * v * (3 - 2 * v);
}

/** 6u⁵ - 15u⁴ + 10u³: long moves; peak slope 1.875. */
export function smoother(u: number): number {
  const v = clamp01(u);
  return v * v * v * (v * (6 * v - 15) + 10);
}

/** u²: falling iron, a door dropping, a wheel tipping. */
export function easeIn(u: number): number {
  const v = clamp01(u);
  return v * v;
}

/** 1 - (1 - u)²: a lift losing speed, a flap swinging open. */
export function easeOut(u: number): number {
  const v = 1 - clamp01(u);
  return 1 - v * v;
}

/** Dispatch on kind. LINEAR is driven iron's steady rate; an unknown kind acts as LINEAR. */
export function ease(kind: Ease, u: number): number {
  switch (kind) {
    case 1: return smooth(u);
    case 2: return smoother(u);
    case 3: return easeIn(u);
    case 4: return easeOut(u);
    default: return clamp01(u);
  }
}

/** The px moved on the fastest tick of a `ticks`-tick move of `px`, sampled over whole ticks
 *  (as the spacing chart sees it). ticks <= 0 gives px. */
export function peakSpacing(kind: Ease, px: number, ticks: number): number {
  const n = Math.round(ticks);
  if (!(n > 0)) return Math.abs(px);
  let best = 0, prev = ease(kind, 0);
  for (let k = 0; k < n; k++) {
    const cur = ease(kind, (k + 1) / n);
    const d = Math.abs(px * (cur - prev));
    if (d > best) best = d;
    prev = cur;
  }
  return best;
}

/** 0..1 envelope: ease(kind) up over `up` ticks from t = 0, 1 for `hold` ticks, ease(kind) back
 *  to 0 over `down` ticks; 0 outside. Stretches, flicks, slot blinks, a pit brightening. */
export function pulse(t: number, up: number, hold: number, down: number, kind: Ease): number {
  if (t < 0) return 0;
  if (t < up) return ease(kind, t / up);
  const h = up + hold;
  if (t < h) return 1;
  if (t < h + down) return 1 - ease(kind, (t - h) / down);
  return 0;
}

/* ---- squash and stretch that keeps drawn area ---- */

/** Cross scale for a stretch s along the axis: 1 / s, with s clamped to [0.5, 2] (NaN gives 1). */
export function keepArea(s: number): number {
  const v = s >= 0.5 ? (s <= 2 ? s : 2) : (s < 0.5 ? 0.5 : 1);
  return 1 / v;
}

/** Whole px: the length that keeps len x thick when thick changes by dThick px (-2..+2). */
export function squashPx(len: number, thick: number, dThick: number): number {
  return Math.round((len * thick) / (thick + dThick));
}

/** (len1 thick1) / (len0 thick0). */
export function areaRatio(len0: number, thick0: number, len1: number, thick1: number): number {
  return (len1 * thick1) / (len0 * thick0);
}

/** Scale a coordinate about the contact point: pivot + (x - pivot) s. */
export function about(x: number, pivot: number, s: number): number {
  return pivot + (x - pivot) * s;
}

/** Cells with lo <= tone <= hi in a box of a tone grid (raster.ts Tones.data, stride Tones.w).
 *  The box is clipped to the grid. */
export function drawnArea(data: Uint8Array, stride: number, x0: number, y0: number, w: number, h: number, lo: number, hi: number): number {
  if (!(stride > 0)) return 0;
  const rows = Math.floor(data.length / stride);
  const xa = Math.max(0, x0 | 0), xb = Math.min(stride, (x0 + w) | 0);
  const ya = Math.max(0, y0 | 0), yb = Math.min(rows, (y0 + h) | 0);
  let n = 0;
  for (let y = ya; y < yb; y++) {
    const o = y * stride;
    for (let x = xa; x < xb; x++) {
      const v = data[o + x];
      if (v >= lo && v <= hi) n++;
    }
  }
  return n;
}

/** |area / rest - 1| <= R14.AREA_TOL (the epsilon keeps 0.85 and 1.15 inside). */
export function areaOk(area: number, rest: number): boolean {
  return Math.abs(area / rest - 1) <= R14.AREA_TOL + 1e-9;
}

/* ---- one move: anticipation, action, overshoot, settle ---- */

export interface Move { ant: number; act: number; over: number; settle: number; antAmt: number; overAmt: number; actEase: Ease }

function ticksOf(n: number): number {
  return n > 0 ? Math.round(n) : 0;
}

function share(a: number): number {
  return a > 0 ? (a < 0.5 ? a : 0.5) : 0;
}

/** Once, at creation. Ticks are rounded to integers >= 0; antAmt and overAmt are shares of the
 *  move (px / move length), clamped to 0..0.5. */
export function makeMove(ant: number, act: number, over: number, settle: number, antAmt: number, overAmt: number, actEase: Ease): Move {
  return { ant: ticksOf(ant), act: ticksOf(act), over: ticksOf(over), settle: ticksOf(settle), antAmt: share(antAmt), overAmt: share(overAmt), actEase };
}

/** a to b by u, exact at both ends (mix can miss b by one rounding step). */
function lerp(a: number, b: number, u: number): number {
  return u >= 1 ? b : u <= 0 ? a : a + (b - a) * u;
}

/** Share of the move at tick t: 0 until t = 0; smooth to -antAmt by t = ant; actEase to
 *  1 + overAmt by t = ant + act; held through `over`; smooth back to 1 over `settle`; 1 after.
 *  A phase of 0 ticks is skipped; with ant 0 the action starts from 0. */
export function moveAt(m: Move, t: number): number {
  if (t <= 0) return 0;
  const a = m.ant, b = a + m.act, c = b + m.over, d = c + m.settle;
  const top = 1 + m.overAmt;
  if (t <= a) return lerp(0, -m.antAmt, smooth(t / a));
  if (t <= b) return lerp(a > 0 ? -m.antAmt : 0, top, ease(m.actEase, (t - a) / m.act));
  if (t <= c) return top;
  if (t <= d) return lerp(top, 1, smooth((t - c) / m.settle));
  return 1;
}

/** ant + act + over + settle. */
export function moveTicks(m: Move): number {
  return m.ant + m.act + m.over + m.settle;
}

/** The phase tick t lies in: -1 before, 0 ant, 1 act, 2 over, 3 settle, 4 done. A tick t is the
 *  motion from t to t + 1 (pick stamps: stretch in 1, squash in 2). */
export function movePhase(m: Move, t: number): number {
  if (t < 0) return -1;
  const a = m.ant, b = a + m.act, c = b + m.over, d = c + m.settle;
  if (t < a) return 0;
  if (t < b) return 1;
  if (t < c) return 2;
  if (t < d) return 3;
  return 4;
}

/** Iron stop: px for 0 <= t < ticks, else 0. No oscillation. Comb: jolt(t - 34, 1, 2). */
export function jolt(t: number, px: number, ticks: number): number {
  return t >= 0 && t < ticks ? px : 0;
}

/* ---- arcs ---- */

/** 4 lift u (1 - u) for u clamped: lift px at u 0.5, 0 at the ends. */
export function liftAt(lift: number, u: number): number {
  const v = clamp01(u);
  return 4 * lift * v * (1 - v);
}

/** A foot or tail tip from a to b: at mix(a, b, ease(kind, u)) plus liftAt(lift, u) along the
 *  unit normal n (away from the surface; a floor is 0, -1). Writes out[0], out[1]. */
export function swing(ax: number, ay: number, bx: number, by: number, lift: number, nx: number, ny: number, u: number, kind: Ease, out: Float32Array): void {
  const e = ease(kind, u), l = liftAt(lift, u);
  out[0] = lerp(ax, bx, e) + l * nx;
  out[1] = lerp(ay, by, e) + l * ny;
}

/** a = mix(a0, a1, ease(kind, u)) rad; out = (cx + r cos a, cy + r sin a). Wheels, hinged edges,
 *  a hub tipping about its pivot. */
export function arcAbout(cx: number, cy: number, r: number, a0: number, a1: number, u: number, kind: Ease, out: Float32Array): void {
  const a = lerp(a0, a1, ease(kind, u));
  out[0] = cx + r * Math.cos(a);
  out[1] = cy + r * Math.sin(a);
}

/* ---- overlap and follow-through ---- */

/** Start delay in whole ticks for part k (k, step, jitter integers >= 0):
 *  k step + min(jitter, floor(hash2(seed, k) (jitter + 1))). Step 2..6 for loose parts (R14),
 *  1..2 for plate joints and raft leans. */
export function stagger(k: number, step: number, jitter: number, seed: number): number {
  const j = jitter > 0 ? jitter : 0;
  return k * step + Math.min(j, Math.floor(hash2(seed, k) * (j + 1)));
}

export interface Lag { buf: Float32Array; head: number }

/** A ring buffer of maxTicks + 1 past values, filled with v0. Once, at creation. */
export function makeLag(maxTicks: number, v0: number): Lag {
  const buf = new Float32Array(ticksOf(maxTicks) + 1);
  buf.fill(v0);
  return { buf, head: 0 };
}

/** Push this tick's x and return the value from `ticks` ago (rounded, clamped to 0..maxTicks;
 *  0 gives x). Call exactly once per tick. Values are stored as float32. */
export function lagged(l: Lag, x: number, ticks: number): number {
  const n = l.buf.length;
  l.head = l.head + 1 < n ? l.head + 1 : 0;
  l.buf[l.head] = x;
  const k = ticks > 0 ? (ticks < n - 1 ? Math.round(ticks) : n - 1) : 0;
  if (k === 0) return x;
  const i = l.head - k;
  return l.buf[i < 0 ? i + n : i];
}

/** [f Hz, z, r] presets for spring.follower; lag = 60 z / (π f) ticks. */
export const FOLLOW = {
  TAIL:  [2.5, 0.45, 0],   // lag 3.4 ticks, overshoot 20 %, 2 px to 0.5 px in 12 ticks
  PLUME: [2.5, 0.35, 0],   // lag 2.7, overshoot 31 % (thin 1 px parts)
  SAC:   [2, 0.6, 1.2],    // CREATURES 3.1: swells past, then settles
  KEEL:  [1.5, 0.3, 0],    // CREATURES 2.1: a pendulum
  BOB:   [2.5, 0.35, 0],   // CREATURES 2.1: the Float's hull following the line
  // (WIND, [4, 0.6, -0.4], was removed in round 2: it measured 0 px of wind-up; wind-ups come from moveAt, R14)
} as const;

/** follower(p[0], p[1], p[2], y0). Once, at creation. */
export function preset(p: readonly number[], y0: number): Follower {
  return follower(p[0], p[1], p[2], y0);
}

/** 60 z / (π f): how many ticks a follower trails a steady move. */
export function lagTicks(f: number, z: number): number {
  return (60 * z) / (Math.PI * f);
}

/** exp(-π z / √(1 - z²)) for 0 <= z < 1, else 0 (step response, r = 0). */
export function overshootShare(z: number): number {
  if (!(z >= 0 && z < 1)) return 0;
  return Math.exp((-Math.PI * z) / Math.sqrt(1 - z * z));
}

/** 60 ln(fromPx / toPx) / (2π f z): ticks for the swing's envelope to fall from fromPx to toPx.
 *  0 when fromPx <= toPx; Infinity when f z <= 0 or toPx <= 0. */
export function settleTicks(f: number, z: number, fromPx: number, toPx: number): number {
  // one return of one number type: early `return 0` beside a double made V8 box every result
  const r = fromPx > toPx ? (toPx > 0 ? fromPx / toPx : Infinity) : 1;
  const fz = f * z;
  return fz > 0 ? (60 * Math.log(r)) / (2 * Math.PI * fz) : (r > 1 ? Infinity : 0);
}

/* ---- twins and individuals ---- */

/** base (1 + spread (2 hash2(seed, k) - 1)), not rounded: an individual's own period or rate.
 *  spread clamped to 0..0.3. */
export function personal(seed: number, k: number, base: number, spread: number): number {
  const s = spread > 0 ? (spread < 0.3 ? spread : 0.3) : 0;
  return base * (1 + s * (2 * hash2(seed, k) - 1));
}

/** hash2(seed, k + 7919), 0..1: an individual's own starting phase. */
export function phase0(seed: number, k: number): number {
  return hash2(seed, k + 7919);
}

/** The tick of the next alive detail: prevTick + minT + floor(hash2(seed, k + prevTick) (maxT - minT + 1)).
 *  hash2 can return exactly 1, so the draw is capped at maxT - minT. */
export function nextAt(prevTick: number, seed: number, k: number, minT: number, maxT: number): number {
  const r = maxT - minT;
  if (!(r > 0)) return prevTick + minT;
  return prevTick + minT + Math.min(r, Math.floor(hash2(seed, k + prevTick) * (r + 1)));
}

export interface Twin { run: number }

/** { run: 0 }. Once, at creation. */
export function makeTwin(): Twin {
  return { run: 0 };
}

/** Call once per tick with two mirrored measures (knee offsets, gait phases): run += 1 if
 *  |a - b| <= tol, else run = 0. Returns run > R14.TWIN_TICKS (true on the 5th matching tick). */
export function twinTick(w: Twin, a: number, b: number, tol: number): boolean {
  w.run = Math.abs(a - b) <= tol ? w.run + 1 : 0;
  return w.run > R14.TWIN_TICKS;
}

/** b moved the least (either way) so that the cyclic gap between a and b over `period` is minGap
 *  or more; b unchanged if it already is. The result is not wrapped into [0, period). minGap is
 *  capped at period / 2; period <= 0 returns b. */
export function untwin(a: number, b: number, minGap: number, period: number): number {
  if (!(period > 0)) return b;
  const g = minGap < period / 2 ? minGap : period / 2;
  let d = (b - a) % period;
  if (d < 0) d += period;                   // 0 <= d < period: b's lead over a
  if (d >= g && period - d >= g) return b;
  return d < period / 2 ? b + (g - d) : b - (g - (period - d));
}
