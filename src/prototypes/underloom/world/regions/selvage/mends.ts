/** Something done to the town for every job done for somebody in it. What is owed for what: `mends` in sim/errands.ts. */
import { GATE } from '../../../areas/selvage/gates';
import { bridgeY, gap } from '../../../areas/selvage/heights';
import { tint, type Kit } from '../../../areas/selvage/kit';
import { cell } from '../../../areas/selvage/paint';
import type { Coat, Mason, P } from '../../../areas/mason';
import type { Game } from '../../../game/types';
import type { Glows } from '../../../look/glow';
import type { Room } from '../../types';
import { jobs } from './jobs';

/** How many jobs are finished. Their flags are set when they are paid for. */
const mended = (game: Game) => Object.keys(game.save.flags).filter((f) => f.startsWith('mend.') && game.save.flags[f]).length;
type Part = ReturnType<Mason['part']>;
interface Mend {
  when(game: Game): boolean;
  at: P;
  build(): void;
  solid: boolean;
  /** Built the first time it is wanted. */
  part?: Part;
  /** Halos that come on with it, and how bright. */
  halos: [number, number][];
  /** Lamp that comes on with it. */
  lamp?: { at: P; color: number; radius: number; power: number };
  on: boolean;
}
export type AddMend = (x: number, y: number, z: number, when: Mend['when'], build: () => void, solid?: boolean, halos?: Mend['halos'], lamp?: Mend['lamp']) => void;

/** Everything that can be mended, out of sight until it is. Returns what to call every step. */
export function mends(r: Room, k: Kit, glows: Glows): (dt: number) => void {
  const { m } = k,
    { game } = r,
    out: Mend[] = [];
  /** Build round (x,y,z) as if it were the origin. */
  const mend: AddMend = (x, y, z, when, build, solid = false, halos = [], lamp) => void out.push({ when, at: [x, y, z], build, solid, halos, lamp, on: false });
  const flag = (name: string) => (g: Game) => !!g.save.flags[name];
  const dark = (at: P, color: number, size: number) => glows.add(r.p(...at), color, size, 0);
  const wood: Coat = { tex: 'plank', tint: 0xb99a70, solid: 'wood', cell: 9 };

  // Two jobs done and somebody finds the time to finish the bridge.
  const mid = (gap.x0 + gap.x1) / 2,
    y = bridgeY(mid),
    reach = (gap.x1 - gap.x0) / 2 + 0.12;
  mend(mid, y, gap.z, (g) => mended(g) >= 2, () => {
    m.box(0, -0.14, 0, reach * 2, 0.15, 2, wood);
    for (const s of [-1, 1]) {
      k.beam([-reach, -0.1, s * 0.98], [reach, -0.1, s * 0.98], 0.18, 0.3, { ...wood, solid: false });
      k.beam([-reach, 0.92, s], [reach, 0.92, s], 0.1, 0.09, { ...wood, solid: false });
      m.clip(0, 0, s, reach * 2, 1, 0.08, 'wood');
    }
  }, true);

  // Quillon's new lens, hung out over the stall where people can be looked at.
  mend(8.6, 4.75, 14.2, flag('mend.lenses'), () => {
    const n = 14,
      p = (r: number, i: number, d: number): P => [d, Math.cos((i / n) * 2 * Math.PI) * r, Math.sin((i / n) * 2 * Math.PI) * r],
      brass: Coat = { tex: 'sv-town', tint: 0xf0c884, solid: false, double: true };
    for (let i = 0; i < n; i++)
      for (const [a, b, c, d] of [
        [0.62, 0.1, 0.78, 0],
        [0.78, 0, 0.62, -0.1],
      ])
        m.quad(p(a, i, b), p(c, i, d), p(c, i + 1, d), p(a, i + 1, b), brass, cell('shutter'));
    const g: Coat = { tex: 'sv-town', solid: false, double: true, glow: 1 };
    m.quad([0, -0.63, -0.63], [0, -0.63, 0.63], [0, 0.63, 0.63], [0, 0.63, -0.63], g, cell('lens'));
    m.bar([0, 0.78, 0], [0, 1.5, 0], 0.025, { ...brass, tint: 0x3a322a }, 4);
    m.bar([0, 1.5, 0], [2.4, 1.2, 0], 0.05, { ...brass, tint: 0x6a5238 }, 4);
  }, false, [[dark([8.5, 4.75, 14.2], 0xf6e2b0, 3.4), 0.6]], { at: [7.9, 4.5, 14.2], color: 0xf3dcae, radius: 8, power: 0.9 });

  // Five small bells on a cord over the lace gate, for luck, or for warning. Hob says it is the same cord.
  mend(GATE.x, 6.1, GATE.z + 0.75, flag('mend.bells'), () => {
    const at = (t: number): P => [-3.6 + 7.2 * t, -0.5 * 4 * t * (1 - t), 0],
      cast: Coat = { tex: 'verdigris', tint: 0x9cb8a4, solid: false };
    for (let i = 0; i < 8; i++) m.bar(at(i / 8), at((i + 1) / 8), 0.025, { ...cast, tint: 0x4a4034 }, 3);
    for (let i = 0; i < 5; i++) {
      const [x, q] = at((i + 0.5) / 5),
        s = 0.8 + ((i * 3) % 5) * 0.12;
      m.lathe(
        x, q - 0.46 * s, 0,
        [[0, 0.2 * s], [0.06 * s, 0.16 * s], [0.28 * s, 0.11 * s], [0.38 * s, 0.03 * s], [0.46 * s, 0.02]], 7, cast,
        false
      );
      m.lathe(x, q - 0.54 * s, 0, [[0, 0.01], [0.06, 0.05], [0.12, 0.01]], 5, { ...cast, tint: 0x4a4034 });
    }
  });

  // The Three raise their flags. All of the Three wanted a different one.
  mend(11.6, 3.2, 10.4, flag('mend.flag'), () => {
    m.bar([0, 0, 0], [0, 6.2, 0], 0.09, { tex: 'sv-town', tint: 0x4a3a2c, solid: false, double: true }, 5, 0.06);
    const flags: [string, number, number, number][] = [
      ['nib', 5.9, 1.1, 2.4],
      ['bell', 4.1, 0.9, 2],
      ['comb', 2.6, 0.75, 1.6],
    ];
    flags.forEach(([name, y, w, h], i) => {
      const s = i % 2 ? 1 : -1;
      m.quad(
        [-0.1, y - h, s * (0.15 + w)], [0.05, y - h - 0.1, s * 0.15], [0, y, s * 0.1], [0, y, s * (0.1 + w)],
        { tex: 'sv-town', solid: false, double: true }, cell(name)
      );
    });
  });

  // Every job lights another string of lamps over the square.
  for (const [n, a, b] of [
    [1, [6.9, 4.1, 11], [0.4, 7.1, 0.3]],
    [3, [-2.2, 7.3, -14], [0.1, 7.1, -0.4]],
  ] as [number, P, P][]) {
    const bulbs = 9,
      at = (t: number): P => [
        a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - 0.7 * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t
      ],
      c = at(0.5);
    const halos: Mend['halos'] = Array.from({ length: bulbs }, (_, i) => {
      const [x, y, z] = at((i + 0.5) / bulbs);
      return [dark([x, y - 0.14, z], tint.lamp, 0.95), 0.5];
    });
    mend(...c, (g) => mended(g) >= n, () => {
      const rel = (t: number, d = 0): P => at(t).map((q, i) => q - c[i] - (i === 1 ? d : 0)) as P;
      for (let i = 0; i < 12; i++) m.bar(rel(i / 12), rel((i + 1) / 12), 0.018, { tint: 0x2f2820, solid: false }, 3);
    }, false, halos, { at: [c[0], c[1] - 0.3, c[2]], color: tint.lamp, radius: 8, power: 0.7 });
  }
  jobs(r, k, mend, dark);
  return () => {
    for (const w of out)
      if (w.on !== w.when(game)) {
        w.on = !w.on;
        w.part ??= m.place(m.part(w.build, w.solid), ...w.at) as Part;
        w.part.node.visible = w.on;
        if (w.part.mover) w.part.mover.solid = w.on;
        for (const [i, level] of w.halos) glows.level(i, w.on ? level : 0);
        if (w.on && w.lamp) game.light.lamp(r.p(...w.lamp.at), w.lamp.color, w.lamp.radius, w.lamp.power).live = true;
      }
  };
}
