/**
 * The shuttle's post at one of its stops (the shuttle itself is ./shuttle.ts). A file of its own: five other regions call it, and none of them
 * should have to fetch the Berth for that.
 */
import * as T from 'three';
import type { Coat, P } from '../../../areas/mason';
import { thing } from '../../../game/registry';
import { directorOf } from '../../../story/scenes';
import type { Stage } from '../../../story/director';
import type { Area, Entity, Game } from '../../../game/types';
import type { P3, Room } from '../../types';
import { green } from './bits';

const paint = (tint: number): Coat => ({ tex: 'plain', tint, solid: false, cell: 9 });

/** The view out of the car belongs to the room it has reached. Only live stops have one. */
export const arrivals = new WeakMap<Area, (s: Stage) => number>();

/** Start the room with the bell, not with the blackout. Even a skipped ride keeps moving until the far end is ready. */
export function journey(game: Game, to: string, depart: (s: Stage) => number) {
  const world = game.world!;
  void directorOf(game).play(async (s) => {
    world.expect(to);
    s.finally(() => world.expect(null));
    const duration = depart(s);
    await s.wait(duration);
    if (!world.sites.get(to)?.ready) {
      await new Promise<void>((resolve) => {
        const end = s.every((_, t) => {
          if (world.sites.get(to)?.ready || t > 60) {
            end();
            resolve();
          }
        });
      });
    }
    let land = 0;
    const off = game.bus.on('area', () => {
      off();
      land = arrivals.get(s.game.area)?.(s) ?? 0;
      // A skipped departure can still have a shot. Hand back from the new room's
      // camera, or the director would fly all the way from the last window.
      if (!land) {
        const c = s.game.camera;
        void s.shot(c.position, c.getWorldDirection(new T.Vector3()).multiplyScalar(6).add(c.position), { fov: c.fov });
      }
    });
    s.finally(off);
    if (await s.game.go('world', to + ':shuttle', { seconds: 0.16, patience: 0, quiet: true })) {
      await s.wait(land);
      game.save.flags['shuttle.ridden'] = 1;
    }
  }, { travels: true, bare: !game.save.flags['shuttle.ridden'] });
}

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
      m.bar([0, 1.62, 0], [0.49, 1.62, 0], 0.044, paint(0x5a544c), 5);
      m.bar([0, 1.29, 0], [0.31, 1.62, 0], 0.029, paint(0x5a544c), 5);
    }, true),
    // Its mouth down, hung from the arm.
    bell = m.part(() => {
      m.lathe(0, -0.3, 0, [[0, 0.21], [0.04, 0.21], [0.09, 0.15], [0.23, 0.11], [0.27, 0.04]], 10, { ...paint(0xeeb451), glow: 0.45 });
      m.bar([0, -0.08, 0], [0, 0, 0], 0.02, paint(0xb08a48), 3);
      m.bar([0, -0.26, 0], [0, -0.58, 0], 0.023, paint(0xffdda1), 5);
      m.bar([-0.15, -0.58, 0], [0.15, -0.58, 0], 0.053, { ...paint(0xe45a36), glow: 0.45 }, 7);
    });
  m.place(post, ...at, yaw);
  m.place(bell, at[0] + Math.cos(yaw) * 0.4, at[1] + 1.6, at[2] - Math.sin(yaw) * 0.4, yaw);
  // Looking out through the open side. The green cheeks slip past the landing, then we step
  // through the gap. Only the near wall of the car is needed, even on the narrowest platform.
  const window = m.part(() => {
    const oak = paint(0xad774b), trim = { ...paint(0xffcf86), glow: 0.32 };
    for (const side of [-1, 1]) {
      m.box(side * 1.08, 0, 0, 0.76, 0.86, 0.11, paint(green));
      m.box(side * 1.08, 0.86, 0, 0.8, 0.07, 0.17, trim);
      m.box(side * 0.72, 0, 0, 0.09, 2.34, 0.12, oak);
      m.bar([side * 0.72, 1, -0.1], [side * 0.72, 1.48, -0.1], 0.025, trim, 6);
      for (const y of [1, 1.48]) m.bar([side * 0.72, y, -0.1], [side * 0.72, y, 0], 0.03, trim, 5);
    }
    m.box(0, 2.26, 0, 3.2, 0.16, 0.28, paint(0xb0553c));
    m.box(0, -0.12, -0.84, 3.2, 0.14, 2.1, oak);
  });
  m.place(window, ...off, yaw);
  window.node.visible = false;
  window.skin.uniforms.uThin.value = 0;
  arrivals.set(game.area, (s) => {
    if (s.skipped) return 0;
    const along = new T.Vector3(Math.sin(yaw), 0, Math.cos(yaw)),
      side = new T.Vector3(along.z, 0, -along.x),
      base = r.p(...off),
      // The Mixing Floor has a wall on the usual approach. Enter from the arches instead.
      direction = r.id === 'dye.mixing' ? -1 : 1;
    game.sound.play('shuttle.arrive', e.pos);
    const view = (t: number) => {
      const run = Math.max(0, 1 - t / 1.15) ** 2,
        step = T.MathUtils.smoothstep(t, 1, 1.65),
        sill = base.clone().addScaledVector(side, -direction * 2.9 * run).addScaledVector(along, 0.98);
      sill.y += 0.5 * run;
      window.node.position.copy(sill);
      window.node.visible = step < 0.9;
      const eye = sill.clone().addScaledVector(along, -1.28 + step * 1.58);
      eye.y += 1.49 - 0.14 * step;
      const look = eye.clone().addScaledVector(along, 5).addScaledVector(side, direction * 0.95 * (1 - step));
      look.y -= 0.46;
      void s.shot(eye, look, { fov: 72 });
    };
    game.player.node.visible = false;
    s.finally(() => (game.player.node.visible = true));
    view(0);
    s.every((_, t) => view(t));
    s.finally(() => (window.node.visible = false));
    return 1.6;
  });
  let rung = 0;
  const e: Entity = {
    ...thing('bell-pull', new T.Object3D(), ['interact'], r.p(...at)),
    radius: 0.4,
    height: 1.52,
    interact: {
      label: 'Ring for the shuttle to the Berth',
      radius: 2.95,
      ready: () => !rung,
      use: () => {
        journey(game, 'selvage.berth', (s) => {
          rung = 1;
          game.sound.play('shuttle.arrive', e.pos);
          s.finally(() => (rung = 0));
          return 1.3;
        });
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
