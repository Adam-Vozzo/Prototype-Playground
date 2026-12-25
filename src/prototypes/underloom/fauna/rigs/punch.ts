/**
 * The Punch's body: a drum on four cranked legs, a lid on lazy tongs, a punch underneath and a tail of used card. The brain says how high
 * the lid is and how far down the punch; the legs, the winding wheels and the tail see to themselves.
 */
import * as T from 'three';
import type { Rig, RigMaker, RigState } from '../../game/types';
import url from '../../models/Punch.glb?url';
import { Body, Chain, Legs, Spring, type Gait } from './kit';

export interface PunchRig extends Rig {
  /** 0 resting .. 1 lid right up. */
  lift: number;
  /** 0 drawn up .. 1 on the floor. */
  die: number;
  /** 0..1 the red rim: it is about to come down. */
  warn: number;
  /** The top of the lid: where one stands. */
  lid: T.Object3D;
}
/** Lid at rest and at full stretch, in the body's centimetres; bar length of the tongs; where the tongs begin. */
const LOW = 41,
  REACH = 175,
  BAR = 78,
  FROM = 15,
  UNDER = 3.5;

const STEP: Gait = { stance: 0.3, duty: 0.66, lift: 0.1, swing: [0.14, 0.26] };
const middle = new T.Vector3(0, 0.5, 0);

const punch: RigMaker = async (seed) => {
  const body = await Body.make(url, seed, 3.2),
    { node } = body,
    j = (n: string) => body.joint(n);
  // They are all off the one die: no two shades of iron, and certainly no two sizes.
  body.scale = 1;
  body.root.scale.setScalar(1);
  const hull = j('Body'),
    plate = j('Plate'),
    die = j('Die'),
    spools = [j('SpoolL'), j('SpoolR')],
    tail = [j('Tail1'), j('Tail2'), j('Tail3')];
  const tongs = [0, 1, 2].map((i) => ({ bars: ['FA', 'FC', 'BA', 'BC'].map((k) => ({ j: j(`Tong${i}${k}`), way: k[1] === 'A' ? 1 : -1 })), pivot: j('Pivot' + i) }));
  const legs = new Legs(
    body,
    (
      [
        ['FL', 1, 1, 0],
        ['HR', -1, -1, 0],
        ['FR', -1, 1, 1],
        ['HL', 1, -1, 1],
      ] as const
    ).map(([k, x, z, group]) => ({ hip: j('Thigh' + k), knee: j('Shin' + k), foot: j('Foot' + k), flat: true, home: new T.Vector3(x * 0.41, 0, z * 0.36), pole: new T.Vector3(x, 0.6, z), group, sole: 0.04 })),
    0.35,
  );
  const chain = new Chain(body, tail, 0.17, { stiff: [60, 40, 30], damp: 5, gravity: 7 });
  const lid = body.point('Plate', 0, UNDER + 0.5, 0, 'back');
  const jolt = new Spring();
  let wound = 0,
    lift = 0;

  const rig: PunchRig = {
    node,
    skin: body.skin,
    mouth: body.point('Die', 0, -11, 0),
    eye: body.point('Body', 0, 6, 24),
    rider: lid,
    lid,
    size: { radius: 0.46, height: 0.96, length: 1 },
    lift: 0,
    die: 0,
    warn: 0,
    onStep: null,
    world(s) {
      legs.solids = s;
    },
    update(s: RigState) {
      const dt = Math.min(s.dt, 0.05);
      body.rest(dt);
      legs.onStep = rig.onStep ?? null;
      legs.walk(s, STEP, middle);
      // Weight: the lid arriving and the punch landing both go through its knees.
      const rose = rig.lift - lift;
      lift = rig.lift;
      jolt.v -= rose * 1.6;
      jolt.to(0, dt, 26, 0.3);
      hull.move(0, legs.ground.y + jolt.x + Math.sin(wound * 4) * 0.008 - rig.die * 0.03, 0).turn(legs.ground.pitch, 0, legs.ground.roll);
      const up = LOW + lift * REACH;
      plate.move(0, ((up - LOW) / 100) * 1, 0).turn(jolt.v * 0.015, 0, -jolt.v * 0.01);
      const high = Math.max(3, up - UNDER - FROM),
        angle = Math.asin(Math.min(0.95, high / (3 * BAR)));
      for (const [i, t] of tongs.entries()) {
        const y = (FROM + ((i + 0.5) * high) / 3 - (17 + i * 7)) / 100;
        for (const b of t.bars) b.j.move(0, y, 0).turn(0, 0, b.way * angle);
        t.pivot.move(0, y, 0);
      }
      die.move(0, -0.265 * rig.die, 0);
      wound += Math.hypot(s.vel.x, s.vel.z) * dt * 5;
      for (const [i, w] of spools.entries()) w.turn(wound + i * 2 + lift * 5, 0, 0);
      if (s.dead) {
        hull.move(0, -0.24, 0).turn(0.16, 0, 0.22);
        plate.turn(0.1, 0.2, -0.3);
      }
      legs.place();
      body.root.updateWorldMatrix(false, true);
      chain.step(dt);
      body.tell(rig.warn, dt);
    },
    flash: (v) => body.struck(v, 0.07),
    dispose: () => body.dispose(),
  };
  return rig;
};
export default punch;
