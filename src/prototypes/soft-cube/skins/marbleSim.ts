// A net bag of glass marbles.
//
// Every marble is a rigid sphere with its own velocity, spin and orientation, stepped at the
// body's 120 Hz. While it is in the bag it is held inside a soft sphere that rides the cube's
// body: the marbles pile at the bottom of it, lag the hand, slam into the leading side and hand
// their momentum back to the body (`pull`), which is what makes the bag heavy and dead.
// A hard slam bursts the drawstring: marbles become loose and bounce, roll and clack around the
// room. After a while they roll back under the bag and hop in through the mouth one by one,
// and the drawstring cinches shut again.
import { Vector3 } from 'three';

/** Marble states. */
export const BAG = 0, LOOSE = 1, HOP = 2;
/** Bag phases. */
export const CLOSED = 0, SPILLED = 1, GATHER = 2, CINCH = 3;
/** Event kinds. */
export const CLACK = 0, BOUNCE = 1, CATCH = 2, CINCHED = 3;
/** Looks: what each marble is made of. */
export const CATSEYE = 0, SWIRL = 1, AGATE = 2, CLEARIE = 3, STEELIE = 4, OXBLOOD = 5;
export const ROPES = 2;
export const ROPE_NODES = 8;

const G = 9;
const ITERATIONS = 4;
const SCALE = 1.27; // marbles the size of your eye: big in the hand, in a room two units wide
const ROPE_SEG = 0.05;
/** How far past the bag's soft sphere the drawstring is tied. */
export const NECK = 0.055;
const BASE_R = 0.062 * SCALE;
const CORE = 0.12; // the limp bag itself, as loose marbles feel it
const MAX_V = 12;
const AXES = ['x', 'y', 'z'] as const;

export interface MarbleEvent {
  kind: number;
  x: number; y: number; z: number;
  /** Closing speed, units / s. */
  speed: number;
  /** Radius of the (larger) marble involved. */
  size: number;
  /** A marble in the bag was involved: the net muffles it. */
  bagged: boolean;
  /** Against the invisible glass at the front: make no marks or sounds there. */
  front: boolean;
  /** For BOUNCE: 0 x, 1 y, 2 z and which side (+1 / -1). */
  axis: number;
  side: number;
}

export function marbleSim(count: number, random: () => number = Math.random) {
  const n = count;
  const x = new Float32Array(n * 3), v = new Float32Array(n * 3), w = new Float32Array(n * 3);
  const q = new Float32Array(n * 4);
  const r = new Float32Array(n), im = new Float32Array(n);
  const look = new Uint8Array(n), state = new Uint8Array(n), floor = new Uint8Array(n);
  // A hop home: where it left the floor, which way it swings out round the bag, how high, how long, how far along.
  const hop = new Float32Array(n), hopFrom = new Float32Array(n * 3), hopOut = new Float32Array(n * 2);
  const hopHigh = new Float32Array(n), hopTime = new Float32Array(n);
  const rope = new Float32Array(ROPES * ROPE_NODES * 3), ropePrev = new Float32Array(ROPES * ROPE_NODES * 3);
  /** Velocity the marbles hand to the body this step. The caller adds it to body.vel. */
  const pull = new Vector3();
  /** Unit direction from the bag's middle to its neck, and one axis of the net's frame. */
  const neck = new Vector3(0, 1, 0), side = new Vector3(1, 0, 0);
  /** Middle of the marbles that are in the bag. */
  const centroid = new Vector3();
  const events: MarbleEvent[] = Array.from({ length: 48 }, () => ({
    kind: 0, x: 0, y: 0, z: 0, speed: 0, size: 0, bagged: false, front: false, axis: 0, side: 0,
  }));
  const info = {
    eventCount: 0, phase: CLOSED, inBag: n, open: 0,
    /** Summed floor speed of rolling marbles, and the fastest loose marble. */
    rolling: 0, maxLoose: 0,
    /** Radius of the soft sphere the bag holds its marbles in. */
    radius: 0,
  };
  const tv = new Vector3(), tu = new Vector3(), ZERO = new Vector3();
  let timer = 0, hopClock = 0, hopGap = 0, weight = 0, total = 0;

  // ---- who is in the bag ----
  let volume = 0;
  for (let i = 0; i < n; i++) {
    let kind: number, rad: number;
    if (i === 0) { kind = SWIRL; rad = 0.096; }
    else if (i === 1) { kind = CATSEYE; rad = 0.088; }
    else if (i === 2) { kind = OXBLOOD; rad = 0.08; }
    else if (i < 5) { kind = STEELIE; rad = 0.052 + random() * 0.006; }
    else {
      const pick = random();
      kind = pick < 0.36 ? CATSEYE : pick < 0.56 ? SWIRL : pick < 0.82 ? CLEARIE : pick < 0.93 ? AGATE : OXBLOOD;
      rad = random() < 0.12 ? 0.046 + random() * 0.004 : 0.057 + random() * 0.012;
    }
    rad *= SCALE;
    look[i] = kind;
    r[i] = rad;
    const mass = (rad / BASE_R) ** 3 * (kind === STEELIE ? 2.6 : 1);
    im[i] = 1 / mass;
    total += mass;
    volume += (4 / 3) * Math.PI * rad ** 3;
    q[i * 4 + 3] = 1;
  }
  info.radius = Math.cbrt((3 * volume) / (4 * Math.PI * 0.34));
  const RB = info.radius;
  const bagMass = total * 0.55; // the net, the hand and the air it has to shove: what the marbles push against

  function emit(kind: number, px: number, py: number, pz: number, speed: number, size: number, bagged: boolean) {
    let e: MarbleEvent;
    if (info.eventCount < events.length) e = events[info.eventCount++];
    else {
      // Full: keep the hardest knocks.
      e = events[0];
      for (let k = 1; k < events.length; k++) if (events[k].kind < CATCH && (e.kind >= CATCH || events[k].speed < e.speed)) e = events[k];
      if (e.kind >= CATCH || (kind < CATCH && e.speed >= speed)) return null;
    }
    e.kind = kind; e.x = px; e.y = py; e.z = pz; e.speed = speed; e.size = size; e.bagged = bagged;
    e.front = false; e.axis = 0; e.side = 0;
    return e;
  }

  function placeRopes(c: Vector3) {
    for (let s = 0; s < ROPES; s++) {
      for (let k = 0; k < ROPE_NODES; k++) {
        const i = (s * ROPE_NODES + k) * 3;
        rope[i] = ropePrev[i] = c.x + neck.x * (RB + NECK) + (s ? 1 : -1) * k * ROPE_SEG * 0.8;
        rope[i + 1] = ropePrev[i + 1] = c.y + neck.y * (RB + NECK) - k * ROPE_SEG * 0.3;
        rope[i + 2] = ropePrev[i + 2] = c.z + neck.z * (RB + NECK) + k * ROPE_SEG * 0.5;
      }
    }
  }

  /** Put every marble back in the bag, settled, at `c`. */
  function reset(c: Vector3, half: Vector3) {
    for (let i = 0; i < n; i++) {
      do tv.set(random() * 2 - 1, random() * 2 - 1, random() * 2 - 1); while (tv.lengthSq() > 1);
      const lim = (RB - r[i]) * 0.95;
      x[i * 3] = c.x + tv.x * lim; x[i * 3 + 1] = c.y + tv.y * lim; x[i * 3 + 2] = c.z + tv.z * lim;
      v[i * 3] = v[i * 3 + 1] = v[i * 3 + 2] = 0;
      w[i * 3] = w[i * 3 + 1] = w[i * 3 + 2] = 0;
      // A random orientation, so no two show the same face.
      const a = random() * 6.2832, b = Math.acos(random() * 2 - 1), t = random() * 6.2832;
      const sh = Math.sin(t / 2);
      q[i * 4] = Math.sin(b) * Math.cos(a) * sh; q[i * 4 + 1] = Math.sin(b) * Math.sin(a) * sh;
      q[i * 4 + 2] = Math.cos(b) * sh; q[i * 4 + 3] = Math.cos(t / 2);
      state[i] = BAG;
      floor[i] = 0;
    }
    info.phase = CLOSED;
    info.open = 0;
    info.inBag = n;
    timer = weight = 0;
    neck.set(0, 1, 0);
    side.set(1, 0, 0);
    placeRopes(c);
    for (let i = 0; i < 320; i++) step(1 / 120, c, ZERO, ZERO, half);
    for (let i = 0; i < n * 3; i++) v[i] = w[i] = 0;
    weight = 0;
    pull.set(0, 0, 0);
    info.eventCount = 0;
  }

  /** The drawstring gives: a share of the marbles (amount 0..1) leave, kicked off the wall along `normal`. */
  function burst(amount: number, normal: Vector3) {
    let out = 0;
    for (let i = 0; i < n; i++) {
      if (state[i] === HOP) { state[i] = LOOSE; continue; }
      if (state[i] !== BAG || random() > 0.45 + 0.55 * amount) continue;
      state[i] = LOOSE;
      out++;
      const i3 = i * 3;
      const kick = (0.5 + random() * 1.8) * (0.7 + 1.6 * amount);
      do tv.set(random() * 2 - 1, random() * 2 - 1, random() * 2 - 1); while (tv.lengthSq() > 1);
      const spread = 0.9 + 1.7 * amount;
      v[i3] += normal.x * kick + tv.x * spread;
      v[i3 + 1] += normal.y * kick + tv.y * spread + 0.7 + random() * 1.4;
      v[i3 + 2] += normal.z * kick + tv.z * spread * 0.7;
      w[i3] += (random() - 0.5) * 40; w[i3 + 1] += (random() - 0.5) * 40; w[i3 + 2] += (random() - 0.5) * 40;
    }
    if (out || info.phase !== CLOSED) {
      info.phase = SPILLED;
      timer = 0;
    }
    return out;
  }

  /** How far from the bag's middle its mouth is, along `neck`. */
  function mouthHeight() {
    return (RB + NECK) * (1 - 0.28 * info.open);
  }

  /** How far the marbles in the bag reach from `c` along unit direction `d`. */
  function extent(c: Vector3, d: Vector3) {
    let best = 0;
    for (let i = 0; i < n; i++) {
      if (state[i] !== BAG) continue;
      const i3 = i * 3;
      const e = (x[i3] - c.x) * d.x + (x[i3 + 1] - c.y) * d.y + (x[i3 + 2] - c.z) * d.z + r[i];
      if (e > best) best = e;
    }
    return best;
  }

  function launch(i: number, c: Vector3, half: Vector3) {
    const i3 = i * 3;
    const ty = Math.min(c.y + RB - r[i] - 0.01, half.y - r[i]);
    const dy = Math.max(0, ty - x[i3 + 1]);
    // Up and out round the bag, over the top and down into the mouth: a true ballistic arc.
    hopHigh[i] = 0.4 * dy + 0.22;
    hopTime[i] = Math.sqrt((8 * hopHigh[i]) / G);
    hop[i] = 0;
    hopFrom[i3] = x[i3]; hopFrom[i3 + 1] = x[i3 + 1]; hopFrom[i3 + 2] = x[i3 + 2];
    let ox = x[i3] - c.x, oz = x[i3 + 2] - c.z;
    const d = Math.hypot(ox, oz);
    if (d < 0.04) { const a = random() * 6.2832; ox = Math.cos(a); oz = Math.sin(a); } else { ox /= d; oz /= d; }
    const swing = Math.max(0, RB + 2 * r[i] + 0.12 - d * 0.5) * Math.min(1, dy / 0.6);
    hopOut[i * 2] = ox * swing; hopOut[i * 2 + 1] = oz * swing;
    state[i] = HOP;
    floor[i] = 0;
    w[i3] = oz * 14; w[i3 + 1] = (random() - 0.5) * 8; w[i3 + 2] = -ox * 14;
  }

  /**
   * One physics step. `c` / `cv` / `spin` are the cube's body: where the bag is, how it moves and turns.
   */
  function step(dt: number, c: Vector3, cv: Vector3, spin: Vector3, half: Vector3) {
    pull.set(0, 0, 0);

    // ---- the bag: spilled, gathering, cinching ----
    if (info.phase === SPILLED) {
      timer += dt;
      if ((timer > 3 && info.maxLoose < 0.6) || timer > 5.5) {
        info.phase = GATHER;
        hopClock = 0.3;
        hopGap = 0.17;
      }
    } else if (info.phase === GATHER) {
      hopClock -= dt;
      let waiting = -1, best = Infinity, out = 0;
      for (let i = 0; i < n; i++) {
        if (state[i] === BAG) continue;
        out++;
        if (state[i] !== LOOSE) continue;
        const dx = x[i * 3] - c.x, dz = x[i * 3 + 2] - c.z;
        const d = dx * dx + dz * dz;
        if (d < best) { best = d; waiting = i; }
      }
      if (!out) {
        info.phase = CINCH;
        timer = 0;
      } else if (hopClock <= 0 && waiting >= 0) {
        launch(waiting, c, half);
        hopClock = hopGap;
        hopGap = Math.max(0.055, hopGap * 0.9);
      }
    } else if (info.phase === CINCH) {
      timer += dt;
      if (timer > 0.4) {
        info.phase = CLOSED;
        emit(CINCHED, c.x + neck.x * RB, c.y + neck.y * RB, c.z + neck.z * RB, 1, 0, false);
      }
    }
    const openTo = info.phase === SPILLED || info.phase === GATHER ? 1 : 0;
    info.open += (openTo - info.open) * (1 - Math.exp(-dt * (openTo ? 20 : 11)));

    // ---- move ----
    const drag = 1 - Math.exp(-dt * 1.6);
    const still = Math.exp(-dt * 4);
    const gathering = info.phase === GATHER;
    let bagged = 0, sx = 0, sy = 0, sz = 0, maxLoose = 0, rolling = 0;
    for (let i = 0; i < n; i++) {
      const i3 = i * 3, st = state[i];
      if (st === HOP) {
        // Flown, not simulated: the arc always ends in the mouth, wherever the bag has got to.
        hop[i] += dt / hopTime[i];
        const u = Math.min(1, hop[i]), bow = Math.sin(Math.PI * u);
        const ty = Math.min(c.y + RB - r[i] - 0.01, half.y - r[i]);
        const nx = hopFrom[i3] + (c.x - hopFrom[i3]) * u + hopOut[i * 2] * bow;
        const ny = hopFrom[i3 + 1] + (ty - hopFrom[i3 + 1]) * u + hopHigh[i] * 4 * u * (1 - u);
        const nz = hopFrom[i3 + 2] + (c.z - hopFrom[i3 + 2]) * u + hopOut[i * 2 + 1] * bow;
        v[i3] = (nx - x[i3]) / dt; v[i3 + 1] = (ny - x[i3 + 1]) / dt; v[i3 + 2] = (nz - x[i3 + 2]) / dt;
        if (u >= 1) {
          state[i] = BAG;
          emit(CATCH, nx, ny, nz, 1, r[i], true);
        }
      } else v[i3 + 1] -= G * dt;
      if (st === BAG) {
        // The net drags on everything it holds.
        // Packed glass does not creep, either: below a crawl it simply holds.
        const ux = cv.x - v[i3], uy = cv.y - v[i3 + 1], uz = cv.z - v[i3 + 2];
        const crawl = Math.hypot(ux, uy, uz);
        const hold = drag + (crawl < 0.3 ? 0.24 * Math.min(1, (0.3 - crawl) / 0.14) : 0);
        v[i3] += ux * hold; v[i3 + 1] += uy * hold; v[i3 + 2] += uz * hold;
        const calm = crawl < 0.3 ? still * 0.7 : still; // wedged among the others, it cannot turn either
        w[i3] *= calm; w[i3 + 1] *= calm; w[i3 + 2] *= calm;
        bagged++;
        sx += x[i3]; sy += x[i3 + 1]; sz += x[i3 + 2];
      } else if (st === LOOSE) {
        const dx = c.x - x[i3], dz = c.z - x[i3 + 2];
        const d = Math.hypot(dx, dz);
        if (gathering && d > 0.22) {
          // Called home: they roll in under the bag and wait their turn.
          v[i3] += (dx / d) * 2.6 * dt; v[i3 + 2] += (dz / d) * 2.6 * dt;
          v[i3] *= 1 - 1.1 * dt; v[i3 + 2] *= 1 - 1.1 * dt;
        }
        const sp = Math.hypot(v[i3], v[i3 + 1], v[i3 + 2]);
        if (sp > maxLoose) maxLoose = sp;
        if (floor[i]) rolling += Math.hypot(v[i3], v[i3 + 2]);
      }
      const sp2 = v[i3] * v[i3] + v[i3 + 1] * v[i3 + 1] + v[i3 + 2] * v[i3 + 2];
      if (sp2 > MAX_V * MAX_V) {
        const k = MAX_V / Math.sqrt(sp2);
        v[i3] *= k; v[i3 + 1] *= k; v[i3 + 2] *= k;
      }
      x[i3] += v[i3] * dt; x[i3 + 1] += v[i3 + 1] * dt; x[i3 + 2] += v[i3 + 2] * dt;
      floor[i] = 0;
      // Turn it by its spin.
      const wx = w[i3], wy = w[i3 + 1], wz = w[i3 + 2];
      if (wx * wx + wy * wy + wz * wz > 1e-6) {
        const i4 = i * 4, h = dt * 0.5;
        const qx = q[i4], qy = q[i4 + 1], qz = q[i4 + 2], qw = q[i4 + 3];
        let nx = qx + h * (wx * qw + wy * qz - wz * qy);
        let ny = qy + h * (wy * qw + wz * qx - wx * qz);
        let nz = qz + h * (wz * qw + wx * qy - wy * qx);
        let nw = qw - h * (wx * qx + wy * qy + wz * qz);
        const inv = 1 / Math.hypot(nx, ny, nz, nw);
        nx *= inv; ny *= inv; nz *= inv; nw *= inv;
        q[i4] = nx; q[i4 + 1] = ny; q[i4 + 2] = nz; q[i4 + 3] = nw;
      }
    }
    info.inBag = bagged;
    info.maxLoose = maxLoose;
    info.rolling = rolling;
    if (bagged) centroid.set(sx / bagged, sy / bagged, sz / bagged);
    else centroid.copy(c).addScaledVector(neck, -RB * 0.35);

    // ---- collide ----
    for (let it = 0; it < ITERATIONS; it++) {
      // Glass on glass.
      for (let a = 0; a < n; a++) {
        const sa = state[a];
        if (sa === HOP) continue;
        const a3 = a * 3, ra = r[a], wa = im[a];
        for (let b = a + 1; b < n; b++) {
          const sb = state[b];
          if (sb === HOP) continue;
          const b3 = b * 3;
          const dx = x[b3] - x[a3], dy = x[b3 + 1] - x[a3 + 1], dz = x[b3 + 2] - x[a3 + 2];
          const R = ra + r[b];
          const d2 = dx * dx + dy * dy + dz * dz;
          if (d2 >= R * R) continue;
          const d = Math.sqrt(d2);
          let nx = 0, ny = 1, nz = 0;
          if (d > 1e-6) { nx = dx / d; ny = dy / d; nz = dz / d; }
          const wb = im[b], ws = wa + wb;
          const push = ((R - d) * 0.95) / ws;
          x[a3] -= nx * push * wa; x[a3 + 1] -= ny * push * wa; x[a3 + 2] -= nz * push * wa;
          x[b3] += nx * push * wb; x[b3 + 1] += ny * push * wb; x[b3 + 2] += nz * push * wb;
          const rvx = v[b3] - v[a3], rvy = v[b3 + 1] - v[a3 + 1], rvz = v[b3 + 2] - v[a3 + 2];
          const vn = rvx * nx + rvy * ny + rvz * nz;
          if (vn >= 0) continue;
          const inside = sa === BAG && sb === BAG;
          const e = inside ? 0.04 : vn < -0.45 ? 0.8 : 0.15;
          const j = (-(1 + e) * vn) / ws;
          v[a3] -= nx * j * wa; v[a3 + 1] -= ny * j * wa; v[a3 + 2] -= nz * j * wa;
          v[b3] += nx * j * wb; v[b3 + 1] += ny * j * wb; v[b3 + 2] += nz * j * wb;
          if (it === 0 && vn < -0.55) {
            emit(CLACK, x[a3] + nx * ra, x[a3 + 1] + ny * ra, x[a3 + 2] + nz * ra, -vn, Math.max(ra, r[b]), sa === BAG || sb === BAG);
          }
          // Friction at the touching point turns sliding into spin.
          const rb = r[b];
          const ox = w[b3] * rb + w[a3] * ra, oy = w[b3 + 1] * rb + w[a3 + 1] * ra, oz = w[b3 + 2] * rb + w[a3 + 2] * ra;
          let tx = rvx - (oy * nz - oz * ny), ty = rvy - (oz * nx - ox * nz), tz = rvz - (ox * ny - oy * nx);
          const tn = tx * nx + ty * ny + tz * nz;
          tx -= nx * tn; ty -= ny * tn; tz -= nz * tn;
          const slip = Math.hypot(tx, ty, tz);
          // (Packed in the bag, the tremble of a settling pile is not allowed to wind them up.)
          if (slip < (inside ? 0.12 : 1e-5)) continue;
          tx /= slip; ty /= slip; tz /= slip;
          const jt = Math.min(0.22 * j, slip / (3.5 * ws));
          v[a3] += tx * jt * wa; v[a3 + 1] += ty * jt * wa; v[a3 + 2] += tz * jt * wa;
          v[b3] -= tx * jt * wb; v[b3 + 1] -= ty * jt * wb; v[b3 + 2] -= tz * jt * wb;
          const cx = ny * tz - nz * ty, cy = nz * tx - nx * tz, cz = nx * ty - ny * tx;
          const ka = (jt * 2.5 * wa) / ra, kb = (jt * 2.5 * wb) / rb;
          w[a3] += cx * ka; w[a3 + 1] += cy * ka; w[a3 + 2] += cz * ka;
          w[b3] += cx * kb; w[b3 + 1] += cy * kb; w[b3 + 2] += cz * kb;
        }
      }

      for (let i = 0; i < n; i++) {
        const i3 = i * 3, st = state[i], rad = r[i];
        const dx = x[i3] - c.x, dy = x[i3 + 1] - c.y, dz = x[i3 + 2] - c.z;
        const d = Math.hypot(dx, dy, dz);
        if (st === BAG) {
          // The net: soft, so a hard swing stretches it, but nothing gets through.
          const lim = RB - rad;
          if (d > lim && d > 1e-6) {
            const nx = dx / d, ny = dy / d, nz = dz / d;
            const back = Math.max((d - lim) * 0.5, d - lim - 0.07);
            x[i3] -= nx * back; x[i3 + 1] -= ny * back; x[i3 + 2] -= nz * back;
            const u = (v[i3] - cv.x) * nx + (v[i3 + 1] - cv.y) * ny + (v[i3 + 2] - cv.z) * nz;
            if (u > 0) {
              const m = 1 / im[i];
              const mine = bagMass / (bagMass + m), yours = m / (bagMass + m);
              v[i3] -= nx * u * mine; v[i3 + 1] -= ny * u * mine; v[i3 + 2] -= nz * u * mine;
              pull.x += nx * u * yours; pull.y += ny * u * yours; pull.z += nz * u * yours;
            }
          }
        } else if (st === LOOSE && d < CORE + rad && d > 1e-6) {
          // A loose marble against the slack bag.
          const nx = dx / d, ny = dy / d, nz = dz / d;
          const out = CORE + rad - d;
          x[i3] += nx * out; x[i3 + 1] += ny * out; x[i3 + 2] += nz * out;
          const u = (v[i3] - cv.x) * nx + (v[i3 + 1] - cv.y) * ny + (v[i3 + 2] - cv.z) * nz;
          if (u < 0) { v[i3] -= nx * u * 1.3; v[i3 + 1] -= ny * u * 1.3; v[i3 + 2] -= nz * u * 1.3; }
        }

        // The room.
        for (let a = 0; a < 3; a++) {
          const lim = half[AXES[a]] - rad;
          const p = x[i3 + a];
          if (p <= lim && p >= -lim) continue;
          const sd = p > 0 ? 1 : -1;
          x[i3 + a] = sd * lim;
          if (st === HOP) continue;
          const b = (a + 1) % 3, cc = (a + 2) % 3;
          const down = a === 1 && sd < 0;
          if (down && st === LOOSE) floor[i] = 1;
          const into = v[i3 + a] * sd;
          if (into <= 0) continue;
          const e = st === BAG ? 0.08 : into > 0.5 ? (down ? 0.52 : 0.6) : 0;
          v[i3 + a] = -e * into * sd;
          const jn = (1 + e) * into;
          if (it === 0 && into > 0.7 && st === LOOSE) {
            const ev = emit(BOUNCE, x[i3], x[i3 + 1], x[i3 + 2], into, rad, false);
            if (ev) {
              ev.front = a === 2 && sd > 0;
              ev.axis = a; ev.side = sd;
              if (a === 0) ev.x = sd * half.x; else if (a === 1) ev.y = sd * half.y; else ev.z = sd * half.z;
            }
          }
          // Grip: the touching point's slide becomes roll. (Contact offset = sd · rad along a.)
          const sb = v[i3 + b] + sd * rad * w[i3 + cc];
          const sc = v[i3 + cc] - sd * rad * w[i3 + b];
          const slip = Math.hypot(sb, sc);
          if (slip > 1e-5) {
            const jt = Math.min((st === BAG ? 0.25 : 0.6) * jn, slip / 3.5) / slip;
            v[i3 + b] -= sb * jt; v[i3 + cc] -= sc * jt;
            w[i3 + cc] -= (sd * sb * jt * 2.5) / rad;
            w[i3 + b] += (sd * sc * jt * 2.5) / rad;
          }
          if (down && st === LOOSE && it === 0) {
            // Rolling resistance, and rest.
            const k = 1 - 0.55 * dt;
            v[i3] *= k; v[i3 + 2] *= k;
            w[i3] *= k; w[i3 + 1] *= 1 - 3 * dt; w[i3 + 2] *= k;
            if (v[i3] * v[i3] + v[i3 + 2] * v[i3 + 2] < 0.0012 && !gathering) {
              v[i3] *= 0.9; v[i3 + 2] *= 0.9; w[i3] *= 0.9; w[i3 + 2] *= 0.9;
            }
          }
        }
      }
    }

    // What the marbles weigh is carried by whoever holds the bag: only the shifting of it is felt.
    weight += (pull.y - weight) * Math.min(1, dt * 2.2);
    pull.y -= weight;

    // ---- the neck trails away from the pile ----
    if (bagged) {
      tv.subVectors(c, centroid).multiplyScalar(2.6 / RB);
      tv.y += 0.55;
    } else tv.set(-cv.x * 0.25, 1 - cv.y * 0.25, -cv.z * 0.25);
    if (tv.lengthSq() < 1e-6) tv.set(0, 1, 0);
    neck.addScaledVector(tv.normalize().sub(neck), 1 - Math.exp(-dt * 9)).normalize();
    // The net turns with the body about its own axis, and keeps a frame around the neck.
    const twist = spin.dot(neck) * dt;
    tu.crossVectors(neck, side);
    side.multiplyScalar(Math.cos(twist)).addScaledVector(tu, Math.sin(twist));
    side.addScaledVector(neck, -side.dot(neck));
    if (side.lengthSq() < 1e-6) side.set(neck.y, neck.z, neck.x).addScaledVector(neck, -side.dot(neck));
    side.normalize();

    // ---- the drawstring's two loose ends ----
    // (A burst mouth hangs lower and wider: see mouthHeight.)
    const mh = mouthHeight();
    const ax = c.x + neck.x * mh, ay = c.y + neck.y * mh, az = c.z + neck.z * mh;
    const g2 = 7 * dt * dt;
    const girth = bagged ? RB * 0.88 * Math.min(1, 0.35 + bagged / (n * 0.9)) : 0.05;
    const cx = centroid.x - ax, cy = centroid.y - ay, cz = centroid.z - az;
    const cl2 = Math.max(1e-4, cx * cx + cy * cy + cz * cz);
    for (let s = 0; s < ROPES; s++) {
      const base = s * ROPE_NODES * 3;
      for (let k = 1; k < ROPE_NODES; k++) {
        const i = base + k * 3;
        const nx = rope[i] + (rope[i] - ropePrev[i]) * 0.985;
        const ny = rope[i + 1] + (rope[i + 1] - ropePrev[i + 1]) * 0.985 - g2;
        const nz = rope[i + 2] + (rope[i + 2] - ropePrev[i + 2]) * 0.985;
        ropePrev[i] = rope[i]; ropePrev[i + 1] = rope[i + 1]; ropePrev[i + 2] = rope[i + 2];
        rope[i] = nx; rope[i + 1] = ny; rope[i + 2] = nz;
      }
      const off = (s ? 1 : -1) * (0.02 + 0.07 * info.open);
      for (let it = 0; it < 3; it++) {
        rope[base] = ax + side.x * off; rope[base + 1] = ay + side.y * off; rope[base + 2] = az + side.z * off;
        for (let a = 0; a < 3; a++) rope[base + a] = Math.max(-half[AXES[a]] + 0.008, Math.min(half[AXES[a]] - 0.008, rope[base + a]));
        for (let k = 0; k < ROPE_NODES - 1; k++) {
          const i = base + k * 3, j = i + 3;
          const dx = rope[j] - rope[i], dy = rope[j + 1] - rope[i + 1], dz = rope[j + 2] - rope[i + 2];
          const d = Math.hypot(dx, dy, dz);
          if (d < 1e-7) continue;
          const f = (d - ROPE_SEG) / d, wi = k === 0 ? 0 : 0.5, wj = 1 - wi;
          rope[i] += dx * f * wi; rope[i + 1] += dy * f * wi; rope[i + 2] += dz * f * wi;
          rope[j] -= dx * f * wj; rope[j + 1] -= dy * f * wj; rope[j + 2] -= dz * f * wj;
        }
        for (let k = 1; k < ROPE_NODES; k++) {
          const i = base + k * 3;
          // It lies on the bag, not in it: outside the pile, and outside the net drawn up to the neck.
          const dx = rope[i] - centroid.x, dy = rope[i + 1] - centroid.y, dz = rope[i + 2] - centroid.z;
          const d = Math.hypot(dx, dy, dz);
          if (d < girth && d > 1e-6) {
            const f = (girth - d) / d;
            rope[i] += dx * f; rope[i + 1] += dy * f; rope[i + 2] += dz * f;
          }
          const t = ((rope[i] - ax) * cx + (rope[i + 1] - ay) * cy + (rope[i + 2] - az) * cz) / cl2;
          if (t > 0 && t < 1) {
            const rx = rope[i] - ax - cx * t, ry = rope[i + 1] - ay - cy * t, rz = rope[i + 2] - az - cz * t;
            const rd = Math.hypot(rx, ry, rz), cone = girth * 0.75 * Math.min(1, t / 0.55) + 0.016;
            if (rd < cone && rd > 1e-6) {
              const f = (cone - rd) / rd;
              rope[i] += rx * f; rope[i + 1] += ry * f; rope[i + 2] += rz * f;
            }
          }
          // … and stays in the room.
          for (let a = 0; a < 3; a++) {
            const lim = half[AXES[a]] - 0.008;
            if (rope[i + a] > lim) rope[i + a] = lim; else if (rope[i + a] < -lim) rope[i + a] = -lim;
          }
        }
      }
    }
  }

  return {
    count: n, x, v, w, q, r, im, look, state, floor, rope, pull, neck, side, centroid, events, info,
    reset, step, burst, extent, mouthHeight,
  };
}

export type MarbleSim = ReturnType<typeof marbleSim>;
