import { vault } from './arcades';
import { type casting, pale, steel, orange } from './casting';
import type { Solid } from './collision';
import { districts, track } from './course';
import { fenestration } from './fenestration';
import type { createFlora } from './flora';

type Point = [number, number, number];

// The outfall is the last enclosed space before the open sea. The near and
// far portals line up with the rings, the side openings with the two wings.
export function powerhouse(
  forms: ReturnType<typeof casting>,
  plants: ReturnType<typeof createFlora>,
  solids: Solid[],
) {
  const entry = districts[districts.length - 1].start;
  const deck = track(entry + 24),
    { x, y } = deck;
  const d = deck.start + 0.8,
    length = 12.6,
    h = y + 5.83;
  const { trim, rock } = forms.at(d);
  const iron = 0x273c40,
    bluish = 0x637779;
  const solid = (x: number, y: number, d: number, width: number, height: number, depth: number) =>
    solids.push({ x, y, d, width, height, depth });
  function pour(u: number, top: number, a: number, w: number, rise: number, len: number, col = pale) {
    rock.box(x + u, top, -d - a - len / 2, w, rise, len, col, 0, 0, rise > 7 ? 0.34 : 0.71);
    solid(x + u, top, d + a, w, rise, len);
  }
  // Pair the tall staggered openings with low lateral passages. The
  // lintels are actual elliptical vaults with fully modelled intrados.
  const bay = 3.69,
    thickness = 0.96;
  // Set the central bay out from the existing shutter jambs. They carry
  // the lintel, so no second set of piers passes through the winch.
  const gate = deck.start + 6;
  // The seaward corner rounds the heavy underside into a belvedere. The
  // two straight slab runs and the quadrant share the same tangent line.
  const west = -5.4,
    rear = 11.4,
    corner = 3.26,
    end = rear + corner;
  const at = (u: number, v: number, r: number): Point => [x + u, h + r, -d - v];
  const arc = (a: number, r: number, v: number) => at(west - r * Math.cos(a), rear + r * Math.sin(a), v);
  function terrace(radius: number, top: number, thickness: number, front: number, east: number) {
    const out = west - radius;
    pour((west + east) / 2, h + top, front, east - west, thickness, rear + radius - front, pale);
    pour(west - radius / 2, h + top, front, radius, thickness, rear - front, pale);
    const base = top - thickness;
    for (let i = 0; i < 48; i++) {
      const a = (i * Math.PI) / 96,
        b = ((i + 1) * Math.PI) / 96;
      const A = arc(a, radius, top),
        B = arc(b, radius, top),
        C = arc(b, radius, base),
        D = arc(a, radius, base);
      const na: Point = [-Math.cos(a), 0, -Math.sin(a)],
        nb: Point = [-Math.cos(b), 0, -Math.sin(b)];
      rock.face(
        C,
        D,
        A,
        B,
        pale,
        0.68,
        1,
        [nb, na, na, nb],
        [b * radius, base, a * radius, base, a * radius, top, b * radius, top].map((v) => v / 3.15),
      );
      rock.face(at(west, rear, top), B, B, A, pale);
      rock.face(at(west, rear, base), D, D, C, pale, 0.68, 0.68);
    }
    for (let i = 0; i < 26; i++) {
      const a = (radius * i) / 26,
        b = (radius * (i + 1)) / 26;
      const length = Math.sqrt(radius * radius - ((a + b) / 2) ** 2);
      solid(x + out + radius - (a + b) / 2, h + top, d + rear, b - a, thickness, length);
    }
  }
  terrace(corner, 0, 0.71, 0, 7.73);

  // Continue the jamb of each crossing arch into one cast corner pier.
  // Its two exposed sides share a radius and splay out under the slab.
  // Keep the inner arrises fixed so the arches meet it at full depth.
  function seawardPier(sign: number) {
    const inside = 5.52,
      start = length - thickness;
    const spring = -1.97,
      rise = 1.26;
    const run = sign < 0 ? 0.44 : 0.14;
    function profile(theta: number, height: number) {
      const sx = 7.48 + run * (1 - Math.cos(theta)),
        sz = length + 0.18 + 0.54 * (1 - Math.cos(theta)),
        radius = 0.32 + 0.24 * (1 - Math.cos(theta));
      function point(u: number, v: number, nx: number, nz: number, path: number) {
        const ny = -(run * nx + 0.54 * nz + 0.24 * (1 - nx - nz)) * Math.sin(theta);
        const f = nx * rise * Math.cos(theta),
          g = nz * rise * Math.cos(theta);
        const mag = Math.hypot(f, ny, g);
        const n: Point = [(sign * f) / mag, ny / mag, -g / mag];
        return { p: at(sign * u, v, height), n, uv: [path / 3.15, height / 3.15] };
      }
      const path = [point(sx, start, 1, 0, 0)];
      for (let i = 0; i <= 20; i++) {
        const a = (i * Math.PI) / 40;
        path.push(
          point(
            sx - radius + radius * Math.cos(a),
            sz - radius + radius * Math.sin(a),
            Math.cos(a),
            Math.sin(a),
            length + 0.18 - start - 0.32 + 0.32 * a,
          ),
        );
      }
      path.push(
        point(inside, sz, 0, 1, length + 0.18 - start - 0.32 + (0.32 * Math.PI) / 2 + 7.48 - 0.32 - inside),
      );
      return { path, sx, sz, radius, height };
    }
    let lower = profile(0, -h - 137);
    for (let i = 0; i <= 16; i++) {
      const t = (i * Math.PI) / 32;
      const upper = profile(t, spring + rise * Math.sin(t));
      for (let j = 1; j < upper.path.length; j++) {
        const a = sign > 0 ? j - 1 : j,
          b = sign > 0 ? j : j - 1;
        const ring = [lower.path[a], lower.path[b], upper.path[b], upper.path[a]] as const;
        rock.face(
          ring[0].p,
          ring[1].p,
          ring[2].p,
          ring[3].p,
          pale,
          i ? 0.95 : 0.36,
          0.95,
          ring.map((p) => p.n),
          ring.flatMap((p) => p.uv),
        );
      }
      // Returns extend to the two vault springs. No cap polygons pass
      // through either intrados or the soffit above the flared head.
      const inner = (p: typeof lower) => at(sign * inside, start, p.height);
      const A = (p: typeof lower) => p.path[0].p;
      const B = (p: typeof lower) => p.path[p.path.length - 1].p;
      for (const [l, r] of [
        [inner, A],
        [B, inner],
      ]) {
        const [left, right] = sign > 0 ? [l, r] : [r, l];
        const face = [left(lower), right(lower), right(upper), left(upper)] as const;
        rock.face(
          ...face,
          pale,
          i ? 0.92 : 0.36,
          0.92,
          undefined,
          face.flatMap(([u, v, z]) => [(u - z) / 3.15, v / 3.15]),
        );
      }
      if (i === 0 || i % 4 === 0) {
        const bottom = i === 0 ? -137 : h + spring + rise * Math.sin(((i - 4) * Math.PI) / 32);
        const top = h + upper.height;
        // Follow the rounded arris in plan as well as the widening head.
        const parts = 4;
        for (let k = 0; k <= parts; k++) {
          const rad = upper.radius;
          const from = k === 0 ? inside : upper.sx - rad + ((k - 1) * rad) / parts;
          const to = upper.sx - rad + (k * rad) / parts;
          const z = upper.sz - (k ? rad * (1 - Math.sqrt(1 - ((k - 0.5) / parts) ** 2)) : 0);
          solid(x + (sign * (from + to)) / 2, top, d + start, to - from, top - bottom, z - start);
        }
      }
      lower = upper;
    }
  }
  for (const a of [0, length - thickness]) {
    vault(forms, solid, x, d + a, h - 0.71, 11.04, thickness, 1.9, 2.55);
    for (const sign of [-1, 1]) {
      if (a > 0) seawardPier(sign);
      else pour(sign * 6.45, h - 0.71, a, 1.86, h + 138, thickness, pale);
      // Zinc shoes and a restrained warm slit on the two jambs.
      const u = x + sign * 5.51,
        z = -d - a - thickness / 2;
      const base = y + deck.dy * (a + thickness * 0.5 + 0.8);
      trim.box(u, base + 0.56, z, 0.075, 0.69, 0.78, steel);
      trim.box(u, base + 2.62, z, 0.092, 1.61, 0.21, iron);
      const px = u - sign * 0.048;
      const point = (v: number, f: number): Point => [px, base + v, z + sign * f];
      trim.face(point(1.14, -0.039), point(1.14, 0.039), point(2.5, 0.039), point(2.5, -0.039), 0xffd497, 5, 5);
      for (const b of [1.12, 2.53]) trim.box(u, base + b, z, 0.133, 0.05, 0.225, bluish);
    }
  }
  for (const sign of [-1, 1]) {
    // Only the outer 0.84 m of the jamb is continuous masonry. Keep
    // both side arches on that return, clear of the recessed hoist guides.
    const axis = x + sign * 6.96;
    const jambTop = y + deck.dy * 6 + 5.94;
    pour(sign * 6.87, h - 0.71, gate - d - 0.55, 1.58, h - 0.71 - jambTop, 3.3, pale);
    trim.box(x + sign * 6.87, jambTop + 0.13, -gate - 1.1, 1.72, 0.13, 3.32, steel);
    for (let i = 0; i < 2; i++) {
      const start = d + thickness + i * (3.3 + bay);
      vault(forms, solid, axis, start + bay / 2, h - 0.71, bay, 0.84, 1.49, 0.36, true);
      const z = -start - bay / 2;
      // Utility mains sit over the arch spring and turn back through
      // the end wall. Each clamp hangs from a beam above the tunnel.
      for (let j = 0; j < 3; j++) {
        const px = x + sign * (3.03 + j * 0.44);
        if (!i) {
          trim.pipe(
            [px, h - 1.43, -start + 0.05],
            [px, h - 1.43, -d - length + thickness - 0.05],
            0.142,
            j === 1 ? 0xb9572c : bluish,
            32,
          );
          for (const f of [-0.12, 0.12])
            trim.pipe(
              [px, h - 1.43, -gate - 1.1 + f - 0.045],
              [px, h - 1.43, -gate - 1.1 + f + 0.045],
              0.17,
              steel,
            );
        }
        for (const off of [-1.57, 1.57]) {
          trim.pipe([px, h - 1.43, z + off - 0.06], [px, h - 1.43, z + off + 0.06], 0.167, steel);
          trim.box(px, h - 0.71, z + off, 0.066, 0.62, 0.084, steel);
        }
      }
      // Transverse ribs stop at the soffit and cradle the luminous strip.
      for (const off of [-1.57, 1.57]) trim.box(x + sign * 3.47, h - 1.58, z + off, 1.35, 0.075, 0.124, iron);
    }
    const u = x + sign * 2.35,
      z = -gate - 1.1,
      span = length - thickness * 2;
    trim.box(u, h - 0.71, z, 0.37, 0.49, span, iron);
    trim.box(u, h - 1.2, z, 0.31, 0.069, span - 0.095, bluish);
    const line = (s: number, f: number): Point => [u + s, h - 1.272, z + f];
    for (let i = -1; i <= 1; i++) {
      const a = i * 3.49 - 1.693,
        b = i * 3.49 + 1.693;
      trim.face(line(-0.086, a), line(0.086, a), line(0.086, b), line(-0.086, b), 0xffdeb3, 6, 6);
    }
  }
  // A stair core anchors a deeper eastern bay. The control room now sits
  // behind a full-height shaded gallery on both seaward elevations.
  const cedar = 0x926947,
    moss = 0x3d6662;
  const metal = (u: number, v: number, top: number, w: number, rise: number, len: number, col = steel) =>
    trim.box(x + u, h + top, -d - v - len * 0.5, w, rise, len, col);
  pour(0.94, h + 4.4, 1.16, 11.5, 4.4, 8.54, 0x6e7f7d);
  fenestration(forms)(x + 0.94, h + 3.64, d + 1.16, 11.5, 8.54, 1, 0, true, 'control');
  // Segmented glass returns continue around the garden side of the offices.
  const { panes } = forms.at(d);
  for (let i = 0; i < 4; i++) {
    const l = -4.73 + i * 2.21,
      r = l + 2.1;
    const pane = (u: number, v: number) => at(u, 9.733, v);
    panes.face(
      pane(r, 0.17),
      pane(l, 0.17),
      pane(l, 3.83),
      pane(r, 3.83),
      0x70959f,
      1,
      1,
      undefined,
      [0, 0, 1, 0, 1, 1, 0, 1],
    );
    metal(l - 0.05, 9.7, 4.06, 0.106, 4.06, 0.16);
    metal((r + l) / 2, 9.7, 3.01, r - l, 0.062, 0.13);
    metal((r + l) / 2, 9.7, 0.18, r - l, 0.18, 0.13);
  }
  pour(5.39, h + 4.4, 9.7, 2.79, 4.4, 3.28, pale);
  pour(5.39, h + 6.18, 12.98, 2.79, 6.18, 0.53, pale);
  pour(5.39, h + 6.18, 8.51, 2.79, 1.3, 4.47, pale);
  for (let j = 0; j < 12; j++) metal(4.45 + 0.17 * j, 13.51, 5.81, 0.051, 5.81, 0.147, j % 3 ? cedar : iron);
  // A generous cutback below the canopy reveals sky behind the columns.
  terrace(2.68, 4.88, 0.48, 0.89, 7.06);
  // The corner blade sits directly over the pier below. Its shoulder
  // shelters the glazing, with no applied strips crossing the bearing.
  pour(-6.45, h + 4.4, 11.64, 1.38, 4.4, 0.96, pale);
  for (const u of [-3.15, 1.11]) pour(u, h + 4.4, 11.73, 0.43, 4.4, 0.73, pale);
  for (const z of [1.56, 5.8, 9.04]) pour(-6.45, h + 4.4, z, 1.38, 4.4, 0.32, pale);
  // Recessed battens below the cantilever turn into a privacy screen over
  // one bay. The open corner is kept clear to read against the sky.
  for (let j = 0; j < 16; j++) metal(-1.17, 9.95 + 0.205 * j, 4.4, 8.77, 0.086, 0.115, cedar);
  for (let j = 0; j < 8; j++) metal(1.66 + j * 0.27, 11.93, 4.4, 0.093, 4.4, 0.29, cedar);
  solid(x + 2.6, h + 4.4, d + 11.93, 2, 4.4, 0.29);
  for (const sign of [-1, 1]) {
    pour(sign * 6.27, h + 5.67, -0.63, 1.26, 5.67, 1.52, pale);
    metal(sign * 6.27, -0.647, 5.016, 0.18, 4.98, 0.055);
    metal(sign * 6.27, -0.684, 4.52, 0.18, 0.69, 0.029, orange);
    for (let j = 0; j < 3; j++) plants.vine(x + sign * (5.98 + 0.24 * j), h + 5.67, -d + 0.63, 0.94 + 0.43 * j);
  }
  pour(0, h + 4.88, -0.28, 11.28, 0.48, 1.17);
  // Trough and drip ledge above the upstream arch. A shorter bay of
  // cedar shutters shades the sunward end of the control room.
  pour(-1.31, h + 0.84, -0.29, 8.44, 0.84, 1.38, pale);
  metal(-1.31, -0.31, 0.84, 8.52, 0.055, 1.41, moss);
  plants.meadow(...at(-1.31, 0.39, 0.84), 8.24, 1.21, 0.9);
  for (let i = 0; i < 8; i++) {
    plants.shrub(...at(-4.84 + i * 1.01, 0.17, 0.84), 0.78 + 0.33 * Math.sin(i * 1.24));
    if (i !== 3 && i !== 4)
      plants.vine(...at(-4.9 + i * 1.02, -0.31, 0.85), 0.75 + 1.82 * Math.abs(Math.sin(i * 0.58)) ** 3);
  }
  for (let j = 0; j < 9; j++) metal(3.42 + 0.23 * j, 0.05, 4.4, 0.084, 4.4, 0.53, cedar);
  solid(x + 4.34, h + 4.4, d + 0.05, 1.93, 4.4, 0.53);
  plants.meadow(x, h + 4.88, -d - 3.45, 10.69, 7.24, 0.45);
  for (let i = -2; i <= 2; i++) plants.shrub(x + i * 1.91, h + 4.88, -d - 1.13, 0.73 + 0.12 * Math.sin(i));
  for (let i = 0; i < 6; i++)
    plants.vine(x - 3.8 + i * 0.25, h + 4.88, -d + 0.28, 0.63 + 0.61 * Math.cos(i * 0.4) ** 2);
  // Low integrated beds protect the exposed edge. Ivy hangs along the
  // tangent to the rounded corner rather than growing through its face.
  const backBed = (u: number, w: number, top: number, edge: number) => {
    pour(u, h + top + 0.48, edge - 1.21, w, 0.48, 1.21, pale);
    plants.meadow(...at(u, edge - 0.6, top + 0.48), w - 0.16, 1.04, 0.76);
    for (let j = 0.62; j < w - 0.25; j += 1.09) {
      const a = u - w / 2 + j;
      plants.shrub(...at(a, edge - 0.46, top + 0.48), 0.64 + 0.27 * Math.sin(j));
      if (Math.sin(j * 1.36) > 0.05)
        plants.vine(...at(a, edge, top + 0.48), 1.04 + 1.3 * Math.cos(j * 0.47) ** 2, Math.PI);
    }
  };
  backBed(-0.84, 9.12, 0, end);
  backBed(-2.31, 6.18, 4.88, rear + 2.68);
  for (const [base, r] of [
    [0, corner],
    [4.88, 2.68],
  ]) {
    const edge = west - r;
    pour(edge + 0.605, h + base + 0.48, 4.7, 1.21, 0.48, 6.7, pale);
    plants.meadow(...at(edge + 0.605, 8.04, base + 0.48), 1.13, 6.5, 0.64);
    for (let i = 0; i < 7; i++) {
      plants.shrub(...at(edge + 0.62, 5.16 + i * 0.91, base + 0.48), 0.86 + 0.28 * Math.cos(i));
      if (i !== 3)
        plants.vine(
          ...at(edge, 5.03 + i * 0.96, base + 0.48),
          0.77 + 1.13 * Math.cos(i * 0.91) ** 2,
          -Math.PI / 2,
        );
    }
    // Continuous corner coping and soil connect both straight beds.
    for (let j = 0; j < 48; j++) {
      const a = (j * Math.PI) / 96,
        b = ((j + 1) * Math.PI) / 96;
      const p = (t: number, rad: number, z: number) => arc(t, rad, z + base);
      const na: Point = [-Math.cos(a), 0, -Math.sin(a)],
        nb: Point = [-Math.cos(b), 0, -Math.sin(b)];
      rock.face(
        p(b, r, 0),
        p(a, r, 0),
        p(a, r, 0.48),
        p(b, r, 0.48),
        pale,
        0.63,
        1,
        [nb, na, na, nb],
        [b * r, 0, a * r, 0, a * r, 0.48, b * r, 0.48].map((v) => v / 3.15),
      );
      rock.face(p(a, r - 1.21, 0), p(b, r - 1.21, 0), p(b, r - 1.21, 0.48), p(a, r - 1.21, 0.48), pale);
      rock.face(p(a, r - 1.21, 0.48), p(b, r - 1.21, 0.48), p(b, r, 0.48), p(a, r, 0.48), 0x514934);
    }
    for (let j = 0; j < 21; j++) {
      const f = ((j + 0.5) * r) / 21,
        wide = Math.sqrt(r * r - f * f),
        narrow = Math.sqrt(Math.max(0, (r - 1.21) ** 2 - f * f));
      solid(
        x + west - (wide + narrow) / 2,
        h + base + 0.48,
        d + rear + (j * r) / 21,
        wide - narrow,
        0.48,
        r / 21,
      );
    }
    for (let j = 0; j < 8; j++) {
      const theta = ((j + 0.5) * Math.PI) / 16;
      plants.shrub(...arc(theta, r - 0.61, base + 0.48), 0.83 + 0.24 * Math.cos(j * 1.7));
      if (j !== 3 && j !== 4)
        plants.vine(
          ...arc(theta, r, base + 0.48),
          0.66 + (base ? 1.3 : 2.2) * Math.abs(Math.sin(theta * 2.6)) ** 4,
          -Math.PI / 2 - theta,
        );
    }
  }
  // A mature pine catches the wind well above the lower walkway.
  plants.pine(...at(-3.57, 10.42, 4.88), 5.46);
  solid(x - 3.57, h + 7.84, d + 10.25, 0.41, 2.96, 0.38);
  plants.meadow(...at(-1.68, 9.66, 4.88), 6.74, 5.94, 0.76);
  for (const sign of [-1, 1]) {
    const sideTop = y + deck.dy * 6 + 5.94 - h;
    // Reinstate a folded screen over the blind ends of the headgate.
    // Two edge cheeks project just far enough to shade the central slot.
    for (const off of [4.74, 7.08]) pour(sign * 8.135, h + sideTop, off, 0.23, h + sideTop + 143, 0.78, pale);
    for (let j = 0; j < 9; j++)
      metal(sign * 8.077, 5.59 + j * 0.171, sideTop, 0.12, h + sideTop + 143, 0.068, bluish);
    pour(sign * 8.14, h + sideTop, 5.52, 0.24, 0.24, 1.56, pale);
  }
  // The undercut drip edge leaves a thin dark line at the portal crown.
  trim.box(x, h - 0.52, -d + 0.017, 14.31, 0.054, 0.057, steel);
}
