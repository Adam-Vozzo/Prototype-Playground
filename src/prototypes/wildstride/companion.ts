type Ground = {
  height: (x: number, z: number) => number;
  walkable?: (x: number, z: number) => boolean;
};
type Point = { x: number; z: number };
const { atan2, sin, cos, PI, hypot, min, max, exp } = Math;
const clamp = (n: number, bound: number) => min(bound, max(-bound, n));

const damp = (a: number, b: number, rate: number, dt: number) => a + (b - a) * (1 - exp(-rate * dt));

// The wolf mesh faces -Z, while the ranger heading here points along +Z.
// Keep one follower alive for the whole world, independent of camera and task.
export function makeCompanion(ground: Ground) {
  const m = {
    x: 0,
    y: 0,
    z: 0,
    yaw: 0,
    pitch: 0,
    roll: 0,
    speed: 0,
    distance: 0,
    stride: 0,
    gait: 0,
    trot: 0,
    stepLength: 0.14,
    forward: 0,
    lateral: 0,
    pivot: 0,
    look: 0,
    resting: false,
  };
  const trail: Point[] = [];
  let last: Point | undefined;
  let sideX = 0,
    sideZ = 0,
    idle = 0,
    stopped = true,
    turning = 1,
    singleFile = 0;

  function clear(x: number, z: number, tx: number, tz: number, single = false) {
    if (!ground.walkable) return true;
    const n = max(1, Math.ceil(hypot(tx - x, tz - z) / (single ? 0.04 : 0.15)));
    // Probe a paw's width to either side. A diagonal can otherwise graze a
    // tree even though the centre of each sampled step appears clear.
    const offsetX = ((tz - z) * 0.5) / n,
      offsetZ = ((x - tx) * 0.5) / n;
    for (let i = 1; i <= n; i++) {
      const u = x + ((tx - x) * i) / n,
        v = z + ((tz - z) * i) / n;
      if (!ground.walkable(u, v)) return false;
      if (
        !single &&
        i < n &&
        (!ground.walkable(u + offsetX, v + offsetZ) || !ground.walkable(u - offsetX, v - offsetZ))
      )
        return false;
    }
    return true;
  }

  function slope(dt: number, first = false) {
    const { x, z, yaw } = m;
    const dx = sin(yaw),
      dz = cos(yaw);
    const h = (l: number, f: number) => ground.height(x + l * dz - f * dx, z - l * dx - f * dz);
    const pitch = clamp(atan2(h(0, 0.23) - h(0, -0.23), 0.46), 0.55);
    const roll = clamp(atan2(h(0.12, 0) - h(-0.12, 0), 0.24), 0.37);
    m.pitch = first ? pitch : damp(m.pitch, pitch, 16, dt);
    m.roll = first ? roll : damp(m.roll, roll, 14, dt);
    m.y = ground.height(x, z);
  }

  function spawn(x: number, z: number, yaw: number) {
    m.yaw = yaw + PI;
    for (let i = 0; i < 16; i++) {
      const direction = yaw + (Math.floor(i / 2) * PI) / 8 + (i % 2 ? PI : 0);
      sideX = -cos(direction);
      sideZ = sin(direction);
      m.x = x + sideX;
      m.z = z + sideZ;
      if (clear(x, z, m.x, m.z)) break;
      m.x = x;
      m.z = z;
    }
    last = { x, z };
    trail.push(last);
    slope(0, true);
  }

  // On an open stretch he trots beside the ranger. Keep his side in world
  // space on a reversal. Turning to look at a tree never swaps the two hips.
  function steer(x: number, z: number, dx: number, dz: number, dt: number) {
    const oldX = m.x,
      oldZ = m.z;
    const motion = hypot(dx, dz);
    if (motion > 1e-6) {
      const cross = dz * sideX - dx * sideZ;
      // On a head-on start either side is equally near. Pick the one
      // that takes Moss forward instead of letting roundoff pick a reversal.
      const prefer = Math.abs(cross) < 1e-6 * motion ? dx * cos(m.yaw) - dz * sin(m.yaw) : cross;
      const weight = (prefer < 0 ? -1 : 1) / motion;
      const angle = atan2(sideX, sideZ);
      const delta = atan2(dz * weight, -dx * weight) - angle;
      const bearing = angle + atan2(sin(delta), cos(delta)) * (1 - exp(-motion * 2.3));
      sideX = sin(bearing);
      sideZ = cos(bearing);
    }
    const dist = hypot(x - m.x, z - m.z);
    const open = clear(m.x, m.z, x, z);
    let tx = x + sideX,
      tz = z + sideZ,
      stop = 0.1;
    const tail = trail.at(-1)!;
    if (hypot(tail.x - x, tail.z - z) > 0.1 && (!ground.walkable || ground.walkable(x, z))) {
      if (trail.length === 160) trail.shift();
      trail.push({ x, z });
    }
    if (open) {
      if (!clear(x, z, tx, tz) || !clear(m.x, m.z, tx, tz)) singleFile = 0.24;
      else singleFile = max(0, singleFile - dt);
      if (singleFile > 0) {
        tx = x;
        tz = z;
        stop = 0.91;
      }
    } else {
      singleFile = 0.24;
      // Cut corners only where the ground is clear. A breadcrumb at the
      // corner lets him take the same narrow pass the ranger just walked.
      tx = m.x;
      tz = m.z;
      for (let i = trail.length - 1; i >= 0; --i) {
        const q = trail[i];
        if (!clear(m.x, m.z, q.x, q.z, true)) continue;
        // Aim slightly beyond a reached corner so the avoidance step can
        // round an obstacle rather than idling next to its tangent.
        const aim = hypot(q.x - m.x, q.z - m.z) < 0.24 ? trail[min(i + 3, trail.length - 1)] : q;
        tx = aim.x;
        tz = aim.z;
        break;
      }
      stop = 0;
    }
    const range = hypot(tx - m.x, tz - m.z);
    // Different start and stop thresholds avoid repeatedly starting one step
    // as the ranger comes to a halt or the preferred side becomes obstructed.
    if (stopped && range > stop + (open ? 0.24 : 0.035)) stopped = false;
    if (range < stop + 0.035 && m.speed < 0.23) stopped = true;
    const aim =
      stopped && idle > 0.32 && dist > 0.35
        ? atan2(m.x - x, m.z - z)
        : !stopped && range > 0.015
          ? atan2(m.x - tx, m.z - tz)
          : m.yaw;
    let delta = atan2(sin(aim - m.yaw), cos(aim - m.yaw));
    // When the ranger stops working, look with the head first. Only
    // shuffle the feet if he is beyond a comfortable glance.
    const glance = stopped && idle > 0.32 ? clamp(delta, 0.72) : 0;
    delta -= glance;
    m.look = damp(m.look, glance, 8, dt);
    // Commit to one turn through the +/-pi seam, even on a noisy reversal.
    if (Math.abs(delta) > PI - 0.15) delta = turning * Math.abs(delta);
    if (Math.abs(delta) > 0.1) turning = Math.sign(delta);
    const turn = clamp(delta * (1 - exp(-(stopped ? 6 : 11) * dt)), (stopped ? 2.6 : 4.6) * dt);
    m.yaw += turn;
    const desired = stopped ? 0 : min(4.6, max(0, range - stop) * 5.1) * max(0, cos(delta));
    const speed = m.speed + clamp(desired - m.speed, (desired > m.speed ? 9 : 15) * dt);
    let step = min(speed * dt, max(0, range - stop));
    if (step > 0) {
      const u = ((tx - m.x) * step) / range,
        v = ((tz - m.z) * step) / range;
      // A route can skim the curve of a trunk between two path samples.
      // Slide tangentially around it rather than stopping against the bark.
      let moved = false;
      for (const bend of [0, 0.15, -0.15, 0.42, -0.42, 0.85, -0.85, 1.35, -1.35]) {
        const nextX = m.x + u * cos(bend) + v * sin(bend);
        const nextZ = m.z + v * cos(bend) - u * sin(bend);
        if (ground.walkable && !ground.walkable(nextX, nextZ)) continue;
        m.x = nextX;
        m.z = nextZ;
        moved = true;
        break;
      }
      if (!moved) step = 0;
    }
    // If a reversal points straight through Moss, let him side-step while he turns.
    // The offset follows the same shoulder the steering chose before the turn.
    if (motion > 1e-6 && dist < 1.05 && (m.x - x) * dx + (m.z - z) * dz > 0) {
      const lateral = (m.x - x) * sideX + (m.z - z) * sideZ;
      const sign = lateral < -0.03 ? -1 : 1;
      const slide = min(dt * 1.68, max(0, 0.84 - Math.abs(lateral)) * 0.19);
      const u = m.x + sign * sideX * slide,
        w = m.z + sign * sideZ * slide;
      if ((!ground.walkable || ground.walkable(u, w)) && hypot(u - x, w - z) > hypot(m.x - x, m.z - z)) {
        m.x = u;
        m.z = w;
      }
    }
    m.speed = step / dt;
    idle = stopped && motion < 1e-5 ? idle + dt : 0;
    m.resting = idle > 1.2;
    // Drive contacts from the motion that actually happened, including
    // sideways steps around the ranger and the sweep of an in-place turn.
    const u = m.x - oldX,
      v = m.z - oldZ;
    const moved = hypot(u, v);
    m.distance += moved;
    const travel = max(moved, 0.245 * Math.abs(turn));
    const heading = m.yaw - turn * 0.5;
    const inv = 1 / max(travel, 0.00001);
    m.forward = damp(m.forward, -(u * sin(heading) + v * cos(heading)) * inv, 24, dt);
    m.lateral = damp(m.lateral, (u * cos(heading) - v * sin(heading)) * inv, 24, dt);
    m.pivot = damp(m.pivot, turn * inv, 12, dt);
    // At the ranger's everyday pace one stride covers about 0.86 m.
    // Lengthen the stride for a chase instead of spinning the legs faster.
    const length = 0.14 + 0.15 * min(4.6, travel / dt);
    m.stepLength += clamp(length - m.stepLength, 1.38 * dt);
    const advance = travel / length;
    m.stride += advance * PI;
    // Change the hind-foot timing over several contacts. A sharp change
    // in speed must never reverse the phase of a paw already in flight.
    const trot = min(1, max(0, (m.stepLength - 0.29) / 0.105));
    m.trot += clamp(trot - m.trot, 0.39 * advance + 2 * (1 - m.gait) * dt);
    m.gait = damp(m.gait, min(1, travel / (dt * 0.86)), 15, dt);
    slope(dt);
  }
  function update(seconds: number, x: number, z: number, yaw: number) {
    if (!last) spawn(x, z, yaw);
    if (!Number.isFinite(seconds) || seconds <= 0) return m;
    const dt = min(0.55, seconds),
      n = Math.ceil(dt * 60);
    const from = last!;
    const dx = (x - from.x) / n,
      dz = (z - from.z) / n;
    for (let i = 1; i <= n; i++) steer(from.x + dx * i, from.z + dz * i, dx, dz, dt / n);
    last = { x, z };
    return m;
  }
  return { update };
}

type Pup = ReturnType<typeof import('./wonders').makePup>;
type Motion = ReturnType<ReturnType<typeof makeCompanion>['update']>;
export function poseCompanion(pup: Pup, m: Motion, t: number, ground?: Ground['height']) {
  pup.root.position.set(m.x, m.y, m.z);
  pup.root.rotation.set(m.pitch, m.yaw, m.roll, 'YXZ');
  pup.pose(t, m.stride, m.resting, undefined, 0, m.gait, ground, m);
}
