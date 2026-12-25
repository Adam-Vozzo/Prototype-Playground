/**
 * Shared by tools.ts, arms.ts and guns.ts: paints, dangling parts, timers, and the things guns throw.
 * There is only ever one Fitter, so a tool or arm can keep its state in a module variable that both its trait and its
 * model read (the piston's rod jumps out on the frame the punch lands).
 */
import * as THREE from 'three';
import { dist, Spring, wrapAngle, yawOf } from '../core/math';
import type { Foe, Game, KitMotion, Shot } from '../core/types';
import type { Shape, V3 } from '../look/mesh';
import type { Stage } from '../look/stage';

/** Gloss paint, castings and rubber from the Authority's stores. The coat's orange is not among them. */
export const C = {
  cream: 0xe0d6b4,
  chalk: 0x86a6ba,
  navy: 0x3d5368,
  oxblood: 0x96362c,
  red: 0xc4402f,
  yellow: 0xe9b232,
  brass: 0xcfa049,
  iron: 0x666b73,
  dark: 0x34373d,
  zinc: 0xa9b2ae,
  chrome: 0xc6cfcd,
  wood: 0xa87a48,
  pale: 0xd2ab74,
  rubber: 0x4a2a28,
  sage: 0x7d9078,
  white: 0xd8d3c2,
  hot: 0xffa03c,
  lamp: 0xffcf8a,
  cold: 0xcfe6ee,
  plum: 0x6b4452,
} as const;

/** For slabs: draws the outline as [forward, up] instead of [left, up]. */
export const SIDE: V3 = [0, -Math.PI / 2, 0];
/** Lay a cylinder along Z (its top end forwards) or along X. */
export const ALONG_Z: V3 = [Math.PI / 2, 0, 0];
export const ALONG_X: V3 = [0, 0, Math.PI / 2];

/** The bright clamp every improvised thing is held together with. */
export const clamp = (s: Shape, y: number, r: number, h = 0.07): Shape => s.cyl(r, r, h, { at: [0, y, 0], color: C.yellow, tile: 'steel', sides: 6 });

/** A bag of turning parts with its solid mesh. */
export const group = (...o: THREE.Object3D[]): THREE.Group => new THREE.Group().add(...o);
/** Place a part. */
export const put = <T extends THREE.Object3D>(o: T, x: number, y: number, z: number): T => {
  o.position.set(x, y, z);
  return o;
};

const M = new THREE.Matrix4();
const A = new THREE.Vector3();
const D = new THREE.Vector3();
const DOWN = new THREE.Vector3(0, -1, 0);

/**
 * Something hanging from a point: a weight on a pendulum, simulated in the world, so walking, turning and swinging all
 * set it going. The node's own -Y is the string. `len` is how long the pendulum feels, not how long it looks.
 */
export class Dangle {
  private p = new THREE.Vector3();
  private v = new THREE.Vector3();
  private live = false;
  constructor(
    readonly node: THREE.Object3D,
    private len = 0.5,
    private drag = 1.6,
  ) {}
  step(dt: number): void {
    const { node, p, v, len } = this;
    const up = node.parent;
    if (!up || dt <= 0) return;
    up.updateWorldMatrix(true, false);
    A.copy(node.position).applyMatrix4(up.matrixWorld);
    if (!this.live || p.distanceToSquared(A) > 9) {
      p.copy(A).addScaledVector(DOWN, len);
      v.set(0, 0, 0);
      this.live = true;
    }
    const n = Math.max(1, Math.ceil(dt / 0.017));
    const h = Math.min(dt, 0.1) / n;
    for (let i = 0; i < n; i++) {
      v.y -= 14 * h;
      v.multiplyScalar(Math.exp(-this.drag * h));
      p.addScaledVector(v, h);
      D.copy(p).sub(A);
      const l = D.length() || 1;
      D.multiplyScalar(1 / l);
      p.copy(A).addScaledVector(D, len);
      // the string stops it leaving, so lose whatever speed points along it
      v.addScaledVector(D, -v.dot(D));
      v.addScaledVector(D, (len - l) * 0.5);
      if (v.lengthSq() > 144) v.setLength(12);
    }
    M.copy(up.matrixWorld).invert();
    D.copy(p).sub(A).transformDirection(M);
    node.quaternion.setFromUnitVectors(DOWN, D);
  }
}

/** A bolt-on is carried bent forwards and outwards, where the camera can see it, and straightens for the blow. */
export class Carry {
  private s = new Spring(1, 260, 22);
  constructor(
    readonly o: THREE.Object3D,
    private fwd = 0.5,
    private out = 0.24,
  ) {
    o.rotation.set(-fwd, 0, out);
  }
  /** `k` is the arm's own pulse. */
  step(dt: number, m: KitMotion, k: number): void {
    const s = this.s.step(m.swing > 0.35 || k > 0.45 ? 0 : 1, dt);
    this.o.rotation.set(-this.fwd * s, 0, this.out * s);
  }
}

/** Jumps to 1 on the blow and runs down. */
export class Pulse {
  v = 0;
  constructor(private seconds: number) {}
  fire(): void {
    this.v = 1;
  }
  step(dt: number): number {
    return (this.v = Math.max(0, this.v - dt / this.seconds));
  }
}

/** A stopwatch that belongs to one game, so a new run never inherits an old one's time. */
export class Clock {
  private g: Game | null = null;
  private until = 0;
  set(g: Game, seconds: number): void {
    this.g = g;
    this.until = g.time + seconds;
  }
  on(g: Game): boolean {
    return this.g === g && g.time < this.until;
  }
  /** True once, then not again for `every` seconds. */
  ready(g: Game, every: number): boolean {
    if (this.on(g)) return false;
    this.set(g, every);
    return true;
  }
}

/** Slide a foe towards a point, stopping `gap` short. Knockback dies away in 0.11 s, so speed = metres / 0.11. */
export function drag(f: Foe, x: number, z: number, far: number, gap = 0.9): void {
  if (f.def.role === 'boss' || f.def.mass === Infinity || f.dead) return;
  const dx = x - f.x;
  const dz = z - f.z;
  const d = Math.hypot(dx, dz);
  const go = Math.min(far, d - gap) / Math.sqrt(Math.max(1, f.def.mass));
  if (go <= 0.05) return;
  f.kx = (dx / d) * (go / 0.11);
  f.kz = (dz / d) * (go / 0.11);
}
/** Foes in a wedge in front of a point. */
export const inFan = (g: Game, x: number, z: number, yaw: number, r: number, deg: number): Foe[] =>
  g.foesIn(x, z, r).filter((f) => dist(f.x, f.z, x, z) < 0.8 || Math.abs(wrapAngle(yawOf(f.x - x, f.z - z) - yaw)) < (deg * Math.PI) / 360 + 0.12);
/** Foes in a straight strip in front of the Fitter. */
export const inLane = (g: Game, length: number, width: number): Foe[] => {
  const { x, z, yaw } = g.hero;
  const sx = Math.sin(yaw);
  const cz = Math.cos(yaw);
  return g.foesIn(x, z, length).filter((f) => {
    const a = (f.x - x) * sx + (f.z - z) * cz;
    return a > 0 && a < length + f.r && Math.abs((f.x - x) * cz - (f.z - z) * sx) < width / 2 + f.r;
  });
};
/** Hurt a foe away from a point, without setting off any more traits. `share` is × one light swing. */
export function knock(g: Game, f: Foe, share: number, x: number, z: number, o: { push?: number; daze?: number; status?: 'damp' | 'live' | 'rusty' } = {}): void {
  const d = dist(f.x, f.z, x, z) || 1;
  g.hurtFoe(f, g.base() * share, (f.x - x) / d, (f.z - z) / d, { via: 'implant', push: 0, ...o });
}
/** What a finisher's extras are worth, in light swings. */
export const heavy = (g: Game, share: number): number => share * g.stat('finisherDmg');

// ───────────────────────────── things guns throw ─────────────────────────────

let paint: THREE.Material | null = null;
/** Guns call this when they're built, because a projectile is made with no stage at hand. */
export const useStage = (stage: Stage): void => {
  paint = stage.matLoose;
};

/** A projectile that moves its parts by how far it has flown, so hit-stop freezes it too. */
export class Thrown extends THREE.Group {
  private last = new THREE.Vector3(NaN, 0, 0);
  private flown = 0;
  move: ((metres: number) => void) | null = null;
  override updateMatrixWorld(force?: boolean): void {
    if (this.move) {
      const d = this.last.distanceTo(this.position);
      if (d < 4) this.flown += d;
      this.last.copy(this.position);
      this.move(this.flown);
    }
    super.updateMatrixWorld(force);
  }
}
/** Geometry is built on the first shot and shared by every one after it. */
export function thrown(kind: string, parts: readonly (() => Shape)[], move?: (parts: THREE.Mesh[], metres: number) => void): () => THREE.Object3D {
  let geo: THREE.BufferGeometry[] | null = null;
  return () => {
    geo ??= parts.map((f) => f().build());
    paint ??= new THREE.MeshBasicMaterial({ vertexColors: true });
    const ms = geo.map((q) => new THREE.Mesh(q, paint!));
    const o = new Thrown();
    o.name = kind;
    o.add(...ms);
    if (move) o.move = (m) => move(ms, m);
    return o;
  };
}
/** Head over heels, radians per metre. */
export const tumble =
  (rate: number, axis: 'x' | 'y' | 'z' = 'x') =>
  (p: THREE.Mesh[], m: number): void => {
    for (const q of p) q.rotation[axis] = m * rate;
  };
/** Give the shots just fired their behaviour. Call from a gun's shoot hook; each shot is dressed once. */
export function dress(g: Game, kind: string, fn: (s: Shot, o: THREE.Object3D) => void): void {
  for (let i = g.shots.length - 1; i >= 0; i--) {
    const s = g.shots[i];
    if (s.object?.name !== kind || s.object.userData.dressed) continue;
    s.object.userData.dressed = true;
    fn(s, s.object);
  }
}
