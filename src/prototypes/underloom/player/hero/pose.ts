import * as T from 'three';

/**
 * A pose is written fresh every frame from the hero's state, then `Blend` carries over whatever is left of the
 * previous one. Nothing here knows about time or the game.
 *
 * Space: metres, +X is Ravel's left, +Y up, +Z forward, the origin between the feet. Angles are radians.
 */
export const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
export const smooth = (v: number, a = 0, b = 1) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
export const damp = (rate: number, dt: number) => 1 - Math.exp(-rate * dt);
export const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

export const UP = new T.Vector3(0, 1, 0);
/** Middle of the body, which tumbles turn about. */
export const MIDDLE = 0.7;
export const REST = {
  hips: 0.58,
  thigh: 0.25,
  shin: 0.235,
  ankle: 0.085,
  upper: 0.165,
  lower: 0.155,
  /** Middle of a closed fist, in the hand. X is towards the palm. */
  fist: [0.02, -0.066] as const,
  shoulder: [0.124, 0.884] as const,
};

export class Arm {
  /** Used when `reach` is false. Raise forward, lift away from the body, roll inward, bend the elbow. */
  fwd = 0;
  out = 0;
  twist = 0;
  bend = 0;
  /** Fingers: 0 open, 1 fist. */
  curl = 0.35;
  /** Put the palm (or `hold`) at `at` and work the arm out from there. */
  reach = false;
  at = new T.Vector3();
  /** `at`, `grip`, `palm` and `fingers` turn with the body instead of staying upright. */
  local = false;
  /** Which way the elbow points. */
  elbow = new T.Vector3();
  /** Direction the thumb side points along the thing held. Zero: use palm and fingers, or follow the forearm. */
  grip = new T.Vector3();
  palm = new T.Vector3();
  fingers = new T.Vector3();
  /** Point of the hand that lands on `at`, in the hand's own space. */
  hold = new T.Vector3();
  constructor(readonly side: 1 | -1) {}
  reset() {
    this.fwd = 0.1;
    this.out = 0.14;
    this.twist = this.bend = 0;
    this.curl = 0.35;
    this.reach = this.local = false;
    this.at.set(0, 0, 0);
    this.elbow.set(this.side * 0.6, -0.5, -0.8);
    this.grip.set(0, 0, 0);
    this.palm.set(0, 0, 0);
    this.fingers.set(0, 0, 0);
    this.hold.set(-this.side * REST.fist[0], REST.fist[1], 0);
  }
  set(fwd: number, out: number, bend: number, curl = 0.35, twist = 0) {
    this.reach = false;
    this.fwd = fwd;
    this.out = out;
    this.bend = bend;
    this.curl = curl;
    this.twist = twist;
    return this;
  }
  to(x: number, y: number, z: number, curl = 0.35, local = false) {
    this.reach = true;
    this.at.set(x, y, z);
    this.curl = curl;
    this.local = local;
    return this;
  }
}
export class Leg {
  fwd = 0;
  out = 0;
  twist = 0;
  bend = 0;
  /** Ankle: + points the toes down. */
  toe = 0;
  /** Stand on `at` (the ground under the ankle) instead. */
  plant = false;
  at = new T.Vector3();
  /** Foot pitch (+ = heel up) and heading when planted. */
  pitch = 0;
  yaw = 0;
  knee = new T.Vector3();
  constructor(readonly side: 1 | -1) {}
  reset() {
    this.fwd = this.bend = this.toe = this.twist = this.pitch = this.yaw = 0;
    this.out = 0.05;
    this.plant = false;
    this.knee.set(this.side * 0.15, 0.1, 1);
  }
  set(fwd: number, bend: number, toe = 0, out = 0.05) {
    this.plant = false;
    this.fwd = fwd;
    this.bend = bend;
    this.toe = toe;
    this.out = out;
    return this;
  }
  on(x: number, y: number, z: number, pitch = 0, yaw = 0) {
    this.plant = true;
    this.at.set(x, y, z);
    this.pitch = pitch;
    this.yaw = yaw;
    return this;
  }
}
export type CrookHold = 'hand' | 'back' | 'floor';

export class Pose {
  /** Hips away from standing: x to the left, y up, z forward. */
  hipsAt = new T.Vector3();
  /** Whole-body turn about `pivot` metres up: lean forward, lean right, turn left. */
  pitch = 0;
  roll = 0;
  spin = 0;
  pivot = MIDDLE;
  /** Overrides pitch/roll/spin when set. */
  tilt: T.Quaternion | null = null;
  /** x bends forward, y turns left, z leans right. Each is on top of the one below it. */
  hips = new T.Vector3();
  chest = new T.Vector3();
  neck = new T.Vector3();
  head = new T.Vector3();
  /** How much of the wish to look at things gets through, 0..1. */
  look = 1;
  arms = [new Arm(1), new Arm(-1)] as const;
  legs = [new Leg(1), new Leg(-1)] as const;

  /** In the right fist, slung on the back, or let go. */
  crook: CrookHold = 'hand';
  /** Let go: how high the floor is under it, at its middle, and how much it rises from there to the hook. */
  bed: [y: number, rise: number] = [0, 0];
  /** Way the hook end points, and way the barb faces. */
  aim = new T.Vector3();
  barb = new T.Vector3();
  /** How far the fist sits from the middle of the grip, towards the heel. */
  choke = 0;
  /** The left hand holds the shaft too, this far towards the hook (negative: heel). */
  both: number | null = null;

  /** 0 on the head, 1 held overhead by the rim. */
  bell = 0;
  bellTilt = new T.Vector3();
  lids = 0;
  /** One eye shut behind the lens. */
  squint = 0;
  lens = false;
  /** Stretch along the height; the width answers. */
  stretch = 1;

  reset() {
    this.hipsAt.set(0, 0, 0);
    this.pitch = this.roll = this.spin = 0;
    this.pivot = MIDDLE;
    this.tilt = null;
    for (const v of [this.hips, this.chest, this.neck, this.head, this.bellTilt]) v.set(0, 0, 0);
    this.look = 1;
    for (const a of this.arms) a.reset();
    for (const l of this.legs) l.reset();
    this.crook = 'hand';
    this.bed[0] = this.bed[1] = 0;
    this.aim.set(0, 1, 0);
    this.barb.set(0, 0, 1);
    this.choke = 0;
    this.both = null;
    this.bell = this.lids = this.squint = 0;
    this.lens = false;
    this.stretch = 1;
  }
  /** Carry the Crook in the right fist: where the fist is and which way the hook points. */
  staff(x: number, y: number, z: number, ax: number, ay: number, az: number, choke = 0) {
    this.crook = 'hand';
    this.arms[1].to(x, y, z, 1);
    this.aim.set(ax, ay, az).normalize();
    this.choke = choke;
    return this;
  }
  sling() {
    this.crook = 'back';
    return this;
  }
}

const q1 = new T.Quaternion(),
  q2 = new T.Quaternion(),
  v1 = new T.Vector3();
const inverse = new T.Quaternion();

function toVector(q: T.Quaternion, out: T.Vector3) {
  const s = q.w < 0 ? -1 : 1,
    sin = Math.hypot(q.x, q.y, q.z);
  if (sin < 1e-6) return out.set(0, 0, 0);
  const a = (2 * Math.atan2(sin, q.w * s) * s) / sin;
  return out.set(q.x * a, q.y * a, q.z * a);
}
function fromVector(v: T.Vector3, out: T.Quaternion) {
  const a = v.length();
  return a < 1e-6 ? out.identity() : out.setFromAxisAngle(v1.copy(v).divideScalar(a), a);
}
/** Critically damped decay to zero that keeps whatever speed it had. */
function settle(x: T.Vector3, v: T.Vector3, half: number, dt: number) {
  const y = 1.6783 / Math.max(half, 1e-4),
    e = Math.exp(-y * dt);
  for (const k of ['x', 'y', 'z'] as const) {
    const j = v[k] + x[k] * y;
    x[k] = e * (x[k] + j * dt);
    v[k] = e * (v[k] - j * y * dt);
  }
}

/**
 * Smooths a jump from one animation to the next without slowing either: when the target jumps, the difference is kept
 * and let decay on top of the new motion. Between jumps the target is followed exactly, so feet stay planted.
 */
export class TurnBlend {
  shown = new T.Quaternion();
  private spin = new T.Vector3();
  private off = new T.Vector3();
  private vel = new T.Vector3();
  private was = new T.Quaternion();
  private fresh = true;
  step(goal: T.Quaternion, jumped: boolean, half: number, dt: number) {
    if (this.fresh) this.shown.copy(goal);
    else if (jumped) {
      toVector(q1.multiplyQuaternions(this.shown, inverse.copy(goal).invert()), this.off);
      this.vel.copy(this.spin).multiplyScalar(0.5).clampLength(0, 12);
    }
    this.fresh = false;
    settle(this.off, this.vel, half, dt);
    this.was.copy(this.shown);
    this.shown.multiplyQuaternions(fromVector(this.off, q2), goal);
    if (dt > 0) toVector(q1.multiplyQuaternions(this.shown, inverse.copy(this.was).invert()), this.spin).divideScalar(dt);
    return this.shown;
  }
  snap() {
    this.fresh = true;
    this.off.set(0, 0, 0);
    this.vel.set(0, 0, 0);
  }
}
export class MoveBlend {
  shown = new T.Vector3();
  private speed = new T.Vector3();
  private off = new T.Vector3();
  private vel = new T.Vector3();
  private was = new T.Vector3();
  private fresh = true;
  step(goal: T.Vector3, jumped: boolean, half: number, dt: number) {
    if (this.fresh) this.shown.copy(goal);
    else if (jumped) {
      this.off.subVectors(this.shown, goal);
      this.vel.copy(this.speed).multiplyScalar(0.5).clampLength(0, 4);
    }
    this.fresh = false;
    settle(this.off, this.vel, half, dt);
    this.was.copy(this.shown);
    this.shown.addVectors(goal, this.off);
    if (dt > 0) this.speed.subVectors(this.shown, this.was).divideScalar(dt);
    return this.shown;
  }
  snap() {
    this.fresh = true;
    this.off.set(0, 0, 0);
    this.vel.set(0, 0, 0);
  }
}

const bx = new T.Vector3(),
  by = new T.Vector3(),
  bz = new T.Vector3(),
  basis = new T.Matrix4();
/** Rotation whose Y axis is `y` and whose Z axis leans towards `z`. */
export function frame(y: T.Vector3, z: T.Vector3, out: T.Quaternion) {
  by.copy(y).normalize();
  bz.copy(z).addScaledVector(by, -z.dot(by));
  if (bz.lengthSq() < 1e-8) bz.set(0, -by.z, by.y);
  if (bz.lengthSq() < 1e-8) bz.set(1, 0, 0);
  bz.normalize();
  bx.crossVectors(by, bz);
  return out.setFromRotationMatrix(basis.makeBasis(bx, by, bz));
}

const span = new T.Vector3(),
  joint = new T.Vector3(),
  side = new T.Vector3(),
  aim = new T.Vector3(),
  lower = new T.Vector3();
/**
 * Two bones from `root` to `to`, the middle joint towards `pole`. Writes the upper bone's rotation (bones hang along -Y,
 * the joint bends about X) and returns the bend. `sign` 1 for knees, -1 for elbows.
 */
export function twoBone(
  root: T.Vector3,
  to: T.Vector3,
  a: number,
  b: number,
  pole: T.Vector3,
  sign: 1 | -1,
  out: T.Quaternion,
) {
  span.subVectors(to, root);
  const d = clamp(span.length(), Math.abs(a - b) + 0.02, a + b - 0.0015);
  span.normalize();
  side.copy(pole).addScaledVector(span, -pole.dot(span));
  if (side.lengthSq() < 1e-6) side.set(0, 0, sign).addScaledVector(span, -span.z * sign);
  side.normalize();
  const along = (a * a - b * b + d * d) / (2 * d),
    high = Math.sqrt(Math.max(0, a * a - along * along));
  joint.copy(span).multiplyScalar(along).addScaledVector(side, high);
  lower.copy(span).multiplyScalar(d).sub(joint);
  // Knees: the bone's front faces the pole. Elbows: it faces away from it, towards the forearm.
  frame(aim.copy(joint).negate(), side.multiplyScalar(sign), out);
  return Math.acos(clamp(joint.dot(lower) / (a * b), -1, 1));
}
