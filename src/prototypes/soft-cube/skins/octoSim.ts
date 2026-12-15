// Eight arms for the octopus: chains of particles rooted on the body, with muscle.
//
// Each arm is pulled toward a living pose (drooping from the web, curling at the tip, a slow wave
// running down it), softly enough that a throw leaves the arms trailing. An arm that touches a
// wall takes hold with its suckers: the node is pinned there, the arm stretches, and the pull
// goes back into the body until the arm is over-stretched or lets go, one sucker-pop at a time.
import { Quaternion, Vector3 } from 'three';

export const ARMS = 8;
/** Joints per arm. Shared with scripts/blender/octopus.py, which names the bones. */
export const JOINTS = 10;

// The model's proportions (scripts/blender/octopus.py), in arm lengths, converted to Y up.
const ARM_START = 0.13;
const ARM_DROP = -0.07;
const armRadius = (s: number) => 0.088 + (0.007 - 0.088) * Math.pow(s, 0.82);
const AXES = ['x', 'y', 'z'] as const;
const ITERATIONS = 3;

export interface ArmEvent {
  kind: 'grip' | 'release' | 'slap';
  arm: number;
  point: Vector3;
  normal: Vector3;
  speed: number;
}

/** Rest position of joint `j` of arm `a` in model space (one unit = one arm length, Y up). */
export function armRest(a: number, j: number, out: Vector3): Vector3 {
  const t = ((a + 0.5) / ARMS) * Math.PI * 2;
  const r = ARM_START + j / (JOINTS - 1);
  return out.set(Math.cos(t) * r, ARM_DROP, -Math.sin(t) * r);
}

export function octoSim(scale: number, random: () => number = Math.random) {
  const N = ARMS * JOINTS;
  const p = new Float32Array(N * 3), q = new Float32Array(N * 3);
  const grip = new Uint8Array(N);
  const pin = new Float32Array(N * 3);
  const gripAge = new Float32Array(N), gripLife = new Float32Array(N);
  const cool = new Float32Array(ARMS), slapCool = new Float32Array(ARMS), phase = new Float32Array(ARMS);
  const holds = new Uint8Array(ARMS);
  /** Which way each joint's suckers face, world space. */
  const under = new Float32Array(N * 3);
  const turn = new Quaternion(), was = new Vector3();
  const dir: Vector3[] = [], base: Vector3[] = [];
  const radius = new Float32Array(JOINTS);
  const seg = scale / (JOINTS - 1);
  const pull = new Vector3();
  const events: ArmEvent[] = Array.from({ length: 24 }, () => ({
    kind: 'slap' as const, arm: 0, point: new Vector3(), normal: new Vector3(), speed: 0,
  }));
  const state = { eventCount: 0, alarm: 0, gripping: 0 };
  const t = new Vector3(), u = new Vector3(), s = new Vector3(), a0 = new Vector3(), v = new Vector3();
  const DOWN = new Vector3(0, -1, 0);

  for (let a = 0; a < ARMS; a++) {
    base.push(armRest(a, 0, new Vector3()).multiplyScalar(scale));
    dir.push(armRest(a, JOINTS - 1, new Vector3()).sub(armRest(a, 0, v)).normalize());
    phase[a] = random() * 40;
  }
  for (let j = 0; j < JOINTS; j++) radius[j] = scale * armRadius(j / (JOINTS - 1)) * 0.85;

  const emit = (kind: ArmEvent['kind'], arm: number, i: number, axis: number, side: number, speed: number, half: Vector3) => {
    if (state.eventCount >= events.length) return;
    const e = events[state.eventCount++];
    e.kind = kind; e.arm = arm; e.speed = speed;
    e.normal.set(0, 0, 0).setComponent(axis, -side);
    e.point.set(p[i], p[i + 1], p[i + 2]).setComponent(axis, side * half[AXES[axis]]);
  };

  /** How much joint j of arm a wants to curl (toward its suckers) and sway, radians. */
  function bend(a: number, j: number, time: number, calm: boolean, out: { curl: number; yaw: number }) {
    const f = j / (JOINTS - 1), ph = phase[a];
    const wave = calm ? 0.06 : 0.22;
    let curl = (j === 0 ? 0.55 : 0.1) + wave * Math.sin(time * 1.1 + ph - j * 0.6)
      + 0.85 * Math.pow(f, 2.2) * (0.6 + 0.4 * Math.sin(time * 0.7 + ph * 2));
    curl *= 1 - 0.45 * state.alarm; // startled, it throws its arms wide
    out.curl = curl;
    out.yaw = (calm ? 0.05 : 0.22) * Math.sin(time * 0.9 + ph * 3 + j * 0.5);
  }
  const b = { curl: 0, yaw: 0 };

  function reset(pos: Vector3, quat: Quaternion) {
    for (let a = 0; a < ARMS; a++) {
      t.copy(dir[a]).applyQuaternion(quat);
      a0.copy(base[a]).applyQuaternion(quat).add(pos);
      for (let j = 0; j < JOINTS; j++) {
        const i = (a * JOINTS + j) * 3;
        p[i] = q[i] = a0.x + t.x * seg * j;
        p[i + 1] = q[i + 1] = a0.y + t.y * seg * j;
        p[i + 2] = q[i + 2] = a0.z + t.z * seg * j;
      }
      cool[a] = slapCool[a] = 0;
      holds[a] = 0;
    }
    grip.fill(0);
    state.eventCount = state.alarm = state.gripping = 0;
    pull.set(0, 0, 0);
  }

  /** Let go of everything (the room changed shape, or the animal has had enough). */
  function releaseAll() {
    grip.fill(0);
    holds.fill(0);
    state.gripping = 0;
  }

  function step(dt: number, pos: Vector3, quat: Quaternion, time: number, half: Vector3, calm: boolean) {
    const dt2 = dt * dt;
    state.alarm *= Math.exp(-dt * 1.6);
    for (let a = 0; a < ARMS; a++) {
      cool[a] -= dt;
      slapCool[a] -= dt;
      for (let j = 1; j < JOINTS; j++) {
        const n = a * JOINTS + j, i = n * 3;
        if (grip[n]) { gripAge[n] += dt; continue; }
        // Boneless: an arm keeps its swing and hangs under its own weight.
        const nx = p[i] + (p[i] - q[i]) * 0.991;
        const ny = p[i + 1] + (p[i + 1] - q[i + 1]) * 0.991 - 2.7 * dt2;
        const nz = p[i + 2] + (p[i + 2] - q[i + 2]) * 0.991;
        q[i] = p[i]; q[i + 1] = p[i + 1]; q[i + 2] = p[i + 2];
        p[i] = nx; p[i + 1] = ny; p[i + 2] = nz;
      }
    }
    // Carry the body's "down" along each arm as it actually lies, to know where its suckers face.
    for (let a = 0; a < ARMS; a++) {
      was.copy(dir[a]).applyQuaternion(quat);
      u.copy(DOWN).applyQuaternion(quat);
      for (let j = 0; j < JOINTS; j++) {
        const i0 = (a * JOINTS + Math.max(0, j - 1)) * 3, i1 = (a * JOINTS + Math.min(JOINTS - 1, j + 1)) * 3;
        t.set(p[i1] - p[i0], p[i1 + 1] - p[i0 + 1], p[i1 + 2] - p[i0 + 2]);
        if (t.lengthSq() > 1e-12) {
          t.normalize();
          u.applyQuaternion(turn.setFromUnitVectors(was, t));
          was.copy(t);
        }
        const i = (a * JOINTS + j) * 3;
        under[i] = u.x; under[i + 1] = u.y; under[i + 2] = u.z;
      }
    }
    for (let it = 0; it < ITERATIONS; it++) {
      for (let a = 0; a < ARMS; a++) {
        const root = a * JOINTS * 3;
        a0.copy(base[a]).applyQuaternion(quat).add(pos);
        p[root] = a0.x; p[root + 1] = a0.y; p[root + 2] = a0.z;
        t.copy(dir[a]).applyQuaternion(quat);
        u.copy(DOWN).applyQuaternion(quat);
        for (let j = 0; j < JOINTS - 1; j++) {
          const n = a * JOINTS + j, i = n * 3, k = i + 3;
          // Length.
          const dx = p[k] - p[i], dy = p[k + 1] - p[i + 1], dz = p[k + 2] - p[i + 2];
          const d = Math.hypot(dx, dy, dz);
          const wa = j === 0 || grip[n] ? 0 : 1, wb = grip[n + 1] ? 0 : 1;
          if (d > 1e-7 && wa + wb > 0) {
            const c = (d - seg) / (d * (wa + wb));
            p[i] += dx * c * wa; p[i + 1] += dy * c * wa; p[i + 2] += dz * c * wa;
            p[k] -= dx * c * wb; p[k + 1] -= dy * c * wb; p[k + 2] -= dz * c * wb;
          }
          // Muscle: lean the next joint toward where the pose would put it.
          bend(a, j, time, calm, b);
          const cc = Math.cos(b.curl), sc = Math.sin(b.curl);
          const tx = t.x * cc + u.x * sc, ty = t.y * cc + u.y * sc, tz = t.z * cc + u.z * sc;
          u.set(u.x * cc - t.x * sc, u.y * cc - t.y * sc, u.z * cc - t.z * sc);
          t.set(tx, ty, tz);
          s.crossVectors(t, u);
          t.multiplyScalar(Math.cos(b.yaw)).addScaledVector(s, Math.sin(b.yaw)).normalize();
          if (!grip[n + 1]) {
            const stiff = 0.011 * (1 - 0.6 * (j / (JOINTS - 1)));
            p[k] += (p[i] + t.x * seg - p[k]) * stiff;
            p[k + 1] += (p[i + 1] + t.y * seg - p[k + 1]) * stiff;
            p[k + 2] += (p[i + 2] + t.z * seg - p[k + 2]) * stiff;
          }
        }
        // No sharp folds: flesh has thickness.
        for (let j = 0; j < JOINTS - 2; j++) {
          const n = a * JOINTS + j, i = n * 3, k = i + 6;
          if (grip[n + 2]) continue;
          const dx = p[k] - p[i], dy = p[k + 1] - p[i + 1], dz = p[k + 2] - p[i + 2];
          const d = Math.hypot(dx, dy, dz), min = seg * 1.45;
          if (d < min && d > 1e-6) {
            const c = ((min - d) / d) * 0.5;
            p[k] += dx * c; p[k + 1] += dy * c; p[k + 2] += dz * c;
          }
        }
        // Keep the arms out of the head.
        for (let j = 2; j < JOINTS; j++) {
          const n = a * JOINTS + j, i = n * 3;
          if (grip[n]) continue;
          const dx = p[i] - pos.x, dy = p[i + 1] - pos.y, dz = p[i + 2] - pos.z;
          const d = Math.hypot(dx, dy, dz), min = scale * 0.2 + radius[j];
          if (d < min && d > 1e-6) {
            const c = (min - d) / d;
            p[i] += dx * c; p[i + 1] += dy * c; p[i + 2] += dz * c;
          }
        }
        // The room, and taking hold of it.
        for (let j = 1; j < JOINTS; j++) {
          const n = a * JOINTS + j, i = n * 3;
          if (grip[n]) { p[i] = pin[i]; p[i + 1] = pin[i + 1]; p[i + 2] = pin[i + 2]; continue; }
          for (let ax = 0; ax < 3; ax++) {
            const lim = half[AXES[ax]] - radius[j] * 0.7;
            const x = p[i + ax];
            if (x <= lim && x >= -lim) continue;
            const side = x > 0 ? 1 : -1;
            p[i + ax] = side * lim;
            if (it !== 0) continue;
            const out = (x - q[i + ax]) * side;
            const speed = Math.max(0, out) / dt;
            const front = ax === 2 && side > 0;
            if (speed > 1.5 && slapCool[a] <= 0) {
              slapCool[a] = 0.25;
              if (!front) emit('slap', a, i, ax, side, speed, half);
            }
            if (out > 0) q[i + ax] = side * lim; // no bounce: flesh
            // Slick skin slides along a wall; only the sucker side drags and takes hold.
            const suckers = under[i + ax] * side;
            const o1 = (ax + 1) % 3, o2 = (ax + 2) % 3;
            const drag = suckers > 0.2 ? 0.3 : 0.01;
            q[i + o1] += (p[i + o1] - q[i + o1]) * drag;
            q[i + o2] += (p[i + o2] - q[i + o2]) * drag;
            if (!front && suckers > 0.35 && j >= 2 && cool[a] <= 0 && holds[a] < 3 && random() < 0.5) {
              grip[n] = 1;
              holds[a]++;
              state.gripping++;
              gripAge[n] = 0;
              gripLife[n] = 0.8 + random() * 2.4;
              pin[i] = p[i]; pin[i + 1] = p[i + 1]; pin[i + 2] = p[i + 2];
              cool[a] = 0.12;
              emit('grip', a, i, ax, side, speed, half);
            }
          }
        }
      }
    }
    // Arms that have hold of a wall drag the body toward it, until they tear free.
    for (let a = 0; a < ARMS; a++) {
      if (!holds[a]) continue;
      const root = a * JOINTS * 3;
      for (let j = 1; j < JOINTS; j++) {
        const n = a * JOINTS + j, i = n * 3;
        if (!grip[n]) continue;
        const dx = pin[i] - p[root], dy = pin[i + 1] - p[root + 1], dz = pin[i + 2] - p[root + 2];
        const d = Math.hypot(dx, dy, dz);
        const over = d - j * seg * 1.05;
        if (over > 0) pull.addScaledVector(v.set(dx, dy, dz), (Math.min(over, 0.2) * 85 * dt) / d);
        // Suckers hold a tug, not a throw: flesh gives a quarter of its length, then they pop.
        const give = Math.min(scale * 0.3, j * seg * 0.25 + 0.02);
        if (over > give || gripAge[n] > gripLife[n]) {
          grip[n] = 0;
          holds[a]--;
          state.gripping--;
          cool[a] = 0.5 + random() * 0.9;
          // Which wall was it on? The nearest one.
          let ax = 0, best = Infinity, side = 1;
          for (let k = 0; k < 3; k++) {
            const gap = half[AXES[k]] - Math.abs(pin[i + k]);
            if (gap < best) { best = gap; ax = k; side = pin[i + k] > 0 ? 1 : -1; }
          }
          q[i] = p[i]; q[i + 1] = p[i + 1]; q[i + 2] = p[i + 2];
          emit('release', a, i, ax, side, Math.max(0, over) / give, half);
        }
      }
    }
  }

  return { p, q, grip, radius, seg, dir, base, pull, events, state, reset, step, releaseAll };
}

export type OctoSim = ReturnType<typeof octoSim>;
