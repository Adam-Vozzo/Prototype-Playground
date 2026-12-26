/**
 * Things that were here all along (docs/underloom/world.md §4): a loose end to pull, a place to stand still in, and hollow things that knock back.
 * Nothing says so anywhere, and nothing that is needed is behind one.
 */
import * as T from 'three';
import type { Coat, P } from '../../../areas/mason';
import { thing } from '../../../game/registry';
import type { Entity, ScanCard, V3 } from '../../../game/types';
import { pickup } from '../../../sim/props';
import type { Room } from '../../types';

const SAFFRON = 0xe9b44c;
const plain = (color: number, glow = 0): Coat => ({ tex: 'plain', tint: color, solid: false, cell: 99, glow });

/** Something to read that is only there while `out()` says so. */
function card(r: Room, id: string, at: V3, radius: number, out: () => boolean, scan: () => Omit<ScanCard, 'id' | 'tone'>) {
  const e: Entity = r.add<Entity>({
    ...thing('tale', new T.Object3D(), [], at),
    radius,
    height: radius * 1.4,
    scan: () => ({ id, tone: 'use', ...scan() }),
    update() {
      e.pos.y = out() ? at.y : at.y - 400;
    },
  });
}

/** An end of saffron, sticking out of something that isn't. Pull it, or hit it: `f` is called with how far it has come, 0 to 1. */
export function loose(r: Room, id: string, at: P, out: P, f: (k: number) => void, seconds = 2.4) {
  const { game, m } = r,
    q = r.p(...at),
    end = m.part(() => {
      m.bar([0, 0, 0], [out[0] * 0.2, out[1] * 0.2 - 0.03, out[2] * 0.2], 0.022, plain(SAFFRON, 0.35), 5);
      m.bar([out[0] * 0.2, out[1] * 0.2 - 0.03, out[2] * 0.2], [out[0] * 0.26, out[1] * 0.26 - 0.22, out[2] * 0.26], 0.016, plain(SAFFRON, 0.35), 4);
    }).node;
  end.position.copy(q);
  m.group.add(end);
  let k = r.get(id) ? 1 : 0,
    pulled = k > 0;
  f(k);
  const pull = () => {
    if (pulled) return;
    pulled = true;
    r.set(id);
    game.sound.play('grab', q);
    game.sound.play('zip', q, { pitch: 0.6 });
  };
  r.add<Entity>({
    ...thing('loose-end', new T.Object3D(), ['interact'], q.clone().setY(q.y - 0.5)),
    radius: 0.35,
    height: 0.9,
    interact: { label: 'Pull the loose end', radius: 1.5, use: pull, ready: () => !pulled },
    hit: () => (pull(), 'none'),
    pogo: false,
    update() {},
  });
  r.every((dt) => {
    const t = r.game.time;
    end.rotation.z = Math.sin(t * 1.3) * 0.12;
    end.scale.setScalar(pulled ? Math.max(0.35, 1 - k) : 1);
    if (!pulled || k >= 1) return;
    k = Math.min(1, k + dt / seconds);
    f(k * k * (3 - 2 * k));
    if (k >= 1) game.sound.play('land-hard', q, { gain: 0.35, pitch: 1.4 });
  });
}

/**
 * Knock twice on something hollow. It answers each blow one note lower, and after the second somebody answers.
 * Resting for longer than a few seconds between the two starts the count again.
 */
export function hollow(r: Room, at: P, size: [radius: number, height: number], note: number, answer: () => void) {
  const { game } = r,
    q = r.p(...at);
  let last = -99,
    n = 0,
    due = -1,
    busy = 0;
  r.add<Entity>({
    ...thing('hollow', new T.Object3D(), [], q),
    radius: size[0],
    height: size[1],
    pogo: false,
    lockable: false,
    hit() {
      const t = game.time;
      if (t < busy || t - last < 0.2) return 'none';
      n = t - last < 4 ? n + 1 : 1;
      last = t;
      game.sound.play('beat', q, { gain: 0.7, pitch: note });
      if (n > 1) {
        n = 0;
        due = 1.1;
        busy = t + 6;
      }
      return 'clink';
    },
    update(dt) {
      if (due < 0) return;
      due -= dt;
      if (due < 0) answer();
    },
  });
}

/** Do nothing for `seconds` within `radius` of here. `come` is told how far out they are, 0 to 1; they go back in a good deal faster. */
export function stillness(r: Room, at: P, radius: number, seconds: number, come: (k: number, dt: number) => void) {
  const { game } = r,
    q = r.p(...at),
    was = new T.Vector3(),
    dust = new T.Vector3();
  let quiet = 0,
    k = 0;
  r.every((dt) => {
    const p = game.player.pos,
      near = p.distanceTo(q) < radius;
    // Breathing and looking about are allowed.
    quiet = near && was.distanceTo(p) < dt * 0.35 ? quiet + dt : 0;
    was.copy(p);
    // The draught turns round first: a little lint goes by towards the place, where everything else goes away from it.
    if (near && quiet > 2 && k < 0.2 && Math.random() < dt * 5)
      game.fx.burst('dust', dust.set(p.x + (Math.random() - 0.5) * 2, p.y + 0.3 + Math.random(), p.z + (Math.random() - 0.5) * 2), { count: 1, dir: q.clone().sub(p).setY(0.2).normalize() });
    k = Math.min(1, Math.max(0, k + (quiet > seconds ? dt / 3 : near && quiet > 0 && k > 0 ? 0 : -dt / 0.7)));
    come(k, dt);
  });
}

/* ---------- in town: a blind on a wall everybody goes past ---------- */

/** On the long brown wall over the east rail. Rolled up under the eaves since before there were eaves. */
export function blind(r: Room) {
  const { m } = r,
    w = 2.5,
    h = 2.35,
    cloth = m.part(() => {
      const c = (tint: number): Coat => ({ tex: 'cloth', tint, solid: false, double: true, cell: 9 }),
        lay = (z0: number, z1: number, y0: number, y1: number, tint: number, up = 0.02) => m.quad([up, y0, z1], [up, y0, z0], [up, y1, z0], [up, y1, z1], c(tint));
      lay(-w / 2, w / 2, -h, 0, 0xd9ccaa, 0);
      // The valley, as somebody sewed it: hills, the reed, and a red line all the way across with five knots in it.
      lay(-w / 2 + 0.1, w / 2 - 0.1, -h + 0.1, -h + 0.5, 0x5f7a5a);
      lay(-w / 2 + 0.1, w / 2 - 0.1, -h + 0.5, -h + 0.72, 0x7f9468);
      for (let i = 0; i < 9; i++) lay(-1.02 + i * 0.255, -0.98 + i * 0.255, -h + 0.72, -0.35, 0xb9a57e);
      lay(-w / 2 + 0.1, w / 2 - 0.1, -1.33, -1.28, 0xa0402e, 0.035);
      for (const z of [-1.02, -0.6, -0.1, 0.42, 1.02]) lay(z - 0.06, z + 0.06, -1.37, -1.24, 0xa0402e, 0.045);
      // The town, on the far side of the valley from here. It had a sail.
      lay(-1.12, -0.7, -1.24, -1.1, 0x4a3020, 0.05);
      lay(-1.02, -0.98, -1.1, -0.72, 0x4a3020, 0.05);
      lay(-0.97, -0.76, -1.04, -0.74, 0xe9b44c, 0.05);
      m.bar([0.03, -h, -w / 2 - 0.06], [0.03, -h, w / 2 + 0.06], 0.035, { ...plain(0x5a4230) }, 5);
    }).node,
    roll = m.part(() => m.bar([0, 0, -w / 2], [0, 0, w / 2], 0.15, { tex: 'cloth', tint: 0xb9ab8a, solid: false, double: true, cell: 9 }, 7)).node,
    at = r.p(16.6, 3.55, -0.35);
  cloth.position.copy(at);
  roll.position.copy(at);
  m.group.add(cloth, roll);
  let down = 0;
  loose(r, 'blind', [16.68, 1.95, 1.15], [1, 0, 0.3], (k) => {
    down = k;
    cloth.scale.y = Math.max(0.03, k);
    cloth.visible = k > 0.01;
    roll.scale.set(1 - k * 0.7, 1 - k * 0.7, 1);
    roll.rotation.z = -k * 14;
  });
  card(r, 'se-blind', r.p(16.9, 1.5, -0.35), 1.1, () => down > 0.9, () => ({
    title: 'A Blind',
    sort: 'SEWN, NOT SIGNED',
    text: 'The valley, with a red line across it and five knots in the line. The town is there too, with its sail up. It is on the other side.',
    facts: ['It has been rolled up since before the house was built round it'],
  }));
}

/* ---------- the Berth: the queue ---------- */

/** They only wait when nobody is looking as if they might want a seat. */
export function queue(r: Room, bench: P) {
  const { m, game } = r,
    hats = [0x3b4a58, 0x7a3a30, 0x2f6b5e, 0xc9a86a, 0x54405a],
    folk = [0.5, 0.43, 0.37, 0.3, 0.2].map((h, i) => {
      const node = m.part(() => {
        const w = h * 0.36;
        m.lathe(0, 0, 0, [[0, w], [h * 0.1, w], [h * 0.13, w * 0.62], [h * 0.3, w * 0.8], [h * 0.6, w * 0.78], [h * 0.72, w * 0.62], [h * 0.76, w * 0.95], [h * 0.84, w * 0.95], [h * 0.86, 0]], 8, plain([0xa8553a, 0x6d8a94, 0xc9a24e, 0x7f8f5a, 0xd8caa8][i]));
        m.lathe(0, h * 0.84, 0, [[0, w * 1.25], [0.02, w * 1.25], [0.025, w * 0.7], [h * (i % 2 ? 0.34 : 0.2), w * (i % 2 ? 0.55 : 0.66)], [h * (i % 2 ? 0.36 : 0.23), 0]], 8, plain(hats[i]));
        for (const s of [-1, 1]) m.box(s * w * 0.34, h * 0.5, w * 0.76, w * 0.2, w * 0.2, 0.02, plain(0x1c1a18));
      }).node;
      m.group.add(node);
      return { node, h, i, seen: 0 };
    });
  const from = r.p(bench[0], 0, bench[2]);
  let t = 0,
    out = 0;
  stillness(r, [bench[0] + 2, 0, bench[2]], 7, 7, (k, dt) => {
    t += dt;
    if (k > 0 && out === 0) game.sound.play('nib-squeak', from, { gain: 0.3, pitch: 1.5 });
    out = k;
    for (const f of folk) {
      // One after the other, tallest first, and home again all at once.
      const a = Math.min(1, Math.max(0, k * 2.2 - f.i * 0.3)),
        x = from.x + 0.1 + a * 1.5,
        z = from.z + (f.i - 2) * (0.24 + a * 0.36),
        hop = a > 0.01 && a < 0.99 ? Math.abs(Math.sin(a * 14 + f.i)) * 0.09 : 0,
        // Every so often all five look up the line together, and then the smallest looks at the rest.
        look = a > 0.99 && t % 9 < 3 ? 1 : 0;
      f.seen += (look - f.seen) * Math.min(1, dt * 5);
      f.node.visible = a > 0.01;
      f.node.position.set(x, from.y + hop, z);
      f.node.rotation.set(-f.seen * 0.35, Math.PI / 2 + (f.i === 4 && t % 9 > 3 && t % 9 < 5 ? 1.2 : 0), 0, 'YXZ');
    }
  });
  card(r, 'se-queue', r.p(bench[0] + 1.6, 0.1, bench[2]), 1.3, () => out > 0.95, () => ({
    title: 'The Queue',
    sort: 'FIVE, BY HEIGHT',
    text: 'They sit under the bench so that nobody will feel they have to give up a seat. The smallest has the tickets.',
  }));
}

/* ---------- the undercroft: somebody's window ---------- */

/** A port in her side, at knee height, with a lid on it. Whoever lives behind it is used to being knocked for. */
export function port(r: Room, at: P) {
  const { m, game } = r,
    q = r.p(...at),
    lid = m.part(() => {
      m.bar([0, -0.3, 0.3], [0.06, -0.3, 0.3], 0.3, { tex: 'plank', tint: 0x9a7c5a, solid: false, cell: 9 }, 10);
      m.bar([0.06, -0.3, 0.12], [0.12, -0.3, 0.12], 0.05, plain(0x3a332c), 6);
    }).node,
    room = m.part(() => {
      m.bar([-0.02, 0, 0], [0.012, 0, 0], 0.27, plain(0xffc27a, 0.9), 10);
      m.bar([0.02, 0.02, -0.02], [0.03, 0.02, -0.02], 0.1, plain(0x6a4226), 7);
    }).node,
    plate = m.part(() => {
      m.lathe(0, 0, 0, [[0, 0.07], [0.015, 0.15], [0.03, 0.15], [0.02, 0]], 9, plain(0xe6dcc0));
      m.bar([-0.3, -0.02, 0], [-0.02, 0, 0], 0.03, plain(0x6a4226), 5);
    }).node;
  lid.position.set(q.x, q.y + 0.3, q.z - 0.3);
  room.position.copy(q);
  plate.position.copy(q);
  m.group.add(lid, room, plate);
  let want = 0,
    open = 0,
    given = false,
    back = 0;
  // Two knocks from inside, and then the lid.
  hollow(r, [at[0] + 0.1, at[1] - 0.6, at[2]], [0.7, 1.3], 0.7, () => {
    want = 10;
    back = 2;
  });
  card(r, 'se-port', r.p(at[0] + 0.3, at[1] - 0.2, at[2]), 0.6, () => open > 0.9, () => ({
    title: 'A Port',
    sort: 'KNEE HEIGHT',
    text: 'A hand, a plate, and a lamp behind them. Whoever it is hasn’t looked. They have taken you for whoever usually knocks.',
  }));
  r.every((dt) => {
    want = Math.max(0, want - dt);
    if (back && want < 10.5 - (3 - back) * 0.36) {
      back--;
      game.sound.play('beat', q, { gain: 0.5, pitch: 0.6 });
    }
    const was = open,
      go = want > 0 && want < 8.9;
    open = Math.min(1, Math.max(0, open + (go ? dt * 1.6 : -dt * 2.4)));
    if (was === 0 && open > 0) game.sound.play('creak', q, { pitch: 1.3 });
    if (was > 0 && open === 0) game.sound.play('snap', q, { gain: 0.4 });
    // One each. It rolls off by itself, the plate is held at an angle.
    if (open === 1 && !given) {
      given = true;
      pickup(game, 'bun', r.p(at[0] + 0.7, at[1] + 0.1, at[2]));
      game.sound.play('cloth', q, { gain: 0.4 });
    }
    lid.rotation.y = open * 2.2;
    room.visible = plate.visible = open > 0.02;
    plate.position.x = q.x + 0.06 + 0.34 * Math.max(0, open * 2 - 1);
    plate.rotation.z = -0.2;
  });
}

/* ---------- the Mooring: eighty-eight metres of iron ---------- */

/** Knock at the foot and it goes all the way up, a deck at a time, each a little further off. Then something that was on the top one comes down. */
export function knocked(r: Room, foot: P, decks: number[], lands: P) {
  const { m, game } = r,
    floor = r.p(...lands),
    b = m.part(() => {
      m.bar([0, -0.02, 0], [0, 0.03, 0], 0.21, plain(0x2f8c86), 12);
      m.lathe(0, 0.03, 0, [[0, 0.21], [0.022, 0.19], [0.022, 0.15], [0.001, 0.13]], 12, plain(0x56b4a8));
      for (const [x, z] of [[-0.05, -0.05], [0.05, -0.05], [-0.05, 0.05], [0.05, 0.05]]) m.box(x, 0.031, z, 0.036, 0.004, 0.036, plain(0x1c2a2a));
    }).node,
    puffs: { at: V3; due: number; pitch: number }[] = [];
  m.group.add(b);
  b.visible = !!r.get('button');
  b.position.copy(floor).setY(floor.y + 0.03);
  let fall = -1,
    hops = 0;
  hollow(r, foot, [1.1, 2.4], 0.55, () => {
    decks.forEach((y, i) => puffs.push({ at: r.p(foot[0], y + 1, foot[2]), due: 0.1 + i * 0.55, pitch: 0.5 + i * 0.07 }));
    if (!r.get('button')) fall = 0;
  });
  r.every((dt) => {
    for (const p of puffs) {
      p.due -= dt;
      if (p.due > 0) continue;
      game.sound.play('beat', p.at, { gain: 1, pitch: p.pitch });
      game.fx.burst('dust', p.at, { count: 4 });
    }
    for (let i = puffs.length; i--; ) if (puffs[i].due <= 0) puffs.splice(i, 1);
    if (fall < 0) return;
    fall += dt;
    // Seven seconds, like all of them.
    const t = fall - 3.2;
    if (t < 0) return;
    // Then two hops, each half as high, and it lies down.
    const since = t - 88 / 21,
      hop = since < 0 ? 0 : since < 0.6 ? 1 : since < 0.95 ? 2 : 3,
      up = hop === 1 ? since / 0.6 : (since - 0.6) / 0.35;
    b.visible = true;
    b.position.y = floor.y + 0.03 + (hop === 0 ? 88 - t * 21 : hop === 3 ? 0 : 4 * up * (1 - up) * (hop === 1 ? 0.75 : 0.25));
    b.rotation.set(hop === 3 ? 0 : t * 9, hop === 3 ? 0.6 : t * 3, 0);
    if (hop > hops) {
      hops = hop;
      game.sound.play('clink', floor, { pitch: 1.2 + hop * 0.15, gain: 1 / hop });
      game.fx.burst('dust', floor, { count: 7 - hop * 2 });
    }
    if (hop < 3) return;
    fall = -1;
    r.set('button');
  });
  card(r, 'se-button', floor.clone().setY(floor.y - 0.1), 0.5, () => !!r.get('button') && fall < 0, () => ({
    title: 'A Button',
    sort: 'FOUR HOLES',
    text: 'From the top deck, where it had been put on the rail so that nobody would lose it.',
  }));
}
