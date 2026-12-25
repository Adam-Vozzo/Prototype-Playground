/** The Berth: a platform, a bench, a timetable, and the shuttle's own track going up into the light. No trains, until there is one. */
import type { Shape } from '../../types';
import { bracket, cable, hanger, joistFloor, numerals, trestle } from '../../kits/bearers';
import { beam, clutter, deco, lamp, railing, type P } from './kit';
import { boards, green, iron, portal, steps, timber } from './bits';

/** The track's line: from the buffers to the opening, rail height. */
export const TRACK: [P, P] = [[0.3, 0.5, -12.4], [0.3, 15.55, 15.1]];
const on = (z: number) => TRACK[0][1] + ((z - TRACK[0][2]) / (TRACK[1][2] - TRACK[0][2])) * (TRACK[1][1] - TRACK[0][1]);

export const berth: Shape = (m, r) => {
  r.daylight();
  r.outlook();
  const oak = { ...timber, cell: 4 };
  portal(m, r.doors['se-berth'], oak, { side: 1.2, over: 0.7 });
  portal(m, r.doors['re-7'], oak, { side: 1.2, over: 0.7 });

  // The stage. Its boards are parted by the track, which has the better claim.
  joistFloor(m, -8.4, 0, -4.4, 14.4, 23, { top: boards });
  joistFloor(m, 8.2, 0, -4.4, 12.6, 23, { top: { ...boards, tint: 0x98805f } });
  m.box(0.35, -0.62, -14.6, 3.1, 0.5, 2.6, oak);
  m.box(0.35, -0.11, -14.6, 3.08, 0.11, 2.58, boards, 'b');
  for (const x of [-14, -8, -2, 5, 12]) bracket(m, x, -0.6, -15.9, 7, { drop: 5, t: 0.5 });
  for (const [a, b] of [[[-15.2, 24, -10], [-15, 0, 6.6]], [[14, 24, 0], [14.2, 0, 6.6]]] as [P, P][]) cable(m, a, b, { r: 0.12, sag: 0 });

  // The track, on sleepers one can walk up, from its buffers to where the light comes in.
  const [a, b] = TRACK;
  for (const s of [-0.8, 0.8]) beam(m, [a[0] + s, a[1], a[2]], [b[0] + s, b[1], b[2]], 0.16, 0.22, { ...iron, cell: 6 });
  const n = 34;
  for (let i = 0; i < n; i++) {
    const z = a[2] + ((i + 0.5) * (b[2] - a[2])) / n;
    m.box(0.3, on(z) - 0.32, z, 2.7, 0.24, 0.5, { ...timber, tint: i % 4 ? timber.tint : 0xb09674, cell: 9 });
  }
  beam(m, [a[0], a[1] - 0.5, a[2]], [b[0], b[1] - 0.5, b[2]], 1.2, 0.36, oak);
  for (const z of [1.4, 8.4]) trestle(m, 0.3, z > 5 ? 0 : -0.6, z, 2, 1.4, on(z) - 0.1, { t: 0.3 });
  m.box(0.3, -0.12, 1.4, 3, 0.12, 2.6, oak);
  for (const s of [-0.8, 0.8]) m.box(0.3 + s, 0, -13.5, 0.5, 1.1, 0.7, { ...oak, tint: 0x9a5a44 });
  m.box(0.3, 0.6, -13.1, 2.6, 0.34, 0.3, { ...oak, tint: 0x9a5a44 });
  // And a stair beside it for people with shopping.
  steps(m, 3.4, 0, -7.4, Math.PI, 2, 8, 10.4);
  joistFloor(m, 3.6, 8, 4.3, 2.6, 2.6, { top: boards });
  steps(m, 3.4, 8, 5.5, Math.PI, 2, 8, 8);
  joistFloor(m, 2, 15.985, 14.3, 6.6, 2.5, { top: boards });
  hanger(m, [4.9, 24, 14], [4.9, 16, 14]);
  hanger(m, [-1.1, 24, 14], [-1.1, 16, 14]);
  trestle(m, 3.8, 0, 4.3, 1.6, 1.6, 7.3, { t: 0.26, splay: 0.3 });
  railing(m, [[-1.2, 16, 13.2], [-1.2, 16, 15.6]], { style: 'iron', tint: 0x6c665c });
  railing(m, [[5.2, 16, 15.6], [5.2, 16, 13.2]], { style: 'iron', tint: 0x6c665c });

  // The shelter: bench, timetable, a stopped clock, and the glass all in.
  m.at(-10.4, 0, -2.4, Math.PI / 2, () => {
    for (const x of [-3.6, 0, 3.6]) {
      m.box(x, 0, -1.7, 0.28, 3.5, 0.28, { ...oak, tint: green }, 'b');
      beam(m, [x, 3.4, -1.9], [x, 4.1, 1.7], 0.2, 0.26, { ...oak, tint: green, solid: false });
      m.box(x, 0, 1.2, 0.2, 3.9, 0.2, { ...oak, tint: green }, 'b');
    }
    m.box(0, 0, -1.72, 7.2, 3.4, 0.1, { ...boards, tint: 0x9a8868 }, 'b');
    beam(m, [0, 3.62, -2.4], [0, 4.42, 2.2], 8.4, 0.12, { tex: 'shingle', tint: 0x8a5a48, solid: 'wood', cell: 3 });
    m.zone('shelter', 0, 0, 0, 7.6, 3.6, 3.8);
    // Bench, long enough for everybody who ever said they were going.
    m.box(0, 0.42, -1.05, 5.8, 0.1, 0.62, { ...boards, tint: 0xb0946e });
    beam(m, [-2.9, 0.98, -1.44], [2.9, 0.98, -1.44], 0.08, 0.34, { ...boards, tint: 0xb0946e });
    for (const x of [-2.5, 0, 2.5]) m.box(x, 0, -1.05, 0.14, 0.42, 0.5, deco(iron), 'tb');
    // The timetable.
    m.box(0, 1.55, -1.64, 3.2, 1.5, 0.08, { tex: 'plaster', tint: 0xe6dcc0, solid: false, cell: 9 });
    for (let i = 0; i < 6; i++) {
      m.box(-1.3, 2.74 - i * 0.2, -1.6, 0.36, 0.08, 0.02, deco({ tex: 'plank', tint: [0xc9a86a, 0x6f8a5c, 0xa58a6a, 0x9a5a7c, 0x5f6a8c, 0xd8d0b8][i] }), 'n');
      m.box(-0.1, 2.75 - i * 0.2, -1.6, 1.7 - (i % 3) * 0.3, 0.05, 0.02, deco({ tex: 'plank', tint: 0x4a4038 }), 'n');
    }
  });
  numerals(m, -11.9, 3.7, -8.2, Math.PI / 2, 1, 0.8, 0xe8dcc0);
  m.box(-12, 0, -8.2, 0.24, 4.6, 0.24, { ...oak, tint: green }, 'b');
  m.box(-12, 3.6, -8.2, 0.14, 1, 1, { ...boards, tint: 0x6d5a48 });
  railing(m, [[-15.4, 0, -14.6], [-15.4, 0, 6.8], [-1.6, 0, 6.8]], { style: 'wood', tint: 0x8a7458 });
  railing(m, [[2.2, 0, 6.8], [14.3, 0, 6.8], [14.3, 0, -15.4]], { style: 'wood', tint: 0x8a7458 });

  clutter(m, -13.6, 0, 4.6, 0.6, ['crate', 'crate', 'basket'], {});
  clutter(m, 11.6, 0, 3.4, 2.4, ['crate', 'reel', 'sack', 'crate'], { wide: 3 });
  lamp(m, r, -7.2, 0, 4.8, { kind: 'post', h: 3, yaw: Math.PI / 2, reach: 12, power: 1.7 });
  lamp(m, r, 6.6, 0, -11.6, { kind: 'post', h: 3, yaw: -Math.PI / 2, reach: 12, power: 1.7 });
  lamp(m, r, -10.2, 3.9, -2.4, { drop: 0.7, reach: 9, power: 1.7 });
  // From up there the light is another colour.
  m.lamp(0.3, 18.4, 15, 0xf2f4ff, 14, 1.8);
  r.halo(0.3, 17.6, 15.8, 0xf2f4ff, 4, 0.5, 0);
  r.mark('bench', -11.4, 0.52, -2.4, Math.PI / 2);
  r.mark('timetable', -11.9, 2.2, -2.4, Math.PI / 2);
  r.mark('spawn.bench', -8.4, 0.1, -2.4, Math.PI / 2);
};
