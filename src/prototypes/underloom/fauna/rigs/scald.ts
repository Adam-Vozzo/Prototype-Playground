import * as T from 'three';
import type { Rig, RigMaker, RigState } from '../../game/types';
import url from '../../models/Scald.glb?url';
import { Blink, Body, Chain, clamp, Gaze, mix, Pose, ramp, smooth, Spring } from './kit';

export interface Bag extends Rig {
  /** 0 a wet cloth on two weights .. 1 as full as it goes. */
  air: number;
  /** 0..1, how near it is to going. */
  press: number;
}
/** The Scald: a face on a held breath. */
const scald: RigMaker = async (seed, size) => {
  const body = await Body.make(url, seed, 1.3, size),
    { rand } = body;
  const j = (n: string) => body.joint(n);
  const tie = j('Tie'),
    bag = j('Bag'),
    crown = j('Crown'),
    lips = j('Lips');
  const sides = [1, -1].map((s) => {
    const k = s > 0 ? 'L' : 'R';
    return { s, eye: j('Eye' + k), lid: j('Lid' + k), cord: [j(`Cord${k}1`), j(`Cord${k}2`)], foot: j('Foot' + k) };
  });
  const cords = sides.map((o) => new Chain(body, o.cord, 0.16, { stiff: [9, 4], damp: 1.6, gravity: 9 }));
  const pose = new Pose(
    { lid: 0.45, wide: 0, purse: 0, lean: 0, roll: 0, flop: 0, y: 0, hop: 0, sob: 0 },
    { lid: [14, 0.9], wide: [18, 0.5], purse: [16, 0.5], lean: [5, 0.5], roll: [4, 0.4], flop: [5, 0.45], y: [12, 0.7] },
  );
  const gaze = new Gaze(rand),
    blink = new Blink(rand),
    air = new Spring(1),
    press = new Spring(),
    lagX = new Spring(),
    lagZ = new Spring(),
    at = new T.Vector3(0, 0.7, 0.3),
    q = new T.Quaternion(),
    v = new T.Vector3();
  let tick = rand() * 9,
    step = 0;

  const update = (s: RigState) => {
    const dt = Math.min(s.dt, 1 / 20),
      { act: a, actPhase: f, actTime: t } = s;
    tick += dt;
    body.rest(s.dt);
    pose.clear();
    const full = air.to(rig.air, dt, 7, 0.45),
      load = press.to(rig.press, dt, 20, 0.4),
      limp = 1 - clamp(full);
    pose.set({ lid: mix(0.72, 0.4, clamp(full)), flop: limp });
    switch (a) {
      case 'fill':
        // In through the nose.
        pose.set({ purse: 0.5 + 0.5 * Math.sin(t * 5), lid: 0.85, lean: -0.1, y: 0.02 * Math.sin(t * 5) });
        break;
      case 'strain':
        pose.set({ wide: 0.4 + 0.6 * load, lid: load < 0.45 ? 0.9 : 0, purse: 1 });
        break;
      case 'rain':
        pose.set({ lid: 0.95, sob: 1, purse: -0.6, lean: 0.18 });
        break;
      case 'sleep':
        pose.set({ lid: 1, lean: 0.1 });
        break;
      case 'alert':
      case 'flee':
        pose.set({ lid: 0, wide: 0.6, purse: 0.4 });
        break;
      case 'stagger':
        pose.set({ lid: 0.2, roll: 0.3 * Math.sin(t * 8) });
        break;
      case 'held':
      case 'struggle':
        pose.set({ lid: 0, wide: 0.5, roll: 0.25 * Math.sin(t * 12) });
        break;
      case 'dead':
        pose.set({ lid: 1, flop: 1 });
        break;
    }
    pose.step(dt);
    const g = (k: Parameters<typeof pose.get>[0]) => pose.get(k);

    // It hangs from itself: the bag goes first and the weights come after.
    v.copy(s.vel).applyQuaternion(q.copy(body.node.quaternion).invert());
    lagX.to(clamp(v.x * 0.16, -0.5, 0.5), dt, 3.2, 0.35);
    lagZ.to(clamp(v.z * 0.16, -0.5, 0.5), dt, 3.2, 0.35);
    const breath = 0.018 * Math.sin(tick * 1.7) * full + (load > 0.02 ? 0.02 * load * Math.sin(tick * 47) : 0),
      sob = g('sob') * Math.max(0, Math.sin(tick * 7)) * 0.07,
      walk = s.grounded && a === 'walk' ? clamp(Math.hypot(s.vel.x, s.vel.z) / 0.5) : 0;
    step += dt * 7;
    const waddle = Math.sin(step) * walk;

    gaze.step(body.node, at, a === 'dead' || a === 'sleep' ? null : s.look, dt, 0.9, 0.4, 0.5, 4);
    // Flat, the whole of it stands lower on its strings.
    const low = limp * limp;
    tie.move(waddle * 0.02, -0.15 * low + g('y') + 0.025 * Math.abs(waddle), 0);
    tie.turn(lagZ.x + g('lean'), gaze.yaw.x * 0.9, -lagX.x + g('roll') + waddle * 0.16);
    const wide = mix(0.56, 1, smooth(full)) * (1 + breath + 0.16 * load + 0.05 * Math.max(0, full - 1)),
      high = mix(0.24, 1, clamp(full, 0, 1.2)) * (1 - breath - 0.2 * load - sob);
    bag.o.scale.set(wide, high, wide);
    crown.move(0.1 * limp, 0, -0.12 * limp);
    crown.turn(-0.55 * g('flop') + gaze.pitch.x * 0.2, 0, -0.75 * g('flop') + 0.05 * Math.sin(tick * 1.1));
    const shut = Math.max(clamp(g('lid')), blink.step(dt, 0));
    for (const o of sides) {
      // Whatever the bag does, the eyes are the same pair of eyes.
      const e = 1 + 0.22 * g('wide');
      o.eye.o.scale.set((e / wide) * 0.96, e / Math.max(high, 0.5), e);
      o.eye.turn(0, 0, 0);
      o.lid.turn(mix(-1.05, 0.66, shut), 0, 0);
    }
    lips.o.scale.set((1 + 0.25 * g('purse')) / wide, (1 + 0.25 * g('purse')) / Math.max(high, 0.5), 1 + 0.7 * Math.max(0, g('purse')));
    body.tell(a === 'strain' ? ramp(load, 0.2, 0.75) : 0, s.dt);

    if (s.grounded) {
      for (const o of sides) {
        // On its feet: the strings go straight up and down, and one weight at a time is lifted.
        const up = Math.max(0, Math.sin(step + (o.s > 0 ? 0 : Math.PI))) * walk,
          bend = 0.95 * low + 0.6 * up;
        o.cord[0].turn(-lagZ.x - g('lean') - bend * 0.8, 0, o.s * (0.22 + 0.5 * low) + lagX.x - g('roll') - waddle * 0.16);
        o.cord[1].turn(bend * 1.7, 0, -o.s * (0.22 + 0.5 * low) * 0.8);
        o.foot.turn(-bend * 0.9, 0, 0);
      }
    } else {
      body.node.updateMatrixWorld(true);
      v.set(-s.vel.x * 0.8, -Math.max(0, s.vel.y), -s.vel.z * 0.8);
      for (const c of cords) c.step(dt, v);
    }
    void f;
  };
  const rig: Bag = {
    air: 1,
    press: 0,
    node: body.node,
    skin: body.skin,
    mouth: body.point('Grip', 0, 0, 0, 'mouth'),
    eye: body.point('Lips', 0, 8, 3, 'eye'),
    rider: body.point('Crown', 0, 41, 0, 'back'),
    size: { radius: 0.46 * body.scale, height: 1.36 * body.scale, length: 0.9 * body.scale },
    update,
    flash: (k) => body.struck(k, 0.18),
    dispose: () => body.dispose(),
  };
  return rig;
};
export default scald;
