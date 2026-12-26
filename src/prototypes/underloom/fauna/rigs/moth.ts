import * as T from 'three';
import type { RigMaker, RigState } from '../../game/types';
import url from '../../models/Moth.glb?url';
import { Body, clamp, Gaze, Pose, smooth, Spring } from './kit';

/** The Moth: a quilt with a face. Thirteen joints and no chains, because there will be twenty of them round your lamp. */
const moth: RigMaker = async (seed, size) => {
  const body = await Body.make(url, seed, 0.8, size),
    { rand } = body;
  const torso = body.joint('Body'),
    head = body.joint('Head');
  const wings = [1, -1].map((s) => {
    const k = s > 0 ? 'L' : 'R';
    return { s, fore: [body.joint(`Fore${k}1`), body.joint(`Fore${k}2`)], hind: [body.joint(`Hind${k}1`), body.joint(`Hind${k}2`)], comb: body.joint('Comb' + k) };
  });
  const pose = new Pose(
    {
      flap: 0,
      dihedral: 0, // whole wing up (positive) or down
      cup: 0, // outer half bent after it
      back: 0, // drawn back over the tail, like a roof
      pitch: 0,
      y: 0,
      comb: 0, // feelers: forward is positive
      dead: 0,
    },
    { flap: [9, 1], dihedral: [10, 0.6], cup: [8, 0.55], back: [8, 0.8], pitch: [8, 0.6], y: [9, 0.7], comb: [10, 0.45], dead: [6, 0.6] },
  );
  const gaze = new Gaze(rand),
    roll = new Spring(),
    fwd = new T.Vector3(),
    was = new T.Vector3(),
    at = new T.Vector3(0, 0.12, 0.12),
    // Clinging to a wall it doesn't care which way is up.
    lie = (rand() - 0.5) * 2.4,
    slow = 0.85 + rand() * 0.3;
  let beat = rand() * 9,
    tick = rand() * 9,
    act = '';

  const update = (s: RigState) => {
    const dt = Math.min(s.dt, 1 / 20),
      { act: a, actPhase: f, actTime: t } = s,
      dead = s.dead || a === 'dead';
    tick += dt;
    if (a !== act) {
      if (a === 'puff') pose.kick('dihedral', 16);
      act = a;
    }
    body.rest(s.dt);
    pose.clear();
    // In the air: big slow strokes, and the body goes up and down between them like a cork.
    pose.set({ flap: 1, dihedral: 0.18, pitch: -0.35, comb: 0.1 });
    if (s.grounded && a === 'idle') pose.set({ flap: 0, dihedral: -0.16, back: 0.8, pitch: 0, comb: 0 });
    switch (a) {
      case 'cling':
        // Flat against it, opening now and then to show the rings.
        pose.set({ flap: 0, back: 0.55 - 0.4 * smooth(Math.sin(tick * 0.7 * slow) * 3 - 1.6), dihedral: -0.06, pitch: 0, comb: 0.15 * Math.sin(tick * 2.1) });
        break;
      case 'sleep':
        pose.set({ flap: 0, back: 1.05, dihedral: -0.24 + 0.03 * Math.sin(tick * 1.4), pitch: 0, comb: -0.5 });
        break;
      case 'hug':
        // Both arms round it, and a squeeze every so often.
        pose.set({ flap: 0, dihedral: -0.95 - 0.14 * Math.sin(tick * 1.8 * slow), cup: -1.05, back: -0.12, pitch: -0.95, comb: 0.5, y: 0.01 * Math.sin(tick * 1.8) });
        break;
      case 'puff':
        pose.set({ flap: 0, dihedral: 1.1 * (1 - f), cup: 0.5 * (1 - f), back: 0.2, pitch: -0.2 });
        break;
      case 'flee':
        pose.set({ flap: 1.35, pitch: -0.1 });
        break;
      case 'stagger':
        pose.set({ flap: 0.3, dihedral: 0.5, cup: 0.4, pitch: 0.4 });
        break;
      case 'held':
      case 'struggle':
        pose.set({ flap: a === 'held' ? 0.25 : 1.2, pitch: -0.6, comb: 0.3 * Math.sin(t * 9) });
        break;
      case 'dead':
        // Folded up like a letter.
        pose.set({ dead: 1, flap: 0, dihedral: 1.42, cup: 0.05, pitch: 0, comb: -0.7, y: s.grounded ? -0.03 : 0 });
        break;
    }
    if (dead) pose.set({ dead: 1, flap: 0, dihedral: 1.42 });
    pose.step(dt, a === 'puff' ? 1.8 : 1);
    const g = (k: Parameters<typeof pose.get>[0]) => pose.get(k);

    const work = clamp(g('flap'), 0, 1.5);
    beat += dt * (6 + 9 * work) * slow;
    const wave = (lag: number) => Math.sin(beat - lag + 0.5 * Math.sin(beat - lag));
    const stroke = wave(0);
    fwd.set(0, 0, 1).applyQuaternion(body.node.quaternion);
    const spin = clamp((was.x * fwd.z - was.z * fwd.x) / Math.max(dt, 1e-3), -5, 5);
    was.copy(fwd);
    roll.to(clamp(spin * 0.16, -0.7, 0.7) * Math.min(1, work), dt, 7, 0.6);

    const clings = a === 'cling' || a === 'sleep' || (s.grounded && a === 'idle');
    torso.o.position.y += g('y') - stroke * 0.05 * work;
    torso.turn(g('pitch') + stroke * 0.12 * work, clings && Math.abs(s.up.y) < 0.6 ? lie : 0, roll.x + 1.35 * g('dead'));
    gaze.step(body.node, at, dead || a === 'sleep' ? null : s.look, dt, 0.9, 0.7, 0.7);
    head.turn(gaze.pitch.x * 0.8 - g('pitch') * 0.6, gaze.yaw.x * 0.8, 0);
    for (const w of wings) {
      const lift = g('dihedral') + stroke * 0.95 * work,
        late = g('cup') + wave(0.9) * 0.6 * work,
        back = clamp(g('back'), -0.4, 1.2);
      w.fore[0].turn(0, w.s * back * 0.95, w.s * lift);
      w.fore[1].turn(0, 0, w.s * late);
      w.hind[0].turn(0, w.s * back * 0.35, w.s * (g('dihedral') * 0.92 + wave(0.35) * 0.8 * work - 0.03));
      w.hind[1].turn(0, 0, w.s * (g('cup') * 0.9 + wave(1.25) * 0.6 * work));
      w.comb.turn(g('comb') + 0.07 * Math.sin(tick * 3.1 + w.s) + stroke * 0.08 * work, 0, 0);
    }
  };
  return {
    node: body.node,
    skin: body.skin,
    mouth: body.point('Grip', 0, 0, 0, 'mouth'),
    eye: body.point('Head', 0, 1, 7, 'eye'),
    size: { radius: 0.3 * body.scale, height: 0.36 * body.scale, length: 0.4 * body.scale },
    update,
    flash: (v) => body.struck(v, 0.25),
    dispose: () => body.dispose(),
  };
};
export default moth;
