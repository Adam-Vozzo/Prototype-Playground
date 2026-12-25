/** People who live here: who they are, what they say and how they carry themselves. Their bodies are in folk.ts. */
import * as THREE from 'three';
import type { FloorId, Friend } from '../core/types';
import { clamp, ease, easeAngle, smooth, Spring, wrapAngle } from '../core/math';
import { Rig } from '../look/rig';
import type { Stage } from '../look/stage';
import { folk, type Folk, type Part } from './folk';

export interface Tenant {
  id: string;
  name: string;
  floor: Exclude<FloorId, 0>;
  /** Said when you find them, and a few things said on the landing. */
  found: string;
  lines: string[];
  /** What having them on the landing gives you. */
  gives: string;
}
export const TENANTS: Tenant[] = [
  {
    id: 'zora', name: 'Zora from 14', floor: 1, found: 'I pressed the button in March. Good. You’re quick.', gives: 'Opens the stall',
    lines: [
      'Everything is for sale. It was all somebody else’s.',
      'They metered my kettle, so I boil it on the stairs.',
      'No refunds. I do sell the refund form.',
      'The cupboard comes with me. The flat can stay.',
      'Sit. You’re flickering. When did you last have soup?',
      'I’ve lived on fourteen for thirty years. It used to be nine.',
    ],
  },
  {
    id: 'anton', name: 'Anton, heating', floor: 2, found: 'It is not broken. It is on schedule.', gives: 'Rewires kit for coupons',
    lines: [
      'Warm hands, warm solder.',
      'The heating comes on the first of the month. Nobody said which month.',
      'I lagged the pipes and there was some left over.',
      'Listen. That knock is hot water. The other knock is the Authority.',
      'Never hurry a valve.',
      'The gauge says nine. It has always said nine. I find it restful.',
    ],
  },
  {
    id: 'pim', name: 'Pim and the birds', floor: 3, found: 'Don’t mind them. They only bite officials.', gives: 'Another shelf on the stall',
    lines: [
      'They say it’s going to be a Tuesday.',
      'Eleven of them. Twelve if it’s windy.',
      'This one’s called Door. She comes when you knock.',
      'We had a permit. They ate it.',
      'If you stand still long enough you’re a ledge. It’s quite nice.',
      'The Authority counts them every week. They move about.',
    ],
  },
];
export const tenant = (id: string): Tenant => TENANTS.find((t) => t.id === id) ?? TENANTS[0];

/** When the thing leaves the hand, seconds into a throw. sim/friends.ts lets go at the same moment. */
export const RELEASE = 0.26;

const POSE = [
  // hips up, body pitch (stoop), twist, roll, head pitch, yaw and roll
  'y', 'z', 'p', 'w', 'r', 'hp', 'hw', 'hr',
  // each arm: forwards, outwards, elbow
  'rf', 'ro', 're', 'lf', 'lo', 'le',
  // eyes open, brows up, head sunk into the collar, feet apart
  'ey', 'br', 'sk', 'ft',
  // startled birds, rattled crockery, turning valves
  'fuss',
] as const;
type Pose = Record<(typeof POSE)[number], number>;
const blank = (): Pose => Object.fromEntries(POSE.map((k) => [k, 0])) as Pose;

const DOWN = new THREE.Vector3(0, -1, 0);
const tmp = new THREE.Vector3();
const S = Math.sin;
/** A soft bump: 0 → 1 → 0 between a and b. */
const bump = (a: number, b: number, v: number) => (v <= a || v >= b ? 0 : S(((v - a) / (b - a)) * Math.PI));
/** A steady noise in 0–1 that holds still, then moves on: glances, pecks, hops. */
const held = (t: number, every: number, seed: number) => {
  const n = Math.floor(t / every) + seed * 17.3;
  const v = S(n * 127.1 + seed * 311.7) * 43758.5;
  return v - Math.floor(v);
};

export class TenantView {
  readonly object = new THREE.Group();
  private rig: Rig<Part>;
  private f: Folk;
  private now = blank();
  private want = blank();
  private stride = 0;
  private walk = 0;
  private yaw = 0;
  private blink = 2;
  private seed: number;
  private speedWas = 0;
  private swing = new Spring(0, 60, 5);
  private sway = new Spring(0, 45, 4);
  private spin = 0;
  private needle = new Spring(0, 180, 7);
  private tapWas = 0;

  constructor(
    stage: Stage,
    private id: string,
  ) {
    this.f = folk(id);
    this.rig = new Rig(this.f.model, stage);
    this.object.add(this.rig.object);
    this.seed = id === 'zora' ? 1 : id === 'anton' ? 2 : 3;
    this.idle(0);
    Object.assign(this.now, this.want);
  }

  /** Standing about being themselves. */
  private idle(t: number): void {
    const q = this.want;
    for (const k of POSE) q[k] = 0;
    q.ey = 1;
    q.ft = 1;
    const breath = S(t * 1.7 + this.seed);
    q.y = breath * 0.006;
    q.p = 0.04 + breath * 0.012;
    q.hw = (held(t, 2.3, this.seed) - 0.5) * 0.9;
    q.hp = (held(t, 2.3, this.seed + 5) - 0.5) * 0.16;
    if (this.id === 'zora') {
      q.p += 0.16;
      q.hp -= 0.14;
      Object.assign(q, { rf: 0.35, ro: 0.28, re: 0.7, lf: 0.35, lo: 0.28, le: 0.7 });
    } else if (this.id === 'anton') {
      q.r = S(t * 0.6) * 0.04;
      Object.assign(q, { rf: 0.12, ro: 0.42, re: 0.3, lf: 0.12, lo: 0.42, le: 0.3 });
    } else {
      q.r = S(t * 0.8) * 0.05;
      q.p -= 0.02;
      q.hp += 0.1;
      Object.assign(q, { rf: 0.1, ro: 0.5, re: 0.25, lf: 0.1, lo: 0.5, le: 0.25 });
    }
  }

  /** On the landing they have things to do. */
  private business(t: number, st: number): void {
    const q = this.want;
    if (this.id === 'zora') {
      // counts the takings from one hand into the other, and checks nobody's looking
      const look = bump(4.4, 6, t % 6);
      const tick = Math.max(0, S(t * 5.2)) * (1 - look);
      q.lf = 0.75;
      q.lo = 0.1;
      q.le = 1.25;
      q.rf = 0.8 + tick * 0.14;
      q.ro = 0.02;
      q.re = 1.3 - tick * 0.35;
      q.hp = 0.34 * (1 - look) - 0.06;
      q.hw = 0.08 + S(t * 2.6) * 0.03 * (1 - look) + look * S(((t % 6) - 4.4) * 4) * 0.8;
      q.ey = 0.75 + look * 0.35;
      q.br = look * 0.02;
    } else if (this.id === 'anton') {
      // raps the gauge with a knuckle, then listens to it
      const c = t % 7;
      const rap = c < 2 ? Math.max(0, S(c * 9.4)) : 0;
      if (rap > 0.8 && this.tapWas <= 0.8) this.needle.kick(9);
      this.tapWas = rap;
      const on = smooth(0, 0.3, c) * smooth(4.2, 3.4, c);
      q.rf += on * 0.75;
      q.ro += on * -0.35;
      q.re += on * 1.55 + rap * 0.22;
      q.hp += on * 0.34;
      q.hw = on * 0.18 + (1 - on) * q.hw * 0.6;
      q.hr = on * 0.2 * smooth(1.8, 2.4, c);
      q.ey = 1 - 0.65 * on * smooth(2, 2.5, c);
      q.br = on * 0.012;
      q.fuss = smooth(4.6, 5, c) * smooth(6.8, 6.2, c);
      q.lf += q.fuss * 0.3;
    } else {
      // arms out: somebody has to be the ledge
      const up = 0.5 + 0.5 * S(t * 0.5);
      q.ro = 1.0 + up * 0.22;
      q.lo = 1.05 + (1 - up) * 0.22;
      q.re = q.le = 0.12;
      q.rf = q.lf = 0.12;
      q.hp = -0.1 + 0.2 * held(t, 3.1, 4);
      q.hw = (held(t, 3.1, 7) - 0.5) * 1.5;
      q.hr = (held(t, 3.1, 9) - 0.5) * 0.4;
      q.br = 0.01;
    }
    void st;
  }

  private act(f: Friend, t: number): number {
    const q = this.want;
    const s = f.st;
    if (f.state === 'throw') {
      const back = smooth(0, RELEASE * 0.75, s);
      const go = smooth(RELEASE - 0.07, RELEASE + 0.04, s);
      const off = smooth(RELEASE + 0.16, 0.55, s);
      const k = 1 - off;
      q.ey = 1.1;
      q.br = -0.008;
      if (this.id === 'zora') {
        // overarm, with the whole cupboard behind it
        q.rf = q.rf * off + k * (2.7 * back - 1.7 * go);
        q.ro = q.ro * off + k * 0.25;
        q.re = q.re * off + k * (1.2 * back - 1.1 * go);
        q.lf += k * 0.9;
        q.w += k * (-0.7 * back + 1.15 * go);
        q.p += k * (-0.22 * back + 0.62 * go);
        q.y += k * (0.05 * go - 0.03 * back);
      } else if (this.id === 'anton') {
        // underarm, both hands: he has moved heavier
        q.rf = q.rf * off + k * (-0.5 * back + 2.2 * go);
        q.lf = q.lf * off + k * (-0.4 * back + 2.0 * go);
        q.ro = q.ro * off + k * 0.12;
        q.lo = q.lo * off + k * 0.12;
        q.re = q.le = 0.25;
        q.p += k * (0.42 * back - 0.62 * go);
        q.y += k * (-0.1 * back + 0.12 * go);
      } else {
        // not so much a throw as a request
        q.rf = q.rf * off + k * (0.6 * back + 1.0 * go);
        q.ro = q.ro * off + k * (0.5 * back - 0.4 * go);
        q.re = q.re * off + k * (1.4 * back - 1.3 * go);
        q.w += k * (-0.3 * back + 0.6 * go);
        q.p += k * 0.16 * go;
        q.lo += k * 0.6;
        q.fuss = k;
      }
      return 0.035;
    }
    if (f.state === 'cower') {
      const shake = S(t * 31) * 0.02;
      const peep = bump(1.6, 2.5, s % 3.2);
      q.r += shake;
      q.ey = 0.35 + peep * 0.9;
      q.br = 0.016;
      if (this.id === 'zora') {
        // under the cupboard, like a tortoise
        Object.assign(q, { y: -0.22, p: 1.0 - peep * 0.12, hp: -0.62 - peep * 0.25, hw: peep * 0.5, rf: 1.5, ro: 0.2, re: 1.5, lf: 1.5, lo: 0.2, le: 1.5, sk: 0.04, ft: 1.2 });
      } else if (this.id === 'anton') {
        // pulls his head in and becomes plumbing
        Object.assign(q, { y: -0.17, p: 0.1, hp: 0.12, hw: peep * 0.4, rf: 0.7, ro: 0.05, re: 1.9, lf: 0.7, lo: 0.05, le: 1.9, sk: 0.25 * (1 - peep * 0.7), ft: 1.15 });
      } else {
        // wraps up; the birds can see to themselves
        Object.assign(q, { y: -0.34, p: 0.62, hp: -0.15 - peep * 0.3, hw: -peep * 0.5, rf: 1.35, ro: -0.25, re: 1.75, lf: 1.35, lo: -0.25, le: 1.75, sk: 0.08, ft: 0.9 });
      }
      q.fuss = 0.5;
      return 0.07;
    }
    if (f.state === 'wave') {
      const on = smooth(0, 0.18, s);
      const w = S(s * 13);
      q.hp = -0.12 * on;
      q.hw = 0;
      q.br = 0.016 * on;
      q.ey = 1.12;
      if (this.id === 'zora') {
        q.ro = 2.35 + w * 0.32;
        q.rf = 0.2;
        q.re = 0.35 + w * 0.2;
        q.lf = 0.5;
        q.lo = 0.7;
        q.le = 1.7;
        q.r = 0.1 * on + w * 0.03;
        q.y += Math.abs(w) * 0.02;
      } else if (this.id === 'anton') {
        // one hand, once, held up; then a nod
        q.ro = 0.35;
        q.rf = 2.5;
        q.re = 0.35 + S(s * 5) * 0.12;
        q.hp += bump(0.6, 1.2, s % 1.8) * 0.4;
        q.p -= 0.05;
      } else {
        q.ro = 1.9 + w * 0.45;
        q.lo = 1.9 + w * 0.45;
        q.re = q.le = 0.1;
        q.y += Math.abs(S(s * 6.5)) * 0.05;
        q.fuss = 1;
      }
      return 0.06;
    }
    return 0.09;
  }

  pose(f: Friend, dt: number, t: number): void {
    const { rig, now, want, id } = this;
    const n = rig.node;
    rig.reset();
    const speed = Math.hypot(f.vx, f.vz);
    this.idle(t);
    if (f.state === 'home') this.business(t, f.st);
    // walking: leaning on it, arms going
    this.walk = ease(this.walk, clamp(speed / 1.2, 0, 1), 0.07, dt);
    const run = clamp(speed / 5.5, 0, 1.2);
    const half = this.f.step * (0.75 + run * 0.6);
    const stance = 0.6 - run * 0.08;
    this.stride = (this.stride + (speed * dt * stance) / (2 * half)) % 1;
    const c = this.stride * Math.PI * 2;
    const k = this.walk;
    if (k > 0.01) {
      const arm = 0.35 + run * 0.55;
      want.p += k * (0.06 + run * 0.2);
      want.hp -= k * (0.02 + run * 0.12);
      want.hw *= 1 - k * 0.7;
      want.rf += k * S(c) * arm;
      want.lf -= k * S(c) * arm;
      want.w += k * S(c) * 0.13;
      want.r += k * Math.cos(c) * (id === 'anton' ? 0.13 : id === 'zora' ? 0.09 : 0.05);
      want.y += k * (Math.abs(Math.cos(c)) - 0.6) * (id === 'pim' ? 0.07 : 0.045);
      want.fuss = Math.max(want.fuss, k * run * 0.35);
      if (id === 'pim') {
        // coat-tails and sleeves out behind, and nobody falls off
        want.ro += k * run * 0.45;
        want.lo += k * run * 0.45;
      } else if (id === 'zora' && run > 0.5) {
        // holds the cupboard on by its straps
        want.lf = 0.9;
        want.lo = 0.15;
        want.le = 1.9;
      }
    }
    const tc = this.act(f, t);
    for (const key of POSE) now[key] = dt > 0 ? ease(now[key], want[key], key === 'fuss' ? 0.15 : tc, dt) : now[key];

    // turned towards you even while the thing they stand in isn't
    this.yaw = dt > 0 ? easeAngle(this.yaw, wrapAngle(f.yaw - this.object.rotation.y), 0.1, dt) : this.yaw;
    if (Math.abs(wrapAngle(f.yaw - this.object.rotation.y)) < 1e-3) this.yaw = 0;
    n.root.rotation.y = this.yaw;

    const F = this.f;
    n.hips.position.y += now.y;
    n.hips.position.z += now.z - now.p * 0.07;
    n.hips.rotation.set(now.p * 0.25, -now.w * 0.3, now.r * 0.5);
    n.body.rotation.set(now.p * 0.75, now.w, now.r * 0.6);
    n.head.position.y -= now.sk;
    n.head.rotation.set(now.hp - now.p * 0.62, now.hw - now.w * 0.6, now.hr - now.r * 0.7);
    n.armR.rotation.set(-now.rf, 0, -now.ro);
    n.handR.rotation.x = -now.re;
    n.armL.rotation.set(-now.lf, 0, now.lo);
    n.handL.rotation.x = -now.le;

    // feet: planted while they carry him, lifted while they don't
    for (const [side, leg, foot] of [[1, n.legL, n.footL], [-1, n.legR, n.footR]] as const) {
      const ph = (this.stride + (side > 0 ? 0 : 0.5)) % 1;
      const up = ph > stance ? (ph - stance) / (1 - stance) : 0;
      const z = up ? -half + 2 * half * smooth(0, 1, up) : half - (2 * half * ph) / stance;
      foot.position.x = side * F.gap * (1 + (now.ft - 1));
      foot.position.z = z * k + (1 - k) * (side > 0 ? 0.03 : -0.02);
      foot.position.y += S(up * Math.PI) * F.lift * (1 + run) * k;
      foot.rotation.x = k * (up ? 0.7 * (1 - up) - 0.35 * smooth(0.5, 1, up) : 0.5 * smooth(stance * 0.72, stance, ph));
      foot.rotation.y = side * 0.16 * (1 - k * 0.6);
      leg.position.y = n.hips.position.y;
      leg.position.z = n.hips.position.z;
      tmp.copy(foot.position).sub(leg.position);
      tmp.y += 0.05;
      leg.scale.set(1, tmp.length(), 1);
      leg.quaternion.setFromUnitVectors(DOWN, tmp.normalize());
    }

    // eyes
    this.blink -= dt;
    if (this.blink < 0) this.blink = 1.6 + held(t, 0.1, this.seed) * 3;
    n.eyes.scale.y = clamp(this.blink < 0.11 ? 0.12 : now.ey, 0.1, 1.2);
    n.eyes.position.x = clamp(now.hw * 0.02, -0.012, 0.012);
    n.brow.position.y += now.br;
    n.held.scale.setScalar(f.state === 'throw' && f.st < RELEASE ? smooth(0, 0.08, f.st) : 0);

    // everything they carry
    const jerk = dt > 0 ? (speed - this.speedWas) / dt : 0;
    this.speedWas = speed;
    const sw = this.swing.step(clamp(jerk * 0.02, -0.5, 0.5) + k * S(c * 2) * 0.12 + now.p * -0.4, dt);
    const sy = this.sway.step(-now.r * 0.8 + k * S(c) * 0.1, dt);
    if (id === 'zora') {
      n.x2.rotation.x = sy * 1.4 + Math.max(0, S(c)) * 0.2 * k;
      n.x2.rotation.z = -sw * 1.4;
      n.x3.rotation.x = -sy * 1.4 + Math.max(0, -S(c)) * 0.2 * k;
      n.x3.rotation.z = sw * 1.5;
      n.x4.rotation.x = -sy * 1.6;
      n.x4.rotation.z = sw * 1.1;
      const rattle = Math.max(now.fuss, k * run);
      n.x1.position.y += Math.abs(S(t * 19)) * 0.03 * rattle;
      n.x1.rotation.z = S(t * 23) * 0.12 * rattle;
      n.x0.rotation.z = -sy * 0.12;
    } else if (id === 'anton') {
      this.spin += dt * (now.fuss * 3 + k * run * 2);
      n.x0.rotation.z = this.spin;
      n.x1.rotation.z = -0.9 + this.needle.step(k * 0.4 + (f.state === 'cower' ? 1.4 + S(t * 40) * 0.2 : 0), dt);
    } else {
      (['x0', 'x1', 'x2', 'x3', 'x4', 'x5'] as const).forEach((name, i) => {
        const b = n[name];
        const fuss = now.fuss;
        const hop = Math.max(0, S(t * (11 + i * 1.7) + i * 2)) * fuss;
        const peck = held(t, 0.9, i + 1) > 0.72 ? Math.abs(S(t * 9)) * (1 - fuss) : 0;
        const pocket = i >= 3;
        b.position.y += hop * (pocket ? 0.05 : 0.09) - (f.state === 'cower' && pocket ? 0.1 : 0);
        b.rotation.y += (held(t, 1.3 + i * 0.27, i + 11) - 0.5) * (pocket ? 1.2 : 2.2);
        b.rotation.x += peck * 0.55 - (i === 0 ? now.hp * 0.6 : pocket ? 0 : now.p * 0.7);
        if (!pocket) b.rotation.z += -now.r - (i === 1 ? -1 : i === 2 ? 1 : 0) * 0.06 + S(t * 24 + i) * 0.14 * fuss;
      });
    }
    rig.update(dt);
  }

  dispose(): void {
    this.object.removeFromParent();
    this.rig.dispose();
  }
}
