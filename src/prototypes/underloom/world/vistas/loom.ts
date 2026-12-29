/** The far loom: Posts, beams and joists at their true places, the threads, the reed on its arms, the Roll and the cloth on its way to it. */
import { arms, cloth, comb, greats, members, numeral, warp, type Member } from '../frame';
import { lerp, type Brush, type Mat, type P3 } from './brush';

export const oak: Mat = { tex: 'blackoak', tint: 0x8a7b6c },
  edge: Mat = { tex: 'blackoak', tint: 0xa8957f },
  strap: Mat = { tex: 'girder', tint: 0x77726c },
  white: Mat = { tex: 'numeral', tint: 0xf2eddf };
/** Far members are this much thinner than the real pieces in rooms, so that those always cover them. */
const SLIM = 0.18;
const AX = { x: 0, y: 1, z: 2 } as const;
type Q = [number, number];

function member(b: Brush, m: Member) {
  const a = AX[m.along],
    [u, v] = [0, 1, 2].filter((i) => i !== a),
    flip = (u + 1) % 3 !== v,
    lo = m.min,
    hi = m.max;
  const at = (q: Q, k: number): P3 => {
    const p: P3 = [0, 0, 0];
    p[u] = q[0];
    p[v] = q[1];
    p[a] = k;
    return p;
  };
  const outline = (out: number): Q[] => {
    if (m.round) {
      const R = (hi[u] - lo[u]) / 2 + out,
        n = 12;
      return Array.from({ length: n }, (_, i): Q => [(lo[u] + hi[u]) / 2 + R * Math.cos((i / n) * Math.PI * 2), (lo[v] + hi[v]) / 2 + R * Math.sin((i / n) * Math.PI * 2)]);
    }
    const c = m.sort === 'joist' ? 0 : Math.min(0.9, (hi[u] - lo[u]) * 0.14, (hi[v] - lo[v]) * 0.14),
      [x0, x1, y0, y1] = [lo[u] - out, hi[u] + out, lo[v] - out, hi[v] + out];
    if (!c) return [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
    return [[x0 + c, y0], [x1 - c, y0], [x1, y0 + c], [x1, y1 - c], [x1 - c, y1], [x0 + c, y1], [x0, y1 - c], [x0, y0 + c]];
  };
  const skin = (ring: Q[], k0: number, k1: number, mat: (i: number) => Mat, size: number) => {
    let s = 0;
    ring.forEach((p, i) => {
      const q = ring[(i + 1) % ring.length],
        l = Math.hypot(q[0] - p[0], q[1] - p[1]),
        c = [at(p, k0), at(q, k0), at(q, k1), at(p, k1)],
        t: Q[] = [[s / size, k0 / size], [(s + l) / size, k0 / size], [(s + l) / size, k1 / size], [s / size, k1 / size]];
      if (flip) b.quad(c[1], c[0], c[3], c[2], mat(i), [t[1], t[0], t[3], t[2]]);
      else b.quad(c[0], c[1], c[2], c[3], mat(i), t as [Q, Q, Q, Q]);
      s += l;
    });
  };
  const cap = (ring: Q[], k: number, top: boolean, mat: Mat) => {
    const c = ring.map((q) => at(q, k));
    if (top === flip) c.reverse();
    for (let i = 1; i < c.length - 1; i++) b.tri(c[0], c[i], c[i + 1], mat);
  };
  const ring = outline(-SLIM);
  // A long one in lengths, so that the light can change along it.
  const n = Math.max(1, Math.round((hi[a] - lo[a]) / 60));
  for (let i = 0; i < n; i++) skin(ring, lo[a] + ((hi[a] - lo[a]) * i) / n, lo[a] + ((hi[a] - lo[a]) * (i + 1)) / n, (j) => (!m.round && ring.length > 4 && j % 2 ? edge : oak), 4);
  cap(ring, lo[a], false, edge);
  cap(ring, hi[a], true, edge);
  if (m.sort === 'joist') return;
  const tall = m.sort === 'post' ? 1.6 : 1.2,
    fat = outline(0.1);
  for (let k = Math.ceil((lo[a] - 5) / 10) * 10 + 5; k < hi[a] - 0.5; k += 10) {
    skin(fat, k - tall / 2, k + tall / 2, () => strap, 2);
    if (m.sort === 'post') {
      cap(fat, k - tall / 2, false, strap);
      cap(fat, k + tall / 2, true, strap);
    }
  }
  if (m.sort !== 'post') return;
  const wide = 2.6,
    high = 4.4;
  for (let y = Math.ceil((lo[1] + 2) / 10) * 10; y < hi[1] - 2; y += 10) {
    const digits = String(numeral(y));
    for (const [x, z, yaw] of [[0, 1, 0], [1, 0, Math.PI / 2], [0, -1, Math.PI], [-1, 0, -Math.PI / 2]])
      for (let i = 0; i < digits.length; i++) {
        const c = (i - (digits.length - 1) / 2) * wide,
          d = +digits[i] / 10,
          mx = (lo[0] + hi[0]) / 2,
          mz = (lo[2] + hi[2]) / 2,
          half = (hi[0] - lo[0]) / 2 - SLIM;
        b.pane(mx + x * half + Math.cos(yaw) * c, y - high / 2, mz + z * half - Math.sin(yaw) * c, yaw, wide * 0.92, high, white, [[d, 0], [d + 0.1, 0], [d + 0.1, 1], [d, 1]], 0.05);
      }
  }
}

export function* loom(b: Brush, of: (id: string) => number): Generator<void> {
  for (const m of members) {
    if (m.id === 'roll') continue;
    member(b, m);
    yield;
  }
  // The whip roll turns in two forks, and those stand on the rails. Without them it was a trunk with sawn ends in the sky.
  const whip = members.find((m) => m.id === 'whiproll');
  if (whip) {
    const racks = of('creel.lowracks!');
    const [y, z, r] = [(whip.min[1] + whip.max[1]) / 2, (whip.min[2] + whip.max[2]) / 2, (whip.max[1] - whip.min[1]) / 2];
    for (const [x, s] of [[-91, 1], [61, -1]]) {
      b.tube([x - s * 2, y, z], [x + s * 6, y, z], r - 0.3, r - 0.3, 10, oak);
      for (const d of [-1, 1]) {
        // The south leg of the eastern fork straddles the Turning Stair door.
        // Put away the whole storey between the Racks' floor and roof when
        // looking through the door. Cutting individual faces leaves the back.
        const leg = (h: number) => lerp([x, -25, z + d * 11], [x, y + 3, z + d * 2.4], (h + 25) / (y + 28));
        if (x > 0 && d > 0) {
          b.beam(leg(-25), leg(-8.2), 2.6, 2.6, oak);
          const start = b.index.n;
          b.beam(leg(-8.2), leg(24.2), 2.6, 2.6, oak);
          b.things.push([start, b.index.n]);
          b.beam(leg(24.2), leg(y + 3), 2.6, 2.6, oak);
        } else if (x > 0) {
          // The north one comes down inside the west shelves of the Low Racks. Who stands there sees shelves.
          b.beam(leg(-25), leg(-8.2), 2.6, 2.6, oak);
          b.room = racks;
          b.beam(leg(-8.2), leg(24.2), 2.6, 2.6, oak);
          b.room = 0;
          b.beam(leg(24.2), leg(y + 3), 2.6, 2.6, oak);
        } else b.beam(leg(-25), leg(y + 3), 2.6, 2.6, oak, true);
      }
      if (x > 0) b.room = racks;
      b.beam([x, 14, z - 7], [x, 14, z + 7], 1.6, 2, oak, true);
      b.room = 0;
      b.beam([x, y - r - 1, z - 4], [x, y - r - 1, z + 4], 3.4, 2, strap, true);
    }
  }
  yield;
  yield* great(b);
  yield* threads(b, of('reed.shed'), of('reed.armfoot+'));
  yield* reed(b, of);
  yield* roll(b);
}

/** Each region's great thing. A little thinner than in the rooms, so that theirs covers it. */
function* great(b: Brush) {
  for (const g of greats) {
    const m: Mat = { tex: g.tex as Mat['tex'], tint: g.tint, uv: 2 };
    for (let i = 1; i < g.path.length; i++) {
      const [p, q] = [g.path[i - 1], g.path[i]];
      if (!g.strip) {
        b.tube(p, q, g.r * 0.86, g.r * 0.86, 6, m);
        continue;
      }
      const l = Math.hypot(q[0] - p[0], q[2] - p[2]) || 1,
        s: P3 = [(-(q[2] - p[2]) / l) * g.r * 0.9, 0, ((q[0] - p[0]) / l) * g.r * 0.9],
        c = (o: P3, k: number): P3 => [o[0] + s[0] * k, o[1] - 0.03, o[2] + s[2] * k];
      b.quad(c(p, -1), c(q, -1), c(q, 1), c(p, 1), m);
      b.quad(c(p, 1), c(q, 1), c(q, -1), c(p, -1), m);
    }
  }
  yield;
}

/** The Warp, and the heddles that split it: nothing but threads, so they are drawn as threads. */
function* threads(b: Brush, shed: number, oiler: number) {
  const [x0, x1] = warp.x,
    pale = 0xe6dcc0;
  // In a few widths, for the darker bands a warp has where the yarn changed.
  const bands: [number, number][] = [[x0, 0xd8cdb0], [-60, pale], [-34, 0xcfc09a], [-28, pale], [8, 0xddd0ae], [30, 0xc9a98a], [34, pale], [x1, pale]];
  for (const line of [warp.sheet, warp.upper, warp.lower])
    for (let i = 1; i < line.length; i++)
      for (let j = 1; j < bands.length; j++) {
        const [z0, y0] = line[i - 1],
          [z1, y1] = line[i],
          [a, tone] = bands[j - 1],
          c = bands[j][0];
        // The distant warp runs through the top landing and both
        // thresholds of the Shed. Its own warp takes over there.
        const draw = (left: number, near: number, right: number, far: number) => {
          const hi = y0 + (y1 - y0) * (near - z0) / (z1 - z0);
          const lo = y0 + (y1 - y0) * (far - z0) / (z1 - z0);
          b.threads([left, hi, near], [right, hi, near], [right, lo, far], [left, lo, far], 1, 0.16, tone, 0.9);
        };
        b.room = c > -60 && a < 14 && z0 < 76 ? oiler : 0;
        if (c <= 14 || z1 <= 76 || z0 >= 124) draw(a, z0, c, z1);
        else {
          const x = Math.max(14, a), z = Math.max(76, z0), end = Math.min(124, z1);
          if (a < x) draw(a, z0, x, z1);
          if (z0 < z) draw(x, z0, c, z);
          if (z1 > end) draw(x, end, c, z1);
          b.room = shed;
          draw(x, z, c, end);
          b.room = 0;
        }
      }
  b.room = 0;
  // Four rows of heddles, wires with an eye, from the frames down to the threads they lift.
  for (const [z, top, low] of [[48, 128, 58], [57, 130, 40], [66, 126, 30], [76, 130, 30]]) {
    // The West Window sits on the last three frames. Their east ends
    // step down under its sill to clear the opening at ha-17.
    // The first frame meets the floor of the Confessional, then the Nave.
    const bays = z === 48 ? [[x0, 17, top], [17, 41, 126], [41, x1, 107]] : [[x0, 9, top], [9, x1, 107]];
    const iron: Mat = { tex: 'iron', tint: 0x8a8478 };
    // From directly above, the lowest rail cuts the town in two.
    // Its opposite number lies flush against the eye of the Shed.
    b.room = z === 48 ? oiler : z === 76 ? shed : 0;
    b.box(x0, low - 0.7, z - 0.5, x1, low + 0.7, z + 0.5, iron);
    b.room = 0;
    for (const [i, [a, c, h]] of bays.entries()) {
      // The heddles are too dense to see through four at once
      // from the oiler's high seat. Leave one bay open to the town.
      if (i === 0) {
        b.threads([a, low, z], [-44, low, z], [-44, h, z], [a, h, z], 2, 0.13, 0xb9b3a4, 0.8);
        b.room = oiler;
      }
      b.threads([i ? a : -44, low, z], [c, low, z], [c, h, z], [i ? a : -44, h, z], 2, 0.13, 0xb9b3a4, 0.8);
      b.room = 0;
      b.box(a, h - 0.7, z - 0.5, c, h + 0.7, z + 0.5, iron);
      if (i) b.box(a - 0.5, h + 0.7, z - 0.5, a + 0.5, bays[i - 1][2] - 0.7, z + 0.5, iron);
    }
    // They hang from the ridge beam, and at either end from the beam beside them.
    for (const [x, y, u] of [[-44, top, -44], [x0 + 2, top, -89.2], [x1 - 2, 107, 59.2]]) b.tube([x, y, z], [u, 138.4, z], 0.22, 0.22, 4, strap);
  }
  yield;
}

/** The comb on its two arms. */
function* reed(b: Brush, of: (id: string) => number) {
  const [x0, x1] = comb.x,
    z = comb.z,
    iron: Mat = { tex: 'girder', tint: 0x667a8e, uv: 4 },
    wood: Mat = { tex: 'limewood', tint: 0x928586 };
  // A solid batten across the lifting bridges and a second set of
  // teeth in the open gaps would both look impassable. Hand these
  // two bays over to their working parts when either room is built.
  const dents = of('reed.dents'), batten = of('reed.batten');
  const bays = [[x0, -52, 0], [-52, 8, dents], [8, 80, batten], [80, x1, 0]];
  for (const [a, c, room] of bays) {
    b.room = room;
    const faces = room ? 'nstb' : 'nsewtb';
    const left = a === x0 ? a - 1 : a, right = c === x1 ? c + 1 : c;
    // Under the Dents the broad top looks like a walkable extension
    // of the sill. Leave a drop to the shoulder and a narrow spine
    // under the actual teeth when the landing is present.
    if (room === dents) {
      const shoulder = comb.teeth[0] - 8;
      b.box(a, shoulder, z - 5, c, comb.teeth[0], z + 5, wood, 'nst');
      b.room = 0;
      b.box(a, comb.y[0], z - 5, c, shoulder, z + 5, wood, 'nstb');
      b.box(a, shoulder, z - 1, c, comb.teeth[0], z + 1, iron, 'ns');
    } else b.box(a, comb.y[0], z - 5, c, comb.teeth[0], z + 5, wood, faces);
    b.box(left, comb.y[0] - 0.4, z - 5.6, right, comb.y[0] + 3, z + 5.6, iron, faces);
    b.room = room;
    b.box(left, comb.teeth[0] - 3, z - 5.6, right, comb.teeth[0], z + 5.6, iron, faces);
  }
  b.room = 0;
  b.box(x0, comb.teeth[1], z - 4, x1, comb.y[1] + 4, z + 4, wood);
  b.box(x0 - 1, comb.teeth[1], z - 4.5, x1 + 1, comb.teeth[1] + 1.6, z + 4.5, iron);
  for (const [a, c, room] of bays) {
    b.room = room;
    for (const [p, tint] of [[z - 1, 0x314960], [z + 1.5, 0x23354f]]) {
      const top = room === batten ? 112 : comb.teeth[1];
      // A narrow bevel on the sunward edge of the dark flat. Both
      // runs are filtered by the same veil at a distance and both
      // give way to the working blade when its room comes in.
      const blades = (lo: number, hi: number) => {
        b.threads([a, lo, p], [c, lo, p], [c, hi, p], [a, hi, p], 2, 0.71, tint, 1);
        const u = a - 0.26, v = c - 0.26;
        b.threads([u, lo, p], [v, lo, p], [v, hi, p], [u, hi, p], 2, 0.135, 0xc4dcea, 0.91);
      };
      blades(comb.teeth[0], top);
      if (top < comb.teeth[1]) {
        b.room = 0;
        blades(top, comb.teeth[1]);
        b.room = room;
      }
    }
  }
  for (let x: number = x0; x <= x1; x += 24) {
    b.room = x < -52 || x >= 80 ? 0 : x < 8 ? dents : batten;
    b.box(x - 1.6, comb.y[0], z - 4.6, x + 1.6, comb.y[1] + 4, z + 4.6, iron, 'nsew');
  }
  b.room = 0;
  yield;
  // The west end slides through a shoe carried by the south-west
  // Post. From underneath, the two stays explain the end in the sky.
  b.box(x0 - 3, 52, z - 9, x0 + 6, 55.4, z + 9, strap);
  for (const dz of [-8, 8]) {
    b.box(x0 - 3, 55.4, z + dz - 1, x0 + 6, 68, z + dz + 1, strap);
    b.beam([-92, dz < 0 ? 53 : 26, 88], [x0 + 1.5, 53.6, z + dz], 4, 4, wood, true);
  }
  b.beam([x0 + 1.5, 53.6, z - 8], [x0 + 1.5, 53.6, z + 8], 4, 4, wood, true);
  for (const arm of arms)
    for (let i = 1; i < arm.length; i++) {
      b.beam(arm[i - 1], arm[i], 5.6, 2.8, { ...oak, tint: 0x897e7a }, true, [0, 0.2, 1]);
      b.beam(lerp(arm[i - 1], arm[i], 0.5), lerp(arm[i - 1], arm[i], 0.54), 6.2, 3.4, strap, true, [0, 0.2, 1]);
    }
  yield;
}

/** The finished cloth: down from the breast beam, and round and round. */
function* roll(b: Brush) {
  const [x0, x1] = cloth.x,
    red: Mat = { tex: 'damask', tint: 0xb8624a, uv: 7, thin: 1 },
    gold: Mat = { tex: 'weave', tint: 0xd8b06a, uv: 6, thin: 1 },
    blue: Mat = { tex: 'damask', tint: 0x55708a, uv: 7, thin: 1 };
  const strips: [number, number, Mat][] = [[x0, -78, gold], [-78, -46, red], [-46, -40, gold], [-40, 10, red], [10, 16, gold], [16, 48, red], [48, x1, gold]];
  const f = cloth.fall;
  for (let i = 1; i < f.length; i++)
    for (const [a, c, m] of strips) {
      const [z0, y0] = f[i - 1],
        [z1, y1] = f[i];
      // Both its sides.
      b.quad([a, y1, z1], [c, y1, z1], [c, y0, z0], [a, y0, z0], m);
      b.quad([a, y0, z0], [c, y0, z0], [c, y1, z1], [a, y1, z1], { ...m, ao: 0.9 });
    }
  yield;
  // The Roll. The outer turns are only wound over its western half; the rest is lower by twenty metres.
  const cy = -102,
    cz = 116,
    drum = (a: number, c: number, r: number, n: number, m: (i: number) => Mat) => {
      for (let i = 0; i < n; i++) {
        const g0 = (i / n) * Math.PI * 2,
          g1 = ((i + 1) / n) * Math.PI * 2,
          p = (x: number, g: number): P3 => [x, cy + Math.sin(g) * r, cz + Math.cos(g) * r];
        b.quad(p(a, g0), p(c, g0), p(c, g1), p(a, g1), m(i));
      }
    };
  const R = 50.6,
    parts: [number, number, Mat][] = [[-86, -78, gold], [-78, -46, red], [-46, -40, gold], [-40, -8, red], [-8, -2, gold]];
  for (const [a, c, m] of parts) drum(a, c, R, 28, (i) => (i % 7 === 3 ? blue : m));
  yield;
  drum(-2, 56, 28, 18, (i) => (i % 6 ? red : blue));
  // The ends: turn upon turn, seen edge on.
  for (const [x, side, r1] of [[-86, -1, R], [-2, 1, R], [56, 1, 28]] as const) {
    const n = 28;
    for (let k = 0; k < 8; k++) {
      const a = 6 + ((r1 - 6) * k) / 8,
        c = 6 + ((r1 - 6) * (k + 1)) / 8,
        m: Mat = { tex: 'weave', tint: [0xb87a5c, 0xd0ab6a, 0x9c5a48, 0xbfa07c][k % 4], uv: 3, ao: 0.95 };
      for (let i = 0; i < n; i++) {
        const p = (r: number, g: number): P3 => [x, cy + Math.sin((g / n) * Math.PI * 2) * r, cz + Math.cos((g / n) * Math.PI * 2) * r],
          t: Q[] = [[i, k], [i, k + 1], [i + 1, k + 1], [i + 1, k]];
        if (side > 0) b.quad(p(a, i + 1), p(a, i), p(c, i), p(c, i + 1), m, [t[3], t[0], t[1], t[2]]);
        else b.quad(p(a, i), p(a, i + 1), p(c, i + 1), p(c, i), m, [t[0], t[3], t[2], t[1]]);
      }
    }
    // The beam it is wound on.
    b.tube([x, cy, cz], [x + side * 6, cy, cz], 5.4, 5.4, 10, oak);
  }
  yield;
  // Cheeks from the south Posts to the beam's ends.
  for (const [x, s] of [[-92, 1], [62, -1]]) {
    b.beam([x + s * 5, -96, 92], [x + s * 5, cy, cz + 8], 3, 12, strap, true);
    b.beam([x + s * 5, -140, 92], [x + s * 5, cy - 4, cz + 4], 2.4, 5, strap, true);
  }
  yield;
}
