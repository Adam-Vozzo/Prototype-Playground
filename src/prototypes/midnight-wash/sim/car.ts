import { fractions, roadFrame } from '../core/fractions';
import { clamp, damp, lerp, smooth } from '../core/rng';
import type { Leg } from '../core/leg';
import type { CarState, CarStats, DriveInput, Mods, SimEvent } from '../core/types';
import { carry, led } from './road';

export const DT = 1 / 120;
export const CAR_LENGTH = 4.4, CAR_WIDTH = 1.78;
export const BASE_STATS: CarStats = {
  top: 62, accel: 11, brake: 20, grip: 13, loose: 0.4, boost: 8, nerveMax: 100, heatRate: 17, cooling: 8, bodyMax: 100, fragile: 1, mass: 1100,
};
/** Metres between expansion joints on the elevated roads; none on the mountain. */
export const JOINT: Record<Leg['spec']['place'], number> = { bayshore: 80, inner: 56, coast: 0, touge: 0 };

const GEARS = [0, 0.22, 0.38, 0.55, 0.73, 0.92, 1.3];
/** m/s² the car leans towards the bend for you with the wheel at rest: enough for gentle curves, never for a corner. */
const FOLLOW = 4.6;

const WHOLE = new Set(['gear', 'scrape', 'way', 'joint']);
export function newCar(leg: Leg, stats: CarStats): CarState {
  return fractions({
    leg, s: 0, d: 0, yaw: 0, vs: 0, vd: 0, yawRate: 0, speed: 0, stats: fractions(stats), steer: 0, throttle: 0, braking: false, boosting: false, slide: 0, gear: 1, rev: 0.1, nerve: 30, heat: 20,
    body: stats.bodyMax, draft: 0, flash: 0, ax: 0, ay: 0, bite: 0, scrape: 0, heave: 0, cooked: false,
  }, WHOLE);
}

/** What the tyres, springs and engine remember between steps, one per driven car. */
export class Rig {
  /** Sideways acceleration the tyres are giving, m/s², + right. */
  lat = 0;
  /** 0 fresh … 1 tyres worked hot: sustained cornering grips less than a quick flick. */
  worn = 0;
  /** Angle of the body to where it's going, + nose to the right of its path. */
  angle = 0; spin = 0;
  /** While sliding: which way (nose), the angle asked for, how long, how deep it went. 0 = gripping. */
  way = 0; want = 0; time = 0; deep = 0; clean = true; fade = 0;
  /** Speed still to be handed over by a kick, m/s. */
  shove = 0;
  /** Seconds of boost that cost nothing. */
  free = 0;
  /** Losing a duel right now. */
  behind = false;
  /** 0–1: you've turned into this bend yourself. */
  held = 0;
  sulk = 0; cut = 0; heaveV = 0; lifted = 9; wasThrottle = 0; joint = -1;
  /** Seconds since the last knock, so one crash isn't counted ten times. */
  grace = 9;
  /** Seconds since it last touched a barrier, and how hard: bouncing along one is a single scrape. */
  touched = 9; touch = 0;
  /** The same for other cars: leaning on one is a single bump. */
  bumped = 9; bump = 0;
  /** Seconds along a barrier that haven't been paid for yet. */
  rub = 0;
  constructor() { fractions(this, WHOLE); }
}

/** How much faster flat out a car is with all of somebody's slipstream. The same for you, a rival and the police. */
const TOW = 0.13;
const F = roadFrame(), G = roadFrame();

/** One step of a car under its own power. The same for you, a rival and the police. `say` hears what happened. */
export function drive(c: CarState, R: Rig, input: DriveInput, M: Mods, say: (e: SimEvent) => void): void {
  const S = c.stats, leg = c.leg, W = leg.spec.weather, f = leg.at(c.s, F);
  let V = Math.max(0.01, Math.hypot(c.vs, c.vd)), course = V < 0.5 ? 0 : Math.atan2(c.vd, c.vs);
  const heavy = Math.sqrt(S.mass / 1100), tunnel = leg.inTunnel(c.s), wet = tunnel ? W.wet * 0.25 : W.wet, rain = tunnel ? 0 : W.rain;
  R.grace += DT; R.touched += DT; R.bumped += DT;

  // ── hands on the wheel ──
  const x0 = c.steer, wantX = clamp(input.steer, -1, 1), back = Math.abs(wantX) < Math.abs(x0) || wantX * x0 < 0;
  const rack = ((back ? 11 : 8.5) - 2 * clamp(V / 62, 0, 1)) / (heavy * heavy);
  c.steer = x0 + clamp(wantX - x0, -rack * DT, rack * DT);
  const x = c.steer, ax = Math.abs(x);
  c.throttle = input.throttle; c.braking = input.brake > 0.05;
  if (R.wasThrottle > 0.6 && input.throttle < 0.25) R.lifted = 0;
  R.wasThrottle = input.throttle; R.lifted += DT;

  // ── how much the road will give ──
  leg.at(c.s + 3, G); const ahead = G.slope; leg.at(c.s - 3, G);
  const rise = ((ahead - G.slope) / 6) * V * V, light = clamp(1 + (rise / 9.8) * 0.25, 0.86, 1.12);
  const fast = clamp(V / 62, 0, 1.3), heatShare = c.heat / M.heatLimit;
  let mu = S.grip * (1 - 0.2 * wet * (1 - M.rainGrip)) * (1 + (0.26 + M.fastGrip) * fast * fast) * light;
  mu *= 1 + M.hotGrip * heatShare + M.draftGrip * c.draft + (c.boosting ? M.boostGrip : 0) + (c.braking ? M.brakeGrip : 0);
  const brakes = Math.min(S.brake * input.brake, mu * 1.65), power = input.throttle;
  const spent = clamp(brakes / (mu * 1.9), 0, 0.8), side = Math.sqrt(1 - spent * spent);
  const steady = mu * side, most = steady * lerp(1 + 0.48 / (heavy * heavy), 1, R.worn);

  // ── what the driver is asking for, sideways ──
  const bend = f.curv / Math.max(0.3, 1 - c.d * f.curv), camber = 9.8 * f.bank;
  leg.at(c.s + V * 0.09, G);
  const need = (V * V * G.curv) / Math.max(0.3, 1 - c.d * G.curv) - camber;
  // Once you've turned in, letting the wheel go keeps most of that bend for a moment: on a keyboard, a corner is a few presses rather than a drum roll.
  R.held = x * Math.sign(need) > 0.35 ? Math.min(1, R.held + 5 * DT) : R.held * Math.exp(-DT / (x * need < 0 ? 0.15 : 1));
  const line = FOLLOW + 5.5 * R.held + 7 * led(leg, c.s), flow = carry(leg, c.s, c.d, V), help = clamp(need, -line, line) * (1 - 0.8 * ax);
  const settle = clamp((flow - V * Math.sin(course)) / (0.22 * heavy), -steady * 0.9, steady * 0.9) * (1 - ax) * (1 - ax);
  let ask = x * most * 1.06 + help + settle;
  // Nobody means to drive into a barrier. Let go, or steer away, and the car helps you miss it; keep the wheel over and it's yours.
  const out = Math.sign(c.vd), room = f.half - CAR_WIDTH / 2 - 0.3 - c.d * out;
  if (Math.abs(c.vd) > 1.2 && room < 3) { const save = (c.vd * c.vd) / (2 * Math.max(0.35, room)); if (save > 3) ask -= out * Math.min(save, most) * (1 - 0.65 * clamp(x * out, 0, 1)) * 0.8; }

  // ── sliding ──
  const use = Math.abs(R.lat) / steady, into = x * R.way;
  if (!R.way) {
    // The back lets go: handbrake; braking into a turn; lifting off mid-corner; or a swing from one side to the other.
    let let_go = 0;
    if (V > 9 && ax > 0.35 && Math.sign(x) === Math.sign(R.lat || x)) {
      if (input.slide) let_go = 9;
      else if (use > 0.8) let_go = (use - 0.8) * 2 + S.loose * (2 * input.brake * (input.brake > 0.3 ? 1 : 0) + (R.lifted < 0.45 ? 1.7 : 0) + 0.35 * wet * power + (V < 26 ? 0.45 * power : 0)) + (R.fade > 0 ? 1.4 * S.loose : 0) - 0.8;
    }
    R.want = Math.max(0, R.want + (let_go > 0 ? let_go : -4) * DT);
    if (R.want > 0.42) { R.way = Math.sign(x); R.want = 0.26 + 0.1 * S.loose; R.time = 0; R.deep = 0; R.clean = R.grace > 0.8; say({ t: 'slide', on: true, time: 0, score: 0 }); }
  } else {
    R.time += DT;
    const limit = 0.52 + 0.2 * S.loose + (input.slide ? 0.14 : 0), hold = 0.24 + 0.1 * S.loose;
    // Steer in for more angle, let the wheel float to hold it on the throttle, counter-steer to bring it back.
    if (into > 0.12) R.want += (0.75 + 0.5 * S.loose) * into * (input.slide ? 1.5 : 1) * DT / heavy;
    else if (into < -0.12) R.want += 1.7 * into * DT;
    else R.want = damp(R.want, power > 0.3 || input.slide ? hold : 0, power > 0.3 ? 1.1 : 0.4, DT);
    if (power < 0.25 && !input.slide) R.want -= 0.75 * DT;
    // A slide needs something to feed it: a road that turns, a wheel that's turned.
    if (into < 0.3 && need * R.way < 0.22 * steady) R.want -= 1.1 * DT;
    R.want = clamp(R.want, 0, limit);
    if (R.want < 0.07 || V < 7) {
      const good = R.clean && R.time > 0.4 && V > 11, worth = clamp((R.time - 0.2) * 0.55 + R.deep * 0.8, 0, 1.6);
      R.way = 0; R.want = 0; R.fade = 0.7;
      say({ t: 'slide', on: false, time: R.time, score: Math.round(R.time * 100 * (0.5 + R.deep) * (V / 30)) });
      if (good) { R.shove += (2 + 2.6 * worth) * M.slideKick; R.free = Math.max(R.free, M.slideFree); say({ t: 'kick', power: clamp(worth / 1.4, 0.2, 1), why: 'slide' }); }
      R.time = 0;
    }
  }
  R.fade = Math.max(0, R.fade - DT);
  c.slide = damp(c.slide, R.way ? clamp(Math.abs(R.angle) / 0.42, 0.35, 1) : 0, R.way ? 0.09 : 0.16, DT);
  let scrub = 0;
  if (R.way) {
    // Sideways the tyres are past their best but the whole car pushes round. Left alone, it goes the way the bend goes.
    const all = steady * 1.08 * M.slideGrip, along = clamp(need * R.way, 0, 0.86 * all), calm = clamp((-V * Math.sin(course)) / 0.45, -0.4 * all, 0.4 * all) * (1 - ax);
    ask = R.way * (into > 0 ? lerp(along, all, into) : lerp(along, -0.4 * all, Math.min(1, -into * 1.1))) + calm;
    // Stepping out is what costs: you feel it bite as the tail comes round, then the angle holds its speed.
    scrub += (mu * 0.55 * Math.abs(Math.sin(R.angle)) + 5 * clamp(R.spin * R.way, 0, 2.5) * clamp(V / 30, 0.4, 1.5)) * M.slideScrub + (input.slide ? 3.5 : 0);
    R.deep = Math.max(R.deep, Math.abs(R.angle));
  } else {
    scrub += 1.7 * Math.min(1, use * use) * (0.4 + 0.6 * fast);
    if (input.slide) scrub += 4;
    // Asking for more than there is: the nose washes out and it costs you.
    const over = Math.abs(ask) - steady; if (over > 0 && R.worn > 0.4) scrub += Math.min(4.5, over * 0.55) * R.worn;
    ask = clamp(ask, -most, most);
  }
  R.lat = damp(R.lat, ask, (R.way ? 0.13 : 0.07) * heavy * heavy, DT);
  const work = Math.abs(R.lat) / steady;
  R.worn = clamp(R.worn + (work > 0.82 ? (work - 0.72) * 3.2 : -1.9) * DT, 0, 1);
  c.bite = damp(c.bite, R.way ? 1 : smooth(0.78, 1.12, work), 0.06, DT);

  // ── the body turns: first the nose, then the path ──
  const lean = R.way ? R.way * R.want : 0.045 * (R.lat / steady) + 0.075 * ((ask - R.lat) / steady) + 0.02 * x;
  const quick = (R.way ? 8.5 : 15) / heavy;
  R.spin += ((lean - R.angle) * quick * quick - R.spin * 2 * (R.way ? 0.78 : 0.95) * quick) * DT;
  R.angle += R.spin * DT;

  // ── engine ──
  if (c.cooked) {
    R.sulk -= DT; c.heat = Math.max(M.heatLimit * 0.55, c.heat - S.cooling * 1.6 * DT);
    if (R.sulk <= 0) { c.cooked = false; say({ t: 'cooled' }); }
  }
  R.free = Math.max(0, R.free - DT);
  const boost = input.boost && !c.cooked && V > 5 && (R.free > 0 || c.nerve > (c.boosting ? 0 : 6));
  if (boost !== c.boosting) { c.boosting = boost; if (boost) { R.shove += 1.4; say({ t: 'kick', power: 0.45, why: 'boost' }); } say({ t: 'boost', on: boost }); }
  if (boost) {
    if (R.free <= 0) c.nerve = Math.max(0, c.nerve - 25 * M.boostCost * DT);
    c.heat += S.heatRate * M.boostHeat * DT;
  }
  // No clean air in someone's wake.
  if (c.draft > 0.25) c.heat += 4 * c.draft * M.draftHeat * DT;
  else if (!boost && !c.cooked) c.heat = Math.max(0, c.heat - S.cooling * (1 + (M.rainCool - 1) * rain) * (tunnel ? M.tunnelCool : 1) * DT);
  if (c.heat >= M.heatLimit) { c.heat = M.heatLimit; if (!c.cooked) { c.cooked = true; R.sulk = 4 * M.cookedTime; say({ t: 'overheat' }); } }
  const hurt = 1 - c.body / S.bodyMax;
  const tune = (c.cooked ? 0.6 : 1) * (1 + M.hotPower * heatShare) * (1 + M.hurtPower * hurt) * (1 + M.rainPower * rain) * (tunnel ? 1 + M.tunnelPower : 1) * (1 + (M.nervePower * c.nerve) / S.nerveMax);
  const extra = boost ? M.boostPower * (1 + (tunnel ? M.tunnelBoost : 0) + M.rainBoost * rain + (heatShare > 0.8 ? M.hotBoost : 0) + (hurt > 0.65 ? M.hurtBoost : 0) + (R.behind ? M.behindBoost : 0)) : 0;
  const top = S.top * (0.35 + 0.65 * tune) * (1 + TOW * c.draft * M.draftPower) + 12 * extra;
  R.cut = Math.max(0, R.cut - DT);
  const pull = S.accel * tune * Math.max(0, 1 - Math.pow(V / top, 2.2)) * (R.way ? 0.62 : 1) * (R.cut > 0 ? 0.3 : 1);
  const before = V;
  const push = power * (pull + S.boost * extra * clamp((top + 4 - V) / 8, 0, 1) + 3.4 * c.draft * M.draftPower) * Math.cos(R.angle);
  const drag = scrub + (1 - power) * (0.8 + 2.4 * fast * fast) + brakes;
  V = Math.max(0, V + (push - f.slope * 9.8 * Math.cos(course)) * DT - Math.min(V, drag * DT));
  if (V > top) V = damp(V, top, 2.2, DT);
  if (R.shove > 0.01) { const give = R.shove * (1 - Math.exp(-DT / 0.16)); R.shove -= give; V += give; }

  // ── move, letting the road turn underneath ──
  const ds = (V * Math.cos(course)) / Math.max(0.3, 1 - c.d * f.curv);
  c.s += ds * DT; c.d += V * Math.sin(course) * DT;
  const slow = clamp((V - 1) / 6, 0, 1);
  course += ((R.lat + camber * 0.9) / Math.max(V, 7)) * slow * DT - f.curv * ds * DT;
  if (slow < 1) course = damp(course, 0, 0.4 + slow, DT);
  course = clamp(course, -0.95, 0.95);
  c.vs = V * Math.cos(course); c.vd = V * Math.sin(course); c.speed = V;
  const yaw = course + R.angle * slow; c.yawRate = damp(c.yawRate, (yaw - c.yaw) / DT + bend * ds, 0.03, DT); c.yaw = yaw;
  c.ax = damp(c.ax, (V - before) / DT, 0.07, DT); c.ay = damp(c.ay, R.lat, 0.05, DT);
  c.flash = Math.max(0, c.flash - DT);

  // ── springs, joints, gears ──
  const gap = JOINT[leg.spec.place];
  let knock = 0;
  if (gap) { const k = Math.floor(c.s / gap); if (R.joint >= 0 && k !== R.joint && V > 6) { knock = 0.32 * clamp(V / 50, 0.3, 1.2); say({ t: 'joint', power: clamp(V / 70, 0, 1) }); } R.joint = k; }
  R.heaveV += (-rise * 0.5 - c.heave * 130 - R.heaveV * 13) * DT + knock; c.heave = clamp(c.heave + R.heaveV * DT, -0.12, 0.14);
  const full = S.top * 1.05, g = c.gear;
  if (g < 6 && V > GEARS[g]! * full * 0.985) { c.gear++; R.cut = 0.1; } else if (g > 1 && V < GEARS[g - 1]! * full * 0.8) c.gear--;
  if (c.gear !== g) say({ t: 'shift', up: c.gear > g, gear: c.gear });
  const rev = clamp(V / (GEARS[c.gear]! * full) + (R.way ? 0.12 * power : 0) + (boost ? 0.03 : 0), 0.12, 1);
  c.rev = damp(c.rev, rev, 0.045, DT);
}

/** Half of how much road the car covers sideways, tail out or not. */
export const reach = (c: { yaw: number }): number => 0.5 * CAR_WIDTH * Math.cos(c.yaw) + 0.32 * CAR_LENGTH * Math.abs(Math.sin(c.yaw));
