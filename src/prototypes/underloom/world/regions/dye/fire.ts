/** The warm end: the boiler, the shaft its breath goes up, the room behind it, and what heat has done to the wax. The Red Room is under the red vat. */
import type { Shape } from '../../types';
import { boilerWork, liftWork, redWork, waxWork } from './work';
import { prenticeDress } from './dress';
import { brick, c, d, deco, dry, eye, flight, floor, piers, portal, roof, shelf, shell, slab, steamMain, tap, type Coat, type P } from './cellar';

const iron: Coat = { ...d.iron, tint: 0x7a7470, cell: 3 },
  deck = { coat: iron, top: { tex: 'grate', tint: 0x6e6660, solid: 'metal', cell: 3 } as Coat, thick: 0.24 };

/* ---------- The 'Prentice's Room ---------- */
const prentice: Shape = (m, r) => {
  const wall: Coat = { ...brick, tint: 0xb49a8c };
  shell(m, r, { wall, spring: 7, floor: { ...dry, tint: 0xa89a90 } });
  roof(m, r, 7, { tint: 0xa58c80 });
  shelf(m, [-7.8, 6, -2.4], [-7.8, 6, 2.4], 3.2, { foot: 0 });
  flight(m, [-7.8, 0, -9], [-7.8, 6, -2.4], 3.1, { foot: 0 });
  steamMain(m, r);
  portal(m, r, 'dy-6');
  portal(m, r, 'dy-11', { lamp: false });
  tap(m, r, 0, 0, 9.3, Math.PI);
  r.mark('bed', 5.6, 0.02, 6.6, Math.PI);
  r.mark('madder', 2.4, 0, -4, -Math.PI / 2);
  m.box(-1.6, 0, -7.4, 2.6, 0.9, 1.3, { ...dry, tex: 'plank', tint: 0xa08a74, solid: 'wood', cell: 99 }, 'b');
  r.mark('page', -1.6, 0.95, -7.4);
  d.light(m, r, 1, 8, 0, { drop: 2.6, reach: 14, power: 2.1 });
  m.lamp(-5, 9, 0, 0xffc890, 9, 1);
  prenticeDress(m, r);
};

/* ---------- The Steam Lift ---------- */
const steamlift: Shape = (m, r) => {
  const wall: Coat = { ...d.wall, tint: 0xa88e82, cell: 3 };
  shell(m, r, { wall, floor: { ...floor, tint: 0x9a8a80 } });
  // Round the wall, four sides to a turn, with a bite out of every one where a jet has been at it.
  const W = 2.7,
    e = 10;
  shelf(m, [6, 2, e], [-11.4, 2, e], W, { foot: 0 });
  flight(m, [-e, 2, 8.4], [-e, 7, -1.6], W, { rail: '' });
  shelf(m, [-e, 7, -1.6], [-e, 7, -4], W, { hold: 'l' });
  shelf(m, [-e, 7.8, -6.8], [-e, 7.8, -11.4], W, { hold: 'l' });
  flight(m, [-8.6, 7.8, -e], [1.6, 13.4, -e], W, {});
  shelf(m, [4.6, 14.4, -e], [11.4, 14.4, -e], W, { hold: 'l' });
  flight(m, [e, 14.4, -8.6], [e, 20.4, 2], W, {});
  shelf(m, [e, 21.2, 4.6], [e, 21.2, 11.4], W, { hold: 'l' });
  shelf(m, [8.65, 21.2, e], [6.6, 21.2, e], W, { hold: 'l' });
  flight(m, [6.6, 21.2, e], [-3, 26.8, e], W, {});
  shelf(m, [-3, 26.8, e], [-11.4, 26.8, e], W, { hold: 'l' });
  flight(m, [-e, 26.8, 8.6], [-e, 30, 2.6], W, {});
  shelf(m, [-e, 30, 2.6], [-e, 30, -3], W, { hold: 'l' });
  // Where the breath comes from, and the lid of the sky far up.
  d.floorGrate(m, r, 0, 0, 0, 8, 8, { power: 2 });
  eye(m, r, [-3.5, 3.5, -3.5, 3.5], { y: 55.4, down: 24, power: 1.6 });
  r.ceiling({ ...brick, tint: 0x8a7066 }, { y: 55.45 });
  r.mark('breath', 0, 0.4, 0);
  steamMain(m, r);
  portal(m, r, 'dy-9');
  portal(m, r, 'dy-10');
  for (const [y, k] of [[8, 1], [22, 1], [38, 0.8]] as const) m.lamp(0, y, 0, 0xff9a6a, 17, 1.2 * k);
  for (const [x, z] of [[4, 4], [-4, 3], [3, -4]] as const) r.mark('den', x, 0, z);
  for (const [x, y, z] of [[0, 8, 0], [2, 18, 2], [-2, 27, -1]] as const) r.mark('haunt', x, y, z);
  liftWork(m, r);
};

/* ---------- The Boiler ---------- */
const boiler: Shape = (m, r) => {
  shell(m, r, { spring: 20, wall: { ...d.wall, tint: 0xa88a7a, cell: 3 }, floor: { ...floor, tint: 0x9a8478 } });
  roof(m, r, 20, { tint: 0x9a7c6e });
  piers(m, r, 20);
  // It fills the bay between the piers: a firebox you could keep a cart in, and a dome on it.
  const [X, Z] = [4, 8],
    hot: Coat = { ...brick, tint: 0x9a6a58 };
  for (const [x, z, w, e] of [[-5.6, 0, 1.2, 11], [5.6, 0, 1.2, 11], [0, 5.2, 10, 0.6], [-3.6, -4.8, 2.8, 1.4], [3.6, -4.8, 2.8, 1.4]] as const) m.box(X + x, 0, Z + z, w, 5, e, hot, 'bt');
  m.box(X, 3.6, Z - 4.8, 4.4, 1.4, 1.4, hot, '');
  m.box(X, 5, Z, 12.6, 0.7, 11.8, { ...slab, tint: 0xa08678 });
  c.turned(m, X, 5.7, Z, [[0, 5.2], [2.4, 5.7], [9, 5.7], [12.4, 4.8], [15, 3], [16.4, 1.2], [19, 1.1]], 20, { ...d.copper, tint: 0xb87c58, cell: 2.5 });
  for (const y of [8.2, 11.6, 14.6]) c.turned(m, X, y, Z, [[0, 5.76], [0.34, 5.8]], 20, deco({ ...d.copper, tint: 0xd8a67e }), { caps: false });
  r.mark('wick', X, 0.1, Z + 1.6);
  m.lamp(X, 1.6, Z + 1, 0xffb060, 9, 1.6);
  m.lamp(X, 2.6, Z - 7.4, 0xffa050, 13, 1.4);
  r.halo(X, 0.8, Z + 1.6, 0xffb868, 1.4, 0.6, 0.3);
  // The stokers' gallery, up beside it to where the hole is.
  flight(m, [-15.9, 0, -13.5], [-15.9, 7.2, -0.8], 2.7, { ...deck, rail: 'l' });
  shelf(m, [-15.9, 7.2, -0.8], [-15.9, 7.2, 2.1], 2.8, { ...deck, hold: 'r', rail: 'l' });
  flight(m, [-15.9, 7.2, 2.1], [-15.9, 14.2, 14.5], 2.7, { ...deck, rail: 'l' });
  shelf(m, [-15.9, 14.2, 14.5], [-15.9, 14.2, 17.4], 2.8, { ...deck });
  flight(m, [-14.5, 14.2, 15.95], [-7, 18.4, 15.95], 2.8, { ...deck, rail: 'l' });
  shelf(m, [-5.6, 18.4, 17.4], [-5.6, 18.4, 11.7], 2.8, { ...deck, rail: 'r' });
  flight(m, [-7, 18.4, 13], [-13.4, 22, 13], 2.6, { ...deck, rail: 'r' });
  shelf(m, [-15.35, 22, 14.3], [-15.35, 22, 7.8], 3.9, { ...deck, hold: 'l', rail: 'r' });
  steamMain(m, r);
  portal(m, r, 'dy-10');
  portal(m, r, 'dy-11');
  tap(m, r, -17.3, 0, -6, Math.PI / 2);
  d.light(m, r, -8, 8, -8, { drop: 2.6, reach: 15 });
  m.lamp(X, 24, Z, 0xffa468, 20, 0.9);
  for (const [x, z] of [[-10, 2], [-6, -10], [12, 14]] as const) r.mark('den', x, 0, z);
  for (const [x, z] of [[-4, 6], [4, -6], [-10, 12]] as const) r.mark('haunt', x, 0, z);
  boilerWork(m, r);
};

/* ---------- The Wax Room ---------- */
const waxworks: Shape = (m, r) => {
  const wax: Coat = { tex: 'runwax', tint: 0xd8cca8, solid: 'stone', cell: 3, foot: 0.2 };
  shell(m, r, { spring: 15, wall: { ...brick, tint: 0xb09c8a }, floor: { ...dry, tint: 0xbcae98 } });
  roof(m, r, 15, { holes: [[-13, -7, 1, 7]], tint: 0xa8947e });
  eye(m, r, [-13, -7, 1, 7], { down: 20 });
  piers(m, r, 15);
  for (const [x, z] of [[-2, -12], [14, 4]] as const) d.waxCurtain(m, x, 1, z + 1.3, 2.6, 13, { solid: false, n: 3 });
  for (const [x, z, t] of [[-8, -10, 1.8], [6, -7, 1.4], [-11, 11, 2], [5, 14, 1.6], [9, -14, 1.2]] as const) d.waxColumn(m, x, 0, z, t, 14.6);
  // The pan the main keeps warm.
  d.vat(m, r, -1, 0, 8, 8, 3.2, { kind: 'copper', dye: 0xeadfbe, down: 0.4, lit: 0.5 });
  // Down from the red vat's side, and up to the round door.
  shelf(m, [15.8, 8, 3.4], [15.8, 8, -2.6], 3.2, { hold: 'r', rail: 'l' });
  flight(m, [15.8, 0, 15.6], [15.8, 8, 3.4], 3.2, { foot: 0, rail: 'l' });
  flight(m, [15.8, 8, -2.6], [15.8, 11, -8.6], 3.2, { rail: 'l' });
  shelf(m, [15.8, 11, -8.6], [15.8, 11, -17.4], 3.2, { hold: 'r', rail: '' });
  shelf(m, [14.2, 11, -15.8], [6, 11, -15.8], 3.2, { hold: 'r', rail: 'l' });
  flight(m, [6, 11, -15.8], [0, 14, -15.8], 3.2, { rail: 'l' });
  shelf(m, [0, 14, -15.8], [-17.4, 14, -15.8], 3.2, { hold: 'r', rail: '' });
  shelf(m, [-15.8, 14, -14.2], [-15.8, 14, -1.4], 3.2, { hold: 'r', rail: 'l' });
  steamMain(m, r);
  portal(m, r, 'dy-12', { lamp: false });
  portal(m, r, 'dy-13');
  portal(m, r, 'dy-14', { lamp: 9 });
  tap(m, r, -17.3, 0, 9, Math.PI / 2);
  r.mark('bed', -8.4, 0.02, -4.4, Math.PI / 2);
  r.mark('wax', 9.6, 0.32, 16.2);
  r.mark('red', 9.4, 0.02, 6);
  r.mark('yellow', 11.6, 0.02, 11);
  r.mark('blue', -8, 0.02, 4.4);
  r.mark('embers', 9, 6.4, 6.6);
  r.mark('wire', -8.6, 2.1, 4.6);
  m.box(9.6, 0, 16.4, 5, 0.3, 2, wax, 'b');
  d.light(m, r, -6, 9, -3, { drop: 2.6, reach: 15, power: 2 });
  d.light(m, r, 9, 7, 8, { drop: 2.6, reach: 14 });
  for (const [x, y, z] of [[-10, 5, 4], [2, 9, 0], [8, 6, -4]] as const) r.mark('den', x, y, z);
  for (const [x, z] of [[-9, 4], [4, 0], [8, 10]] as const) r.mark('haunt', x, 0, z);
  waxWork(m, r);
};

/* ---------- The Red Room ---------- */
const redroom: Shape = (m, r) => {
  shell(m, r, { spring: 15.4, wall: { ...d.wall, tint: 0x9c7468, cell: 3 }, floor: { ...floor, tint: 0x97766c } });
  roof(m, r, 15.4, { tint: 0x8c6257 });
  piers(m, r, 15.4, () => 0, { stain: 'red', high: 3 });
  // In at the top, and down along two walls to a floor with nothing on it.
  shelf(m, [-19.8, 18, 2], [-19.8, 18, -4], 3.2, { hold: 'l', rail: 'r' });
  flight(m, [-19.8, 12, -15.4], [-19.8, 18, -4], 3.2, { rail: 'l' });
  shelf(m, [-19.8, 12, -15.4], [-19.8, 12, -21.4], 3.2, { rail: '' });
  shelf(m, [-18.2, 12, -19.8], [-4.4, 12, -19.8], 3.2, { hold: 'l', rail: 'r' });
  flight(m, [17.4, 0, -19.8], [-4.4, 12, -19.8], 3.2, { rail: 'l' });
  steamMain(m, r);
  portal(m, r, 'dy-13');
  portal(m, r, 'dy-16');
  portal(m, r, 'dy-17', { dye: 'red' });
  r.mark('murrey', -2, 0, 0, Math.PI);
  r.mark('temper', -2, 0.05, 6);
  m.lamp(-2, 7, 0, 0xff7a4c, 26, 1.6);
  for (const [x, z] of [[-16, 14], [14, 14], [14, -10], [-16, -10]] as const) {
    const at: P = [x, 0, z];
    d.floorGrate(m, r, ...at, 3.4, 3.4, { power: 1.1 });
    r.mark('grate', ...at);
  }
  redWork(m, r);
};

export default { prentice, steamlift, boiler, waxworks, redroom };
