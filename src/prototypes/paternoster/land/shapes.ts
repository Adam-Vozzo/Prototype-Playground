/** Paint, measurements and little builders shared by every model on the floors. */
import { Shape, type Look, type V3 } from '../look/mesh';
import type { Tile } from '../look/tiles';
import { c3, quad } from './bake';

export interface PartDef {
  make(): Shape;
  /** Circles bodies bump into: x, z, radius. */
  solid?: readonly (readonly [number, number, number])[];
  h?: number;
  /** Taller than your chest and out in the room: turns see-through in front of the Fitter. */
  peek?: boolean;
  /** Whole cells it fills, for Ctx.cover. */
  cells?: readonly [number, number];
  /** Width along the wall, for Ctx.north. */
  w?: number;
  lamp?: { at: V3; r: number; color: number; flicker?: number; halo?: number; cone?: number };
}

/** Paint, used everywhere. Oxide orange is the Fitter's and isn't here. */
export const HUE = {
  cream: 0xdccfae,
  chalk: 0x8fa8bc,
  navy: 0x4a5a72,
  plum: 0x6a4a5c,
  brick: 0x9a5a4a,
  mustard: 0xd0a040,
  moss: 0x748a56,
  leaf: 0x6f9350,
  wood: 0xa07850,
  dark: 0x3c3640,
  steel: 0x8c8c94,
  concrete: 0xa49ca0,
  paper: 0xe4dcc4,
  glass: 0x5a6a7c,
  lit: 0xffc878,
  pink: 0xc08890,
} as const;
const H = HUE;

/** A flat picture facing +Z, one side only: two triangles. */
export function decal(s: Shape, x: number, y: number, z: number, w: number, h: number, tile: Tile, color: number, glow = 0): Shape {
  const c = c3(color);
  quad(s, [x - w / 2, y - h / 2, z], [x + w / 2, y - h / 2, z], [x + w / 2, y + h / 2, z], [x - w / 2, y + h / 2, z], [0, 0, 1, 1], tile, [c, c, c, c], glow);
  return s;
}
/** Flat on the floor. */
export function mat(s: Shape, x: number, y: number, z: number, w: number, d: number, tile: Tile, color: number, glow = 0, uv: readonly [number, number, number, number] = [0, 0, 1, 1]): Shape {
  const c = c3(color);
  quad(s, [x - w / 2, y, z + d / 2], [x + w / 2, y, z + d / 2], [x + w / 2, y, z - d / 2], [x - w / 2, y, z - d / 2], uv, tile, [c, c, c, c], glow);
  return s;
}
export function legs(s: Shape, w: number, d: number, h: number, t: number, o: Look, y = 0): Shape {
  for (const x of [-1, 1]) for (const z of [-1, 1]) s.box(t, h, t, { ...o, at: [x * (w / 2 - t / 2), y + h / 2, z * (d / 2 - t / 2)] });
  return s;
}
/** Tufts of leaves. */
export function bush(s: Shape, x: number, y: number, z: number, r: number, color: number = H.leaf): Shape {
  s.lump(r, { at: [x, y + r * 0.6, z], rot: [0.4, x * 3, 0.2], color, top: 0x9ab868, tile: 'leaf', sway: 0.12, bend: r * 0.25 });
  return s;
}
/** Someone's washing on a line `len` long, `y` up, running along X. */
export function washing(s: Shape, len: number, y: number, z: number, pick: number): Shape {
  const sheets: [number, number, number, Tile][] = [
    [1.15, 1.25, 0xe2dccc, 'canvas'], [0.7, 0.75, 0x7f9cb4, 'knit'], [0.5, 0.95, 0x5c5a72, 'canvas'], [1.3, 1.1, 0xc9a6a0, 'quilt'],
    [0.62, 0.7, 0xd6b25c, 'knit'], [0.24, 0.42, 0xd8d0c0, 'knit'], [0.24, 0.42, 0xb0646a, 'knit'], [0.95, 1.2, 0x9fb2a0, 'wallpaper'],
  ];
  let x = -len / 2 + 0.35;
  for (let i = pick; ; i++) {
    const [w, h, color, tile] = sheets[(i * 5) % sheets.length];
    if (x + w > len / 2 - 0.3) break;
    const c = c3(color);
    const lo = c3(color, 0.8);
    const sag = 0.1 * (1 - (2 * (x + w / 2)) / len) * (1 + (2 * (x + w / 2)) / len);
    const t = y - sag;
    // hangs from the line, so the bottom swings
    quad(s, [x, t - h, z], [x + w, t - h, z], [x + w, t, z], [x, t, z], [0, 0, w, h], tile, [lo, lo, c, c], 0, 0.5);
    quad(s, [x + w, t - h, z], [x, t - h, z], [x, t, z], [x + w, t, z], [0, 0, w, h], tile, [lo, lo, c, c], 0, 0.5);
    x += w + 0.14;
  }
  s.bar([-len / 2, y, z], [0, y - 0.1, z], 0.022, { color: H.dark, tile: 'cable' });
  s.bar([0, y - 0.1, z], [len / 2, y, z], 0.022, { color: H.dark, tile: 'cable' });
  return s;
}
