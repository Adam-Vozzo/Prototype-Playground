/**
 * The plan's items as they stand in a room: each hangs from a thread that glows, turns slowly, and has an outline of its own, so that
 * you can tell from the far side of a hall what is up there. Walking into one takes it.
 */
import * as T from 'three';
import type { Entity, Game, PlanItemKind, ScanCard, V3 } from '../../game/types';
import type { SoundLoop } from '../../game/types';
import type { ItemPlan } from '../../world/types';
import { heads, stitches } from '../../world/plan/stitches';
import { notionMesh } from '../../player/hero/notions';
import { Skin } from '../../look/materials';
import { chemistry } from '../elements';
import { notions } from '../notions';
import { card, dress, goods } from './base';
import { shape, type Carve, type Finish } from './carve';

const tau = Math.PI * 2;
/** Light it gives off, how far the light goes, and how high its middle hangs. */
const looks: Record<PlanItemKind, { glow: number; halo: number; high: number; thread: boolean }> = {
  stitch: { glow: 0xffc45a, halo: 3.4, high: 1.15, thread: true },
  patch: { glow: 0xf0785a, halo: 2, high: 1, thread: true },
  spool: { glow: 0xf2b84a, halo: 2, high: 0.95, thread: true },
  temper: { glow: 0xff7a34, halo: 2.2, high: 1, thread: true },
  pocket: { glow: 0x9cc47c, halo: 1.9, high: 1, thread: true },
  notion: { glow: 0xffe2ae, halo: 2, high: 1, thread: true },
  pin: { glow: 0x7fd0e0, halo: 1.9, high: 1.05, thread: true },
  key: { glow: 0xc2a4ea, halo: 1.9, high: 1, thread: true },
  head: { glow: 0xd6e2e8, halo: 2.2, high: 1, thread: true },
  page: { glow: 0xc4d6ee, halo: 1.3, high: 0.85, thread: false },
  lint: { glow: 0xe6dcc0, halo: 1.5, high: 0.35, thread: false },
};

const gold: Finish = { tile: 'wound', tint: 0xffc45a },
  brass: Finish = { tile: 'brass', tint: 0xd8a85a },
  iron: Finish = { tile: 'iron', tint: 0x9aa0a4 },
  wood: Finish = { tile: 'wood', tint: 0xb08e68 };

const cut: Partial<Record<PlanItemKind, (c: Carve) => void>> = {
  /** Three loops of live thread, each through the other two. */
  stitch(c) {
    for (let k = 0; k < 3; k++) c.at(0, 0, 0, 0, (k * tau) / 6, k * 0.35, () => c.hoop(0, 0, 0, 0.42, 0.034, 14, { ...gold, glow: true }));
    c.lathe(0, -0.09, 0, [[0, 0.02], [0.04, 0.09], [0.14, 0.09], [0.18, 0.02]], 7, { tile: 'wound', tint: 0xfff0cc, glow: true });
  },
  /** A square of nine, held flat by its corners. */
  patch(c) {
    const hues = [0xc9503c, 0xf0e4c8, 0x3f7f86, 0xe0ac4a];
    const s = 0.23,
      y = (i: number, j: number) => 0.045 * Math.sin(i * 1.9 + j * 1.3);
    for (let i = 0; i < 3; i++)
      for (let j = 0; j < 3; j++) {
        const x0 = (i - 1.5) * s,
          y0 = (j - 1.5) * s;
        const f: Finish = { tile: i === 1 && j === 1 ? 'quilt' : 'sack', tint: hues[(i * 2 + j * 3) % 4] };
        const p = (a: number, b: number): [number, number, number] => [x0 + a * s, y0 + b * s, y(i + a, j + b)];
        c.quad(p(0, 0), p(1, 0), p(1, 1), p(0, 1), f);
        c.quad(p(1, 0), p(0, 0), p(0, 1), p(1, 1), { ...f, shade: 0.8 });
      }
    const e = s * 1.5;
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      const x = a * e,
        z = b * e;
      c.bar([x - a * 0.12, z + b * 0.05, 0.03], [x + a * 0.05, z - b * 0.12, 0.05], 0.014, gold, 4);
      c.bar([x + a * 0.05, z + b * 0.05, 0.03], [x - a * 0.12, z - b * 0.12, 0.05], 0.014, gold, 4);
    }
  },
  spool(c) {
    c.at(0, 0, 0, 0, 0, 0.28, () => {
      c.lathe(0, -0.34, 0, [[0, 0.28], [0.05, 0.3], [0.09, 0.26], [0.12, 0.12]], 10, wood);
      c.lathe(0, -0.24, 0, [[0, 0.2, gold, 0.65], [0.07, 0.245, gold], [0.24, 0.26, gold], [0.41, 0.245, gold], [0.48, 0.2, gold, 0.65]], 11, gold, { caps: false, wrap: 2 });
      c.lathe(0, 0.22, 0, [[0, 0.12], [0.03, 0.26], [0.07, 0.3], [0.12, 0.28]], 10, wood);
    });
  },
  /** A Crook's bend, straight from the fire: black where it was held, white where it wasn't. */
  temper(c) {
    const at = (k: number): [number, number, number] => [0.27 * Math.cos(k), 0.16 + 0.27 * Math.sin(k), 0];
    c.bar([0.27, -0.46, 0], [0.27, 0.16, 0], 0.05, iron, 6);
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * 3.7,
        b = ((i + 1) / 9) * 3.7;
      c.bar(at(a), at(b), 0.05 - i * 0.002, i < 2 ? iron : { tile: 'coals', tint: i < 5 ? 0xff7a3a : 0xffd890, glow: true }, 6, 0.048 - i * 0.002);
    }
  },
  pocket(c) {
    const cloth: Finish = { tile: 'sack', tint: 0x7fa066 },
      flap: Finish = { tile: 'sack', tint: 0x5f8452 };
    const rim: [number, number][] = [[-0.3, 0.26], [-0.3, -0.12], [-0.17, -0.32], [0.17, -0.32], [0.3, -0.12], [0.3, 0.26]];
    const front = rim.map(([x, y]) => [x * 0.96, y, 0.09] as [number, number, number]),
      back = rim.map(([x, y]) => [x, y, -0.07] as [number, number, number]);
    for (const [ring, flip] of [[front, false], [back, true]] as const) {
      const [a, b, d, e, f, g] = ring;
      const q = (p: typeof a, r: typeof a, s: typeof a, t: typeof a) => (flip ? c.quad(r, p, t, s, cloth) : c.quad(p, r, s, t, cloth));
      q(b, f, g, a);
      q(d, e, f, b);
    }
    for (let i = 0; i < rim.length - 1; i++) c.quad(back[i], back[i + 1], front[i + 1], front[i], { ...cloth, shade: 0.75 });
    c.quad([-0.33, 0.02, 0.13], [0, -0.09, 0.15], [0, 0.31, 0.06], [-0.33, 0.31, 0.04], flap);
    c.quad([0, -0.09, 0.15], [0.33, 0.02, 0.13], [0.33, 0.31, 0.04], [0, 0.31, 0.06], flap);
    c.at(0, 0.01, 0.155, Math.PI / 2, 0, 0, () => c.lathe(0, 0, 0, [[0, 0.075], [0.03, 0.07]], 8, brass));
    for (let i = 0; i < 5; i++) c.bar([-0.24 + i * 0.12, -0.23 + 0.03 * Math.abs(i - 2), 0.1], [-0.2 + i * 0.12, -0.23 + 0.03 * Math.abs(i - 2), 0.1], 0.012, gold, 4);
  },
  pin(c) {
    c.at(0, 0, 0, 0, 0, 0.5, () => {
      c.bar([0, -0.72, 0], [0, 0.42, 0], 0.006, { tile: 'brass', tint: 0xf0d8a0 }, 6, 0.034);
      c.lathe(0, 0.3, 0, [[0, 0.045], [0.02, 0.055], [0.12, 0.055], [0.14, 0.04]], 7, gold);
      c.lathe(0, 0.42, 0, [[0, 0.03], [0.05, 0.12], [0.14, 0.15], [0.23, 0.12], [0.28, 0.03]], 8, { tile: 'bulb', tint: 0x7fd0e0, glow: true });
    });
  },
  key(c) {
    c.at(0, 0, 0, 0, 0, 0.35, () => {
      c.hoop(0, 0.26, 0, 0.17, 0.032, 10, brass);
      c.bar([0, 0.1, 0], [0, -0.44, 0], 0.034, brass, 6);
      for (const [y, w] of [[-0.42, 0.17], [-0.32, 0.11], [-0.24, 0.15]]) c.bar([0, y, 0], [w, y, 0], 0.026, brass, 4);
    });
  },
  page(c) {
    const f: Finish = { tile: 'notes', tint: 0xf4ecd6, fit: true };
    for (const [a, b, z0, z1] of [[-0.17, 0, 0.05, 0], [0, 0.17, 0, 0.05]] as const) {
      const part = (s: number): [number, number, number, number] => [s, 0, 0.5, 1];
      const side = a < 0 ? 0 : 0.5;
      c.quad([a, -0.24, z0], [b, -0.24, z1], [b, 0.24, z1], [a, 0.24, z0], { ...f, part: part(side) });
      c.quad([b, -0.24, z1], [a, -0.24, z0], [a, 0.24, z0], [b, 0.24, z1], { ...f, part: part(side), shade: 0.82 });
    }
  },
  lint(c) {
    const f: Finish = { tile: 'fluff', tint: 0xe9e0c8, fit: true };
    for (let i = 0; i < 5; i++) c.card(0.05 * Math.sin(i * 2.1), -0.28, 0.05 * Math.cos(i * 2.1), 0.62 - 0.05 * i, 0.5 - 0.04 * i, (i * Math.PI) / 5, f);
    c.lathe(0, -0.3, 0, [[0, 0.16], [0.1, 0.24], [0.24, 0.2], [0.36, 0.08]], 7, { tile: 'wool', tint: 0xe9e0c8 });
  },
};
/** The heads of the Crook, on a hand's breadth of shaft. Also how they look on Ravel's own (player/hero/crook.ts keeps to these outlines). */
/** Heads for the Crook, from where the iron leaves the wood. player/hero/crook.ts puts the same ones on the hero's. */
export const tops: Record<string, (c: Carve) => void> = {
  teasel(c) {
    c.lathe(0, -0.1, 0, [[0, 0.07], [0.06, 0.13], [0.2, 0.15], [0.36, 0.11], [0.44, 0.04]], 8, { tile: 'wound', tint: 0xb08a52 });
    for (let i = 0; i < 40; i++) {
      const a = i * 2.4,
        y = -0.04 + (i / 40) * 0.36,
        r = 0.13 - 0.05 * Math.abs(i / 40 - 0.45);
      c.bar([Math.sin(a) * r, y, Math.cos(a) * r], [Math.sin(a) * (r + 0.13), y + 0.05, Math.cos(a) * (r + 0.13)], 0.011, { tile: 'brass', tint: 0xe8d8a0 }, 3, 0.002);
    }
  },
  gaff(c) {
    c.bar([0, -0.1, 0], [0, 0.62, 0], 0.045, iron, 6, 0.008);
    c.bar([0, 0.1, 0], [0.13, 0.03, 0], 0.03, iron, 5, 0.024);
    c.bar([0.13, 0.03, 0], [0.19, -0.13, 0], 0.024, iron, 5, 0.004);
    c.lathe(0, -0.14, 0, [[0, 0.05], [0.1, 0.055]], 7, gold);
  },
  weight(c) {
    c.at(0, 0.16, 0, 0, 0, 0, () => {
      const clay: Finish = { tile: 'clay', tint: 0xb99a86 };
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * tau,
          b = ((i + 1) / 12) * tau;
        c.bar([0.19 * Math.sin(a), 0.19 * Math.cos(a), 0], [0.19 * Math.sin(b), 0.19 * Math.cos(b), 0], 0.105, clay, 7);
      }
      for (const x of [-0.03, 0.03]) c.bar([x, 0.04, 0.12], [x, 0.34, 0.12], 0.014, gold, 4);
    });
  },
};
function crookHead(c: Carve, id: string) {
  c.at(0, -0.06, 0, 0, 0, 0.32, () => {
    c.bar([0, -0.46, 0], [0, -0.06, 0], 0.036, { tile: 'wood', tint: 0x7a5a40 }, 6);
    (tops[id] ?? tops.gaff)(c);
  });
}

/** What the Lens says before you have it. */
function read(item: ItemPlan): ScanCard {
  const what = String(item.what ?? ''),
    id = 'item:' + item.kind + (what && item.kind !== 'lint' ? ':' + what : '');
  switch (item.kind) {
    case 'stitch':
      return card(id, stitches[what]?.name ?? 'A Stitch', 'STITCH', 'use', stitches[what]?.gives ?? '', [stitches[what]?.opens ?? '']);
    case 'patch':
      return card(id, 'Patch', 'TO SEW IN', 'alive', 'Nine small squares with a border. Somebody took more trouble over the corners than corners need.', ['Three make a stitch of health']);
    case 'spool':
      return card(id, 'Spool', 'TO SEW IN', 'alive', 'Wound by hand, evenly, by a person who was thinking of something else.', ['Holds one more thread']);
    case 'temper':
      return card(id, 'Temper', 'TO SEW IN', 'use', 'A bend of iron still at the heat it left the fire with, which was a long time ago.', ['The Crook hits harder']);
    case 'pocket':
      return card(id, 'Pocket', 'TO SEW IN', 'use', 'It was cut out of a coat with the button still done up. There is nothing in it. There is room for something in it.', ['One more notion worn at a time']);
    case 'pin':
      return card(id, 'Long Pin', 'TOOL', 'use', 'Brass, a head of blue glass. One of a set of seven, if the cloth it left behind is to be believed.', ['One more pin to throw']);
    case 'key':
      return card(id, 'Key', 'TOOL', 'use', 'Teeth on one side only, and worn on the other.');
    case 'head':
      return card(id, heads[what]?.name ?? 'Crook Head', 'FOR THE CROOK', 'use', heads[what]?.does ?? '', ['Fits your Crook']);
    case 'page':
      return card(id, 'Loose Page', 'WRITING', 'lore', 'Folded once and left where somebody would tread on it.');
    case 'notion':
      return card(id, notions[what]?.name ?? 'Notion', 'NOTION', 'use', notions[what]?.text ?? '', notions[what] ? [notions[what].effect] : []);
    case 'lint':
      return card('lint-heap', 'Combed Lint', 'MONEY', 'use', 'A whole combing, tied in a knot nobody has used for forty years. It was for something.', [`Worth: ${item.what ?? 1}`]);
  }
}

/** One of these on its own, middle at the origin: for the hands, or a shelf. */
export function itemMesh(kind: PlanItemKind, what: string, skin: Skin): T.Object3D {
  const node = new T.Group();
  if (kind === 'notion') {
    // Stretched on a hoop, as if somebody had been about to sew it down.
    const thing = notionMesh(what, skin);
    thing.scale.setScalar(2.1);
    node.add(thing, dress(shape('item:hoop', (c) => { c.hoop(0, 0, 0, 0.4, 0.026, 16, wood); c.lathe(0, 0.39, 0, [[0, 0.03], [0.09, 0.03]], 6, brass); }), skin));
  } else if (kind === 'head') node.add(dress(shape('item:head:' + what, (c) => crookHead(c, what)), skin, 1.2));
  else node.add(dress(shape('item:' + kind, cut[kind]!), skin, 1.25));
  return node;
}

const tint = new T.Color(),
  a = new T.Vector3(),
  b = new T.Vector3(),
  up = new T.Vector3(0, 1, 0);

export function standing(game: Game, item: ItemPlan, at: V3, take: () => void): Entity {
  const { kind } = item,
    what = String(item.what ?? ''),
    look = looks[kind],
    skin = new Skin(),
    node = itemMesh(kind, what, skin);
  const e = goods(game, 'item', node, skin, at, {}, [], 0.35);
  e.radius = 0.45;
  e.height = look.high + 0.45;
  e.name = item.id;
  e.matter = undefined;
  e.focus = (out) => out.copy(node.position);
  e.scan = () => read(item);

  let t = (at.x * 1.7 + at.z) % 6,
    ceiling = 0,
    going = -1,
    hum: SoundLoop | null | undefined = null;
  const from = new T.Vector3();
  const { dispose } = e;
  e.dispose = () => {
    hum?.stop();
    dispose?.();
  };
  e.update = (dt, g) => {
    t += dt;
    const p = g.player,
      { strokes } = chemistry(g);
    if (!ceiling) {
      const h = g.solids.ray(a.copy(e.pos).setY(e.pos.y + look.high + 0.6), up, 9);
      ceiling = h ? h.distance + 0.6 : 9;
      hum = kind === 'lint' || kind === 'page' ? null : g.sound.loop?.('item', () => node.position, { level: kind === 'stitch' ? 0.8 : 0.45 });
    }
    if (going < 0) {
      node.position.set(e.pos.x, e.pos.y + look.high + 0.06 * Math.sin(t * 1.5), e.pos.z);
      node.rotation.y = t * (kind === 'stitch' ? 0.9 : 0.55);
      if (kind === 'page') node.rotation.set(0.35, t * 0.3, 0.1 * Math.sin(t));
      const dy = p.pos.y - e.pos.y;
      if (p.hp > 0 && !p.seizedBy && Math.hypot(p.pos.x - e.pos.x, p.pos.z - e.pos.z) < 0.95 && dy > -1.1 && dy < look.high + 0.4) {
        going = 0;
        from.copy(node.position);
      }
    } else {
      // Off the thread and into the arms.
      going += dt / 0.22;
      const k = Math.min(1, going);
      node.position.copy(from).lerp(a.copy(p.pos).setY(p.pos.y + 0.8), k * k);
      node.scale.setScalar(1 - 0.75 * k * k);
      node.rotation.y += dt * 14;
      if (k >= 1) {
        e.gone = true;
        return take();
      }
    }
    e.lit(dt);
    const mid = node.position,
      wide = look.halo * (1 + 0.07 * Math.sin(t * 2.3));
    tint.setHex(look.glow);
    strokes.card(mid, wide, 'halo', 0, tint, kind === 'stitch' ? 0.62 : 0.42, 1);
    if (look.thread && going < 0) {
      // The thread it hangs by, brightest near the thing.
      a.copy(mid).y += 0.3;
      b.copy(a).y = e.pos.y + look.high + ceiling;
      strokes.line(a, b, 0.05, 'thread', 0, tint, 0.8, 0.6);
    }
    // Every few seconds it catches the light: seen from the other end of the hall.
    const g0 = (t * 0.36) % 1;
    if (g0 < 0.13) {
      const s = Math.sin((g0 / 0.13) * Math.PI) * (kind === 'stitch' ? 1.5 : 0.95);
      a.copy(mid).addScaledVector(up, 0.22);
      for (const [x, y] of [[0, 1], [1, 0]]) {
        // Across the view and straight up.
        const e2 = g.camera.matrixWorld.elements;
        b.set(e2[x ? 0 : 4], e2[x ? 1 : 5], e2[x ? 2 : 6]).multiplyScalar(s * (y ? 1 : 0.7));
        strokes.raw(a.x - b.x, a.y - b.y, a.z - b.z, a.x + b.x, a.y + b.y, a.z + b.z, 0.12 * s, 'streak', 0, tint, 0.9, 0.9);
      }
    }
  };
  return e;
}
