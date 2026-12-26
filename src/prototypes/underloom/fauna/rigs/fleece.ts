import * as T from 'three';
import type { RigMaker, RigState, V3 } from '../../game/types';
import url from '../../models/Fleece.glb?url';
import { Blink, Body, Chain, clamp, Gaze, Legs, mix, Pose, pulse, ramp, Spring, type Gait } from './kit';

const amble: Gait = { stance: 0.72, duty: 0.66, lift: 0.24, swing: [0.24, 0.5] };
const hurry: Gait = { stance: 1.05, duty: 0.5, lift: 0.34, swing: [0.16, 0.3] };
const bounce: Gait = { stance: 1.2, duty: 0.42, lift: 0.5, swing: [0.16, 0.3], together: true };
const middle = new T.Vector3(0, 0.95, 0);
const SIDES = 8;
/** How far the hill comes down to be a drift, metres. */
const SETTLE = 0.58;
const p = new T.Vector3(),
  back = new T.Quaternion();

/** The Fleece: a hill of wool on four felt boots. The hill arrives everywhere a moment after the boots do. */
const fleece: RigMaker = async (seed, size = 1) => {
  // Under two thirds grown it is a calf: more head, more hurry.
  const young = size < 0.66,
    body = await Body.make(url, seed, 5, size),
    { rand } = body;
  body.skin.uniforms.uRim.value = 0.22;
  const j = (n: string) => body.joint(n);
  const hull = j('Body'),
    crown = j('Crown'),
    brow = j('Brow'),
    lick = j('Lick'),
    darn = j('Darn'),
    card = j('Card'),
    neck = [j('Neck1'), j('Neck2')],
    head = j('Head'),
    faces = [1, -1].map((s) => {
      const k = s > 0 ? 'L' : 'R';
      return { s, eye: j('Eye' + k), lid: j('Lid' + k), ear: j('Ear' + k + '1'), flick: new Spring(), chain: new Chain(body, [j('Ear' + k + '1'), j('Ear' + k + '2')], 0.31, { stiff: [150, 60], damp: 4, gravity: 5 }) };
    });
  // Eight panels of skirt. Each knows how far down it hangs, so that it can lie on the ground instead of in it.
  const skirts = Array.from({ length: SIDES }, (_, k) => {
    const a = (k / SIDES) * Math.PI * 2,
      f = 0.5 + 0.5 * Math.cos(a);
    return { joint: j('Skirt' + k), sin: Math.sin(a), cos: Math.cos(a), drop: 1.38 - mix(0.36, 0.66, f), flare: new Spring(), lift: 0 };
  });
  const legs = new Legs(
    body,
    (
      [
        ['HL', 0.8, -1.2, 0],
        ['FR', -0.8, 0.88, 0],
        ['HR', -0.8, -1.2, 1],
        ['FL', 0.8, 0.88, 1],
      ] as const
    ).map(([k, x, z, group]) => ({
      hip: j('Thigh' + k),
      knee: j('Shin' + k),
      foot: j('Foot' + k),
      flat: true,
      home: new T.Vector3(x, 0, z),
      pole: new T.Vector3(Math.sign(x) * 0.25, 0, -Math.sign(z)),
      group,
      sole: 0.13,
    })),
    0.9,
  );
  // What other people have left on it. Calves have had no time to be mended.
  const darned = !young && rand() < 0.4,
    carded = !young && rand() < 0.3,
    lefty = rand() < 0.5 ? 0.02 : -0.02;
  const saddle = body.point('Body', 0, 0, 0, 'back');

  const pose = new Pose(
    {
      y: 0,
      z: 0,
      pitch: 0,
      roll: 0,
      puff: 0, // the whole coat stood on end
      flare: 0, // skirts out
      brow: 0.15, // up is positive
      out: 0.85, // how much of its face it is prepared to show
      bow: 0.06, // neck: down is positive
      reach: 0, // neck stretched, metres
      nod: 0.12,
      ears: 0, // back is negative
      shut: 0.2,
      chew: 0,
      dead: 0,
    },
    {
      y: [3.4, 0.62],
      z: [6, 0.8],
      pitch: [4.5, 0.7],
      roll: [4, 0.5],
      puff: [7, 0.4],
      flare: [4, 0.6],
      brow: [5, 0.6],
      out: [3.2, 0.9],
      bow: [3.6, 0.85],
      reach: [3, 0.9],
      nod: [5, 0.8],
      ears: [7, 0.5],
      shut: [5, 1],
      dead: [2.2, 0.7],
    },
  );
  const gaze = new Gaze(rand),
    blink = new Blink(rand);
  // The wool is a jelly: it lags sideways, ahead and up, each on its own soft spring.
  const lag = { x: new Spring(), y: new Spring(), z: new Spring() },
    rock = new Spring(),
    was = new T.Vector3();
  let breath = rand() * 9,
    act = '',
    fresh = true,
    outer: ((foot: number, at: V3, force: number) => void) | null = null;
  const lively = young ? 1.7 : 1;

  legs.onStep = (foot, at, force) => {
    lag.y.v -= (0.32 + force * 0.4) * (young ? 0.6 : 1);
    // The panel over the foot swings out as the leg takes the weight.
    const { x, z } = legs.legs[foot].spec.home;
    for (const s of skirts) s.flare.v += Math.max(0, s.sin * Math.sign(x) + s.cos * Math.sign(z)) * 0.5;
    outer?.(foot, at, force);
  };

  const update = (s: RigState) => {
    const dt = Math.min(s.dt, 1 / 20),
      a = s.act,
      f = s.actPhase,
      t = s.actTime;
    const speed = s.vel.length() / body.scale,
      dead = s.dead || a === 'dead',
      asleep = a === 'sleep',
      down = asleep || a === 'settle' || a === 'brace';
    if (a !== act) {
      if (a === 'stagger') pose.kick('roll', rand() < 0.5 ? 1.4 : -1.4);
      if (a === 'attack') pose.kick('pitch', 1.6);
      act = a;
    }
    breath += dt * (asleep ? 0.75 : 1.3 + speed * 0.5) * (young ? 1.8 : 1);
    body.rest(s.dt);
    pose.clear();
    let shiver = 0;
    if (speed > 0.15) pose.set({ out: 1, bow: 0.02, nod: 0.05, brow: 0.3, shut: 0.12, pitch: 0.02 });
    switch (a) {
      case 'alert':
        pose.set({ out: 1, bow: -0.3, nod: 0.12, brow: 1, ears: 0.8, shut: 0, y: 0.05 });
        break;
      case 'graze':
      case 'eat': {
        // Nose along the ground, lift, chew, look at nothing.
        const u = (t * (young ? 0.34 : 0.2)) % 1,
          up = pulse(u, 0.62, 0.72, 0.9, 1);
        pose.set({
          out: 1,
          y: -0.34 * (1 - up),
          pitch: 0.17 * (1 - up),
          reach: 0.3,
          bow: mix(0.78 + 0.04 * Math.sin(t * 2.1), 0.05, up),
          nod: mix(0.2 + 0.06 * Math.sin(t * 5.2), 0.1, up),
          brow: 0.35,
          ears: -0.2 + up * 0.4,
          shut: mix(0.55, 0.3, up),
          chew: 1,
        });
        break;
      }
      case 'nuzzle':
        // Down to where people keep their faces.
        pose.set({ out: 1, y: -0.12, bow: 0.2 + 0.05 * Math.sin(t * 1.7), nod: 0.14, brow: 0.9, ears: 0.5, shut: 0.35 + 0.3 * pulse(t % 5, 1.5, 2.2, 3.4, 4) });
        break;
      case 'comb':
        // Combed: it leans on you and forgets the rest of the day.
        pose.set({ y: -0.1, roll: 0.05 * Math.sin(t * 1.9), bow: -0.12, nod: -0.16, brow: 0.6, ears: -0.35, shut: 0.96, puff: 0.03 * Math.sin(t * 3.8) });
        break;
      case 'sleep':
        pose.set({ y: -SETTLE, flare: 0.24, out: 0.02, bow: 0.16, nod: 0.3, brow: -1.1, ears: -0.6, shut: 1 });
        break;
      case 'settle':
        pose.set({ y: -SETTLE, flare: 0.2, out: 0.5, bow: 0.12, nod: 0.16, brow: -0.1, ears: -0.2, shut: 0.5 });
        break;
      case 'brace':
        // In the ring: down on its elbows, coat spread, hood up, and its face out over whoever is in front. It looks from one to the next.
        pose.set({ y: -SETTLE + 0.06, flare: 0.36, puff: 0.07, pitch: 0.05, out: 1, reach: 0.34, bow: 0.02, nod: 0.3, brow: 1.7, ears: -0.25, shut: 0.16 + 0.7 * pulse((t + 3) % 9, 5.4, 6.2, 7.6, 8.6) });
        break;
      case 'shake':
        shiver = (1 - f) * ramp(f, 0, 0.12);
        pose.set({ out: 0.8, y: 0.04, flare: 0.2, ears: 0.2, shut: 0.9, brow: 0.2 });
        break;
      case 'call':
        pose.set({ out: 1, bow: -0.5, nod: -0.22 - 0.05 * Math.sin(t * 22), brow: 1, ears: -0.4, shut: 0.7, puff: 0.04, chew: 0.5 });
        break;
      case 'windup': {
        // Rears up, coat on end, face put away: twice the hill it was, and no way round it.
        const k = ramp(f, 0, 0.55);
        pose.set({ y: 0.14 * k, z: -0.42 * k, pitch: -0.2 * k, puff: 0.2 * k, flare: 0.3 * k, out: 1 - 0.6 * k, bow: 0.1, nod: 0.5 * k, brow: -0.7 * k, ears: -1, shut: 0.1 });
        shiver = 0.12 * k;
        break;
      }
      case 'attack':
        pose.set({ y: -0.22, z: 0.5, pitch: 0.2, puff: 0.06, flare: 0.1, out: 0.45, nod: 0.6, brow: -0.6, ears: -1, shut: 0.6 });
        break;
      case 'recover':
        pose.set({ y: -0.08, pitch: 0.04, out: 0.8, bow: 0.2, brow: 0.5, shut: 0.2, chew: 0.4 });
        break;
      case 'flee':
      case 'run':
        pose.set({ out: 1, y: 0.04, bow: -0.12, nod: 0.06, brow: 1, ears: -0.9, shut: 0, pitch: -0.03 });
        break;
      case 'leap':
        pose.set({ y: 0.1, pitch: -0.12, out: 1, ears: 1, brow: 1, shut: 0, flare: 0.3 });
        break;
      case 'stagger':
        pose.set({ y: -0.3 * (1 - f), roll: Math.sin(t * 4) * 0.12 * (1 - f), out: 1, bow: 0.4 * (1 - f), ears: -1, shut: 0.8 * (1 - f) });
        break;
      case 'held':
      case 'struggle':
        pose.set({ y: 0.1, roll: Math.sin(t * 7) * 0.12, out: 1, bow: -0.3, ears: -0.9, brow: 1, shut: 0, flare: 0.3 });
        break;
      case 'dead':
        pose.set({ dead: 1, out: 1, bow: 0.34, nod: -0.05, brow: 0.2, ears: -1, shut: 1 });
        break;
    }
    pose.step(dt, lively);
    const g = (k: Parameters<typeof pose.get>[0]) => pose.get(k),
      gone = clamp(g('dead'), 0, 1.1),
      alive = 1 - clamp(gone);

    legs.walk(s, a === 'leap' || (young && speed > 3.4) ? bounce : speed > 1.7 ? hurry : amble, middle);
    const lie = legs.ground;

    // What the wool feels: every change of pace, in the animal's own frame and size.
    body.node.getWorldQuaternion(back).invert();
    const v = p.copy(s.vel).applyQuaternion(back).divideScalar(body.scale);
    if (fresh) was.copy(v);
    fresh = false;
    const k = 1 / Math.max(dt, 1e-3),
      push = (d: number, m: number) => clamp(-d * k * 0.022, -m, m);
    lag.x.to(push(v.x - was.x, 0.3), dt, 7.5, 0.24);
    lag.z.to(push(v.z - was.z, 0.3), dt, 7, 0.26);
    lag.y.to(push(v.y - was.y, 0.2), dt, 9, 0.22);
    was.copy(v);

    // A waddle: the hill goes over the pair of boots that is down.
    let over = 0;
    for (const l of legs.legs) if (l.swinging && l.spec.home.z > 0) over -= Math.sign(l.spec.home.x) * Math.sin(l.u * Math.PI);
    rock.to(over * 0.055 * alive, dt, 6, 0.5);
    const breathe = Math.sin(breath) * (asleep ? 0.026 : 0.012),
      shake = shiver * Math.sin(t * 34);
    hull.move(rock.x * 1.4 + shake * 0.05, (g('y') + lie.y + (young && !down ? 0.12 : 0)) * alive + lag.y.x * 0.3 + breathe * 0.5, g('z') + lag.z.x * 0.15);
    hull.turn(g('pitch') + lie.pitch * 0.8 * alive, shake * 0.05, lefty + g('roll') + rock.x + lie.roll * 0.8 * alive + shake * 0.09);
    if (gone > 0.001) {
      hull.move(0, -0.62 * ramp(gone, 0.05, 0.9), 0);
      hull.turn(0.06 * gone, 0, 0.34 * gone);
    }
    const puff = g('puff') + breathe;
    crown.move(lag.x.x * 0.8 - rock.x * 2.2 - shake * 0.12, lag.y.x * 0.55 + puff * 0.55 - gone * 0.3, lag.z.x * 0.8);
    crown.turn(lag.z.x * 0.35, 0, -lag.x.x * 0.4 + rock.x * 0.8 + shake * 0.1);
    crown.o.scale.set(1 + puff * 0.8 - lag.y.x * 0.25, 1 + lag.y.x * 0.35 + puff * 0.35, 1 + puff * 0.8 - lag.y.x * 0.25);
    lick.turn(-lag.z.x * 2.4 - speed * 0.05, 0, lag.x.x * 2.4 + shake * 0.8);
    // The jersey rides halfway between the hull it is sewn to and the wool it is sewn on.
    darn.move(lag.x.x * 0.35 - rock.x + puff * 0.7, lag.y.x * 0.3 + puff * 0.2, lag.z.x * 0.35);
    darn.o.scale.setScalar(darned ? 1 : 1e-4);
    card.o.scale.setScalar(carded ? 1 : 1e-4);
    const lid = g('brow');
    brow.move(0, lid * 0.13 + lag.y.x * 0.9, lid * -0.03 + lag.z.x * 0.6 + puff * 0.5);
    brow.turn(-lid * 0.12, 0, shake * 0.2);

    // Skirts: swing with the hill, and lie down where the ground is.
    hull.o.updateMatrix();
    for (const w of skirts) {
      const swing = -(lag.x.x * w.sin + lag.z.x * w.cos) * 1.1 - lag.y.x * 1.4 + puff * 1.3;
      w.flare.to(g('flare') + swing + shake * 0.35 * w.sin, dt, 8, 0.32);
      p.copy(w.joint.at);
      p.y -= w.drop;
      p.applyMatrix4(hull.o.matrix);
      const under = 0.03 + lie.y + lie.roll * p.x - lie.pitch * p.z - p.y;
      w.lift = Math.max(0, under);
      const out = w.lift * 0.62 + puff * 0.7;
      w.joint.move(w.sin * out, w.lift, w.cos * out);
      w.joint.turn(-clamp(w.flare.x, -0.3, 0.8), 0, 0);
    }

    // Neck and head.
    const look = dead || asleep || a === 'graze' || a === 'eat' ? null : s.look;
    gaze.step(body.node, p.set(0, 1.7, 1.9).multiplyScalar(body.scale), look, dt, 1.05, 0.9, dead || down || a === 'graze' ? 0 : 0.5, young ? 6 : 3);
    const stoop = clamp(gaze.pitch.x, -0.5, 0.9),
      hide = 1 - g('out'),
      bow = g('bow') + stoop * 0.5 + Math.sin(breath + 0.7) * 0.015 + speed * 0.012 * Math.sin(breath * 5);
    neck[0].move(0, hide * 0.06, g('reach') - hide * 0.86);
    neck[0].turn(bow * 0.8, gaze.yaw.x * 0.42, 0);
    neck[1].turn(bow * 0.42, gaze.yaw.x * 0.3, 0);
    const munch = g('chew') * Math.sin(t * 9.5);
    head.turn(g('nod') - bow * 0.35 + stoop * 0.4 + lag.y.x * 0.5, gaze.yaw.x * 0.45, -gaze.yaw.x * 0.12 + munch * 0.035);
    if (young) head.o.scale.setScalar(1.62);
    if (gone > 0) neck[0].move(0, -0.42 * gone, 0.15 * gone);

    const lids = clamp(Math.max(g('shut'), blink.step(dt * 0.5, s.mood) * (dead ? 0 : 1)));
    for (const o of faces) {
      o.lid.turn(lids * 0.95 - 0.1, 0, 0);
      o.eye.o.scale.set(1, 1 - lids * 0.35, 1);
      if (!dead && rand() < dt * 0.14) o.flick.v += 8;
      o.ear.swing(0, o.s * g('ears') * -0.5, o.s * (g('ears') * 0.5 + o.flick.to(0, dt, 13, 0.3)));
    }

    const rest = down ? clamp(-g('y') / SETTLE) : 0;
    legs.legs.forEach((l, i) => {
      const { home } = l.spec;
      l.free = Math.max(gone > 0.03 ? ramp(gone, 0.03, 0.5) : 0, a === 'held' || a === 'struggle' || (a === 'leap' && !s.grounded) ? 0.9 : 0);
      if (gone > 0.03) l.local.set(home.x * 1.2 - 0.5 * gone, 0.12 + (home.x > 0 ? 0.0 : 0.3 * gone), home.z * mix(1, 1.15, gone));
      else if (l.free) l.local.set(home.x, 0.16 + 0.12 * Math.sin(t * 9 + i * 2), home.z * 0.85);
    });
    legs.place();
    if (rest < 0.9) for (const l of legs.legs) if (l.free > 0) l.spec.foot.o.quaternion.slerp(l.spec.foot.q, l.free);
    head.o.updateWorldMatrix(true, true);
    for (const o of faces) o.chain.step(dt, undefined, dead ? 0.2 : 1);
  };

  return {
    node: body.node,
    skin: body.skin,
    mouth: body.point('Mouth', 0, 0, 0, 'mouth'),
    eye: body.point('Head', 0, 6, 30, 'eye'),
    size: { radius: 1.55 * body.scale, height: 3.35 * body.scale, length: 4.6 * body.scale },
    update,
    flash: (v) => body.struck(v, 0.05),
    dispose: () => body.dispose(),
    world: (solids) => void (legs.solids = solids),
    feet: legs.legs.map((l) => l.spec.foot.o),
    rider: saddle,
    get onStep() {
      return outer;
    },
    set onStep(f) {
      outer = f;
    },
  };
};
export default fleece;
