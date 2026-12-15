// The colony of the Beehive skin, and the shape of the hive they live on. Pure maths, no rendering:
// node can run it (scripts/test-soft-cube.mjs).
//
// Most of the colony is INSIDE the hive, where nobody can see it. Some walk the straw, a few forage
// in lazy loops. Knock the hive and the walkers are thrown off with the speed it had, and the rest
// pour out of the flight hole and out of any fresh break in a jet that then spreads. In the air they
// are one cloud: they chase the hive, stretch into a tail behind it when it is thrown, and ball
// round it when it stops. As the anger drains they stream back in through the hole, or land in a
// beard round it and walk in.
import { Matrix4, Vector3 } from 'three';

// ---- the hive: a coiled straw skep, a surface of revolution about y, room units ----
export const HIVE_TOP = 0.45, HIVE_BOTTOM = -0.45;
const WAIST = -0.1, RMAX = 0.4;
const TAU = Math.PI * 2;

/** Radius at local height y, before coils, lumps and breaks. */
export function hiveRadius(y: number) {
  const t = y > WAIST ? (y - WAIST) / (HIVE_TOP - WAIST) : (WAIST - y) / (WAIST - HIVE_BOTTOM);
  if (t >= 1) return 0;
  return RMAX * Math.sqrt(1 - Math.pow(t, y > WAIST ? 2.2 : 3.6));
}

/** One turn of the straw rope, and how proud it stands. */
export const COIL = 0.082, COIL_R = 0.02;

/** What the coils and the lumps of an old skep add to the radius at an angle and height. */
export function hiveRelief(th: number, y: number) {
  const e = Math.min(1, Math.max(0, hiveRadius(y) / 0.13)), body = e * e * (3 - 2 * e); // fades out at the crown and under the skirt
  const turn = (y - HIVE_BOTTOM) / COIL + th / TAU, f = turn - Math.floor(turn);
  const rope = Math.sqrt(Math.max(0, 1 - (2 * f - 1) * (2 * f - 1)));
  return body * (COIL_R * (rope - 0.7) * (0.85 + 0.3 * Math.sin(th * 2 + y * 9))
    + 0.016 * Math.sin(3 * th + y * 7) + 0.011 * Math.sin(5 * th - y * 13 + 1) + 0.008 * Math.sin(2 * th + 1.3 + y * 3));
}

/** A point on the shell (`proud` of it) and the outward normal there, in the hive's own space. Returns the profile's slope. */
export function hivePoint(th: number, y: number, proud: number, point: Vector3, normal: Vector3) {
  const r = hiveRadius(y) + hiveRelief(th, y) + proud;
  const slope = (hiveRadius(y + 0.008) - hiveRadius(y - 0.008)) / 0.016;
  const c = Math.cos(th), s = Math.sin(th);
  // An old skep sits a little crooked.
  point.set(r * c + 0.035 * y * y, y, r * s - 0.02 * y);
  normal.set(c, -slope, s).normalize();
  return slope;
}

/** The flight hole: angle about y, and height. */
export const HOLE_TH = Math.PI / 2 + 1.2, HOLE_Y = -0.27;

export const CRAWL = 0, FLY = 1, LAND = 2, INSIDE = 3;
/** Ways out of the hive: port 0 is the flight hole, the rest are breaks in the shell. */
export const PORTS = 7;
const WALKERS = 0.3; // the share of a big colony that is out on the straw when all is quiet
const wrap = (x: number) => x - TAU * Math.round(x / TAU);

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
  const goal = new Int8Array(count); // walking: -1 wandering, else the port it is making for
  const stay = new Float32Array(count); // seconds it will hang about that port before going in / wandering off
  const enter = new Uint8Array(count); // landing: 1 flies straight in through the hole, 0 lands on the straw
  const jet = new Float32Array(count); // seconds left of being shot out of a port, before it starts to steer
  const jit = new Float32Array(count * 3), jitT = new Float32Array(count);
  const orbit = new Float32Array(count), turn = new Float32Array(count), lift = new Float32Array(count);
  const keen = new Float32Array(count), lag = new Float32Array(count);
  const portTh = new Float32Array(PORTS), portY = new Float32Array(PORTS), portW = new Float32Array(PORTS);
  portTh[0] = HOLE_TH; portY[0] = HOLE_Y; portW[0] = 1;
  const state = {
    anger: 0, flying: 0, crawling: 0, inside: 0,
    /** Middle of the bees in the air (the hive when there are none), and how fast they are going. */
    centre: new Vector3(), drift: new Vector3(),
    /** The point the cloud follows: it trails the hive, so a thrown hive leaves the swarm behind. */
    chase: new Vector3(),
    /** Bees that came out of a port since this was last cleared: the skin's to read and zero. */
    poured: 0,
  };
  const a = new Vector3(), b = new Vector3(), n = new Vector3(), t = new Vector3();
  const ROOMY = new Vector3(9, 9, 9);
  // A small colony (a low quality tier) puts more of itself outside, so the hive never looks deserted.
  const share = Math.max(WALKERS, Math.min(0.6, 190 / count));
  let budget = 0, walkOut = 0, chased = false;
  const gauss = () => random() + random() + random() - 1.5;

  for (let i = 0; i < count; i++) {
    orbit[i] = 0.47 + 0.36 * random() * random();
    turn[i] = (random() < 0.5 ? -1 : 1) * (0.6 + random());
    lift[i] = random() * 2 - 1;
    keen[i] = 0.65 + 0.9 * random();
    lag[i] = random() * random();
    goal[i] = -1;
    up[i * 3 + 1] = 1; fwd[i * 3] = 1;
  }

  /** A place on the straw: local point into `a`, outward normal into `n`. */
  function surface(angle: number, y: number, proud: number) {
    return hivePoint(angle, y, proud, a, n);
  }
  /** A walker's place on the hive: local point into `a`, outward normal into `n`, heading into `t`. */
  function perch(i: number) {
    const slope = surface(th[i], hy[i], 0.011);
    const c = Math.cos(th[i]), s = Math.sin(th[i]), ch = Math.cos(hd[i]), sh = Math.sin(hd[i]);
    t.set(-s * ch + c * slope * sh, sh, c * ch + s * slope * sh).normalize();
  }
  function wander(i: number) {
    th[i] = random() * TAU; hy[i] = -0.36 + random() * 0.74; hd[i] = random() * TAU;
    goal[i] = -1; stay[i] = 0; timer[i] = random() * 5;
  }

  /** Open, move or (weight 0) close a way out. Port 0, the flight hole, cannot be changed. */
  function setPort(index: number, angle: number, y: number, weight: number) {
    if (index < 1 || index >= PORTS) return;
    portTh[index] = angle; portY[index] = Math.min(0.39, Math.max(-0.37, y)); portW[index] = Math.max(0, weight);
  }
  function pickPort() {
    let total = 0;
    for (let k = 0; k < PORTS; k++) total += portW[k];
    let r = random() * total;
    for (let k = 0; k < PORTS; k++) { r -= portW[k]; if (r <= 0 && portW[k] > 0) return k; }
    return 0;
  }

  function takeOff(i: number, hiveVel: Vector3, kick: number, matrix: Matrix4) {
    perch(i);
    n.transformDirection(matrix);
    const k = i * 3;
    v[k] = hiveVel.x * (0.35 + 0.65 * random()) + n.x * kick + (random() - 0.5) * kick;
    v[k + 1] = hiveVel.y * (0.35 + 0.65 * random()) + n.y * kick + (random() - 0.5) * kick;
    v[k + 2] = hiveVel.z * (0.35 + 0.65 * random()) + n.z * kick + (random() - 0.5) * kick;
    mode[i] = FLY; jet[i] = 0; goal[i] = -1; stay[i] = 0;
    timer[i] = 1.5 + random() * 5;
  }
  /** One from inside, shot out of a port along its normal. */
  function pour(i: number, port: number, hiveVel: Vector3, matrix: Matrix4, calm: boolean) {
    surface(portTh[port], portY[port], 0.01);
    a.applyMatrix4(matrix);
    n.transformDirection(matrix);
    const k = i * 3, anger = state.anger;
    const speed = (calm ? 0.5 : 0.7 + 2.1 * anger) * (0.7 + 0.6 * random()), spread = 0.16 + 0.2 * random();
    b.set(gauss(), gauss(), gauss()).multiplyScalar(spread).add(n).normalize();
    p[k] = a.x + (random() - 0.5) * 0.03; p[k + 1] = a.y + (random() - 0.5) * 0.03; p[k + 2] = a.z + (random() - 0.5) * 0.03;
    v[k] = hiveVel.x * 0.5 + b.x * speed; v[k + 1] = hiveVel.y * 0.5 + b.y * speed; v[k + 2] = hiveVel.z * 0.5 + b.z * speed;
    fwd[k] = b.x; fwd[k + 1] = b.y; fwd[k + 2] = b.z;
    up[k] = 0; up[k + 1] = 1; up[k + 2] = 0;
    mode[i] = FLY; wing[i] = 1;
    jet[i] = 0.1 + 0.22 * random() * (0.4 + anger);
    timer[i] = 1.5 + random() * 5;
    state.poured++;
  }

  /** The hive took a knock. strength 0..1; `hiveVel` is how it was moving when it was stopped. */
  function disturb(strength: number, hiveVel: Vector3, matrix: Matrix4) {
    state.anger = Math.min(1, state.anger + strength);
    // The ones inside heard it too: a burst comes straight out, the rest follow as the anger says.
    budget += count * 0.07 * strength;
    for (let i = 0; i < count; i++) {
      if (mode[i] === INSIDE) continue;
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
    for (let i = 0; i < count; i++) {
      wing[i] = 0; jet[i] = 0;
      if (random() < share) { mode[i] = CRAWL; wander(i); }
      else { mode[i] = INSIDE; timer[i] = random() * 4; }
    }
    state.anger = 0; budget = 0; walkOut = 0; chased = false;
    step(1 / 120, matrix, b.set(0, 0, 0), ROOMY, true);
  }

  function step(dt: number, matrix: Matrix4, hiveVel: Vector3, half: Vector3, calm: boolean) {
    state.anger *= Math.exp(-dt * 0.2);
    const anger = state.anger;
    const hx = matrix.elements[12], hyy = matrix.elements[13], hz = matrix.elements[14];
    // The cloud's own centre runs after the hive and never quite keeps up with a throw.
    const chase = state.chase;
    if (!chased) { chase.set(hx, hyy, hz); chased = true; }
    chase.x += (hx - chase.x) * (1 - Math.exp(-dt * 3.2)); chase.y += (hyy - chase.y) * (1 - Math.exp(-dt * 3.2)); chase.z += (hz - chase.z) * (1 - Math.exp(-dt * 3.2));
    const far = Math.hypot(chase.x - hx, chase.y - hyy, chase.z - hz);
    if (far > 1.3) { const c = 1.3 / far; chase.set(hx + (chase.x - hx) * c, hyy + (chase.y - hyy) * c, hz + (chase.z - hz) * c); }

    let flying = 0, crawling = 0, inside = 0, loitering = 0;
    for (let i = 0; i < count; i++) {
      if (mode[i] === CRAWL) { crawling++; if (stay[i] > 0) loitering++; }
      else if (mode[i] === INSIDE) inside++;
      else flying++;
    }
    // How many should be in the air: a handful of foragers, or everybody.
    const wanted = count * Math.min(1, (calm ? 0.035 : 0.07) + 1.5 * Math.max(0, anger - 0.04));
    const walkers = count * share * (1 - 0.6 * Math.min(1, anger * 2));
    // Those inside come out as fast as the shortfall says: a trickle of foragers, or a torrent.
    budget = Math.min(count * 0.2, budget + Math.min(count * 0.75, Math.max(0, wanted - flying) * 5) * dt);
    walkOut = Math.min(3, walkOut + (crawling - loitering < walkers ? 0.03 * count : 0.004 * count) * dt);
    const drag = Math.exp(-dt * 1.9), cruise = (calm ? 0.5 : 0.85) + 2.4 * anger;
    const mvx = state.drift.x, mvy = state.drift.y, mvz = state.drift.z;
    const herd = Math.min(1, Math.hypot(mvx, mvy, mvz) / 1.2) * 2.2;
    let cx = 0, cy = 0, cz = 0, sx = 0, sy = 0, sz = 0;

    for (let i = 0; i < count; i++) {
      const k = i * 3;
      if (mode[i] === INSIDE) {
        if (budget >= 1) { budget--; inside--; flying++; pour(i, pickPort(), hiveVel, matrix, calm); }
        else if (walkOut >= 1 && (timer[i] -= dt) <= 0) {
          // Walks out of the hole to take a turn on the straw.
          walkOut--; inside--; crawling++;
          mode[i] = CRAWL; th[i] = HOLE_TH + (random() - 0.5) * 0.1; hy[i] = HOLE_Y + (random() - 0.5) * 0.03; hd[i] = random() * TAU;
          goal[i] = -1; stay[i] = 0; timer[i] = 2 + random() * 6; wing[i] = 0;
        } else if (timer[i] <= 0) timer[i] = random() * 4;
        if (mode[i] === INSIDE) {
          // Kept at the hole so that nothing downstream ever reads a stale position.
          p[k] = hx; p[k + 1] = hyy; p[k + 2] = hz; v[k] = v[k + 1] = v[k + 2] = 0;
          continue;
        }
      }
      if (mode[i] === CRAWL) {
        // Walk: a wandering heading over the straw, turning back at the crown and the skirt.
        let pace = (0.05 + 0.22 * anger) * (calm ? 0.5 : 1);
        const port = goal[i];
        if (port >= 0) {
          // Making for a port: the hole to go home, a break to help mend it.
          const R = Math.max(0.12, hiveRadius(hy[i]));
          const du = wrap(portTh[port] - th[i]) * R, dv = portY[port] - hy[i], gap = Math.hypot(du, dv);
          const hang = stay[i] > 0;
          if (hang) stay[i] -= dt;
          if (gap > (hang ? 0.1 + 0.12 * ((i % 7) / 7) : 0.03)) {
            const want = Math.atan2(dv, du);
            hd[i] += wrap(want - hd[i]) * Math.min(1, dt * 5) + (random() - 0.5) * dt * 5;
            pace = Math.max(pace, calm ? 0.06 : 0.1);
          } else if (!hang) {
            if (port === 0) { mode[i] = INSIDE; timer[i] = 2 + random() * 8; crawling--; inside++; continue; }
            goal[i] = -1;
          } else { hd[i] += (random() - 0.5) * dt * 9; pace *= 0.35; }
          if (port > 0 && (portW[port] <= 0 || anger > 0.5)) { goal[i] = -1; stay[i] = 0; }
        } else hd[i] += (random() - 0.5) * dt * 9;
        th[i] += (Math.cos(hd[i]) * pace * dt) / Math.max(0.12, hiveRadius(hy[i]));
        hy[i] += Math.sin(hd[i]) * pace * dt;
        if (hy[i] > 0.39) { hy[i] = 0.39; hd[i] = -Math.abs(hd[i] % TAU); }
        if (hy[i] < -0.37) { hy[i] = -0.37; hd[i] = Math.abs(hd[i] % TAU); }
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
          if (flying < wanted && random() < 0.5) { takeOff(i, hiveVel, 0.35 + anger, matrix); flying++; crawling--; }
          else if (goal[i] < 0) {
            const mend = 1 + ((random() * (PORTS - 1)) | 0);
            if (anger < 0.2 && portW[mend] > 0 && random() < 0.3) { goal[i] = mend; stay[i] = 5 + random() * 9; }
            else if (crawling - loitering > walkers) { goal[i] = 0; stay[i] = 0; } // too many out: this one goes in
          }
        }
        continue;
      }

      wing[i] = Math.min(1, wing[i] + dt * 12);
      let ax = 0, ay = 0, az = 0, limit = cruise;
      const dx = hx - p[k], dy = hyy - p[k + 1], dz = hz - p[k + 2];
      const d = Math.hypot(dx, dy, dz) || 1e-6;
      if (jet[i] > 0) {
        // Still being squirted out: no steering yet, hardly any drag.
        jet[i] -= dt;
        limit = 9;
        const keep = Math.exp(dt * 1.5);
        v[k] *= keep; v[k + 1] *= keep; v[k + 2] *= keep;
      } else if (mode[i] === LAND) {
        // Home. Either straight in through the hole, or onto the straw beside it.
        if (enter[i]) surface(HOLE_TH, HOLE_Y, 0.012); else { perch(i); a.addScaledVector(n, 0.012); }
        a.applyMatrix4(matrix);
        n.transformDirection(matrix);
        const gx = a.x - p[k], gy = a.y - p[k + 1], gz = a.z - p[k + 2];
        const gap = Math.hypot(gx, gy, gz);
        if (gap < 0.04) {
          flying--;
          if (enter[i]) { mode[i] = INSIDE; inside++; timer[i] = 2 + random() * 8; }
          else { mode[i] = CRAWL; crawling++; loitering++; timer[i] = 2 + random() * 6; }
          continue;
        }
        const side = -(dx * n.x + dy * n.y + dz * n.z) / d; // 1 when it is right in front of its landing place
        let tx: number, ty: number, tz: number;
        if (side < 0.25 && gap > 0.25) {
          // On the wrong side of the hive: go round it, not through it.
          tx = -dx / d + n.x * 0.9; ty = -dy / d + n.y * 0.9 + 0.2; tz = -dz / d + n.z * 0.9;
          const m = 0.7 / (Math.hypot(tx, ty, tz) || 1);
          tx = hx + tx * m - p[k]; ty = hyy + ty * m - p[k + 1]; tz = hz + tz * m - p[k + 2];
        } else {
          // Line up on the way in, so they arrive down the axis of the hole in a stream.
          const out = Math.min(0.2, gap * 0.55);
          tx = gx + n.x * out; ty = gy + n.y * out; tz = gz + n.z * out;
        }
        const pull = 16 + 30 * Math.min(1, timer[i] < 0 ? -timer[i] * 0.4 : 0); // gets insistent if it keeps missing
        ax = tx * pull - v[k] * 4; ay = ty * pull - v[k + 1] * 4; az = tz * pull - v[k + 2] * 4;
        limit = Math.max(cruise, 2.2);
        timer[i] -= dt;
        if (anger > 0.3) { mode[i] = FLY; timer[i] = 1 + random() * 4; }
      } else {
        // In the air: one of a cloud that follows the hive, each on its own orbit with a bee's zig-zag on top.
        const tx = dx + (chase.x - hx) * lag[i], ty = dy + (chase.y - hyy) * lag[i], tz = dz + (chase.z - hz) * lag[i];
        const td = Math.hypot(tx, ty, tz) || 1e-6;
        const ring = orbit[i] * (1 + 0.14 * anger), off = td - ring;
        // Left behind: sprint. The keen ones get there first, which is what draws the cloud out into a tail.
        const hold = off > 0 ? Math.min(off * 16, 7 + 9 * anger) * keen[i] : off * 9;
        ax = (tx / td) * hold; ay = (ty / td) * hold + lift[i] * 0.5; az = (tz / td) * hold;
        limit = cruise + (1 + 1.3 * anger) * keen[i] * Math.min(1, Math.max(0, off) / 0.7);
        // Swirl about the vertical, each bee its own way round.
        const swirl = turn[i] * (1.4 + 3 * anger) / (1 + Math.max(0, off) * 3);
        ax += (-tz / td) * swirl; az += (tx / td) * swirl;
        // Go the way the rest are going.
        ax += (mvx - v[k]) * herd; ay += (mvy - v[k + 1]) * herd; az += (mvz - v[k + 2]) * herd;
        jitT[i] -= dt;
        if (jitT[i] <= 0) {
          jitT[i] = 0.06 + random() * (0.3 - 0.18 * anger);
          jit[k] = random() * 2 - 1; jit[k + 1] = random() * 2 - 1; jit[k + 2] = random() * 2 - 1;
        }
        const dart = (calm ? 1.2 : 3) + 4.5 * anger;
        ax += jit[k] * dart; ay += jit[k + 1] * dart; az += jit[k + 2] * dart;
        timer[i] -= dt;
        if (timer[i] <= 0) {
          timer[i] = 0.5 + random() * 3;
          if (flying > wanted && anger < 0.3) {
            mode[i] = LAND;
            enter[i] = random() < 0.55 ? 1 : 0;
            if (!enter[i]) {
              // The beard: they pile up on the straw round the hole, and walk in when there is room.
              th[i] = HOLE_TH + gauss() * 0.75; hy[i] = Math.min(0.3, Math.max(-0.36, HOLE_Y + 0.07 + gauss() * 0.2)); hd[i] = random() * TAU;
              goal[i] = 0; stay[i] = 3 + random() * 14;
            }
          }
        }
      }
      // Never through the hive itself.
      if (d < 0.5 && mode[i] === FLY && jet[i] <= 0) { const out = (0.5 - d) * 60 / d; ax -= dx * out; ay -= dy * out; az -= dz * out; }
      v[k] = (v[k] + ax * dt) * drag; v[k + 1] = (v[k + 1] + ay * dt) * drag; v[k + 2] = (v[k + 2] + az * dt) * drag;
      const speed = Math.hypot(v[k], v[k + 1], v[k + 2]);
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
      sx += v[k]; sy += v[k + 1]; sz += v[k + 2];
    }
    state.flying = Math.max(0, flying); state.crawling = Math.max(0, crawling); state.inside = Math.max(0, inside);
    if (flying > 0) { state.centre.set(cx / flying, cy / flying, cz / flying); state.drift.set(sx / flying, sy / flying, sz / flying); }
    else { state.centre.set(hx, hyy, hz); state.drift.set(0, 0, 0); }
  }

  return { count, p, v, fwd, up, mode, wing, state, step, disturb, settle, setPort };
}

export type BeeSim = ReturnType<typeof beeSim>;
