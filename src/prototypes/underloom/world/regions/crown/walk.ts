/**
 * The Lightning Walk: a row of masts in the wind, and an umbrella. It is as wide as a barn and as blue as anything, it came from below in some storm or other, and
 * it stuck on the fourth mast, which went through it. Its handle has hold of the boards. Everybody who comes in by either door sees where they are going.
 *
 *   north    two landings: the Eaves' (26) and the Post's (30), from which one can drop to the other
 *   east     out, wind behind: a gangway hung in lengths from yard to yard, 23.6 down to 21.6, with a length gone out of it each time
 *   middle   a round floor about the fourth mast, under the umbrella
 *   west     back, wind in the face: half a round stage in the lee of every mast; and up a bent gangway to the Post
 *   south    a path that goes round one mast on the left and the next on the right; a gap; and an iron hoop as tall as a person, with an iron bird on it
 */
import { b, beam, bears, c, copper, dark, deco, iron, k, masts, mix, ring, timber, tube, type Coat, type Kit, type Mason, type P } from './roof';
import { SILL, tie } from './mouths';
import { rope, round, spline, way } from './turns';

const Q = Math.PI / 180,
  BLUE = 0x2f6fe0,
  /** Boards that have been out in it longest: nearly white. */
  pale: Coat = { tex: 'washedoak', tint: 0xaebccb, solid: 'wood', foot: 0, cell: 3 },
  under: Coat = { ...dark, tint: 0x8a8c94 },
  /** How far east of the last mast the hoop stands, so as to be seen past it. */
  VX = 1.95,
  cloth: Coat = { tex: 'rag', tint: BLUE, solid: false, double: true, cell: 99, uv: 1.8 },
  steel: Coat = { ...iron, tint: 0xb8c0cc, solid: false, cell: 99 },
  hemp: Coat = { tex: 'twist', tint: 0xd8d4c8, solid: false, uv: 0.4, cell: 99 };

/** A way in: three withies bent over it, each a size larger, so that from the door they are one frame, and over them a piece of that umbrella. */
function hoops(m: Mason, r: Kit, id: string, wider = 0.34, room = 0.5) {
  const q = r.doors[id];
  m.at(q.at[0], q.at[1], q.at[2], q.yaw, () => {
    const w = q.wide / 2 + room,
      h = q.high + 1,
      arc = (d: number, n = 10): P[] => Array.from({ length: n + 1 }, (_, i): P => {
        const a = (i / n) * Math.PI;
        return [-Math.cos(a) * (w + d * wider) * (1 + 0.1 * Math.sin(a)), (h + d * wider * 0.35) * Math.sin(a) ** 0.7 - (i % n ? 0 : 0.5), d + 0.25 * Math.sin(a)];
      }),
      [A, B, C] = [arc(0.3), arc(1.3), arc(2.3)];
    for (const a of [A, B, C]) tube(m, a, 0.13, { ...timber, solid: 'wood', cell: 99 }, { n: 6 });
    for (let i = 3; i < 8; i++)
      for (const [p, e] of [[A, B], [B, C]]) {
        const low = (v: P, by: number): P => [v[0], v[1] + 0.12 - by, v[2]],
          mid = (u: P, v: P): P => low([mix(u[0], v[0], 0.5), mix(u[1], v[1], 0.5), mix(u[2], v[2], 0.5)], 0.22);
        m.quad(mid(p[i], e[i]), mid(p[i + 1], e[i + 1]), low(p[i + 1], 0), low(p[i], 0), { ...cloth, glow: 0.2 });
        m.quad(low(e[i], 0), low(e[i + 1], 0), mid(p[i + 1], e[i + 1]), mid(p[i], e[i]), { ...cloth, glow: 0.2 });
      }
    for (const i of [2, 5, 8]) for (const a of [A, B, C]) m.bar([a[i][0], a[i][1] - 0.1, a[i][2] - 0.1], [a[i][0], a[i][1] + 0.1, a[i][2] + 0.1], 0.19, hemp, 6);
    m.zone('shelter', 0, 0, 1.2, q.wide + 1, h, 2.4);
    c.lamp(m, r, w - 0.35, q.high - 0.3, 1.3, { kind: 'wall', color: k.hue.glow, reach: 8, power: 1.2 });
  });
}

/** Stuck on the fourth mast. Eight widths; one is gone, and one has come off its rib and flies. */
function umbrella(m: Mason) {
  const R = 11.4,
    H = 5.2,
    // Leaning towards whoever comes in from the north, and a little to the east.
    n = [0.12, 0.95, -0.29],
    apex: P = [1.1, 34, -0.6],
    ex = [0.993, -0.125, 0],
    ez = [-0.036, -0.288, -0.957],
    at = (a: number, d: number, up: number): P => {
      const [x, z] = [Math.cos(a) * d, Math.sin(a) * d];
      return [0, 1, 2].map((i) => apex[i] + ex[i] * x + ez[i] * z + n[i] * up) as P;
    },
    top = (v: number) => -H * v ** 1.9,
    skin = (g: number, u: number, v: number): P => {
      const full = Math.sin(u * Math.PI);
      return at((g + u) * 45 * Q, R * v * (1 - 0.13 * full * v * v), top(v) - 0.35 * full * v + 0.5 * full * Math.sin(v * Math.PI));
    },
    N = 4,
    M = 6;
  for (let g = 0; g < 8; g++) {
    if (g === 5) continue;
    const tint = g % 2 ? 0x2468ff : 0x86c4ff;
    for (let i = 0; i < N; i++)
      for (let j = g === 2 ? 1 : 0; j < M; j++) {
        const [u0, u1, v0, v1] = [i / N, (i + 1) / N, j / M, (j + 1) / M];
        m.quad(skin(g, u0, v1), skin(g, u1, v1), skin(g, u1, v0), skin(g, u0, v0), { ...cloth, tint, glow: 0.72, solid: 'cloth' });
      }
    // Its hem.
    tube(m, Array.from({ length: N + 1 }, (_, i) => skin(g, i / N, 1)), 0.08, { ...hemp, tint: 0xeef2ff }, { n: 4, caps: false });
  }
  for (let g = 0; g < 8; g++) {
    const rib = Array.from({ length: M + 1 }, (_, j) => at(g * 45 * Q, R * (j / M) * 1.02, top(j / M) - 0.12));
    tube(m, rib, (t) => 0.13 - 0.06 * t, steel, { n: 5 });
    m.bar(rib[M], at(g * 45 * Q, R * 1.08, top(1) - 0.5), 0.17, { ...steel, tint: 0xf0d890 }, 6, 0.06);
    // The stretchers, from the collar on its stick.
    m.bar(at(0, 0, -6.2), rib[3], 0.07, steel, 4);
  }
  // The width that has come loose, down wind.
  const loose = (u: number, v: number): P => {
    const a = at((5 + u * (1 - v * 0.55)) * 45 * Q, R * 0.98, top(1));
    return [a[0] - 1.2 * v, a[1] - 0.8 * v + 1.1 * Math.sin(v * 7 + u * 2) * v, a[2] + 8.4 * v];
  };
  for (let j = 0; j < 7; j++) for (let i = 0; i < 2; i++) m.quad(loose(i / 2, (j + 1) / 7), loose((i + 1) / 2, (j + 1) / 7), loose((i + 1) / 2, j / 7), loose(i / 2, j / 7), { ...cloth, tint: 0x3a86ff, glow: 0.72 });
  // Its stick, beside the mast, and the crook at the end of that, round the edge of the floor.
  const [s0, s1]: P[] = [at(0, 0, 1.4), at(0, 0, -9)],
    foot: P = [-0.7, 21.9, 5.2];
  m.bar(at(0, 0, 0.3), s0, 0.16, { ...steel, tint: 0xf0d890 }, 6, 0.03);
  m.bar(s0, s1, 0.2, steel, 7);
  m.bar(at(0, 0, -5.8), at(0, 0, -6.6), 0.36, { ...steel, tint: 0xf0d890 }, 8);
  tube(m, spline([s1, [mix(s1[0], foot[0], 0.5), 23.4, mix(s1[2], foot[2], 0.5)], [foot[0], 20.9, 6.3], [foot[0], 19.7, 7.7], [foot[0], 20.3, 9], [foot[0], 21.7, 9.1]], 14), 0.34, { tex: 'limewood', tint: 0xf0b468, solid: 'wood', cell: 99 }, { n: 8 });
}

/** The spur's end. */
function vane(m: Mason, r: Kit) {
  round(m, 0.4, 24.6, 36.3, 0.1, 3.7, { n: 16, coat: pale, under, ribs: 6, lip: 0.06, straight: true });
  r.mark('vane', VX, 24.7, 36.4);
  const [y, z, R] = [26.3, 36.4, 1.55],
    hoop = Array.from({ length: 21 }, (_, i): P => [VX + Math.cos((i / 20) * 2 * Math.PI) * R, y + Math.sin((i / 20) * 2 * Math.PI) * R, z]);
  tube(m, hoop, 0.11, { ...copper, tint: 0xffa860, solid: false, cell: 99, glow: 0.2 }, { n: 6 });
  for (const [t, s] of [['N', 90], ['E', 0], ['W', 180]] as const) m.bar([VX + Math.cos(s * Q) * R, y + Math.sin(s * Q) * R, z], [VX + Math.cos(s * Q) * (R + 0.5), y + Math.sin(s * Q) * (R + (t === 'N' ? 0.9 : 0.5)), z], 0.06, steel, 5);
  // The bird, beak to the wind.
  const Y = y + R + 1.05,
    ink: Coat = { ...iron, tint: 0x525a68, solid: false, cell: 99 };
  tube(m, spline([[VX, Y + 0.5, z - 1.05], [VX, Y + 0.44, z - 0.7], [VX, Y + 0.05, z - 0.1], [VX, Y + 0.05, z + 0.5], [VX, Y + 0.35, z + 1.2]], 9), (t) => 0.06 + 0.24 * Math.sin(Math.min(1, t * 1.15) * Math.PI) ** 0.8, ink, { n: 7 });
  for (const s of [-1, 1]) {
    m.tri([VX + s * 0.1, Y + 0.2, z - 0.3], [VX + s * 1.25, Y + 0.95, z + 0.5], [VX + s * 0.1, Y + 0.12, z + 0.5], { ...ink, double: true });
    m.tri([VX, Y + 0.3, z + 1], [VX + s * 0.36, Y + 0.6, z + 1.7], [VX, Y + 0.44, z + 1.5], { ...ink, double: true });
  }
}

/** Where the Eaves' landing stops. Whoever comes through that mouth at a run has less than a second to see it: the last boards are painted, and the ropes turn in from both sides and leave open what one jumps through. */
function brink(m: Mason) {
  const [x, y, z] = [9.5, 26, -39.2],
    [dx, dz] = [-0.53, 0.848],
    // Along the way, and to its right.
    at = (t: number, side: number, up = 0): P => [x + dx * t - dz * side, y + up, z + dz * t + dx * side],
    n = 7,
    half = 1.52;
  for (let i = 0; i < n; i++) {
    const [p, q] = [mix(-half, half, i / n), mix(-half, half, (i + 1) / n)],
      paint: Coat = { ...pale, solid: false, cell: 99, tint: i % 2 ? [0xe0d6bc, 0xd2c8b0, 0xe6dcc4][(i >> 1) % 3] : [0xa8432c, 0x963a28, 0xb04a30, 0xa03e2a][i >> 1], glow: 0.14 };
    m.quad(at(-0.72, p, 0.035), at(-0.72, q, 0.035), at(0.05, q, 0.035), at(0.05, p, 0.035), paint);
    m.quad(at(0.06, p, -0.3), at(0.06, q, -0.3), at(0.06, q, 0.035), at(0.06, p, 0.035), paint);
  }
  for (const s of [-1, 1]) {
    const [foot, in_] = [at(-0.1, s * 1.5), at(-0.02, s * 0.85)];
    for (const [p, h] of [[foot, 1.75], [in_, 1.05]] as const) {
      m.bar([p[0], y - 0.3, p[2]], [p[0], y + h, p[2]], 0.075, deco({ ...timber, cell: 99 }), 6, 0.06);
      m.bar([p[0], y + h - 0.22, p[2]], [p[0], y + h - 0.04, p[2]], 0.078, deco({ tint: 0xa8432c, tex: 'washedoak', cell: 99 }), 6);
    }
    tube(m, [[foot[0], y + 1.4, foot[2]], [mix(foot[0], in_[0], 0.5), y + 1.02, mix(foot[2], in_[2], 0.5)], [in_[0], y + 0.88, in_[2]]], 0.045, hemp, { n: 4, caps: false });
  }
}

/** 28 x 36 x 88. */
export function walk(m: Mason, r: Kit) {
  masts(m, r);
  umbrella(m);
  hoops(m, r, 'kr-4', 0.1, 0.24);
  hoops(m, r, 'kr-5');
  // The landings, one over the other, each held off the wall by knees.
  way(m, [[11.3, 26, -43.94], [11.26, 26, -43], [11, 26, -41.6], [9.5, 26, -39.2]], [5.2, 5.3, 5.4, 3.2], { coat: pale, under, n: 6, thick: 0.2, rail: 'l' });
  // The Eaves' tie goes on under it, and its boards on top, to where one jumps: its end sticks out into the wind.
  tie(m, [[9.95, 26.03, -39.95], [10.65, 26.03, -41.1], [11.15, 26.03, -42.6], [11.3 + SILL, 26.03, -43.98]]);
  brink(m);
  beam(m, [11.2, 25.42, -43.7], [8.9, 25.42, -38.3], 0.8, 0.62, { ...dark, cell: 6 });
  round(m, -1.7, 30, -43.9, 0, 5.2, { from: Math.PI, to: 2 * Math.PI, n: 12, coat: pale, under, ribs: 5, lip: 0.06, straight: true });
  // A tongue of boards from the higher: off its end one is on the lower.
  way(m, [[2.6, 29.97, -41.8], [5, 29.7, -41.7], [7.6, 29, -41.7]], [2.6, 2, 1.7], { coat: pale, under, n: 5, thick: 0.12 });
  for (const s of [-1, 1]) tube(m, [[s * 0.5, 35.8, -36], [7, 29.2, -41.7 + s * 0.8]], 0.045, hemp, { n: 4, caps: false });
  for (const [x, y] of [[9.4, 26], [12.8, 26], [-4.6, 30], [1.2, 30]]) {
    m.bar([x, y - 4.4, -43.7], [x, y - 0.4, -40.4], 0.17, { ...dark, solid: false, cell: 99 }, 6, 0.13);
    m.bar([x, y - 4.6, -43.72], [x, y - 0.3, -43.72], 0.15, { ...dark, solid: false, cell: 99 }, 6);
  }
  ring(r, 8, 32.6, -33);
  tube(m, spline([[0, 31.6, -36], [2.6, 33.2, -35], [5.6, 33.9, -33.8], [8, 33.3, -33]], 7), (t) => 0.24 - 0.1 * t, { ...timber, solid: 'wood', cell: 99 }, { n: 6 });
  b.cable(m, [0, 35.7, -36], [6, 34, -33.7], { r: 0.05, sag: 0.05, bare: 'ab', hold: false, coat: bears.rope });

  // Out: hung in lengths, each with its ends in the air.
  const hang = (pts: P[], w: number[], mast: number) => {
    const line = way(m, pts, w, { coat: pale, under, rail: 'l', n: 7, thick: 0.12, tint: 0xd8d4c8 });
    for (const i of [1, 6]) tube(m, [[0.4, line[i][1] + 9 + i / 3, mast], [line[i][0] - 0.2, line[i][1], line[i][2]]], 0.045, hemp, { n: 4, caps: false });
    // The last board at each end hangs by one nail.
    for (const [i, s] of [[0, -1], [7, 1]]) beam(m, [line[i][0] - 0.6, line[i][1] - 0.1, line[i][2] + s * 0.2], [line[i][0] + 0.5, line[i][1] - 0.75, line[i][2] + s * 0.55], 0.4, 0.09, { ...pale, solid: false, cell: 99 });
  };
  hang([[5.4, 24, -27.6], [4.8, 23.6, -24], [4.7, 23.1, -19.6]], [2.2, 4.8, 1.8], -24);
  hang([[4.8, 22.8, -16.2], [4.7, 22.6, -12], [4.5, 22.2, -7.6]], [1.8, 4.6, 1.8], -12);
  way(m, [[4.2, 21.9, -4.4], [3.4, 21.62, -2.4]], [1.8, 2.4], { coat: pale, under, n: 2, thick: 0.1 });
  // The turn, dry in the middle and wet all round.
  round(m, 0, 21.6, 0, 0.5, 6.4, { n: 22, coat: pale, under, ribs: 8, lip: 0.06, straight: true });
  rope(m, Array.from({ length: 11 }, (_, i): P => [Math.cos((-60 + i * 14) * Q) * 6.2, 21.6, -Math.sin((-60 + i * 14) * Q) * 6.2]), 0xd8d4c8);
  // Back: in the lee.
  for (const [z, y, R] of [[-24, 23.6, 5.3], [-12, 22.6, 4.9]]) {
    round(m, 0, y, z, 0.5, R, { from: 74 * Q, to: 286 * Q, n: 11, coat: pale, under, ribs: 5, lip: 0.06 });
    for (const a of [110, 180, 250]) m.bar([Math.cos(a * Q) * 0.4, y - 3.8, z - Math.sin(a * Q) * 0.4], [Math.cos(a * Q) * (R - 0.6), y - 0.4, z - Math.sin(a * Q) * (R - 0.6)], 0.13, { ...dark, solid: false, cell: 99 }, 5);
  }
  way(m, [[-3.4, 23.58, -26.6], [-5.8, 25, -30.4], [-5.9, 27.6, -35.4], [-3.6, 29.96, -39.8]], [2.8, 2, 2, 3], { coat: pale, under, rail: 'l', n: 12, thick: 0.12, tint: 0xd8d4c8 });
  tube(m, [[0, 35.8, -36], [-5, 28, -36.2]], 0.05, hemp, { n: 4, caps: false });
  // South: round one, round the other.
  const path = way(m, [[1.4, 21.56, 6], [2.9, 20.95, 9.2], [2.5, 20.6, 12.4], [0.2, 21.1, 16.4], [-2, 22.6, 19.6], [-2.5, 23.6, 22.8], [-1.2, 24.5, 25.8]], [2.4, 2, 2.6, 1.8, 1.8, 2.8, 1.4], { coat: pale, under, rail: 'r', n: 18, thick: 0.12, tint: 0xd8d4c8 });
  for (const [i, z] of [[5, 12], [8, 12], [12, 24], [15, 24]]) tube(m, [[0, path[i][1] + 8, z], [path[i][0], path[i][1], path[i][2]]], 0.045, hemp, { n: 4, caps: false });
  vane(m, r);
  // And home from there, for whoever got over: the wind lets nobody jump back. A line of boards with its end in the air, too high to be a way out.
  const home = way(m, [[-2.6, 24.56, 34.8], [-6.2, 24.5, 30], [-6.8, 24.3, 21], [-5.4, 24.1, 14], [-1.6, 23.9, 10.6]], [2, 1.5, 1.3, 1.4, 1.7], { coat: pale, under, rail: 'l', n: 16, thick: 0.12, tint: 0xd8d4c8 });
  for (const [i, z] of [[4, 24], [8, 24], [11, 12], [15, 12]]) tube(m, [[0, home[i][1] + 7, z], [home[i][0], home[i][1], home[i][2]]], 0.045, hemp, { n: 4, caps: false });

  k.nook(m, r, -4.6, 21.6, 1.8, 'rope', { yaw: 0.6 });
  k.nook(m, r, 12.6, 26, -42.4, 'slater', { yaw: 3.6 });
  // Washing, from when somebody was here long enough to have some.
  b.cable(m, [-1, 26.6, -23.6], [-1, 25.8, -12.4], { r: 0.03, sag: 0.5, bare: 'ab', hold: false, coat: bears.rope });
  for (let i = 0; i < 6; i++) {
    const z = -21.6 + i * 1.2;
    m.quad([-1, 25.72, z], [-1, 25.72, z + 0.8], [-1.5, 24.8 - (i % 3) * 0.16, z + 0.9], [-1.5, 24.8 - (i % 3) * 0.16, z + 0.1], deco({ tex: 'stormcloth', tint: [0xe8dcc0, 0xb0a898, 0xd8d0c0][i % 3], cell: 99, double: true }));
  }
  r.mark('den', 0, 28, -18);
  r.mark('den', 0, 26, 18);
  r.mark('kite', 0, 30, 6);
}
