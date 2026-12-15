// Three old television sets in a loose stack.
//
// Set 0 (the console at the bottom) IS the cube's body: it goes where the body goes. The two
// sets above it are rigid boxes of their own, at the body's 120 Hz step. Seated, a set is held
// on the one below by friction (a dry, stick-slip drag sideways), its own weight (stiff down,
// weak up) and a lazy tangle of cable: the stack shears, rocks and creeps back when it is
// shoved. A hard knock throws a set clear. It falls, swings on its cable, bangs the room and the
// other sets, and after a moment is hauled back up the cable and re-seated.
//
// Three cables are simulated as ropes for drawing: one to each upper set, and the console's own
// mains lead, which hangs free with its plug on the end.
//
// Every set has a picture tube, and a tube is a big glass bottle with nothing in it. Hit hard
// enough (the body into a wall, a loose set into the room or into another set, or one knock too
// many in a short while) it IMPLODES: the sim says which, the skin does the glass. A dead tube
// is replaced after a while, so the stack always comes back.
import { Quaternion, Vector3 } from 'three';

export const SETS = 3;
export const SEATED = 0, LOOSE = 1, HAUL = 2;

/** The sets are modelled at this fraction of the size they are in the room. */
export const SCALE = 1.2;
const scaled = (x: number, y: number, z: number) => new Vector3(x, y, z).multiplyScalar(SCALE);
/** Half extents of each set as modelled (crtMesh.ts builds at this size). */
export const UNIT_HALF = [new Vector3(0.375, 0.235, 0.225), new Vector3(0.28, 0.2, 0.21), new Vector3(0.178, 0.142, 0.155)];
/** Collision half extents of each set (console, middle, portable), room units. */
export const SET_HALF = UNIT_HALF.map((h) => h.clone().multiplyScalar(SCALE));
/** Where each set sits in the stack's own frame (origin = the body's centre). */
export const SET_HOME = [
  scaled(0, -0.342, 0),
  scaled(-0.05, 0.093, -0.004),
  scaled(0.012, 0.435, 0.014),
];
/** Each set is put down crooked: yaw, radians, in the frame of the set below. */
export const SET_YAW = [0, 0.13, -0.27];

export const ROPES = 3;
export const ROPE_NODES = 12;
/** Longest reach of each upper set's cable, from the console's back to the set's back. */
const CABLE = [0, 0.74 * SCALE, 1.02 * SCALE];
const ROPE_LENGTH = [0.4 * SCALE, CABLE[1] * 1.04, CABLE[2] * 1.04];
/** Rope ends, in the local frame of the set they are fixed to. Rope 0 is the mains lead. */
const ROPE_FROM = [scaled(0.05, -0.13, -0.228), scaled(-0.2, -0.05, -0.228), scaled(0.23, 0.02, -0.228)];
const ROPE_TO = [null, scaled(0.06, -0.06, -0.212), scaled(-0.03, -0.04, -0.157)];

const GRAVITY = 7.5;
const LOOSE_AT = [Infinity, 3.7, 2.7]; // body impact speed that throws the set off
const BREAK_SLIDE = [0, 0.21 * SCALE, 0.17 * SCALE]; // sideways slip at which a set falls off the one below
const BREAK_LIFT = [0, 0.16 * SCALE, 0.13 * SCALE];
const AXES = ['x', 'y', 'z'] as const;

/** The stack into a wall at this speed breaks one tube; each IMPLODE_MORE on top, another. */
export const IMPLODE_AT = 2.45;
export const IMPLODE_MORE = 1.3;
/** A loose set breaks its own tube when it lands this hard. */
export const IMPLODE_LOOSE = 3.4;
/** Knocks short of that add up (speed over STRESS_FROM each); at STRESS_LIMIT a tube goes anyway. */
const STRESS_FROM = 1.3, STRESS_LIMIT = 2.2, STRESS_FADE = 0.3;
/** How far a hauled set is lifted clear before it is lowered onto its seat. */
const HAUL_LIFT = 0.3 * SCALE;
/** How far out from its seat's centre a set is held while it is lifted past the stack. */
const HAUL_CLEAR = [0, (0.375 + 0.28) * SCALE, (0.375 + 0.178) * SCALE];
const HAUL_PATIENCE = 5;

export interface CrtEvent {
  /** 'clunk' a set hit the room; 'knock' it hit another set; 'loose' it came off the stack
   * (its plug is out); 'seat' it was put back; 'implode' its tube burst (normal = the way its
   * screen faces, point = its centre); 'renew' the dead tube was replaced. */
  kind: 'clunk' | 'knock' | 'loose' | 'seat' | 'implode' | 'renew';
  set: number;
  point: Vector3;
  /** Into the room for a clunk; from the other set for a knock. */
  normal: Vector3;
  speed: number;
  /** The invisible glass at the front: make no marks there. */
  front: boolean;
}

function makeSet(i: number) {
  const h = SET_HALF[i];
  return {
    p: new Vector3(), q: new Quaternion(), v: new Vector3(), w: new Vector3(),
    /** Where it belongs right now (on the set below). */
    tp: new Vector3(), tq: new Quaternion(),
    state: SEATED,
    /** 0 = free, 1 = fully held. */
    hold: 1,
    clock: 0, haulAt: 0, grace: 0, cool: 0, knockCool: 0,
    /** Sideways slip and lift from its seat, for the skin (rattle, dust). */
    slip: 0,
    /** The tube: burst and waiting for a new one, seconds left of that, and what it has taken lately. */
    dead: false, deadFor: 0, stress: 0,
    inertia: (h.x * h.x + h.y * h.y + h.z * h.z) / 3,
    rel: new Vector3(), relQ: new Quaternion(),
  };
}

export function crtSim(random: () => number = Math.random) {
  const sets = [makeSet(0), makeSet(1), makeSet(2)];
  for (let i = 1; i < SETS; i++) {
    sets[i].rel.subVectors(SET_HOME[i], SET_HOME[i - 1]);
    sets[i].relQ.setFromAxisAngle(new Vector3(0, 1, 0), SET_YAW[i]);
  }
  // How far each cable is paid out with its set in place.
  const seatedReach = [0, 0, 0];
  for (let i = 1; i < SETS; i++) {
    const to = new Vector3().copy(ROPE_TO[i]!).applyAxisAngle(new Vector3(0, 1, 0), SET_YAW[i] + (i === 2 ? SET_YAW[1] : 0)).add(SET_HOME[i]);
    seatedReach[i] = to.distanceTo(new Vector3().copy(ROPE_FROM[i]).add(SET_HOME[0]));
  }
  const rope = new Float32Array(ROPES * ROPE_NODES * 3);
  const ropePrev = new Float32Array(ROPES * ROPE_NODES * 3);
  /** Velocity the dangling sets hand back to the body this step. The caller applies and clears it. */
  const pull = new Vector3();
  const events: CrtEvent[] = Array.from({ length: 24 }, () => ({
    kind: 'clunk' as const, set: 0, point: new Vector3(), normal: new Vector3(), speed: 0, front: false,
  }));
  /** shake: how hard the console is being thrown about right now (0 still .. about 1.5), from its
   * own acceleration and turning. It is what upsets vertical hold. */
  const state = { eventCount: 0, seeded: false, shake: 0 };
  const lastV = new Vector3();

  const a = new Vector3(), b = new Vector3(), c = new Vector3(), d = new Vector3(), e = new Vector3();
  const up = new Vector3(), r = new Vector3(), n = new Vector3(), vc = new Vector3(), t = new Vector3();
  const qa = new Quaternion(), qb = new Quaternion();
  const prevPos = new Vector3(), prevQuat = new Quaternion();
  const corner = new Vector3(), face = new Vector3();

  function emit(kind: CrtEvent['kind'], set: number, point: Vector3, normal: Vector3, speed: number, front = false) {
    if (state.eventCount >= events.length) return;
    const ev = events[state.eventCount++];
    ev.kind = kind; ev.set = set; ev.speed = speed; ev.front = front;
    ev.point.copy(point); ev.normal.copy(normal);
  }

  function targets() {
    for (let i = 1; i < SETS; i++) {
      const s = sets[i], below = sets[i - 1];
      // A set whose seat is itself off the stack aims for where that seat will be.
      const bp = below.state === SEATED ? below.p : below.tp, bq = below.state === SEATED ? below.q : below.tq;
      s.tp.copy(s.rel).applyQuaternion(bq).add(bp);
      s.tq.copy(bq).multiply(s.relQ);
    }
  }

  function placeRope(k: number) {
    const from = a.copy(ROPE_FROM[k]).applyQuaternion(sets[0].q).add(sets[0].p);
    const to = ROPE_TO[k] ? b.copy(ROPE_TO[k]!).applyQuaternion(sets[k].q).add(sets[k].p) : b.copy(from).setY(from.y - ROPE_LENGTH[k]);
    for (let j = 0; j < ROPE_NODES; j++) {
      const i = (k * ROPE_NODES + j) * 3, f = j / (ROPE_NODES - 1);
      const sag = ROPE_TO[k] ? Math.sin(f * Math.PI) * 0.3 : 0;
      rope[i] = ropePrev[i] = from.x + (to.x - from.x) * f;
      rope[i + 1] = ropePrev[i + 1] = from.y + (to.y - from.y) * f - sag;
      rope[i + 2] = ropePrev[i + 2] = from.z + (to.z - from.z) * f - sag * 0.4;
    }
  }

  function reset(pos: Vector3, quat: Quaternion) {
    sets[0].p.copy(SET_HOME[0]).applyQuaternion(quat).add(pos);
    sets[0].q.copy(quat);
    sets[0].tp.copy(sets[0].p); sets[0].tq.copy(quat);
    sets[0].v.set(0, 0, 0); sets[0].w.set(0, 0, 0);
    sets[0].state = SEATED;
    targets();
    for (let i = 1; i < SETS; i++) {
      const s = sets[i];
      targets();
      s.p.copy(s.tp); s.q.copy(s.tq);
      s.v.set(0, 0, 0); s.w.set(0, 0, 0);
      s.state = SEATED; s.hold = 1; s.clock = s.grace = s.cool = s.knockCool = s.slip = 0;
    }
    for (const s of sets) { s.dead = false; s.deadFor = 0; s.stress = 0; }
    lastV.set(0, 0, 0);
    state.shake = 0;
    for (let k = 0; k < ROPES; k++) placeRope(k);
    prevPos.copy(pos); prevQuat.copy(quat);
    pull.set(0, 0, 0);
    state.eventCount = 0;
    state.seeded = true;
  }

  /** Throw a set off the stack with the velocity it has, plus `kick`. */
  function loosen(i: number, kick: Vector3 | null, twist: number) {
    for (let k = i; k < SETS; k++) {
      const s = sets[k];
      if (s.state === LOOSE) continue;
      s.state = LOOSE; s.hold = 0; s.clock = 0;
      s.haulAt = 1.5 + random() * 1.1 + (k - i) * 0.5;
      if (kick) s.v.addScaledVector(kick, k === i ? 1 : 0.6);
      s.w.x += (random() - 0.5) * twist; s.w.y += (random() - 0.5) * twist; s.w.z += (random() - 0.5) * twist;
      emit('loose', k, s.p, n.set(0, 1, 0), twist);
    }
  }

  /** Burst set `i`'s tube, if it still has one. */
  function implode(i: number, speed: number) {
    const s = sets[i];
    if (s.dead) return false;
    s.dead = true;
    s.deadFor = 5.5 + random() * 2.5;
    s.stress = 0;
    emit('implode', i, s.p, face.set(0, 0, 1).applyQuaternion(s.q), speed);
    return true;
  }

  /** The whole stack took a blow of `speed`; `lean` > 0 favours the top of it, < 0 the bottom. */
  function shock(speed: number, lean: number) {
    let burst = speed >= IMPLODE_AT ? 1 + Math.floor((speed - IMPLODE_AT) / IMPLODE_MORE) : 0;
    for (let i = 0; i < SETS; i++) {
      const s = sets[i];
      // A set that is off the stack is not being hit by this.
      if (s.dead || (i && s.state !== SEATED)) continue;
      s.stress += Math.max(0, speed - STRESS_FROM);
      if (!burst && s.stress > STRESS_LIMIT) burst = 1;
    }
    for (; burst > 0; burst--) {
      let pick = -1, best = -Infinity;
      for (let i = 0; i < SETS; i++) {
        const s = sets[i];
        if (s.dead || (i && s.state !== SEATED)) continue;
        const score = random() + 0.35 * s.stress + lean * (i - 1) * 0.6;
        if (score > best) { best = score; pick = i; }
      }
      if (pick < 0) return;
      implode(pick, speed);
    }
  }

  /**
   * The body struck a wall. `normal` points back into the room, `speed` is the speed into the
   * wall, `tangent` the sliding velocity. Everything on the console jumps; hard enough and sets
   * come off, the top one first.
   */
  function knock(normal: Vector3, speed: number, tangent: Vector3) {
    // Dropped on the floor it is the console that takes it; into the ceiling, the portable.
    shock(speed, -normal.y);
    for (let i = 1; i < SETS; i++) {
      const s = sets[i];
      if (s.state === HAUL) { s.state = LOOSE; s.hold = 0; s.clock = 0; s.haulAt = 1.2 + random(); }
      const amount = speed * (i === 2 ? 0.5 : 0.3);
      // Off the wall, up off its seat, and along with whatever the stack was sliding at.
      c.copy(normal).multiplyScalar(amount * (0.45 + random() * 0.4));
      c.addScaledVector(tangent, 0.12 * i);
      c.x += (random() - 0.5) * amount * 0.5; c.z += (random() - 0.5) * amount * 0.4;
      if (speed > LOOSE_AT[i]) {
        c.y += 0.6 + random() * 0.9;
        loosen(i, c, speed * 1.1);
      } else if (s.state === SEATED) {
        s.v.addScaledVector(c, 0.55);
        s.w.x += (random() - 0.5) * speed * 0.7; s.w.z += (random() - 0.5) * speed * 0.7;
        s.w.y += (random() - 0.5) * speed * 0.35;
      }
    }
  }

  /** Impulse on set `s` at world offset `r` from its centre, along unit `dir`, sized to cancel
   * `closing` speed at that point (scaled by 1 + bounce). Unit mass. */
  function impulse(s: (typeof sets)[number], rr: Vector3, dir: Vector3, closing: number, bounce: number) {
    t.crossVectors(rr, dir);
    const j = ((1 + bounce) * closing) / (1 + t.lengthSq() / s.inertia);
    s.v.addScaledVector(dir, j);
    s.w.addScaledVector(t, j / s.inertia);
    return j;
  }

  function walls(i: number, half: Vector3, dt: number) {
    const s = sets[i], h = SET_HALF[i];
    for (let ax = 0; ax < 3; ax++) {
      const lim = half[AXES[ax]];
      let deep = 0, side = 0;
      for (let k = 0; k < 8; k++) {
        corner.set(k & 1 ? h.x : -h.x, k & 2 ? h.y : -h.y, k & 4 ? h.z : -h.z).applyQuaternion(s.q);
        const x = s.p.getComponent(ax) + corner.getComponent(ax);
        const pen = Math.abs(x) - lim;
        if (pen > deep) { deep = pen; side = x > 0 ? 1 : -1; }
      }
      if (!side) continue;
      // Every corner that is (nearly) as deep shares the contact: a flat landing does not spin.
      r.set(0, 0, 0);
      let count = 0;
      for (let k = 0; k < 8; k++) {
        corner.set(k & 1 ? h.x : -h.x, k & 2 ? h.y : -h.y, k & 4 ? h.z : -h.z).applyQuaternion(s.q);
        const x = s.p.getComponent(ax) + corner.getComponent(ax);
        if (x * side - lim > deep - 0.014) { r.add(corner); count++; }
      }
      r.multiplyScalar(1 / count);
      s.p.setComponent(ax, s.p.getComponent(ax) - side * deep);
      vc.crossVectors(s.w, r).add(s.v);
      const into = vc.getComponent(ax) * side;
      if (into <= 0) continue;
      n.set(0, 0, 0).setComponent(ax, -side);
      if (into > 0.7 && s.cool <= 0) {
        s.cool = 0.14;
        c.copy(s.p).add(r).setComponent(ax, side * lim);
        const front = ax === 2 && side > 0;
        emit('clunk', i, c, n, into, front);
        // Nothing breaks against the open front.
        if (!front && s.state === LOOSE) {
          s.stress += Math.max(0, into - STRESS_FROM);
          if (into > IMPLODE_LOOSE || s.stress > STRESS_LIMIT) implode(i, into);
        }
      }
      const j = impulse(s, r, n, into, into > 0.9 ? 0.24 : 0);
      // Dry friction along the wall, at the same point.
      vc.crossVectors(s.w, r).add(s.v).setComponent(ax, 0);
      const slide = vc.length();
      if (slide > 1e-5) {
        vc.multiplyScalar(-1 / slide);
        t.crossVectors(r, vc);
        const jt = Math.min(0.55 * j + 0.2 * dt, slide / (1 + t.lengthSq() / s.inertia));
        s.v.addScaledVector(vc, jt);
        s.w.addScaledVector(t, jt / s.inertia);
      }
      s.w.multiplyScalar(1 - Math.min(0.5, 6 * dt));
    }
  }

  /** Keep loose set `i` out of set `o`: corners of one inside the box of the other. */
  function boxes(i: number, o: number) {
    const s = sets[i], other = sets[o], hs = SET_HALF[i], ho = SET_HALF[o];
    let deep = 0;
    for (let pass = 0; pass < 2; pass++) {
      const A = pass ? other : s, B = pass ? s : other, hA = pass ? ho : hs, hB = pass ? hs : ho;
      qa.copy(B.q).invert();
      // Corners, the middles of edges and the middles of faces: two boxes crossed like a plus
      // have no corner inside each other.
      for (let k = 0; k < 27; k++) {
        if (k === 13) continue;
        corner.set(((k % 3) - 1) * hA.x, ((Math.floor(k / 3) % 3) - 1) * hA.y, (Math.floor(k / 9) - 1) * hA.z).applyQuaternion(A.q).add(A.p);
        b.copy(corner).sub(B.p).applyQuaternion(qa);
        const px = hB.x - Math.abs(b.x), py = hB.y - Math.abs(b.y), pz = hB.z - Math.abs(b.z);
        if (px <= 0 || py <= 0 || pz <= 0) continue;
        const pen = Math.min(px, py, pz);
        if (pen <= deep) continue;
        deep = pen;
        // Out through the nearest face of B; as a push on the loose set that is +dir or -dir.
        if (pen === px) d.set(Math.sign(b.x) || 1, 0, 0); else if (pen === py) d.set(0, Math.sign(b.y) || 1, 0); else d.set(0, 0, Math.sign(b.z) || 1);
        d.applyQuaternion(B.q);
        if (pass) d.negate();
        e.copy(corner);
      }
    }
    if (!deep) return;
    s.p.addScaledVector(d, Math.min(deep, 0.06));
    r.subVectors(e, s.p);
    vc.crossVectors(s.w, r).add(s.v);
    a.subVectors(e, other.p);
    vc.sub(c.crossVectors(other.w, a).add(other.v));
    const closing = -vc.dot(d);
    if (closing <= 0) return;
    if (closing > 0.6 && s.knockCool <= 0) {
      s.knockCool = 0.16;
      emit('knock', i, e, d, closing);
      // A set that is falling can break itself, and what it lands on; one being lifted back cannot.
      if (s.state === LOOSE) {
        s.stress += Math.max(0, closing - STRESS_FROM);
        if (closing > IMPLODE_LOOSE || s.stress > STRESS_LIMIT) implode(i, closing);
        if (closing > IMPLODE_LOOSE + 0.9) implode(o, closing);
      }
    }
    impulse(s, r, d, closing, 0.2);
    s.w.multiplyScalar(0.96);
    // The set it landed on feels it too.
    // (a set being lifted back is handled with more care than one that is falling)
    if (o > 0 && other.state === SEATED) { if (s.state === LOOSE) other.v.addScaledVector(d, -closing * 0.22); }
    else if (o === 0) pull.addScaledVector(d, -closing * 0.035);
  }

  /** A cable is slack until it is not: then the set stops dead at the end of it and swings. */
  function cable(i: number, dt: number) {
    const s = sets[i];
    const max = s.state === HAUL ? CABLE[i] + (seatedReach[i] + 0.05 - CABLE[i]) * s.hold : CABLE[i];
    a.copy(ROPE_FROM[i]).applyQuaternion(sets[0].q).add(sets[0].p);
    r.copy(ROPE_TO[i]!).applyQuaternion(s.q);
    b.copy(r).add(s.p);
    n.subVectors(a, b);
    const dist = n.length();
    if (dist <= max || dist < 1e-6) return;
    n.multiplyScalar(1 / dist);
    s.p.addScaledVector(n, Math.min(dist - max, 0.05));
    vc.crossVectors(s.w, r).add(s.v).sub(sets[0].v);
    const away = -vc.dot(n);
    if (away <= 0) return;
    const j = impulse(s, r, n, away, 0.05);
    pull.addScaledVector(n, -Math.min(0.5, j) * 0.14);
    s.w.multiplyScalar(1 - Math.min(0.3, 2 * dt));
  }

  function ropes(dt: number, half: Vector3) {
    const dt2 = dt * dt;
    for (let k = 0; k < ROPES; k++) {
      const base = k * ROPE_NODES * 3, seg = ROPE_LENGTH[k] / (ROPE_NODES - 1);
      for (let j = 1; j < ROPE_NODES; j++) {
        const i = base + j * 3;
        for (let ax = 0; ax < 3; ax++) {
          const x = rope[i + ax];
          rope[i + ax] = x + (x - ropePrev[i + ax]) * 0.985 - (ax === 1 ? GRAVITY * dt2 : 0);
          ropePrev[i + ax] = x;
        }
      }
      a.copy(ROPE_FROM[k]).applyQuaternion(sets[0].q).add(sets[0].p);
      const fixed = ROPE_TO[k];
      if (fixed) b.copy(fixed).applyQuaternion(sets[k].q).add(sets[k].p);
      for (let it = 0; it < 4; it++) {
        rope[base] = a.x; rope[base + 1] = a.y; rope[base + 2] = a.z;
        const last = base + (ROPE_NODES - 1) * 3;
        if (fixed) { rope[last] = b.x; rope[last + 1] = b.y; rope[last + 2] = b.z; }
        for (let j = 0; j < ROPE_NODES - 1; j++) {
          const i = base + j * 3, o = i + 3;
          const dx = rope[o] - rope[i], dy = rope[o + 1] - rope[i + 1], dz = rope[o + 2] - rope[i + 2];
          const len = Math.hypot(dx, dy, dz);
          if (len < 1e-7) continue;
          const wa = j === 0 ? 0 : 0.5, wb = fixed && j === ROPE_NODES - 2 ? 0 : j === 0 ? 1 : 0.5;
          const f = (len - seg) / (len * (wa + wb || 1));
          rope[i] += dx * f * wa; rope[i + 1] += dy * f * wa; rope[i + 2] += dz * f * wa;
          rope[o] -= dx * f * wb; rope[o + 1] -= dy * f * wb; rope[o + 2] -= dz * f * wb;
        }
      }
      for (let j = 1; j < ROPE_NODES; j++) {
        const i = base + j * 3;
        for (let ax = 0; ax < 3; ax++) {
          const lim = half[AXES[ax]] - 0.012;
          if (rope[i + ax] > lim) { rope[i + ax] = lim; ropePrev[i + ax] = lim; } else if (rope[i + ax] < -lim) { rope[i + ax] = -lim; ropePrev[i + ax] = -lim; }
        }
      }
    }
  }

  /** One physics step. `pos` / `quat` are the cube's body: the console rides it rigidly. */
  function step(dt: number, pos: Vector3, quat: Quaternion, half: Vector3) {
    if (!state.seeded) reset(pos, quat);
    // ---- the console ----
    const s0 = sets[0];
    s0.v.subVectors(pos, prevPos).multiplyScalar(1 / dt);
    qa.copy(prevQuat).invert().premultiply(quat); // quat · prev⁻¹
    if (qa.w < 0) qa.set(-qa.x, -qa.y, -qa.z, -qa.w);
    s0.w.set(qa.x, qa.y, qa.z).multiplyScalar(2 / dt);
    prevPos.copy(pos); prevQuat.copy(quat);
    // Its velocity, smoothed over a few steps: pressed against a wall it chatters, and that is not shaking.
    c.copy(lastV);
    lastV.lerp(s0.v, Math.min(1, dt * 22));
    const jerk = Math.min(40, c.sub(lastV).length() / dt) / 20 + Math.min(12, s0.w.length()) / 7;
    state.shake += (Math.min(1.5, jerk) - state.shake) * Math.min(1, dt * (jerk > state.shake ? 9 : 2.6));
    for (let i = 0; i < SETS; i++) {
      const s = sets[i];
      s.stress *= 1 - STRESS_FADE * dt;
      if (!s.dead) continue;
      s.deadFor -= dt;
      if (s.deadFor <= 0) { s.dead = false; s.stress = 0; emit('renew', i, s.p, face.set(0, 0, 1).applyQuaternion(s.q), 0); }
    }
    s0.q.copy(quat);
    s0.p.copy(SET_HOME[0]).applyQuaternion(quat).add(pos);
    s0.tp.copy(s0.p); s0.tq.copy(quat);
    targets();

    for (let i = 1; i < SETS; i++) {
      const s = sets[i], below = sets[i - 1], h = SET_HALF[i];
      s.cool -= dt; s.knockCool -= dt; s.grace -= dt; s.clock += dt;
      // Velocity of the seat itself.
      a.subVectors(s.tp, below.p);
      c.crossVectors(below.w, a).add(below.v);
      if (below.state !== SEATED) c.copy(s0.v);
      d.subVectors(s.tp, s.p);
      // Error in orientation, as a rotation vector.
      qb.copy(s.q).invert().premultiply(s.tq);
      if (qb.w < 0) qb.set(-qb.x, -qb.y, -qb.z, -qb.w);
      const sn = Math.sqrt(Math.max(0, 1 - qb.w * qb.w));
      const ang = sn < 1e-5 ? 2 : (2 * Math.acos(Math.min(1, qb.w))) / sn;
      e.set(qb.x * ang, qb.y * ang, qb.z * ang);

      if (s.state === SEATED) {
        up.set(0, 1, 0).applyQuaternion(below.q);
        const dv = d.dot(up);
        b.copy(d).addScaledVector(up, -dv); // sideways error
        vc.subVectors(s.v, c);
        const vv = vc.dot(up);
        vc.addScaledVector(up, -vv); // sideways slip speed
        s.slip = b.length();
        // Sideways: the cables and its rubber feet ease it back; dry friction eats the slide.
        a.copy(b).multiplyScalar(i === 1 ? 64 : 46).addScaledVector(vc, i === 1 ? -3.4 : -2.4);
        const slide = vc.length();
        const seatedDown = dv > -0.012;
        if (slide > 1e-5 && seatedDown) a.addScaledVector(vc, -Math.min(2.6, (0.8 * slide) / dt) / slide);
        // The push comes through its feet, below its centre: it rocks back as it is dragged.
        r.set(0, -h.y, 0).applyQuaternion(s.q);
        s.w.addScaledVector(t.crossVectors(r, a), (0.4 * dt) / s.inertia);
        // Down onto the set below is hard; up off it, only its weight and the cable hold it.
        a.addScaledVector(up, (dv > 0 ? 900 : 60) * dv - (dv > 0 ? 34 : 5) * vv);
        s.v.addScaledVector(a, dt);
        // It rocks on its feet, and settles.
        s.w.addScaledVector(e, 180 * dt);
        t.subVectors(s.w, below.w);
        s.w.addScaledVector(t, -6.5 * dt);
        if (s.grace <= 0 && (s.slip > BREAK_SLIDE[i] || dv < -BREAK_LIFT[i] || e.lengthSq() > 0.42)) loosen(i, null, 2.5);
      } else if (s.state === LOOSE) {
        s.v.y -= GRAVITY * dt;
        s.v.multiplyScalar(1 - 0.25 * dt);
        s.w.multiplyScalar(1 - 0.6 * dt);
        s.slip = 0;
        // Its seat has to be there, and still, before anything pulls it back.
        if (s.clock > s.haulAt && below.state === SEATED) { s.state = HAUL; s.clock = 0; s.hold = 0; }
      } else {
        // Hauled in on its cable, hand over hand. It cannot come up through the stack: from below
        // or beside it, it is swung out clear and lifted first; only once it hangs over its own
        // seat is it lowered onto it.
        up.set(0, 1, 0).applyQuaternion(s.tq);
        const height = -d.dot(up);
        b.copy(d).addScaledVector(up, height); // sideways, toward the seat
        const aside = b.length();
        const over = aside < 0.07 * SCALE && height > -0.02;
        s.hold = over ? Math.min(1, s.hold + dt / 0.75) : Math.max(Math.min(0.5, s.hold + dt / 1.2), s.hold - dt * 2);
        const k = 5 + 11 * s.hold;
        const lift = HAUL_LIFT * (1 - Math.min(1, Math.max(0, (s.hold - 0.5) / 0.45)));
        a.copy(d).addScaledVector(up, lift);
        if (!over && height < HAUL_LIFT * 0.55) {
          // Not high enough to come across yet: hold it out to the side it is on (forward, if it is right underneath).
          if (aside > 0.03) b.multiplyScalar(-1 / aside); else b.set(0, 0, 1).applyQuaternion(s.tq);
          a.addScaledVector(b, HAUL_CLEAR[i] - (aside > 0.03 ? aside : 0));
        }
        a.multiplyScalar(k * k);
        vc.subVectors(s.v, c);
        a.addScaledVector(vc, -2 * k);
        a.clampLength(0, 34);
        a.y -= GRAVITY * (1 - s.hold);
        s.v.addScaledVector(a, dt);
        s.w.addScaledVector(e, 110 * s.hold * dt);
        t.subVectors(s.w, below.w);
        s.w.addScaledVector(t, -(1 + 13 * s.hold) * dt);
        if (s.clock > HAUL_PATIENCE) {
          // It has got itself wedged: guide it the last of the way by hand.
          const f = Math.min(1, dt * (7 + (s.clock - HAUL_PATIENCE) * 45));
          s.p.addScaledVector(d, f);
          s.q.slerp(s.tq, f);
          s.v.lerp(c, f); s.w.lerp(below.w, f);
        }
        if (s.hold >= 1 && d.lengthSq() < 0.0009 && e.lengthSq() < 0.03) {
          s.state = SEATED; s.grace = 0.5;
          vc.subVectors(s.v, c);
          emit('seat', i, s.p, n.set(0, 1, 0), 0.6 + vc.length());
        }
      }

      s.p.addScaledVector(s.v, dt);
      const w = s.w.length();
      if (w > 22) s.w.multiplyScalar(22 / w);
      if (w > 1e-6) {
        const ha = Math.min(w, 22) * dt * 0.5, k = Math.sin(ha) / w;
        qa.set(s.w.x * k, s.w.y * k, s.w.z * k, Math.cos(ha));
        s.q.premultiply(qa).normalize();
      }
      const sp = s.v.length();
      if (sp > 11) s.v.multiplyScalar(11 / sp);
    }

    for (let i = 1; i < SETS; i++) {
      const s = sets[i];
      if (s.state !== SEATED) {
        cable(i, dt);
        // A set on its way back still cannot pass through the others; only its own seat lets it
        // down the last of the way.
        if (s.state === LOOSE || s.clock < HAUL_PATIENCE) {
          for (let o = 0; o < SETS; o++) {
            if (o === i || sets[o].state === HAUL) continue;
            if (s.state === HAUL && s.hold > 0.8 && o === i - 1) continue;
            boxes(i, o);
          }
        }
      }
      walls(i, half, dt);
    }
    ropes(dt, half);
  }

  return { sets, rope, pull, events, state, reset, step, knock, loosen, implode };
}

export type CrtSim = ReturnType<typeof crtSim>;
