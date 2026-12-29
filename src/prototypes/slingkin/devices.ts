import type { Pad, Point, Waypoint } from './course';
import { radiusOf } from './physics';
import { grey, rgb } from './stack';
import type { Terrain } from './terrain';

export const paint: Record<Pad, number> = {
  spring: 0xff49b7, ice: 0x54eaff, fan: 0x28ffb9, bank: 0xff9f18,
  portal: 0xcc70ff, brake: 0xffdf12, thorn: 0xff3649,
};
const white = grey(255), black = grey(0);

type Stamp = (radius: number, draw: (x: number, z: number) => number | undefined) => void;

// Print one badge into the road drawing. Its edge is the actual trigger,
// and its exit arrow turns with the road when the player rotates the view.
export function paintPlate(stop: Waypoint, target: Point | undefined, stamp: Stamp) {
  const { kind } = stop;
  const r = radiusOf(stop);
  const colour = rgb(kind ? paint[kind] : 0xff5500);
  const dir = target ? Math.atan2(target.z - stop.z, target.x - stop.x) : 0;
  const c = Math.cos(dir), d = Math.sin(dir);
  stamp(r + .05, (x, z) => {
    const t = Math.hypot(x, z) / r;
    if (t > 1) return;
    if (!kind) {
      if (t > .82 && Math.cos(Math.atan2(z, x) * 8) > -.64) return t > .92 ? white : colour;
      return;
    }
    if (t > .9) return black;
    if (t > .78 && kind !== 'fan') return colour;
    const u = (x * c + z * d) / r, v = (z * c - x * d) / r;
    switch (kind) {
      case 'spring':
        if (Math.abs(Math.abs(v) * .83 + u - .47) < .137) return white;
        if (Math.abs(Math.abs(v) * .83 + u + .06) < .137) return colour;
        break;
      case 'ice':
        if (Math.abs(v) < .08 || Math.abs(Math.abs(v) - .44) < .105) return white;
        return grey(114);
      case 'fan':
        if (u > .35 && Math.abs(v) < (.93 - u) * .66) return white;
        if (t < .17) return white;
        if (t < .62 && Math.sin(4 * Math.atan2(v, u) + t * 4) > -.08 || t > .78) return colour;
        break;
      case 'bank':
        if (Math.abs(v) < .105 || Math.abs(v) + u < .68 && u > .035) return u > .035 ? white : colour;
        break;
      case 'portal':
        if (t > .41 && t < .58) return colour;
        if (t < .145) return white;
        break;
      case 'brake':
        if (Math.max(Math.abs(v), Math.abs(u) * .86 + Math.abs(v) * .5) < .5) return t > .29 ? colour : grey(55);
        break;
      case 'thorn':
        if ((x + z + 4 * r) % .84 < .33) return grey(47);
        break;
    }
    return black;
  });
}

export function paintDeck(p: Terrain['crossings'][number], x: number, z: number) {
  const t = x * p.dx + z * p.dz, w = Math.abs(x * p.dz - z * p.dx);
  if (Math.abs(t) > 2.5 || w > .92) return;
  if (w > .72) return w > .84 ? black : grey(179);
  const plank = (t + 2.5) / .625;
  if (plank % 1 < .23) return black;
  return grey(Math.floor(plank) % 2 ? 91 : 116);
}
