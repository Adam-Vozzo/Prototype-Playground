import { type casting, pale, steel, orange } from './casting';
import type { Solid } from './collision';
import type { createFlora } from './flora';
import { yards } from './course';
import { planYard, roomRows } from './service';
import { serviceFlats } from './serviceFlats';
import { fenestration } from './fenestration';

type Point = [number, number, number];
export function serviceWorks(
  forms: ReturnType<typeof casting>,
  plants: ReturnType<typeof createFlora>,
  solids: Solid[],
) {
  const glazing = fenestration(forms);
  for (const yard of yards) {
    const { first, last, side, late, portal, cross } = yard;
    const { buildings, boxes, left, right, seam, lot, beyond, deck, bridge, soffit, inside, ramp, back, roofSide, courtSide } =
      planYard(yard);
    const { x, y, start: d } = first;
    const { rock, trim, markings, windows, wood } = forms.at(d + 15);
    const X = (u: number) => x + side * u;
    const P = (u: number, v: number, h: number): Point => [X(u), y + h, -d - v];
    const sea = late ? 0x505d5b : 0x556464,
      zinc = 0x97a39f,
      cedar = 0xae7248,
      charcoal = 0x283739;
    const metal = (a: number, b: number, v: number, e: number, h: number, r: number, c = steel, m = trim) =>
      m.box(...P((a + b) * 0.5, (v + e) * 0.5, h), b - a, r, e - v, c);
    const riser = (a: number, v: number, h: number, top: number, r: number, color: number) =>
      trim.pipe(P(a, v, h), P(a, v, top), r, color);
    const trace = (a: number, b: number, v: number, e: number, h: number, c = orange) =>
      metal(a, b, v, e, h + 0.006, 0.012, c, markings);

    serviceFlats(forms, plants, solids, x, y, d, side, last.end - d, lot, late);
    // Sliding under the partly closed delivery shutter crosses behind
    // the loading wall. The reveal continues through to the rear alley.
    const sill = 1.16;
    function delivery(a: number, b: number, v: number, top: number) {
      const q = v - 0.014;
      metal(a, b, v, v + 0.18, top, top - sill, 0x4d524f);
      for (let i = 0; i < 17; i++) {
        const low = sill + 0.19 + i * 0.105;
        metal(a + 0.038, b - 0.038, q, v + 0.009, low + 0.101, 0.101, i === 5 ? 0x909088 : 0xb0b1a7);
        metal(a + 0.038, b - 0.038, q - 0.009, q + 0.001, low + 0.019, 0.019, 0x92968d);
      }
      // Folded bottom rail, sacrificial rubber seal, paired pull handles.
      metal(a + 0.017, b - 0.017, q - 0.033, v + 0.14, sill + 0.2, 0.16, orange, markings);
      metal(a + 0.024, b - 0.024, q - 0.013, v + 0.112, sill + 0.04, 0.04, charcoal);
      for (const u of [a + 0.49, b - 0.49]) {
        for (const j of [-1, 1])
          trim.pipe(
            P(u + 0.1 * j, q - 0.03, sill + 0.12),
            P(u + 0.1 * j, q - 0.09, sill + 0.12),
            0.012,
            steel,
            14,
          );
        trim.pipe(P(u - 0.111, q - 0.09, sill + 0.12), P(u + 0.111, q - 0.09, sill + 0.12), 0.013, zinc, 16);
      }
      for (const u of [a, b]) {
        metal(u - 0.051, u + 0.051, v - 0.092, v + 0.215, top, top + 0.01, 0x5f6968);
        metal(u - 0.062, u + 0.062, v - 0.123, v - 0.091, top, top, 0x9ea097);
      }
      for (const z of [portal + 0.22, back - 0.36]) {
        metal(a - 0.37, b + 0.37, z, z + 0.22, 3.15, 0.19, pale, rock);
        metal(a + 0.52, b - 0.52, z + 0.04, z + 0.18, 2.96, 0.048, steel);
        const f = (u: number, t: number) => P(u, z + t, 2.907);
        const l = side === 1 ? a + 0.57 : b - 0.57,
          r = a + b - l;
        trim.face(f(l, 0.067), f(l, 0.151), f(r, 0.151), f(r, 0.067), 0xffe5be, 2.7, 2.7);
      }
      for (const z of [portal - 0.39, back + 0.27]) {
        trace(a - 0.16, b + 0.16, z - 0.083, z + 0.084, 0, 0x4f5450);
        for (let u = a - 0.13; u < b + 0.14; u += 0.068)
          metal(u, u + 0.025, z - 0.071, z + 0.071, 0.009, 0.006, 0x999c91);
      }
    }
    // The two roof cuts run across the entire district. Keep the exposed
    // masonry and the legal handholds identical to the collision model.
    buildings.forEach(({ a, b, v, end, h, base, kind }, i) => {
      const box = boxes[i],
        w = b - a;
      const long = kind === 'room' || kind === 'tenement';
      if (kind === 'gate') {
        delivery(a, b, v, h);
        return;
      }
      if (kind === 'vault') {
        // The alley is crossed by return pipes from the machine room.
        // Both terminate in masonry. A bolted open tread spans the cradles.
        const line = (v + end) / 2;
        const collar = 0x858b83,
          hot = 0x7c6752;
        const r = (h - 0.23) / 5.35;
        metal(a, b - 0.31, v + 0.042, end - 0.042, 0.1, 0.134, 0xaaa89e, rock);
        metal(b - 0.34, b, v, end, h - 0.09, h - 0.06, pale, rock);
        const count = Math.ceil((w - 0.36) / 2.38);
        for (const [i, hue] of [0x657072, hot].entries()) {
          const z = 0.114 + r * (1.12 + i * 2.45);
          trim.pipe(P(a - 0.01, line, z), P(b - 0.32, line, z), r, hue, 44);
          for (const from of [a + 0.095, b - 0.48]) {
            trim.pipe(P(from - 0.04, line, z), P(from + 0.04, line, z), r + 0.032, collar, 44);
            trim.pipe(P(from - 0.006, line, z), P(from + 0.006, line, z), r + 0.034, steel, 44);
          }
          for (let j = 0; j <= count; j++) {
            const u = a + 0.32 + ((w - 0.99) * j) / count;
            trim.pipe(P(u - 0.025, line, z), P(u + 0.025, line, z), r + 0.011, zinc, 44);
          }
        }
        for (let j = 0; j <= count; j++) {
          const u = a + 0.32 + ((w - 0.99) * j) / count;
          for (const f of [v + 0.079, end - 0.116]) {
            metal(u - 0.024, u + 0.024, f, f + 0.037, h - 0.088, h - 0.19, steel);
            metal(u - 0.076, u + 0.076, f - 0.036, f + 0.073, 0.126, 0.026, collar);
          }
          metal(u - 0.039, u + 0.039, v + 0.025, end - 0.025, h - 0.076, 0.052, steel);
        }
        for (const f of [v, end - 0.042]) {
          metal(a, b, f, f + 0.042, h, 0.091, steel);
          for (const u of [a + 0.06, b - 0.58])
            metal(u, u + 0.52, f - 0.002, f + 0.044, h - 0.008, 0.058, orange, markings);
        }
        const n = Math.ceil(w / 0.053);
        for (let j = 0; j < n; j++) {
          const u = a + ((j + 0.5) * w) / n;
          metal(u - 0.012, u + 0.012, v + 0.042, end - 0.042, h, 0.045, collar);
        }
        for (const f of [v + 0.079, line, end - 0.11]) metal(a, b, f, f + 0.022, h - 0.045, 0.041, zinc);
        return;
      }
      if (kind === 'pier') {
        rock.box(...P((a + b) * 0.5, (v + end) * 0.5, h), w, h - base, end - v, pale);
        metal(a, b, v - 0.08, v, h, 0.22, pale, rock);
        metal(a + 0.07, b - 0.07, v - 0.054, v, 0.42, 0.43, 0x7e8075, rock);
        return;
      }
      const colour = kind === 'fan' ? charcoal : pale;
      const cap = long ? 0.26 : 0.086;
      const material = kind === 'fan' ? trim : rock;
      material.box(...P((a + b) / 2, (v + end) / 2, h - cap), w, h - base - cap, end - v, colour, 0, 0, 0.62);
      const drip = long ? 0.08 : 0;
      material.box(...P((a + b) / 2, (v + end) / 2, h), w, cap, end - v + drip, kind === 'fan' ? zinc : pale);
      if (long) {
        const n = roomRows(h - base);
        if (n > 0) glazing(box.x, y + h - 0.58, d + v, w, end - v, n, 0, true, 'control');
        const lip = h - 0.33;
        metal(a, b, v - 0.072, v, lip, 0.048, steel);
        if (w > 3.25) {
          plants.meadow(...P((a + b) * 0.5, v + 0.8, h), w - 0.36, 1.39, 0.52);
          for (let j = 0; j < 3; j++) {
            const u = a + (b - a) * (0.19 + 0.076 * j);
            plants.shrub(...P(u, v + 0.39, h), 0.55 + 0.16 * j);
            plants.vine(...P(u, v - 0.06, h), 0.8 + Math.sin(j + i) ** 2 * 2.34);
          }
        }
      }
      if (kind === 'loading' || kind === 'roof') {
        // Cast dock faces with an actual horizontal light well, stepped
        // sills and high wired lights. The floor continues through each bay.
        const count = kind === 'loading' ? 1 : Math.max(2, Math.floor(w / 4.1));
        const bay = w / count;
        const r = kind === 'loading' ? 0.085 : 0.155;
        if (kind === 'roof')
          for (let j = 0; j < count; j++) {
            if ((j + (late ? 0 : 1)) % 3 === 0) continue;
            const l = a + bay * j + 0.42,
              t = a + bay * (j + 1) - 0.42;
            metal(l, t, v - 0.042, v, h - 0.37, 0.71, charcoal);
            for (let k = 0; k < 5; k++) {
              const from = l + 0.062 + ((t - l - 0.09) * k) / 5,
                to = from + (t - l - 0.09) / 5 - 0.033;
              metal(
                from,
                to,
                v - 0.059,
                v - 0.041,
                h - 0.425,
                0.604,
                (k + j) % 4 === 1 ? 0x86989a : 0x687e81,
                windows,
              );
            }
            metal(l - 0.086, t + 0.086, v - r, v, h - 0.26, 0.14, pale, rock);
            metal(l - 0.046, t + 0.046, v - 0.106, v, h - 1.073, 0.074, 0x848980);
          }
        if (kind === 'loading') {
          // Replace the flat bank of painted slots with cast returns,
          // rubbed timber buffers against trailer impacts and steel shoes.
          for (const u of [a + 0.32, b - 0.32]) {
            metal(u - 0.113, u + 0.113, v - 0.092, v, h - 0.092, h - base - 0.29, 0x474a46);
            for (let j = 0; j < 3; j++) {
              const pos = u - 0.07 + 0.07 * j;
              metal(
                pos - 0.032,
                pos + 0.032,
                v - 0.136,
                v - 0.092,
                h - 0.137,
                h - base - 0.37,
                [0x826550, 0x936f51, 0x795e4b][j],
              );
            }
            for (const q of [h - 0.23, base + 0.38])
              metal(u - 0.116, u + 0.116, v - 0.15, v - 0.087, q, 0.058, zinc);
          }
          metal(a, b, v - 0.043, v, h - 0.002, 0.084, 0x92958d);
        }
      }
      if (kind === 'fan') {
        const slots = Math.max(5, Math.round((h - base - 0.32) / 0.076));
        // A removable hatch on one end of the intake, with real recessed
        // lifting bars and a set-back gasket behind the folded door.
        metal(a + 0.058, b - 0.058, v - 0.072, v, h - 0.098, 0.035, zinc);
        metal(a + 0.058, b - 0.058, v - 0.072, v, base + 0.14, 0.052, steel);
        for (const l of [a + 0.16, b - 0.21])
          metal(l, l + 0.05, v + 0.11, end - 0.09, h + 0.002, 0.008, 0x656967);
        for (let j = 0; j < 3; j++) {
          const l = a + 0.115 + ((w - 0.2) * j) / 3,
            r = l + (w - 0.2) / 3 - 0.03;
          metal(l, r, v - 0.034, v, h - 0.14, h - base - 0.27, 0x242b2a);
          if (j === 0) {
            metal(l + 0.063, r - 0.063, v - 0.064, v - 0.034, h - 0.166, h - base - 0.337, 0x92978c);
            for (const u of [l + 0.19, r - 0.19]) {
              metal(u - 0.072, u + 0.072, v - 0.067, v - 0.064, h - 0.38, 0.206, 0x40443f);
              trim.pipe(P(u, v - 0.085, h - 0.562), P(u, v - 0.085, h - 0.4), 0.009, zinc, 12);
              for (const high of [h - 0.55, h - 0.41])
                trim.pipe(P(u, v - 0.085, high), P(u, v - 0.064, high), 0.01, steel, 12);
            }
            continue;
          }
          const pitch = (h - base - 0.33) / slots;
          for (let k = 0; k < slots; k++) {
            const high = h - 0.17 - k * pitch;
            const l0 = side > 0 ? l + 0.022 : r - 0.022,
              r0 = l + r - l0;
            trim.face(
              P(l0, v - 0.089, high - 0.72 * pitch),
              P(r0, v - 0.089, high - 0.72 * pitch),
              P(r0, v - 0.034, high),
              P(l0, v - 0.034, high),
              0x8c908b,
              0.67,
              1,
            );
            metal(l + 0.022, r - 0.022, v - 0.09, v - 0.076, high - 0.72 * pitch, 0.009, 0x767d7a);
          }
          for (const u of [l, r]) metal(u - 0.014, u + 0.014, v - 0.09, v, h - 0.14, h - base - 0.27, zinc);
        }
      }
      if (kind === 'fan' || kind === 'loading') {
        trace(a + 0.04, b - 0.04, v + 0.014, v + 0.105, h);
        for (const u of [a + 0.14, b - 0.65])
          metal(
            u,
            u + 0.51,
            v - 0.046,
            kind === 'loading' ? v - 0.041 : v + 0.005,
            h - 0.008,
            0.06,
            orange,
            markings,
          );
      }
    });
    if (courtSide === -inside) {
      // A narrow plot is planted instead of faking a room behind a facade.
      for (const [v, h] of [
        [seam - 4.7, 2.39],
        [beyond + 0.24, 1.41],
      ]) {
        const u = -inside + 0.72,
          tall = h + 0.44;
        rock.box(...P(u, v + 1.92, tall), 1.23, 0.44, 3.84, pale);
        solids.push({ x: X(u), d: d + v, width: 1.23, height: 0.44, depth: 3.84, y: y + tall });
        plants.meadow(...P(u, v + 1.92, tall), 1.12, 3.71, 0.76);
        for (let j = 0; j < 4; j++)
          plants.shrub(...P(u, v + 0.51 + 0.94 * j, tall), 0.61 + 0.18 * Math.cos(2 * j));
      }
    }
    // A head-high service pipe crosses the first alley. Bends are carried
    // all the way through to the external risers and into the slab.
    const c = inside - 0.62;
    for (const offset of [0, 0.42]) {
      const u = c - offset,
        v = portal - 0.27,
        h = 4.76 + offset;
      riser(u, v, -0.04, h - 0.65, 0.118, sea);
      trim.bend(P(u, v, h - 0.65), P(u, v, h), P(u + 0.65, v, h), 0.118, sea);
      trim.pipe(P(u + 0.65, v, h), P(lot + 0.04, v, h), 0.118, sea);
      for (let i = 0; i < 3; i++) {
        const q = 0.38 + i * 1.6;
        riser(u, v, q, q + 0.094, 0.145, zinc);
        metal(u - 0.048, u + 0.048, v, portal + 0.04, q + 0.081, 0.079);
      }
      for (const end of [inside + 0.76, lot - 0.32]) trim.pipe(P(end, v, h), P(end + 0.095, v, h), 0.145, zinc);
      solids.push({ x: X(u), d: d + v - 0.118, y: y + h - 0.58, width: 0.236, height: h - 0.56, depth: 0.236 });
    }

    // A roofed, gated passage with alternating shade ribs. The far
    // exit opens directly onto the roof of the loading bay.
    for (const u of [left + 0.17, right - 0.17]) {
      metal(u - 0.08, u + 0.08, portal - 0.14, back, deck + 4.04, 0.15, sea);
      metal(u - 0.08, u + 0.08, portal + 0.02, back - 1.84, deck + 0.09, 0.09, steel);
      for (let j = 0; j < 9; j++) {
        const q = portal + 0.37 + j * 0.66;
        const foot = q < back - 1.84 ? deck + 0.09 : bridge;
        if (foot === bridge) metal(u - 0.054, u + 0.054, q - 0.016, q + 0.091, foot + 0.038, 0.038, steel);
        metal(u - 0.04, u + 0.04, q, q + 0.075, deck + 3.89, deck + 3.89 - foot, cedar, wood);
      }
    }
    for (let j = 0; j < 8; j++) {
      const v = portal + 0.38 + j * 0.72;
      metal(left + 0.25, right - 0.25, v, v + 0.09, deck + 4.04, 0.14, cedar, wood);
    }
    // Folded-steel braces make the cantilever over the service lane legible.
    for (const u of [left + 0.16, right - 0.16]) {
      metal(u - 0.09, u + 0.09, back - 0.01, ramp, soffit, 0.115);
      trim.pipe(P(u, back - 0.04, 0.46), P(u, Math.min(ramp - 0.29, back + 2.46), soffit - .04), 0.085, sea);
      metal(u - 0.15, u + 0.15, back, back + 0.08, 0.76, 0.55);
    }
    // Broken strips of signal paint mark drops only at viable positions.
    for (const [a, b, v, h] of [
      [left, right, ramp, bridge],
      [-lot, -inside, seam, 0],
      [cross - 2.45, roofSide, seam, 2.39],
    ]) {
      trace(a + 0.12, b - 0.12, v - 0.21, v - 0.04, h);
      for (let u = a + 0.24; u < b - 0.45; u += 0.54) trace(u, u + 0.18, v - 0.33, v - 0.26, h, 0xe4e2ca);
    }
    trace(-lot + 0.1, -inside - 0.04, beyond + 0.03, beyond + 0.23, -1.25);
    trace(cross - 2.38, roofSide - 0.12, beyond + 0.045, beyond + 0.21, 1.41);

    // Cast paving changes at the loading door. Keep the walkable floor
    // uninterrupted and let the concrete expand at the joints.
    for (const [a, b, start, end, level] of [
      [-lot, lot, 0.23, portal - 0.19, 0],
      [-lot, lot, back + 0.3, seam - 5.4, 0],
      [-lot, lot, beyond + 6, last.end - d - 0.25, -1.25],
    ]) {
      for (let u = a + 1; u < b; u += 2.55) trace(u - 0.012, u + 0.012, start, end, level, 0x777e79);
    }
    // Low curbs and planting at the dead ends leave the two corner routes
    // unobstructed. A narrow break at either end exposes the side street.
    for (const k of [-1, 1]) {
      const u = k * (lot - 1.05);
      const v = k < 0 ? portal - 3.35 : seam - 8.93;
      const pos = P(u, v, 0.58);
      rock.box(...pos, 1.84, 0.6, 3.32, pale);
      solids.push({ x: pos[0], d: d + v - 1.66, width: 1.84, depth: 3.32, height: 0.6, y: y + 0.58 });
      plants.meadow(...pos, 1.64, 3.13, 0.88);
      plants.shrub(...pos, 1.29);
    }
  }
}
