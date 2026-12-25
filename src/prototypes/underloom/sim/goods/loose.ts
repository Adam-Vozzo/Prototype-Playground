/** Things you can pick up and throw: crate, jars, spark bulb, bobbin, lint. */
import * as T from 'three';
import type { Entity, Game, Hit, V3 } from '../../game/types';
import type { Loom } from '../../game/game';
import { Mover } from '../../game/solids';
import { Skin } from '../../look/materials';
import { burning, discharge, puddle, splash } from '../elements';
import type { PropOptions } from '../props';
import { Body, type BodySpec } from './body';
import { card, dress, goods, main, type Goods } from './base';
import { shape, type Carve, type Finish } from './carve';
import { shards } from './shards';
import { pickup } from './pickup';

export interface Loose extends Goods {
  body: Body;
}
function loose(game: Game, kind: string, visual: T.Object3D, skin: Skin, at: V3, opts: PropOptions, spec: BodySpec, more: Partial<Goods>): Loose {
  const e = goods(game, kind, visual, skin, at, opts) as Loose;
  Object.assign(e, { carry: true, pogo: true }, more);
  e.body = new Body(e, spec);
  e.update = (dt) => {
    e.body.step(dt, game);
    e.lit(dt);
  };
  return game.things.add(e);
}
const knockBack = (e: Loose, game: Game, hit: Hit) => {
  e.skin.flash(0.6);
  e.body.push(hit);
  e.body.clatter(game, 3);
  return 'hurt' as const;
};

/* ---- crate ---- */
const crateShape = (c: Carve, size: number, color: number) => {
  const s = size / 2,
    b = size * 0.085,
    wood: Finish = { tile: 'crate', tint: color, fit: true },
    lid: Finish = { tile: 'crateLid', tint: color, fit: true },
    post: Finish = { tile: 'wood', tint: color, shade: 0.8 },
    strap: Finish = { tile: 'iron', tint: 0x8a5440 };
  c.box(0, -s + b * 0.5, 0, size - b, size - b, size - b, wood, { t: lid, b: lid });
  // Battens stand proud of the boards and make the edge.
  for (const x of [-1, 1])
    for (const z of [-1, 1]) {
      c.box(x * (s - b / 2), -s, z * (s - b / 2), b, size, b, post);
      for (const y of [-s + 0.002, s - b * 0.75])
        for (const k of [0, 1]) {
          const w = b * 1.25;
          c.box(k ? x * (s - size * 0.12) : x * (s - w / 2 + 0.008), y, k ? z * (s - w / 2 + 0.008) : z * (s - size * 0.12), k ? size * 0.2 : w, b * 0.7, k ? w : size * 0.2, strap);
        }
    }
  for (const z of [-1, 1])
    for (const y of [-s, s - b]) c.box(0, y, z * (s - b / 2), size - b * 2, b, b, post);
  for (const x of [-1, 1])
    for (const y of [-s, s - b]) c.box(x * (s - b / 2), y, 0, b, b, size - b * 2, post);
  // Rope handles, one of them longer.
  for (const x of [-1, 1]) c.wire([[x * (s - 0.01), 0.06, -0.12], [x * (s + 0.045), -0.02 - (x > 0 ? 0.05 : 0), -0.06], [x * (s + 0.045), -0.02 - (x > 0 ? 0.05 : 0), 0.06], [x * (s - 0.01), 0.06, 0.12]], 0.014, { tile: 'rope', tint: 0xb8a888 }, 4);
  c.shade((_x, y) => 0.7 + 0.3 * Math.min(1, (y + s) / (size * 0.45)));
  c.warp((p) => {
    p.x += (p.y + s) * 0.025 * (p.z > 0 ? 1 : -0.4);
    p.z += (p.y + s) * 0.018 * (p.x > 0 ? -1 : 1);
  });
};
export function crate(game: Game, at: V3, opts: PropOptions): Entity {
  const size = 0.72 * (opts.size ?? 1),
    color = main(opts, 0xc4a680),
    skin = new Skin(),
    node = dress(shape(`crate:${size}:${color}`, (c) => crateShape(c, size, color)), skin);
  let hp = 2;
  const e: Loose = loose(game, 'crate', node, skin, at, opts, { form: 'box', half: [size / 2, size / 2, size / 2], bounce: 0.12, loud: 1.5, sound: 'step-wood', knock: (v) => v > (e.traits!.fragile ?? 99) && (smash(), true) }, {
    radius: size * 0.55,
    height: size,
    mass: 12 * (opts.size ?? 1) ** 3,
    traits: { flammable: 11, fragile: 15, buoyant: true, soft: true },
    blaze: size * 1.3,
    hit(hit, g) {
      if (hit.kind === 'shock' || hit.kind === 'burn') return 'none';
      if (hit.kind === 'pin') return knockBack(e, g, { ...hit, knock: hit.knock * 0.4 });
      hp -= hit.damage >= 8 || hit.kind === 'beat' || hit.kind === 'slam' ? 2 : 1;
      if (hp <= 0) return smash(hit), 'dead';
      return knockBack(e, g, { ...hit, knock: Math.min(hit.knock, 6) });
    },
    burnt: () => smash(),
    scan: () =>
      card('crate', 'Tea-Chest', 'GOODS', 'use', 'Pine boards, iron straps, a hook stencilled on the side. Whatever it was packed for has been delivered, and the chest has not been told.', ['Weight: 12', 'Floats', 'Burns: slowly', 'Holds: your weight']),
  });
  e.body.mover = game.solids.addMover(new Mover(node, new T.BoxGeometry(size, size, size), 'wood'));
  e.body.mover.solid = false;
  function smash(hit?: Hit) {
    if (e.gone) return;
    e.gone = true;
    const mid = e.pos.clone().setY(e.pos.y + size / 2);
    shards(game).burst(mid, hit ? hit.dir.clone().multiplyScalar(6) : e.vel, [color, 0x6a5641, 0xb49a78], 16, 0.13 * size, 3.4);
    game.fx.burst('dust', mid, { count: 12 });
    game.sound.play('land-hard', mid);
    game.bus.emit('noise', { at: mid, radius: 12, source: e, kind: 'smash' });
    game.bus.emit('break', { what: e, at: mid });
    if (!burning(e)) for (let i = 0; i < 2; i++) pickup(game, 'lint', mid, 1 + ((Math.random() * 2) | 0));
  }
  const dispose = e.dispose!;
  e.dispose = () => {
    if (e.body.mover) game.solids.removeMover(e.body.mover);
    dispose();
  };
  return e;
}

/* ---- jars ---- */
const oilShape = (c: Carve, k: number, color: number) => {
  const glaze: Finish = { tile: 'glaze', tint: color },
    clay: Finish = { tile: 'clay', tint: 0xb99a76 };
  const h = -0.21 * k;
  c.lathe(0, h, 0, [[0, 0.105 * k], [0.05 * k, 0.165 * k, glaze, 0.7], [0.17 * k, 0.2 * k, glaze], [0.27 * k, 0.185 * k, glaze], [0.325 * k, 0.1 * k, glaze], [0.34 * k, 0.062 * k, glaze]], 9, clay, { spin: 0.2 });
  c.lathe(0, h, 0, [[0.34 * k, 0.062 * k], [0.36 * k, 0.085 * k], [0.385 * k, 0.085 * k]], 8, clay);
  // Rag stopper, leaning, and a sling of rope round the shoulder.
  c.at(0, h + 0.38 * k, 0, 0.16, 0.5, 0.2, () => c.lathe(0, 0, 0, [[0, 0.055 * k], [0.035 * k, 0.05 * k], [0.06 * k, 0.085 * k], [0.1 * k, 0.025 * k]], 6, { tile: 'sack', tint: 0xd8ccb0, grain: 60 }));
  c.lathe(0, h, 0, [[0.283 * k, 0.168 * k], [0.3 * k, 0.163 * k], [0.318 * k, 0.118 * k]], 9, { tile: 'rope', tint: 0xb8a37c }, { wrap: 4, caps: false, spin: 0.2 });
  c.shade((_x, y) => 0.68 + 0.32 * Math.min(1, (y - h) / (0.16 * k)));
};
const waterShape = (c: Carve, k: number, color: number) => {
  const glaze: Finish = { tile: 'glaze', tint: color },
    clay: Finish = { tile: 'clay', tint: 0xcab994 };
  const h = -0.27 * k;
  c.lathe(0, h, 0, [[0, 0.075 * k], [0.03 * k, 0.07 * k, clay], [0.15 * k, 0.135 * k, glaze, 0.8], [0.29 * k, 0.15 * k, glaze], [0.37 * k, 0.095 * k, glaze], [0.44 * k, 0.062 * k, glaze]], 8, clay);
  c.lathe(0, h, 0, [[0.44 * k, 0.062 * k], [0.5 * k, 0.062 * k], [0.53 * k, 0.088 * k], [0.545 * k, 0.07 * k]], 8, clay);
  c.disc(0, h + 0.53 * k, 0, 0.05 * k, 8, { tile: 'bulb', tint: 0x3a5a5c });
  for (const s of [-1, 1])
    c.wire([[s * 0.06 * k, h + 0.47 * k, 0], [s * 0.15 * k, h + 0.48 * k, 0], [s * 0.175 * k, h + 0.41 * k, 0], [s * 0.115 * k, h + 0.35 * k, 0]], 0.017 * k, clay, 4);
  c.shade((_x, y) => 0.68 + 0.32 * Math.min(1, (y - h) / (0.2 * k)));
};
export function jar(game: Game, kind: 'oil' | 'water', at: V3, opts: PropOptions): Entity {
  const k = (opts.size ?? 1) * 1.15,
    oil = kind === 'oil',
    color = main(opts, oil ? 0xa9713a : 0x5f8f92),
    skin = new Skin(),
    half: [number, number, number] = oil ? [0.2 * k, 0.21 * k, 0.2 * k] : [0.15 * k, 0.27 * k, 0.15 * k];
  const e: Loose = loose(
    game,
    kind,
    dress(shape(`${kind}:${k}:${color}`, (c) => (oil ? oilShape : waterShape)(c, k, color)), skin),
    skin,
    at,
    opts,
    { form: 'round', half, bounce: 0.2, loud: 1.4, sound: 'step-stone', knock: (v) => v > e.traits!.fragile! && (spill(), true) },
    {
      radius: half[0],
      height: half[1] * 2,
      mass: 3,
      traits: oil ? { flammable: 0.6, fragile: 5.5 } : { fragile: 5.5 },
      hit(hit) {
        if (hit.kind === 'shock' && !oil) return 'none';
        spill(hit);
        return 'dead';
      },
      // An oil jar in a fire holds for half a second.
      burnt: () => spill(undefined, true),
      scan: () =>
        oil
          ? card('oil', 'Lamp Oil', 'GOODS · FLAMMABLE', 'use', 'A squat jar with a rag for a stopper. Pressed from something that glowed in life and is still sulking about it.', ['Breaks when thrown', 'Spreads: 1.6 m', 'Wants: a spark'])
          : card('water', 'Rainwater', 'GOODS', 'use', 'Two handles, one owner, blue glaze to the shoulder. It has not rained on this storey, so somebody must have carried the rain.', ['Breaks when thrown', 'Puts out: fire', 'Carries: a shock']),
    },
  );
  function spill(hit?: Hit, lit = false) {
    if (e.gone) return;
    e.gone = true;
    const mid = e.pos.clone().setY(e.pos.y + half[1]);
    shards(game).burst(mid, hit ? hit.dir.clone().multiplyScalar(5) : e.vel, [color, 0xc0a584, color], 13, 0.075 * k, 1.3);
    game.fx.burst('splash', mid, { count: 16, color: oil ? 0x8a6430 : 0xa9c6c2 });
    game.sound.play('jar-break', mid);
    game.bus.emit('noise', { at: mid, radius: 13, source: e, kind: 'smash' });
    game.bus.emit('break', { what: e, at: mid });
    const h = game.solids.ray(mid, new T.Vector3(0, -1, 0), 6);
    const pool = h ? puddle(game, h.point, 1.6 * Math.sqrt(k), kind) : null;
    if (!oil) splash(game, mid, 1.9, 'wet', 1, e);
    else if (pool && (lit || hit?.element === 'heat')) pool.matter!.heat = 1;
  }
  return e;
}

/* ---- spark bulb ---- */
const sparkShape = (c: Carve, k: number, color: number) => {
  const brass: Finish = { tile: 'brass', tint: color },
    h = -0.2 * k;
  c.lathe(0, h, 0, [[0.09 * k, 0.07 * k], [0.13 * k, 0.12 * k], [0.21 * k, 0.15 * k], [0.29 * k, 0.12 * k], [0.36 * k, 0.045 * k], [0.4 * k, 0.012 * k]], 8, { tile: 'bulb', glow: true }, { caps: false });
  c.lathe(0, h, 0, [[0, 0.06 * k], [0.02 * k, 0.085 * k], [0.045 * k, 0.07 * k], [0.06 * k, 0.085 * k], [0.085 * k, 0.07 * k], [0.1 * k, 0.09 * k], [0.12 * k, 0.09 * k]], 8, brass);
  // Two claws hold the glass, like a stone in a ring.
  for (const s of [-1, 1]) c.wire([[s * 0.085 * k, h + 0.11 * k, 0], [s * 0.165 * k, h + 0.19 * k, 0], [s * 0.15 * k, h + 0.29 * k, 0], [s * 0.1 * k, h + 0.33 * k, 0]], 0.012 * k, brass, 4);
};
export function spark(game: Game, at: V3, opts: PropOptions): Entity {
  const k = opts.size ?? 1,
    color = main(opts, 0xb08a4e),
    skin = new Skin(),
    loom = game as Loom;
  const lamp = loom.light.lamp(at, 0xa8f0d8, 3.2, 0.5);
  const e: Loose = loose(
    game,
    'spark',
    dress(shape(`spark:${k}:${color}`, (c) => sparkShape(c, k, color)), skin),
    skin,
    at,
    opts,
    { form: 'round', half: [0.15 * k, 0.2 * k, 0.15 * k], bounce: 0.3, loud: 1.1, sound: 'clink', knock: (v) => v > e.traits!.fragile! && (pop(), true) },
    {
      radius: 0.16 * k,
      height: 0.4 * k,
      mass: 1.4,
      traits: { fragile: 5, conductive: true },
      hit(hit) {
        pop(hit.from, hit.dir.clone().multiplyScalar(5));
        return 'dead';
      },
      scan: () => card('spark', 'Spark Bulb', 'GOODS · CHARGED', 'use', 'A coil in green glass, screwed into a brass cap that fits nothing else. The coil is not hot. It is only very interested in you.', ['Breaks when thrown', 'Leaps to: metal, the wet', 'Range: 4 m']),
    },
  );
  const step = e.update;
  e.update = (dt, g) => {
    step(dt, g);
    lamp.at.set(e.pos.x, e.pos.y + 0.25, e.pos.z);
    lamp.power = 0.42 + 0.14 * Math.sin(g.time * 3.1 + e.id) + (Math.sin(g.time * 23 + e.id * 3) > 0.93 ? 0.4 : 0);
  };
  function pop(by: Entity | null = e.body.thrower, push: V3 = e.vel) {
    if (e.gone) return;
    e.gone = true;
    const mid = e.pos.clone().setY(e.pos.y + 0.2 * k);
    shards(game).burst(mid, push, [0x9fc4a8, 0xc8e0bc, color], 10, 0.05 * k, 1.2);
    game.bus.emit('noise', { at: mid, radius: 14, source: e, kind: 'smash' });
    game.bus.emit('break', { what: e, at: mid });
    discharge(game, mid, 1, by);
  }
  const dispose = e.dispose!;
  e.dispose = () => {
    const i = loom.light.lamps.indexOf(lamp);
    if (i >= 0) loom.light.lamps.splice(i, 1);
    dispose();
  };
  return e;
}

/* ---- bobbin ---- */
export const bobbinShape = (c: Carve, k: number, color: number) => {
  const wood: Finish = { tile: 'wood', tint: 0xb08e68 },
    thread: Finish = { tile: 'wound', tint: color },
    h = -0.24 * k;
  c.lathe(0, h, 0, [[0, 0.2 * k], [0.035 * k, 0.21 * k], [0.06 * k, 0.19 * k], [0.075 * k, 0.09 * k]], 10, wood);
  c.lathe(0, h, 0, [[0.07 * k, 0.15 * k, thread, 0.65], [0.12 * k, 0.172 * k, thread], [0.24 * k, 0.178 * k, thread], [0.35 * k, 0.168 * k, thread], [0.41 * k, 0.145 * k, thread, 0.65]], 10, thread, { caps: false, wrap: 2 });
  c.lathe(0, h, 0, [[0.405 * k, 0.09 * k], [0.42 * k, 0.19 * k], [0.445 * k, 0.21 * k], [0.48 * k, 0.2 * k]], 10, wood);
  for (const y of [h - 0.002, h + 0.482 * k]) c.disc(0, y, 0, 0.05 * k, 6, { tile: 'iron', tint: 0x1c1814 }, y < 0);
  // A loose end.
  c.wire([[0.17 * k, h + 0.3 * k, 0.02], [0.21 * k, h + 0.24 * k, 0.06], [0.2 * k, h + 0.12 * k, 0.1]], 0.006 * k, thread, 3);
};
const threadColors = [0x8f3f42, 0x4f7f76, 0xa39a86, 0x6a5a72];
export function bobbin(game: Game, at: V3, opts: PropOptions): Entity {
  const k = opts.size ?? 1,
    // The same bobbin has the same thread every time you come back to it.
    color = main(opts, threadColors[Math.abs(Math.round(at.x * 7 + at.z * 13)) % threadColors.length]),
    skin = new Skin();
  const e: Loose = loose(
    game,
    'bobbin',
    dress(shape(`bobbin:${k}:${color}`, (c) => bobbinShape(c, k, color)), skin),
    skin,
    at,
    opts,
    { form: 'round', half: [0.21 * k, 0.24 * k, 0.21 * k], bounce: 0.45, loud: 2.1, sound: 'step-wood', rolls: true },
    {
      radius: 0.22 * k,
      height: 0.42 * k,
      mass: 1.6 * k,
      traits: { flammable: 5, buoyant: true },
      hit: (hit, g) => (hit.kind === 'shock' || hit.kind === 'burn' ? 'none' : knockBack(e, g, hit)),
      scan: () => card('bobbin', 'Street Bobbin', 'GOODS', 'use', 'Beech, a hand high, wound with whatever colour was going. It rolls toward trouble, and trouble turns round to look.', ['Rolls', 'Heard from: 14 m', 'Good for: sending someone the wrong way']),
    },
  );
  let rattle = 0;
  const step = e.update;
  e.update = (dt, g) => {
    step(dt, g);
    // It talks the whole way down the street.
    const v = Math.hypot(e.vel.x, e.vel.z);
    if (e.body.grounded && !e.carriedBy && v > 1.2 && (rattle -= dt * v) < 0) {
      rattle = 1.9;
      g.sound.play('step-wood', e.pos, { gain: Math.min(0.6, v / 9), pitch: 1.3 });
      g.bus.emit('noise', { at: e.pos.clone(), radius: Math.min(14, 5 + v), source: e, kind: 'rattle' });
    }
  };
  return e;
}

/* ---- lint ---- */
const lintShape = (c: Carve, k: number, color: number) => {
  const f: Finish = { tile: 'fluff', tint: color, fit: true };
  // A soft lump, with flyaway ends on cards round it.
  c.lathe(0.01, -0.16 * k, 0, [[0, 0.05 * k], [0.05 * k, 0.1 * k], [0.12 * k, 0.1 * k], [0.18 * k, 0.05 * k]], 6, { tile: 'wool', tint: color });
  for (let i = 0; i < 4; i++) c.card(0, -0.19 * k, 0, (0.5 - 0.04 * i) * k, (0.44 - 0.03 * (i % 2)) * k, (i * Math.PI) / 4 + 0.2, f);
  c.at(0, 0, 0, -1.2, 0.4, 0, () => c.card(0, -0.21 * k, 0, 0.44 * k, 0.42 * k, 0, f));
  c.shade((_x, y) => 0.72 + 0.28 * Math.min(1, (y + 0.17 * k) / (0.2 * k)));
};
export function lint(game: Game, at: V3, opts: PropOptions): Entity {
  const k = (opts.size ?? 1) * 1.05,
    color = main(opts, 0xe2d8c0),
    skin = new Skin();
  let mouthfuls = 3;
  const e: Loose = loose(
    game,
    'lint',
    dress(shape(`lint:${k}:${color}`, (c) => lintShape(c, k, color)), skin),
    skin,
    at,
    opts,
    { form: 'ball', half: [0.17 * k, 0.17 * k, 0.17 * k], bounce: 0.1, loud: 0, sound: 'step-cloth' },
    {
      radius: 0.18 * k,
      height: 0.34 * k,
      mass: 0.3,
      traits: { flammable: 1.6, buoyant: true, soft: true },
      blaze: 0.7 * k,
      nourish: 0,
      bite(g) {
        if (mouthfuls <= 0) return false;
        mouthfuls--;
        g.fx.burst('lint', e.pos, { count: 3 });
        if (!mouthfuls) e.gone = true;
        return true;
      },
      hit(hit, g) {
        if (hit.kind === 'shock' || hit.kind === 'burn') return 'none';
        g.fx.burst('lint', e.pos, { count: 6 });
        e.body.push({ ...hit, knock: hit.knock * 0.5 });
        return 'none';
      },
      scan: () => card('lint', 'Lint Tuft', 'FORAGE · NIB FOOD', 'alive', 'What cloth sheds when nobody is looking. Nibs graze it in circles, and leave the middle for somebody.', ['Eaten by: Nibs', 'Burns: at once', 'To you: tastes of coats']),
    },
  );
  e.tags.add('food');
  // Thistledown falls slower than a crate.
  const step = e.update;
  e.update = (dt, g) => {
    if (!e.carriedBy && !e.body.grounded && !e.body.asleep) e.vel.multiplyScalar(Math.exp(-dt * 3.2)).y += 16 * dt;
    step(dt, g);
    e.node.scale.setScalar(Math.max(0.35, (mouthfuls + 1) / 4));
  };
  return e;
}
