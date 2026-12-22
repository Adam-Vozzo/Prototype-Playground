/** The four suits and other things held in the hand. Each stands on its own origin; grips run along +y through it. */
import type { V3 } from '../engine/clay';
import type { Kit, NodeOpts } from '../engine/kit';

/** An arming sword. The grip is at the origin, the blade rises along +y. ~96 units long at size 1. */
export function sword(k: Kit, name: string, o: NodeOpts & { size?: number; steel?: number; gold?: number; grip?: number; res?: number } = {}): string {
  const { size = 1, steel = 0xc4d2dc, gold = 0xe0b24a, grip = 0x3a2230, res = 1.6, ...node } = o;
  return k.clay(name, { ...node, res }, (c) => c.at([0, 0, 0], 0, () => {
    const L = 76, y0 = 8;
    c.metal(() => {
      // Diamond section with a fuller two thirds of the way up.
      c.shape([-3.1, y0, -1, 3.1, y0 + L, 1], (x, y, z) => {
        const v = (y - y0) / L, w = (3.2 - 1.3 * v) * Math.min(1, Math.sqrt(Math.max(0, 1 - v) / 0.2)), th = 1.0 - 0.2 * v;
        return Math.max((Math.abs(x) / Math.max(w, 0.05) + Math.abs(z) / th - 1) * th * 0.7, y0 - y, y - y0 - L);
      }, steel);
      c.cut(() => { c.limb([0, y0 + 1, 1.15], [0, y0 + L * 0.62, 1.0], 0.55, 0.4, steel); c.limb([0, y0 + 1, -1.15], [0, y0 + L * 0.62, -1.0], 0.55, 0.4, steel); });
      c.soft(0.8, () => { c.tube([[-10.5, 7.6, 0], [-5, 6.5, 0], [0, 6.3, 0], [5, 6.5, 0], [10.5, 7.6, 0]] as V3[], [1.25, 1.0, 1.4, 1.0, 1.25], gold); c.ball(0, 6.6, 0, [2.6, 1.7, 1.7], gold); });
      c.mirror(() => c.ball(11, 7.8, 0, 1.6, gold));
      c.at([0, -7.6, 0], 0, () => { c.lathe(0, 0, 0, [[-0.2, 0.2], [0, 0]], gold); c.ball(0, 0, 0, [3.0, 3.0, 1.7], gold); c.ring(0, 0, 1.2, 1.7, 0.3, 'z', gold); });
    });
    c.gloss(() => c.ball(0, -7.6, 1.4, [1.1, 1.1, 0.8], 0x8f2338));
    c.lathe(0, 0, 0, [[-5.4, 1.25], [0, 1.55], [5.4, 1.35]], (_x, y) => (((y * 0.9) % 1) + 1) % 1 < 0.3 ? gold : grip);
  }, size));
}
