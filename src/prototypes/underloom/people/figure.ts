import * as T from 'three';
import { GLTFLoader, type GLTF } from 'three/addons/loaders/GLTFLoader.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import type { V3 } from '../game/types';
import type { Solids } from '../game/solids';
import type { Skin } from '../look/materials';

/**
 * Loading and moving the figures built by tools/underloom/folk: one skinned mesh, one bone per rigid part.
 * Every bone's rest frame is axis-aligned (+X the figure's left, +Z its front) and limbs hang down -Y.
 */
const files = new Map<string, Promise<GLTF>>();

export type Bones = Record<string, T.Object3D>;
export interface Figure {
  node: T.Object3D;
  bones: Bones;
  /** Everything back to its rest place and unscaled. Call before posing each frame. */
  reset(): void;
  dispose(): void;
}
/** The most light anybody is seen by, shade and sun together. Above it pale cloth burns out to nothing, and takes the face with it. */
const FULL = 1.22,
  EASY = 0.75;
const lum = (c: T.Color) => c.r * 0.3 + c.g * 0.59 + c.b * 0.11;
/** The sun out there is four times the shade, and people are lifted for dark rooms. Take the sun down for them, and leave the shade as it is. */
export function temper(node: T.Object3D, skin: Skin) {
  const { uKey, uAmbient, uLift } = skin.uniforms,
    mine = { value: new T.Color() };
  node.traverse((o) => {
    if (!(o instanceof T.Mesh)) return;
    (o.material as T.ShaderMaterial).uniforms.uKey = mine;
    o.onBeforeRender = () => {
      const k = lum(uKey.value) * uLift.value,
        shade = lum(uAmbient.value) * uLift.value,
        all = k + shade,
        seen = all > EASY ? EASY + (FULL - EASY) * (1 - Math.exp((EASY - all) / (FULL - EASY))) : all;
      mine.value.copy(uKey.value).multiplyScalar(Math.max(0.25, (seen - shade) / Math.max(k, 1e-3)));
    };
  });
}
/** `posed`: rest in the stance saved in the file, for figures that mostly sit in it, instead of with every bone unturned. */
export async function loadFigure(url: string, skin: Skin, posed = false): Promise<Figure> {
  let file = files.get(url);
  if (!file) {
    files.set(url, (file = new GLTFLoader().loadAsync(url)));
    // A dropped connection shouldn't be remembered: the next to ask tries again.
    file.catch(() => files.delete(url));
  }
  const node = clone((await file).scene);
  skin.dress(node);
  temper(node, skin);
  const bones: Bones = {};
  const rest: { o: T.Object3D; p: V3; q: T.Quaternion }[] = [];
  const own: T.Skeleton[] = [];
  node.traverse((o) => {
    if (o instanceof T.SkinnedMesh) {
      // Limbs swing outside the rest pose, so cull with a roomy ball rather than the still one.
      o.computeBoundingSphere();
      o.boundingSphere!.radius *= 1.6;
      own.push(o.skeleton);
    } else if (o !== node) {
      bones[o.name] = o;
      rest.push({ o, p: o.position.clone(), q: posed ? o.quaternion.clone() : new T.Quaternion() });
    }
  });
  return {
    node,
    bones,
    reset() {
      for (const { o, p, q } of rest) {
        o.position.copy(p);
        o.quaternion.copy(q);
        o.scale.setScalar(1);
      }
    },
    dispose() {
      own.forEach((s) => s.dispose());
    },
  };
}

const m = new T.Matrix4(),
  basis = new T.Matrix4(),
  from = new T.Vector3(),
  dir = new T.Vector3(),
  side = new T.Vector3(),
  seg = new T.Vector3(),
  knee = new T.Vector3(),
  ax = new T.Vector3(),
  ay = new T.Vector3(),
  az = new T.Vector3(),
  q0 = new T.Quaternion(),
  q1 = new T.Quaternion(),
  q2 = new T.Quaternion(),
  junk = new T.Vector3();

/** Where `o`'s frame stands inside `space` (an ancestor, usually the figure's node), after posing its parents. */
export function frame(o: T.Object3D, space: T.Object3D, out: T.Matrix4) {
  out.identity();
  for (let p: T.Object3D | null = o; p && p !== space; p = p.parent) {
    p.updateMatrix();
    out.premultiply(p.matrix);
  }
  return out;
}
/** Rotation whose -Y runs along `down` and whose +Z leans towards `front`. */
export function aim(down: V3, front: V3, out: T.Quaternion) {
  ay.copy(down).normalize().negate();
  az.copy(front).addScaledVector(ay, -front.dot(ay));
  if (az.lengthSq() < 1e-6) az.set(0, 1, 0).addScaledVector(ay, -ay.y);
  az.normalize();
  ax.crossVectors(ay, az);
  return out.setFromRotationMatrix(basis.makeBasis(ax, ay, az));
}
/**
 * Bend a two-part limb so its end meets `target` (in `space`). `bend` is the way the joint sticks out: forward for
 * knees, back for elbows. `front` 1 when the limb's own front faces the bend, -1 when it faces away, or somewhere to face.
 * Returns the lower part's rotation in `space`.
 */
export function reach(space: T.Object3D, upper: T.Object3D, lower: T.Object3D, a: number, b: number, target: V3, bend: V3, front: 1 | -1 | V3) {
  frame(upper.parent!, space, m).decompose(junk, q0, side);
  from.copy(upper.position).applyMatrix4(m);
  dir.copy(target).sub(from);
  const d = Math.min(Math.max(dir.length(), Math.abs(a - b) + 0.01), a + b - 0.002);
  dir.normalize();
  side.copy(bend).addScaledVector(dir, -bend.dot(dir)).normalize();
  const c = Math.min(1, Math.max(-1, (a * a + d * d - b * b) / (2 * a * d)));
  seg.copy(dir).multiplyScalar(c).addScaledVector(side, Math.sqrt(1 - c * c));
  knee.copy(seg).multiplyScalar(a);
  if (typeof front === 'number') side.multiplyScalar(front);
  else side.copy(front);
  aim(seg, side, q1);
  seg.copy(dir).multiplyScalar(d).sub(knee);
  aim(seg, side, q2);
  upper.quaternion.copy(q0).invert().multiply(q1);
  lower.quaternion.copy(q1).invert().multiply(q2);
  return q2;
}

/** A damped spring, for anything that hangs: bells, ropes, tails. */
export class Spring {
  v = 0;
  x = 0;
  constructor(
    private stiff: number,
    private damp: number,
  ) {}
  step(dt: number, to = 0) {
    this.v += ((to - this.x) * this.stiff - this.v * this.damp) * dt;
    return (this.x += this.v * dt);
  }
}

/** One thing that stays put on the ground until its owner has moved too far, then steps: a foot, a staff. */
export class Foot {
  at = new T.Vector3();
  private a = new T.Vector3();
  private b = new T.Vector3();
  /** 0..1 through a step; 1 = planted. */
  t = 1;
  /** Real ground to plant on; without it the owner's own floor is assumed. */
  solids: Solids | null = null;
  private fresh = true;
  constructor(
    readonly home: V3,
    readonly stride: number,
    readonly lift: number,
    readonly time: number,
  ) {}
  /**
   * `node` places the owner, `vel` is world velocity. `free` = allowed to lift now (the other foot is down).
   * Returns true on the frame it lands.
   */
  step(dt: number, node: T.Object3D, vel: V3, free: boolean, home = this.home): boolean {
    const want = junk.copy(home).applyQuaternion(node.quaternion).add(node.position);
    if (this.fresh || want.distanceTo(this.at) > 3) {
      this.fresh = false;
      this.at.copy(want);
      this.a.copy(want);
      this.t = 1;
    }
    const speed = Math.hypot(vel.x, vel.z),
      quick = 1 + Math.max(0, speed - 1.4) * 0.5;
    if (this.t >= 1) {
      // Standing still, small errors are fine; moving, it steps when it has been left half a stride behind.
      const off = Math.hypot(want.x - this.at.x, want.z - this.at.z);
      if (free && off > (speed > 0.2 ? this.stride * 0.5 : 0.09)) {
        this.t = 0;
        this.a.copy(this.at);
      } else return false;
    }
    this.t = Math.min(1, this.t + (dt / this.time) * quick);
    const lead = Math.min(this.stride * 0.55, speed * this.time * 0.9);
    this.b.copy(want);
    if (speed > 0.05) this.b.addScaledVector(dir.set(vel.x / speed, 0, vel.z / speed), lead);
    if (this.solids) {
      const hit = this.solids.ray(seg.copy(this.b).setY(this.b.y + 0.45), side.set(0, -1, 0), 1);
      if (hit) this.b.y = hit.point.y;
    }
    const k = this.t * this.t * (3 - 2 * this.t);
    this.at.lerpVectors(this.a, this.b, k);
    this.at.y += Math.sin(this.t * Math.PI) * this.lift;
    return this.t >= 1;
  }
  /** Lift it now, whether or not it has been left behind. */
  nudge() {
    this.t = 0;
    this.a.copy(this.at);
  }
  /** Its place in the owner's space. */
  local(node: T.Object3D, out: V3) {
    return out.copy(this.at).sub(node.position).applyQuaternion(q0.copy(node.quaternion).invert());
  }
}
export const ease = (t: number) => {
  const k = Math.min(1, Math.max(0, t));
  return k * k * (3 - 2 * k);
};
/** 0 → 1 → 0 bump centred on `at`. */
export const pulse = (t: number, at: number, width: number) => {
  const k = 1 - Math.abs(t - at) / width;
  return k > 0 ? k * k * (3 - 2 * k) : 0;
};
export const toward = (dt: number, rate: number) => 1 - Math.exp(-dt * rate);
