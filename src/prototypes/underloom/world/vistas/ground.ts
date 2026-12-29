/** The far land: cliff, banks, folded linen, brick works, ruins and the Downs. What is where: world/land.ts. */
import { chimneys, downs, edge, foot, ground, LAKE, northWall, river, rim, ruins, swell, viaduct, walls, west, works, type Mass } from '../land';
import type { Brush, Mat, P3 } from './brush';
import { oak } from './loom';

const rock = (tint: number, uv = 14): Mat => ({ tex: 'rubble', tint, uv }),
  grass = (tint: number, uv = 12): Mat => ({ tex: 'turf', tint, uv }),
  canvas = (tint: number, uv = 16): Mat => ({ tex: 'weave', tint, uv }),
  brick: Mat = { tex: 'brick', tint: 0xb98f74, uv: 5 },
  coping: Mat = { tex: 'rubble', tint: 0xcdbb9c, uv: 6 };
const mix = (a: number, b: number, t: number) => {
  let c = 0;
  for (const s of [16, 8, 0]) c |= Math.round(((a >> s) & 255) * (1 - t) + ((b >> s) & 255) * t) << s;
  return c;
};

export function* land(b: Brush): Generator<void> {
  b.reseed(5);
  yield* country(b);
  yield* cliff(b);
  yield* hills(b);
  yield* linen(b);
  yield* brickwork(b);
  yield* remains(b);
  yield* walkers(b);
  // Last, so that a field more or less moves nothing else.
  yield* fields(b);
  yield* shoulder(b);
}

/** Where the works or the folds cover the ground anyway. */
const covered = (x: number, z: number, y: number) => (x < -106 && x > -304 && z < 186 && z > -188) || works.some((w) => x > w.lo[0] + 6 && x < w.hi[0] - 6 && z > w.lo[2] + 6 && z < w.hi[2] - 6 && y < w.hi[1]);

/** The banks, the valley's floor to the south, and the bare country north of the cliff. */
function* country(b: Brush) {
  // From the King Post the shallow view along the southern fields
  // reaches beyond the shoulders of the valley before it meets grass.
  const xs = [-5100, -4200, -3000, -2100, -1500, -1100, -840, -680, -560, -480, -420, -375, -345, -318, -300, -256, -212, -176, -150, -130, -112, -96, -76, -56, -36, -16, 4, 24, 44, 64, 84, 100, 126, 160, 190, 215, 240, 262, 284, 306, 326, 350, 385, 430, 490, 570, 690, 860, 1150, 1600, 2300, 3200, 4200, 5100],
    // Give the last eastward bend a row of its own. With one span
    // from 3000 to 4200 the channel cuts straight through this bank.
    zs = [4200, 3250, 3000, 2300, 1800, 1400, 1100, 880, 720, 600, 500, 420, 355, 305, 265, 232, 206, 186, 160, 130, 100, 70, 40, 10, -20, -50, -80, -110, -140, -165, -188];
  b.net(xs.length, zs.length + 2, (i, j) => {
    // The last row lies under the cliff, whose foot isn't as straight as this.
    if (j > zs.length) return [xs[i], Math.min(ground(xs[i], foot(xs[i])), rim(xs[i]) - 3), edge(xs[i]) - 24];
    const z = j < zs.length ? zs[j] : foot(xs[i]);
    // Past the last fold the river bed drops below the end of the drawn water.
    // Let the far banks close across it in the haze, also at the two flanks.
    const x = xs[i], y = ground(x, Math.max(z, edge(x) + 1)),
      far = Math.max(Math.abs(x), z);
    return [x, Math.max(y, -155 + Math.max(0, far - 3000) * 0.11), z];
  }, (_i, _j, [x, y, z]) => {
    if (y < LAKE - 2.5 || covered(x, z, y)) return null;
    if (y < LAKE + 4) return { ...rock(0x9a8f74, 9), ao: 0.9 };
    const far = Math.hypot(x, z),
      k = (swell(x, z, 60, 3) + 1) / 2;
    // The east bank under the mill is under its lint as well; the west is woods and rough grass.
    if (x > 200 && z < 290 && far < 760) {
      const drift = Math.max(0, Math.min(1, (x - 275) / 170 + Math.max(0, z - 108) / 145 + (k - 0.4) * 0.75));
      return { tex: 'lint', tint: mix(0xe2d9cb, mix(0x778759, 0xb4a668, k), drift), uv: 14 };
    }
    return grass(mix(mix(0x93a852, 0xb8a85e, k), 0x9db27c, Math.min(1, far / 2600)), far > 700 ? 40 : 14);
  });
  yield;
  // North: nothing has been woven there yet.
  const back = [0, 14, 40, 90, 170, 300, 520, 900, 1500, 2500, 4000],
    nx = xs.filter((x) => x <= -112 || x >= 126 || x % 40 === 24 || x === -36);
  b.net(nx.length, back.length, (i, j) => {
    const x = nx[i],
      z = edge(x) - back[j];
    return [x, j ? ground(x, z) : rim(x), z];
  }, (_i, j, [x, , z]) => (j < 3 ? grass(mix(0xb7ab80, 0xd8ccaa, j / 3), 14) : canvas(mix(0xddd0b0, 0xeae2cc, (swell(x, z, 330) + 1) / 2), 60)));
  yield;
}

/** The cultivated shoulder above the cliff. Rows follow the lip round each
 * spur. Leave the brick face of the north wall clear, even at its broken ends. */
function* shoulder(b: Brush) {
  const fields = [0xc2aa61, 0x98a667, 0x889855, 0xb79359, 0xc6b877, 0x7e975d],
    hedge: Mat = { tex: 'mossfelt', tint: 0x576f46 },
    // Height lost below the shoulder, distance inland, and how far the ribs stand proud.
    rows = [[230, 1, 0], [154, 0, 0.8], [91, 0, 1], [62, 5, 0.92], [53, 9, 0.94],
      [41, 13, 0.78], [23, 19, 0.72], [13, 29, 0.66], [6, 45, 0.58], [0, 67, 0.45],
      [0, 96, 0.28], [0, 136, 0.2], [0, 187, 0.12], [0, 254, 0], [0, 350, 0], [0, 480, 0]],
    n = 111,
    at = (i: number, j: number): P3 => {
      const [drop, inland, front] = rows[j],
        u = i * 13 - 727,
        x = u + 9 * swell(u, inland, 37, 2) + 18 * swell(u, inland, 95),
        taper = Math.min(1, Math.max(0, (690 - Math.abs(x)) / 160)),
        clear = Math.min(1, Math.max(0, x < 0 ? (-x - 62) / 38 : (x - 151) / 48)),
        spur = 0.5 + 0.5 * swell(x, inland, 29, 8),
        nose = clear * (11 + 68 * spur * spur),
        z = edge(x) + nose * front - inland + 5 * swell(u, inland, 54, 1),
        y = rim(x) + taper * (24 + 26 * swell(x, z, 81) + 9 * swell(x, z, 29, 3) + 16 * spur - drop * (0.9 + 0.17 * swell(x, z, 21)))
          - (1 - taper) * 100 - (j === 15 ? 100 : 0);
      return [x, y, z];
    };
  b.net(n, rows.length, at, (i, j, [x, , z]) => {
    const fold = swell(x, z, 30, 5);
    if (j < 5) return rock(mix(0x786654, 0xab946b, 0.48 + fold * 0.42), 20);
    const field = fields[(Math.floor(i / 4 + j / 10) * 7 + Math.floor(j / 2) * 5) % fields.length];
    return grass(mix(0x7a8854, field, j < 7 ? 0.26 : 0.77 + 0.19 * fold), 24);
  });
  yield;
  for (let i = 10; i < n - 9; i += 4) {
    const j = 7 + i % 5;
    for (let h = 0; h < 3; h++) {
      const p = at(i + h, j), q = at(i + h + 1, j);
      b.beam(p, q, 2.6, 3, hedge);
      if ((i + h) % 3) {
        const [x, y, z] = p, height = 7 + (i * 5 + h * 7) % 10;
        b.tube([x, y - 1, z], [x, y + height * 0.5, z], 0.55, 0.38, 4, oak);
        b.lathe(x, z, [[y + height * 0.26, 1], [y + height * 0.47, height * 0.33], [y + height * 0.73, height * 0.29], [y + height, 0.4]], 5, hedge, i, 0.87);
      }
    }
  }
  yield;
}

/** The north cliff, in beds like a pile of heavy cloth, with a goat track across it. */
function* cliff(b: Brush) {
  const xs: number[] = [];
  for (let x = -700; x <= 760; x += Math.abs(x) < 330 ? 15 : 40) xs.push(x);
  // And on to both ends of the land, lower and lower: where it stopped there was a slit in the ground as far as the horizon.
  xs.unshift(-4200, -3000, -2100, -1500, -1100, -840);
  xs.push(860, 1150, 1600, 2300, 3200, 4200);
  // Beds: each stands back from the one below and hangs over it a little.
  const n = 9,
    prof: [t: number, back: number][] = [[0, 0]];
  for (let k = 0; k < n; k++) prof.push([(k + 0.86) / n, (k + 0.12) / n], [(k + 1) / n, (k + 1) / n]);
  b.net(xs.length, prof.length + 1, (i, j) => {
    const x = xs[i];
    // And in under the grass at the top.
    if (j === prof.length) return [x, rim(x) - 0.8, edge(x) - 16];
    const [t, back] = prof[j],
      low = Math.min(ground(x, foot(x)), LAKE + 30) - 14,
      high = rim(x),
      k = Math.floor((j + 1) / 2),
      y = low + (high - low) * (t + (j && j < prof.length - 1 ? 0.018 * swell(x, k * 90, 60, k) : 0));
    return [x, y, foot(x) + (edge(x) - foot(x)) * back + (j < prof.length - 1 ? 4.5 * swell(x, k * 60, 17, k * 2) : 0)];
  }, (i, j, [x, y]) => (j % 2 ? rock(mix(0xd6bd8e, 0xb39a78, ((i * 7 + j * 5) % 9) / 9), 18) : grass(mix(0x9cab58, 0xc9b880, y / 150 + 0.4 * swell(x, y, 40)), 12)));
  yield;
}

/**
 * Behind the wood on the west slope: fields in all the colours of a quilt, and hedges along their seams. In the middle they lie close; outwards there
 * are fewer, and halves and quarters of them, and grass comes into their colours, until only hedges go on, and copses. A lane comes out of the wood
 * and goes off between the hills.
 */
function* fields(b: Brush) {
  const cloth = [0xc4ac5c, 0x86a052, 0xb98a54, 0x6f9054, 0xd4c284, 0x9a7850, 0x9ab06a],
    hedge: Mat = { tex: 'mossfelt', tint: 0x64803f },
    // Their corners, in fields from the north-east one: no seam is straight for longer than two of them.
    at = (u: number, v: number, up = 1.4): P3 => {
      const [a, c] = [u * 58, v * 58],
        x = -372 - a - 21 * swell(a, c, 88, 2) - 7 * swell(a, c, 37, 5),
        z = 190 - c + 19 * swell(a, c, 96, 6) + 6 * swell(a, c, 41, 1);
      return [x, ground(x, z) + up, z];
    },
    turf = (x: number, z: number) => mix(mix(0x93a852, 0xb8a85e, (swell(x, z, 60, 3) + 1) / 2), 0x9db27c, Math.min(1, Math.hypot(x, z) / 2600)),
    /** 1 in the middle of them, 0 where the last one lies. */
    deep = (u: number, v: number) => Math.min(1, Math.max(0, 1.12 - Math.hypot((u - 4.9) / 4.9, (v - 2.9) / 3.9) + 0.26 * swell(u * 58, v * 58, 47, 3)) * 1.9),
    // The lane, in the same measure.
    lane: [number, number][] = [[-0.9, 3.7], [0, 3.5], [0.8, 3.05], [1.7, 2.95], [2.6, 3.3], [3.4, 3.25], [4.1, 2.75], [5, 2.6], [5.9, 2.9], [6.8, 2.8], [7.7, 2.2], [8.6, 1.9], [9.6, 2], [10.6, 2.3]],
    off = (u: number, v: number) => Math.min(...lane.map(([a, c]) => Math.hypot(a - u, c - v))),
    north = (p: P3) => p[2] < edge(p[0]) + 16,
    copse = (u: number, v: number, n: number, h: number) => {
      for (let k = 0; k < n; k++) {
        const p = at(u + b.pick(-0.3, 0.3), v + b.pick(-0.3, 0.3), -3);
        if (!north(p)) tree(b, p[0], p[1], p[2], b.pick(h * 0.6, h), 5, 4);
      }
    };
  // The folds of the wood lie over whatever would be nearer than the first of them.
  for (let i = 0; i < 11; i++) {
    for (let j = -1; j < 7; j++) {
      const d = deep(i + 0.5, j + 0.5),
        tint = cloth[(((i * 3 + j * 5 + ((i * j) % 4)) % cloth.length) + cloth.length) % cloth.length],
        // How it was divided, and what of it is still ploughed.
        across = b.rand() < 0.5,
        gone = Array.from({ length: 4 }, () => b.rand());
      if (d > 0.04)
        for (const [n, [u, v]] of [[0, 0], [0.5, 0], [0, 0.5], [0.5, 0.5]].entries()) {
          const [U, V] = [i + u, j + v],
            e = deep(U + 0.25, V + 0.25),
            half = across ? n >> 1 : n & 1;
          // Near the rim whole halves are missing first, and then a corner of what is left.
          if (e < 0.5 && (gone[half] > e * 2.1 || gone[2 + (n % 2)] > 0.35 + e * 1.5)) continue;
          const [s0, s1, t0, t1] = [u ? 0 : 0.03, u ? 0.47 : 0.5, v ? 0 : 0.03, v ? 0.47 : 0.5],
            q = [at(U + s0, V + t0), at(U + s0, V + t1), at(U + s1, V + t1), at(U + s1, V + t0)];
          if (q.some(north)) continue;
          b.quad(q[0], q[1], q[2], q[3], { tex: 'plain', tint: mix(turf(q[0][0], q[0][2]), tint, 0.3 + 0.7 * Math.min(1, e * 1.5)), uv: 12 });
        }
      // A hedge along some of the seams, and here and there a tree that was left in it. They go on a little further than what they were planted round.
      const [p, q] = (i + j) % 2 ? [at(i, j), at(i + 1, j)] : [at(i, j), at(i, j + 1)];
      if (north(p) || north(q)) continue;
      if (d > 0.04 ? (i + 1 + (j + 1) * 2) % 3 : b.rand() < 0.3) {
        const m = (i + j) % 2 ? at(i + 0.5, j) : at(i, j + 0.5),
          short = d < 0.3 && b.rand() < 0.6;
        b.beam(p, m, 3, 5, hedge);
        if (!short) b.beam(m, q, 3, 5, hedge);
        for (let k = 0; k < 2; k++) {
          const t = b.rand() * (short ? 0.5 : 1),
            [r, s, w] = t < 0.5 ? [p, m, t * 2] : [m, q, t * 2 - 1];
          tree(b, r[0] + (s[0] - r[0]) * w, r[1] - 3, r[2] + (s[2] - r[2]) * w, b.pick(12, 24), 5, 4);
        }
      } else if (d < 0.3 && b.rand() < 0.36 && off(i + 0.5, j + 0.5) > 0.6) copse(i + 0.5, j + 0.5, 4, 22);
    }
    if (i % 3 === 2) yield;
  }
  // The wood comes down to the first of them on both sides of the lane.
  for (const [u, v] of [[0.1, -0.5], [0, 0.3], [0.5, 0.7], [0.1, 1.2], [-0.1, 1.9], [0.4, 2.3], [0.1, 4.2], [0.5, 4.7], [0.1, 5.2], [0.9, 5.7], [-0.7, 3.4], [-0.6, 4]]) if (deep(u + 0.2, v) < 0.6) copse(u, v, 5, 21);
  const track = lane.flatMap(([a, c], n) => {
    const next = lane[n + 1];
    return next ? [[a, c], [(a + next[0]) / 2, (c + next[1]) / 2 + 0.05 * Math.sin(n * 2.1)]] : [[a, c]];
  });
  b.net(track.length, 2, (i, j) => {
    const [a, c] = [track[Math.max(0, i - 1)], track[Math.min(track.length - 1, i + 1)]],
      l = Math.hypot(c[0] - a[0], c[1] - a[1]),
      // It comes out from under the trees, and is gone before it is over.
      w = (0.5 - j) * 0.14 * Math.min(1, 0.15 + i * 0.4, 0.15 + (track.length - 1 - i) * 0.4);
    return at(track[i][0] - ((c[1] - a[1]) / l) * w, track[i][1] + ((c[0] - a[0]) / l) * w, 3.9);
  }, () => ({ tex: 'plain', tint: 0xd4c284, uv: 12 }));
  yield;
}

/** The Downs. Nobody says what they are, but look at their ends. */
function* hills(b: Brush) {
  const run = [0, 0.012, 0.03, 0.06, 0.12, 0.24, 0.42, 0.6, 0.78, 0.88, 0.94, 0.97, 0.988, 1],
    fat = [0.02, 0.42, 0.72, 0.92, 1, 1, 1, 1, 1, 1, 0.92, 0.72, 0.42, 0.02],
    // Those in the west are seen from above and from the side, against the sky: older, and slumped at both ends.
    slack = [0, 0.03, 0.08, 0.15, 0.24, 0.35, 0.46, 0.57, 0.68, 0.78, 0.86, 0.93, 0.975, 1],
    band = [0xb5654a, 0xc9a35e, 0x7a8a72, 0xb87a5c, 0x8f7f9a, 0xc2a878];
  for (const [n, d] of [...downs, ...west].entries()) {
    const [ax, az] = d.a,
      [bx, bz] = d.b,
      // West to east, so that it is seen from above.
      [x0, z0, x1, z1] = ax < bx ? [ax, az, bx, bz] : [bx, bz, ax, az],
      l = Math.hypot(x1 - x0, z1 - z0),
      nx = -(z1 - z0) / l,
      nz = (x1 - x0) / l,
      steps = d.row < 5 ? 8 : 6,
      old = Math.min(1, d.row / 3.2),
      hue = band[(n * 5) % band.length],
      low = n >= downs.length,
      at = low ? slack : run,
      full = low ? slack.map((t) => 0.02 + 0.98 * Math.sin(Math.PI * t ** (0.8 + (n % 3) * 0.25)) ** 0.8) : fat;
    b.net(run.length, steps + 1, (i, j) => {
      const g = (j / steps) * Math.PI,
        x = x0 + (x1 - x0) * at[i],
        z = z0 + (z1 - z0) * at[i],
        q = Math.cos(g) * d.r * (0.35 + 0.65 * full[i]),
        px = x + nx * q,
        pz = z + nz * q;
      const crest = low ? 0.92 + 0.38 * swell(px, pz, d.r * 0.8, n) : 1 + 0.035 * swell(px, pz, d.r * 0.9, n);
      return [px, ground(px, pz) - 3 + Math.sin(g) ** (low ? 1.72 : 1) * d.h * full[i] * crest, pz];
    }, (i, j) => {
      const end = !low && (i < 5 || i > run.length - 5),
        stripe = end ? (i % 2 ? 0.5 : 0.18) : i === 5 || i === run.length - 5 ? 0.6 : ((i * 3 + n) % 4) / 14 + 0.1,
        green = mix(0x9aae58, 0x8fae78, old);
      return { tex: d.row < 3 ? 'turf' : 'plain', tint: mix(green, end && i % 2 ? 0xc9a35e : hue, stripe * (1 - old * 0.86)), uv: 26 + d.row * 12, ao: j === 1 || j === steps ? 0.8 : 1 };
    });
    if (n % 4 === 3) yield;
  }
  yield;
}

/** The west slope: linen folded and stacked until it was a hillside, and then gone to wood. */
function* linen(b: Brush) {
  const rise = 7.4,
    zs: number[] = [];
  for (let z = 213; z >= -205; z -= 15.5) zs.push(z);
  // Where the slope reaches a height, from the water inwards. Both ends of every fold go into the ground.
  const reach = (y: number, z: number) => {
    let a = -96,
      c = -330;
    for (let i = 0; i < 14; i++) {
      const m = (a + c) / 2;
      if (ground(m, z) < y) a = m;
      else c = m;
    }
    return a - (z > 190 || z < -192 ? 9 : 0);
  };
  const cloths = [0xe6d4a8, 0xa9c0c4, 0xd8ae8c, 0xccba78, 0x92a6c0, 0xd09078, 0xeee0c0, 0x94ac92];
  for (let n = 0; n < 20; n++) {
    const y = LAKE - 6 + n * rise,
      line = zs.map((z) => reach(y + 3, z) + 3.4 * swell(z, n * 37, 19, n)),
      next = zs.map((z) => reach(y + rise + 3, z) + 3.4 * swell(z, n * 37 + 37, 19, n + 1)),
      moss = Math.min(1, Math.max(0, (n - 3) / 14));
    // Looking west at it, north is to the right.
    b.net(zs.length, 5, (i, j) => {
      const x = line[i];
      return [[x - 0.6, y - 1, zs[i]], [x + 1.4, y + rise * 0.3, zs[i]], [x + 1.1, y + rise * 0.72, zs[i]], [x - 1.4, y + rise, zs[i]], [Math.min(x - 2, next[i] + 0.2), y + rise + 0.2, zs[i]]][j] as P3;
    }, (i, j) => {
      const c = cloths[(n * 3 + Math.floor((i + n * 2) / 4)) % cloths.length];
      if (j === 4) return grass(mix(0x9aa468, 0x8aa04e, moss), 10);
      return { tex: 'folded', tint: mix(c, 0x8aa056, moss * 0.4), uv: 8, ao: j === 1 ? 0.55 : j === 3 ? 1 : 0.85 };
    });
    // The front of the seventh fold is cut away inside the Mushroom Beds.
    // Plant behind that cut, so the tree stays with its patch of ground.
    const plant = (x: number, z: number, h: number) =>
      tree(b, x, y + rise, n === 6 && z >= 11.5 && z < 18 ? z + 7 : z, h);
    // Trees made of the same stuff, on every fold that has light.
    if (n > 1)
      for (let i = 0; i < zs.length - 1; i++) {
        if (b.rand() > 0.3 + 0.24 * swell(line[i], zs[i], 34, 7) + n * 0.016) continue;
        const z = zs[i] - b.rand() * 15,
          x = (line[i] + next[i]) / 2 - 1;
        plant(x, z, b.pick(7, 13) + n * 0.25);
        if (b.rand() < 0.5) plant(x - 1, z + b.pick(4, 7), b.pick(5, 9) + n * 0.2);
      }
    yield;
  }
  // Over the last fold the hill begins.
  const y = LAKE - 6 + 20 * rise;
  b.net(zs.length, 3, (i, j) => {
    const x = reach(y + 3, zs[i]) + 3.4 * swell(zs[i], 740, 19, 20),
      far = x - 26;
    return j ? (j === 1 ? [x - 9, Math.max(y, ground(x - 9, zs[i]) + 0.6), zs[i]] : [far, ground(far, zs[i]) - 1, zs[i]]) : [x + 0.4, y - 1, zs[i]];
  }, () => grass(0x8aa04e, 12));
  yield;
}
const leaves = [0x7f9448, 0xa89a4c, 0x5f8048, 0x8aa050, 0xc07840, 0xc4a050, 0x6f8a50];
/** Felt, stitched into something like a tree. `root`: how far down it goes, for the far land is drawn in big pieces and lies up to three metres lower than `ground` says. */
export function tree(b: Brush, x: number, y: number, z: number, h: number, sides = 5, root = 1) {
  const tint = leaves[Math.floor(b.rand() * leaves.length)],
    lean = b.pick(-0.6, 0.6),
    turn = b.rand() * 6,
    squat = b.pick(0.8, 1.2),
    from = b.index.n;
  // Between two corners of a field the hill may rise over it altogether.
  if (root > 1 && y + h < ground(x, z) - 4) return;
  b.tube([x, y - root, z], [x + lean, y + h * 0.5, z], h * 0.045, h * 0.03, 3, { tex: 'wetwood', tint: 0x7d6a55 });
  b.lathe(x + lean, z, [[y + h * 0.26, h * 0.12], [y + h * 0.44, h * 0.35], [y + h * 0.74, h * 0.34], [y + h, h * 0.06]], sides, { tex: 'mossfelt', tint, uv: 5, thin: 0.6 }, turn, squat);
  b.things.push([from, b.index.n]);
}

/** One wall of a brick mass: piers, courses, and a window in every bay of every floor. */
function wall(b: Brush, w: Mass, side: 'w' | 's' | 'n' | 'e') {
  const [lo, hi] = [w.lo, w.hi],
    y0 = Math.max(lo[1], LAKE - 3),
    y1 = hi[1],
    ew = side === 'e' || side === 'w',
    a0 = ew ? lo[2] : lo[0],
    a1 = ew ? hi[2] : hi[0],
    plane = { w: lo[0], e: hi[0], n: lo[2], s: hi[2] }[side],
    out = side === 'w' || side === 'n' ? -1 : 1,
    yaw = { s: 0, e: Math.PI / 2, n: Math.PI, w: -Math.PI / 2 }[side],
    n = Math.max(1, Math.round((a1 - a0) / 8)),
    bay = (a1 - a0) / n,
    floors = w.front === 'arches' ? 1 : Math.max(1, Math.round((y1 - y0) / 9)),
    storey = (y1 - y0) / floors,
    put = (a: number, y: number, p: number, half: number, h: number, deep: number, m: Mat, faces: string) => (ew ? b.box(Math.min(p, p + out * deep), y, a - half, Math.max(p, p + out * deep), y + h, a + half, m, faces) : b.box(a - half, y, Math.min(p, p + out * deep), a + half, y + h, Math.max(p, p + out * deep), m, faces)),
    around = ew ? `${side}ns` : `${side}ew`;
  b.box(lo[0], y0, lo[2], hi[0], y1, hi[2], brick, side);
  if (w.front === 'plain') return;
  for (let i = 0; i <= n; i++) put(a0 + i * bay, y0, plane, 0.75, y1 - y0 + (i % 2 ? 0 : 1.2), 0.9, { ...brick, tint: 0xc49c80 }, around + 't');
  for (let f = 1; f <= floors; f += 2) put((a0 + a1) / 2, y0 + f * storey - 0.9, plane, (a1 - a0) / 2, 0.8, 0.6, coping, side + 'tb');
  for (let f = 0; f < floors; f++)
    for (let i = 0; i < n; i++) {
      const a = a0 + (i + 0.5) * bay,
        r = b.rand(),
        x = ew ? plane : a,
        z = ew ? a : plane;
      if (w.front === 'arches') {
        // Drains and cellar mouths, and under each what has run out of it.
        const hot = r < (w.red ?? 0);
        b.pane(x, y0 + 1, z, yaw, 4.2, 5.6, { tex: 'lancet', tint: hot ? 0xff8a4a : 0x2a2624, glow: hot ? 0.75 : 0 }, undefined, 0.1);
        if (i % 2) b.pane(x, y0 - 3, z, yaw, 1.6, 4.6, { tex: 'plaster', tint: [0xa8402e, 0x3f5f8c, 0xc9a23c][(i >> 1) % 3] }, undefined, 0.16);
        continue;
      }
      if (r > 0.93) continue;
      const fire = r < (w.red ?? 0) * (1 - f / floors) * 1.5;
      b.pane(x, y0 + f * storey + storey * 0.2, z, yaw, Math.min(3.4, bay * 0.45), storey * 0.58, { tex: 'window', tint: fire ? 0xff8444 : r > 0.75 ? 0x3a3532 : 0xb8b9a8, glow: fire ? 0.85 : 0, ao: 0.9 }, undefined, 0.1);
      if (fire && r < 0.06) b.light(x + (ew ? out : 0), y0 + f * storey + storey * 0.5, z + (ew ? 0 : out), 6, 0xff6a30, 0.4);
    }
}

function* brickwork(b: Brush) {
  for (const w of works) {
    for (const s of 'wsn' as unknown as ('w' | 's' | 'n')[]) wall(b, w, s);
    if (w.hi[0] < 120) wall(b, w, 'e');
    const [lo, hi] = [w.lo, w.hi],
      lid: Mat = w.top === 'yard' ? { tex: 'setts', tint: 0xb8aa92, uv: 5 } : w.top === 'lint' ? { tex: 'lint', tint: 0xeae4dc, uv: 10 } : grass(0x9ca06e);
    b.box(lo[0], lo[1], lo[2], hi[0], hi[1], hi[2], lid, 't');
    yield;
  }
  // Roofs and sheds on the vats' terrace, and washing lines of finished colour between them.
  const shed: Mat = { tex: 'shingle', tint: 0x9a7466 };
  for (const [x, z, w, d, y, h] of [[108, -24, 12, 18, -129, 7], [110, 8, 14, 20, -129, 9], [106, 32, 10, 12, -129, 6], [138, -34, 16, 12, -100, 8], [136, 24, 14, 16, -100, 9], [140, 108, 12, 14, -58, 7], [250, 84, 12, 14, -51, 6]]) {
    const from = b.index.n;
    b.box(x - w / 2, y, z - d / 2, x + w / 2, y + h, z + d / 2, { ...brick, tint: 0xa98a78 }, 'nsew');
    b.roof(x - w / 2, z - d / 2, x + w / 2, z + d / 2, y + h, 4.4, shed, { ...brick, tint: 0xa98a78 });
    b.pane(x - w / 2, y + 1.6, z, -Math.PI / 2, 2, 3, { tex: 'window', tint: 0xffa860, glow: 0.8 });
    b.things.push([from, b.index.n]);
  }
  yield;
  for (const [z, y] of [[-8, -112], [18, -110], [42, -113]] as const) {
    b.rope([92, y, z], [122, y + 3, z + 4], 0.12, { tex: 'twist', tint: 0xa08a70 }, 2);
    for (let i = 0; i < 5; i++) b.pane(97 + i * 5, y - 7.6 - (i === 2 ? 1 : 0), z + 1.4 + i * 0.6, 0, 3.6, 7, { tex: 'weave', tint: [0xa8402e, 0x35588c, 0xc9a23c, 0xb8553a, 0x4f7a6a][(i + z) % 5 < 0 ? 0 : (i + z) % 5], uv: 4, thin: 1 }, undefined, 0);
    for (let i = 0; i < 5; i++) b.pane(97 + i * 5, y - 7.6 - (i === 2 ? 1 : 0), z + 1.4 + i * 0.6, Math.PI, 3.6, 7, { tex: 'weave', tint: [0xa8402e, 0x35588c, 0xc9a23c, 0xb8553a, 0x4f7a6a][(i + z) % 5 < 0 ? 0 : (i + z) % 5], uv: 4, thin: 1 }, undefined, 0);
  }
  for (const c of chimneys) {
    const m: Mat = { ...brick, tint: 0xb4876c },
      t = c.y1 - c.y0,
      from = b.index.n;
    if (c.square) {
      b.box(c.x - c.r, c.y0, c.z - c.r, c.x + c.r, c.y1, c.z + c.r, m, 'nsewt');
      b.box(c.x - c.r - 0.3, c.y1 - 1.2, c.z - c.r - 0.3, c.x + c.r + 0.3, c.y1 - 0.5, c.z + c.r + 0.3, coping);
    } else b.lathe(c.x, c.z, [[c.y0, c.r], [c.y0 + t * 0.12, c.r * 0.94], [c.y1 - t * 0.09, c.r * 0.66], [c.y1 - t * 0.08, c.r * 0.86], [c.y1 - t * 0.03, c.r * 0.86], [c.y1, c.r * 0.7], [c.y1, c.r * 0.3]], 9, m);
    b.things.push([from, b.index.n]);
    if (c.out === 'red') b.light(c.x, c.y1 + 2, c.z, 9, 0xff7038, 0.7);
    if (c.out) b.smoke.push([c.x, c.y1, c.z]);
  }
  yield;
}

/** What stands of the mill that was round it all. */
function* remains(b: Brush) {
  const old: Mat = { tex: 'ruinbrick', tint: 0xc7ab92, uv: 6 },
    ivy = grass(0x7f8b58, 6);
  /** An arch between two piers: its underside and both its faces. */
  const arch = (p: P3, q: P3, y: number, wide: number, thick: number) => {
    const n = 7,
      dx = q[0] - p[0],
      dz = q[2] - p[2],
      l = Math.hypot(dx, dz),
      sx = (-dz / l) * (thick / 2),
      sz = (dx / l) * (thick / 2),
      span = l - wide,
      up = span * 0.42;
    for (let i = 0; i < n; i++) {
      const at = (k: number, lift: number, s: number): P3 => {
        const t = k / n,
          u = (wide / 2 + span * t) / l;
        return [p[0] + dx * u + sx * s, lift < 0 ? y + up + 2.2 : y + Math.sin(Math.PI * t) ** 0.7 * up, p[2] + dz * u + sz * s];
      };
      b.quad(at(i, 0, 1), at(i + 1, 0, 1), at(i + 1, -1, 1), at(i, -1, 1), old);
      b.quad(at(i + 1, 0, -1), at(i, 0, -1), at(i, -1, -1), at(i + 1, -1, -1), old);
      b.quad(at(i + 1, 0, 1), at(i, 0, 1), at(i, 0, -1), at(i + 1, 0, -1), { ...old, ao: 0.6 });
      b.quad(at(i, -1, 1), at(i + 1, -1, 1), at(i + 1, -1, -1), at(i, -1, -1), ivy);
    }
  };
  for (const r of ruins)
    r.at.forEach(([x, z], i) => {
      const w = r.wide / 2,
        y1 = r.y1[i],
        from = b.index.n;
      b.box(x - w, r.y0, z - w, x + w, y1, z + w, old, 'nsew');
      b.box(x - w - 0.4, y1 - 1.6, z - w - 0.4, x + w + 0.4, y1, z + w + 0.4, r.wide > 8 ? coping : ivy);
      for (let y = Math.ceil(r.y0 / 20) * 20; y < y1 - 6; y += 20) b.box(x - w - 0.3, y, z - w - 0.3, x + w + 0.3, y + 0.9, z + w + 0.3, coping, 'nsewtb');
      const next = r.at[i + 1];
      // As many rows of arches as both piers are still high enough for.
      if (next) for (let y = -118; y < Math.min(y1, r.y1[i + 1]) - 12; y += 27) arch([x, 0, z], [next[0], 0, next[1]], y, r.wide, r.wide * 0.6);
      b.things.push([from, b.index.n]);
    });
  yield;
  // Walls with nothing behind them.
  for (const w of walls) {
    const n = w.up.length,
      yaw = Math.atan2(-(w.b[1] - w.a[1]), w.b[0] - w.a[0]),
      bay = Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]) / n;
    b.at(w.a[0], w.y, w.a[1], yaw, () => {
      w.up.forEach((h, i) => {
        const x = i * bay;
        b.box(x - 1, -6, -0.9, x + 1, Math.max(h, w.up[i - 1] ?? 0), 0.9, old, 'nsewt', ivy);
        for (let y = -6, f = 0; y < h; y += 9, f++) {
          // Under the sill, and over the head of the window if that much is left.
          b.box(x + 1, y, -0.6, x + bay - 1, Math.min(h, y + (f ? 2.4 : 7.6)), 0.6, old, 'nst', ivy);
          if (h > y + 8.6) b.box(x + 1, y + 7.4, -0.6, x + bay - 1, Math.min(h, y + 9), 0.6, old, 'nsb');
        }
      });
      const h = w.up[n - 1];
      b.box(n * bay - 1, -6, -0.9, n * bay + 1, h * 0.7, 0.9, old, 'nsewt', ivy);
    });
  }
  yield;
  // The old road down the west bank.
  {
    const { path, half, gone, house } = viaduct,
      spans = path.length - 1,
      at = (i: number) => path[i],
      /** Which way it runs over a pier, or along the span after it. */
      turn = (i: number, j = i) => {
        const p = path[Math.max(0, j === i ? i - 1 : i)],
          q = path[Math.min(spans, j === i ? i + 1 : j)];
        return Math.atan2(-(q[2] - p[2]), q[0] - p[0]);
      },
      deck: Mat = { tex: 'setts', tint: 0xb8aa8c, uv: 5 };
    for (let i = 0; i <= spans; i++) {
      const [x, y, z] = at(i),
        foot = Math.max(-152, ground(x, z)) - 4,
        yaw = turn(i);
      b.at(x, 0, z, yaw, () => {
        b.box(-2.2, foot, -half, 2.2, y - 0.6, half, old, 'nsew');
        for (let k = Math.ceil(foot / 18) * 18; k < y - 8; k += 18) b.box(-2.6, k, -half - 0.4, 2.6, k + 1, half + 0.4, coping, 'nsewtb');
        // Refuges over every pier, where one stood aside for carts.
        b.box(-2.8, y - 1.6, -half - 0.8, 2.8, y, half + 0.8, coping, 'nsewb', deck);
        for (const s of [-1, 1]) b.box(-2.8, y, s * (half + 0.5) - 0.3, 2.8, y + 1.1, s * (half + 0.5) + 0.3, old, 'nsewt', ivy);
      });
      if (i === spans) break;
      const n = at(i + 1);
      if (y - foot > 66 && n[1] - ground(n[0], n[2]) > 58) arch([x, 0, z], [n[0], 0, n[2]], y - 54, 4.4, half * 1.7);
      if (i === gone) continue;
      arch([x, 0, z], [n[0], 0, n[2]], y - 12.4, 4.4, half * 2);
      const c = (s: number, lift: number, q: P3): P3 => {
        const g = turn(q === n ? i + 1 : i);
        return [q[0] + Math.sin(g) * s, q[1] + lift, q[2] + Math.cos(g) * s];
      };
      b.quad(c(half, 0, at(i)), c(half, 0, n), c(-half, 0, n), c(-half, 0, at(i)), deck);
      b.quad(c(-half, 0, at(i)), c(-half, 0, n), c(half, 0, n), c(half, 0, at(i)), deck);
      for (const s of [-1, 1])
        for (const f of [1, -1]) {
          const o = s * half + f * 0.25,
            [p, q] = f > 0 ? [at(i), n] : [n, at(i)];
          b.quad(c(o, -2.4, p), c(o, -2.4, q), c(o, 1, q), c(o, 1, p), old);
          b.quad(c(o, 1, p), c(o, 1, q), c(o, -2.4, q), c(o, -2.4, p), old);
        }
    }
    yield;
    // Planks on two ropes, where the second span was.
    const [p, q] = [at(gone), at(gone + 1)],
      yaw = turn(gone, gone + 1),
      sag = (t: number): P3 => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t - Math.sin(Math.PI * t) * 3.4, p[2] + (q[2] - p[2]) * t];
    for (let k = 1; k < 24; k++) {
      if (k === 9 || k === 10 || k === 17) continue;
      const o = sag(k / 24);
      b.at(o[0], o[1], o[2], yaw, () => b.box(-0.36, -0.1, -1, 0.36, 0, 1, { tex: 'plank', tint: 0xb09a78 }, 'nsewtb'));
    }
    for (const s of [-1, 1]) {
      const side = (o: P3, up: number): P3 => [o[0] + Math.sin(yaw) * s, o[1] + up, o[2] + Math.cos(yaw) * s];
      b.rope(side(p, 0), side(q, 0), 0.1, { tex: 'twist', tint: 0xa08a68 }, 3.4);
      b.rope(side(p, 1.2), side(q, 1.2), 0.08, { tex: 'twist', tint: 0xa08a68 }, 3.4);
    }
    // The toll house over the fourth pier. Nobody has paid there since the span fell, but the lamp is lit.
    const [hx, hy, hz] = at(house);
    b.at(hx, hy, hz, turn(house), () => {
      const m: Mat = { tex: 'plaster', tint: 0xdfd0ae };
      b.box(-2.6, -3, half + 0.4, 2.6, 4.2, half + 4.6, m, 'nsew');
      b.beam([-2.4, -7, half], [-2.4, -3, half + 4.2], 0.5, 0.5, oak);
      b.beam([2.4, -7, half], [2.4, -3, half + 4.2], 0.5, 0.5, oak);
      b.box(-2.7, -3.4, half, 2.7, -3, half + 4.7, oak, 'nsewb');
      b.roof(-2.6, half + 0.4, 2.6, half + 4.6, 4.2, 3.2, { tex: 'shingle', tint: 0x9a6a50 }, m, 'x', 0.6);
      b.pane(0.9, 0.8, half + 4.6, 0, 1.2, 1.6, { tex: 'window', tint: 0xffc67a, glow: 1 });
      b.pane(-1.2, 0.8, half + 4.6, 0, 1.2, 1.6, { tex: 'window', tint: 0xffc67a, glow: 1 });
      b.light(0, 1.6, half + 5.4, 4.5, 0xffb45c, 0.8);
      b.box(1.2, 6, half + 1.6, 2.2, 9, half + 2.6, brick, 'nsewt');
    });
    b.smoke.push([hx + 1.7, hy + 9, hz + 4]);
    const [lx, ly, lz] = at(0);
    b.tube([lx, ly, lz + 2], [lx, ly + 3, lz + 2], 0.12, 0.12, 3, oak);
    b.light(lx, ly + 3, lz + 2, 3.4, 0xffb45c, 0.9);
  }
  yield;
  // The north wall: bay by bay, a pier and between them brick with a tall window in it, cut off where it has come down.
  const { z, x, bay, top, y0 } = northWall;
  for (let i = 0; i < top.length; i++) {
    const px = x[0] + i * bay,
      h = top[i];
    b.box(px - 1.4, y0, z, px + 1.4, h, z + 1.4, { ...brick, tint: 0xbf9c82 }, 'sewt');
    if (i === top.length - 1) break;
    const h1 = Math.min(h, top[i + 1]) - 3 - b.rand() * 5;
    b.box(px + 1.4, y0, z - 3, px + bay - 1.4, h1, z + 0.4, old, 'st', ivy);
    for (let y = -126; y < h1 - 26; y += 36)
      for (const [w, dy, tall, m] of [[5.4, 0, 27, { ...coping }], [4.4, 0.8, 25, { tex: 'window', tint: 0x6b6a5e }]] as [number, number, number, Mat][])
        b.pane(px + bay / 2, y + dy, z + 0.4, 0, w, tall, m, m.tex === 'window' ? [[0, 0], [2, 0], [2, 6], [0, 6]] : undefined, w > 5 ? 0.08 : 0.16);
    if (i % 4 === 3) yield;
  }
  yield;
}

/** Signs that somebody could go there: a track up the cliff, a jetty with a lamp, a boat, a house on the hill with its window lit, walls between fields. */
function* walkers(b: Brush) {
  const path: Mat = { tex: 'roughway', tint: 0xe4d6b4, uv: 5 },
    wood: Mat = { tex: 'wetwood', tint: 0x9a8a70 };
  const strip = (pts: P3[], w: number, m: Mat) => {
    for (let i = 1; i < pts.length; i++) {
      const [p, q] = [pts[i - 1], pts[i]],
        l = Math.hypot(q[0] - p[0], q[2] - p[2]) || 1,
        sx = (-(q[2] - p[2]) / l) * w,
        sz = ((q[0] - p[0]) / l) * w;
      b.quad([p[0] + sx, p[1], p[2] + sz], [q[0] + sx, q[1], q[2] + sz], [q[0] - sx, q[1], q[2] - sz], [p[0] - sx, p[1], p[2] - sz], m);
      b.quad([p[0] - sx, p[1], p[2] - sz], [q[0] - sx, q[1], q[2] - sz], [q[0] + sx, q[1], q[2] + sz], [p[0] + sx, p[1], p[2] + sz], m);
    }
  };
  // Over the plain and up the nearest Downs, beside the river.
  const road: P3[] = [];
  for (let z = 262; z < 1300; z += 34) {
    const x = river(z) - 40 - z * 0.03 + 9 * Math.sin(z / 47);
    road.push([x, ground(x, z) + 1.2, z]);
  }
  strip(road, 2.6, path);
  yield;
  // The jetty on the west shore, for the market.
  b.box(-122, -134.2, 92, -98, -133.6, 95.4, wood);
  for (const x of [-120, -112, -104, -99]) for (const z of [92.2, 95.2]) b.box(x - 0.3, -146, z - 0.3, x + 0.3, -131.6, z + 0.3, wood, 'nsewt');
  b.light(-99, -129.6, 95.2, 4, 0xffb45c, 0.9);
  b.tube([-99, -133.6, 95.2], [-99, -129.6, 95.2], 0.12, 0.12, 3, oak);
  // A boat, tied to it.
  b.at(-94, LAKE + 0.4, 99, 0.5, () => {
    const m: Mat = { tex: 'plank', tint: 0x8c6f54 };
    b.quad([-1.5, 0, 4], [1.5, 0, 4], [1.8, 1.4, 5], [-1.8, 1.4, 5], m);
    for (const s of [-1, 1]) {
      const c: [P3, P3, P3, P3] = [[s * 1.5, 0, 4], [s * 0.2, 0, -5], [s * 0.3, 1.7, -6], [s * 1.8, 1.4, 5]];
      if (s > 0) b.quad(...c, m);
      else b.quad(c[1], c[0], c[3], c[2], m);
    }
    b.quad([-1.5, 0.5, 4], [1.5, 0.5, 4], [0.2, 0.5, -5], [-0.2, 0.5, -5], m);
  });
  // A house on the west hill and one among the Downs. Both have the lamp lit.
  for (const [x, z, yaw] of [[-352, 60, Math.PI / 2], [-96, 440, Math.PI], [392, 90, -Math.PI / 2]]) {
    const y = ground(x, z) + (z > 400 ? 40 : 0);
    if (z > 400) continue;
    b.at(x, y - 1, z, yaw, () => {
      const m: Mat = { tex: 'plaster', tint: 0xe6dabd };
      b.box(-6, 0, -4, 6, 5, 4, m, 'nsew');
      b.roof(-6, -4, 6, 4, 5, 4.4, { tex: 'shingle', tint: 0x8a6a56 }, m, 'x', 0.7);
      b.box(3.4, 6, -0.8, 4.8, 11.4, 0.8, { ...brick }, 'nsewt');
      for (const k of [-3, 2.6]) b.pane(k, 1.6, 4, 0, 1.4, 1.8, { tex: 'window', tint: 0xffc67a, glow: 1 });
    });
    b.light(x + Math.sin(yaw) * 5, y + 3, z + Math.cos(yaw) * 5, 5, 0xffb45c, 0.8);
    b.smoke.push([x, y + 11, z]);
    for (let i = 0; i < 5; i++) {
      const tx = x + b.pick(-26, 26),
        tz = z + b.pick(-26, 26);
      if (Math.hypot(tx - x, tz - z) > 11) tree(b, tx, ground(tx, tz), tz, b.pick(9, 15), 5, 4);
    }
  }
  yield;
  // Copses along the tops of both banks, and here and there by the river.
  for (let i = 0; i < 90; i++) {
    const s = i % 3 ? -1 : 1,
      z = b.pick(-190, 520),
      x = z > 250 ? river(z) + s * b.pick(46, 130) : s * b.pick(330, 520),
      y = ground(x, z);
    if (y < LAKE + 4) continue;
    tree(b, x, y, z, b.pick(9, 18), 4, 4);
    if (i % 30 === 29) yield;
  }
  yield;
}
