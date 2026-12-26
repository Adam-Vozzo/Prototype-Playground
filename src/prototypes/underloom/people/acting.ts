import * as T from 'three';
import type { Game, V3 } from '../game/types';
import { aim, Foot, frame, reach, toward, type Figure } from './figure';

/** What a person knows about this instant. `people.ts` fills it in; each body decides what to do about it. */
export interface Moment {
  dt: number;
  time: number;
  game: Game;
  /** Way to face from the head to whatever has their attention, radians: turn (+ their left) and tilt (+ down). */
  yaw: number;
  tilt: number;
  /** 0..1 the hero is close enough to be company. */
  near: number;
  /** 0..1 in conversation, and 0..1 words coming out this instant. */
  talk: number;
  saying: number;
  /** 0..1 how far into a manner of speaking (`TalkLine.act`). */
  as(act: string): number;
  /** 1 on being struck, 0 a few seconds later. `struck` is true for one frame. */
  cross: number;
  struck: boolean;
  /** 0..1 the Toll or the Beat is going on outside. `blow`: the reed has just come down. */
  dread: number;
  blow: boolean;
  /** 0..1 eyelids. */
  shut: number;
}
export interface Acting {
  /** The face: a bone, and where the face is on it. */
  face: T.Object3D;
  at: V3;
  /** Metres from the middle of the face to the edge of a portrait. */
  half: number;
  update(m: Moment): void;
  /** Change how they are dressed or placed (`Body.load`'s `look`) without leaving. */
  wear?(look?: string): void;
}
export type MakeActing = (fig: Figure, look?: string) => Acting;

const e = new T.Euler(0, 0, 0, 'YXZ'),
  q = new T.Quaternion(),
  n = new T.Matrix4(),
  way = new T.Vector3(),
  hold = new T.Vector3(),
  spot = new T.Vector3(),
  junk = new T.Vector3(),
  size = new T.Vector3();

/** Turn a bone from where it rests. */
export function turn(o: T.Object3D, x: number, y = 0, z = 0) {
  o.quaternion.multiply(q.setFromEuler(e.set(x, y, z)));
}
/** Two bones and a hand. Everything is in the figure's own space. */
export class Arm {
  private was = [new T.Quaternion(), new T.Quaternion(), new T.Quaternion()];
  private bones: [T.Object3D, T.Object3D, T.Object3D];
  private roll: T.Quaternion;
  /** `palm` is where a held bar passes the hand; `bend` the way the elbow sticks out. */
  constructor(
    private node: T.Object3D,
    upper: T.Object3D,
    fore: T.Object3D,
    hand: T.Object3D,
    private a: number,
    private b: number,
    private palm: V3,
    public bend: V3,
    /** For hands whose knuckles run along X instead of Z: a quarter turn. */
    roll = 0,
  ) {
    this.bones = [upper, fore, hand];
    this.roll = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), roll);
  }
  /** Close the hand on a bar that passes through `at` along `along`, thumb towards its far end. */
  grip(at: V3, along: V3) {
    const [upper, fore, hand] = this.bones;
    frame(upper.parent!, this.node, n);
    way.copy(at).sub(spot.copy(upper.position).applyMatrix4(n)).normalize();
    for (let i = 0; i < 2; i++) {
      way.addScaledVector(along, -way.dot(along)).normalize();
      aim(way, along, q);
      spot.copy(at).sub(hold.copy(this.palm).applyQuaternion(q));
      const f = reach(this.node, upper, fore, this.a, this.b, spot, this.bend, -1);
      hand.quaternion.copy(f).invert().multiply(q).multiply(this.roll);
      way.set(0, -1, 0).applyQuaternion(f);
    }
  }
  /** Put the wrist at `at`, fingers pointing along `fingers`, thumb side towards `thumb`. */
  put(at: V3, fingers: V3, thumb: V3) {
    const [upper, fore, hand] = this.bones;
    const f = reach(this.node, upper, fore, this.a, this.b, at, this.bend, -1);
    hand.quaternion.copy(f).invert().multiply(aim(fingers, thumb, q)).multiply(this.roll);
  }
  /** Remember this pose, strike another, then `mix(k)`: 0 the remembered one, 1 the new one. */
  keep() {
    this.bones.forEach((o, i) => this.was[i].copy(o.quaternion));
  }
  mix(k: number) {
    this.bones.forEach((o, i) => o.quaternion.copy(this.was[i].slerp(o.quaternion, k)));
  }
}
/**
 * Which way the thumb goes so that the palm faces `palm` with the fingers along `fingers`. s: 1 left, -1 right.
 * Holds for hands whose palm is on the inside when the arm hangs.
 */
export const thumbs = (s: number, fingers: V3, palm: V3, out: V3) => (s > 0 ? out.crossVectors(palm, fingers) : out.crossVectors(fingers, palm)).normalize();

/** Where a hand goes, which way its fingers point and which way its palm faces. Written for the left. */
export type Pose = readonly [wrist: V3, fingers: V3, palm: V3];
/** Two arms that take the same poses, mirrored, one laid over another. */
export class Hands {
  constructor(readonly arms: readonly [left: Arm, right: Arm]) {}
  /** Take hand `i` (0 left, 1 right) `k` of the way from where it is into `pose`. */
  to(i: number, [wrist, fingers, palm]: Pose, k = 1) {
    if (k < 0.01) return;
    const s = i ? -1 : 1,
      arm = this.arms[i];
    arm.keep();
    this.at.copy(wrist).x *= s;
    this.f.copy(fingers).normalize().x *= s;
    this.p.copy(palm).x *= s;
    arm.put(this.at, this.f, thumbs(s, this.f, this.p, this.t));
    if (k < 0.99) arm.mix(k);
  }
  both(pose: Pose, k = 1) {
    this.to(0, pose, k);
    this.to(1, pose, k);
  }
  private at = new T.Vector3();
  private f = new T.Vector3();
  private p = new T.Vector3();
  private t = new T.Vector3();
}

/** A bone hung on the figure's root, stood at `at` with its +Y along `up` and its front near `front`. */
export function stand(o: T.Object3D, node: T.Object3D, at: V3, up: V3, front: V3) {
  way.copy(up).negate();
  aim(way, front, o.quaternion);
  if (o.parent !== node) {
    frame(o.parent!, node, n).decompose(junk, q, size);
    o.quaternion.premultiply(q.invert());
    n.invert();
    o.position.copy(at).applyMatrix4(n);
  } else o.position.copy(at);
}

/** A list of things to do, one after another, each fading into the next. */
export class Rota<K extends string> {
  now: K;
  /** Seconds into it, and how long it lasts. */
  t = 0;
  dur: number;
  private w = {} as Record<K, number>;
  private i = 0;
  constructor(private list: [K, number][]) {
    [this.now, this.dur] = list[0];
    for (const [k] of list) this.w[k] = k === this.now ? 1 : 0;
  }
  step(dt: number, rate = 3) {
    this.t += dt;
    if (this.t >= this.dur) this.start((this.i + 1) % this.list.length);
    for (const k in this.w) this.w[k] += ((k === this.now ? 1 : 0) - this.w[k]) * (1 - Math.exp(-dt * rate));
  }
  /** Drop everything and do this. */
  to(k: K) {
    if (k !== this.now) this.start(this.list.findIndex(([n]) => n === k));
  }
  private start(i: number) {
    this.i = i;
    this.t = 0;
    [this.now, this.dur] = this.list[i];
  }
  /** 0..1 how much this is what they are doing. */
  of(k: K) {
    return this.w[k] ?? 0;
  }
}
/** Slow wandering between -1 and 1 that never repeats exactly. */
export const drift = (t: number, k = 0) => Math.sin(t * 0.37 + k * 1.7) * 0.6 + Math.sin(t * 0.83 + k * 2.9) * 0.4;

/** Seconds since an act began, for what is done once and then held. */
export class Cue {
  t = 0;
  step(dt: number, w: number) {
    return (this.t = w > 0.04 ? this.t + dt : 0);
  }
}
const UP = new T.Vector3(0, 1, 0);
/** A copy of somebody's paint with something changed on it. The first is left alone: others may be wearing it. */
export function repaint(from: T.Texture, change: (px: Uint8ClampedArray, width: number) => void) {
  const im = from.image as { width: number; height: number },
    page = document.createElement('canvas');
  page.width = im.width;
  page.height = im.height;
  const c = page.getContext('2d', { willReadFrequently: true })!;
  c.drawImage(from.image as CanvasImageSource, 0, 0);
  const sheet = c.getImageData(0, 0, im.width, im.height);
  change(sheet.data, im.width);
  c.putImageData(sheet, 0, 0);
  // Not from.clone(): a clone shares its picture with the first.
  const map = new T.CanvasTexture(page);
  for (const k of ['flipY', 'colorSpace', 'magFilter', 'minFilter', 'wrapS', 'wrapT', 'generateMipmaps'] as const) (map as unknown as Record<string, unknown>)[k] = from[k];
  return map;
}
/** Everything somebody is painted with. */
export function paints(node: T.Object3D) {
  const all = new Set<T.ShaderMaterial>();
  node.traverse((o) => {
    if (o instanceof T.Mesh && (o.material as T.ShaderMaterial).uniforms?.map) all.add(o.material as T.ShaderMaterial);
  });
  return [...all];
}

/**
 * Somebody who turns their whole self to you. The body comes round smoothly, the feet one at a time, and if the owner is
 * moved about they walk. Pose everything else in the root bone's space.
 */
export class Stance {
  yaw = 0;
  /** Metres a second. */
  speed = 0;
  readonly feet: Foot[];
  private own: number[];
  private was = new T.Vector3(NaN);
  private vel = new T.Vector3();
  private home = new T.Vector3();
  constructor(
    private node: T.Object3D,
    private root: T.Object3D,
    readonly homes: V3[],
    stride: number,
    lift: number,
    time: number,
  ) {
    this.feet = homes.map((h) => new Foot(h.clone(), stride, lift, time));
    this.own = homes.map(() => 0);
  }
  /** True on the frame a foot lands. */
  step(dt: number, yaw: number, rate = 2.4): boolean {
    const { node, vel } = this;
    if (!(Math.abs(node.position.x - this.was.x) < 1)) this.was.copy(node.position);
    vel.lerp(hold.copy(node.position).sub(this.was).divideScalar(Math.max(dt, 1e-3)), toward(dt, 10));
    this.was.copy(node.position);
    this.speed = Math.hypot(vel.x, vel.z);
    this.yaw += (yaw - this.yaw) * toward(dt, rate);
    this.root.quaternion.setFromAxisAngle(UP, this.yaw);
    let landed = false;
    this.feet.forEach((f, i) => {
      this.home.copy(this.homes[i]).applyAxisAngle(UP, this.yaw);
      // Turning on the spot lifts a foot too, once it has been left pointing the wrong way.
      if (f.t >= 1 && Math.abs(this.yaw - this.own[i]) > 0.3 && this.free(i)) f.nudge();
      if (f.step(dt, node, vel, this.free(i), this.home)) landed = true;
      if (f.t < 1) this.own[i] += (this.yaw - this.own[i]) * toward(dt, 12);
    });
    return landed;
  }
  private free(i: number) {
    return this.feet.every((f, k) => k === i || f.t >= 1);
  }
  /** Where a foot is in the root bone's space, and how far it points away from the body. */
  foot(i: number, out: V3) {
    this.feet[i].local(this.node, out).applyAxisAngle(UP, -this.yaw);
    return this.own[i] - this.yaw;
  }
}
