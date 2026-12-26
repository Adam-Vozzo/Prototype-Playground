/**
 * A plain arena in the Sampler for trying a boss: #/underloom?area=sampler&boss=snarl. A porch to start in, one door, walls, and
 * whatever the boss's own `yard` puts up. Dying puts you back in the porch. Not part of the game.
 */
import * as T from 'three';
import { Mason, type Coat } from '../areas/mason';
import { palettes } from '../areas/palettes';
import type { Loom } from '../game/game';
import type { Entity, V3 } from '../game/types';
import { setAir } from '../look/air';
import type { Mark, P3 } from '../world/types';
import { met } from '../world/need';
import type { Ring } from './fight';
import { boss, planOf, type BossId } from './index';

const wall: Coat = { tex: 'sm-wall', uv: 8, cell: 9 },
  slat: Coat = { tex: 'plank', tint: 0xb9a16c, cell: 9 };
const HALF = 22,
  HIGH = 24;

/** What the last arena wants done when it is taken down. */
let leaving: (() => void)[] = [];
/** `seen`: it has been met before. `over`: it has been beaten before, so what is there is what is left of it. */
export async function yard(g: Loom, id: BossId, seen = false, over = false) {
  const plan = await planOf(id);
  for (const f of leaving.splice(0)) f();
  g.things.clear(g.player);
  g.area.dispose?.();
  g.mason?.dispose();
  g.solids.clear();
  g.light.lamps = [];
  const pal = palettes[plan.palette];
  g.light.set(pal);
  setAir(pal);
  g.sky.set(pal);
  const m = (g.mason = new Mason(g.solids, g.light)),
    marks = new Map<string, Mark[]>();
  g.scene.add(m.group);
  // The porch is in the south wall, its door 2.6 m wide.
  for (const s of [-1, 1]) {
    m.box(s * (HALF + 0.5), 0, 0, 1, HIGH, HALF * 2 + 2, wall);
    m.box(s * (HALF / 2 + 0.9), 0, HALF + 0.5, HALF - 1, HIGH, 1, wall);
    m.box(s * 2.5, 0, HALF + 4, 1, 5, 6, wall);
  }
  m.box(0, 0, -HALF - 0.5, HALF * 2 + 2, HIGH, 1, wall);
  m.box(0, 3, HALF + 0.5, 3, HIGH - 3, 1, wall);
  m.box(0, 0, HALF + 7.5, 6, 5, 1, wall);
  plan.yard(m, (name, x, y, z, yaw = 0) => void marks.set(name, [...(marks.get(name) ?? []), { at: new T.Vector3(x, y, z), yaw }]));
  await m.finish();
  const door = m.place(m.part(() => m.box(0, 0, 0, 2.6, 3, 0.15, slat), true), 0, 3.05, HALF + 0.4),
    steps: ((dt: number) => void)[] = [],
    events: Record<string, 1> = over ? { [plan.flag]: 1 } : {},
    notes: Record<string, number> = seen ? { ['met.' + id]: 1 } : {};
  let shut = false,
    drop = 0;
  const { update: _u, dispose: _d, ...was } = g.area;
  g.area = {
    ...was,
    sheltered: true,
    calm: 480,
    floor: -14,
    stations: [{ id: 'porch', label: plan.name }],
    spawns: { ...was.spawns, porch: { pos: new T.Vector3(0, 0, HALF + 5), yaw: Math.PI } },
    bounds: new T.Box3(new T.Vector3(-HALF, -1, -HALF), new T.Vector3(HALF, HIGH, HALF)),
    update(dt) {
      const want = shut && g.player.pos.z < HALF - 0.5 ? 1 : 0;
      if (want && !drop) g.sound.play('door.shutter-down', door.node.position);
      drop += (want - drop) * (1 - Math.exp(-dt * 14));
      if (drop < 0.01) drop = 0;
      door.node.position.y = 3.05 * (1 - drop);
      for (const f of steps) f(dt);
    },
  };
  g.solids.tick(1 / 60);
  const ring: Ring = {
    id: 'yard',
    game: g,
    m,
    box: new T.Box3(new T.Vector3(-HALF, -2, -HALF), new T.Vector3(HALF, HIGH, HALF)),
    doors: { in: { at: [0, 0, HALF] as P3 } },
    p: (x, y, z) => new T.Vector3(x, y, z),
    has: (n) => marks.has(n),
    marks: (n) => {
      const list = marks.get(n);
      if (!list) throw new Error(`No mark called '${n}' in the yard`);
      return list;
    },
    mark: (n) => ring.marks(n)[0],
    add: <E extends Entity>(e: E) => g.things.add(e),
    every: (f) => void steps.push(f),
    onEnter() {},
    onLeave() {},
    off: (f) => void leaving.push(f),
    get: (k) => notes[k] ?? 0,
    set: (k, n = 1) => void (notes[k] = n),
    // Practice changes nothing for good.
    done(flag) {
      events[flag] = 1;
      g.bus.emit('flag', { flag });
    },
    flag: (flag) => !!events[flag],
    is: (need) => met(need, (t) => t[0] === '#' || g.player.has(t)),
    item: (_id: string, at: V3) => (g.fx.burst('notion', at), null),
    shut: (yes) => void (shut = yes),
  };
  const fight = await boss(ring, id);
  g.bus.emit('area', { id: 'sampler' });
  const { pos, yaw } = g.area.spawns.porch;
  g.player.place(pos, yaw);
  g.rigging.reset(g);
  return fight!;
}
