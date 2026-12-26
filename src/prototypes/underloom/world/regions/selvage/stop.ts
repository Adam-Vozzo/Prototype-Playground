/**
 * The shuttle's post at one of its stops (the shuttle itself is ./shuttle.ts). A file of its own: five other regions call it, and none of them
 * should have to fetch the Berth for that.
 */
import * as T from 'three';
import type { Coat, P } from '../../../areas/mason';
import { thing } from '../../../game/registry';
import type { Entity } from '../../../game/types';
import type { P3, Room } from '../../types';
import { green } from './bits';

const paint = (tint: number): Coat => ({ tex: 'plain', tint, solid: false, cell: 9 });

/**
 * In a room's `live`: the post at `at`, and whoever comes by the shuttle gets off at `off`, looking along `yaw`.
 * Put the post where one looks, a step to the side of the way on. Nothing at all before `#treadler`.
 */
export function shuttleStop(r: Room, at: P3, off: P3, yaw: number) {
  if (!r.flag('#treadler')) return;
  // While a room is being made, `game.area` is its own.
  r.game.area.spawns.shuttle = { pos: r.p(off[0], off[1] + 0.1, off[2]), yaw };
  const { game, m } = r,
    post = m.part(() => {
      m.box(0, 0, 0, 0.44, 0.12, 0.44, { ...paint(0x5a544c), solid: 'metal' }, 'b');
      m.box(0, 0, 0, 0.12, 2.5, 0.12, { ...paint(green), solid: 'wood' }, 'b');
      // A board cut like the shuttle, with its eye.
      const cut = (w: number, h: number) => [[-w, 0], [-w * 0.5, -h], [w * 0.5, -h], [w, 0], [w * 0.5, h], [-w * 0.5, h]].map(([x, y]) => [x, 2.24 + y]),
        flat = (w: number, h: number, z: number, tint: number) => {
          for (const s of [-1, 1]) m.poly(cut(w, h).map(([x, y]) => [s * x, y, s * z] as P), paint(tint));
        };
      const rim = cut(0.78, 0.22);
      rim.forEach(([x, y], i) => {
        const [X, Y] = rim[(i + 1) % 6];
        m.poly([[x, y, 0.09], [x, y, -0.09], [X, Y, -0.09], [X, Y, 0.09]], paint(green));
      });
      flat(0.78, 0.22, 0.09, green);
      flat(0.7, 0.17, 0.094, 0xcdc09e);
      flat(0.32, 0.07, 0.098, 0x4a4038);
      m.bar([0, 1.62, 0], [0.44, 1.62, 0], 0.026, paint(0x5a544c), 5);
    }, true),
    // Its mouth down, hung from the arm.
    bell = m.part(() => {
      m.lathe(0, -0.3, 0, [[0, 0.15], [0.05, 0.12], [0.17, 0.085], [0.23, 0.02]], 9, paint(0xc69a44));
      m.bar([0, -0.08, 0], [0, 0, 0], 0.02, paint(0xb08a48), 3);
      m.bar([0, -0.26, 0], [0, -0.58, 0], 0.013, paint(0xcdc09e), 3);
    });
  m.place(post, ...at, yaw);
  m.place(bell, at[0] + Math.cos(yaw) * 0.4, at[1] + 1.6, at[2] - Math.sin(yaw) * 0.4, yaw);
  let rung = 0;
  const e: Entity = {
    ...thing('bell-pull', new T.Object3D(), ['interact'], r.p(...at)),
    radius: 0.4,
    height: 2.6,
    interact: {
      label: 'Ring for the shuttle',
      radius: 1.7,
      ready: () => !rung,
      use: () => {
        rung = 1;
        game.sound.play('shuttle.arrive', e.pos);
        void game.go('world', 'selvage.berth:shuttle', { seconds: 1.4 }).then(() => (rung = 0));
      },
    },
    scan: () => ({ id: 'se-stop', kind: 'stop', title: 'Shuttle Stop', sort: 'IN SERVICE', tone: 'use' as const, text: 'A post, a bell, and a patch of ground worn by feet that gave up and walked.' }),
    update(dt: number) {
      if (rung) rung += dt;
      bell.node.rotation.z = rung ? Math.sin(rung * 13) * 0.6 * Math.exp(1 - rung) : 0;
    },
  };
  r.add(e);
}
