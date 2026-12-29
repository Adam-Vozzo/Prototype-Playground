import { type casting, pale, steel } from './casting';
import type { createFlora } from './flora';

type Block = (
  x: number,
  y: number,
  d: number,
  width: number,
  h: number,
  depth: number,
  color?: number,
  dx?: number,
  dy?: number,
) => void;
type Solid = (
  x: number,
  y: number,
  d: number,
  width: number,
  h: number,
  depth: number,
  dx?: number,
  dy?: number,
) => void;
type Point = [number, number, number];
type Forms = ReturnType<typeof casting>;
const tau = Math.PI * 2,
  course = 3.15;
const graphite = 0x273638,
  zinc = 0x8e9e9b,
  brass = 0xb47b48;

// Pressed shades hang from the service bridge. Both light centres are inside
// the opal lenses, clear of the soffit and the transverse concrete ribs.
function pendant(trim: ReturnType<Forms['at']>['trim'], x: number, y: number, z: number) {
  const at = (h: number, s = 0): Point => [x, y - h, z + s];
  for (const side of [-1, 1]) {
    const u = side * 0.21;
    trim.pipe(at(0.13, u), at(1.78, u), 0.023, steel, 12);
    trim.pipe(at(0.16, u), at(0.32, u), 0.046, brass, 16);
    trim.pipe(at(1.63, u), at(1.8, u), 0.038, zinc, 16);
  }
  trim.box(x, y - 1.71, z, 0.17, 0.11, 0.57, steel);
  trim.pipe(at(1.78), at(2.08), 0.116, graphite);
  trim.pipe(at(1.89), at(1.97), 0.14, brass);
  const profile = [
    [0.11, 2, steel],
    [0.176, 2.032, steel],
    [0.184, 2.11, steel],
    [0.332, 2.26, steel],
    [0.368, 2.29, brass],
    [0.368, 2.357, brass],
    [0.31, 2.357, graphite],
    [0.29, 2.451, 0xffe5b8],
    [0, 2.477, 0xffe5b8],
  ];
  for (let j = 1; j < profile.length; j++) {
    const [r0, h0] = profile[j - 1],
      [r1, h1, color] = profile[j];
    const w = Math.hypot(r1 - r0, h1 - h0);
    const ring = (angle: number) => {
      const u = Math.cos(angle),
        v = Math.sin(angle);
      const p: Point = [x + r0 * u, y - h0, z + r0 * v];
      const q: Point = [x + r1 * u, y - h1, z + r1 * v];
      const n: Point = [((h1 - h0) * u) / w, (r1 - r0) / w, ((h1 - h0) * v) / w];
      return { p, q, n };
    };
    const light = j >= 7 ? 4.9 : 1;
    let a = ring(0);
    for (let i = 1; i <= 48; i++) {
      const b = ring((i * tau) / 48);
      trim.face(a.p, b.p, b.q, a.q, color, light, light, [a.n, b.n, b.n, a.n]);
      a = b;
    }
  }
}

// A single cast opening through the whole roof. The corners of the outer
// rectangle line up with the four supporting arches. The inside edge has a
// draining bevel above and a flared lower lip to catch the afternoon sun.
function lantern(forms: Forms, solid: Solid, x: number, y: number, d: number, width: number, length: number) {
  const { rock, trim } = forms.at(d);
  const z = -d - length / 2,
    radius = 3.22,
    steps = 128;
  const skin = [
    [radius + 0.14, 0.18],
    [radius, 0.32],
    [radius, 0.48],
    [radius + 0.043, 0.53],
    [radius + 0.043, 0.87],
    [radius + 0.32, 1.115],
  ];
  const radial = (i: number) => {
    const u = Math.cos((i * tau) / steps),
      v = Math.sin((i * tau) / steps);
    const h = Math.max(Math.abs(u), Math.abs(v));
    const outside = (drop: number): Point => [x + (width * u) / (2 * h), y - drop, z + (length * v) / (2 * h)];
    const edge = skin.map(([r, drop]): Point => [x + r * u, y - drop, z + r * v]);
    const collar = (r: number, rise = 0): Point => [x + r * u, y - 0.18 + rise, z + r * v];
    return { outside, edge, u, v, collar };
  };
  let a = radial(0);
  for (let i = 1; i <= steps; i++) {
    const b = radial(i),
      n = skin.length - 1;
    rock.face(a.edge[0], b.edge[0], b.outside(0.18), a.outside(0.18), pale);
    rock.face(a.outside(1.115), b.outside(1.115), b.edge[n], a.edge[n], pale, 0.57, 0.92);
    // Slotted drainage outside the curved lip. The two blank sectors
    // leave a flat seat for the bearing plates of the service bridge.
    const sector = (i - 1) % (steps / 2);
    if (sector >= 4 && sector < steps / 2 - 4) {
      trim.face(a.collar(3.44), b.collar(3.44), b.collar(3.464, 0.022), a.collar(3.464, 0.022), zinc);
      trim.face(a.collar(3.576, 0.022), b.collar(3.576, 0.022), b.collar(3.6), a.collar(3.6), zinc);
      if (sector === 4)
        trim.face(a.collar(3.44), a.collar(3.464, 0.022), a.collar(3.576, 0.022), a.collar(3.6), steel);
      if (sector === steps / 2 - 5)
        trim.face(b.collar(3.6), b.collar(3.576, 0.022), b.collar(3.464, 0.022), b.collar(3.44), steel);
      for (let j = 0; j < 3; j++) {
        const bar = (r: number, s: number): Point => {
          const t = (j + s) / 3;
          return [x + r * (a.u + (b.u - a.u) * t), y - 0.158, z + r * (a.v + (b.v - a.v) * t)];
        };
        trim.face(bar(3.464, 0), bar(3.464, 0.35), bar(3.576, 0.35), bar(3.576, 0), steel);
        trim.face(bar(3.464, 0.35), bar(3.464, 1), bar(3.576, 1), bar(3.576, 0.35), graphite);
      }
    }
    for (let j = 1; j <= n; j++) {
      const dh = skin[j][1] - skin[j - 1][1],
        dr = skin[j - 1][0] - skin[j][0];
      const w = Math.hypot(dh, dr);
      const norm = (p: typeof a): Point => [(-dh * p.u) / w, dr / w, (-dh * p.v) / w];
      const u = (tau * radius) / steps / course,
        v = w / course;
      (j === 3 ? trim : rock).face(
        a.edge[j],
        b.edge[j],
        b.edge[j - 1],
        a.edge[j - 1],
        j === 3 ? brass : pale,
        0.78,
        1,
        [norm(a), norm(b), norm(b), norm(a)],
        [(i - 1) * u, 0, i * u, 0, i * u, v, (i - 1) * u, v],
      );
    }
    a = b;
  }

  // Equal-angle strips keep the radial contact error below 6 cm, even at
  // the ends of the circle. The grating is a separate walkable surface.
  const head = y - 0.18,
    depth = 1.115 - 0.18;
  for (const side of [-1, 1]) {
    solid(x, head, -z + (side < 0 ? -length / 2 : radius), width, depth, length / 2 - radius);
    for (let j = 0; j < 48; j++) {
      const t = (j * Math.PI) / 48,
        next = ((j + 1) * Math.PI) / 48;
      const a = -radius * Math.cos(t),
        b = -radius * Math.cos(next);
      const limit = radius * Math.sin((next + t) / 2);
      const w = width / 2 - limit;
      solid(x + side * (limit + w / 2), head, -z + a, w, depth, b - a);
    }
  }

  // The grating bears on pads each side of the opening. Its top sits one
  // small step above the roof. Through the slots the sky remains visible.
  const breadth = 7.44;
  for (const side of [-1, 1]) {
    const bearing = x + side * 3.61;
    trim.box(bearing, y - 0.146, z, 0.46, 0.04, 1.34, steel);
    trim.box(x + side * 3.75, y - 0.062, z, 0.066, 0.084, 1.02, zinc);
    for (const dir of [-1, 1]) {
      const edge = z + dir * 0.58;
      for (const offset of [-0.125, 0.125]) {
        const bolt = (h: number): Point => [bearing + offset, y - h, edge];
        trim.pipe(bolt(0.147), bolt(0.133), 0.055, graphite, 20);
        trim.pipe(bolt(0.133), bolt(0.102), 0.034, zinc, 6);
      }
    }
    trim.box(x, y - 0.048, z + 0.46 * side, breadth, 0.098, 0.085, steel);
    trim.box(x, y - 0.073, z + 0.21 * side, breadth, 0.073, 0.071, graphite);
    const axis = x + 1.44 * side;
    trim.box(axis, y - 0.145, z, 0.18, 0.077, 0.6, zinc);
    pendant(trim, axis, y, z);
    solid(axis, y - 0.14, -z - 0.245, 0.1, 1.84, 0.49);
    solid(axis, y - 1.98, -z - 0.35, 0.7, 0.5, 0.7);
  }
  for (let i = -33; i <= 33; i++) trim.box(x + i * 0.11, y - 0.026, z, 0.046, 0.026, 0.835, zinc);
  for (let i = -3; i <= 3; i++)
    trim.box(x, y - 0.052, z + i * 0.105, breadth - 0.034, 0.021, Math.abs(i) === 2 ? 0.071 : 0.024, steel);
  solid(x, y - 0.026, -z - 0.5, breadth, 0.12, 1);
}

// Cast a vault in either direction. The face stays planar throughout, with
// two round-ended ribs carried continuously down the inside of each pier.
export function vault(
  forms: Forms,
  solid: Solid,
  x: number,
  d: number,
  cap: number,
  span: number,
  depth: number,
  spring: number,
  flat = 0,
  side = false,
  throughPier = false,
) {
  const { rock } = forms.at(d);
  const radius = span / 2 - flat,
    crown = cap - (side ? 0.21 : 0.36);
  const count = side ? (throughPier ? 32 : 16) : 44;
  const steps = count * 2 + (flat ? 1 : 0);
  const reveal = side ? 0.057 : 0.096;
  const web = 0.022;
  const profile = [
    [0, 0],
    [reveal, reveal],
    [0.256, reveal],
    [0.256 + reveal, web],
    [depth - 0.256 - reveal, web],
    [depth - 0.256, reveal],
    [depth - reveal, reveal],
    [depth, 0],
  ];
  const point = (u: number, v: number, z: number): Point =>
    side ? [x + depth / 2 - z, v, -d - u] : [x + u, v, -d - z];
  const uv = ([x, y, z]: Point) => [(side ? -z : x) / course, y / course];
  const section = (i: number) => {
    const at = Math.max(0, Math.min(steps, i));
    const right = at > count;
    const angle = ((right ? at + count - steps : at - count) * Math.PI) / (2 * count);
    const u = (right ? flat : -flat) + radius * Math.sin(angle);
    const v = i === at ? crown - spring * (1 - Math.cos(angle)) : -137;
    const nx = -Math.sin(angle) / radius,
      ny = -Math.cos(angle) / spring,
      r = Math.hypot(nx, ny);
    const edge = (z: number) => point(u, cap, z);
    const taper = side && !throughPier ? Math.min(1, 3 * Math.cos(angle)) ** 2 : 1;
    const rim = profile.map(([z, h]) => point(u + ((h * nx) / r) * taper, v + ((h * ny) / r) * taper, z));
    const normal = (a: number, b: number): Point =>
      side ? [b, (a * ny) / r, (-a * nx) / r] : [(a * nx) / r, (a * ny) / r, b];
    return { u, v, edge, rim, normal };
  };
  const jambs = !side || throughPier;
  let a = section(jambs ? -1 : 0),
    length = 0;
  const last = profile.length - 1;
  for (let i = jambs ? 0 : 1; i <= (jambs ? steps + 1 : steps); i++) {
    const b = section(i);
    const pier = !i || i > steps;
    if (!pier) {
      const front = [a.rim[0], b.rim[0], b.edge(0), a.edge(0)] as const;
      const back = [b.rim[last], a.rim[last], a.edge(depth), b.edge(depth)] as const;
      rock.face(...front, pale, 0.9, 1, undefined, front.flatMap(uv));
      rock.face(...back, pale, 0.88, 1, undefined, back.flatMap(uv));
    }
    const next = length + Math.hypot(a.u - b.u, a.v - b.v) / course;
    for (let j = 1; j <= last; j++) {
      const [z0, h0] = profile[j - 1],
        [z1, h1] = profile[j];
      const w = Math.hypot(z1 - z0, h1 - h0);
      const n = a.normal((z1 - z0) / w, (h1 - h0) / w),
        m = b.normal((z1 - z0) / w, (h1 - h0) / w);
      rock.face(
        a.rim[j],
        b.rim[j],
        b.rim[j - 1],
        a.rim[j - 1],
        pale,
        0.94,
        0.94,
        [n, m, m, n],
        [length, z1 / course, next, z1 / course, next, z0 / course, length, z0 / course],
      );
    }
    length = next;
    a = b;
  }

  if (throughPier) {
    // Stand the reveals on the two jambs. At the spring line both the
    // position and the tangent are identical to those of the curved rib.
    for (const sign of [-1, 1])
      solid(x, cap, d + (sign * (span - reveal)) / 2 - reveal / 2, depth, cap + 137, reveal);
  }

  // Conservative subdivisions across the elliptical haunches keep the
  // camera out of the soffits when approaching sideways from another roof.
  for (let i = 0; i < steps;) {
    let j = i + 4;
    if (i < count) j = Math.min(j, count);
    else if (i === count && flat) j = i + 1;
    const a = section(i),
      b = section(j);
    const h = cap - Math.min(a.v, b.v) + reveal;
    if (side) solid(x, cap, d + a.u, depth, h, b.u - a.u);
    else solid(x + (a.u + b.u) / 2, cap, d, b.u - a.u, h, depth);
    i = j;
  }
}

export function halls(forms: Forms, block: Block, plants: ReturnType<typeof createFlora>, solid: Solid) {
  return function hall(x: number, y: number, d: number, span: number, depth: number, open: boolean) {
    const { rock, trim } = forms.at(d);
    const half = span / 2,
      rib = 1.36,
      pierWidth = 2.9;
    const stations = open
      ? depth > 13
        ? [0, 6.25, 10.45, depth - rib]
        : [0, (depth - rib) / 2, depth - rib]
      : [0, depth - rib];

    // The cap beam cantilevers 300 mm past the edge of each pier. Draw
    // the outside face of its haunch along a circular tangent. Keep all
    // three sides within the pier's interval so they never clip the arch.
    function corbel(side: number, top: number, start: number) {
      const reach = 0.3;
      const outer = x + side * (half + pierWidth);
      const z = -start;
      const a = side > 0 ? 0 : rib,
        b = rib - a;
      const point = (e: number, r: number, f: number): Point => [outer + side * r, top - e, z - f];
      const profile = (i: number) => {
        const theta = (i * Math.PI) / 48;
        const r = reach * (1 - Math.cos(theta)),
          e = 0.94 * (1 - Math.sin(theta));
        const nx = 0.94 * Math.cos(theta),
          ny = -reach * Math.sin(theta),
          w = Math.hypot(nx, ny);
        return { r, e, n: [(side * nx) / w, ny / w, 0] as Point };
      };
      for (let i = 0; i < 24; i++) {
        const p = profile(i),
          q = profile(i + 1);
        const A = point(p.e, p.r, a),
          B = point(p.e, p.r, b),
          C = point(q.e, q.r, b),
          D = point(q.e, q.r, a);
        rock.face(
          A,
          B,
          C,
          D,
          pale,
          0.91,
          0.91,
          [p.n, p.n, q.n, q.n],
          [0, i / 24, rib, i / 24, rib, (i + 1) / 24, 0, (i + 1) / 24].map((u) => u / course),
        );
        rock.face(point(p.e, 0, a), A, D, point(q.e, 0, a), pale);
        rock.face(B, point(p.e, 0, b), point(q.e, 0, b), C, pale);
        if (i % 6 === 5) {
          const w = profile(i - 2).r;
          solid(outer + (side * w) / 2, top - q.e, start, w, profile(i - 5).e - q.e, rib);
        }
      }
    }

    // A return elbow seats in the scupper collar. Cast cheeks take the
    // impact of a sideways jump before it reaches the pipe or its clamps.
    function scupper(axis: number) {
      // Splay both ends of each protective cheek back to the cast face.
      // The downpipe stays in its channel all the way into the collars.
      for (const edge of [-1, 1]) {
        const u = axis + edge * 0.302;
        const shape = (f: number, r: number, s: number): Point => [u + s, y - f, -d + r];
        const stations = [
          [1.08, 0],
          [1.16, 0.205],
          [1.28, 0.342],
          [1.403, 0.4],
          [17.547, 0.4],
          [17.68, 0.342],
          [17.82, 0.205],
          [17.92, 0],
        ];
        for (let i = 1; i < stations.length; i++) {
          const [h0, r0] = stations[i - 1],
            [h1, r1] = stations[i];
          const l = -0.058,
            r = 0.058;
          rock.face(shape(h1, r1, l), shape(h1, r1, r), shape(h0, r0, r), shape(h0, r0, l), pale);
          rock.face(shape(h1, 0, l), shape(h1, r1, l), shape(h0, r0, l), shape(h0, 0, l), pale);
          rock.face(shape(h1, r1, r), shape(h1, 0, r), shape(h0, 0, r), shape(h0, r0, r), pale);
          solid(u, y - h0, d - (r0 + r1) / 2, 0.116, h1 - h0, (r0 + r1) / 2);
        }
      }
      const at = (h: number, z = 0.24): Point => [axis, y - h, -d + z];
      const enamel = open ? 0x567475 : 0xb2673d;
      for (const h of [1.05, 17.9]) {
        trim.pipe(at(h, -0.01), at(h, 0.056), 0.24, steel);
        trim.pipe(at(h, 0.054), at(h, 0.081), 0.2, zinc);
      }
      trim.pipe(at(17.5), at(1.45), 0.126, enamel);
      trim.bend(at(1.45), at(1.05), at(1.05, 0.026), 0.126, enamel);
      trim.bend(at(17.5), at(17.9), at(17.9, 0.026), 0.126, enamel);
      for (let j = 0; j < 6; j++) {
        const t = 1.45 + j * 3.18;
        trim.pipe(at(t + 0.062), at(t - 0.062), 0.154, steel);
        trim.box(axis, y - t + 0.052, -d + 0.08, 0.17, 0.104, 0.16, steel);
      }
    }

    for (let i = 0; i < stations.length; i++) {
      const start = d + stations[i],
        z = -start - rib / 2;
      const top = y - (open ? i * 0.44 : 0),
        cap = top - 0.8;
      block(x, top, start, span + 6.4, 0.8, rib, pale);
      vault(forms, solid, x, start, cap, span, rib, open ? 3.34 : 2.96, open ? 0 : half * 0.57);
      for (const side of [-1, 1]) {
        const axis = x + side * (half + pierWidth / 2);
        block(axis, cap, start, pierWidth, cap + 142, rib, pale);
        solid(x + side * (half - 0.048), cap, start, 0.096, cap + 137, rib);
        corbel(side, cap, start);
        if (i === 0) scupper(axis - side * 0.92);
        if (i) {
          // Cross vaults support a continuous walkable gallery. Both
          // flanks stay open below, even at the narrowest support bay.
          const near = d + stations[i - 1] + rib,
            gap = start - near;
          const base = top - 0.18;
          const gallery = 2.9;
          block(axis, base, near, gallery, 0.935, gap, pale);
          vault(
            forms,
            solid,
            axis,
            near + gap / 2,
            base - 0.935,
            gap,
            gallery,
            Math.min(1.45, gap * 0.36),
            0,
            true,
            true,
          );
          trim.box(axis + side * 1.454, base - 0.124, -near - gap / 2, 0.062, 0.16, gap, steel);
        }
      }

      // Soil sits behind a small cast lip. Keep trailing ivy on the
      // outside face so none of its leaves emerge through the soffit.
      if (i === 0 || i === stations.length - 1) {
        const phase = start * 0.17;
        const ax = x + (i ? 1 : -1) * half * (0.54 + 0.085 * Math.cos(phase));
        block(ax, top + 0.115, start + 0.036, 4.3, 0.115, rib - 0.072, pale);
        plants.meadow(ax, top + 0.115, z, 4.1, rib - 0.21, 0.54);
        if (!i || open)
          for (let j = 0; j < 6; j++) {
            plants.vine(
              ax + Math.sin(j * 5.49 + phase) * 1.26,
              top + 0.115,
              -start,
              0.54 + Math.sin(j * 0.69 + phase) ** 2 * 1.97,
            );
          }
      }
    }
    if (!open) lantern(forms, solid, x, y, d + rib, span, depth - 2 * rib);
  };
}
