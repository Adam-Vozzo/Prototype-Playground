import * as T from 'three';
import type { Rig, RigState, V3 } from '../../game/types';
import url from '../../models/Quill.glb?url';
import { shape } from '../../sim/goods/carve';
import { dress } from '../../sim/goods/base';
import { bobbinShape } from '../../sim/goods/loose';
import { Blink, Body, clamp, Gaze, Legs, mix, Pose, pulse, ramp, reach, Spring, type Gait } from './kit';

const trot: Gait = { stance: 0.2, duty: 0.62, lift: 0.06, swing: [0.07, 0.17] };
const scuttle: Gait = { stance: 0.34, duty: 0.5, lift: 0.08, swing: [0.05, 0.11] };
const middle = new T.Vector3(0, 0.3, 0);
/** A bobbin of size 1 is this big: half its length, and the radius of its rims. */
const LONG = 0.24,
  RIM = 0.21;
const p = new T.Vector3(),
  u = new T.Vector3(),
  w = new T.Vector3(),
  q = new T.Quaternion(),
  q2 = new T.Quaternion(),
  m4 = new T.Matrix4();

/** Where a claw is and which way it points: the wrist, the fingers, and the flat of the palm. Metres from the middle of the shell, for a left claw. */
type Claw = readonly [V3, V3, V3];
const at = (x: number, y: number, z: number, dx: number, dy: number, dz: number, ux: number, uy: number, uz: number): Claw => [new T.Vector3(x, y, z), new T.Vector3(dx, dy, dz), new T.Vector3(ux, uy, uz)];
const rest = at(0.27, -0.1, 0.24, -0.5, -0.15, 1, 0.5, 0.8, 0.1),
  low = at(0.18, -0.14, 0.27, -0.25, -0.8, 0.7, 0.2, 0.6, 0.6),
  bite = at(0.12, -0.08, 0.3, -0.75, 0.25, 0.15, 0, 0.3, 1),
  high = at(0.33, 0.13, 0.2, -0.05, 1, 0.12, 0, -0.15, 1),
  cocked = at(0.3, 0.17, 0.05, 0.3, 1, -0.5, 0, 0.4, 1),
  struck = at(0.12, -0.05, 0.36, -0.12, -0.35, 1, 0.75, 0.6, 0.2),
  door = at(0.13, -0.16, 0.24, -0.62, 0.85, 0.04, 0, 0, 1),
  tap = at(0.22, 0.02, 0.32, -0.1, 0.25, 1, 0.9, 0.2, 0),
  limp = at(0.3, -0.18, 0.16, 0.5, -0.5, 0.8, 0.2, 0.9, 0);
export interface QuillRig extends Rig {
  /** Put on a bobbin of this size, or nothing at all (0). */
  wear(size: number, color?: number): void;
  /** The house, as it stands in the world. */
  house: T.Object3D;
}

/** The Quill: the front half of a crab, with somebody else's bobbin for the back half. */
const quill = async (seed?: number, size = 1): Promise<QuillRig> => {
  const body = await Body.make(url, seed, 1.4, size),
    { rand } = body,
    j = (n: string) => body.joint(n),
    hull = j('Body'),
    house = j('House'),
    jaw = j('Mouth'),
    tail = [j('Tail1'), j('Tail2'), j('Tail3')];
  const eyes = [1, -1].map((s) => {
    const k = s > 0 ? 'L' : 'R';
    return { s, stalk: j('Stalk' + k), eye: j('Eye' + k), lid: j('Lid' + k), way: new Spring(), up: new Spring(), whim: rand() * 9 };
  });
  const feelers = [1, -1].map((s) => {
    const k = s > 0 ? 'L' : 'R';
    return { s, j: [1, 2, 3].map((n) => j(`Feel${k}${n}`)), a: new Spring(), b: new Spring(), own: rand() * 9 };
  });
  const claws = [1, -1].map((s) => {
    const k = s > 0 ? 'L' : 'R',
      upper = j(`Arm${k}A`),
      fore = j(`Arm${k}B`),
      hand = j('Hand' + k),
      thumb = j('Thumb' + k);
    return { s, upper, fore, hand, thumb, a: fore.o.position.length(), b: hand.o.position.length(), at: rest[0].clone(), way: rest[1].clone(), flat: rest[2].clone(), gape: new Spring() };
  });
  const legs = new Legs(
    body,
    (
      [
        ['FL', 0.47, 0.237, 0],
        ['HR', -0.47, -0.257, 0],
        ['FR', -0.47, 0.237, 1],
        ['HL', 0.47, -0.257, 1],
      ] as const
    ).map(([k, x, z, group]) => ({ hip: j('Thigh' + k), knee: j('Shin' + k), foot: j('Foot' + k), home: new T.Vector3(x, 0, z), pole: new T.Vector3(Math.sign(x) * 0.5, 1, 0), group, sole: 0.004 })),
    0.32,
  );
  const poles = legs.legs.map((l) => l.spec.pole.clone());
  // The house hangs from its own joint: it is not part of the animal, and everybody ought to be able to tell.
  let worn = 0;
  const wear = (k: number, color = 0xa8503c) => {
    house.o.clear();
    worn = k / body.scale;
    if (!k) return;
    const node = dress(shape(`bobbin:${k}:${color}`, (c) => bobbinShape(c, k, color)), body.skin);
    // It is made in metres of the world, and the animal isn't.
    node.scale.setScalar(1 / body.scale);
    node.position.y = LONG * worn - 0.02;
    node.traverse((o) => (o.castShadow = o.receiveShadow = false));
    house.o.add(node);
  };
  wear(1.5 * size);

  const pose = new Pose(
    {
      in: 0, // how far inside it has gone
      y: 0,
      pitch: 0,
      roll: 0,
      peep: 1, // eyes out, when the rest of it isn't
      eyes: 1, // stalks up
      close: 0,
      big: 0,
      twist: 0, // crabs go sideways
      tail: 0, // tucked under, when there is no house to put it in
      dead: 0,
    },
    { in: [17, 0.72], y: [13, 0.5], pitch: [12, 0.45], roll: [11, 0.4], peep: [15, 0.7], eyes: [14, 0.45], close: [17, 1], big: [12, 0.5], twist: [9, 0.8], tail: [10, 0.6], dead: [4, 0.7] },
  );
  const gaze = new Gaze(rand),
    blink = new Blink(rand),
    was = new T.Vector3(),
    sway = { x: new Spring(), z: new Spring(), y: new Spring() },
    offHand = rand() * 5;
  let act = '',
    fresh = true,
    spin = 0,
    chew = rand() * 9,
    side = rand() < 0.5 ? 1 : -1,
    breath = rand() * 9;

  const update = (s: RigState) => {
    const dt = Math.min(s.dt, 1 / 20),
      a = s.act,
      t = s.actTime,
      f = s.actPhase,
      dead = s.dead || a === 'dead',
      scale = body.scale;
    body.rest(dt);
    if (a !== act) {
      if (a === 'stagger') pose.kick('roll', rand() < 0.5 ? 8 : -8);
      if (a === 'run' || a === 'flee' || a === 'bare') side = rand() < 0.5 ? 1 : -1;
      act = a;
    }
    breath += dt * (a === 'sleep' ? 1.4 : 2.4 + s.mood * 5);
    pose.clear();
    let small: Claw = rest,
      large: Claw = rest,
      gape = 0.12,
      gapeS = 0.15 + 0.15 * Math.max(0, Math.sin(t * 1.3 + offHand)),
      fast = 11;
    const speed = Math.hypot(s.vel.x, s.vel.z) / scale;
    if (speed > 0.15 && a !== 'tuck') pose.set({ twist: side * 0.4, y: 0.015 });
    switch (a) {
      case 'idle':
        // Standing in a queue is mostly shifting your weight and looking past whoever is in front.
        pose.set({ roll: 0.06 * Math.sin(t * 0.9 + offHand), y: 0.03 * Math.sin(t * 0.63), eyes: 1 + 0.25 * pulse((t + offHand) % 7, 1, 1.4, 3, 3.5) });
        break;
      case 'graze':
      case 'eat': {
        // One hand and then the other, like somebody working through a bag of nuts.
        const n = (t * 2.1) % 2;
        small = n < 1 ? low : bite;
        large = low;
        gapeS = n < 1 ? 0.5 * ramp(n, 0.2, 0.7) : 0;
        pose.set({ pitch: 0.16, y: -0.04, eyes: 0.7 });
        fast = 13;
        break;
      }
      case 'alert':
        pose.set({ y: 0.06, pitch: -0.12, eyes: 1.35 });
        large = high;
        gape = 0.3;
        break;
      case 'call':
        // Showing off the new place, all round.
        pose.set({ y: 0.09, pitch: -0.2, eyes: 1.4, roll: 0.16 * Math.sin(t * 7) });
        large = Math.sin(t * 7) > 0 ? high : cocked;
        small = Math.sin(t * 7) > 0 ? cocked : high;
        gape = gapeS = 0.4;
        break;
      case 'knock': {
        // Rat-tat-tat, and then listen.
        const n = t % 1.5,
          hit = n < 0.9 ? Math.abs(Math.sin(n * Math.PI * 3.3)) : 0;
        large = hit > 0.45 ? struck : tap;
        gape = 0;
        pose.set({ y: 0.03, pitch: 0.05 + 0.08 * hit, eyes: 1.2, roll: n > 0.9 ? 0.22 : 0 });
        fast = 30;
        break;
      }
      case 'windup':
        // Up on its toes with the big one as high as it goes, wide open, and the eyes put away.
        pose.set({ y: 0.12 * ramp(f, 0, 0.5), pitch: -0.42 * ramp(f, 0, 0.6), eyes: 0.15, big: ramp(f, 0, 0.7), roll: -0.16 * ramp(f, 0.1, 0.7) });
        large = cocked;
        small = high;
        gape = 1.15 * ramp(f, 0.1, 0.5);
        fast = 14;
        break;
      case 'attack':
        pose.set({ y: -0.05, pitch: 0.36, eyes: 0.15, big: 1, roll: 0.2 });
        large = struck;
        gape = f < 0.2 ? 1 : -0.05;
        fast = 34;
        break;
      case 'recover':
        pose.set({ y: -0.04, pitch: 0.12, eyes: 0.7 });
        large = low;
        break;
      case 'tuck':
        // Shut. After a while one eye, and then the other one.
        pose.set({ in: 1, peep: 0.9 * ramp(t, 1.5, 1.9) * (speed > 0.6 ? 0 : 1), eyes: 0.8 });
        small = large = door;
        gape = gapeS = 0;
        fast = 20;
        break;
      case 'sleep':
        pose.set({ in: 0.96 + 0.02 * Math.sin(breath), peep: 0, eyes: 0.2, close: 1 });
        small = large = door;
        gape = gapeS = 0;
        break;
      case 'bare':
        // Between houses. It would thank you not to look.
        pose.set({ y: -0.09, pitch: 0.1, eyes: 0.45, tail: 1, twist: speed > 0.3 ? side * 1.2 : 0, roll: 0.1 * Math.sin(t * 31) });
        small = large = bite;
        break;
      case 'stagger':
        pose.set({ y: -0.08, roll: Math.sin(t * 8) * 0.26 * (1 - f), eyes: 0.5 + 0.4 * Math.sin(t * 9), close: 0.4 });
        small = large = limp;
        break;
      case 'held':
        pose.set({ y: 0, eyes: 1.2 });
        small = large = low;
        break;
      case 'struggle':
        pose.set({ roll: Math.sin(t * 16) * 0.22, eyes: 1.4 });
        large = Math.sin(t * 13) > 0 ? cocked : rest;
        small = Math.sin(t * 15) > 0 ? high : low;
        gape = gapeS = 0.7;
        break;
      case 'run':
      case 'flee':
        // Sideways, with the good claw towards whatever it is.
        pose.set({ twist: side * 1.15, y: -0.02, eyes: 1.15, pitch: -0.05 });
        large = high;
        break;
      case 'dead':
        pose.set({ dead: 1, eyes: 0.1, close: 1, tail: 0.4 });
        small = large = limp;
        gape = gapeS = 0.4;
        break;
    }
    pose.step(dt);
    const g = (k: Parameters<typeof pose.get>[0]) => pose.get(k),
      home = worn > 0 ? clamp(g('in'), -0.1, 1.06) : 0,
      shut = clamp(home),
      gone = clamp(g('dead')),
      R = RIM * worn;

    // Sideways is a way of standing, not a way of looking.
    const twist = g('twist') * (1 - shut) * (1 - gone);
    body.root.rotation.y = twist;
    legs.legs.forEach((l, i) => l.spec.pole.copy(poles[i]).applyAxisAngle(T.Object3D.DEFAULT_UP, twist));
    legs.walk(s, speed > 1.7 ? scuttle : trot, middle);
    const lie = legs.ground;
    body.node.getWorldQuaternion(q);
    const v = w.copy(s.vel).applyQuaternion(q.invert()).divideScalar(scale);
    if (fresh) was.copy(v);
    fresh = false;
    const k = 0.05 / Math.max(dt, 1e-3);
    // A full house has a mind of its own about corners.
    sway.x.to(clamp((v.x - was.x) * k, -0.5, 0.5), dt, 11, 0.24);
    sway.z.to(clamp((v.z - was.z) * k, -0.5, 0.5), dt, 11, 0.24);
    sway.y.to(clamp((v.y - was.y) * k, -0.4, 0.4), dt, 13, 0.24);
    was.copy(v);
    // On its side, it rolls the way a bobbin does.
    if (shut > 0.6 && !dead) spin -= (v.x * dt) / Math.max(0.1, R);
    else spin = Math.atan2(Math.sin(spin), Math.cos(spin)) * Math.exp(-dt * 12);

    const step = legs.legs.reduce((n, l) => n + (l.swinging ? 1 : 0), 0) / 4;
    const y = mix(0.31 + g('y') + lie.y + 0.02 * step + 0.008 * Math.sin(breath), R, shut),
      z = mix(0, LONG * worn - 0.23, shut);
    hull.o.position.set(0, y - gone * 0.19, z);
    hull.swing((g('pitch') + lie.pitch * 0.8) * (1 - shut), 0, (g('roll') + lie.roll * 0.8) * (1 - shut) + spin * shut + gone * 0.3);

    // House: slung up behind while it walks, and drawn down over its head when it doesn't care to.
    const heft = clamp(worn / 1.5, 0.6, 2);
    house.turn(0.2 * (1 - shut) - 0.48 * shut + (1 - shut) * (sway.z.x * 0.7 + sway.y.x * 0.6 - g('pitch') * 0.4) - gone * 0.35, 0, (1 - shut) * (sway.x.x * 0.9 + 0.05 * Math.sin(breath * 0.5) * heft) + gone * 0.5);
    house.o.position.y += -0.06 * shut;
    house.o.position.z += 0.31 * shut - gone * 0.1;
    const bare = worn ? 0 : 1;
    tail[0].o.scale.setScalar(bare ? 1 : 0.02);
    for (let i = 0; i < 3; i++) tail[i].turn(0.1 + g('tail') * 0.62 + 0.06 * Math.sin(breath * 2 + i), Math.sin(breath * 1.5 - i) * 0.1 + sway.x.x * 0.4);

    // Eyes, which do not have to agree.
    gaze.step(body.node, p.set(0, 0.6, 0.2).multiplyScalar(scale), dead || a === 'sleep' ? null : s.look, dt, 1.3, 0.6, dead ? 0 : 1, 12);
    const lids = clamp(Math.max(g('close'), blink.step(dt, s.mood) * (dead ? 0 : 1)));
    for (const o of eyes) {
      const own = o.s > 0 ? 1 : 0.55,
        out = mix(1, g('peep') * (o.s > 0 ? 1 : ramp(t, 2.1, 2.5)), shut),
        lean = 1 - g('eyes');
      o.way.to(gaze.yaw.x * own + 0.3 * Math.sin(breath * 0.23 + o.whim) * (1 - s.mood), dt, 13 + o.s * 2, 0.6);
      o.up.to(lean + sway.y.x * 0.8 + sway.z.x * 0.5, dt, 15, 0.3);
      // Put away, they fold down in front; and inside, they go in with everything else.
      o.stalk.turn(-o.up.x * 1.25 - 1.1 * (1 - out) + 0.2 * shut * out, 0, 0);
      o.stalk.o.quaternion.premultiply(q.setFromAxisAngle(u.set(0, 1, 0), (o.way.x - twist) * 0.45));
      o.stalk.o.scale.setScalar(mix(0.25, 1 + 0.12 * clamp(g('eyes') - 1, 0, 0.5), clamp(out)));
      o.eye.turn(0, 0, 0.12 * Math.sin(breath * 0.6 + o.whim));
      o.lid.turn(lids > 0.02 ? 0.95 - lids * 0.95 : 1.1, 0, 0);
      o.lid.o.scale.setScalar(lids > 0.03 ? 1 : 0.01);
    }
    for (const o of feelers) {
      o.a.to(0.35 * Math.sin(breath * 1.1 + o.own) + 0.25 * Math.sin(breath * 2.3 + o.own * 2) - sway.y.x + (a === 'sleep' ? 0.4 : 0), dt, 10, 0.3);
      o.b.to(o.a.x, dt, 7, 0.3);
      o.j[0].turn(o.a.x * 0.7, 0, o.s * 0.2 * Math.sin(breath + o.own));
      o.j[1].turn(o.b.x * 0.9);
      o.j[2].turn(o.b.x * 1.2);
      o.j[0].o.scale.setScalar(mix(1, 0.3, shut));
    }
    chew += dt * (a === 'eat' || a === 'graze' ? 17 : 5);
    jaw.turn(0.12 * Math.sin(chew), 0.08 * Math.sin(chew * 0.7));

    // Legs before the claws: they are held to the floor, and the claws to the shell.
    const drawn = Math.max(ramp(shut, 0.05, 0.6), gone > 0.05 ? ramp(gone, 0.05, 0.5) : 0, a === 'held' || a === 'struggle' ? 1 : s.grounded || dead ? 0 : 0.9);
    legs.legs.forEach((l, i) => {
      const { home: h } = l.spec,
        sx = Math.sign(h.x);
      l.free = drawn;
      if (shut > 0.05) l.local.set(sx * R * 0.35, y - 0.02, z + 0.05);
      else if (gone > 0.05) l.local.set(sx * 0.2, 0.3 + 0.03 * (i % 3), h.z * 0.6);
      else l.local.set(h.x * 0.72 + 0.06 * Math.sin(t * 19 + i * 2), 0.06 + 0.05 * Math.cos(t * 19 + i * 2), h.z);
    });
    legs.place();
    for (const l of legs.legs) l.spec.hip.o.scale.setScalar(shut > 0.7 ? 0.05 : 1);

    hull.o.updateWorldMatrix(true, false);
    hull.o.matrixWorld.decompose(u, q2, w);
    const turn = new T.Quaternion().copy(q2);
    const ease = 1 - Math.exp(-dt * fast);
    for (const c of claws) {
      const to = c.s < 0 ? large : small;
      c.at.lerp(to[0], ease);
      c.way.lerp(to[1], ease);
      c.flat.lerp(to[2], ease);
      const d = c.s < 0 && shut < 0.5 ? 1 : 1 - shut * 0.4;
      p.set(c.at.x * c.s, c.at.y, c.at.z + (shut > 0.5 ? (c.s < 0 ? 0.03 : -0.05) : 0));
      if (a === 'windup' && c.s < 0) p.y += 0.01 * Math.sin(t * 70) * ramp(f, 0.4, 0.9);
      reach(c.upper.o, c.fore.o, c.a * scale, c.b * scale, hull.o.localToWorld(p), u.set(c.s * 0.8, -0.5, -0.1).applyQuaternion(turn));
      // The hand is set by eye, whatever the arm had to do to get there.
      const y1 = u.set(-c.way.x * c.s, -c.way.y, -c.way.z).normalize(),
        z1 = w.set(c.flat.x * c.s, c.flat.y, c.flat.z).addScaledVector(y1, -(c.flat.x * c.s * y1.x + c.flat.y * y1.y + c.flat.z * y1.z)).normalize(),
        x1 = p.crossVectors(y1, z1);
      q.setFromRotationMatrix(m4.makeBasis(x1, y1, z1)).premultiply(turn);
      c.fore.o.updateWorldMatrix(true, false);
      c.fore.o.matrixWorld.decompose(u, q2, w);
      c.hand.o.quaternion.copy(q2.invert()).multiply(q);
      c.hand.o.scale.setScalar(c.s < 0 ? 1 + 0.16 * g('big') : d);
      c.gape.to(c.s < 0 ? gape : gapeS, dt, a === 'attack' ? 40 : 16, 0.4);
      c.thumb.turn(0, 0, c.s * c.gape.x * 0.6);
    }
  };

  return {
    node: body.node,
    skin: body.skin,
    mouth: body.point('HandL', 0, -24, 0, 'mouth'),
    eye: body.point('Body', 0, 26, 16, 'eye'),
    size: { radius: 0.38 * body.scale, height: 0.85 * body.scale, length: 1.1 * body.scale },
    house: house.o,
    wear,
    update,
    flash: (v) => body.struck(v, 0.12),
    dispose: () => body.dispose(),
    world: (solids) => void (legs.solids = solids),
    feet: legs.legs.map((l) => l.spec.foot.o),
    get onStep() {
      return legs.onStep;
    },
    set onStep(fn: ((foot: number, at: V3, force: number) => void) | null) {
      legs.onStep = fn;
    },
  };
};
export default quill;
