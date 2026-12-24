import * as T from 'three';
import type { RigMaker, RigState, V3 } from '../../game/types';
import url from '../../models/Heddle.glb?url';
import { Blink, Body, Chain, clamp, Gaze, Legs, mix, Pose, pulse, ramp, Spring, type Gait } from './kit';

const amble: Gait = { stance: 1.45, duty: 0.76, lift: 0.62, swing: [0.5, 1.15] };
/** Low, so a foot finds the wall in front of it but not the ceiling beside its shoulder. */
const middle = new T.Vector3(0, 1.3, 0);
const KNEEL = 1.75; // metres the body comes down
const STROKE = 5.6; // seconds to reach up, comb once and put the foot back
const q = new T.Quaternion(),
  q0 = new T.Quaternion(),
  p = new T.Vector3(),
  e = new T.Euler(0, 0, 0, 'YXZ');

/** The Heddle: a harp on four stilts, with its own weaving stretched across its back. */
export const heddle: RigMaker = async (seed) => {
  const body = await Body.make(url, seed, 7),
    { rand } = body;
  // All legs and strings: it thins to nothing in green air sooner than the rest do.
  body.skin.uniforms.uRim.value = 0.5;
  const j = (n: string) => body.joint(n);
  const frame = j('Body'),
    head = j('Head'),
    neck = [j('Neck1'), j('Neck2'), j('Neck3'), j('Neck4')],
    faces = [1, -1].map((s) => {
      const k = s > 0 ? 'L' : 'R';
      return { s, eye: j('Eye' + k), lid: j('Lid' + k), ear: j('Ear' + k), flick: new Spring() };
    }),
    strings = Array.from({ length: 8 }, (_, i) => ({ mid: j('String' + i), amp: 0, at: 0, rate: (5.5 + i * 0.75) * Math.PI * 2 }));
  // Hind foot, then the fore foot on the same side: the order a camel uses.
  const legs = new Legs(
    body,
    (
      [
        ['HL', 1.04, -1.28],
        ['FL', 1.04, 1.24],
        ['HR', -1.04, -1.28],
        ['FR', -1.04, 1.24],
      ] as const
    ).map(([k, x, z], group) => ({
      hip: j('Thigh' + k),
      knee: j('Shin' + k),
      foot: j('Foot' + k),
      flat: true,
      home: new T.Vector3(x, 0, z),
      pole: new T.Vector3(Math.sign(x) * 0.45, 0, Math.sign(z) * 0.9),
      group,
      sole: 0.24,
    })),
    1.3,
  );
  const soles = ['HL', 'FL', 'HR', 'FR'].map((k) => j('Sole' + k));
  legs.legs.forEach((l, i) => (l.spec.foot.o.name = 'foot' + i));
  const throat = new Chain(body, neck, 0.36, { stiff: [260, 200, 150, 110], damp: 7, gravity: 2 });
  throat.floor = { at: new T.Vector3(), up: new T.Vector3(0, 1, 0), gap: 0.16 };
  const loose = [
    new Chain(body, [j('Tail1'), j('Tail2'), j('Tail3'), j('Tail4')], 0.3, { stiff: 22, damp: 3.4, gravity: 9 }),
    new Chain(body, [j('Beard1'), j('Beard2')], 0.24, { stiff: 26, damp: 1.6, gravity: 7 }),
    new Chain(body, [j('Loose1'), j('Loose2')], 0.17, { stiff: 60, damp: 2, gravity: 5 }),
    ...[0.69, 0.51, 0.81].map((len, i) => new Chain(body, [j('Weight' + (i + 1))], len, { stiff: 2, damp: 0.5, gravity: 9 })),
  ];
  for (const c of loose) c.floor = throat.floor;
  const back = body.point('Body', 0, 12.4, 0, 'back');

  const pose = new Pose(
    {
      y: 0,
      x: 0,
      z: 0,
      pitch: 0,
      roll: 0,
      bow: 0, // neck: down is positive
      nod: 0,
      ears: 0, // pricked is positive, flat back negative
      shut: 0.12,
      dead: 0,
    },
    {
      y: [2.1, 0.9],
      x: [2.4, 1],
      z: [2.4, 1],
      pitch: [2.4, 0.8],
      roll: [2.6, 0.6],
      bow: [2.6, 0.85],
      nod: [4, 0.8],
      ears: [8, 0.5],
      shut: [6, 1],
      dead: [1.5, 0.72],
    },
  );
  const gaze = new Gaze(rand),
    blink = new Blink(rand),
    sink = new Spring(),
    lean = new Spring(),
    dip = new Spring(),
    watch = new T.Vector3();
  let breath = rand() * 9,
    act = '',
    strum = 0,
    outer: ((foot: number, at: V3, force: number) => void) | null = null;

  const pluck = (i: number, strength = 1) => {
    const s = strings[((i % 8) + 8) % 8];
    s.amp = Math.min(0.11, s.amp + strength * 0.06);
  };
  const jangle = (strength: number) => strings.forEach((_, i) => pluck(i, strength * (0.6 + rand() * 0.6)));
  legs.onStep = (foot, at, force) => {
    // The weight comes down on it, and whatever is loose answers.
    sink.v -= 0.34;
    pluck(Math.floor(rand() * 8), 0.45);
    pluck(Math.floor(rand() * 8), 0.3);
    outer?.(foot, at, force);
  };

  const update = (s: RigState) => {
    const dt = Math.min(s.dt, 1 / 20),
      a = s.act,
      f = s.actPhase,
      t = s.actTime;
    const speed = s.vel.length(),
      dead = s.dead || a === 'dead',
      asleep = a === 'sleep';
    if (a !== act) {
      if (a === 'stagger') {
        jangle(1.2);
        pose.kick('roll', rand() < 0.5 ? 0.5 : -0.5);
        pose.kick('y', -1.6);
      }
      if (dead) jangle(1.8);
      act = a;
    }
    breath += dt * (asleep ? 0.7 : 1.15 + speed * 0.3);
    body.rest(s.dt);
    pose.clear();
    if (speed > 0.1) pose.set({ bow: 0.12, ears: -0.1, y: -0.05 });
    let comb = 0,
      arm = 1;
    switch (a) {
      case 'alert':
        pose.set({ bow: -0.34, ears: 0.9, shut: 0, y: 0.03 });
        break;
      case 'comb': {
        // One foreleg goes up past its ears and is drawn down through the air. Then the other.
        const u = (t / STROKE) % 1;
        arm = Math.floor(t / STROKE) % 2 ? 3 : 1;
        const side = arm === 1 ? 1 : -1;
        comb = pulse(u, 0.02, 0.2, 0.84, 0.99);
        const draw = ramp(u, 0.3, 0.8);
        legs.legs[arm].local.set(side * mix(0.8, 1.05, draw), mix(7.5, 1.9, draw) - 0.1 * Math.sin(draw * 40) * (1 - draw), 2.5 + 0.9 * Math.sin(draw * 2.4));
        pose.set({ x: -side * 0.2 * comb, z: -0.16 * comb, roll: side * 0.05 * comb, pitch: -0.07 * comb, bow: -0.42 + draw * 0.6, shut: 0.3, y: -0.06, ears: 0.2 });
        if (draw > 0 && draw < 1 && Math.floor(draw * 8) !== strum) pluck((strum = Math.floor(draw * 8)), 0.55);
        break;
      }
      case 'kneel':
        pose.set({ y: -KNEEL, bow: 0.55, nod: 0.16, ears: -0.8, shut: 0.72 });
        break;
      case 'sleep':
        pose.set({ y: -KNEEL - 0.15, bow: 1.15, nod: 0.3, ears: -0.5, shut: 1 });
        break;
      case 'eat':
        pose.set({ bow: 0.95, nod: 0.12 + 0.07 * Math.sin(t * 5), shut: 0.35, y: -0.3 });
        break;
      case 'call': {
        // Runs up its own strings.
        pose.set({ bow: -0.5, nod: -0.24, ears: 0.4, shut: 0.6 });
        const n = Math.floor(t * 9);
        if (n !== strum && n % 14 < 8) pluck(n % 14, 1);
        strum = n;
        break;
      }
      case 'roar':
      case 'windup':
        pose.set({ bow: -0.45, ears: -1, shut: 0, y: 0.05 });
        break;
      case 'flee':
      case 'run':
        pose.set({ bow: 0.3, nod: -0.1, ears: -1, shut: 0, y: -0.12 });
        break;
      case 'stagger':
        pose.set({ y: -0.65 * (1 - f), bow: 0.5 * (1 - f), ears: -1, shut: 0.7 * (1 - f) });
        break;
      case 'held':
      case 'struggle':
        pose.set({ roll: Math.sin(t * 2.4) * 0.09, x: Math.sin(t * 2.4) * 0.2, y: -0.2, bow: Math.sin(t * 3.1) * 0.35, ears: -1, shut: 0 });
        break;
      case 'dead':
        // The legs go out from under it, one way and another, and the frame comes down between them.
        pose.set({ dead: 1, bow: 0.5, ears: -0.6, shut: 1 });
        break;
    }
    pose.step(dt);
    const g = (k: Parameters<typeof pose.get>[0]) => pose.get(k),
      gone = clamp(g('dead'), 0, 1.1),
      planted = 1 - clamp(gone);

    legs.walk(s, amble, middle);
    // It leans off the foot it is about to lift.
    let roll = 0,
      pitch = 0;
    for (const l of legs.legs)
      if (l.swinging) {
        const k = Math.sin(l.u * Math.PI);
        roll += Math.sign(l.spec.home.x) * 0.045 * k;
        pitch += Math.sign(l.spec.home.z) * -0.02 * k;
      }
    lean.to(roll * planted, dt, 4, 0.8);
    dip.to(pitch * planted, dt, 4, 0.8);
    sink.to(0, dt, 6.5, 0.45);
    const lie = legs.ground;
    frame.move(g('x') - lean.x * 2.2, (g('y') + lie.y + sink.x) * planted + Math.sin(breath) * 0.018, g('z'));
    frame.turn(g('pitch') + dip.x + lie.pitch * 0.5 * planted, 0, g('roll') + lean.x + lie.roll * 0.5 * planted);
    if (gone > 0.001) {
      frame.move(0, -3.32 * ramp(gone, 0.08, 1), 0);
      frame.turn(gone * 0.05, gone * 0.12, gone * 0.5);
    }

    // Neck: bends from the root, and the chain makes the head the last to know.
    const look = dead || asleep ? null : (s.look ?? (comb > 0.3 ? watch.setFromMatrixPosition(legs.legs[arm].spec.foot.o.matrixWorld) : null));
    gaze.step(body.node, p.set(0, 5.9, 2.1).multiplyScalar(body.scale), look, dt, 1.5, 1.1, dead || asleep || a === 'kneel' ? 0 : 0.6, 2.4);
    // Looking at something small and far below, it has to stoop.
    const stoop = Math.max(0, gaze.pitch.x - 0.35) * 0.8,
      bow = g('bow') + stoop + Math.sin(breath + 0.8) * 0.02;
    neck[0].swing(bow * 0.62, gaze.yaw.x * 0.3, 0);
    neck[1].turn(bow * 0.46, 0, 0).swing(0, gaze.yaw.x * 0.14, 0);
    neck[2].turn(bow * 0.3 - stoop * 0.1, 0, 0);
    neck[3].turn(bow * 0.2, 0, 0);
    throat.floor!.at.copy(s.pos);
    frame.o.updateWorldMatrix(true, true);
    throat.gravity = 2 + gone * 12;
    throat.step(dt, undefined, mix(1, 0.03, clamp(gone * 1.4)));
    // The head keeps its own level, as heavy heads on long necks do.
    const nod = g('nod') + gaze.pitch.x * 0.7 + Math.max(0, bow) * 0.35;
    body.node.getWorldQuaternion(q).multiply(q0.setFromEuler(e.set(nod, gaze.yaw.x * 0.85, gaze.yaw.x * -0.08)));
    head.o.quaternion.slerp(q.premultiply(neck[3].world(q0).invert()), 0.8 * planted);

    const lids = clamp(Math.max(g('shut'), blink.step(dt * 0.45, s.mood) * (dead ? 0 : 1)));
    for (const o of faces) {
      o.lid.turn(lids * 0.62 - 0.12, 0, 0);
      o.eye.o.scale.set(1, 1 - lids * 0.55, 1);
      // An ear goes now and then, for flies that aren't there.
      if (!dead && rand() < dt * 0.16) o.flick.v += 9;
      const flap = o.flick.to(0, dt, 13, 0.3) + sink.x * 1.6;
      o.ear.swing(0, o.s * g('ears') * -0.35, o.s * (g('ears') * 0.55 + flap));
    }

    for (const w of strings) {
      if (w.amp < 0.0006) continue;
      w.at += w.rate * dt;
      w.amp *= Math.exp(-dt * 1.7);
      w.mid.move(Math.sin(w.at) * w.amp, 0, Math.sin(w.at * 0.97) * w.amp * 0.3);
    }

    let heat = 0;
    legs.legs.forEach((l, i) => {
      const { home } = l.spec;
      l.free = Math.max(i === arm ? comb * 0.97 : 0, gone > 0.03 ? ramp(gone, 0.03, 0.5) : 0);
      if (gone > 0.03) l.local.set(home.x * mix(1.2, 3.3, ramp(gone, 0.1, 0.9)), Math.max(0.12, 0.5 * Math.sin(gone * 5 + i * 1.3) * (1 - gone)) - 0.12, home.z * mix(1.1, 2.3 + (i % 3) * 0.25, ramp(gone, 0.1, 0.9)));
      // Coming down: whoever is underneath should be told.
      const falling = l.swinging && l.free < 0.1 ? ramp(l.u, 0.42, 0.56) : 0;
      soles[i].o.scale.setScalar(Math.max(0.001, falling));
      heat = Math.max(heat, falling);
    });
    body.tell(heat, dt);
    legs.place();
    // A foot off the ground hangs as it likes.
    for (const l of legs.legs) if (l.free > 0) l.spec.foot.o.quaternion.slerp(l.spec.foot.q, l.free);
    head.o.updateWorldMatrix(false, true);
    for (const c of loose) c.step(dt);
  };

  return {
    node: body.node,
    skin: body.skin,
    mouth: body.point('Mouth', 0, 0, 0, 'mouth'),
    eye: body.point('Head', 0, 0, 14, 'eye'),
    size: { radius: 1.3 * body.scale, height: 6 * body.scale, length: 3.2 * body.scale },
    update,
    flash: (v) => body.struck(v, 0.03),
    dispose: () => body.dispose(),
    world: (solids) => void (legs.solids = solids),
    feet: legs.legs.map((l) => l.spec.foot.o),
    rider: back,
    strings: strings.map((w) => w.mid.o),
    pluck,
    get onStep() {
      return outer;
    },
    set onStep(f) {
      outer = f;
    },
  };
};
