/**
 * The Sword-Arm: one line. The roof ends in the doorway, and all there is after that is the arm the whole reed hangs from, going down into the valley, and a gangway
 * no wider than a bed that hangs from it by strings, like the bottom of a harp.
 *
 *   north     what is left of the roof (4 up), and the two legs that carry the pivot, astride the door
 *   middle    the gangway, sixty metres of it, bending in under the arm; a branch goes down west to where the arm comes for you (`re-arm`)
 *   south     it goes up on to the back of the arm at its lowest; one turns round there, and sees where it goes
 *   the arm   and back up it, on foot, to a bed and a lamp on a shelf at its side: the last thing on the roof
 */
import { b, beam, bears, c, chance, deco, dist, duck, iron, k, lead, mixP, shade, slates, tube, turned, type Coat, type Kit, type Mason, type P } from './roof';
import { round, scales, spline, way } from './turns';
import { ring } from '../../kits/line';

const oak: Coat = { tex: 'blackoak', tint: 0xb4a894, solid: 'wood', foot: 0, cell: 4 },
  cast: Coat = { ...iron, tint: 0x8c8a90 },
  pale: Coat = { tex: 'twist', tint: 0xa68c78, solid: false, uv: 0.4, cell: 99, glow: 0.03 };
/** Its middle line, where world/frame.ts has it: 6 m wide and 3 thick, all the way down to the comb. */
const LINE: P[] = [[-6, 38, -36], [-7, 14, 18], [-7.746, 0.57, 37.4]];
/** Its middle at that z, and how high its back is there. */
const on = (z: number): P => (z < 18 ? mixP(LINE[0], LINE[1], (z + 36) / 54) : mixP(LINE[1], LINE[2], (z - 18) / 19.4));
const back = (z: number) => on(z)[1] + (z < 18 ? 1.59 : 1.77);
/** The shelf with the bed on it. */
const BED = -18.6;

/** 28 x 40 x 80. */
export function swordarm(m: Mason, r: Kit) {
  const n = chance(m, 0, 0, 0, 12);
  // The arm itself: oak, with a cast collar on it wherever two baulks meet.
  for (let i = 1; i < LINE.length; i++) beam(m, LINE[i - 1], LINE[i], 5.8, 2.9, oak);
  for (const z of [-31, -9, 9]) beam(m, on(z - 0.5), on(z + 0.5), 6.3, 3.2, { ...cast, cell: 4 });
  // Splines the length of the baulks, and brass dogs drawing the two
  // halves of each collar together. The thick one is for the pivot.
  const brass = { ...k.copper, tint: 0xeeb274, cell: 99 };
  for (const s of [-1, 1]) {
    for (const [a, b] of [[-35.5, 18], [18, 36.5]]) for (let i = 0; i < 3; i++) {
      const ridge = (z: number): P => [on(z)[0] + s * (1.46 + 0.53 * i), back(z) - 0.035, z];
      beam(m, ridge(a), ridge(b), 0.16, 0.12, deco({ ...oak, tint: i === 2 ? 0x48342c : 0x725039 }));
    }
    for (const z of [-31, -9, 9]) {
      const at = (u: number, d: number): P => [on(z + d)[0] + u * s, back(z + d) + 0.19, z + d];
      for (const t of [-0.47, 0.47]) beam(m, at(0, t), at(3.12, t), 0.125, 0.115, brass);
      for (const u of [1.22, 1.86, 2.54, 2.95]) {
        const [x, y] = at(u, 0);
        turned(m, x, y - 0.07, z, [[0, 0.18], [0.095, 0.18], [0.135, 0.1]], 8, brass);
      }
    }
  }
  // Its back has been walked on, up the middle, by one pair of feet a night. Battens to stand on.
  for (let z = 35.4; z > -17; z -= 1.15) {
    const p = on(z),
      steep = z > 18;
    m.bar([p[0] - 0.9, back(z) + 0.02, z], [p[0] + 0.9, back(z) + 0.02, z], 0.07, deco({ ...duck, tint: shade(0xc8b498, 0.8 + n() * 0.4) }), 4);
    if (steep) z += 0.45;
  }
  for (let z = -16; z < 35; z += 4.25) {
    const e = Math.min(z + 4.25, 35.4);
    if (z < 18 && e > 18) continue;
    const f = (q: number, s: number): P => [on(q)[0] + s * 0.62, back(q) + 0.03, q];
    m.quad(f(z, -1), f(e, -1), f(e, 1), f(z, 1), deco({ ...oak, tint: 0xf4e4c4 }));
  }

  // The pivot: a pin as thick as a cottage, and two legs that stand either side of the door and lean out over nothing to hold it.
  tube(m, [[-10.4, 37.6, -35.6], [-1.4, 37.6, -35.6]], 1.25, { ...cast, solid: false }, { n: 12 });
  for (const s of [-1, 1]) {
    const x = -6 + s * 3.7;
    tube(m, [[x - 0.35, 37.6, -35.6], [x + 0.35, 37.6, -35.6]], 1.9, { ...cast, tint: 0x77747c, solid: false }, { n: 12 });
  }
  const q = r.doors['kr-10'],
    w = q.wide / 2 + 0.55,
    leg = (from: P, to: P, t: number) => beam(m, from, to, t, t, { ...cast, cell: 5 });
  const feet: P[] = [[q.at[0] - w, 3.4, -38.6], [q.at[0] + w, 3.4, -38.6]],
    heads: P[] = [[-2.6, 37.2, -36.4], [-1.5, 37.2, -35.2]];
  for (const i of [0, 1]) leg(feet[i], heads[i], 0.62);
  for (const t of [0.17, 0.34, 0.53, 0.74]) m.bar(mixP(feet[0], heads[0], t), mixP(feet[1], heads[1], t + 0.05), 0.12, deco({ ...cast, cell: 5 }), 5);
  leg([-13.4, 0, -38.4], [-9.6, 37.2, -36], 0.62);
  leg([-9.4, 0, -39.4], [-9.4, 37.2, -36], 0.5);
  // The doorway is what is between them, with a plate over it.
  m.at(q.at[0], q.at[1], q.at[2], q.yaw, () => {
    m.box(0, q.high, 0.3, q.wide + 1.7, 0.34, 0.56, { ...cast, cell: 3 });
    for (const s of [-1, 1]) m.box(s * (q.wide / 2 + 0.2), 0, 0.3, 0.4, q.high, 0.54, { ...cast, cell: 3 }, 'b');
    m.box(0, 0.024 - 0.5, 0.325, q.wide + 1, 0.5, 0.57, { ...cast, foot: 0 }, 'b', { ...lead, cell: 3 });
  });
  // The last of the roof. It has broken off along the slates.
  c.ledge(m, 5.4, 3.4, -37.77, 8.6, 0.6, 4.2, { ...slates, cell: 3 }, { lip: 0x8890a0 });
  for (let i = 0; i < 11; i++) {
    const x = 1.1 + i * 0.782,
      l = 0.4 + n() * 1.5,
      z = -35.66;
    m.quad([x, 4 - l * 0.1, z + l], [x + 0.78, 4 - l * 0.08, z + l * (0.7 + n() * 0.5)], [x + 0.78, 3.99, z], [x, 3.99, z], { ...slates, cell: 3, double: true });
  }
  for (const [x, l] of [[1.6, 3.4], [3.3, 1.8], [7.4, 4.2], [9.2, 2.6]] as const) beam(m, [x, 3.2, -39], [x + 0.2, 3 - l * 0.12, -35.6 + l], 0.26, 0.34, deco({ tex: 'rainwood', tint: 0x9c8c80 }));

  // There is a torn bed of boards below the last course of slate.
  for (let i = 0; i < 13; i++) {
    const x = 1.28 + i * 0.676;
    beam(m, [x, 3.82, -37], [x + 0.07, 3.68, -35.36 + 0.66 * Math.sin(i * 2.3)], 0.65, 0.31, oak);
  }
  // The gangway, and the strings it hangs by.
  const path = way(m, [[5.3, 4.02, -36.4], [4.9, 3.9, -30], [2.4, 3.35, -17], [-0.6, 3.1, -3], [-2.2, 3.05, 11], [-2.9, 3.15, 23], [-3.5, 3.47, 34.6]], 1.6, { n: 36, coat: { ...duck, tint: 0xe8dcc8 }, thick: 0.12 });
  path.forEach((p, i) => {
    if (!i || i > 33) return;
    const e = path[i - 1],
      d = Math.hypot(p[0] - e[0], p[2] - e[2]),
      [nx, nz] = [-(p[2] - e[2]) / d, (p[0] - e[0]) / d];
    const z = p[2],
      up: P = [on(z)[0] + 2.7, on(z)[1] - 1.2, z];
    // A narrow strip of beech where the rigger walks. Join it down to
    // the ring as well, so one can pick the turning out among the strings.
    for (let j = 0; j < 4; j++) {
      const [x, y, z] = mixP(e, p, (j + 0.5) / 4), w = 0.6 + 0.06 * Math.sin(i * 7 + j * 8);
      beam(m, [x - nx * w, y + 0.004, z - nz * w], [x + nx * w, y + 0.004, z + nz * w], d / 4 - 0.025, 0.058,
        deco({ ...duck, tint: shade(0xffd693, 0.77 + 0.22 * Math.cos(j * 1.62 + i * 2)), cell: 99 }));
    }
    if (i % 4 === 0) {
      const x = p[0] + nx * 0.74, z = p[2] + nz * 0.74;
      turned(m, x, p[1] - 0.16, z, [[0, 0.16], [0.43, 0.1], [0.5, 0.19], [0.57, 0.11]], 8, brass);
      if (i % 8 === 0) c.lamp(m, r, x, p[1] + 0.36, z, { kind: 'post', h: 0.6, color: 0xffb460, power: 1.5, reach: 6 });
    }
    for (const s of [-1, 1]) {
      if (i % 2 && s < 0) continue;
      const foot: P = [p[0] + nx * s * 0.78, p[1] - 0.1, p[2] + nz * s * 0.78];
      if (dist(foot, up) < 3) continue;
      // Every one is another length, so every one would be another note.
      m.bar(foot, up, 0.028, pale, 3);
    }
    if (i % 3 === 0) m.bar([p[0] - nx * 0.95, p[1] - 0.24, p[2] - nz * 0.95], [p[0] + nx * 0.95, p[1] - 0.24, p[2] + nz * 0.95], 0.09, deco({ ...cast, cell: 9 }), 5);
  });
  // One has gone. What was left of it has been tied up, tidily, out of the way.
  tube(m, spline([[-3.2, 21, 1], [-2.6, 15, 1.4], [-3.4, 10.6, 2], [-2.7, 9.4, 2.6], [-3.3, 9, 1.8]], 12), 0.028, pale, { n: 3, caps: false });

  // Down to where the arm comes for you.
  way(m, [[-0.9, 3.06, -2.6], [-3.4, 2.7, -1.6], [-7, 1.2, -1], [-10.6, 0.03, -1]], 1.4, { n: 9, coat: { ...duck, tint: 0xd8c8b0 }, thick: 0.1 });
  tube(m, [[-0.9, 3.11, -2.6], [-3.4, 2.75, -1.6], [-7, 1.25, -1], [-10.6, 0.08, -1]], 0.068, deco(brass), { n: 6 });
  c.lamp(m, r, -11.45, 0.02, 0.49, { kind: 'post', h: 1.6, color: 0xffb460, power: 1.9, reach: 8 });
  // An old sail bent to the lip of the lift. Miss the turn under the
  // collar and you slide down into the belly, with the lamp ahead.
  const sail = Array.from({ length: 19 }, (_, j) => {
    const u = j / 18, bow = Math.sin(Math.PI * u);
    return Array.from({ length: 9 }, (_, i): P => {
      const s = (i - 4) / 4;
      return [-11.88 + s * (1.84 + 1.15 * u + 0.34 * bow), 0.14 + 2.84 * u ** 3 + 0.61 * s * s * bow, -3.39 - 15.71 * u];
    });
  });
  const canvas: Coat = { tex: 'awning', tint: 0x8993a7, solid: 'cloth', cell: 3, uv: 2 };
  scales(m, sail, canvas, { thick: 0.067, under: canvas });
  for (const i of [0, 8]) {
    tube(m, sail.map(row => row[i]), 0.093, pale, { n: 6 });
    m.bar(sail[18][i], on(-19.1), 0.077, pale, 6);
    m.bar(sail[0][i], [-12 + (i - 4) * 0.32, -0.04, -2.7], 0.095, pale, 6);
  }
  beam(m, sail[18][0], sail[18][8], 0.28, 0.25, deco(oak));
  // The rigger left the same red and buff ticking on both shoes.
  // The west side is clear of the strings, straight down past the collar.
  const shoe = (n: number) => deco({ tex: 'awning', tint: n % 2 ? 0xe86237 : 0xffd38a, glow: 0.28, double: true });
  for (let j = 0; j < 7; j++) {
    const at = (s: number, u: number, h: number): P => {
      const z = -17.4 + u * 0.27;
      return [on(z)[0] - s, back(z) + h, z];
    };
    const end = (i: number): P => at(3.1, i, -1.38 - 0.2 * Math.sin(i * 1.6));
    m.quad(at(1.31, j, 0.087), at(1.31, j + 1, 0.087), at(3.07, j + 1, 0.087), at(3.07, j, 0.087), shoe(j));
    m.quad(at(3.07, j, 0.087), at(3.07, j + 1, 0.087), end(j + 1), end(j), shoe(j));
    m.bar(at(1.39, j + 0.5, -0.14), at(1.39, j + 0.5, 0.105), 0.057, brass, 6);
    const lip = (u: number, y: number): P => [-13.95 + 3.86 * Math.sin(0.37 + u * 0.155), y, -1 - 3.86 * Math.cos(0.37 + u * 0.155)];
    m.quad(lip(j, 0.047), lip(j + 1, 0.047), lip(j + 1, -0.03), lip(j, -0.03), shoe(j));
    m.tri(lip(j, 0.047), lip(j + 1, 0.047), [-12.65, 0.047, -2.16], shoe(j));
  }
  round(m, -13.95, 0.02, -1, 0, 4, { from: -Math.PI / 2, to: Math.PI / 2, n: 8, thick: 0.05, ribs: 0, coat: { ...cast, tint: 0xa4a0a0 }, rim: cast });
  const e = r.doors['re-arm'];
  m.at(e.at[0], e.at[1], e.at[2], e.yaw, () => {
    // A ring the size of a mill wheel, on edge, and the chain it is lifted by.
    tube(m, ring(0, e.high * 0.44, 0.4, e.high * 0.44 + 1, { up: true, n: 18, turns: 0.8, from: Math.PI * 1.2 }), 0.24, { ...cast, cell: 99 }, { n: 7 });
    m.bar([0, e.high * 0.88 + 1.1, 0.4], [0, 19, 4.6], 0.09, deco({ tex: 'twist', tint: 0x9a94a0, uv: 0.4 }), 5);
    m.box(0, -0.01, 0.3, e.wide + 1.2, 0.05, 0.56, { ...cast, foot: 0 }, 'b');
  });

  // Where it goes up on to the arm: a round floor the arm comes down through.
  round(m, -6.5, 3.48, 36.3, 0, 3.55, { n: 14, coat: { ...duck, tint: 0xe0d0b8 }, ribs: 4 });

  // The shelf, and what somebody has carried up here.
  const Y = back(BED + 1.6) - 0.02,
    x0 = on(BED)[0] + 2.7;
  b.joistFloor(m, x0 + 2.5, Y, BED - 1, 5, 7.2, { top: { ...duck, tint: 0xf0dcc0, cell: 3 }, b: { ...bears, wood: { tex: 'rainwood', tint: 0x9c8c80 } } });
  for (const z of [BED - 4, BED - 1, BED + 2]) beam(m, [x0 + 0.1, Y - 3.4, z], [x0 + 4.4, Y - 0.6, z], 0.3, 0.36, deco({ tex: 'rainwood', tint: 0x9c8c80 }));
  r.mark('bed', x0 + 2.2, Y, BED - 0.5, Math.PI);
  // A frayed bed-ticking awning. Its open side faces the lamp and the nest.
  const cloth: Coat = { tex: 'awning', tint: 0x6d8895, solid: 'cloth', cell: 99, double: true };
  const point = (u: number, v: number): P => [x0 + 0.26 + 4.5 * u,
    Y + 4.54 - 0.67 * u - Math.sin(v * Math.PI) * (0.36 + 0.16 * Math.sin(4 * Math.PI * u)), BED - 4.1 + 5.34 * v];
  for (const u of [0, 1]) for (const v of [0, 1]) {
    const p = point(u, v);
    beam(m, [p[0], Y - 0.18, p[2]], p, 0.18, 0.18, oak);
    if (!u) beam(m, p, point(1, v), 0.16, 0.16, oak);
  }
  for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) {
    const u = i / 8, v = j / 8;
    m.quad(point(u, v), point(u, v + 0.125), point(u + 0.125, v + 0.125), point(u + 0.125, v), i % 4 ? cloth : { ...cloth, tint: 0xe9cf97 });
  }
  // Whoever wakes in it looks north, straight down on the nest and past that on the town.
  // One lamp, on a pole, so that it can be seen from the other end.
  c.lamp(m, r, x0 + 4.6, Y, BED + 2.2, { kind: 'post', h: 4.4, color: k.hue.glow, reach: 13, power: 2.2 });
  r.halo(x0 + 4.6, Y + 4.4, BED + 2.2, 0xffd890, 7, 0.75, 0.2);
  m.zone('shelter', x0 + 2, Y, BED - 0.6, 6, 4, 5);
  turned(m, x0 + 3.9, Y, BED - 1.8, [[0, 0.26], [0.26, 0.28], [0.36, 0.12], [0.42, 0.12]], 8, deco({ ...cast, tint: 0xb87850, cell: 99 }), { caps: 'top' });
  // It has iron on it to draw the weather, as everything up here has: a spike at each collar.
  for (const z of [-9, 9]) {
    m.bar([on(z)[0] + 2.8, back(z), z], [on(z)[0] + 2.8, back(z) + 5, z], 0.07, { ...cast, cell: 9 }, 5, 0.02);
  }
  m.bar([-9.6, 3.5, 36.8], [-9.9, 9.6, 37], 0.08, { ...cast, cell: 9 }, 5, 0.02);
  m.lamp(4, 9, 4, 0xe0e8f0, 26, 0.7);
}
