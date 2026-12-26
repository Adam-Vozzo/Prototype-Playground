/** Mushrooms: they glow a little, Tatters grow them in rows, and anybody can eat one. */
import * as T from 'three';
import type { Entity, Game, V3 } from '../game/types';
import { Skin } from '../look/materials';
import { Body } from '../sim/goods/body';
import { card, dress, goods, type Goods } from '../sim/goods/base';
import { shape } from '../sim/goods/carve';

/** Three to a clump, the tallest leaning. */
const clump = (glow: number) =>
  shape('mushroom', (c) => {
    const one = (x: number, z: number, h: number, r: number, lean: number) =>
      c.at(x, 0, z, lean * 0.6, x * 9, lean, () => {
        c.lathe(0, 0, 0, [[0, r * 0.42], [h * 0.3, r * 0.3], [h * 0.8, r * 0.24]], 6, { tile: 'wool', tint: 0xd9cbb0, grain: 60 }, { caps: false });
        c.lathe(0, h * 0.72, 0, [[0, r * 0.5], [-r * 0.12, r * 1.02], [r * 0.12, r * 1.06], [r * 0.5, r * 0.8], [r * 0.78, r * 0.36], [r * 0.86, 0.004]], 8, { tile: 'bun', tint: 0xd0693a });
        // The gills shine. It is not much of a light, but it is theirs.
        c.disc(0, h * 0.72 - r * 0.06, 0, r * 0.92, 8, { tile: 'notes', tint: 0xffa45c, glow: true, shade: glow }, true);
      });
    one(0, 0, 0.27, 0.1, 0.1);
    one(0.1, 0.05, 0.17, 0.065, -0.25);
    one(-0.07, 0.09, 0.13, 0.05, 0.3);
    c.shade((_x, y) => 0.7 + 0.3 * Math.min(1, y / 0.12));
  });

export interface Mushroom extends Goods {
  /** Still in the ground. */
  rooted: boolean;
  /** 0..1; fit to pick at 1. */
  grown: number;
}
/** One clump. `rooted` ones stand still until something picks them up, and are worth nothing until they are grown. */
export function mushroom(game: Game, at: V3, opts: { rooted?: boolean; grown?: number; yaw?: number } = {}): Mushroom {
  const skin = new Skin(),
    node = new T.Group(),
    look = dress(clump(1), skin);
  node.add(look);
  const e = goods(game, 'mushroom', node, skin, at, { yaw: opts.yaw ?? Math.random() * 6 }) as Mushroom;
  const body = new Body(e, { form: 'round', half: [0.12, 0.14, 0.12], bounce: 0.15, loud: 0.3, sound: 'step-cloth' });
  look.position.y = -0.14;
  Object.assign(e, { carry: true, radius: 0.16, height: 0.28, mass: 0.6, nourish: 1, rooted: !!opts.rooted, grown: opts.grown ?? 1, traits: { flammable: 5, buoyant: true, soft: true } });
  e.tags.add('food');
  let shown = -1;
  e.update = (dt) => {
    if (e.carriedBy) e.rooted = false;
    if (e.rooted) {
      if (e.grown < 1) e.grown = Math.min(1, e.grown + dt / 150);
      e.carry = e.grown >= 1;
      e.nourish = e.grown >= 1 ? 1 : 0;
      node.position.copy(e.pos);
      node.position.y += 0.14;
      node.rotation.y = e.yaw;
    } else {
      e.body = body;
      body.step(dt, game);
    }
    if (shown !== e.grown) look.scale.setScalar(0.3 + 0.7 * (shown = e.grown));
    e.lit(dt);
  };
  e.hit = (hit) => {
    if (hit.kind === 'shock') return 'none';
    e.rooted = false;
    if (hit.kind === 'burn' || hit.damage >= 2) {
      e.gone = true;
      game.fx.burst('lint', e.pos, { count: 8, color: 0xd0693a });
      return 'dead';
    }
    body.push(hit);
    return 'hurt';
  };
  e.scan = () => card('mushroom', 'Bed Mushroom', 'FOOD', 'alive', 'Grown in rows on wet felt, by its own light. It tastes of cupboards. Tatters pick the big one of each clump and leave the others to think about it.', ['Food: 1', 'Tatters: want it back']);
  return game.things.add(e);
}
/** A row of them, some way grown. What is picked comes up again. */
export function bed(game: Game, spots: V3[], rand: () => number = Math.random): Entity[] {
  return spots.map((at) => mushroom(game, at, { rooted: true, grown: 0.25 + rand() * 0.9, yaw: rand() * 6 }));
}
