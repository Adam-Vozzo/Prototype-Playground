import { type casting, orange, pale, steel } from './casting';
import { center, height, stations } from './course';
import type { Solid } from './collision';
import { fenestration } from './fenestration';
import type { createFlora } from './flora';

type Point = [number, number, number];

// An elevated public concourse and a sunken service entrance share the
// same courtyard. The commuter deck stays level as the ramp falls away.
// Along the back, roofs on the inside of the turn skip the whole hairpin.
export function concourses(
  forms: ReturnType<typeof casting>,
  plants: ReturnType<typeof createFlora>,
  solids: Solid[],
) {
  const glazing = fenestration(forms);
  for (const { ramp, floor, turn, returnRun, exit, side } of stations) {
    const { rock, trim, markings, wood } = forms.at(floor.start);
    const u = (x: number) => ramp.x + side * x;
    const y = (h: number) => floor.y + h;
    const pt = (x: number, h: number, d: number): Point => [u(x), y(h), -d];
    function slab(x: number, h: number, d: number, w: number, t: number, l: number, shift = 0, rise = 0) {
      rock.box(u(x), y(h), -d - l * 0.5, w, t, l, pale, side * shift, rise);
      solids.push({
        x: u(x),
        y: y(h),
        d,
        width: w,
        depth: l,
        height: t,
        dx: (side * shift) / l,
        dy: rise / l,
      });
    }
    function mark(x: number, h: number, d: number, w: number, arrival = false) {
      markings.box(u(x), y(h) + 0.005, -d, w, 0.012, 0.185, orange);
      for (const end of [-1, 1])
        for (let k = 0; k < 3; k++)
          markings.box(
            u(x + end * (w * 0.5 - 0.39)),
            y(h) + 0.006,
            -d + (arrival ? -1 : 1) * (0.32 + k * 0.22),
            0.28,
            0.012,
            0.072,
            pale,
          );
    }
    // Lay out the painted chevrons in the local tangent plane. The split
    // and rejoin can both be seen in advance when running at full speed.
    function arrows(x: number, h: number, d: number, dx = 0, dy = 0) {
      for (const sign of [-1, 1])
        for (const back of [0, 1.04]) {
          const at = (a: number, f: number) =>
            pt(x + a + dx * (f - back), h + 0.005 + dy * (f - back), d + f - back);
          markings.face(at(0.86 * sign, 0), at(0, 0.57), at(0, 0.88), at(0.86 * sign, 0.31), orange);
        }
    }
    const tint = 0x778883,
      zinc = 0x96a29e;
    function edge(x: number, h: number, d: number, len: number) {
      const top = h + 1.05;
      const n = Math.ceil(len / 2.1);
      for (let i = 0; i <= n; i++) {
        const at = d + (len * i) / n;
        trim.pipe(pt(x, h, at), pt(x, h + 0.046, at), 0.109, steel);
        trim.pipe(pt(x, h + 0.04, at), pt(x, top, at), 0.037, tint);
      }
      for (const k of [top, top - 0.49])
        trim.pipe(pt(x, k, d - 0.036), pt(x, k, d + len + 0.036), 0.043, steel);
      solids.push({ x: u(x), y: y(top + 0.04), d: d - 0.04, width: 0.1, depth: len + 0.08, height: 1.09 });
    }
    function bed(x: number, h: number, d: number, w: number, len: number, trail = false, rear = false) {
      slab(x, h + 0.41, d, w, 0.42, len);
      plants.meadow(u(x), y(h + 0.41), -d - len / 2, w - 0.15, len - 0.16, 0.78);
      for (let j = 0; j < Math.floor(w); j++) {
        const v = x - w * 0.5 + 0.52 + j;
        if (j % 2 === 0) plants.shrub(u(v), y(h + 0.41), -d - 0.46, 0.4 + (j % 3) * 0.17);
        if (trail && j % 5 < 2)
          plants.vine(
            u(v),
            y(h + 0.4),
            rear ? -d - len - 0.025 : -d + 0.025,
            1.4 + 0.8 * Math.sin(v),
            rear ? Math.PI : 0,
          );
      }
    }
    const a = floor.start,
      b = floor.end,
      span = b - a,
      head = a - 0.4,
      end = b - 1;
    const front = ramp.start + 4.7;
    // A rounded projecting balcony above the station's intake gallery.
    // Use concentric sweeps for the exposed fascia, shadow joint and soffit.
    // Their outer profiles also define the contact slices on the bend.
    function balcony(h: number, thickness: number, inset: number, batch = rock, color = pale) {
      const rad = 0.93 - inset,
        outside = -11.94 + inset,
        center = -4.83,
        pivot = front + 0.93;
      const at = (q: number, v: number, back = false) =>
        pt(back ? outside : center + rad * Math.sin(q), v, pivot - rad * Math.cos(q));
      const normal = (q: number): Point => [side * Math.sin(q), 0, Math.cos(q)];
      const face = (a: Point, b: Point, c: Point, d: Point) =>
        side > 0 ? batch.face(a, b, c, d, color) : batch.face(b, a, d, c, color);
      const bottom = h - thickness,
        count = 36;
      face(at(0, bottom, true), at(0, bottom), at(0, h), at(0, h, true));
      for (let j = 0; j < count; j++) {
        const l = (Math.PI * j) / (2 * count),
          r = (Math.PI * (j + 1)) / (2 * count);
        const m = side > 0 ? l : r,
          n = side > 0 ? r : l;
        batch.face(
          at(m, bottom),
          at(n, bottom),
          at(n, h),
          at(m, h),
          color,
          0.82,
          1,
          [normal(m), normal(n), normal(n), normal(m)],
          [m * rad, 0, n * rad, 0, n * rad, thickness, m * rad, thickness].map((t) => t / 3.15),
        );
        face(at(l, h, true), at(l, h), at(r, h), at(r, h, true));
        face(at(l, bottom), at(l, bottom, true), at(r, bottom, true), at(r, bottom));
        face(at(r, bottom, true), at(l, bottom, true), at(l, h, true), at(r, h, true));
        if (j % 3 === 0) {
          const far = (Math.PI * (j + 3)) / (2 * count),
            width = center + rad * Math.sin((l + far) / 2) - outside;
          solids.push({
            x: u(outside + width / 2),
            y: y(h),
            d: pivot - rad * Math.cos(l),
            width,
            depth: rad * (Math.cos(l) - Math.cos(far)),
            height: thickness,
          });
        }
      }
      const width = center + rad - outside,
        depth = front + 7.5 - pivot - inset;
      batch.box(u(outside + width / 2), y(h), -pivot - depth / 2, width, thickness, depth, color);
      solids.push({ x: u(outside + width / 2), y: y(h), d: pivot, width, depth, height: thickness });
    }
    balcony(5.8, 0.42, 0);
    balcony(5.38, 0.136, 0.058, trim, steel);
    balcony(5.244, 1.214, 0.19);
    slab(-9.53, 4.03, front + 0.33, 4.47, 150, 6.84);
    glazing(u(-9.53), y(3.47), front + 0.33, 4.47, 6.84, 5, 0, true, 'control');
    edge(-11.61, 5.8, front + 0.37, 6.82);
    bed(-10.28, 5.8, front + 0.08, 2.12, 6.93, true);
    plants.pine(u(-10.33), y(6.21), -front - 3.83, 5.23);
    solids.push({ x: u(-10.33), y: y(9.3), d: front + 3.61, width: 0.39, depth: 0.41, height: 3.15 });
    for (let j = 0; j < 6; j++) {
      const v = front + 0.74 + j * 1.11;
      plants.shrub(u(-9.86), y(6.21), -v, 0.63);
      plants.vine(u(-11.34), y(6.21), -v, 1.3 + 0.82 * Math.sin(v), (-side * Math.PI) / 2);
    }
    // The wear strip wraps over the jump edge and sits below the planting.
    trim.box(u(-6.97), y(5.765), -front + 0.003, 4.17, 0.136, 0.018, orange);
    trim.box(u(-6.97), y(5.806), -front - 0.053, 4.17, 0.054, 0.13, orange);
    arrows(-3.58, height(ramp, front - 2.72) - floor.y, front - 2.72, -0.5, ramp.dy);
    arrows(-6.46, 5.8, front + 4.96);
    mark(-6.5, 5.8, front + 7.36, 4.92);
    // The covered deck is one continuous, usable floor above the underpass.
    slab(0, 5, head, 25, 0.62, end - head);
    mark(-6.5, 5, head + 0.145, 4.92, true);
    mark(-6.5, 5, end - 0.14, 5.12);
    arrows(-6.49, 5, end - 2.47);
    for (const sign of [-1, 1]) {
      const depth = span + 7.2,
        x = sign * 18.55;
      const floors = sign === 1 ? 5 : 3;
      const roof = 5 + floors * 3.85;
      slab(x, roof, a - 4, 11.9, roof + 150, depth);
      glazing(u(x), y(roof - 0.67), a - 4, 11.9, depth, floors + 2, 0, true, 'gallery');
      slab(x, roof + 0.39, a - 4.29, 12.56, 0.42, depth + 0.58);
      bed(x, roof + 0.39, a - 4.07, 11.67, 2.6, true);
      plants.pine(u(x), y(roof + 0.8), -a + 2.77, 5.2);
      // Full height return fins seat the footbridges against the two cores.
      for (const d of [a - 4.06, b + 2.26]) slab(sign * 12.61, roof + 0.04, d, 0.81, 150, 0.73);
      for (const d of [a + 0.77, b - 2.65]) {
        slab(sign * 9.09, 4.38, d, 1.11, 150, 1.16);
        slab(sign * 9.09, 4.38, d - 0.16, 1.89, 0.57, 1.48);
        slab(sign * 9.09, 9.56, d, 0.74, 4.56, 1.16);
        trim.box(u(sign * 8.714), y(8.58), -d - 0.58, 0.032, 3.58, 0.24, steel);
        trim.box(u(sign * 8.69), y(8.4), -d - 0.58, 0.038, 2.69, 0.086, 0xffe0b4);
      }
      bed(sign * 10.59, 5, a + 2.66, 2.9, span - 6.5);
      edge(sign * 12.24, 5, a + 0.27, span - 1.45);
      // Projecting landings on the lower face of each residential core.
      for (let i = 1; i < floors; i++) {
        const h = 5 + i * 3.85;
        slab(sign * 16.82, h, a - 5.67, 8.9, 0.29, 1.67);
        for (let j = 0; j < 6; j++) {
          const pos = sign * (12.57 + 1.69 * j);
          trim.pipe(pt(pos, h, a - 5.46), pt(pos, h + 1.07, a - 5.46), 0.033, steel);
        }
        for (const r of [0.46, 1.07])
          trim.pipe(pt(sign * 12.52, h + r, a - 5.46), pt(sign * 21.1, h + r, a - 5.46), 0.042, steel);
        const offset = sign * (16.3 + 2.16 * Math.sin(i * 5.31));
        for (let j = -6; j <= 6; j++)
          wood.box(u(offset + j * 0.144), y(h + 3.59), -a + 4.73, 0.112, 3.59, 0.089, 0x956449);
        if (i % 2 === 1) bed(sign * 19.88, h, a - 5.43, 2.12, 1.2, true);
      }
    }
    // An inhabited cross-building spanning the square. The high passage
    // runs under its flats and opens to the sky at the second pair of piers.
    const overhang = span * 0.47;
    slab(0, 9.99, a + 0.12, 25.2, 0.43, overhang);
    slab(0, 17.56, a + 0.71, 25.16, 7.57, overhang - 0.72);
    glazing(u(0), y(16.83), a + 0.71, 25.16, overhang - 0.72, 2, 0, true, 'gallery');
    slab(0, 18, a + 0.21, 25.24, 0.44, overhang + 0.17);
    bed(0, 18, a + 0.4, 24.68, 1.97, true);
    for (const h of [9.99, 13.84]) {
      slab(0, h, a - 0.83, 25.14, 0.25, 0.95);
      trim.box(u(0), y(h + 0.12), -a + 0.79, 25.18, 0.125, 0.09, steel);
      for (let j = -5; j <= 5; j++)
        slab(j * 2.35, h + (h > 10 ? 3.74 : 3.61), a - 0.75, 0.19, h > 10 ? 3.74 : 3.61, 1.47);
      for (const bay of h > 10 ? [-4, -3, 1, 4] : [-5, -2, -1, 3]) {
        const axis = 2.35 * (bay + 0.5);
        bed(axis, h, a - 0.7, 2.06, 0.88, true);
        plants.shrub(u(axis + 0.37), y(h + 0.41), -a + 0.31, 0.56);
      }
    }
    // A second exposed walk links both banks, framing a long rooflight.
    slab(0, 9.95, b - 3.12, 25.2, 0.39, 2.2);
    for (const sign of [-1, 1]) {
      const start = a + 0.12 + overhang;
      slab(sign * 9.1, 9.95, start, 0.76, 0.39, b - 3.12 - start);
      for (let j = 0; j < 4; j++) {
        const d = start + ((b - 3.12 - start) * (j + 0.5)) / 4;
        wood.box(u(sign * 4.55), y(9.87), -d, 9.1, 0.21, 0.122, 0x845d42);
        if (sign > 0)
          solids.push({ x: u(0), y: y(9.87), d: d - 0.061, width: 17.44, depth: 0.122, height: 0.21 });
      }
      for (const h of [4.38, 9.56])
        for (const d of [a + 1.28, b - 2.1]) {
          if (sign > 0) trim.box(u(0), y(h), -d, 17.08, 0.094, 0.25, steel);
          for (const offset of [2.05, 5.96]) {
            const p = (x: number, v: number) => pt(sign * offset + x, h - 0.096, d + v);
            trim.face(p(-1.51, 0.071), p(1.51, 0.071), p(1.51, -0.071), p(-1.51, -0.071), 0xffe3b2, 4.2, 4.2);
          }
        }
    }
    // The beds stay outside the approaches. Keep the rooflight between
    // them open so that both levels can be read in a single glance.
    for (const [x, z] of [
      [-0.05, head + 0.09],
      [3.79, end - 1.67],
    ]) {
      bed(x, 5, z, 7.08, 1.58, true, z > head + 1);
      for (let i = -2; i <= 2; i++)
        plants.shrub(u(x + 1.16 * i), y(5.41), -z - 0.82, 0.6 + 0.16 * Math.cos(i * 3.72));
    }
    // Three independently supported roofs cut across the inner court.
    // The last meets the same exit apron as the ramp around the outer edge.
    const cut = turn.start + 3.65,
      length = turn.end - cut;
    function crossing(
      x: number,
      h: number,
      d: number,
      width: number,
      len: number,
      shift: number,
      rise: number,
    ) {
      slab(x, h, d, width, 0.46, len, shift, rise);
      const dx = shift / len,
        dy = rise / len;
      const inset = 0.19,
        core = len - 2 * inset;
      trim.box(
        u(x + 0.065 * dx),
        y(h - 0.46 + 0.065 * dy),
        -d - len / 2,
        width - 0.15,
        0.186,
        len - 0.13,
        steel,
        side * dx * (len - 0.13),
        dy * (len - 0.13),
      );
      solids.push({
        x: u(x + 0.065 * dx),
        y: y(h - 0.46 + 0.065 * dy),
        d: d + 0.065,
        width: width - 0.15,
        height: 0.186,
        depth: len - 0.13,
        dx: side * dx,
        dy,
      });
      slab(x + inset * dx, h - 0.646 + inset * dy, d + inset, width - 0.44, 150, core, core * dx, core * dy);
      glazing(
        u(x + inset * dx),
        y(h + rise - 1.12),
        d + inset,
        width - 0.44,
        core,
        4,
        side * dx,
        true,
        'control',
      );
      for (const s of [-1, 1]) {
        const edge = x + s * (width / 2 - 0.26);
        markings.box(
          u(edge + 0.47 * dx),
          y(h + 0.47 * dy) + 0.005,
          -d - len / 2,
          0.074,
          0.009,
          len - 0.94,
          steel,
          side * dx * (len - 0.94),
          dy * (len - 0.94),
        );
      }
    }
    crossing(-7, 2.79, cut, 6.2, length, 7, -2.56);
    arrows((-7 * 3.04) / length, 0.23 + (2.56 * 3.04) / length, turn.end - 3.04, 7 / length, -2.56 / length);
    const land = returnRun.start,
      along = returnRun.end - land;
    const delta = center(returnRun, land) - exit.x;
    const to = -9.85;
    const drop = height(returnRun, returnRun.end) - floor.y + 5.15;
    crossing(0, -5.15, land, 6.28, along, to, drop);
    // Follow both grades exactly where the stripes meet the diagonal roofs.
    for (const [x, d, h, dx, dy] of [
      [-7, cut, 2.79, 7 / length, -2.56 / length],
      [0, turn.end, 0.23, 7 / length, -2.56 / length],
      [0, land, -5.15, to / along, drop / along],
    ]) {
      const from = d === turn.end ? -0.22 : 0.018;
      markings.box(
        u(x + dx * from),
        y(h + dy * from) + 0.006,
        -d - from - 0.099,
        6.12,
        0.013,
        0.198,
        orange,
        side * dx * 0.198,
        dy * 0.198,
      );
      if (d !== turn.end) trim.box(u(x), y(h - 0.026), -d + 0.003, 6.04, 0.23, 0.016, orange);
    }
    const approach = height(returnRun, returnRun.end) - floor.y;
    crossing(-9.98, approach, exit.start, 5.96, exit.end - exit.start, 0, exit.dy * (exit.end - exit.start));
    // A lower residential wing faces into the sunken garden. The stair
    // core closes the street at the outside of the bend.
    const outer = side * delta;
    const row = turn.end - turn.start + along;
    const foot = turn.start + 4.66;
    for (const [x, top, w, n] of [
      [-21, 6.1, 12.5, 6],
      [outer + 15, 3.5, 12, 5],
    ]) {
      slab(x, top, foot, w, 150, row);
      glazing(u(x), y(top - 0.58), foot, w, row, n, 0, true, 'gallery');
      slab(x, top + 0.41, foot - 0.32, w + 0.8, 0.43, row + 0.64);
      bed(x, top + 0.41, foot + 0.16, w - 0.32, 2.63);
      const facing = -Math.sign(x);
      const face = (offset: number) => x + facing * (w / 2 + offset);
      // Downpipes occupy the solid end piers, leaving all the sashes clear.
      for (const v of [foot + 0.37, foot + row - 0.37]) {
        const p = (h: number): Point => pt(face(0.122), h, v);
        trim.pipe(p(top + 0.03), p(-132 - floor.y), 0.109, steel);
        for (let j = 0; j <= n; j++) {
          const h = top - j * 3.85 - 0.36;
          trim.pipe(p(h), p(h + 0.097), 0.133, zinc);
          trim.box(u(face(0.04)), y(h + 0.083), -v, 0.083, 0.073, 0.124, zinc);
        }
      }
      // Two bays share a projecting loggia. Stagger the gardens to leave
      // late sunlight on the lower ones, and keep the path below clear.
      const bays = Math.max(2, Math.round((row - 1.44) / 4.6)),
        pitch = (row - 1.44) / bays;
      for (let j = 0; j < 3; j++) {
        const bay = (j * 3 + (x > 0 ? 1 : 3)) % (bays - 1);
        const d = foot + 0.72 + bay * pitch,
          len = pitch * 2;
        const h = top - 3.26 - 3.85 * (j + (x > 0 ? 1 : 0));
        slab(face(0.66), h, d, 1.32, 0.29, len);
        edge(face(1.21), h, d + 0.08, len - 0.16);
        for (const end of [d + 0.08, d + len - 0.08]) {
          for (const dy of [0.56, 1.05])
            trim.pipe(pt(face(0), h + dy, end), pt(face(1.21), h + dy, end), 0.039, steel);
          solids.push({
            x: u(face(0.6)),
            y: y(h + 1.09),
            d: end - 0.04,
            width: 1.2,
            height: 1.09,
            depth: 0.08,
          });
        }
        const start = d + (j % 2 === 0 ? 0.23 : len - 2.76);
        bed(face(0.68), h, start, 0.81, 2.53);
        for (const k of [0.44, 1.03, 1.89]) {
          plants.shrub(u(face(0.78)), y(h + 0.41), -start - k, 0.62);
          plants.vine(
            u(face(1.34)),
            y(h + 0.44),
            -start - k,
            1.57 + 0.55 * Math.sin(j + k),
            (side * facing * Math.PI) / 2,
          );
        }
      }
    }
  }
}
