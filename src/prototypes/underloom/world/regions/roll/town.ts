/** Through under the beam from the dance: the town as it was one cloth ago, by night, and in the sky the seam between that cloth and the next. */
import type { Shape } from '../../types';
import { rim } from '../../hollow';
import { street as printedStreet } from './street';
import { beam, c, chance, deco, facing, flight, k, lining, oak, put, slab, spline, tau, tube, type Coat, type P } from './wound';

const PI = Math.PI,
  indigo = (tint: number): Coat => ({ tex: 'felt', tint, solid: 'cloth', foot: 0, cell: 5 }),
  setts: Coat = { tex: 'worsted', tint: 0x646da0, solid: 'cloth', foot: 0, cell: 2 },
  /** The pump, on the other side of the square. */
  PUMP: [x: number, z: number] = [-8, 3.4];

export const town: Record<string, Shape> = {
  /**
   * 72 x 36 x 48. The town, in thread. In a picture like this what is further off is higher up, so its streets climb: the square at y 0, then roofs and rows up
   * the east end to y 20, and along the top of the beam to Oakum's, y 24, where the stove is sewn on.
   */
  before(m, r) {
    r.daylight();
    const yellow = (glow = 0.7) => deco({ tex: 'plain', tint: 0xffd878, glow }),
      pale = deco({ tex: 'plain', tint: 0x8898d4, glow: 0.03 }),
      worn = deco({ tex: 'plain', tint: 0xc4a878, glow: 0.03 });
    r.walls(indigo(0x343e78), { reveal: k.edge });
    r.floor(setts);
    rim(m, r, 'ro-5', indigo(0x5460a0));
    printedStreet(false, m);
    r.ceiling(indigo(0x303c74));
    beam(m, r);
    const sky = lining(m, r, 's', 42.5, indigo(0x354883), { holes: [{ x0: -24, x1: -13, y0: 2, y1: 12 }] });

    // The sky: stars in cross-stitch, a moon, and where two widths of it meet, a seam all the way over.
    const q = chance(m, 7, 7, 7, 400),
      star = (at: (u: number, v: number) => P, s: number) => {
        for (const [a, b] of [[s, s], [s, -s]]) m.quad(at(-a, -b - s * 0.26), at(-a + s * 0.3, -b), at(a, b + s * 0.26), at(a - s * 0.3, b), { ...yellow(0.6 + q() * 0.4), double: true });
      };
    for (let i = 0; i < 74; i++) {
      const [x, y, s] = [-34 + q() * 68, 11 + q() * 22, 0.12 + q() ** 3 * 0.3];
      if (x > -26 && x < -11 && y < 13.5) continue;
      star((u, v) => [x - u, y + v, sky(y + v) - 0.05], s);
    }
    for (let i = 0; i < 26; i++) {
      const [z, y, w, s] = [-20 + q() * 40, 24 + q() * 9.6, i % 2 ? 1 : -1, 0.12 + q() ** 3 * 0.24];
      star((u, v) => [w * 35.36, y + v, z + u * w], s);
    }
    const seam = (x: number) => 21.5 + Math.sin(x * 0.075 + 0.6) * 4.6,
      on = (x: number, d: number, o = 0.06): P => [x, seam(x) + d, sky(seam(x) + d) - o];
    for (let x = -34.6; x < 34; x += 1.15) {
      m.quad(on(x + 1.15, -0.05, 0.03), on(x, -0.05, 0.03), on(x, 0.05, 0.03), on(x + 1.15, 0.05, 0.03), deco({ tex: 'plain', tint: 0x1c2450 }));
      const [a, b] = Math.round(x / 1.15) % 2 ? [-0.62, 0.62] : [0.62, -0.62];
      m.quad(on(x + 1.27, b), on(x + 0.12, a), on(x, a), on(x + 1.15, b), { ...yellow(0.42), tint: 0xf0dcb4, double: true });
    }
    const [mx, my] = [15.6, 25.4],
      moon = (e: number, R: number, o: number): P => ((y) => [mx + Math.cos((e / 20) * tau) * R, y, sky(y) - o])(my + Math.sin((e / 20) * tau) * R);
    for (let e = 0; e < 20; e++) for (const [r0, r1, tint, glow] of [[0, 1.2, 0xfff4d0, 0.9], [1.2, 2.1, 0xffe8b0, 0.85], [2.3, 2.42, 0xffe8b0, 0.4]]) m.quad(moon(e, r1, 0.08), moon(e, r0, 0.08), moon(e + 1, r0, 0.08), moon(e + 1, r1, 0.08), deco({ tex: 'plain', tint, glow, double: true }));
    m.lamp(mx - 2, my - 3, sky(my) - 6, 0xc4d0ff, 26, 2);
    r.halo(mx, my, sky(my) - 0.6, 0xfff0c8, 7, 0.4, 0.01);

    // The rest of the town is sewn into the sky. At the stove it fills in the valley below the moon.
    const night = chance(m, 2, 12, 7, 96);
    for (let row = 0; row < 3; row++) {
      const depth = 0.16 + row * 0.14;
      for (let x = -34.8; x < 33; ) {
        const w = 1.75 + night() * 2.6, next = Math.min(x + w, 35.1),
          base = x < 9.6 ? 6.9 : 0,
          h = 11 + 3.3 * Math.sin(x * 0.107 - 0.2) + night() * 3.5 - row * 2.7,
          ridge = x + w * (0.36 + 0.28 * night()),
          pitch = 0.65 + night() * 1.7,
          cloth = deco({ tex: 'felt', tint: [0x777eb8, 0x464f84, 0x202a54][row] }),
          at = (u: number, y: number, d = 0): P => [u, y, sky(y) - (depth + d) * Math.min(1, 0.04 + y / 3.4)],
          panel = (l: number, b: number, r: number, t: number, d: number, coat: Coat) =>
            facing(m, [at(l, b, d), at(r, b, d), at(r, t, d), at(l, t, d)], [x, h, 0], coat);
        if ((next < -24 || x > -13) && w + x < 35.1 && h > base + 0.5) {
          for (let b = base; b < h; b += 1.65) panel(x, b, next, Math.min(h, b + 1.65), 0, cloth);
          facing(m, [at(x, h), at(next, h), at(ridge, h + pitch), at(ridge, h + pitch)], [x, h, 0], cloth);
          panel(x + 0.4, h, x + 0.72, h + pitch + 0.3, -0.02, cloth);
          for (const end of [x, next])
            tube(m, [at(end, h, 0.04), at(ridge, h + pitch, 0.04)], 0.05, pale, { n: 4 });
          for (let y = h - 1.22; y > base + 0.3; y -= 1.55)
            for (let u = x + 0.35; u < next - 0.61; u += 0.91)
              if (night() < 0.55) panel(u, y, u + 0.36, y + 0.6, 0.035, { ...yellow(0.32 + night() * 0.6), tint: night() > 0.48 ? 0xffce82 : 0xffe2b8 });
        }
        x = next + 0.08;
      }
    }

    // Rows of the picture, each a street behind the last, and each a little more in the light.
    const street = (i: number) => ({ hem: false, top: { ...setts, tint: [0x7884c8, 0x8490d4, 0x949ede, 0xa8b0e8][i] }, side: { ...indigo([0x4c5894, 0x5864a0, 0x6470ac, 0x707cb8][i]) } });
    slab(m, 13, -11, 35.4, 14, 5, 5, { open: 'e', ...street(0) });
    slab(m, 18, -11, 35.4, 12, 10, 5, { open: 'eb', ...street(1) });
    slab(m, 23, -12, 35.4, 10, 15, 5, { open: 'eb', ...street(2) });
    slab(m, 28, -23, 35.4, 8, 20.4, 5.4, { open: 'enb', ...street(3) });
    // At the two ends of the climb the windows spill onto the step below them.
    for (const [x, y, z] of [[13, 0, -8], [13, 0, 2.8], [18, 5, 9.4], [23, 10, -9], [28, 15, 5.4], [35, 20.4, -3]]) {
      m.lamp(x - 1, y + 2.24, z, 0xffb56a, 7.5, 2.7);
      r.halo(x - 0.3, y + 2.24, z, 0xffcc84, 3.8, 0.32, 0.03);
    }
    // Brackets above the three shop doors. The one beside the stove is
    // thirteen stitches to the right of centre on the seven-metre front.
    const hook = deco({ tex: 'iron', tint: 0x695046 }), stud = deco({ ...yellow(0.36), tint: 0xf6bc70 });
    for (const z of [-3, -10.4 + 13 * 7 / 64, -18]) {
      m.box(35.31, 23.43, z, 0.2, 0.96, 0.34, hook, 'e');
      m.box(34.75, 23.82, z, 1.35, 0.13, 0.15, hook, 'e');
      c.beam(m, [35.27, 24.27, z], [34.43, 23.9, z], 0.09, 0.09, hook);
      m.bar([34.09, 23.87, z], [34.09, 24.06, z], 0.12, stud, 6);
      r.mark('shop', 34.3, 23.82, z);
    }
    // Their kerbs: big stitches along the edge, over and under.
    for (const [x, z0, z1, y] of [[13, -11, 6.8, 5], [18, -11, 12, 10], [23, -12, 10, 15], [28, -17, 8, 20.4]])
      for (let z = z0 + 0.4; z < z1 - 0.7; z += 1.3) {
        m.quad([x - 0.03, y - 0.42, z], [x - 0.03, y - 0.42, z + 0.7], [x - 0.03, y + 0.03, z + 0.7], [x - 0.03, y + 0.03, z], { ...yellow(0.16), tint: 0xe8c484, double: true });
        m.quad([x - 0.03, y + 0.03, z + 0.7], [x + 0.4, y + 0.03, z + 0.7], [x + 0.4, y + 0.03, z], [x - 0.03, y + 0.03, z], { ...yellow(0.16), tint: 0xe8c484, double: true });
      }
    const steps = { coat: { tint: 0xa8acd8 } };
    flight(m, [6.4, 0, 9], [13, 5, 9], 4, { carpet: 2, ...steps });
    for (const [i, [x, y, s]] of ([[16, 5, -1], [21, 10, 1], [26, 15, -1]] as const).entries()) {
      const up = y === 15 ? 5.4 : 5;
      flight(m, [x, y, -s * 5.4], [x, y + up, s * 3], 3.4, { carpet: 2, ...steps });
      slab(m, x - 1.7, Math.min(s * 3, s * 6), x + 2, Math.max(s * 3, s * 6), y + up, 0.8, { open: 'e', ...street(i + 1) });
      // A pair of knees carries the sill out from the storey below. The outer one takes the stringer at the turn.
      const h = y + up, z = s * 4.5,
        timber: Coat = { ...oak, solid: false, tint: 0xb09080 },
        gilt: Coat = { ...k.gilt, solid: false, tint: 0xffdd98, glow: 0.16, uv: 0.5 };
      for (const v of [z - 1.12, z + 1.12]) {
        // Sit above the woven windows, which end three metres up the house.
        m.box(x + 1.86, y + 3.18, v, 0.32, up - 3.98, 0.42, timber, 'et');
        m.box(x + 0.19, h - 1.11, v, 3.68, 0.31, 0.34, timber, 'et');
        c.beam(m, [x + 1.79, y + 3.38, v], [x - 1.17, h - 1.05, v], 0.24, 0.29, timber);
        m.box(x - 1.68, h - 1.07, v, 0.095, 0.24, 0.26, gilt, 'e');
      }
      m.box(x - 1.38, h - 1.06, z, 0.29, 0.36, 2.99, timber, 't');
      m.box(x - 1.38, y, -s * 5.11, 0.36, 0.24, 0.56, timber, 'b');
      c.beam(m, [x - 1.38, y + 0.15, -s * 5.17], [x - 1.38, h - 0.74, s * 3.14], 0.28, 0.28, timber);
      // The same gilt stitch as the street edge, turning round the corner and stopping at the carpet.
      for (const v of [3.23, 4.52, 5.81]) m.box(x - 1.66, h - 0.33, s * v, 0.27, 0.36, 0.32, gilt, 'eb');
      m.box(x + 0.14, h - 0.16, s * 6, 3.67, 0.12, 0.06, gilt);
    }
    // Along the beam, and up to her door.
    slab(m, -4, -23.4, 28, -17.4, 20.55, 0.5, { open: 'n', top: { ...oak, tint: 0xd0c0c0 } });
    flight(m, [15.4, 20.55, -20.4], [9.6, 24, -20.4], 5, { carpet: 2.4, ...steps });
    slab(m, -1, -23.4, 9.6, -17.4, 24, 0.9, { open: 'n', top: { ...setts, tint: 0xb8b8e8 }, side: indigo(0x7884c0) });

    // The square: setts, in rings about the pump, each of them one stitch. Roads come in to it from where one does.
    // From the dance it bends off under the beam at once, round the outside of the square, to the foot of the stairs.
    const up = spline([[-7.8, 0, -21], [-7.4, 0, -18.2], [-4.4, 0, -13.4], [1, 0, -7.6], [4.2, 0, -2], [5.3, 0, 3.4], [5.6, 0, 6.6]], 36).map((p): [number, number] => [p[0], p[2]]);
    const [px, pz] = PUMP;
    // A loop pulled up in the middle, with both ends going down into the square.
    const stitch = (a: P, b: P, w: number, coat: Coat) => {
      const [dx, dz] = [b[0] - a[0], b[2] - a[2]], l = Math.hypot(dx, dz);
      const loop = (e: number): P => {
        const v = e * PI / 4, t = 0.5 - 0.5 * Math.cos(v), side = w * Math.sin(v) * (0.72 + t * 0.35);
        return [a[0] + dx * t - dz / l * side, 0.02 + w * Math.sin(v) ** 2 * 0.34, a[2] + dz * t + dx / l * side];
      };
      tube(m, Array.from({ length: 9 }, (_, i) => loop(i)), w * 0.31, coat, { n: 4, caps: false });
    };
    for (let i = 0; i < 5; i++) {
      const R = 2.5 + i * 1.75,
        n = Math.round(R * 4.4);
      for (let e = 0; e < n; e++) {
        const at = (f: number, s: number): P => [px + Math.cos((f / n) * tau) * s, 0.013, pz - Math.sin((f / n) * tau) * s];
        // Not into that way.
        const [ex, , ez] = at(e + 0.5, R);
        if (up.some(([x, z]) => Math.hypot(x - ex, z - ez) < 2.5)) continue;
        stitch(at(e, R), at(e + 1, R), 0.115, (e * 7 + i * 3) % 11 ? pale : worn);
      }
    }
    const toBed: [number, number][] = [[-20.8, 7.55], [-23.45, 9.95], [-27.4, 12.6]];
    for (const way of [up, [[-33.4, -3.6], [-26, 0.6], [-20.4, 2.6]], toBed] as [number, number][][]) {
      let on = 0;
      for (let j = 1; j < way.length; j++) {
        const [a, b] = [way[j - 1], way[j]],
          l = Math.hypot(b[0] - a[0], b[1] - a[1]),
          [ux, uz] = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
        // The next stitch begins where the last left off, round a bend as well.
        for (; on < l; on += 1.05)
          for (const s of [-1.25, 0, 1.25]) {
            const at = (e: number, w: number): P => [a[0] + ux * (on + e) - uz * (s + w), 0.013, a[1] + uz * (on + e) + ux * (s + w)],
              f = s ? 0 : 0.5;
            if (on + f + 0.7 > l && j === way.length - 1) continue;
            // Leave the inner line out where the folded hem turns towards the lamp.
            if (way === toBed && s > 0 && at(f, 0.42)[2] < 8.9) continue;
            stitch(at(f, 0), at(f + 1.05, 0), s ? 0.11 : 0.18, way === up && !s ? { ...yellow(0.42), tint: 0xffce79 } : pale);
          }
        on -= l;
      }
    }
    const lead: Coat = { tex: 'plain', tint: 0x6c78a8, solid: 'metal', foot: 0, cell: 3 };
    m.lathe(px, 0, pz, [[0, 2], [0.2, 2], [0.21, 1.5], [0.4, 1.5], [0.41, 0]], 12, { ...setts, tint: 0xb0b8e8 });
    m.lathe(px, 0.4, pz, [[0, 0.36], [0.2, 0.3], [0.3, 0.2], [1.7, 0.18], [1.8, 0.28], [2, 0.28], [2.14, 0.1], [2.34, 0.12], [2.44, 0]], 9, lead);
    tube(m, [[px, 1.95, pz], [px + 0.62, 1.95, pz], [px + 0.76, 1.8, pz], [px + 0.78, 1.55, pz]], 0.09, lead, { n: 7 });
    tube(m, [[px, 2.1, pz], [px - 0.5, 2.2, pz], [px - 0.86, 1.7, pz], [px - 0.9, 1.1, pz]], 0.055, { ...lead, tint: 0xffd890 }, { n: 6 });
    m.box(px + 1, 0.41, pz, 0.9, 0.5, 1.5, { ...lead, tint: 0x8c98c8 }, 'b');
    m.quad([px + 0.63, 0.92, pz + 0.66], [px + 1.37, 0.92, pz + 0.66], [px + 1.37, 0.92, pz - 0.66], [px + 0.63, 0.92, pz - 0.66], deco({ tex: 'plain', tint: 0x3c5cb0, glow: 0.2 }));

    m.lamp(px + 0.6, 3.6, pz, 0xffcc88, 10, 3.6);

    // Lamps, all of them lit, and under each its light, worked in yellow.
    for (const [x, y, z, yaw, h] of [[-17.4, 0, -6, 0.4, 4], [-22, 0, 11, 2.4, 4], [7.6, 0, -3.4, -1.2, 4], [1.4, 0, 14.4, 3.6, 4], [-30, 0, -9.4, 0.7, 4], [15.2, 5, 12.4, -1.8, 3], [20.6, 10, -9.6, -1.2, 3], [25.6, 15, 8.4, -1.8, 3], [30.6, 20.4, -8, -1.4, 3], [0.6, 24, -18.4, -0.8, 2.6]] as const) {
      c.lamp(m, r, x, y, z, { kind: 'post', h, yaw, color: 0xffc860, reach: 15, power: 2.6, size: 2, tint: 0x48548c });
      const at = (e: number, s: number): P => [x + Math.sin(yaw) * 0.9 + Math.cos((e / 14) * tau) * s, y + 0.022, z + Math.cos(yaw) * 0.9 - Math.sin((e / 14) * tau) * s];
      if (y < 20) for (let e = 0; e < 14; e += 1) m.quad(at(e + 0.1, 1.25), at(e + 0.1, 1.5), at(e + 0.7, 1.5), at(e + 0.7, 1.25), yellow(0.34));
    }
    for (const [x, y, z, reach, power] of [[-8, 9, 3, 24, 1.3], [-28, 7, 6, 18, 1.2], [12, 10, 0, 18, 1.4], [20, 17, 2, 18, 1.5], [26, 25, -4, 18, 1.5], [4, 28, -17, 16, 1.6]]) m.lamp(x, y, z, 0x98a8f0, reach, power);

    // The Three's tray, where it stands in the real one, with somebody's front behind it.
    m.box(10.4, 0, 12.6, 0.6, 5, 5, indigo(0x7480b8));
    r.mark('stall', 7.8, 0, 11.65, -PI / 2);
    r.mark('bed', -30, 0, 15, PI / 2);
    m.zone('shelter', -30, 0, 15, 8, 5, 8);
    // Her apron hangs by the stove. The loose corner of LOST is in the pocket.
    const linen = deco({ tex: 'felt', tint: 0xf5cf9c, glow: 0.12 }),
      tape = deco({ tex: 'felt', tint: 0x6879bb }),
      fold = (u: number, v: number): P => [1.85 + u * (0.68 - v * 0.22), 24.32 + 1.66 * v + 0.034 * Math.sin(5 * u), -23.09 + 0.055 * Math.cos(8 * u) * (1 - v) - v * 0.12];
    m.box(1.85, 26.26, -23.39, 1.56, 0.24, 0.32, deco(oak));
    for (const s of [-1, 1]) {
      const x = 1.85 + s * 0.56;
      m.bar([x, 26.27, -23.42], [x, 26.34, -23.09], 0.058, deco(oak), 8);
      const loop: P = [x, 26.38, -23.19];
      m.bar(fold(s, 1), loop, 0.047, tape, 6);
      m.bar(loop, [x, 26.29, -23.32], 0.047, tape, 6);
    }
    for (let j = -6; j < 6; j++) for (const [a, b, col] of [[0, 0.06, linen], [0.06, 0.12, tape], [0.12, 0.61, linen], [0.61, 0.67, tape], [0.67, 1, linen]] as const)
      m.quad(fold(j / 6, a), fold((j + 1) / 6, a), fold((j + 1) / 6, b), fold(j / 6, b), col);
    put(r, 'ro-page-before', 1.85, 24.48, -22.94);
    k.nook(m, r, -33, 0, 17, 'mender', { yaw: 2.4 });
    k.nook(m, r, 32, 5, 10.4, 'cushions');
    k.nook(m, r, 24.4, 10, 9.6, 'mender', { yaw: 2.8 });
    // Washing, over to the first street, and low along the bend of the way: it is Monday.
    for (const [x0, z0, x1, z1, y, n] of [[7.6, -12.2, 12.8, -8.4, 6.4, 4], [-21.4, -11.8, -12.7, -7.8, 5, 6]] as const) {
      const line = (t: number): P => [x0 + (x1 - x0) * t, y - Math.sin(t * PI) * 0.7, z0 + (z1 - z0) * t];
      tube(m, Array.from({ length: 9 }, (_, i) => line(i / 8)), 0.035, pale, { n: 4, caps: false });
      for (const e of [0, 1]) m.bar([line(e)[0], 0, line(e)[2]], [line(e)[0], y + 0.3, line(e)[2]], 0.09, { ...oak, tint: 0x9098c8 }, 6);
      for (let i = 0; i < n; i++) {
        const [a, b] = [line((i + 0.7) / (n + 0.9)), line((i + 1.35) / (n + 0.9))],
          h = (n > 5 ? 1.5 : 1) + ((i * 7) % 4) * 0.3,
          foot = (p: P, o: number): P => [p[0] + o, p[1] - h, p[2] + 0.18];
        m.quad(foot(a, 0.06), foot(b, -0.04), b, a, deco({ tex: 'plain', tint: [0xe8e4f4, 0xffd890, 0x9cb0ec, 0xe8e4f4, 0xd88c7c][i % 5], glow: 0.05, double: true }));
      }
    }
    // From her door one looks back over all of it.
    r.mark('spawn.ro-3', -7.7, 0.02, -18.6, 0.58);
    r.mark('spawn.ro-6', 3.4, 24.02, -18.7, 0.35);
    for (const [x, y, z] of [[-20, 0, 4], [-8, 0, 10], [2, 0, 0], [22, 10, 8], [30, 20.4, 2]]) r.mark('rubbing', x, y, z);
  },
};
