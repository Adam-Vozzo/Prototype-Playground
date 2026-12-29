/**
 * The shuttle's post at one of its stops (the shuttle itself is ./shuttle.ts). A file of its own: five other regions call it, and none of them
 * should have to fetch the Berth for that.
 */
import * as T from 'three';
import { Mason, type Coat, type P } from '../../../areas/mason';
import { thing } from '../../../game/registry';
import { hookRide } from '../../../fate/back';
import { now } from '../../../story/now';
import { directorOf } from '../../../story/scenes';
import type { Stage } from '../../../story/director';
import type { Area, Entity, Game } from '../../../game/types';
import type { P3, Room } from '../../types';
import { green, iron, timber } from './bits';
import { brass, cabin, cradle, dialFace, handle, pointer } from './car';
import { recipe, sheet } from '../../../look/paint';
import { beam, deco, sign, tube } from './kit';
import { released, timetable } from './timetable';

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

/** The enamel boards use the painted lettering of the parcels in the Larder. */
export function board(name: string) {
  const tex = 'shuttle-' + name;
  recipe(tex, () => sheet(256, 72, (c, rand) => {
    c.fillStyle = '#1e423c';
    c.fillRect(0, 0, 256, 72);
    c.strokeStyle = '#cec399';
    c.lineWidth = 2;
    c.strokeRect(5, 5, 246, 62);
    c.fillStyle = '#fff2cd';
    c.font = 'bold 26px Georgia, serif';
    c.textAlign = 'center';
    c.fillText(name.replace(/^The /, '').toUpperCase(), 128, 56, 224);
    // A wound bobbin between the two points, the colour of the straps in the car.
    c.beginPath();
    c.moveTo(63, 18);
    for (const [x, y] of [[97, 10], [159, 10], [193, 18], [159, 26], [97, 26]]) c.lineTo(x, y);
    c.fill();
    c.fillStyle = '#693d30';
    c.fillRect(95, 13, 66, 10);
    c.fillStyle = '#dc6336';
    for (let i = 0; i < 9; i++) c.fillRect(102 + i * 6, 12, 5, 12);
    for (const x of [11, 245]) for (const y of [11, 61]) {
      c.fillStyle = '#af8863';
      c.fillRect(x - 2, y - 2, 4, 4);
    }
    c.fillStyle = '#cab69768';
    for (let i = 0; i < 65; i++) c.fillRect(rand() * 256, rand() ** 4 * 72, 1 + rand() * 3, 1);
  }));
  return tex;
}

/** A call point on the edge of the way, with the carriage alongside. The last four
 * coordinates are the car floor and the heading of its rails. */
export function shuttleStop(r: Room, at: P3, off: P3, yaw: number, berth: [number, number, number, number]) {
  const open = () => timetable(r.flag).some((s) => s.room === r.id);
  if (!open()) {
    // This post may already be within sight of the place where a stay comes free.
    r.off(r.game.bus.on('flag', ({ flag }) => {
      if (released(flag) && open()) r.game.world?.retire(r.id);
    }));
    return;
  }
  const { game, m } = r,
    base = r.p(...off),
    origin = r.p(berth[0], berth[1], berth[2]),
    forward = new T.Vector3(Math.sin(berth[3]), 0, Math.cos(berth[3])),
    out = new T.Vector3(-forward.z, 0, forward.x),
    span = base.clone().sub(origin).dot(out),
    name = board(r.plan.name),
    wood: Coat = { ...timber, tint: 0x865432, cell: 9 },
    shoe = deco({ ...iron, tint: 0x544740, cell: 9 }),
    station = r.p(...at),
    // The board faces both the road and the carriage. Hang the bell on the road side.
    face = origin.clone().lerp(base.clone().addScaledVector(new T.Vector3(Math.sin(yaw), 0, Math.cos(yaw)), -3), 0.4).sub(station),
    turn = Math.atan2(face.x, face.z),
    arm = Math.cos(turn - berth[3]) > 0 ? -1 : 1,
    post = m.part(() => {
      m.box(0, -0.23, 0, 0.21, 2.98, 0.23, wood, 'b');
      m.box(0, -0.09, 0, 0.39, 0.16, 0.39, shoe, 'b');
      m.box(0, 0.06, 0, 0.26, 0.37, 0.28, shoe, 'tb');
      for (const h of [0.4, 1.72, 2.69]) m.box(0, h, 0, 0.29, 0.08, 0.31, brass);
      m.box(0, 2.08, 0, 2.1, 0.61, 0.26, deco(wood));
      for (const angle of [0, Math.PI]) sign(m, 0, 2.12, angle ? -0.108 : 0.108, 2, 0.54, angle, { tex: name, tint: 0xe8e4d6, glow: 0.18 });
      m.box(0, 2.68, 0, 2.22, 0.065, 0.36, shoe);
      m.box(arm * 0.38, 1.86, 0, 1.16, 0.12, 0.14, deco(wood));
      beam(m, [0, 1.36, 0], [arm * 0.52, 1.88, 0], 0.085, 0.1, shoe);
      m.bar([arm * 0.73, 1.9, 0], [arm * 0.73, 1.73, 0], 0.045, brass, 6);
    }, true),
    bell = m.part(() => {
      const bronze = { ...brass, tint: 0xd29b52, glow: 0.14 };
      m.lathe(0, -0.48, 0, [[0.02, 0.25], [0, 0.294], [0.043, 0.296], [0.09, 0.22], [0.22, 0.16], [0.36, 0.145], [0.41, 0.09], [0.43, 0.044]], 14, bronze, false);
      for (const [y, w] of [[-0.425, 0.275], [-0.18, 0.16]]) m.lathe(0, y, 0, [[0, w], [0.022, w]], 14, { ...brass, tint: 0xf2bd69 }, false);
      m.bar([0, 0, 0], [0, -0.54, 0], 0.035, shoe, 6);
      m.lathe(0, -0.62, 0, [[0, 0.04], [0.06, 0.095], [0.13, 0.07]], 8, brass);
      m.bar([0, -0.6, 0], [0, -1.26, 0], 0.034, deco({ tex: 'twist', tint: 0xe8c393 }), 7);
      m.lathe(0, -1.39, 0, [[0, 0.09], [0.085, 0.055], [0.12, 0.085], [0.18, 0.045]], 8, deco({ tex: 'cloth', tint: 0xc24629 }));
    });
  m.place(post, ...at, turn);
  m.place(bell, at[0] + arm * Math.cos(turn) * 0.73, at[1] + 1.75, at[2] - arm * Math.sin(turn) * 0.73, turn);
  const lift = r.id === 'thrums.fringe' || r.id === 'moth.moonroom' ? 0.52 : 0.98;
  post.skin.uniforms.uLift.value = bell.skin.uniforms.uLift.value = lift;
  game.area.spawns.shuttle = { pos: base.clone().setY(base.y + 0.1), yaw };

  // These sites can be awake for hours. Own the visiting train separately and put
  // its meshes, lights and collision away together as soon as it has gone.
  const end = r.id === 'harness.moorhead' || r.id === 'creel.counting' ? 1 : -1;
  function visit() {
    const works = new Mason(game.solids, game.light),
      car = works.part(() => {
        cabin(works);
        cradle(works);
        works.at(0.1, 0, -1.25, 0, () => dialFace(works, 5));
        works.at(0.1, 1.05, -1.25, 0, () => pointer(works));
        works.at(0.1, 0, 1.2, 0, () => handle(works));
      }, true),
      steps = works.part(() => {
        // The short gangway unfolds over the gap, or over the low guard of the vat gallery.
        const lip = r.id === 'dye.mixing' ? 4.24 : 1.52,
          length = span - 0.32,
          rise = origin.y - base.y,
          n = Math.max(1, Math.ceil(rise / 0.28));
        if (lip > 1.52) {
          works.box(-(lip + 1.5) / 2, -0.15, 0, lip - 1.5, 0.1, 1.48, wood);
          for (const a of [-0.62, 0.62]) beam(works, [-1.49, -0.2, a], [-lip, -0.2, a], 0.11, 0.16, shoe);
        }
        for (let i = 0; i < n; i++) {
          const width = (length - lip) / n;
          works.box(-lip - (i + 0.5) * width, -0.15 - rise * i / n, 0, width + 0.02, 0.09, 1.48, { ...wood, tint: 0xc49665 });
        }
        for (const a of [-0.62, 0.62]) beam(works, [-lip, -0.17, a], [-length, -rise - 0.08, a], 0.11, 0.16, shoe);
      }, true),
      way = works.part(() => {
        const reach = r.id === 'creel.counting' ? 9.1 : 10;
        for (const a of [-0.8, 0.8]) {
          beam(works, [a, -1.11, -end * 3.5], [a, -1.11, end * reach], 0.18, 0.24, shoe);
          beam(works, [a, -1, -end * 3.5], [a, -1, end * reach], 0.11, 0.03, brass);
        }
        for (let i = -4; i * 0.8 < reach; i++) {
          if (i !== 7) works.box(0, -1.41, end * i * 0.8, 2.58, 0.21, 0.35, deco(wood));
        }
        // A common timber across the rail ends, with the two shoes that stop the wheels.
        works.box(0, -1.27, -end * 3.4, 2.37, 0.23, 0.26, deco(wood));
        for (const x of [-0.8, 0.8]) works.box(x, -1.1, -end * 3.32, 0.29, 0.31, 0.32, shoe);
        const z = end * 5.6;
        works.box(0, -1.41, z, 3.74, 0.21, 0.41, shoe);
        const hoop: P[] = [[-1.66, -1.27, z]];
        for (let i = 0; i <= 12; i++) hoop.push([-1.66 * Math.cos(i * Math.PI / 12), 1.52 + 1.66 * Math.sin(i * Math.PI / 12), z]);
        hoop.push([1.66, -1.27, z]);
        tube(works, hoop, 0.11, deco({ ...iron, tint: green }), { n: 6 });
        // Beyond the edge of the road and above the vats the line is slung from above.
        if (r.id === 'thrums.fringe' || r.id === 'dye.mixing') {
          for (const a of [-0.8, 0.8]) beam(works, [a, -1.5, -end * 3.5], [a, -1.5, end * reach], 0.23, 0.24, deco(wood));
          for (const d of [-2.4, 5.6]) {
            works.box(0, -1.58, end * d, 3.92, 0.2, 0.27, shoe);
            for (const x of [-1.86, 1.86]) works.bar([x, -1.51, end * d], [x, r.id === 'dye.mixing' ? 9 : 38, end * d], 0.043, shoe, 6);
          }
        }
        works.lathe(0, 2.78, z, [[0, 0.1], [0.2, 0.155], [0.34, 0.06]], 8, { ...brass, tint: 0xffdd9b, glow: 0.72 });
      });
    m.group.add(works.group);
    works.place(car, origin.x, origin.y, origin.z, berth[3]);
    works.place(steps, origin.x, origin.y, origin.z, berth[3]);
    works.place(way, origin.x, origin.y, origin.z, berth[3]);
    steps.skin.uniforms.uLift.value = car.skin.uniforms.uLift.value = way.skin.uniforms.uLift.value = lift;
    steps.mover!.solid = car.mover!.solid = false;
    return {
      move(d: number, dt: number) {
        car.node.position.copy(origin).addScaledVector(forward, end * d);
        car.skin.uniforms.uFade.value = 1 - T.MathUtils.smoothstep(d, 2.8, 6);
        way.skin.uniforms.uFade.value = 1 - T.MathUtils.smoothstep(d, 4, 6);
        steps.skin.uniforms.uFade.value = 1 - T.MathUtils.smoothstep(d, 0, 0.25);
        steps.mover!.solid = car.mover!.solid = d === 0;
        works.lightParts(dt);
      },
      dispose() {
        game.solids.removeMover(car.mover!);
        game.solids.removeMover(steps.mover!);
        works.dispose();
      },
    };
  }
  let train: ReturnType<typeof visit> | null = null, stood = 0, rolling = 0, rung = 0;
  const clear = () => {
    train?.dispose();
    train = null;
    stood = rolling = 0;
  };
  r.onLeave(clear);
  r.off(clear);
  arrivals.set(game.area, (s) => {
    clear();
    train = visit();
    game.sound.play('shuttle.arrive', station);
    train.move(0, 1);
    if (s.skipped) return 0;
    game.player.node.visible = false;
    s.finally(() => (game.player.node.visible = true));
    const view = (dt: number, t: number) => {
      const run = 3.6 * Math.max(0, 1 - t / 1.06) ** 2,
        step = T.MathUtils.smoothstep(t, 0.86, 1.66),
        eye = origin.clone().addScaledVector(forward, end * (run + 0.55)).addScaledVector(out, span < 3.7 ? 0.18 : -0.43),
        look = station.clone().lerp(base, 0.28).addScaledVector(out, 0.68);
      train?.move(run, dt);
      eye.y += 1.44;
      eye.lerp(base.clone().add(new T.Vector3(0, 1.33, 0)), step);
      look.y += 1.51;
      look.lerp(base.clone().add(new T.Vector3(5 * Math.sin(yaw), 1, 5 * Math.cos(yaw))), step);
      void s.shot(eye, look, { fov: 76 });
    };
    view(1, 0);
    s.every(view);
    s.finally(() => train?.move(0, 1));
    return 1.6;
  });
  const e: Entity = {
    ...thing('bell-pull', new T.Object3D(), ['interact'], r.p(...at)),
    radius: 0.4,
    height: 1.52,
    interact: {
      get label() { return hookRide(now(game)) ? 'Ring for the shuttle to the last hook or the Berth' : 'Ring for the shuttle to the Berth'; },
      radius: 2.95,
      ready: () => !rung,
      use: async () => {
        const to = hookRide(now(game)) ? await game.ui.choose('The shuttle', [
          { id: 'reed.hook', label: 'To the last hook', detail: 'All seven are pulling the shuttle up to the Reed.' },
          { id: 'selvage.berth', label: 'To the Berth', detail: 'Go home to Selvage.' },
        ]) : 'selvage.berth';
        if (!to || rung) return;
        journey(game, to, (s) => {
          rung = 1;
          const distance = train ? 4.5 * rolling * rolling : 5.9;
          train ??= visit();
          s.every((dt, t) => train?.move(Math.max(0, 1 - t) ** 2 * distance, dt));
          game.sound.play('shuttle.arrive', e.pos);
          s.finally(() => (rung = 0));
          return 1.3;
        });
      },
    },
    scan: () => ({ id: 'se-stop', kind: 'stop', title: 'Shuttle Stop', sort: 'IN SERVICE', tone: 'use' as const, text: 'A post, a bell, and a patch of ground worn by feet that gave up and walked.' }),
    update(dt: number) {
      if (train && !game.director?.on && !rung) {
        stood += dt;
        // Don't take the floor out from under somebody who climbs straight back aboard.
        const local = game.player.pos.clone().sub(origin),
          across = local.dot(out),
          onBoard = Math.abs(local.dot(forward)) < 1.85 && across > -1.15 && across < span - 0.16 && local.y > base.y - origin.y - 0.1;
        if (rolling || (!onBoard && (stood > 2.55 || game.player.pos.distanceTo(base) > 1.55))) {
          rolling += dt;
          if (rolling > 1.16) clear();
          else train.move(4.5 * rolling * rolling, dt);
        } else train.move(0, dt);
      }
      if (rung) rung += dt;
      bell.node.rotation.z = rung ? Math.sin(rung * 13) * 0.6 * Math.exp(1 - rung) : 0;
    },
  };
  r.add(e);
}
