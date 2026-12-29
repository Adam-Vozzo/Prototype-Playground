import * as T from 'three';
import type { Player } from '../../game/types';
import type { Gait } from './gait';
import { clamp, lerp, MIDDLE, smooth, UP, type Pose } from './pose';
import { over } from './doing';

/** What the poses are worked out from: the player, plus things measured or remembered between frames. */
export interface Scene {
  p: Player;
  gait: Gait;
  /** Seconds since the hero was made. */
  time: number;
  /** Speed and push, turned to face the way Ravel faces (x left, z forward). */
  vel: T.Vector3;
  push: T.Vector3;
  /** The wind on the body, faced the same way, m/s. */
  wind: T.Vector3;
  /** Metres the knees give after a landing. */
  give: number;
  /** Seconds since the last turn in the air and the last wall jump, large when long ago. */
  flip: number;
  kick: number;
  /** Seconds since the wick was lit or put out. */
  lit: number;
  /** Seconds since Ravel last did anything but stand. */
  still: number;
  /** Which leg leads in the air: 0 left, 1 right. */
  lead: number;
  /** World to node space (origin between the feet, upright, facing +Z). */
  near(world: T.Vector3, out: T.Vector3): T.Vector3;
  /** Height of the floor at a place in node space, within a step of the feet. */
  ground(x: number, z: number): number;
}

const { sin, cos, PI, abs, max, min } = Math;
const a = new T.Vector3(),
  b = new T.Vector3(),
  c = new T.Vector3(),
  d = new T.Vector3();
const tilt = new T.Quaternion(),
  askew = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 0, 1), 0.4);

/** A name for what Ravel is doing. When it changes the pose may jump, and the blends hide the seam. */
export function cue(s: Scene): string {
  const { p } = s;
  let base: string = p.move;
  if (p.seizedBy) base = 'seized';
  else if (p.move === 'pole') base = 'pole-' + (p.pole?.stance ?? 'stand');
  else if (p.learning && p.learning.t > 0) base = 'learn';
  else if (p.move === 'sit' && p.sewing) base = 'sew';
  else if (p.move === 'ground' && p.lain != null) base = p.lain < 0 ? 'lie' : p.lain < SAT ? 'situp' : 'getup';
  else if (p.move === 'ground') base = p.crouch ? 'crouch' : (p.mending ?? 0) > 0 ? 'mend' : 'ground';
  else if (p.move === 'air') base = p.turn ? (p.turn.t < 0 ? 'coil' : 'flung') : s.kick < 0.42 ? 'kick' : 'air';
  else if (p.move === 'ledge') base = (p.ledge?.climb ?? 0) > 0 ? 'mantle' : 'ledge';
  else if (p.move === 'swing' && p.line?.mode === 'zip') base = 'zip';
  let doing = '';
  if (p.attack) doing = p.attack.kind;
  else if (p.lens) doing = 'lens';
  else if (p.aiming) doing = 'aim';
  else if (p.carrying) doing = 'carry';
  else if (p.line && p.move !== 'swing') doing = 'line-' + (p.line.mode ?? 'fire');
  else if (p.unpicking) doing = p.unpicking.beat < 0.68 ? 'unpick' : 'unpicked';
  else if (p.tolled && p.tolled.t < 0.42) doing = 'toll';
  else if (p.fumble) doing = 'fumble-' + p.fumble.id;
  else if (s.lit < 0.42 && p.move !== 'cling' && p.move !== 'ledge') doing = 'wick';
  else if (base === 'ground') doing = idling(s);
  return base + '/' + doing;
}
/** Small habits after standing about for a while. */
function idling(s: Scene) {
  if (s.still < 2.2) return '';
  const t = (s.still - 2.2) % 13;
  return t > 8 && t < 9.7 ? 'hat' : 'pocket';
}
/** Seconds for half the seam to fade, by what is starting. */
export function seam(cue: string, was: string): number {
  const [base, doing] = cue.split('/');
  if (doing && doing === was.split('/')[1]) return 0.045; // same blow, different footing
  if (/slash|rise/.test(doing)) return 0.014;
  if (doing === 'throw') return 0.018;
  if (/fumble|unpick|wick/.test(doing)) return 0.03;
  if (doing === 'toll') return 0.014;
  if (doing === 'plunge' || base === 'plunge') return 0.028;
  if (base === 'dash') return 0.022;
  if (base === 'coil' || base === 'flung') return 0.018;
  if (/slash|rise/.test(was)) return 0.085;
  if (base === 'stagger' || base === 'seized') return 0.03;
  if (base === 'ground' && /^(air|glide|plunge|swing)/.test(was)) return 0.035;
  if (/^(sit|sew|learn)$/.test(base) || doing === 'pocket' || doing === 'hat') return 0.13;
  if (base === 'dead') return 0.06;
  if (base === 'lie') return 0.01;
  if (base === 'situp') return 0.05;
  if (base === 'getup' || was.startsWith('getup')) return 0.11;
  if (/^(cling|ledge|pole|swing|zip|slide|kick)/.test(base)) return 0.05;
  return 0.07;
}

export function act(s: Scene, pose: Pose) {
  const { p } = s;
  pose.reset();
  if (p.seizedBy) return seized(s, pose);
  moves[p.attack?.kind === 'plunge' ? 'plunge' : p.move](s, pose);
  over(s, pose);
}

const moves: Record<Player['move'], (s: Scene, o: Pose) => void> = {
  ground(s, o) {
    if (s.p.lain != null) return waking(s, o, s.p.lain);
    if (s.p.learning && s.p.learning.t > 0) receive(s, o, s.p.learning.t);
    else if (s.p.crouch) crouch(s, o);
    else if ((s.p.mending ?? 0) > 0) mend(s, o);
    else run(s, o);
  },
  air,
  dash,
  slide,
  cling,
  ledge,
  pole,
  swing,
  glide,
  swim,
  plunge,
  stagger,
  sit,
  dead,
};

/* ---------- on foot ---------- */

/** Stand the legs on the gait's feet. */
function feet(s: Scene, o: Pose) {
  for (let i = 0; i < 2; i++) {
    const f = s.gait.feet[i];
    s.near(f.at, a);
    o.legs[i].on(a.x, a.y + f.lift, a.z, f.pitch, f.yaw - s.p.yaw);
    o.legs[i].knee.set((i ? -1 : 1) * 0.12, 0.1, 1);
  }
}
/** Put one foot somewhere particular instead, on whatever floor is there. */
export function stand(s: Scene, o: Pose, i: number, x: number, z: number, pitch = 0, yaw = 0) {
  return o.legs[i].on(x, s.ground(x, z), z, pitch, yaw);
}
function run(s: Scene, o: Pose) {
  const { gait, time: t } = s,
    v = gait.pace,
    go = gait.moving,
    r = smooth(v, 1.6, 5.8),
    fast = smooth(v, 6.4, 9.2),
    // Where the left foot is in its step; the hips drop as each foot takes the weight.
    turn = gait.phase * 2 * PI,
    beat = cos(2 * (turn - gait.duty * PI)),
    stride = cos(turn - 0.35);
  const still = 1 - go,
    breath = sin(t * 1.75);
  feet(s, o);

  o.pivot = 0;
  o.pitch = go * (0.03 + 0.09 * r + 0.13 * fast) + clamp(s.push.z * 0.006, -0.2, 0.2);
  o.roll = clamp(-s.push.x * 0.008, -0.3, 0.3);
  o.hipsAt.y = -0.012 * still - go * (0.022 + 0.035 * r + 0.012 * fast) - go * beat * lerp(0.012, 0.034, r) - s.give;
  o.hipsAt.x = (0.014 * sin(t * 0.55) - 0.016) * still + go * 0.012 * sin(turn) * (1 - r);
  o.hipsAt.z = -s.give * 0.25;
  o.hips.set(
    0.05 + go * 0.12 * (r + fast) + s.give * 0.6,
    -0.2 * stride * go * (0.6 + 0.4 * r),
    -0.05 * sin(turn) * go + 0.05 * still,
  );
  o.chest.set(
    0.03 + 0.016 * breath * still + go * (0.05 + 0.11 * r + 0.1 * fast) + s.give * 1.5,
    -0.05 * still + stride * go * lerp(0.26, 0.46, r),
    0.04 * sin(turn) * go + (0.02 * sin(t * 0.55) - 0.07) * still,
  );
  o.neck.set(-0.02 - go * 0.1 * r, -stride * 0.12 * go, 0);
  o.head.set(-0.02 - 0.012 * breath * still - go * (0.1 * r + 0.16 * fast) - s.give * 1.2, -stride * 0.1 * go, 0);

  const L = o.arms[0];
  L.set(
    lerp(0.1 + 0.03 * breath, lerp(-0.42 * stride, -0.05 - 1.0 * stride, r), go) - fast * 0.35 - s.give * 1.5,
    0.16 + 0.12 * r * go + s.give * 3.2,
    lerp(0.38, lerp(0.45, 1.45, r) - 0.25 * stride, go) - fast * 0.35,
    lerp(0.35, 0.85, r * go),
    0.25 * r * go,
  );
  // At rest the Crook stands on its heel like a staff; running, it trails low behind and out to the right.
  // Either way the hook opens sideways, because from behind that is what tells it from a stick.
  const w = smooth(go) * smooth(v, 0.8, 2.6),
    pump = stride * go * lerp(0.05, 0.1, r);
  o.staff(
    lerp(-0.255, -0.235, w) - s.give * 0.3,
    lerp(0.62, 0.6 - 0.05 * fast, w) + 0.02 * beat * w - s.give,
    lerp(0.1, -0.02 + pump, w),
    lerp(-0.045 - 0.05 * go, -0.46 + 0.05 * stride, w),
    lerp(1, lerp(0.42, 0.2, fast) + pump * 1.2, w),
    lerp(0.03 - 0.25 * go, -0.85, w),
    lerp(-0.09, 0.02, w),
  );
  o.barb.set(lerp(-1, -0.3, w), lerp(0, 0.9, w), lerp(0.4, 0.2, w));
  const habit = go < 0.05 && !s.p.attack ? idling(s) : '';
  if (habit === 'pocket') {
    L.to(0.168, 0.565 + 0.004 * breath, 0.075, 0.5);
    L.fingers.set(-0.15, -1, 0.35);
    L.palm.set(-1, 0, 0.2);
    L.elbow.set(1, 0, -0.9);
  } else if (habit === 'hat') {
    const push = sin(clamp(((s.still - 2.2) % 13) - 8.4, 0, 1) * PI);
    L.to(0.13, 1.115 + 0.03 * push, 0.205 - 0.015 * push, 0.7);
    L.fingers.set(-0.5, 0.75, 0.1);
    L.palm.set(-0.1, 0, -1);
    L.elbow.set(1, -0.5, 0.2);
    o.bellTilt.x = -0.13 * push;
    o.head.x -= 0.08 * push;
  }
  weathered(s, o, still);
  o.stretch = 1 - Math.min(0.13, s.give * 0.55);
  if (s.give > 0.15) {
    // Came down hard: one hand goes to the floor.
    const k = smooth(s.give, 0.15, 0.21) * (1 - 0.8 * go);
    L.to(lerp(0.3, 0.2, k), lerp(0.5, 0.05, k), lerp(0.1, 0.2, k), 0);
    L.palm.set(0, -1, 0.2);
    L.fingers.set(0.3, -0.2, 1);
    L.elbow.set(1, 0.4, -0.3);
  }
}
/** Leaning on the wind with a hand on the hat; or arms wrapped round, against the cold. */
function weathered(s: Scene, o: Pose, still: number) {
  const { wind, p } = s,
    blow = Math.hypot(wind.x, wind.z),
    cold = p.cold ?? 0,
    L = o.arms[0];
  if (cold > 0.3) {
    const shake = sin(s.time * 53) * smooth(cold, 0.3, 0.9);
    o.chest.y += shake * 0.018;
    o.head.z += shake * 0.012;
    o.head.x += 0.1 * smooth(cold, 0.4, 0.9);
    o.chest.x += 0.12 * smooth(cold, 0.4, 0.9);
    const hug = smooth(cold, 0.35, 0.55) * still;
    if (hug > 0.02 && blow < 4) {
      // The free hand rubs the other arm.
      L.to(lerp(0.24, -0.13, hug), lerp(0.55, 0.83, hug) + 0.035 * sin(s.time * 9) * hug, lerp(0.02, 0.15, hug), 0.35);
      L.elbow.set(0.7, -0.6, 0.5);
      L.palm.set(-0.3, 0, -1);
      L.fingers.set(-1, 0.15, 0.1);
    }
  }
  if (blow < 1.5) return;
  const hard = smooth(blow, 1.5, 9),
    buffet = 1 + 0.25 * sin(s.time * 7.3) + 0.15 * sin(s.time * 17);
  o.pitch += clamp(-wind.z * 0.026 * buffet, -0.2, 0.34);
  o.roll += clamp(wind.x * 0.022 * buffet, -0.24, 0.24);
  o.hipsAt.y -= 0.035 * hard;
  o.head.x += 0.16 * hard * max(0, -wind.z / blow);
  o.lids = max(o.lids, 0.35 * hard * max(0, -wind.z / blow));
  if (blow > 4.5 && !s.p.attack) {
    L.to(0.15, 1.17, 0.15 + 0.006 * sin(s.time * 21), 0.7, true);
    L.fingers.set(-0.5, 0.75, 0.1);
    L.palm.set(-0.2, 0, -1);
    L.elbow.set(1, -0.3, 0.2);
    o.bellTilt.x += -0.06 * sin(s.time * 13) * hard;
  }
}
function crouch(s: Scene, o: Pose) {
  const { gait, time: t } = s,
    go = gait.moving,
    turn = gait.phase * 2 * PI,
    stride = cos(turn - 0.35);
  feet(s, o);
  o.legs[0].knee.set(0.5, 0.1, 1);
  o.legs[1].knee.set(-0.5, 0.1, 1);
  o.hipsAt.set(0.02 * sin(turn) * go, -0.2 - 0.012 * cos(2 * turn) * go - s.give * 0.6, -0.05);
  o.hips.set(0.5, -0.16 * stride * go, 0);
  o.chest.set(0.36 + 0.02 * sin(t * 1.9), 0.18 * stride * go + 0.06, 0);
  o.neck.x = -0.3;
  o.head.x = -0.36;
  o.arms[0].set(0.75 - 0.3 * stride * go, 0.32, 0.95, 0.2);
  o.pitch = clamp(-s.wind.z * 0.012, -0.08, 0.16);
  o.staff(-0.25, 0.42, 0.06 + 0.04 * stride * go, -0.12, 0.2, -1, 0.02);
  o.barb.set(-0.2, 1, 0);
}
/** Down on one knee, sewing: the needle hand pulls the thread long, then comes back. */
function mend(s: Scene, o: Pose) {
  const pull = 0.5 - 0.5 * cos(s.time * 1.9 * 2 * PI);
  stand(s, o, 0, 0.12, 0.17, 0, 0.15);
  stand(s, o, 1, -0.09, -0.17, 1.15, -0.1);
  o.legs[1].knee.set(-0.25, -0.6, 1);
  o.hipsAt.set(-0.01, -0.255, -0.02);
  o.hips.set(0.12, -0.12, 0);
  o.chest.set(0.3, 0.3, 0.05);
  o.neck.set(0.24, 0.12, 0);
  o.head.set(0.3, 0.12, 0.08);
  o.look = 0;
  o.sling();
  o.arms[0].to(0.15, 0.47, 0.16, 0.7);
  o.arms[0].elbow.set(1, -0.2, -0.6);
  o.arms[0].palm.set(-1, 0, -0.4);
  o.arms[0].fingers.set(-0.4, -0.5, 0.6);
  o.arms[1].to(0.06 - 0.24 * pull, 0.5 + 0.17 * pull, 0.2 + 0.05 * pull, 0.8);
  o.arms[1].elbow.set(-1, -0.1 + 0.4 * pull, -0.4);
  o.arms[1].palm.set(0.4, -0.3, -0.8);
  o.arms[1].fingers.set(0.8, -0.4, 0.2);
}
/** Something found, held up to be looked at: gathered in, lifted on tiptoe, and then taken to heart. */
function receive(s: Scene, o: Pose, t: number) {
  const dip = smooth(t, 0, 0.22) * (1 - smooth(t, 0.28, 0.7)),
    up = smooth(t, 0.28, 0.75),
    home = smooth(t, 1.95, 2.25),
    high = up * (1 - home),
    sway = sin(s.time * 2.2) * high;
  stand(s, o, 0, 0.095, 0.05, 0.75 * high, 0.2);
  stand(s, o, 1, -0.095, -0.03, 0.75 * high, -0.2);
  o.hipsAt.set(0.01 * sway, -0.13 * dip + 0.055 * high - 0.05 * home, 0);
  o.hips.x = 0.25 * dip + 0.1 * home;
  o.chest.set(0.35 * dip - 0.22 * high + 0.18 * home, 0.05 * sway, 0);
  o.neck.x = 0.2 * dip - 0.3 * high + 0.2 * home;
  o.head.set(0.3 * dip - 0.42 * high + 0.3 * home, 0, 0.04 * sway);
  o.bellTilt.x = -0.14 * high;
  o.look = 0;
  o.lids = smooth(home, 0.3, 0.9);
  o.sling();
  o.stretch = 1 + 0.03 * high;
  for (const h of o.arms) {
    h.to(h.side * lerp(0.07, lerp(0.2, 0.045, home), up), lerp(0.86, lerp(1.42, 0.86, home), up), lerp(0.24, lerp(0.12, 0.2, home), up), lerp(0.25, lerp(0.05, 0.9, home), up));
    h.elbow.set(h.side, -0.4 + 0.3 * high, -0.1);
    h.palm.set(-h.side * 0.6, lerp(1, 0.5, high), -0.2);
    h.fingers.set(h.side * 0.25 * high, 1, 0.3);
  }
}
/** Where the working hand is, `t` seconds into sewing something in: long pulls, round and round, or three blows. Node space. */
export function needle(kind: string, t: number, out: T.Vector3) {
  if (kind === 'spool') {
    const n = t * 1.9 * 2 * PI;
    return out.set(-0.05 + 0.1 * sin(n), 0.47 + 0.1 * cos(n), 0.33);
  }
  if (kind === 'temper') {
    // Slow up, quick down, a small bounce.
    const n = (t * 1.5 + 0.42) % 1,
      k = n < 0.12 ? 0.25 * sin((n / 0.12) * PI) : n < 0.8 ? smooth(n, 0.12, 0.8) : 1 - ((n - 0.8) / 0.2) ** 2;
    return out.set(-0.03 - 0.12 * k, 0.5 + 0.42 * k, 0.32 - 0.16 * k);
  }
  const pull = 0.5 - 0.5 * cos(t * 1.9 * 2 * PI);
  return out.set(0.03 - 0.3 * pull, 0.45 + 0.27 * pull, 0.29 + 0.04 * pull);
}
/** Cross-legged with it in the lap. */
function sew(o: Pose, kind: string, t: number) {
  const done = smooth(t, 2.7, 2.95);
  o.chest.set(0.42 - 0.3 * done, 0.12, 0);
  o.neck.set(0.24 - 0.2 * done, 0.05, 0);
  o.head.set(0.36 - 0.5 * done, 0.05, 0.08);
  o.look = 0;
  o.lids = done;
  o.sling();
  const [L, R] = o.arms;
  L.to(0.17, 0.4, 0.23, 0.6);
  L.elbow.set(1, -0.1, -0.5);
  L.palm.set(-0.8, 0.5, 0);
  L.fingers.set(-0.3, -0.1, 1);
  needle(kind, t, a);
  R.to(a.x, a.y, a.z, 0.9);
  R.elbow.set(-1, 0.1, -0.4);
  R.palm.set(0.5, -0.6, -0.3);
  R.fingers.set(0.6, -0.4, 0.6);
  o.chest.y += a.x * 0.35;
  o.head.y -= a.x * 0.2;
  if (kind === 'temper') o.chest.x += 0.25 * (0.9 - a.y);
}
function slide(s: Scene, o: Pose) {
  const t = s.p.moveTime,
    down = smooth(t, 0, 0.08),
    shake = sin(s.time * 41) * 0.008;
  o.pivot = 0.1;
  o.hipsAt.set(0, -0.33 + shake, -0.1);
  o.hips.set(-0.95 * down, 0.25, 0.06);
  o.chest.set(0.42, 0.05, -0.05);
  o.neck.x = 0.24;
  o.head.set(0.2, -0.2, 0);
  stand(s, o, 0, 0.1, 0.5, -0.5, 0.1);
  stand(s, o, 1, -0.12, 0.2, 0.1, -0.35).at.y += 0.03;
  o.legs[1].knee.set(-0.7, 0.8, 0.6);
  o.arms[0].to(0.3, 0.07 + shake, -0.26, 0);
  o.arms[0].palm.set(0, -1, 0);
  o.arms[0].fingers.set(0.7, -0.3, -0.7);
  o.arms[0].elbow.set(0.8, 0.5, -0.8);
  o.staff(-0.3, 0.4, 0.05, -0.32, 0.42, -0.85, 0.05);
  // Heels down the tin, free arm out to balance on the bends.
  if (s.p.chute) {
    o.pitch = Math.atan2(-s.vel.y, Math.max(2, s.vel.z));
    o.chest.x -= 0.16;
    o.roll = clamp(-s.push.x * 0.006, -0.19, 0.19);
    o.arms[0].to(0.61, 0.49 + o.roll, 0, 0);
  }
}
function stagger(s: Scene, o: Pose) {
  const t = s.p.moveTime,
    k = 1 - smooth(t, 0.12, 0.5),
    reel = sin(t * 15) * k;
  if (s.p.grounded) feet(s, o);
  else {
    o.legs[0].set(0.8 + 0.2 * reel, 0.9, 0.3, 0.2);
    o.legs[1].set(0.2 - 0.2 * reel, 0.7, 0.4, 0.2);
  }
  o.pivot = 0;
  o.pitch = -0.3 * k;
  o.roll = 0.1 * reel;
  o.hipsAt.y = -0.06 - 0.03 * k;
  o.hips.set(0.25 * k, 0.12 * reel, 0);
  o.chest.set(-0.3 * k + 0.2 * (1 - k), 0.35 * k + 0.12 * reel, 0.08);
  o.neck.x = -0.15 * k;
  o.head.set(-0.22 * k + 0.1, 0.2 * reel, 0.12 * k);
  o.look = 0.2;
  o.lids = smooth(k, 0.5, 0.8);
  o.arms[0].set(0.9 * k + 0.3, 1.15 * k + 0.2, 0.7, 0.1);
  o.staff(-0.36, 0.66 + 0.16 * k, 0.08 + 0.1 * k, -0.7, 0.45 + 0.4 * k, -0.45, 0);
}

/* ---------- off the ground ---------- */

/**
 * Turned on the bias. Wound up small against the way it will go; then along it like a needle, the Crook for a point, unwinding
 * once round as it leaves, which is what throws the coat out.
 */
function flung(s: Scene, o: Pose, turn: NonNullable<Player['turn']>) {
  const steep = Math.asin(clamp(turn.dir.y, -1, 1)),
    over = PI / 2 - steep,
    hand = s.lead ? -1 : 1,
    [L] = o.arms;
  o.pivot = 0.62;
  if (turn.t < 0) {
    const k = smooth(-turn.t, 0.09, 0);
    whole(o, over * (0.35 + 0.2 * k), -hand * (0.9 + 1.1 * k));
    o.legs[0].set(1.75, 2.35, 0.5, 0.06);
    o.legs[1].set(1.5, 2.45, 0.6, 0.06);
    o.hips.x = 0.3;
    o.chest.set(0.62, -hand * 0.45, 0);
    o.neck.x = 0.2;
    o.head.x = -0.25;
    L.to(0.05, 0.86, 0.26, 0.9, true);
    point(o, -0.24, 0.66, -0.06, over, 0.5);
    o.stretch = 0.86;
    return;
  }
  // Longer and straighter the harder it went, and loose again as it slows.
  const slow = smooth(turn.t, 0.18 + 0.2 * turn.power, 0.42 + 0.5 * turn.power),
    k = 1 - slow,
    round = clamp(turn.t / (0.3 + 0.12 * turn.power)),
    flutter = sin(s.time * 31) * 0.05 * k;
  whole(o, over * (0.92 - 0.3 * slow), hand * ((1 - (1 - round) ** 2.4) * (2 * PI + 2) - 2));
  o.legs[0].set(lerp(0.7, -0.12 + flutter, k), lerp(1.3, 0.2, k), 0.9, 0.03);
  o.legs[1].set(lerp(0.1, 0.42 - flutter, k), lerp(0.8, 1.0, k), 0.85, 0.05);
  o.hips.x = -0.08 * k;
  o.chest.set(-0.12 * k, -hand * 0.18, 0);
  o.neck.x = -0.28 * k;
  o.head.x = -0.34 * k;
  o.look = 0.25;
  point(o, -0.12, lerp(1.0, 1.34, k), 0.14, over, 0.55 * slow);
  L.set(lerp(0.5, -0.5 + flutter, k), lerp(0.9, 0.22, k), 0.2, 0.15);
  o.stretch = 1 + (0.1 + 0.12 * turn.power) * (1 - smooth(turn.t, 0, 0.22));
}
/** Lean the whole of Ravel forward, and turn them about their own length. */
const whole = (o: Pose, lean: number, roll: number) => (o.tilt = tilt.setFromAxisAngle(ACROSS, lean).multiply(roller.setFromAxisAngle(UP, roll)));
/** The Crook pointing the way they are thrown, held at a place on the body; `off` tips it back towards upright. */
function point(o: Pose, x: number, y: number, z: number, lean: number, off: number) {
  o.arms[1].to(x, y, z, 1, true);
  o.aim.set(0.04, cos(lean * (1 - off)), sin(lean * (1 - off)));
  o.barb.set(0, -o.aim.z, o.aim.y);
}
const ACROSS = new T.Vector3(1, 0, 0),
  roller = new T.Quaternion();
function air(s: Scene, o: Pose) {
  if (s.p.turn && s.p.move === 'air') return flung(s, o, s.p.turn);
  const vy = s.vel.y,
    up = smooth(vy, 2.5, 8),
    fall = smooth(-vy, 2.5, 9),
    top = 1 - max(up, fall),
    flap = sin(s.time * 13) * fall,
    ahead = clamp(s.vel.z / 7, -1, 1);
  const lead = o.legs[s.lead],
    trail = o.legs[1 - s.lead];
  lead.set(
    up * 0.95 + top * 1.85 + fall * (0.65 + 0.06 * flap),
    up * 1.35 + top * 2.3 + fall * 0.85,
    up * 0.45 + top * 0.3 - fall * 0.1,
    0.08,
  );
  trail.set(
    up * -0.4 + top * 1.25 + fall * (0.05 - 0.08 * flap),
    up * 0.35 + top * 2.15 + fall * (0.75 + 0.1 * flap),
    up * 0.75 + top * 0.35 + fall * 0.2,
    0.1,
  );
  o.pitch = 0.16 * ahead * (up + top) - 0.05 * fall;
  o.roll = clamp(-s.vel.x * 0.02, -0.25, 0.25);
  o.hips.set(up * 0.05 + top * -0.22 + fall * 0.12, 0, 0);
  o.chest.set(up * -0.2 + top * 0.5 + fall * 0.18, (s.lead ? -1 : 1) * 0.14 * up, 0);
  o.neck.x = up * -0.12 + top * 0.05 + fall * 0.12;
  o.head.x = up * -0.22 + top * -0.1 + fall * 0.2;
  // Arms throw up on the way up, gather in, then spread and paddle on the way down.
  const L = o.arms[0];
  L.set(
    up * 2.45 + top * 0.8 + fall * (0.55 + 0.2 * flap),
    up * 0.32 + top * 0.55 + fall * (1.62 + 0.14 * flap),
    up * 0.35 + top * 1.15 + fall * 0.45,
    up * 0.1 + top * 0.6 + fall * 0.05,
  );
  o.staff(
    up * -0.24 + top * -0.26 + fall * (-0.37 - 0.01 * flap),
    up * 0.62 + top * 0.76 + fall * (0.94 + 0.02 * flap),
    up * -0.08 + top * 0.12 + fall * 0.02,
    up * -0.16 + top * -0.35 + fall * -0.62,
    up * -0.42 + top * 0.3 + fall * 0.62,
    up * -0.9 + top * -0.88 + fall * -0.46,
    0.03,
  );
  o.barb.set(-0.2, 1, -0.2);
  o.stretch = 1 + 0.07 * up - 0.04 * top + 0.03 * fall;
  // A full twist off a wall.
  if (s.kick < 0.42) {
    const k = clamp(s.kick / 0.38),
      push = 1 - smooth(k, 0.05, 0.4),
      back = o.legs[1],
      R = o.arms[1].at;
    o.spin = 2 * PI * (1 - k) * (1 - k) * (s.lead ? -1 : 1);
    back.fwd = lerp(back.fwd, -0.75, push);
    back.bend = lerp(back.bend, 0.1, push);
    back.toe = lerp(back.toe, 0.8, push);
    L.set(lerp(1.1, L.fwd, k), lerp(0.35, L.out, k), lerp(1.5, L.bend, k), 0.6);
    R.set(lerp(-0.12, R.x, k), lerp(0.78, R.y, k), lerp(0.22, R.z, k));
  }
}
/** Everything back and flat: a thrown knife with a scarf on it. */
function dash(s: Scene, o: Pose) {
  const k = smooth(s.p.moveTime, 0, 0.04);
  o.pivot = 0.62;
  o.pitch = 1.02;
  o.hipsAt.set(0, -0.06, 0.05);
  o.hips.x = -0.08;
  o.chest.set(0.12, -0.22, 0);
  o.neck.x = -0.45;
  o.head.x = -0.5;
  o.look = 0.2;
  o.legs[0].set(0.55, 1.1, 0.7, 0.04);
  o.legs[1].set(-0.38, 0.22, 0.85, 0.04);
  o.arms[0].set(-0.75, 0.3, 0.12, 0.1);
  o.arms[1].to(-0.27, 0.68, -0.13, 1, true);
  o.aim.set(-0.16, -0.95, -0.2);
  o.barb.set(0, 0, -1);
  o.stretch = 1 + 0.2 * k;
}
function glide(s: Scene, o: Pose) {
  const t = s.time,
    sway = sin(t * 2.1),
    lean = clamp(s.vel.z * 0.05, -0.3, 0.42),
    side = clamp(-s.vel.x * 0.05, -0.35, 0.35);
  // Hangs from the rim, so the body swings back under the bell when it moves.
  o.pivot = 1.25;
  o.pitch = lean * 0.9 + 0.05 * sway;
  o.roll = side + 0.06 * sin(t * 1.4);
  o.hipsAt.y = -0.02 + 0.012 * sway;
  o.chest.set(-0.06, 0.05 * sway, 0);
  o.neck.x = 0.05;
  o.head.set(0.06, 0, 0.05 * sway);
  o.legs[0].set(0.42 + 0.13 * sway - lean * 0.4, 0.75 - 0.12 * sway, 0.5, 0.06);
  o.legs[1].set(0.02 - 0.15 * sway - lean * 0.4, 0.5 + 0.14 * sway, 0.6, 0.06);
  o.bell = 1;
  o.bellTilt.set(lean * -0.2 + 0.04 * sway, 0, side * -0.4);
  o.sling();
  for (const h of o.arms) {
    h.to(h.side * 0.275, 1.285, 0.0, 0.95, true);
    h.elbow.set(h.side, -0.2, 0.3);
    h.grip.set(0, 0, 1);
    h.fingers.set(-h.side * 0.35, 1, 0);
  }
}
/** Hook first, both hands on the shaft, knees out of the way. */
function plunge(s: Scene, o: Pose) {
  const wind = 1 - smooth(s.p.moveTime, 0.02, 0.09),
    shiver = sin(s.time * 60) * 0.004;
  o.hipsAt.y = 0.05 + 0.08 * wind;
  o.hips.x = 0.12;
  o.chest.set(0.35 - 0.4 * wind, 0, 0);
  o.neck.x = 0.3 - 0.2 * wind;
  o.head.x = 0.28;
  o.look = 0;
  o.legs[0].set(1.65, 2.15, 0.35, 0.3);
  o.legs[1].set(1.45, 2.2, 0.35, 0.3);
  o.staff(-0.03 + shiver, 0.84 + 0.22 * wind, 0.19, 0.0, -1, 0.05 - 0.5 * wind, 0.08);
  o.arms[1].elbow.set(-1, 0.3, -0.2);
  o.arms[0].elbow.set(1, 0.3, -0.2);
  o.both = -0.17;
  o.barb.set(0, 0, 1);
  o.stretch = 1.06;
}

/* ---------- on walls, ledges and poles ---------- */

function cling(s: Scene, o: Pose) {
  const { p, time: t } = s,
    vy = s.vel.y,
    slip = smooth(-vy, 0.4, 2.2),
    going = smooth(Math.hypot(vy, s.vel.x), 0.4, 1.6) * (1 - slip),
    swap = sin((p.pos.y * 1.9 + p.pos.x + p.pos.z) * 1.6 * PI) * going;
  o.hipsAt.set(0, -0.03 - 0.06 * slip, 0.045);
  o.hips.x = 0.1;
  o.chest.set(-0.12 - 0.08 * slip, 0.05, 0);
  o.neck.x = -0.05 + 0.18 * slip;
  o.head.set(-0.1 + 0.3 * slip, 0.12 * sin(t * 0.6), 0);
  o.sling();
  for (const h of o.arms) {
    h.to(h.side * 0.17, 1.04 + h.side * (0.05 + 0.12 * swap) + 0.05 * slip, 0.275, 0.12);
    h.hold.set(-h.side * 0.02, -0.05, 0);
    h.palm.set(0, 0, 1);
    h.fingers.set(-h.side * 0.15, 1, 0);
    h.elbow.set(h.side, -0.9, -0.5);
  }
  for (const l of o.legs) {
    l.on(l.side * 0.1, 0.24 + l.side * (0.08 - 0.13 * swap) - 0.06 * slip, 0.1, 0.55, l.side * 0.35);
    l.knee.set(l.side * 0.55, 0.3, 0.8);
  }
  if ((p.scrabble ?? 9) < 0.34) {
    // Up a bare wall: a shove off one foot, long all down one side, and the hand slaps on as high as it goes.
    const k = 1 - smooth(p.scrabble!, 0.12, 0.34),
      up = o.arms[s.lead],
      push = o.legs[1 - s.lead];
    up.to(up.side * 0.12, lerp(1.1, 1.42, k), 0.27, 0.05);
    push.set(lerp(0.5, -0.1, k), lerp(1.1, 0.12, k), 0.9 * k, 0.1);
    o.hipsAt.y += 0.05 * k;
    o.chest.z += up.side * -0.16 * k;
    o.head.x -= 0.22 * k;
    o.stretch = 1 + 0.1 * k;
  }
}
function ledge(s: Scene, o: Pose) {
  const { p, time: t } = s;
  if (!p.ledge) return air(s, o);
  const k = p.ledge.climb,
    sway = sin(t * 1.9) * (1 - k);
  s.near(p.ledge.lip, a);
  o.sling();
  for (const h of o.arms) {
    h.to(a.x + h.side * 0.15, a.y + 0.02, a.z + 0.07, 0.15);
    h.hold.set(-h.side * 0.018, -0.05, 0);
    h.palm.set(0, -1, 0);
    h.fingers.set(-h.side * 0.1, 0, 1);
    h.elbow.set(h.side * 0.7, -0.6, -0.8);
  }
  const pull = smooth(k, 0.05, 0.6),
    onto = smooth(k, 0.5, 1);
  o.hipsAt.set(0.01 * sway, 0.09 * (1 - pull) - 0.12 * onto, 0.05 * pull);
  o.hips.set(0.05 + 0.5 * pull, 0, 0.05 * sway);
  o.chest.set(-0.12 + 0.7 * pull - 0.25 * onto, 0, -0.03 * sway);
  o.neck.x = -0.2;
  o.head.x = -0.25;
  o.legs[1].set(0.12 - 0.06 * sway + 1.75 * pull, 0.4 + 1.6 * pull, 0.5 - 0.4 * pull, 0.08 + 0.3 * pull);
  o.legs[0].set(0.05 + 0.08 * sway + 0.9 * onto, 0.25 + 1.2 * onto, 0.7, 0.04);
}
/** Nearest point of the bar to a node-space point, in node space; `b` is left holding the bar's direction. */
function onBar(s: Scene, to: T.Vector3, out: T.Vector3) {
  const pole = s.p.pole!;
  s.near(pole.a, c);
  s.near(pole.b, b).sub(c);
  const long = b.length();
  b.divideScalar(long || 1);
  const along = clamp(d.subVectors(to, c).dot(b), 0, long);
  return out.copy(c).addScaledVector(b, along);
}
function pole(s: Scene, o: Pose) {
  const { p, time: t } = s;
  if (!p.pole) return air(s, o);
  const { stance, turn } = p.pole;
  if (stance === 'stand') {
    const wob = sin(t * 2.3) * 0.06 + sin(t * 3.9) * 0.035,
      go = smooth(Math.hypot(s.vel.x, s.vel.z), 0.2, 1),
      n = sin((p.pos.x + p.pos.z) * 7);
    onBar(s, a.set(0, 0, 0), a);
    // One foot before the other along the bar, whichever way Ravel faces.
    const way = b.z < 0 || (abs(b.z) < 0.05 && b.x < 0) ? -1 : 1;
    for (const l of o.legs) {
      const at = l.side * (0.085 + 0.05 * n * go) * way;
      const step = 0.03 + max(0, n * l.side) * 0.05 * go;
      const out = Math.atan2(b.x * way, b.z * way) * 0.45 + l.side * 0.3;
      l.on(a.x + b.x * at, a.y + b.y * at + step, a.z + b.z * at, 0, out);
      l.knee.set(l.side * 0.45, 0.1, 1);
    }
    o.pivot = 0.05;
    o.roll = wob;
    o.hipsAt.set(0, -0.055 - s.give, 0);
    o.hips.set(0.12, 0, -wob * 0.6);
    o.chest.set(0.08 + s.give, 0, -wob * 0.8);
    o.head.set(0.08, 0, wob * 0.5);
    o.arms[0].set(0.15, 1.35 - wob * 3, 0.25, 0.05);
    // The Crook is a balance pole.
    o.staff(-0.2, 0.74 - wob * 0.3, 0.2, -1, 0.02 + wob * 2.2, 0.16, 0.18);
    o.barb.set(0, -1, 0);
    return;
  }
  o.sling();
  if (stance === 'hang') {
    const turning = clamp(s.push.z * 0.02, -1, 1);
    o.pitch = -turn;
    a.copy(UP).multiplyScalar(0.8);
    a.applyAxisAngle(b.set(1, 0, 0), -turn).y += MIDDLE;
    onBar(s, a, a);
    const across = b.x < 0 ? -1 : 1;
    for (const h of o.arms) {
      const at = h.side * 0.15 * across;
      h.to(a.x + b.x * at, a.y + b.y * at, a.z + b.z * at, 1);
      // Thumbs towards each other, fingers over the top.
      h.grip.copy(b).multiplyScalar(-h.side * across);
      h.elbow.set(h.side, -0.3, -0.6);
    }
    const swing = clamp(-s.vel.z * 0.09, -0.9, 0.9);
    // Behind the bar, or the bell would be in the way.
    o.hipsAt.set(0, 0.3, -0.19);
    o.hips.x = -0.05 + swing * 0.3 + turning * 0.1;
    o.chest.x = -0.05 - swing * 0.15;
    o.neck.x = -0.12;
    o.head.x = -0.2;
    o.legs[0].set(0.18 - swing * 0.75 + 0.05 * sin(t * 2.2), 0.5 + 0.35 * abs(swing), 0.7, 0.05);
    o.legs[1].set(-0.02 - swing * 0.6 - 0.05 * sin(t * 2.2), 0.32 + 0.35 * abs(swing), 0.75, 0.05);
    return;
  }
  if (p.pole.rung) return ladder(s, o, p.pole.rung);
  // Climbing: hand over hand, the pole pinched between knees and boots.
  const n = p.pos.y * 2 * PI * 1.35;
  onBar(s, a.set(0, 0.8, 0), a);
  const rise = c.copy(b).multiplyScalar(b.y < 0 ? -1 : 1);
  for (const h of o.arms) {
    const y = 0.2 + h.side * 0.07 + 0.09 * sin(n + (h.side > 0 ? 0 : PI));
    h.to(a.x + rise.x * y, a.y + rise.y * y, a.z + rise.z * y, 1);
    h.grip.copy(rise);
    h.elbow.set(h.side, -0.7, -0.3);
  }
  for (const l of o.legs) {
    const y = -0.56 + l.side * 0.035 + 0.05 * sin(n + (l.side > 0 ? PI : 0));
    l.on(a.x + rise.x * y + l.side * 0.055, a.y + rise.y * y - 0.02, a.z + rise.z * y - 0.03, 0.5, l.side * -0.2);
    l.knee.set(l.side * 1.2, 0.2, 0.7);
  }
  o.hipsAt.set(0, -0.05 + 0.015 * sin(2 * n), 0.02);
  o.hips.x = -0.1;
  o.chest.x = 0.1;
  o.head.x = -0.25;
}
/** Up the rungs: a hand or a boot keeps its rung as the body goes past, and lets go of it for the next one when that is nearer. No two of the four at once. */
function ladder(s: Scene, o: Pose, rung: NonNullable<NonNullable<Scene['p']['pole']>['rung']>) {
  onBar(s, a.set(0, 0.8, 0), a);
  const up = b.y < 0 ? -1 : 1,
    rise = b.multiplyScalar(up),
    // Height over the feet of the first rung, and from there one every so often.
    foot = c.y + up * rung.first * rise.y,
    gap = rung.every * rise.y,
    /** Where on the ladder a limb that likes to be `want` high is now, and how far it has let go. */
    hold = (want: number) => {
      const k = (want - foot) * up / gap,
        n = Math.floor(k),
        go = smooth(k - n, 0.62, 1);
      return { y: foot + (n + go) * gap * up, off: sin(go * PI) };
    },
    x = a.x,
    z = (y: number) => a.z + (rise.z / (rise.y || 1)) * (y - a.y),
    reach = Math.min(gap, 0.8),
    half = min(0.15, rung.wide * 0.3);
  // The hands stay on it when the body is out at its side.
  const mid = clamp(0, x - rung.wide / 2 + half, x + rung.wide / 2 - half);
  for (const h of o.arms) {
    const t = hold(1.12 + 0.25 * reach + (h.side > 0 ? 0 : -0.5 * gap * (gap > 0.6 ? 0.45 : 1)));
    h.to(mid + h.side * half, t.y + 0.03, z(t.y) - 0.05 - 0.09 * t.off, 1);
    h.grip.set(-h.side, 0, 0);
    h.elbow.set(h.side * 0.8, -0.9, -0.35);
  }
  let low = 0;
  for (const l of o.legs) {
    const t = hold(0.08 + 0.3 * reach + (l.side > 0 ? -0.5 * gap * (gap > 0.6 ? 0.45 : 1) : 0));
    l.on(mid + l.side * 0.1, t.y + 0.02, z(t.y) - 0.13 - 0.07 * t.off, 0.15, l.side * 0.12);
    l.knee.set(l.side * 0.55, 0.15, 1);
    low += l.side * t.y;
  }
  o.hipsAt.set(0, -0.03, -0.02);
  o.hips.set(0.06, 0, clamp(low * 0.25, -0.12, 0.12));
  o.chest.set(0.05, 0, -o.hips.z);
  o.head.x = -0.28;
}
function swing(s: Scene, o: Pose) {
  const line = s.p.line;
  if (!line) return air(s, o);
  s.near(line.to, a).y -= MIDDLE;
  a.normalize();
  const zip = line.mode === 'zip';
  // Hang along the rope, but never quite upside down.
  if (a.y < -0.2) a.y = -0.2;
  // One arm is up, so the body hangs askew beneath it and the hat leans out of the rope's way.
  o.tilt = tilt.setFromUnitVectors(UP, a.normalize()).multiply(askew);
  const fore = clamp(s.vel.z * 0.075, -0.9, 1.05);
  o.hipsAt.y = 0.05;
  if (zip) {
    o.hips.x = 0.08;
    o.chest.set(-0.15, -0.35, 0);
    o.head.x = -0.5;
    o.legs[0].set(-0.1, 0.35, 0.9, 0.03);
    o.legs[1].set(0.45, 1.2, 0.8, 0.05);
  } else {
    o.hips.x = -0.2 * fore;
    o.chest.set(-0.12 + 0.12 * fore, -0.3, 0);
    o.neck.x = -0.05;
    o.head.set(-0.1 - 0.2 * fore, 0.2, 0);
    o.legs[0].set(0.25 + 0.95 * fore, 0.45 + 0.35 * max(0, fore) + 0.5 * max(0, -fore), 0.65, 0.05);
    o.legs[1].set(0.05 + 0.6 * fore, 0.8 + 0.5 * max(0, -fore), 0.7, 0.05);
  }
  const L = o.arms[0].to(0.275, 1.28, 0.05, 1, true);
  L.grip.set(0.42, 1, 0.05);
  L.elbow.set(1, -0.3, -0.3);
  o.head.z = 0.14;
  o.arms[1].to(-0.27, 0.62, -0.1, 1, true);
  o.aim.set(-0.35, zip ? -0.85 : -0.6, zip ? -0.35 : -0.7).normalize();
  o.barb.set(0, 0.4, -1);
}

/* ---------- the rest ---------- */

function swim(s: Scene, o: Pose) {
  const v = s.vel.length(),
    go = smooth(v, 0.5, 2),
    n = s.time * lerp(2.6, 6.2, go),
    pull = 0.5 - 0.5 * cos(n),
    kick = 0.5 - 0.5 * cos(n + 2.1);
  o.pitch = go * clamp(1.25 - (s.vel.y / max(v, 0.5)) * 1.1, 0.1, 2.3);
  o.hipsAt.y = 0.03 * sin(n);
  o.chest.x = -0.18 * go + 0.1 * pull;
  o.neck.x = -0.35 * go;
  o.head.x = -0.42 * go;
  o.sling();
  // Frog legs and a wide pull; upright, slower strokes that keep the hat dry.
  for (const l of o.legs)
    l.set(
      lerp(0.5 + 0.25 * sin(n + l.side), 0.15 + 1.1 * kick, go),
      lerp(0.9, 0.25 + 1.75 * kick, go),
      0.7 - 0.7 * kick * go,
      0.12 + 0.45 * kick,
    );
  for (const h of o.arms)
    h.set(
      lerp(0.85 + 0.2 * sin(n), 2.85 - 2.1 * pull, go),
      lerp(0.75 + 0.2 * cos(n), 0.15 + 1.1 * sin(PI * pull), go),
      lerp(0.7, 0.15 + 1.8 * pull * (1 - pull), go),
      0.05,
      -0.4,
    );
}
function sit(s: Scene, o: Pose) {
  const sleep = smooth(s.p.moveTime, 2.4, 4.2),
    breath = sin(s.time * lerp(1.7, 1.05, sleep));
  o.hipsAt.set(0, -0.465, -0.04);
  o.hips.x = -0.2;
  o.chest.set(0.34 + 0.14 * sleep + 0.02 * breath, 0.05, 0);
  o.neck.x = 0.05 + 0.3 * sleep;
  o.head.set(-0.05 + 0.42 * sleep + 0.02 * breath, 0.1, 0.14 * sleep);
  o.look = 1 - sleep;
  o.lids = smooth(sleep, 0.3, 0.8);
  // Cross-legged, with the smock spread over the lot.
  stand(s, o, 0, -0.06, 0.2, 0, -1.25);
  stand(s, o, 1, 0.075, 0.27, 0, 1.25);
  o.legs[0].knee.set(1, 0.12, 0.35);
  o.legs[1].knee.set(-1, 0.12, 0.35);
  if (s.p.sewing) return sew(o, s.p.sewing.kind, s.p.sewing.t);
  o.arms[0].to(0.19, 0.215 - 0.01 * sleep, 0.17, 0.35);
  o.arms[0].palm.set(0, -1, 0);
  o.arms[0].fingers.set(-0.5, -0.3, 0.8);
  o.arms[0].elbow.set(1, -0.1, -0.5);
  o.staff(-0.2, 0.4, 0.14, 0.06 + 0.08 * sleep, 1, -0.28, 0.12);
  o.barb.set(0.3, 0, 1);
}
/** Knees go first, then the rest, onto the back; the Crook rolls away. */
function dead(s: Scene, o: Pose) {
  const t = s.p.moveTime,
    sag = smooth(t, 0, 0.32),
    fall = smooth(t, 0.16, 0.62),
    bounce = 0.05 * sin(clamp((t - 0.6) / 0.22) * PI);
  o.pivot = 0.12;
  o.pitch = -1.5 * fall + bounce * 0.4;
  o.roll = 0.16 * fall;
  o.hipsAt.set(0, -0.3 * sag * (1 - fall) - 0.05 * fall + bounce, 0);
  o.hips.x = 0.3 * sag * (1 - fall);
  o.chest.set(0.25 * sag * (1 - fall) - 0.05 * fall, 0.12 * fall, 0.1 * fall);
  o.neck.x = 0.1 * fall;
  o.head.set(-0.3 * sag * (1 - fall), 0.55 * fall, 0.15 * fall);
  o.look = 0;
  o.lids = smooth(t, 0.35, 0.7);
  o.legs[0].set(0.55 * sag + 0.2 * fall, 1.1 * sag + 0.2 * fall, 0.5, 0.18);
  o.legs[1].set(0.35 * sag - 0.38 * fall, 1.1 * sag - 1.02 * fall, 0.6, 0.12);
  o.arms[0].set(0.2 - 0.25 * fall, 0.2 + 0.85 * fall, 0.4, 0.25);
  if (t > 0.18) {
    o.crook = 'floor';
    o.arms[1].set(0.1 - 0.25 * fall, 0.2 + 0.6 * fall, 0.6, 0.2);
  } else o.staff(-0.28, 0.5, 0.12, -0.3, 0.9, 0.1);
}
/** When sitting is over and standing begins, and when that is done. */
const SAT = 0.95;
export const RISE = 1.5;
/** On their back, looking at where they came from; then up: elbows, a hand for the hat, a shake of the head, and the feet last. */
function waking(s: Scene, o: Pose, t: number) {
  if (t >= SAT) {
    crouch(s, o);
    const k = smooth(t, SAT, RISE);
    o.hipsAt.y = lerp(-0.34, -0.1, k);
    o.hips.x = lerp(0.6, 0.2, k);
    o.chest.x = lerp(0.5, 0.15, k);
    return;
  }
  const k = smooth(t, 0.04, 0.5),
    breath = sin(s.time * 1.6),
    shake = t > 0.52 ? sin((t - 0.52) * 30) * (1 - smooth(t, 0.52, SAT)) : 0;
  o.pivot = 0.12;
  o.pitch = -1.5 * (1 - k) + 0.12 * sin(k * PI);
  o.roll = 0.1 * (1 - k);
  o.hipsAt.set(0, lerp(-0.05, -0.455, k), -0.05 * k);
  o.chest.set(-0.05 * (1 - k) + 0.3 * k + 0.02 * breath, 0.1 * (1 - k), 0.05 * (1 - k));
  o.neck.x = 0.1 * (1 - k);
  o.head.set(0.12 * k, 0.12 * (1 - k) + 0.42 * shake, 0.08 * (1 - k));
  o.look = 0;
  // Two slow blinks: this is not what they were looking at a moment ago.
  o.lids = t < 0 ? smooth(sin(s.time * 1.3), 0.93, 1) : 0.5 * (1 - k);
  // Sitting, one leg lies along the floor and the other knee is up.
  o.legs[0].set(lerp(0.16, 1.54, k), lerp(0.16, 0.12, k), 0.35 - 0.45 * k, 0.14);
  o.legs[1].set(lerp(-0.1, 1.9, k), lerp(0.3, 1, k), 0.4 * (1 - k), 0.12);
  o.arms[0].set(lerp(-0.05, 2.5, smooth(t, 0.2, 0.6)), lerp(1, 0.55, k), lerp(0.4, 1.5, k), 0.2);
  o.arms[1].set(lerp(-0.1, -0.75, k), lerp(0.75, 0.5, k), lerp(0.5, 0.15, k), 0.1);
  o.crook = 'floor';
  // On top of what it fell on, however that lies: where one falls soft there is a rag over the floor.
  const hook = s.ground(-0.72, 0.57),
    heel = s.ground(-0.12, -0.47);
  o.bed[0] = max(s.ground(-0.42, 0.05), (hook + heel) / 2) + 0.08;
  o.bed[1] = (hook - heel) / 1.2;
}
function seized(s: Scene, o: Pose) {
  const n = s.time * 13,
    fight = 0.45 + 0.9 * (s.p.struggle ?? 0),
    x = sin(n) * fight,
    y = sin(n * 0.73 + 1) * fight;
  o.pitch = -0.35 + 0.12 * y;
  o.roll = 0.16 * x;
  o.spin = 0.12 * y;
  o.hips.set(0.2 + 0.18 * y, 0.16 * x, 0.1 * x);
  o.chest.set(-0.2 - 0.2 * y, -0.25 * x, -0.1 * x);
  o.neck.x = -0.2;
  o.head.set(-0.2 + 0.2 * y, 0.3 * x, 0.1 * x);
  o.look = 0;
  o.legs[0].set(0.6 + 0.75 * x, 0.9 - 0.5 * x, 0.3, 0.12);
  o.legs[1].set(0.6 - 0.75 * x, 0.9 + 0.5 * x, 0.3, 0.12);
  // Pushing at whatever has hold of them.
  o.arms[0].set(1.5 + 0.35 * y, 0.35, 0.9 - 0.45 * x, 0.6);
  o.staff(-0.32, 0.78 + 0.07 * y, 0.14 + 0.08 * x, -0.6, min(0.55 + 0.3 * x, 0.9), -0.5);
}
