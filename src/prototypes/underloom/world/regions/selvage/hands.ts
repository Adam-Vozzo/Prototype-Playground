/** The town's own Kit (areas/selvage/kit.ts) for a shape: lamps and shutters are left as marks, for `limbs` in town.live.ts to hang there. */
import { Kit, lampShape, leafShape } from '../../../areas/selvage/kit';
import { paintSelvage } from '../../../areas/selvage/paint';
import type { Mason } from '../../../areas/mason';
import { DREAMT } from '../../bake';
import type { P3, Room, ShapeKit } from '../../types';

paintSelvage();

/** The pictures a lit window can have, by number: a mark holds nothing but numbers. */
export const PANES = ['lit', 'home', 'reader', 'shop', 'doorlit'];

/**
 * The Kit, and what to call when the shape is done: it writes down what each lamp and leaf is like, three numbers to a mark. In a dream nobody comes
 * to hang them, and an arm with no lamp on it says nothing: there they are part of the walls.
 */
export function hands(m: Mason, r: ShapeKit): { k: Kit; note(): void } {
  const says: [string, P3][] = [];
  let halos = 0;
  const dreamt = r.flag(DREAMT);
  const k = new Kit(m, {
    lamp(_m, x, y, z, drop, size, phase) {
      if (dreamt) return _m.at(x, y, z, 0, () => lampShape(_m, drop, size));
      r.mark('lamp', x, y, z);
      says.push(['lamp is', [drop, size, phase]]);
    },
    leaf(_m, x, y, z, open, w, h, color, phase) {
      if (dreamt) return _m.at(x, y, z, open, () => leafShape(_m, w, h, color));
      r.mark('leaf', x, y, z);
      says.push(['leaf is', [open, w, h]], ['leaf has', [color, phase, 0]]);
    },
    halo(_m, x, y, z, color, size, level, waver) {
      r.halo(x, y, z, color, size, level, waver);
      // What still burns over the wash lies on it in streaks.
      if (k.drowned > -Infinity) r.mark('burns', x, y, z);
      return halos++;
    },
    // What the wash put out (changes.live.ts shows it going, and coming back).
    doused(_m, x, y, z, color, size, level) {
      r.mark('doused', x, y, z);
      says.push(['doused is', [color, size, level]]);
    },
    dark(_m, corners, name) {
      for (const p of corners) r.mark('pane', ...p);
      says.push(['pane is', [Math.max(0, PANES.indexOf(name)), 0, 0]]);
    },
  });
  return { k, note: () => says.forEach(([name, n]) => r.mark(name, ...n)) };
}
/** The numbers again, in the same order. */
export function told(r: Room, name: string): P3[] {
  if (!r.has(name)) return [];
  const o = r.p(0, 0, 0);
  return r.marks(name).map(({ at }) => [at.x - o.x, at.y - o.y, at.z - o.z]);
}
