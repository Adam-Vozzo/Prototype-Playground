/** The first pair of sounding boards open like wings into the Nave. */
import { rim } from '../../hollow';
import { boards, deco, k, marble, timber, type Coat, type Kit, type Mason, type P } from './office';

const pearl = deco({ tint: 0xffefc9, glow: 0.86, double: true });
const gold = deco({ tex: 'bellmetal', tint: 0xffc549, glow: 0.84 });

export function crossing(m: Mason, r: Kit, wall: Coat) {
  const q = r.doors['ha-4'], nave = q.face === 'e';
  rim(m, r, q.id, wall, { deep: 0.63, flare: 0 });
  m.at(...q.at, q.yaw, () => {
    // Only the old 2.6 m through the wall is quiet. Step off it onto
    // the same stone or wood as on the rest of that side.
    for (const s of [-1, 1]) {
      const l = s < 0 ? -q.wide / 2 : 1.3, h = s < 0 ? -1.3 : q.wide / 2;
      m.quad([l, 0, 0.6], [h, 0, 0.6], [h, 0, 0], [l, 0, 0], nave ? { ...marble, tint: 0xb6a9ba, glow: 0.23 } : { ...boards, tint: 0xd5e8f6, glow: 0.27 });
    }
    if (nave) m.quad([-1.3, 0.025, 3], [1.3, 0.025, 3], [1.3, 0.025, 0.6], [-1.3, 0.025, 0.6], { ...k.felt, cell: 2 });
    m.quad([-1.3, 0, 0.6], [1.3, 0, 0.6], [1.3, 0, 0], [-1.3, 0, 0], { ...k.felt, cell: 2 });
    // The fluted edge cups the top of the opening, over both stalls.
    const outline = q.plan.outline!;
    const lip = (j: number, w: number, z: number): P => {
      const [x, y] = outline[j];
      // On the Nave side the shoulder carries the cut gallery post.
      return [x * (q.wide / 2 + w), y * (q.high + (nave ? 2.45 : 1.5) * w), z];
    };
    for (let j = 1; j < outline.length; j++) {
      const fold = (a: number, za: number, b: number, zb: number, coat: Coat) =>
        m.quad(lip(j - 1, a, za), lip(j, a, za), lip(j, b, zb), lip(j - 1, b, zb), coat);
      fold(0, 0.64, 0.1, 0.87, { ...pearl, tex: 'greyfelt' });
      fold(0.1, 0.87, 0.36, 1.04, deco({ tex: 'greyfelt', tint: 0x547995, glow: 0.44, double: true }));
      fold(0.36, 1.04, 0.61, 0.6, deco({ tex: 'greyfelt', tint: 0x88afc6, glow: 0.5, double: true }));
    }
    if (!nave) {
      m.box(0, -0.28, 0.3, q.wide, 0.28, 0.6, timber, 'tns');
      m.lamp(0, 5.6, 1.5, 0xffecb7, 9, 2);
      return;
    }
    for (const s of [-1, 1]) {
      // A pair of fans spring from the thickness of the wall, each
      // folded down its centre and round at the end like a flight feather.
      for (let i = 0; i < 7; i++) {
        const a = 0.08 + i * 0.157;
        const point = (t: number, side: number): P => {
          const d = (8.9 - 0.65 * i) * t, angle = a + side * 0.081;
          return [s * (4.17 + d * Math.sin(angle)), d * Math.cos(angle),
            0.91 + Math.sin(t * 2.6) * (1.17 - 0.106 * i) * (1 - 0.36 * Math.abs(side))];
        };
        for (const side of [-1, 1]) {
          const face = deco({ tex: 'greyfelt', tint: side < 0 ? 0x92c5d7 : 0x4f7698, glow: 0.54, double: true });
          m.tri(point(0, 0), point(0.6, side), point(0.6, 0), face);
          m.quad(point(0.6, 0), point(0.6, side), point(0.96, side), point(0.96, 0), face);
          const shoulder = point(0.991, side * 0.68);
          m.tri(point(0.96, 0), point(0.96, side), shoulder, face);
          m.tri(point(0.96, 0), shoulder, point(1, 0), face);
        }
        m.bar(point(0, 0), point(0.6, 0), 0.044, gold, 4);
        m.bar(point(0.6, 0), point(0.96, 0), 0.044, gold, 4);
      }
      m.lamp(4.5 * s, 3.4, 3, 0xffe3b7, 8, 1.4);
    }
  });
}

/** The perch stays put. Fold the back outwards so there is light
 * behind the singer from either side of the crossing. */
export function openStall(m: Mason, out: number) {
  m.box(0, 0, -0.45, 1.68, 0.5, 0.87, k.wood, 'b', { ...k.felt, tint: k.hue.plum });
  m.bar([-0.83, 1.1, -0.14], [0.83, 1.1, -0.14], 0.045, gold, 6);
  m.box(out * 0.9, 0, -0.45, 0.12, 2.7, 0.9, k.wood, 'b');
  m.poly(Array.from({ length: 16 }, (_, j): P => [out * 0.82, 1.66 + 0.86 * Math.cos(j * Math.PI / 8), -0.39 + 0.81 * Math.sin(j * Math.PI / 8)]), pearl);
  for (const s of [-1, 1]) {
    m.bar([s * 0.83, 0.45, -0.14], [s * 0.83, 2.57, -0.14], 0.057, gold, 6);
    m.bar([s * 0.83, 2.57, -0.14], [0, 3.54, -0.4], 0.077, gold, 6);
  }
  m.bar([0, 3.5, -0.95], [0, 3.5, -0.37], 0.064, gold, 6);
}
