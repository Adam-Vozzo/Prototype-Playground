// The colony of the Beehive skin, and the shape of the hive they live on. Pure maths, no rendering:
// node can run it (scripts/test-soft-cube.mjs).
//
// Most bees walk the hive. A few forage in lazy loops around it. Knock the hive and the walkers are
// thrown off it with the speed it had, the whole colony boils out, speeds up and some of it goes
// for the glass. Left alone the anger drains away and they come home one at a time.
import { Matrix4, Vector3 } from 'three';

// ---- the hive: a coiled straw skep, a surface of revolution about y, room units ----
export const HIVE_TOP = 0.45, HIVE_BOTTOM = -0.45;
const WAIST = -0.1, RMAX = 0.4;

/** Radius at local height y, before coils, lumps and the broken-open front. */
export function hiveRadius(y: number) {
  const t = y > WAIST ? (y - WAIST) / (HIVE_TOP - WAIST) : (WAIST - y) / (WAIST - HIVE_BOTTOM);
  if (t >= 1) return 0;
  return RMAX * Math.sqrt(1 - Math.pow(t, y > WAIST ? 2.2 : 3.6));
}

export const CRAWL = 0, FLY = 1, LAND = 2;

export function beeSim(count: number, random: () => number) {
  const p = new Float32Array(count * 3); // world position
  const v = new Float32Array(count * 3);
  const fwd = new Float32Array(count * 3); // which way it faces
  const up = new Float32Array(count * 3);
  const mode = new Uint8Array(count);
  const wing = new Float32Array(count); // 0 folded .. 1 a blur
  // Where on the hive it walks (and comes home to): angle, height, heading.
  const th = new Float32Array(count), hy = new Float32Array(count), hd = new Float32Array(count);
  const timer = new Float32Array(count);
  const jit = new Float32Array(count * 3), jitT = new Float32Array(count);
  const orbit = new Float32Array(count), turn = new Float32Array(count), lift = new Float32Array(count);
  const state = { anger: 0, flying: 0, centre: new Vector3() };
  const a = new Vector3(), b = new Vector3(), n = new Vector3(), t = new Vector3();
  const ROOMY = new Vector3(9, 9, 9);

  for (let i = 0; i < count; i++) {
    th[i] = random() * Math.PI * 2;
    hy[i] = -0.36 + random() * 0.74;
    hd[i] = random() * Math.PI * 2;
    timer[i] = random() * 5;
    orbit[i] = 0.5 + random() * 0.32;
    turn[i] = (random() < 0.5 ? -1 : 1) * (0.6 + random());
    lift[i] = random() * 2 - 1;
    up[i * 3 + 1] = 1; fwd[i * 3] = 1;
  }

  /** A walker's place on the hive: local point into `a`, outward normal into `n`, heading into `t`. */
  function perch(i: number) {
    const y = hy[i], r = hiveRadius(y) + 0.014;
    const slope = (hiveRadius(y + 0.01) - hiveRadius(y - 0.01)) / 0.02;
    const c = Math.cos(th[i]), s = Math.sin(th[i]);
    a.set(r * c, y, r * s);
    n.set(c, -slope, s).normalize();
    const ch = Math.cos(hd[i]), sh = Math.sin(hd[i]);
    t.set(-s * ch + c * slope * sh, sh, c * ch + s * slope * sh).normalize();
  }

  function takeOff(i: number, hiveVel: Vector3, kick: number, matrix: Matrix4) {
    perch(i);
    n.transformDirection(matrix);
    const k = i * 3;
    v[k] = hiveVel.x * (0.35 + 0.65 * random()) + n.x * kick + (random() - 0.5) * kick;
    v[k + 1] = hiveVel.y * (0.35 + 0.65 * random()) + n.y * kick + (random() - 0.5) * kick;
    v[k + 2] = hiveVel.z * (0.35 + 0.65 * random()) + n.z * kick + (random() - 0.5) * kick;
    mode[i] = FLY;
    timer[i] = 1.5 + random() * 5;
  }

  /** The hive took a knock. strength 0..1; `hiveVel` is how it was moving when it was stopped. */
  function disturb(strength: number, hiveVel: Vector3, matrix: Matrix4) {
    state.anger = Math.min(1, state.anger + strength);
    for (let i = 0; i < count; i++) {
      if (mode[i] === CRAWL) {
        if (random() < strength * 1.3) takeOff(i, hiveVel, 0.5 + strength * 1.6, matrix);
      } else {
        mode[i] = FLY;
        timer[i] = 1.5 + random() * 5;
        for (let k = 0; k < 3; k++) v[i * 3 + k] += (random() - 0.5) * strength * 2.4;
      }
    }
  }

  function settle(matrix: Matrix4) {
    for (let i = 0; i < count; i++) { mode[i] = CRAWL; wing[i] = 0; }
    state.anger = 0;
    step(1 / 120, matrix, b.set(0, 0, 0), ROOMY, true);
  }

  function step(dt: number, matrix: Matrix4, hiveVel: Vector3, half: Vector3, calm: boolean) {
    state.anger *= Math.exp(-dt * 0.2);
    const anger = state.anger;
    const hx = matrix.elements[12], hyy = matrix.elements[13], hz = matrix.elements[14];
    // How many should be in the air: a handful of foragers, or everybody.
    const wanted = count * Math.min(1, (calm ? 0.06 : 0.13) + 1.5 * Math.max(0, anger - 0.04));
    const drag = Math.exp(-dt * 1.9), top = (calm ? 0.5 : 0.85) + 2.7 * anger;
    let flying = 0, cx = 0, cy = 0, cz = 0;
    for (let i = 0; i < count; i++) if (mode[i] !== CRAWL) flying++;
    for (let i = 0; i < count; i++) {
      const k = i * 3;
      if (mode[i] === CRAWL) {
        // Walk: a wandering heading over the straw, turning back at the crown and the skirt.
        const pace = (0.05 + 0.22 * anger) * (calm ? 0.5 : 1);
        hd[i] += (random() - 0.5) * dt * 9;
        th[i] += (Math.cos(hd[i]) * pace * dt) / Math.max(0.12, hiveRadius(hy[i]));
        hy[i] += Math.sin(hd[i]) * pace * dt;
        if (hy[i] > 0.39) { hy[i] = 0.39; hd[i] = -Math.abs(hd[i] % (Math.PI * 2)); }
        if (hy[i] < -0.37) { hy[i] = -0.37; hd[i] = Math.abs(hd[i] % (Math.PI * 2)); }
        perch(i);
        a.applyMatrix4(matrix);
        n.transformDirection(matrix);
        t.transformDirection(matrix);
        p[k] = a.x; p[k + 1] = a.y; p[k + 2] = a.z;
        fwd[k] = t.x; fwd[k + 1] = t.y; fwd[k + 2] = t.z;
        up[k] = n.x; up[k + 1] = n.y; up[k + 2] = n.z;
        v[k] = v[k + 1] = v[k + 2] = 0;
        wing[i] = Math.max(0, wing[i] - dt * 6);
        timer[i] -= dt;
        if (timer[i] <= 0) {
          timer[i] = 0.4 + random() * 3;
          if (flying < wanted) { takeOff(i, hiveVel, 0.35 + anger, matrix); flying++; }
        }
        continue;
      }
      wing[i] = Math.min(1, wing[i] + dt * 12);
      let ax = 0, ay = 0, az = 0;
      const dx = hx - p[k], dy = hyy - p[k + 1], dz = hz - p[k + 2];
      const d = Math.hypot(dx, dy, dz) || 1e-6;
      if (mode[i] === LAND) {
        // Home: straight in to its own patch of straw, braking as it arrives.
        perch(i);
        a.addScaledVector(n, 0.02).applyMatrix4(matrix);
        const gx = a.x - p[k], gy = a.y - p[k + 1], gz = a.z - p[k + 2];
        const gap = Math.hypot(gx, gy, gz);
        if (gap < 0.035) { mode[i] = CRAWL; timer[i] = 2 + random() * 6; flying--; continue; }
        const pull = 16 + 30 * Math.min(1, timer[i] < 0 ? -timer[i] * 0.4 : 0); // gets insistent if it keeps missing
        ax = gx * pull - v[k] * 4; ay = gy * pull - v[k + 1] * 4; az = gz * pull - v[k + 2] * 4;
        timer[i] -= dt;
        if (anger > 0.3) { mode[i] = FLY; timer[i] = 1 + random() * 4; }
      } else {
        // In the air: held on a loose orbit around the hive, with a bee's zig-zag on top.
        const ring = orbit[i] * (1 + 0.5 * anger);
        const hold = (d - ring) * 9 / d;
        ax = dx * hold; ay = dy * hold + lift[i] * 0.6; az = dz * hold;
        // Swirl about the vertical, each bee its own way round.
        ax += (-dz / d) * turn[i] * (1.4 + 3 * anger);
        az += (dx / d) * turn[i] * (1.4 + 3 * anger);
        jitT[i] -= dt;
        if (jitT[i] <= 0) {
          jitT[i] = 0.06 + random() * (0.3 - 0.18 * anger);
          jit[k] = random() * 2 - 1; jit[k + 1] = random() * 2 - 1; jit[k + 2] = random() * 2 - 1;
        }
        const dart = (calm ? 1.2 : 3) + 8 * anger;
        ax += jit[k] * dart; ay += jit[k + 1] * dart; az += jit[k + 2] * dart;
        // The furious third go for whoever is behind the glass.
        if (anger > 0.5 && i % 3 === 0 && !calm) az += (half.z - p[k + 2]) * 9 * (anger - 0.5);
        // Never through the hive itself.
        if (d < 0.5) { const out = (0.5 - d) * 60 / d; ax -= dx * out; ay -= dy * out; az -= dz * out; }
        timer[i] -= dt;
        if (timer[i] <= 0) {
          timer[i] = 0.5 + random() * 3;
          if (flying > wanted) mode[i] = LAND;
        }
      }
      v[k] = (v[k] + ax * dt) * drag; v[k + 1] = (v[k + 1] + ay * dt) * drag; v[k + 2] = (v[k + 2] + az * dt) * drag;
      const speed = Math.hypot(v[k], v[k + 1], v[k + 2]);
      const limit = mode[i] === LAND ? Math.max(top, 2.2) : top;
      if (speed > limit) { const c = limit / speed; v[k] *= c; v[k + 1] *= c; v[k + 2] *= c; }
      for (let c = 0; c < 3; c++) {
        let x = p[k + c] + v[k + c] * dt;
        const lim = (c === 0 ? half.x : c === 1 ? half.y : half.z) - 0.025;
        if (x > lim) { x = lim; v[k + c] = -Math.abs(v[k + c]) * 0.5; }
        else if (x < -lim) { x = -lim; v[k + c] = Math.abs(v[k + c]) * 0.5; }
        p[k + c] = x;
      }
      // Face where it is going, eased so the darting does not flicker.
      if (speed > 0.05) {
        const e = Math.min(1, dt * 14);
        fwd[k] += (v[k] / speed - fwd[k]) * e;
        fwd[k + 1] += (v[k + 1] / speed - fwd[k + 1]) * e;
        fwd[k + 2] += (v[k + 2] / speed - fwd[k + 2]) * e;
      }
      const e = Math.min(1, dt * 10);
      up[k] -= up[k] * e; up[k + 1] += (1 - up[k + 1]) * e; up[k + 2] -= up[k + 2] * e;
      cx += p[k]; cy += p[k + 1]; cz += p[k + 2];
    }
    state.flying = Math.max(0, flying);
    if (flying > 0) state.centre.set(cx / flying, cy / flying, cz / flying);
    else state.centre.set(hx, hyy, hz);
  }

  return { count, p, v, fwd, up, mode, wing, state, step, disturb, settle };
}

export type BeeSim = ReturnType<typeof beeSim>;
