import { type casting, pale, steel } from './casting';
import type { Solid } from './collision';
import { center, finish, height, randomSource, seed, slabs, track } from './course';
import type { createFlora } from './flora';

type Point = [number, number, number];
const quay = -126.3,
  storey = 3.55,
  biscuit = 0xe8d7bb,
  limestone = 0xe3e1d6,
  bronze = 0x403f35;

// The course changes direction even within a single parcel. Test both ends
// of each straight and include the extrapolation of track() across its gaps.
function shoreline(side: number, start: number, end: number, solids: Solid[]) {
  let bank = -Infinity;
  const road = slabs.filter((s) => !s.step);
  for (const [i, s] of road.entries()) {
    const a = Math.max(start, i ? (s.start + road[i - 1].end) / 2 : start);
    const b = Math.min(end, i + 1 < road.length ? (s.end + road[i + 1].start) / 2 : end);
    if (a <= b) bank = Math.max(bank, side * center(s, a) + 51, side * center(s, b) + 51);
  }
  for (const s of solids) {
    if (s.d + s.depth < start || s.d > end) continue;
    const shift = Math.max(0, side * (s.dx ?? 0) * s.depth);
    bank = Math.max(bank, side * s.x + shift + s.width / 2 + 2);
  }
  return bank;
}

export function waterfront(
  forms: ReturnType<typeof casting>,
  plants: ReturnType<typeof createFlora>,
  solids: Solid[],
) {
  const random = randomSource(seed ^ 0xade17);
  const pick = (colours: number[]) => colours[Math.floor(random() * colours.length)];

  // Two rows of islands. The lower street, shop entrances and bridges all
  // share one datum. Only the number of storeys follows the falling road.
  function island(side: number, d: number, length: number, style: number) {
    const bank = shoreline(side, d - 1, d + length + 1, solids) + 3 * random();
    const x = (u: number) => side * (bank + u);
    const z = (v: number) => -d - v;
    const { rock, trim, windows } = forms.at(d + length / 2);
    const shade = pick([0xb37245, 0xb56336, 0x4c8b86, 0xc48c4b]);
    const road = d + length / 2;
    const level = height(track(road), road);

    // u measures landwards from the water, v along the quay.
    function block(u: number, v: number, w: number, l: number, bottom: number, top: number, colour: number) {
      const mid = x(u + w / 2);
      rock.box(mid, top, z(v + l / 2), w, top - bottom, l, colour, 0, 0, top - bottom > 12 ? 0.46 : 0.77);
      solids.push({ x: mid, d: d + v, width: w, depth: l, y: top, height: top - bottom });
    }

    for (const [u, v, w, l] of [
      [0, 0, 31, length],
      [38, 1, 25, length - 2],
    ]) {
      block(u + 0.35, v + 0.35, w - 0.7, l - 0.7, -135, quay - 0.52, 0x86938b);
      block(u, v, w, l, quay - 0.52, quay, limestone);
      for (let a = 2; a < l - 1; a += 6) {
        trim.box(x(u + 0.48), quay + 0.61, z(v + a), 0.34, 0.61, 0.34, steel);
        trim.box(x(u + 0.48), quay + 0.66, z(v + a), 0.48, 0.09, 0.48, bronze);
      }
    }
    const crossing = 6 + (length - 12) * random();
    block(31, crossing - 1.6, 7, 3.2, quay - 0.47, quay, pale);
    for (const sign of [-1, 1]) {
      const f = z(crossing + sign * 1.49);
      trim.box(x(34.5), quay + 1, f, 7.3, 0.12, 0.12, steel);
      for (let j = 0; j <= 4; j++) trim.box(x(31 + j * 1.75), quay + 0.97, f, 0.11, 1, 0.11, steel);
    }
    for (const v of [5.2, length - 9.2]) {
      block(1.27, v, 1.28, 4.2, quay, quay + 0.62, pale);
      plants.shrub(x(1.91), quay + 0.62, z(v + 1.1), 1.24);
      plants.shrub(x(1.91), quay + 0.62, z(v + 3.1), 1.51);
      trim.box(x(2.18), quay + 4.83, z(v - 0.74), 0.11, 4.83, 0.11, steel);
      trim.box(x(2.42), quay + 4.96, z(v - 0.74), 0.89, 0.16, 0.41, bronze);
      trim.box(x(2.61), quay + 4.8, z(v - 0.74), 0.5, 0.12, 0.34, 0xffe5af);
    }

    // Tangent runs left to right as viewed from outside. The same fittings
    // turn both corners, so the end apartments also overlook the side canal.
    function elevation(
      ax: number,
      az: number,
      tx: number,
      tz: number,
      span: number,
      base: number,
      floors: number,
      depth: number,
      homes: boolean,
      stone: number,
    ) {
      const count = Math.max(2, Math.round(span / (homes ? 5.1 : 4.4)));
      const bay = span / count;
      const at = (u: number, y: number, out: number): Point => [
        ax + tx * u - tz * out,
        y,
        az + tz * u + tx * out,
      ];
      function bar(
        u: number,
        y: number,
        out: number,
        w: number,
        h: number,
        l: number,
        colour: number,
        batch = trim,
      ) {
        batch.box(...at(u, y, out), tx ? w : l, h, tx ? l : w, colour);
      }
      function panel(u: number, y: number, w: number, h: number, out: number, colour: number, batch = trim) {
        batch.face(
          at(u, y, out),
          at(u + w, y, out),
          at(u + w, y + h, out),
          at(u, y + h, out),
          colour,
          0.83,
          0.56,
        );
      }
      const ceiling = base + storey * floors - 0.42;
      if (!homes) {
        // Tall concrete fins shade the reading rooms and lower galleries.
        for (let j = 0; j <= count; j++) {
          const width = j === 0 || j === count ? 0.52 : style === 3 ? 0.68 : 0.27;
          bar(j * bay, ceiling, depth / 2, width, ceiling - base, depth, stone, rock);
        }
      }
      for (let i = 0; i < floors; i++) {
        const y = base + i * storey;
        const h = storey - 0.42;
        if (homes) {
          // Deep loggias with solid end cheeks and alternating privacy walls.
          for (let j = 0; j <= count; j++) {
            const end = !j || j === count;
            const reach = end || (j + i) % 2 ? depth : depth * 0.47;
            bar(j * bay, y + h, reach / 2, end ? 0.36 : 0.23, h, reach, stone, rock);
          }
          bar(span / 2, y + 0.71, depth - 0.15, span - 0.34, 0.71, 0.23, stone, rock);
          bar(span / 2, y + 1, depth - 0.15, span - 0.34, 0.08, 0.09, steel);
        }
        for (let j = 0; j < count; j++) {
          const a = j * bay;
          const glass = pick([0x46666a, 0x527881, 0x38585f, 0x637e82, 0x8f9d96]);
          const shop = !homes && !i && base === quay && tz;
          const sill = homes || shop ? 0.08 : 0.54;
          panel(a + 0.14, y + sill, bay - 0.28, h - sill - 0.14, 0.04, glass, windows);
          panel(a + bay / 2, y + sill, 0.11, h - sill - 0.14, 0.08, steel);
          if (shop) {
            const c = a + 0.5 * bay;
            for (const s of [-1, 1]) {
              bar(c + s * 1.04, y + 2.55, 0.1, 0.1, 2.55, 0.13, steel);
              bar(c + s * 0.18, y + 1.44, 0.18, 0.07, 0.55, 0.13, biscuit);
            }
            bar(c, y + 2.57, 0.1, 2.12, 0.13, 0.14, steel);
            bar(c, y + 2.95, 1.27, bay - 0.54, 0.17, 2.48, j % 3 ? shade : biscuit);
            bar(c, y + 2.85, 2.51, bay - 0.54, 0.31, 0.08, j % 3 ? shade : biscuit);
          }
          if (!homes) continue;
          bar(a + bay / 2, y + 0.97, depth - 0.15, 0.075, 0.28, 0.075, steel);
          // Sliding timber screens can park against either jamb. Some
          // households have pulled a canvas shade out over the handrail.
          const open = random();
          if (open < 0.64) {
            const width = bay * (0.19 + random() * 0.23);
            const left = a + (random() < 0.5 ? 0.18 : bay - width - 0.18);
            panel(left, y + 0.08, width, h - 0.16, 0.13, pick([0xb27947, 0x976340, 0xd3a36c]));
            for (let k = 1; k < 5; k++) panel(left, y + k * 0.58, width, 0.06, 0.16, bronze);
          } else if (open > 0.85) {
            const awning = random() < 0.65 ? shade : 0xf8e6bd;
            const tip = depth + 0.29;
            const l = a + 0.2,
              r = a + bay - 0.2;
            const A = at(l, y + 2.39, tip),
              B = at(r, y + 2.39, tip);
            const C = at(r, y + 2.94, 0.04),
              D = at(l, y + 2.94, 0.04);
            trim.face(A, B, C, D, awning);
            trim.face(D, C, B, A, awning, 0.67, 0.67);
            bar(a + bay / 2, y + 2.4, tip, bay - 0.4, 0.24, 0.09, awning);
          }
          if (open < 0.23 && tz) {
            bar(a + 1.48, y + 0.86, depth - 0.48, 2.3, 0.86, 0.51, biscuit, rock);
            plants.shrub(...at(a + 1.48, y + 0.86, depth - 0.48), 1.06);
          }
        }
      }
    }

    function garden(u: number, v: number, y: number, tree: boolean) {
      block(u, v, 5.7, 2.1, y, y + 0.57, limestone);
      const top = y + 0.57;
      plants.shrub(x(u + 1.35), top, z(v + 0.96), 1.48);
      plants.shrub(x(u + 3.9), top, z(v + 1.03), tree ? 1.12 : 1.89);
      if (tree) plants.pine(x(u + 3.6), top, z(v + 1.06), 5.6 + random() * 2.3);
      for (let j = 0; j < 7; j++) plants.vine(x(u + 0.47 + j * 0.7), top, z(v), 1.1 + 3.9 * random());
    }

    function building(rear: boolean, rise: number) {
      const stone = random() < 0.44 ? biscuit : pale;
      const floors = Math.max(3, Math.round((level + rise - quay) / storey));
      const roof = quay + storey * floors;
      const end = rear ? 60 : 27;
      const far = length - 3.4 - random() * 3;
      let u = rear ? 41 : 4.2;
      let v = (rear ? 4 : 2.8) + random() * 4;
      const flats = Math.min(floors - 1, rear ? (style === 3 ? 5 : 0) : style === 2 ? 4 : 8);
      const lower = floors - flats;
      const recess = style === 3 ? 1.38 : 0.68;
      const gallery = far - v - 2 * recess;
      const bays = Math.max(2, Math.round(gallery / 4.4));
      const landing = v + recess + ((Math.floor(bays / 2) + 0.5) * gallery) / bays;
      // The public galleries continue all the way to the quay. Above them
      // maisonettes step back in groups to leave deep planted terraces.
      function tier(first: number, n: number, homes: boolean) {
        const base = quay + first * storey;
        const top = base + n * storey;
        const step = homes ? 1.95 : recess;
        const start = u + step,
          near = v + step,
          back = far - step;
        const width = end - start,
          span = back - near;
        block(start, near, width, span, base, top - 0.42, homes ? 0x536569 : 0x82908b);
        elevation(x(start), z(side > 0 ? back : near), 0, side, span, base, n, step, homes, stone);
        elevation(x(side > 0 ? start : end), z(near), 1, 0, width, base, n, step, homes, stone);
        elevation(x(side > 0 ? end : start), z(back), -1, 0, width, base, n, step, homes, stone);
        // Enclose the corner bays between the two perpendicular loggias.
        if (homes) {
          for (const a of [v + 0.08, back + 0.18]) {
            block(u + 0.08, a, step - 0.26, step - 0.26, base, top - 0.42, stone);
          }
        }
        for (let i = 1; i <= n; i++) {
          const y = base + storey * i;
          const lip = i === n ? 0.2 : homes ? 0.035 : 0.12;
          if (homes || i === n || i % (style === 1 ? 2 : 4) === 0) {
            block(u - lip, v - lip, end - u + lip, far - v + 2 * lip, y - 0.42, y, i === n ? pale : stone);
          }
        }
      }
      if (rear && style === 0 && lower > 7) {
        tier(0, lower - 5, false);
        garden(u + 8, v - 0.2, roof - storey * 5, false);
        v += 4.4;
        u += 3.5;
        tier(lower - 5, 5, false);
      } else tier(0, lower, false);
      for (let i = lower; i < floors;) {
        const n = Math.min(floors - i, style === 1 ? 2 : 3);
        const y = quay + i * storey;
        if (i > lower && style !== 1) {
          garden(u + 2.5, v - 0.2, y, false);
          v += 3.8;
        } else if (i > lower || style === 2) {
          u += 2.65;
          plants.shrub(x(u - 1.5), y, z(v + 4), 1.8);
        }
        tier(i, n, true);
        i += n;
      }
      // A stair lantern with a projecting hood, and a screened roof garden.
      const hub = end - 3.9,
        hall = far - 6;
      block(hub - 2.9, hall - 3.3, 5.8, 6.6, roof, roof + 2.85, limestone);
      trim.box(x(hub - 2.95), roof + 2.36, z(hall), 0.13, 2.36, 1.65, steel);
      block(hub - 3.62, hall - 3.78, 6.96, 7.56, roof + 2.85, roof + 3.21, pale);
      garden(u + 0.8, v - 0.2, roof, !rear && style === 0);
      const run = far - v - 5;
      block(u + 0.17, v + 3, 1.62, run, roof, roof + 0.68, stone);
      for (let j = 1; j < run; j += 2.65) {
        plants.shrub(x(u + 0.93), roof + 0.68, z(v + 3 + j), 1.14 + 0.8 * random());
      }
      for (const f of [v + 0.08, far - 0.08]) {
        const start = f < v + 1 ? u + 6.5 : u;
        trim.box(x((start + end) / 2), roof + 0.95, z(f), end - start, 0.1, 0.1, steel);
        const count = Math.ceil((end - start) / 2.5);
        for (let j = 0; j <= count; j++)
          trim.box(x(start + (j * (end - start)) / count), roof + 0.9, z(f), 0.08, 0.9, 0.08, steel);
      }
      if (rear && style === 2 && far - v > 23) {
        // The council chamber has a circular clerestory and a floating
        // cornice. A thin outer ring of stone blades shields the glass.
        const cx = x(u + 10),
          cz = z(v + 7.1);
        const drum = (a: number, b: number, r: number, colour: number, batch = trim) =>
          batch.pipe([cx, roof + a, cz], [cx, roof + b, cz], r, colour, 32);
        drum(0, 1.2, 5.6, limestone);
        drum(1.2, 5.12, 5.21, 0x46686f, windows);
        drum(5.12, 5.84, 6.43, pale);
        drum(5.84, 6.75, 4.6, steel);
        drum(6.75, 7.08, 4.86, biscuit);
        for (let j = 0; j < 24; j++) {
          const a = (j * Math.PI) / 12;
          trim.box(cx + Math.cos(a) * 5.39, roof + 5.12, cz + Math.sin(a) * 5.39, 0.22, 3.92, 0.22, pale);
        }
      } else if ((style === 1 || (rear && style === 0)) && far - v > 19) {
        for (const off of [0, 5.5]) {
          for (const f of [0, 4.1])
            trim.box(x(u + off + 3.2), roof + 3.46, z(v + 4 + f), 0.22, 3.46, 0.22, bronze);
          trim.box(x(u + off + 3.2), roof + 3.59, z(v + 6.05), 0.25, 0.24, 4.62, steel);
        }
        for (let j = 0; j < 9; j++)
          trim.box(x(u + 5.95), roof + 3.82, z(v + 3.5 + j * 0.62), 6.8, 0.23, 0.32, shade);
      }
      if (rear ? style === 0 : style === 2) {
        const tip = roof + 9.2 + random() * 4;
        trim.box(x(hub), tip, z(hall), 0.12, tip - roof - 3.21, 0.12, steel);
        trim.box(x(hub), roof + 5.3, z(hall), 0.24, 2.1, 0.24, bronze);
        for (let i = 0; i < 3; i++)
          trim.box(x(hub), tip - 0.73 * i, z(hall), 1.55 + i * 0.58, 0.085, 0.09, steel);
      }
      return { levels: rear && style === 0 && lower > 7 ? lower - 5 : lower, landing, recess };
    }

    const front = building(false, [15, 25, -5, 9][style] + random() * 5);
    const rear = building(true, [2, 9, 31, 19][style] + random() * 7);
    if (front.levels >= 4 && rear.levels >= 4) {
      const y = quay + storey * (Math.min(front.levels, rear.levels) - 2);
      const mid = rear.landing,
        span = 14 + rear.recess;
      block(27, mid - 1.59, span, 3.18, y - 0.58, y, pale);
      for (const sign of [-1, 1]) {
        const f = z(mid + sign * 1.34);
        windows.box(x(27 + span / 2), y + 2.74, f, span, 2.74, 0.1, 0x527780);
        for (let j = 0; j < 7; j++) trim.box(x(28 + 2 * j), y + 2.74, f, 0.17, 2.74, 0.24, steel);
      }
      block(27, mid - 1.56, span, 3.12, y + 2.74, y + 3.05, limestone);
    }
    return { bank, end: d + length };
  }

  for (const side of [-1, 1]) {
    const start = side < 0 ? -19 : -32;
    const count = Math.round((finish - 30 - start) / 46);
    const span = (finish - 30 - start) / count;
    let last: ReturnType<typeof island> | undefined;
    for (let i = 0; i < count; i++) {
      const style = (i + (side > 0 ? 2 : 0)) % 4;
      const d = start + i * span;
      const next = island(side, d, span - 5 - random() * 5, style);
      if (last) {
        // Join the two promenades only where both abutments fit, even
        // when the islands have slipped sideways on opposite bends.
        const lo = Math.max(last.bank, next.bank) + 3;
        const hi = Math.min(last.bank, next.bank) + 28;
        const x = (side * (lo + hi)) / 2;
        const { rock, trim } = forms.at(d);
        const depth = d - last.end;
        const z = depth / 2 - d;
        if (lo < hi && Math.abs(x) - 1.5 >= shoreline(side, last.end, d, [])) {
          rock.box(x, quay, z, 3, 0.55, depth, pale);
          solids.push({ x, y: quay, d: last.end, width: 3, height: 0.55, depth });
          for (const sign of [-1, 1]) {
            const a = x + sign * 1.4;
            trim.box(a, quay + 1.15, z, 0.11, 0.11, depth, steel);
            for (let j = 0; j <= 4; j++)
              trim.box(a, quay + 1.04, -last.end - (j * depth) / 4, 0.09, 1.04, 0.09, steel);
          }
        }
      }
      last = next;
    }
  }
}
