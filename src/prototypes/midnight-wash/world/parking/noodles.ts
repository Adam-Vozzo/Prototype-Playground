import type { Rgb } from '../../core/types';
import { K } from '../../paint/mesher';
import { LEAF } from '../../paint/surfaces/nature-atlas';
import { cat, CLOTH } from '../parking-people';
import { broad, GREEN, stand } from '../places/touge-plants';
import { roof, type Spot } from '../places/touge-props';
import { signs } from '../signs';
import { DARK, GAP, moths, ROW, S, TALL, W, type Kit, type Site } from './kit';

/** Yaesaka, on the Inner Loop: a noodle counter below the expressway. */
function* build(k: Kit): Generator<void, void> {
  const { m, g, r, near, box, face, sign, round } = k;
  k.tar(-18, -8.2, 22, 6, 1); k.tar(-18, 6, 22, 34, 14); k.tar(-60, -8.2, -18, 34, 14); k.tar(22, -8.2, 64, 34, 14);
  yield; k.floor(W([0.42, 0.4, 0.42], K.CONCRETE, 0, 0.5), -18, -13.2, 22, -8.3, 1.225, 0.15);
  yield; for (let x = -18; x < 22; x += 2) box(W([0.5, 0.49, 0.49], K.CONCRETE), x + 1, 0, -8.2, 1.97, 0.16, 0.2);
  yield; k.bays(-3, 5);

  // ── The rest house: low, deep-eaved, a noodle counter open to the night on its left, a small shop on its right.
  const Z = -13.2, timber = W([0.2, 0.125, 0.09], K.WOOD), plaster = W([0.62, 0.55, 0.45], K.PLASTER);
  yield; box(plaster, 1.5, 0.15, -17.9, 14.2, 3, 4.2); box(plaster, -5.35, 0.15, -14.6, 0.5, 3, 2.8); box(timber, 2.1, 0.15, -14.6, 0.5, 3, 2.8); box(plaster, 8.4, 0.15, -14.6, 0.4, 3, 2.8);
  // Inside the counter: lamplit wall, shelves of bowls, hand-written menus.
  yield; face(W([0.95, 0.6, 0.27], K.PLASTER, 0.62), -5.1, 0.9, 1.85, 3.05, -15.75); face(W([0.7, 0.4, 0.17], K.PLAIN, 0.5), -5.1, 2.95, 1.85, 3.0, -14.5);
  yield; m.near(S(-1.6), -14, 3).use(W([0.8, 0.5, 0.24], K.PLAIN, 0.45)); m.quad([-5.1, 3.04, -13.2], [1.85, 3.04, -13.2], [1.85, 3.04, -15.75], [-5.1, 3.04, -15.75]);
  yield; for (const y of [1.55, 1.95]) { box(timber, -1.6, y, -15.6, 6.4, 0.05, 0.28); for (let x = -4.6; x < 1.5; x += 0.33) if (r.chance(0.8)) box(W(r.pick([[0.75, 0.72, 0.62], [0.24, 0.32, 0.5], [0.55, 0.2, 0.13]] as Rgb[]), K.PLAIN, 0.22, r.next()), x, y + 0.05, -15.58, 0.2, 0.09 + r.next() * 0.09, 0.2); }
  (['menu', 'menu3', 'menu2', 'menu'] as const).forEach((n, i) => sign(`shop:${n}`, -4.7 + i * 1.62, 2.4, -3.24 + i * 1.62, 2.73, -15.66, 0.55));
  yield; box(W([0.34, 0.2, 0.12], K.WOOD), -1.62, 0.15, -13.0, 6.9, 0.85, 0.24); box(W([0.62, 0.4, 0.22], K.WOOD, 0.08), -1.62, 1.0, -12.86, 7.0, 0.07, 0.62);
  yield; for (const [x, col] of [[-3.7, [0.82, 0.78, 0.68]], [-2.2, [0.2, 0.28, 0.5]], [0.2, [0.82, 0.78, 0.68]]] as [number, Rgb][]) round(W(col, K.PLAIN, 0.15, 0.7), [[x, 1.07, -12.8, 0.05], [x, 1.11, -12.8, 0.1], [x, 1.19, -12.8, 0.125], [x, 1.2, -12.8, 0.1]]);
  yield; for (const x of [-3.1, -2.4]) round(W([0.5, 0.5, 0.52], K.METAL, 0.08, 0.6), [[x, 0.95, -14.6, 0.27], [x, 1.42, -14.6, 0.27], [x, 1.43, -14.6, 0.05]], 9);
  yield; k.noren('shop:soba', -4.55, 1.45, 2.58, 0.84, -12.76, 5); for (const x of [-4.95, 1.85]) box(timber, x, 0.15, -12.75, 0.17, 3, 0.17);
  // Stools: a solid drum of wood each, low enough for feet to find the step under the counter.
  yield; box(W([0.26, 0.16, 0.1], K.WOOD), -1.62, 0.15, -12.62, 6.8, 0.1, 0.3); for (let i = 0; i < 4; i++) { const x = -4.1 + i * 1.55; k.drum(W([0.42, 0.25, 0.14], K.WOOD, 0, i * 0.2), x, 0.15, -12.1, 0.17, 0.44); k.drum(W([0.5, 0.13, 0.09], K.PLASTER, 0, 0.4), x, 0.59, -12.1, 0.19, 0.07); }
  // The shop: glass over lit shelves.
  yield; face(W([0.86, 0.86, 0.72], K.PLAIN, 0.42), 2.4, 0.3, 8.2, 2.75, -15.4); m.near(S(5), -14, 0.2).use(W([0.55, 0.52, 0.45], K.CONCRETE, 0.16)); m.quad([2.4, 0.16, -13.2], [8.2, 0.16, -13.2], [8.2, 0.16, -15.4], [2.4, 0.16, -15.4]);
  const can = signs().uv('shop:can'); for (let i = 0; i < 4; i++) face(W([1, 1, 1], K.SIGN, 0.4, i * 0.2), 2.6 + i * 1.42, 0.5, 3.9 + i * 1.42, 2.1, -15.3, can);
  yield; box(W([0.36, 0.45, 0.4], K.PLAIN, 0.2), 6.8, 0.15, -14.4, 1.5, 0.95, 0.6);
  yield; for (const x of [2.4, 3.85, 5.3, 6.75, 8.2]) box(W([0.36, 0.38, 0.4], K.METAL), x, 0.15, Z + 0.05, 0.08, 2.7, 0.08); for (const y of [0.15, 2.15, 2.8]) box(W([0.36, 0.38, 0.4], K.METAL), 5.3, y, Z + 0.05, 5.86, 0.08, 0.08);
  yield; sign('pa:inner', 2.7, 3.36, 7.9, 3.95, -11.75, 0.6); box(DARK, 5.3, 3.3, -11.86, 5.4, 0.72, 0.16); for (const x of [3.4, 7.2]) box(DARK, x, 3.3, -12.3, 0.08, 0.08, 0.9);
  const q: Spot = { x: 0, y: 0, z: 0, heading: Math.PI / 2, side: 1 }; near(1.5, -16); roof(m, q, 1.5, -16.2, 3.2, 16.6, 8.6, 2.5, 2.6, [0.13, 0.165, 0.215]);
  yield; for (let x = -6; x < 9.3; x += 0.75) box(DARK, x, 3.02, -12.3, 0.09, 0.13, 1.3);
  yield; for (let i = 0; i < 5; i++) k.paper(-4.6 + i * 1.5, 2.8, -12.05);
  yield; k.flag('shop:tall', -6.35, -11.3); k.flag('shop:tall', -7.1, -11.3);
  yield; g.add([-1.6, 2.3, -13.4], [0.95, 0.5, 0.18], 3.4, 1); g.add([5.3, 2, -13.6], [0.42, 0.36, 0.22], 3, 1);

  // ── Drinks machines, humming.
  ([[[0.78, 0.12, 0.09], true], [[0.12, 0.3, 0.62], false], [[0.82, 0.83, 0.8], false], [[0.12, 0.42, 0.28], true]] as [Rgb, boolean][]).forEach(([c, hot], i) => k.machine(10.1 + i * 1.2, -12.75, c, hot));
  yield; box(W([0.24, 0.27, 0.3], K.METAL), 11.9, 2.35, -12.9, 5.4, 0.1, 1.7); for (const x of [9.35, 14.45]) box(W([0.24, 0.27, 0.3], K.METAL), x, 0.15, -12.2, 0.08, 2.2, 0.08);
  yield; k.drum(W([0.12, 0.32, 0.55], K.METAL), 15.2, 0.15, -12.5, 0.3, 0.9); k.drum(W([0.5, 0.3, 0.1], K.METAL), 15.85, 0.15, -12.5, 0.3, 0.9);

  // ── A telephone box with its green phone.
  yield; { const x = -8.6, z = -11; for (const a of [-0.45, 0.45]) for (const b of [-0.45, 0.45]) box(W([0.58, 0.6, 0.6], K.METAL), x + a, 0.15, z + b, 0.06, 2.2, 0.06);
    box(W([0.75, 0.16, 0.12], K.METAL, 0.1), x, 2.3, z, 1.06, 0.24, 1.06); box(W([0.9, 1, 0.86], K.PLAIN, 0.7), x, 2.24, z, 0.8, 0.05, 0.8, 0, true); box(W([0.2, 0.6, 0.32], K.PLAIN, 0.3), x, 1.05, z - 0.3, 0.32, 0.42, 0.2); box(W([0.4, 0.42, 0.42], K.METAL, 0.1), x, 0.95, z - 0.28, 0.7, 0.05, 0.34);
    face(W([0.5, 0.72, 0.6], K.PLAIN, 0.14), x - 0.42, 0.3, x + 0.42, 2.24, z - 0.44); g.add([x, 1.9, z + 0.2], [0.42, 0.62, 0.42], 1.6, 1); }

  // ── The big camphor, older than the road, with a bench round it.
  yield; near(-15, -15.5); broad(m, r, -14.6, 0.2, -15.6, 17, GREEN.camphor, { lean: [2.4, 2.4], near: true });
  yield; for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.283; box(W([0.36, 0.35, 0.36], K.STONE, 0, i * 0.1), -14.6 + Math.cos(a) * 2.1, 0, -15.6 + Math.sin(a) * 2.1, 1.25, 0.55, 0.5, a + Math.PI / 2); }
  yield; for (const y of [0.55, 0.9]) box(W([0.32, 0.19, 0.12], K.WOOD), -11.2, y, y > 0.6 ? -12.35 : -12.05, 2.1, y > 0.6 ? 0.3 : 0.07, y > 0.6 ? 0.05 : 0.45); for (const x of [-12, -10.4]) box(DARK, x, 0.15, -12.05, 0.07, 0.42, 0.4);
  yield; for (let i = 0; i < 26; i++) { const x = r.range(-34, -17.5), z = r.range(-20, -9.6); near(x, z); stand(m, x, 0, z, r.range(0.5, 1.1), r.range(0.4, 0.9), r.pick(LEAF.SHRUB), [0.1, 0.17, 0.08], r.next(), 0.06); }

  // ── Behind it all: a bank of trees and the expressway, still going.
  yield; m.use(W([0.1, 0.16, 0.1], K.VERGE)); m.near(S(0), 99, 0); m.quad([-90, -0.3, -24], [90, -0.3, -24], [90, 5.2, -36], [-90, 5.2, -36]); m.quad([-90, 0, -8.2], [-18, 0, -8.2], [-18, 0, -24], [-90, 0, -24]); m.quad([22, 0, -8.2], [90, 0, -8.2], [90, 0, -24], [22, 0, -24]); m.quad([-18, 0.02, -13.2], [22, 0.02, -13.2], [22, 0.02, -24], [-18, 0.02, -24]);
  const H = 10.4; near(0, 95);
  yield; for (let x = -90; x < 90; x += 18) { box(W([0.33, 0.35, 0.42], K.UNDERSIDE), x + 9, H - 1.5, -38, 17.9, 1.5, 6.4, 0, true); box(W([0.46, 0.46, 0.5], K.PARAPET), x + 9, H, -35, 17.9, 0.95, 0.3); box(W([0.36, 0.38, 0.44], K.CONCRETE), x + 9, -1, -38, 2, H - 0.6, 2.6); box(W([0.36, 0.38, 0.44], K.CONCRETE), x + 9, H - 2.7, -38, 2.2, 1.25, 6); }
  yield; for (let x = -76; x < 80; x += 19) { round(W([0.34, 0.38, 0.43], K.STEEL), [[x, H, -35.1, 0.12], [x, H + 6.6, -35.1, 0.07], [x, H + 7.4, -35.8, 0.06], [x, H + 7.6, -37.4, 0.05]], 5); box(W([1, 0.8, 0.5], K.PLAIN, 1), x, H + 7.4, -37.6, 0.3, 0.08, 0.8, 0, true); g.add([x, H + 7.35, -37.6], [1, 0.58, 0.26], 1.7, 1); g.add([x + 9, H + 0.1, -34.7], [1, 0.45, 0.16], 0.5, 1); }
  yield; for (let i = 0; i < 38; i++) { const x = -78 + i * 4.2 + r.range(-1.5, 1.5), z = r.range(-31, -25), h = r.range(2.2, 4.6) + (Math.abs(x) > 24 ? 2.5 : 0); near(x, 95); stand(m, x, (-z - 24) * 0.42, z, h, h, r.pick(LEAF.TREE), i % 3 ? [0.07, 0.13, 0.08] : [0.1, 0.16, 0.07], r.next(), 0.1); }
  yield; for (const [x, z] of [[21.5, -15], [25, -12], [28.5, -17], [33, -13], [-24, -17], [-29, -13], [-35, -18]] as const) { near(x, z); broad(m, r, x, 0, z, r.range(8, 12), [0.09, 0.16, 0.08], { near: true }); }
}

const MOTHS = 10, CARS = 9, LAMPS = [[-GAP / 2, TALL - 0.15, -ROW], [GAP / 2, TALL - 0.15, -ROW]] as const;
export const noodles: Site = {
  lamps: 1, build,
  pools: [{ x: -1.6, y: 2.0, z: -11.6, c: [3.4, 1.5, 0.42], r: 4.2 }, { x: 5.2, y: 1.9, z: -11.6, c: [2.0, 1.25, 0.6], r: 3.4 }, { x: 11.9, y: 1.4, z: -11.7, c: [1.5, 1.75, 1.45], r: 3.2 }, { x: -8.6, y: 1.9, z: -10.2, c: [0.9, 1.6, 0.8], r: 1.9 }],
  people(who, P) {
    who(-2.7, -14.1, Math.PI, { hidden: true, top: CLOTH.white, hair: CLOTH.ink, handL: [-0.3, 1.12, -0.42], handR: [0.28, 1.2, -0.5], hat: 'band' });
    who(-2.55, -12.1, 0.1, { sit: 0.5, top: CLOTH.plum, legs: CLOTH.khaki, hair: CLOTH.ink, lean: 0.2, handL: [-0.16, 1.0, -0.4], handR: [0.16, 1.06, -0.42] });
    who(-1.0, -12.1, -0.12, { sit: 0.5, top: CLOTH.sage, legs: CLOTH.denim, hair: CLOTH.brown, lean: 0.14, long: true, handL: [-0.18, 0.98, -0.42], handR: [0.2, 1.02, -0.4] });
    who(10.6, -11.35, 2.7, { top: CLOTH.cream, legs: CLOTH.navy, hair: CLOTH.ink, long: true, skirt: true, weight: 1, can: [0.72, 0.12, 0.08], handR: [0.14, 1.06, -0.27], turn: -0.5 });
    who(-11.5, -11.95, Math.PI + 0.25, { sit: 0.44, top: CLOTH.teal, legs: CLOTH.khaki, hair: CLOTH.grey, lean: 0.1, handL: [-0.06, 0.85, -0.3], handR: [0.08, 0.85, -0.3] });
    who(4.6, 1.5, -2.5, { top: CLOTH.rust, under: CLOTH.white, legs: CLOTH.denim, hair: CLOTH.ink, weight: -1, pocket: -1, handR: [0.19, 1.1, -0.25], can: [0.1, 0.34, 0.3], lean: -0.03, turn: 0.35 }, 0);
    cat(P, -10.7, 0.62, -12.0, 2.7, [0.72, 0.36, 0.12]); cat(P, 12.5, 2.45, -12.4, 2.9, [0.05, 0.055, 0.09]); cat(P, -3.6, 0.0, -6.2, 0.7, [0.82, 0.8, 0.74]);
  },
  steam: [[-3.1, 1.45, -14.5, 1, 5], [-2.4, 1.45, -14.5, 1, 5], [-2.2, 1.22, -12.75, 0.42, 3], [0.2, 1.22, -12.75, 0.42, 3], [7.4, 4.9, -16, 1.5, 4]],
  friends: { who: [{ id: 'suisei' }, { id: 'hako' }, { id: 'kitsune' }], at: [[3.15, 0, -0.42], [9.45, 0, -0.42 + Math.PI]] },
  traffic: [['kei', -6.3, 0, -0.42, 2, 3.4, 1.48], ['truck', 21.5, -1.5, -1.75, 4, 9.5, 2.4], ['van', 15.7, 0.2, -0.42, 0, 4.7, 1.7], ['taxi', -21, -4.6, 1.5, 7, 4.6, 1.72]],
  live: { // moths round two lamps, and headlights going by up on the bank
    make(g) { for (let i = 0; i < MOTHS; i++) g.add([0, 0, 0], [0.9, 0.75, 0.45], 0.045, 0); for (let i = 0; i < CARS * 2; i++) g.add([0, 0, 0], i % 4 < 2 ? [1, 0.85, 0.58] : [0.85, 0.06, 0.03], i % 4 < 2 ? 0.75 : 0.42, 1); },
    move(at, t) { moths(at, t, MOTHS, LAMPS); for (let i = 0; i < CARS; i++) { const away = i % 2, v = away ? 24 : -27, x = ((((i * 37 + t * v) % 190) + 190) % 190) - 95, z = away ? -39.6 : -37; for (const e of [0, 1]) at.setXYZ(MOTHS + i * 2 + e, x + e * 0.1, 11.45 + e * 0.02, z - e * 1.2); } },
  },
  camera: { wide: [-6.4, 1.75, 9.2, 1.1, 2.0, -6, 40], tall: [-4.4, 1.9, 14.6, 0.5, 2.7, -12, 58] },
};
