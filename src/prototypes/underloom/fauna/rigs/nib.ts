import * as T from 'three';
import type { RigMaker, RigState } from '../../game/types';
import url from '../../models/Nib.glb?url';
import { Blink, Body, Chain, clamp, Gaze, Legs, mix, Pose, pulse, ramp, reach, Spring, type Gait } from './kit';

const WADDLE: Gait = { stance: 0.13, duty: 0.6, lift: 0.035, swing: [0.09, 0.22] };
const BOUND: Gait = { stance: 0.15, duty: 0.2, lift: 0.13, swing: [0.12, 0.34], together: true };
const middle = new T.Vector3(0, 0.12, 0);
const tmp = new T.Vector3(),
  pole = new T.Vector3(),
  q = new T.Quaternion(),
  q0 = new T.Quaternion(),
  inv = new T.Matrix4();

/** The Nib: a thimble on two worried feet. Hides by sitting down inside its own hat. */
export const nib: RigMaker = async (seed) => {
  const body = await Body.make(url, seed, 0.6),
    { rand } = body;
  const j = (n: string) => body.joint(n);
  const torso = j('Body'),
    hat = j('Thimble'),
    tail = [j('Tail1'), j('Tail2')];
  const sides = [1, -1].map((s) => {
    const k = s > 0 ? 'L' : 'R';
    return {
      s,
      eye: j('Eye' + k),
      lid: j('Lid' + k),
      ear: [j(`Ear${k}1`), j(`Ear${k}2`)],
      arm: j('Arm' + k),
      fore: j('Fore' + k),
      hand: j('Hand' + k),
      toe: j('Toe' + k),
      foot: j('Foot' + k),
      flick: 0,
    };
  });
  // One in four has lost most of an ear.
  const torn = rand() < 0.25 ? (rand() < 0.5 ? 0 : 1) : -1;
  const legs = new Legs(
    body,
    sides.map(({ s, foot }, i) => {
      const k = s > 0 ? 'L' : 'R';
      return { hip: j('Thigh' + k), knee: j('Shin' + k), foot, flat: true, home: new T.Vector3(s * 0.056, 0, 0), pole: new T.Vector3(s * 0.25, 0.1, 1), group: i, sole: 0.02 };
    }),
    0.3,
  );
  const ears = sides.map((o) => new Chain(body, o.ear, 0.074, { stiff: 190, damp: 9, gravity: 9 }));
  const wisp = new Chain(body, tail, 0.05, { stiff: 160, damp: 7, gravity: 6 });
  const pose = new Pose(
    {
      y: 0,
      z: 0,
      lean: 0,
      roll: 0,
      yaw: 0,
      squash: 0,
      hat: 0,
      hatX: 0,
      shut: 0,
      wide: 0,
      // Left hand in centimetres from the middle of the body; the right mirrors it.
      hx: 1.4,
      hy: -5.6,
      hz: 10.4,
      wring: 1,
      flail: 0,
      ear: 0,
      free: 0,
      footY: 0.02,
      footZ: 0,
      held: 0,
      dead: 0,
      inside: 0,
    },
    { y: [16, 0.62], lean: [13, 0.7], roll: [13, 0.6], squash: [22, 0.5], hat: [20, 0.55], shut: [30, 1], wide: [24, 0.7], ear: [14, 0.5], hx: [18, 0.8], hy: [18, 0.8], hz: [18, 0.8], free: [26, 1], dead: [7, 0.75], held: [18, 1] },
  );
  const blink = new Blink(rand),
    gaze = new Gaze(rand),
    lag = new Spring(),
    bob = new Spring();
  let breath = rand() * 9,
    wasGrounded = true,
    act = '',
    chew = 0;

  const update = (s: RigState) => {
    const dt = Math.min(s.dt, 1 / 20);
    const speed = Math.hypot(s.vel.x, s.vel.z),
      t = s.actTime,
      a = s.act;
    const dead = s.dead || a === 'dead',
      loose = a === 'held' || a === 'struggle',
      hide = a === 'hide',
      asleep = a === 'sleep';
    const running = !dead && !loose && s.grounded && (speed > 1.5 || a === 'hop');
    const air = !s.grounded && !loose && !dead;
    if (a !== act) {
      if (a === 'alert' || a === 'call') pose.kick('y', 0.5);
      if (a === 'stagger') pose.kick('lean', -9);
      act = a;
    }
    if (s.grounded && !wasGrounded) {
      legs.plant();
      pose.kick('y', -clamp(-s.vel.y * 0.12, 0.25, 1));
      pose.kick('squash', 4);
    }
    wasGrounded = s.grounded;
    breath += dt * (asleep ? 1.5 : 3 + s.mood * 8 + speed * 1.2);

    body.rest(s.dt);
    pose.clear();
    const calm = !running && !air && !dead && !loose;
    // Tiny permanent tremble when frightened.
    const shiver = s.mood > 0.4 && !dead ? Math.sin(s.time * 61) * 0.0016 * s.mood : 0;
    if (speed < 0.1) pose.set({ yaw: 0 });
    if (speed > 0.1 && !running) pose.set({ lean: 0.1, hy: -6.2, ear: 0.1 });
    if (running) pose.set({ lean: 0.16, hx: 7.6, hy: 4.6, hz: 9.6, wring: 0, ear: 0.5, wide: 0.12, hat: -0.004 });
    if (air) {
      const up = clamp(s.vel.y / 4, -1, 1);
      pose.set({ free: 1, footY: mix(-0.005, -0.03, up * 0.5 + 0.5), footZ: up > 0 ? -0.05 : 0.045, lean: 0.18 * up, hx: 7.6, hy: 4.8, hz: 9.4, wring: 0, ear: 0.2 - up * 0.5, wide: 0.1 });
    }
    switch (a) {
      case 'alert':
        pose.set({ y: 0.022, lean: -0.1, ear: 0.75, wide: 0.16, wring: 0.25, hat: 0.012, hatX: -0.1, squash: -0.05 });
        break;
      case 'graze':
        chew += dt;
        // Down for a bite, up to chew it, watching.
        if (chew % 3.4 < 1.7) pose.set({ lean: 0.72, y: -0.042, z: 0.01, hx: 2.6, hy: -8.2, hz: 11.4, wring: 0.5, ear: -0.1, shut: 0.35 });
        else pose.set({ lean: 0.05, y: -0.012, hx: 1.2, hy: -3.8, hz: 11.2, wring: 1.5, squash: Math.sin(s.time * 17) * 0.05 });
        break;
      case 'eat':
        pose.set({ lean: 0.14, y: -0.05, hx: 1.3, hy: -3.6, hz: 11.2, wring: 1.6, squash: Math.sin(s.time * 19) * 0.06, shut: 0.42, ear: 0.1 + Math.sin(s.time * 19) * 0.05 });
        break;
      case 'carry':
        pose.set({ lean: -0.06, hx: 3.2, hy: -4, hz: 11.4, wring: 0 });
        break;
      case 'sleep':
        pose.set({ y: -0.068, lean: 0.2, roll: 0.1 + Math.sin(breath * 0.25) * 0.05, shut: 1, hat: -0.024, hatX: 0.16, ear: -0.35, hx: 2.4, hy: -6.4, wring: 0, squash: Math.sin(breath) * 0.045 });
        break;
      case 'hide': {
        // Every few seconds the rim lifts and it has a look. Then it thinks better of it.
        const peek = t > 2 ? pulse((t - 2) % 4.6, 0.6, 0.85, 1.7, 1.8) : 0;
        pose.set({ y: -0.092 + peek * 0.045, z: -0.012 + peek * 0.01, hat: -0.084 + peek * 0.038, hatX: 0.19 - peek * 0.46, free: 1, footY: 0.02, footZ: -0.03, inside: 1, hx: 2, hy: -4, hz: 8, wring: 0, ear: -0.4, shut: 1 - peek, wide: peek * 0.1 - 0.1 });
        break;
      }
      case 'stagger':
        pose.set({ lean: -0.5 * (1 - ramp(s.actPhase, 0.3, 1)), y: -0.02, shut: 1 - ramp(s.actPhase, 0.55, 0.8), hx: 9, hy: 2, hz: 9, wring: 0, flail: 0.6, ear: 0.6, hat: 0.012 });
        break;
      case 'flee':
        pose.set({ wide: 0.18 });
        break;
      case 'call': {
        const cry = Math.max(0, Math.sin(t * 13)) * (t % 1.5 < 0.95 ? 1 : 0);
        pose.set({ y: 0.026, lean: -0.24, squash: -0.09 * cry, shut: 0.6 * cry, ear: 0.7, hat: 0.008 + 0.014 * cry, hx: 6.4, hy: -1.5, hz: 10.8, wring: 0 });
        break;
      }
      case 'held':
        pose.set({ held: 1, free: 1, footY: -0.045, footZ: 0.012, lean: 0.1, ear: -0.25, wide: 0.16, hx: 2.2, hy: -5, hz: 10, wring: 0.4 });
        break;
      case 'struggle':
        pose.set({ held: 1, free: 1, footY: -0.03, footZ: 0.01, flail: 1, wide: 0.2, shut: Math.sin(t * 7) > 0.3 ? 0.9 : 0, hx: 8, hy: 0, hz: 9, wring: 0, ear: 0.3, roll: Math.sin(t * 15) * 0.22, lean: Math.sin(t * 11) * 0.25, hat: 0.01 });
        break;
      case 'dead':
        pose.set({ dead: 1, free: 1, shut: 1, wring: 0, hx: 11, hy: 0, hz: 3, ear: -0.4 });
        break;
    }
    pose.step(dt);
    const g = (k: Parameters<typeof pose.get>[0]) => pose.get(k);
    const gone = g('dead'),
      held = g('held');

    // Held by the scruff: the middle of the animal goes where its feet would have been.
    body.root.position.y = -0.17 * held * body.scale;
    legs.walk(s, running ? BOUND : WADDLE, middle);
    const flight = legs.aloft();
    const hopping = running && flight >= 0;
    const arc = hopping ? 4 * flight * (1 - flight) : 0;
    const rise = bob.to(running ? arc * (0.07 + speed * 0.012) - (hopping ? 0 : 0.03) : 0, dt, 34, 0.8);
    // Waddle: over the foot that is down.
    const [lf, rf] = legs.legs;
    const sway = !running && speed > 0.08 ? ((lf.swinging ? -1 : 0) + (rf.swinging ? 1 : 0)) * 0.13 : 0;

    gaze.step(body.node, tmp.set(0, 0.16, 0), dead || asleep || hide || loose ? null : s.look, dt, 0.85, 0.5, calm && !asleep && !hide ? 0.8 : 0);
    const breathe = Math.sin(breath) * (asleep ? 0.004 : 0.002);
    const y = g('y') + rise + breathe + shiver + (gone < 0.01 ? legs.ground.y * (1 - g('free')) : 0);
    torso.move(shiver * 2 + sway * 0.05, y, g('z'));
    torso.turn(0, g('yaw') + gaze.yaw.x * (1 - gone), 0);
    torso.turn(g('lean') + gaze.pitch.x * 0.7 + legs.ground.pitch * 0.4 + (hopping ? mix(-0.2, 0.24, flight) : 0), 0, g('roll') + bobRoll(sway, dt));
    if (gone > 0.001) {
      // Over on its back, slowly at first.
      torso.move(0, (0.095 - 0.14) * gone, -0.03 * gone);
      torso.turn(-1.75 * gone, 0, 0.16 * gone);
    }
    const sq = g('squash') + (hopping ? -0.1 * Math.sin(flight * Math.PI) : 0) - clamp(rise * -1.2, 0, 0.1);
    const small = 1 - 0.2 * g('inside');
    torso.o.scale.set((1 + sq * 0.6) * small, (1 - sq) * small, (1 + sq * 0.6) * small);

    // The thimble isn't attached to anything. It arrives late.
    const loft = Math.max(0, lag.to(y, dt, 24, 0.3) - y) * 0.9;
    hat.o.scale.set(1 / torso.o.scale.x, 1 / torso.o.scale.y, 1 / torso.o.scale.z);
    hat.move(0, g('hat') + Math.min(loft, 0.03), 0).turn(g('hatX') - loft * 3, 0, -sway * 0.5);
    if (gone > 0.02) {
      // …and rolls off when there is no one to wear it.
      torso.o.updateMatrix();
      const off = ramp(gone, 0.25, 1);
      tmp.set(0.2, 0.116 + 0.1 * Math.sin(off * Math.PI), -0.13).applyMatrix4(inv.copy(torso.o.matrix).invert());
      hat.o.position.lerp(tmp, off);
      q.setFromEuler(new T.Euler(1.72, 0, -0.9 + off * 1.6, 'YXZ'));
      hat.o.quaternion.slerp(q0.copy(torso.o.quaternion).invert().multiply(q), off);
    }

    const shut = Math.max(blink.step(dt, s.mood) * (hide || dead ? 0 : 1), clamp(g('shut')));
    const wide = 1 + g('wide');
    for (const [i, o] of sides.entries()) {
      o.eye.o.scale.set(wide * (1 + shut * 0.08), Math.max(0.09, wide * (1 - shut * 0.93)), 1 - shut * 0.35);
      o.eye.move(0, -shut * 0.008, 0);
      o.lid.move(0, g('wide') * 0.03 - shut * 0.017, 0).turn(0.1 + shut * 0.3, 0, 0);
      o.lid.o.scale.setScalar(1 - 0.3 * g('inside'));
      // Ears lift from the root. Now and then one flicks for no reason.
      if (rand() < dt * 0.22) o.flick = 1;
      o.flick *= Math.exp(-dt * 9);
      const e = g('ear') + o.flick * 0.7 * Math.sin(o.flick * 14);
      o.ear[0].swing(-0.25 * Math.max(0, e), 0, o.s * e * 1.15);
      o.ear[1].turn(0, 0, o.s * e * 0.35);
      if (torn === i) o.ear[1].o.scale.set(0.8, 0.28, 1);
      if (g('inside') > 0.01) o.ear[0].o.scale.setScalar(1 - 0.45 * g('inside'));

      const leg = legs.legs[i];
      leg.free = clamp(g('free'));
      const kick = g('flail') * Math.sin(s.time * 21 + i * Math.PI);
      leg.local.set(o.s * 0.05, g('footY') + kick * 0.03, g('footZ') + kick * 0.05);
      if (gone > 0.001) leg.local.lerp(tmp.set(o.s * 0.062, 0.16 - i * 0.05, 0.1 - i * 0.02), gone);
      o.toe.turn(leg.swinging ? 0.5 * Math.sin(leg.u * Math.PI) : -0.05, 0, 0);
    }
    legs.place();

    // Hands go to a place; the arms work out how.
    for (const [i, o] of sides.entries()) {
      const w = g('wring') * 0.8,
        f = g('flail'),
        r = s.time * (5 + s.mood * 6) + i * Math.PI;
      tmp.set(
        o.s * (g('hx') + Math.sin(r) * 0.35 * w + f * Math.sin(s.time * 17 + i * 2) * 3),
        g('hy') + Math.cos(r) * 0.9 * w + f * Math.sin(s.time * 23 + i * 4) * 4,
        g('hz') + Math.cos(r * 0.5) * 0.3 * w,
      );
      torso.o.localToWorld(tmp.multiplyScalar(0.01));
      pole.set(o.s, -0.5, -0.2).transformDirection(torso.o.matrixWorld);
      reach(o.arm.o, o.fore.o, 0.044 * body.scale, 0.044 * body.scale, tmp, pole);
    }
    torso.o.updateWorldMatrix(false, true);
    ears.forEach((c) => c.step(dt));
    wisp.step(dt);
  };
  const rolling = new Spring();
  const bobRoll = (target: number, dt: number) => rolling.to(target, dt, 15, 0.7);

  return {
    node: body.node,
    skin: body.skin,
    mouth: body.point('Mouth', 0, 0, 0, 'mouth'),
    eye: body.point('Look', 0, 0, 0, 'eye'),
    size: { radius: 0.13 * body.scale, height: 0.35 * body.scale, length: 0.26 * body.scale },
    update,
    flash: (v) => body.struck(v, 0.24),
    dispose: () => body.dispose(),
    world: (solids) => void (legs.solids = solids),
    feet: sides.map(({ s }) => body.point('Foot' + (s > 0 ? 'L' : 'R'), 0, -2, 0)),
    get onStep() {
      return legs.onStep;
    },
    set onStep(f) {
      legs.onStep = f;
    },
  };
};
