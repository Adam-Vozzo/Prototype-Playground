/**
 * Up the still heddle: two iron staves with a space between, 88 m, in five lifts. Out of the town's smoke, past the washing, past the
 * harbour-master's hut, through the weather, and out on top of it. Between the staves for whoever climbs walls; by the rings outside for
 * whoever throws a line. Every deck shuts one half of the space, so nobody falls further than the last one.
 */
import type { Coat, Mason } from '../../../areas/mason';
import type { Shape } from '../../types';
import { cable, hanger, joistFloor, net } from '../../kits/bearers';
import { beam, clutter, deco, lamp, laced, railing, type P } from './kit';
import { boards, skirt, green, iron, portal, timber, washing } from './bits';

/** The staves' middle, and half the space between them. */
export const STAVE = { x: 3, z: 1, gap: 1.2, thick: 1.1, deep: 7 };
/** Heights of the decks. */
export const DECKS = [0, 17, 35, 53, 71, 88];
/** Which half of the space is open at each deck: -1 north, 1 south. One climbs out through that, and steps off beside it. */
const hole = (i: number) => (i % 2 ? 1 : -1);

/** A boarded nest out on two arms, railed where one might run on over the edge, with whatever the last to sit in it left behind. */
function nest(m: Mason, x: number, y: number, z: number, way: number, n: number, top: Coat) {
  const { x: X, gap, thick } = STAVE,
    root = X + gap + thick - 0.1;
  joistFloor(m, x, y, z, 3.4, 3.2, { top, bearers: 0 });
  skirt(m, x, y, z, 3.4, 3.2, { h: 0.6, coat: { cell: 9 } });
  for (const s of [-1, 1]) {
    const q = Math.max(-1.8, Math.min(3.8, z + s * 1.1));
    beam(m, [root, y - 0.74, q], [x + 1.6, y - 0.74, z + s * 1.1], 0.22, 0.26, { ...timber, cell: 9 });
    beam(m, [root, y - 3.4, q], [x - 0.9, y - 0.85, z + s * 1.1], 0.18, 0.2, deco(timber));
  }
  const [far, end] = [x + 1.6, z + way * 1.5];
  railing(m, [[far, y, z - way * 1.2], [far, y, end], [x - 1.5, y, end]], { style: 'wood', tint: 0x8a7458 });
  if (n % 3 === 0) clutter(m, x + 0.9, y, z + way * 0.8, n * 0.7 + 0.3, ['basket'], {});
  if (n % 3 === 1) m.box(x + 1.1, y, z - way * 0.2, 0.5, 0.44, 1.1, { ...top, tint: 0xb0946e, cell: 9 }, 'b');
}

export const mooring: Shape = (m, r) => {
  r.daylight();
  r.outlook();
  const { x: X, z: Z, gap, thick, deep } = STAVE,
    stave = { ...iron, tint: 0x8a7a66, uv: 4, cell: 4 },
    grey = { ...boards, tint: 0x968a74 };

  for (const s of [-1, 1]) {
    m.box(X + s * (gap + thick / 2), -0.6, Z, thick, 96.6, deep, stave, 'tb');
    for (let y = 5; y < 81; y += 6) m.box(X + s * (gap + thick / 2), y, Z, thick + 0.16, 0.5, deep + 0.16, { ...iron, tint: 0x6c6258, cell: 9 });
  }

  DECKS.forEach((y, i) => {
    const h = hole(i),
      out = gap + thick;
    if (i) {
      // Two halves clamped to the staves, and the half of the space that is floored.
      for (const s of [-1, 1]) joistFloor(m, X + s * (out + 2), y, Z, 4, 10, { top: i > 3 ? grey : boards });
      for (const s of [-1, 1]) joistFloor(m, X, y - 0.01, Z + s * (deep / 2 + 0.75), out * 2, 1.5, { top: i > 3 ? grey : boards });
      m.box(X, y - 0.3, Z - (h * deep) / 4, gap * 2, 0.29, deep / 2, { ...boards, tint: 0x8c7860 });
      m.box(X, y - 0.86, Z - h * 0.14, gap * 2 - 0.02, 0.5, 0.26, timber);
      skirt(m, X, y, Z, (out + 4) * 2, 10);
      for (const s of [-1, 1]) for (const q of [-1, 1]) beam(m, [X + s * out, y - 3.4, Z + q * 3], [X + s * (out + 3.4), y - 0.6, Z + q * 3], 0.3, 0.34, timber);
      const e = out + 4;
      railing(m, [[X - e, y, Z - 5], [X - e, y, Z + 5], [X - out, y, Z + 5]], { style: 'wood', tint: 0x8a7458 });
      railing(m, [[X - out, y, Z - 5], [X - e, y, Z - 5]], { style: 'wood', tint: 0x8a7458 });
      railing(m, [[X + out, y, Z + 5], [X + e, y, Z + 5]], { style: 'wood', tint: 0x8a7458 });
    }
    // The way on: laced on both walls as far up as the next deck.
    const next = DECKS[i + 1];
    if (next) {
      const z = Z + hole(i + 1) * 1.8;
      laced(m, X - gap, y + 0.3, z, next - y - 0.8, { yaw: Math.PI / 2 });
      laced(m, X + gap, y + 0.3, z, next - y - 0.8, { yaw: -Math.PI / 2 });
      // And outside, for whoever has a line: three rings on arms, and beyond each of the first two a crow's nest to come down in and look for
      // the next. First north, then south, then in over the edge of the next deck.
      const side = X + 8;
      for (const [k, x, z, way] of [[0.28, side, 1, -1], [0.66, side, 1.2, 1], [1 + 1.4 / (next - y), side - 1.1, 1.2, 0]] as const) {
        const at: P = [x, y + (next - y) * k, z];
        // Not to stand on: whoever came down on one was left on a stick with nothing under them.
        const stick = { ...deco(iron), solid: false as const };
        beam(m, [X + out - 0.1, at[1] + 1.1, z], [x, at[1] + 0.95, z], 0.2, 0.26, stick);
        beam(m, [X + out - 0.1, at[1] - 0.6, z], [X + out + 2.8, at[1] + 1, z], 0.14, 0.16, stick);
        r.mark('ring', ...at);
        if (way) nest(m, side + 0.4, at[1] - 1.7, 1 + way * 3.6, way, i * 2 + (way > 0 ? 1 : 0), i > 2 ? grey : boards);
      }
    }
  });

  // The foot: a ledge the size of a small garden, on the loom's own ironwork, with a hole in it that nobody dug.
  const hx = r.doors['cr-behind'].at[0],
    hz = r.doors['cr-behind'].at[2],
    hw = 1.5;
  joistFloor(m, 7.6, 0, 6.2, 19.6, 23.4, { top: boards });
  joistFloor(m, (-15 + hx - hw) / 2, 0, 8, hx - hw + 15, 14, { top: boards });
  joistFloor(m, (hx + hw - 2.2) / 2, 0, 8, -2.2 - hx - hw, 14, { top: boards });
  joistFloor(m, hx, 0, (1 + hz - hw) / 2, hw * 2, hz - hw - 1, { top: boards });
  joistFloor(m, hx, 0, (15 + hz + hw) / 2, hw * 2, 15 - hz - hw, { top: boards });
  for (const s of [-1, 1]) {
    m.box(hx + s * (hw + 0.1), 0, hz, 0.22, 0.3, hw * 2 + 0.4, { ...timber, tint: 0x5a5048 }, 'b');
    m.box(hx, 0, hz + s * (hw + 0.1), hw * 2, 0.3, 0.22, { ...timber, tint: 0x5a5048 }, 'b');
  }
  portal(m, r.doors['se-mooring'], timber, { side: 1, over: 0.8 });
  portal(m, r.doors['ha-moor'], { ...timber, tint: 0xb0a48c }, { side: 1, over: 0.8 });
  railing(m, [[-15, 0, 15], [-15, 0, 1], [-2.4, 0, 1]], { style: 'wood', tint: 0x8a7458 });
  railing(m, [[17.2, 0, -5.4], [17.2, 0, 17]], { style: 'wood', tint: 0x8a7458 });
  // Its guys come down outside the railing, each to the end of an arm from under the floor: nobody's view goes through there.
  for (const [x, z, out] of [[-14, 1.8, -2.2], [-14, 14.2, -2.2], [16.2, 16.6, 2.2], [16.2, -4.6, 2.2]]) {
    beam(m, [x - out * 0.6, -0.36, z], [x + out, -0.36, z], 0.24, 0.22, timber);
    cable(m, [X + Math.sign(x) * (gap + thick), 30, Z + Math.sign(z - 5) * 2], [x + out * 0.9, -0.24, z], { r: 0.06, sag: 0.5, hold: 'pole' });
  }

  // At the top two cantilevers from the staves pick up the hangers of the gangway.
  const girder = { ...iron, solid: false as const };
  for (const [x, root] of [[8.6, 0.9], [13.8, 5]]) {
    beam(m, [root, 95.6, 4], [x, 95.6, 12], 0.54, 0.64, girder);
    beam(m, [root, 91.3, 4], [x, 95.4, 12], 0.33, 0.41, girder);
  }
  joistFloor(m, 11.22, 87.98, 11.95, 5.4, 11.9, { top: grey });
  skirt(m, 11.22, 87.95, 11.95, 5.4, 11.9, { skip: 'n' });
  railing(m, [[8.4, 88, 6.4], [8.4, 88, 17.6]], { style: 'iron', tint: 0x7c766c });
  railing(m, [[14, 88, 4.8], [14, 88, 15]], { style: 'iron', tint: 0x7c766c });
  for (const s of [8.6, 13.8]) hanger(m, [s, 96, 12], [s, 88, 12]);
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) m.box(X + s * (gap + thick / 2), 82 + i, Z, thick + 0.3 + (i % 2) * 0.06, 0.94, deep + 0.3, { tex: 'cloth', tint: [0x8a8078, 0x968c80][i % 2], solid: 'cloth', cell: 9 });

  // First lift: washing. It gets the best wind in the valley, when there is one.
  const line = [0xd8caa8, 0x9a5a44, 0xe6dcc0, 0x7f8f82, 0xc9b387, 0x8a5a44, 0xd8d0b8];
  for (const x of [-3, 9]) m.box(x, 17, 5.78, 0.23, 3.35, 0.23, { ...timber, solid: false }, 'b');
  washing(m, [-3, 20.2, 5.78], [9, 20.2, 5.78], line, 1.2);

  // Second deck: the harbour-master's hut, no bigger than he needed.
  m.at(X - 4.3, DECKS[2], Z - 2.6, 0, () => {
    const wall = { ...boards, tint: green, foot: 0.3 };
    m.box(0, 0, -1.7, 3.4, 2.7, 0.12, wall, 'b');
    m.box(-1.64, 0, 0, 0.12, 2.68, 3.26, wall, 'b');
    m.box(1.64, 0, -1.03, 0.12, 2.68, 1.2, wall, 'b');
    m.box(-1.02, 0, 1.7, 1.4, 2.7, 0.12, wall, 'b');
    beam(m, [-0.94, 2.75, 0], [0.1, 3.5, 0], 4.2, 0.1, { tex: 'shingle', tint: 0x8a5a48, solid: 'wood', cell: 3 });
    beam(m, [1.94, 2.75, 0], [0, 3.5, 0], 4.2, 0.1, { tex: 'shingle', tint: 0x7e5242, solid: 'wood', cell: 3 });
    m.box(-0.9, 0.8, -1.2, 1.3, 0.08, 0.8, { ...boards, tint: 0xb0946e });
    m.zone('shelter', 0, 0, 0, 3.4, 2.7, 3.4);
  });
  lamp(m, r, X - 4.3, DECKS[2] + 3, Z - 2.4, { drop: 0.7, reach: 10, power: 2 });
  r.mark('page', X - 3.4, DECKS[2] + 1.3, Z + 0.4);

  // Third and fourth: the weather. It hangs about here, two hundred metres over the sill, and goes nowhere, like everything else.
  r.mist(0, 44, 0, 34, 19, 34, 0xd9d2c4, 0.14);
  m.zone('wind', 0, 56, 0, 36, 13, 36, { way: [-3.2, 0, 0.6] });
  // A pair of derricks take the far corners of the rescue net. The short stays hang from the deck.
  for (const [x, foot] of [[-13, -3], [4, 3]]) {
    beam(m, [foot, 52.53, 5.8], [x, 52, 14], 0.44, 0.56, girder);
    beam(m, [x, 52, 14], [X + (x < 0 ? -1.75 : 1.75), 60, 4], 0.26, 0.32, girder);
    m.box(foot, 50.84, 5.8, 0.43, 1.86, 0.51, girder);
  }
  net(m, X - 6, DECKS[3] - 5, Z + 9, 7, 6, { sag: 0.6, to: [[X - 6, 51, 5.8], [X, 51, 5.8], [-13, 52, 14], [4, 52, 14]] });
  cable(m, [X - 2.3, 58, Z], [-18, 40, 14], { r: 0.2, sag: 0.5, hold: 'cable' });
  cable(m, [X + 2.3, 62, Z - 2.2], [18, 47, -15], { r: 0.2, sag: 0.5, hold: 'cable' });
  // Above it, on the fifth, a bench in the sun, and nobody on it.
  m.box(X - 5.2, DECKS[4] + 0.42, Z + 1, 0.6, 0.1, 3, { ...grey, tint: 0xb8a888 });
  for (const s of [-1.2, 1.2]) m.box(X - 5.2, DECKS[4], Z + 1 + s, 0.5, 0.42, 0.12, deco(timber), 'tb');
  r.mark('bench', X - 5.2, DECKS[4] + 0.52, Z + 1, -Math.PI / 2);

  clutter(m, 14.6, 0, 3, -1.2, ['basket', 'crate', 'basket'], {});
  clutter(m, -12.6, 0, 4, 0.8, ['basket', 'crate'], {});
  lamp(m, r, 11, 0, 14.6, { kind: 'post', h: 3, yaw: -1, reach: 12, power: 1.8 });
  lamp(m, r, -3.4, 0, 12.4, { kind: 'post', h: 3, yaw: -1.4, reach: 12, power: 1.4 });
  for (const i of [1, 3, 4]) lamp(m, r, X + 3.4, DECKS[i], Z - 4.4, { kind: 'post', h: 2.6, yaw: 0, reach: 11, power: 1.5 });
  // Warm air comes up the hole, and somebody else's light with it.
  m.lamp(hx, -0.6, hz, 0xffb060, 9, 1.8);
  r.halo(hx, 0.1, hz, 0xffb060, 4.4, 0.4, 0.15);
  r.mark('hole', hx, 0, hz);
  r.mark('spawn.top', 11, 88.1, 9, Math.PI);
  r.mark('spawn.hut', X + 4, DECKS[2] + 0.1, Z, -Math.PI / 2);
};
