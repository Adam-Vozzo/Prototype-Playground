import { type casting, orange, pale, steel } from './casting';
import type { Solid } from './collision';
import { districts, walls } from './course';
import { deck } from './apron';

type Point = [number, number, number];
// The pump roof meets the upper walk of the filter house at each wall jump.
// Enter on the level at the numbered building. From the bridge the player
// can stay high, drop onto the pump roof, or turn across the entire street.
export function gantries(forms: ReturnType<typeof casting>, solids: Solid[]) {
  for (const w of walls) {
    const zone = districts.find((z) => z.start < w.lip && z.end > w.lip)!;
    const { rock, trim, markings } = forms.at(w.lip);
    const axis = w.x + w.side * 5,
      y = w.y + 5,
      d = w.lip - 2.41;
    const u = (v: number) => axis + w.side * v;
    const zinc = 0xb0bab6,
      deep = 0x294145;
    const start = zone.start;
    function roof(a: number, b: number, first: number, last: number, material: number) {
      const width = b - a,
        depth = last - first,
        z = -(first + last) * 0.5,
        x = u((a + b) / 2);
      rock.box(x, y, z, width, 0.42, depth, material);
      trim.box(x, y - 0.42, z, width - 0.04, 0.14, depth - 0.04, deep);
      rock.box(x, y - 0.56, z, width - 0.18, y + 144, depth - 0.18, pale, 0, 0, 0.23);
      solids.push({ x, d: first, y, width, depth, height: y + 144 });
    }
    roof(-10.75, -7.9, start, w.start + 0.27, pale);
    roof(-7.9, -5, start, w.start - 3.2, pale);
    // Bridge the wedge between the splayed wall approach and the straight
    // half of the roof with a landing seated on both bearings.
    trim.box(u(-6.78), y + 0.04, -w.start + 1.47, 2.32, 0.16, 3.48, 0x96a4a0);
    solids.push({ x: u(-6.78), y: y + 0.04, d: w.start - 3.21, width: 2.32, height: 0.16, depth: 3.48 });
    for (const a of [-7.76, -5.79])
      for (let i = 0; i < 5; i++) {
        const z = -w.start + 3.04 - 0.78 * i;
        trim.pipe([u(a), y + 0.04, z], [u(a), y + 0.053, z], 0.047, steel, 12);
      }
    const apron = deck(forms, { start, end: w.start, x: u(-9.325), y, dx: 0, dy: 0, width: 2.85, step: false });
    apron.grate(-1.14 * w.side, start + 1.1, 3, 0.25);
    apron.cover(0, start + 7.82);
    // Paint brackets on the corners that lead to the high crossing.
    for (const shift of [-1, 1]) {
      const x = u(-8.86 + shift * 0.75);
      markings.face(
        [x - 0.066, y + 0.003, -start - 1],
        [x + 0.066, y + 0.003, -start - 1],
        [x + 0.066, y + 0.003, -start - 3.8],
        [x - 0.066, y + 0.003, -start - 3.8],
        orange,
      );
    }
    const middle = u(4.5),
      len = 1.91;
    // A pair of inlays picks up the elevated route clear of the shutter.
    for (const shift of [-0.51, 0.51]) {
      trim.box(u(-6.61 + shift), y + 0.047, -w.start + 1.55, 0.116, 0.01, 2.87, orange);
      const z = -d - len / 2 + shift;
      trim.box(u(-5.59), y + 0.005, z, 1.18, 0.01, 0.13, orange);
    }
    const top = y - 0.17;
    const p = (x: number, h: number, f: number): Point => [u(x), top + h, -d - f];
    const beam = (f: number, h: number, width: number, thick: number, colour: number) =>
      trim.box(middle, top + h, -d - f, 19, thick, width, colour);
    beam(len / 2, -0.079, len, 0.065, deep);
    for (const f of [0.061, len - 0.061]) {
      beam(f, 0, 0.122, 0.15, zinc);
      beam(f, -0.15, 0.046, 0.39, steel);
      beam(f, -0.54, 0.126, 0.056, deep);
      beam(f, -0.06, 0.136, 0.054, orange);
    }
    for (let i = 0; i < 19; i++) {
      const x = u(i - 4.5);
      trim.box(x, top - 0.143, -d - len * 0.5, 0.19, 0.26, len - 0.19, steel);
      trim.box(x, top - 0.004, -d - len * 0.5, 0.086, 0.081, len - 0.244, zinc);
      for (let j = 1; j <= (i === 18 ? 4 : 9); j++) {
        const ax = u(i - 4.5 + j * 0.1);
        trim.box(ax, top, -d - len * 0.5, 0.049, 0.08, len - 0.244, 0x839394);
      }
    }
    trim.box(u(-4.772), top - 0.003, -d - len * 0.5, 0.456, 0.08, len - 0.244, steel);
    trim.box(u(13.965), top - 0.003, -d - len * 0.5, 0.07, 0.08, len - 0.244, steel);
    for (const f of [0.46, 1.45]) {
      trim.pipe(p(-5.08, -0.64, f), p(14.62, -0.64, f), 0.212, 0x628180, 32);
      for (const x of [-4.14, -0.28, 3.58, 7.44, 11.3, 13.75]) {
        trim.pipe(p(x - 0.053, -0.64, f), p(x + 0.053, -0.64, f), 0.25, steel, 32);
        trim.box(u(x), top - 0.13, -d - f, 0.089, 0.31, 0.11, zinc);
      }
    }
    solids.push({ x: middle, d, y: top, width: 19, depth: len, height: 0.88 });
  }
}
