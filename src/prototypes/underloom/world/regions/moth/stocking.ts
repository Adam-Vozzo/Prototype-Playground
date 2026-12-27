/**
 * The Silk Shaft: the inside of a silk stocking that hangs by its top. Down in the foot of it it is night, and with every ladder one gets up it is more
 * day. It has laddered in four places, one above the other, and the light comes in there: where it has, one can climb.
 */
import * as T from 'three';
import type { Room, Shape } from '../../types';
import { blend, drapes, eaten, outside, skin, steps, WOOL, type Hole } from './coats';
import { CLIMB } from './jumper';
import { awake, cap, chimney, deco, fell, k, mix, outdoors, shade, smooth, spline, thread, tube, wings, type Coat, type P } from './wood';

/** How light the silk is, by how high: ink, slate, dove, pearl. */
const silk = (y: number) => (y < 34 ? blend(0x2c3c78, 0x6484c4, smooth(0, 34, y)) : y < 62 ? blend(0x6484c4, 0xb4c8e8, smooth(34, 62, y)) : blend(0xb4c8e8, 0xe6eefa, smooth(62, 84, y))),
  through = (y: number) => 0.12 + 0.74 * smooth(4, 80, y),
  TOPS = [28, 44, 62, 78];

/** A ladder: what is left when one thread of it has gone. Light, and the rungs across it, running out to nothing at both ends. In a frame whose z looks into the room. */
function ladder(m: Parameters<Shape>[0], y0: number, y1: number, wide: number, bright = 1.5) {
  const n = Math.round((y1 - y0) / 1.1),
    half = (t: number) => (wide / 2) * Math.min(1, 4.4 * t, 4.4 * (1 - t)) ** 0.7,
    edge = (t: number, s: number) => s * (half(t) + 0.07 * Math.sin(t * 40 + s)),
    row = (i: number): [number, number] => [i / n, mix(y0, y1, i / n)];
  for (let i = 0; i < n; i++) {
    const [[a, A], [b, B]] = [row(i), row(i + 1)],
      c = [0, 1].map((e) => blend(CLIMB, 0xc8ffe0, 0.4 + 0.45 * smooth(20, 84, e ? B : A)));
    m.quad([edge(a, -1), A, 0], [edge(a, 1), A, 0], [edge(b, 1), B, 0], [edge(b, -1), B, 0], { tex: WOOL, tint: CLIMB, solid: false, cell: 99 }, undefined, { nor: [0, 1, 2, 3].map(() => [0, 0, 1] as P), tint: [c[0], c[0], c[1], c[1]], glow: [bright, bright, bright, bright] });
  }
  for (let y = y0 + 0.5; y < y1 - 0.3; y += 0.62) {
    const w = half((y - y0) / (y1 - y0)) + 0.06;
    m.bar([-w, y + 0.05, 0.075], [w, y - 0.05, 0.075], 0.045, deco({ tex: 'plain', tint: shade(silk(y), 0.7) }), 4);
  }
  // Its two edges have rolled.
  for (const s of [-1, 1]) tube(m, steps(0, 1, 0.1).map((t): P => [edge(t, s) + s * 0.04, mix(y0, y1, t), 0.05]), () => 0.09, deco({ tex: 'silk', tint: silk((y0 + y1) / 2), uv: 1 }), { n: 5, caps: false });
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
  // Its edge is rolled, as at the top of any stocking.
  tube(m, spline(inn.slice(0, 7).map(([z, x]): P => [x + 0.12, y - 0.42, z]), 14), () => 0.46, deco({ tex: 'silk', tint: blend(silk(y), 0xffffff, 0.35), uv: 1.4, glow: 0.3 * through(y) }), { n: 8 });
}

/** A quarter turn, `n` times. */
const turn = (n: number, x: number, z: number): [number, number] => (n === 0 ? [x, z] : n === 1 ? [z, -x] : n === 2 ? [-x, -z] : [-z, x]);

/**
 * One web across the whole shaft, made fast to its sides and to what stands in it. `round`: half its width; `posts`: x, z and half their width and depth.
 * First an orb, thread by thread out from where its maker sat, and one long spiral. Then whatever that leaves open is crossed as it comes, by many others, since.
 */
function cobweb(round: number, put: (p: P, q: P, thick: number, light: number) => void) {
  const y = 8.6, posts = TOPS.map((_, i): [number, number, number, number] => [...turn(i, 6.2, 5.1), i % 2 ? B : A, i % 2 ? A : B]);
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
    low = (d: number, l: number) => y - 0.02 - 0.16 * (1 - Math.min(1, d / l)) ** 2,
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
        strand([x, y - 0.02, z], [tx, y + up * (0.32 + s * 0.15), tz], 0.018, lit(x, z));
      }
    };
  const N = 29,
    rays = Array.from({ length: N }, (_, i) => {
      const a = ((i + (rnd() - 0.5) * 0.7) / N) * Math.PI * 2;
      return { a, l: far(hub[0], hub[1], a) };
    }),
    on = (i: number, d: number): P => {
      const { a, l } = rays[i % N];
      return [hub[0] + Math.sin(a) * d, low(d, l), hub[1] + Math.cos(a) * d];
    };
  rays.forEach(({ a, l }, i) => {
    for (let d = 0; d < l; d += 2.4) strand(on(i, d), on(i, Math.min(l, d + 2.4)), 0.03, lit(...([on(i, d)[0], on(i, d)[2]] as [number, number])));
    tie(on(i, l)[0], on(i, l)[2], a, 0.25 + rnd() * 0.5);
  });
  // The spiral, wider with every turn. Between two threads it hangs a little inwards; here and there a piece of it has gone.
  let d = 0.3;
  for (let n = 0; d < 13; n++) {
    const i = n % N,
      next = d + (0.2 + 0.03 * d) / N,
      [p, q] = [on(i, d + 0.05 * Math.sin(n * 2.1)), on(i + 1, next + 0.05 * Math.sin((n + 1) * 2.1))];
    if (d < rays[i].l && next < rays[(i + 1) % N].l && rnd() > 0.05 + (d > 5 ? 0.06 : 0)) {
      const c: P = [mix((p[0] + q[0]) / 2, hub[0], 0.035), (p[1] + q[1]) / 2 - 0.02, mix((p[2] + q[2]) / 2, hub[1], 0.035)];
      if (d > 2.2) strand(p, c, 0.015, lit(p[0], p[2])), strand(c, q, 0.015, lit(p[0], p[2]));
      else strand(p, q, 0.015, 1);
    }
    d = next;
  }
  // And the rest: from any place still open, the shortest way across, from one thing to another.
  for (let n = 0; n < 150 && open.size > 24; n++) {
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
    const at = (t: number): P => [x + Math.sin(a) * mix(-b, f, t), y - 0.03 - whole * 0.012 * Math.sin(t * Math.PI), z + Math.cos(a) * mix(-b, f, t)];
    for (let j = 0; j < 3; j++) strand(at(j / 3), at((j + 1) / 3), 0.02, lit(at(j / 3)[0], at(j / 3)[2]) * 0.8);
    tie(at(1)[0], at(1)[2], a, 0.2 + rnd() * 0.9);
    tie(at(0)[0], at(0)[2], a + Math.PI, 0.2 + rnd() * 0.9);
  }
}

/** The same spinning as the solid threads, laid down softly. Each pass adds a
 * little silk, so the knots show through even when seen from underneath. */
function film(round: number) {
  const n = 256, scale = n / (2 * round), weight = new Float32Array(n * n);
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
    pixels[4 * i + 3] = (25 + 58 * weight[i] / (0.11 + weight[i])) * smooth(0, 18, edge);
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
  for (const side of ['n', 's', 'e', 'w'] as const) drapes(m, r, side, { own: ['mo-8'], top: 86.6, behind: back, tex: WOOL, uv: 4, deep: 0.3, swing: 0.12, every: 0.8, rows: 5.5, tint: (_x, y) => silk(y), glow: (_x, y) => through(y) });
  r.floor({ tex: WOOL, tint: 0x3a4c84, solid: 'cloth', cell: 6 }, { y: 0.02 });

  /* The way in, a web below it for whoever slips, and the thread back up. */
  const shelf = (y: number) => ({ coat: { tex: 'herringbone' as const, tint: blend(silk(y), 0xffffff, 0.6), solid: 'cloth' as const, uv: 2.6 }, under: { tex: WOOL, tint: silk(y), solid: 'cloth' as const, uv: 4, cell: 6 } });
  fell(m, [[-6, 16, 9.4], [11.2, 16, 9.4]], 4.4, shelf(16));
  fell(m, [[9.9, 16.03, 7.6], [9.9, 16.03, 3]], 2.8, shelf(16));
  // It goes from wall to wall: there is nothing under it that anybody could want, and no way back up.
  m.clip(0, 8.4, 0, 24, 0.2, 24, 'web');
  cobweb(r.w / 2 - 0.25, (p, q, thick, light) => {
    m.bar(p, q, thick, deco({ tex: 'plain', tint: blend(0x46589c, 0xc4d2f4, light), glow: 0.1 + 0.34 * light }), 3);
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
    face(qx, qz, yaw - Math.PI / 2, () => ladder(m, foot + 1, top - 0.8, 1.5));
    face(vx, vz, yaw, () => ladder(m, foot + 0.6, top - 1.2, 1.9));
    chimney(m, [ax, foot, az], [bx, foot, bz], top - foot);
    const [mx, mz] = turn(i, 10, 5.8);
    for (const y of [foot + 3, top - 2]) m.lamp(mx, y, mz, 0x9cf4cc, 13, 3.2);
    if (i < 3) m.at(0, 0, 0, yaw, () => balcony(m, top));
    const [lx, lz] = turn(i, 4.6, 4.4);
    k.lanternPost(m, r, lx, top, lz, { kind: 'post', h: 2.6, reach: 17, power: 2.4 });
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

  // From two of the turns one sees out past the foot of the next ladder: a string of lamps hangs down there, one for every so much one has climbed.
  for (const [x, z, high, ys] of [[-7.4, -10, 43.2, [27, 21.4, 15.8]], [7.4, 10, 77.2, [61, 52.5, 44, 35.5]]] as const) {
    m.bar([x, high, z], [x, ys[ys.length - 1] + 0.5, z], 0.05, deco({ tex: 'twist', tint: 0xfff0d8, uv: 0.8, glow: 0.2 }), 4);
    for (const y of ys) k.lanternPost(m, r, x, y + 0.8, z, { kind: 'hang', drop: 0.8, reach: 9, power: 2 });
  }

  /* The last goes along to the moon; one up from there is the hall's back door. */
  fell(m, [[-2.8, 78, 9.5], [9.5, 78, 9.5], [9.5, 78, 1.6]], 3.9, shelf(78));
  fell(m, [[-4.6, 82, 10], [1.4, 82, 10]], 2.9, { thick: 0.5, ...shelf(82) });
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
  k.lanternPost(m, r, -3.4, 16, 10.6, { kind: 'post', h: 2.8 });
  k.lanternPost(m, r, 10.6, 78, 7, { kind: 'post', h: 2.6 });
  k.lanternPost(m, r, 1.2, 82, 10.6, { kind: 'post', h: 2.6 });
  // Its top: gathered on a cord, and the day comes in by what the moths have had of the lace.
  r.ceiling({ tex: 'plain', tint: 0xf4f6f4, glow: 1.2, solid: false, cell: 99 }, { y: 87.8 });
  eaten(m, steps(-11.7, 11.7, 1.8), steps(-11.7, 11.7, 1.8), (x, z) => [x, roof(x, z), z], (x, z) => outside(rent, x, z), () => ({ tex: WOOL, solid: 'cloth', cell: 99 }), (x, z) => [x / 4, z / 4], { tint: () => 0xe0e8f0, glow: () => 0.7 });
  m.lamp(0, 130, 0, 0xeef6ff, 190, 3.4);
  for (let y = 10; y < 88; y += 16) m.lamp(0, y, 0, blend(0x9cb4f0, 0xf0f0f0, y / 88), 20, mix(1.7, 2, y / 88));
  r.mark('light', 0, 3, 0);
  for (const y of [36, 58, 76]) r.mark('moth', 0, y, 0);
};
