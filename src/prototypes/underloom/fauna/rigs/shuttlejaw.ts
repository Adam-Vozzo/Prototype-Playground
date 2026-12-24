import * as T from 'three';
import type { RigMaker, RigState } from '../../game/types';
import url from '../../models/Shuttlejaw.glb?url';
import { Blink, Body, Chain, clamp, Gaze, Legs, mix, Pose, pulse, ramp, Spring, type Gait } from './kit';

const creep: Gait = { stance: 0.34, duty: 0.7, lift: 0.15, swing: [0.12, 0.6] };
const walk: Gait = { stance: 0.42, duty: 0.6, lift: 0.1, swing: [0.08, 0.34] };
const run: Gait = { stance: 0.66, duty: 0.46, lift: 0.13, swing: [0.06, 0.24] };
const middle = new T.Vector3(0, 0.36, -0.1);
/** The halves swing out and a little up, about an axis that leans forward. */
const hinge = new T.Vector3(0, Math.cos(0.42), Math.sin(0.42));
const OPEN = 1.16; // radians each side at full gape
const SIZE = 1.3; // bigger than it was modelled: it has to be read at a glance, over a shoulder, in fog
const q = new T.Quaternion(),
  p = new T.Vector3(),
  up = new T.Vector3();

/** The Shuttlejaw: a long low boat whose head comes apart down the middle. */
export const shuttlejaw: RigMaker = async (seed) => {
  const body = await Body.make(url, seed, 2.2, SIZE),
    { rand } = body;
  const j = (n: string) => body.joint(n);
  const chest = j('Chest'),
    neck = j('Neck'),
    head = j('Head'),
    comb = j('Comb'),
    tongue = j('Tongue'),
    rudder = j('Rudder'),
    jaws = [1, -1].map((s) => {
      const k = s > 0 ? 'L' : 'R';
      return { s, jaw: j('Jaw' + k), teeth: j('Teeth' + k), eye: j('Eye' + k) };
    }),
    spine = [j('Loin'), j('Tail1'), j('Tail2'), j('Tail3'), j('Tail4'), rudder];
  const legs = new Legs(
    body,
    (
      [
        ['FL', 0.44, 0.34, 0],
        ['FR', -0.44, 0.34, 1],
        ['ML', 0.52, -0.14, 1],
        ['MR', -0.52, -0.14, 0],
        ['HL', 0.44, -0.66, 0],
        ['HR', -0.44, -0.66, 1],
      ] as const
    ).map(([k, x, z, group]) => ({
      hip: j('Femur' + k),
      knee: j('Tibia' + k),
      foot: j('Tip' + k),
      home: new T.Vector3(x, 0, z),
      pole: new T.Vector3(Math.sign(x) * 0.45, 1, 0),
      group,
      sole: 0,
    })),
    0.55 * SIZE,
  );
  const tail = new Chain(body, spine, 0.3, { stiff: [520, 150, 120, 100, 90, 80], damp: 9, gravity: 3 });
  const pose = new Pose(
    {
      y: 0,
      z: 0,
      pitch: 0,
      roll: 0,
      yaw: 0,
      neck: 0, // up is positive
      head: 0,
      side: 0, // head turned
      twist: 0,
      open: 0.02,
      comb: 0.1,
      tail: 0.1, // up is positive
      curl: 0,
      shut: 0,
      spread: 1,
      dead: 0,
      reach: 0, // front feet lifted and thrown forward
      tell: 0,
    },
    {
      y: [11, 0.75],
      z: [12, 0.8],
      pitch: [12, 0.65],
      roll: [11, 0.6],
      neck: [12, 0.7],
      head: [14, 0.7],
      side: [14, 0.7],
      twist: [16, 0.5],
      open: [26, 0.52],
      comb: [18, 0.5],
      dead: [5.5, 0.72],
      reach: [20, 0.8],
      curl: [5, 1],
      shut: [16, 1],
    },
  );
  const blink = new Blink(rand),
    gaze = new Gaze(rand),
    heading = new T.Vector3(),
    turn = new Spring(),
    weight = new Spring();
  let breath = rand() * 9,
    act = '',
    stride = 0,
    shake = 0;
  tail.floor = { at: new T.Vector3(), up: new T.Vector3(0, 1, 0), gap: 0.07 * SIZE };

  const update = (s: RigState) => {
    const dt = Math.min(s.dt, 1 / 20),
      a = s.act,
      f = s.actPhase,
      t = s.actTime;
    const speed = s.vel.length();
    const dead = s.dead || a === 'dead',
      asleep = a === 'sleep',
      caught = a === 'struggle' || a === 'held';
    if (a !== act) {
      if (a === 'windup') pose.kick('z', -1.2);
      if (a === 'bite') pose.kick('open', -14);
      if (a === 'stagger') (pose.kick('roll', rand() < 0.5 ? 5 : -5), pose.kick('open', 8), pose.kick('side', rand() < 0.5 ? 6 : -6));
      act = a;
    }
    breath += dt * (asleep ? 1.1 : 2 + s.mood * 4 + speed * 0.7);
    stride += (dt * speed * 5.2) / SIZE;
    body.rest(s.dt);
    pose.clear();

    // How fast it is being turned, for leaning into corners: head first, stern last.
    body.node.getWorldQuaternion(q);
    up.set(0, 1, 0).applyQuaternion(q);
    p.set(0, 0, 1).applyQuaternion(q);
    turn.to(clamp(heading.cross(p).dot(up) / Math.max(dt, 1e-3), -4, 4), dt, 9);
    heading.copy(p);

    if (speed > 0.15) {
      const fast = ramp(speed, 2, 5);
      pose.set({ y: -0.02 - fast * 0.03, pitch: 0.03 * fast, neck: 0.06 - fast * 0.04, tail: 0.14 + fast * 0.16, comb: 0.1 + fast * 0.15, spread: 1 + fast * 0.05 });
    }
    switch (a) {
      case 'idle':
        pose.set({ open: 0.025 + 0.03 * Math.max(0, Math.sin(breath * 0.5)), neck: 0.03 });
        break;
      case 'stalk':
        pose.set({ y: -0.13, neck: -0.24, head: 0.2, comb: 0, open: 0, tail: -0.02, spread: 1.12, shut: 0.25 });
        break;
      case 'alert':
        pose.set({ y: 0.05, pitch: -0.12, neck: 0.42, head: -0.18, comb: 0.75, open: 0.06, tail: 0.25 });
        break;
      case 'windup': {
        // Sits back, rears, and comes apart. Everything pale it owns is pointed at you.
        const w = ramp(f, 0, 0.35);
        pose.set({ y: 0.02 + 0.05 * w, z: -0.2 * w, pitch: -0.3 * w, neck: 0.46 * w, head: -0.02, open: 0.5 + 0.55 * w, comb: 1, tail: 0.5, tell: 1, reach: 0.16 * w, spread: 1.1 });
        shake = 0.02 + f * 0.05;
        break;
      }
      case 'lunge':
        pose.set({ y: -0.05, z: 0.26, pitch: 0.06, neck: 0.02, head: 0.05, open: f < 0.62 ? 0.95 : 0.1, comb: 0.9, tail: 0.1, tell: f < 0.75 ? 1 : 0, reach: pulse(f, 0, 0.25, 0.6, 0.95), spread: 1.05 });
        break;
      case 'bite':
        pose.set({ y: -0.05, z: 0.1, neck: -0.1, open: s.carrying ? 0.2 : 0.06 + 0.35 * pulse(f, 0.4, 0.5, 0.55, 0.65), side: Math.sin(t * 24) * 0.42 * (1 - f), twist: Math.sin(t * 24 + 1) * 0.35 * (1 - f), comb: 0.8, tell: f < 0.3 ? 0.7 : 0 });
        break;
      case 'drag':
        pose.set({ y: -0.07, pitch: 0.08, neck: -0.2, head: 0.1 + Math.max(0, Math.sin(stride * 0.6)) * -0.14, open: 0.24, side: Math.sin(stride * 0.3) * 0.18, comb: 0.45, tail: 0.35, spread: 1.08 });
        break;
      case 'carry':
        pose.set({ neck: 0.26, head: -0.08, open: 0.24, comb: 0.3, y: 0.02 });
        break;
      case 'climb':
        pose.set({ y: -0.1, neck: speed > 0.2 ? 0.02 : 0.12, spread: 1.14, open: 0.02, comb: 0.05 });
        break;
      case 'roar': {
        const r = pulse(f, 0.05, 0.25, 0.8, 1);
        pose.set({ y: 0.09 * r, z: -0.12 * r, pitch: -0.44 * r, neck: 0.5 * r, head: 0.06, open: 1.08 * r, comb: 1.15, tail: 0.75, side: Math.sin(t * 9) * 0.1 * r, reach: 0.3 * r, spread: 1.12 });
        shake = 0.09 * r;
        break;
      }
      case 'call':
        // The reed chatter: the halves clapping, not quite shutting.
        pose.set({ neck: 0.36, head: -0.14, open: t % 1.7 < 1 ? 0.16 + 0.13 * Math.sin(t * 52) : 0.04, comb: 0.5 + 0.2 * Math.sin(t * 26), y: 0.03 });
        break;
      case 'eat': {
        const tug = Math.max(0, Math.sin(t * 2.6)) ** 3;
        pose.set({ y: -0.1, pitch: 0.16, neck: -0.52, head: -0.04 + tug * 0.42, open: 0.2 + 0.14 * Math.sin(t * 9), side: Math.sin(t * 1.3) * 0.2, twist: tug * 0.35 * Math.sin(t * 14), comb: 0.15, tail: 0.2 });
        break;
      }
      case 'sleep':
        pose.set({ y: -0.19, neck: -0.2, head: -0.02, side: 0.62, curl: 1, comb: 0, open: 0.015, shut: 1, spread: 0.86, tail: -0.12 });
        break;
      case 'flee':
        pose.set({ neck: -0.05, open: 0, comb: 0, tail: 0.3, y: -0.06 });
        break;
      case 'stagger':
        pose.set({ y: -0.13 * (1 - f), z: -0.08 * (1 - f), pitch: -0.12 * (1 - f), neck: 0.2 * (1 - f), open: 0.45 * (1 - ramp(f, 0.2, 0.9)), comb: 0.6, shut: 1 - ramp(f, 0.4, 0.7), spread: 1.12 });
        break;
      case 'held':
      case 'struggle':
        pose.set({ roll: Math.sin(t * 13) * 0.3, side: Math.sin(t * 11) * 0.7, neck: Math.sin(t * 8) * 0.3, open: 0.3 + 0.3 * Math.sin(t * 17), comb: 1, tail: 0.4 });
        break;
      case 'dead':
        // Capsizes, like anything shaped like a boat.
        pose.set({ dead: 1, open: 0.34, neck: -0.12, head: -0.1, shut: 0.72, comb: 0, tail: 0, side: 0.2 });
        break;
    }
    pose.step(dt);
    const g = (k: Parameters<typeof pose.get>[0]) => pose.get(k);
    shake *= Math.exp(-dt * 8);
    const gone = g('dead');

    const steps: Gait = { ...(a === 'stalk' ? creep : speed > 2.6 ? run : walk), spread: g('spread') };
    legs.walk(s, steps, middle);
    const lie = legs.ground,
      planted = 1 - gone;
    // It sinks a little on the side whose feet are in the air.
    let lean = 0;
    for (const l of legs.legs) if (l.swinging) lean += Math.sign(l.spec.home.x) * 0.02;
    weight.to(lean, dt, 14, 0.7);
    const bob = speed > 0.15 ? Math.abs(Math.sin(stride)) * 0.022 * Math.min(1, speed / 3) : 0;
    const jitter = shake * Math.sin(s.time * 71);

    chest.move(0, g('y') * planted + lie.y * planted + bob + Math.sin(breath) * 0.007, g('z'));
    chest.turn((g('pitch') + lie.pitch) * planted, g('yaw') - turn.x * 0.05 + Math.sin(stride * 0.5) * 0.05 * Math.min(1, speed) + jitter * 0.3, g('roll') + lie.roll * planted - weight.x);
    if (gone > 0.001) {
      chest.move(0, mix(0, 0.12 - 0.34, ramp(gone, 0.2, 1)) + 0.16 * Math.sin(clamp(gone) * Math.PI), 0);
      chest.turn(0, 0, gone * 2.92);
    }
    chest.o.scale.set(1 + Math.sin(breath) * 0.012, 1 + Math.sin(breath) * 0.016, 1);

    gaze.step(body.node, p.set(0, 0.36, 0.3).multiplyScalar(body.scale), dead || asleep || caught ? null : s.look, dt, 1.15, 0.7, speed < 0.2 && a === 'idle' ? 0.55 : 0, a === 'lunge' ? 16 : 8);
    const yaw = (gaze.yaw.x + g('side') + turn.x * 0.07) * 0.5,
      nod = gaze.pitch.x * 0.5 - g('pitch') * 0.6 * planted;
    neck.turn(-g('neck') + nod + jitter, yaw, 0);
    head.turn(-g('head') + g('neck') * 0.45 + nod - jitter, yaw, g('twist') + Math.sin(stride * 0.5) * -0.03);
    head.move(0, 0, 0.05 * Math.max(0, -g('neck')) + 0.06 * g('reach'));

    const open = clamp(g('open'), 0, 1.2);
    for (const o of jaws) {
      o.jaw.o.quaternion.multiply(q.setFromAxisAngle(hinge, o.s * open * OPEN));
      // The teeth lie down when it shuts.
      o.teeth.o.scale.x = 0.42 + 1.15 * ramp(open, 0.02, 0.5);
      const lids = Math.max(blink.step(dt * 0.5, s.mood) * (dead ? 0 : 1), clamp(g('shut')));
      o.eye.o.scale.set(1, 1 - 0.88 * lids, 1 - 0.3 * lids);
    }
    tongue.turn(-0.08 + Math.sin(s.time * 7) * 0.05 * open, Math.sin(s.time * 5.3) * 0.07 * open, 0);
    tongue.o.scale.set(1, 1, 0.82 + 0.4 * clamp(open));
    comb.o.scale.set(1, mix(0.24, 1.12, g('comb')) + jitter, 1);
    comb.turn(mix(-0.12, 0.1, g('comb')), 0, 0);
    body.tell(g('tell'), dt);

    // Stern and tail: a wave down the spine, then the chain adds the lag.
    const wave = Math.min(1, speed / 2.5) * 0.16 + (a === 'windup' ? 0.22 : 0.05);
    for (const [i, b] of spine.entries()) {
      const w = Math.sin((a === 'windup' ? s.time * 7 : stride * 0.5 + s.time * 0.8) - i * 0.85) * wave * (i ? 1 : 0.35);
      const lift = i === 0 ? -lie.pitch * 0.4 * planted + g('pitch') * -0.7 * planted : g('tail') * (i < 3 ? 0.34 : 0.12);
      b.turn(lift, 0, w + g('curl') * (i ? 0.42 : 0.16));
    }
    legs.legs.forEach((l, i) => {
      const { home } = l.spec,
        front = i < 2 ? clamp(g('reach')) : 0,
        kick = Math.sin(s.time * 19 + i * 2.1);
      l.free = caught ? 0.9 : Math.max(front > 0.12 ? front * 0.9 : 0, gone > 0.03 ? clamp(gone * 1.6) : 0);
      l.local.set(home.x * 0.72, 0.3 + (i % 2) * 0.05, home.z + 0.34);
      if (caught) l.local.set(home.x * (0.9 + kick * 0.2), 0.12 + kick * 0.16, home.z);
      if (gone > 0.03) {
        // Curled over the keel, and one last count of the toes.
        const tw = Math.exp(-t * 1.6) * kick * 0.12;
        l.local.set(home.x * mix(0.8, 0.26, ramp(gone, 0.4, 1)), mix(0.1, 0.4 + (i % 3) * 0.05, gone) + tw, home.z * 0.8 - 0.05);
      }
    });
    // The hind legs hang from the stern, so the spine goes first.
    tail.floor!.at.copy(s.pos);
    tail.floor!.up.copy(up);
    chest.o.updateWorldMatrix(false, true);
    tail.step(dt, undefined, dead ? mix(1, 0.12, clamp(gone)) : 1);
    legs.place();
  };

  return {
    node: body.node,
    skin: body.skin,
    mouth: body.point('Mouth', 0, 0, 0, 'mouth'),
    eye: body.point('Head', 0, 6, 14, 'eye'),
    size: { radius: 0.42 * body.scale, height: 0.58 * body.scale, length: 2.4 * body.scale },
    update,
    flash: (v) => body.struck(v, 0.16),
    dispose: () => body.dispose(),
    world: (solids) => void (legs.solids = solids),
    feet: legs.legs.map((l) => l.spec.foot.o),
    get onStep() {
      return legs.onStep;
    },
    set onStep(f) {
      legs.onStep = f;
    },
  };
};
