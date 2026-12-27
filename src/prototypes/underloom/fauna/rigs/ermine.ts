import * as T from 'three';
import type { Rig, RigMaker, RigState, V3 } from '../../game/types';
import type { Heap, Ruck } from '../ruck';
import url from '../../models/Ermine.glb?url';
import { Body, clamp, mix, Pose, pulse, ramp, Spring } from './kit';
import { Spine } from './spine';

const SIZE = 1.18;
/** How far down it swims: the back just under the surface. */
const DEEP = 0.5 * SIZE;
/** Height of the first joint of the back over the belly. */
const REST = 0.205 * SIZE;
/** Metres behind the nose at which the ridge is laid, and what is left of it there. */
const LAID = [0, 0.4, 0.8, 1.25, 1.8, 2.7, 3.9];
const HEAP = [0.55, 1, 1, 0.8, 0.5, 0.32, 0.18];

export interface ErmineRig extends Rig {
  /** Loose lint underfoot: it can be under it. */
  lint: boolean;
  /** 0 out on top .. 1 under. Eased here, head first. */
  under: number;
  /** Where it really is, 0..1. */
  sunk: number;
  /** The lint it goes about in, which it lifts and leaves. */
  plough(ruck: Ruck): void;
}
const UP = new T.Vector3(0, 1, 0);
const a = new T.Vector3(),
  b = new T.Vector3(),
  q = new T.Quaternion(),
  q0 = new T.Quaternion(),
  e = new T.Euler();

/** The Ermine: two metres of white animal, and the lint it shoulders up on its way. */
const make: RigMaker = async (seed) => {
  const body = await Body.make(url, seed, 5, SIZE),
    { rand, node } = body;
  const j = (n: string) => body.joint(n);
  const base = j('Base'),
    trunk = j('Body'),
    chest = j('Chest'),
    neck = j('Neck'),
    head = j('Head'),
    jaw = j('Jaw'),
    nose = j('Nose'),
    combs = [0, 1, 2].map((i) => j(`Comb${i}`)),
    arms = [1, -1].map((s) => ({ s, arm: j(s > 0 ? 'ArmL' : 'ArmR'), hand: j(s > 0 ? 'HandL' : 'HandR'), leg: j(s > 0 ? 'LegL' : 'LegR') })),
    drift = LAID.map((_, i) => j(`Drift${i}`)),
    /** Under it along the way it came, a third of a metre apart, from just before its nose. */
    heaps = Array.from({ length: 11 }, (): Heap => ({ at: new T.Vector3(), high: 0, wide: 0.8, open: 0 })),
    back = new Spine(
      Array.from({ length: 10 }, (_, i) => j(`Spine${i}`)),
      0.27,
      body.scale,
      0.5,
    );
  const pose = new Pose(
    {
      y: 0,
      z: 0,
      pitch: 0, // nose up is positive, here and below
      roll: 0,
      neck: 0,
      head: 0,
      side: 0,
      jaw: 0.04,
      comb: 0.06,
      flare: 0, // the nose, open and asking
      row: 0, // arms: 1 thrown forward, -1 swept back
      wide: 0, // up and out
      shut: 0, // the two cards brought together
      wave: 0.03,
      flag: 0, // tail up
      hump: 0,
      dead: 0,
      tell: 0,
      heap: 0, // lint piled up over it
    },
    {
      y: [12, 0.7],
      pitch: [13, 0.65],
      roll: [9, 0.6],
      neck: [13, 0.7],
      head: [15, 0.65],
      side: [10, 0.75],
      jaw: [24, 0.5],
      comb: [17, 0.45],
      flare: [18, 0.5],
      row: [13, 0.8],
      wide: [15, 0.7],
      shut: [26, 0.6],
      flag: [6, 0.6],
      heap: [11, 0.6],
      dead: [5, 0.7],
    },
  );
  const mouth = body.point('Head', 0, -2, 19, 'mouth'),
    eye = body.point('Head', 0, 3, 30, 'eye');
  const sink = back.at.map(() => 0),
    lean = new Spring(),
    fore = new T.Vector3(),
    was = new T.Vector3();
  /** Where the front of it has been, newest first, a hand apart. */
  const trail: V3[] = [];
  const phase = rand() * 9;
  let stroke = rand() * 6,
    breath = rand() * 9,
    spin = 0,
    air = 0,
    act = '',
    fresh = true,
    ruck: Ruck | null = null;

  const rig: ErmineRig = {
    node,
    skin: body.skin,
    mouth,
    eye,
    lint: false,
    under: 0,
    sunk: 0,
    size: { radius: 0.34 * SIZE, height: 0.42 * SIZE, length: 2.6 * SIZE },
    flash: (v) => body.struck(v, 0.2),
    dispose: () => (ruck?.dispose(), body.dispose()),
    plough: (r) => void (ruck = r),
    update,
  };

  /** A place `far` metres back along the way it came. */
  function along(far: number, out: V3) {
    let left = far;
    for (let i = 1; i < trail.length; i++) {
      const d = trail[i].distanceTo(trail[i - 1]);
      if (d >= left) return out.lerpVectors(trail[i - 1], trail[i], left / (d || 1));
      left -= d;
    }
    const n = trail.length;
    if (n < 2) return out.copy(trail[0]).addScaledVector(fore, -far);
    return out.copy(trail[n - 1]).addScaledVector(fore, -left);
  }

  function update(s: RigState) {
    const dt = Math.min(s.dt, 1 / 20),
      t = s.actTime,
      f = s.actPhase,
      speed = Math.hypot(s.vel.x, s.vel.z),
      dead = s.dead || s.act === 'dead',
      going = ramp(speed, 0.2, 2.5);
    fore.set(Math.sin(s.yaw), 0, Math.cos(s.yaw));
    if (fresh || was.distanceTo(s.pos) > 3) {
      trail.length = 0;
      back.reset();
      rig.sunk = rig.under;
      sink.fill(rig.under);
    }
    was.copy(s.pos);
    air += ((s.grounded || dead ? 0 : 1) - air) * (1 - Math.exp(-dt * 14));
    rig.sunk += ((rig.lint ? rig.under : 0) - rig.sunk) * (1 - Math.exp(-dt * (rig.under > rig.sunk ? 7 : 12)));

    /* ---------- the way it came ---------- */

    a.copy(s.pos).addScaledVector(fore, 0.42 * SIZE);
    if (!trail.length) trail.push(a.clone(), a.clone());
    if (s.grounded) {
      trail[0].copy(a);
      if (trail[1].distanceTo(a) > 0.16) {
        trail.unshift(a.clone());
        if (trail.length > 34) trail.pop();
      }
    }

    /* ---------- acts ---------- */

    if (s.act !== act) {
      if (s.act === 'stagger') (pose.kick('roll', rand() < 0.5 ? 7 : -7), pose.kick('jaw', 9), pose.kick('side', 6));
      if (s.act === 'burst') pose.kick('jaw', 16);
      act = s.act;
    }
    pose.clear();
    const under = rig.sunk;
    breath += dt * (s.act === 'sleep' ? 1.2 : 2.4 + 3 * s.mood + speed * 0.6);
    // On boards each stroke has to haul the whole of it; in lint the arms only steer.
    stroke += dt * (rig.lint ? 4 + speed * 1.7 : 2.2 + speed * 3.6);
    const haul = Math.sin(stroke);
    pose.set({ heap: under * (0.42 + 0.58 * going), wave: 0.03 + 0.03 * going, y: 0.008 * Math.sin(breath) });
    if (!rig.lint && speed > 0.1 && s.grounded) {
      // Rowing across a floor.
      pose.set({ row: haul, wide: 0.35 * Math.max(0, Math.cos(stroke)), pitch: 0.16 + 0.13 * haul, neck: -0.12 * haul, y: 0.02 + 0.03 * Math.max(0, -haul), wave: 0.15, flag: 0.25, hump: 0.5 });
    } else if (speed > 0.1 && s.grounded) pose.set({ row: 0.55 + 0.25 * haul, wide: -0.1, comb: 0.1 + 0.5 * ramp(speed, 3, 6), head: 0.06 });
    switch (s.act) {
      case 'idle':
        pose.set({ flag: under > 0.5 ? 0.9 : 0.15, flare: 0.25 + 0.25 * Math.max(0, Math.sin(s.time * 0.9 + phase)) });
        break;
      case 'peep': {
        // Only the head, and all of that is nose.
        const up = ramp(t, 0, 0.45);
        pose.set({ pitch: 0.8 * up, y: 0.4 * up, neck: 0.15, head: -0.75 + 0.1 * Math.sin(s.time * 1.7), side: 0.75 * Math.sin(s.time * 1.35 + phase), flare: 1, heap: 0.75 * under, flag: 0, wave: 0.02 });
        break;
      }
      case 'windup': {
        // The ridge goes flat. Then it all comes up at once in one place, comb first.
        const gone = pulse(f, 0, 0.22, 0.36, 0.55),
          up = ramp(f, 0.36, 0.92);
        pose.set(
          rig.lint
            ? { heap: mix(mix(0.8, 0.05, gone), 2.3, up), comb: up * 1.15, y: -0.12 * gone + 0.34 * up, pitch: 0.75 * up, jaw: 0.5 * up, row: -0.7, tell: ramp(f, 0.3, 0.6), wave: 0.02, hump: up }
            : { comb: ramp(f, 0, 0.6) * 1.1, pitch: 0.42 * ramp(f, 0, 0.5), y: 0.05, jaw: 0.7 * ramp(f, 0.3, 1), row: -0.9, wide: 0.7, tell: ramp(f, 0.1, 0.4), hump: 1, flag: 0.8 },
        );
        break;
      }
      case 'burst': {
        const shut = ramp(f, 0.42, 0.6);
        pose.set({ pitch: mix(0.95, -0.35, ramp(f, 0.3, 1)), head: 0.25, jaw: 1.1 * (1 - shut), comb: 1, row: mix(0.2, 1, ramp(f, 0, 0.35)), wide: 1 - shut, shut, tell: 1 - ramp(f, 0.5, 0.7), heap: 0, flag: 0.6, wave: 0, hump: -0.6 });
        break;
      }
      case 'recover':
        // Lies there. It is a moment before it remembers which way down is.
        pose.set({ pitch: 0.08, head: -0.2 + 0.2 * Math.sin(t * 9) * (1 - f), side: 0.35 * Math.sin(t * 7) * (1 - f), jaw: 0.25 * (1 - f), wide: 0.5 * (1 - f), row: mix(0.9, -0.2, f), comb: 0.5 * (1 - f), flare: 0.5, heap: 0.15 });
        break;
      case 'shame':
        // On a floor, with people looking.
        pose.set({ pitch: 0.05, neck: -0.25, head: -0.45, side: 0.55 * Math.sin(t * 1.3), row: 1, wide: -0.15, shut: 0.35, flare: 0.1, flag: 0, comb: 0, wave: 0.02 });
        break;
      case 'card':
        // One card held still, the other drawn down it, gently.
        pose.set({ pitch: 0.95 * ramp(t, 0, 0.5), y: 0.6, head: -0.9, neck: 0.1, row: 0.75 + 0.35 * Math.sin(t * 3.1), wide: 0.35 + 0.3 * Math.cos(t * 3.1), shut: 0.4, flare: 0.8 + 0.2 * Math.sin(t * 9), heap: 0.7, wave: 0.02 });
        break;
      case 'eat': {
        const chew = Math.sin(t * 11);
        pose.set({ pitch: 0.12, neck: -0.15, head: -0.3 + 0.12 * chew, jaw: 0.28 + 0.25 * chew, row: 0.85, shut: 0.8 + 0.2 * Math.sin(t * 5), flag: 0.5 + 0.2 * Math.sin(t * 3), heap: 0.9 * under });
        break;
      }
      case 'carry':
        pose.set({ head: 0.18, jaw: 0.4, row: 0.9, shut: 0.7, comb: 0.6 });
        break;
      case 'alert':
        pose.set({ flag: 0, flare: 1, comb: 0.35, heap: 0.25 * under, side: 0.3 * Math.sin(t * 2.6) });
        break;
      case 'flee':
        pose.set({ comb: 0, head: -0.1, jaw: 0.02 });
        break;
      case 'sleep':
        pose.set({ flag: 1, heap: 0.3 * under + 0.05 * Math.sin(breath), flare: 0, neck: -0.2, head: -0.3, side: 0.5, comb: 0, wave: 0.01, wide: -0.2 });
        break;
      case 'struggle':
      case 'held':
        pose.set({ pitch: 0.2 * Math.sin(t * 17), side: 0.7 * Math.sin(t * 13), jaw: 0.6, comb: 0.7, row: Math.sin(t * 19), wide: 0.6, wave: 0.2, heap: 0 });
        break;
      case 'stagger':
        pose.set({ pitch: 0.25, head: 0.5 * Math.sin(t * 8) * (1 - f), jaw: 0.6 * (1 - f), row: 0.3, wide: 0.9 * (1 - f), comb: 0.8 * (1 - f), flag: 0.7, heap: 0.1 });
        break;
    }
    if (dead) pose.set({ dead: 1, roll: 0, jaw: 0.35, comb: 0.25, wide: 0.7, row: 0.2, heap: 0, wave: 0, flag: 0, tell: 0, flare: 0, y: 0, pitch: 0 });
    pose.step(dt);

    /* ---------- the front of it ---------- */

    const g = (k: Parameters<typeof pose.get>[0]) => pose.get(k),
      over = g('dead') * (rand0 ? 1.5 : -1.5);
    body.rest(s.dt);
    // The model has a ridge of its own, a strip of lint in the animal's paint, and it lay on the floor like a sheet. The floor does that itself now.
    for (const d of drift) d.o.scale.setScalar(0.0001);
    lean.to(s.look && s.act !== 'peep' ? clamp(turnOf(s), -0.6, 0.6) : 0, dt, 8);
    trunk.move(0, (g('y') * SIZE - rig.sunk * DEEP * (1 - air)) / body.scale + 0.04 * Math.abs(over), g('z'));
    trunk.turn(-g('pitch'), 0, g('roll') + over * 0.9);
    chest.turn(-0.06 * Math.sin(breath) * 0.3);
    neck.turn(-g('neck'), (g('side') + lean.x) * 0.5);
    head.turn(-g('head'), (g('side') + lean.x) * 0.55, g('side') * 0.18);
    jaw.turn(g('jaw'));
    spin += dt * (1 + 9 * g('flare')) * Math.sin(s.time * 2.1 + phase);
    nose.turn(0.22 * Math.sin(s.time * 13) * g('flare'), 0.22 * Math.sin(s.time * 11 + 1) * g('flare'), spin * 0.25);
    nose.o.scale.set(0.8 + 0.42 * g('flare'), 0.8 + 0.42 * g('flare'), 0.9 + 0.5 * g('flare'));
    combs.forEach((k, i) => k.turn(-1.32 * (1 - g('comb')) + 0.05 * Math.sin(s.time * 21 + i) * g('tell')));
    for (const { s: side, arm, hand, leg } of arms) {
      const row = g('row'),
        shut = g('shut'),
        wide = g('wide');
      // Turned about the shoulder in the chest's own axes; the card then keeps its pins towards the floor, or the other card.
      arm.swing(0, -side * (0.95 * row + 0.55 * shut), side * (0.9 * wide - 0.12));
      q.copy(arm.o.quaternion).invert();
      hand.o.quaternion.copy(q).multiply(q0.setFromEuler(e.set(-0.5 * wide, -side * (0.5 * row + 0.9 * shut), side * (1.25 * shut + 0.4 * wide), 'YXZ')));
      leg.turn(0.35 * Math.sin(stroke * 1.0 + side) * (0.3 + going), 0, 0);
    }

    /* ---------- the rest of it ---------- */

    body.root.updateWorldMatrix(true, false);
    base.o.updateWorldMatrix(false, false);
    trunk.o.updateWorldMatrix(false, false);
    chest.o.updateWorldMatrix(false, false);
    chest.o.getWorldQuaternion(q);
    b.set(0, 0, -1).applyQuaternion(q);
    const lag = 1 - Math.exp(-dt * (3.5 + speed * 3.2));
    let far = 0.6 * SIZE;
    sink[0] = rig.sunk;
    back.step(b, 0.02, (p, i) => {
      far += 0.16 * SIZE;
      sink[i] += (sink[i - 1] - sink[i]) * (dead ? 0.1 : lag);
      const y = along(far, a).y + REST * (i > 5 ? 0.8 - 0.06 * (i - 5) : 1) - sink[i] * DEEP + g('hump') * 0.12 * Math.sin((i / 10) * 3.1);
      if (air > 0.05 && !dead) p.y = Math.max(p.y - dt * 2 * air, mix(y, p.y, air));
      else p.y += (y - p.y) * (1 - Math.exp(-dt * 22));
    });
    const flag = g('flag'),
      wave = g('wave');
    back.lay(
      UP,
      (i) => {
        const k = i / 10;
        return [Math.sin(stroke * (rig.lint ? 1.2 : 1) - i * 0.75) * wave * (0.3 + 1.3 * k), i > 7 ? flag * (i - 7) * mix(0.1, 0.36, sink[i]) + 0.02 * Math.sin(s.time * 2.7 + i) * flag * (i - 7) : 0];
      },
      (i) => over * (1 - i * 0.05) + g('roll') * 0.5,
    );

    /* ---------- lint, shouldered up ---------- */

    const pile = g('heap'),
      // The mound before it comes up is all in one place.
      bunch = s.act === 'windup' ? ramp(s.actPhase, 0.36, 0.9) : 0;
    heaps.forEach((h, i) => {
      const d = -0.3 + i * 0.34;
      if (d < 0) h.at.copy(trail[0]).addScaledVector(fore, -d);
      else along(d, h.at);
      const t = d / SIZE,
        k = LAID.findIndex((l) => l >= t),
        lies = d < 0 ? 0.3 : k < 1 ? HEAP[k ? HEAP.length - 1 : 0] : mix(HEAP[k - 1], HEAP[k], (t - LAID[k - 1]) / (LAID[k] - LAID[k - 1])),
        deep = sink[clamp(Math.round((t - 0.6) / 0.16), 0, 10)];
      const back = mix(lies * (d > 1.6 ? 0.25 + 0.75 * going : 1), Math.exp(-(((d - 0.35) / 0.5) ** 2)), bunch);
      h.high = rig.lint ? 0.34 * back * Math.max(0, pile) * mix(1, deep, 1 - bunch) : 0;
      h.wide = 0.8 + 0.25 * bunch;
      h.open = rig.lint && s.grounded ? clamp((1 - deep) * (1 - air) * (1 - bunch) * 1.2 - 0.1) : 0;
    });
    ruck?.step(s.time, heaps);

    body.tell(clamp(g('tell')), s.dt);
    fresh = false;
  }
  const rand0 = rand() < 0.5;
  function turnOf(s: RigState) {
    const d = Math.atan2(s.look!.x - s.pos.x, s.look!.z - s.pos.z) - s.yaw;
    return Math.atan2(Math.sin(d), Math.cos(d));
  }
  return rig;
};
export default make;
