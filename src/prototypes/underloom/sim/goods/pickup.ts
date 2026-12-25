/** Small things worth walking over: lint, a stitch, supper, a notion. */
import * as T from 'three';
import type { Entity, Game, V3 } from '../../game/types';
import type { Loom } from '../../game/game';
import { notionMesh } from '../../player/hero/notions';
import { Skin } from '../../look/materials';
import { chemistry } from '../elements';
import { eat } from '../food';
import { giveNotion, notions } from '../notions';
import { payLint } from '../purse';
import { card, dress, goods } from './base';
import { shape } from './carve';

const ink = new T.Color(),
  key = new T.Color(),
  dir = new T.Vector3(),
  p = new T.Vector3(),
  q = new T.Vector3();
const warm = new T.Color(0xffd9a0);

const roll = () =>
  shape('stitch', (c) => {
    // A roll of clean bandage with one red stitch in it.
    c.at(0, 0, 0, 0, 0, Math.PI / 2, () => {
      c.lathe(0, -0.07, 0, [[0, 0.085], [0.14, 0.085]], 8, { tile: 'sack', tint: 0xe9e1cc });
      for (const y of [-0.072, 0.072]) c.disc(0, y, 0, 0.04, 6, { tile: 'wood', tint: 0x8a6a4c }, y < 0);
      c.lathe(0, -0.012, 0, [[0, 0.088], [0.024, 0.088]], 8, { tile: 'wound', tint: 0xb04438 }, { caps: false });
    });
    c.quad([0.03, -0.085, 0.03], [0.07, -0.085, 0.03], [0.07, -0.1, 0.17], [0.03, -0.1, 0.17], { tile: 'sack', tint: 0xd9cfb6 });
  });
const bun = () =>
  shape('food', (c) => {
    c.lathe(0, -0.1, 0, [[0, 0.09], [0.05, 0.14], [0.12, 0.125], [0.18, 0.06], [0.21, 0.02]], 8, { tile: 'bun', tint: 0xf0e4c8 });
    c.lathe(0, -0.1, 0, [[0.185, 0.045], [0.2, 0.055], [0.215, 0.03]], 6, { tile: 'rope', tint: 0xa8564a });
    c.lathe(0, -0.115, 0, [[0, 0.15], [0.02, 0.16]], 9, { tile: 'wood', tint: 0x8d7558 });
    c.shade((_x, y) => 0.75 + 0.25 * Math.min(1, (y + 0.1) / 0.1));
  });

/** Something to walk over and gain: 'lint', 'stitch', 'food', or a notion id. Placed by an area, it stays taken. */
export function pickup(game: Game, what: string, at: V3, count = 1): Entity {
  const loom = game as Loom,
    skin = new Skin(),
    notion = notions[what],
    small = what === 'lint',
    // Made while the area is still being built: part of the place, so it is remembered. Otherwise it was dropped just now.
    placed = !game.solids.geometry;
  const node = new T.Group();
  if (notion) node.add(notionMesh(what, skin));
  else if (!small) node.add(dress(what === 'food' ? bun() : roll(), skin));
  if (notion) node.scale.setScalar(1.35);
  const e = goods(game, what, node, skin, at, {}, ['pickup'], small ? 0 : 0.4);
  e.radius = 0.2;
  e.height = 0.35;
  e.matter = undefined;
  if (what === 'food') {
    e.nourish = 2 * count;
    e.tags.add('food');
    e.interact = { label: 'Eat the bun (2 food)', radius: 1.5, use: (g) => void eat(g, e, 'bun') };
    e.tags.add('interact');
  }
  if (notion) e.scan = () => card('notion:' + what, notion.name, 'NOTION', 'use', notion.text, [notion.effect, 'Worn ' + notion.worn]);
  else if (small) e.scan = () => card('lint-coin', 'Combed Lint', 'MONEY', 'use', "Clean enough to spend. The rate is set by the Ha'penny Three, who hold a meeting about it in one coat.", ['Buys: notions']);
  else if (what === 'stitch') e.scan = () => card('stitch', 'Bandage Roll', 'REMEDY', 'alive', 'Clean linen with one stitch already in it, to show the others how.', ['Mends: 1']);
  else e.scan = () => card('bun', 'Steamed Bun', 'FOOD', 'alive', 'Barley dough round something salted, tied shut with thread. You are meant to untie it. Nobody does.', ['Food: 2']);

  let t = Math.random() * 6,
    age = 0,
    down = false,
    flag = '';
  if (!placed) e.vel.set((Math.random() - 0.5) * 3.4, 3.4 + Math.random() * 1.6, (Math.random() - 0.5) * 3.4);
  const mid = new T.Vector3();
  e.update = (dt) => {
    if (placed && !flag) {
      flag = `got:${game.area.id}:${what}:${at.toArray().map((v) => Math.round(v * 2)).join(',')}`;
      if (game.save.flags[flag]) return void (e.gone = true);
    }
    t += dt;
    age += dt;
    const hero = game.player;
    if (e.carriedBy) {
      node.position.copy(e.pos);
      return e.lit(dt);
    }
    mid.set(hero.pos.x, hero.pos.y + 0.6, hero.pos.z);
    const d = mid.distanceTo(p.copy(e.pos).setY(e.pos.y + 0.25));
    // Drawn along by static: everybody here is a little charged.
    const pull = what === 'food' || hero.hp <= 0 || (what === 'stitch' && hero.hp >= hero.hpMax) ? 0 : (small ? 2.7 : 1.7) * (hero.notions.has('magpie') ? 3 : 1);
    if (age > 0.45 && d < pull) {
      q.copy(mid).sub(p).normalize();
      e.vel.lerp(q.multiplyScalar(5 + (1 - d / pull) * 13), 1 - Math.exp(-dt * 11));
      e.pos.addScaledVector(e.vel, dt);
      down = false;
      if (d < 0.5) return take();
    } else if (!down) {
      e.vel.y -= 16 * dt;
      e.vel.x *= Math.exp(-dt * 1.6);
      e.vel.z *= Math.exp(-dt * 1.6);
      const r = game.solids.move(e.pos, q.copy(e.vel).multiplyScalar(dt), 0.12, 0.3);
      if (r.grounded) {
        if (e.vel.y < -3) e.vel.y *= -0.35;
        else {
          down = true;
          e.vel.set(0, 0, 0);
        }
      }
      if (e.pos.y < game.area.floor - 4) e.gone = true;
    }
    const bob = down ? Math.sin(t * 2.2) * 0.05 + 0.24 : 0.2;
    node.position.set(e.pos.x, e.pos.y + bob, e.pos.z);
    node.rotation.y = t * (notion ? 0.9 : 0.5);
    if (small) wisp(bob);
    else e.lit(dt);
    if (notion || what === 'stitch') {
      p.copy(node.position);
      ink.setHex(notion ? 0xffe2ae : 0xe6dcc0);
      chemistry(game).strokes.card(p, notion ? 1.5 + 0.12 * Math.sin(t * 3) : 0.8, 'halo', 0, ink, notion ? 0.42 : 0.24, 1);
    }
  };
  /** Lint is drawn with the strokes: a field of it costs nothing. */
  let look = 0;
  const shown = new T.Color(1, 1, 1);
  function wisp(bob: number) {
    if ((look -= 1) < 0) {
      look = 40;
      loom.light.at(p.copy(e.pos).setY(e.pos.y + 0.4), shown, key, dir);
      shown.add(key.multiplyScalar(0.55)).lerp(warm, 0.2);
    }
    const s = 0.3 + 0.04 * Math.min(4, count);
    for (let i = 0; i < 2; i++) {
      p.set(e.pos.x + (i ? 0.05 : -0.03), e.pos.y + bob + i * 0.03, e.pos.z + (i ? -0.04 : 0.04));
      chemistry(game).strokes.card(p, i ? s : -s, 'lint', e.id + i * 2, shown, 1, 0);
    }
  }
  function take() {
    e.gone = true;
    if (flag) game.save.flags[flag] = 1;
    p.copy(e.pos).setY(e.pos.y + 0.4);
    if (small) {
      payLint(game, count);
      game.sound.play('pickup-lint', p);
      game.fx.burst('lint', p, { count: 4 });
      game.fx.word('+' + count, p, 0xe6dcc0);
    } else if (notion) giveNotion(game, what, count);
    else {
      game.player.heal(count);
      game.sound.play('mend', p);
      game.fx.burst('thread', p, { count: 8, color: 0xb04438 });
    }
    game.bus.emit('pickup', { kind: what, at: p.clone(), count });
  }
  return game.things.add(e);
}
