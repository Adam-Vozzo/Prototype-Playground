// The flesh of the Soft Cube meat: a 6 x 5 lattice of particles hung from a rigid bone.
//
// Row 0 lies along the rib and is carried by the body. Everything below it is dead weight:
// it keeps its shape only loosely, so it droops, lags a swing, folds on the floor and slaps flat
// against a wall. Wet flesh sticks where it lands: a stuck node is pinned to the wall, creeps
// down it, tugs the bone back while it holds and peels off when stretched or when its time is up.
// A second, scalar field (bulge) carries a jiggle through the thickness of the slab.
import { Quaternion, Vector3 } from 'three';

/** Lattice size. Shared with scripts/blender/meat.py, which names the bones n{i}_{j}. */
export const NX = 6;
export const NY = 5;
// The model's proportions (scripts/blender/meat.py), converted to Y up, room units at scale 1.
const BONE_Y = 0.1;
const ROW_DROP = 0.44;
const CX = -0.16;
const HW = [0.25, 0.27, 0.27, 0.24, 0.18];
/** The rib, as a capsule in model space; the handle is the part beyond HANDLE_FROM. */
export const BONE_A = new Vector3(-0.45, 0.105, 0);
export const BONE_B = new Vector3(0.64, 0.105, 0);
export const BONE_R = 0.036;
export const HANDLE_FROM = 0.2;
/** Half the slab's thickness, and the radius each node collides with. */
export const NODE_R = 0.08;

const AXES = ['x', 'y', 'z'] as const;
const ITERATIONS = 4;
const GRAVITY = 5.5;
// How hard each row is held to the shape the bone would give it (per iteration).
const HOLD = [1, 0.014, 0.002, 0.0006, 0.0003];

export interface MeatEvent {
  kind: 'slap' | 'peel';
  node: number;
  /** On the wall. */
  point: Vector3;
  /** Of the wall, into the room. */
  normal: Vector3;
  /** Into the wall for a slap (units / s); 0..1 for a peel. */
  speed: number;
  /** How the flesh was moving along the wall when it landed. */
  slide: Vector3;
}

/** Rest position of node (i, j) in model space (Y up, the slab in the XY plane). */
export function meatRest(i: number, j: number, out: Vector3): Vector3 {
  // A slab is never quite flat: the faint curl decides which way it buckles when stood on end.
  return out.set(CX + ((2 * i) / (NX - 1) - 1) * HW[j], BONE_Y - (ROW_DROP * j) / (NY - 1), 0.0015 * j * j);
}

/**
 * The part of the cut that is as good as rigid, for the body to collide with: the rib from end
 * to end and the firm flesh hung closest to it. Model space; `direction` need not be unit.
 * The floppy rest of the slab collides on its own, in the simulation.
 */
export function meatSupport(scale: number) {
  const pts: number[] = [];
  const add = (v: Vector3, r: number) => pts.push(v.x * scale, v.y * scale, v.z * scale, r * scale);
  const t = new Vector3();
  add(BONE_A, BONE_R + 0.004);
  add(BONE_B, BONE_R + 0.004);
  for (let j = 0; j < 2; j++) for (let i = 0; i < NX; i++) add(meatRest(i, j, t), NODE_R);
  return (direction: Vector3, local: Vector3) => {
    const n = 1 / (direction.length() || 1);
    let best = -Infinity, at = 0;
    for (let k = 0; k < pts.length; k += 4) {
      const d = (pts[k] * direction.x + pts[k + 1] * direction.y + pts[k + 2] * direction.z) * n + pts[k + 3];
      if (d > best) { best = d; at = k; }
    }
    local.copy(direction).multiplyScalar(pts[at + 3] * n);
    local.x += pts[at]; local.y += pts[at + 1]; local.z += pts[at + 2];
  };
}

export function meatSim(scale: number, random: () => number = Math.random) {
  const N = NX * NY;
  const p = new Float32Array(N * 3), q = new Float32Array(N * 3);
  const goal = new Float32Array(N * 3), pin = new Float32Array(N * 3), rest = new Float32Array(N * 3);
  /** 0 = free, otherwise 1 + axis * 2 + (negative side ? 1 : 0). */
  const stuck = new Uint8Array(N);
  const stuckAge = new Float32Array(N), stuckLife = new Float32Array(N);
  const cool = new Float32Array(N), slapCool = new Float32Array(N), touch = new Float32Array(N);
  const touched = new Uint8Array(N);
  const hang = new Float32Array(N); // how far a node is from the bone above it, at rest
  const bulge = new Float32Array(N), bulgeVel = new Float32Array(N);
  const radius = NODE_R * scale;
  const pull = new Vector3(), twist = new Vector3();
  const events: MeatEvent[] = Array.from({ length: 32 }, () => ({
    kind: 'slap' as const, node: 0, point: new Vector3(), normal: new Vector3(), speed: 0, slide: new Vector3(),
  }));
  const state = { eventCount: 0, stuck: 0 };
  const v = new Vector3(), u = new Vector3(), ha = new Vector3(), hb = new Vector3(), w = new Vector3();

  for (let j = 0; j < NY; j++) {
    for (let i = 0; i < NX; i++) {
      const n = j * NX + i;
      meatRest(i, j, v).multiplyScalar(scale);
      rest[n * 3] = v.x; rest[n * 3 + 1] = v.y; rest[n * 3 + 2] = v.z;
      hang[n] = Math.hypot(v.x - rest[i * 3], v.y - rest[i * 3 + 1], v.z);
    }
  }
  // Links: along rows and columns, across each cell, and over two cells to resist folding.
  const la: number[] = [], lb: number[] = [], ll: number[] = [], ls: number[] = [];
  const link = (a: number, b: number, stiff: number) => {
    if (a < NX && b < NX) return;
    la.push(a); lb.push(b); ls.push(stiff);
    ll.push(Math.hypot(rest[a * 3] - rest[b * 3], rest[a * 3 + 1] - rest[b * 3 + 1], rest[a * 3 + 2] - rest[b * 3 + 2]));
  };
  for (let j = 0; j < NY; j++) {
    for (let i = 0; i < NX; i++) {
      const n = j * NX + i;
      if (i + 1 < NX) link(n, n + 1, 1);
      if (j + 1 < NY) link(n, n + NX, 1);
      if (i + 1 < NX && j + 1 < NY) link(n, n + NX + 1, 0.12);
      if (i > 0 && j + 1 < NY) link(n, n + NX - 1, 0.12);
      if (i + 2 < NX) link(n, n + 2, 0.015);
      if (j + 2 < NY) link(n, n + 2 * NX, 0.015);
    }
  }
  const L = la.length;
  // Flesh has thickness: nodes that are not neighbours cannot pass through each other.
  const pa: number[] = [], pb: number[] = [];
  for (let a = 0; a < N; a++) {
    for (let b = Math.max(a + 1, NX); b < N; b++) {
      if (Math.max(Math.abs((a % NX) - (b % NX)), Math.abs(((a / NX) | 0) - ((b / NX) | 0))) >= 2) { pa.push(a); pb.push(b); }
    }
  }
  const P = pa.length;
  const apart = radius * 1.55;

  const emit = (kind: MeatEvent['kind'], n: number, axis: number, side: number, speed: number, half: Vector3) => {
    if (state.eventCount >= events.length) return null;
    const e = events[state.eventCount++];
    const i = n * 3;
    e.kind = kind; e.node = n; e.speed = speed;
    e.normal.set(0, 0, 0).setComponent(axis, -side);
    e.point.set(p[i], p[i + 1], p[i + 2]).setComponent(axis, side * half[AXES[axis]]);
    e.slide.set(0, 0, 0);
    return e;
  };

  function place(pos: Vector3, quat: Quaternion) {
    for (let n = 0; n < N; n++) {
      v.set(rest[n * 3], rest[n * 3 + 1], rest[n * 3 + 2]).applyQuaternion(quat).add(pos);
      goal[n * 3] = v.x; goal[n * 3 + 1] = v.y; goal[n * 3 + 2] = v.z;
    }
  }

  function reset(pos: Vector3, quat: Quaternion) {
    place(pos, quat);
    p.set(goal); q.set(goal);
    stuck.fill(0); cool.fill(0); slapCool.fill(0); touch.fill(0); bulge.fill(0); bulgeVel.fill(0);
    state.eventCount = state.stuck = 0;
    pull.set(0, 0, 0); twist.set(0, 0, 0);
  }

  /** Let go of every wall (the room changed shape). */
  function releaseAll() {
    for (let n = 0; n < N; n++) if (stuck[n]) { stuck[n] = 0; q[n * 3] = p[n * 3]; q[n * 3 + 1] = p[n * 3 + 1]; q[n * 3 + 2] = p[n * 3 + 2]; }
    state.stuck = 0;
  }

  /** Send a jolt through the flesh from a point in the world. */
  function kick(at: Vector3, amount: number) {
    for (let n = NX; n < N; n++) {
      const d2 = (p[n * 3] - at.x) ** 2 + (p[n * 3 + 1] - at.y) ** 2 + (p[n * 3 + 2] - at.z) ** 2;
      bulgeVel[n] -= amount * Math.exp(-d2 / (0.1 * scale * scale));
    }
  }

  function step(dt: number, pos: Vector3, quat: Quaternion, half: Vector3) {
    const dt2 = dt * dt;
    place(pos, quat);
    ha.copy(BONE_A).setX(HANDLE_FROM).multiplyScalar(scale).applyQuaternion(quat).add(pos);
    hb.copy(BONE_B).multiplyScalar(scale).applyQuaternion(quat).add(pos);
    const floor = -half.y + radius;
    for (let n = NX; n < N; n++) {
      const i = n * 3;
      cool[n] -= dt; slapCool[n] -= dt;
      touch[n] = touched[n] ? touch[n] + dt : 0;
      touched[n] = 0;
      if (stuck[n]) {
        // Its hold wears out while the bone is trying to take it away; pressed, it barely does.
        const ax = (stuck[n] - 1) >> 1, side = (stuck[n] - 1) & 1 ? -1 : 1;
        stuckAge[n] += (pin[i + ax] - goal[i + ax]) * side > 0.03 * scale ? dt : dt * 0.2;
        // On a wall it creeps down under its own weight.
        if (ax !== 1) pin[i + 1] = Math.max(floor, pin[i + 1] - 0.05 * dt);
        continue;
      }
      const nx = p[i] + (p[i] - q[i]) * 0.982;
      const ny = p[i + 1] + (p[i + 1] - q[i + 1]) * 0.982 - GRAVITY * dt2;
      const nz = p[i + 2] + (p[i + 2] - q[i + 2]) * 0.982;
      q[i] = p[i]; q[i + 1] = p[i + 1]; q[i + 2] = p[i + 2];
      p[i] = nx; p[i + 1] = ny; p[i + 2] = nz;
    }
    for (let it = 0; it < ITERATIONS; it++) {
      for (let k = 0; k < NX * 3; k++) p[k] = goal[k];
      for (let c = 0; c < L; c++) {
        const a = la[c], b = lb[c], i = a * 3, k = b * 3;
        const wa = a < NX || stuck[a] ? 0 : 1, wb = stuck[b] ? 0 : 1;
        if (wa + wb === 0) continue;
        const dx = p[k] - p[i], dy = p[k + 1] - p[i + 1], dz = p[k + 2] - p[i + 2];
        const d = Math.hypot(dx, dy, dz);
        if (d < 1e-7) continue;
        const f = (ls[c] * (d - ll[c])) / (d * (wa + wb));
        p[i] += dx * f * wa; p[i + 1] += dy * f * wa; p[i + 2] += dz * f * wa;
        p[k] -= dx * f * wb; p[k + 1] -= dy * f * wb; p[k + 2] -= dz * f * wb;
      }
      for (let n = NX; n < N; n++) {
        if (stuck[n]) continue;
        const i = n * 3, hold = HOLD[(n / NX) | 0];
        p[i] += (goal[i] - p[i]) * hold; p[i + 1] += (goal[i + 1] - p[i + 1]) * hold; p[i + 2] += (goal[i + 2] - p[i + 2]) * hold;
      }
      for (let c = 0; c < P; c++) {
        const a = pa[c], b = pb[c], i = a * 3, k = b * 3;
        const dx = p[k] - p[i], dy = p[k + 1] - p[i + 1], dz = p[k + 2] - p[i + 2];
        const d2 = dx * dx + dy * dy + dz * dz;
        if (d2 >= apart * apart || d2 < 1e-12) continue;
        const wa = a < NX || stuck[a] ? 0 : 1, wb = stuck[b] ? 0 : 1;
        if (wa + wb === 0) continue;
        const d = Math.sqrt(d2), f = (apart - d) / (d * (wa + wb));
        p[i] -= dx * f * wa; p[i + 1] -= dy * f * wa; p[i + 2] -= dz * f * wa;
        p[k] += dx * f * wb; p[k + 1] += dy * f * wb; p[k + 2] += dz * f * wb;
      }
      // The handle: flesh that flops over it lies on it.
      u.subVectors(hb, ha);
      const hl2 = u.lengthSq();
      for (let n = NX * 2; n < N; n++) {
        if (stuck[n]) continue;
        const i = n * 3;
        const t = Math.max(0, Math.min(1, ((p[i] - ha.x) * u.x + (p[i + 1] - ha.y) * u.y + (p[i + 2] - ha.z) * u.z) / hl2));
        const dx = p[i] - (ha.x + u.x * t), dy = p[i + 1] - (ha.y + u.y * t), dz = p[i + 2] - (ha.z + u.z * t);
        const d = Math.hypot(dx, dy, dz), min = radius * 0.8 + BONE_R * scale;
        if (d < min && d > 1e-6) { const f = (min - d) / d; p[i] += dx * f; p[i + 1] += dy * f; p[i + 2] += dz * f; }
      }
      // The room, and sticking to it.
      for (let n = NX; n < N; n++) {
        const i = n * 3;
        if (stuck[n]) { p[i] = pin[i]; p[i + 1] = pin[i + 1]; p[i + 2] = pin[i + 2]; continue; }
        for (let ax = 0; ax < 3; ax++) {
          const lim = half[AXES[ax]] - radius;
          const x = p[i + ax];
          if (x <= lim && x >= -lim) continue;
          const side = x > 0 ? 1 : -1;
          p[i + ax] = side * lim;
          touched[n] = 1;
          if (it !== 0) continue;
          const out = (x - q[i + ax]) * side;
          const speed = Math.max(0, out) / dt;
          const front = ax === 2 && side > 0;
          const o1 = (ax + 1) % 3, o2 = (ax + 2) % 3;
          const s1 = (p[i + o1] - q[i + o1]) / dt, s2 = (p[i + o2] - q[i + o2]) / dt;
          if (out > 0) q[i + ax] = side * lim; // no bounce: dead weight
          // Wet flesh drags on whatever it touches.
          q[i + o1] += (p[i + o1] - q[i + o1]) * 0.4;
          q[i + o2] += (p[i + o2] - q[i + o2]) * 0.4;
          if (speed > 1.1 && slapCool[n] <= 0) {
            slapCool[n] = 0.22;
            bulgeVel[n] -= Math.min(speed, 6) * 0.9;
            if (!front) {
              const e = emit('slap', n, ax, side, speed, half);
              if (e) { e.slide.setComponent(o1, s1); e.slide.setComponent(o2, s2); }
            }
          }
          if (!front && cool[n] <= 0 && (speed > 0.8 || touch[n] > 0.3)) {
            stuck[n] = 1 + ax * 2 + (side < 0 ? 1 : 0);
            state.stuck++;
            stuckAge[n] = 0;
            stuckLife[n] = ax === 1 ? (side < 0 ? 0.12 + random() * 0.3 : 0.2 + random() * 0.5) : 0.4 + random() * 1.9;
            pin[i] = p[i]; pin[i + 1] = p[i + 1]; pin[i + 2] = p[i + 2];
            q[i] = p[i]; q[i + 1] = p[i + 1]; q[i + 2] = p[i + 2];
            break;
          }
        }
      }
    }
    // Flesh that has hold of a wall hauls the bone back toward it, until it peels.
    for (let n = NX; n < N; n++) {
      if (!stuck[n]) continue;
      const i = n * 3, r = (n % NX) * 3, j = (n / NX) | 0;
      const dx = pin[i] - p[r], dy = pin[i + 1] - p[r + 1], dz = pin[i + 2] - p[r + 2];
      const d = Math.hypot(dx, dy, dz) || 1;
      const over = d - hang[n] * 1.05;
      const give = (0.03 + 0.035 * j) * scale;
      if (over > 0) {
        v.set(dx, dy, dz).multiplyScalar((Math.min(over, 0.2 * scale) * 60 * dt) / d);
        pull.add(v);
        twist.add(w.set(p[r] - pos.x, p[r + 1] - pos.y, p[r + 2] - pos.z).cross(v).multiplyScalar(2));
      }
      if (over > give || stuckAge[n] > stuckLife[n]) {
        const code = stuck[n] - 1;
        stuck[n] = 0;
        state.stuck--;
        cool[n] = 0.35 + random() * 0.5;
        bulgeVel[n] += 1.6;
        q[i] = p[i]; q[i + 1] = p[i + 1]; q[i + 2] = p[i + 2];
        // Flesh still lying where it stuck has not peeled: it lets go without a sound.
        const ax = code >> 1, side = code & 1 ? -1 : 1;
        if (over > 0 || (pin[i + ax] - goal[i + ax]) * side > 0.03 * scale) {
          emit('peel', n, ax, side, over > give ? 1 : 0.3 + 0.4 * Math.min(1, Math.max(0, over) / give), half);
        }
      }
    }
    // The hanging weight lags the bone and drags on it (and is held up by whatever it lies on).
    let cx = 0, cy = 0, cz = 0, gx = 0, gy = 0, gz = 0;
    for (let n = NX * 2; n < N; n++) {
      const i = n * 3;
      cx += p[i]; cy += p[i + 1]; cz += p[i + 2];
      gx += goal[i]; gy += goal[i + 1]; gz += goal[i + 2];
    }
    const inv = 1 / (N - NX * 2);
    v.set((cx - gx) * inv, (cy - gy) * inv, (cz - gz) * inv).clampLength(0, 0.4 * scale).multiplyScalar(5 * dt);
    pull.add(v);
    twist.add(w.set(gx * inv - pos.x, gy * inv - pos.y, gz * inv - pos.z).cross(v).multiplyScalar(2.2));

    // The jiggle: a damped wave in the slab's thickness, passed from node to neighbour.
    for (let n = NX; n < N; n++) {
      const i = n % NX, j = (n / NX) | 0;
      let sum = bulge[n - NX], cnt = 1;
      if (j + 1 < NY) { sum += bulge[n + NX]; cnt++; }
      if (i > 0) { sum += bulge[n - 1]; cnt++; }
      if (i + 1 < NX) { sum += bulge[n + 1]; cnt++; }
      bulgeVel[n] += (-260 * bulge[n] - 6 * bulgeVel[n] + 240 * (sum / cnt - bulge[n])) * dt;
    }
    for (let n = NX; n < N; n++) {
      bulge[n] = Math.max(-0.45, Math.min(0.5, bulge[n] + bulgeVel[n] * dt));
    }
  }

  /** Hand the flesh's drag on the bone to the body (velocity and spin), and clear it. */
  function applyPull(vel: Vector3, spin: Vector3) {
    vel.add(pull.clampLength(0, 0.14));
    spin.add(twist.clampLength(0, 0.16));
    pull.set(0, 0, 0); twist.set(0, 0, 0);
  }

  return { p, q, goal, rest, stuck, bulge, radius, pull, twist, events, state, reset, step, kick, releaseAll, applyPull };
}

export type MeatSim = ReturnType<typeof meatSim>;
