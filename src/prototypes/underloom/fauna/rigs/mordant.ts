import * as T from 'three';
import type { Rig, RigMaker, RigState } from '../../game/types';
import url from '../../models/Mordant.glb?url';
import { Blink, Body, clamp, Gaze, Legs, mix, Pose, pulse, ramp, Spring, type Gait } from './kit';
import { Spine } from './spine';

const SIZE = 1.2;
const amble: Gait = { stance: 0.2, duty: 0.66, lift: 0.045, swing: [0.12, 0.5], spread: 1 };
const trot: Gait = { stance: 0.3, duty: 0.52, lift: 0.06, swing: [0.07, 0.24], spread: 1.05 };
const middle = new T.Vector3(0, 0.12, -0.04);
/** Heights of the back's joints over the ground, metres of the model. */
const LIE = [0.11, 0.105, 0.085, 0.066, 0.052, 0.044, 0.036];

export interface MordantRig extends Rig {
  /** What it was last in. White is wool as it comes. */
  dye: T.Color;
  /** 0 the skein lies flat .. 1 it stands. */
  pride: number;
}
const a = new T.Vector3(),
  b = new T.Vector3(),
  q = new T.Quaternion();

/** The Mordant: a newt with a skein along its back, a dye bag under its chin, and one expression. */
const make: RigMaker = async (seed) => {
  const body = await Body.make(url, seed, 1.7, SIZE),
    { rand, node } = body;
  const j = (n: string) => body.joint(n);
  const chest = j('Chest'),
    neck = j('Neck'),
    head = j('Head'),
    jaw = j('Jaw'),
    sac = j('Sac'),
    hank = j('Hank'),
    tag = j('Tag'),
    lids = [j('LidL'), j('LidR')],
    eyes = [j('EyeL'), j('EyeR')],
    crest = [0, 1, 2, 3, 4, 5].map((i) => j(`Crest${i}`)),
    back = new Spine(
      ['Loin', 'Tail0', 'Tail1', 'Tail2', 'Tail3', 'Tail4'].map(j),
      0.11,
      body.scale,
      0.55,
    );
  const legs = new Legs(
    body,
    (
      [
        ['FL', 0.17, 0.09, 0],
        ['FR', -0.17, 0.09, 1],
        ['HL', 0.16, -0.16, 1],
        ['HR', -0.16, -0.16, 0],
      ] as const
    ).map(([k, x, z, group]) => ({
      hip: j('Femur' + k),
      knee: j('Tibia' + k),
      foot: j('Tip' + k),
      flat: true,
      home: new T.Vector3(x, 0, z),
      pole: new T.Vector3(Math.sign(x) * 0.5, 1, z < 0 ? -0.3 : 0.1),
      group,
      sole: 0.016,
    })),
    0.3 * SIZE,
  );
  // The dyed parts have a colour of their own, over whatever tint the individual came with.
  const colour = new T.Color(0.96, 0.92, 0.84);
  body.root.traverse((o) => {
    const mat = o instanceof T.Mesh ? (o.material as T.ShaderMaterial) : null;
    if (mat?.name === 'dye') mat.uniforms.uTint = { value: colour };
  });
  const pose = new Pose(
    {
      y: 0,
      z: 0,
      pitch: 0, // nose up is positive throughout
      roll: 0,
      neck: 0,
      head: 0,
      side: 0,
      jaw: 0,
      sac: 0, // 0 slack .. 1 as full as it goes
      crest: 0.6,
      lid: 0.36, // how far down the lids hang: always a little
      wave: 0,
      tail: 0, // tip up
      curl: 0,
      paws: 0, // hands over the eyes
      swim: 0,
      dead: 0,
      tell: 0,
      buzz: 0,
    },
    {
      y: [13, 0.7],
      z: [15, 0.7],
      pitch: [14, 0.65],
      roll: [9, 0.6],
      neck: [14, 0.7],
      head: [16, 0.6],
      side: [9, 0.8],
      jaw: [28, 0.5],
      sac: [15, 0.45],
      crest: [15, 0.4],
      lid: [20, 1],
      tail: [8, 0.6],
      curl: [4, 1],
      paws: [9, 0.8],
      swim: [7, 1],
      dead: [5.5, 0.65],
    },
  );
  const blink = new Blink(rand),
    gaze = new Gaze(rand),
    from = new T.Vector3(0, 0.16, 0.24),
    mouth = body.point('Head', 0, -1.5, 19, 'mouth'),
    eye = body.point('Head', 0, 6, 8, 'eye'),
    limp = new Spring();
  let stride = rand() * 6,
    breath = rand() * 9,
    act = '',
    flip = rand() < 0.5 ? 1 : -1;

  const rig: MordantRig = {
    node,
    skin: body.skin,
    mouth,
    eye,
    dye: new T.Color(0.96, 0.92, 0.84),
    pride: 0.6,
    size: { radius: 0.26 * SIZE, height: 0.24 * SIZE, length: 1.1 * SIZE },
    feet: legs.legs.map((l) => l.spec.foot.o),
    flash: (v) => body.struck(v, 0.25),
    world: (s) => void (legs.solids = s),
    dispose: () => body.dispose(),
    update,
  };
  legs.onStep = (i, at, force) => rig.onStep?.(i, at, force);

  function update(s: RigState) {
    const dt = Math.min(s.dt, 1 / 20),
      t = s.actTime,
      f = s.actPhase,
      speed = s.vel.length(),
      dead = s.dead || s.act === 'dead',
      wet = s.act === 'swim' || s.act === 'dip';
    if (s.act !== act) {
      if (s.act === 'stagger') (pose.kick('roll', 6 * flip), pose.kick('sac', 9), pose.kick('jaw', 9), (flip = -flip));
      if (s.act === 'spit') (pose.kick('head', -9), pose.kick('sac', -8));
      act = s.act;
    }
    const asleep = s.act === 'sleep';
    breath += dt * (asleep ? 1.3 : 2.6 + 3 * s.mood);
    stride += dt * (2 + speed * 7.5);
    pose.clear();
    const swell = 0.12 + 0.1 * Math.sin(breath); // the bag breathes for it
    pose.set({ sac: swell, crest: rig.pride, lid: mix(0.36, 0.05, s.mood) + (1 - rig.pride) * 0.15, wave: ramp(speed, 0.1, 1.5) * 0.9 });
    if (speed > 0.1 && !wet) pose.set({ head: 0.06, tail: 0.1, y: 0.004 * Math.sin(stride * 2) });
    switch (s.act) {
      case 'graze':
      case 'eat':
        pose.set({ pitch: -0.16, neck: -0.3, head: -0.1 + 0.12 * Math.sin(t * 7), jaw: 0.2 + 0.2 * Math.sin(t * 7), sac: 0.3 + 0.1 * Math.sin(t * 3.5), lid: 0.55, tail: 0.3 });
        break;
      case 'alert':
        pose.set({ pitch: 0.22, y: 0.02, neck: 0.1, head: -0.05, lid: 0, sac: 0.35 + 0.08 * Math.sin(t * 9), crest: Math.max(0.8 * rig.pride, 0.3) });
        break;
      case 'windup': {
        // The bag: from a purse to a football, over its own hands, and lit.
        const up = ramp(f, 0, 0.75);
        pose.set({ pitch: 0.42 * up, y: 0.05 * up, z: -0.04 * up, neck: 0.18 * up, head: 0.12 * up, sac: up * 1.15 + 0.06 * Math.sin(t * 38) * ramp(f, 0.6, 1), crest: 1.1, lid: 0.62, tell: ramp(f, 0.15, 0.45), tail: 0.5 });
        break;
      }
      case 'spit':
        pose.set({ pitch: -0.12, z: 0.07 * (1 - f), neck: 0.05, head: 0.16, jaw: 0.95 * (1 - ramp(f, 0.6, 1)), sac: mix(0.85, 0, ramp(f, 0, 0.7)), crest: 1, lid: 0.8, tell: 1 - ramp(f, 0.3, 0.6) });
        break;
      case 'shock':
        // Every loop on its back standing out straight.
        pose.set({ y: 0.05, pitch: 0.1, crest: 1.25, sac: 0.2, jaw: 0.3, lid: -0.2, buzz: 1 - f, tail: 0.8, tell: 1 - ramp(f, 0.3, 0.7) });
        break;
      case 'slick':
        pose.set({ y: -0.035, pitch: -0.05, sac: 0.5 - 0.5 * f, wave: 1.6, crest: 0.8, lid: 0.7, tail: 0.6 * Math.sin(t * 12), tell: 1 - ramp(f, 0.4, 0.8), roll: 0.2 * Math.sin(t * 12) });
        break;
      case 'recover':
        pose.set({ pitch: -0.08, neck: -0.2, head: -0.12, jaw: 0.25 + 0.1 * Math.sin(t * 10), sac: 0.02, lid: 0.5 });
        break;
      case 'shame': {
        // Everybody can see what colour it really is.
        const hide = pulse(t % 5, 0.3, 0.8, 2.6, 3.4);
        pose.set({ y: -0.02, pitch: -0.1 + 0.22 * hide, neck: -0.25, head: -0.3, side: 0.35 * Math.sin(t * 0.8), paws: hide, lid: 0.75, sac: 0.03, crest: 0, tail: -0.1, curl: 0.35 });
        break;
      }
      case 'dip':
        pose.set({ swim: 0.6, pitch: 0.2, head: -0.2, lid: 0.7, sac: 0.5 + 0.12 * Math.sin(t * 1.6), wave: 0.25, crest: 0.9 });
        break;
      case 'swim':
        pose.set({ swim: ramp(speed, 0.2, 1), wave: 1.2, crest: 0.5, head: 0.08, tail: 0 });
        break;
      case 'flee':
        pose.set({ head: 0.12, lid: 0, crest: 0.25, sac: 0.05, wave: 1.3 });
        break;
      case 'sleep':
        pose.set({ y: -0.045, pitch: 0, neck: -0.12, head: -0.1, side: 0.5, lid: 1, curl: 1, crest: 0.3 * rig.pride, sac: 0.2 + 0.16 * Math.sin(breath) });
        break;
      case 'struggle':
      case 'held':
        pose.set({ pitch: 0.2 * Math.sin(t * 19), side: 0.8 * Math.sin(t * 15), lid: 0, jaw: 0.5, wave: 1.4, crest: 0.9, sac: 0.5, swim: 0.7 });
        break;
      case 'stagger':
        pose.set({ y: -0.02, roll: 0.2 * Math.sin(t * 9) * (1 - f), head: 0.3 * Math.sin(t * 7) * (1 - f), jaw: 0.4 * (1 - f), sac: 0.5 * (1 - f) * (1 + 0.3 * Math.sin(t * 14)), lid: 0.5, crest: 0.4 });
        break;
    }
    if (dead) pose.set({ dead: 1, y: -0.01, jaw: 0.5, lid: 0.5, sac: 0.7, crest: 0.1, wave: 0, pitch: 0, tell: 0, buzz: 0, paws: 0, curl: 0.2 });
    pose.step(dt);
    const g = (k: Parameters<typeof pose.get>[0]) => pose.get(k),
      over = g('dead') * 2.9 * flip,
      swim = clamp(g('swim')),
      paws = clamp(g('paws')),
      buzz = g('buzz') * 0.09 * Math.sin(s.time * 71);

    /* ---------- body ---------- */

    body.rest(s.dt);
    legs.walk(s, speed > 1.7 ? trot : amble, middle);
    const lie = legs.ground,
      sway = Math.sin(stride) * g('wave');
    chest.move(0, g('y') + lie.y * (1 - swim) + 0.003 * Math.sin(breath) - 0.05 * Math.abs(Math.sin(over * 0.55)) * 0 + 0.02 * Math.abs(over) * 0.3, g('z'));
    chest.turn(-g('pitch') + lie.pitch * (1 - swim), -0.16 * sway, g('roll') + lie.roll * (1 - swim) + over);
    gaze.step(node, from, dead || asleep ? null : s.look, dt, 0.9, 0.5, s.act === 'idle' || s.act === 'graze' ? 0.7 : 0);
    neck.turn(-g('neck') + gaze.pitch.x * 0.4, 0.2 * sway + (g('side') + gaze.yaw.x) * 0.5, 0);
    head.turn(-g('head') + gaze.pitch.x * 0.6, 0.12 * sway + (g('side') + gaze.yaw.x) * 0.5, g('side') * 0.15 + buzz);
    jaw.turn(Math.max(0, g('jaw')) * 0.75);
    const full = Math.max(-0.1, g('sac'));
    sac.o.scale.set(0.82 + full * 0.85, 0.75 + full * 1.55, 0.86 + full * 0.62);
    sac.turn(0.12 * Math.sin(breath * 0.7) * full, 0, 0.1 * Math.sin(stride) * full);
    const shut = clamp(Math.max(g('lid'), blink.step(dt, s.mood) * (dead ? 0 : 1), 0), -0.2, 1);
    lids.forEach((l, i) => l.turn(-0.62 + 1.75 * shut, 0, (i ? -1 : 1) * 0.16 * (1 - shut)));
    eyes.forEach((e) => e.turn(gaze.pitch.x * 0.3, gaze.yaw.x * 0.3, 0));

    body.root.updateWorldMatrix(true, false);
    chest.o.updateWorldMatrix(false, false);
    node.getWorldQuaternion(q);
    const up = b.set(0, 1, 0).applyQuaternion(q);
    // Aft of the shoulders the back goes where the shoulders have been.
    a.set(0, 0, -1).applyQuaternion(chest.o.getWorldQuaternion(q));
    const base = node.position,
      low = body.scale,
      stiff = s.grounded || wet ? 0.05 : 0.2;
    back.step(a, stiff, (p, i) => {
      if (swim > 0.5 && !dead) return;
      const h = LIE[i] * low + g('y') * low * (1 - i / 6) + (i > 3 ? g('tail') * 0.05 * (i - 3) * low : 0),
        d = (p.x - base.x) * up.x + (p.y - base.y) * up.y + (p.z - base.z) * up.z;
      p.addScaledVector(up, (h - d) * (1 - Math.exp(-dt * 18)));
    });
    const curl = g('curl') * 0.05 * flip;
    back.lay(
      up,
      (i) => [(Math.sin(stride - i * 0.95) * g('wave') * 0.026 * (0.4 + i * 0.42) + curl * i * i * 0.45) * low, buzz * 0.3 * i * low],
      (i) => over * (1 - 0.06 * i) + g('roll') * 0.5,
    );

    /* ---------- skein, hands, colour ---------- */

    const stand = g('crest'),
      flop = (1 - clamp(stand)) * 1.25 * flip;
    limp.to(sway * 0.12 + g('roll') * 0.4, dt, 9, 0.4);
    crest.forEach((c, i) => {
      c.turn(0.05 * Math.sin(s.time * 1.9 - i) + buzz * 1.4, 0, flop + limp.x + 0.07 * Math.sin(s.time * 2.3 - i * 0.8) + buzz);
      c.o.scale.y = 0.72 + 0.34 * Math.max(0, stand);
    });
    hank.turn(0, 0, -flop * 0.8 + 0.16 * Math.sin(s.time * 2 + 1) - limp.x * 2);
    tag.turn(0.3 * Math.sin(stride * 1.3), 0, 0.2 * Math.sin(stride * 0.9 + 1));
    legs.legs.forEach((l, i) => {
      const front = i < 2,
        side = i % 2 ? -1 : 1;
      if (dead) {
        l.free = clamp(g('dead'));
        l.local.set(side * 0.15, 0.26 + 0.02 * i, front ? 0.12 : -0.16);
      } else if (paws > 0.02 && front) {
        l.free = paws;
        l.local.set(side * 0.055, 0.17, 0.28);
      } else {
        // Folded back along the sides, kicking a little.
        l.free = swim > 0.02 ? swim : s.grounded ? 0 : 0.6;
        l.local.set(side * 0.13, 0.06 + 0.015 * Math.sin(stride + i), (front ? -0.02 : -0.3) - 0.03 * Math.sin(stride * 0.5 + i * 2));
      }
    });
    legs.place();
    colour.lerp(rig.dye, 1 - Math.exp(-dt * 5));
    body.tell(clamp(g('tell')), s.dt);
  }
  return rig;
};
export default make;
