import { type casting, pale, randomSource, steel } from './casting';
import type { Solid } from './collision';
import type { createFlora } from './flora';

type Point = [number, number, number];
const { sin, cos, PI } = Math;
const tau = PI * 2,
  ash = 0xd5d3c6,
  bronze = 0xb6814c,
  zinc = 0x97aaa4,
  iron = 0x243739,
  loam = 0x494d32;

// The old filter drum carries three winter gardens. The galleries step
// back around a common axis, but the cantilevers alternate across it.
export function conservatory(
  forms: ReturnType<typeof casting>,
  plants: ReturnType<typeof createFlora>,
  solids: Solid[],
  x: number,
  y: number,
  d: number,
  r: number,
  obstruction?: (x: number, z: number, w: number, depth: number, top: number) => void,
) {
  const { rock, trim, windows, panes } = forms.at(d);
  const rnd = randomSource(Math.round(2137 * d));
  const phase = (x < 0 ? 1 : -1) * (d < 60 ? 0.16 : 0.29 + 0.39 * rnd());
  const floor = [-13.12, -8.31, -3.78, 0];
  const foot = -144 - y,
    shell = r - 1.63;
  const polar =
    (cx = x, cz = -d) =>
    (a: number, h: number, radius: number): Point => [cx + sin(a) * radius, y + h, cz + cos(a) * radius];
  const point = polar();

  // Nested chords cover the disc without a seam at the axis. The broad,
  // overlapping centres leave room for the runner's whole foot on landing.
  function disc(radius: number, bottom: number, top: number, cx = x, cz = -d) {
    const n = Math.ceil(3.4 * radius);
    // Floor queries keep the first contact at equal heights. Offer broad
    // supports before the intervening slivers used to round the perimeter.
    const chords = Array.from({ length: n }, (_, i) => i);
    chords.sort((a, b) => (a % 4) - (b % 4));
    for (const i of chords) {
      const a = ((i + 0.5) * PI) / (2 * n);
      const width = 2 * radius * cos(a),
        depth = 2 * radius * sin(a);
      solids.push({ x: cx, d: -cz - depth / 2, y: y + top, width, depth, height: top - bottom });
      if (bottom === foot) obstruction?.(cx, cz, width, depth, y);
    }
  }

  // Revolve an elevation from the soffit outwards, up the face and back
  // to the core. Keep the grain vertical and continuous round the seam.
  function sweep(
    p: typeof point,
    batch: typeof rock,
    radius: number,
    bottom: number,
    end: number,
    top: number,
    colour: number,
    low = 1,
    high = 1,
    count = 48,
    start = 0,
  ) {
    const dy = top - bottom,
      dr = radius - end;
    const len = Math.hypot(dy, dr);
    const normal = (a: number): Point => [(sin(a) * dy) / len, dr / len, (cos(a) * dy) / len];
    const repeats = Math.round((tau * radius) / 3.15);
    for (let i = 0; i < count; i++) {
      const a = start + (i * tau) / count,
        b = start + ((i + 1) * tau) / count;
      const u = (i * repeats) / count,
        v = ((i + 1) * repeats) / count;
      batch.face(
        p(a, bottom, radius),
        p(b, bottom, radius),
        p(b, top, end),
        p(a, top, end),
        colour,
        low,
        high,
        dy ? [normal(a), normal(b), normal(b), normal(a)] : undefined,
        dy ? [u, -len / 3.15, v, -len / 3.15, v, 0, u, 0] : undefined,
      );
    }
  }

  // A radial wall between two bearings. The outside follows the taper
  // of the buttress. The return faces run back into the supporting drum.
  function rib(
    a: number,
    half: number,
    bottom: number,
    top: number,
    back: number,
    front: number,
    tip: number,
    colour: number,
    batch = rock,
    shade = 0.6,
    embedded = false,
  ) {
    const l = a - half,
      u = a + half;
    const A = point(l, bottom, back),
      B = point(l, bottom, front),
      C = point(u, bottom, front),
      D = point(u, bottom, back);
    const E = point(l, top, back),
      F = point(l, top, tip),
      G = point(u, top, tip),
      H = point(u, top, back);
    batch.face(A, B, F, E, colour, shade, 0.83);
    batch.face(B, C, G, F, colour, shade, 1);
    batch.face(C, D, H, G, colour, shade, 0.83);
    if (embedded) return;
    batch.face(D, A, E, H, colour, shade, 0.72);
    batch.face(E, F, G, H, colour);
    batch.face(D, C, B, A, colour, 0.38, 0.38);
  }

  // Each bay has one continuous room behind three curved lights. The
  // fanlight rail and the bronze strip beneath the overhang sit outside
  // the glass, so the perspective of the room moves behind the frame.
  function gallery(level: number, radius: number, top: number) {
    const bottom = floor[level];
    disc(radius, bottom, top);
    const lights = 36;
    sweep(point, rock, radius, bottom, radius, bottom + 0.32, ash, 0.52, 1, lights, phase);
    sweep(point, trim, radius, top - 0.2, radius, top, iron, 0.7, 0.32, lights, phase);
    for (let i = 0; i < lights; i++) {
      const a = phase + (tau * i) / lights,
        b = a + tau / lights;
      const u = (i % 3) / 3,
        v = u + 1 / 3;
      const lit = (Math.floor(i / 3) + level) % 3 !== 1;
      panes.face(
        point(a, bottom + 0.32, radius),
        point(b, bottom + 0.32, radius),
        point(b, top - 0.2, radius),
        point(a, top - 0.2, radius),
        lit ? 0xbd986f : 0x517884,
        0.86,
        0.99,
        undefined,
        [u, 0, v, 0, v, 1, u, 1],
      );
      const major = i % 3 === 0;
      const edge = radius + (major ? 0.34 : 0.086);
      rib(
        a,
        (major ? 0.115 : 0.032) / radius,
        bottom,
        top,
        radius - 0.07,
        edge,
        edge,
        major ? ash : steel,
        major ? rock : trim,
        0.65,
        true,
      );
      function strip(h: number, height: number, colour: number, light: number) {
        const f = radius + 0.049;
        trim.face(
          point(a, h, f),
          point(b, h, f),
          point(b, h + height, f),
          point(a, h + height, f),
          colour,
          light,
          light,
        );
      }
      strip(top - 0.85, 0.07, zinc, 0.89);
      strip(bottom + 0.305, 0.085, steel, 0.83);
      strip(top - 0.25, 0.067, lit ? 0xffc98a : bronze, lit ? 3.7 : 1);
    }
  }

  // Folded metal guard on the three occupied balconies. The two rails
  // follow the offset of the garden, including on the narrow rear side.
  function guard(p: typeof point, radius: number, h: number) {
    const n = 36,
      inner = radius - 0.081;
    for (const rise of [0.49, 1.02]) {
      const base = h + rise - 0.066;
      sweep(p, trim, radius, base, radius, h + rise, steel, 0.68, 1, n);
      sweep(p, trim, inner, h + rise, inner, base, iron, 1, 0.7, n);
      sweep(p, trim, radius, h + rise, inner, h + rise, zinc, 1, 1, n);
    }
    for (let i = 0; i < n; i++) {
      const a = (tau * i) / n,
        b = (tau * (i + 1)) / n;
      if (!(i % 2)) {
        const l = a - 0.006,
          u = a + 0.006,
          f = radius - 0.012;
        const A = p(l, h, f),
          B = p(u, h, f),
          C = p(u, h + 1, f),
          D = p(l, h + 1, f);
        trim.face(A, B, C, D, steel);
        trim.face(p(l, h, inner), A, D, p(l, h + 1, inner), iron);
        trim.face(B, p(u, h, inner), p(u, h + 1, inner), C, iron);
        trim.face(p(u, h, inner), p(l, h, inner), p(l, h + 1, inner), p(u, h + 1, inner), steel);
      }
      const left = p(a, h, radius - 0.04),
        right = p(b, h, radius - 0.04);
      const [near, far] = left[2] > right[2] ? [left, right] : [right, left];
      const depth = near[2] - far[2];
      // Nearly transverse segments have almost no depth to shear along.
      const flat = depth < 0.4;
      const dx = flat ? 0 : (far[0] - near[0]) / depth;
      solids.push({
        x: flat ? (near[0] + far[0]) / 2 : near[0],
        d: -near[2] - (flat ? 0.04 : 0),
        y: y + h + 1.02,
        height: 1.02,
        depth: depth + (flat ? 0.08 : 0),
        width: flat ? Math.abs(near[0] - far[0]) + 0.08 : 0.08 * Math.hypot(1, dx),
        dx,
      });
    }
  }

  // Every terrace has a cast underside, a drip bevel and a recessed
  // planting bed. The glass drum passes through the inner edge of the slab.
  function terrace(level: number, size: number, shift: number, direction: number, thickness: number) {
    const top = floor[level],
      bottom = top - thickness;
    const [cx, , cz] = point(direction, 0, shift);
    const p = polar(cx, cz);
    const core = r - 4.55;
    disc(size, bottom, top, cx, cz);
    sweep(p, rock, core, bottom, size - 0.35, bottom, ash, 0.32, 0.68);
    sweep(p, rock, size - 0.35, bottom, size, bottom + 0.24, ash, 0.62, 0.87);
    sweep(p, rock, size, bottom + 0.24, size, top - 0.11, pale, 0.79);
    sweep(p, trim, size, top - 0.11, size, top, zinc, 0.51);
    sweep(p, rock, size, top, size - 0.19, top, pale);
    sweep(p, rock, size - 0.19, top, size - 0.87, top, 0x858360);
    sweep(p, rock, size - 0.87, top, core, top, ash, 0.87, 0.53);
    if (level < 3) guard(p, size - 0.054, top);
    const clusters = level === 3 ? 5 : 4;
    for (let j = 0; j < clusters; j++) {
      const a = ((j + 0.1 + ((level * 0.36 + rnd() * 0.42) % 0.8)) * tau) / clusters;
      for (let k = -1; k <= 1; k++) {
        const angle = a + k * 0.155;
        const radius = (k ? 0.69 : 1.03) + rnd() * 0.57;
        const pos = p(angle, top, size - 0.6);
        plants.shrub(...pos, Math.min(radius, (r + 0.31 - Math.hypot(pos[0] - x, pos[2] + d)) * 0.79));
      }
      // The prevailing wind carries the long runners over the upstream lip.
      if (cos(a) < -0.56) continue;
      for (let k = -2; k <= 2; k++) {
        const angle = a + 0.065 * k;
        const pos = p(angle, top, size - 0.05);
        const margin = r - Math.hypot(pos[0] - x, pos[2] + d);
        if (margin > 0.71 || Math.abs(sin(angle)) < 0.26) {
          const length = 0.94 + rnd() * 2.46 + (k === 0 ? 1.19 : 0);
          // Stop above the next projecting slab, or the wide pipe collar
          // below the first garden, so no runners reappear underneath.
          const clear = level ? top - floor[level - 1] : thickness;
          plants.vine(...pos, Math.min(length, clear - 0.25 - Math.abs(k) * 0.14));
        }
      }
    }
    return bottom;
  }

  const base = terrace(0, r - 0.93, 0.52, phase + PI, 1.37);
  const middle = terrace(1, r - 0.82, 0.53, phase + 1.36, 0.96);
  const upper = terrace(2, r - 1.22, 0.57, phase - 0.93, 0.78);
  const roof = terrace(3, r - 1.97, 0.46, phase + 1.27, 0.67);
  gallery(0, r - 2.56, middle);
  gallery(1, r - 2.79, upper);
  gallery(2, r - 3.42, roof);

  // A lantern roof slopes up to the tree well. The ribs span between
  // the eaves and the circular retaining curb, clear of the planting.
  const eave = r - 3.23,
    eye = r - 5.26,
    rise = d < 60 ? 1.76 : 2.33;
  sweep(point, trim, eave, 0, eave, 0.24, steel);
  sweep(point, windows, eave, 0.24, eye, rise, 0x648f96, 0.8);
  sweep(point, rock, eye, rise, eye, rise + 0.41, pale);
  sweep(point, rock, eye, rise + 0.41, eye - 0.21, rise + 0.41, ash);
  rock.pipe(point(0, rise + 0.17, 0), point(0, rise + 0.41, 0), eye - 0.21, loam, 48);
  for (let i = 0; i < 24; i++) {
    const a = (i * tau) / 24;
    trim.pipe(point(a, 0.23, eave), point(a, rise + 0.04, eye), i % 3 ? 0.044 : 0.087, zinc, 6);
  }
  for (let i = 0; i < 7; i++) {
    const a = (i * tau) / 7;
    const radius = eave - ((eave - eye) * i) / 7;
    disc(radius, 0, 0.24 + ((rise - 0.24) * (i + 0.5)) / 7);
    plants.shrub(...point(a, rise + 0.41, eye - 0.77), 0.77 + 0.61 * rnd());
  }
  disc(eye, 0, rise + 0.41);
  const tree = d < 60 ? 10.4 : 9.3 + rnd() * 1.6;
  plants.pine(x - 0.71, y + rise + 0.41, -d, tree);
  solids.push({
    x: x - 0.45,
    d: d - 0.32,
    y: y + rise + 0.41 + tree * 0.54,
    width: 0.7,
    depth: 0.64,
    height: tree * 0.54,
  });

  // Keep the waterline on the original shaft, well inside the projecting
  // galleries. The tall flutes carry the outer edges down into the sea.
  sweep(point, rock, shell, foot, shell, base, 0xb7b9af, 0.24, 0.82);
  disc(shell, foot, base);
  // A belled joint receives the eccentric lowest deck and the ends of
  // the risers, including those on its shortest cantilever.
  const bell = shell + 0.84;
  sweep(point, rock, shell, base - 1.12, bell, base - 0.55, ash, 0.47, 0.74);
  sweep(point, trim, bell, base - 0.55, bell, base, steel, 0.84, 0.52);
  sweep(point, rock, bell, base, shell - 0.53, base, ash);
  disc(bell, base - 0.72, base);
  // Subdivide across the flutes. A single world-aligned box around a
  // diagonal buttress would put its corners outside the edge of the deck.
  function bearing(a: number, half: number, inner: number, outer: number, bottom: number, top: number) {
    const steps = Math.ceil((2 * half * outer) / (bottom === foot ? 0.97 : 0.44));
    const span = 2 * outer * sin(half / steps);
    for (let j = 0; j < steps; j++) {
      const angle = a + half * ((2 * j + 1) / steps - 1);
      const [px, , pz] = point(angle, 0, (inner + outer) / 2);
      const s = Math.abs(sin(angle)),
        c = Math.abs(cos(angle));
      const width = (outer - inner) * s + span * c;
      const depth = (outer - inner) * c + span * s;
      if (bottom === foot) obstruction?.(px, pz, width, depth, y + top);
      solids.push({ x: px, y: y + top, d: -pz - depth / 2, width, depth, height: top - bottom });
    }
  }
  for (let i = 0; i < 12; i++) {
    const a = phase + (i * tau) / 12;
    const end = i % 4 === 0 ? 0.66 : i % 2 ? base : middle;
    const edge = r + 0.13;
    const front = end === base ? r - 1.05 : r - 0.41;
    const half = i % 4 === 0 ? 0.124 : 0.064;
    rib(a, half, foot, base, shell - 0.19, front, front, ash, rock, 0.25);
    bearing(a, half, shell, front, foot, base);
    if (end !== base) {
      rib(a, half, base, end, r - 2.46, front, edge, pale);
      rib(a, 0.037, base + 0.04, end - 0.135, front - 0.1, front + 0.03, edge + 0.03, steel, trim);
      bearing(a, half, r - 2.46, shell + 0.25, base, end);
      bearing(a, half, shell + 0.25, front + 0.14, base, (base + end) / 2);
      bearing(a, half, shell + 0.25, edge - 0.12, (base + end) / 2, end);
    }
  }

  // Paired rising mains branch off the sump and feed the first gallery.
  // Steel straps hold both pipes against the wall between the deep flutes.
  for (let i = 0; i < 3; i++) {
    const a = phase + ((i + 0.37) * tau) / 3;
    for (const side of [-1, 1]) {
      const angle = a + side * 0.055,
        axis = shell + 0.34;
      const p = (h: number) => point(angle, h, axis);
      const radius = side > 0 ? 0.26 : 0.19;
      trim.pipe(p(foot), p(base), radius, side > 0 ? 0x68817d : steel, 12);
      for (const h of [base - 0.8, base - 3.21, -127.4 - y])
        trim.pipe(p(h), p(h + 0.19), radius + 0.053, bronze, 10);
    }
    for (let h = base - 1.94; h > -130 - y; h -= 8.6)
      rib(a, 0.119, h - 0.21, h, shell - 0.12, shell + 0.66, shell + 0.66, steel, trim);
  }
}
