import * as T from 'three';
import type { RigMaker, RigState, V3 } from '../../game/types';
import url from '../../models/Teasel.glb?url';
import { Blink, Body, clamp, Gaze, Legs, mix, Pose, pulse, ramp, Spring, type Gait } from './kit';

const trot: Gait = { stance: 0.24, duty: 0.6, lift: 0.07, swing: [0.09, 0.2] };
const dash: Gait = { stance: 0.42, duty: 0.44, lift: 0.1, swing: [0.07, 0.13] };
const middle = new T.Vector3(0, 0.42, 0);
/** Middle of it above the floor: on its legs, and shut. Metres of the model. */
const TALL = 0.47,
  BALL = 0.4;
/** Round the long axis from the top, degrees: as built. */
const BRACTS = [0, 43, -47, 88, -84, 127, -131];
const p = new T.Vector3(),
  axis = new T.Vector3(),
  back = new T.Quaternion(),
  q = new T.Quaternion(),
  none = new T.Quaternion();

/** The Teasel: an egg of hooks in a basket of thorns. Open, it is all elbows; shut, it is a ball, and it rolls as one. */
const teasel: RigMaker = async (seed, size = 1) => {
  const body = await Body.make(url, seed, 1.4, size),
    { rand } = body,
    j = (n: string) => body.joint(n),
    hull = j('Body'),
    hooks = j('Hooks'),
    stem = j('Stem'),
    head = j('Head'),
    snag = j('Snag');
  const faces = [1, -1].map((s) => {
    const k = s > 0 ? 'L' : 'R';
    return { s, eye: j('Eye' + k), lid: j('Lid' + k), brow: j('Brow' + k) };
  });
  const basket = BRACTS.map((deg, k) => {
    const a = (deg * Math.PI) / 180;
    return { a: j(`Bract${k}A`), b: j(`Bract${k}B`), side: new T.Vector3(Math.cos(a), -Math.sin(a), 0), out: new T.Vector3(Math.sin(a), Math.cos(a), 0), wag: new Spring(), late: new Spring(), own: 0.85 + rand() * 0.35 };
  });
  const legs = new Legs(
    body,
    (
      [
        ['FL', 0.19, 0.16, 0],
        ['HR', -0.19, -0.19, 0],
        ['FR', -0.19, 0.16, 1],
        ['HL', 0.19, -0.19, 1],
      ] as const
    ).map(([k, x, z, group]) => ({
      hip: j('Thigh' + k),
      knee: j('Shin' + k),
      foot: j('Foot' + k),
      flat: true,
      home: new T.Vector3(x, 0, z),
      pole: new T.Vector3(Math.sign(x) * 0.8, 0.2, Math.sign(z)),
      group,
      sole: 0.03,
    })),
    0.3,
  );
  const carrying = rand() < 0.45;
  const pose = new Pose(
    {
      shut: 0, // the basket, and everything that goes in it
      y: 0,
      pitch: 0,
      roll: 0,
      bristle: 0,
      peep: 1, // how far out the face is, once it is shut
      nod: 0.05,
      cross: 0.55, // eyebrows: it is never quite pleased
      close: 0.12,
      flat: 0, // squashed, for landings and before a throw
      dead: 0,
    },
    { shut: [15, 0.62], y: [13, 0.5], pitch: [11, 0.5], roll: [11, 0.4], bristle: [18, 0.35], peep: [12, 0.8], nod: [12, 0.7], cross: [15, 0.6], close: [16, 1], flat: [17, 0.35], dead: [3, 0.7] },
  );
  const gaze = new Gaze(rand),
    blink = new Blink(rand),
    was = new T.Vector3(),
    lag = { x: new Spring(), y: new Spring(), z: new Spring() },
    spin = new T.Quaternion();
  let act = '',
    fresh = true,
    fell = 0,
    breath = rand() * 9;

  const update = (s: RigState) => {
    const dt = Math.min(s.dt, 1 / 20),
      a = s.act,
      t = s.actTime,
      f = s.actPhase,
      speed = Math.hypot(s.vel.x, s.vel.z) / body.scale,
      dead = s.dead || a === 'dead';
    body.rest(dt);
    if (a !== act) {
      if (a === 'stagger') pose.kick('roll', rand() < 0.5 ? 9 : -9);
      act = a;
    }
    breath += dt * (a === 'sleep' ? 1.7 : 2.6 + s.mood * 6);
    pose.clear();
    if (speed > 0.15 && a !== 'roll') pose.set({ pitch: -0.05 - speed * 0.02, y: 0.02 * Math.sin(breath * 5), cross: 0.6 + s.mood * 0.4 });
    switch (a) {
      case 'graze':
      case 'eat':
        pose.set({ pitch: 0.42, y: -0.06, nod: 0.3 + 0.16 * Math.sin(t * 13), cross: 0.25 });
        break;
      case 'alert': {
        // Every hook up. It looks half as big again, which is the idea.
        const jump = pulse(t, 0, 0.06, 0.1, 0.3);
        pose.set({ bristle: 1, y: 0.05 + 0.12 * jump, pitch: -0.12, cross: 1, close: 0 });
        break;
      }
      case 'call':
        pose.set({ pitch: -0.3, nod: -0.2, bristle: 0.5 * (0.5 + 0.5 * Math.sin(t * 26)), cross: 0.9 });
        break;
      case 'windup': {
        // Shut, squashed and rocking back: a spring being wound, seen from any side.
        const k = ramp(f, 0, 0.3),
          far = ramp(f, 0.25, 0.9);
        pose.set({ shut: k, bristle: 1.1 * k, peep: 0.55 * (1 - far), flat: 0.3 * far, cross: 1.2, close: 0.3, roll: 0.05 * Math.sin(t * 60) * far });
        break;
      }
      case 'roll':
        pose.set({ shut: 1, peep: 0, bristle: clamp(speed / 9), close: 1 });
        break;
      case 'curl':
        // Shut. After a bit an eye comes out to see whether it is over.
        pose.set({ shut: 1, peep: 0.75 * ramp(t, 1.1, 1.6), bristle: 0.5 * (1 - ramp(t, 0.2, 0.9)), close: 1 - 0.8 * ramp(t, 1.4, 1.7), cross: 1 });
        break;
      case 'stuck':
        // Having a lovely time, on somebody.
        pose.set({ shut: 0.86, peep: 1, bristle: 0, close: 0.15 + 0.6 * pulse(t % 7, 4, 4.5, 6, 6.6), cross: -0.4, nod: 0.12 * Math.sin(t * 1.9) });
        break;
      case 'sleep':
        pose.set({ shut: 0.94 + 0.03 * Math.sin(breath), peep: 0.3, close: 1, bristle: -0.6, cross: 0.1 });
        break;
      case 'recover':
        pose.set({ y: -0.05, roll: Math.sin(t * 11) * 0.16 * (1 - f), cross: 0.1, close: 0.3 });
        break;
      case 'stagger':
        pose.set({ y: -0.1, roll: Math.sin(t * 9) * 0.3 * (1 - f), cross: -0.8, close: 0.45 + 0.4 * Math.sin(t * 6) });
        break;
      case 'held':
        pose.set({ y: 0.04, cross: 0.4, pitch: -0.2 });
        break;
      case 'struggle':
        pose.set({ shut: 0.5 + 0.5 * Math.sin(t * 9), bristle: 1, cross: 1.2, roll: Math.sin(t * 17) * 0.24 });
        break;
      case 'dead':
        pose.set({ dead: 1, shut: 0.1, bristle: -1, close: 1, cross: -0.6, peep: 0.9 });
        break;
    }
    pose.step(dt);
    const g = (k: Parameters<typeof pose.get>[0]) => pose.get(k),
      shut = clamp(g('shut'), -0.2, 1.12),
      ball = clamp(shut),
      gone = clamp(g('dead')),
      scale = body.scale;

    legs.walk(s, speed > 2.6 ? dash : trot, middle);
    const lie = legs.ground;

    // What its thorns feel of a change of pace.
    body.node.getWorldQuaternion(back);
    const v = p.copy(s.vel).applyQuaternion(q.copy(back).invert()).divideScalar(scale);
    if (fresh) was.copy(v);
    fresh = false;
    const k = 0.05 / Math.max(dt, 1e-3);
    lag.x.to(clamp((was.x - v.x) * k, -0.6, 0.6), dt, 17, 0.25);
    lag.y.to(clamp((was.y - v.y) * k, -0.6, 0.6), dt, 19, 0.22);
    lag.z.to(clamp((was.z - v.z) * k, -0.6, 0.6), dt, 17, 0.25);
    // Landing: flat, then not.
    if (s.grounded && fell < -2.5) pose.kick('flat', clamp(-fell * 0.9, 0, 9));
    fell = s.grounded ? 0 : s.vel.y;
    was.copy(v);

    // Rolling goes the way it is going, whichever way it faces. Unrolling, it finds its feet the short way round.
    if (ball > 0.7 && a !== 'stuck' && !dead) {
      const far = v.length() * dt;
      if (far > 1e-4) {
        axis.set(v.z, 0, -v.x);
        if (axis.lengthSq() > 1e-6) spin.premultiply(q.setFromAxisAngle(axis.normalize(), (Math.hypot(v.x, v.z) * dt) / BALL));
      }
    } else spin.slerp(none, 1 - Math.exp(-dt * (a === 'stuck' ? 4 : 13)));

    const flat = clamp(g('flat'), -0.3, 0.5),
      rest = mix(TALL + g('y') + lie.y * (1 - ball), BALL, ball) + (1 - ball) * (0.012 * Math.sin(breath) + (legs.aloft() > 0 ? 0.04 * Math.sin(legs.aloft() * Math.PI) : 0));
    // The hull carries everything, so it is squashed about the floor and not about its middle.
    hull.o.position.set(0, rest * (1 - flat * 0.9) - gone * 0.15, (a === 'windup' ? -0.13 * ramp(f, 0.25, 0.9) : 0) * ball);
    hull.o.quaternion.copy(spin);
    if (a === 'windup') hull.swing(-0.85 * ramp(f, 0.25, 0.9));
    hull.swing(g('pitch') * (1 - ball) + lie.pitch * 0.8 * (1 - ball), 0, g('roll') + lie.roll * 0.8 * (1 - ball) + gone * 2.5);
    body.root.scale.set(1 + flat * 0.4, 1 - flat, 1 + flat * 0.4).multiplyScalar(scale);

    const up = g('bristle') + 0.04 * Math.sin(breath);
    hooks.o.scale.setScalar(1 + 0.085 * up - 0.03 * ball);
    snag.o.scale.setScalar(carrying ? 1 : 1e-4);
    snag.turn(lag.z.x * 1.4, 0, lag.x.x * 1.4);
    stem.turn(ball * 1.75 + lag.y.x * 0.5 - (a === 'alert' ? 0.3 : 0) + gone * 0.2, lag.x.x * 0.8);
    for (const b of basket) {
      // Outwards is out of the basket: speed and surprise open it, and it shuts from the root.
      const pull = lag.x.x * b.out.x + lag.y.x * b.out.y;
      b.wag.to(pull * 0.9 - lag.z.x * 0.4 - up * 0.2 * (1 - ball) + 0.035 * Math.sin(breath + b.own * 9), dt, 15 * b.own, 0.24);
      b.late.to(b.wag.x * 1.5, dt, 11 * b.own, 0.24);
      b.a.o.quaternion.multiply(q.setFromAxisAngle(b.side, shut * 0.3 + b.wag.x * (1 - ball * 0.8) - gone * 0.4));
      b.b.o.quaternion.multiply(q.setFromAxisAngle(b.side, shut * 0.98 + b.late.x * (1 - ball * 0.8) + gone * 0.2));
    }

    // The face goes in with everything else, and comes out first.
    const out = mix(1, g('peep'), ball),
      look = dead || a === 'sleep' || a === 'graze' ? null : s.look;
    gaze.step(body.node, p.set(0, 0.4, 0.3).multiplyScalar(scale), look, dt, 0.75, 0.6, dead ? 0 : 1, 12);
    head.move(0, (1 - out) * 0.05, -(1 - out) * 0.17 - ball * 0.035);
    head.turn(g('nod') + gaze.pitch.x * 0.7 * (1 - ball), gaze.yaw.x * 0.7 * (1 - ball * 0.6), -gaze.yaw.x * 0.18 + 0.05 * Math.sin(breath * 0.5));
    const lids = clamp(Math.max(g('close'), blink.step(dt, s.mood) * (dead ? 0 : 1))),
      cross = g('cross');
    for (const o of faces) {
      o.lid.turn(lids * 1.0 - 0.12, 0, o.s * (cross - 0.55) * 0.34);
      o.eye.o.scale.set(1, 1 - lids * 0.3, 1);
      o.brow.move(-o.s * 0.008 * cross, -0.014 * cross + 0.012 * up);
      o.brow.swing(0, 0, o.s * cross * 0.42 - o.s * 0.2);
    }

    const air = !s.grounded && !dead ? 1 : 0;
    legs.legs.forEach((l, i) => {
      const { home } = l.spec;
      l.free = Math.max(ramp(ball, 0.1, 0.6), gone > 0.05 ? ramp(gone, 0.05, 0.5) : 0, a === 'held' || a === 'struggle' ? 1 : air * 0.9);
      if (ball > 0.1) l.local.set(home.x * 0.45, mix(0.14, BALL - 0.02, ball), home.z * 0.4);
      else if (gone > 0.05) l.local.set(home.x * 1.1 + 0.1 * gone, 0.5 + 0.1 * Math.sin(i * 2), home.z * 1.3);
      else l.local.set(home.x, 0.12 + 0.05 * Math.sin(t * 21 + i * 1.7), home.z + 0.05 * Math.cos(t * 21 + i * 1.7));
    });
    legs.place();
    // Shut, they are inside. Nobody needs to see how.
    if (ball > 0.75) for (const l of legs.legs) l.spec.hip.o.scale.setScalar(0.05);
  };

  return {
    node: body.node,
    skin: body.skin,
    mouth: body.point('Mouth', 0, 0, 0, 'mouth'),
    eye: body.point('Head', 0, 3, 20, 'eye'),
    size: { radius: 0.4 * body.scale, height: 0.82 * body.scale, length: 0.95 * body.scale },
    update,
    flash: (v) => body.struck(v, 0.16),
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
export default teasel;
