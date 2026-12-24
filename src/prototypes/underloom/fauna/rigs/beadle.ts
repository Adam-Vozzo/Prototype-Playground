import * as T from 'three';
import type { Rig, RigMaker, RigState, V3 } from '../../game/types';
import { Skin } from '../../look/materials';
import { aim, ease, Foot, frame, loadFigure, pulse, reach, Spring, toward } from '../../people/figure';
import url from '../../models/Beadle.glb?url';

/** Optional extras a Beadle has over other rigs. */
export interface BeadleRig extends Rig {
  /** The bell has cracked for good: the loose piece hangs open and the felt inside shows. */
  crack(on: boolean): void;
}

/**
 * A stance in numbers, metres and radians, in the figure's own space. Acts write a wanted stance, and the body
 * catches up at its own pace; blows are written frame by frame so they land exactly on time.
 */
const still = {
  drop: 0.02, // hips below standing height
  lean: 0.1, // forward from the hips
  sway: 0,
  twist: 0,
  nod: 0.06, // bell forward
  turn: 0,
  cock: 0, // bell to the side
  // Right fist, where it holds the pole.
  rx: -0.5,
  ry: 0.96,
  rz: 0.36,
  // Left wrist, or the left fist when `both` is 1.
  lx: 0.47,
  ly: 0.42,
  lz: 0.08,
  both: 0,
  /** Pole: angle from upright (forward), heading, and how far up it the fist is. */
  angle: 0.1,
  yaw: 0,
  slide: 0.8,
  /** 1 = the butt is planted and walks like a third foot. */
  staff: 1,
  curl: 0.35,
  slit: 0,
  shard: 0,
  wide: 0.15,
};
type Stance = typeof still;
const keys = Object.keys(still) as (keyof Stance)[];

const UPPER = 0.52,
  FORE = 0.56,
  THIGH = 0.43,
  SHIN = 0.4,
  ANKLE = 0.09;
const back = new T.Vector3(0, 0, -1),
  front = new T.Vector3(0, 0, 1),
  up = new T.Vector3(0, 1, 0);
/** Fingers and thumb of a hand held up beside the bell. */
const cup = new T.Vector3(-0.3, 1, 0.1),
  across = new T.Vector3(-1, 0, -0.2);
/** The snuffer's hood, crown to lip and back up inside: radius, distance down it (metres), colour. A little proud of the brass. */
const coals: [number, number, string][] = [
  [0.028, 0.024, '#7d1c10'],
  [0.069, -0.028, '#a92a17'],
  [0.126, -0.178, '#d9482b'],
  [0.194, -0.3, '#ff8a52'],
  [0.138, -0.276, '#ef5a30'],
  [0.034, -0.04, '#a92a17'],
];
/** Red heat for the snuffer: worn only while a blow is coming, so its size and its reach can be read against a dark wall. */
function embers(skin: Skin) {
  const shape = new T.LatheGeometry(
    coals.map(([r, y]) => new T.Vector2(r, y)),
    10,
  );
  const c = new T.Color(),
    paint: number[] = [];
  // LatheGeometry goes round the axis, and up the outline at each stop. Every other stave a shade darker.
  for (let i = 0; i <= 10; i++) for (const k of coals) c.set(k[2]).multiplyScalar(i % 2 ? 0.86 : 1).toArray(paint, paint.length);
  shape.setAttribute('color', new T.Float32BufferAttribute(paint, 3));
  const mesh = new T.Mesh(shape, skin.material(null, { glow: 1 }));
  // Where tools/underloom/Beadle/build.py hangs the hood on the pole.
  mesh.position.set(0, 2.03, 0.14);
  mesh.rotation.x = T.MathUtils.degToRad(-82);
  mesh.visible = false;
  return mesh;
}
const reduced = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

export const beadle: RigMaker = async (seed = Math.random() * 1000) => {
  const skin = new Skin();
  const fig = await loadFigure(url, skin);
  const { node, bones: b } = fig;
  // The pole and the clogs are placed directly, so they leave the limbs and hang off the figure itself.
  const home = new Map<T.Object3D, V3>();
  for (const o of [b.pole, b.footL, b.footR]) {
    node.add(o);
    home.set(o, new T.Vector3());
  }
  const hot = embers(skin);
  b.pole.add(hot);
  const now: Stance = { ...still },
    want: Stance = { ...still };
  const feet = [new Foot(new T.Vector3(0.15, 0, 0.02), 0.95, 0.14, 0.42), new Foot(new T.Vector3(-0.15, 0, 0.02), 0.95, 0.14, 0.42)];
  const staff = new Foot(new T.Vector3(-0.52, 0, 0.42), 1.1, 0.2, 0.36);
  const swingX = new Spring(60, 2.6),
    swingZ = new Spring(60, 2.6),
    tongueX = new Spring(34, 1.4),
    tongueZ = new Spring(34, 1.4),
    ropeX = new Spring(46, 2),
    ropeZ = new Spring(46, 2),
    sink = new Spring(120, 13),
    flap = new Spring(90, 3.5),
    dent = new Spring(560, 15);
  const was = new T.Vector3(),
    push = new T.Vector3(),
    look = new T.Vector3(),
    spot = new T.Vector3(),
    pole = new T.Vector3(),
    fist = new T.Vector3(),
    fore = new T.Vector3(),
    hold = new T.Vector3(),
    q = new T.Quaternion(),
    planted = new T.Quaternion(),
    turned = new T.Quaternion(),
    e = new T.Euler(0, 0, 0, 'YXZ'),
    n = new T.Matrix4(),
    s1 = new T.Vector3();
  const local = [new T.Vector3(), new T.Vector3()];
  let cracked = false,
    knocked = -1,
    acted = '';

  /** Close a hand on the bar through `grip` along `along`; returns the wrist's place in `out`. */
  const palm = { L: new T.Vector3(-0.065, -0.24, 0), R: new T.Vector3(0.065, -0.24, 0) };
  function clasp(side: 'L' | 'R', grip: V3, along: V3) {
    const arm = b['arm' + side],
      low = b['fore' + side],
      hand = b['hand' + side];
    frame(arm.parent!, node, n);
    s1.copy(arm.position).applyMatrix4(n);
    fore.copy(grip).sub(s1).normalize();
    for (let i = 0; i < 2; i++) {
      // The bar runs along the hand's own Z, thumb towards the hood; the fingers continue the forearm.
      fore.addScaledVector(along, -fore.dot(along)).normalize();
      aim(fore, along, q);
      hold.copy(palm[side]).applyQuaternion(q);
      spot.copy(grip).sub(hold);
      const f = reach(node, arm, low, UPPER, FORE, spot, elbow[side], -1);
      hand.quaternion.copy(f).invert().multiply(q);
      fore.copy(up).negate().applyQuaternion(f);
    }
  }
  const elbow = { L: new T.Vector3(0.75, -0.2, -0.7), R: new T.Vector3(-0.75, -0.2, -0.7) };

  function act(s: RigState) {
    const w = want,
      p = s.actPhase,
      t = s.time + seed;
    Object.assign(w, still);
    let rate = 9;
    const speed = Math.hypot(s.vel.x, s.vel.z);
    // Arms swing against the legs because the legs are where they are, not because a clock says so.
    const step = local[1].z - local[0].z;
    w.lz += step * 0.75;
    w.ly += Math.abs(step) * 0.12;
    w.twist = -step * 0.14;
    w.lean += Math.min(0.2, speed * 0.05);
    const a = s.dead ? 'dead' : s.act;
    switch (a) {
      case 'alert':
        // It has no ears. It cups a hand to where one would be.
        w.cock = -0.36;
        w.nod = 0.02;
        w.lean = 0.02;
        w.lx = 0.6;
        w.ly = 1.58;
        w.lz = 0.12;
        w.curl = 0.4;
        rate = 13;
        break;
      case 'windup': {
        const k = ease(p / 0.62);
        w.lean = 0.12 - 0.3 * k;
        w.drop = 0.02 + 0.06 * k;
        w.nod = -0.16 * k;
        w.rx = -0.14 - 0.1 * (1 - k);
        w.ry = 1.02 + 0.76 * k;
        w.rz = 0.42 - 0.3 * k;
        w.both = 1;
        w.angle = 0.1 - 0.75 * k;
        w.slide = 0.62;
        w.staff = 0;
        w.slit = ease(p * 3);
        w.wide = 0.24;
        w.curl = 1;
        rate = 26;
        break;
      }
      case 'slam':
      case 'attack': {
        // Over the top like a felled tree: slow for a third of it, then all at once.
        const k = Math.min(1, p) ** 2.2;
        w.lean = -0.18 + 0.72 * k;
        w.drop = 0.08 + 0.12 * k;
        w.nod = -0.16 + 0.4 * k;
        w.rx = -0.14 + 0.12 * k;
        w.ry = 1.78 - 0.92 * k + 0.16 * Math.sin(k * Math.PI);
        w.rz = 0.12 + 0.5 * k + 0.22 * Math.sin(k * Math.PI);
        w.both = 1;
        w.angle = -0.65 + 2.53 * k;
        w.slide = 0.62 + 0.14 * k;
        w.staff = 0;
        w.slit = 1;
        w.wide = 0.26;
        w.curl = 1;
        rate = 200;
        break;
      }
      case 'recover': {
        // The hood has sucked itself onto the floor. Two tugs, then it gives.
        const tug = pulse(p, 0.3, 0.16) + pulse(p, 0.6, 0.18),
          free = ease((p - 0.76) / 0.24);
        w.lean = 0.54 - 0.34 * tug - 0.44 * free;
        w.drop = 0.2 - 0.06 * tug - 0.18 * free;
        w.nod = 0.24 - 0.2 * tug - 0.18 * free;
        w.rx = -0.02 - 0.42 * free;
        w.ry = 0.86 + 0.05 * tug + 0.12 * free;
        w.rz = 0.62 - 0.06 * tug - 0.22 * free;
        w.both = 1 - free;
        w.angle = 1.88 - 0.05 * tug - 1.7 * free;
        w.slide = 0.76;
        w.staff = free;
        w.wide = 0.26 - 0.1 * free;
        w.curl = 1 - 0.65 * free;
        rate = 24;
        break;
      }
      case 'sweep': {
        const k = ease(p);
        w.lean = 0.4;
        w.drop = 0.2;
        w.twist = 0.75 - 1.5 * k;
        w.nod = 0.14;
        w.turn = -w.twist * 0.7;
        w.rx = 0.1 - 0.36 * k;
        w.ry = 0.74;
        w.rz = 0.62;
        w.both = 1;
        w.angle = 1.72;
        w.yaw = 1.5 - 3 * k;
        w.slide = 0.7;
        w.staff = 0;
        w.slit = 1;
        w.wide = 0.28;
        w.curl = 1;
        rate = 60;
        break;
      }
      case 'ring':
      case 'call': {
        // Three knuckles on its own forehead. The arm winds back between them.
        const near = Math.max(pulse(p, 0.15, 0.13), pulse(p, 0.5, 0.14), pulse(p, 0.85, 0.14));
        w.lx = 0.86 - 0.3 * near;
        w.ly = 1.62 + 0.06 * near;
        w.lz = 0.3 + 0.1 * near;
        w.curl = 1;
        w.nod = -0.04;
        w.lean = 0.02;
        rate = 34;
        const count = p > 0.85 ? 3 : p > 0.5 ? 2 : p > 0.15 ? 1 : 0;
        if (count !== knocked) {
          if (count > Math.max(0, knocked)) {
            swingZ.v -= 5.5;
            flap.v += 3;
          }
          knocked = count;
        }
        break;
      }
      case 'guard':
        w.lean = 0.16;
        w.nod = 0.3;
        w.rx = -0.4;
        w.ry = 1.02;
        w.rz = 0.52;
        w.both = 1;
        w.angle = 1.62;
        w.yaw = 1.5;
        w.slide = 0.62;
        w.staff = 0;
        w.wide = 0.25;
        w.drop = 0.1;
        w.curl = 1;
        rate = 14;
        break;
      case 'stagger': {
        // Thrown forward off its own feet: the bell nods right over and the back of it is anybody's.
        const fall = Math.min(1, p / 0.12) * (1 - ease((p - 0.78) / 0.22)),
          reel = Math.sin(s.actTime * 9) * fall;
        w.lean = 0.1 + 0.42 * fall;
        w.nod = 0.06 + 0.62 * fall;
        w.cock = 0.12 * reel;
        w.sway = 0.1 * reel;
        w.drop = 0.02 + 0.22 * fall;
        w.rx = -0.5 - 0.3 * fall;
        w.ry = 0.96 - 0.14 * fall + 0.06 * reel;
        w.lx = 0.47 + 0.42 * fall;
        w.ly = 0.42 + 0.34 * fall - 0.08 * reel;
        w.lz = 0.08 + 0.3 * fall;
        w.angle = 0.1 + 0.95 * fall;
        w.yaw = -0.8 * fall;
        w.staff = 1 - fall;
        w.shard = fall;
        w.wide = 0.15 + 0.14 * fall;
        w.curl = 0.1;
        rate = 18;
        break;
      }
      case 'flee':
        // Holding its head on, like a man running for a tram in a wind.
        w.lean = 0.3;
        w.nod = 0.12;
        w.lx = 0.24;
        w.ly = 2.02;
        w.lz = 0.34;
        w.rx = -0.52;
        w.ry = 0.74;
        w.rz = -0.12;
        w.angle = 1.9;
        w.yaw = Math.PI;
        w.slide = 1.5;
        w.staff = 0;
        w.curl = 0.8;
        break;
      case 'sleep': {
        const breath = Math.sin(t * 0.9);
        w.lean = 0.3 + 0.02 * breath;
        w.nod = 0.42 + 0.03 * breath;
        w.cock = 0.12;
        w.drop = 0.12;
        w.rx = -0.3;
        w.rz = 0.5;
        w.lx = 0.4;
        w.lz = 0.26;
        rate = 2.4;
        break;
      }
      case 'carry':
        w.lx = 0.34;
        w.ly = 1.02;
        w.lz = 0.62;
        w.curl = 0.9;
        break;
      case 'dead':
        break;
      default: {
        // Standing about: weight from one clog to the other, and a slow look at nothing.
        const calm = 1 - Math.min(1, speed * 2);
        w.sway = Math.sin(t * 0.55) * 0.035 * calm;
        w.lean += Math.sin(t * 1.1) * 0.012;
        w.turn = Math.sin(t * 0.31) * Math.sin(t * 0.83) * 0.5 * calm;
        w.cock = Math.sin(t * 0.47) * 0.05;
      }
    }
    if (a === 'run') {
      w.lean += 0.1;
      w.drop += 0.05;
    }
    if (a !== 'ring' && a !== 'call') knocked = -1;
    if (s.look && a !== 'sleep' && a !== 'dead' && a !== 'sweep' && a !== 'stagger') {
      look.copy(s.look).sub(s.pos).applyQuaternion(q.copy(node.quaternion).invert());
      const yaw = Math.atan2(look.x, look.z);
      w.turn = Math.max(-1.15, Math.min(1.15, yaw)) * 0.75;
      w.nod -= Math.max(-0.35, Math.min(0.35, Math.atan2(look.y - 1.8, Math.hypot(look.x, look.z) + 0.6))) * 0.8;
    }
    if (acted !== a) {
      if (a === 'stagger') {
        swingX.v += 7;
        flap.v += 9;
      }
      acted = a;
    }
    const k = rate > 150 ? 1 : toward(s.dt, rate);
    for (const key of keys) now[key] += (w[key] - now[key]) * k;
  }

  /** Everything above the clogs gives, and swells round the middle. */
  const squash = (x: number) => b.hips.scale.set(1 + x * 0.5, 1 - x, 1 + x * 0.5);

  function fallen(s: RigState) {
    // The bell comes down over all of it, like the end of a long evening.
    const t = s.actTime,
      k = Math.min(1, t / 0.42) ** 2,
      rock = Math.exp(-Math.max(0, t - 0.42) * 3.2) * Math.sin(t * 17) * 0.24 * k;
    const f = 1 - k;
    b.hips.position.set(0, 0.94 * f + 0.06 * k, 0);
    b.chest.position.y = 0.14 * f + 0.02 * k;
    b.neck.position.set(0, 0.46 * f + 0.03 * k, 0.06 * f);
    b.torso.scale.set(1, 1 - 0.86 * k, 1);
    b.skirt.scale.set(1, 1 - 0.94 * k, 1);
    b.bell.rotation.set(-0.07 * k + rock, 0.5 * k, 0.1 * k - rock * 0.7);
    if (cracked) b.shard.rotation.y = shardWay * 0.9;
    b.slit.scale.y = 0.001;
    hot.visible = false;
    b.rope.rotation.z = -1.1 * k;
    for (const [i, side] of (['L', 'R'] as const).entries()) {
      const x = i ? -1 : 1;
      b['arm' + side].position.set(x * (0.25 - 0.04 * k), 0.31 * f + 0.05 * k, 0);
      spot.set(x * (0.42 + 0.5 * k), 0.6 * f + 0.06, 0.1 + 0.4 * k);
      reach(node, b['arm' + side], b['fore' + side], UPPER, FORE, spot, s1.set(x * 0.3, -0.1, -1), -1);
      b['hand' + side].rotation.set(0, 0, 0);
      b['grip' + side].rotation.z = x * -0.5;
      b['thigh' + side].scale.setScalar(Math.max(0.01, f));
      const foot = b['foot' + side];
      foot.position.set(x * (0.15 + 0.05 * k), 0.09 + 0.02 * k, 0.02 + 0.52 * k);
      foot.rotation.set(-1.25 * ease(t / 0.6), x * 0.35 * k, 0);
    }
    const drop = Math.min(1, t / 0.6) ** 2;
    b.pole.position.set(-0.55 - 0.1 * drop, 0.17 * (1 - drop) + 0.05, 0.42);
    b.pole.quaternion.copy(planted).slerp(q.setFromEuler(e.set(1.5, -2.3, 0)), drop);
  }

  const rig: BeadleRig = {
    node,
    skin,
    mouth: b.mouth,
    eye: b.slit,
    size: { radius: 0.48, height: 2.3, length: 1 },
    onStep: null,
    feet: [b.footL, b.footR],
    world(solids) {
      for (const f of [...feet, staff]) f.solids = solids;
    },
    update(s) {
      const dt = Math.min(s.dt, 0.05);
      fig.reset();
      // Weight: every change of speed throws the bell about, and it takes its time coming home.
      push.copy(s.vel).sub(was);
      was.copy(s.vel);
      push.applyQuaternion(q.copy(node.quaternion).invert());
      swingX.v -= push.z * 0.55;
      swingZ.v += push.x * 0.55;
      if (s.dead) return fallen(s);

      feet[0].home.x = now.wide;
      feet[1].home.x = -now.wide;
      const lively = s.grounded && s.act !== 'sleep';
      for (const [i, foot] of feet.entries()) {
        const other = feet[1 - i];
        if (foot.step(dt, node, s.vel, lively && other.t >= 1)) {
          sink.v += 0.9;
          swingX.v += 1.5;
          swingZ.v += i ? 0.8 : -0.8;
          rig.onStep?.(i, foot.at, Math.min(1, 0.55 + speedOf(s) * 0.15));
        }
        foot.local(node, local[i]);
      }
      staff.home.set(now.rx - 0.02, 0, now.rz + 0.06);
      staff.step(dt, node, s.vel, now.staff > 0.8 && feet[1].t >= 1);
      act(s);

      const open = Math.hypot(local[0].x - local[1].x, local[0].z - local[1].z);
      b.hips.position.set(now.sway + (local[0].x + local[1].x) * 0.3, 0.94 - now.drop - sink.step(dt) - open * open * 0.12, (local[0].z + local[1].z) * 0.3 - now.lean * 0.16);
      b.hips.rotation.set(now.lean * 0.45, now.twist * 0.4, -now.sway * 1.2);
      squash(dent.step(dt));
      b.chest.rotation.set(now.lean * 0.55, now.twist * 0.6 + now.turn * 0.25, now.sway * 0.8);
      const breath = 1 + Math.sin(s.time * 1.7) * 0.012;
      b.torso.scale.set(breath, 1, breath);

      // The neck carries the look, the crown carries the swing.
      b.neck.rotation.set(now.nod - now.lean * 0.7, now.turn * 0.75, now.cock, 'YXZ');
      b.bell.rotation.set(swingX.step(dt) * 0.5, 0, swingZ.step(dt) * 0.5);
      b.clapper.rotation.set(-now.nod * 0.8 + tongueX.step(dt, -swingX.x * 1.6) * 0.8, 0, tongueZ.step(dt, -swingZ.x * 1.6 - now.cock));
      b.rope.rotation.set(-now.nod + ropeX.step(dt, -swingX.x * 1.4 - push.z), 0, -now.cock + ropeZ.step(dt, -swingZ.x * 1.4));
      b.shard.rotation.y = shardWay * Math.max(0, Math.max(now.shard * 1.25, cracked ? 0.62 : 0) + flap.step(dt) * (cracked || now.shard > 0.1 ? 0.25 : 0));
      const flicker = reduced ? 1 : 0.88 + 0.12 * Math.sin(s.time * 41);
      // Wider than the slot it burns behind: it has to show round the ring that marks who you are facing.
      b.slit.scale.set(1.1, Math.max(0.001, now.slit * flicker * 1.7), 1);
      hot.visible = now.slit > 0.03;
      hot.material.uniforms.uGlow.value = now.slit * flicker;

      for (const [i, side] of (['L', 'R'] as const).entries()) {
        const foot = b['foot' + side],
          f = feet[i],
          at = local[i],
          lifted = Math.sin(f.t * Math.PI);
        foot.position.copy(at).setY(at.y + ANKLE);
        foot.rotation.set(f.t < 1 ? 0.5 * lifted * (0.6 - f.t) * 2 : 0, 0, 0);
        reach(node, b['thigh' + side], b['shin' + side], THIGH, SHIN, foot.position, front, 1);
        // Cloth hangs off whichever thigh is pushing it.
        const kick = Math.max(-0.7, Math.min(0.7, (at.z - b.hips.position.z) * 0.9));
        b['hemF' + side].rotation.set(-Math.max(-0.12, kick) * 0.75 - now.lean * 0.4, 0, (i ? -1 : 1) * Math.max(0, now.wide - 0.15) * 1.3);
        b['hemB' + side].rotation.set(-Math.min(0.12, kick) * 0.75 - now.lean * 0.4 - Math.min(0.35, speedOf(s) * 0.05), 0, (i ? -1 : 1) * Math.max(0, now.wide - 0.15) * 1.3);
      }

      // The pole: either swung by the fist, or planted and leaned on.
      fist.set(now.rx, now.ry, now.rz);
      q.setFromEuler(e.set(now.angle, now.yaw, 0));
      let slide = now.slide;
      if (now.staff > 0.01) {
        staff.local(node, spot);
        pole.copy(fist).sub(spot);
        const reachUp = pole.length();
        planted.setFromUnitVectors(up, pole.normalize());
        q.slerp(planted, now.staff);
        slide += (Math.min(1.7, reachUp - 0.2) - slide) * now.staff;
      }
      planted.copy(q);
      pole.copy(up).applyQuaternion(q);
      b.pole.quaternion.copy(q);
      b.pole.position.copy(fist).addScaledVector(pole, -slide);
      clasp('R', fist, pole);
      if (now.both > 0.5) {
        // Second fist lower down, nearer the butt; hands a cubit apart.
        const apart = s.act === 'guard' ? -0.72 : 0.42;
        fist.addScaledVector(pole, -apart);
        clasp('L', fist, pole);
      } else {
        spot.set(now.lx, now.ly, now.lz);
        const f = reach(node, b.armL, b.foreL, UPPER, FORE, spot, now.ly > 1.3 ? elbow.L : back, -1);
        // Raised, the palm turns to the bell and the fingers stand up; hanging, it just hangs.
        const raised = ease((now.ly - 1.1) / 0.4);
        q.copy(f).invert().multiply(aim(cup, across, turned));
        b.handL.quaternion.setFromEuler(e.set(-0.1, 0, -0.06)).slerp(q, raised);
      }
      b.gripL.rotation.z = -now.curl * 1.1;
    },
    crack(on) {
      cracked = on;
      if (on) flap.v += 10;
    },
    flash(v) {
      skin.flash(v);
      // At once, not in the next pose: the freeze on a blow holds that up.
      dent.x = 0.1 * v;
      dent.v = 0;
      squash(dent.x);
      if (v > 0.5) {
        swingX.v += 3.5;
        swingZ.v += (Math.random() - 0.5) * 7;
        flap.v += 5;
      }
    },
    dispose() {
      fig.dispose();
      hot.geometry.dispose();
      skin.dispose();
    },
  };
  return rig;
};
/** The loose piece is hinged at the back, so it opens outwards this way round. */
const shardWay = -1;
const speedOf = (s: RigState) => Math.hypot(s.vel.x, s.vel.z);
