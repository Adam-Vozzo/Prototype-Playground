import { cafe } from './cafe';
import { quayExit } from './quayExit';
import { type casting, pale, steel } from './casting';
import type { createFlora } from './flora';
import type { Solid } from './collision';
import { randomSource, seed, track } from './course';
import { neighbourhood, type Terrace } from './neighbourhood';

// The old ferry concourse is a side street below the main roof. The two pedestrian links have different jobs:
// one connects the service tower, the other reaches the street under the run.
export function arcadeQuays(
  forms: ReturnType<typeof casting>,
  plants: ReturnType<typeof createFlora>,
  solids: Solid[],
) {
  const terraces = neighbourhood();
  for (const run of terraces) {
    if (!run.transfer) continue;
    const arrival = terraces.find(
      (t) => t.side === run.side && Math.abs(t.d - run.d - run.depth - run.transfer!) < 1e-5,
    );
    if (arrival) build(run, arrival);
  }

  function build(run: Terrace, landing: Terrace) {
    const axis = track(run.d + 0.3),
      d = axis.end,
      side = run.side,
      y = landing.y + landing.dy * (d + 13.85 - landing.d) - 2.18;
    const X = (u: number) => axis.x + side * u;
    const { rock, trim, windows, shopfront, wood } = forms.at(d);
    const rand = randomSource(seed ^ Math.round(d * 31));
    const cream = pale,
      clay = 0xb96342,
      cedar = 0xbb824a,
      sea = 0x356267,
      wet = 0x687a74;
    const shade = rand() < 0.5 ? clay : sea;
    const block = (
      a: number,
      b: number,
      v: number,
      end: number,
      h: number,
      thick: number,
      color: number,
      mat = rock,
    ) => {
      mat.box(
        X((a + b) / 2),
        y + h,
        -d - (v + end) / 2,
        b - a,
        thick,
        end - v,
        color,
        0,
        0,
        thick > 8 ? 0.34 : 0.71,
      );
      if (h >= -0.5 && thick >= 0.18)
        solids.push({ x: X((a + b) / 2), y: y + h, d: d + v, width: b - a, height: thick, depth: end - v });
    };
    const strip = (a: number, b: number, c: number, e: number, top: number, h: number, color = steel) =>
      block(a, b, c, e, top, h, color, trim);
    const tube = (
      a: number,
      b: number,
      v: number,
      u: number,
      up: number,
      h: number,
      r: number,
      color = steel,
    ) => trim.pipe([X(a), y + up, -d - v], [X(b), y + h, -d - u], r, color, 20);
    function parapet(
      a: number,
      b: number,
      v: number,
      e: number,
      h: number,
      start: 'post' | 'socket' | 'return' = 'post',
    ) {
      if (h === 0)
        solids.push({
          x: X((a + b) / 2),
          y: y + 1.07,
          d: d + Math.min(v, e) - 0.04,
          width: Math.abs(b - a) + 0.08,
          height: 1.07,
          depth: Math.abs(v - e) + 0.08,
        });
      const n = Math.ceil(Math.hypot(b - a, e - v) / 1.7);
      for (let j = start === 'post' ? 0 : 1; j <= n; j++) {
        const u = a + ((b - a) * j) / n,
          t = v + ((e - v) * j) / n;
        strip(u - 0.035, u + 0.035, t - 0.035, t + 0.035, h + 1.04, 1.05);
      }
      for (const top of [h + 0.51, h + 1.04])
        tube(a, b, v + (start === 'socket' ? 0.21 : 0), e, top, top, 0.041);
    }
    function planter(a: number, b: number, v: number, e: number, h: number, tree = false) {
      block(a, b, v, e, h + 0.55, 0.55, cream);
      const u = (a + b) / 2,
        t = (v + e) / 2;
      plants.meadow(X(u), y + h + 0.55, -d - t, b - a - 0.15, e - v - 0.15, 0.42);
      if (tree) {
        plants.pine(X(u), y + h + 0.55, -d - t, 5.3 + rand() * 1.7);
        solids.push({ x: X(u), d: d + t - 0.17, y: y + h + 3.4, height: 2.95, width: 0.39, depth: 0.39 });
      }
      for (let i = 0; i < 3; i++) {
        plants.shrub(
          X(a + 0.59 + (b - a - 1.18) * rand()),
          y + h + 0.54,
          -d - v - 0.3 - (e - v - 0.6) * rand(),
          0.66 + rand() * 0.46,
        );
        // Only trail over an exposed edge. The inside of the roof bed is
        // directly above the serving room and its soffit.
        const outer = h > 0;
        plants.vine(
          X(outer ? b : a),
          y + h + 0.54,
          -d - v - 0.32 - (e - v - 0.64) * rand(),
          1.4 + rand() * 3.4,
          (side * (outer ? 1 : -1) * Math.PI) / 2,
        );
      }
    }
    // Stepped shopfronts, loading arcade and tide-stained footing.
    const quay = -126.85 - y;
    const low = quay - 13;
    block(28.6, 42.3, 6.65, 18.3, quay, -low + quay, wet);
    block(26.6, 43.4, 6.1, 19, quay, 0.8, cream);
    block(30.1, 41.7, 7.5, 17.7, -0.48, -quay - 0.48, 0x465758);
    for (let level = -0.5; level > quay + 2.6; level -= 3.78) {
      const landing = level - 3.47 > quay ? level - 3.47 : quay;
      block(29.74, 42.05, 7.13, 18, level, 0.35, pale);
      for (let i = 0; i < 4; i++) {
        const v = 7.77 + i * 2.41;
        block(30.04, 30.1, v, v + 2.29, level - 0.46, 1.98, i === 2 ? 0x718f91 : 0x44686d, windows);
        block(30.55 + i * 2.72, 33.17 + i * 2.72, 7.41, 7.5, level - 0.46, 2.1, 0x557878, windows);
        strip(30.51 + i * 2.72, 30.61 + i * 2.72, 7.35, 7.46, level - 0.36, 2.3);
      }
      if (level > -16 && landing > quay) {
        block(28.67, 30.18, 7.22, 17.98, landing, 0.2, pale);
        parapet(28.76, 28.76, 7.37, 17.81, landing);
        strip(29.9, 30.04, 8.4, 11.28, level - 0.44, 2.94, shade);
      }
    }
    for (const v of [7.21, 12.46, 17.5]) {
      block(28.77, 29.35, v, v + 0.42, -0.45, -quay - 0.45, pale);
    }
    block(28, 42.6, 6.34, 18.74, 0, 0.5, cream);
    // Paved public deck with a long shaded kiosk. Slatted pergola and
    // small tables sit in the shadow of the older aperture frame.
    // This counter has a real room behind it. Stop the door bay against
    // the jamb, leaving the service openings clear from sill to shutter.
    block(38.17, 41.8, 7.66, 8.04, 3.09, 3.09, cream);
    solids.push({ x: X(38.064), y: y + 2.69, d: d + 8.04, width: 0.132, height: 2.69, depth: 1.68 });
    block(38.17, 41.8, 17.04, 17.53, 3.1, 3.1, cream);
    block(41.48, 41.8, 8.04, 17.04, 3.1, 3.1, cream);
    block(38.03, 41.48, 8.04, 17.04, 3.09, 0.4, pale);
    block(38.07, 38.78, 9.78, 17.04, 1.003, 1.003, steel);
    // Washable upstand and returned toe strip on the exposed floor edges.
    for (const end of [8.04, 17.01]) {
      trim.box(X(39.82), y + 0.115, -d - end - 0.015, 3.32, 0.124, 0.03, 0x536563);
      trim.box(X(39.82), y + 0.018, -d - end - 0.015, 3.32, 0.02, 0.141, 0x435553);
    }
    trim.box(X(41.466), y + 0.115, -d - 8.934, 0.028, 0.124, 1.728, 0x536563);
    // Divided cabinets on the rear wall. Narrow glazed tiles run behind
    // both cantilevered shelves. Each shelf has three wall brackets.
    strip(40.83, 41.48, 9.8, 17.02, 0.91, 0.91, steel);
    strip(40.75, 41.48, 9.8, 17.02, 0.966, 0.056, cream);
    for (let i = 0; i < 12; i++) {
      const start = 9.83 + i * 0.596;
      wood.box(X(40.815), y + 0.892, -d - start - 0.292, 0.04, 0.79, 0.584, 0x946848);
      trim.box(X(40.79), y + 0.842, -d - start - 0.292, 0.027, 0.048, 0.49, steel);
    }
    for (let i = 0; i < 36; i++)
      for (let j = 0; j < 4; j++)
        trim.box(
          X(41.468),
          y + 1.334 + j * 0.371,
          -d - 9.889 - i * 0.2,
          0.026,
          0.364,
          0.193,
          rand() < 0.3 ? 0x54716b : 0x597471,
        );
    for (const h of [1.52, 2.046]) {
      wood.box(X(41.28), y + h, -d - 13.41, 0.36, 0.048, 6.8, 0xa57451);
      for (const v of [10.23, 13.41, 16.59]) {
        trim.box(X(41.438), y + h - 0.047, -d - v, 0.04, 0.275, 0.052, steel);
        tube(41.445, 41.16, v, v, h - 0.28, h - 0.055, 0.019);
      }
    }
    for (const v of [11.37, 15.29]) {
      trim.box(X(40), y + 2.695, -d - v, 0.224, 0.063, 2.25, steel);
      trim.face(
        [X(39.913), y + 2.631, -d - v + side],
        [X(39.913), y + 2.631, -d - v - side],
        [X(40.087), y + 2.631, -d - v - side],
        [X(40.087), y + 2.631, -d - v + side],
        0xffebc1,
        3.5,
        3.5,
      );
    }
    for (let i = 0; i < 5; i++) {
      const v = 8.04 + i * 1.8;
      const p = (t: number, h: number): [number, number, number] => [X(38.055), y + h, -d - t];
      const a = side > 0 ? v + 1.68 : v,
        b = side > 0 ? v : v + 1.68;
      const sill = i === 0 ? 0.08 : 2.19;
      shopfront.face(
        p(a, sill),
        p(b, sill),
        p(b, 2.72),
        p(a, 2.72),
        0x53717a,
        0.46,
        1.12,
        undefined,
        [0, 0, 1, 0, 1, 1, 0, 1],
      );
      strip(37.99, 38.17, v, v + 1.68, 2.22, 0.046);
      if (i > 0) strip(37.99, 38.17, v, v + 1.68, 0.12, 0.12);
      if (i === 0) {
        // Top and bottom pivot shoes carry each glass leaf into a recessed
        // channel. The pull bolts pass through sleeves on both faces.
        strip(37.932, 38.18, v, v + 1.68, 0.019, 0.019, 0x8f9c96);
        for (const j of [0, 1]) {
          const start = v + j * 0.844,
            end = start + 0.836;
          strip(37.978, 38.103, start, end, 0.192, 0.173, 0x76837d);
          strip(38.001, 38.103, start, end, 2.173, 0.068, 0x7a8680);
          const pin = j === 0 ? start + 0.077 : end - 0.077;
          tube(38.053, 38.053, pin, pin, 2.159, 2.19, 0.021, 0xabb3ac);
          const edge = j === 0 ? end : start;
          strip(38.032, 38.076, edge - 0.003, edge + 0.003, 2.11, 1.92, 0x4a5551);
          for (const q of [start + 0.014, end - 0.014])
            strip(38.048, 38.064, q - 0.004, q + 0.004, 2.105, 1.913, 0x829b94);
        }
        for (const offset of [0.7, 0.98]) {
          const axis = v + offset;
          tube(37.946, 37.946, axis, axis, 0.85, 1.47, 0.015, 0xb0b6af);
          for (const h of [0.912, 1.406]) {
            tube(37.95, 38.05, axis, axis, h, h, 0.012, 0x959b93);
            tube(38.032, 38.056, axis, axis, h, h, 0.026, 0x707872);
            tube(38.051, 38.06, axis, axis, h, h, 0.031, steel);
            tube(38.06, 38.079, axis, axis, h, h, 0.027, 0x959b93);
          }
        }
      }
      if (i > 0) {
        // A partially lowered roller blind, seated in both side tracks.
        const closed = 3 + Math.floor(rand() * 3);
        const lowerEdge = 2.177 - closed * 0.064;
        solids.push({ x: X(38.1), y: y + 2.69, d: d + v, width: 0.14, height: 2.69 - lowerEdge, depth: 1.68 });
        for (let j = 0; j < closed; j++) {
          trim.box(X(38.115), y + 2.177 - j * 0.064, -d - v - 0.84, 0.052, 0.063, 1.693, 0x495d60);
          trim.box(X(38.086), y + 2.127 - j * 0.064, -d - v - 0.84, 0.016, 0.017, 1.693, 0x627772);
        }
        strip(37.94, 38.08, v, v + 1.68, 1.01, 0.9, shade);
        for (let j = 0; j < 10; j++)
          block(37.915, 37.95, v + 0.06 + j * 0.16, v + 0.119 + j * 0.16, 0.98, 0.84, cedar, wood);
      }
      block(37.97, 38.19, v - 0.12, v, 2.89, 2.89, cedar, wood);
    }
    block(37.97, 38.19, 16.92, 17.06, 2.89, 2.89, cedar, wood);
    strip(37.54, 38.79, 9.78, 17.04, 1.084, 0.081, cream);
    // Service counter, return shelf and a row of ceramic cups.
    solids.push({ x: X(37.86), y: y + 1.084, d: d + 9.78, width: 0.64, height: 1.084, depth: 7.26 });
    for (const v of [10.92, 14.58, 16.3]) {
      tube(37.36, 37.36, v, v, 2.56, 3.01, 0.015);
      tube(37.36, 37.36, v, v, 2.48, 2.59, 0.13, shade);
      tube(37.36, 37.36, v, v, 2.469, 2.49, 0.102, 0xffe2ad);
    }
    block(35.2, 42.19, 7.1, 18.21, 3.42, 0.33, pale);
    strip(35.36, 38.26, 7.25, 18, 3.09, 0.11, shade);
    for (const v of [7.45, 12.48, 17.65]) {
      block(35.37, 35.72, v, v + 0.36, 2.98, 2.98, cream);
      strip(32.4, 35.55, v + 0.03, v + 0.33, 2.985, 0.19);
    }
    for (const u of [32.55, 35.09]) strip(u, u + 0.127, 7.44, 17.95, 3.09, 0.109);
    // Narrow gaps between roof battens are much smaller than the player's foot.
    solids.push({ x: X(33.86), y: y + 3.25, d: d + 7.44, width: 2.68, height: 0.16, depth: 10.48 });
    for (let i = 0; i < 31; i++) {
      const v = 7.44 + i * 0.345;
      block(32.52, 35.26, v, v + 0.13, 3.25, 0.16, cedar, wood);
    }
    cafe(forms, solids, X, y, d);
    planter(28.1, 31.35, 6.43, 10.05, 0, true);
    planter(28.1, 30.1, 15.43, 18.64, 0, true);
    planter(39.8, 42.19, 7.22, 17.88, 3.42);
    parapet(28.17, 28.17, 10.05, 12.59, 0);
    parapet(28.17, 28.17, 15.11, 15.43, 0);
    parapet(28.19, 42.4, 18.63, 18.63, 0);
    parapet(34.37, 37.08, 6.49, 6.49, 0, 'return');
    // Stair and bridge joints go into their supporting structure. Shear
    // the inner end of the bridge to follow the exact landing elevation.
    const edge = (v: number) =>
      side * (landing.x - axis.x + landing.dx * (d + v - landing.d)) + landing.width / 2;
    const fromV = 12.53,
      toV = 15.17,
      depth = toV - fromV;
    const count = 11,
      width = Math.min(0.45, (27.78 - Math.max(edge(fromV), edge(toV))) / count);
    // The treads follow the plan of the slanting building. Across the
    // staircase the crossfall eases from the roof grade to level paving.
    const elevation = (v: number, i: number) =>
      ((landing.y + landing.dy * (d + v - landing.d) - y) * i) / count;
    for (let i = 0; i < count; i++) {
      const u = edge(fromV) + (count - i - 0.5) * width;
      const h = elevation(fromV, i);
      const dy = (landing.dy * i) / count;
      rock.box(X(u), y + h, -d - (fromV + toV) / 2, width, 0.49, depth, cream, landing.dx * depth, dy * depth);
      trim.box(
        X(u + width * 0.5 - 0.058),
        y + h + 0.003,
        -d - (fromV + toV) / 2,
        0.072,
        0.012,
        depth - 0.04,
        steel,
        landing.dx * (depth - 0.04),
        dy * (depth - 0.04),
      );
      solids.push({ x: X(u), y: y + h, d: d + fromV, dx: landing.dx, dy, width, depth, height: 0.49 });
    }
    // A level apron terminates the flight. The edge at the foot of the
    // stairs follows the shear while the edge at the cafe stays square.
    const near = edge(fromV) + count * width,
      far = edge(toV) + count * width;
    const A = [X(near), y, -d - fromV] as [number, number, number],
      B = [X(28), y, -d - fromV] as typeof A;
    const C = [X(28), y, -d - toV] as typeof A,
      D = [X(far), y, -d - toV] as typeof A;
    const down = (p: typeof A): typeof A => [p[0], p[1] - 0.49, p[2]];
    const pts = side > 0 ? [A, B, C, D] : [D, C, B, A];
    rock.face(pts[0], pts[1], pts[2], pts[3], cream);
    for (let i = 0; i < 4; i++) {
      const a = pts[i],
        b = pts[(i + 1) % 4];
      rock.face(a, down(a), down(b), b, pale);
    }
    rock.face(down(pts[3]), down(pts[2]), down(pts[1]), down(pts[0]), steel);
    const join = Math.min(near, far);
    solids.push({ x: X((join + 28) * 0.5), d: d + fromV, width: 28 - join, depth, y, height: 0.49 });
    for (const v of [fromV + 0.057, toV - 0.057]) {
      const u = edge(v),
        foot = u + count * width,
        h = elevation(v, count);
      for (const a of [u, foot]) {
        const rise = a === u ? h : 0;
        tube(a, a, v, v, rise - 0.21, rise + 0.97, 0.052);
      }
      for (const lift of [0.49, 0.97]) {
        tube(u, foot, v, v, h + lift, lift, 0.042);
        tube(foot, 28.15, v, v, lift, lift, 0.042);
      }
      // Individual posts keep a jump onto the railing at the correct height.
      for (let i = 0; i < count; i++) {
        const cx = u + (count - i - 0.5) * width;
        solids.push({
          x: X(cx),
          d: d + v - 0.05,
          width,
          height: 1.15,
          depth: 0.1,
          y: y + 1 + elevation(v, i + 0.5),
        });
      }
      solids.push({
        x: X((foot + 28.15) / 2),
        d: d + v - 0.05,
        y: y + 1,
        width: 28.15 - foot,
        height: 1,
        depth: 0.1,
      });
    }
    const from = 17 - axis.end + axis.start;
    block(31.5, 34.44, from - 0.11, 6.34, 0, 0.42, pale);
    for (const x of [31.57, 34.37]) parapet(x, x, from, x === 34.37 ? 6.49 : 6.22, 0, 'socket');
    // Keep the existing solid doorway and lintel. The small moving parts
    // of the closed fire doors do not need independent collision volumes.
    block(31.46, 34.48, from - 0.05, from + 0.22, 2.76, 0.24, cream);
    solids.push({ x: X(32.97), y: y + 2.52, d: d + from - 0.02, width: 2.34, height: 2.52, depth: 0.08 });
    for (const r of [-1, 1])
      solids.push({
        x: X(32.97 + r * 1.32),
        y: y + 2.52,
        d: d + from - 0.025,
        width: 0.142,
        height: 2.52,
        depth: 0.245,
      });
    quayExit(forms, X(32.97), y, d + from, side);
    block(37.08, 37.39, 6.36, 7.17, 3.09, 3.09, cedar, wood);
    parapet(37.39, 42.42, 6.49, 6.49, 0);
    // A timber landing down at water level gives the canal a human scale.
    strip(24.8, 26.61, 7.81, 17.42, quay - 0.15, 0.33, cedar);
    for (const v of [7.97, 10.88, 14.17, 17.25]) {
      tube(24.85, 24.85, v, v, quay - 4.2, quay + 0.56, 0.15);
      tube(24.85, 24.85, v, v, quay + 0.52, quay + 0.64, 0.16, cream);
    }
  }
}
