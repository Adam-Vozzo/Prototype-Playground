/** The Dyeworks: how its pieces look and how to call them. */
import * as k from '../../../src/prototypes/underloom/world/kits/dye';
import * as b from '../../../src/prototypes/underloom/world/kits/bearers';
import * as g from '../../../src/prototypes/underloom/world/kits/ground';
import type { Kit, Mason } from '../../../src/prototypes/underloom/world/kits/line';
import { falling, steam } from '../../../src/prototypes/underloom/look/weather';
import { Vector3 as V } from 'three';
import type { Book, Demo } from './stage';

/** One cellar in one of the three colours. */
const cellar = (dye: k.Dye): Demo => ({
  size: [36, 13, 40],
  palette: `dye.${dye}`,
  shape(m: Mason, r) {
    const kit = r as unknown as Kit,
      other = (['red', 'blue', 'yellow'] as const).filter((d) => d !== dye);
    r.floor(k.floor);
    r.walls(k.wall);
    k.vault(m, 0, 0, 0, 3, 3, 12, 12.4);
    k.vat(m, kit, -3, 0, -3, 9, 2.2, { dye });
    k.vat(m, kit, 11, 0, 9, 5, 1.6, { dye, kind: 'copper' });
    k.vat(m, kit, 9.6, 0, -11, 4.4, 1.5, { dye, kind: 'stave', lit: 0.7 });
    k.paddle(m, -1.6, 1, -1.2, 4.4, { dye, lean: 0.3, yaw: 0.6 });
    k.gutter(m, kit, [[2.4, 0, 18], [2.4, 0, 3], [7.4, 0, -4], [7.4, 0, -19]], 1.2, { dye });
    k.duckboards(m, [[-3.4, 0, 17], [-3.4, 0, 6], [-11.4, 0, 1]], 1.8);
    k.poles(m, -11, 9, 8, 7, 9, { up: 3 });
    for (let i = 0; i < 4; i++) k.bolt(m, -11 + (i % 2) * 2.8 - 1.4, 9, 3.5 + i * 3, 2.6, 5.2 + (i % 3), { dye: i === 2 ? other[0] : dye, pole: false });
    k.crane(m, 17.4, 0, 2, 7.4, { yaw: -Math.PI / 2, arm: 5, load: 'bale' });
    k.pipe(m, [[-17.4, 7.2, -14], [-6, 7.2, -14], [-6, 7.2, -8], [-6, 4, -6]], 0.3, { drip: dye, valve: 0, hang: 3 });
    k.kettle(m, kit, -13, 0, -13, 3.2, { yaw: 0.7 });
    k.waxCurtain(m, 6, 0, -19.4, 6, 6);
    k.nook(m, kit, 9, 0, 15.4, 'jars', { yaw: -2.6, s: 4 });
    k.nook(m, kit, -13.6, 0, 14.6, 'barrels', { dye: other[1], s: 3.6 });
    k.nook(m, kit, 14.4, 0, -3.6, 'hanks', { yaw: -1.3, dye });
    k.light(m, kit, -5.6, 0, 11, { kind: 'post' });
    k.light(m, kit, 17.4, 3.4, -7, { kind: 'wall', yaw: -Math.PI / 2 });
  },
  live: (m) => void m.group.add(steam(new V(-3, 2, -3), { color: k.dyes[dye].glow, high: 7, wide: 3 }).mesh, falling('drops', new V(-10, 0, -10), new V(10, 12, 14)).mesh),
  views: [
    { at: [-3.4, 0.3, 15], yaw: Math.PI, pitch: 0.04, with: [['nib', [-1.2, 0, 11], 0.4, 'graze']] },
    { at: [3.8, 0, -13], yaw: 0.35, pitch: 0.06 },
  ],
});

export default {
  title: 'Dyeworks',
  palette: 'dye.red',
  floor: { tex: 'wetcobble', tint: 0x8d8480 },
  pieces: {
    'vat brick': { size: '2-16 m wide, 0.8-6 m tall', draw: (m, r) => k.vat(m, r, 0, 0, 0, 5, 1.8) },
    'vat copper, stave': { size: 'the same', draw: (m, r) => (k.vat(m, r, -1.6, 0, 0, 3, 1.6, { kind: 'copper', dye: 'blue' }), k.vat(m, r, 1.8, 0, 0, 2.6, 1.3, { kind: 'stave', dye: 'yellow' })) },
    vault: { size: 'any bay, any height', draw: (m) => k.vault(m, 0, 0, 0, 2, 2, 6, 7, { edge: true }), far: 15, up: 2 },
    bolt: { size: '2-4 m wide, any length', draw: (m) => (k.bolt(m, -1.6, 6.4, 0, 2.6, 5, { dye: 'red' }), k.bolt(m, 1.8, 6, 0.4, 2.6, 5.4, { dye: 'blue', stiff: true })) },
    boltBridge: { size: '3-20 m long', draw: (m) => (m.box(-4.6, 0, 0, 1.4, 2, 3, k.brick), m.box(4.6, 0, 0, 1.4, 2, 3, k.brick), k.boltBridge(m, [-4.4, 2.1, 0], [4.4, 2.1, 0], 2.6, { dye: 'yellow', sag: 0.3 })) },
    poles: { size: 'any w x d', draw: (m) => k.poles(m, 0, 4, 0, 6, 6), up: 0 },
    gutter: { size: 'any line', draw: (m, r) => (k.gutter(m, r, [[-4, 0, 1.4], [4, 0, 1.4]], 1), k.gutter(m, r, [[-4, 0, -1], [4, 0, -1]], 1, { dye: 'blue' })), up: 24 },
    duckboards: { size: 'any line', draw: (m) => k.duckboards(m, [[-3, 0, 1], [1, 0, 0], [3.4, 0, -2]]), up: 20 },
    pipe: { size: 'any line', draw: (m) => k.pipe(m, [[-3, 0, 0], [-3, 3, 0], [2.4, 3, 0], [2.4, 1.6, 0.6]], 0.28, { valve: 1, drip: 'red' }) },
    kettle: { size: '1.5-4 m', draw: (m, r) => k.kettle(m, r, -0.8, 0, 0, 2.6, { pipe: [3, 0.4, 0], yaw: 0 }) },
    wheel: { size: '3-14 m', draw: (m) => k.wheel(m, 0, 2.9, 0, 5, { yaw: 0.8, dye: 'blue' }) },
    sluice: { size: '1.5-4 m wide', draw: (m) => k.sluice(m, 0, 0, 0, 2.6, 2.2, { dye: 'yellow', open: 0.3 }), turn: 20 },
    hanks: { size: 'any length', draw: (m) => (m.box(-3, 0, 0, 0.14, 2.4, 0.14, b.oak), m.box(3, 0, 0, 0.14, 2.4, 0.14, b.oak), k.hanks(m, [-3, 2.3, 0], [3, 2.3, 0])), turn: 12, far: 7 },
    waxCurtain: { size: 'any w x h', draw: (m) => (m.box(0, 0, -0.5, 6, 5, 0.9, k.brick), k.waxCurtain(m, 0, 0, 0, 3.6, 4.6)), turn: 16 },
    waxColumn: { size: '0.6-3 m thick', draw: (m) => (k.waxColumn(m, -1.4, 0, 0, 1, 6), k.waxColumn(m, 1.8, 0, 0, 1, 6, { broken: true })) },
    floorGrate: { size: '1-6 m', draw: (m, r) => k.floorGrate(m, r, 0, 0, 0, 3.4, 2.4), up: 26 },
    crane: { size: '3-8 m tall', draw: (m) => k.crane(m, -2, 0, -1, 6, { load: 'bale', yaw: 1.2 }) },
    paddle: { size: '2-5 m', draw: (m) => k.paddle(m, 0, 0, 0, 3.6), far: 7 },
    jars: { size: '1-5 m', draw: (m, r) => (m.box(0, 0, -0.5, 6, 4, 1, k.brick), k.jars(m, r, 0, 0, 0, 3.4, { lit: true })), turn: 14, far: 7 },
    bales: { size: '2-4 m', draw: (m) => k.bales(m, 0, 0, 0, 3) },
    'nook barrels': { size: '2-5 m', draw: (m, r) => k.nook(m, r, 0, 0, 0, 'barrels', { s: 4 }) },
    'nook hanks': { size: '2-5 m', draw: (m, r) => k.nook(m, r, 0, 0, 0, 'hanks') },
    'nook jars': { size: '2-5 m', draw: (m, r) => k.nook(m, r, 0, 0, 0, 'jars', { s: 4 }) },
    'nook tools': { size: '2-5 m', draw: (m, r) => k.nook(m, r, 0, 0, 0, 'tools') },
  },
  paints: [
    ['vatbrick', 0x9a7f74], ['tidemark', 0xa0948c], ['wetcobble', 0x8d8480], ['stainedcopper', 0xb08468], ['dyed', 0xb0503e], ['dyed', 0x52789e], ['runwax', 0xe8dcbc], ['kermes', 0xc06048], ['stave', 0x8a7866], ['swatches', 0xffffff],
  ],
  rooms: {
    red: cellar('red'),
    blue: cellar('blue'),
    yellow: cellar('yellow'),
    // The drying yard: out of doors on the east bank, open to the gorge.
    yard: {
      size: [44, 20, 40],
      open: true,
      spot: [180, -118, 0],
      palette: 'dye.yard',
      shape(m, r) {
        m.box(0, -1, 0, 44, 1, 40, g.earth, 'b', { ...k.dry, tint: 0xe8d6c4 });
        g.ruin(m, [22, 0, -20], [22, 0, 20], 11, { holes: 3, grown: true });
        g.ruin(m, [-22, 0, 20], [-22, 0, 4], 2.4, { grown: true });
        k.poles(m, -4, 7, -4, 22, 18, { hold: true, up: 1.2, posts: 0 });
        const dyes = ['red', 'red', 'blue', 'red', 'yellow'] as const;
        for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) if (i * 3 + j !== 7) k.bolt(m, -12 + i * 4.2, 7, -11 + j * 6, 2.6, 4 + ((i * 5 + j * 3) % 4) * 0.5, { dye: dyes[i], stiff: (i + j) % 3 === 0 });
        k.vat(m, r, 14, 0, 4, 6, 1.6, { dye: 'red' });
        k.vat(m, r, 15, 0, -8, 4, 1.4, { kind: 'copper', dye: 'blue' });
        k.gutter(m, r, [[11, 0, 5], [2, 0, 9], [-22, 0, 9]], 1, { dye: 'red' });
        k.bales(m, -14, 0, 13, 3);
        k.nook(m, r, 4, 0, 14, 'barrels', { s: 4 });
        k.nook(m, r, -17, 0, 0, 'hanks');
        g.chimney(m, 17, 0, -16, 3, 26);
        g.tufts(m, -18, 0, 14, 8, 8, 24);
      },
      views: [
        { at: [2, 0, 16], yaw: Math.PI + 0.4, pitch: 0.08 },
        { at: [-16, 0, 16], yaw: 2.4, pitch: 0.06 },
        { at: [16, 0, 11], yaw: -1.9, pitch: 0.06 },
      ],
    },
  },
} satisfies Book;
