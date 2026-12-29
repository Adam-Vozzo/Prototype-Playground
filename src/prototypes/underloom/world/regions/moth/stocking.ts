/**
 * The Silk Shaft: the inside of a silk stocking that hangs by its top. Down in the foot of it it is night, and with every ladder one gets up it is more
 * day. It has laddered in four places, one above the other, and the light comes in there: where it has, one can climb.
 */
import * as T from 'three';
import type { Room, Shape } from '../../types';
import { blend, drapes, eaten, outside, skin, steps, stitching, WOOL, type Hole } from './coats';
import { CLIMB } from './jumper';
import { awake, cap, deco, fell, k, mix, outdoors, shade, smooth, spline, tau, thread, tube, wings, type Coat, type P } from './wood';

/** How light the silk is, by how high: ink, slate, dove, pearl. */
const silk = (y: number) => (y < 34 ? blend(0x2c3c78, 0x6484c4, smooth(0, 34, y)) : y < 62 ? blend(0x6484c4, 0xb4c8e8, smooth(34, 62, y)) : blend(0xb4c8e8, 0xe6eefa, smooth(62, 84, y))),
  through = (y: number) => 0.12 + 0.74 * smooth(4, 80, y),
  TOPS = [28, 44, 62, 78];

/** A ladder: what is left when one thread of it has gone. Light, and the rungs across it, running out to nothing at both ends. In a frame whose z looks into the room. */
function ladder(m: Parameters<Shape>[0], y0: number, y1: number, wide: number, bright = 1.5, depth = (_x: number) => 0) {
  // A run in the stocking. Two frayed selvedges are pulling away from each other.
  // On the inside of the flue leave the original wall between them for the jumper.
  const n = Math.round((y1 - y0) / 0.74),
    seed = y0 * 0.88 + wide,
    half = (t: number) => wide * (0.46 + 0.054 * Math.cos(15 * t + seed)) * Math.min(1, t * 4.2, (1 - t) * 4.8) ** 0.75,
    edge = (t: number, s: number): P => {
      const x = s * (0.06 + half(t)) + 0.115 * Math.sin(t * 11 + seed);
      return [x, mix(y0, y1, t), depth(x) + 0.052 + 0.022 * Math.sin(t * 17 + s + seed)];
    },
    yarn = (tint: number, glow: number) => deco({ tex: 'silk', uv: 0.8, tint, glow }),
    colour = blend(CLIMB, 0xb8ffda, 0.15 + 0.36 * through(y0));
  for (const s of [-1, 1]) {
    const path = Array.from({ length: n + 1 }, (_, j) => edge(j / n, s));
    tube(m, path, (t) => 0.078 + 0.024 * Math.cos(t * 28 + seed), yarn(colour, bright * 0.65), { n: 5, smooth: true });
    for (let j = 1; j <= n; j++) {
      const [x, y, z] = path[j], [a, b, c] = path[j - 1],
        fold = (p: number, v: number): P => {
          const x = p + s * (0.16 + 0.08 * Math.sin(3 * v));
          return [x, v, depth(x) - 0.008];
        };
      const face: [P, P, P, P] = [[a, b, c], fold(a, b), fold(x, y), [x, y, z]];
      if (s < 0) face.reverse();
      m.quad(...face, yarn(blend(silk(y), CLIMB, 0.44), 0.26));
    }
  }
  // Some of the cross threads have gone. The knots at either end still hold.
  for (let j = 1; j < n; j++) {
    const [x, y, z] = edge(j / n, -1), [u, v, w] = edge((j + 0.3 * Math.sin(j + seed)) / n, 1),
      broken = wide < 2 && j % 7 === 4, sag = 0.05 + 0.07 * (1 + Math.sin(j * 5 + seed)),
      at = (t: number): P => [mix(x, u, t), mix(y, v, t) - sag * Math.sin(t * Math.PI), mix(z - depth(x), w - depth(u), t) + depth(mix(x, u, t)) + 0.018],
      cord = yarn(j % 3 === 0 ? 0x96f5bf : colour, bright * 0.54);
    if (broken) {
      for (const s of [0, 1]) {
        const [a, b, c] = at(s ? 0.68 : 0.26);
        m.bar(at(s), [a, b - 0.17, c], 0.057, cord, 5);
      }
    } else {
      // The old, undyed lacing is wound onto the standing rungs in the flue.
      const mid = at(0.44);
      tube(m, [at(0), mid, at(1)], (t) => 0.046 + 0.036 * Math.abs(2 * t - 1), cord, { n: 5, caps: false });
      if (wide > 2 && (j < 4 || n - j < 4 || j % 5 === 1)) {
        const wrap = (t: number): P => mid.map((v, i) => mix(v, at(1)[i], t)) as P;
        m.bar(wrap(0), wrap(0.42), 0.069, yarn(0xd3b890, 0.39), 6);
      }
    }
  }
}

/** Half of a fold across and half of it deep: not square, so that there is room to go round it. */
const A = 2.75,
  B = 2.2,
  long = 4 * A + 2 * B;
/** What one gets one's breath on: from the top of one fold a wide landing, open to the shaft, and round behind the next to the foot of it. As the first of the four has it. */
function balcony(m: Parameters<Shape>[0], y: number) {
  const inn: [z: number, x: number][] = [[2.9, 4.5], [1.6, 4], [0, 3.9], [-1.6, 4.4], [-2.7, 5.6], [-3.3, 7.3], [-6, 7.3], [-8.95, 7.3], [-8.95, 2.9], [-11.5, 2.9]],
    far = 11.5,
    thick = 0.9,
    top: Coat = { tex: 'herringbone', tint: blend(silk(y), 0xffffff, 0.6), solid: 'cloth', uv: 2.6, cell: 2.4 },
    under: Coat = { tex: WOOL, tint: shade(silk(y), 0.8), solid: 'cloth', uv: 4, cell: 5, glow: 0.4 * through(y) };
  // A lip of it reaches into the mouth of the chimney: whoever comes up lands on that, and nobody steps back into it.
  m.box(10.2, y - thick, 3.6, 2.6, thick, 1.4, under, 'n', top);
  for (let i = 1; i < inn.length; i++) {
    const [[z0, x0], [z1, x1]] = [inn[i - 1], inn[i]];
    if (z0 !== z1) {
      m.quad([x0, y, z0], [far, y, z0], [far, y, z1], [x1, y, z1], top);
      m.quad([x1, y - thick, z1], [far, y - thick, z1], [far, y - thick, z0], [x0, y - thick, z0], under);
    }
    m.quad([x1, y - thick, z1], [x0, y - thick, z0], [x0, y, z0], [x1, y, z1], under);
  }
  // A turned stocking top. The width of the facing changes as the long
  // edge pulls down between the two corners. Leave the flue itself bare.
  const rim = spline([[4.8, y, 2.97], [3.6, y, 2.93], [3.4, y, 3.24], [3.31, y, 5], [3.48, y, 7.08], [3.85, y, 7.38], [6.2, y, 7.42], [8.86, y, 7.28]], 26),
    hem = (i: number, j: number): P => {
      const [x, , z] = rim[i], a = rim[Math.max(0, i - 1)], b = rim[Math.min(rim.length - 1, i + 1)],
        t = Math.atan2(b[2] - a[2], b[0] - a[0]), slack = Math.sin(i * 0.37) ** 2,
        width = [-0.65 - 0.2 * slack, -0.54 - 0.2 * slack, -0.16, 0.08, 0.24, 0.29, 0.1][j],
        drop = [-0.014, -0.025, -0.038, -0.012, 0.13, 0.32 + 0.19 * slack, 0.46 + 0.35 * slack][j];
      return [x - width * Math.sin(t), y - drop, z + width * Math.cos(t)];
    };
  skin(m, hem, rim.map((_, i) => i), [0, 1, 2, 3, 4, 5, 6], deco({ tex: 'heather', double: true }), {
    flip: true, sampled: true, uv: (i, j) => [i / 5, j / 10],
    tint: (_, j) => [0x293455, 0x364b7e, 0x627da4, 0xc2d8f6, 0x89a5ce, 0x526398, 0x30497a][j], glow: () => 0.14,
  });
  for (let i = 0; i + 1 < rim.length; i += 2) m.bar(hem(i, 1), hem(i + 1, 1), 0.035, deco({ tex: 'twist', tint: 0xffe6d7, glow: 0.42 }), 5);
  // Its edge is rolled, as at the top of any stocking.
  tube(m, spline(inn.slice(0, 7).map(([z, x]): P => [x + 0.12, y - 0.42, z]), 14), () => 0.46, deco({ tex: 'silk', tint: blend(silk(y), 0xffffff, 0.35), uv: 1.4, glow: 0.3 * through(y) }), { n: 8 });
}

/** A quarter turn, `n` times. */
const turn = (n: number, x: number, z: number): [number, number] => (n === 0 ? [x, z] : n === 1 ? [z, -x] : n === 2 ? [-x, -z] : [-z, x]);

// A split in the web, tucked under the solid entrance shelf. The lower
// thread faces the wall, so climbing out leaves you looking at the next one.
const split = { x: -1.5, w: 1.25, z: 9.1 };
/**
 * One web across the whole shaft, made fast to its sides and to what stands in it. `round`: half its width; `posts`: x, z and half their width and depth.
 * First an orb, thread by thread out from where its maker sat, and one long spiral. Then whatever that leaves open is crossed as it comes, by many others, since.
 */
function cobweb(round: number, put: (p: P, q: P, thick: number, light: number) => void) {
  const y = 8.6, posts = TOPS.map((_, i): [number, number, number, number] => [...turn(i, 6.2, 5.1), i % 2 ? B : A, i % 2 ? A : B]);
  const cut: [number, number, number, number] = [split.x, split.z + 2, split.w, 2];
  posts.push(cut);
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647), seed / 2147483647),
    hub = [-0.7, -0.5],
    free = (x: number, z: number) => Math.abs(x) < round && Math.abs(z) < round && !posts.some(([px, pz, w, d]) => Math.abs(x - px) < w + 0.12 && Math.abs(z - pz) < d + 0.12),
    /** How far one gets that way. */
    far = (x: number, z: number, a: number) => {
      let l = 0;
      while (l < 30 && free(x + Math.sin(a) * (l + 0.1), z + Math.cos(a) * (l + 0.1))) l += 0.1;
      return l;
    },
    grid = 0.5,
    open = new Map<string, [number, number]>(),
    key = (x: number, z: number) => `${Math.round(x / grid)},${Math.round(z / grid)}`;
  for (let x = -round; x < round; x += grid) for (let z = -round; z < round; z += grid) if (free(x, z)) open.set(key(x, z), [x, z]);
  const strand = (p: P, q: P, thick: number, light: number) => {
    put(p, q, thick, light);
    const n = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[2] - p[2]) / 0.25));
    for (let i = 0; i <= n; i++) open.delete(key(mix(p[0], q[0], i / n), mix(p[2], q[2], i / n)));
  };
  // Where the light from the top falls it is bright; out by the walls one makes it out just in time.
  const lit = (x: number, z: number) => 0.18 + 0.72 * (1 - smooth(1, 11, Math.hypot(x, z))),
    low = (t: number) => y - 0.075 - 0.047 * Math.sin(Math.PI * t) + 0.055 * t ** 3,
    /** Made fast: the end goes up what it is tied to, and holds on by two or three toes. */
    tie = (x: number, z: number, a: number, up: number) => {
      // A glancing thread stops short of the face. Sink its ends into the
      // actual fold, including at a corner where the three used to miss it.
      const dx = Math.sin(a), dz = Math.cos(a),
        post = posts.find(([px, pz, w, d]) => Math.abs(x + dx * 0.1 - px) < w + 0.121 && Math.abs(z + dz * 0.1 - pz) < d + 0.121);
      for (const s of [-1, 1]) {
        let tx = x + dz * s * 0.25, tz = z - dx * s * 0.25;
        if (post) {
          const [px, pz, w, d] = post;
          tx = Math.max(px - w + 0.08, Math.min(px + w - 0.08, tx));
          tz = Math.max(pz - d + 0.08, Math.min(pz + d - 0.08, tz));
        } else if (Math.abs(x) > Math.abs(z)) tx = Math.sign(x) * round;
        else tz = Math.sign(z) * round;
        strand([x, y - 0.02, z], [tx, y + (post === cut ? 0 : up * (0.32 + s * 0.15)), tz], 0.018, lit(x, z));
      }
    };
  // Several unequal spans share the weight. The long ones belly sideways as well as down.
  // Lay out each spoke once. All the little cross threads meet the very same straight pieces.
  const N = 20,
    rays = Array.from({ length: N }, (_, i) => {
      const a = ((i + (rnd() - 0.5) * 0.78) / N) * Math.PI * 2,
        l = far(hub[0], hub[1], a),
        bow = l * (0.045 + rnd() * 0.065) * Math.sin(a * 3 + 1.3),
        n = Math.ceil(l / 0.8),
        points = Array.from({ length: n + 1 }, (_, j): P => {
          const t = j / n, pull = Math.sin(Math.PI * t) * (bow + 0.075 * Math.sin(13 * t + i));
          const at = (w: number): P => [hub[0] + Math.sin(a) * l * t + Math.cos(a) * w, low(t), hub[1] + Math.cos(a) * l * t - Math.sin(a) * w];
          const p = at(pull);
          return free(p[0], p[2]) ? p : at(0);
        });
      return { a, l, n, points };
    }),
    on = (i: number, d: number): P => {
      const { points, l, n } = rays[i % N], f = Math.min(1, d / l) * n, j = Math.min(n - 1, Math.floor(f));
      return [0, 1, 2].map((k) => mix(points[j][k], points[j + 1][k], f - j)) as P;
    };
  rays.forEach(({ a, points, n }, i) => {
    for (let j = 1; j <= n; j++) {
      const p = points[j - 1], q = points[j];
      strand(p, q, (i % 3 ? 0.021 : 0.03) + 0.012 * (j / n) ** 3, lit(p[0], p[2]) * (0.84 + 0.22 * Math.sin(i + j)));
    }
    const [x, , z] = points[n];
    tie(x, z, a, 0.45 + rnd() * 1.8);
  });
  // The maker missed a sector, doubled back, then stretched the next pass wide to make up for it.
  // A broken loop tugs on the knot above it. The free end hangs below the rest.
  let d = 0.32;
  for (let n = 0; d < 14; n++) {
    const i = n % N, next = d + (0.25 + 0.047 * d) / N,
      span = (j: number, r: number) => r * (1 + 0.12 * Math.sin(j * tau / N * 3 + 0.7) + 0.086 * Math.cos(j * tau / N + r)) + 0.064 * Math.sin(j * 2.17),
      a = span(n, d), b = span(n + 1, next);
    if (a < rays[i].l && b < rays[(i + 1) % N].l) {
      const [p, q] = [on(i, a), on(i + 1, b)],
        torn = (i >= 4 && i < 8 && d > 1.45 && d < 4.35 - Math.abs(i - 6) * 0.75) || (i === 14 && d > 3.6),
        dust = rnd(), light = lit(p[0], p[2]) * (0.58 + 0.48 * dust),
        pull = 0.024 + 0.067 * rnd(),
        c: P = [mix((p[0] + q[0]) / 2, hub[0], pull), (p[1] + q[1]) / 2 - 0.035 - pull * 0.35, mix((p[2] + q[2]) / 2, hub[1], pull)];
      if (torn || dust < 0.075) {
        if (dust < 0.37) strand(p, [mix(p[0], c[0], 0.67), p[1] - 0.18 - 0.42 * rnd(), mix(p[2], c[2], 0.67)], 0.016, light);
      } else {
        const w = 0.01 + 0.008 * dust;
        strand(p, c, w, light);
        strand(c, q, w, light * 0.94);
      }
      if (d > 0.78 && (dust > 0.84 || torn && dust < 0.28)) {
        // A little lint, brightest where it has settled in a twist.
        const size = 0.037 + 0.036 * rnd();
        strand([p[0], p[1] - size * 0.7, p[2]], [p[0], p[1] + size, p[2]], size, 0.78 + rnd() * 0.42);
      }
    }
    d = next;
  }
  // And the rest: from any place still open, the shortest way across, from one thing to another.
  for (let n = 0; n < 215 && open.size > 24; n++) {
    const left = [...open.values()],
      [x, z] = left[Math.floor(rnd() * left.length)];
    let best = [0, 0, 99, 0];
    for (let t = 0; t < 7; t++) {
      const a = rnd() * Math.PI,
        [f, b] = [far(x, z, a), far(x, z, a + Math.PI)];
      if (f + b < best[2] && f + b > 0.8) best = [a, f, f + b, b];
    }
    const [a, f, whole, b] = best;
    open.delete(key(x, z));
    if (whole > 12) continue;
    const bow = (rnd() - 0.5) * whole * 0.135,
      at = (t: number): P => {
        const pull = Math.sin(t * Math.PI);
        return [x + Math.sin(a) * mix(-b, f, t) + Math.cos(a) * bow * pull, y - 0.02 - whole * 0.012 * pull, z + Math.cos(a) * mix(-b, f, t) - Math.sin(a) * bow * pull];
      };
    for (let j = 0; j < 3; j++) strand(at(j / 3), at((j + 1) / 3), 0.02, lit(at(j / 3)[0], at(j / 3)[2]) * 0.8);
    tie(at(1)[0], at(1)[2], a, 0.2 + rnd() * 0.9);
    tie(at(0)[0], at(0)[2], a + Math.PI, 0.2 + rnd() * 0.9);
  }
}

/** The same spinning as the solid threads, laid down softly. Each pass adds a
 * little silk, so the knots show through even when seen from underneath. */
function film(round: number) {
  const n = 512, scale = n / (2 * round), weight = new Float32Array(n * n);
  cobweb(round, (p, q, thick) => {
    const x = (p[0] + round) * scale, z = (p[2] + round) * scale,
      dx = (q[0] - p[0]) * scale, dz = (q[2] - p[2]) * scale,
      length = Math.hypot(dx, dz), count = Math.ceil(length / 2);
    for (let j = 0; j < count; j++) {
      const t = (j + 0.5) / count, u = x + t * dx, v = z + t * dz;
      for (let b = Math.max(0, Math.floor(v) - 4); b < Math.min(n, v + 4); b++)
        for (let a = Math.max(0, Math.floor(u) - 4); a < Math.min(n, u + 4); a++) {
          const f = Math.max(0, 1 - ((a + 0.5 - u) ** 2 + (b + 0.5 - v) ** 2) / 16);
          weight[b * n + a] += f * f * thick * length / count;
        }
    }
  });
  const pixels = new Uint8Array(n * n * 4);
  for (let i = 0; i < weight.length; i++) {
    const edge = Math.min(i % n, n - 1 - i % n, Math.floor(i / n), n - 1 - Math.floor(i / n));
    pixels[4 * i] = 124;
    pixels[4 * i + 1] = 151;
    pixels[4 * i + 2] = 226;
    const open = Math.abs(((i % n) + 0.5) / scale - round - split.x) < split.w && (Math.floor(i / n) + 0.5) / scale - round > split.z;
    pixels[4 * i + 3] = open ? 0 : (24 + 68 * weight[i] / (0.11 + weight[i])) * smooth(0, 18, edge);
  }
  const map = new T.DataTexture(pixels, n, n);
  map.magFilter = T.LinearFilter;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.generateMipmaps = map.needsUpdate = true;
  return map;
}

export function gossamer(r: Room) {
  const round = (r.box.max.x - r.box.min.x) / 2 - 0.25,
    map = film(round),
    material = new T.MeshBasicMaterial({ map, transparent: true, side: T.DoubleSide, depthWrite: false, fog: false }),
    mesh = new T.Mesh(new T.PlaneGeometry(2 * round, 2 * round), material);
  material.forceSinglePass = true;
  mesh.rotation.x = Math.PI / 2;
  mesh.position.copy(r.p(0, 8.55, 0));
  mesh.renderOrder = 7;
  r.m.group.add(mesh);
  r.off(() => map.dispose());
  return mesh;
}

export const silkshaft: Shape = (m, r) => {
  outdoors(r);
  const back: Coat = { tex: 'plain', tint: 0x0e1630, solid: 'cloth', cell: 12 };
  for (const side of ['n', 's', 'e', 'w'] as const) drapes(m, r, side, { own: ['mo-8'], top: 86.6, behind: back, tex: WOOL, uv: 4, deep: 0.3, swing: 0.12, drawnIn: 0.45, every: 0.8, rows: 5.5, tint: (_x, y) => silk(y), glow: (_x, y) => through(y) });
  r.floor({ tex: WOOL, tint: 0x3a4c84, solid: 'cloth', cell: 6 }, { y: 0.02 });

  /* The way in, a web below it for whoever slips, and the thread back up. */
  const shelf = (y: number) => ({ coat: { tex: 'herringbone' as const, tint: blend(silk(y), 0xffffff, 0.6), solid: 'cloth' as const, uv: 2.6 }, under: { tex: WOOL, tint: silk(y), solid: 'cloth' as const, uv: 4, cell: 6 } });
  fell(m, [[-6, 16, 9.4], [11.2, 16, 9.4]], 4.4, shelf(16));
  fell(m, [[9.9, 16.03, 7.6], [9.9, 16.03, 3]], 2.8, shelf(16));
  // The torn end turns along the first shelf, then up the side of the first run.
  stitching(m, () => 16.035, [[0.24, 16, 10.8], [1.9, 16, 9.45], [5.1, 16, 9.4], [8.9, 16, 9.25], [9.8, 16, 8.6], [9.96, 16, 6.1]], { side: 0, tint: 0x53e4ac, wide: 0.17, every: 1.6, glow: 0.39, hole: 0x162e58 });
  const { x, w, z } = split;
  m.clip(0, 8.4, (z - 12) / 2, 24, 0.2, z + 12, 'web');
  for (const s of [-1, 1]) {
    const edge = x + s * w;
    m.clip((edge + 12 * s) / 2, 8.4, (12 + z) / 2, 12 - s * edge, 0.2, 12 - z, 'web');
  }
  // Bind the cut to the far wall and light it from below. The feet come off
  // the ladder on plain cloth, with room to turn in either direction.
  const edge = deco({ tex: 'twist', tint: 0x92cfde, glow: 0.38, uv: 0.5 });
  tube(m, [[x - w, 8.52, 11.96], [x - w, 8.52, z], [x + w, 8.52, z], [x + w, 8.52, 11.96]], 0.14, edge, { n: 8, mitre: true });
  thread(m, x, 0.12, 9.4, z + 0.25, 0, CLIMB);
  for (const s of [-1, 1]) tube(m, [[x + s * 0.53, 8.52, z], [x + s * 0.53, 8.56, z + 0.27], [x + s * 0.53, 9.4, z + 0.22]], 0.074, edge, { n: 6 });
  m.lamp(x, 3, z, 0x88ffcf, 19, 3.8);
  m.lamp(1.4, 11, 6.2, 0x91ffdf, 9, 2.4);
  cobweb(r.w / 2 - 0.25, (p, q, thick, light) => {
    const silk = deco({ tex: 'plain', tint: blend(0x4a5e98, light > 1.14 ? 0xffdeb0 : 0xb0c5f8, light), glow: 0.065 + 0.39 * light ** 2 });
    if (p[0] === q[0] && p[2] === q[2]) {
      // The fibres gather in a spindle round the crossing, fine at both ends.
      const h = q[1] - p[1];
      m.lathe(p[0], p[1], p[2], [[0, 0.004], [h * 0.35, thick], [h * 0.72, thick * 0.84], [h, 0.003]], 6, silk, false);
    } else m.bar(p, q, thick, silk, 3);
  });
  thread(m, 1.4, 8.7, 16.8, 6.95, Math.PI, CLIMB);

  /*
   * Four great folds of it, each going up further than the last. Between each and the side is a chimney; its top is where you get your breath, and from
   * there a ledge goes round the corner to the foot of the next.
   */
  TOPS.forEach((top, i) => {
    const [px, pz] = turn(i, 6.2, 5.1),
      foot = i ? TOPS[i - 1] : 16,
      [ax, az] = turn(i, 8.95, 5.8),
      [bx, bz] = turn(i, 11.15, 5.8),
      [sx, sz] = turn(i, 11.4, 5.8),
      on = i % 2,
      body: Coat = { tex: WOOL, tint: shade(silk(foot + 4), 0.8), solid: 'cloth', cell: 9 };
    m.box(px, 0, pz, on ? 2 * B : 2 * A, top, on ? 2 * A : 2 * B, body, 'b' + 'enws'[i], { ...shelf(top).coat, cell: 2.8 });
    m.box(sx, foot, sz, on ? 5.4 : 0.5, top - foot + 3, on ? 0.5 : 5.4, { ...body, tint: silk((foot + top) / 2) }, 'wsen'[i]);
    // Its folds, all round but where one climbs, and rolled over at the top.
    const yaw = i * (Math.PI / 2),
      pleat = (s: number) => 0.13 + 0.12 * Math.sin(s * 3.4 + i),
      at = (s: number, y: number): P => {
        // Along three sides, from the back of the chimney round to the front of it.
        const n = s < 2 * A ? 0 : s < 2 * (A + B) ? 1 : 2,
          t = n === 0 ? s / A - 1 : n === 1 ? (s - 2 * A) / B - 1 : Math.min(1, (s - 2 * A - 2 * B) / A - 1),
          out = (n === 1 ? A : B) + pleat(s) * (1 - Math.abs(t) ** 6) * smooth(0, 0.4, Math.min(s, long - s)),
          [a, b] = n === 0 ? [-t * A, -out] : n === 1 ? [-out, t * B] : [t * A, out];
        return [px + Math.cos(yaw) * a + Math.sin(yaw) * b, y, pz - Math.sin(yaw) * a + Math.cos(yaw) * b];
      },
      low = Math.max(0, foot - 22);
    skin(m, at, [...steps(0, 2 * A, A / 4), ...steps(2 * A, 2 * (A + B), B / 4).slice(1), ...steps(2 * (A + B), long, A / 4).slice(1)], [...steps(low, top - 0.5, 5.5), top - 0.02], { tex: WOOL, solid: false }, { feel: 0.05, uv: (s, y) => [s / 4, y / 4], tint: (s, y) => shade(silk(y), 0.72 + 0.5 * (0.5 + 0.5 * Math.sin(s * 3.4 + i))), glow: (_s, y) => through(y) * 0.9 });
    // The ladders in it: one on either side of whoever is in between, and one to be seen from everywhere.
    const face = (x: number, z: number, y: number, build: () => void) => m.at(x, 0, z, y, build),
      side = (w: number, off: number, y0: number, y1: number) => {
        for (const [a, b] of y0 < foot ? [[y0, foot], [foot, y1]] : [[y0, y1]]) m.quad([off - w / 2, a, 0], [off + w / 2, a, 0], [off + w / 2, b, 0], [off - w / 2, b, 0], { tex: WOOL, tint: silk(b), glow: 0.5 * through(b), solid: 'cloth', uv: 4, cell: a < foot ? 9 : 1.8 });
      };
    face(ax, az, yaw + Math.PI / 2, () => (side(2 * B, 0.7, 0, top), m.at(0, 0, 0.015, 0, () => ladder(m, foot + 0.2, top - 0.3, 2.6, 1.1))));
    face(bx, bz, yaw - Math.PI / 2, () => (side(5.4, 0, foot, top + 3), m.at(0, 0, 0.015, 0, () => ladder(m, foot + 0.2, top + 2.4, 2.6, 1.1))));
    const [qx, qz] = turn(i, 6.2 - A - 0.3, 5.1),
      [vx, vz] = turn(i, 6.4, 5.1 + B + 0.3);
    // Fit the outside stitches to the actual pleats, including across the valleys.
    const sewn = (start: number, width: number, shift: number) => (x: number) => {
      const t = (x + shift) / width, j = Math.floor(t * 4),
        height = (k: number) => pleat(start + width * (1 + k / 4)) * (1 - (k / 4) ** 6);
      return mix(height(j), height(j + 1), 4 * t - j) - 0.3;
    };
    face(qx, qz, yaw - Math.PI / 2, () => ladder(m, foot + 1, top - 0.8, 1.5, 1.25, sewn(2 * A, B, 0)));
    face(vx, vz, yaw, () => ladder(m, foot + 0.6, top - 1.2, 1.9, 1.25, sewn(2 * (A + B), A, 0.2)));
    const [mx, mz] = turn(i, 10, 5.8);
    for (const y of [foot + 3, top - 2]) m.lamp(mx, y, mz, 0x9cf4cc, 13, 3.2);
    if (i < 3) {
      m.at(0, 0, 0, yaw, () => balcony(m, top));
      m.at(0, 0, 0, yaw, () => {
        stitching(m, () => top, [[7.2, top, 5.3], [8.1, top, 1.8], [9.42, top, 0.6], [9.5, top, -6.8], [8.8, top, -9.7], [6.4, top, -10]], { side: 0, tint: 0x2f996f, every: 1.86, wide: 0.14, hole: 0x355776 });
      });
      // A light on the far hem, just outside the next mouth. The stocking hides the one above.
      const [lx, lz] = turn(i, 9.23, -10.95);
      k.lanternPost(m, r, lx, top, lz, { kind: 'post', h: 2.6, reach: 15, power: 3.5, yaw: yaw + 0.65 });
    }
    r.mark('ledge', px, top, pz);
  });

  const roof = (x: number, z: number) => 86.4 - 0.5 * Math.abs(Math.sin(Math.atan2(z, x) * 6)) + 0.04 * Math.hypot(x, z);
  const rent: Hole[] = [{ u: 0, v: 0, r: 2.6 }, { u: 6, v: -5, r: 1.5 }, { u: -6.4, v: -4, r: 1.2 }, { u: -4, v: 6, r: 1 }, { u: 7, v: 5, r: 1 }];
  // Out by the rent and into the day, where there is one over it.
  const up = (x: number, z: number) => (outside(rent, x, z) > 0 ? roof(x, z) + 0.15 : 87.7);
  /* Down the middle, on threads as long as the shaft: whoever went up it before and stopped for a rest. */
  for (const [i, [x, y, z, s]] of ([[0.8, 26, 1, 2.2], [-1.6, 40, -0.8, 1.6], [1.4, 57, -1, 2.4], [-1, 72, 0.6, 1.8]] as const).entries()) {
    k.cocoon(m, i % 2 ? null : r, x, up(x, z), z, awake(r) ? s * 0.6 : s, { thread: up(x, z) - y - s, lit: i % 2 === 0 });
    if (awake(r)) wings(m, x, y + s * 0.5, z, s * 0.7, { yaw: i * 1.7, open: 0.6 });
  }
  // Each ledge has a mushroom at its far end: that is where to go next, and the dark hasn't got that far.
  TOPS.slice(0, 3).forEach((top, i) => {
    const [x, z] = turn(i, 10.9, -10.9);
    k.mushroom(m, r, x, top, z, 1, { solid: false });
    const [gx, gz] = turn(i, 9.9, -4);
    m.lamp(gx, top + 4, gz, 0xc0d4f4, 13, 1.2);
  });

  /* The last goes along to the moon; one up from there is the hall's back door. */
  fell(m, [[-2.8, 78, 9.5], [7, 78, 9.5], [9.5, 78, 9.5], [9.5, 78, 6.8], [9.5, 78, 1.6]], 3.9, shelf(78));
  // The toe meets the sill. Leave that last turn to the light coming through the door.
  fell(m, [[11.2, 77.98, 3.3], [12, 77.98, 3.3]], 3, { ...shelf(78), thick: 0.82 });
  m.lamp(10.7, 78.85, 3.9, 0x86beff, 9, 3.2);
  fell(m, [[-4.6, 82, 10], [1.4, 82, 10]], 2.9, { thick: 0.5, ...shelf(82) });
  // The last stitch turns along the lip towards the broad lower fold.
  stitching(m, () => 82, [[-3.98, 82, 8.94], [-2, 82, 8.93], [0.82, 82, 8.94], [0.97, 82, 10.1]],
    { side: 0, tint: 0x2b997b, wide: 0.25, every: 1.22, glow: 0.39, hole: 0x355776 });
  const tail = deco({ tex: 'twist', tint: CLIMB, glow: 0.5, uv: 0.64 });
  tube(m, spline([[0.91, 82.02, 9.83], [1.35, 82.06, 9.67], [1.66, 81.54, 9.7],
    [1.67, 79.52, 9.5], [2.38, 78.12, 9.25], [4.5, 78.09, 9.14], [6.8, 78, 9.33]], 30), 0.108, tail, { n: 6 });
  // The door hangs from two stocking folds. Each turns under the sill and takes
  // the weight back into the wall, clear of the spring from the mushroom.
  for (const s of [-1, 1]) {
    const x = -1.7 + s * 1.92;
    const fold = deco({ tex: 'stockinet', tint: silk(79), uv: 1.6, glow: 0.12 });
    tube(m, spline([[x + s * 0.36, 86.6, 11.32], [x, 84, 11], [x, 81.8, 11]], 7), 0.42, fold, { n: 9 });
    tube(m, spline([[x, 81.7, 8.8], [x, 81.32, 9.25], [x, 81.05, 10.44], [x, 80.52, 11.15], [x, 80.4, 11.93]], 9), (t) => 0.24 + 0.38 * t, fold, { n: 9 });
  }
  tube(m, [[-4.57, 81.77, 11.38], [-4.57, 81.77, 8.95], [-4.15, 81.77, 8.48], [0.96, 81.77, 8.48], [1.38, 81.77, 8.95], [1.38, 81.77, 11.38]], 0.24, deco({ tex: 'twist', tint: silk(82), uv: 1.5, glow: 0.22 }), { n: 8 });
  cap(m, r, -4.6, 79.8, 6.6, 2, 78);
  k.lanternPost(m, r, 8, 16, 8.15, { kind: 'post', h: 2.8 });
  k.lanternPost(m, r, 1.2, 82, 10.6, { kind: 'post', h: 2.6 });
  // Its top: gathered on a cord, and the day comes in by what the moths have had of the lace.
  r.ceiling({ tex: 'plain', tint: 0xf4f6f4, glow: 1.2, solid: false, cell: 99 }, { y: 87.8 });
  eaten(m, steps(-11.7, 11.7, 1.8), steps(-11.7, 11.7, 1.8), (x, z) => [x, roof(x, z), z], (x, z) => outside(rent, x, z), () => ({ tex: WOOL, solid: 'cloth', cell: 99 }), (x, z) => [x / 4, z / 4], { tint: () => 0xe0e8f0, glow: () => 0.7 });
  m.lamp(0, 130, 0, 0xeef6ff, 190, 3.4);
  for (let y = 10; y < 88; y += 16) m.lamp(0, y, 0, blend(0x9cb4f0, 0xf0f0f0, y / 88), 20, mix(1.7, 2, y / 88));
  r.mark('light', 0, 3, 0);
  for (const y of [36, 58, 76]) r.mark('moth', 0, y, 0);
};
