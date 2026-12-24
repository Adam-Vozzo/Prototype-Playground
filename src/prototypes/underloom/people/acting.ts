import * as T from 'three';
import type { Game, V3 } from '../game/types';
import { aim, frame, reach, type Figure } from './figure';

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
}
export type MakeActing = (fig: Figure) => Acting;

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
    return this.w[k];
  }
}
/** Slow wandering between -1 and 1 that never repeats exactly. */
export const drift = (t: number, k = 0) => Math.sin(t * 0.37 + k * 1.7) * 0.6 + Math.sin(t * 0.83 + k * 2.9) * 0.4;
