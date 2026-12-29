/** The Cards, at the far end: the Deckles' yard, the Blanks, the Reading, the Last Card, and the door to the weather. */
import type { Mason } from '../../../areas/mason';
import type { Shapes } from '../../types';
import { scroll, impression } from './scroll';
import { drape } from '../../kits/line';
import { binding, fallen, heap, runner, scraps } from './cliffs';
import { b, beam, c, chance, climb, deck, deco, glow, hung, iron, k, LAMP, leaf, lines, looseCard, wear, newel, oak, pages, panel, parquet, rail, rock, shade, shell, side, stockFloor, spill, tau, WHITE, type Coat, type P } from './hall';

const PI = Math.PI;

/* ---------- Deckle Yard ---------- */

const yard: Shapes['yard'] = (m, r) => {
  const z1 = r.d / 2 - 0.6;
  // A strip of roof left on the south side. Two long spans let both
  // entrances see clear across the yard to the knife.
  const lead: Coat = { tex: 'slab', tint: 0xd0a094, glow: 0.19, solid: 'stone', cell: 4 },
    chalk = { ...rock, tint: 0xc98a74, glow: 0.32, cell: 5 };
  r.outlook();
  r.daylight();
  r.floor(lead);
  side(m, r, 's', { to: 15, piers: false, coat: { ...panel, tint: 0xd9a08e, glow: 0.26 } });
  // Above the Index the parapet looks right out over the valley.
  // Only the iron guard and three uprights cut across the sky.
  for (const [face, to] of [['e', 9.4], ['n', 11], ['w', 13]] as const) {
    const span = face === 'n' ? 12.36 : 10.7;
    side(m, r, face, { to, coat: chalk, piers: false, wins: [-13.4, 0, 13.4].map(at => ({ at, y: 1.28, w: span, h: to - 2.05, open: true })) });
    const yaw = face === 'n' ? 0 : face === 'w' ? PI / 2 : -PI / 2;
    m.at(-21.4 * Math.sin(yaw), 0, -21.4 * Math.cos(yaw), yaw, () => {
      for (const x of [-13.4, 0, 13.4]) {
        for (const h of [1.86, 2.57, 3.38, 4.56, 6.18]) m.bar([x - span / 2, h, -0.29], [x + span / 2, h, -0.29], h < 3 ? 0.072 : 0.036, iron, 5);
        for (const s of [-1, 1]) beam(m, [x + s * span / 2, to - 3.4, -0.24], [x + s * (span / 2 - 2.1), to - 0.72, -0.24], 0.18, 0.21, deco(oak));
      }
    });
  }
  r.mark('spawn.ca-6', -9.7, 0.02, 19, 2.78);
  r.mark('spawn.ca-7', 19.1, 0.02, 17.09, -2.69);
  for (const x of [-20, 2, 14]) {
    m.box(x, 0, 15, 0.64, 13.6, 0.64, oak, 'b');
    for (const s of x === -20 ? [1] : [-1, 1]) beam(m, [x, 9.9, 15], [x + s * 3.2, 13.65, 15], 0.31, 0.42, deco(oak));
  }
  m.box(-3, 13.6, 15, 36, 0.76, 0.86, oak);
  for (let i = 0; i < 10; i++) {
    const x = -19.6 + i * 3.6, d = [7.8, 10.7, 7, 12, 9.2][i % 5];
    m.box(x, 14.29, z1 - d / 2, 0.52, 0.6, d, oak);
    m.box(x, 14.88, z1 - d / 2, 3.61, 0.25, d, { ...oak, tex: 'shingle', tint: 0xb69c89 }, 'ew');
  }
  m.zone('shelter', -3, 0, z1 - 3.4, 36, 15, 6.6);
  // The lower edge is ground at a slant, the width of the stock.
  const casting = { ...iron, tint: 0x374259, glow: 0.25 },
    steel = deco({ ...iron, glow: 0.65, tint: 0xffc07e, double: true, cell: 99 });
  m.box(2, 0, -13, 12, 1.3, 6, casting, 'b', lead);
  for (const s of [-1, 1]) {
    const x = 2 + s * 6.4;
    m.box(x, 0, -13, 1.1, 8.4, 2.2, casting, 'b');
    m.box(x, 0, -13, 1.86, 0.86, 3.25, casting, 'b');
    m.box(x, 1, -11.84, 0.34, 6.25, 0.16, steel, 'n');
    for (const y of [1.48, 6.8, 7.9]) m.bar([x, y, -11.85], [x, y, -11.56], 0.25, deco(casting), 6);
  }
  m.box(2, 7.2, -13, 14.6, 1.4, 1.8, casting);
  m.box(2, 8.6, -13, 3.4, 0.5, 1.8, oak);
  m.box(-4.4, 3.74, -13, 1.54, 1.68, 2.32, { tex: 'felt', tint: 0x1fb9a3, glow: 0.42, solid: false, double: true });
  // The edge descends in these two guides. The moving part and its
  // shadow are made together in moving.ts.
  for (const s of [-1, 1]) {
    const x = 2 + s * 5.86;
    m.box(x, 1.3, -13.26, 0.12, 5.94, 0.29, steel, 'b');
    m.box(x, 7.22, -12.06, 0.69, 1.36, 0.18, steel);
    for (let i = 0; i < 7; i++) m.box(x, 7.26 + i * 0.19, -11.95, 0.47, 0.06, 0.07, deco(casting));
  }
  for (let i = -4; i <= 4; i++) {
    m.box(2 + i * 1.22, 7.39, -12.07, 0.77, 1.04, 0.19, deco(casting));
    m.bar([2 + i * 1.22, 7.91, -11.99], [2 + i * 1.22, 7.91, -11.81], 0.16, steel, 8);
  }
  m.box(2, 1.301, -13, 11.67, 0.01, 0.4, deco({ ...iron, tint: 0x211e34 }), 'b');
  m.box(2, 1.15, -9.96, 11.94, 0.13, 0.078, steel);
  m.lamp(1, 5, -9, WHITE, 17, 3.1);
  // A dark cut on one side of each twist and the fresh edge against
  // the sky on the other. The paper goes gold where it turns under.
  const shaving = (n: number, edge: (i: number, side: number) => P, angle: (i: number) => number, fixed = 0) => {
    for (let i = 0; i < n; i++) for (const [a, b] of [[-1, -0.83], [-0.83, 0.82], [0.82, 1]])
      m.quad(edge(i, a), edge(i, b), edge(i + 1, b), edge(i + 1, a),
        { tex: 'rag', tint: a === -1 ? 0xe38342 : b === 1 ? 0xfffae1 : 0xffcc80,
          glow: b === 1 ? 1.65 : 0.98 - 0.31 * Math.cos(angle(i)), solid: false, double: true, sway: i >= fixed, cell: 99 });
  };
  // Each shaving leaves the bed flat, then winds back on itself.
  // Only the loose ends of the trimmings flutter in the draught.
  for (const [x, w, d, r0] of [[-2.2, 0.44, 2.2, 1.1], [-1, 0.72, 3.4, 1.7], [1, 0.33, 1.7, 0.85], [4.4, 1, 2.4, 1.3], [-3.9, 0.28, 4, 2]]) {
    const cut = (i: number, s: number): P => {
      if (!i) return [x + s * w / 2, 1.34, -13];
      if (i === 1) return [x + s * w / 2, 1.34, -9.95];
      const a = (i - 2) * tau / 18, radius = r0 * (1 - (i - 2) / 36);
      return [x + (s * 0.5 + a * 0.21) * w, 0.04 + r0 - radius * Math.cos(a), -10 + d + radius * Math.sin(a)];
    };
    shaving(26, cut, (i) => (i - 2) * tau / 18, 1);
  }
  r.mark('item:ca-notion-tape', 2, 9.1, -13);
  for (const [x, z, w, h, d, yaw] of [[-8.7, -12.7, 4, 2.32, 4, 0.1], [-10.1, -17.35, 3.4, 4.7, 3.4, -0.1], [-5.86, -16.82, 3.6, 7.08, 3.44, 0], [-15.6, 5.4, 3.4, 1.7, 3, 0.4], [15.6, -7.4, 3.2, 2, 3.6, 0.3], [-16.4, -8, 3, 3.2, 4, 0.2]]) k.stack(m, x, 0, z, w, h, d, { yaw });
  // The tallest of them has gone over, out from the wall between the two doors, and lies across the short way. What it was bound in is still tied to
  // the knife: the only way past is under that, in the middle of everything.
  // Keep the eastern edge inside the sight line to the cut from ca-7.
  const tips = fallen(m, 5.88, z1, 5.24);
  binding(m, 5.88, 5.24, 1.6, 7.6, tips, [7.7, 8.66, -12.05], 2.8, { tex: 'felt', tint: 0x1fb9a3, glow: 0.42 });
  // Two sheets to be under when a shadow comes round: one leaning, one laid from stack to stack over the way to the Canyon.
  const sheet: Coat = { tex: 'punched', tint: 0xf2d6ae, glow: 0.22, solid: 'wood', cell: 99 };
  drape(m, 6, 5, (u, v) => [-11.9 - 4.5 * v, 0.02 + 4.9 * v - 0.5 * Math.sin(v * PI), -2.9 + 4.6 * u], sheet, { wide: 4.6, high: 6.6 });
  for (const x of [14.3, 19.7]) k.stack(m, x, 0, 3, 1.9, 3.3, 3.6, { yaw: 0.06 * (x - 17), n: 4, tint: 0xffdfb8 });
  drape(m, 8, 4, (u, v) => [13.2 + 7.4 * u, 3.4 - 0.3 * Math.sin(u * PI) + 0.14 * Math.sin(v * 4), 5.5 - 5 * v], sheet, { wide: 7.4, high: 5 });
  // The wall is still there behind the last of the stock. The long
  // inside faces of the buttresses mark how far the roof once came.
  for (const [x, z, h, a] of [[-17.5, -17.7, 13.6, 0.32], [17.9, -10.8, 8.4, -0.36], [-18.2, -0.6, 5.9, 1.57]]) {
    k.stack(m, x, 0, z, 4.5, h, 3.8, { n: 4, slip: 0.46, yaw: a, lean: -0.04, tint: 0xffcfab });
  }
  for (const s of [-1, 1]) for (const z of [-12, -4, 4, 12]) {
    m.box(s * 20.96, 0, z, 0.84, s < 0 ? 13.6 : 10.1, 0.93, { ...chalk, cell: 7 }, 'b');
  }
  // Offcuts, blown up against the walls and into the corners.
  // A skim of trimming under the knife and the two drifts. Each coil
  // leads back towards the bed rather than standing up like a boulder.
  for (const [x, z, yaw, span] of [[-16, 9.3, 0.23, 4.6], [13.4, -15.7, 0.7, 4], [-1, 4.2, -0.46, 3.1]]) {
    m.at(x, 0, z, yaw, () => {
      for (let j = 0; j < 4; j++) {
        const radius = 0.59 + j * 0.14;
        const curl = (t: number, u: number): P => {
          const a = 2.6 * PI * t, d = radius * (1 - 0.44 * t);
          return [(j - 1.5) * span * 0.51 + u * 0.31 + t * 0.84, 0.36 + radius - d * Math.cos(a), span * 0.44 + d * Math.sin(a) + u * 0.07];
        };
        shaving(21, (i, s) => curl(i / 21, s), (i) => 2.6 * PI * i / 21);
      }
    });
  }
  const offcuts: Coat = { tex: 'rag', tint: 0xffe0b0, glow: 0.4, solid: 'cloth', double: true };
  heap(m, -17.1, 11.4, 8.6, 11, 1.7, offcuts, { walls: 'w' });
  heap(m, 14.9, -17, 13, 8.8, 2.1, offcuts, { walls: 'ne' });
  heap(m, -1.6, 5, 6.4, 5, 0.6, offcuts);
  r.mark('den', -14.9, 0, -0.6);
  for (const [x, z] of [[0, 8], [-8, 0], [0.5, -4], [-9, 10], [13.4, -5], [16.6, 10]]) r.mark('haunt', x, 0, z);
  for (const [x, y, z] of [[-2.6, 8.62, -13], [20.7, 10.12, -4], [-20.7, 13.62, 4]]) r.mark('perch', x, y, z);
  // The first time: one has its head in the paper, the other stands over it on one leg.
  r.mark('jaw', 2, 0.02, 1.2, -0.9);
  // It would rather have you than paper: right across in front of you, a look over its shoulder, and on to where the way is narrowest, under the
  // sail and back to meet you. Its lunge only takes who comes straight at it; whoever runs flat out is past before it has turned.
  r.mark('cut', 4.4, 0.02, -5.6, 2.6);
  r.mark('gap', 9.4, 0.02, -6.4, -1.3);
  r.mark('mouth', 8.2, 0.02, -5.8, -1.3);
  r.mark('heron', -2.6, 8.62, -13, 0.1);
  // The way on: what is left of the binding makes a porch, with a lamp in it one sees from under the sail, and the light lies out to meet you.
  const [dx, wall, cloth]: [number, number, Coat] = [r.doors['ca-7'].at[0], z1, { tex: 'felt', tint: 0x1fb9a3, glow: 0.42, solid: false, double: true }];
  const tent = (u: number, v: number): P => {
    const s = u * 2 - 1, dip = 0.5 * Math.sin(v * PI);
    return [dx - 0.55 + s * (2.75 - 0.25 * v), 5.9 - 1.75 * v - dip * (1 - 0.4 * s * s) + 0.05 * Math.sin(u * 23) * v, wall - 0.05 - 4.1 * v];
  };
  drape(m, 10, 7, tent, cloth, { wide: 5.5, high: 4.4 });
  drape(m, 14, 2, (u, v) => {
    const [px, py, pz] = tent(u, 1);
    return [px, py - (1 - v) * (0.5 + 0.22 * Math.abs(Math.sin(u * 5 * PI))), pz - 0.06 * (1 - v)];
  }, { ...cloth, tint: 0x189a8a }, { wide: 5.5, high: 0.7 });
  for (const s of [-1, 1]) {
    const [px, py, pz] = tent((s + 1) / 2, 1);
    m.box(px, 0, pz, 0.2, py + 0.12, 0.2, { ...oak, tint: 0xdba889, glow: 0.2 }, 'b');
    m.box(px, 0, pz, 0.46, 0.34, 0.46, { ...oak, tint: 0xdba889, glow: 0.2 }, 'b');
    // Loose offcuts, stood against the foot of the one by the stock.
    if (s < 0) for (const [yaw, off, w, h, tilt, tint] of [[PI + 0.12, 0.1, 0.62, 1.15, 0.09, 0xffe0b4], [PI - 0.16, -0.16, 0.5, 0.82, -0.12, 0xf0c896], [PI / 2 + 0.2, 0.06, 0.55, 0.95, 0.05, 0xffd8a4]] as const)
      m.at(px, 0, pz, yaw, () => {
        const [foot, head] = [0.36 + 0.24 * h, 0.13], face: Coat = { tex: 'punched', tint, glow: 0.24, solid: false, cell: 99 };
        for (const back of [0, 0.03]) m.quad([off - w / 2, 0.01, foot - back], [off + w / 2, 0.01, foot - back], [off + w / 2 + tilt, h, head - back], [off - w / 2 + tilt, h, head - back], { ...face, double: true, tint: back ? 0xa87c58 : tint });
      });
  }
  c.lamp(m, r, dx - 0.55, 4.9, wall - 2, { kind: 'hang', drop: 1.05, color: LAMP, reach: 13, power: 3.4, size: 2.1 });
  // Stock nobody came back for, as high as they could reach, and three cards put up on the wall to flatten.
  for (const [x, z, w, h, d, yaw] of [[14.7, 19.9, 2.6, 3.2, 2.4, 0.08], [13, 17.9, 1.5, 1.4, 1.6, -0.16], [14.85, 16.9, 1.6, 0.9, 1.5, 0.25]]) k.stack(m, x, 0, z, w, h, d, { yaw, tint: 0xffdfb8 });
  for (const [x, y, w, h, tilt] of [[7.4, 5.4, 3.2, 6.4, 0.03], [11.4, 6.6, 3.2, 5.6, -0.05], [15, 6.2, 2.2, 5, 0.04]]) {
    m.at(x, y, wall - 0.12, PI, () => m.quad([-w / 2, 0, 0.1 + tilt], [w / 2, 0, 0.1 - tilt], [w / 2 + tilt * 3, h, 0], [-w / 2 + tilt * 3, h, 0], { tex: 'punched', tint: 0xffe6c0, glow: 0.34, solid: false, cell: 99 }));
    for (const q of [-1, 1]) m.box(x + q * (w / 2 - 0.3), y + h - 0.12, wall - 0.12, 0.2, 0.34, 0.2, deco(iron));
  }
  for (const [x, z] of [[-7.3, 21]]) c.lamp(m, r, x, 4.4, z, { kind: 'wall', yaw: PI, color: LAMP, reach: 10, power: 1.2 });
  for (const [x, z, a] of [[-7, -8, 0.5], [2, -4, -0.4], [-10, 7, 0.25], [14, -3, 0.86], [-3, -1, -0.21], [-9.6, 13.2, 0.42], [15, 12, -0.34]]) scraps(m, x, 0, z, a, 14);
};

/* ---------- The Blanks ---------- */

const blanks: Shapes['blanks'] = (m, r) => {
  const clean: Coat = { tex: 'rag', tint: 0xfff9ed, glow: 0.49, solid: 'wood', cell: 3 },
    folded = { ...clean, tint: 0x99b5da, glow: 0.43 };
  shell(m, r, {
    floor: { ...folded, tint: 0x94acd1, glow: 0.27 }, coat: folded, piers: false, lid: false,
    south: { wins: [{ at: -10, y: 13, w: 3, h: 11, open: true }, { at: 4, y: 13, w: 3, h: 11, open: true }] },
  });
  r.ceiling(clean);
  r.mist(0, 0, 0, 38, 28, 30, 0xbdcfef, 0.005);
  r.mark('spawn.ca-11', -13.82, 2.02, -0.7, 1.46);
  r.mark('spawn.ca-12', 14.8, 0.02, 8.3, -1.99);
  // Uncut stock. The edges bow out from the weight on them, but the
  // outline of every tread is a single solid all the way down.
  const tall = (x: number, z: number, w: number, d: number, h: number) => {
    const n = Math.ceil(h / 0.93);
    m.clip(x, 0, z, w, h, d, 'wood');
    for (let i = 0; i < n; i++) {
      const v = i / n, y = h * v, dy = h / n, phase = x + 0.84 * i;
      const bow = (h > 10 ? 0.38 : 0.08) * Math.sin(v * PI);
      const side = { ...pages, tint: i % 4 ? 0xbecbde : 0xf4e8ce, glow: 0.28 + 0.41 * v, cell: 99 };
      m.at(x + bow * Math.sin(phase * 0.33), y, z + bow * Math.cos(phase * 0.46), 0.032 * Math.sin(phase), () => {
        m.box(0, 0, 0, w - 0.02, dy - 0.044, d - 0.02, deco(side), 't');
        const lip = 0.22 + 0.2 * Math.sin(phase * 4);
        if (i % 4 === 2 && w > 3.5) {
          // Four leaves have slipped forward. The lower edge rolls under
          // its own weight, leaving a deep blue tuck in the uncut stock.
          const sign = z > 0 ? -1 : 1;
          const p = (s: number, u: number): P => [s * (w - 0.43) / 2, dy - 0.062 - (0.17 + 0.095 * s) * u * u, sign * (d / 2 - 0.1 + (0.5 + Math.sin(phase + s) * 0.14) * u)];
          for (let j = 0; j < 5; j++) {
            const a = j / 5, b = (j + 1) / 5;
            m.quad(p(-1, a), p(1, a), p(1, b), p(-1, b), { ...clean, glow: 0.57, cell: 99, double: true, solid: false });
          }
          m.box(0, dy - 0.34, sign * (d / 2 - 0.01), w - 0.38, 0.26, 0.052, deco({ ...folded, cell: 99, tint: 0x8892b0, glow: 0.16 }), 'bt');
        }
        m.box(0, dy - 0.044, 0, w + lip, 0.044, d + lip, deco({ ...folded, cell: 99 }), '', deco({ ...clean, cell: 99 }));
      });
    }
  };
  for (const [x, z, w, d, h] of [
    [-14.6, -9.2, 5, 7.4, 26], [-8.6, -10.6, 6, 4.6, 24], [-2.4, -10.15, 5.6, 5.4, 26.6], [4, -10.8, 6, 4, 22], [10.4, -10, 5.6, 5.6, 26], [15.2, -7, 4, 9, 24],
    [-14.8, 9.4, 4.8, 7.4, 25], [-9, 11, 5.6, 4.4, 12], [-3, 11.2, 5.4, 4.2, 9], [3.6, 11.2, 5.6, 3.8, 12], [9.4, 11.4, 5, 3.4, 25],
    [-6, -3.9, 3.6, 3.8, 7.2], [6.4, -3.6, 4, 4.4, 3.4],
  ]) tall(x, z, w, d, h);
  // From the red door: two metres down, on card nobody has walked on.
  m.box(-15.5, 0, -0.7, 3.8, 2, 4.6, folded, 'bw', clean);
  for (let i = 0; i < 6; i++) {
    const x = -10.4 - (i + 0.5) * 3.2 / 6, h = (i + 1) / 3;
    m.box(x, 0, -0.7, 3.2 / 6, h, 3, folded, 'bw', { ...clean, glow: 0.36 + 0.03 * i });
    m.box(x + 0.21, h, -0.7, 0.065, 0.012, 3, deco(folded), 'b');
  }
  // Blank sheets laid like slates, closer together under the bed.
  for (const [i, [x, z, w, d, a]] of [
    [-9, 1, 4, 4.2, 0.18], [-5.1, 1.4, 4.6, 3, -0.21], [-2, 1.74, 4.2, 3.3, 0.38],
    [1.4, 2.3, 4.65, 3.3, -0.02], [5, 2, 4.9, 3.3, -0.15], [9.4, 1.3, 5, 4, 0.28],
    [12, 1.4, 6.2, 5, -0.18], [11.6, 1.4, 5.8, 4.9, 0.06],
  ].entries()) {
    // Each with a shadow where it lies on the next, and here and there a corner that has come up on the side one comes from.
    m.at(x, 0.009 * i, z, a, () => leaf(m, w, d, { ...clean, tint: i % 2 ? 0xe8effe : 0xfffaf0, glow: 0.42 + 0.03 * i }, { yaw: a, wide: 0.29, dark: 0x445073, floor: 0x94acd1, turn: 0.75 + 0.12 * (i % 3), up: [[0], [3], [], [0], [3], [1], [0], []][i], back: { tex: 'rag', tint: 0xb4c8ec, glow: 0.5 } }));
  }
  r.mark('bed', 11.6, 0, 1.4, -PI / 2);
  r.mark('item:ca-page-blanks', -3, 9.1, 10.4);
  r.mark('heart', 0, 1.6, 3);
  // The stairs to the page are just less of the next cloth.
  tall(-2.3, 5.1, 1.7, 1.9, 1.2);
  tall(-0.2, 5.8, 2.6, 2.6, 2.4);
  tall(1.55, 5.2, 1.3, 1.7, 3.6);
  tall(2.8, 7.4, 2.6, 2.6, 4.8);
  tall(0, 8.05, 1.9, 1.5, 6.9);
  // A marker hangs out of the page stack, just above the last jump.
  m.box(-3.6, 5.3, 8.76, 0.46, 3.76, 0.05, { tex: 'felt', tint: 0x11796e, glow: 0.36, solid: false });
  m.box(-3.6, 9.04, 10.2, 0.46, 0.02, 2.88, { tex: 'felt', tint: 0x11796e, glow: 0.36, solid: false });
  // The last folds of the roll curl around the opening. No punched
  // holes on this side of the wax. These sheets have yet to be used.
  for (const [x, y, z, yaw] of [[17.34, 0, 8.3, -PI / 2], [-17.34, 2, -0.7, PI / 2]]) m.at(x, y, z, yaw, () => {
    for (const s of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        const lip = (u: number, v: number): P => [s * (1.78 + 0.5 * i + u * 0.5), v * (4.7 + 0.6 * i), 0.08 + 0.4 * Math.sin(u * PI) + 0.39 * (1 - v) ** 2];
        for (let j = 0; j < 6; j++) {
          const a = j / 6, b = (j + 1) / 6;
          m.quad(lip(a, 0), lip(b, 0), lip(b, 1), lip(a, 1), { ...clean, solid: false, tint: j < 3 ? 0xffeed2 : 0x9cabce, double: true });
        }
      }
    }
    for (let i = 0; i < 3; i++) {
      const ridge = (u: number): P => [u * 3.4, 4.28 + 0.56 * i + 0.6 * u * u, 0.31 + i * 0.15];
      for (let j = -10; j < 10; j++) {
        const a = ridge(j / 10), b = ridge((j + 1) / 10);
        m.quad(a, b, [b[0], b[1] + 0.82, 0], [a[0], a[1] + 0.82, 0], { ...clean, solid: false, double: true, glow: 0.66 - i * 0.14 });
      }
    }
    m.lamp(0, 4.17, 1.12, 0xffedcb, 7, 2.68);
  });
  // One sheet slips free and folds over the sleeping place.
  const fold = (s: number, t: number): P => [7.6 + t * 9.78, 5.22 + 4.3 * (t - 0.68) ** 2 + 1.2 * s * t, 1.5 + 3.4 * s];
  for (let i = 0; i < 16; i++) {
    const a = i / 16, b = (i + 1) / 16;
    m.quad(fold(-1, a), fold(1, a), fold(1, b), fold(-1, b), deco({ ...clean, double: true }));
  }
  m.bar([7.6, 7.2, -1.9], [7.65, 27.4, -1.9], 0.044, deco(folded), 5);
  m.bar([7.6, 7.2, 4.9], [7.65, 27.4, 4.9], 0.044, deco(folded), 5);
  // The selvage curls down at the front of the canopy.
  for (let i = 0; i < 12; i++) {
    const p = (u: number, v: number): P => [7.6 - 0.34 * Math.sin(v * PI), 7.21 - (0.53 + 0.37 * u * u) * v, 1.5 + u * 3.4];
    const a = i / 6 - 1, b = a + 1 / 6;
    for (let j = 0; j < 4; j++) m.quad(p(a, j / 4), p(b, j / 4), p(b, (j + 1) / 4), p(a, (j + 1) / 4), { ...clean, solid: false, double: true, glow: 0.83 - j * 0.12 });
  }
  for (const [x, y, z, s] of [[-8, 9, 3, 18], [8, 9, 3, 18], [0, 22, 0, 24]]) m.lamp(x, y, z, 0xfffaf0, s, 1.3);
  c.lamp(m, r, 13.4, 5.02, 0, { kind: 'hang', drop: 1.6, size: 2.4, color: 0xffbd77, reach: 13, power: 5.3 });
  r.halo(12.9, 3.38, 0, 0xffca83, 3.8, 0.41, 0.03);
  m.zone('shelter', 0, 0, 0, r.w - 2, 6, r.d - 2);
};

/* ---------- The Reading ---------- */

/** Flat inlay. Neither a step nor a collision edge under the hero. */
function circle(m: Mason, x: number, z: number, y: number, radius: number, width: number, coat: Coat) {
  const n = Math.ceil(radius * 3 + 16);
  const p = (i: number, r: number): P => [x + Math.sin(i * tau / n) * r, y, z + Math.cos(i * tau / n) * r];
  for (let i = 0; i < n; i++) m.quad(p(i, radius), p(i + 1, radius), p(i + 1, radius + width), p(i, radius + width), deco({ ...coat, cell: 99, double: true }));
}

/** The middle of the arena. Fifteen metres clear all round. */
export const ARENA: P = [4, 0, 4];
const reading: Shapes['reading'] = (m, r) => {
  const x0 = -r.w / 2 + 0.6, z0 = -r.d / 2 + 0.6;
  // Three rows of listeners. Windows are high behind them, well above
  // the fight. Every seat faces the one circle of light.
  const faded = { ...panel, tint: 0x182c40, glow: 0.11, cell: 6 },
    velvet = { ...oak, tint: 0x17545f, glow: 0.24, cell: 5 },
    walnut = { ...oak, tint: 0x594059, glow: 0.3, cell: 5 },
    bracket = deco({ ...oak, tint: 0x79505a, glow: 0.21, cell: 5 }),
    under = { ...oak, tint: 0x3a2030, glow: 0.06, cell: 5 },
    gold: Coat = { tex: 'brass', tint: 0xffc27f, glow: 0.53, solid: false, cell: 99 };
  shell(m, r, {
    piers: false, coat: faded, floor: { ...parquet, tint: 0x9b8398, glow: 0.13 },
    south: { wins: [-11, 4, 16].map((at) => ({ at, y: 23, w: 4, h: 1.3 })) },
    west: { coat: { tex: 'shelved', tint: 0x33455b, glow: 0.16, solid: 'wood', cell: 6 } },
  });
  r.mist(0, 0, 0, 46, 30, 46, 0x203342, 0.0034);
  r.mark('spawn.ca-12', -13.22, 12.02, -13.89, 0.96);
  r.mark('spawn.ca-13', 15.3, 0.02, -18, -0.48);
  // The tier boards recede by half a metre per row. Only the edges
  // and the top corners of the cards catch the lamp.
  for (const [x, z, yaw, length] of [[0, 21.38, PI, 41.6], [21.38, -0.4, -PI / 2, 39.6], [3.6, -21.38, 0, 30.8]]) {
    m.at(x, 0, z, yaw, () => {
      for (let row = 0; row < 3; row++) {
        const y = 5.42 + row * 5.16, depth = 2.16 - row * 0.54;
        // A board as thick as a hand is long, with a nose that sticks out over it, and dark under that.
        m.box(0, y - 0.58, depth / 2, length, 0.58, depth, { ...walnut, tint: 0x754655, glow: 0.27 }, 'nb', walnut);
        m.box(0, y - 0.58, depth / 2, length, 0.02, depth, deco(under), 'nst');
        m.box(0, y - 0.17, depth + 0.07, length, 0.2, 0.14, deco({ ...walnut, tint: 0xb48158, glow: 0.37 }), 'n');
        m.box(0, y - 0.25, depth + 0.02, length, 0.08, 0.05, deco(under), 'nt');
        m.box(0, y - 0.44, depth + 0.01, length, 0.05, 0.03, gold, 'n');
        const n = Math.floor(length / 1.55);
        for (let i = 0; i < n; i++) {
          const dx = ((i + 0.5) / n - 0.5) * length, a = i * 7.2 + x + row * 4;
          const h = 3.2 + 0.77 * Math.sin(a), tilt = 0.22 * Math.sin(a * 0.37);
          m.at(dx, y, depth - 0.52, -dx * 0.027, () => {
            m.quad([-0.66, 0, 0], [0.66, 0, 0], [0.66 + tilt, h, 0.12], [-0.66 + tilt, h, 0.12], {
              tex: 'punched', tint: i % 3 ? 0x446977 : 0x54837e, glow: 0.14 + 0.038 * (2 - row), solid: false, cell: 99, double: true,
            });
            // The cards sit in individual shoes. Corners catch the light
            // where whole rows have leaned together over the rail.
            m.box(0, 0.04, 0.018, 1.38, 0.27, 0.29, deco(velvet), 'b');
            if (i % 3 === row) {
              m.quad([-0.64 + tilt, h - 0.37, 0.15], [0.63 + tilt, h - 0.37, 0.15], [0.63 + tilt, h, 0.15], [-0.64 + tilt, h, 0.15],
                deco({ tex: 'rag', tint: 0xabb598, glow: 0.25 }));
              for (const u of [-0.4, 0, 0.4]) m.bar([u + tilt, h - 0.19, 0.14], [u + tilt, h - 0.19, 0.17], 0.092, deco({ tex: 'plain', glow: 0.83, tint: 0x84cfbc }), 10);
            }
          });
        }
      }
      for (let x = -length / 2 + 1; x < length / 2; x += 6.2) {
        if (yaw === 0 && Math.abs(x + 3.6 - 15.3) < 2) continue;
        // The uprights are of the same wood as the boards, and take each of them on a pair of brackets.
        m.box(x, 0, 0.32, 0.58, 21, 0.6, { ...walnut, tint: 0x573e50, glow: 0.26 }, 'bn');
        m.box(x, 0, 0.36, 0.8, 0.44, 0.74, deco({ ...walnut, tint: 0x573e50, glow: 0.26 }), 'bn');
        for (let row = 0; row < 3; row++) {
          const y = 5.42 + row * 5.16 - 0.58, out = 2.16 - row * 0.54 - 0.2, drop = out * 1.15 + 0.3;
          for (const s of [-1, 1]) {
            beam(m, [x + s * 0.36, y - drop, 0.12], [x + s * 0.36, y - 0.14, out - 0.1], 0.2, 0.26, bracket);
            m.box(x + s * 0.36, y - 0.16, out / 2, 0.24, 0.16, out, bracket, 'nt');
            m.box(x + s * 0.36, y - drop - 0.2, 0.1, 0.24, 0.44, 0.2, bracket, 'n');
          }
        }
      }
    });
  }
  scroll(m);
  // A ribbed sounding hood hung high behind the lamp. Its scallops
  // break the long straight line of the ceiling away from the fight.
  const trim = deco({ ...velvet, tint: 0x213e4c, glow: 0.25, double: true });
  for (let j = 0; j < 24; j++) {
    const p = (i: number, ring: number): P => {
      const a = (j + i / 6) * tau / 24, r = [1, 6, 13, 18][ring];
      return [Math.sin(a) * r, [26.84, 26.37, 24.86, 22.8][ring] - Math.sin(i * PI / 6) * ring * 0.29, Math.cos(a) * r];
    };
    for (let i = 0; i < 6; i++) {
      for (let k = 0; k < 3; k++) m.quad(p(i, k), p(i, k + 1), p(i + 1, k + 1), p(i + 1, k), trim);
      m.bar(p(i, 3), p(i + 1, 3), 0.087, gold, 6);
    }
    m.bar(p(0, 3), [p(0, 3)[0], 27.4, p(0, 3)[2]], 0.096, deco(walnut), 6);
  }
  // In high up, at the back, as one comes late into a reading; and down the side of it.
  deck(m, x0, z0, -12.4, -13, 12, { wall: 'nw', rail: '', top: stockFloor });
  rail(m, [-12.5, 12, z0], [-12.5, 12, -15.9]);
  rail(m, [-17.6, 12, -13.1], [-15.7, 12, -13.1]);
  climb(m, [-19.6, 0, 6.4], [-19.6, 12, -13], 3.4);
  r.mark('reader', ...ARENA, PI);
  r.mark('quillon', -15.2, 12, -17.4, 0.9);
  r.mark('item:ca-pocket-read', ...ARENA);
  m.zone('shelter', -19.6, 0, -8, 3.4, 5, 10);
  // The entire fifteen metre radius remains level. Nothing rises here
  // until the glass of the pendant, well above a held jump.
  const [x, , z] = ARENA;
  impression(m, x, z);
  // The same boards continue under the pool of light.
  m.poly(Array.from({ length: 48 }, (_, i): P => [x + Math.sin(i * tau / 48) * 4.42, 0.009, z + Math.cos(i * tau / 48) * 4.42]), deco({ ...parquet, tint: 0xf7c48c, glow: 0.35, cell: 99 }));
  for (const radius of [4.46, 4.7, 14.8]) circle(m, x, z, 0.012, radius, 0.059, gold);
  for (let i = 0; i < 36; i++) {
    const a = i * tau / 36;
    m.at(x + Math.sin(a) * 14.43, 0.013, z + Math.cos(a) * 14.43, a, () => {
      m.box(0, 0, 0, 0.11, 0.01, i % 3 ? 0.26 : 0.6, gold, 'b');
    });
  }
  m.bar([x, 13.2, z], [x, 27.4, z], 0.12, gold, 8);
  m.lathe(x, 10.4, z, [[0, 3.52], [0.26, 3.52], [0.52, 3.19], [1.66, 2.48], [2.47, 0.68], [3.1, 0.51]], 24, deco(velvet));
  for (const [y, d] of [[10.37, 3.56], [12.05, 2.52], [13.28, 0.61]]) m.bar([x, y, z], [x, y + 0.12, z], d, gold, 24);
  m.lathe(x, 9.53, z, [[0, 0.44], [0.18, 1.55], [0.5, 2.64], [0.88, 3.18]], 24, { tex: 'plain', tint: WHITE, glow: 1, solid: false });
  // Read the scale of the lamp from the scalloped fringe of ticket
  // holes. The rim is well above every head and the arena stays clear.
  for (let i = 0; i < 48; i++) {
    const a = i * tau / 48;
    m.at(x + Math.sin(a) * 3.52, 10.51, z + Math.cos(a) * 3.52, a, () => {
      m.bar([0, 0, 0.04], [0, 0.72, -0.47], 0.044, gold, 5);
      m.bar([0, 0, 0], [0, 0, 0.14], 0.091, deco({ tex: 'plain', tint: WHITE, glow: 1.15 }), 10);
    });
  }
  r.halo(x, 9.8, z, LAMP, 8, 0.42);
  m.lamp(x, 8.3, z, 0xffe2c1, 18, 5.08);
  m.lamp(x, 3.6, z, 0xffebc9, 10, 2.98);
  for (const [dx, dz] of [[9, 9], [-9, -9], [9, -9], [-9, 9]]) m.lamp(x + dx, 7, z + dz, 0x75d3ee, 15, 2.22);
  c.lamp(m, r, 17.6, 3.7, z0 + 0.1, { kind: 'wall', yaw: 0, color: LAMP, reach: 9, power: 1.2 });
  c.lamp(m, r, x0 + 0.1, 16, -19.4, { kind: 'wall', yaw: PI / 2, color: LAMP, reach: 10, power: 1.1 });
};

/* ---------- The Last Card ---------- */

/** A pair of them, a little open, points down: two loops, two shanks that cross, two blades. */
function scissors(m: Mason, coat: Coat, at: (x: number, y: number) => P) {
  for (const s of [-1, 1]) {
    for (let i = 0; i < 12; i++) {
      const [p, q] = [(i * tau) / 12, ((i + 1) * tau) / 12],
        on = (a: number, r: number) => at(s * 0.62 + Math.sin(a) * r * 0.86, 1.25 + Math.cos(a) * r);
      m.quad(on(p, 0.34), on(q, 0.34), on(q, 0.54), on(p, 0.54), coat);
    }
    m.poly([at(s * 0.52, 0.76), at(s * 0.34, 0.82), at(-s * 0.1, 0.02), at(s * 0.12, 0)], coat);
    m.poly([at(s * 0.12, 0), at(-s * 0.1, 0.02), at(-s * 0.5, -1.95), at(-s * 0.36, -1.5)], coat);
  }
}

const lastcard: Shapes['lastcard'] = (m, r) => {
  const [x0, x1, z0, z1] = [-r.w / 2 + 0.6, r.w / 2 - 0.6, -r.d / 2 + 0.6, r.d / 2 - 0.6];
  // A dark well under the drawer. A little reflected light on the
  // shelves distinguishes the two heights even from the door above.
  const gilt: Coat = { tex: 'brass', tint: 0xffce7c, glow: 0.65, solid: false, cell: 99 };
  shell(m, r, {
    piers: false, sill: stockFloor, floor: { ...stockFloor, tint: 0x93899d, glow: 0.16 }, coat: { ...panel, tint: 0x755e80, glow: 0.14 },
    west: { coat: { tex: 'shelved', solid: 'wood', tint: 0x9787a9, glow: 0.23 } },
  });
  r.mist(0, 0, 0, 22, 21, 26, 0x5c526d, 0.005);
  r.mark('spawn.ca-13', -1.2, 8.02, 7.59, 2.81);
  r.mark('spawn.ca-14', -6.8, 14.02, -8.3, 0.64);
  r.mark('spawn.ca-17', 7.4, 0.02, 4.9, -2.51);
  deck(m, -6.6, 6.6, 1.2, z1, 8, { wall: 's', rail: '', top: { ...stockFloor, tint: 0xac9a9e, glow: 0.18 } });
  rail(m, [-6.6, 8, 6.7], [-4.35, 8, 6.7]);
  // Down one side to the floor, up the other to the drawer.
  // Turn at the head, facing the scissors for the whole descent.
  // Same rise, run and width. Leave the gap beside the card and the way to the curtain.
  deck(m, 1.2, 6.6, 3.38, z1, 8, { wall: 's', open: 'we', top: stockFloor });
  deck(m, 3.38, 9.34, 6.38, z1, 8, { wall: 's', open: 'nw', top: stockFloor });
  climb(m, [4.88, 0, 2.94], [4.88, 8, 9.34], 3);
  runner(m, [[0.78, 8.024, 7.7], [2.15, 8.024, 8.2], [3.11, 8.024, 9.82], [4.06, 8.024, 10.18], [4.68, 8.024, 9.94], [4.88, 8.024, 9.42]], 0.73,
    { tex: 'felt', tint: 0x187566, glow: 0.29 }, gilt);
  for (const side of [-1, 1]) {
    const x = 4.88 + side * 1.54;
    m.bar([x, 8.56, 9.34], [x, 0.56, 2.94], 0.046, gilt, 6);
    for (let i = 0; i <= 4; i++) m.bar([x, i * 2, 2.94 + i * 1.6], [x, i * 2 + 0.57, 2.94 + i * 1.6], 0.059, gilt, 6);
  }
  climb(m, [x0 + 1.6, 8, 5.4], [x0 + 1.6, 14, -5.8], 2.6, { slim: true });
  deck(m, x0, 5.4, -6.6, z1, 8, { wall: 'we', top: stockFloor });
  deck(m, x0, z0 - 0.05, -3, -5.8, 14, { wall: 'nw', rail: '', top: { ...stockFloor, tint: 0xb5a5aa, glow: 0.16 } });
  rail(m, [-3.1, 14, z0], [-3.1, 14, -5.8]);
  // The runner comes out of the Index. A brass rail catches the lamp
  // as it goes over the stair nose. The posts stand outside the treads.
  runner(m, [[-6.7, 14.02, -11.38], [-6.7, 14.02, -8.75], [-7.8, 14.02, -7.35], [-7.8, 14.02, -5.92]], 1.14,
    { tex: 'felt', tint: 0x167979, glow: 0.38 }, gilt);
  m.bar([-9.05, 14.045, -6.02], [-6.66, 14.045, -6.02], 0.035, gilt, 6);
  for (const x of [-9.05, -8.5, -7.1]) m.box(x, 14, -6.02, 0.09, 0.1, 0.13, gilt, 'b');
  newel(m, -6.55, 14, -5.98, 0.72);
  for (const t of [0, 0.25, 0.5, 0.75, 1]) m.bar([-6.55, 13.78 - t * 6, -5.8 + t * 11.2], [-6.55, 14.56 - t * 6, -5.8 + t * 11.2], 0.063, gilt, 5);
  m.bar([-6.55, 14.56, -5.8], [-6.55, 8.56, 5.4], 0.052, gilt, 6);
  c.lamp(m, r, -5.93, 19.4, -5.43, { kind: 'hang', drop: 3.6, color: LAMP, reach: 9, power: 2.1, size: 2.35 });
  // Set the blades high enough to see their tips over the balcony.
  // The handles of the scissors catch the light from behind.
  const [cx, cz, w, h] = [2.4, -2, 5, 10.6];
  r.mark('card', cx, 0.8, cz);
  m.box(cx, 0, cz, w + 2.4, 0.8, 3, { ...oak }, 'b', { ...stockFloor, tint: 0xf4d6a4 });
  for (const s of [-1, 1]) m.box(cx + s * (w / 2 + 0.2), 0.8, cz, 0.4, h, 0.6, oak, 'b');
  m.box(cx, 0.8 + h, cz, w + 0.8, 0.4, 0.6, oak);
  for (const radius of [5.92, 6.16]) circle(m, cx, cz, 0.014, radius, 0.055, { ...gilt, glow: 0.38 });
  for (const s of [-1, 1]) {
    m.box(cx + s * 2.59, 0.82, cz + 0.31, 0.074, h - 0.06, 0.024, gilt, 'n');
    for (const y of [0.92, h + 0.35]) m.box(cx + s * 2.7, y, cz, 0.58, 0.39, 0.76, gilt);
  }
  // One hole in it, and the lamp behind that. In front it lies on the floor, twice as long.
  // The last sheet left on the stand. The empty hangers behind it
  // rise almost to the ceiling, like the ribs of an empty book.
  for (const [x, z, yaw] of [[2.4, -11.12, 0], [9.12, -4.9, -PI / 2]]) {
    m.at(x, 0, z, yaw, () => {
      for (let i = -1; i <= 1; i++) {
        const u = i * 3.98;
        for (const s of [-1, 1]) {
          m.bar([u + s * 1.43, 15.2, 0], [u + s * 1.43, 19.42, 0], 0.045, gilt, 6);
          m.box(u + s * 1.43, 15.05, 0, 0.31, 0.76, 0.24, gilt);
        }
      }
      m.box(0, 16.18, 0, 11.92, 0.11, 0.12, gilt);
    });
  }
  for (const s of [-1, 1]) {
    const x = cx + s * 2.7;
    m.box(x, 0.81, cz, 0.83, 0.18, 1.67, gilt, 'b');
    for (const q of [-1, 1]) beam(m, [x, 0.96, cz + q * 0.76], [x, 2.6, cz + q * 0.24], 0.13, 0.15, gilt);
    m.bar([x, h + 1.13, cz], [x, 19.43, cz], 0.047, gilt, 8);
    for (const y of [12, 12.15, 12.45]) m.bar([x, y, cz], [x, y + 0.085, cz], 0.14, gilt, 12);
  }
  // One line of thread round the foot of the stand. The reverse is blank.
  m.box(cx, 0.65, cz + 1.5, w + 2.29, 0.056, 0.044, gilt);
  m.lamp(cx, 1.6, cz + 3.4, LAMP, 6.4, 3.85);
  r.halo(cx, 1.27, cz + 3.4, LAMP, 2.2, 0.24);
  const [y0, mid] = [0.8, 6.98],
    lit: Coat = { tex: 'plain', tint: WHITE, glow: 1, solid: false, cell: 99, double: true };
  const card: Coat = { tex: 'rag', tint: 0xffcf8e, glow: 0.53, solid: false, double: true };
  m.poly([[cx - 2.5, y0, cz], [cx + 2.5, y0, cz], [cx + 2.5, h - 0.17, cz], [cx + 1.53, y0 + h, cz], [cx - 2.5, y0 + h, cz]], card);
  for (const s of [-1, 1]) {
    if (s === 1) scissors(m, lit, (x, y) => [cx + x * 1.36, mid + y * 1.36, cz + s * 0.04]);
    m.bar([cx, mid, cz + s * 0.05], [cx, mid, cz + s * 0.09], 0.082, gilt, 8);
  }
  scissors(m, { ...lit, glow: 0.72 }, (x, y) => [cx - x * 1.36, 0.024, cz + 5.92 - y * 1.83]);
  m.clip(cx, y0, cz, w, h, 0.2, 'wood');
  m.bar([cx, 19.4, cz - 1.67], [cx, mid + 0.4, cz - 1.67], 0.05, gilt, 6);
  m.lathe(cx, mid - 0.2, cz - 1.67, [[0, 0.13], [0.13, 0.19], [0.53, 0.19], [0.67, 0.1]], 10, gilt);
  r.halo(cx, mid, cz - 1.67, WHITE, 1.3, 0.28);
  m.lamp(cx, mid, cz - 1.67, WHITE, 9, 2.6);
  m.lamp(cx, mid, cz + 1.6, WHITE, 9, 1.45);
  r.mark('item:unpick', cx, 0.05, cz + 3.4);
  r.mark('back', cx, 3, cz - 1.2);
  r.mark('sewn', x1, 0, 5.3, -PI / 2);
  m.zone('shelter', 5.4, 0, 6, 8, 6, 7);
  // Every card there was before it, hung up in the order they were read, from the floor to where they stopped: fewer and fewer holes, and then none.
  const rnd = chance(m, 1, 2, 3, 71),
    sheet = (x1 + 2.7) / 3,
    round = (u: number, off: number): [number, number, number] => (u < x1 + 2.7 ? [u - 2.7, z0 + off, 0] : [x1 - off, z0 + u - x1 - 2.7, -PI / 2]);
  for (let i = 0; i < 6; i++) {
    const mid = (i + 0.5) * sheet + (i > 2 ? 0.16 : -0.16),
      [x, z, yaw] = round(mid, 0.1),
      [foot, head] = [0.5 + 0.3 * rnd(), 15.6 + 0.5 * Math.sin(i * 2.1)],
      w = sheet - 0.42;
    m.at(x, 0, z, yaw, () => {
      const curl = (y: number) => 0.34 * Math.max(0, 1 - (y - foot) / 1.6) ** 2;
      for (const [a, b] of [[foot, foot + 0.6], [foot + 0.6, foot + 1.6], [foot + 1.6, head]]) m.quad([-w / 2, a, curl(a)], [w / 2, a, curl(a)], [w / 2, b, curl(b)], [-w / 2, b, curl(b)], { tex: 'rag', tint: 0x807ca0, glow: 0.18 + 0.05 * (i % 3), solid: false, double: true, cell: 99 });
      m.box(0, head, 0.05, w + 0.12, 0.16, 0.2, deco(oak));
      for (let row = 0; row < 18; row++)
        for (let k = 0; k < 7; k++) {
          const v = row / 18;
          if (rnd() > 0.62 * (1 - v) ** 1.3 + (row < 1 ? 0.1 : 0)) continue;
          const [px, py] = [((k + 0.5) / 7 - 0.5) * (w - 0.2), foot + 1.7 + row * 0.72];
          if (py > head - 0.6) continue;
          m.poly(Array.from({ length: 8 }, (_, a): P => [px + Math.cos((a * tau) / 8) * 0.17, py + Math.sin((a * tau) / 8) * 0.17, 0.03]), { tex: 'plain', tint: 0xffdfae, glow: 1, solid: false, cell: 99 });
        }
    });
  }
  for (const [x, z] of [[2, -9.4], [7.4, -7], [7.4, -1]]) m.lamp(x, 4, z, 0xffcf96, 8, 1.5);
  // Whoever hung the last of them left the ladder where it was.
  k.ladder(m, 5.1, 0, z0 + 2.3, 7.4, { lean: 1.9 });
  for (const [x, z, w, h, d, yaw] of [[8, -10, 1.9, 1.5, 1.5, 0.2], [7.9, -7.6, 1.5, 0.7, 1.7, -0.3], [2.6, -10.3, 1.4, 0.5, 1.2, 0.5]]) k.stack(m, x, 0, z, w, h, d, { yaw, tint: 0xf0dcf0 });
  // The way on is sewn shut, and what has blown in under it from the other side is white, and so is the light.
  spill(m, x1 - 0.1, 0.01, 5.3, 1.8, 4.1, -PI / 2 - 0.12, { power: 0.65, wide: 1.5 });
  spill(m, -1.45, 8.015, 7.01, 1.9, 3.2, -0.4, { power: 0.53 });
  const drawn = { tex: 'felt', tint: 0x1fb9a3, glow: 0.46, solid: false, double: false } as const;
  for (const s of [-1, 1]) drape(m, 6, 9, (u, v) => {
    const q = s < 0 ? u : 1 - u, tie = 0.55 + 0.45 * Math.abs(Math.cos(Math.min(1, v * 1.35) * PI * 0.62)) ** 1.4;
    return [x1 - 0.3 - 0.1 * Math.sin(u * 19), 0.16 + 5 * v, 5.3 - s * (q * 1.5 * tie - 2.5)];
  }, drawn, { wide: 1.6, high: 5 });
  // A single weight still draws the curtain.
  m.bar([x1 - 0.46, 19.4, 7.88], [x1 - 0.46, 4.19, 7.88], 0.052, gilt, 6);
  m.bar([x1 - 0.46, 5.24, 7.88], [x1 - 0.25, 5.24, 7.88], 0.16, gilt, 10);
  m.lathe(x1 - 0.46, 3.4, 7.88, [[0, 0.18], [0.09, 0.24], [0.66, 0.21], [0.84, 0.05]], 10, gilt);
  m.bar([x1 - 0.3, 5.24, 2.6], [x1 - 0.3, 5.24, 8], 0.07, gilt, 6);
  heap(m, 8.2, 3.2, 2.4, 2, 0.34, { tex: 'rag', tint: 0xfff2dc, glow: 0.6, solid: 'cloth', double: true }, { walls: 'e', cell: 0.4 });
  c.lamp(m, r, 9.24, 5.9, 5.3, { kind: 'wall', yaw: -PI / 2, color: WHITE, reach: 11, power: 2.6, size: 1.5 });
};

/* ---------- The Storm Door ---------- */

/** From the tie beam the kite in the fanlight is level with one's eyes. From below, mostly its tail. */
function kiteLight(m: Mason, wall: number) {
  const lead: Coat = { tex: 'iron', tint: 0x474051, glow: 0.42, solid: false, cell: 99 };
  const brass: Coat = { tex: 'brass', tint: 0xffcb87, glow: 0.68, solid: false, cell: 99 };
  const glass = (tint: number): Coat => ({ tex: 'plain', tint, glow: 1, double: true, solid: false, cell: 99 });
  m.at(0, 18, wall, PI, () => {
    // The four corners stay dark. Forty-eight pieces round a sun in beaten brass.
    const point = (i: number, radius: number, z: number): P => [Math.sin(i * tau / 48) * radius, Math.cos(i * tau / 48) * radius, z];
    const square = (i: number) => {
      const [x, y] = point(i, 1, 0);
      return point(i, 4 / Math.max(Math.abs(x), Math.abs(y)), -0.18);
    };
    const hues = [0x87b0bc, 0xadcbd0, 0xcce3d9, 0xffdb9e, 0xdba679, 0xa6c5c9];
    for (let i = 0; i < 48; i++) {
      const j = i + 1;
      m.quad(square(j), square(i), point(i, 3.84, -0.18), point(j, 3.84, -0.18), { ...oak, solid: false });
      m.quad(point(i, 3.84, -0.18), point(j, 3.84, -0.18), point(j, 3.84, 0), point(i, 3.84, 0), lead);
      m.quad(point(i, 3.84, -0.18), point(j, 3.84, -0.18), point(j, 2.85, -0.18), point(i, 2.85, -0.18), glass(hues[i % 6]));
      m.bar(point(i, 3.84, -0.15), point(i, 2.85, -0.15), i % 6 ? 0.03 : 0.075, lead, 4);
      for (const [radius, thickness, z] of [[3.84, 0.13, 0], [2.85, 0.09, -0.13]]) {
        m.bar(point(i, radius, z), point(j, radius, z), thickness, brass, 6);
      }
    }
    m.poly(Array.from({ length: 48 }, (_, i) => point(i, 2.86, -0.19)), glass(0xffe9bb));
    // One kite, four pieces of glass. The bow of its string meets the lead at the rim.
    const corners: P[] = [[0.78, 2.52, -0.14], [1.83, 0.32, -0.14], [-0.52, -1.46, -0.14], [-1.28, 1.34, -0.14]];
    const hub: P = [0.24, 0.84, -0.14];
    for (const [i, a] of corners.entries()) {
      const b = corners[(i + 1) % 4];
      m.poly([a, b, hub], glass([0xf59262, 0xb64f47, 0xec7450, 0xffbd76][i]));
      m.bar(a, b, 0.058, lead, 5);
      m.bar(a, hub, 0.037, lead, 5);
    }
    const tail: P[] = [corners[2], [-1.18, -1.85, -0.14], [-1.78, -1.76, -0.14], point(32, 2.85, -0.14)];
    for (let i = 1; i < tail.length; i++) m.bar(tail[i - 1], tail[i], 0.048, lead, 5);
    for (const [x, y, z] of tail.slice(1, 3)) for (const s of [-1, 1])
      m.poly([[x, y, z], [x - 0.18, y + s * 0.29, z], [x + 0.16, y + s * 0.23, z]], glass(0xce5346));
  });
  m.lamp(0, 18, wall - 1, 0xffd598, 14, 2.5);
}

const stormdoor: Shapes['stormdoor'] = (m, r) => {
  const [x0, x1, z0, z1] = [-r.w / 2 + 0.6, r.w / 2 - 0.6, -r.d / 2 + 0.6, r.d / 2 - 0.6];
  const damp = { ...panel, tint: 0x8cacd4, glow: 0.28, cell: 5 };
  shell(m, r, {
    lid: false, coat: damp, sill: stockFloor, floor: { ...stockFloor, tint: 0x738ba7, glow: 0.21 }, piers: false,
    south: { wins: [{ at: 0, y: 14, w: 8, h: 8, open: true }, ...[-8, 8].map((at) => ({ at, y: 4, w: 4.4, h: 9 }))] },
    west: { wins: [{ at: 8, y: 5, w: 5, h: 8 }] },
    east: { coat: { tex: 'shelved', solid: 'wood', tint: 0xacc4db, glow: 0.28 } },
  });
  kiteLight(m, z1);
  // Clouded panes behind the ironwork, with the old shutter still free to bang.
  const pane: Coat = { tex: 'daypane', tint: 0xd2e7ff, glow: 0.94, double: true, solid: false };
  for (const x of [-8, 8]) m.quad([x - 2.2, 4, z1 + 0.46], [x + 2.2, 4, z1 + 0.46], [x + 2.2, 13, z1 + 0.46], [x - 2.2, 13, z1 + 0.46], pane);
  m.quad([x0 - 0.46, 5, 5.5], [x0 - 0.46, 5, 10.5], [x0 - 0.46, 13, 10.5], [x0 - 0.46, 13, 5.5], pane);
  r.mist(0, 0, 0, 28, 25, 34, 0x8cb8d4, 0.0043);
  r.mark('spawn.ca-15', 8.3, 0.02, -13.2, -0.34);
  // The boards went, the iron louvres held. Wind drives rain between the blades.
  // Overlap their lips: a hand can reach up between ordinary parallel bars.
  const timber: Coat = { ...oak, tex: 'rainwood', tint: 0xabbad0, glow: 0.35, cell: 2 };
  wear(m, 4.73, 0, -5.6, -0.43, 15.4, 1.29, 0x8699ad);
  looseCard(m, 6.6, 0, -9.76, 0.21, 3.98, 2.68);
  looseCard(m, 0.6, 0, -1.4, -0.28, 3.4, 2.12);
  const wet: Coat = { ...iron, tint: 0x96aec8, glow: 0.5 };
  const strap = deco({ tex: 'iron', tint: 0x554d56, glow: 0.32 });
  const gilt = deco({ tex: 'brass', tint: 0xffcd91, glow: 0.64 });
  for (let i = 0; i < 24; i++) {
    const x = (i - 11.5) * 0.95, end = 5.24 + Math.sin(i * 4.28) * 0.54;
    m.box(x, 22.8, (z0 + end) / 2, 0.95, 0.58, end - z0, timber);
    m.box(x, 22.8, z1 - 1.2, 0.95, 0.58, 2.4, timber, 'ew');
  }
  for (const x of [-10.74, -5, 5, 10.74]) m.box(x, 21.86, 0, 0.53, 0.94, z1 - z0, timber, 'ns');
  for (const z of [7.2, 10.6]) m.box(0, 22.8, z, x1 - x0, 0.58, 0.17, wet, 'ew');
  // End plates sit on intact planking. The intermediate rails are carried by the four purlins.
  for (const z of [4.4, 13.4]) m.box(0, 23.38, z, x1 - x0, 0.58, 0.2, wet, 'ew');
  m.at(0, 0, 8.9, PI / 2, () => {
    for (let i = 0; i < 60; i++) {
      const x = x0 + 0.38 * i;
      beam(m, [0, 23.41, x], [0, 23.93, x + 0.47], 8.8, 0.1, wet);
    }
  });
  m.lamp(0, 21.3, 8.9, 0xc6e6ff, 15, 2.8);
  // Tie, posts and paired knees. The ends of the tie sit in the walls.
  m.box(0, 17.4, 2, x1 - x0, 0.8, 0.8, oak, 'ew');
  for (const s of [-1, 1]) {
    const x = s * 10.74;
    m.box(x, 0, 2, 0.83, 17.4, 0.75, timber, 'tb');
    beam(m, [x, 12.1, 2], [s * 5.42, 17.51, 2], 0.49, 0.66, timber);
    m.box(x, 18.2, 2, 0.66, 3.66, 0.63, timber, 'tb');
    beam(m, [x, 18.66, 2], [s * 5, 21.98, 2], 0.43, 0.48, timber);
    for (const u of [5.6, 10.74]) {
      m.box(s * u, 17.36, 2, 0.29, 0.88, 0.88, strap);
      for (const side of [-1, 1]) for (const y of [17.55, 18.05])
        m.bar([s * u, y, 2 + side * 0.43], [s * u, y, 2 + side * 0.48], 0.075, gilt, 6);
    }
    c.lamp(m, r, x, 19.3, 2.31, { kind: 'wall', yaw: 0, color: LAMP, size: 1.65, reach: 8, power: 2 });
    // The top course of the bookcases and the wet panelling opposite.
    for (const y of [13.6, 20.9]) m.box(s * (x1 - 0.21), y, 0, 0.42, 0.4, z1 - z0, timber, 'ns');
    for (const z of [-13.7, -7.4, -1.2, 5, 11.2]) m.box(s * (x1 - 0.12), 14, z, 0.24, 6.9, 0.32, timber, 'tb');
  }
  // The last few cards are hung to dry above the binding, out of the draught.
  // A repair left on the tie. From here the kite is level with the eye.
  const tail: Coat = { tex: 'felt', tint: 0xbd493d, glow: 0.51, solid: false };
  m.box(-2.32, 18.202, 2, 1.48, 0.026, 0.78, tail, 'b');
  for (let i = 0; i < 5; i++) m.box(-2.86 + i * 0.26, 18.23, 2, 0.05, 0.01, 0.69, gilt);
  m.box(-2.08, 17.28, 2.41, 0.82, 0.93, 0.028, tail);
  m.box(-2.08, 17.33, 2.43, 0.81, 0.036, 0.035, gilt);
  r.mark('kite', -2.4, 18.42, 2);
  m.lamp(-2.1, 19.88, 2.4, 0xffdbac, 6, 2.6);
  m.box(-2.8, 20.75, z0 + 0.25, 15, 0.35, 0.5, timber, 'n');
  for (const [x, h] of [[-8, 5.2], [-3.4, 7.7], [1.2, 6.3]]) {
    hung(m, x, 20.75, z0 + 0.34, 4.2, h, 0, { holes: true, tint: 0xe7d6b5 });
    for (const s of [-1, 1]) m.box(x + s * 1.6, 20.36, z0 + 0.53, 0.2, 0.74, 0.12, gilt);
  }
  c.lamp(m, r, -5, 21.86, -12, { kind: 'hang', drop: 6.4, size: 1.8, color: LAMP, reach: 11, power: 2.2 });
  // Card that has been rained on through a crack for eleven generations: swollen, leaning, sprouting.
  for (const [x, z, w, h, d, lean] of [[-8, -9, 4, 7, 4, 0.06], [-3, -12, 4, 11, 3, -0.03], [-8.6, -2, 3.6, 4.4, 4, 0.08], [9, 2, 3, 6, 5, -0.05], [-2.6, -4.4, 3.4, 2.4, 3, 0.1], [5.6, 7.4, 3, 1.8, 3, 0.1]]) k.stack(m, x, 0, z, w, h, d, { lean: h === 11 ? lean : lean * 2.65, slip: h === 11 ? 0.3 : 0.65, tint: h === 11 ? 0xcccbcd : 0x9abbc9, n: Math.round(h) });
  // A broad binding down the back gives the feet one face to push off.
  // Otherwise a hand catches the third card and pulls one inside the stack.
  m.box(-3.2, 0, -13.48, 2.36, 11.02, 0.58, { tex: 'felt', tint: 0x15918a, solid: 'wood' }, 'sb');
  m.box(-3.2, 11.02, -12, 2.36, 0.04, 3.54, c.deco({ tex: 'felt', tint: 0x15918a }), 'b');
  r.mark('item:ca-lint-2', -2.6, 2.52, -4.4);
  // A silvered pane faces the open door. From the wet stack you can
  // watch the way across without putting your head out in the storm.
  m.at(-3.2, 11.26, z0 + 0.18, 0, () => {
    for (const x of [-2.1, 2.1]) m.box(x, -0.22, 0.33, 0.18, 2.91, 1, strap);
    for (const h of [-0.22, 2.5]) m.box(0, h, 0.33, 4.02, 0.19, 1, strap, 'ew');
    for (const h of [-0.03, 2.44]) m.box(0, h, 0.83, 4.2, 0.055, 0.08, gilt);
    m.quad([-2.04, 0, 0], [2.04, 0, 0], [2.04, 2.53, 0], [-2.04, 2.53, 0], pane);
    for (const s of [-1, 1]) {
      m.box(s * 1.82, 0, 0.17, 0.38, 1.23, 0.3, strap);
      m.box(s * 1.79, 1.22, 0.17, 0.23, 1.26, 0.17, strap);
      m.box(s * 1.79, 2.07, 0.28, 0.14, 0.21, 0.07, gilt);
    }
  });
  r.mark('silver', -3.2, 11.26, z0 + 0.18);
  for (const [x, z, w, d] of [[1.6, 11, 4.6, 2.6], [-1.6, 8.6, 2.6, 2], [3, 7.4, 2.2, 1.6], [-7, 6, 3, 2.4], [6.4, 12.4, 2.2, 1.6]]) r.water(x, 0.05, z, w, d, 0.05, 0x789bbe, { shallow: true, ragged: 0.6 });
  // Torn corners have washed up against the window wall.
  for (const [x, z, a] of [[-9, 4, -0.48], [-7, 12, 0.64], [5.8, 11, -0.42], [3.2, 3, 0.18]]) scraps(m, x, 0, z, a, 10);
  for (const [x, y, z] of [[-9.4, 15, -4], [0, 16.4, 2], [8, 14.4, -6]]) r.mark('perch', x, y, z);
  c.lamp(m, r, 10, 4.2, z0 + 0.1, { kind: 'wall', yaw: 0, color: LAMP, reach: 10, power: 1.3 });
  m.lamp(0, 7, 11, 0xb0daff, 18, 3.1);
  c.lamp(m, r, 0, 17.4, 2, { kind: 'hang', drop: 6, color: 0xc4dfff, reach: 17, power: 1.9 });
  // Damp rises through the loose bottom leaves. Dark edges round
  // the puddles break up the reflection even from the high beam.
  for (const [x, z, a, b] of [[1.6, 11, 2.8, 1.77], [-1.6, 8.6, 1.9, 1.36], [3, 7.4, 1.52, 1.1], [-7, 6, 1.92, 1.39], [6.4, 12.4, 1.58, 1.39]]) {
    const edge = (i: number, d: number): P => {
      const t = i * tau / 24, q = (1 + 0.067 * Math.cos(7 * t + z) + 0.09 * Math.sin(3 * t + x)) * d;
      return [x + a * q * Math.sin(t), 0.011 + 0.0007 * x, z + b * q * Math.cos(t)];
    };
    for (let i = 0; i < 24; i++) m.quad(edge(i, 0.58), edge(i, 1), edge(i + 1, 1), edge(i + 1, 0.58),
      { ...stockFloor, tint: 0x4b6687, glow: 0.18, solid: false }, undefined, { tint: [0x394968, 0x7188a2, 0x7188a2, 0x394968] });
  }
  for (const s of [-1, 1]) {
    for (const x of [5.68, 10.32]) m.box(s * x, 0, z1 - 0.24, 0.38, 13.46, 0.56, timber, 'b');
    m.box(s * 8, 3.78, z1 - 0.31, 5.31, 0.23, 0.48, gilt);
    m.lamp(s * 8, 7, z1 - 1.6, 0xbceaff, 11, 3.34);
  }
  r.mark('bang', 0.3, 0, 14.6, PI);
  m.zone('shelter', 0, 0, -8, 18, 5, 12);
};

void b; void glow; void hung; void lines; void pages; void panel; void shade;
const end: Shapes = { yard, blanks, reading, lastcard, stormdoor };
export default end;
