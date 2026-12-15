/**
 * The cube's body: a damped spring to the middle of the room, a torsional spring
 * to a resting pose, soft wall bounces and a jelly strain that squashes and stretches.
 *
 * Everything is in room units (the room's short side is 2 units wide).
 *
 * The body is the ONE authority on where the cube touches the room. Its shape is a rounded
 * box (flat core half size `inner`, corner radius `radius`) under the linear map
 * A = deform · rotate, so along room axis i it reaches
 *
 *   reach_i = inner · (|a| + |b| + |c|) + radius · hypot(a, b, c)      (a, b, c) = row i of A
 *
 * Skins should read `body.reach`, `body.penetration`, `body.contacts` and `body.hits`
 * instead of working any of this out again.
 */
import { Matrix4, Quaternion, Vector3 } from 'three';

/** How the body feels. A skin may change any of these; they reset when the skin changes. */
export interface Feel {
  posFreq: number; // rad/s: how eagerly it returns to the middle
  posDamp: number; // damping ratio (< 1 overshoots, which reads as floating)
  rotFreq: number;
  rotDamp: number;
  restitution: number; // 0 = thuds into walls, 1 = perfectly bouncy
  jellyFreq: number; // rad/s wobble of the soft body
  jellyDamp: number;
  stretch: number; // strain per unit of speed, along the direction of travel
  squash: number; // strain velocity per unit of impact speed
  maxStrain: number;
  /** 0..0.6: how far (as a fraction of its reach) the body may sink INTO a wall before it
   * bounces. A skin that uses this must flatten its own vertices against the wall.
   * Speed-dependent sink belongs in Skin.fixedUpdate, not Skin.update. */
  sink: number;
  wallFriction: number; // how much sliding along a wall turns into roll
  /** Relative mass, default 1. Divides what the outside world does to the body: the grab
   * spring, the phone's push and the spin from dragging / turning the phone. It does NOT
   * change the return springs (posFreq, rotFreq) or the jelly. Heavier = harder to start. */
  mass: number;
  /** Default 1. Scales the grab spring's pull (on top of 1 / mass); its damping ratio is kept. */
  grabResponse: number;
  /** Default 0 (none). 0..1+: strength of the temporary spring that holds the part of the body
   * that touched a wall to that spot as it leaves (≈15 rad/s, damping ratio ≈0.8 at 1).
   * See Contact.attached. Never applies at the open front. */
  adhesion: number;
  /** The adhesion lets go once it is stretched further than this many cube widths. Default 1.1. */
  adhesionStretch: number;
  /** … or once it has been pulling for this many seconds. Default 0.35. */
  adhesionDwell: number;
}
export const DEFAULT_FEEL: Readonly<Feel> = {
  posFreq: 2.3,
  posDamp: 0.3,
  rotFreq: 2.0,
  rotDamp: 0.32,
  restitution: 0.5,
  jellyFreq: 15,
  jellyDamp: 0.22,
  stretch: 0.05,
  squash: 0.9,
  maxStrain: 0.4,
  sink: 0,
  wallFriction: 0.7,
  mass: 1,
  grabResponse: 1,
  adhesion: 0,
  adhesionStretch: 1.1,
  adhesionDwell: 0.35,
};

/** The six surfaces of the room. 'z+' is the open front (invisible glass), 'y-' the floor. */
export type SurfaceId = 'x+' | 'x-' | 'y+' | 'y-' | 'z+' | 'z-';
/** In the order of `body.contactList`: index = axis * 2 + (negative side ? 1 : 0). */
export const SURFACES: readonly SurfaceId[] = ['x+', 'x-', 'y+', 'y-', 'z+', 'z-'];

/**
 * One wall impact, reported for the update() it happened in.
 *
 * `body.hits` never contains the open front ('z+'): the cube is contained there by invisible
 * glass, and skins must make no impact effects on it. Front contact is still visible in
 * `body.contacts['z+']` (Contact.front === true) for skins that flatten their mesh.
 *
 * Hit objects and their vectors are pooled and reused by the next update(): copy what you keep.
 */
export interface Hit {
  /** Unit normal of the wall, pointing back into the room. */
  normal: Vector3;
  /** Where on the wall the cube landed: the deepest (support) point of the rounded box toward
   * that wall, on the wall's plane. A corner-first hit lands off-centre. */
  point: Vector3;
  /** Speed into the wall, room units / s (a gentle touch is ~0.3, a hard slam 4+). */
  speed: number;
  /** Velocity of the striking point, including angular motion, just before the hit. */
  velocity: Vector3;
  /** The same contact in the cube's object space (the space of Skin.object's geometry, full
   * size, before deform · rotate), so an effect can stay on the struck material as it turns. */
  localPoint: Vector3;
  /** Which wall. Key cooldowns by this, not by axis. */
  surface: SurfaceId;
  /** The part of `velocity` that slides along the wall. */
  tangent: Vector3;
  /** Normal impulse of the bounce, including the effective mass at the striking point. */
  impulse: number;
}

/** The standing state of the body against one surface. Updated every physics substep. */
export interface Contact {
  readonly surface: SurfaceId;
  /** 0 = x, 1 = y, 2 = z. */
  readonly axis: 0 | 1 | 2;
  /** +1 for the wall on the positive side of the axis, -1 for the other. */
  readonly side: 1 | -1;
  /** Unit normal of the wall, pointing back into the room. */
  readonly normal: Vector3;
  /** True for 'z+', the open front: no impact effects there. */
  readonly front: boolean;
  /** The body is against this surface (with a little hysteresis). True for slow drags too. */
  touching: boolean;
  /** Contact started / stopped during the last update(). */
  began: boolean;
  ended: boolean;
  /** Seconds it has been touching (0 when not). */
  duration: number;
  /** Signed distance from the body's support point to the wall: negative = poking through. */
  gap: number;
  /** Penetration: how far the body pokes through the wall plane, >= 0 (only sinking bodies). */
  depth: number;
  /** Speed into the wall when this contact began (peak over its first moments), units / s. */
  speed: number;
  /** Deepest point of the body toward the wall, on the wall's plane. Valid while touching. */
  readonly point: Vector3;
  /** That point in the cube's object space (see Hit.localPoint). */
  readonly localPoint: Vector3;

  // ---- adhesion (only when feel.adhesion > 0; never at the front) ----
  /** A patch of the body is glued to the wall. It attaches when the body is pressed against
   * the wall, and holds on as the body pulls away, until it is over-stretched or runs out of time. */
  attached: boolean;
  /** The attachment let go during the last update() (snap!). */
  released: boolean;
  /** Where on the wall it holds (world). */
  readonly anchor: Vector3;
  /** The glued spot on the cube, object space … */
  readonly attachLocal: Vector3;
  /** … and where that spot is now (world). Draw the neck from attachPoint to anchor. */
  readonly attachPoint: Vector3;
  /** Current length of the neck, room units, and as 0..1 of the length it lets go at. */
  stretch: number;
  stretchRatio: number;
  /** Seconds it has been pulling, and as 0..1 of feel.adhesionDwell. */
  stretchTime: number;
}

const GRAB_FREQ = 11.5; // pull toward a pressed pointer
const GRAB_DAMP = 0.68;
const ADHESION_FREQ = 15;
const ADHESION_DAMP = 0.8;
const MAX_SPEED = 9;
const MAX_SPIN = 14;
const WALL_GAP = 0.015; // the cube never quite touches a wall
const TOUCH_ON = WALL_GAP + 0.006; // gap at which contact begins …
const TOUCH_OFF = WALL_GAP + 0.04; // … and ends
/** The physics substep, seconds. Skin.fixedUpdate is called once per substep. */
export const STEP = 1 / 120;
const AXES = ['x', 'y', 'z'] as const;

// Symmetric 3x3 tensors are stored as [xx, yy, zz, xy, xz, yz].
type Sym = [number, number, number, number, number, number];

/** The 24 rotations that map a cube onto itself, so it can settle on whichever face is nearest. */
function cubeSymmetries(): Quaternion[] {
  const out: Quaternion[] = [];
  const m = new Matrix4();
  const perms = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];
  for (const p of perms) {
    for (let signs = 0; signs < 8; signs++) {
      const s = [signs & 1 ? -1 : 1, signs & 2 ? -1 : 1, signs & 4 ? -1 : 1];
      const r = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
      for (let i = 0; i < 3; i++) r[i][p[i]] = s[i];
      const det =
        r[0][0] * (r[1][1] * r[2][2] - r[1][2] * r[2][1]) -
        r[0][1] * (r[1][0] * r[2][2] - r[1][2] * r[2][0]) +
        r[0][2] * (r[1][0] * r[2][1] - r[1][1] * r[2][0]);
      if (det < 0) continue;
      m.set(r[0][0], r[0][1], r[0][2], 0, r[1][0], r[1][1], r[1][2], 0, r[2][0], r[2][1], r[2][2], 0, 0, 0, 0, 1);
      out.push(new Quaternion().setFromRotationMatrix(m));
    }
  }
  return out;
}

export interface StepInput {
  /** Acceleration from the device, room units / s². */
  push: Vector3;
  /** Where a pressed pointer is pulling the cube to, or null. */
  grab: Vector3 | null;
  /** The room's half extents; the walls the cube bounces off. */
  room: Vector3;
  /** Where it rests (the middle, plus a little bob). */
  home: Vector3;
  /** Room units / s². When set, the body falls this way instead of being drawn back to `home`. */
  gravity?: Vector3 | null;
  /** The pose it rests in. */
  restPose: Quaternion;
  /** Called at the start of every substep, before anything is integrated. */
  beforeStep?: (h: number) => void;
}

function makeContact(index: number): Contact {
  const axis = (index >> 1) as 0 | 1 | 2;
  const side = index & 1 ? -1 : 1;
  const normal = new Vector3();
  normal[AXES[axis]] = -side;
  return {
    surface: SURFACES[index],
    axis,
    side,
    normal,
    front: index === 4,
    touching: false,
    began: false,
    ended: false,
    duration: 0,
    gap: Infinity,
    depth: 0,
    speed: 0,
    point: new Vector3(),
    localPoint: new Vector3(),
    attached: false,
    released: false,
    anchor: new Vector3(),
    attachLocal: new Vector3(),
    attachPoint: new Vector3(),
    stretch: 0,
    stretchRatio: 0,
    stretchTime: 0,
  };
}

export class SoftBody {
  /** Initial pointer contact in object space, or null for a pull from empty space. */
  grabLocal: Vector3 | null = null;
  readonly pos = new Vector3();
  readonly vel = new Vector3();
  readonly quat = new Quaternion();
  readonly spin = new Vector3(); // angular velocity, world frame, rad/s
  /** World matrix without the cube's size: translate · deform · rotate. */
  readonly matrix = new Matrix4();
  /** Wall impacts during the last update(). Never the open front; pooled, see Hit. */
  readonly hits: Hit[] = [];
  /** Tunable feel; see Feel. */
  readonly feel: Feel = { ...DEFAULT_FEEL };
  /** How far the deformed, turned body reaches along each room axis from its centre.
   * Matches `matrix` after update(). */
  readonly reach = new Vector3();
  /** Optional asymmetric material geometry. Write the local vertex furthest along direction. */
  shapeSupport: ((direction: Vector3, local: Vector3) => void) | null = null;
  private readonly direction = new Vector3();
  private readonly supportLocal = new Vector3();
  private readonly extents = new Float64Array(6);
  private readonly offset = new Vector3();
  private readonly pointVelocity = new Vector3();
  /** How far the body pokes through the walls, signed per axis like its position
   * (+x = through the right wall, -y = through the floor), 0 where it does not. Includes the front. */
  readonly penetration = new Vector3();
  /** Standing contact with each surface, in SURFACES order. */
  readonly contactList: readonly Contact[] = SURFACES.map((_, i) => makeContact(i));
  /** The same, by surface id. */
  readonly contacts: Readonly<Record<SurfaceId, Contact>> = Object.fromEntries(
    this.contactList.map((c) => [c.surface, c]),
  ) as Record<SurfaceId, Contact>;
  /** The most stretched live adhesion, or null. Shorthand for scanning contactList. */
  attachment: Contact | null = null;
  /** Substeps run by the last update() (0 on a very fast display). */
  steps = 0;
  /** The cube's edge length. */
  readonly size: number;

  private strain: Sym = [0, 0, 0, 0, 0, 0];
  private strainVel: Sym = [0, 0, 0, 0, 0, 0];
  private acc = 0;
  private readonly syms = cubeSymmetries();
  private readonly target = new Quaternion();
  private readonly tq = new Quaternion();
  private readonly tv = new Vector3();
  private readonly rotM = new Matrix4();
  /** deform · rotate, row-major 3x3. */
  private readonly lin = [1, 0, 0, 0, 1, 0, 0, 0, 1];
  private readonly reattachDelay = new Float64Array(6);
  private readonly pressed = [false, false, false, false, false, false];
  private readonly approach = [0, 0, 0, 0, 0, 0];
  private readonly hitPool: Hit[] = [];
  private hitCount = 0;

  /** @param inner half size of the cube's flat core  @param radius its corner radius */
  constructor(private inner: number, private radius: number) {
    this.size = 2 * (inner + radius);
  }

  update(dt: number, input: StepInput): void {
    this.hits.length = 0;
    this.hitCount = 0;
    this.steps = 0;
    for (const c of this.contactList) {
      c.began = false;
      c.ended = false;
      c.released = false;
    }
    this.acc += Math.min(dt, 0.1);
    while (this.acc >= STEP) {
      this.acc -= STEP;
      this.pickTarget(input.restPose);
      input.beforeStep?.(STEP);
      this.step(STEP, input);
      this.steps++;
    }
    this.compose(input.room);
  }

  /** Forget everything that belongs to the material (strain, contacts, adhesion, hits) but keep
   * position, orientation and velocity. The host calls this when the skin changes. */
  resetMaterial(radius = this.radius): void {
    this.radius = radius;
    this.inner = this.size / 2 - radius;
    this.acc = 0;
    this.grabLocal = null;
    this.shapeSupport = null;
    this.strain.fill(0);
    this.strainVel.fill(0);
    this.hits.length = 0;
    this.hitCount = 0;
    this.resetContacts();
  }

  /** A resize invalidates wall-space anchors, even when strain is unchanged. */
  resetContacts(): void {
    this.pressed.fill(false);
    this.reattachDelay.fill(0);
    this.attachment = null;
    for (const c of this.contactList) {
      c.touching = c.began = c.ended = c.attached = c.released = false;
      c.duration = c.depth = c.speed = c.stretch = c.stretchRatio = c.stretchTime = 0;
      c.gap = Infinity;
    }
  }

  /**
   * The body's support point: its furthest point in world direction `dir` (need not be unit).
   * Writes the world position to `world` and, if given, the object-space position to `local`.
   * Returns the extent: how far that point is from the centre along `dir` (for unit dir).
   */
  support(dir: Vector3, world: Vector3, local?: Vector3): number {
    const L = this.lin;
    // Into object space: Aᵀ · dir
    const lx = L[0] * dir.x + L[3] * dir.y + L[6] * dir.z;
    const ly = L[1] * dir.x + L[4] * dir.y + L[7] * dir.z;
    const lz = L[2] * dir.x + L[5] * dir.y + L[8] * dir.z;
    if (this.shapeSupport) {
      const vertex = local ?? this.supportLocal;
      this.shapeSupport(this.direction.set(lx, ly, lz), vertex);
      const extent = this.direction.dot(vertex);
      this.localToWorld(vertex, world);
      return extent;
    }
    const n = Math.hypot(lx, ly, lz) || 1;
    const ux = lx / n;
    const uy = ly / n;
    const uz = lz / n;
    // A face lying flat on the wall touches all over: ease to its middle instead of snapping
    // between corners.
    const k = 1 / 0.12;
    const px = this.inner * Math.max(-1, Math.min(1, ux * k)) + this.radius * ux;
    const py = this.inner * Math.max(-1, Math.min(1, uy * k)) + this.radius * uy;
    const pz = this.inner * Math.max(-1, Math.min(1, uz * k)) + this.radius * uz;
    local?.set(px, py, pz);
    world.set(
      this.pos.x + L[0] * px + L[1] * py + L[2] * pz,
      this.pos.y + L[3] * px + L[4] * py + L[5] * pz,
      this.pos.z + L[6] * px + L[7] * py + L[8] * pz,
    );
    return this.inner * (Math.abs(lx) + Math.abs(ly) + Math.abs(lz)) + this.radius * n;
  }

  /** Object space → world, through the current deform · rotate. */
  localToWorld(local: Vector3, out: Vector3): Vector3 {
    const L = this.lin;
    const { x, y, z } = local;
    return out.set(
      this.pos.x + L[0] * x + L[1] * y + L[2] * z,
      this.pos.y + L[3] * x + L[4] * y + L[5] * z,
      this.pos.z + L[6] * x + L[7] * y + L[8] * z,
    );
  }

  /** Settle on the symmetric copy of the rest pose that is nearest to where the cube is now. */
  private pickTarget(rest: Quaternion): void {
    let best = -1;
    for (const s of this.syms) {
      this.tq.multiplyQuaternions(rest, s);
      const d = Math.abs(this.tq.dot(this.quat));
      if (d > best) {
        best = d;
        this.target.copy(this.tq);
      }
    }
  }

  /** deform · rotate from the current strain and orientation, and the reach it gives. */
  private updateLinear(): void {
    // Volume-preserving deformation: exp of the trace-free strain, to second order.
    let [xx, yy, zz, xy, xz, yz] = this.strain;
    const tr = (xx + yy + zz) / 3;
    xx -= tr;
    yy -= tr;
    zz -= tr;
    const norm = Math.sqrt(xx * xx + yy * yy + zz * zz + 2 * (xy * xy + xz * xz + yz * yz));
    const maxStrain = this.feel.maxStrain;
    if (norm > maxStrain) {
      const f = maxStrain / norm;
      xx *= f; yy *= f; zz *= f; xy *= f; xz *= f; yz *= f;
    }
    const d00 = 1 + xx + 0.5 * (xx * xx + xy * xy + xz * xz);
    const d11 = 1 + yy + 0.5 * (xy * xy + yy * yy + yz * yz);
    const d22 = 1 + zz + 0.5 * (xz * xz + yz * yz + zz * zz);
    const d01 = xy + 0.5 * (xx * xy + xy * yy + xz * yz);
    const d02 = xz + 0.5 * (xx * xz + xy * yz + xz * zz);
    const d12 = yz + 0.5 * (xy * xz + yy * yz + yz * zz);
    const e = this.rotM.makeRotationFromQuaternion(this.quat).elements;
    const L = this.lin;
    for (let c = 0; c < 3; c++) {
      const r0 = e[c * 4];
      const r1 = e[c * 4 + 1];
      const r2 = e[c * 4 + 2];
      L[c] = d00 * r0 + d01 * r1 + d02 * r2;
      L[3 + c] = d01 * r0 + d11 * r1 + d12 * r2;
      L[6 + c] = d02 * r0 + d12 * r1 + d22 * r2;
    }
    if (this.shapeSupport) {
      // Cache all six actual support vertices. Fractures can shorten just one side.
      for (let i = 0; i < 6; i++) {
        const ct = this.contactList[i];
        this.extents[i] = this.support(this.tv.copy(ct.normal).negate(), this.offset, ct.localPoint);
      }
      for (let i = 0; i < 3; i++) this.reach[AXES[i]] = Math.max(this.extents[2 * i], this.extents[2 * i + 1]);
      return;
    }
    const { inner, radius } = this;
    this.reach.set(
      inner * (Math.abs(L[0]) + Math.abs(L[1]) + Math.abs(L[2])) + radius * Math.hypot(L[0], L[1], L[2]),
      inner * (Math.abs(L[3]) + Math.abs(L[4]) + Math.abs(L[5])) + radius * Math.hypot(L[3], L[4], L[5]),
      inner * (Math.abs(L[6]) + Math.abs(L[7]) + Math.abs(L[8])) + radius * Math.hypot(L[6], L[7], L[8]),
    );
    for (let i = 0; i < 3; i++) this.extents[2 * i] = this.extents[2 * i + 1] = this.reach[AXES[i]];
  }

  /** Support point toward one wall: `point` on the wall's plane (kept inside the room), `local` on the cube. */
  private wallSupport(c: Contact, room: Vector3, point: Vector3, local: Vector3): void {
    if (this.shapeSupport) this.localToWorld(local.copy(c.localPoint), point);
    else this.support(this.tv.copy(c.normal).negate(), point, local);
    point.x = Math.max(-room.x, Math.min(room.x, point.x));
    point.y = Math.max(-room.y, Math.min(room.y, point.y));
    point.z = Math.max(-room.z, Math.min(room.z, point.z));
    point[AXES[c.axis]] = c.side * room[AXES[c.axis]];
  }

  private nextHit(): Hit {
    let hit = this.hitPool[this.hitCount];
    if (!hit) {
      hit = {
        normal: new Vector3(),
        point: new Vector3(),
        speed: 0,
        velocity: new Vector3(),
        localPoint: new Vector3(),
        surface: 'x+',
        tangent: new Vector3(),
        impulse: 0,
      };
      this.hitPool.push(hit);
    }
    this.hitCount++;
    this.hits.push(hit);
    return hit;
  }

  private step(h: number, input: StepInput): void {
    const { pos, vel, spin, quat, tv } = this;

    // ---- position: spring home, plus whatever is pushing ----
    const f = this.feel;
    const invMass = 1 / Math.max(0.05, f.mass);
    // Under gravity nothing draws it home: it falls, with only a little air to slow it.
    const g = input.gravity;
    const k = g ? 0 : f.posFreq * f.posFreq;
    const c = 2 * f.posDamp * f.posFreq * (g ? 0.12 : 1);
    let ax = k * (input.home.x - pos.x) - c * vel.x + input.push.x * invMass;
    let ay = k * (input.home.y - pos.y) - c * vel.y + input.push.y * invMass;
    let az = k * (input.home.z - pos.z) - c * vel.z + input.push.z * invMass;
    if (g) { ax += g.x; ay += g.y; az += g.z; }
    if (input.grab) {
      // A heavier or less responsive body gets a weaker spring with the same damping ratio.
      const s = Math.max(0, f.grabResponse) * invMass;
      const gk = GRAB_FREQ * GRAB_FREQ * s;
      const gc = 2 * GRAB_DAMP * GRAB_FREQ * Math.sqrt(s);
      ax += gk * (input.grab.x - pos.x) - gc * vel.x;
      ay += gk * (input.grab.y - pos.y) - gc * vel.y;
      az += gk * (input.grab.z - pos.z) - gc * vel.z;
    }
    // ---- adhesion: glued patches pull back toward where they stuck ----
    if (f.adhesion > 0) {
      const ak = ADHESION_FREQ * ADHESION_FREQ * f.adhesion;
      const ac = 2 * ADHESION_DAMP * ADHESION_FREQ * Math.sqrt(f.adhesion);
      for (let i = 0; i < 6; i++) {
        const ct = this.contactList[i];
        if (!ct.attached) continue;
        tv.subVectors(ct.anchor, ct.attachPoint).multiplyScalar(ak).addScaledVector(vel, -ac);
        // While pressed, resist sliding but don't push the material out of the wall.
        if (this.pressed[i]) tv[AXES[ct.axis]] = 0;
        ax += tv.x;
        ay += tv.y;
        az += tv.z;
      }
    }
    vel.x += ax * h;
    vel.y += ay * h;
    vel.z += az * h;
    const sp = vel.length();
    if (sp > MAX_SPEED) vel.multiplyScalar(MAX_SPEED / sp);
    pos.addScaledVector(vel, h);

    // Advance the full pose before collision detection so the rendered reach and
    // contact points match even during fast rotation. Impact impulses feed the next tick.
    // ---- rotation: torsional spring to the nearest resting pose ----
    const q = this.tq.copy(quat).invert().premultiply(this.target); // target · quat⁻¹
    if (q.w < 0) q.set(-q.x, -q.y, -q.z, -q.w);
    const s = Math.sqrt(Math.max(0, 1 - q.w * q.w));
    const ang = s < 1e-5 ? 2 : (2 * Math.acos(Math.min(1, q.w))) / s;
    const rk = f.rotFreq * f.rotFreq;
    const rc = 2 * f.rotDamp * f.rotFreq;
    spin.x += (rk * q.x * ang - rc * spin.x) * h;
    spin.y += (rk * q.y * ang - rc * spin.y) * h;
    spin.z += (rk * q.z * ang - rc * spin.z) * h;
    const w = spin.length();
    if (w > MAX_SPIN) spin.multiplyScalar(MAX_SPIN / w);
    if (w > 1e-6) {
      const half = Math.min(w, MAX_SPIN) * h * 0.5;
      const sn = Math.sin(half) / Math.max(spin.length(), 1e-6);
      this.tq.set(spin.x * sn, spin.y * sn, spin.z * sn, Math.cos(half));
      quat.premultiply(this.tq).normalize();
    }

    // ---- jelly: strain chases a stretch along the direction of travel ----
    const speed = vel.length();
    const amt = speed > 1e-4 ? (f.stretch * Math.min(speed, 5)) / (speed * speed) : 0;
    const jk = f.jellyFreq * f.jellyFreq;
    const jc = 2 * f.jellyDamp * f.jellyFreq;
    for (let i = 0; i < 6; i++) {
      const goal =
        i === 0 ? vel.x * vel.x : i === 1 ? vel.y * vel.y : i === 2 ? vel.z * vel.z
        : i === 3 ? vel.x * vel.y : i === 4 ? vel.x * vel.z : vel.y * vel.z;
      this.strainVel[i] += (jk * (goal * amt - this.strain[i]) - jc * this.strainVel[i]) * h;
      this.strain[i] += this.strainVel[i] * h;
    }

    // ---- walls: a soft bounce that squashes the cube and scrubs off some spin ----
    // How far the cube reaches along each room axis depends on how it is turned AND deformed.
    this.updateLinear();
    // Approximate the inertia of each material with that of a uniform cube.
    const invI = 6 * invMass / (this.size * this.size);
    for (let i = 0; i < 3; i++) {
      const a = AXES[i];
      this.pressed[i * 2] = this.pressed[i * 2 + 1] = false;
      this.approach[i * 2] = vel[a];
      this.approach[i * 2 + 1] = -vel[a];
      const side = pos[a] < 0 ? -1 : 1;
      const ci = i * 2 + (side < 0 ? 1 : 0);
      const limit = Math.max(0, input.room[a] - this.extents[ci] * (1 - f.sink) - WALL_GAP);
      if (Math.abs(pos[a]) <= limit) continue;
      pos[a] = side * limit;
      this.pressed[ci] = true;
      const ct = this.contactList[ci];
      this.wallSupport(ct, input.room, ct.point, ct.localPoint);
      const r = this.localToWorld(ct.localPoint, this.offset).sub(pos);
      const v = this.pointVelocity.crossVectors(spin, r).add(vel);
      const into = this.approach[ci] = v[a] * side;
      if (into <= 0) continue;
      const torque = tv.crossVectors(r, ct.normal);
      const impulse = (1 + f.restitution) * into / (invMass + invI * torque.lengthSq());
      if (into > 0.12 && !ct.front) {
        const hit = this.nextHit();
        hit.normal.copy(ct.normal);
        hit.point.copy(ct.point);
        hit.localPoint.copy(ct.localPoint);
        hit.speed = into;
        hit.velocity.copy(v);
        hit.surface = ct.surface;
        hit.tangent.copy(v);
        hit.tangent[a] = 0;
        hit.impulse = impulse;
      }
      vel.addScaledVector(ct.normal, impulse * invMass);
      spin.addScaledVector(torque, impulse * invI);
      this.strainVel[i] -= into * f.squash;
      // Damp sliding with a bounded tangential impulse at the same point.
      v.crossVectors(spin, r).add(vel);
      v[a] = 0;
      const slide = v.length();
      if (slide > 1e-6) {
        v.multiplyScalar(-1 / slide);
        torque.crossVectors(r, v);
        const friction = Math.min(impulse * f.wallFriction, slide / (invMass + invI * torque.lengthSq()));
        vel.addScaledVector(v, friction * invMass);
        spin.addScaledVector(torque, friction * invI);
      }
    }

    // ---- contacts: touching / pressed / glued, per surface ----
    let most: Contact | null = null;
    for (let i = 0; i < 6; i++) {
      const ct = this.contactList[i];
      const a = AXES[ct.axis];
      const gap = input.room[a] - (pos[a] * ct.side + this.extents[i]);
      ct.gap = gap;
      ct.depth = Math.max(0, -gap);
      const touching = this.pressed[i] || gap < (ct.touching ? TOUCH_OFF : TOUCH_ON);
      const approach = Math.max(0, this.approach[i]);
      if (touching) {
        if (!ct.touching) {
          ct.touching = true;
          ct.began = true;
          ct.duration = 0;
          ct.speed = approach;
        } else {
          ct.duration += h;
          if (ct.duration < 0.08 && approach > ct.speed) ct.speed = approach;
        }
        this.wallSupport(ct, input.room, ct.point, ct.localPoint);
      } else if (ct.touching) {
        ct.touching = false;
        ct.ended = true;
        ct.duration = 0;
      }

      if (f.adhesion > 0 && !ct.front) {
        this.reattachDelay[i] = Math.max(0, this.reattachDelay[i] - h);
        if (this.pressed[i] && !ct.attached && this.reattachDelay[i] === 0) {
          // Bind once. Keep both ends of the glue patch as the body slides or turns.
          ct.attached = true;
          ct.anchor.copy(ct.point);
          ct.attachLocal.copy(ct.localPoint);
          ct.attachPoint.copy(ct.point);
          ct.stretch = ct.stretchRatio = ct.stretchTime = 0;
        } else if (ct.attached) {
          this.localToWorld(ct.attachLocal, ct.attachPoint);
          const pressed = this.pressed[i];
          if (pressed) {
            // A compressed neck lies on the wall. Let its anchor creep slowly under shear.
            ct.attachPoint[a] = ct.anchor[a];
            tv.subVectors(ct.attachPoint, ct.anchor).clampLength(0, 0.16 * this.size * h);
            ct.anchor.add(tv);
          }
          ct.stretch = ct.attachPoint.distanceTo(ct.anchor);
          ct.stretchTime = pressed ? 0 : ct.stretchTime + h;
          const most1 = Math.max(1e-3, f.adhesionStretch * this.size);
          ct.stretchRatio = Math.min(1, ct.stretch / most1);
          if (ct.stretch > most1 || (pressed && ct.stretch > 0.5 * this.size) || ct.stretchTime > f.adhesionDwell) {
            ct.attached = false;
            ct.released = true;
            this.reattachDelay[i] = 0.05; // keep the break visible across multiple substeps
          } else if (!most || ct.stretch > most.stretch) most = ct;
        }
      } else if (ct.attached) {
        ct.attached = false;
        ct.released = true;
      }
    }
    this.attachment = most;
  }

  private compose(room: Vector3): void {
    if (!this.steps) this.updateLinear();
    const L = this.lin;
    const { pos } = this;
    this.matrix.set(L[0], L[1], L[2], pos.x, L[3], L[4], L[5], pos.y, L[6], L[7], L[8], pos.z, 0, 0, 0, 1);
    for (let i = 0; i < 3; i++) {
      const axis = AXES[i];
      const extent = this.extents[2 * i + (pos[axis] < 0 ? 1 : 0)];
      this.penetration[axis] = Math.max(0, Math.abs(pos[axis]) + extent - room[axis]) * Math.sign(pos[axis]);
    }
  }
}
