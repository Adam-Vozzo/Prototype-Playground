/** What more than one boss is made with: ropes that are thrown and lie, cords that hold things up, waves along the floor. */
import * as T from 'three';
import type { Coat, Mason, P } from '../areas/mason';
import type { Joint } from '../fauna/rigs/kit';
import type { Entity, Game, V3 } from '../game/types';
import { clamp } from './fight';

const a = new T.Vector3(),
  b = new T.Vector3(),
  c = new T.Vector3(),
  q = new T.Quaternion(),
  q0 = new T.Quaternion(),
  q1 = new T.Quaternion();
const UP = new T.Vector3(0, 1, 0);

/** Three places and how far between them, bent through the middle one. */
export const bend = (out: V3, from: V3, by: V3, to: V3, k: number) => {
  const j = 1 - k;
  return out.set(j * j * from.x + 2 * j * k * by.x + k * k * to.x, j * j * from.y + 2 * j * k * by.y + k * k * to.y, j * j * from.z + 2 * j * k * by.z + k * k * to.z);
};

/**
 * A rope along a line of joints, each `seg` metres from the last. It hangs and lies as ropes do, except where it has been told to be
 * somewhere: `want(i, x, y, z, k)`, k from 0 (as it falls) by way of 60 (lazily) to 900 (thrown).
 */
export class Rope {
  P: V3[];
  readonly n: number;
  pull = 18;
  drag = 1.6;
  private V: V3[];
  private G: V3[];
  private K: Float32Array;
  private old: V3[];
  private joints: Joint[];
  private seg: number;
  private fresh = true;
  private mid = new T.Vector3();
  private out = new T.Vector3();
  private by = new T.Vector3();
  constructor(joints: Joint[], seg: number) {
    this.joints = joints;
    this.seg = seg;
    this.n = joints.length;
    const nodes = () => Array.from({ length: this.n + 1 }, () => new T.Vector3());
    [this.P, this.V, this.G, this.old] = [nodes(), nodes(), nodes(), nodes()];
    this.K = new Float32Array(this.n + 1);
  }
  get long() {
    return this.n * this.seg;
  }
  get end() {
    return this.P[this.n];
  }
  /** Forget what it was told, and where it was. */
  loose(fresh = false) {
    this.K.fill(0);
    if (fresh) this.fresh = true;
  }
  want(i: number, at: V3, k: number) {
    this.G[i].copy(at);
    this.K[i] = k;
  }
  /** The whole of it along a bend from its root. `first`: the nodes before it are left to follow. */
  along(root: V3, by: V3, to: V3, k: number, first = 1) {
    // Rope doesn't get shorter. Too much of it for that bend, and the bend goes wide, or it would lie in folds.
    const mid = this.mid.copy(root).add(to).multiplyScalar(0.5),
      out = this.out.copy(by).sub(mid);
    if (out.lengthSq() < 0.01) out.set(0, -0.1, 0);
    by = this.by.copy(by);
    for (let n = 0; n < 5; n++) {
      let long = 0;
      a.copy(root);
      for (let i = 1; i <= 6; i++, a.copy(c)) long += bend(c, root, by, to, i / 6).distanceTo(a);
      if (long > this.long * 0.94) break;
      by.copy(mid).addScaledVector(out.multiplyScalar(1 + clamp((this.long - long) / Math.max(0.6, out.length() * 2), 0.05, 1.5)), 1);
    }
    for (let i = first; i <= this.n; i++) this.want(i, bend(c, root, by, to, i / this.n), k);
  }
  jolt(dir: V3, v: number) {
    for (let i = 1; i <= this.n; i++) this.V[i].addScaledVector(dir, (v * i) / this.n);
  }
  step(dt: number, root: V3, floor: number) {
    const { P, V, G, K, old, n, seg } = this,
      h = clamp(dt, 1e-4, 1 / 30);
    if (this.fresh) {
      this.fresh = false;
      for (let i = 0; i <= n; i++) {
        if (K[i] > 0) P[i].copy(G[i]);
        else P[i].copy(root).y = Math.max(floor, root.y - i * seg);
        V[i].set(0, 0, 0);
      }
    }
    const keep = Math.exp(-this.drag * h);
    for (let i = 1; i <= n; i++) {
      old[i].copy(P[i]);
      const v = V[i];
      if (K[i] > 0) {
        // Straight there, without going past.
        const w = Math.sqrt(K[i]),
          e = Math.exp(-2 * w * h);
        v.multiplyScalar(e).addScaledVector(b.copy(G[i]).sub(P[i]), (1 - e) * w * 0.75);
      } else v.y -= this.pull * h;
      P[i].addScaledVector(v.multiplyScalar(keep), h);
    }
    P[0].copy(root);
    for (let k = 0; k < 7; k++)
      for (let i = 1; i <= n; i++) {
        b.copy(P[i]).sub(P[i - 1]);
        const d = b.length() || 1e-6,
          wa = i === 1 ? 0 : 1 / (1 + K[i - 1] * 0.02),
          wb = 1 / (1 + K[i] * 0.02),
          e = (d - seg) / d / (wa + wb);
        P[i - 1].addScaledVector(b, e * wa);
        P[i].addScaledVector(b, -e * wb);
      }
    for (let i = 1; i <= n; i++) {
      if (P[i].y < floor) P[i].y = floor;
      V[i].copy(P[i]).sub(old[i]).divideScalar(h).clampLength(0, 40);
    }
  }
  /** On to the bones. The parent's matrix has to be up to date. */
  pose() {
    const { P, joints } = this;
    joints[0].o.parent!.matrixWorld.decompose(a, q0, c);
    for (let i = 0; i < joints.length; i++) {
      a.copy(P[i + 1]).sub(P[i]).normalize();
      q.setFromUnitVectors(b.copy(UP).applyQuaternion(q0), a).multiply(q0);
      joints[i].o.quaternion.copy(q1.copy(q0).invert()).multiply(q);
      q0.copy(q);
    }
  }
}

/** A cord that is drawn between two points that both move. Purely to look at. `long`: about how far, so that its twist isn't stretched. */
export class Cord {
  readonly node: T.Group;
  private at: { geo: T.BufferGeometry; rest: Float32Array }[] = [];
  private long: number;
  constructor(m: Mason, coat: Coat, r: number, long: number, bits = 8) {
    this.long = long;
    const part = m.part(() => {
      for (let i = 0; i < bits; i++) m.bar([0, (i * long) / bits, 0], [0, ((i + 1) * long) / bits, 0], r, { ...coat, solid: false, cell: 99 }, 5);
    });
    m.place(part, 0, 0, 0);
    this.node = part.node;
    this.node.rotation.set(0, 0, 0);
    this.node.position.set(0, 0, 0);
    for (const o of this.node.children) {
      const geo = (o as T.Mesh).geometry;
      o.frustumCulled = false;
      this.at.push({ geo, rest: (geo.attributes.position.array as Float32Array).slice() });
    }
  }
  /** `sag`: metres its middle hangs below the straight line. */
  set(from: V3, to: V3, sag = 0) {
    b.copy(to).sub(from);
    q.setFromUnitVectors(UP, a.copy(b).normalize());
    for (const { geo, rest } of this.at) {
      const p = geo.attributes.position as T.BufferAttribute;
      for (let i = 0; i < p.count; i++) {
        const k = clamp(rest[i * 3 + 1] / this.long);
        a.set(rest[i * 3], 0, rest[i * 3 + 2]).applyQuaternion(q);
        p.setXYZ(i, from.x + b.x * k + a.x, from.y + b.y * k + a.y - sag * 4 * k * (1 - k), from.z + b.z * k + a.z);
      }
      p.needsUpdate = true;
    }
  }
  dispose() {
    this.node.removeFromParent();
    for (const { geo } of this.at) geo.dispose();
  }
}

/** The ridge a heavy thing sends out along the floor. `set(at, r, high)` every frame that it runs, `hide()` when it doesn't. */
export class Wave {
  readonly node: T.Group;
  constructor(m: Mason, coat: Coat) {
    const N = 36,
      at = (i: number, r: number, y: number): P => [Math.sin((i * Math.PI * 2) / N) * r, y, Math.cos((i * Math.PI * 2) / N) * r],
      part = m.part(() => {
        for (let i = 0; i < N; i++) {
          const u = (i % 4) / 4;
          m.quad(at(i, 1.03, 0), at(i + 1, 1.03, 0), at(i + 1, 1, 1), at(i, 1, 1), { ...coat, solid: false, cell: 99, double: true }, [[u, 0], [u + 0.25, 0], [u + 0.25, 1], [u, 1]]);
          m.quad(at(i, 1, 1), at(i + 1, 1, 1), at(i + 1, 0.86, 0), at(i, 0.86, 0), { ...coat, solid: false, cell: 99, double: true }, [[u, 1], [u + 0.25, 1], [u + 0.25, 0], [u, 0]]);
        }
      });
    m.place(part, 0, 0, 0);
    this.node = part.node;
    this.node.visible = false;
  }
  set(at: V3, r: number, high: number) {
    this.node.visible = r > 0.3;
    this.node.position.copy(at).y += 0.02;
    this.node.scale.set(r, high, r);
    this.node.updateMatrixWorld();
  }
  hide() {
    this.node.visible = false;
  }
  dispose() {
    this.node.removeFromParent();
  }
}

/** A part of the mason's that a boss moves about. Its own colours, no collision, and it isn't thinned out when it is near the camera. */
export function piece(m: Mason, build: () => void) {
  const part = m.part(build);
  m.place(part, 0, 0, 0);
  part.node.rotation.set(0, 0, 0);
  part.skin.uniforms.uThin.value = 0;
  return part;
}
/** Everything in the picture that a boss brought with it, to be taken away again. */
export const away = (...list: { node: T.Object3D }[]) => list.forEach((o) => o.node.removeFromParent());

/** Two beams with an elbow, each built along +Z from its own origin: from `from` to as near `to` as they reach, elbow towards `pole`. */
export function limb(one: T.Object3D, two: T.Object3D, long1: number, long2: number, from: V3, to: V3, pole: V3) {
  a.copy(to).sub(from);
  const d = clamp(a.length(), Math.abs(long1 - long2) + 0.02, long1 + long2 - 0.02);
  a.normalize();
  const on = (long1 * long1 - long2 * long2 + d * d) / (2 * d),
    off = Math.sqrt(Math.max(0, long1 * long1 - on * on));
  b.copy(pole).addScaledVector(a, -pole.dot(a));
  if (b.lengthSq() < 1e-4) b.set(0, 1, 0).addScaledVector(a, -a.y);
  b.normalize();
  one.position.copy(from);
  two.position.copy(from).addScaledVector(a, on).addScaledVector(b, off);
  one.quaternion.setFromUnitVectors(AHEAD, c.copy(two.position).sub(from).normalize());
  two.quaternion.setFromUnitVectors(AHEAD, c.copy(from).addScaledVector(a, d).sub(two.position).normalize());
}
const AHEAD = new T.Vector3(0, 0, 1);

/** A toothed wheel lying in the x-y plane round the frame's middle, `thick` along z. */
export function cog(m: Mason, r: number, thick: number, teeth: number, coat: Coat) {
  const n = teeth * 2,
    p = (i: number, q: number, z: number): P => [Math.cos((i * Math.PI * 2) / n) * q, Math.sin((i * Math.PI * 2) / n) * q, z],
    t = thick / 2;
  for (let i = 0; i < n; i++) {
    const out = i % 2 ? r : r * 1.16;
    for (const s of [1, -1]) {
      const f = [p(i, r * 0.3, s * t), p(i, out, s * t), p(i + 1, out, s * t), p(i + 1, r * 0.3, s * t)];
      m.poly(s > 0 ? f : f.reverse(), coat);
    }
    m.quad(p(i, out, t), p(i, out, -t), p(i + 1, out, -t), p(i + 1, out, t), coat);
    if (i % 2 === 0) {
      m.quad(p(i, r, t), p(i, r, -t), p(i, out, -t), p(i, out, t), coat);
      m.quad(p(i + 1, out, t), p(i + 1, out, -t), p(i + 1, r, -t), p(i + 1, r, t), coat);
    }
    m.quad(p(i, r * 0.3, -t), p(i, r * 0.3, t), p(i + 1, r * 0.3, t), p(i + 1, r * 0.3, -t), coat);
  }
}

/** The hero's pins that are sticking in it. */
export const pinsIn = (game: { things: { all: Entity[] } }, e: Entity) =>
  game.things.all.filter((o) => o.kind === 'pin' && !o.gone && (o as Entity & { state?: string }).state === 'flesh' && o.pos.distanceTo(b.copy(e.pos).setY(e.pos.y + e.height / 2)) < e.radius + 1.4) as (Entity & { recall(): void })[];

/** Put a piece where it goes in somebody's own frame: `on` ahead of them, `side` to their left, `up` from the floor, turned by pitch, yaw and roll. */
export function put(o: T.Object3D, at: V3, yaw: number, side: number, up: number, on: number, rx = 0, ry = 0, rz = 0) {
  const s = Math.sin(yaw),
    k = Math.cos(yaw);
  o.position.set(at.x + side * k + on * s, at.y + up, at.z - side * s + on * k);
  o.rotation.set(rx, yaw + ry, rz, 'YXZ');
}
/** Point a piece that was built along +Z from its origin: from here, to there. */
export function point(o: T.Object3D, from: V3, to: V3) {
  o.position.copy(from);
  o.quaternion.setFromUnitVectors(AHEAD, c.copy(to).sub(from).normalize());
}

/** What talks in a fight is only a place in the air: for the likeness beside the words, show what stands there. */
export function likeness(game: Game, who: () => Entity | null | undefined, parts: { node: T.Object3D }[]) {
  return game.bus.on('talk', ({ who: e, open }) => {
    if (e === who()) for (const part of parts) part.node.traverse((o) => (open ? o.layers.enable(3) : o.layers.disable(3)));
  });
}
