/** What runs in the Cards, and by what: the clock, the cards on the walls, and everything they move. Runs in the game; what it needs of a shape are its marks. */
import * as T from 'three';
import { thing } from '../../../game/registry';
import type { Entity, V3 } from '../../../game/types';
import { seal, type SealKind } from '../../../sim/goods/seals';
import type { Mark, P3, Room } from '../../types';
import { COLS, STEP, type Card } from './pattern';

export const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const soft = (x: number) => ((x = clamp(x)), x * x * (3 - 2 * x));
const v = new T.Vector3();
export const marks = (r: Room, name: string): Mark[] => (r.has(name) ? r.marks(name) : []);
export const spots = (r: Room, name: string): V3[] => marks(r, name).map((q) => q.at);
/** A point of the world as this room counts. */
export const own = (r: Room, p: V3): P3 => v.copy(p).sub(r.p(0, 0, 0)).toArray() as P3;
/** The Reader has stopped: it is you they listen to now. */
export const free = (r: Room) => r.flag('#reader');
/** Is the hero in this room? */
export const here = (r: Room) => r.box.containsPoint(r.game.player.pos);

/** The Yard cuts twice to a card. Its counterweight takes up the slack
 * before the fall. The light on the bed narrows to a hairline. */
export function trimEdge(r: Room) {
  const { game, m } = r;
  const iron = { tex: 'iron', tint: 0x444555, glow: 0.24, solid: false } as const;
  const edge = { tex: 'plain', tint: 0xffefce, glow: 1, solid: 'metal', double: true } as const;
  const blade = m.part(() => {
    m.box(0, 1.06, 0, 11.84, 1.34, 0.35, { ...iron, solid: 'metal', tint: 0x616981 }, 'b');
    for (const s of [-1, 1]) {
      const z = s * 0.175;
      m.quad([-5.92, 0.38, z], [5.92, 1, z], [5.92, 0.62, 0], [-5.92, 0, 0], edge);
      m.quad([-5.92, 0.38, z], [5.92, 1, z], [5.92, 1.06, z], [-5.92, 1.06, z], { ...edge, tex: 'iron', tint: 0x878b99, glow: 0.7 });
      m.box(0, 1.16, z, 11.72, 0.45, 0.042, { tex: 'felt', tint: 0xbe3328, glow: 0.48, solid: false });
      for (let i = -4; i <= 4; i++) m.bar([1.24 * i, 1.94, z], [1.24 * i, 1.94, 1.45 * z], 0.13, { ...iron, tex: 'brass', tint: 0xffc574, glow: 0.64 }, 8);
    }
  }, true);
  // The two rods telescope into the casting. Never drive the ends up
  // through the narrow walk carrying the Yard of Tape.
  const rods = m.part(() => {
    for (const x of [-4.54, 4.54]) m.bar([x, 0, 0], [x, 1, 0], 0.18, { ...iron, tint: 0xcc9965, glow: 0.6 }, 10);
  });
  const shade = m.part(() => {
    const umber = { tex: 'plain', tint: 0x493146, glow: 0.2, solid: false } as const;
    m.box(0, 0, 0, 11.76, 0.008, 0.28, umber, 'b');
    const q = (i: number, d: number): P3 => [Math.sin(i * Math.PI / 12) * d, 0.012, 0.49 + Math.cos(i * Math.PI / 12) * d * 0.64];
    for (let i = 0; i < 24; i++) m.quad(q(i, 0.23), q(i, 0.66), q(i + 1, 0.66), q(i + 1, 0.23), umber);
  });
  const place = (h: number) => {
    m.place(blade, 2, h, -13);
    rods.node.scale.y = 4.86 - h;
    m.place(rods, 2, h + 2.38, -13);
    m.place(shade, 2, 1.359, -13 + (h - 0.67) * 0.49);
  };
  let was = 4.76, caught = false;
  place(was);
  r.every(() => {
    const t = game.time % (STEP * 4);
    const fall = soft((t - 2.34) / 0.33), lift = soft((t - 3.06) / 1.22);
    const h = free(r) ? 4.76 : 4.76 - 0.38 * soft((t - 1.62) / 0.52) - 3.71 * fall + 4.09 * lift;
    const p = game.player, [x, y, z] = own(r, p.pos);
    const under = Math.abs(z + 13) < 0.53 && Math.abs(x - 2) < 6.05 && y < 4.24;
    if (here(r) && !caught && under && was > h && h + (x + 4) * 0.052 < y + 1.08 && was + 0.62 > y) {
      const s = z < -13 ? -1 : 1;
      caught = true;
      p.hurt({ kind: 'slam', damage: 1, from: null, at: p.pos.clone().setY(p.pos.y + 1), dir: new T.Vector3(0, 0.3, s).normalize(), knock: 8 } as Parameters<typeof p.hurt>[0], game);
      p.vel.set(0, 4, s * 8);
    }
    if (caught && (!under || h > 4.3)) caught = false;
    blade.mover!.solid = !caught;
    if (here(r) && was > 0.7 && h <= 0.7) {
      game.sound.play('punch.stamp', r.p(2, 1.3, -13), { gain: 0.7, pitch: 0.73 });
      for (const x of [-2, 0, 2, 4, 6]) game.fx.burst('lint', r.p(x, 1.41, -12.8), { count: 3, speed: 3 });
    }
    shade.node.visible = !game.save.taken['ca-notion-tape'];
    if (was !== h) place(h);
    was = h;
  });
}

/** Now if it has happened, or else in the moment it does. */
export function once(r: Room, flag: string, then: () => void) {
  if (r.flag(flag)) return then();
  let off: (() => void) | null = r.game.bus.on('flag', (e) => {
    if (e.flag !== flag || !off) return;
    off();
    off = null;
    then();
  });
  r.off(() => off?.());
}

/** Every room begins with this: rings, the bed, planned things that have a mark, and a card falling somewhere every nine seconds. */
export function furnish(r: Room, o: { quiet?: boolean; not?: string[] } = {}) {
  for (const q of marks(r, 'ring')) r.prop('ring', q.at, { yaw: q.yaw });
  for (const i of r.plan.items ?? []) if (r.has('item:' + i.id) && !o.not?.includes(i.id)) r.item(i.id, r.mark('item:' + i.id).at);
  if (r.has('bed')) r.bed(r.mark('bed').at, { yaw: r.mark('bed').yaw });
  if (!o.quiet) falling(r);
}
/** One card, turning over as it comes down. Wherever you are in this place, it is the same moment. */
function falling(r: Room) {
  const { game } = r,
    [w, h, d] = r.plan.size!,
    part = r.m.part(() => r.m.quad([-0.45, -0.22, 0], [0.45, -0.22, 0], [0.45, 0.22, 0], [-0.45, 0.22, 0], { tex: 'punched', tint: 0xfff4dc, solid: false, double: true, cell: 99 }));
  r.m.place(part, 0, -50, 0);
  part.node.visible = false;
  let n = Math.floor(game.time / (STEP * COLS)),
    y = -1;
  const at = new T.Vector3();
  r.every((dt) => {
    const now = Math.floor(game.time / (STEP * COLS));
    if (now !== n) {
      n = now;
      // Near enough to be seen, never on anybody.
      const p = game.player.pos,
        a = n * 2.4;
      at.copy(p);
      at.x = clamp(p.x + Math.sin(a) * 7, r.box.min.x + 1.5, r.box.max.x - 1.5);
      at.z = clamp(p.z + Math.cos(a) * 7, r.box.min.z + 1.5, r.box.max.z - 1.5);
      at.y = Math.min(p.y + 11, r.box.max.y - 1.4);
      y = at.y;
      part.node.visible = here(r);
      if (part.node.visible) game.sound.play('ui-page', at, { gain: 0.35, pitch: 0.7 });
    }
    if (y < 0 && !part.node.visible) return;
    y -= dt * 2.1;
    const s = y * 1.7;
    part.node.position.set(at.x + Math.sin(s) * 1.1, y, at.z);
    part.node.rotation.set(Math.sin(s) * 0.5 - Math.PI / 2, 0, Math.cos(s) * 0.9);
    if (y < game.player.pos.y - 6 || y < r.box.min.y) (part.node.visible = false), (y = -1);
  });
  void w;
  void h;
  void d;
}

/** Something to use, without a body of its own: the machine it belongs to is in the shape. */
export function handle(r: Room, id: string, at: V3 | P3, label: string | (() => string), use: () => void, ready: () => boolean = () => true, radius = 2): Entity {
  const p = Array.isArray(at) ? r.p(...at) : at.clone();
  return r.add({
    ...thing('lever', new T.Group(), ['interact'], p),
    planned: id,
    radius: 0.3,
    height: 1,
    interact: {
      get label() {
        return typeof label === 'string' ? label : label();
      },
      radius,
      ready,
      use,
    },
    update() {},
  } as unknown as Entity);
}
/** Something that answers a blow. `at` may move. */
export function struck(r: Room, at: V3, size: [radius: number, height: number], hit: () => boolean, more: Partial<Entity> = {}): Entity {
  return r.add<Entity>({
    ...thing('card', new T.Object3D(), [], at.clone()),
    radius: size[0],
    height: size[1],
    pogo: true,
    hit(h, g) {
      const did = hit();
      g.sound.play(did ? 'punch.stamp' : 'hit-soft', h.at, { gain: did ? 0.8 : 0.5, pitch: 1.4 });
      g.fx.burst('lint', h.at, { count: did ? 12 : 4, color: 0xfff4dc, speed: 2 });
      return 'clink';
    },
    update() {},
    ...more,
  });
}

/* ---------- reading ---------- */

export interface Reading {
  /** Does row `i` have a hole at the column being read? After the Reader: at rest, false. */
  on(i: number): boolean;
  /** Columns gone by, with a fraction. Runs on for ever before, from 0 to 8 after. */
  readonly t: number;
  /** Something is reading it just now. */
  readonly going: boolean;
  /** Since the Reader stopped: once through, from the beginning. */
  play(): boolean;
}
/**
 * The card on the wall, and what reads it. While the Reader reads, everything in the region goes by one clock. Since then a card lies still
 * until somebody strikes it, and then it plays through once, at `pace` times the old speed.
 */
export function reading(r: Room, card: Card, size: [w: number, h: number], o: { pace?: number; also?: string[] } = {}): Reading {
  const { game } = r;
  let since = -1;
  const pace = o.pace ?? 1.5,
    going = () => !free(r) || (since >= 0 && (game.time - since) * pace < COLS * STEP),
    t = () => (free(r) ? (going() ? ((game.time - since) * pace) / STEP : 0) : game.time / STEP),
    me: Reading = {
      on: (i) => going() && card.rows[i][Math.floor(t()) % COLS] === 'x',
      get t() {
        return t();
      },
      get going() {
        return going();
      },
      play() {
        if (!free(r) || going()) return false;
        since = game.time;
        return true;
      },
    };
  // A bar of light goes along it, a step at a time, with a click you could set a watch by.
  for (const id of [card.id, ...(o.also ?? [])]) {
    if (!r.has('board:' + id)) continue;
    const q = r.mark('board:' + id),
      bar = r.m.part(() => {
        r.m.quad([-size[0] / 16, -size[1] / 2, 0], [size[0] / 16, -size[1] / 2, 0], [size[0] / 16, size[1] / 2, 0], [-size[0] / 16, size[1] / 2, 0], { tex: 'plain', tint: 0xffcf7a, glow: 0.55, solid: false, cell: 99 });
        r.m.box(0, size[1] / 2, 0, size[0] / 8, 0.18, 0.2, { tex: 'brass', tint: 0xd0b27c, solid: false, cell: 99 });
      }),
      side = new T.Vector3(Math.cos(q.yaw), 0, -Math.sin(q.yaw)),
      out = new T.Vector3(Math.sin(q.yaw), 0, Math.cos(q.yaw));
    r.m.place(bar, ...own(r, q.at), q.yaw);
    // Behind the holes: it lights the card, and they stand out dark on it as it goes by.
    let was = -1;
    r.every(() => {
      const k = Math.floor(t()) % COLS;
      if (k === was) return;
      was = k;
      bar.node.position.copy(q.at).addScaledVector(side, ((k + 0.5) / COLS - 0.5) * size[0]).addScaledVector(out, -0.09);
      if (me.going && here(r)) game.sound.play('punch.idle', q.at, { gain: 0.3, pitch: k ? 1.2 : 0.8 });
    });
    struck(r, q.at.clone().setY(q.at.y - size[1] / 2), [size[0] / 3, size[1]], () => me.play(), {
      scan: () => ({
        id: 'card:' + card.id,
        kind: 'card',
        title: 'A Card, Being Read',
        sort: 'MECHANISM',
        tone: 'use' as const,
        text: free(r) ? 'Nobody is reading it. It lies there with its holes in, waiting to be asked. Strike it and it plays.' : 'Eight columns, read from left to right, one a second or so, and then again. A row is one machine. A hole is always for something.',
        facts: [`Rows: ${card.rows.length}`, 'Read: ' + (free(r) ? 'when struck' : 'every nine seconds')],
      }),
    });
  }
  return me;
}

/* ---------- things shut for good reasons ---------- */

/** One lock seen from both its rooms: open on one side is open on the other, and in the save. */
const lock = (r: Room, id: string) => {
  const { game } = r,
    key = 'cards.' + id;
  return { gone: () => !!game.save.flags[key], open: () => ((game.save.flags[key] = 1), game.persist?.()) };
};
/** What stands in a planned doorway: any one of `kinds` undone takes them all down. */
export function barred(r: Room, door: string, kinds: SealKind[], o: { wide?: number; high?: number; out?: number } = {}) {
  const l = lock(r, door);
  if (l.gone()) return;
  const q = r.doors[door];
  kinds.forEach((kind, i) => {
    const out = (o.out ?? 0.1) + i * 0.3,
      at = r.p(q.at[0] + Math.sin(q.yaw) * out, q.at[1], q.at[2] + Math.cos(q.yaw) * out);
    // It only makes one: until it is added it is a wall nobody sees and no bell reaches.
    r.add(seal(r.game, kind, at, { yaw: q.yaw, wide: o.wide ?? q.wide + 0.1, high: o.high ?? q.high, solid: true, gone: l.gone, open: l.open }));
  });
}
/** A case with a pane and no handle: rung open. What is in it lies there to be looked at. */
export function cased(r: Room, id: string, item: string, w: number, h: number) {
  const q = r.mark('glass');
  r.item(item, r.mark('item:' + item).at);
  if (r.get(id)) return;
  r.add(seal(r.game, 'glass', q.at, { yaw: q.yaw, wide: w, high: h, gone: () => r.get(id) > 0, open: () => r.set(id) }));
}
