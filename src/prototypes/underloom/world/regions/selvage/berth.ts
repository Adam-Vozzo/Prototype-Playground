/**
 * The Berth: one clock, one bench, and the track one waits for. A quay along the west side of it and nothing at all on the other, so that whoever sits down has the
 * rails in front of them and the evening behind the rails. The track goes level past the quay and then up, through hoop after hoop, each a little smaller than the
 * last, to where the light is another colour. The stair to the same place keeps to the edge. No trains, until there is one.
 */
import { bag } from '../../kits/red';
import { Color } from 'three';
import type { Mason } from '../../../areas/mason';
import { laid } from '../../../look/paint';
import type { Shape } from '../../types';
import { bearer, cable, hanger, joistFloor } from '../../kits/bearers';
import { beam, clutter, deco, lamp, railing, ring, tube, type P } from './kit';
import { boards as plank, green, iron, portal, skirt, steps, timber as dark } from './bits';
import { canopy, handrails, lastPier } from './platform';
import { timetable } from './timetable';

/** Out here it is always just after sunset: violet wood, and what is lit is lit by lamps. */
const boards = { ...plank, tex: 'washedoak', tint: 0xc8b2a8 },
  timber = { ...dark, tex: 'washedoak', tint: 0x9a7c88 },
  frame = { ...bearer, wood: { ...bearer.wood, tint: 0x94889a } };

/** Distance along the plan, measured from the old straight. Turn east before the stair to the Reed. */
export const TRACK = { x: 0.3, low: -0.45, from: -10.3, bend: -3.4, to: 18 },
  STEEP = 0.48;
const turn = -0.5, radius = 9, tangent = turn + radius * Math.PI / 2;
export function railAt(d: number, across = 0, along = 0) {
  const yaw = Math.min(Math.PI / 2, Math.max(0, (d - turn) / radius)),
    run = along + Math.max(0, d - tangent);
  return {
    x: TRACK.x + radius + (across - radius) * Math.cos(yaw) + run * Math.sin(yaw),
    z: Math.min(d, turn) + (radius - across) * Math.sin(yaw) + run * Math.cos(yaw),
    yaw,
  };
}
const on = (d: number) => TRACK.low + Math.max(0, d - TRACK.bend) * STEEP;

/** The two halves of the quay: their middles, and which way their boards run. */
const MAIN = { x: -8.35, z: -9.55, yaw: 0 },
  BENCH = { x: -11.3, z: -1.05, yaw: Math.PI / 2 };

/**
 * What eleven generations of waiting do to a floor. Up and down in front of the bench, till the boards were through, and round again over the new ones; from the
 * door to the edge, and back; round the fire. And whoever was too small to be worried had a piece of chalk.
 */
function waited(m: Mason) {
  /** How far from a line of points. */
  const off = (pts: readonly (readonly [number, number])[], x: number, z: number) => {
    let least = 99;
    for (let i = 0; i + 1 < pts.length; i++) {
      const [[ax, az], [bx, bz]] = [pts[i], pts[i + 1]],
        [u, v] = [bx - ax, bz - az],
        t = Math.max(0, Math.min(1, ((x - ax) * u + (z - az) * v) / (u * u + v * v)));
      least = Math.min(least, Math.hypot(x - ax - u * t, z - az - v * t));
    }
    return least;
  };
  const soft = (from: number, to: number, d: number) => {
      const t = Math.max(0, Math.min(1, (d - from) / (to - from)));
      return 1 - t * t * (3 - 2 * t);
    },
    /** Up and down before the bench. By now it is an oval. */
    [cx, cz] = [-6.6, -6.3],
    out = [[-12.7, -16], [-12.2, -14.2], [-10.6, -12.6], [-8.2, -11.2], [-5.6, -10], [-3.9, -8.5], [-2.6, -7]] as const,
    home = [[-12.7, -15.6], [-13, -13], [-12.8, -10], [-13, -7], [-13.1, -3.2], [-13.2, -1.4], [-13.4, 1.1]] as const,
    /** 0 as it was laid, 1 rubbed pale. */
    worn = (x: number, z: number) => {
      const [u, v] = [(x - cx) / 3, (z - cz) / 2],
        oval = Math.abs(Math.hypot(u, v) - 1) * 2.4 + 0.12 * Math.sin(x * 2.1 + z * 3.3),
        fire = Math.abs(Math.hypot(x + 13.8, z + 9.4) - 1.55);
      return Math.min(1, Math.max(soft(0.15, 0.7, oval), 0.72 * soft(0.15, 0.85, off(out, x, z) + 0.14 * Math.sin(z * 1.9 - x)), 0.6 * soft(0.05, 0.75, off(home, x, z)), 0.6 * soft(0.05, 0.6, fire)));
    },
    soot = (x: number, z: number) => soft(0.35, 1.25, Math.hypot(x + 13.8, z + 9.4) + 0.1 * Math.sin(Math.atan2(x + 13.8, z + 9.4) * 3));
  // The sheet the floor is painted with has eight boards to it, and every board has worn at its own pace: soft along the grain, a step at each seam.
  const sheet = laid('washedoak'),
    seams = [0, 17, 35, 55, 72, 90, 109, 126].map((k) => (k / 144) * sheet),
    [old, pale, black, c] = [new Color(), new Color(0xfff0dc), new Color(0x5a4648), new Color()];
  const rub = (half: typeof MAIN, wide: number, deep: number, tint: number, y: number) =>
    m.at(half.x, y, half.z, half.yaw, () => {
      const edges: number[] = [-wide / 2];
      for (let k = Math.floor(-wide / 2 / sheet); k * sheet < wide / 2; k++) for (const q of seams) if (k * sheet + q > -wide / 2 + 0.05 && k * sheet + q < wide / 2 - 0.05) edges.push(k * sheet + q);
      edges.push(wide / 2);
      const n = Math.round(deep / 0.42);
      for (let i = 0; i + 1 < edges.length; i++) {
        const chance = Math.abs((Math.sin(i * 12.9898 + wide) * 43.7) % 1),
          pace = 0.62 + 0.5 * chance,
          slip = ((chance * 7) % 1) * 0.5 - 0.25,
          at = (x: number, z: number) => {
            const [X, Z] = half.yaw ? [half.x + z + slip, half.z - x] : [half.x + x, half.z + z + slip],
              [w, s] = [Math.min(1, worn(X, Z) * pace), soot(X, Z) * Math.min(1, pace)];
            return { much: w + s, tint: c.copy(old.setHex(tint)).lerp(pale, w).lerp(black, s).getHex() };
          };
        for (let j = 0; j < n; j++) {
          const [x0, x1, z0, z1] = [edges[i], edges[i + 1], (j / n - 0.5) * deep, ((j + 1) / n - 0.5) * deep],
            four = [at(x0, z1), at(x1, z1), at(x1, z0), at(x0, z0)];
          if (four.every((q) => q.much < 0.02)) continue;
          m.quad([x0, 0.006, z1], [x1, 0.006, z1], [x1, 0.006, z0], [x0, 0.006, z0], { ...boards, tint, solid: false, cell: 9 }, undefined, { tint: four.map((q) => q.tint) });
        }
      }
    });
  rub(MAIN, 14.1, 12.7, 0xac9692, 0);
  rub(BENCH, 4.3, 8.2, 0xa08a88, -0.03);
  // Where it went through there are new boards on, nailed by whoever was waiting, with what there was.
  for (const [w, wide, tints] of [[0.5, 3, [0x7fa894, 0xe8c088, 0x8a6a78]], [2.75, 2, [0xd8886a, 0xf0dcb8]], [5.54, 4, [0xe8c088, 0x8c94a8, 0xf0dcb8, 0x7fa894]]] as const)
    m.at(cx + Math.sin(w) * 3, 0, cz + Math.cos(w) * 2, w + 0.1, () => tints.forEach((tint, i) => {
      const x = (i - (wide - 1) / 2) * 0.34;
      m.box(x, 0.02, ((i * 7) % 3) * 0.09 - 0.09, 0.31, 0.035, 1.25 + ((i * 5) % 3) * 0.12, { ...boards, tint, solid: false, cell: 9 }, 'b');
      for (const s of [-1, 1]) m.box(x, 0.055, s * 0.5, 0.05, 0.008, 0.05, deco({ ...iron, tint: 0x4a4450, cell: 9 }), 'b');
    }));
  // One to eight, and home. The stone is on five.
  const chalk = deco({ tex: 'plaster', tint: 0xf8f0e0, cell: 9 }),
    s = 0.62;
  m.at(-9.9, 0, -14.7, -1.95, () => {
    const line = (x0: number, z0: number, x1: number, z1: number) => {
      const l = Math.hypot(x1 - x0, z1 - z0),
        [u, v] = [((z1 - z0) / l) * 0.025, ((x1 - x0) / l) * 0.025];
      m.quad([x0 - u, 0.02, z0 + v], [x1 - u, 0.02, z1 + v], [x1 + u, 0.02, z1 - v], [x0 + u, 0.02, z0 - v], chalk);
    };
    const box = (x: number, row: number, n: number) => {
      const z = -row * s,
        [a, b] = [x - s / 2, x + s / 2],
        o = 0.02 * Math.sin(n * 5);
      line(a, z + o, b, z);
      line(b, z, b + o, z - s);
      line(b, z - s, a, z - s + o);
      line(a, z - s, a + o, z);
      const [u, h] = [n / 10, s * 0.62];
      m.quad([x - h * 0.33, 0.021, z - 0.12], [x + h * 0.33, 0.021, z - 0.12], [x + h * 0.33, 0.021, z - 0.12 - h], [x - h * 0.33, 0.021, z - 0.12 - h], deco({ tex: 'numeral', tint: 0xf8f0e0, cell: 9 }), [[u + 0.002, 0], [u + 0.098, 0], [u + 0.098, 1], [u + 0.002, 1]]);
    };
    [[0], [0], [-0.5, 0.5], [0], [-0.5, 0.5], [0]].reduce((n, row, i) => (row.forEach((q, j) => box(q * s, i, n + j)), n + row.length), 1);
    m.bar([0.16, 0.02, -3.3 * s], [0.16, 0.07, -3.3 * s], 0.08, deco({ tex: 'plain', tint: 0x7fa894, cell: 9 }), 7);
  });
}

export const berth: Shape = (m, r) => {
  r.daylight();
  r.outlook();
  const oak = { ...timber, cell: 4 },
    coat = { ...timber, cell: 5 },
    rail = { style: 'wood', tint: 0x8c7e8c } as const;
  portal(m, r.doors['se-berth'], oak, { side: 1.2, over: 0.7 });
  portal(m, r.doors['re-7'], oak, { side: 1.2, over: 0.7 });

  // The quay. Along the track a white line, for people to stand behind.
  // It ends where the track leaves the ground. The end with the bench was laid later, and the other way.
  joistFloor(m, MAIN.x, 0, MAIN.z, 14.1, 12.7, { b: frame, top: { ...boards, tint: 0x958382 }, lip: false });
  skirt(m, MAIN.x, 0, MAIN.z, 14.1, 12.7, { coat, skip: 'n' });
  joistFloor(m, BENCH.x, -0.03, BENCH.z, 4.3, 8.2, { yaw: BENCH.yaw, b: frame, top: { ...boards, tint: 0x897778 }, lip: false, over: 0.03 });
  skirt(m, BENCH.x, 0, BENCH.z + 0.1, 8.3, 4.2, { coat, skip: 'n' });
  waited(m);
  canopy(m);
  lastPier(m);
  joistFloor(m, -13.38, 0, 2.55, 3.9, 2.9, { b: frame, top: boards });
  skirt(m, -13.38, 0, 2.55, 3.9, 2.9, { coat, skip: 'n', h: 0.66 });
  m.box(-2.3, 0, -9.55, 0.24, 0.012, 12.6, deco({ tex: 'plaster', tint: 0xf4ead2, cell: 3 }), 'b');
  // A plank's width of kerb to step on board from.
  m.box(-1.5, 0, -6.9, 0.5, 0.32, 4.6, { ...boards, tint: 0xe8dcc8 }, 'b');
  for (const [a, b] of [[[-15.2, 24, -12], [-15.2, 0, -14.8]], [[-15.2, 24, -2], [-15.2, 0, 0.6]]] as [P, P][]) cable(m, a, b, { r: 0.12, sag: 0, hold: false });
  for (const z of [-13.4, -7.4]) beam(m, [-1.4, -0.75, z], [-7, -3.4, z], 0.34, 0.4, { ...oak, solid: false });
  beam(m, [-7, -3.4, -15], [-7, -3.4, -4], 0.5, 0.6, { ...oak, solid: false });
  for (const z of [-13.4, -7.4]) beam(m, [-7, -3.4, z], [-15.2, -0.7, z], 0.34, 0.4, { ...oak, solid: false });
  for (const z of [-2.4, 0.4]) beam(m, [-7.5, -0.7, z], [-15.2, -3.6, z], 0.3, 0.36, { ...oak, solid: false });
  railing(m, [[-15.3, 0, -15.2], [-15.3, 0, 3.8]], rail);
  railing(m, [[-11.5, 0, 1.2], [-7.1, 0, 1.2], [-7.1, 0, -3.1], [-1.6, 0, -3.1]], rail);

  // The track: level beside the quay, on brackets out of it, and then up on sleepers to where the light comes in.
  const { x, low, from, bend, to } = TRACK;
  for (const s of [-0.8, 0.8]) {
    beam(m, [x + s, low, from], [x + s, low, bend + 0.06], 0.16, 0.22, { ...iron, cell: 6 });
    // Rubbed bright where the wheels go, and that is what one's eye runs up.
    beam(m, [x + s, low + 0.125, from + 0.4], [x + s, low + 0.125, bend], 0.09, 0.03, deco({ tex: 'plain', tint: 0xf2dcc0, glow: 0.35, cell: 9 }));
    beam(m, [x + s * 1.3, low - 0.42, from], [x + s * 1.3, low - 0.42, bend + 0.3], 0.3, 0.42, oak);
  }
  for (const z of [-9.6, -5.2]) beam(m, [x + 1.4, low - 0.8, z], [-6.6, -3.2, z], 0.3, 0.36, { ...oak, solid: false });
  m.box(x + 0.05, low - 0.22, (from + bend) / 2, 2.9, 0.14, bend - from, oak);
  // Where the rails begin it is boarded over, so that nobody who misses the step ends up under the floor.
  m.box(x + 0.02, -0.09, from + 0.8, 2.86, 0.09, 1.8, boards);
  for (let i = 2; i < 8; i++) m.box(x, low - 0.1, from + 0.5 + i * 0.86, 2.5, 0.07, 0.42, { ...timber, cell: 9 }, 'b');
  const n = 30;
  for (let i = 0; i < n; i++) {
    const d = bend + ((i + 0.5) * (to - bend)) / n,
      p = railAt(d);
    m.at(p.x, on(d), p.z, p.yaw, () => m.box(0, -0.4, 0, 2.7, 0.24, 0.46, { ...timber, tint: i % 4 ? timber.tint : 0xc4b4ac, cell: 9 }));
  }
  // Both wheels follow the same sweep as the cabin. The outside girder takes the longer road.
  const edge = (d: number, a: number, h: number): P => {
    const p = railAt(d, a);
    return [p.x, on(d) + h, p.z];
  };
  for (const a of [-0.8, 0.8]) {
    let prev = bend;
    for (const d of [turn, ...Array.from({ length: 12 }, (_, i) => turn + (tangent - turn) * (i + 1) / 12), to]) {
      beam(m, edge(prev, a, 0), edge(d, a, 0), 0.16, 0.22, { ...iron, cell: 6 });
      beam(m, edge(prev, a, 0.14), edge(d, a, 0.14), 0.09, 0.035, deco({ tex: 'plain', tint: 0xffe5bc, glow: 0.5, cell: 9 }));
      beam(m, edge(prev, a * 1.3, -0.48), edge(d, a * 1.3, -0.48), 0.3, 0.52, oak);
      prev = d;
    }
  }
  // The curve hangs from the loom like the landing, on the outside of the hoops.
  for (const d of [1.6, 7.2, 12.7]) {
    beam(m, edge(d, -2.65, -0.8), edge(d, 2.65, -0.8), 0.32, 0.34, { ...oak, solid: false });
    for (const a of [-2.44, 2.44]) {
      const foot = edge(d, a, -0.78);
      hanger(m, [foot[0], 24, foot[2]], foot, { r: 0.055, hold: false });
    }
  }
  for (const s of [-0.8, 0.8]) m.box(x + s, -0.1, from + 0.2, 0.5, 0.75, 0.4, { ...oak, tint: 0x9a5a44 });
  m.box(x, 0.12, from + 0.16, 2.6, 0.34, 0.22, { ...oak, tint: 0x9a5a44 });
  // Hoops over it, as over a covered cart, square to the rails, all the way up to where the light is another colour. No two were put up by the same hand: the
  // first is the sign, the second has the signal on it, one was run into, one went out, one is a joiner's. The shuttle hangs level in its cradle, so on the slope
  // they have to be high enough for its roof (HERE and GONE in shuttle.ts).
  const runs = timetable((flag) => r.flag(flag)).length > 0,
    lamps = [0xffc27a, 0xffc27a, 0xffc684, 0xffcf98, 0xffdcb4, 0xfbe8d4, 0xf4eeec, 0xf2f4ff],
    hoop = { ...iron, tint: 0x8a7e90, solid: false } as const;
  // From the foot of the stair it is easy to mistake the rails for another
  // climb. A carpet turns to the carriage, under the hanging station board.
  const enamel = deco({ ...iron, tint: green }), brass = deco({ ...iron, tint: 0xffc067, glow: 0.65 }),
    lit = deco({ tex: 'plain', tint: runs ? 0x8cffbc : 0xff9151, glow: 1.2 });
  m.at(3.25, 0.42, 0, 0, () => {
    for (const x of [-12.3, -8.1]) m.bar([x, 4.22, -4.58], [x, 4.52, -4.58], 0.1, brass, 8);
    for (const y of [2.75, 4.19]) m.box(-10.2, y, -4.58, 5.06, 0.09, 0.24, brass);
    for (const x of [-12.65, -7.75]) m.box(x, 2.84, -4.58, 0.1, 1.35, 0.18, enamel);
    m.box(-7.18, 2.82, -4.58, 1.08, 1.37, 0.1, enamel);
    for (const k of [-1, 1]) beam(m, [-7.42, 3.51 + k * 0.35, -4.7], [-6.91, 3.51, -4.7], 0.11, 0.1, lit);
  });
  m.box(-7.22, 0.015, -6.9, 10.6, 0.018, 1.74, deco({ tex: 'felt', tint: 0x1d605d, glow: 0.33 }), 'b');
  for (const s of [-1, 1]) {
    m.box(-7.22, 0.035, -6.9 + s * 0.76, 10.6, 0.009, 0.04, brass, 'b');
    for (const x of [-9, -8.4, -4.4, -3.8])
      beam(m, [x, 0.05, -6.9 + s * 0.38], [x + 0.32, 0.05, -6.9], 0.09, 0.012, brass);
  }
  // A pair of sprung buffers and rear lamps mark the terminus. Beyond the
  // last pier the rails run on through a lit arch and out over the valley.
  for (const s of [-1, 1]) {
    const a = x + 0.8 * s;
    beam(m, [a, 0.03, from - 1.36], [a, 0.74, from], 0.22, 0.24, enamel);
    m.bar([a, 0.73, from - 0.19], [a, 0.73, from + 0.43], 0.16, brass, 10);
    m.bar([a, 0.73, from + 0.43], [a, 0.73, from + 0.59], 0.31, enamel, 12);
    m.bar([a, 0.75, from], [a, 1.35, from], 0.057, enamel, 8);
    m.lathe(a, 1.3, from, [[0, 0.12], [0.3, 0.14]], 8, lit);
    r.halo(a, 1.46, from, runs ? 0x91ffd5 : 0xff9864, 1.9, 0.7);
    const z = 8.5 + s * 2.45;
    hanger(m, [14.65, 24, z], [14.65, 9.48, z], { r: 0.12, hold: false });
    m.box(14.65, 9.4, z, 0.53, 6.65, 0.46, enamel);
    for (const y of [10, 13.4, 15.6]) m.box(14.65, y, z, 0.64, 0.22, 0.6, brass);
  }
  m.box(14.65, 9.3, 8.5, 0.6, 0.34, 5.4, enamel);
  m.box(14.65, 15.9, 8.5, 0.6, 0.42, 5.9, enamel);
  m.box(14.65, 15.85, 8.5, 0.68, 0.09, 5.35, brass);
  m.lamp(-2.65, 3.4, -6.9, 0xffca76, 9, 2.3);
  m.lamp(13.8, 13.2, 8.5, 0xffda93, 11, 3.2);
  for (const [i, z] of [-9.6, -4.3, -1.2, 1.6, 4.4, 7.2, 10, 12.7].entries()) {
    const k = i / 7,
      lean = i < 2 ? 0 : Math.atan(STEEP),
      [cu, su] = [Math.cos(lean), Math.sin(lean)],
      w = [2.1, 1.88, 1.8, 1.75, 1.7, 1.83, 1.88, 1.9][i],
      h = [4.1, 5, 5.2, 5.4, 5, 5.1, 5.2, 5.1][i],
      // Run into, once, from the left, by something in a hurry to be on time.
      knock = i === 3 ? 1 : 0,
      at = (a: number, up: number): P => {
        const p = railAt(z, a + knock * 0.62 * Math.max(0, Math.min(1, (up - 1.6) / 3)) ** 2, -up * su + knock * 0.5 * Math.max(0, up - 3));
        return [p.x, on(z) - 0.5 + up * cu + knock * a * 0.1, p.z];
      },
      out = i === 4 && !runs,
      tint = lamps[i];
    if (i === 6) {
      for (const s of [-1, 1]) {
        beam(m, at(s * w, 0), at(s * w, h + 0.35), 0.24, 0.26, { ...oak, tint: 0xc09484, solid: false });
        beam(m, at(s * w, h - 1.1), at(s * (w - 1), h - 0.1), 0.14, 0.16, { ...oak, tint: 0xc09484, solid: false });
      }
      beam(m, at(-w - 0.5, h), at(w + 0.5, h), 0.26, 0.3, { ...oak, tint: 0xc09484, solid: false });
    } else {
      const arch: P[] = [at(-w, 0), at(-w, (h - w) / 2), at(-w, h - w)],
        flat = i === 0 ? 0.62 : 1;
      for (let j = 1; j < 10; j++) arch.push(at(-Math.cos((j / 10) * Math.PI) * w, h - w + Math.sin((j / 10) * Math.PI) * w * flat));
      arch.push(at(w, h - w), at(w, (h - w) / 2), at(w, 0));
      tube(m, arch, (i === 0 ? 0.2 : 0.14) - k * 0.04, i === 0 ? { ...hoop, tint: green } : hoop, { n: 6 });
    }
    const foot = railAt(z);
    m.at(foot.x, on(z), foot.z, foot.yaw, () => {
      m.box(i === 3 ? 0.74 : 0, -0.65, 0, w * 2 + (i === 3 ? 1.95 : 0.42), 0.19, 0.32, { ...oak, solid: false });
    });
    // The lamp hangs in the crown, and the crown of the bent one is no longer in the middle.
    const [side, top, near] = at(knock * 0.2, (i === 0 ? h - w * 0.38 : h) - 0.12);
    m.lathe(side, top - 0.36, near, [[0, 0.05], [0.05, 0.12], [0.18, 0.14], [0.24, 0.05]], 8, deco({ tex: 'plain', tint: out ? 0x54505e : tint, glow: out ? 0 : 1.5, cell: 9 }));
    m.lathe(side, top - 0.13, near, [[0, 0.18], [0.1, 0.03]], 8, deco({ ...iron, tint: 0x5a5260 }));
    if (!out) r.halo(side, top - 0.25, near, tint, 1.8 - k * 0.5, 0.8, i * 1.7);
    // One light for every two of them is enough to see by.
    if (i % 2 === 0 && !out) m.lamp(side, top - 1, near, tint, 11, 2);
    if (i === 3) {
      // Somebody has put a prop under it, and somebody else a splint round it.
      beam(m, at(w + 1.3, 0.1), at(w - 0.1, h - w + 0.2), 0.16, 0.18, { ...boards, solid: false });
      tube(m, [at(-w, 1.45), at(-w, (h - w) / 2), at(-w, 2.15)], 0.2, { tex: 'twist', tint: 0xf0dcb8, solid: false, cell: 9 }, { n: 7 });
    }
  }
  // What stops here: a shuttle, on a board over the end of the line, as on the posts where it stops elsewhere.
  m.at(x, 3.05, from + 0.7 - 0.24, 0, () => {
    const lozenge = (a: number, b: number, z: number): P[] => [[-a, 0, z], [-a * 0.5, -b, z], [a * 0.5, -b, z], [a, 0, z], [a * 0.5, b, z], [-a * 0.5, b, z]];
    for (const [a, b, tint, d] of [[1.95, 0.62, green, 0.05], [1.72, 0.47, 0xfff0d0, 0.07], [0.62, 0.17, 0x5a4a62, 0.09]] as const)
      for (const s of [-1, 1]) m.poly(s > 0 ? lozenge(a, b, d + 0.24) : lozenge(a, b, -d + 0.24).reverse(), { tex: 'plain', tint, glow: tint === 0xfff0d0 ? 0.5 : 0.1, solid: false, cell: 9 });
  });
  // The signal, on the second. It has been against us for eleven generations.
  m.at(x + 1.88, 3.3, -4.3, 0, () => {
    m.bar([0, -2, 0], [0, 2.5, 0], 0.08, hoop, 6, 0.05);
    m.bar([0, 1.9, -0.14], [0, 1.9, 0.14], 0.16, hoop, 8);
    const a = runs ? 0.75 : 0,
      to = (d: number, up: number): P => [Math.cos(a) * d - Math.sin(a) * up, 1.9 + Math.sin(a) * d + Math.cos(a) * up, 0];
    for (const [f, t, tint] of [[0.1, 1.2, 0xfff0d0], [1.2, 1.5, 0x5a4a62], [1.5, 1.75, 0xfff0d0]] as const) for (const s of [-1, 1]) m.quad(...((s > 0 ? [to(f, -0.17), to(t, -0.2), to(t, 0.2), to(f, 0.17)] : [to(t, -0.2), to(f, -0.17), to(f, 0.17), to(t, 0.2)]).map(([u, v]): P => [u, v, s * 0.17]) as [P, P, P, P]), { tex: 'plain', tint, glow: 0.3, solid: false, cell: 9 });
  });

  // A boarded windbreak on the uphill side of the Shed door. The lower rail follows the rise of the stair.
  const shed = r.doors['re-7'], end = shed.at[0] - shed.wide / 2 - 1.18;
  const facing = deco({ ...boards, solid: false, tint: 0x426765 }), edging = deco({ ...timber, solid: false, tint: 0x354649 });
  const sill = (x: number) => 15.6 + Math.min(0, (x + 2.6) * 8 / 9.6);
  // A continuous lining behind the planks, down to the stair string at the far end.
  m.quad([end, 15.5, 15.94], [end - 4.32, sill(end - 4.32) - 0.17, 15.94],
    [end - 4.32, 16 + shed.high + 0.54, 15.94], [end, 16 + shed.high + 0.54, 15.94], facing);
  for (let j = 0; j < 9; j++) {
    const x = end - (j + 0.5) * 0.48, y = sill(x);
    m.box(x, y, 15.77 + (j % 2) * 0.014, 0.484, 16 + shed.high + 0.54 - y, 0.22, { ...facing, tint: j % 3 ? 0x426765 : 0x4c7370 }, j === 0 ? 'w' : j === 8 ? 'e' : 'ew');
  }
  for (const x of [end - 4.21, end - 2.17, end - 0.09]) {
    m.box(x, sill(x) - 0.04, 15.63, 0.22, 16 + shed.high + 0.57 - sill(x), 0.28, edging);
    m.box(x, 16 + shed.high + 0.22, 15.63, 0.25, 0.12, 0.31, deco({ ...iron, solid: false, tint: 0xd5a45d, glow: 0.4 }));
  }
  m.box(end - 2.16, 16 + shed.high + 0.52, 15.73, 4.38, 0.18, 0.42, edging);
  for (const h of [0.28, 1.43]) beam(m, [end - 4.25, sill(end - 4.25) + h, 15.56], [end, 15.6 + h, 15.56], 0.16, 0.18, edging);
  // The stair for people with shopping: along the edge, round the corner, and along the other one.
  handrails(m);
  const stair = { coat: { ...boards, tint: 0xc1b39e }, frame: { ...timber, tint: 0x34605e } };
  steps(m, -13.6, 0, 3.4, Math.PI, 2, 8, 9.6, stair);
  joistFloor(m, -13.5, 8, 14.2, 2.8, 2.6, { b: frame, top: boards });
  skirt(m, -13.5, 8, 14.2, 2.8, 2.6, { coat, skip: 'n' });
  steps(m, -12.2, 8, 14.3, -Math.PI / 2, 2, 8, 9.6, stair);
  joistFloor(m, 0.4, 15.96, 14.3, 6, 2.5, { b: frame, top: boards });
  skirt(m, 0.4, 15.96, 14.3, 6, 2.5, { coat, skip: 's', h: 0.5 });
  for (const [px, y] of [[-14.7, 8], [-12.3, 8], [-2.3, 16], [3.1, 16]]) hanger(m, [px, 24, 15.3], [px, y, 15.3], { r: 0.06, hold: false });
  beam(m, [-15.3, -0.5, 3.6], [-14.7, 7.5, 13.2], 0.3, 0.36, oak);
  beam(m, [-11.7, -0.5, 3.6], [-12.4, 7.5, 13.2], 0.3, 0.36, oak);
  railing(m, [[-14.8, 8, 13.4], [-14.8, 8, 15.4], [-12.4, 8, 15.4]], rail);
  railing(m, [[-2.5, 16, 13.2], [3.3, 16, 13.2], [3.3, 16, 15.6]], { style: 'iron', tint: 0x6c6470 });

  // The bench, long enough for everybody who ever said they were going, with a wind-board behind it, and the timetable on that.
  m.at(-11.4, 0, -2.4, Math.PI / 2, () => {
    m.box(0, 0.42, -0.05, 5.8, 0.1, 0.62, { ...boards, tint: 0xd8c4a4 });
    beam(m, [-2.9, 0.98, -0.44], [2.9, 0.98, -0.44], 0.08, 0.34, { ...boards, tint: 0xd8c4a4 });
    for (const q of [-2.5, 0, 2.5]) m.box(q, 0, -0.05, 0.14, 0.42, 0.5, deco(iron), 'tb');
    for (const q of [-3.2, 3.2]) m.box(q, 0, -0.72, 0.24, 2.9, 0.24, { ...oak, tint: green }, 'b');
    m.box(0, 0.1, -0.74, 6.2, 2.6, 0.1, { ...boards, tint: 0x8e8690 }, 'b');
    beam(m, [-3.5, 2.86, -0.72], [3.5, 2.86, -0.72], 0.42, 0.14, { ...oak, tint: green, solid: false });
    m.box(-1.3, 1.42, -0.67, 2.7, 1.16, 0.06, { tex: 'plaster', tint: 0xf2e6cc, solid: false, cell: 9 });
    for (let i = 0; i < 5; i++) {
      m.box(-2.35, 2.36 - i * 0.2, -0.63, 0.32, 0.08, 0.02, deco({ tex: 'plank', tint: [0xc9a86a, 0x6f8a5c, 0xa58a6a, 0x9a5a7c, 0xd8d0b8][i] }), 'n');
      m.box(-1.2, 2.37 - i * 0.2, -0.63, 1.5 - (i % 3) * 0.3, 0.05, 0.02, deco({ tex: 'plank', tint: 0x4a4038 }), 'n');
    }
    m.zone('shelter', 0, 0, 0, 6.4, 3, 1.6);
  });

  // The clock. One can read it from the door, from the bench and from the head of the stair, and it says the same from all three: eight minutes past.
  const clock = { x: -10.2, y: 4.9, z: 0.35, r: 1.5 };
  m.box(clock.x, 0, clock.z, 0.9, 0.5, 0.9, { ...oak, tint: green }, 'b');
  m.box(clock.x, 0.5, clock.z, 0.36, clock.y - clock.r - 0.4, 0.36, { ...oak, tint: green }, 'b');
  for (const s of [-1, 1]) beam(m, [clock.x + s * 0.36, 0.5, clock.z], [clock.x, 2.2 + s * 0.02, clock.z], 0.15 + s * 0.01, 0.18 + s * 0.01, { ...oak, tint: green, solid: false });
  m.at(clock.x, clock.y, clock.z, Math.PI - 0.36, () => {
    m.bar([0, 0, -0.34], [0, 0, 0.34], clock.r, { ...iron, tint: green, solid: 'metal', cell: 3 }, 20);
    for (const s of [-1, 1]) tube(m, ring(0, 0, s * 0.32, clock.r, { up: true, n: 20 }), 0.13, { ...iron, tint: 0x5e8474, solid: false }, { n: 6, caps: false });
    for (const s of [-1, 1]) m.at(0, 0, 0, s > 0 ? 0 : Math.PI, () => {
      m.poly(Array.from({ length: 24 }, (_, i): P => [Math.cos((i / 12) * Math.PI) * 1.44, Math.sin((i / 12) * Math.PI) * 1.44, 0.355]), { tex: 'plain', tint: 0xffe8bc, glow: 1, solid: false, cell: 9 });
      const ink = deco({ tex: 'plain', tint: 0x2c2630, cell: 9 }),
        spoke = (turn: number, a: number, b: number, w: number, z: number) => {
          const [q, c] = [Math.sin(turn * Math.PI * 2), Math.cos(turn * Math.PI * 2)];
          beam(m, [q * a, c * a, z], [q * b, c * b, z], w, 0.02, ink);
        };
      for (let i = 0; i < 12; i++) spoke(i / 12, i % 3 ? 1.14 : 1, 1.32, i % 3 ? 0.07 : 0.13, 0.375);
      // The hour nobody remembers. It is the long hand everybody watches.
      spoke((5 + 8 / 60) / 12, -0.2, 0.74, 0.15, 0.39);
      spoke(8 / 60, -0.28, 1.16, 0.1, 0.41);
      m.bar([0, 0, 0.37], [0, 0, 0.45], 0.12, ink, 8);
    });
    tube(m, [[-0.5, clock.r + 0.05, 0], [-0.3, clock.r + 0.5, 0], [0.3, clock.r + 0.5, 0], [0.5, clock.r + 0.05, 0]], 0.07, { ...iron, tint: green, solid: false }, { n: 5 });
  });
  m.lamp(clock.x + 0.7, clock.y - 0.6, clock.z - 2, 0xffcf8c, 13, 3);

  clutter(m, -14.2, 0, -7.4, 0.5, ['crate', 'crate', 'basket'], {});
  bag(m, r, 'fare', [-12.9, 0, -7.35], 2.25, 1.83, 1.21, 1.03, 0x47867d);
  lamp(m, r, -14.6, 0, -11.6, { kind: 'post', h: 3, yaw: Math.PI / 2, reach: 12, power: 2.6 });
  r.halo(21, 14.6, 8.5, 0xffedb6, 14, 0.84, 0);
  r.halo(31, 19.4, 8.5, 0xfff6cf, 26, 1, 0);
  // From up there the light is another colour.
  m.lamp(0.3, 18.4, 15, 0xf2f4ff, 14, 2);
  r.halo(0.3, 17.6, 15.8, 0xf2f4ff, 5, 0.6, 0);
  r.mark('bench', -11.4, 0.52, -2.4, Math.PI / 2);
  r.mark('timetable', -11.9, 2.1, -1.1, Math.PI / 2);
  // On board, for whoever comes back by it.
  r.mark('spawn.shuttle', -3, 0.1, -6.9, -2.15);
  r.mark('spawn.bench', -8.4, 0.1, -2.4, Math.PI / 2);
};
