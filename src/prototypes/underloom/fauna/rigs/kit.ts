/**
 * What every animal is animated with: loaded models, springs, legs that plant their feet, and chains that trail.
 * Nothing here plays a recorded animation. An act only sets targets; springs carry the body there, so acts blend by themselves.
 */
import * as T from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import type { Mover, Solids } from '../../game/solids';
import type { RigState, V3 } from '../../game/types';
import { Skin } from '../../look/materials';
import { random } from '../../look/paint';

export const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const smooth = (t: number) => {
  t = clamp(t);
  return t * t * (3 - 2 * t);
};
/** 0 before a, 1 after b, eased between. */
export const ramp = (t: number, a: number, b: number) => smooth((t - a) / (b - a));
/** Rises over a..b, holds, falls over c..d. */
export const pulse = (t: number, a: number, b: number, c: number, d: number) => ramp(t, a, b) * (1 - ramp(t, c, d));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** People who asked for less motion get a steady glow instead of a flickering one. */
const calm = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- models ---------- */

const loaded = new Map<string, Promise<T.Object3D>>();
function load(url: string) {
  let p = loaded.get(url);
  if (!p) {
    p = new GLTFLoader().loadAsync(url).then((g) => {
      g.scene.traverse((o) => {
        const map = o instanceof T.Mesh && (o.material as T.MeshBasicMaterial).map;
        if (!map) return;
        map.magFilter = T.NearestFilter;
        map.minFilter = T.NearestMipmapLinearFilter;
        map.anisotropy = 2;
      });
      return g.scene.children[0];
    });
    p.catch(() => loaded.delete(url));
    loaded.set(url, p);
  }
  return p;
}
/** Free the shared geometry and textures. Call when the game closes. */
export function disposeModels() {
  for (const p of loaded.values())
    void p.then((root) =>
      root.traverse((o) => {
        if (!(o instanceof T.Mesh)) return;
        o.geometry.dispose();
        (o.material as T.MeshBasicMaterial).map?.dispose();
      }),
    );
  loaded.clear();
}

/** One individual: its own bones and skin, sharing geometry and paint with the rest of its kind. */
export class Body {
  /** Placed by the brain. Everything the rig does happens inside it. */
  node = new T.Group();
  /** Scaled to this individual's size. */
  root: T.Object3D;
  skin = new Skin();
  scale: number;
  rand: () => number;
  /** Parts that only show when it is about to hurt you. */
  private glow: { mesh: T.Mesh; mat: T.ShaderMaterial }[] = [];
  private bones = new Map<string, Joint>();
  private heat = 0;
  private flicker = 0;
  private dent = new Spring();

  private constructor(model: T.Object3D, seed: number, reach: number, size: number) {
    this.rand = random(seed * 7919 + 13);
    for (let i = 0; i < 4; i++) this.rand();
    this.scale = size * (0.92 + this.rand() * 0.17);
    this.root = clone(model);
    this.root.scale.setScalar(this.scale);
    this.node.add(this.root);
    // No two from the same dye bath: a little warmer or colder, a little darker or paler.
    const warm = (this.rand() - 0.5) * 0.12,
      pale = 0.93 + this.rand() * 0.1;
    // Enough to find it by across a misty valley; much more and its facets sparkle as it walks.
    this.skin.uniforms.uRim.value = 0.3;
    this.skin.uniforms.uTint.value.setRGB(pale + warm, pale + warm * 0.2, pale - warm);
    const mats = new Map<T.Material, T.ShaderMaterial>();
    this.root.traverse((o) => {
      if (o instanceof T.Bone) this.bones.set(o.name, new Joint(o));
      if (!(o instanceof T.SkinnedMesh)) return;
      const src = o.material as T.MeshBasicMaterial,
        glow = src.name === 'glow';
      let m = mats.get(src);
      if (!m) {
        mats.set(src, (m = this.skin.material(src.map, { glow: glow ? 1 : 0 })));
        m.name = src.name;
      }
      o.material = m;
      // Limbs reach out of the resting box, so cull by a ball that always holds them.
      o.boundingSphere = new T.Sphere(new T.Vector3(0, reach * 0.3, 0), reach);
      if (glow) {
        o.visible = false;
        this.glow.push({ mesh: o, mat: m });
      }
    });
  }
  /** `reach`: how far from its root it can stretch, metres of the model. `size`: how much bigger than its model the species is. */
  static async make(url: string, seed: number | undefined, reach: number, size = 1) {
    return new Body(await load(url), seed ?? 1 + Math.floor(Math.random() * 1e6), reach, size);
  }
  joint(name: string): Joint {
    const j = this.bones.get(name);
    if (!j) throw new Error(`no joint "${name}"`);
    return j;
  }
  /** Every joint back to its rest pose. Start each frame with this, then add poses. */
  rest(dt: number) {
    for (const j of this.bones.values()) j.reset();
    if (Math.abs(this.dent.x) + Math.abs(this.dent.v) < 1e-3) return;
    this.dent.to(0, dt, 24, 0.32);
    this.shape();
  }
  /** Hit: white, and flattened by `give` at once, then it wobbles back. Set here rather than in the next pose, which the freeze on a blow holds up. */
  struck(v: number, give: number) {
    this.skin.flash(v);
    this.dent.x = Math.max(this.dent.x, give * v);
    this.dent.v = 0;
    this.shape();
  }
  /** What it loses in height it gains around the middle. */
  private shape() {
    const { x } = this.dent;
    this.root.scale.set(1 + x * 0.5, 1 - x, 1 + x * 0.5).multiplyScalar(this.scale);
  }
  /** A named point on a joint, in centimetres of the model, for mouths, eyes and saddles. */
  point(joint: string, x = 0, y = 0, z = 0, name = '') {
    const o = new T.Object3D();
    o.position.set(x * 0.01, y * 0.01, z * 0.01);
    o.name = name;
    this.joint(joint).o.add(o);
    return o;
  }
  /** The threat tell: 0 hides it, 1 burns. */
  tell(v: number, dt: number) {
    this.heat += (v - this.heat) * (1 - Math.exp(-dt * (v > this.heat ? 22 : 9)));
    this.flicker += dt * 26;
    for (const g of this.glow) {
      g.mesh.visible = this.heat > 0.03;
      g.mat.uniforms.uGlow.value = this.heat * (calm ? 1 : 0.82 + 0.18 * Math.sin(this.flicker));
    }
  }
  dispose() {
    this.node.removeFromParent();
    this.root.traverse((o) => o instanceof T.SkinnedMesh && o.skeleton.dispose());
    this.skin.dispose();
  }
}

const e1 = new T.Euler(),
  q1 = new T.Quaternion(),
  q2 = new T.Quaternion(),
  q3 = new T.Quaternion(),
  v1 = new T.Vector3(),
  v2 = new T.Vector3(),
  v3 = new T.Vector3(),
  v4 = new T.Vector3(),
  s1 = new T.Vector3(),
  m1 = new T.Matrix4();
const DOWN = new T.Vector3(0, -1, 0),
  UP = new T.Vector3(0, 1, 0);

/** A bone that remembers its rest pose. Turns are added on top of it, in radians, in its own axes. */
export class Joint {
  o: T.Object3D;
  at: V3;
  q: T.Quaternion;
  constructor(o: T.Object3D) {
    this.o = o;
    this.at = o.position.clone();
    this.q = o.quaternion.clone();
  }
  reset() {
    this.o.position.copy(this.at);
    this.o.quaternion.copy(this.q);
    this.o.scale.setScalar(1);
  }
  turn(x: number, y = 0, z = 0) {
    this.o.quaternion.multiply(q1.setFromEuler(e1.set(x, y, z, 'YXZ')));
    return this;
  }
  /** Turn about its parent's axes instead: for limbs whose own axes point oddly. */
  swing(x: number, y = 0, z = 0) {
    this.o.quaternion.premultiply(q1.setFromEuler(e1.set(x, y, z, 'YXZ')));
    return this;
  }
  /** Shift in the parent's space, metres of the model. */
  move(x: number, y: number, z = 0) {
    this.o.position.x += x;
    this.o.position.y += y;
    this.o.position.z += z;
    return this;
  }
  /** World turn, from a matrix that is up to date. */
  world(out: T.Quaternion) {
    this.o.matrixWorld.decompose(v1, out, s1);
    return out;
  }
}

/* ---------- springs ---------- */

/** Critically damped by default; stable at any time step. */
export class Spring {
  x: number;
  v = 0;
  constructor(x = 0) {
    this.x = x;
  }
  /** `w` is how fast (rad/s), `z` below 1 overshoots. */
  to(target: number, dt: number, w = 12, z = 1) {
    const f = 1 + 2 * dt * z * w,
      a = dt * w * w,
      b = dt * a,
      d = 1 / (f + b);
    const x = (f * this.x + dt * this.v + b * target) * d;
    this.v = (this.v + a * (target - this.x)) * d;
    return (this.x = x);
  }
}
/** Named springs. Acts write targets with `set`; whatever an act leaves out falls back to rest. */
export class Pose<K extends string> {
  private s = {} as Record<K, Spring>;
  private goal = {} as Record<K, number>;
  private speed = {} as Record<K, [number, number]>;
  private base: Record<K, number>;
  constructor(base: Record<K, number>, speed: Partial<Record<K, [number, number]>> = {}) {
    this.base = base;
    for (const k in base) {
      this.s[k] = new Spring(base[k]);
      this.goal[k] = base[k];
      this.speed[k] = speed[k] ?? [12, 1];
    }
  }
  /** Forget last frame's targets. */
  clear() {
    for (const k in this.base) this.goal[k] = this.base[k];
  }
  set(t: Partial<Record<K, number>>) {
    for (const k in t) this.goal[k] = t[k] as number;
  }
  add(k: K, v: number) {
    this.goal[k] += v;
  }
  /** Knock a value directly: recoil, flinches. */
  kick(k: K, v: number) {
    this.s[k].v += v;
  }
  step(dt: number, haste = 1) {
    for (const k in this.s) this.s[k].to(this.goal[k], dt, this.speed[k][0] * haste, this.speed[k][1]);
  }
  get(k: K) {
    return this.s[k].x;
  }
}

/** Closes the eyes now and then. */
export class Blink {
  private wait: number;
  private t = 9;
  private rand: () => number;
  constructor(rand: () => number) {
    this.rand = rand;
    this.wait = 1 + rand() * 3;
  }
  /** 0 open .. 1 shut. */
  step(dt: number, mood: number) {
    this.t += dt;
    if ((this.wait -= dt) < 0) {
      this.t = 0;
      // Now and then a double blink.
      this.wait = this.rand() < 0.2 ? 0.28 : (1.6 + this.rand() * 4) * (1 - mood * 0.5);
    }
    return pulse(this.t, 0, 0.06, 0.09, 0.19);
  }
}

/** Turns the wish to look at something into head angles, eased and limited. */
export class Gaze {
  yaw = new Spring();
  pitch = new Spring();
  private drift = 0;
  private wait = 0;
  private aim = 0;
  private rand: () => number;
  constructor(rand: () => number) {
    this.rand = rand;
    this.drift = rand() * 9;
  }
  /** `from` is where the head is, in the space of `frame`; with nothing to look at, it glances about when `idle` > 0. */
  step(frame: T.Object3D, from: V3, look: V3 | null, dt: number, maxYaw: number, maxPitch: number, idle: number, w = 9) {
    let y = 0,
      p = 0;
    if (look) {
      const d = frame.worldToLocal(v1.copy(look)).sub(from);
      y = Math.atan2(d.x, d.z);
      p = Math.atan2(-d.y, Math.hypot(d.x, d.z));
      // Straight behind: pick the side it was already turning to.
      if (Math.abs(y) > 2.6) y = Math.sign(this.yaw.x || 1) * maxYaw;
    } else if (idle > 0) {
      if ((this.wait -= dt) < 0) {
        this.wait = 0.8 + this.rand() * 3.4;
        this.aim = (this.rand() - 0.5) * 1.5;
      }
      this.drift += dt;
      y = this.aim * idle;
      p = Math.sin(this.drift * 0.7) * 0.08 * idle;
    }
    this.yaw.to(clamp(y, -maxYaw, maxYaw), dt, w);
    this.pitch.to(clamp(p, -maxPitch, maxPitch), dt, w);
  }
}

/* ---------- legs ---------- */

/**
 * Two bones that hang along their own -Y, bent so the end reaches `target`. The knee goes towards `pole` (a direction).
 * Call when matrices above the hip are up to date. Returns how far short it fell.
 */
export function reach(hip: T.Object3D, knee: T.Object3D, a: number, b: number, target: V3, pole: V3): number {
  hip.updateWorldMatrix(false, false);
  const from = v1.setFromMatrixPosition(hip.matrixWorld),
    d = v2.copy(target).sub(from),
    far = d.length() || 1e-5;
  d.divideScalar(far);
  const len = clamp(far, Math.abs(a - b) * 1.02 + 1e-4, (a + b) * 0.999);
  const cos = clamp((a * a + len * len - b * b) / (2 * a * len), -1, 1),
    sin = Math.sqrt(1 - cos * cos);
  const side = v3.copy(pole).addScaledVector(d, -pole.dot(d)).normalize();
  // Upper bone: down its -Y, hinge along X.
  const y = v4.copy(d).multiplyScalar(-cos).addScaledVector(side, -sin);
  const hinge = s1.crossVectors(y, side).normalize();
  if (hinge.lengthSq() < 0.5) hinge.set(1, 0, 0);
  side.crossVectors(hinge, y);
  q2.setFromRotationMatrix(m1.makeBasis(hinge, y, side));
  // Lower bone: from the bent knee to the end.
  const end = v2.multiplyScalar(len).addScaledVector(y, a).normalize().negate();
  side.crossVectors(hinge, end);
  q3.setFromRotationMatrix(m1.makeBasis(hinge, end, side));
  hip.parent!.matrixWorld.decompose(v1, q1, s1);
  hip.quaternion.copy(q1.invert()).multiply(q2);
  knee.quaternion.copy(q2.invert()).multiply(q3);
  hip.updateWorldMatrix(false, false);
  knee.updateWorldMatrix(false, false);
  return far - len;
}

export interface LegSpec {
  hip: Joint;
  knee: Joint;
  /** Joint at the end. Turned to stand flat on the ground if `flat`. */
  foot: Joint;
  flat?: boolean;
  /** Resting place of the sole, in the model's space (metres). */
  home: V3;
  /** Which way the knee points, model space. */
  pole: V3;
  /** Legs in one group may swing together; the others wait. */
  group: number;
  /** Height of the foot joint above the sole. */
  sole: number;
}
export class Leg {
  spec: LegSpec;
  a: number;
  b: number;
  /** Where the sole is, world. */
  at = new T.Vector3();
  normal = new T.Vector3(0, 1, 0);
  swinging = false;
  /** 0..1 through the swing. */
  u = 0;
  dur = 0.2;
  /** How much of `local` (model space) replaces the planted foot: for feet in the air, held or tucked away. */
  free = 0;
  local = new T.Vector3();
  /** Seconds since it landed. */
  down = 9;
  /** Pitch while it swings, radians. */
  tip = 0;
  from = new T.Vector3();
  to = new T.Vector3();
  toNormal = new T.Vector3(0, 1, 0);
  /** From the foothold it hoped for to the one it found. */
  shift = new T.Vector3();
  checked = false;
  home = new T.Vector3();
  mover: Mover | null = null;
  /** How the foot stands at rest, in the model's space. */
  flat: T.Quaternion;
  constructor(spec: LegSpec, body: Body) {
    this.spec = spec;
    this.a = spec.knee.at.length() * body.scale;
    this.b = spec.foot.at.length() * body.scale;
    this.local.copy(spec.home);
    this.flat = spec.foot.world(new T.Quaternion());
  }
}
export interface Gait {
  /** How far a planted foot travels under the body before it lifts, metres. */
  stance: number;
  /** Share of the cycle a foot is on the ground. */
  duty: number;
  /** Foot lift, metres. */
  lift: number;
  /** Quickest and slowest allowed swing, seconds. */
  swing: [number, number];
  /** All feet at once: bounding. */
  together?: boolean;
  /** Below 1 draws the feet in under the body, above 1 straddles. */
  spread?: number;
}

/** Feet that stay where they were put until they are too far from home, then step. */
export class Legs {
  legs: Leg[];
  /** How the ground under the feet lies relative to the animal: metres, radians, radians. */
  ground = { y: 0, pitch: 0, roll: 0 };
  solids: Solids | null = null;
  onStep: ((foot: number, at: V3, force: number) => void) | null = null;
  /** How far down (and up) a foot looks for ground, metres. */
  probe: number;
  private body: Body;
  private fresh = true;
  private vel = new T.Vector3();
  private up = new T.Vector3(0, 1, 0);
  private n = new T.Vector3();
  private p = new T.Vector3();
  private lead = new T.Vector3();
  private middle = new T.Vector3();
  private nodeQ = new T.Quaternion();
  constructor(body: Body, specs: LegSpec[], probe: number) {
    this.body = body;
    this.probe = probe;
    body.node.updateMatrixWorld(true);
    this.legs = specs.map((s) => new Leg(s, body));
  }
  /** Move `p` to real ground near it, looking along -up, or onto a wall that stands between it and `from`. */
  private find(l: Leg, p: V3, normal: V3, from: V3) {
    const s = this.solids;
    normal.copy(this.up);
    l.mover = null;
    if (!s) return;
    const d = v2.copy(p).addScaledVector(this.up, this.probe * 0.35).sub(from),
      len = d.length();
    let h = len > 1e-3 ? s.ray(from, d.divideScalar(len), len) : null;
    if (!h || h.normal.dot(this.up) > 0.75) {
      const o = this.p.copy(p).addScaledVector(this.up, this.probe * 0.9);
      h = s.ray(o, d.copy(this.up).negate(), this.probe * 2.1) ?? h;
    }
    if (!h) return;
    p.copy(h.point);
    normal.copy(h.normal);
    l.mover = h.mover;
  }
  /** Put every foot at home at once: after a landing, a teleport or a throw. */
  plant() {
    this.fresh = true;
  }
  /** 0..1 through a bound while no foot is down, else -1. */
  aloft() {
    let u = 1;
    for (const l of this.legs) {
      if (!l.swinging) return -1;
      u = Math.min(u, l.u);
    }
    return u;
  }
  /**
   * Decide which feet move. Call once `node` is placed, before posing the body; `place()` then bends the legs.
   * `middle` is a point well inside the body, model space.
   */
  walk(s: RigState, g: Gait, middle: V3) {
    const { node, root, scale } = this.body,
      dt = s.dt,
      up = this.up;
    node.updateWorldMatrix(true, false);
    root.updateWorldMatrix(false, false);
    node.matrixWorld.decompose(v1, this.nodeQ, s1);
    up.copy(UP).applyQuaternion(this.nodeQ);
    const vel = this.vel.copy(s.vel).addScaledVector(up, -s.vel.dot(up)),
      speed = vel.length(),
      going = speed > 0.06;
    const from = root.localToWorld(this.middle.copy(middle));
    const half = Math.max(0.01, (g.stance / 2) * scale),
      spread = g.spread ?? 1;
    const lead = this.lead.copy(vel).multiplyScalar(going ? (half * 0.94) / speed : 0);
    const dur = clamp((g.stance * scale * (1 - g.duty)) / g.duty / Math.max(speed, 0.05), g.swing[0], g.swing[1]);
    let busy = -1,
      flying = 0;
    for (const l of this.legs) {
      const h = l.spec.home;
      root.localToWorld(l.home.set(h.x * spread, h.y, h.z * (0.5 + spread * 0.5)));
      if (l.swinging) {
        busy = l.spec.group;
        flying++;
      }
    }
    let y = 0,
      pitch = 0,
      roll = 0,
      zz = 1e-6,
      xx = 1e-6;
    for (let i = 0; i < this.legs.length; i++) {
      const l = this.legs[i];
      if (this.fresh || l.at.distanceToSquared(l.home) > (half * 8 + 0.6 * scale) ** 2) {
        l.at.copy(l.home);
        this.find(l, l.at, l.normal, from);
        l.swinging = false;
        l.tip = 0;
      }
      if (!l.swinging) {
        l.down += dt;
        if (l.mover) l.mover.carry(l.at);
        const err = v1.copy(l.home).sub(l.at);
        err.addScaledVector(up, -err.dot(up));
        const need = err.length() / half;
        // Moving: step when the foot trails behind by half a stance. Standing: tidy up small errors one foot at a time.
        const wants = going ? Math.max(err.dot(vel) / speed / half, need * 0.72) > 1 : need > 0.3 && l.down > 0.14;
        const turn = g.together || busy < 0 || (going && busy === l.spec.group) || need > 1.8;
        if (wants && turn && l.free < 0.5 && s.grounded) {
          this.raise(l, dur, lead, vel, from);
          busy = l.spec.group;
          flying++;
          // The rest of its group comes along if it is nearly due.
          if (going)
            for (const o of this.legs)
              if (!o.swinging && o.spec.group === l.spec.group && o.free < 0.5)
                if (g.together || v1.copy(o.home).sub(o.at).dot(vel) / speed / half > 0.3) this.raise(o, dur, lead, vel, from);
        }
      }
      if (l.swinging) {
        l.u = Math.min(1, l.u + dt / l.dur);
        const hope = v1.copy(l.home).add(lead).addScaledVector(vel, (1 - l.u) * l.dur);
        if ((l.u > 0.55 && !l.checked) || l.u >= 1) {
          l.checked = true;
          this.seek(l, hope, from);
        }
        l.to.copy(l.home).add(lead).addScaledVector(vel, (1 - l.u) * l.dur).add(l.shift);
        const k = smooth(l.u);
        l.at.lerpVectors(l.from, l.to, k).addScaledVector(up, Math.sin(Math.PI * l.u) * g.lift * scale);
        l.normal.lerp(l.toNormal, k).normalize();
        l.tip = Math.sin(l.u * Math.PI * 2) * 0.55;
        if (l.u >= 1) {
          l.swinging = false;
          l.tip = 0;
          l.down = 0;
          l.normal.copy(l.toNormal);
          this.onStep?.(i, l.at, clamp(speed / 5 + 0.2));
        }
      }
      const q = root.worldToLocal(v1.copy(l.swinging ? l.to : l.at)),
        h = l.spec.home;
      y += q.y - h.y;
      pitch += (q.y - h.y) * h.z;
      roll += (q.y - h.y) * h.x;
      zz += h.z * h.z;
      xx += h.x * h.x;
    }
    this.fresh = false;
    const k = 1 - Math.exp(-dt * 10),
      n = this.legs.length,
      lie = this.ground;
    lie.y += (clamp(y / n, -this.probe, this.probe) - lie.y) * k;
    lie.pitch += (clamp(-pitch / zz, -0.7, 0.7) - lie.pitch) * k;
    lie.roll += (clamp(roll / xx, -0.7, 0.7) - lie.roll) * k;
  }
  private seek(l: Leg, hope: V3, from: V3) {
    l.shift.copy(hope).negate();
    const found = v3.copy(hope);
    this.find(l, found, l.toNormal, from);
    l.shift.add(found);
  }
  private raise(l: Leg, dur: number, lead: V3, vel: V3, from: V3) {
    l.swinging = true;
    l.checked = false;
    l.u = 0;
    l.dur = dur;
    l.from.copy(l.at);
    this.seek(l, v1.copy(l.home).add(lead).addScaledVector(vel, dur), from);
  }
  /** Bend the legs to their feet. Call after the body is posed. */
  place() {
    this.body.root.updateWorldMatrix(false, true);
    for (const l of this.legs) this.bend(l);
  }
  private bend(l: Leg) {
    const root = this.body.root,
      { spec, free } = l,
      foot = this.p.copy(l.at);
    if (free > 0) {
      foot.lerp(root.localToWorld(v1.copy(l.local)), free);
      if (free > 0.98) {
        // So that when the pose lets go, it steps from here.
        l.at.copy(foot);
        l.swinging = false;
      }
    }
    const n = this.n.copy(l.normal).lerp(this.up, free).normalize();
    foot.addScaledVector(n, spec.sole * this.body.scale);
    reach(spec.hip.o, spec.knee.o, l.a, l.b, foot, v4.copy(spec.pole).applyQuaternion(this.nodeQ));
    if (spec.flat) {
      // Stand flat: lean the animal's own frame onto the ground, then undo everything above the foot.
      const pose = q3.copy(spec.foot.q).invert().multiply(spec.foot.o.quaternion);
      q2.setFromUnitVectors(this.up, n).multiply(this.nodeQ).multiply(l.flat);
      if (l.tip) q2.multiply(q1.setFromAxisAngle(v1.set(1, 0, 0), l.tip * (1 - free)));
      q2.multiply(pose);
      spec.knee.o.matrixWorld.decompose(v1, q1, s1);
      spec.foot.o.quaternion.copy(q1.invert()).multiply(q2);
    }
  }
}

/* ---------- chains ---------- */

/** Tails, ears, necks: joints that hang along their own -Y and arrive late. */
export class Chain {
  private joints: Joint[];
  private lens: number[];
  private tip: V3[] = [];
  private vel: V3[] = [];
  private fresh = true;
  /** How strongly each joint is pulled back to its pose. */
  stiff: number[];
  damp: number;
  gravity: number;
  /** Keeps the chain above a plane: point, normal and clearance. */
  floor: { at: V3; up: V3; gap: number } | null = null;
  private scale: number;
  /** `lens` are metres of the model; the last is the length beyond the last joint. */
  constructor(body: Body, joints: Joint[], end: number, opts: { stiff: number | number[]; damp: number; gravity?: number }) {
    this.joints = joints;
    this.scale = body.scale;
    this.lens = joints.map((_, i) => (joints[i + 1] ? joints[i + 1].at.length() : end) * body.scale);
    const { stiff } = opts;
    this.stiff = joints.map((_, i) => (typeof stiff === 'number' ? stiff : stiff[Math.min(i, stiff.length - 1)]));
    this.damp = opts.damp;
    this.gravity = opts.gravity ?? 4;
    for (let i = 0; i < joints.length; i++) {
      this.tip.push(new T.Vector3());
      this.vel.push(new T.Vector3());
    }
  }
  reset() {
    this.fresh = true;
  }
  /**
   * Follow the pose already set on the joints. Call when matrices above the first joint are up to date.
   * `wind` is an acceleration; `slack` below 1 lets it go limp.
   */
  step(dt: number, wind?: V3, slack = 1) {
    const p = v3,
      parent = this.joints[0].o.parent!;
    parent.matrixWorld.decompose(v1, q1, s1);
    p.copy(this.joints[0].o.position).applyMatrix4(parent.matrixWorld);
    dt = Math.min(dt, 1 / 30);
    const drag = Math.exp(-this.damp * dt);
    for (let i = 0; i < this.joints.length; i++) {
      const o = this.joints[i].o,
        len = this.lens[i],
        t = this.tip[i],
        v = this.vel[i];
      q2.copy(q1).multiply(o.quaternion);
      const rest = v2.copy(DOWN).applyQuaternion(q2),
        goal = v4.copy(p).addScaledVector(rest, len);
      if (this.fresh || t.distanceToSquared(goal) > (len * 6 + 1) ** 2) {
        t.copy(goal);
        v.set(0, 0, 0);
      }
      const was = s1.copy(t);
      v.addScaledVector(v1.copy(goal).sub(t), this.stiff[i] * slack * dt);
      v.y -= this.gravity * this.scale * dt;
      if (wind) v.addScaledVector(wind, dt);
      v.multiplyScalar(drag);
      t.addScaledVector(v, dt);
      if (this.floor) {
        const low = v1.copy(t).sub(this.floor.at).dot(this.floor.up) - this.floor.gap;
        if (low < 0) t.addScaledVector(this.floor.up, -low);
      }
      const d = v1.copy(t).sub(p);
      // Never fold back past a right angle.
      const along = d.dot(rest);
      if (along < 0) d.addScaledVector(rest, -along * 1.02);
      d.normalize();
      t.copy(p).addScaledVector(d, len);
      v.copy(t).sub(was).divideScalar(dt);
      q3.setFromUnitVectors(rest, d).multiply(q2);
      o.quaternion.copy(q1.invert()).multiply(q3);
      q1.copy(q3);
      p.copy(t);
    }
    this.fresh = false;
  }
}
