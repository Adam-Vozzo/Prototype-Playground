import * as T from 'three';
import type { RigMaker, RigState } from '../../game/types';
import url from '../../models/Snips.glb?url';
import { Body, Chain, clamp, Gaze, mix, Pose, pulse, ramp, smooth, Spring, type Joint } from './kit';

/** A wing shape: which way the arm and its three wires point, in the body's space, for the left wing; and the cloth's normal. */
type Fold = [arm: number[], a: number[], b: number[], c: number[], normal: number[]];
const folds = {
  spread: [[1, 0, 0.2], [1, 0, 0.04], [0.83, 0, -0.56], [0.33, 0, -0.94], [0, 1, 0]],
  // Closed like a blade: everything points aft.
  shut: [[0.42, 0.1, -0.9], [0.1, -0.02, -1], [0.06, -0.1, -1], [0.0, -0.18, -1], [0.7, 0.7, 0]],
  // Hung out: wrists back by the pegs, cloth falling towards the head.
  hung: [[0.74, 0.12, -0.67], [0.12, -0.1, 1], [-0.16, -0.16, 1], [-0.44, -0.2, 1], [0, 1, 0]],
  // Wrapped tight round itself for sleep.
  wrap: [[0.5, -0.3, -0.82], [-0.08, -0.3, 1], [-0.34, -0.34, 1], [-0.62, -0.3, 1], [0.35, 0.9, 0]],
  // On the ground: wrists down like crutches.
  crutch: [[0.7, 0.25, 0.35], [0.25, 0.1, -1], [0.2, -0.05, -1], [0.1, -0.2, -1], [0.9, 0.45, 0]],
  // Dropped.
  flat: [[1, 0, 0.35], [0.9, -0.02, 0.42], [0.96, 0.02, -0.25], [0.5, 0, -0.86], [0, 1, 0]],
} satisfies Record<string, Fold>;
type Shape = keyof typeof folds;
const shapes = Object.keys(folds) as Shape[];

const x = new T.Vector3(),
  y = new T.Vector3(),
  z = new T.Vector3(),
  p = new T.Vector3(),
  up = new T.Vector3(),
  m = new T.Matrix4(),
  q = new T.Quaternion(),
  q0 = new T.Quaternion();
/** Which way the arm and wires lie in the model file, left wing. */
const built = [[20, 0, 4], [27, 0, 1], [21.5, 0, -14.5], [8, 0, -22.5]];
const frame = (d: number[], n: number[], s: number) => {
  x.set(d[0] * s, d[1], d[2]).normalize();
  y.set(n[0] * s, n[1], n[2]);
  y.addScaledVector(x, -y.dot(x)).normalize();
  z.crossVectors(x, y);
  return new T.Quaternion().setFromRotationMatrix(m.makeBasis(x, y, z));
};
const laid = [1, -1].map((s) => {
  const out = {} as Record<Shape, T.Quaternion[]>;
  for (const k of shapes) {
    const f = folds[k];
    out[k] = built.map((rest, i) => frame(f[i], f[4], s).multiply(frame(rest, [0, 1, 0], s).invert()));
  }
  return out;
});

const FORE = new T.Vector3(0, 0, 1);
/** Mix the wing shapes by how much of each the pose asks for. */
function fold(out: T.Quaternion, from: Record<Shape, T.Quaternion[]>, part: number, pose: { get(k: Shape): number }) {
  let sum = 0;
  out.copy(from.spread[part]);
  for (const k of shapes) {
    const v = clamp(pose.get(k));
    if (v < 0.01) continue;
    sum += v;
    out.slerp(from[k][part], v / sum);
  }
}

/** The Snips: a bat made of scissors. Its ears are the finger bows, so they move when the blades do. */
export const snips: RigMaker = async (seed) => {
  const body = await Body.make(url, seed, 1),
    { rand } = body;
  const j = (n: string) => body.joint(n);
  const torso = j('Body'),
    head = j('Head'),
    pivot = j('Pivot');
  const wings = [1, -1].map((s, i) => {
    const k = s > 0 ? 'L' : 'R';
    return {
      s,
      laid: laid[i],
      arm: j('Arm' + k),
      wires: [1, 2, 3].map((n) => j(`Wire${k}${n}`)) as Joint[],
      blade: j('Blade' + k),
      eye: j('Eye' + k),
      leg: j('Leg' + k),
      peg: j('Peg' + k),
      prongs: [j(`Prong${k}A`), j(`Prong${k}B`)],
      twirl: new Spring(),
      turns: 0,
    };
  });
  const tape = new Chain(body, [j('Tail1'), j('Tail2'), j('Tail3')], 0.105, { stiff: 60, damp: 5, gravity: 7 });
  const basket = j('Grip'),
    grip = body.point('Grip', 0, 0, 0, 'mouth');
  const pose = new Pose(
    {
      up: 0, // 0 lies along +Z, 1 stands on the pegs (or hangs from them)
      nose: 0,
      roll: 0,
      y: 0,
      open: 0.04,
      head: 0,
      side: 0,
      legs: 0, // swung down to take something
      flap: 0,
      tell: 0,
      spread: 0,
      shut: 0,
      hung: 0,
      wrap: 0,
      crutch: 0,
      flat: 0,
      dead: 0,
    },
    { up: [11, 0.8], nose: [11, 0.8], roll: [9, 0.7], open: [34, 0.5], legs: [13, 0.75], shut: [18, 1], spread: [15, 1], dead: [9, 0.6], head: [12, 0.7], y: [10, 0.8] },
  );
  const gaze = new Gaze(rand),
    bank = new Spring(),
    swing = new Spring(),
    heading = new T.Vector3(),
    last = new T.Vector3();
  let tumble = 0,
    beat = rand() * 9,
    tick = rand() * 9,
    act = '',
    calm = 2 + rand() * 4;

  const update = (s: RigState) => {
    const dt = Math.min(s.dt, 1 / 20),
      a = s.act,
      f = s.actPhase,
      t = s.actTime;
    const speed = s.vel.length(),
      dead = s.dead || a === 'dead',
      hanging = a === 'perch' || (a === 'sleep' && s.up.y < 0),
      afoot = !hanging && s.grounded;
    if (a !== act) {
      if (a === 'alert') pose.kick('open', 5);
      if (a === 'stagger') pose.kick('roll', rand() < 0.5 ? 14 : -14);
      act = a;
    }
    tick += dt;
    body.rest(s.dt);
    pose.clear();
    body.node.updateWorldMatrix(true, false);
    q.setFromRotationMatrix(body.node.matrixWorld);
    up.set(0, 1, 0).applyQuaternion(q);
    p.set(0, 0, 1).applyQuaternion(q);
    const spin = clamp(heading.cross(p).dot(up) / Math.max(dt, 1e-3), -5, 5);
    heading.copy(p);

    const flying = !hanging && !afoot && !dead;
    // Climb angle: the node only turns level, so the rig noses up and down along its real path.
    const climb = flying && speed > 0.6 ? Math.asin(clamp(s.vel.y / speed, -1, 1)) : 0;
    if (flying) pose.set({ spread: 1, flap: clamp(0.72 + s.vel.y * 0.12 - Math.max(0, speed - 4) * 0.06, 0.18, 1.1), nose: climb * 0.6 + 0.28 * (1 - ramp(speed, 0.5, 4)), roll: -bank.x * 0.28, y: 0.04 });
    if (afoot && !dead) pose.set({ up: 0.42, crutch: 1, y: -0.055, head: 0.55, open: 0.03 + (speed > 0.2 ? 0.05 * Math.sin(t * 16) : 0) });
    if (hanging) {
      // It ticks, like something cooling.
      const click = pulse(tick % calm, 0, 0.05, 0.06, 0.16);
      pose.set({ up: 1, hung: 1, open: 0.02 + click * 0.12, head: -0.1, y: 0 });
    }
    switch (a) {
      case 'dive':
        pose.set({ spread: 0, shut: 1, flap: 0, nose: climb, open: 0, head: 0.1, legs: 0, tell: 1, y: 0 });
        break;
      case 'snip':
        pose.set({ spread: 1, shut: 0, flap: 0.6, nose: 0.5, open: f < 0.5 ? 0.35 + 0.5 * ramp(f, 0, 0.3) : 0, head: f < 0.5 ? -0.2 : 0.35, tell: f < 0.55 ? 1 : 0 });
        break;
      case 'steal':
        pose.set({ spread: 1, flap: 1.15, nose: 0.75, legs: 1, open: 0.1, head: 0.75, up: 0.15 });
        break;
      case 'carry':
        pose.set({ legs: 0.85, flap: 1, nose: 0.3 + climb * 0.4 });
        break;
      case 'alert':
        if (hanging) pose.set({ hung: 0.75, spread: 0.25, head: -0.5 });
        pose.set({ open: 0.22 + 0.04 * Math.sin(t * 31) });
        break;
      case 'call':
      case 'roar':
        // The blades rattle.
        pose.set({ open: 0.24 + 0.22 * Math.sin(t * 38), head: -0.4 });
        if (hanging) pose.set({ hung: 0.5, spread: 0.5 });
        break;
      case 'sleep':
        if (hanging) pose.set({ hung: 0, wrap: 1, open: 0, head: 0.35 });
        else pose.set({ up: 0.05, y: -0.15, crutch: 0, wrap: 0, shut: 1, open: 0, head: 0.3 });
        break;
      case 'eat':
        pose.set({ head: afoot ? 1 : 0.7, open: 0.14 + 0.14 * Math.sin(t * 15) });
        break;
      case 'flee':
        pose.set({ flap: flying ? 1.1 : 0, open: 0 });
        break;
      case 'stagger':
        pose.set({ spread: 0.6, flat: 0.4, shut: 0, flap: 0.4, open: 0.4 * (1 - f), nose: -0.4, head: 0.4, crutch: 0 });
        break;
      case 'held':
      case 'struggle':
        pose.set({ up: 0.6, spread: 0.7, hung: 0, crutch: 0.3, flap: a === 'held' ? 0.15 : 1.4, open: 0.2 + 0.2 * Math.sin(t * 21), roll: Math.sin(t * 13) * 0.3, head: Math.sin(t * 9) * 0.4 });
        break;
      case 'dead':
        // Scissors dropped on a pillowcase.
        pose.set({ dead: 1, flat: 1, spread: 0, open: 0.62, head: 0, y: s.grounded ? -0.175 : 0, up: 0, legs: 0.25 });
        break;
    }
    pose.step(dt, a === 'snip' || a === 'dive' ? 1.6 : 1);
    const g = (k: Parameters<typeof pose.get>[0]) => pose.get(k);
    bank.to(spin, dt, 7);

    // Wing beat: quick down, slower up, with rests when it is moving well.
    const work = g('flap');
    beat += dt * (9 + work * 24);
    const glide = speed > 3.4 && a === 'fly' ? smooth(Math.sin(tick * 1.3) * 2 - 0.6) : 0;
    const force = clamp(work, 0, 1.5) * (1 - glide * 0.85);
    const stroke = Math.sin(beat + 0.35 * Math.sin(beat)),
      late = Math.sin(beat - 1.05 + 0.35 * Math.sin(beat - 1.05));

    // Hanging, it sways from the pegs: a slow pendulum that notices being shoved.
    const shove = last.sub(s.vel).length();
    last.copy(s.vel);
    swing.v += shove * 0.3;
    swing.to(0, dt, 4.2, 0.08);
    const breeze = hanging ? Math.sin(tick * 1.15) * 0.05 + Math.sin(tick * 0.43) * 0.04 + swing.x : 0;

    const stand = g('up'),
      gone = g('dead');
    // Upright, the pegs stay on the origin and the body goes up from there.
    const pitch = -(g('nose') + stand * 1.5),
      grab = 0.22;
    torso.o.position.set(0, grab * mix(1, Math.max(0.2, Math.sin(clamp(-pitch, 0.35, 1.5))), smooth(stand)) + g('y') - stroke * 0.022 * force, grab * smooth(stand) * Math.cos(clamp(-pitch, 0, 1.57)) * 0.6);
    torso.o.rotation.set(pitch, 0, g('roll') + gone * 0.25);
    // Shot out of the air it goes over and over, and lands right side up more often than it deserves.
    if (dead && !s.grounded) tumble += dt * 7;
    else tumble += (Math.round(tumble / Math.PI / 2) * Math.PI * 2 - tumble) * (1 - Math.exp(-dt * 14));
    torso.turn(tumble, 0, Math.sin(tumble) * 0.4);
    body.root.rotation.set(breeze * 0.6, 0, breeze);

    gaze.step(body.node, p.set(0, 0.3, 0.1).multiplyScalar(body.scale), dead || a === 'sleep' ? null : s.look, dt, 1.1, 0.9, hanging || afoot ? 0.8 : 0);
    head.turn(g('head') + gaze.pitch.x * 0.7 + (flying ? g('nose') * 0.75 : 0), gaze.yaw.x * 0.8 * (stand > 0.6 ? 0 : 1), stand > 0.6 ? gaze.yaw.x * 0.7 : 0);
    const open = clamp(g('open'), -0.02, 1);
    // In a dive the blades swing up into line with the body.
    pivot.turn(0.04 * stroke * force - 0.34 * g('shut'), 0, 0);

    wings.forEach((w, i) => {
      w.blade.turn(0, w.s * open, 0);
      // Buttons can't blink. They turn a quarter instead.
      if (rand() < dt * 0.35 && !dead) w.turns++;
      w.eye.turn(0, 0, w.twirl.to(w.turns * (Math.PI / 2) * w.s, dt, 14, 0.6));

      fold(w.arm.o.quaternion, w.laid, 0, pose);
      const air = clamp(g('spread'));
      // Down-stroke: the arm leads, the wires follow and cup the air.
      const arm = (stroke * 0.62 * force + 0.16 * force) * air,
        hand = (late * 0.72 * force + 0.05) * air;
      w.arm.o.quaternion.premultiply(q.setFromAxisAngle(FORE, w.s * arm));
      const flutter = Math.sin(tick * (dead ? 0 : 5.5) + i) * 0.05 * (hanging ? 1 : 0.4) * (dead ? 0 : 1);
      // The wires' folds are laid out in the body's space; undo the arm they hang from.
      q0.copy(w.arm.o.quaternion).invert();
      w.wires.forEach(({ o }, n) => {
        fold(o.quaternion, w.laid, n + 1, pose);
        o.quaternion.premultiply(q.setFromAxisAngle(FORE, w.s * (arm + hand * (1 - n * 0.2)))).premultiply(q0);
        o.quaternion.multiply(q.setFromAxisAngle(FORE, flutter * (n + 1)));
      });
      const down = g('legs');
      w.leg.turn(down * 1.25 + (hanging ? 0 : Math.sin(beat * 0.5 + i) * 0.06), 0, 0);
      w.peg.turn(down * 0.3, 0, w.s * 0.05 * down);
      const bite = s.carrying ? 0.02 : a === 'steal' ? 0.3 : hanging ? 0.02 : 0.05;
      w.prongs[0].turn(-bite, 0, 0);
      w.prongs[1].turn(bite, 0, 0);
    });
    body.tell(g('tell'), dt);
    // Whatever it has taken hangs from the pegs.
    basket.o.position.lerp(p.set(0, -0.11, -0.155), clamp(g('legs')));
    torso.o.updateWorldMatrix(true, true);
    tape.step(dt);
  };

  return {
    node: body.node,
    skin: body.skin,
    mouth: grip,
    eye: body.point('Head', 0, 1, 12, 'eye'),
    size: { radius: 0.3 * body.scale, height: 0.5 * body.scale, length: 0.7 * body.scale },
    update,
    flash: (v) => body.struck(v, 0.2),
    dispose: () => body.dispose(),
  };
};
