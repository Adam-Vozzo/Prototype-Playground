/**
 * Jaw Run: somebody's larder, and very well kept. One walks into the ribs of something: they go up on both sides and meet overhead, with the skin still between them and the sun
 * behind it. On the wall and on the floor hang and lie bones, by size, each on its red string, smaller to the door and bigger to the den. In the row on the floor is a place
 * left, with the string laid ready. It is about as long as you.
 */
import { flat } from './air';
import { cache } from './offcuts';
import { hidden, hung, ramp, skin, steps, type Look } from './cloth';
import { blend } from './dress';
import { cuff, cuffAt, TRACK } from './cuff';
import { c, k, marks, onWall, type Coat, type Mason, type P, type ShapeKit } from './bits';

const smooth = (a: number, b: number, v: number) => {
    const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
    return t * t * (3 - 2 * t);
  },
  RED = 0xff3c2c,
  bone: Coat = { tex: 'roving', tint: 0xfff0d4, solid: false, cell: 99, glow: 0.34 },
  TOP = 19.2,
  /** Half as wide as the run is, by height: straight up, and then over. */
  half = (y: number) => 13.34 * Math.sqrt(Math.max(0, 1 - (y / TOP) ** 6)),
  FIRST = -24.3,
  EACH = 5.4,
  shade = ramp([[0, 0x7c68c4], [5, 0x9c84dc], [11, 0xc09ce0], [16, 0xf4b4b8], [19.2, 0xffd0a0]], blend);

/** One, with its four knuckles. */
function knuckled(m: Mason, a: P, b: P, R: number, tint = bone.tint!) {
  const coat: Coat = { ...bone, tint, solid: 'wood' },
    l = c.dist(a, b),
    [dx, dy, dz] = [(b[0] - a[0]) / l, (b[1] - a[1]) / l, (b[2] - a[2]) / l],
    // Across it, as level as may be.
    [sx, sz] = Math.abs(dy) > 0.9 ? [0, 1] : [-dz / Math.hypot(dx, dz), dx / Math.hypot(dx, dz)];
  m.bar(a, b, R, coat, 5);
  for (const [p, w] of [[a, 1], [b, -1]] as const)
    for (const s of [-1, 1]) {
      const [x, y, z] = [p[0] + sx * s * R * 0.9 + dx * w * R * 0.4, p[1] + dy * w * R * 0.4, p[2] + sz * s * R * 0.9 + dz * w * R * 0.4];
      c.turned(m, x, y - R * 1.4, z, [[0, R * 0.7], [R * 1.4, R * 1.45], [R * 2.8, R * 0.7]], 5, coat, { caps: 'top' });
    }
}

function hide(m: Mason, r: ShapeKit) {
  const hid = hidden(0x54486c),
    way = r.doors['th-12'],
    [w0, w1] = [way.at[2] - way.wide / 2, way.at[2] + way.wide / 2],
    zs = [...steps(-27.4, 27.4, 40).filter((z) => Math.abs(z - w0) > 0.6 && Math.abs(z - w1) > 0.6), w0, w1].sort((a, b) => a - b),
    ys = [0, 3, way.high, 9.6, 12.4, 14.6, 16.4, 17.7, 18.6, TOP],
    pick = (list: number[], t: number) => {
      const i = Math.min(list.length - 2, Math.floor(t * (list.length - 1)));
      return c.mix(list[i], list[i + 1], t * (list.length - 1) - i);
    };
  for (const s of ['n', 'e', 's', 'w'] as const) r.wall(s, hid, { reveal: s === 'w' ? hid : { ...bone, solid: 'stone' } });
  r.ceiling(hid);
  for (const side of [1, -1]) {
    const Z = (u: number) => pick(zs, side > 0 ? u : 1 - u),
      look = (u: number, v: number): Look => {
        const [z, y] = [Z(u), pick(ys, v)],
          // Dark along each rib, and thin between two of them.
          thin = Math.abs(Math.sin(((z - FIRST) / EACH) * Math.PI)),
          // It is evening on that side, and the sun is low.
          sun = side < 0 ? smooth(2.5, 10, y) * smooth(24, 8, Math.abs(z + 2)) : smooth(12, 19, y) * 0.4;
        return [blend(c.shade(shade(y), 0.72 + thin * 0.34), 0xffb85c, sun * (0.35 + thin * 0.65)), 0.36 + thin * 0.12 + sun * thin * 1];
      };
    skin(m, zs.length - 1, ys.length - 1, (u, v) => {
      const y = pick(ys, v);
      return [side * half(y), y, Z(u)];
    }, look, {}, (u, v) => !(side < 0 && Z(u) > w0 && Z(u) < w1 && pick(ys, v) < way.high));
  }
  const end = (x: number, y: number): Look => [c.shade(shade(y), 0.86 + 0.14 * Math.cos(x * 0.9)), 0.36];
  for (const s of ['n', 's'] as const) hung(m, r, s, steps(-13.4, 13.4, 12), [0, 3, 6, 9, 12, 15, TOP], end);
  // The ribs, and what they all come out of.
  for (let i = 0; i < 10; i++) {
    const z = FIRST + i * EACH,
      side = [0, 3, 6, 9, 12, 14.6, 16.6, 18, 18.9].map((y): [number, number] => [half(y) - 0.25, y]),
      // The one before it leans out of the way. The one the quilt goes over stood where the gap is now. It comes down beside it, lies along under the cloth, looks out at the end and turns back to the shelves.
      over: P[] = [[-2.9, -0.4, 18.2], [-2.6, 0.5, 17.3], [-3, 1.35, 16.2], [-4.3, 1.75, 15.4], [-6, 1.75, 14.9], [-8, 1.6, 14.4], [-10.4, 1.5, 14.2], [-12, 1.7, 14.6], [-12.7, 2.7, 15.6], [-13, 4.6, 16], [-13.05, 7, 15.6], [-13, 9.4, 14.6]],
      left = z === FIRST + 7 * EACH ? [...over, ...side.filter(([, y]) => y > 11).map(([x, y]): P => [-x, y, z])] : side.map(([x, y]): P => [-x, y, z - (z === FIRST + 6 * EACH ? 1.4 * smooth(9, 0, y) : 0)]),
      line = [...left, ...[...side].reverse().map(([x, y]): P => [x, y, z])];
    c.tube(m, line, (t) => 0.3 + 0.34 * Math.abs(t * 2 - 1), { ...bone, tint: c.shade(bone.tint!, 0.92 + (i % 3) * 0.04) }, { n: 7, caps: false });
  }
  c.tube(m, steps(-27.3, 27.3, 40).map((z): P => [0, 18.5, z]), (t) => 0.5 + 0.34 * Math.abs(Math.sin(t * Math.PI * 20)), bone, { n: 7, caps: false });
}

/** 28 x 20 x 56. In at the west, z 11, y 0; its den is at the north end; out at the south, y 12. */
export function jawrun(m: Mason, r: ShapeKit) {
  r.daylight();
  cache(m, r);
  hide(m, r);
  r.floor({ tex: 'roving', tint: 0xd8b8b0, solid: 'stone', cell: 4, glow: 0.22 });
  // Banks down both sides, higher to the east, and a spine of clods to go round.
  const bank = (x: number, z: number) => {
      const e = 3.6 * smooth(6.6, 12.4, x + Math.sin(z * 0.4) * 1.2) * smooth(24, 18, z),
        // None on the way in, and south of that the quilt.
        w = 2.6 * smooth(-7.6, -12.6, x + Math.sin(z * 0.5)) * smooth(8, 5.6, z),
        s = 1.9 * smooth(2.6, 0.6, Math.hypot(x + 1, Math.max(0, Math.abs(z + 2) - 7) * 0.8));
      return Math.max(e, w, s) + 0.05 + Math.max(0, Math.sin(x * 1.3 + z)) * 0.06;
    },
    X = (u: number) => (u * 2 - 1) * 13.4,
    Z = (v: number) => (1 - v * 2) * 27.4,
    // Its rounds: in by the door, along the row to the bed, back on the far side of the clods, and over to the foot of the shelves.
    rounds: [number, number][] = [[-13.4, 11.3 + TRACK], [-7.4, 10], [-4.6, 7.4], [-4.7, -1], [-4.3, -9], [-0.4, -16], [0, -22.6], [0.6, -16], [4.4, -9], [5, -1], [4.2, 7.4], [6.6, 12.4], [8, 14]],
    near = (x: number, z: number) => {
      let best = 99;
      for (let i = 1; i < rounds.length; i++) {
        const [[px, pz], [qx, qz]] = [rounds[i - 1], rounds[i]],
          t = Math.min(1, Math.max(0, ((x - px) * (qx - px) + (z - pz) * (qz - pz)) / ((qx - px) ** 2 + (qz - pz) ** 2)));
        best = Math.min(best, Math.hypot(x - px - t * (qx - px), z - pz - t * (qz - pz)));
      }
      // From the row across to the shelves' foot as well.
      return Math.min(best, Math.abs(z - 11.2 - Math.sin(x * 0.4) * 0.5) + (x < -7 || x > 6 ? 9 : 0));
    };
  skin(m, 34, 56, (u, v) => [X(u), bank(X(u), Z(v)), Z(v)], (u, v) => {
    const y = bank(X(u), Z(v)),
      // The sun lies across it as far as the den.
      lit = Math.abs(Math.sin(((Z(v) + X(u) * 0.5 - FIRST) / EACH) * Math.PI)) * smooth(-6, 4, X(u));
    // Trodden dark, and hard at its edge; the banks are what the sun has.
    const way = smooth(2, 1.35, near(X(u), Z(v))) * smooth(1, 0.4, y);
    return [blend(blend(blend(0x937083, 0xd78c60, smooth(0, 1.6, y)), 0xffde8f, lit * 0.73), 0x6d3842, way * 0.9), 0.34 + lit * 0.32 * (1 - way) - way * 0.11];
  }, { tex: 'rag', solid: 'cloth' });
  // Three toes and a heel, over and over: whoever lives here goes the same way every time.
  for (let i = 1; i < rounds.length; i++) {
    const [[px, pz], [qx, qz]] = [rounds[i - 1], rounds[i]],
      l = Math.hypot(qx - px, qz - pz),
      a = Math.atan2(qx - px, qz - pz);
    for (let d = 0.6, n = i; d < l; d += 1.35, n++) {
      const s = n % 2 ? 0.5 : -0.5,
        [x, z] = [c.mix(px, qx, d / l) + Math.cos(a) * s, c.mix(pz, qz, d / l) - Math.sin(a) * s],
        y = Math.max(bank(x, z), x < -9.6 ? 0.2 : 0);
      if (y > 0.4 || (z < -20 && i > 6)) continue;
      m.at(x, y + 0.05, z, a, () => {
        for (const [tx, tz, w, h] of [[0, -0.12, 0.2, 0.2], [-0.24, 0.26, 0.09, 0.22], [0, 0.36, 0.1, 0.26], [0.24, 0.26, 0.09, 0.22]]) m.quad([tx - w, 0, tz], [tx, 0, tz + h], [tx + w, 0, tz], [tx, 0, tz - h], flat(0x6c3c44, 0.3));
      });
    }
  }
  cuff(m, 1, { at: (u, v, y) => [u - 14, y, 11.3 + v], under: (u, v) => bank(u - 14, 11.3 + v), trodden: 0x8c5650, glow: 0.4, wall: (y) => [c.shade(shade(y), 0.9), 0.42] });
  // Sorted by size, smallest to the door. The place for the next one is ready.
  const size = (i: number) => 0.34 + i * i * 0.0135,
    place = (i: number) => 7.4 - i * 0.62 - i * i * 0.03,
    string = (x: number, y: number, z: number, R: number) => c.tube(m, c.ring(x, y, z, R * 1.5, { up: true, n: 7 }), 0.05, flat(RED, 0.5), { n: 4, caps: false });
  for (let i = 0; i < 15; i++) {
    const L = size(i),
      z = place(i),
      R = 0.04 + L * 0.05;
    if (i !== 12) {
      knuckled(m, [-7 - L * 0.5, R * 1.6, z], [-7 + L * 0.5, R * 1.6, z + 0.05], R);
      m.at(-7, R * 1.6, z, Math.PI / 2, () => string(0, 0, 0, R));
      continue;
    }
    // Four pegs, swept sand between them, and the string.
    m.quad([-8.3, 0.06, z + 0.42], [-5.7, 0.06, z + 0.42], [-5.7, 0.06, z - 0.42], [-8.3, 0.06, z - 0.42], flat(0xffe8c4, 0.7));
    for (const [a, b] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) m.bar([-7 + a * 1.2, 0, z + b * 0.34], [-7 + a * 1.24, 0.42, z + b * 0.36], 0.05, bone, 5);
    c.tube(m, c.spline([[-8, 0.1, z + 0.1], [-7.6, 0.1, z - 0.24], [-7, 0.1, z + 0.2], [-6.5, 0.1, z - 0.2], [-6, 0.1, z + 0.12]], 14), 0.045, flat(RED, 0.8), { n: 4 });
    m.lamp(-7, 1.8, z, 0xffd8a0, 5, 2.4);
  }
  // The rest is on the wall, along a rail, small to large: whoever comes in sees it as one line going down into the dark.
  const N = 25,
    rail = 8.6;
  c.tube(m, [[12.5, rail, 16], [12.45, rail, -4], [12.5, rail, -24]], 0.14, { ...bone, tint: 0xb48c9c }, { n: 6 });
  for (let i = 0; i < N; i++) {
    const t = i / (N - 1),
      z = c.mix(14.6, -22.6, t ** 0.86),
      L = 0.5 + t ** 1.5 * 3.3,
      R = 0.06 + L * 0.045;
    m.bar([12.3, rail + 0.1, z], [12.3, rail - 0.62, z], 0.045, flat(RED, 0.45), 4);
    knuckled(m, [12.3, rail - 0.55, z], [12.3, rail - 0.55 - L, z], R, c.shade(bone.tint!, 0.92 + ((i * 7) % 4) * 0.03));
  }
  // A crooked arm out of the rib beside the door, for whatever is swinging there.
  c.tube(m, c.spline([[-12.9, 8.2, 8.1], [-11.6, 7.6, 8.4], [-10.4, 6.9, 9.2], [-9.6, 6.4, 9.7]], 6), (t) => 0.2 - t * 0.12, bone, { n: 6 });

  // Where it sleeps: a nest, and behind it the best of the collection, set up in a fan.
  c.tube(m, c.ring(0, 0.2, -23.4, 2.9, { from: 0.62, turns: 0.76, n: 16 }), 0.5, { tex: 'roving', tint: 0xa45c74, solid: 'cloth', cell: 99, glow: 0.2 }, { n: 7 });
  for (let i = 0; i < 9; i++) {
    const a = ((i - 4) / 4) * 1.16,
      L = 6.4 - Math.abs(i - 4) * 0.55;
    knuckled(m, [Math.sin(a) * 1.5, 0.7 + Math.cos(a) * 1.2, -26.6], [Math.sin(a) * (1.5 + L), 0.7 + Math.cos(a) * (1.2 + L), -26.9], 0.26 - Math.abs(i - 4) * 0.012);
  }
  r.halo(0, 3, -26, 0xff9c6c, 8, 0.4, 0.06);
  m.lamp(0, 3.2, -22, 0xffa070, 15, 4);
  // The biggest are stacked beside it, and there is something under them.
  for (const [x, y, z, L, a] of [[-5.6, 0.36, -25.6, 3.4, 0.1], [-5.8, 0.36, -24.5, 3.2, -0.14], [-5.5, 0.95, -25.1, 3, 0.3]]) knuckled(m, [x - (Math.cos(a) * L) / 2, y, z - (Math.sin(a) * L) / 2], [x + (Math.cos(a) * L) / 2, y, z + (Math.sin(a) * L) / 2], 0.24);

  // The end of the rib that looks out from under the quilt is walked round.
  for (const [z, h] of [[17.8, 0.55], [17.3, 1.05], [16.8, 1.45]]) m.clip(-2.75, 0, z, 0.95, h, 0.5, 'wood');
  // Further along it has risen off the floor, to where a head meets it.
  m.clip(-3, 0.8, 16.25, 0.9, 1.1, 0.8, 'wood');

  // Up at the south end: shelves with a jump between each, scrubbed white. It can't climb. Each is carried as the hide is: by ribs that come up its side and out under the lip.
  const shelves = [[8, 16.6, 2.2, 7, 4], [10, 21, 4.4, 6, 4.2], [4.4, 24.6, 6.4, 5.4, 5.4], [-2.1, 24.8, 8.4, 6.4, 5], [-6, 21.4, 10.2, 4.6, 4.4], [-9.2, 25, 12, 7.8, 4.6]] as const,
    // What stands there already, at the foot of this one's side.
    foot = (x: number, z: number) => Math.max(0, ...shelves.map(([sx, sz, y, w, d]) => (Math.abs(x - sx) < w / 2 && Math.abs(z - sz) < d / 2 ? y : 0)));
  for (const [n, [x, z, y, w, d]] of shelves.entries()) {
    m.box(x, 0, z, w, y, d, { tex: 'roving', tint: 0xb498dc, solid: 'stone', cell: 2.4, glow: 0.34, foot: 0.3 }, 'b', { tex: 'roving', tint: 0xfff0d8, solid: 'stone', cell: 2, glow: 0.5 });
    for (const [nx, nz] of [[0, -1], [0, 1], [1, 0], [-1, 0]]) {
      const [across, out] = nx ? [d, w / 2] : [w, d / 2],
        at = (u: number, o: number, h: number): P => [x + nx * (out + o) + Math.abs(nz) * u, h, z + nz * (out + o) + Math.abs(nx) * u],
        free = (u: number, room: number) => {
          const [px, , pz] = at(u, 0.4, 0);
          return Math.abs(px) < half(y) - 0.4 && Math.abs(pz) < 27.2 && foot(px, pz) < y - room;
        };
      // The lip: one long bone to a side, a little thicker at its ends, and only where there is a side.
      if ([-0.4, 0, 0.4].some((u) => free(u * across, 0.1))) c.tube(m, [-0.5, -0.4, 0, 0.4, 0.5].map((u) => at(u * (across + 0.24), 0, y - 0.17)), (t) => 0.19 + 0.09 * Math.abs(t * 2 - 1) ** 3, { ...bone, glow: 0.46 }, { n: 7 });
      // The hide hangs in scallops between the long teeth. A narrow
      // running seam takes it over the lip and back through the hide.
      const hide: Coat = { tex: 'roving', tint: n % 2 ? 0xa45e50 : 0x804454, glow: 0.29, double: true, solid: false, cell: 99 };
      const count = Math.round(across * 3);
      for (let i = 0; i < count; i++) {
        const u = (i / count - 0.5) * across, b = u + across / count;
        if (!free((u + b) / 2, 0.61)) continue;
        const down = (v: number) => at(v, 0.07, y - 0.51 - 0.36 * Math.abs(Math.sin(v * 1.5 + n)));
        m.quad(at(u, 0.16, y - 0.19), at(b, 0.16, y - 0.19), down(b), down(u), hide);
        if (i % 2) c.tube(m, [at(u, -0.24, y + 0.024), at(u + 0.1, 0.04, y + 0.07), at(u + 0.16, 0.24, y - 0.12), at(u + 0.17, 0.12, y - 0.43)], 0.042, { ...hide, tex: 'twist', tint: 0x773538 }, { n: 4 });
      }
      const many = Math.max(2, Math.round(across / 1.7));
      for (let i = 0; i <= many; i++) {
        const u = (i / many - 0.5) * (across - 0.5);
        if (!free(u, 1.2)) continue;
        const [px, , pz] = at(u, 0.4, 0),
          low = foot(px, pz),
          h = y - low;
        c.tube(m, [[0.04, 0], [0.12, 0.24], [0.33, 0.58], [0.46, 0.77], [0.41, 0.9], [0.13, 1]].map(([o, k]) => at(u, o * Math.min(1.2, 0.56 + h * 0.09) * (px > 12 || pz > 26 ? 0.28 : 1), low + h * k - 0.1)), (t) => 0.22 - 0.11 * Math.sin(t * Math.PI), { ...bone, tint: c.shade(bone.tint!, 0.88 + ((i + n) % 3) * 0.05) }, { n: 6 });
        // What is too long for the rail leans here, between two of them, where one comes from.
        if (nz < 0 && h > 4 && i < many && free(u + 0.8, 1.2)) {
          const l = low + h * (0.5 + ((i * 5 + n) % 4) * 0.07);
          knuckled(m, at(u + 0.7, 0.62, low + 0.3), at(u + 0.95, 0.2, l), 0.1 + h * 0.01, c.shade(bone.tint!, 0.92 + (i % 3) * 0.05));
        }
      }
    }
  }
  onWall(r, m, 's', () => {
    const e = r.doors['th-13'];
    c.tube(m, [[-e.at[0] - e.wide / 2, 12, 0.1], [-e.at[0] - e.wide / 2, 12 + e.high, 0.1], [-e.at[0] + e.wide / 2, 12 + e.high, 0.1], [-e.at[0] + e.wide / 2, 12, 0.1]], 0.2, bone, { mitre: true, n: 6 });
  });
  r.mark('den', 0, 0, -23.6, 0);
  r.mark('temper', -5.6, 0.2, -25);
  for (const [x, z] of [[7, 8], [6, -8], [0, -20], [-7, -10], [-7, 4]]) r.mark('walk', x, 0.2, z);
  marks(r, 'nib', [[-10, 0.3 + cuffAt(4, 4.7), 16], [11, 2, -4]]);
  m.lamp(-8, 14, -2, 0xffc890, 26, 4);
  m.lamp(2, 9, 12, 0xd8b8f0, 24, 2.2);
  m.lamp(-4, 14, 22, 0xffe0b8, 16, 3);
  k.light(m, r, -11.4, 12, 23.4, { kind: 'post', tint: 0x6c5878, power: 2.6 });
  k.light(m, r, -10.8, bank(-10.8, 5.2) - 0.05, 5.2, { kind: 'post', tint: 0x6c5878, power: 2.6 });
}
