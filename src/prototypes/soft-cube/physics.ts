/**
 * The cube's body: a damped spring to the middle of the room, a torsional spring
 * to a resting pose, soft wall bounces and a jelly strain that squashes and stretches.
 *
 * Everything is in room units (the room's short side is 2 units wide).
 */
import { Matrix4, Quaternion, Vector3 } from 'three';

// ---- tuning ----
const POS_FREQ = 2.3; // rad/s: how eagerly it returns to the middle
const POS_DAMP = 0.3; // damping ratio (< 1 overshoots, which reads as floating)
const ROT_FREQ = 2.0;
const ROT_DAMP = 0.32;
const GRAB_FREQ = 7.5; // pull toward a pressed pointer
const GRAB_DAMP = 0.75;
const RESTITUTION = 0.5;
const MAX_SPEED = 9;
const MAX_SPIN = 14;
const JELLY_FREQ = 15; // rad/s wobble of the soft body
const JELLY_DAMP = 0.22;
const STRETCH = 0.05; // strain per unit of speed, along the direction of travel
const SQUASH = 0.9; // strain velocity per unit of impact speed
const MAX_STRAIN = 0.4;
const WALL_GAP = 0.015; // the cube never quite touches a wall
const STEP = 1 / 120;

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
  /** The pose it rests in. */
  restPose: Quaternion;
}

export class SoftBody {
  readonly pos = new Vector3();
  readonly vel = new Vector3();
  readonly quat = new Quaternion();
  readonly spin = new Vector3(); // angular velocity, world frame, rad/s
  /** World matrix without the cube's size: translate · deform · rotate. */
  readonly matrix = new Matrix4();
  /** Speed of the last wall hit this step (0 if none), for callers that want to react. */
  impact = 0;

  private strain: Sym = [0, 0, 0, 0, 0, 0];
  private strainVel: Sym = [0, 0, 0, 0, 0, 0];
  private acc = 0;
  private readonly syms = cubeSymmetries();
  private readonly target = new Quaternion();
  private readonly tq = new Quaternion();
  private readonly tv = new Vector3();
  private readonly rotM = new Matrix4();
  private readonly defM = new Matrix4();
  private readonly reach = new Vector3();

  /** @param inner half size of the cube's flat core  @param radius its corner radius */
  constructor(private readonly inner: number, private readonly radius: number) {}

  update(dt: number, input: StepInput): void {
    this.impact = 0;
    this.acc += Math.min(dt, 0.1);
    this.pickTarget(input.restPose);
    while (this.acc >= STEP) {
      this.acc -= STEP;
      this.step(STEP, input);
    }
    this.compose();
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

  private step(h: number, input: StepInput): void {
    const { pos, vel, spin, quat, tv } = this;

    // ---- position: spring home, plus whatever is pushing ----
    const k = POS_FREQ * POS_FREQ;
    const c = 2 * POS_DAMP * POS_FREQ;
    let ax = k * (input.home.x - pos.x) - c * vel.x + input.push.x;
    let ay = k * (input.home.y - pos.y) - c * vel.y + input.push.y;
    let az = k * (input.home.z - pos.z) - c * vel.z + input.push.z;
    if (input.grab) {
      const gk = GRAB_FREQ * GRAB_FREQ;
      const gc = 2 * GRAB_DAMP * GRAB_FREQ;
      ax += gk * (input.grab.x - pos.x) - gc * vel.x;
      ay += gk * (input.grab.y - pos.y) - gc * vel.y;
      az += gk * (input.grab.z - pos.z) - gc * vel.z;
    }
    vel.x += ax * h;
    vel.y += ay * h;
    vel.z += az * h;
    const sp = vel.length();
    if (sp > MAX_SPEED) vel.multiplyScalar(MAX_SPEED / sp);
    pos.addScaledVector(vel, h);

    // ---- walls: a soft bounce that squashes the cube and scrubs off some spin ----
    // How far the cube reaches along each room axis depends on how it is turned:
    // a rounded box's support is its core's extent plus the corner radius.
    const e = this.rotM.makeRotationFromQuaternion(quat).elements;
    const reach = this.reach.set(
      (Math.abs(e[0]) + Math.abs(e[4]) + Math.abs(e[8])) * this.inner + this.radius,
      (Math.abs(e[1]) + Math.abs(e[5]) + Math.abs(e[9])) * this.inner + this.radius,
      (Math.abs(e[2]) + Math.abs(e[6]) + Math.abs(e[10])) * this.inner + this.radius,
    );
    const axes = ['x', 'y', 'z'] as const;
    for (let i = 0; i < 3; i++) {
      const a = axes[i];
      const limit = Math.max(0, input.room[a] - reach[a] - WALL_GAP);
      const p = pos[a];
      if (Math.abs(p) <= limit) continue;
      const side = Math.sign(p);
      pos[a] = side * limit;
      const into = vel[a] * side;
      if (into <= 0) continue;
      vel[a] = -vel[a] * RESTITUTION;
      this.strainVel[i] -= into * SQUASH;
      this.impact = Math.max(this.impact, into);
      // Friction against the wall turns sliding into a little roll.
      tv.set(0, 0, 0);
      tv[a] = side;
      tv.cross(vel).multiplyScalar(-0.7 * Math.min(1, into));
      spin.add(tv);
    }

    // ---- rotation: torsional spring to the nearest resting pose ----
    const q = this.tq.copy(quat).invert().premultiply(this.target); // target · quat⁻¹
    if (q.w < 0) q.set(-q.x, -q.y, -q.z, -q.w);
    const s = Math.sqrt(Math.max(0, 1 - q.w * q.w));
    const ang = s < 1e-5 ? 2 : (2 * Math.acos(Math.min(1, q.w))) / s;
    const rk = ROT_FREQ * ROT_FREQ;
    const rc = 2 * ROT_DAMP * ROT_FREQ;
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
    const amt = speed > 1e-4 ? (STRETCH * Math.min(speed, 5)) / (speed * speed) : 0;
    const goal: Sym = [
      vel.x * vel.x * amt, vel.y * vel.y * amt, vel.z * vel.z * amt,
      vel.x * vel.y * amt, vel.x * vel.z * amt, vel.y * vel.z * amt,
    ];
    const jk = JELLY_FREQ * JELLY_FREQ;
    const jc = 2 * JELLY_DAMP * JELLY_FREQ;
    for (let i = 0; i < 6; i++) {
      this.strainVel[i] += (jk * (goal[i] - this.strain[i]) - jc * this.strainVel[i]) * h;
      this.strain[i] += this.strainVel[i] * h;
    }
  }

  private compose(): void {
    // Volume-preserving deformation: exp of the trace-free strain, to second order.
    let [xx, yy, zz, xy, xz, yz] = this.strain;
    const tr = (xx + yy + zz) / 3;
    xx -= tr;
    yy -= tr;
    zz -= tr;
    const norm = Math.sqrt(xx * xx + yy * yy + zz * zz + 2 * (xy * xy + xz * xz + yz * yz));
    if (norm > MAX_STRAIN) {
      const f = MAX_STRAIN / norm;
      xx *= f; yy *= f; zz *= f; xy *= f; xz *= f; yz *= f;
    }
    const d00 = 1 + xx + 0.5 * (xx * xx + xy * xy + xz * xz);
    const d11 = 1 + yy + 0.5 * (xy * xy + yy * yy + yz * yz);
    const d22 = 1 + zz + 0.5 * (xz * xz + yz * yz + zz * zz);
    const d01 = xy + 0.5 * (xx * xy + xy * yy + xz * yz);
    const d02 = xz + 0.5 * (xx * xz + xy * yz + xz * zz);
    const d12 = yz + 0.5 * (xy * xz + yy * yz + yz * zz);
    this.defM.set(d00, d01, d02, this.pos.x, d01, d11, d12, this.pos.y, d02, d12, d22, this.pos.z, 0, 0, 0, 1);
    this.rotM.makeRotationFromQuaternion(this.quat);
    this.matrix.multiplyMatrices(this.defM, this.rotM);
  }
}
