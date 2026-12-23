import type { Point } from './pose.worker';

/**
 * Turns tracked joints into riding: which way you lean, how low you are, a hop, a grab.
 *
 * You stand side-on, as if your board pointed at the screen. Leaning over your toes or heels moves
 * your shoulders left or right in the picture, so steering is just how far they are from being
 * stacked over your feet, scaled to the range you showed during setup.
 */
export type Stage = 'find' | 'still' | 'lean' | 'ready';
export interface V { x: number; y: number; z: number }
export interface Body {
  stage: Stage;
  seen: boolean;
  feet: boolean;
  sideways: boolean;
  regular: boolean;
  steer: number;
  crouch: number;
  /** Power of a hop seen this frame, 0 for none. */
  pop: number;
  grab: 0 | 1 | 2;
  handsUp: boolean;
  /** Setup progress, 0..1. */
  still: number;
  leanLeft: number;
  leanRight: number;
  /** Directions in the travel frame: +x to your right, +y up, -z towards the screen. */
  arms: { upper: V; fore: V; sure: number }[];
  bend: number;
  tip: number;
  twist: number;
}

const J = { nose: 0, shoulderL: 11, shoulderR: 12, elbowL: 13, elbowR: 14, wristL: 15, wristR: 16, hipL: 23, hipR: 24, kneeL: 25, kneeR: 26, ankleL: 27, ankleR: 28 };
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
/** Prefer whichever side the camera can see. */
const blend = (a: Point, b: Point): Point => {
  const wa = a.v ** 3 + 1e-3;
  const wb = b.v ** 3 + 1e-3;
  const t = wb / (wa + wb);
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, z: 0, v: Math.max(a.v, b.v) };
};

/** One Euro filter: steady when you are still, quick when you move. */
function euro(minCut: number, beta: number) {
  let x = NaN;
  let dx = 0;
  return {
    next(v: number, dt: number) {
      if (Number.isNaN(x)) return (x = v);
      const a = (c: number) => 1 / (1 + 1 / (2 * Math.PI * c * dt));
      dx += ((v - x) / dt - dx) * a(1.2);
      x += (v - x) * a(minCut + beta * Math.abs(dx));
      return x;
    },
    reset() {
      x = NaN;
      dx = 0;
    },
  };
}

const LEAN_NEEDED = 0.10;

export function createReader() {
  const lean = euro(1.6, 9);
  const low = euro(1.4, 6);
  let last = 0;
  let since = 0; // seconds in the current stage
  let stage: Stage = 'find';
  let hold = 0;
  let acc: { lean: number; leg: number; body: number; torso: number; z: number; n: number } = { lean: 0, leg: 0, body: 0, torso: 0, z: 0, n: 0 };
  let ref = { lean: 0, leg: 1, body: 1, torso: 1, feet: true };
  let far: [number, number] = [0, 0];
  let range: [number, number] = [0.22, 0.22];
  let byWeight = false; // steer by where your weight is, not only your shoulders
  let guess = false; // setup was skipped: measure from the next good frame
  let up = 0;
  let calm = 0;
  let peak = 0;
  let rising = 0;
  let rest = 0;
  let prev: Point | null = null;
  const track: { t: number; y: number }[] = [];
  const b: Body = {
    stage, seen: false, feet: false, sideways: false, regular: true, steer: 0, crouch: 0, pop: 0, grab: 0, handsUp: false, still: 0, leanLeft: 0, leanRight: 0,
    arms: [0, 1].map(() => ({ upper: { x: 0, y: -1, z: 0 }, fore: { x: 0, y: -1, z: 0 }, sure: 0 })), bend: 0, tip: 0, twist: 0.7,
  };
  const go = (s: Stage) => {
    stage = b.stage = s;
    since = hold = 0;
    acc = { lean: 0, leg: 0, body: 0, torso: 0, z: 0, n: 0 };
  };

  return {
    body: b,
    /** Start setup again. After the lessons, steer by weight: sitting back turns you as much as leaning. */
    restart(weight = false) {
      go('find');
      byWeight = weight;
      guess = false;
      far = [0, 0];
      b.still = b.leanLeft = b.leanRight = b.steer = b.crouch = 0;
      lean.reset();
      low.reset();
    },
    /** Skip the rest of setup with sensible defaults. */
    accept() {
      guess = stage !== 'lean';
      range = [0.2, 0.2];
      go('ready');
    },
    feed(image: Point[] | null, world: Point[] | null, w: number, h: number, tMs: number): Body {
      const dt = last ? clamp((tMs - last) / 1000, 0.005, 0.2) : 0.033;
      last = tMs;
      since += dt;
      b.pop = 0;
      if (!image || !world) {
        b.seen = b.handsUp = false;
        up = 0;
        prev = null;
        track.length = 0;
        return b;
      }
      const p = (i: number): Point => ({ x: image[i].x * w, y: image[i].y * h, z: image[i].z * w, v: image[i].v * (image[i].y > 1.02 || image[i].y < -0.02 || image[i].x < -0.02 || image[i].x > 1.02 ? 0.2 : 1) });
      const S = blend(p(J.shoulderL), p(J.shoulderR));
      const Hp = blend(p(J.hipL), p(J.hipR));
      const K = blend(p(J.kneeL), p(J.kneeR));
      const A = blend(p(J.ankleL), p(J.ankleR));
      const torso = Math.hypot(S.x - Hp.x, S.y - Hp.y);
      b.seen = S.v > 0.5 && Hp.v > 0.45 && torso > h * 0.06;
      b.feet = A.v > 0.5;
      if (!b.seen) {
        b.handsUp = false;
        return b;
      }
      if (guess) {
        // Assume you are standing up straight; leaning is measured from vertical.
        ref = { lean: 0, leg: b.feet ? A.y - Hp.y : torso, body: b.feet ? A.y - S.y : torso * 2.6, torso, feet: b.feet };
        b.regular = image[J.shoulderL].z <= image[J.shoulderR].z;
        guess = false;
      }
      const feet = stage === 'find' || stage === 'still' ? b.feet : ref.feet && b.feet;
      const body = feet ? A.y - S.y : torso * 2.6;
      b.sideways = Math.abs(p(J.shoulderL).x - p(J.shoulderR).x) < torso * 0.55;

      // ---------- lean ----------
      const size = stage === 'find' || stage === 'still' ? Math.max(body, 1) : ref.body;
      const standing = feet && (stage !== 'lean' && stage !== 'ready' ? true : ref.feet);
      // Someone sitting back over their heels has their shoulders above their feet, so count the hips as well.
      const raw = standing && byWeight ? (0.675 * (S.x + Hp.x - 2 * A.x)) / size : standing ? (S.x - A.x) / size + (0.3 * (S.x - Hp.x)) / size : (0.85 * (S.x - Hp.x)) / size;
      // The camera's left is your right.
      const tilt = lean.next(-raw, dt);

      // ---------- setup ----------
      const speed = prev ? Math.hypot(S.x - prev.x, S.y - prev.y) / size / dt : 1;
      prev = S;
      calm += (speed - calm) * Math.min(1, dt * 6);
      if (stage === 'find') {
        hold = b.feet ? hold + dt : 0;
        if (hold > 0.5 || since > 8) go('still');
      } else if (stage === 'still') {
        const ok = calm < 0.22 && (b.sideways || since > 6);
        hold = ok ? hold + dt : Math.max(0, hold - dt * 2);
        b.still = clamp(hold / 1.1);
        if (ok) {
          acc.lean += tilt;
          acc.leg += feet ? A.y - Hp.y : torso;
          acc.body += body;
          acc.torso += torso;
          acc.z += image[J.shoulderL].z - image[J.shoulderR].z;
          acc.n++;
        } else if (hold === 0) acc = { lean: 0, leg: 0, body: 0, torso: 0, z: 0, n: 0 };
        if (hold > 1.1 && acc.n) {
          const n = acc.n;
          ref = { lean: acc.lean / n, leg: acc.leg / n, body: acc.body / n, torso: acc.torso / n, feet: b.feet };
          b.regular = acc.z <= 0; // left shoulder nearer the screen
          far = [0, 0];
          go('lean');
        }
      }
      const off = tilt - ref.lean;
      if (stage === 'lean') {
        far = [Math.max(far[0], -off), Math.max(far[1], off)];
        b.leanLeft = clamp(far[0] / LEAN_NEEDED);
        b.leanRight = clamp(far[1] / LEAN_NEEDED);
        range = far.map((v) => clamp(v * 0.85, 0.11, 0.3)) as [number, number];
        if (b.leanLeft >= 1 && b.leanRight >= 1 && Math.abs(off) < 0.06) go('ready');
      }

      if (stage === 'lean' || stage === 'ready') {
        const k = off / (off < 0 ? range[0] : range[1]);
        const dead = 0.07;
        b.steer = Math.sign(k) * clamp((Math.abs(k) - dead) / (1 - dead)) ** 1.1;
        // How much shorter your legs have become.
        const legs = ref.feet && b.feet ? (A.y - Hp.y) / ref.leg : 1 - (Math.max(0, Hp.y - (track[0]?.y ?? Hp.y)) / ref.leg) * 0.5;
        b.crouch = clamp((0.93 - low.next(legs, dt)) / 0.27);
      }

      // ---------- hop ----------
      track.push({ t: tMs, y: Hp.y });
      while (track.length > 2 && tMs - track[0].t > 130) track.shift();
      const first = track[0];
      const span = (tMs - first.t) / 1000;
      if (stage === 'ready' && span > 0.045) {
        const rise = (first.y - Hp.y) / ref.body;
        const v = rise / span;
        rest -= dt;
        // Wait for the fastest part of the rise, so one hop is one jump of the right size.
        if (v > 0.62 && rise > 0.035 && rest <= 0) {
          rising += dt;
          if (v > peak) peak = v;
          if (v < peak * 0.92 || rising > 0.14) {
            b.pop = clamp((peak - 0.45) / 1.0, 0.25, 1);
            rest = 0.7;
            rising = peak = 0;
          }
        } else if (rising) {
          if (rest <= 0) {
            b.pop = clamp((peak - 0.45) / 1.0, 0.25, 1);
            rest = 0.7;
          }
          rising = peak = 0;
        }
      }

      // ---------- hands ----------
      const wl = p(J.wristL);
      const wr = p(J.wristR);
      const top = p(J.nose).y - torso * 0.12;
      up = wl.y < top && wr.y < top && Math.min(wl.v, wr.v) > 0.3 ? up + dt : 0;
      b.handsUp = up > 0.55;
      const reach = (q: Point) => q.v > 0.45 && K.v > 0.4 && q.y > K.y - torso * 0.22;
      const nearL = b.regular;
      b.grab = reach(wl) ? (nearL ? 1 : 2) : reach(wr) ? (nearL ? 2 : 1) : 0;

      // ---------- the rider copies you ----------
      const q = (i: number): V => ({ x: -world[i].x, y: -world[i].y, z: world[i].z });
      const dir = (a: V, c: V): V => {
        const d = { x: c.x - a.x, y: c.y - a.y, z: c.z - a.z };
        const l = Math.hypot(d.x, d.y, d.z) || 1;
        return { x: d.x / l, y: d.y / l, z: d.z / l };
      };
      const ease = 1 - Math.exp(-dt * 14);
      const chase = (o: V, t: V) => {
        o.x += (t.x - o.x) * ease;
        o.y += (t.y - o.y) * ease;
        o.z += (t.z - o.z) * ease;
      };
      const [sl, sr] = [q(J.shoulderL), q(J.shoulderR)];
      ([[J.shoulderL, J.elbowL, J.wristL], [J.shoulderR, J.elbowR, J.wristR]] as const).forEach(([s, e, r], i) => {
        const arm = b.arms[i];
        chase(arm.upper, dir(q(s), q(e)));
        chase(arm.fore, dir(q(e), q(r)));
        arm.sure += (Math.min(world[e].v, world[r].v) - arm.sure) * ease;
      });
      const hl = q(J.hipL);
      const hr = q(J.hipR);
      const spine = dir({ x: (hl.x + hr.x) / 2, y: (hl.y + hr.y) / 2, z: (hl.z + hr.z) / 2 }, { x: (sl.x + sr.x) / 2, y: (sl.y + sr.y) / 2, z: (sl.z + sr.z) / 2 });
      const m = b.regular ? 1 : -1;
      b.tip += (clamp(Math.atan2(spine.x * m, Math.max(spine.y, 0.1)), -0.5, 1.1) - b.tip) * ease;
      b.bend += (clamp(Math.atan2(-spine.z, Math.max(spine.y, 0.1)), -0.4, 0.4) * 0.5 - b.bend) * ease;
      const across = dir(sr, sl);
      const chest = { x: -across.z * m, z: across.x * m };
      b.twist += (clamp(Math.atan2(-chest.z * m, chest.x), -0.6, 1.4) - b.twist) * ease;
      return b;
    },
  };
}
export type Reader = ReturnType<typeof createReader>;
