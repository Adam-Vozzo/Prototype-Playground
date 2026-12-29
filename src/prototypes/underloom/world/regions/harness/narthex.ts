/** The Narthex. Some of these boots have been waiting three generations. */
import type { Shapes } from '../../types';
import { after, base, beam, bindMat, boards, boots, bootRows, deck, deco, flight, four, hanging, k, lampHung, lid, onWall, plaster, plate, rail, row, shade, side, spot, tau, timber, tube, turned, type Coat, type Kit, type Mason, type P } from './office';

const Y = 22, top = 27.4;
const ash = { ...boards, tint: 0x81605d, glow: 0.09 };
const silk = deco({ tint: 0xffe7bb, glow: 0.65 });
const gold = deco({ ...plate, tint: 0xffda8f, glow: 0.58, cell: 99 });
const berry = 0xe53864;

/** The fork of the lace holds the boots by the backs. Make the two
 * toes and the dark openings readable from above as well as below. */
function leftBehind(m: Mason, x: number, y: number, z: number, size: number, yaw: number, tint: number) {
  m.at(x, y, z, yaw, () => {
    const point = (u: number, v: number, w: number): P => [u * size, v * size, w * size];
    const leather = deco({ tex: 'greyfelt', tint, glow: 0.32 });
    for (const s of [-1, 1]) {
      const a = 0.137 * s, b = s * 0.053;
      m.bar(point(0, 0.79, 0), point(a, 0.36, b - 0.065), 0.014 * size, silk, 3);
      // Soft shaft, turned cuff, hollow top.
      turned(m, a * size, 0, b * size, [[0, 0.083 * size], [0.38 * size, 0.109 * size]], 5, leather, { caps: 'bottom' });
      turned(m, a * size, 0, b * size, [[0.35 * size, 0.11 * size], [0.41 * size, 0.128 * size]], 5,
        deco({ tint: shade(tint, 1.5), glow: 0.43 }), { caps: 'top', cap: deco({ tint: 0x241d35 }) });
      m.bar(point(a, 0.093, b + 0.02), point(a + s * 0.034, 0.093, b + 0.242), 0.098 * size, leather, 5, 0.084 * size);
    }
  });
}

/** Three curtains of laces. A pair taken away leaves its cord behind. */
function laces(m: Mason, r: Kit) {
  const home = after(r);
  for (const [j, row] of [-5.95, 1.35, 13.91].entries()) {
    const n = 16;
    const along = (u: number) => j === 0 ? row + u * 5.55 : row;
    beam(m, [-8.29, 26.6, along(-0.025)], [12.29, 26.6, along(1.025)], 0.31, 0.32, timber);
    for (const x of [-7.8, 11.8]) m.box(x, 26.7, along(x < 0 ? 0 : 1), 0.25, 0.7, 0.25, timber, 'tb');
    for (let i = 0; i < n; i++) {
      const u = i / (n - 1), x = -7.8 + u * 19.6, z = along(u), f = i * 7.3 + j * 5.76,
        y = (j === 0 ? 23.98 - 13 * u * u : j === 1 ? 3.4 + 20.2 * u : 22.9 - 2.8 * Math.sin(u * tau)) + 0.36 * Math.sin(f * 4),
        h = Math.min(24.3, y), size = 1.14 + 0.68 * (1 + Math.sin(f * 2.52));
      const knot: P = [x, h + 0.79 * size, z];
      m.bar(knot, [x, 26.62, z], 0.024, silk, 4);
      m.bar([x, knot[1] - 0.05, z], [x, knot[1] + 0.13, z], 0.068, gold, 5);
      if (!home || (j * 3 + i) % 7 === 0)
        leftBehind(m, x, h, z, size, Math.sin(f * 4.11) * 0.87 + (j === 0 ? -1.07 : j * 2), [0xac6682, 0xa07a61, 0x59628b, 0xcb927a, 0x756695][(i + j) % 5]);
    }
  }
}

/** Gathered wool, looped back with a cord. Width follows the actual
 * clear opening. Nothing, even the folds, crosses a door. */
function muffler(m: Mason, r: Kit, id: string) {
  const q = r.doors[id], entry = id === 'ha-1', high = id === 'ha-2',
    w = q.wide / 2, h = q.high, t = q.at[1],
    colour = high ? 0x7772a3 : entry ? 0x706489 : 0x584d6e;
  onWall(m, r, entry ? 'w' : 'e', () => m.at(q.at[2] * (entry ? -1 : 1), t, 0, 0, () => {
    const rod = Math.min(5.18, h + 1.37);
    m.box(0, rod, 0.42, 2 * w + 4.26, 0.19, 0.82, timber, 'n');
    m.box(0, h + 0.04, 0.08, w * 2 + 0.5, 0.19, 0.25, gold);
    for (const s of [-1, 1]) {
      m.box(s * (w + 0.15), 0, 0.1, 0.25, h + 0.05, 0.28, timber, 'nb');
      const hem = (u: number, v: number): P => {
        const gather = v < 0.35 ? 0.55 * (1 - v / 0.35) : ((v - 0.35) / 0.65) ** 1.8;
        return [s * (w + 1.16 + u * 0.74 - (1.05 - u) * gather),
          0.15 + v * (rod - 0.12) + 0.13 * (1 - v) * Math.sin(u * 18),
          0.48 + (0.09 + 0.21 * gather) * Math.cos(u * Math.PI * 8) + 0.2 * Math.sin(v * 6)];
      };
      for (let i = 0; i < 16; i++) for (let j = 0; j < 7; j++) {
        const a = i / 16, b = (i + 1) / 16, lo = j / 7, hi = (j + 1) / 7;
        m.quad(hem(a, lo), hem(b, lo), hem(b, hi), hem(a, hi), { ...deco({ tex: 'greyfelt', tint: shade(colour, i % 4 < 2 ? 1.14 : 0.84), glow: 0.36, double: true }), solid: 'cloth' });
      }
      tube(m, Array.from({ length: 8 }, (_, i) => hem(0, i / 7)), 0.035, gold, { n: 4, caps: false });
      const tie: P = [s * (w + 1.1), rod * 0.35, 0.81];
      m.bar(tie, [s * (w + 2), rod * 0.38, 0.69], 0.05, gold, 5);
      m.bar(tie, [tie[0], tie[1] - 0.66, 0.87], 0.027, silk, 4);
      m.bar([tie[0], tie[1] - 0.66, 0.87], [tie[0], tie[1] - 0.9, 0.87], 0.057, gold, 6, 0.13);
    }
    bindMat(m, q.wide, 2.3);
    k.runner(m, [[0, 0, 0], [0, 0, 2.3]], q.wide, { tint: high ? 0x9e92ae : 0x803758 });
    lampHung(m, r, 0, rod, 0.54, rod - h - 0.55, { reach: high ? 14 : 9, power: high ? 3.5 : 1.6, size: 1.5 });
  }));
}

/** The great brass plates are flush. A boot and a slipper must both
 * find the same metal surface, including at a seam. */
function crossing(m: Mason) {
  deck(m, -8, 4.35, 13.4, 12.25, Y, { open: 'ew', coat: { ...plate, tint: 0x7f6880, glow: 0.23 }, hung: 'ns', each: 5.35, to: top });
  for (let i = 0; i < 4; i++) {
    const x = -5.325 + i * 5.35, z = 8.3;
    const at = (t: number, radius: number): P => [x + Math.sin(t * tau / 32) * radius, Y + 0.021, z + Math.cos(t * tau / 32) * radius * 1.41];
    for (let j = 0; j < 32; j++) {
      for (const [a, b, tint] of [[0, 0.47, 0xffdb94], [0.47, 1.95, 0xffd18e], [1.95, 2, 0x80606d], [2, 2.22, 0xffda93], [2.22, 2.36, 0x573f57], [2.36, 2.4, 0xffdb98]]) {
        const face = deco({ ...plate, cell: 99, tint, glow: (a === 0.47 ? 0.42 : 0.86) + 0.09 * Math.sin(j * tau / 16), double: true });
        if (!a) m.tri(at(j, 0), at(j, b), at(j + 1, b), face);
        else m.quad(at(j, a), at(j, b), at(j + 1, b), at(j + 1, a), face);
      }
    }
    for (const s of [-1, 1]) {
      const edge = z + s * 3.95;
      // The rim shows the thickness of each casting from below.
      m.box(x, 21.33, edge, 5.21, 0.66, 0.13, deco({ ...plate, tint: 0xbc8666 }), 't');
      m.box(x, 21.84, edge, 5.21, 0.06, 0.17, gold);
      m.box(x, 22, z + s * 3.79, 5.33, 0.026, 0.08, gold, 'b');
    }
  }
}

/** The only strong dye in the room. Both counters have it on the
 * valance and the mat, and it stops short of the first bell. */
function slippers(m: Mason, r: Kit) {
  for (const [x, z, w, a] of [[-17.4, 5.4, 5.6, Math.PI / 2], [-13, 15.4, 7, Math.PI]]) {
    k.slippers(m, x, Y, z, w, 2.42, { yaw: a });
    m.at(x, Y, z, a, () => {
      m.box(0, 2.42, 0.44, w + 0.4, 0.16, 0.9, timber, 'n');
      const p = (t: number, v: number): P => [(t - 0.5) * w, 2.56 - v * (0.41 + 0.21 * Math.sin(t * 4 * Math.PI) ** 2), 0.884];
      for (let i = 0; i < 32; i++) {
        const a = i / 32, b = (i + 1) / 32;
        m.quad(p(a, 0), p(b, 0), p(b, 1), p(a, 1), deco({ tex: 'felt', tint: berry, glow: 0.79, double: true }));
        m.bar(p(a, 1), p(b, 1), 0.02, gold, 3);
      }
      for (const s of [-1, 1]) m.bar([s * w * 0.42, 2.58, 0.85], [s * w * 0.42, 5.4, 0.85], 0.026, silk, 4);
      lampHung(m, r, 0, 5.4, 1.45, 2.35, { power: 2.7, reach: 9, size: 1.8 });
    });
  }
  // One edge is tucked under the box, the other sewn onto the runner.
  for (const x of [-16.86, -12.47]) m.box(x, Y + 0.044, 5.4, 0.048, 0.006, 4.85, silk, 'b');
  for (const z of [13.95, 14.91]) m.box(-13, Y + 0.044, z, 6.52, 0.006, 0.048, silk, 'b');
  r.mark('slippers', -16, Y, 5.4);
  r.mark('slippers', -13, Y, 14);
  r.mark('stall', -12.6, Y, -12.6, Math.PI / 4);
  k.runner(m, [[-15.18, Y + 0.002, -3.7], [-11, Y, -3.7]], 2.4, { tint: 0x803758 });
  k.runner(m, [[-11.1, Y + 0.004, -4.9], [-11.1, Y + 0.004, 13.8]], 2.4, { tint: 0x62516f });
  k.runner(m, [[-17.05, Y + 0.012, 5.4], [-12.3, Y + 0.012, 5.4]], 4.85, { tint: berry });
  k.runner(m, [[-13, Y + 0.012, 15.05], [-13, Y + 0.012, 13.8]], 6.52, { tint: berry });
}

export const narthex: Shapes['narthex'] = (m, r) => {
  base(m, r, { ...k.floor, tint: 0x675063, glow: 0.08 });
  const stone = { ...plaster, tint: 0x483451, glow: 0.12, cell: 4 };
  side(m, r, 'w', { coat: stone, wins: row(r, 'w', { y: 2.4, w: 2.7, h: 16.8, power: 0.55 }) });
  side(m, r, 's', { coat: stone, wins: row(r, 's', { y: 2.1, w: 3.56, h: 24.3, power: 0.75 }, { from: -7 }) });
  side(m, r, 'n', { coat: { ...stone, tint: 0x472c43 }, rails: [], wins: [{ at: -12.72, y: 22.74, w: 3, h: 4.1, power: 1.4 }] });
  side(m, r, 'e', { coat: { ...stone, tint: 0x493147 }, rails: [] });
  lid(m, r, { coat: { tint: 0x412841, glow: 0.08 } });
  r.mist(0, 0, 0, 38, 29, 34, 0x8f5d57, 0.0049);
  for (const id of ['ha-1', 'ha-2', 'ha-3']) muffler(m, r, id);
  four(m, r);
  deck(m, -17.4, -15.4, -9, 2, Y, { open: 'nws', hung: 'e', to: top, coat: ash });
  deck(m, -17.4, 2, -8, 15.4, Y, { open: 'nsw', coat: ash });
  deck(m, 13.4, -10.4, 17.4, 15.4, Y, { open: 'se', hung: 'n', to: top, coat: ash });
  crossing(m);
  laces(m, r);
  slippers(m, r);
  // A cord to lean on, low enough to look over at the last boots in.
  rail(m, [[-9.1, Y, 1.4], [-9.1, Y, -1.94]]);
  rail(m, [[-9.1, Y, -5.23], [-9.1, Y, -6.6]]);
  m.bar([-9.1, Y + 0.62, -5.23], [-9.1, Y + 0.62, -1.94], 0.078, silk, 7);
  // Behind the slipper counter the largest pair hangs from crossed laces.
  // The half-empty rows follow it down into the well.
  for (const x of [-7.4, -4.6]) {
    const z = x < -6 ? -2.95 : -1.84;
    const size = x < -6 ? 4.91 : 4.08;
    const y = 26.94 - 0.79 * size;
    m.bar([x, 27.38, z], [x, 26.91, z], 0.088, gold, 6);
    if (!after(r)) leftBehind(m, x, y, z, size, -1.28, x < -6 ? 0xda6742 : 0x95394c);
    m.lamp(x - 1.7, y + 1.09, z + 0.15, 0xffbe72, 6.8, 3.7);
  }
  // Gilded eyelets along the walk, a pair of laces in the rafters.
  const dark = deco({ ...timber, tint: 0x452636 });
  for (const x of [-7.8, -2.43, 2.94, 8.31, 13.25]) {
    for (const s of [-1, 1]) {
      const z = 8.3 + s * 3.72;
      const at = (i: number): P => [x, 26.2 + Math.sin(i * tau / 12) * 0.34, z + Math.cos(i * tau / 12) * 0.34];
      tube(m, Array.from({ length: 13 }, (_, i) => at(i)), 0.077, gold, { n: 6, caps: false });
      m.bar([x, 26.52, z], [x, top, z], 0.095, dark, 7);
      if (x < 12) {
        const lace = Array.from({ length: 13 }, (_, i): P => {
          const u = i / 12;
          return [x + u * Math.min(5.37, 13.25 - x), 26 - (0.56 + s * 0.12) * Math.sin(Math.PI * u), z - 7.44 * s * u];
        });
        tube(m, lace, 0.099, deco({ tex: 'twist', tint: 0xff9663, glow: 0.66 }), { n: 6 });
      }
    }
  }
  // A keeper can hang all the keys from the turned ends.
  for (let i = 0; i < 9; i++) {
    const x = -7.2 + 2.4 * i, z = 4.22;
    m.bar([x, Y - 0.65, z], [x, Y - 2.6 - 0.67 * (i % 3), z], 0.087, gold, 7);
    turned(m, x, Y - 3.38 - 0.67 * (i % 3), z, [[0, 0.13], [0.16, 0.36], [0.45, 0.25], [0.9, 0.13]], 9, gold);
  }
  r.mark('spawn.ha-1', -14.85, 22.02, -3.7, 1.1);
  r.mark('spawn.ha-2', 15.03, 22.02, 10.74, -1.94);
  r.mark('spawn.ha-3', 15.1, 2.04, 1.22, -1.95);
  m.box(2.2, Y - 0.45, -7.4, 22.6, 0.6, 0.6, timber);
  for (const x of [-3, 2.2, 7.4]) hanging(m, x, Y + 0.1, -7.4, top);
  // Two more boots, over the first drop. A strip of afternoon reaches the top key.
  for (const [x, y, z, size] of [[-7.67, 21.88, -9.87, 5.12], [-5.18, 21.62, -9.52, 5.87]]) {
    m.bar([x, y + size * 0.78, z], [x, top, z], 0.071, gold, 6);
    if (!after(r)) leftBehind(m, x, y, z, size, -1.49, x < -6 ? 0xef4440 : 0xce2641);
  }
  for (let i = 0; i < 4; i++) {
    const x = -14.37 + i * 0.68;
    m.quad([x, 22.024, -15.32], [x + 3.4, 22.024, -8.47], [x + 3.91, 22.024, -8.47], [x + 0.51, 22.024, -15.32], deco({ ...ash, tint: 0xfeb251, glow: 0.38, double: true }));
  }
  m.lamp(-10.4, 24.27, -11.91, 0xffb462, 8.7, 3.6);
  m.lamp(-6.3, 22.19, -12.78, 0xffbc55, 7.6, 3.4);
  flight(m, 13.4, 2, -13.4, 3.6, 20, Math.PI / 2, { pitch: 0.4, foot: 0, coat: ash });
  // The strings on the stair run up to the sloping stringer. From
  // the desk they show how to get back up to the slippers.
  m.box(0.4, 0, -11.42, 18.9, 0.34, 0.39, timber, 'nb');
  for (let i = 0; i < 30; i++) {
    const x = -8.65 + i * 0.62, height = 2 + (13.4 - x) * 20 / 22.4;
    m.bar([x, 0.3, -11.5], [x, height, -11.5], i % 5 ? 0.024 : 0.068, silk, 3);
    if (!(i % 5)) m.bar([x, height - 0.7, -11.5], [x, height - 0.38, -11.5], 0.14, gold, 5);
  }
  m.box(13.7, 0, -4.7, 7.4, 2, 21.4, stone, 'nb', ash);
  flight(m, 7.3, 0, 1.3, 4, 2, -Math.PI / 2, { foot: 0, coat: ash });
  k.strings(m, [-7, 0, 2.3], [8, 0, 2.3], 26.65, { each: 0.48, hold: 10, r: 0.024 });
  r.mark('string', 0.5, 0, 2.3);
  // A little light on the boots, a great deal on the page.
  const gone = after(r) ? 0.86 : 0.22;
  bootRows(m, -9.3, 0, 14.6, 10, 1, Math.PI, 1, gone);
  bootRows(m, 8.7, 0, 14.6, 10, 1, Math.PI, 2, gone);
  // The discarded laces spill off the heap and curl across the tiles.
  for (const [x, z, a] of [[7.9, -2.35, 0.42], [-5.5, -3.4, -0.5], [-1, 4.9, 2.9]]) {
    m.at(x, 0, z, a, () => {
      for (let i = 0; i < (after(r) ? 1 : 6); i++) {
        const phi = i * 2.4, radius = i < 4 ? 0.61 : 0.24;
        boots(m, radius * Math.cos(phi), i < 4 ? 0 : 0.28, radius * Math.sin(phi), phi, 1.59 + i * 0.16, i % 2 ? 0xa67872 : 0x695874, 1, 'cloth');
      }
      const cord = Array.from({ length: 25 }, (_, i): P => {
        const t = i / 24;
        return [0.2 + t * 2 + Math.sin(t * 14) * 1.18, 0.049 + 0.41 * (1 - t) ** 7, 0.14 + 1.4 * t - Math.cos(t * 14) * 0.81];
      });
      tube(m, cord, 0.043, deco({ tex: 'twist', tint: 0xffdda8, glow: 0.34 }), { n: 3, caps: false });
    });
  }
  // The largest pair has slipped down the cord. One boot leans
  // against it, the other has fallen open. Leave the tops hollow.
  for (const [x, z, a, slant, tint] of [[11.4, -2.92, -0.5, 0.29, 0x965374], [12.38, -2.79, 0.77, -0.3, 0xb07551]]) {
    m.at(x, 2.02, z, a, () => {
      // As big as a chair, and gone round like one.
      const hide: Coat = { ...deco({ tex: 'greyfelt', tint, glow: 0.44 }), solid: 'cloth' };
      const trim: Coat = { ...deco({ tint: 0xffd6a0, glow: 0.45 }), solid: 'cloth' };
      const sole: Coat = { ...deco({ tint: 0x362337 }), solid: 'cloth' };
      const foot = (y: number, width: number, coat: typeof hide) =>
        m.bar([0, y, coat === sole ? -0.32 : -0.29], [0, y, coat === sole ? 0.86 : 0.82], width, coat, 8, width * 1.07);
      foot(0.23, 0.24, sole);
      foot(0.34, 0.25, hide);
      turned(m, 0, 0.1, 0.78, [[0, 0.2], [0.23, 0.275], [0.42, 0.23], [0.5, 0.08]], 8, hide);
      const ankle = (t: number): P => [slant * t, 0.26 + t * 1.48, -0.17 * t];
      m.bar(ankle(0), ankle(0.94), 0.26, hide, 9, 0.35);
      m.bar(ankle(0.89), ankle(1), 0.4, trim, 9, 0.41);
      m.bar(ankle(0.98), ankle(1.008), 0.32, sole, 9);
      for (const h of [0.29, 0.45, 0.61]) for (const e of [-1, 1]) {
        const x0 = h * slant, y = 0.26 + h * 1.48, z0 = 0.29 - 0.09 * h;
        m.bar([x0 - 0.15, y - e * 0.082, z0], [x0 + 0.15, y + e * 0.082, z0], 0.026, trim, 4);
      }
    });
  }
  tube(m, Array.from({ length: 34 }, (_, i): P => {
    const a = i * 0.51, radius = 1.03 + 0.0014 * i * i;
    return [12 + Math.min(radius, 1.85) * Math.cos(a), 2.08 + Math.max(0, 1.26 - i * 0.06), -4 + radius * Math.sin(a)];
  }), 0.066, deco({ tex: 'twist', tint: 0xe4c199, glow: 0.32 }), { n: 4 });
  // A broken stripe of light from the high panes to the keeper's desk.
  for (const [x, z] of [[5.8, 0.5], [0.8, -0.65], [-7.6, -1.5]]) m.lamp(x, 1.8, z, k.hue.day, 8, 3.6);
  m.lamp(11, 3.5, -1.3, k.hue.day, 7, 2.3);
  for (const x of [-13, -9]) for (const z of [-3.67, -2.33]) m.box(x, 0, z, 0.28, 1, 0.28, timber, 'tb');
  m.box(-11, 0.94, -3, 4.6, 0.16, 1.8, timber);
  spot(r, 'ha-page-narthex', -11.6, 1.15, -3);
  lampHung(m, r, -11.9, 21.7, -3, 18.5, { reach: 12, power: 3, size: 2 });
  for (const p of [[-4, 0, 10], [-13, 0, 10], [-13, 0, -9], [3, 0, -8]]) r.mark('low', p[0], p[1], p[2]);
  for (const p of [[-12, Y, 6], [-4, Y, 9], [9, Y, 9], [-4, Y, 9]]) r.mark('walk', p[0], p[1], p[2]);
  lampHung(m, r, -6.28, top, -2.07, 3.34, { reach: 10, power: 4.3, size: 1.44 });
  lampHung(m, r, 8.6, top, 0.42, 11.4, { reach: 16, power: 2.5, size: 2.4 });
  lampHung(m, r, 0.1, 21.72, 6, 16.72, { reach: 16, power: 2.5, size: 2.4 });
  for (const x of [-5.325, 10.725]) lampHung(m, r, x, top, 8.3, 2.13, { reach: 10, power: 2.75, size: 2 });
};
