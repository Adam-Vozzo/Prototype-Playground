import { gallery } from './loggia';
import { deck } from './apron';
import { fenestration } from './fenestration';
import { type casting, steel, pale, orange } from './casting';
import type { createFlora } from './flora';
import type { Solid } from './collision';
import { neighbourhood, type Terrace } from './neighbourhood';
import { hasIntake } from './course';

type Forms = ReturnType<typeof casting>;
type Plants = ReturnType<typeof createFlora>;
type Point = [number, number, number];
const iron = 0x354649,
  slate = 0x788989,
  zinc = 0xa9b4ab;

// The surge chamber splits the running deck in two. Rolled hoops, radial
// louvres and precast flutes follow the same shell. The contact slices are
// inside the rounded lip by less than the toe of a shoe.
function chamber(forms: Forms, plants: Plants, solids: Solid[]) {
  const d = 16.6,
    r = 3.07;
  const { rock, trim } = forms.at(d);
  const radial = (a: number, h: number, r: number): Point => [r * Math.sin(a), h, -d + r * Math.cos(a)];
  const ring = (y: number, h: number, rad: number, c: number, material = trim) => {
    material.pipe([0, y - h, -d], [0, y, -d], rad, c, 144);
  };
  ring(-1.61, 5.1, 2.955, pale, rock);
  ring(-1.45, 0.16, 3.04, iron);
  ring(-1.38, 0.07, 3.06, zinc);
  ring(-0.16, 1.22, 2.71, 0x172627);
  for (let i = 0; i < 48; i++) {
    const a = (i * Math.PI) / 24;
    const p = (s: number, h: number, radius: number) => radial(a + s, h, radius);
    const a0 = p(-0.019, -1.38, 3),
      a1 = p(0.019, -1.38, 3),
      b0 = p(-0.019, -0.16, 3),
      b1 = p(0.019, -0.16, 3);
    rock.face(a0, a1, b1, b0, pale);
    trim.face(a1, p(0.024, -1.38, 2.67), p(0.024, -0.16, 2.67), b1, slate);
    trim.face(p(-0.024, -1.38, 2.67), a0, b0, p(-0.024, -0.16, 2.67), slate);
  }
  // A waterline plinth follows the two grades of the diverging footpaths.
  // The same two pitches meet at the break in the deck, 1.4 m past centre.
  const atDeck = (a: number) => {
    const s = d - 3.04 * Math.cos(a);
    return s < 18 ? (3 - s) / 3 : -5 - (s - 18) * 0.22;
  };
  const tau = Math.PI * 2;
  const n = (a: number): Point => [Math.sin(a), 0, Math.cos(a)];
  for (let i = 0; i < 192; i++) {
    const a = (i * tau) / 192,
      b = ((i + 1) * tau) / 192;
    // Keep the foot embedded in the grade, but level the bearing
    // at the rear door. The reveal now sits on the continuous sill.
    const edge = (ang: number, h: number, radius: number) => {
      const ground = atDeck(ang);
      const bed = h < 0 ? ground : Math.max(ground, -5.29);
      return radial(ang, bed + h, radius);
    };
    const band = (h: number, r0: number, k: number, r1: number, color: number) => {
      trim.face(
        edge(a, h, r0),
        edge(b, h, r0),
        edge(b, k, r1),
        edge(a, k, r1),
        color,
        0.78,
        1,
        r0 === r1 ? [n(a), n(b), n(b), n(a)] : undefined,
      );
    };
    band(-0.063, 3.058, 0.092, 3.058, iron);
    band(0.092, 3.058, 0.113, 3.041, zinc);
    band(0.113, 3.041, 0.166, 3.041, slate);
    band(0.166, 3.041, 0.184, 2.94, zinc);
  }

  // A coastal frieze facing the uphill plaza. Each tile is glazed
  // individually. Cut all silhouettes at the grout lines so even the
  // sun's edge and the birds stay on the ceramic surface up close.
  const count = 42,
    rows = 10,
    step = 0.14;
  const shades = [0xc2c3b7, 0xadbab4, 0x829896, 0x526e75, 0x384f57, 0x2e4148];
  const map = (u: number, v: number, radius: number) => radial(u / 3, -3.242 + v, radius);
  const sea = (x: number, t: number) =>
    0.79 - t * 0.112 + 0.126 * Math.sin(x * 2.66 + t * 0.71) + 0.071 * Math.cos(x * 3.94 - t * 0.77);
  // Draw the sea as a set of aligned waves. The hand-set tile variation
  // remains visible across colours, like a mural fired in small batches.
  const bounds = [(-step * count) / 2, (step * count) / 2];
  const base = -3.242;
  const cap = base + rows * step;
  for (let i = 0; i < count; i++) {
    const x0 = bounds[0] + i * step,
      x1 = x0 + step;
    for (let j = 0; j < rows; j++) {
      const y0 = j * step + 0.0026,
        y1 = (j + 1) * step - 0.0026;
      const lo = x0 + 0.0026,
        hi = x1 - 0.0026;
      const glaze = 0.93 + 0.056 * Math.sin(64 * i + 6.59 * j) + 0.032 * Math.cos(79 * j + 33 * i);
      const radius = 2.989 + 0.0012 * Math.sin(174 * i + 100 * j);
      // Split each tile vertically. Adjacent colours share the exact
      // boundary vertices, even at grazing angles where stacked coats
      // would produce visible parallax or a fringe of the base colour.
      const birds = [
        [0.536, 1.054, 0.37],
        [1.18, 1.194, 0.195],
        [-1.4, 1.106, 0.215],
      ];
      const bird = birds.find(([cx, , size]) => hi >= cx - size && lo <= cx + size);
      const fine = bird || (hi > -0.875 && lo < -0.045);
      const slices = fine ? 12 : 4;
      const profile = (x: number) => {
        const levels = [y0];
        const next = (v: number) => levels.push(Math.max(levels[levels.length - 1], Math.min(y1, v)));
        for (let t = 4; t >= 0; t--) next(sea(x, t) - 0.037 * t);
        const disc = Math.sqrt(Math.max(0, 0.415 ** 2 - (x + 0.46) ** 2));
        next(0.858 - disc);
        next(0.858 + disc);
        if (bird) {
          const [cx, cy, size] = bird,
            wing = Math.min(1, Math.abs((x - cx) / size));
          const back = cy + size * (0.365 * Math.sin(wing * 2.45) + (0.065 * (x - cx)) / size);
          next(back - size * 0.135 * (1 - wing ** 2));
          next(back);
        }
        next(y1);
        return levels;
      };
      const colors = [
        shades[5],
        shades[4],
        shades[3],
        shades[2],
        shades[1],
        shades[0],
        0xb9613e,
        shades[0],
        0x173e46,
        shades[0],
      ];
      let a = lo,
        left = profile(a);
      for (let k = 1; k <= slices; k++) {
        const b = lo + ((hi - lo) * k) / slices,
          right = profile(b);
        for (let h = 0; h < left.length - 1; h++) {
          if (left[h] === left[h + 1] && right[h] === right[h + 1]) continue;
          trim.face(
            map(a, left[h], radius),
            map(b, right[h], radius),
            map(b, right[h + 1], radius),
            map(a, left[h + 1], radius),
            colors[h],
            glaze,
            glaze,
            [n(a / 3), n(b / 3), n(b / 3), n(a / 3)],
          );
        }
        a = b;
        left = right;
      }
      // The grout sits just below the glazed lips on all four edges.
      const corners = [
        [lo, y0],
        [hi, y0],
        [hi, y1],
        [lo, y1],
      ];
      for (let k = 0; k < 4; k++) {
        const [a, h] = corners[k],
          [b, t] = corners[(k + 1) % 4];
        trim.face(map(a, h, 2.98), map(b, t, 2.98), map(b, t, radius), map(a, h, radius), iron, 0.52, 0.84, [
          n(a / 3),
          n(b / 3),
          n(b / 3),
          n(a / 3),
        ]);
      }
    }
    const a = x0 / 3,
      b = x1 / 3;
    trim.face(
      radial(a, base, 2.985),
      radial(b, base, 2.985),
      radial(b, cap, 2.985),
      radial(a, cap, 2.985),
      iron,
    );
    for (const v of [base, cap]) {
      trim.face(
        radial(a, v - 0.025, 3.022),
        radial(b, v - 0.025, 3.022),
        radial(b, v + 0.025, 3.022),
        radial(a, v + 0.025, 3.022),
        0x687170,
      );
      trim.face(
        radial(a, v + 0.025, 3.022),
        radial(b, v + 0.025, 3.022),
        radial(b, v + 0.025, 2.95),
        radial(a, v + 0.025, 2.95),
        zinc,
      );
      trim.face(
        radial(a, v - 0.025, 2.95),
        radial(b, v - 0.025, 2.95),
        radial(b, v - 0.025, 3.022),
        radial(a, v - 0.025, 3.022),
        iron,
      );
    }
  }
  // Fold the two jambs back to the concrete. Share the head and sill
  // edges with the horizontal extrusions, closing the four open ends.
  for (const x of bounds) {
    const a = x / 3,
      b = (x - Math.sign(x) * 0.046) / 3;
    const [l, h] = a < b ? [a, b] : [b, a];
    const low = base + 0.025,
      high = cap - 0.025;
    trim.face(
      radial(l, low, 3.022),
      radial(h, low, 3.022),
      radial(h, high, 3.022),
      radial(l, high, 3.022),
      0x687170,
    );
    for (const angle of [l, h]) {
      const outer = angle === a;
      const r0 = angle === l ? 2.95 : 3.022,
        r1 = angle === l ? 3.022 : 2.95;
      const y0 = outer ? base - 0.025 : low,
        y1 = outer ? cap + 0.025 : high;
      trim.face(
        radial(angle, y0, r0),
        radial(angle, y0, r1),
        radial(angle, y1, r1),
        radial(angle, y1, r0),
        0x687170,
      );
    }
  }
  // The flutes line up with the louvre uprights. Leave a reveal inside
  // the 3.04 m collar and skirt so neither cut end projects through it.
  for (const sign of [-1, 1]) {
    for (let i = 0; i < 14; i++) {
      const angle = (((8 + i) * Math.PI) / 24) * sign;
      const section = (t: number, h: number, r: number) => radial(angle + t, h, r);
      const panel = (a: number, r1: number, b: number, r2: number, col: number) => {
        const toe = (delta: number, r: number) => section(delta, atDeck(angle + delta) + 0.136, r);
        rock.face(toe(a, r1), toe(b, r2), section(b, -1.607, r2), section(a, -1.607, r1), col, 0.59, 1);
      };
      panel(-0.037, 2.925, -0.029, 3.008, 0xb6b8b2);
      panel(-0.029, 3.008, -0.022, 3.025, 0xd3d0c4);
      panel(-0.022, 3.025, 0.022, 3.025, 0xdad6ca);
      panel(0.022, 3.025, 0.029, 3.008, 0xd3d0c4);
      panel(0.029, 3.008, 0.037, 2.925, 0xb6b8b2);
    }
    for (const [j, length] of [2.87, 1.95, 1.26, 2.14, 1.38].entries()) {
      const a = sign * (1.27 + j * 0.084);
      plants.vine(...radial(a, 0.422, 3.045), length, a);
    }
  }
  // Downhill service bay. The sill lands on the concrete reveal just
  // above the sloping skirt. Both door leaves share a recessed vent.
  const back = (x: number, h: number, w: number, t: number, radius: number, z: number, color: number) =>
    trim.box(x, h, -d - radius, w, t, z, color);
  back(0, -2.73, 1.34, 2.4, 2.898, 0.132, iron);
  back(0, -2.65, 1.4, 0.105, 2.924, 0.128, zinc);
  back(0, -2.785, 1.19, 2.3, 2.974, 0.038, 0x18292b);
  for (const side of [-1, 1]) {
    const u = side * 0.29;
    back(u, -2.81, 0.568, 2.22, 2.99, 0.023, 0x485154);
    back(u, -2.997, 0.447, 0.503, 3.002, 0.019, 0x192d30);
    for (let j = 0; j < 8; j++) back(u, -3.012 - j * 0.062, 0.453, 0.032, 3.022, 0.042, slate);
    for (const h of [-3.78, -4.39]) back(side * 0.064, h, 0.035, 0.035, 3.024, 0.064, zinc);
    trim.pipe([side * 0.064, -3.763, -d - 3.047], [side * 0.064, -4.407, -d - 3.047], 0.016, zinc, 20);
    for (const h of [-2.997, -3.978, -4.74]) back(side * 0.585, h, 0.056, 0.157, 2.993, 0.057, zinc);
    back(u, -4.794, 0.532, 0.207, 3.01, 0.018, slate);
  }
  back(0, -2.193, 0.698, 0.135, 2.995, 0.108, iron);
  back(0, -2.215, 0.619, 0.089, 3.055, 0.021, 0xffe3bc);

  for (let i = 0; i < 7; i++) ring(-0.27 - i * 0.16, 0.047, 2.89, steel);
  ring(-0.075, 0.085, 3.02, iron);
  ring(0.05, 0.125, r, orange);
  ring(0.42, 0.37, 3.03, pale, rock);
  ring(0.46, 0.04, 2.86, 0x534c38);
  for (let j = -2; j <= 2; j++) {
    const w = 2 * Math.sqrt(2.75 ** 2 - (Math.abs(j) + 0.5) ** 2);
    plants.meadow(0, 0.46, -d - j, w, 1, 0.95);
  }
  for (let j = 0; j < 7; j++) {
    const a = (j - 3) * 0.42;
    plants.shrub(...radial(a, 0.45, 2.08), 0.56 + 0.15 * Math.sin(j * 2));
    if (j !== 3) plants.vine(...radial(a, 0.43, 3.04), 0.62 + (j % 3) * 0.47, a);
  }
  plants.pine(-0.55, 0.46, -d - 0.38, 5.1);
  solids.push({ x: -0.48, d: d + 0.2, y: 3.3, width: 0.37, depth: 0.37, height: 2.92 });
  for (let i = -36; i < 36; i++) {
    const off = (r * i) / 36;
    solids.push({
      x: 0,
      d: d + off,
      y: 0.46,
      width: 2 * Math.sqrt(r * r - (off + r / 72) ** 2),
      depth: r / 36,
      height: 7.2,
    });
  }
}

// Open-sided mechanical floors. Each roof grows out of a deeper occupied
// volume. The shadow joint beneath the edge wraps around the returns.
export function terraces(forms: Forms, plants: Plants, solids: Solid[]) {
  const glazing = fenestration(forms);
  if (hasIntake) chamber(forms, plants, solids);
  for (const t of neighbourhood()) build(t);
  function build(t: Terrace) {
    const { x, y, d, depth, width, dx, dy, side, use, jump } = t;
    const { rock, trim, markings } = forms.at(d);
    const half = width / 2;
    const pt = (u: number, v: number, f: number): Point => [x + dx * f + u, y + dy * f + v, -d - f];
    function piece(
      u: number,
      v: number,
      f: number,
      w: number,
      h: number,
      n: number,
      c: number,
      material = rock,
      contact = true,
      slope = dy,
    ) {
      const [px, py, z] = pt(u, v, f);
      material.box(px, py, z - n * 0.5, w, h, n, c, n * dx, n * slope, h > 8 ? 0.24 : 0.68);
      if (contact) solids.push({ x: px, y: py, d: -z, width: w, height: h, depth: n, dx, dy: slope });
    }
    const trimline = (u: number, w: number, f: number, n: number, col: number) => {
      markings.face(
        pt(u - w / 2, 0.004, f),
        pt(u + w / 2, 0.004, f),
        pt(u + w / 2, 0.004, f + n),
        pt(u - w / 2, 0.004, f + n),
        col,
      );
    };
    const height = y + 145;
    if (use !== 'steps') {
      const { grate, cover } = deck(forms, { ...t, start: d, end: d + depth, step: false });
      const u = -side * (half - 0.92);
      if (depth > 6.2 && use !== 'loggia') grate(u, d + depth - 2.82, 1.75, 0.29);
      if (depth > 8 && use === 'court') cover(-side * 0.35 * width, d + 2.05);
      if (depth > 8 && use === 'garden') grate(side * (half - 2.73), d + 0.75, 2.16, 0.31);
    }
    piece(0, -0.79, 0.24, width - 0.54, height, depth - 0.48, pale);
    if (depth > 6 && use !== 'steps')
      glazing(
        x + dx * 0.24,
        y + dy * (depth - 0.24) - 1.6,
        d + 0.24,
        width - 0.54,
        depth - 0.48,
        t.quay || t.transfer ? 6 : 2,
        dx,
        true,
      );
    piece(0, -0.53, 0.13, width - 0.32, 0.26, depth - 0.26, iron, trim);
    if (use === 'steps') {
      const n = Math.ceil(Math.abs(dy * depth) / 0.194),
        len = depth / n;
      for (let i = 0; i < n; i++) {
        piece(0, 0, i * len, width, 0.53 - dy * len, len, pale, rock, true, 0);
        // Separate metal nosing and two bands of slip-resistant insert.
        const [ax, ay, az] = pt(0, 0.002, (i + 1) * len);
        trim.box(ax, ay - dy * len, az, width - 0.17, 0.037, 0.03, slate);
        if (i < 2) {
          const u = ax - side * (half - 2.23);
          trim.box(u - dx * 0.126, ay - dy * len + 0.003, az + 0.132, 3.1, 0.014, 0.092, orange, dx * 0.092);
        }
        for (const q of [0.061, 0.109])
          trim.box(ax - dx * q, ay - dy * len, az + q, width - 0.19, 0.004, 0.018, iron);
      }
    } else {
      piece(0, 0, 0, width, 0.53, depth, pale);
      for (let j = 3.4; j < depth - 0.4; j += 3.4) trimline(0, width - 0.65, j, 0.027, 0x7a8281);
      if ((hasIntake && d === 12 && side < 0) || (use === 'court' && depth > 14)) {
        for (const f of [0.18, 0.46]) trimline(-side * (half - 2.33), 3.3, f, 0.145, orange);
      }
      // Open the edges toward the adjoining roofs. Only actual jumps get
      // paint, so it is possible to read the crossing from the far side.
      if (t.transfer) {
        // Twin take-off marks frame the long line. The conventional crossing
        // remains next to it at the inside edge of the roof.
        const u = side * (half - 3.36);
        for (const from of [depth - 5.1, depth - 3.94, depth - 2.78]) {
          for (const dir of [-1, 1]) {
            markings.face(
              pt(u + dir * 1.19, 0.007, from),
              pt(u + dir * 1.19, 0.007, from + 0.23),
              pt(u, 0.007, from + 0.87),
              pt(u, 0.007, from + 0.64),
              orange,
            );
          }
        }
      }
      if (t.quay) {
        for (const sign of [-1, 1]) trimline(sign * (half - 1.28), 1.72, 0.055, 0.15, orange);
      }
      if (jump) {
        trimline(0, width - 0.18, depth - 0.32, 0.29, orange);
        for (let u = -half + 0.35; u < half - 0.23; u += 0.76) trimline(u, 0.2, depth - 0.49, 0.125, pale);
      }
      for (const edge of [-1, 1]) {
        const s = edge * (half - 0.24);
        for (const sign of [-1, 1]) trimline(s + sign * 0.04, 0.031, 0.09, depth - (jump ? 0.69 : 0.18), slate);
        trimline(s, 0.049, 0.09, depth - (jump ? 0.69 : 0.18), iron);
      }
    }
    // Narrow formwork ribs continue down to the reservoir, set behind the
    // top lip so that a hand caught on it always lands on the real floor.
    for (const edge of [-1, 1]) {
      const u = edge * (half - 0.64);
      piece(u, -0.79, 0.146, 0.43, height - 0.02, 0.314, pale);
      piece(u, -0.79, depth - 0.46, 0.43, height - 0.02, 0.314, pale);
    }
    if (use === 'loggia') gallery(t, forms, plants, solids);
    if (use === 'garden' || use === 'court' || use === 'roof') {
      const outside = side * (half - 1.19);
      const n = Math.floor((depth - 1) / 3.2);
      if (use === 'garden' || (hasIntake && use === 'court' && d < 13)) {
        // Planted boxes stop well short of the corners and always leave
        // the landing open. Anchor foliage in world space on diagonal roofs.
        const len = Math.min(2.75, 1.25 / Math.max(0.12, Math.abs(dx)));
        for (let j = 0; j < n; j++) {
          const f = (depth - len) * 0.5 + (j - (n - 1) * 0.5) * 3.09;
          piece(outside, 0.49, f, 2.08, 0.51, len, pale);
          const [cx, cy, cz] = pt(outside, 0.49, f + len / 2);
          const w = 1.87 - len * Math.abs(dx);
          plants.meadow(cx, cy, cz, w, len - 0.18, 0.7, dy);
          if (j === 0 && d > 6 && w > 1.4) {
            plants.pine(cx, cy, cz, 4.9);
            solids.push({ x: cx + 0.08, y: cy + 2.93, d: -cz - 0.16, width: 0.34, height: 3, depth: 0.32 });
          } else plants.shrub(cx, cy, cz, 0.51);
        }
      } else if (!t.quay) {
        // Scuppers sit in a low outboard kerb. Leave both ends open so a
        // runner landing near a corner is never fenced onto a single line.
        piece(side * (half - 0.12), 0.21, 0.54, 0.24, 0.24, depth - 1.08, pale);
        piece(side * (half - 0.12), 0.24, 0.54, 0.25, 0.03, depth - 1.08, steel, trim, false);
      }
    }
  }
}
