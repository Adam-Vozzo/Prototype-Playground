import * as T from 'three';
import type { RigMaker, RigState } from '../../game/types';
import url from '../../models/Chorister.glb?url';
import { Blink, Body, clamp, Gaze, mix, Pose, ramp, Spring } from './kit';

/** The Chorister: a ball. It gets rounder until it has to sing, and then for a moment it is a different shape altogether. */
const chorister: RigMaker = async (seed, size) => {
  const body = await Body.make(url, seed, 0.45, size),
    { rand } = body;
  const j = (n: string) => body.joint(n);
  const torso = j('Body'),
    mouth = j('Mouth'),
    upper = j('Upper'),
    lower = j('Lower'),
    tail = j('Tail'),
    tuft = j('Tuft');
  const sides = [1, -1].map((s) => {
    const k = s > 0 ? 'L' : 'R';
    return { s, eye: j('Eye' + k), wing: j('Wing' + k), cuff: j('Cuff' + k), leg: j('Leg' + k), foot: j('Foot' + k) };
  });
  const pose = new Pose(
    {
      full: 0, // of breath
      open: 0,
      tall: 0, // stretched upwards (positive) or sat on
      lean: 0,
      yaw: 0,
      roll: 0,
      y: 0,
      out: 0, // wings: 0 at its sides, 1 straight out
      hush: 0, // both cuffs over the beak
      shut: 0,
      legs: 1, // 0 drawn up into the wool
      tail: 0,
    },
    { full: [9, 0.5], open: [30, 0.55], tall: [20, 0.42], lean: [14, 0.6], yaw: [16, 0.8], roll: [12, 0.6], y: [18, 0.6], out: [18, 0.7], hush: [14, 0.8], shut: [30, 1], legs: [18, 0.8], tail: [16, 0.4] },
  );
  const gaze = new Gaze(rand),
    blink = new Blink(rand),
    curl = new Spring(),
    bank = new Spring(),
    at = new T.Vector3(0, 0.16, 0.1),
    fwd = new T.Vector3(),
    was = new T.Vector3();
  let act = '',
    beat = rand() * 9,
    tick = rand() * 9,
    hop = 0;

  const update = (s: RigState) => {
    const dt = Math.min(s.dt, 1 / 20),
      { act: a, actPhase: f, actTime: t } = s,
      dead = s.dead || a === 'dead',
      speed = Math.hypot(s.vel.x, s.vel.z);
    tick += dt;
    if (a !== act) {
      if (a === 'sing') pose.kick('tall', 9);
      if (a === 'gulp') pose.kick('tall', -7);
      act = a;
    }
    body.rest(s.dt);
    pose.clear();
    let whirr = 0;
    switch (a) {
      case 'fly':
      case 'flee':
        whirr = 1;
        pose.set({ out: 1, legs: 0, lean: clamp(speed * 0.1, 0, 0.55), tail: 0.2 });
        break;
      case 'walk':
        break;
      case 'swell':
        // Round, rounder. Both eyes on the way out.
        pose.set({ full: mix(0.35, 1, ramp(f, 0, 0.9)) + 0.05 * Math.sin(tick * 34) * f, lean: -0.12 * f, out: 0.45 * f, legs: 1, tail: 0.5 * f });
        break;
      case 'sing':
        pose.set({ full: 0.2, open: 1 + 0.12 * Math.sin(tick * 46), tall: 1, lean: -0.42, out: 0.75 + 0.1 * Math.sin(tick * 31), shut: 1, tail: -0.7 });
        break;
      case 'choir':
        // With the others, from the book: no straining.
        pose.set({ full: 0.25 + 0.15 * Math.sin(t * 3), open: 0.65 + 0.2 * Math.sin(t * 6.1), tall: 0.35, lean: -0.24, roll: 0.13 * Math.sin(tick * 2.4), out: 0.3, shut: 0.85, tail: -0.3 });
        break;
      case 'gulp':
        // Swallowed it. Looks round to see who heard.
        pose.set({ full: 0.1 * (1 - f), hush: 1 - ramp(f, 0.72, 0.95), tall: -0.25, yaw: f < 0.3 ? 0 : 0.7 * Math.sin(f * 14), legs: 0.6 });
        break;
      case 'eat':
        pose.set({ lean: 0.75 * (0.5 + 0.5 * Math.sin(t * 13)), open: 0.35 * Math.max(0, Math.sin(t * 13 + 1)), tail: 0.9 });
        break;
      case 'sleep':
        pose.set({ full: 0.12 + 0.12 * Math.sin(tick * 1.6), tall: -0.3, legs: 0, shut: 1, lean: 0.22, y: -0.035 });
        break;
      case 'alert':
        pose.set({ tall: 0.55, legs: 1, tail: 0.8 });
        break;
      case 'held':
      case 'struggle':
        pose.set({ full: 0.75 + 0.06 * Math.sin(tick * 28), legs: 0.8, out: a === 'held' ? 0.35 : 1, tail: 0.6 });
        whirr = a === 'held' ? 0 : 0.7;
        break;
      case 'stagger':
        pose.set({ out: 0.8, roll: 0.4 * Math.sin(t * 9), shut: 0.5, open: 0.4 });
        break;
      case 'dead':
        break;
      default:
        // Never quite empty.
        pose.set({ full: 0.1 + 0.05 * Math.sin(tick * 2.2) });
    }
    if (!s.grounded && !whirr && a !== 'perch' && a !== 'sing' && a !== 'swell' && a !== 'gulp' && a !== 'choir' && a !== 'sleep' && !dead) {
      whirr = 1;
      pose.set({ out: 1, legs: 0 });
    }
    if (dead) pose.set({ roll: s.grounded ? 2.75 : 1.2, y: s.grounded ? -0.05 : 0, out: 0.5, shut: 1, full: 0, tall: -0.2, legs: 1, tail: 0 });
    pose.step(dt);
    const g = (k: Parameters<typeof pose.get>[0]) => pose.get(k);

    // Hops: it has knees but does not know about them.
    const hops = a === 'walk' && s.grounded ? clamp(speed / 0.8) : 0;
    hop += dt * 11;
    const up = hops * Math.abs(Math.sin(hop)),
      land = hops * Math.max(0, 0.5 - Math.abs(Math.sin(hop)));
    beat += dt * 44;
    const wing = Math.sin(beat) * whirr;
    fwd.set(0, 0, 1).applyQuaternion(body.node.quaternion);
    const spin = clamp((was.x * fwd.z - was.z * fwd.x) / Math.max(dt, 1e-3), -6, 6);
    was.copy(fwd);
    bank.to(whirr * clamp(spin * 0.12, -0.6, 0.6), dt, 8, 0.6);

    const full = Math.max(0, g('full')),
      tall = g('tall') - land,
      wide = 1 + 0.3 * full - 0.16 * tall,
      high = 1 + 0.26 * full + 0.24 * tall;
    gaze.step(body.node, at, dead || a === 'sleep' || a === 'sing' || a === 'eat' ? null : s.look, dt, 1.3, 0.6, 0.8);
    torso.move(0, g('y') + up * 0.06 + 0.115 * (high - 1) * 0.9 - (1 - g('legs')) * 0.035 + (whirr ? 0.012 * Math.sin(beat * 0.31) : 0));
    // No neck: the whole ball looks at you.
    torso.turn(g('lean') + gaze.pitch.x * 0.6, g('yaw') + gaze.yaw.x * 0.85, g('roll') + bank.x);
    torso.o.scale.set(wide, high, wide);
    const gape = clamp(g('open'), 0, 1.25);
    mouth.o.scale.setScalar(1 + 0.75 * gape);
    upper.turn(-0.5 * gape, 0, 0);
    lower.turn(0.85 * gape, 0, 0);
    tail.turn(0.7 * g('tail') + 0.1 * Math.sin(tick * 9) * full, 0, 0);
    tuft.turn(curl.to(-speed * 0.12 - s.vel.y * 0.05 - 0.4 * tall, dt, 16, 0.25), 0, 0.12 * Math.sin(tick * 1.7));
    const lids = Math.max(clamp(g('shut')), blink.step(dt, 0));
    for (const o of sides) {
      o.eye.o.scale.set(1 + 0.18 * full, Math.max(0.12, 1 + 0.35 * full - 1.1 * lids), 1);
      const { s: k } = o,
        out = g('out'),
        hush = clamp(g('hush'));
      // Over the top of the ruff, to get at the beak.
      o.wing.move(-k * 0.02 * hush, 0.055 * hush, 0.06 * hush);
      o.wing.turn(0, -k * 2.4 * hush, k * (mix(-1.42, 0.1, out) * (1 - hush) + 0.1 * hush + wing * 0.85));
      o.cuff.turn(0, 0, k * (mix(-0.45, 0.05, out) * (1 - hush) + Math.sin(beat - 0.8) * whirr * 0.5));
      const legs = clamp(g('legs')) * (1 - 0.8 * up);
      o.leg.move(0, 0.035 * (1 - legs));
      o.leg.turn(dead ? 0.3 * k * Math.sin(k) : -g('lean') * 0.8 + 0.9 * (1 - legs), 0, k * 0.22 * full);
      o.leg.o.scale.set(1, 0.35 + 0.65 * legs, 1);
      o.foot.turn(0.7 * (1 - legs), k * 0.25, 0);
    }
  };
  return {
    node: body.node,
    skin: body.skin,
    mouth: body.point('Grip', 0, 0, 0, 'mouth'),
    eye: body.point('Mouth', 0, 0, 3, 'eye'),
    size: { radius: 0.13 * body.scale, height: 0.28 * body.scale, length: 0.26 * body.scale },
    update,
    flash: (v) => body.struck(v, 0.35),
    dispose: () => body.dispose(),
  };
};
export default chorister;
