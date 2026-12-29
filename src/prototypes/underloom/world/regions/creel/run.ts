/** The checking floor. They drew the cloth against daylight before it went down to the carts. */
import type { Coat, Mason, P } from '../../../areas/mason';
import { SUN } from '../../../look/sun';
import type { ShapeKit } from '../../types';
import { beam, deco, drape, railing, spline, tube } from '../../kits/common';
import { hue, pulley, turnedWood } from '../../kits/creel';
import { boards, curvedRunner, deck, lampOn, post, shoe, strap, tie } from './scaffold';
import { lit } from './dress';

const brass = deco({ tex: 'brass', tint: hue.brass, glow: 0.2 });
const wool = (tint: number, glow = 0.18): Coat => deco({ tex: 'cloth', tint, glow, double: true, cell: 6 });
const bar = (m: Mason, a: P, b: P, thick = 0.36) => beam(m, a, b, thick, thick, deco(post));

export function checking(m: Mason) {
  // The loose breadths draw in at the roller and open like an eye against the slit. The middle 2.4 m comes apart row by row.
  const axle = { ...turnedWood, tint: 0xa47348 };
  tube(m, [[-11, 57.4, -13.4], [-11, 57.4, 10.3]], 0.72, axle, { n: 12 });
  tube(m, [[-10.9, 16.43, -13.4], [-10.9, 16.43, 10.3]], 0.47, axle, { n: 12 });
  for (const z of [-13, 9.5]) {
    m.box(-11, 16, z, 1.9, 41.8, 0.42, post);
    for (const y of [16.5, 57.4]) m.box(-10.6, y - 0.6, z, 1.65, 1.2, 0.55, strap);
  }
  for (const s of [-1, 1]) {
    // Hold each selvage against the roller until it clears a standing
    // worker's shoulders. Leave the working gap in the middle clear.
    m.box(-10.47, 16, -2 + s * 6.5, 0.82, 0.74, 8.7, axle, 'b');
    m.box(-10.1, 16.66, -2 + s * 6.5, 0.22, 0.14, 8.75, brass);
    for (let i = 0; i < 6; i++) m.bar([-10.12, 16.4, -2 + s * (2.6 + 1.54 * i)], [-10, 16.4, -2 + s * (2.6 + 1.54 * i)], 0.086, brass, 7);
    m.box(-10.59, 16.68, -2 + s * 6.42, 0.58, 1.88, 8.42, { ...axle, tint: 0x6e3a32 }, 'b');
    m.box(-10.56, 18.52, -2 + s * 6.42, 0.73, 0.09, 8.48, brass);
    const breadth = (u: number, v: number, lift = 0): P => {
      const y = 16.42 + v * 41,
        bow = Math.sin(Math.PI * v),
        fold = Math.sin(Math.PI * u),
        x = -10.95 + fold * (0.32 + 1.1 * bow + (0.13 + bow * 0.22) * Math.sin(u * 24 + v * 4));
      return [x + lift, y, -2 + s * (1.15 + 9.45 * u + fold * 0.42 * Math.sin(v * 6))];
    };
    drape(m, 28, 18, breadth, { tex: 'cloth', tint: 0xe4c499, solid: 'cloth', cell: 6, glow: 0.23 }, { wide: 9.45, high: 41 });
    // Two deep blue lengths held back by the inspection hooks. The brass edge goes round the turn with them.
    const wing = (u: number, v: number): P => {
      const release = Math.max(0, (v - 0.057) / 0.943),
        y = 16.73 + 40.67 * v, taut = Math.exp(-(((v - 0.2) / 0.145) ** 2)),
        span = 2 + 6.4 * (1 - Math.exp(-(((v - 0.2) / 0.125) ** 2))),
        z = 10.6 - span * (1 - u),
        edge = Math.sin(v * Math.PI),
        x = -10.38 + (1 - u) * (0.04 + 2.22 * Math.sin(Math.PI * Math.pow(release, 0.64))) + Math.sin(u * 31 + 0.75 * v) * (0.066 + 0.43 * edge) * (1 - taut * 0.65);
      return [x, y, -2 + s * z];
    };
    for (const [a, b, tint] of [[0, 1, 0xe8ac52], [1, 2, 0x232e7c], [2, 3, 0xf2d992], [3, 30, 0x232e7c]]) {
      drape(m, b - a, 35, (u, v) => wing((a + (b - a) * u) / 30, v), wool(tint, tint === 0x232e7c ? 0.33 : 0.42), { wide: (b - a) * 0.26, high: 41 });
    }
    // The cloth on the frame is a picture of the town. The loose course
    // has gone right through the bridge. Stitch to the folds, on both banks.
    const patch = (l: number, w: number, foot: number, h: number, tint: number, depth: number, peak = 0) => {
      const point = (a: number, b: number) =>
        breadth((l + a * w) / 9.45, (foot + b * (h + peak * (1 - Math.abs(2 * a - 1)))) / 41, depth);
      drape(m, Math.max(2, 2 * Math.ceil(w * 1.8)), Math.max(1, Math.ceil(h)), point,
        wool(tint, tint === 0xffd25a ? 1.05 : 0.45), { wide: w, high: h });
    };
    const ridge = (a: number, j: number) => j === 3 ? 0.4 :
      9.8 - 2.22 * j + 0.54 * Math.cos(a * 15 + j + s) + 0.27 * Math.sin(a * 26);
    for (let j = 0; j < 3; j++) drape(m, 30, j === 2 ? 5 : 2, (a, b) =>
      breadth(a * 0.74, (ridge(a, j + 1) * (1 - b) + ridge(a, j) * b) / 41, 0.092),
      wool([0x8d6581, 0x4d4876, 0x213563][j], 0.39), { wide: 7, high: j === 2 ? 5 : 2.22 });
    for (let j = 0; j < 6; j++) {
      const l = 0.06 + j * 0.89, h = j === (s > 0 ? 3 : 1) ? 3.84 : 1.26 + 0.4 * Math.cos(j * 3 + s) + j * 0.23,
        step = 2.54 + 0.34 * j, face = [0xe89e5c, 0xc15e39, 0xf3c18c][j % 3];
      patch(l, 0.875, 2.41, step - 2.38, 0x683244, 0.171);
      patch(l, 0.84, step, h, face, 0.208, 0.53);
      patch(l - 0.04, 0.92, step + h, 0.17, 0x752440, 0.295, h > 3 ? 1.36 : 0.65);
      for (const x of [l + 0.13, l + 0.51]) for (let y = h - 0.48; y > 0.13; y -= 0.59) {
        patch(x, 0.21, step + y, 0.32, 0x2a214f, 0.273);
        if ((j + Math.floor(y * 2)) % 3) patch(x + 0.026, 0.15, step + y + 0.04, 0.23, 0xffd25a, 0.313);
      }
    }
    for (let j = 0; j < 3; j++) patch(0.01, 2.35, 1.94 + j * 0.17, 0.09, j ? 0x6dbcc2 : 0xffd25a, 0.19);
    // Torn edges turn back and catch the light. Leave the rows visible
    // between them, including the one that is coming undone now.
    const hem = (t: number, d: number): P => {
      const curl = Math.sin(t * Math.PI), tip = 0.19 * Math.cos(t * 32 + s) + 0.09 * Math.sin(t * 76);
      return [-10.91 + 0.38 * d + 0.14 * d * Math.sin(t * 17), 16.52 + 6.28 * t,
        -2 + s * (1.19 - d * (0.12 + curl * (0.29 + tip)))];
    };
    drape(m, 3, 41, hem, wool(0x612441, 0.53), { wide: 0.5, high: 6.3 });
    tube(m, Array.from({ length: 42 }, (_, j) => hem(j / 41, 1)), 0.029, wool(0xffcf68, 0.9), { n: 5 });
    for (let j = 1; j < 29; j++) {
      const [x, y, z] = hem(j / 30, 0.97), long = 0.06 + 0.13 * (1 + Math.sin(j * 13 + s));
      m.bar([x, y, z], [x + 0.063, y - long * 0.52, z - long * s], 0.014, wool(j % 3 ? 0x823245 : 0xf5b53a, 0.63), 4);
    }
    // Stepped diamonds above the town.
    for (let j = 2; j < 7; j++) {
      const v = (j + 0.55) / 7;
      for (const u of [0.24, 0.58]) {
        const q = (i: number, k: number) => breadth(u + i * 0.084, v + k * 0.032, 0.045);
        for (const h of [-1, 1]) for (const l of [-1, 1])
          drape(m, 4, 3, (a, b) => q(h * a * (1 - 0.99 * b), l * 0.99 * b), wool(j % 2 ? 0xc18b61 : 0x63817f), { wide: 1.4, high: 2.4 });
      }
    }
    // Two binding stripes sewn to the actual folds.
    for (const [offset, dye] of [[0, 0xa43827], [0.47, 0xeaa243]]) {
      drape(m, 30, 2, (u,v) => {
        const [x, y, z] = wing(u, (0.33 + offset + 0.32 * v + 2.84 * u ** 1.94) / 40.67);
        return [x + 0.037, y, z];
      }, wool(dye, 0.36), { wide: 9.2, high: 0.32 });
    }
    const hook = wing(0, 0.2);
    bar(m, [-13.38, hook[1], hook[2]], hook, 0.22);
    tube(m, [hook, [hook[0] + 0.28, hook[1] + 0.1, hook[2]], [-10, hook[1] + 0.3, -2 + s * 10.9]], 0.14, brass, { n: 7 });
  }
  // Two cords haul the loose sides clear of the ladder. The ends
  // lie in the brass hooks on the shoes, never across the rungs.
  for (const side of [-1, 1]) {
    const at = (t: number): P => [-9.78 + 0.78 * Math.sin(t * 3.14),
      16.58 + t * 16, -2 + side * (1.45 + 6.6 * t ** 1.34)];
    tube(m, Array.from({ length: 24 }, (_, i) => at(i / 23)), 0.094, brass, { n: 7 });
    for (let i = 0; i < 14; i++) {
      const [x, y, z] = at(i / 14);
      m.bar([x, y, z], [x - 0.94, y + 0.25, z + 0.37 * side], 0.046, brass, 5);
    }
    const [x, y, z] = at(1);
    m.bar([x, y, z], [-13.36, y, z], 0.11, brass, 8);
    m.bar(at(0), [-10.91, 16.5, -2 + side * 1.52], 0.13, brass, 8);
  }
  m.quad([-13.2, 16, 9.6], [-13.2, 16, -13], [-13.2, 58, -13], [-13.2, 58, 9.6], { tint: 0xffb354, glow: 0.96, solid: 'wood', cell: 6 });
  // The thread that has run goes round the roller and into the eye in
  // the floor. There is no corresponding length on the cutter's side.
  const tail = deco({ tex: 'twist', tint: 0xffaf24, glow: 0.92, uv: 0.4 });
  tube(m, spline([[-10.85, 19.42, -3.17], [-10.6, 17.81, -3.08], [-10.22, 16.72, -2.85],
    [-9.76, 16.09, -2.61], [-8.46, 16.079, -1.66], [-7.05, 16.075, -1.67], [-6.12, 16.15, -2.25], [-5.6, 16.21, -2]], 36), 0.067, tail, { n: 6 });
  for (const h of [19, 31, 44]) m.lamp(-8, h, -2, hue.day, 16, 1.66);
}

/** The last bolt on the crossbeam ran out of room. Three laps of it lie under the skylight. */
export function laps(m: Mason) {
  // From the beam down the back of the pile, round the toe twice, then the end and its two woven bars.
  const path = spline([
    [4.1, 20.05, 9.8], [4.1, 17.1, 9.6], [4, 16.23, 9.24], [3.94, 16.04, 8.56],
    [3.8, 16.04, 5], [3.82, 16.09, 4], [3.83, 16.17, 3.92], [3.86, 16.19, 4.36],
    [3.96, 16.19, 7.36], [3.94, 16.23, 8.56], [3.92, 16.32, 8.64], [3.89, 16.36, 8.25],
    [3.86, 16.31, 6.6], [3.86, 16.34, 4.66], [3.76, 16.25, 4.25], [3.7, 16.07, 3.74],
  ], 60);
  const at = (u: number, v: number): P => {
    const [x, y, z] = path[Math.round(v * 60)], spread = Math.min(1, v * 4), side = 2 * u - 1;
    return [
      x + side * (1.15 + 0.41 * spread) + 0.05 * Math.sin(v * 9),
      y + spread * (0.025 * Math.sin(16 * u + v * 3) - 0.048 * side ** 2),
      z - (1 - spread) * 0.13 * (1 + Math.sin(u * 9)) + spread * (0.08 * Math.cos(u * 10) + 0.17 * side),
    ];
  };
  for (const [a, b, tint] of [[0, 55, 0xc06a58], [55, 56, 0xf0d8a0], [56, 57, 0xc06a58], [57, 58, 0xf0d8a0], [58, 60, 0xc06a58]])
    drape(m, 12, b - a, (u, v) => at(u, (a + v * (b - a)) / 60), wool(tint, 0.34), { wide: 3, high: (b - a) / 4 });
  m.clip(3.88, 16, 6.35, 3, 0.32, 4.3, 'cloth');
  // The folded foot turns vertical here, against the beam. Back it up
  // with its own cloth face so that a boot cannot vanish into the turn.
  m.clip(4.03, 16, 9.48, 2.74, 1.09, 0.62, 'cloth');
  m.clip(3.96, 16, 8.84, 2.96, 0.31, 0.68, 'cloth');
  m.lamp(4, 20, 6, 0xffefd5, 9, 2.2);
}

/** The cutter's gallery. Three knees come out from the wall to carry the sill. Behind it the passage turns north to a lit hatch. */
export function gallery(m: Mason, r: ShapeKit) {
  deck(m, 5.8, -13.4, 13.4, -4, 32, { open: 'ne' });
  for (const z of [-12.7, -8.3, -4.6]) {
    tie(m, [5.8, 31.36, z], [13.4, 31.36, z], 0.58);
    bar(m, [6.45, 30.88, z], [13.35, 24.2, z], 0.55);
    m.box(13.12, 23.6, z, 0.62, 7.6, 0.65, post);
  }
  railing(m, [[6, 32, -13.2], [6, 32, -9.6]], { style: 'wood', tint: 0xaa7040 });
  railing(m, [[6, 32, -6.4], [6, 32, -4.24]], { style: 'wood', tint: 0xaa7040 });
  // The cutter could look down the full drop through the corner of the booth.
  // Carry the eaves right round it on a post. Leave the two lights beside it open.
  const lining = { ...boards, tint: 0xbc8152, glow: 0.21 }, rail = { ...post, tint: 0x895131, glow: 0.16 };
  m.box(10, 32, -11.36, 0.38, 5.8, 3.32, lining, 'bnt');
  m.box(10, 36.35, -8, 0.38, 1.45, 3.2, lining);
  m.box(11.5, 37.8, -8.55, 3.82, 0.32, 9.7, boards);
  for (const [x, z] of [[10, -13.16], [10, -4.23], [13.16, -4.23]]) m.box(x, 32, z, 0.48, 5.8, 0.48, rail, 'bt');
  for (const [y, h, w, c] of [[32, 1.14, 0.23, lining], [33.14, 0.16, 0.6, rail], [36.75, 1.05, 0.23, lining], [36.32, 0.43, 0.53, rail]] as const) {
    m.box(10, y, -5.29, w, h, 1.64, c, 'ns');
    m.box(11.58, y, -4.23, 2.68, h, w, c, 'ew');
  }
  for (const [y, h] of [[32, 0.26], [33.12, 0.18], [36.32, 0.43]])
    m.box(9.81, y, -11.4, 0.28, h, 3.24, rail);
  m.box(9.67, 37.42, -8.62, 0.38, 0.38, 9.56, rail, 'nt');
  m.box(11.63, 37.42, -3.84, 3.54, 0.38, 0.28, rail, 'et');
  for (const z of [-12, -10.8, -5.36]) m.box(9.81, 33.27, z, 0.25, 3.05, 0.14, rail);
  for (const x of [11.05, 12.14]) m.box(x, 33.27, -4.23, 0.14, 3.05, 0.2, rail);
  m.lamp(11.85, 34.35, -5.62, 0xffc176, 6.2, 2.1);
  for (const s of [-1, 1]) {
    const z = -8 + s * 1.72;
    m.box(9.77, 32, z, 0.76, 5.8, 0.32, post, 'bt');
    beam(m, [9.6, 35.32, z], [9.6, 36.44, z - s * 0.98], 0.46, 0.32, deco(post));
  }
  m.box(9.68, 36.32, -8, 0.65, 0.43, 3.12, post, 'ns');
  curvedRunner(m, [[6.4, -8], [10, -8], [11.6, -8.3], [11.9, -10], [11.9, -13.2]], 32, 0x9f3832, 1.66);
  lit(m, 11.9, 33, -13.24, 0, 0xf0c880, { w: 1.7, h: 2.6, reach: 8 });
  lampOn(m, r, 9.38, 35.7, -5.8, -Math.PI / 2, { reach: 11, power: 2 });
  m.lamp(11.8, 34.4, -10.2, 0xffb96c, 5, 1.25);
  m.lamp(5, 35.4, -7.8, 0xffe3b8, 9, 2.5);
  for (const z of [-11.9, -10]) bar(m, [12.57, 32.91, z], [13.36, 32.28, z], 0.15);
  m.box(12.96, 32.96, -10.9, 0.88, 0.2, 2.6, post);
  tube(m, [[12.7, 33.19, -10], [12.8, 33.2, -10.7], [12.62, 33.19, -11.4]], 0.065, wool(0xffc346, 0.82), { n: 6 });
  r.mark('cut', 12.61, 33.06, -10.7);
  // A cutter's guide over the last post, and the thread running over
  // its brass roller. The severed end swings clear of the boards.
  const silk = wool(0xffbf42, 0.96);
  m.bar([6, 32, -6.27], [6, 34.15, -6.27], 0.087, deco(post), 8);
  for (const h of [32.53, 32.76, 34.02]) m.bar([6, h, -6.27], [6, h + 0.08, -6.27], 0.128, brass, 9);
  m.bar([6, 34.12, -6.26], [6, 34.12, -6.69], 0.076, brass, 9);
  m.bar([6, 34.12, -6.44], [6, 34.12, -6.64], 0.168, brass, 14);
  tube(m, spline([[8.6, 32.04, -6.62], [7.55, 32.08, -6.54], [6.22, 34.07, -6.54],
    [6.14, 34.29, -6.54], [5.98, 34.34, -6.54], [5.82, 34.25, -6.54], [5.78, 34.1, -6.54]], 30), 0.049, silk, { n: 7 });
  r.mark('snell', 6.65, 32, -8, -Math.PI / 2);
  r.mark('snell-way', 11.85, 32, -8);
  r.mark('snell-turn', 11.85, 32, -11.5);
}

/** The cage came down and the balance went up. The bright faces are where the shoes have worn the castings smooth. */
function balance(m: Mason) {
  const cast: Coat = { tex: 'iron', tint: 0x796360, solid: 'metal', cell: 3 },
    edge = deco({ tex: 'brass', tint: 0xf9bc6e, glow: 0.52 }),
    enamel = deco({ tex: 'beech', tint: 0x338b89, glow: 0.25 });
  for (const z of [6.06, 8.08]) {
    m.box(6.26, 0, z, 0.34, 21.6, 0.26, cast, 'b');
    m.box(6.46, 0.4, z, 0.1, 21.2, 0.17, edge);
    m.box(6.37, 0, z, 0.8, 0.47, 0.7, cast, 'b');
    for (const y of [2.6, 6, 14, 18.8]) m.box(6.17, y, z, 0.2, 0.35, 0.65, enamel);
  }
  // Spring stop and the stack of separate weights held in a stirrup.
  m.box(6.57, 0, 7.07, 0.94, 0.45, 1.65, post, 'b');
  for (const z of [6.54, 7.6]) {
    tube(m, [[6.65, 0.45, z], [6.65, 0.84, z]], 0.21, cast, { n: 8 });
    m.box(6.65, 0.84, z, 0.48, 0.14, 0.5, brass);
    m.box(7.08, 8, z, 0.15, 3.94, 0.17, brass);
  }
  for (const y of [7.8, 11.76]) {
    m.box(6.69, y, 7.07, 1, 0.32, 2.35, cast);
    m.box(7.2, y, 7.07, 0.08, 0.32, 2.35, edge);
  }
  for (let k = 0; k < 6; k++) {
    m.box(6.65, 8.12 + 0.605 * k, 7.07, 0.86, 0.59, 1.68, cast);
    m.box(7.09, 8.14 + 0.605 * k, 7.07, 0.04, 0.5, 1.66, enamel);
  }
  // A single strand goes over the wheel and down to the skid at the back. The centre of the well stays clear.
  m.box(6.7, 21.56, 7.67, 1.2, 0.6, 4.36, post);
  pulley(m, 6.74, 19.8, 7.93, 1.8, { yaw: Math.PI / 2, hang: 0.68 });
  const link = deco({ tex: 'brass', tint: 0xd8a975, glow: 0.3 });
  for (const [z, foot, count] of [[7.07, 12.07, 19], [8.79, 0.24, 48]]) {
    const step = (19.8 - foot) / count;
    for (let i = 0; i < count; i++) {
      const y = foot + (i + 0.5) * step;
      const loop = Array.from({ length: 9 }, (_, j): P => {
        const a = j * Math.PI / 4, s = 0.126 * Math.sin(a);
        return [6.74 + (i % 2 ? s : 0), y + (step / 2 + 0.065) * Math.cos(a), z + (i % 2 ? 0 : s)];
      });
      tube(m, loop, 0.045, link, { n: 4, caps: false });
    }
  }
  m.box(6.9, 0.17, 8.79, 0.6, 0.18, 0.37, cast);
  m.lamp(8.4, 7.3, 7.2, 0xffdda0, 8, 3);
  m.lamp(7.8, 17, 8, 0xffddaa, 8, 2.6);
}

/** A lower testing light beside the exit. The same narrow bars of day as upstairs fall across the boards. */
function footlight(m: Mason, r: ShapeKit) {
  const sill = 0.84, x = 7.24, z = 13.28, h = 4.12;
  m.box(x, sill, z, 1.96, h, 0.13, deco({ tint: 0xffe1a0, glow: 1.25 }), 'tb');
  for (const s of [-1, 1]) m.box(x + s, sill, z - 0.08, 0.17, h, 0.31, post);
  for (const y of [sill - 0.16, sill + h]) m.box(x, y, z - 0.17, 2.33, 0.16, 0.47, post);
  for (let i = 1; i < 9; i++) m.box(x, sill + i * h / 9 - 0.05, z - 0.12, 1.86, 0.1, 0.2, strap);
  m.box(x, sill, z - 0.21, 0.1, h, 0.13, strap);
  // One tread of the ladder of light per gap. The red length lies above these boards.
  for (let i = 0; i < 6; i++) {
    const y = sill + i * h / 9;
    const point = (u: number, v: number): P => [x + u - (y + v) * SUN[0] / SUN[1], 0.025, z - (y + v) * SUN[2] / SUN[1]];
    m.quad(point(-0.87, 0.04), point(0.87, 0.04), point(0.87, 0.385), point(-0.87, 0.385), { ...boards, tint: 0xffdc9f, glow: 1.32, solid: false });
  }
  r.mark('shine', x, 2.74, z - 0.32);
  m.lamp(10.2, 2.45, 10.96, 0xffe7ae, 9, 4.2);
}

/** Two guide rails run down under the boarded landing. The goods are still there, one roll spilling out across the floor. */
export function shaft(m: Mason, r: ShapeKit) {
  const iron = { ...post, tex: 'iron' as const, tint: 0x655053 };
  for (const x of [6, 13.05]) for (const z of [5.47, 9.85]) {
    m.box(x, 0, z, 0.46, 22.25, 0.52, iron, 'b');
    shoe(m, x, 0, z, 0.48);
    for (const y of [3, 10, 15.35]) m.box(x, y, z, 0.62, 0.36, 0.64, strap);
  }
  for (const y of [4.6, 9.6, 15.35]) {
    tie(m, [6, y, 5.45], [13.4, y, 5.45], 0.55);
    bar(m, [13.05, y - 0.4, 5.47], [13.05, y - 4.4, 9.85]);
  }
  balance(m);
  // Rope passed over the arm and tied off at the foot. Keep the middle open, even to a fall from above.
  tube(m, [[12.9, 27.55, 7.4], [12.9, 25.6, 7.4]], 0.075, deco({ tex: 'twist', tint: hue.dust }), { n: 6 });
  m.box(12.94, 0, 7.4, 0.78, 0.36, 0.76, iron, 'b');
  // The lower half of the cage, under the opening. An empty cart track between the two skids.
  for (const x of [7, 12]) {
    m.box(x, 0, 7.4, 0.46, 0.24, 4.9, post, 'b');
    bar(m, [x, 0.14, 5.18], [x, 2.42, 5.86], 0.24);
  }
  bar(m, [6.75, 2.42, 5.86], [12.2, 2.42, 5.86], 0.28);
  for (const [x, y, z, rad, dye] of [[8, 0.7, 4.52, 0.7, 0x405a89], [8, 0.76, 2.95, 0.76, 0xdc984a], [8, 1.93, 3.82, 0.68, 0xad3730], [4.1, 0.77, 3.3, 0.77, 0x3d8280]]) {
    tube(m, [[x - 1.76, y, z], [x + 1.76, y, z]], rad, wool(dye, 0.36), { n: 22 });
    tube(m, [[x - 1.95, y, z], [x + 1.95, y, z]], 0.22, deco(turnedWood), { n: 8 });
    m.clip(x, y - rad, z, 3.5, 2 * rad, 1.72 * rad, 'cloth');
  }
  // Leave the red roll on the common tangent, ride over the blue and meet the floor on the runner's grain.
  const contact = Math.atan2(1.23, 0.7);
  const wrap = (y: number, z: number, radius: number, start: number, end: number, steps: number) =>
    Array.from({ length: steps + 1 }, (_, i): P => {
      const a = start + (end - start) * i / steps;
      return [8, y + radius * Math.cos(a), z + radius * Math.sin(a)];
    });
  const path: P[] = [
    ...wrap(1.93, 3.82, 0.72, -2, contact, 15),
    ...wrap(0.7, 4.52, 0.74, contact, 1.6, 4),
    [8, 0.39, 5.31], [8, 0.2, 5.42], [8, 0.09, 5.59], [8, 0.06, 5.8],
  ];
  // Stitch bars across the roll where it leaves the cart. The stripes go
  // round the curve, so the eye can follow the cloth off the load.
  for (const [i, [x, h, d]] of path.entries()) {
    if (i % 3 || h < 0.34) continue;
    for (const side of [-1, 1]) {
      const sx = x + side * 1.16 - (side > 0 ? Math.min(1.26, h * 0.65) * 0.67 : 0);
      m.bar([sx - 0.06, h, d], [sx + 0.06, h, d], 0.026, brass, 5);
    }
  }
  m.lamp(9.9, 3.6, 7.1, 0xffc779, 6.7, 2.8);
  const bands = [-1, -0.86, -0.75, 0.75, 0.86, 1];
  let along = 0;
  for (let i = path.length - 1; i > 0; i--) {
    const [, y, z] = path[i], [, h, d] = path[i - 1], before = along - Math.hypot(y - h, z - d) / 3;
    for (let k = 0; k < 5; k++) {
      // One corner turned under. Leave the blue roll and its wooden eye visible.
      const width = (j: number, height: number) => 8 + 1.73 * bands[j] - Math.max(0, bands[j]) * Math.min(1.26, height * 0.65);
      m.quad([width(k, h), h, d], [width(k, y), y, z], [width(k + 1, y), y, z], [width(k + 1, h), h, d], wool(k % 2 ? 0xffedbd : 0xa3281c, 0.13),
        [[before, 0], [along, 0], [along, 1], [before, 1]]);
    }
    along = before;
  }
  curvedRunner(m, [[8, 5.8], [8, 6.7], [8.35, 8.4], [9.9, 10.6], [10.3, 12], [10.3, 13.97]], 0, 0xb83326, 3.46, 1.3, 'last');
  lampOn(m, r, 6.26, 3.6, 5.47, Math.PI / 2, { reach: 10, power: 2.4 });
  footlight(m, r);
  m.lamp(9, 24, 7.4, 0xffde92, 12, 3);
  // Day from above the ring. The Mooring owns the opening, so nothing crosses the fall.
  m.lamp(4, 53.5, 6, 0xc2e6ff, 24, 3);
  tie(m, [9, 57, -13.4], [9, 57, 13.4], 0.58);
  for (const z of [-12.6, -0.5, 12.6]) bar(m, [9, 56.8, z], [9, 59.6, z], 0.28);
}
