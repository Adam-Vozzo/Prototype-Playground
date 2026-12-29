import { type casting, pale, steel } from './casting';
import type { createFlora } from './flora';
import type { Solid } from './collision';
import { randomSource, seed, yards } from './course';

type Point = [number, number, number];

// The two banks of flats sit on different lift cores. Align the transverse
// street with the real alley crossing so the sightline through it stays clear.
export function serviceFlats(
  forms: ReturnType<typeof casting>,
  plants: ReturnType<typeof createFlora>,
  solids: Solid[],
  x: number,
  y: number,
  d: number,
  side: number,
  length: number,
  extent: number,
  late: boolean,
) {
  const yard = yards.find((yard) => yard.first.start === d);
  const rand = randomSource(seed ^ Math.round(d * 1219) ^ (late ? 9007 : 707));
  const { rock, trim, panes } = forms.at(d + length * 0.5);
  const stone = pale,
    zinc = 0x84918c,
    seal = 0x243334,
    warm = 0xffe8b7;
  const colors = [0x3e7178, 0x965038, 0x5c7468, 0xbc7a40, 0x466274];
  const textiles = [0xece7d7, 0x68788f, 0xc28268, 0xd7e8e9, 0x448389];
  for (const bank of [-1, 1]) {
    const split = (length - 19) * (bank === 1 ? 0.447 : 0.564);
    const tall = bank > 0 !== late;
    building(1.22, split - 0.5, 0, tall ? 4 : 6, tall ? 0.54 : 0, bank);
    building(split + 0.5, length - 19.23, 0, tall ? 5 : 4, tall ? 0 : 1.08, bank);
    building(length - 14.32, length - 1.22, -1.25, tall ? 6 : 4, 0.28 + rand() * 0.71, bank);
  }

  function building(start: number, end: number, base: number, floors: number, setback: number, bank: number) {
    const t = bank * side;
    const X = (u: number) => x + t * (extent + u);
    const Z = (v: number) => -d - v;
    const p = (u: number, v: number, h: number): Point => [X(u), y + h, Z(v)];
    const contact = (a: number, b: number, l: number, r: number, top: number, h: number) =>
      solids.push({ x: X((a + b) * 0.5), d: d + l, y: y + top, width: b - a, depth: r - l, height: h });
    function box(
      a: number,
      b: number,
      l: number,
      r: number,
      top: number,
      h: number,
      c: number,
      batch = trim,
      solid = false,
    ) {
      batch.box(...p((a + b) * 0.5, (l + r) * 0.5, top), b - a, h, r - l, c, 0, 0, h > 9 ? 0.52 : 0.78);
      if (solid) contact(a, b, l, r, top, h);
    }
    function cast(a: number, b: number, l: number, r: number, top: number, h: number, c = pale) {
      box(a, b, l, r, top, h, c, rock, true);
    }
    const front = setback,
      back = 10.7 + rand() * 2,
      wall = front + 1.47,
      cap = base + 3.35 * floors;
    const height = cap + y + 135;
    const color = colors[Math.floor(rand() * colors.length)];
    const timber = rand() < 0.45 ? 0x9e714c : 0xc29b71;
    const bays = Math.max(2, Math.round((end - start) / 5.25));
    const pitch = (end - start - 0.54) / bays;
    const plinth = base + 6.7;
    // The stair hall and the workshops occupy the thick podium. Two storeys
    // up the wall steps back, exposing sheltered balconies and blade walls.
    cast(wall, back, start, end, cap, height, stone);
    cast(front, wall, start, end, plinth - 0.31, height + plinth - cap - 0.31, stone);
    cast(front - 0.07, wall, start - 0.05, end + 0.05, plinth, 0.31);
    cast(front - 0.09, back + 0.11, start - 0.1, end + 0.1, cap + 0.31, 0.31);
    cast(wall + 0.7, wall + 4.7, start + 0.86, start + 4.42, cap + 1.72, 1.41, stone);
    cast(wall + 0.61, wall + 4.79, start + 0.77, start + 4.51, cap + 1.89, 0.17);
    box(wall + 0.67, wall + 0.72, start + 1.12, start + 4.05, cap + 1.53, 0.72, seal);
    for (let j = 0; j < 5; j++)
      box(wall + 0.58, wall + 0.68, start + 1.1, start + 4.07, cap + 1.51 - 0.151 * j, 0.048, zinc);
    // Extend the pavement to the entrances. The two street slabs
    // stop at the alley line and the building foundations take over here.
    if (front > 0) cast(0, front, start, end, base, base + y + 135, stone);
    if (start === 1.22) {
      cast(0, 3.18, end, end + 1, base, base + y + 135, stone);
      cast(2.57, 3.18, end, end + 1, base + 0.81, 0.81);
      plants.shrub(...p(2.89, end + 0.49, base + 0.8), 0.82);
    }
    const G = base;
    const doorCenter = start + 0.27 + pitch * 0.5;
    for (const [a, b] of [
      [start + 0.01, doorCenter - 1.05],
      [doorCenter + 1.05, end - 0.01],
    ]) {
      box(front - 0.048, front, a, b, G + 0.62, 0.64, color);
      box(front - 0.074, front, a, b, G + 0.66, 0.043, zinc);
    }
    box(front - 0.16, front, start + 0.03, end - 0.03, G + 3.47, 0.26, stone, rock, true);
    // Wrapped return glazing at the ends of each block. Its front frame and
    // the projecting slab have separate reveals and cast real shadows.
    for (let k = 0; k < floors; k++) {
      const h = G + 3.35 * k;
      const a = wall + 0.86,
        b = back - 1.36,
        bottom = h + 0.88,
        top = h + 2.71;
      const v = start - 0.026;
      const l = t === 1 ? a : b,
        r = t === 1 ? b : a;
      panes.face(
        p(l, v, bottom),
        p(r, v, bottom),
        p(r, v, top),
        p(l, v, top),
        0x637780,
        0.82,
        1,
        undefined,
        [0, 0, 1, 0, 1, 1, 0, 1],
      );
      box(a - 0.1, b + 0.1, start - 0.143, start, top + 0.102, 0.113, stone, rock);
      box(a - 0.1, b + 0.1, start - 0.18, start, bottom + 0.044, 0.124, zinc);
      for (let j = 0; j <= 5; j++) {
        const u = a + ((b - a) * j) / 5;
        const m = u - 0.048 * t,
          n = u + 0.048 * t;
        trim.face(
          p(m, v - 0.018, bottom),
          p(n, v - 0.018, bottom),
          p(n, v - 0.018, top),
          p(m, v - 0.018, top),
          steel,
        );
      }
      if (k > 2) cast(front - 0.07, wall, start, end, h, 0.23);
    }
    // Local u increases away from the court. Reverse the glass normal on
    // the other bank so both homes look into the street.
    function sash(u: number, a: number, b: number, h: number, H: number, door = false) {
      const l = t > 0 ? b : a,
        r = t > 0 ? a : b;
      const shade = rand() < 0.38 && !door ? 0x8c8981 : 0x4c6c76;
      panes.face(
        p(u - 0.02, l, h),
        p(u - 0.02, r, h),
        p(u - 0.02, r, H),
        p(u - 0.02, l, H),
        shade,
        0.8,
        1,
        undefined,
        [0, 0, 1, 0, 1, 1, 0, 1],
      );
      box(u - 0.105, u, a - 0.054, b + 0.054, H + 0.08, 0.088, steel);
      box(u - 0.126, u, a - 0.054, b + 0.054, h + 0.019, 0.083, door ? steel : zinc);
      const n = Math.max(2, Math.round((b - a) / 1.48));
      for (let j = 0; j <= n; j++) {
        const v = a + ((b - a) * j) / n;
        if (door && h > G + 4) {
          const a = v + 0.036 * t,
            b = v - 0.036 * t;
          trim.face(p(u - 0.039, a, h), p(u - 0.039, b, h), p(u - 0.039, b, H), p(u - 0.039, a, H), seal);
        } else box(u - 0.075, u, v - 0.034, v + 0.034, H, H - h, seal);
      }
      if (!door || h < G + 4) box(u - 0.082, u - 0.035, a, b, H - 0.46, 0.046, zinc);
    }
    // The two district heating pipes must end at a solid service duct.
    // Shorten the adjacent lights instead of running pipes through glass.
    const socket = start === 1.22 && bank === 1 && yard ? yard.portal - 0.27 : undefined;
    if (socket !== undefined) {
      cast(-0.135, front + 0.02, socket - 0.473, socket + 0.473, G + 6.39, 2.92, stone);
      box(-0.172, -0.133, socket - 0.402, socket + 0.402, G + 5.527, 1.121, steel);
      for (const h of [4.76, 5.18]) {
        trim.pipe(p(-0.164, socket, G + h), p(-0.21, socket, G + h), 0.189, zinc, 24);
        trim.pipe(p(-0.208, socket, G + h), p(-0.247, socket, G + h), 0.151, seal, 24);
      }
    }
    for (let j = 0; j <= bays; j++) {
      const edge = start + 0.27 + j * pitch;
      cast(front + 0.03, wall, edge - 0.106, edge + 0.106, cap, cap - plinth, stone);
      if (j >= bays) continue;
      const l = edge + 0.106,
        r = edge + pitch - 0.106,
        mid = (l + r) * 0.5;
      if (j === 0) {
        // Intercom, mail slots and a double leaf lobby door.
        sash(front, mid - 1.05, mid + 1.05, G + 0.052, G + 2.73, true);
        for (const q of [-1, 1]) {
          const a = mid + q * 0.15;
          const stem = front - 0.135;
          trim.pipe(p(stem, a, G + 0.81), p(stem, a, G + 1.55), 0.019, 0xd8ba81, 20);
          for (const level of [0.89, 1.47]) {
            trim.pipe(p(front - 0.015, a, G + level), p(stem, a, G + level), 0.014, 0xb4956a, 14);
            trim.pipe(p(front - 0.016, a, G + level), p(front - 0.043, a, G + level), 0.033, steel, 16);
          }
          const centre = mid + q * 0.52;
          box(front - 0.072, front - 0.017, centre - 0.475, centre + 0.475, G + 0.24, 0.185, 0x938b75);
          box(front - 0.033, front - 0.017, centre - 0.48, centre + 0.48, G + 1.056, 0.035, 0xd3c297);
        }
        letterboxes(mid + 1.44);
        box(front - 0.29, front, mid - 1.39, mid + 1.39, G + 2.984, 0.119, color, trim, true);
        box(front - 0.25, front - 0.103, mid - 0.61, mid + 0.61, G + 2.871, 0.037, steel);
        box(front - 0.238, front - 0.115, mid - 0.58, mid + 0.58, G + 2.836, 0.029, warm);
      } else {
        sash(front, l + 0.33, r - 0.33, G + 0.81, G + 2.73);
        box(front - 0.171, front, l + 0.22, r - 0.22, G + 2.994, 0.114, color);
        if (j % 2 === 1) {
          cast(front - 0.292, front, l + 0.57, r - 0.57, G + 0.788, 0.268);
          box(front - 0.263, front - 0.025, l + 0.62, r - 0.62, G + 0.797, 0.018, 0x52432f);
          for (const v of [mid - 0.74, mid + 0.13, mid + 0.72]) {
            plants.shrub(...p(front - 0.123, v, G + 0.78), 0.47 + rand() * 0.14);
          }
        }
      }
      if (socket !== undefined && socket + 0.58 > l + 0.32 && socket - 0.58 < r - 0.32) {
        if (socket - l > 1.76) sash(front, l + 0.32, socket - 0.57, G + 4.26, G + 6.06);
        if (r - socket > 1.76) sash(front, socket + 0.57, r - 0.32, G + 4.26, G + 6.06);
      } else sash(front, l + 0.32, r - 0.32, G + 4.26, G + 6.06);
      if (j === bays - 1 && (socket === undefined || socket + 0.57 < l + 0.32 || socket - 0.57 > l + 1.453))
        for (let slat = 0; slat < 8; slat++) {
          const v = l + 0.31 + slat * 0.138;
          box(front - 0.208, front - 0.068, v, v + 0.064, G + 6.086, 1.827, timber);
        }
      for (let k = 2; k < floors; k++) {
        const h = base + 3.35 * k;
        sash(wall, l + 0.153, r - 0.153, h + 0.113, h + 2.773, true);
        const concrete = (k + j + floors) % 3 === 0 && !(k === 2 && j === 0);
        const u = front + 0.107;
        if (concrete) cast(front - 0.043, front + 0.302, l, r, h + 0.765, 0.765);
        else
          for (const level of [0.357, 0.674]) {
            box(u - 0.021, u + 0.026, l, r, h + level, 0.031, zinc);
          }
        if (!concrete) box(u - 0.028, u + 0.028, mid - 0.028, mid + 0.028, h + 1.04, 1.044, steel);
        box(u - 0.045, u + 0.045, l, r, h + 1.094, 0.06, steel);
        contact(u - 0.045, u + 0.045, l, r, h + 1.094, 1.094);
        if (concrete) {
          plants.shrub(...p(u, mid - 0.32, h + 0.748), 0.53);
          plants.vine(...p(front - 0.038, mid - 0.32, h + 0.754), 1.43 + rand() * 1.01, (-t * Math.PI) / 2);
        } else if (k === 2 && j === 0) {
          washing(l, r, h);
        } else if (rand() < 0.51) {
          const w = (r - l) * 0.36,
            c = rand() < 0.43 ? l : r - w;
          box(wall - 0.18, wall - 0.091, c, c + w, h + 2.8, 2.69, timber);
          for (let i = 0; i < 5; i++) {
            const v = c + (w * i) / 5,
              a = t > 0 ? v + 0.042 : v,
              b = t > 0 ? v : v + 0.042;
            trim.face(
              p(wall - 0.186, a, h + 0.11),
              p(wall - 0.186, b, h + 0.11),
              p(wall - 0.186, b, h + 2.79),
              p(wall - 0.186, a, h + 2.79),
              seal,
            );
          }
        }
      }
    }
    // Paired drain saddles terminate at the underside of the transfer
    // slab and use a flanged shoe at the base of the painted dado.
    const v = end - 0.178,
      u = front - 0.111;
    trim.pipe(p(u, v, G - 0.04), p(u, v, plinth - 0.301), 0.079, steel, 20);
    for (const h of [0.16, 1.82, 4.53, 6.37]) {
      trim.pipe(p(u, v, G + h - 0.056), p(u, v, G + h + 0.009), 0.097, zinc, 16);
      box(u, front + 0.01, v - 0.044, v + 0.044, G + h, 0.037, steel);
    }
    contact(u - 0.098, front, v - 0.097, v + 0.097, plinth - 0.31, 6.39);
    // Spill ivy down the front from a planted roof. Keep the seat against
    // the parapet so its roots visibly follow the concrete.
    cast(front, wall - 0.21, end - 4.03, end - 0.14, cap + 0.84, 0.53);
    for (const z of [end - 1.2, end - 2.97]) {
      plants.shrub(...p(front + 0.54, z, cap + 0.83), 0.88);
      plants.vine(...p(front, z, cap + 0.82), 2.1 + rand() * 2.4, (-t * Math.PI) / 2);
    }

    // Five through-wall mail slots under a folded rain cap. Local +u is
    // right as seen by someone standing outside, on either bank.
    function letterboxes(v: number) {
      const at = (u: number, h: number, z: number) => p(front - z, v - u * t, G + h);
      const satin = 0xb9af99,
        brass = 0xccac79,
        enamel = 0x647975;
      const rectangle = (u: number, h: number, w: number, height: number, z: number) =>
        [
          at(u - w / 2, h - height / 2, z),
          at(u + w / 2, h - height / 2, z),
          at(u + w / 2, h + height / 2, z),
          at(u - w / 2, h + height / 2, z),
        ] as [Point, Point, Point, Point];
      const bevel = (a: Point[], b: Point[], tint: number) => {
        for (let j = 0; j < 4; j++) {
          const k = (j + 1) % 4;
          trim.face(a[j], a[k], b[k], b[j], tint);
        }
      };
      const centre = 1.227;
      const surround = rectangle(0, centre, 0.492, 0.935, 0.129);
      bevel(rectangle(0, centre, 0.492, 0.935, 0), surround, enamel);
      bevel(surround, rectangle(0, centre, 0.484, 0.927, 0.134), satin);
      bevel(rectangle(0, centre, 0.484, 0.927, 0.134), rectangle(0, centre, 0.452, 0.896, 0.134), enamel);
      bevel(rectangle(0, centre, 0.452, 0.896, 0.134), rectangle(0, centre, 0.452, 0.896, 0.093), steel);
      trim.face(...rectangle(0, centre, 0.458, 0.9, 0.096), 0x11181a);
      box(front - 0.16, front, v - 0.253, v + 0.253, G + 1.706, 0.015, enamel);
      for (let i = 0; i < 5; i++) {
        const h = centre + 0.178 * (2 - i);
        const panel = rectangle(0, h, 0.44, 0.167, 0.126);
        const slot = rectangle(0, h + 0.035, 0.298, 0.038, 0.126);
        const metal = i === floors - 2 ? 0xb9b9a7 : 0x90a09b;
        bevel(rectangle(0, h, 0.447, 0.174, 0.113), panel, 0xcbd1c8);
        bevel(panel, slot, metal);
        bevel(slot, rectangle(0, h + 0.035, 0.298, 0.038, 0.094), steel);
        // Rounded shell pull. The open bottom edge leaves a finger recess
        // and the lip at the top slopes down to shed rain.
        const lip = (a: number, b: number, z: number, offset: number) => {
          const w = 0.159;
          const lo = at(-w, h + a, z),
            ro = at(w, h + a, z);
          const hi = at(-0.159, h + b, offset),
            ri = at(0.159, h + b, offset);
          trim.face(lo, ro, ri, hi, satin);
        };
        lip(0.05, 0.066, 0.148, 0.125);
        lip(0.041, 0.05, 0.15, 0.148);
        lip(0.042, 0.041, 0.125, 0.15);
        for (const side of [-1, 1]) {
          const end = (h0: number, z: number) => at(side * 0.159, h + h0, z);
          const a = end(0.042, 0.125),
            b = end(0.041, 0.15),
            c = end(0.05, 0.148),
            d = end(0.066, 0.125);
          if (side === -1) trim.face(a, b, c, d, satin);
          else trim.face(b, a, d, c, satin);
        }
        const cup = (a: number, r: number) =>
          at(
            Math.sin(a) * 0.063 * r,
            h - 0.054 + Math.cos(a) * 0.041 * r,
            0.125 + 0.028 * Math.sqrt(1 - r * r),
          );
        const normal = (a: number, r: number): Point => {
          const nx = (Math.sin(a) * r) / 0.063,
            ny = (Math.cos(a) * r) / 0.041,
            nz = Math.sqrt(1 - r * r) / 0.028;
          const len = Math.hypot(nx, ny, nz);
          return [(-t * nz) / len, ny / len, (t * nx) / len];
        };
        for (let seg = 0; seg < 14; seg++) {
          const a = (seg / 14 - 0.5) * Math.PI,
            b = a + Math.PI / 14;
          for (const [r, k] of [
            [1, 0.88],
            [0.88, 0.6],
            [0.6, 0.025],
          ])
            trim.face(cup(a, r), cup(a, k), cup(b, k), cup(b, r), brass, 1, 1, [
              normal(a, r),
              normal(a, k),
              normal(b, k),
              normal(b, r),
            ]);
        }
        // Key cylinder, vertical keyway and a ticket slid under a folded clip.
        trim.pipe(at(0.164, h - 0.032, 0.124), at(0.164, h - 0.032, 0.136), 0.0155, brass, 16);
        trim.face(...rectangle(0.164, h - 0.032, 0.0035, 0.016, 0.137), seal);
        trim.face(...rectangle(-0.139, h - 0.033, 0.116, 0.042, 0.128), steel);
        trim.face(
          ...rectangle(-0.139, h - 0.033, 0.108, 0.034, 0.1295),
          [0xe9e0c6, 0xc1cbd2, 0xc3ac85, 0xf3ecd5, 0xc1c6b5][(i + floors) % 5],
        );
        for (const side of [-1, 1])
          trim.face(...rectangle(-0.139 + side * 0.052, h - 0.033, 0.008, 0.039, 0.131), satin);
        if (i === (floors + bank + Math.floor(start)) % 5) {
          // A delivered letter caught under the flap.
          const note = (x: number, y: number) =>
            at(x - 0.014, h + 0.032 - y - 0.045 * x, 0.114 + Math.min(0.03, y) * 1.45 + y * 0.14);
          for (const [a, b] of [
            [0, 0.03],
            [0.03, 0.082],
          ]) {
            const sheet = [note(-0.106, b), note(0.106, b), note(0.106, a), note(-0.106, a)] as const;
            trim.face(...sheet, 0xf1e1bf);
            trim.face(sheet[1], sheet[0], sheet[3], sheet[2], 0xd3bea3);
          }
          const tape = (u: number, y: number) => at(u - 0.014, h + 0.032 - y - 0.045 * u, 0.159 + y * 0.14);
          trim.face(tape(0.028, 0.072), tape(0.087, 0.072), tape(0.087, 0.058), tape(0.028, 0.058), 0xbe7953);
        }
      }
    }

    function washing(a: number, b: number, h: number) {
      const lo = a - 0.002,
        hi = b + 0.002;
      const clothesline = front + 0.58;
      const cord = (v: number) => h + 2.38 - 0.123 * Math.sin((Math.PI * (v - lo)) / (hi - lo));
      // Turned up hems and pegs on a slightly slack line. Cloth ridges
      // follow each hanging panel and catch the light from either side.
      for (let j = 0; j < 8; j++) {
        const v = lo + ((hi - lo) * j) / 8,
          w = lo + ((hi - lo) * (j + 1)) / 8;
        const l = t > 0 ? w : v,
          r = t > 0 ? v : w;
        trim.face(
          p(clothesline, l, cord(l) - 0.014),
          p(clothesline, r, cord(r) - 0.014),
          p(clothesline, r, cord(r)),
          p(clothesline, l, cord(l)),
          steel,
        );
      }
      for (let i = 0; i < 4; i++) {
        const v0 = lo + (hi - lo) * (0.059 + i * 0.233);
        const width = (hi - lo) * (0.149 + rand() * 0.052);
        const drop = 0.67 + rand() * 0.55,
          color = textiles[(i + floors) % textiles.length];
        const pt = (s: number, q: number): Point => {
          const v = v0 + width * s;
          return p(
            clothesline - 0.061 * Math.sin(s * 13.2) * Math.sin(q * 2.18) - q * q * 0.105,
            v,
            cord(v) - q * (drop + 0.061 * Math.sin(s * 3.14)),
          );
        };
        for (const j of [0.084, 0.915]) {
          const v = v0 + j * width;
          box(clothesline - 0.025, clothesline + 0.024, v - 0.017, v + 0.017, cord(v) + 0.03, 0.091, timber);
        }
        for (let j = 0; j < 8; j++) {
          const l = (t === 1 ? j + 1 : j) / 8,
            r = (t === 1 ? j : j + 1) / 8;
          for (const [q, w] of [
            [0, 0.47],
            [0.47, 0.91],
            [0.91, 0.96],
            [0.96, 1],
          ]) {
            trim.face(pt(l, w), pt(r, w), pt(r, q), pt(l, q), q === 0.91 ? 0xe2d1b5 : color, 0.86, 1);
          }
        }
      }
    }
  }
}
