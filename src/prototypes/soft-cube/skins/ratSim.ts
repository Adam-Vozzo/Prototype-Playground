// Ten rag-doll rats tied together by their tails.
//
// Each rat is a chain of particles: tail nodes (the first is tied into the knot, which rides the
// cube's body), then hip, chest and head. Position-based dynamics at the body's 120 Hz step:
// the rats hang, flail, pile against the walls and each other, and yank the knot when a tail
// goes taut. A rat that is awake strains away from the knot and scrabbles; a hard knock stuns it
// and it dangles limp until it comes round.
import { Quaternion, Vector3 } from 'three';

export const RATS = 10;
/** Tail nodes per rat; node 0 is tied into the knot. */
export const TAIL = 6;
export const NODES = TAIL + 3;
export const HIP = TAIL;
export const CHEST = TAIL + 1;
export const HEAD = TAIL + 2;
/** Radius of the tangle of tails. */
export const KNOT = 0.11;
/** Hip to chest, and chest to head, for a rat of scale 1. */
export const SPINE = 0.11;

const SEG = 0.032;
const RUMP = 0.08;
const REST = [SEG, SEG, SEG, SEG, SEG, RUMP, SPINE, SPINE]; // node k to k + 1
const RADIUS = [0.011, 0.011, 0.011, 0.011, 0.012, 0.013, 0.064, 0.058, 0.044];
const INV_MASS = [0, 9, 9, 9, 8, 6, 1, 1.1, 2.2];
const TAIL_LENGTH = SEG * 5 + RUMP;
const GRAVITY = 4.6;
const ITERATIONS = 4;
const AXES = ['x', 'y', 'z'] as const;

export interface RatEvent {
  rat: number;
  /** Where the rat struck, on the wall. */
  point: Vector3;
  /** Wall normal, into the room. */
  normal: Vector3;
  /** Speed into the wall, units / s. */
  speed: number;
  /** Sliding velocity along the wall. */
  slide: Vector3;
  /** The invisible glass at the front: make no marks there. */
  front: boolean;
}

export function ratSim(random: () => number = Math.random) {
  const p = new Float32Array(RATS * NODES * 3);
  const q = new Float32Array(RATS * NODES * 3); // previous positions
  const up = new Float32Array(RATS * 3);
  const scale = new Float32Array(RATS);
  const alive = new Float32Array(RATS).fill(1);
  const dirs: Vector3[] = [];
  const anchor = new Float32Array(RATS * 3);
  const want = new Float32Array(RATS * 3);
  const phase = new Float32Array(RATS);
  const roll = new Float32Array(RATS);
  const recover = new Float32Array(RATS);
  const cool = new Float32Array(RATS);
  const lungeIn = new Float32Array(RATS);
  const lunge = new Float32Array(RATS);
  /** Velocity the rats hand back to the knot this step (taut tails, lunges). The caller applies and clears it. */
  const pull = new Vector3();
  const events: RatEvent[] = Array.from({ length: 24 }, () => ({
    rat: 0, point: new Vector3(), normal: new Vector3(), speed: 0, slide: new Vector3(), front: false,
  }));
  const state = { eventCount: 0, lunged: -1 };
  const v = new Vector3();

  for (let r = 0; r < RATS; r++) {
    // Evenly spread, then knocked about: no two rats leave the knot in line.
    const y = 1 - (2 * (r + 0.5)) / RATS;
    const ring = Math.sqrt(1 - y * y);
    const turn = r * 2.39996 + (random() - 0.5) * 0.5;
    dirs.push(new Vector3(Math.cos(turn) * ring, y * 0.85 + (random() - 0.5) * 0.2, Math.sin(turn) * ring).normalize());
    scale[r] = 1.36 * (0.86 + random() * 0.28);
    phase[r] = random() * 50;
    lungeIn[r] = 1 + random() * 6;
  }

  function reset(pos: Vector3, quat: Quaternion) {
    for (let r = 0; r < RATS; r++) {
      v.copy(dirs[r]).applyQuaternion(quat);
      let along = KNOT * 0.7;
      for (let k = 0; k < NODES; k++) {
        const i = (r * NODES + k) * 3;
        p[i] = q[i] = pos.x + v.x * along;
        p[i + 1] = q[i + 1] = pos.y + v.y * along;
        p[i + 2] = q[i + 2] = pos.z + v.z * along;
        if (k < NODES - 1) along += REST[k] * scale[r];
      }
      // Belly down, as near as the pose allows.
      const d = v.y;
      let ux = -v.x * d, uy = 1 - v.y * d, uz = -v.z * d;
      const n = Math.hypot(ux, uy, uz);
      if (n < 0.05) { ux = 1; uy = 0; uz = 0; } else { ux /= n; uy /= n; uz /= n; }
      up[r * 3] = ux; up[r * 3 + 1] = uy; up[r * 3 + 2] = uz;
      alive[r] = 1;
      roll[r] = recover[r] = cool[r] = lunge[r] = 0;
    }
    pull.set(0, 0, 0);
    state.eventCount = 0;
  }

  /** Knock every rat about: amount 0..1. */
  function jolt(amount: number) {
    for (let r = 0; r < RATS; r++) {
      alive[r] = Math.max(0, alive[r] - amount * (0.5 + random()));
      recover[r] = Math.max(recover[r], amount * (0.4 + random() * 1.4));
      roll[r] += (random() - 0.5) * amount * 9;
    }
  }

  function distance(a: number, b: number, rest: number, wa: number, wb: number) {
    const dx = p[b] - p[a], dy = p[b + 1] - p[a + 1], dz = p[b + 2] - p[a + 2];
    const d = Math.hypot(dx, dy, dz);
    if (d < 1e-7) return;
    const k = (d - rest) / (d * (wa + wb));
    p[a] += dx * k * wa; p[a + 1] += dy * k * wa; p[a + 2] += dz * k * wa;
    p[b] -= dx * k * wb; p[b + 1] -= dy * k * wb; p[b + 2] -= dz * k * wb;
  }

  /** Keep two points at least `min` apart. */
  function apart(a: number, b: number, min: number, wa: number, wb: number, stiffness = 1) {
    const dx = p[b] - p[a], dy = p[b + 1] - p[a + 1], dz = p[b + 2] - p[a + 2];
    const d2 = dx * dx + dy * dy + dz * dz;
    if (d2 >= min * min || d2 < 1e-12) return;
    const d = Math.sqrt(d2);
    const k = (stiffness * (d - min)) / (d * (wa + wb));
    p[a] += dx * k * wa; p[a + 1] += dy * k * wa; p[a + 2] += dz * k * wa;
    p[b] -= dx * k * wb; p[b + 1] -= dy * k * wb; p[b + 2] -= dz * k * wb;
  }

  /**
   * One physics step. `pos` / `quat` are the knot (the cube's body). `calm` stills the scrabbling.
   */
  function step(dt: number, pos: Vector3, quat: Quaternion, time: number, half: Vector3, calm: boolean) {
    const dt2 = dt * dt;
    state.lunged = -1;
    for (let r = 0; r < RATS; r++) {
      const ph = phase[r], r3 = r * 3;
      v.copy(dirs[r]).applyQuaternion(quat);
      anchor[r3] = pos.x + v.x * KNOT * 0.7;
      anchor[r3 + 1] = pos.y + v.y * KNOT * 0.7;
      anchor[r3 + 2] = pos.z + v.z * KNOT * 0.7;
      // Where this rat is trying to get to: away from the others, never quite the same way twice.
      v.x += 0.5 * Math.sin(time * 0.83 + ph);
      v.y += 0.4 * Math.sin(time * 0.61 + ph * 1.7) + 0.12;
      v.z += 0.5 * Math.cos(time * 0.74 + ph * 2.3);
      v.normalize();
      want[r3] = v.x; want[r3 + 1] = v.y; want[r3 + 2] = v.z;

      if (recover[r] > 0) recover[r] -= dt;
      else alive[r] = Math.min(1, alive[r] + dt * 0.8);
      cool[r] -= dt;
      const live = alive[r] * (calm ? 0.55 : 1);
      lungeIn[r] -= dt;
      if (lungeIn[r] <= 0) {
        lungeIn[r] = 2 + random() * 6;
        if (live > 0.7) {
          lunge[r] = 0.2 + random() * 0.3;
          state.lunged = r;
        }
      }
      const boost = lunge[r] > 0 ? 3 : 1;
      if (lunge[r] > 0) {
        lunge[r] -= dt;
        pull.addScaledVector(v, 0.0035 * live);
      }
      const wr = calm ? 0 : live;
      const wx = Math.sin(time * 7.1 + ph * 3), wy = Math.cos(time * 5.3 + ph * 5), wz = Math.sin(time * 6.2 + ph * 7);

      for (let k = 1; k < NODES; k++) {
        const i = (r * NODES + k) * 3;
        const drag = k < TAIL ? 0.972 : 0.991;
        let ax = 0, ay = -GRAVITY, az = 0;
        if (k === HEAD) {
          const f = 16 * live * boost;
          ax = v.x * f + wz * 7 * wr; ay += v.y * f + wx * 6 * wr; az = v.z * f + wy * 7 * wr;
        } else if (k === CHEST) {
          const f = 12 * live * boost;
          ax = v.x * f + wx * 5 * wr; ay += v.y * f + wy * 4 * wr; az = v.z * f + wz * 5 * wr;
        } else if (k === HIP) {
          const f = 2.5 * live;
          ax = v.x * f - wx * 4 * wr; ay += v.y * f; az = v.z * f - wz * 4 * wr;
        }
        const nx = p[i] + (p[i] - q[i]) * drag + ax * dt2;
        const ny = p[i + 1] + (p[i + 1] - q[i + 1]) * drag + ay * dt2;
        const nz = p[i + 2] + (p[i + 2] - q[i + 2]) * drag + az * dt2;
        q[i] = p[i]; q[i + 1] = p[i + 1]; q[i + 2] = p[i + 2];
        p[i] = nx; p[i + 1] = ny; p[i + 2] = nz;
      }
    }

    for (let it = 0; it < ITERATIONS; it++) {
      for (let r = 0; r < RATS; r++) {
        const s = scale[r], base = r * NODES * 3, r3 = r * 3;
        p[base] = anchor[r3]; p[base + 1] = anchor[r3 + 1]; p[base + 2] = anchor[r3 + 2];
        for (let k = 0; k < NODES - 1; k++) {
          distance(base + k * 3, base + k * 3 + 3, REST[k] * s, INV_MASS[k], INV_MASS[k + 1]);
        }
        // A tail cannot stretch: the whole rat stops dead at the end of it and jerks the knot.
        const h = base + HIP * 3;
        const dx = p[h] - anchor[r3], dy = p[h + 1] - anchor[r3 + 1], dz = p[h + 2] - anchor[r3 + 2];
        const d = Math.hypot(dx, dy, dz), max = TAIL_LENGTH * s * 1.02;
        if (d > max) {
          const over = (d - max) / d;
          p[h] -= dx * over; p[h + 1] -= dy * over; p[h + 2] -= dz * over;
          const tug = Math.min(0.02, d - max) * 0.42 / d;
          pull.x += dx * tug; pull.y += dy * tug; pull.z += dz * tug;
        }
        // A spine bends, it does not fold; and the tail leaves from behind.
        apart(h, base + HEAD * 3, 1.5 * SPINE * s, 1, 2.2);
        apart(base + (TAIL - 2) * 3, base + CHEST * 3, (RUMP + SPINE) * 0.85 * s, 6, 1, 0.5);
      }
      // Rats are solid to each other, and to the knot.
      for (let a = 0; a < RATS; a++) {
        const sa = scale[a];
        for (let ka = HIP; ka <= HEAD; ka++) {
          const ia = (a * NODES + ka) * 3;
          const ra = RADIUS[ka] * sa;
          for (let b = a + 1; b < RATS; b++) {
            const sb = scale[b];
            for (let kb = HIP; kb <= HEAD; kb++) {
              apart(ia, (b * NODES + kb) * 3, (ra + RADIUS[kb] * sb) * 0.94, INV_MASS[ka], INV_MASS[kb]);
            }
          }
          const dx = p[ia] - pos.x, dy = p[ia + 1] - pos.y, dz = p[ia + 2] - pos.z;
          const d = Math.hypot(dx, dy, dz), min = KNOT * 0.8 + ra;
          if (d < min && d > 1e-6) {
            const k = (min - d) / d;
            p[ia] += dx * k; p[ia + 1] += dy * k; p[ia + 2] += dz * k;
          }
        }
      }
      // The room.
      for (let r = 0; r < RATS; r++) {
        const s = scale[r];
        for (let k = 1; k < NODES; k++) {
          const i = (r * NODES + k) * 3;
          const rad = RADIUS[k] * s;
          for (let a = 0; a < 3; a++) {
            const lim = half[AXES[a]] - rad;
            const x = p[i + a];
            if (x <= lim && x >= -lim) continue;
            const side = x > 0 ? 1 : -1;
            const b = (a + 1) % 3, c = (a + 2) % 3;
            if (it === 0) {
              const out = (x - q[i + a]) * side; // travel into the wall this step
              if (out > 0) {
                const speed = out / dt;
                if (k >= HIP && speed > 0.9 && cool[r] <= 0 && state.eventCount < events.length) {
                  const e = events[state.eventCount++];
                  e.rat = r;
                  e.speed = speed;
                  e.front = a === 2 && side > 0;
                  e.normal.set(0, 0, 0).setComponent(a, -side);
                  e.point.set(p[i], p[i + 1], p[i + 2]).setComponent(a, side * half[AXES[a]]);
                  e.slide.set(0, 0, 0)
                    .setComponent(b, (p[i + b] - q[i + b]) / dt)
                    .setComponent(c, (p[i + c] - q[i + c]) / dt);
                  cool[r] = 0.16;
                  alive[r] = Math.max(0, alive[r] - speed * 0.3);
                  recover[r] = Math.max(recover[r], 0.5 + random() * 1.3);
                  roll[r] += (random() - 0.5) * speed * 5;
                }
                // A dead thump, and fur drags on the wall.
                q[i + a] = side * lim + out * side * (k >= HIP ? 0.18 : 0.05);
                const grip = k >= HIP ? 0.16 : 0.3;
                q[i + b] += (p[i + b] - q[i + b]) * grip;
                q[i + c] += (p[i + c] - q[i + c]) * grip;
              }
            }
            p[i + a] = side * lim;
          }
        }
      }
    }

    // Which way up each rat is. Awake, it rights itself; stunned, it tumbles.
    for (let r = 0; r < RATS; r++) {
      const base = r * NODES * 3, r3 = r * 3;
      const h = base + HIP * 3, d = base + HEAD * 3;
      let tx = p[d] - p[h], ty = p[d + 1] - p[h + 1], tz = p[d + 2] - p[h + 2];
      const tn = Math.hypot(tx, ty, tz) || 1;
      tx /= tn; ty /= tn; tz /= tn;
      let ux = up[r3], uy = up[r3 + 1], uz = up[r3 + 2];
      const live = alive[r];
      // Toward world-up (belly to the floor), as far as the spine allows.
      const gx = -tx * ty, gy = 1 - ty * ty, gz = -tz * ty;
      const gn = Math.hypot(gx, gy, gz);
      if (gn > 0.25) {
        const k = dt * 5 * live / gn;
        ux += gx * k; uy += gy * k; uz += gz * k;
      }
      // Roll about the spine.
      const a = roll[r] * dt;
      const cx = ty * uz - tz * uy, cy = tz * ux - tx * uz, cz = tx * uy - ty * ux;
      ux += cx * a; uy += cy * a; uz += cz * a;
      roll[r] *= Math.exp(-dt * (1.5 + 4 * live));
      const along = ux * tx + uy * ty + uz * tz;
      ux -= tx * along; uy -= ty * along; uz -= tz * along;
      let n = Math.hypot(ux, uy, uz);
      if (n < 1e-4) {
        // The spine swung through the old up: take any perpendicular.
        if (Math.abs(ty) < 0.9) { ux = -tx * ty; uy = 1 - ty * ty; uz = -tz * ty; } else { ux = 1 - tx * tx; uy = -ty * tx; uz = -tz * tx; }
        n = Math.hypot(ux, uy, uz);
      }
      up[r3] = ux / n; up[r3 + 1] = uy / n; up[r3 + 2] = uz / n;
    }
  }

  return { p, q, up, scale, alive, anchor, want, dirs, pull, events, state, reset, step, jolt };
}

export type RatSim = ReturnType<typeof ratSim>;
export const RAT_RADIUS = RADIUS;
export const RAT_TAIL_LENGTH = TAIL_LENGTH;
