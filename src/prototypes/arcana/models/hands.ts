/**
 * THE LINES BETWEEN THE FINGERS, on the back of an open hand from people.ts, for hands that are looked at (they hold the thing the card
 * is about). Without them a hand this size is a mitten.
 *
 *   fingers(k, 'q', 'L', 'flat', { skin, woman: true })      in build, after person(); builds `q.linesL` on `q.handL`
 */
import { mix } from '../engine/color';
import type { V3 } from '../engine/clay';
import type { Kit } from '../engine/kit';

export function fingers(k: Kit, who: string, side: 'L' | 'R', kind: 'flat' | 'palm', o: { skin: number; woman?: boolean; /** The lines themselves; otherwise a dark tone of the skin. */ color?: number }): string {
  const s = side === 'L' ? 1 : -1, curl = kind === 'flat' ? 4 : 16;
  return k.clay(`${who}.lines${side}`, { parent: `${who}.hand${side}`, scale: o.woman ? 0.88 : 1, res: 3, ink: false, shadow: false }, (c) => {
    for (let i = 0; i < 3; i++) {
      const z = 1.525 - i * 1.55, a = (curl * (0.48 + i * 0.16) * Math.PI) / 180, b = a + (curl * Math.PI) / 180, lean = (0.9 - i) * 0.044;
      // `l` along the first joint of the finger, `m` along the second, both a little off the skin.
      const p = (l: number, m: number): V3 => { const q = m ? b : a; return [s * (0.2 - l * Math.sin(a) - m * Math.sin(b) + 0.82 * Math.cos(q)), -4.6 - l * Math.cos(a) - m * Math.cos(b) - 0.82 * Math.sin(q), z + (l + m) * lean]; };
      c.tube([p(-0.9, 0), p(1, 0), p(2.9, 0), p(2.9, 1.4), p(2.9, 2.6)], [0.14, 0.26, 0.26, 0.24, 0.16], o.color ?? mix(o.skin, 0x3a1014, 0.48));
    }
  });
}
