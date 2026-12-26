import * as T from 'three';
import type { Rig, RigMaker, RigState, V3 } from '../../game/types';
import type { Solids } from '../../game/solids';
import url from '../../models/Tangle.glb?url';
import { Body, clamp, mix, Pose, pulse, ramp, type Joint } from './kit';

/** What the brain tells this body beyond the usual. */
export interface TangleRig extends Rig {
  /** What it has hold of. */
  prey: { radius: number; height: number } | null;
  /** 0 empty .. 1 full: the knot is where it keeps it. */
  fed: number;
  /** Too full to care, or dead: hangs straight, and can be climbed. */
  taut: boolean;
  /** Moving water. */
  stream: V3;
  /** Joints in the world, root first, and the fingertips. */
  points: V3[];
  /** Where the knot is. */
  knot: T.Object3D;
  /** Brushed against. */
  brush(at: V3, vel: V3): void;
}
const N = 14,
  SEG = 0.18;
const a = new T.Vector3(),
  b = new T.Vector3(),
  to = new T.Vector3(),
  side = new T.Vector3(),
  base = new T.Vector3(),
  q = new T.Quaternion(),
  q0 = new T.Quaternion();
const UP = new T.Vector3(0, 1, 0),
  DOWN = new T.Vector3(0, -1, 0);

/**
 * A rope that is simulated as a rope, and now and then has ideas. Every act gives its nodes somewhere to be and how much
 * they mean it; with nothing meant it hangs or lies like any other rope, which is the point.
 */
const make: RigMaker = async (seed, size = 1) => {
  const body = await Body.make(url, seed, 2.9, size),
    { node, skin, scale } = body,
    L = SEG * scale,
    long = N * L + 0.34 * scale;
  const line: Joint[] = Array.from({ length: N }, (_, i) => body.joint(`S${i}`)),
    knot = body.joint('Knot'),
    fingers = Array.from({ length: 5 }, (_, i) => [body.joint(`F${i}A`), body.joint(`F${i}B`)]);
  const P = Array.from({ length: N + 1 }, () => new T.Vector3()),
    V = P.map(() => new T.Vector3()),
    G = P.map(() => new T.Vector3()),
    old = P.map(() => new T.Vector3()),
    K = new Float32Array(N + 1);
  const mouth = new T.Object3D();
  node.add(mouth);
  const pose = new Pose({ open: 0, curl: 0, knot: 0.8, tell: 0 }, { open: [18, 0.5], curl: [16, 0.6], knot: [11, 0.45], tell: [22, 1] });
  const lag = body.rand() * 9,
    first = body.rand() * 6.3,
    hand = body.rand() < 0.5 ? -1 : 1,
    dir = new T.Vector3(Math.sin(first), 0, Math.cos(first)),
    grip = new T.Vector3(),
    from = new T.Vector3();
  const tip = new T.Vector3();
  let fresh = true,
    floor = -1e9,
    solids: Solids | null = null,
    act = '',
    held = 0,
    pull = 0,
    drag = 0,
    wind = 0;

  const rig: TangleRig = {
    node,
    skin,
    mouth,
    eye: body.point('Knot', 0, 0, 7, 'eye'),
    knot: body.point('Knot', 0, 0, 0, 'knot'),
    size: { radius: 0.2 * Math.sqrt(scale), height: long, length: 0.5 * scale },
    prey: null,
    fed: 0,
    taut: false,
    stream: new T.Vector3(),
    points: [...P, tip],
    world: (s) => void (solids = s),
    brush(at, vel) {
      for (let i = 2; i <= N; i++) {
        const near = 1 - P[i].distanceTo(at) / (3 * L);
        if (near > 0) V[i].addScaledVector(vel, near * 0.4 * (i / N));
      }
    },
    flash(v) {
      body.struck(v, 0);
      for (let i = 3; i <= N; i++) V[i].addScaledVector(b.set(body.rand() - 0.5, 0, body.rand() - 0.5), 7 * v);
      pose.kick('knot', -4 * v);
    },
    dispose: () => body.dispose(),
    update,
  };

  const at = (i: number, x: number, y: number, z: number, k: number) => {
    G[i].set(x, y, z);
    K[i] = k;
  };
  /** Node i: `down` metres below the root (or above it, for one that lies on a floor), `on` towards what it is after, `out` to the side. */
  const put = (i: number, down: number, on: number, out: number, k: number, way = -1) =>
    at(i, base.x + dir.x * on + side.x * out, base.y + down * way, base.z + dir.z * on + side.z * out, k);

  /** Round and round what it has caught. Returns the first node that is wound. */
  function wrap(prey: { radius: number; height: number }, tight: number) {
    const r = prey.radius + 0.05 * scale,
      n = clamp(Math.ceil((6.3 * r * 1.15) / L), 4, 9),
      start = N - n;
    for (let i = start; i <= N; i++) {
      const k = (i - start) / n,
        turn = hand * ((i - start) * L) / r;
      b.copy(dir).multiplyScalar(-Math.cos(turn) * r).addScaledVector(side, Math.sin(turn) * r);
      at(i, grip.x + b.x, grip.y + (0.22 - 0.44 * k) * prey.height, grip.z + b.z, tight);
    }
    return start;
  }

  function hanging(s: RigState) {
    const e = s.actTime,
      p = s.actPhase;
    pull = 13;
    drag = 1.1;
    wind = 0.45;
    switch (s.act) {
      case 'reach':
        // Only the loose end, and only a little.
        for (let i = 7; i <= N; i++) V[i].addScaledVector(dir, ((i - 6) / 8) ** 2 * 11 * s.mood * s.dt).y += ((i - 6) / 8) ** 2 * 5 * s.mood * s.dt;
        drag = 2.4;
        pose.set({ open: 0.25 + 0.3 * s.mood, curl: 0.2 });
        break;
      case 'windup': {
        // Draws itself up, in bends, and the hand cocks back.
        const w = ramp(e, 0, 0.3);
        for (let i = 1; i <= N; i++) {
          const k = i / N,
            hook = Math.max(0, i - 9);
          put(i, i * L * mix(1, 0.7, w) - hook * hook * 0.035 * scale * w, -0.24 * scale * w * k - hook * 0.03 * scale * w, Math.sin(i * 1.7) * 0.15 * scale * w, 90 + 200 * w);
        }
        for (let i = 6; i <= N; i++) V[i].x += (body.rand() - 0.5) * 0.9 * w;
        pose.set({ open: 1.15, curl: 0.75, knot: 1.32, tell: ramp(e, 0.02, 0.22) });
        break;
      }
      case 'lash':
        lash(s);
        break;
      case 'tug': {
        // It was a bell rope once.
        const j = pulse(e, 0, 0.06, 0.1, 0.3) + pulse(e, 0.36, 0.42, 0.46, 0.68);
        for (let i = 1; i <= N; i++) put(i, i * L * (1 - 0.2 * j), 0, Math.sin(i * 2.1) * 0.07 * scale * j, 160);
        pose.set({ open: -0.2, knot: 0.9 + 0.2 * j, tell: 0.25 * j });
        break;
      }
      case 'seen':
        // Caught out: goes stiff, and too still.
        for (let i = 1; i <= N; i++) put(i, i * L * 0.97, 0, Math.sin(i * 1.3 + s.time * 23) * 0.012 * scale, 120);
        pose.set({ open: 0.5, curl: 0.3, knot: 1.12, tell: 0.4 + 0.15 * Math.sin(s.time * 7) });
        break;
      case 'cringe': {
        // Up out of the heat, like a spring.
        const r = 0.2 * scale;
        for (let i = 1; i <= N; i++) {
          const g = (i * L) / r;
          put(i, (0.2 + i * 0.045 + 0.02 * Math.sin(s.time * 9 + i)) * scale, Math.cos(g) * r, Math.sin(g) * r, 110);
        }
        pose.set({ open: -0.3, curl: 0.9, knot: 0.7 });
        break;
      }
      case 'hold':
      case 'eat': {
        if (!rig.prey) break;
        const eats = s.act === 'eat',
          n = N - clamp(Math.ceil((6.3 * (rig.prey.radius + 0.05 * scale) * 1.15) / L), 4, 9),
          up = eats ? 0.72 : 0.93,
          j = eats ? 0.06 * Math.max(0, Math.sin(e * 4.5)) : 0.03 * Math.sin(e * 17) * s.mood + 0.05 * pulse(e % 2.4, 1.6, 1.9, 2.0, 2.4);
        a.copy(base).addScaledVector(dir, 0.1 * scale).y -= (n * up - j * 4) * L;
        haul(a, s.dt);
        const start = wrap(rig.prey, 420);
        for (let i = 1; i < start; i++) {
          const k = i / start;
          at(i, mix(base.x, G[start].x, k), mix(base.y, G[start].y, k), mix(base.z, G[start].z, k), 130);
          G[i].addScaledVector(side, Math.sin(i * 1.9 + s.time * (eats ? 5 : 0)) * 0.08 * scale * (eats ? 1.4 : 0.6));
        }
        pose.set({ open: 0.35, curl: 1.25, knot: 1.38 + 0.14 * Math.sin(e * 6), tell: eats ? 0.35 : 0.9 });
        break;
      }
      case 'sleep':
        pull = 20;
        pose.set({ open: -0.15, curl: -0.1, knot: 0.72 + 0.62 * rig.fed + 0.05 * Math.sin(s.time * 1.4) });
        break;
      case 'stagger':
      case 'slack':
        pull = 24;
        drag = 0.7;
        for (let i = 3; i <= N; i++) V[i].x += (body.rand() - 0.5) * 5 * (1 - p) * s.dt * 20;
        pose.set({ open: -0.1, curl: -0.2, knot: 1.15, tell: 0 });
        break;
      case 'dead':
        pull = 22;
        wind = 0.2;
        pose.set({ open: 0.1, curl: -0.25, knot: 1.05 });
        break;
      default:
        if (rig.taut) for (let i = 1; i <= N; i++) put(i, i * L, 0, 0, 26);
    }
  }
  /** Everything it has, at a point. */
  function lash(s: RigState) {
    const { look } = s;
    if (look) to.copy(look);
    const d = to.distanceTo(base),
      w = ramp(s.actPhase, 0, 0.8),
      reach = Math.min(1, (N * L * 0.96) / Math.max(0.1, d));
    for (let i = 1; i <= N; i++) {
      const k = i / N;
      G[i].lerpVectors(base, to, k * reach);
      G[i].addScaledVector(side, Math.sin(k * 6.3) * 0.3 * scale * (1 - w));
      K[i] = 500 + 900 * w * k;
    }
    pose.set({ open: mix(1.3, 0.2, w), curl: mix(0.2, 1.3, w), knot: 1.4, tell: 1 });
  }
  /** Bring what it holds to `at`, from wherever it was caught. */
  function haul(at: V3, dt: number) {
    held += dt;
    grip.lerpVectors(from, at, ramp(held, 0.05, 0.75));
    grip.y = Math.max(grip.y, floor + (rig.prey?.height ?? 0) * 0.56);
  }

  function lying(s: RigState) {
    const e = s.actTime;
    pull = 16;
    drag = 3;
    wind = 0;
    /** Dropped in a coil, with an end out. `r` how wide. */
    const coil = (r: number, k: number, out = 0, till = N) => {
      let turn = first,
        rad = 0.2;
      for (let i = 1; i <= till; i++) {
        rad = mix(0.12, r, i / 9) * scale;
        turn += (hand * L) / rad;
        const loose = Math.max(0, i - 9);
        at(i, base.x + Math.sin(turn) * rad, base.y + (0.04 + 0.03 * (i % 7 === 0 ? 1 : 0)) * scale, base.z + Math.cos(turn) * rad, k);
        if (loose && out) G[i].addScaledVector(dir, loose * 0.13 * scale * out).y += loose * loose * 0.016 * scale * Math.max(0, out - 0.5);
      }
    };
    /** Reared up: height of the head, how far it leans on, how much it bends on the way. */
    const rear = (high: number, on: number, bend: number, k: number, till = N) => {
      for (let i = 1; i <= till; i++) {
        const g = i / till,
          rise = g ** 0.85;
        put(i, high * rise, on * g * g + Math.sin(g * 5.6) * bend * 0.6, Math.sin(g * 9 + first) * bend, k * (0.5 + 0.5 * g), 1);
      }
    };
    switch (s.act) {
      case 'reach':
        coil(0.34, 40, 0.5 + s.mood);
        pose.set({ open: 0.3 * s.mood, curl: 0.3 });
        break;
      case 'windup': {
        const w = ramp(e, 0, 0.32);
        rear(mix(0.3, 1.5, w) * scale, -0.32 * scale * w, 0.26 * scale, 70 + 140 * w);
        for (let i = 11; i <= N; i++) G[i].addScaledVector(dir, (i - 10) * 0.1 * scale * w).y -= (i - 10) ** 2 * 0.014 * scale * w;
        pose.set({ open: 1.2, curl: 0.55, knot: 1.32, tell: ramp(e, 0.02, 0.22) });
        break;
      }
      case 'lash':
        lash(s);
        for (let i = 1; i < N; i++) G[i].y += Math.sin((i / N) * 3.14) * 0.35 * scale;
        break;
      case 'tug':
        rear((0.5 + 0.5 * (pulse(e, 0, 0.06, 0.1, 0.3) + pulse(e, 0.36, 0.42, 0.46, 0.68))) * scale, 0, 0.3 * scale, 120);
        pose.set({ knot: 0.95 });
        break;
      case 'seen':
        coil(0.26, 130, 0);
        for (let i = 4; i <= N; i++) G[i].y += 0.05 * scale * Math.sin(s.time * 23 + i);
        pose.set({ open: 0.5, curl: 0.3, knot: 1.12, tell: 0.4 + 0.15 * Math.sin(s.time * 7) });
        break;
      case 'cringe':
        coil(0.15, 130);
        for (let i = 4; i <= N; i++) G[i].y += (i - 3) * 0.02 * scale;
        pose.set({ open: -0.3, curl: 0.9, knot: 0.7 });
        break;
      case 'hold':
      case 'eat': {
        if (!rig.prey) break;
        const eats = s.act === 'eat',
          high = Math.max(rig.prey.height * 0.55 + 0.1, 0.72 * scale) + (eats ? -0.15 : 0.05 * Math.sin(e * 15) * s.mood);
        a.copy(base).addScaledVector(dir, Math.max(0.3, rig.prey.radius + 0.1) * (eats ? 0.7 : 1)).y += high;
        haul(a, s.dt);
        const start = wrap(rig.prey, 420);
        // Up over the top and down on to it.
        for (let i = 1; i < start; i++) {
          const k = i / start;
          at(i, mix(base.x, G[start].x, k * k), base.y + mix(0, grip.y - base.y, k) + Math.sin(k * 3.14) * 0.5 * scale, mix(base.z, G[start].z, k * k), 150);
          G[i].addScaledVector(dir, -Math.sin(k * 3.14) * 0.22 * scale).addScaledVector(side, Math.sin(k * 8) * 0.1 * scale);
        }
        pose.set({ open: 0.35, curl: 1.25, knot: 1.38 + 0.14 * Math.sin(e * 6), tell: eats ? 0.35 : 0.9 });
        break;
      }
      case 'stagger':
      case 'slack':
      case 'dead':
        pose.set({ open: 0.1, curl: -0.2, knot: 1.1 });
        for (let i = 3; i <= N; i++) V[i].x += (body.rand() - 0.5) * 60 * (s.dead ? 0 : 1 - s.actPhase) * s.dt;
        break;
      default:
        coil(0.34, fresh ? 90 : 30, s.act === 'sleep' ? 0.2 : 0.5);
    }
  }

  function update(s: RigState) {
    const { look, up, time } = s,
      dt = Math.min(s.dt, 1 / 30),
      hangs = up.y < 0.5;
    base.setFromMatrixPosition(node.matrixWorld);
    // One that grows out of a wall comes away from it first.
    if (hangs && up.y > -0.5) base.addScaledVector(up, 0.08 * scale);
    if (s.act !== act) {
      if (s.act === 'hold') {
        held = 0;
        from.copy(look ?? P[N - 2]);
      }
      act = s.act;
    }
    if (fresh) {
      const g = hangs && solids?.ray(b.copy(base).addScaledVector(DOWN, 0.15), DOWN, long + 4);
      floor = g ? g.point.y : hangs ? -1e9 : base.y;
      for (let i = 0; i <= N; i++) P[i].copy(base).addScaledVector(hangs ? DOWN : UP, i * L * (hangs ? 1 : 0.05));
    }
    if (look) {
      a.copy(look).sub(base).setY(0);
      if (a.lengthSq() > 0.01) dir.lerp(a.normalize(), 1 - Math.exp(-dt * 9)).normalize();
    }
    side.set(dir.z, 0, -dir.x);
    pose.clear();
    pose.set({ knot: 0.78 + 0.62 * rig.fed });
    K.fill(0);
    if (hangs) hanging(s);
    else lying(s);

    const low = hangs ? floor + 0.03 : base.y + 0.035 * scale;
    for (let n = fresh ? 50 : 1; n > 0; n--) {
      const h = fresh ? 1 / 40 : dt,
        keep = Math.exp(-(fresh ? 5 : drag) * h);
      for (let i = 1; i <= N; i++) {
        const v = V[i],
          free = (i / N) * h;
        old[i].copy(P[i]);
        v.x += (Math.sin(time * 0.8 + lag + i * 0.35) * wind + rig.stream.x * 3) * free;
        v.z += (Math.cos(time * 0.63 + lag + i * 0.3) * wind + rig.stream.z * 3) * free;
        if (K[i] > 0) {
          // Straight there, without going past.
          const w = Math.sqrt(K[i]),
            e = Math.exp(-2 * w * h);
          v.multiplyScalar(e).addScaledVector(b.copy(G[i]).sub(P[i]), (1 - e) * w * 0.75);
        } else v.y -= pull * h;
        v.multiplyScalar(keep);
        P[i].addScaledVector(v, h);
      }
      // Rope doesn't stretch, and what is wound round something gives least.
      P[0].copy(base);
      for (let k = 0; k < 6; k++)
        for (let i = 1; i <= N; i++) {
          b.copy(P[i]).sub(P[i - 1]);
          const d = b.length() || 1e-6,
            wa = i === 1 ? 0 : 1 / (1 + K[i - 1] * 0.03),
            wb = 1 / (1 + K[i] * 0.03),
            e = (d - L) / d / (wa + wb);
          P[i - 1].addScaledVector(b, e * wa);
          P[i].addScaledVector(b, -e * wb);
        }
      for (let i = 1; i <= N; i++) {
        if (P[i].y < low) P[i].y = low;
        V[i].copy(P[i]).sub(old[i]).divideScalar(h).clampLength(0, 26);
      }
    }
    fresh = false;

    /* ---------- on to the bones ---------- */

    body.rest(s.dt);
    pose.step(s.dt);
    node.getWorldQuaternion(q0);
    for (let i = 0; i < N; i++) {
      a.copy(P[i + 1]).sub(P[i]).normalize();
      b.copy(UP).applyQuaternion(q0);
      q.setFromUnitVectors(b, a).multiply(q0);
      line[i].o.quaternion.copy(q0.invert()).multiply(q);
      q0.copy(q);
    }
    tip.copy(P[N]).addScaledVector(a, 0.32 * scale);
    const open = pose.get('open'),
      curl = pose.get('curl');
    fingers.forEach(([one, two], i) => {
      const w = Math.sin(time * 2.3 + i * 1.7) * 0.05 * (1 + 3 * Math.max(0, open));
      one.turn(open * 0.75 - 0.12 + w);
      two.turn(-curl * 0.95 + w);
    });
    knot.o.scale.setScalar(Math.max(0.4, pose.get('knot')));
    body.tell(clamp(pose.get('tell')), s.dt);
    // The catch lands on the last frame of the lash, before haul has set the grip.
    if (rig.prey && (act === 'hold' || act === 'eat')) mouth.position.copy(node.worldToLocal(a.copy(grip)));
    else mouth.position.copy(node.worldToLocal(a.copy(P[N])));
  }
  return rig;
};
export default make;
