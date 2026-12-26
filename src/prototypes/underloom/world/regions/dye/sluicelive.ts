/** What moves in Sluice Head: the fall, and the wheel, once there is nobody left to spill. */
import * as T from 'three';
import { calm } from '../../../look/air';
import type { Room } from '../../types';
import { fall } from './fall';
import { FALL, LEVEL, MOUTH, greatWheel, wheelFrame } from './sluice';

const LINE: [number, number][] = [[23.2, MOUTH - 2.1], [22.4, MOUTH - 2.2], [21.6, MOUTH - 2.9], [21, MOUTH - 4.4], [20.7, MOUTH - 6.4], [20.5, LEVEL - 0.15]];

export function sluiceLives(r: Room) {
  const { game: g } = r,
    clear = r.flag('#dyer'),
    foot = r.p(20.2, LEVEL + 0.2, FALL),
    q = new T.Vector3();
  fall(r, LINE.map(([x, y]) => [x, y, FALL]), LINE.map((_, i) => [0, 0, 2.8 + i * 0.1]), clear ? { color: 0x9fbcb8, light: 0xf0f4ea, glow: 0.8 } : { color: 0xe8482a, light: 0xffb48c, glow: 1.15 });
  let puff = 0;
  r.every((dt) => {
    if (calm || (puff -= dt) > 0) return;
    puff = 0.12;
    g.fx.burst('steam', q.set(foot.x + (Math.random() - 0.5) * 1.6, foot.y, foot.z + (Math.random() - 0.5) * 5), { count: 1, speed: 1.6, dir: UP });
  });
  if (!clear) return;
  const wheel = r.m.part(() => greatWheel(r.m, 0x6e4a44), true),
    stand = wheelFrame(),
    at = new T.Vector3(),
    lie = new T.Quaternion(),
    turn = new T.Quaternion(),
    Z = new T.Vector3(0, 0, 1);
  stand.decompose(at, lie, q);
  r.m.place(wheel, at.x, at.y, at.z);
  let a = 0;
  wheel.node.quaternion.copy(lie);
  r.every((dt) => {
    a += dt * 0.16;
    wheel.node.quaternion.copy(lie).multiply(turn.setFromAxisAngle(Z, a));
  });
}
const UP = new T.Vector3(0, 1, 0);
