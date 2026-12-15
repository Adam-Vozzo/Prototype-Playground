// What happens to the Beehive's fabric: the breaks knocked into its shell and how the bees wax
// them shut again, the honey that wells out of them and runs down the straw, the strands it hangs
// in from the lowest point, and the lumps of comb that break off and tumble across the room.
// Pure maths, no rendering: node can run it (scripts/test-soft-cube.mjs).
import { Matrix4, Vector3 } from 'three';

export const WOUNDS = 6, RUNNERS = 26, TRAIL = 14, STRANDS = 5, CHUNKS = 12, DROPS = 8;
const Y_LOW = -0.44, Y_HIGH = 0.43;
const STRIDE = 0.016; // a runner lays a new point of trail every so far

/** The hive's shape, handed in (beeSim.ts has it) so that this module imports nothing but maths. */
export interface HiveShape {
  /** Radius of the bare profile at a height. */
  radius(y: number): number;
  /** A point on the shell and the outward normal there, in the hive's own space; returns the profile's slope. */
  point(th: number, y: number, proud: number, point: Vector3, normal: Vector3): number;
}

export function hiveSim(random: () => number, shape: HiveShape) {
  const shellAt = shape.point, hiveRadius = shape.radius;
  // ---- breaks in the shell ----
  const wound = {
    th: new Float32Array(WOUNDS), y: new Float32Array(WOUNDS), r: new Float32Array(WOUNDS),
    /** 0 whole .. 1 smashed right open: cracks first, then a hole onto the comb. */
    dmg: new Float32Array(WOUNDS),
    /** 0 raw .. 1 waxed over by the bees. */
    wax: new Float32Array(WOUNDS),
    /** Honey still to come out of it. */
    honey: new Float32Array(WOUNDS),
    seed: new Float32Array(WOUNDS),
    /** Centre on the shell, hive space (xyz per break). */
    at: new Float32Array(WOUNDS * 3),
    next: new Float32Array(WOUNDS),
  };
  // ---- honey running over the straw: a head and the trail it leaves, in (angle, height) ----
  const run = {
    on: new Uint8Array(RUNNERS), th: new Float32Array(RUNNERS), y: new Float32Array(RUNNERS),
    size: new Float32Array(RUNNERS), age: new Float32Array(RUNNERS), life: new Float32Array(RUNNERS),
    /** 1 while it still moves; once it has hung up or dried it only fades. */
    wet: new Float32Array(RUNNERS),
    gone: new Float32Array(RUNNERS), // distance since the last trail point
    len: new Uint8Array(RUNNERS), // trail points laid (newest first)
    trail: new Float32Array(RUNNERS * TRAIL * 2),
  };
  // ---- strands hanging from the lowest point ----
  const strand = {
    on: new Uint8Array(STRANDS), th: new Float32Array(STRANDS), y: new Float32Array(STRANDS),
    mass: new Float32Array(STRANDS), len: new Float32Array(STRANDS), reach: new Float32Array(STRANDS),
    /** World: where it hangs from, and the drop on its end. */
    top: new Float32Array(STRANDS * 3), tip: new Float32Array(STRANDS * 3),
  };
  // ---- drops let go this step: the skin's to read (xyz, vxyz, size) and clear ----
  const drops = { count: 0, at: new Float32Array(DROPS * 7) };
  // ---- lumps of comb ----
  const chunk = {
    /** 0 none, 1 in the air, 2 lying on the floor. */
    state: new Uint8Array(CHUNKS), p: new Float32Array(CHUNKS * 3), v: new Float32Array(CHUNKS * 3),
    q: new Float32Array(CHUNKS * 4), spin: new Float32Array(CHUNKS * 3),
    size: new Float32Array(CHUNKS), age: new Float32Array(CHUNKS), life: new Float32Array(CHUNKS),
    seed: new Float32Array(CHUNKS),
    /** Set to the speed it landed with on the step it first hits the floor; the skin clears it. */
    thud: new Float32Array(CHUNKS),
  };
  const a = new Vector3(), n = new Vector3(), b = new Vector3(), g = new Vector3();
  let runNext = 0, chunkNext = 0;

  /** The shell was struck at `local` (hive space). force 0..1. Returns which break took it. */
  function strike(local: Vector3, force: number) {
    const th = Math.atan2(local.z, local.x), y = Math.min(0.36, Math.max(-0.36, local.y));
    shellAt(th, y, 0, a, n);
    let at = -1, best = Infinity;
    for (let k = 0; k < WOUNDS; k++) {
      if (wound.dmg[k] <= 0) continue;
      const d = Math.hypot(a.x - wound.at[k * 3], a.y - wound.at[k * 3 + 1], a.z - wound.at[k * 3 + 2]);
      if (d < 0.14 + wound.r[k] && d < best) { best = d; at = k; }
    }
    if (at >= 0) {
      // The same place again: it opens further.
      wound.dmg[at] = Math.min(1, wound.dmg[at] * (1 - 0.5 * wound.wax[at]) + 0.2 + 0.5 * force);
      wound.r[at] = Math.min(0.21, wound.r[at] + 0.035 * force);
    } else {
      // Somewhere new: the slot that is nearest mended.
      let least = Infinity;
      for (let k = 0; k < WOUNDS; k++) {
        const left = wound.dmg[k] * (1.2 - wound.wax[k]);
        if (left < least) { least = left; at = k; }
      }
      wound.th[at] = th; wound.y[at] = y;
      a.toArray(wound.at, at * 3);
      wound.dmg[at] = Math.min(1, 0.22 + 0.62 * force);
      wound.r[at] = 0.1 + 0.05 * force + 0.03 * random();
      wound.seed[at] = random();
      wound.honey[at] = 0;
    }
    wound.wax[at] = 0;
    wound.honey[at] = Math.min(1.5, wound.honey[at] + 0.25 + 0.75 * force);
    wound.next[at] = 0.15 + 0.3 * random();
    return at;
  }

  /** Honey starts to run from a place on the shell. */
  function weep(th: number, y: number, size: number) {
    let i = -1;
    for (let k = 0; k < RUNNERS; k++) { const j = (runNext + k) % RUNNERS; if (!run.on[j]) { i = j; break; } }
    if (i < 0) {
      // All in use: take the one that has dried the most.
      let least = Infinity;
      for (let j = 0; j < RUNNERS; j++) { const left = run.wet[j] * 10 + (1 - run.age[j] / run.life[j]); if (left < least) { least = left; i = j; } }
    }
    runNext = i + 1;
    run.on[i] = 1; run.th[i] = th; run.y[i] = Math.min(Y_HIGH, Math.max(Y_LOW, y));
    run.size[i] = size; run.age[i] = 0; run.life[i] = 16 + random() * 10; run.wet[i] = 1; run.gone[i] = 0;
    run.len[i] = 1;
    run.trail[i * TRAIL * 2] = th; run.trail[i * TRAIL * 2 + 1] = run.y[i];
    return i;
  }

  /** A lump of comb breaks away. World position and velocity. */
  function shed(at: Vector3, velocity: Vector3, size: number) {
    const i = chunkNext++ % CHUNKS;
    chunk.state[i] = 1; chunk.size[i] = size; chunk.age[i] = 0; chunk.life[i] = 14 + random() * 9; chunk.seed[i] = random(); chunk.thud[i] = 0;
    at.toArray(chunk.p, i * 3); velocity.toArray(chunk.v, i * 3);
    b.set(random() - 0.5, random() - 0.5, random() - 0.5).normalize();
    const half = random() * Math.PI, s = Math.sin(half);
    chunk.q[i * 4] = b.x * s; chunk.q[i * 4 + 1] = b.y * s; chunk.q[i * 4 + 2] = b.z * s; chunk.q[i * 4 + 3] = Math.cos(half);
    for (let c = 0; c < 3; c++) chunk.spin[i * 3 + c] = (random() - 0.5) * 22;
    return i;
  }

  function hang(th: number, y: number, mass: number) {
    let free = -1;
    for (let k = 0; k < STRANDS; k++) {
      if (!strand.on[k]) { if (free < 0) free = k; continue; }
      shellAt(strand.th[k], strand.y[k], 0, a, n);
      shellAt(th, y, 0, b, n);
      if (a.distanceTo(b) < 0.11) { strand.mass[k] = Math.min(2, strand.mass[k] + mass); return k; }
    }
    if (free < 0) return -1;
    strand.on[free] = 1; strand.th[free] = th; strand.y[free] = y; strand.mass[free] = mass; strand.len[free] = 0;
    strand.reach[free] = 0.16 + random() * 0.26;
    strand.top[free * 3] = NaN; // the tip is set down on its first step
    return free;
  }

  function drop(x: number, y: number, z: number, vx: number, vy: number, vz: number, size: number) {
    if (drops.count >= DROPS) return;
    const o = drops.count++ * 7, d = drops.at;
    d[o] = x; d[o + 1] = y; d[o + 2] = z; d[o + 3] = vx; d[o + 4] = vy; d[o + 5] = vz; d[o + 6] = size;
  }

  /**
   * `matrix` is the hive in the room; `down` is world gravity in the hive's own space (unit);
   * `peace` 0..1 is how calm the bees are (they only mend when they are not busy being furious);
   * `jolt` is how hard the hive is being thrown about, room units / s².
   */
  function step(dt: number, matrix: Matrix4, down: Vector3, half: Vector3, peace: number, jolt: number) {
    // ---- breaks: bleed, then get waxed over, then weather back into the straw ----
    for (let k = 0; k < WOUNDS; k++) {
      if (wound.dmg[k] <= 0) continue;
      if (peace > 0.7) wound.wax[k] = Math.min(1, wound.wax[k] + dt * 0.07 * (peace - 0.7) / 0.3 / (0.6 + wound.dmg[k]));
      if (wound.wax[k] >= 1) { wound.dmg[k] -= dt * 0.05; if (wound.dmg[k] <= 0) { wound.dmg[k] = 0; wound.wax[k] = 0; wound.honey[k] = 0; } continue; }
      wound.honey[k] *= Math.exp(-dt * 0.04);
      if (wound.honey[k] > 0.05 && wound.wax[k] < 0.75 && (wound.next[k] -= dt) <= 0) {
        wound.next[k] = (1.1 + random() * 2.2) / Math.min(1, 0.35 + wound.honey[k]);
        wound.honey[k] -= 0.12;
        // From somewhere along the downhill lip of the break.
        const hole = wound.r[k] * (0.25 + 0.6 * wound.dmg[k]);
        const th = wound.th[k], y = wound.y[k];
        shellAt(th, y, 0, a, n);
        g.copy(down).addScaledVector(n, -down.dot(n));
        const c = Math.cos(th), s = Math.sin(th), side = (random() - 0.5) * 1.5;
        const gu = -s * g.x + c * g.z, gv = g.y, gl = Math.hypot(gu, gv) || 1;
        const u = (gu / gl) * hole - (gv / gl) * hole * side, v = (gv / gl) * hole + (gu / gl) * hole * side;
        weep(th + u / Math.max(0.1, hiveRadius(y)), y + v, 0.55 + 1.05 * random() * random());
      }
    }

    // ---- honey creeping down the straw ----
    for (let i = 0; i < RUNNERS; i++) {
      if (!run.on[i]) continue;
      run.age[i] += dt;
      if (run.age[i] >= run.life[i]) { run.on[i] = 0; continue; }
      if (run.wet[i] <= 0) continue;
      const slope = shellAt(run.th[i], run.y[i], 0, a, n);
      const into = down.dot(n);
      g.copy(down).addScaledVector(n, -into);
      const pullT = g.length();
      // Hanging off the underside with nowhere further to go: it gathers into a strand.
      if (into > 0.82 || (pullT < 0.3 && into > 0)) {
        if (hang(run.th[i], run.y[i], 0.35 * run.size[i]) >= 0 || run.age[i] > run.life[i] * 0.6) run.wet[i] = 0;
        continue;
      }
      const speed = (0.035 + 0.075 * run.size[i]) * pullT * (0.4 + 0.6 * Math.min(1, run.age[i] * 2)) * (1 + Math.min(2, jolt * 0.02));
      const c = Math.cos(run.th[i]), s = Math.sin(run.th[i]);
      const R = Math.max(0.06, hiveRadius(run.y[i]));
      const du = (-s * g.x + c * g.z) / (pullT || 1), dv = (c * slope * g.x + g.y + s * slope * g.z) / (pullT || 1) / (1 + slope * slope);
      run.th[i] += (du * speed * dt) / R;
      run.y[i] = Math.min(Y_HIGH, Math.max(Y_LOW, run.y[i] + dv * speed * dt));
      run.gone[i] += speed * dt;
      const o = i * TRAIL * 2;
      if (run.gone[i] >= STRIDE) {
        run.gone[i] = 0;
        run.trail.copyWithin(o + 2, o, o + (TRAIL - 1) * 2);
        if (run.len[i] < TRAIL) run.len[i]++;
      }
      run.trail[o] = run.th[i]; run.trail[o + 1] = run.y[i];
      // It runs out of honey in the end, and stops where it is.
      run.size[i] -= dt * 0.012;
      if (run.size[i] < 0.3) run.wet[i] = 0;
    }

    // ---- strands ----
    for (let k = 0; k < STRANDS; k++) {
      if (!strand.on[k]) continue;
      shellAt(strand.th[k], strand.y[k], 0.004, a, n);
      a.applyMatrix4(matrix);
      const o = k * 3, top = strand.top, tip = strand.tip;
      if (Number.isNaN(top[o])) { tip[o] = top[o] = a.x; tip[o + 1] = top[o + 1] = a.y; tip[o + 2] = top[o + 2] = a.z; }
      const vx = (a.x - top[o]) / dt, vy = (a.y - top[o + 1]) / dt, vz = (a.z - top[o + 2]) / dt;
      const moved = Math.hypot(vx, vy, vz);
      top[o] = a.x; top[o + 1] = a.y; top[o + 2] = a.z;
      // It lengthens under its own weight, faster the more honey is feeding it.
      strand.len[k] += dt * (0.03 + 0.11 * strand.mass[k]) * (1 + strand.len[k] * 6);
      const ease = 1 - Math.exp(-dt * 7);
      tip[o] += (a.x - tip[o]) * ease; tip[o + 2] += (a.z - tip[o + 2]) * ease;
      tip[o + 1] = a.y - strand.len[k];
      const lean = Math.hypot(tip[o] - a.x, tip[o + 2] - a.z);
      const floor = -half.y + 0.012;
      const facing = n.transformDirection(matrix).y; // -1: the anchor looks straight down
      if (strand.len[k] > strand.reach[k] || lean > 0.1 + strand.len[k] || tip[o + 1] < floor || facing > -0.25 || jolt > 60) {
        // It lets go: a drop falls, and what is left springs back and starts again.
        if (strand.len[k] > 0.02) {
          const fling = Math.min(1, moved * 0.4);
          drop(tip[o], Math.max(floor, tip[o + 1]), tip[o + 2], vx * fling, Math.min(0, vy * fling), vz * fling, 0.6 + 0.5 * Math.min(1, strand.mass[k]));
        }
        strand.mass[k] -= 0.3;
        strand.len[k] = 0;
        strand.reach[k] = 0.16 + random() * 0.26;
        tip[o] = a.x; tip[o + 1] = a.y; tip[o + 2] = a.z;
        if (strand.mass[k] <= 0 || facing > -0.25) strand.on[k] = 0;
      }
    }

    // ---- comb: thrown, bouncing, and then lying on the floor ----
    for (let i = 0; i < CHUNKS; i++) {
      if (!chunk.state[i]) continue;
      chunk.age[i] += dt;
      if (chunk.age[i] >= chunk.life[i]) { chunk.state[i] = 0; continue; }
      const o = i * 3, q = i * 4, P = chunk.p, V = chunk.v, Q = chunk.q, W = chunk.spin;
      const thick = chunk.size[i] * 0.17, floor = -half.y + thick;
      if (chunk.state[i] === 1) {
        V[o + 1] -= 6.5 * dt;
        const keep = Math.exp(-dt * 0.35);
        for (let c = 0; c < 3; c++) {
          V[o + c] *= keep;
          P[o + c] += V[o + c] * dt;
          if (c === 1) continue;
          const lim = (c === 0 ? half.x : half.z) - chunk.size[i] * 0.45;
          if (Math.abs(P[o + c]) > lim) { P[o + c] = Math.sign(P[o + c]) * lim; V[o + c] *= -0.35; W[o] *= 0.6; W[o + 1] *= 0.6; W[o + 2] *= 0.6; }
        }
        const roof = half.y - chunk.size[i] * 0.45;
        if (P[o + 1] > roof) { P[o + 1] = roof; V[o + 1] = -Math.abs(V[o + 1]) * 0.3; }
        if (P[o + 1] < floor) {
          P[o + 1] = floor;
          if (!chunk.thud[i] && V[o + 1] < -0.8) chunk.thud[i] = -V[o + 1];
          if (V[o + 1] > -1.1) { chunk.state[i] = 2; V[o] = V[o + 1] = V[o + 2] = 0; }
          else { V[o + 1] *= -0.28; V[o] *= 0.55; V[o + 2] *= 0.55; for (let c = 0; c < 3; c++) W[o + c] = W[o + c] * 0.45 + (random() - 0.5) * 3; }
        }
        // Tumble.
        const wx = W[o], wy = W[o + 1], wz = W[o + 2], h = dt * 0.5;
        const qx = Q[q], qy = Q[q + 1], qz = Q[q + 2], qw = Q[q + 3];
        Q[q] += h * (wx * qw + wy * qz - wz * qy);
        Q[q + 1] += h * (wy * qw + wz * qx - wx * qz);
        Q[q + 2] += h * (wz * qw + wx * qy - wy * qx);
        Q[q + 3] += h * (-wx * qx - wy * qy - wz * qz);
      } else {
        // Lying down: fall flat onto whichever face is nearer the floor, keeping its heading.
        const qx = Q[q], qy = Q[q + 1], qz = Q[q + 2], qw = Q[q + 3];
        // The slab's own up (its local y) in the room.
        const ux = 2 * (qx * qy - qw * qz), uy = 1 - 2 * (qx * qx + qz * qz), uz = 2 * (qy * qz + qw * qx);
        const want = uy >= 0 ? 1 : -1;
        // Rotate about (up x want·Y), a little each step.
        const axx = -uz * want, axz = ux * want, sin = Math.hypot(axx, axz);
        if (sin > 1e-4) {
          const turn = Math.min(Math.asin(Math.min(1, sin)), dt * 9) * 0.5, s = Math.sin(turn) / sin, cw = Math.cos(turn);
          const rx = axx * s, rz = axz * s;
          Q[q] = cw * qx + rx * qw - rz * qy;
          Q[q + 1] = cw * qy + rz * qx - rx * qz;
          Q[q + 2] = cw * qz + rz * qw + rx * qy;
          Q[q + 3] = cw * qw - rx * qx - rz * qz;
        }
        P[o + 1] = floor;
      }
      const norm = 1 / (Math.hypot(Q[q], Q[q + 1], Q[q + 2], Q[q + 3]) || 1);
      Q[q] *= norm; Q[q + 1] *= norm; Q[q + 2] *= norm; Q[q + 3] *= norm;
    }
  }

  /** Forget everything in the room (it changed shape); the breaks in the hive stay. */
  function clearRoom() {
    chunk.state.fill(0);
    strand.on.fill(0);
    drops.count = 0;
  }

  return { wound, run, strand, drops, chunk, strike, weep, shed, hang, step, clearRoom };
}

export type HiveSim = ReturnType<typeof hiveSim>;
