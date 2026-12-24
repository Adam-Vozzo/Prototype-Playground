import { chance, setOut } from '../fit';
import { balcony, chimney, door, glass, hipOver, lean, plate } from '../kit';
import { ground } from '../land';
import { Frame, hex, type Mesher, type V3 } from '../mesher';
import type { Fit, Goods } from '../parade';
import { block, cafeTable, postSign } from '../props';
import type { Brush, P2, Part } from '../section';
import { M } from '../shaders';
import type { Block, House } from '../town';

/** Rooms, sheds and flats seen only from behind or far off. */
const rear = (f: House['f'], d: number, s: number, roof: House['roof'], rc: string, wc: string, more: Partial<House> = {}): House => ({ f, d, s, roof, rc, rk: 'iron', wall: 'render', wc, plain: true, ...more });
/** A shop's walls, following its slanting lot; its front is painted on in `build`. Points run from the front's left end round the back. */
const mass = (p: P2[], h: number, wc: string, rc: string, at?: string, wall: Block['wall'] = 'render'): Block => ({ p, h, wall, wc, rc, trim: wc, storeys: 2, at, shopEdges: [p.length - 1], fronts: { [p.length - 1]: [] } });
const low = (p: P2[], h: number, wc: string, rc: string): Block => ({ p, h, wall: 'render', wc, rc, trim: wc, storeys: h > 4 ? 2 : 1 });

const blocks: Block[] = [
  // ── Darling Street, 203 up to the corner of Curtis Road ──────────────────
  mass([[-131, -31.4], [-126.3, -43.2], [-120.9, -41.4], [-124.5, -31.4]], 5.25, '#74777f', '#b9b3a6', '203 Darling Street'),
  mass([[-135, -31.4], [-131.7, -39.9], [-127.4, -38.7], [-131, -31.4]], 5.5, '#a9abac', '#6d9a80', '205 Darling Street'),
  mass([[-141.3, -31.4], [-136.3, -41.2], [-131.8, -39.8], [-135, -31.4]], 6, '#efece5', '#6b7078', '207 Darling Street'),
  mass([[-147.1, -31.4], [-140.8, -41.9], [-136.6, -40.2], [-141.4, -31.4]], 5.6, '#cfcdc6', '#c9d6dd', '209 Darling Street'),
  mass([[-153.3, -31.4], [-144.2, -44.8], [-140.4, -42.4], [-147.2, -31.4]], 5.9, '#cbc8c4', '#eeece6', '211 Darling Street'),
  mass([[-161.4, -31.4], [-162.6, -33.1], [-155, -42.1], [-149, -37.9], [-153.4, -31.4]], 5.9, '#dcc8ac', '#d3d2cc', '213–215 Darling Street', 'stone'),
  // The black awning of the corner shop, white on top, wrapping into Curtis Road.
  { p: [[-161.7, -29.2], [-163.9, -31.9], [-163.2, -33.3], [-161.2, -31.3], [-153.5, -31.3], [-153.5, -29.2]], h: 0.62, y: 2.9, wall: 'render', wc: '#2e2e33', rc: '#e2e5e4', awning: true, shopEdges: [3] },
  // What stands behind them.
  low([[-131.7, -40.1], [-129.5, -44.8], [-126, -43.8], [-127.4, -38.9]], 2.8, '#efece5', '#cf8f66'),
  low([[-136.6, -41.5], [-134.2, -45.6], [-130.5, -43.3], [-131.9, -40.1]], 5, '#efece5', '#45434a'),
  low([[-134.2, -45.8], [-132, -48.6], [-129.4, -45.8], [-130.5, -43.5]], 2.6, '#e3dcc9', '#d9cba6'),
  low([[-140.6, -42.2], [-137, -47.7], [-133.7, -45.4], [-136.8, -40.6]], 2.9, '#e9e7e1', '#eceae5'),
  low([[-144.2, -45.1], [-139.7, -51], [-135.9, -48.9], [-140.4, -42.8]], 2.9, '#dcd8cd', '#d8d2c4'),
  // Rear buildings with their backs on Queens Place.
  low([[-122.4, -47.8], [-117.9, -59.4], [-114.9, -56.6], [-118.8, -46.8]], 3.1, '#d9d6cc', '#cfd2cf'),
  low([[-123.4, -44.9], [-122.4, -47.6], [-118.9, -46.5], [-120, -43.9]], 2.6, '#e3dcc9', '#a0553f'),
  low([[-126.4, -56.4], [-124.2, -61.4], [-120.8, -59.6], [-123.7, -54]], 2.9, '#e6e3da', '#c3d0d3'),
  low([[-129.2, -61.2], [-125.6, -65.8], [-123, -63.4], [-126, -60.6]], 2.7, '#ddd8cc', '#d6d1c2'),
  low([[-133, -60.2], [-127.8, -68.2], [-125.8, -66.2], [-130, -60.2]], 2.7, '#e6e3da', '#efede8'),
];

const LAUNDRY: House['f'] = [-169.6, -42.3, -163.6, -34];
const iron = '#a9b3ba', stucco = '#e6dfd0', tile = '#cf7a4e';
const houses: House[] = [
  // ── The corner of Curtis Road ────────────────────────────────────────────
  { f: LAUNDRY, d: 8, s: 2, eave: 6, roof: 'gable', rc: '#5f6672', rk: 'iron', wall: 'render', wc: '#d5ccbd', trim: '#f1eee6', door: '#3c4046', at: '215A Darling Street', shop: '#3c4046', awn: { d: 1.5, c: '#d9d8d2', lip: '#eceae4' }, up: '.w..w.' },
  rear([-163.1, -47, -158.8, -41.1], 3.4, 1, 'flat', '#e6dccb', '#e0d6c6'),
  rear([-149.6, -49.4, -154.6, -42.3], 6.6, 2, 'gable', '#9aa3a8', '#d6c3a4', { eave: 5.2 }),
  rear([-157.6, -50.9, -153.9, -46.9], 4.8, 1, 'gable', '#c9bfae', '#d8c3a2'),
  // The long blue-roofed building behind 215A.
  rear([-167.4, -52.3, -163.4, -48.6], 12.6, 2, 'gableF', '#8c9ca3', '#dcd6c8', { eave: 5, at: '215A Darling Street' }),
  { f: [-171.8, -58.4, -167.6, -54.8], d: 16.5, s: 1, roof: 'hipF', rc: tile, rk: 'tile', wall: 'brick', wc: '#a8644c', trim: '#f1eadb', door: '#3f4a44', at: '1 Curtis Road', ver: { d: 1.4, c: tile, flat: true }, chim: [[0.2, 0.3]], n: 2 },
  rear([-159.4, -69.4, -156.7, -66.6], 3.8, 1, 'flat', '#dfe1de', '#e6dfd0'),
  { f: [-177.9, -66.9, -171.6, -59.4], d: 3.4, s: 1, roof: 'hip', rc: tile, rk: 'tile', wall: 'brick', wc: '#a8644c', trim: '#f1eadb', door: '#4a3d38', at: '1A Curtis Road', n: 3 },
  rear([-176.1, -69, -169.7, -62], 10.5, 2, 'gableF', '#b9503f', '#dccfb8', { eave: 5.6 }),
  { f: [-183.2, -79.6, -176.2, -69.9], d: 10, s: 1, eave: 3.8, roof: 'hip', rc: tile, rk: 'tile', wall: 'brick', wc: '#9d5a45', trim: '#f1eadb', door: '#3d3431', at: '3 Curtis Road', gab: [{ at: 0.6, w: 4.4, out: 0.9, c: '#efe6d2', dn: 'W' }], dn: '..dW', chim: [[0.3, 0.3], [0.8, 0.7]] },
  rear([-178.4, -85, -174.4, -80.6], 5, 1, 'hipF', tile, '#a8644c', { rk: 'tile', wall: 'brick', eave: 3.8 }),
  // ── Curtis Road beyond Campbell Street ───────────────────────────────────
  { f: [-200.6, -83.1, -196.9, -79.7], d: 12.7, s: 2, roof: 'hipF', rc: '#8a8579', rk: 'iron', wall: 'render', wc: '#d9cdb4', trim: '#f1ebdc', door: '#3f4a52', at: '5 Curtis Road', n: 2, chim: [[0.4, 0.5]] },
  { f: [-204.8, -89.4, -201, -84.2], d: 6, s: 2, roof: 'gable', rc: '#d9c08c', rk: 'iron', wall: 'render', wc: '#e8dcc0', trim: '#f4eee0', door: '#5b3a34', at: '7 Curtis Road', n: 2 },
  rear([-200.2, -94, -197, -90.4], 4.4, 1, 'flat', '#eceae4', '#e6dfd0'),
  { f: [-207.4, -93.2, -205.2, -90.2], d: 9.2, s: 2, roof: 'gable', rc: '#7f4a40', rk: 'tile', wall: 'brick', wc: '#a8644c', trim: '#efe6d2', door: '#33424a', at: '9 Curtis Road', n: 1 },
  { f: [-209.6, -96.2, -207.4, -93.2], d: 9.2, s: 2, roof: 'gable', rc: '#7f4a40', rk: 'tile', wall: 'brick', wc: '#a05c46', trim: '#efe6d2', door: '#4a3d38', at: '11 Curtis Road', n: 1 },
  { f: [-211.8, -99.2, -209.6, -96.2], d: 9.2, s: 2, roof: 'gable', rc: '#7f4a40', rk: 'tile', wall: 'brick', wc: '#ab6a50', trim: '#efe6d2', door: '#3f6357', at: '13 Curtis Road', n: 1 },
  { f: [-215.4, -112.6, -211.6, -107], d: 9, s: 2, roof: 'hip', rc: '#dfe0dc', rk: 'iron', wall: 'render', wc: '#e8e0cf', trim: '#f4efe2', door: '#5b3a34', at: '15 Curtis Road', n: 2 },
  // ── Campbell Street, north side ──────────────────────────────────────────
  { f: [-184, -93.4, -177.5, -99.7], d: 8.6, s: 1, eave: 3.9, roof: 'hip', rc: '#6c9a7c', rk: 'iron', wall: 'board', wc: '#e9e2cf', trim: '#f6f1e2', door: '#3f6357', at: '2 Campbell Street', ver: { d: 1.1, c: '#6c9a7c' }, dn: 'wdw', chim: [[0.25, 0.5]] },
  rear([-189.8, -100.2, -184.4, -105.4], 4.6, 1, 'skillion', '#dcdedb', '#e9e2cf'),
  rear([-192.4, -103.4, -189.2, -106.5], 4.6, 1, 'hip', '#7faa8c', '#e9e2cf'),
  { f: [-176.6, -100.4, -173.45, -103.4], d: 8.4, s: 1, eave: 4, roof: 'hipF', rc: '#dfe2e4', rk: 'iron', wall: 'render', wc: '#e3dccd', trim: '#f4efe2', door: '#4a5873', at: '4 Campbell Street', ver: { d: 0.9, c: '#c9ced1' }, n: 2 },
  { f: [-173.45, -103.4, -170.3, -106.4], d: 8.4, s: 1, eave: 4, roof: 'hipF', rc: '#dfe2e4', rk: 'iron', wall: 'render', wc: '#d9d6d2', trim: '#f4efe2', door: '#7a3f38', at: '6 Campbell Street', ver: { d: 0.9, c: '#c9ced1' }, n: 2 },
  rear([-179.2, -109.4, -176.2, -112.2], 4, 1, 'skillion', '#e4e6e4', '#e3dccd'),
  rear([-191.9, -111.6, -186.1, -117], 6, 2, 'flat', '#e9e3d4', '#ded6c4', { at: '8 Campbell Street', eave: 5.4 }),
  rear([-185.7, -117.5, -182.6, -120.4], 6, 2, 'gable', '#6e7680', '#ded6c4', { eave: 5.4 }),
  rear([-195.6, -117.8, -191.4, -122.2], 9, 1, 'gable', '#ecebe7', '#e6dfd0', { at: '10 Campbell Street' }),
  { f: [-170, -113.5, -166, -117.8], d: 13, s: 2, roof: 'gableF', rc: '#8d959b', rk: 'iron', wall: 'render', wc: '#d6d0c4', trim: '#f4efe2', door: '#33424a', at: '12 Campbell Street', solar: true, n: 2 },
  // ── Campbell Street, south side: three terraces behind one long mossy roof ─
  rear([-129.6, -127.4, -144, -114.3], 5.6, 1, 'skillion', '#9b968a', '#d8cfbd', { dn: 'w.dw.wd.w', trim: '#f1ebdc', door: '#4a5a58' }),
  rear([-135.6, -114.3, -140.4, -110], 9.6, 2, 'hip', iron, stucco, { at: '1 Campbell Street', chim: [[0.02, 0.2]] }),
  rear([-130.9, -118.6, -135.6, -114.3], 9.6, 2, 'hip', '#b9c4cc', '#ddd5c8', { at: '3 Campbell Street', chim: [[0.02, 0.2]] }),
  rear([-126.2, -122.8, -130.9, -118.6], 9.6, 2, 'hip', '#a9bccb', '#e6dfd0', { at: '5 Campbell Street', chim: [[0.02, 0.2]] }),
  rear([-122.6, -122.9, -126.4, -119.4], 5, 2, 'flat', '#eceae5', '#e9e4d8', { at: '7 Campbell Street' }),
  // ── Queens Place ─────────────────────────────────────────────────────────
  { f: [-149.5, -105.3, -138.6, -94.7], d: 8.5, s: 1, eave: 3.8, roof: 'hip', rc: '#7f958d', rk: 'iron', wall: 'board', wc: '#d9d6c8', trim: '#f1ebdc', door: '#3f4a52', at: '1A Campbell Street', dn: 'W.d.Ww' },
  rear([-133, -89.2, -128.7, -84.9], 6, 1, 'gable', '#6b7278', '#cfc8ba', { dn: 'g', dark: '#6d7478', trim: '#e6dfd0' }),
  { f: [-127.4, -84.9, -123.9, -81.4], d: 8, s: 1, roof: 'gable', rc: '#dfe1de', rk: 'iron', wall: 'render', wc: '#e3dccd', trim: '#f4efe2', door: '#3f6357', at: '9 Queens Place', ver: { d: 2, c: '#e6e6e2', flat: true }, n: 2 },
  { f: [-123.9, -81.4, -120.4, -77.9], d: 8, s: 1, roof: 'gable', rc: '#d3d8d6', rk: 'iron', wall: 'render', wc: '#d5cfc2', trim: '#f4efe2', door: '#8a4a3c', at: '7 Queens Place', ver: { d: 2, c: '#e6e6e2', flat: true }, n: 2 },
  rear([-121.6, -90.8, -115.2, -84.4], 4.6, 1, 'skillion', '#e4e6e3', '#e3dccd'),
  { f: [-120.8, -78.2, -114.4, -71.8], d: 3.2, s: 1, eave: 3, roof: 'gable', rc: '#d9dedd', rk: 'iron', wall: 'board', wc: '#ddd5c4', trim: '#f1ebdc', door: '#33424a', at: '5 Queens Place', ver: { d: 1.7, c: '#a4573c', flat: true }, n: 3 },
  rear([-118.4, -80.6, -112, -74.4], 3.4, 1, 'flat', '#9ba1a0', '#ddd5c4'),
  { f: [-113.2, -72.8, -106.3, -65.8], d: 9, s: 2, roof: 'gable', rc: '#dfe1e0', rk: 'iron', wall: 'render', wc: '#e3ddd0', trim: '#f4efe2', door: '#4a5873', at: '3A Queens Place', n: 3, chim: [[0.5, 0.5]] },
  rear([-104.9, -80.7, -99.9, -75.6], 4.4, 1, 'flat', '#c9d0d2', '#e3ddd0'),
  { f: [-106, -64.2, -101.7, -60.1], d: 7, s: 1, roof: 'hipF', rc: '#6f83a0', rk: 'iron', wall: 'board', wc: '#dfe0d8', trim: '#f4efe2', door: '#33424a', at: '3 Queens Place', n: 2 },
  { f: [-127.5, -69, -135.5, -77], d: 21, s: 2, eave: 5.6, roof: 'gableF', rc: '#8fa3a8', rk: 'iron', wall: 'brick', wc: '#b08a72', trim: '#5a6268', door: '#3f4a52', at: '2 Queens Place', dn: 'vgdv', up: 'vvvv', dark: '#4a5258' },
  rear([-142.6, -53.7, -146.4, -57.5], 2.8, 1, 'skillion', '#8ea4ad', '#d9d0c0'),
  rear([-141.4, -70.6, -146, -74.8], 4.6, 1, 'flat', '#8f9190', '#d6cfc2'),
  // Little of this one shows under its trees.
  { f: [-147.6, -88, -152.4, -92.4], d: 7, s: 1, roof: 'hip', rc: '#8f989c', rk: 'iron', wall: 'board', wc: '#dcd6c6', trim: '#f4efe2', door: '#3f6357', at: '4 Queens Place', n: 2 },
  rear([-158.7, -101.6, -161.9, -98.4], 7.6, 1, 'flat', '#d3d4cf', '#8b8d8c'),
];

const trees: Part['trees'] = [
  // Behind the shops.
  [-132, -57, 5, 'leafy'], [-128.4, -52, 3.2, 'leafy'], [-124.6, -46.1, 2.2, 'palm'], [-152.4, -55.4, 3.3, 'leafy'], [-122.9, -51, 1.8, 'shrub'], [-134.6, -51.8, 1.8, 'shrub'],
  [-114.6, -51.2, 1.2, 'shrub'],
  // Curtis Road's east side.
  [-170.4, -48.4, 4.2, 'leafy'], [-162.8, -57.6, 2.5, 'magnolia'], [-170, -54.4, 1.8, 'lime'], [-165.6, -53.4, 1.6, 'shrub'], [-181.4, -53.6, 4.2, 'fig'], [-180.8, -68.4, 4.6, 'gum'], [-181, -63.2, 2.6, 'jac'], [-176.8, -61.4, 1.6, 'shrub'],
  [-187.6, -78, 3.8, 'leafy'], [-181.6, -87, 1.9, 'shrub'], [-157, -74.6, 3, 'leafy'], [-148.6, -79.4, 3.3, 'leafy'], [-153.6, -79.8, 1.9, 'autumn'], [-150.4, -70, 1.6, 'shrub'],
  // The big trees at the corner of Campbell Street and Queens Place.
  [-162.8, -87.6, 7, 'fig'], [-156.6, -93.6, 4.6, 'leafy'], [-143.6, -84.4, 5, 'leafy'], [-148, -95.6, 3, 'leafy'], [-163.6, -79.6, 2, 'shrub'],
  [-158.6, -122.4, 4.8, 'jac'], [-163.4, -116.4, 3.4, 'leafy'], [-154.8, -110.6, 2.8, 'jac'], [-146.6, -117.4, 3, 'leafy'], [-141, -122.6, 3, 'leafy'],
  // Gardens between Campbell Street and Queens Place.
  [-103.4, -92.6, 7, 'fig'], [-106.6, -110.6, 6.4, 'leafy'], [-112.2, -86, 2.8, 'palm'], [-121, -103.8, 2.6, 'palm'], [-130, -100.4, 3.1, 'leafy'], [-120.6, -94.2, 3, 'leafy'], [-119, -118.4, 2.6, 'leafy'], [-117.4, -106.4, 1.6, 'shrub'],
  [-108.6, -66.6, 1.7, 'shrub'], [-98.6, -74.8, 2.4, 'leafy'], [-99.2, -58.8, 1.5, 'shrub'], [-96.8, -102.6, 4.6, 'leafy'],
  [-193, -96.4, 2.4, 'palm'], [-188.6, -94.2, 1.9, 'plum'], [-193.8, -92, 2, 'leafy'], [-186.6, -113.6, 2.6, 'leafy'], [-198.6, -111.6, 3, 'leafy'], [-187, -127.4, 2.2, 'leafy'],
];

// ── Up close ────────────────────────────────────────────────────────────────
/** A front on Darling Street from x0 to x1: along it in metres, true heights, and out towards the road. */
const front = (x0: number, x1: number, z = -31.1) => Frame.wall(x0, z, x1, z, 0);
const black = '#2b2d32', white = '#f3f1eb';
/** Glass in a frame, `nx` panes by `ny`, from corner to corner. */
function panes(m: Mesher, f: Frame, x0: number, y0: number, x1: number, y1: number, nx: number, ny: number, c = black, kind: number = M.GLASS, z = 0) {
  m.box(f, x0 - 0.08, y0 - 0.08, z, x1 + 0.08, y1 + 0.08, z + 0.06, c, M.PLAIN, 'b');
  glass(m, f, x0, y0, x1, y1, z + 0.075, kind);
  for (let i = 1; i < nx; i++) { const x = x0 + ((x1 - x0) * i) / nx; m.box(f, x - 0.022, y0, z + 0.07, x + 0.022, y1, z + 0.1, c, M.PLAIN, 'btd'); }
  for (let i = 1; i < ny; i++) { const y = y0 + ((y1 - y0) * i) / ny; m.box(f, x0, y - 0.02, z + 0.07, x1, y + 0.02, z + 0.1, c, M.PLAIN, 'blr'); }
}
/** Steel rods holding an awning up from the wall. */
const stays = (m: Mesher, f: Frame, xs: number[], y: number, out: number, up = 1.7) => { for (const x of xs) m.rod(f.at(x, y, out), f.at(x, y + up, 0.02), 0.022, 0.022, '#dfe0dc', 4); };
/** Clipped greenery along a roof, `y` a true height; `peak` draws it up into conifers. */
function planted({ chunks, leaves, rand }: Brush, x0: number, x1: number, z: number, y: number, h: number, peak: boolean, tones = ['#5d7a4c', '#6f8c55', '#4f6b45']) {
  const n = Math.ceil((x1 - x0) / (peak ? 0.62 : 0.55)), t = tones.map(hex);
  for (let i = 0; i < n; i++) {
    const x = x0 + ((x1 - x0) * (i + 0.5)) / n, H = h * (peak ? 0.86 + rand() * 0.28 : 1), c: V3 = [x, y + H * 0.5, z];
    chunks.at(x, z).blob(c, [0.3, H * 0.5, 0.3], tones[2], i, 0.2, 6, M.HULL);
    leaves.clump(c, [peak ? 0.34 : 0.4, H * 0.54, 0.38], peak ? 20 : 9, 0.38, t, rand, 0.6);
  }
}

/** Things stood out along part of a front. */
const out = (b: Brush, f: Frame, x0: number, x1: number, goods: Goods[], fit?: Fit) => { const p = f.at((x0 + x1) / 2, 0, 0.4); setOut(b.chunks.at(p[0], p[2]), f, x0, x1, { c: black, goods, fit }, { doors: [], clear: [] }, b, chance(f, x0)); };

/** 201: charcoal shops stepping down to the corner, a folded screen of pierced bronze, and the white building above it. */
function no201(b: Brush) {
  const { chunks, signs } = b, wall = '#6d6f7c', m = chunks.at(-104, -31), Z = -31;
  // These fronts stand forward of the plain blocks behind them.
  for (const [x0, x1, z, top] of [[-161.4, -153.4, -31.1, 19], [-153.4, -141.3, -31.1, 17.3], [-141.3, -135, -31.1, 17], [-135, -124.2, -31.1, 15.4], [-124.2, -114, -30.92, 15], [-114, -110.1, -31.7, 14.5], [-110.1, -93.8, Z, 14.9]]) b.solids.push({ p: [[x0, z], [x1, z], [x1, z - 0.6], [x0, z - 0.6]], top });
  // Upper half, W to E: x is measured from the building's west end.
  const f = front(-110.1, -93.8, Z), w = 16.3, step = 6.5;
  m.box(f, 0, 5.4, -0.28, step, 15.55, 0, wall, M.RENDER, 'bd');
  m.box(f, step, 5.4, -0.28, w, 14.95, 0, wall, M.RENDER, 'bd');
  for (const [a, e, y] of [[0, step, 15.55], [step, w, 14.95]]) m.box(f, a - 0.05, y - 0.02, -0.42, e + 0.05, y + 0.12, 0.09, '#575963', M.PLAIN, '');
  for (const [x, y] of [[0.02, 15.6], [step - 0.42, 15.6], [step + 4.2, 15], [w - 0.45, 15]]) m.box(f, x, y, -0.4, x + 0.4, y + 0.36, 0.06, wall, M.RENDER, 'd');
  // The sandstone it stands on shows deeper as the footpath falls away.
  m.box(f, 10.6, 5.3, 0, w + 0.05, 6.72, 0.115, '#d6c0a8', M.STONE, 'bd');
  panes(m, f, 2.25, 8.75, 4.4, 10.1, 3, 2); panes(m, f, 2.25, 8.2, 4.4, 8.68, 3, 1);
  m.poly([f.at(2.27, 8.22, 0.09), f.at(4.38, 8.22, 0.09), f.at(4.38, 8.66, 0.09), f.at(2.27, 8.66, 0.09)], '#c7d3d4', M.PLAIN);
  panes(m, f, 7.05, 7.9, 9.6, 9.65, 4, 2); panes(m, f, 10.65, 6.62, 11.6, 9.55, 1, 3, black, M.SHOP); panes(m, f, 12.8, 7.05, 15.4, 9.65, 3, 3, black, M.SHOP);
  panes(m, f, 2.2, 12.1, 4.25, 13.8, 3, 1);
  panes(m, f, 6.75, 11.95, 7.4, 13.4, 1, 2); panes(m, f, 8.05, 11.95, 8.85, 13.4, 1, 2);
  panes(m, f, 12, 11.6, 13, 13.7, 1, 2); panes(m, f, 13.8, 11.6, 14.8, 13.7, 1, 2);
  stays(m, f, [1.5, 5.9], 11.7, 2.4); stays(m, f, [7.6, 11.4, 15.3], 10.85, 2.4);
  // Lights under the awnings.
  for (const [x, y] of [[2, 11.33], [4.6, 11.33], [8.4, 10.44], [11, 10.44], [13.6, 10.44]]) m.rod(f.at(x, y, 1.5), f.at(x, y + 0.04, 1.5), 0.09, 0.09, '#fff3cf', 7);
  // The agency's name along the awning, and on boards hung beneath it.
  const badge = (g: Frame, x: number, y: number, z: number, W: number, h: number) => {
    m.box(g, x, y, z, x + h * 0.55, y + h, z + 0.02, '#f0a63a', M.PLAIN, 'b'); m.box(g, x + h * 0.55, y, z, x + h * 1.35, y + h, z + 0.02, '#c93a44', M.PLAIN, 'b');
    signs.add(g, x + h * 1.4 + W / 2, y, z + 0.015, W, h, 'LJ Hooker', black, white);
  };
  badge(f, 1.2, 11.38, 2.62, 1.5, 0.29);
  for (const [x, y] of [[-105.4, 10.75], [-99.9, 9.92]]) {
    m.box(Frame.wall(x - 0.05, 0, x + 0.05, 0, 0), 0, y, Z + 0.3, 0.1, y + 0.32, Z + 2.5, black, M.PLAIN);
    for (const g of [Frame.wall(x - 0.05, Z + 0.3, x - 0.05, Z + 2.5, 0), Frame.wall(x + 0.05, Z + 2.5, x + 0.05, Z + 0.3, 0)]) badge(g, 0.25, y + 0.02, 0.005, 1.4, 0.28);
    for (const z of [0.7, 2.1]) m.rod([x, y + 0.32, Z + z], [x, y + 0.7, Z + z], 0.02, 0.02, black, 4);
  }
  // The roof terrace: a clipped hedge, conifers up the hill, and a steel pergola.
  planted(b, -103.2, -94.4, -31.75, 14.75, 0.62, false, ['#93a75a', '#a5b868', '#7f9450']);
  planted(b, -109.7, -104.2, -31.9, 15.2, 1.7, true);
  const roof = 14.1, top = 17;
  for (const x of [-101.6, -97.4]) for (const z of [-36.4, -32.9]) m.box(new Frame(x, 0, z, 1, 0), -0.06, roof, -0.06, 0.06, top, 0.06, '#565861', M.PLAIN, 'td');
  for (let k = 0; k <= 12; k++) { const x = -101.7 + k * 0.36; m.box(new Frame(x, 0, 0, 1, 0), -0.05, top - 0.04, -36.6, 0.05, top + 0.1, -32.7, k % 12 ? '#a7acae' : '#565861', M.PLAIN); }
  for (const z of [-36.5, -32.8]) m.box(new Frame(0, 0, z, 1, 0), -101.75, top - 0.2, -0.06, -97.3, top - 0.04, 0.06, '#565861', M.PLAIN);

  // The screen: four folds of flower-pierced metal in three rows, over random sandstone.
  const P: P2[] = [[-114, -32.45], [-113, -31.95], [-111.95, -31.6], [-110.95, -31.42], [-110.1, -31.35]], s = chunks.at(-113, -31), bronze = '#83775b', lip = 8.2, high = 14.5;
  P.slice(1).forEach(([x, z], i) => {
    const [u, v] = P[i], g = Frame.wall(u, v, x, z, 0), l = Math.hypot(x - u, z - v);
    s.box(g, -0.04, 6.4, -0.35, l + 0.04, lip, 0.16, '#d6c3a0', M.STONE, 'bd');
    for (let k = 0; k < 3; k++) {
      const y0 = lip + 0.04 + ((high - lip) * k) / 3, y1 = lip + ((high - lip) * (k + 1)) / 3;
      s.poly([g.at(0, y0, 0), g.at(l, y0, 0), g.at(l, y1, 0), g.at(0, y1, 0)], i % 2 ? bronze : '#786d53', M.LATTICE, [0, 0, l * 1.25, 0, l * 1.25, (y1 - y0) * 1.25, 0, (y1 - y0) * 1.25]);
      s.box(g, 0, y1 - 0.03, -0.02, l, y1 + 0.03, 0.04, '#6b6149', M.PLAIN, 'b');
    }
    s.box(g, -0.03, lip, -0.03, 0.03, high, 0.05, '#6b6149', M.PLAIN, 'bd');
  });
  // Behind it, shadow; at its foot a black louvre and the fire brigade's pipework.
  s.box(front(-114, -110.1, -33.1), 0, 7, -0.1, 3.9, 14.2, 0, '#4d483f', M.RENDER, 'bd');
  const g = front(-114, -110.1, -31.2);
  s.box(g, 2.95, 7.35, 0, 3.6, 8.02, 0.1, '#26282b', M.PLAIN, 'b');
  for (let k = 0; k < 5; k++) s.box(g, 2.98, 7.4 + k * 0.125, 0.09, 3.57, 7.45 + k * 0.125, 0.13, '#4b4e52', M.PLAIN, 'b');
  for (const [x, c] of [[0.25, '#5f86a8'], [0.5, '#5f86a8'], [0.8, '#a83f3a']] as [number, string][]) s.rod(g.at(x, lip, -0.25), g.at(x, lip + 1.05, -0.25), 0.055, 0.055, c, 6);
  for (const y of [0.4, 0.95]) s.rod(g.at(0.2, lip + y, -0.25), g.at(0.9, lip + y, -0.25), 0.045, 0.045, '#4a5a66', 6);
  for (const y of [0.25, 0.55, 0.85]) s.rod(g.at(0.85, lip + y, -0.2), g.at(0.85, lip + y, -0.02), 0.08, 0.08, '#b8453d', 7);

  // The white building.
  const p = front(-124.2, -114, -30.92), W = 10.2, n = chunks.at(-119, -31), pale = '#f0eeea';
  n.box(p, 0, 7, -0.28, 5.2, 15.3, 0, pale, M.RENDER, 'bd');
  n.box(p, 5.2, 7, -0.28, W, 14.86, 0, pale, M.RENDER, 'bd');
  for (const [a, e, y] of [[0, 5.2, 15.3], [5.2, W, 14.86]]) n.box(p, a - 0.03, y - 0.02, -0.4, e + 0.03, y + 0.06, 0.05, '#dcd9d2', M.PLAIN);
  panes(n, p, 1.4, 9.5, 5.4, 11, 2, 1, black, M.SHOP);
  panes(n, p, 6.05, 8.5, 6.95, 10.9, 1, 1, black, M.SHOP);
  // The way in, set back in shade.
  n.box(p, 7.35, 7.7, 0, 8.85, 10.55, 0.015, '#c9c7c4', M.RENDER, 'b');
  n.box(p, 7.35, 7.7, 0.01, 7.6, 10.55, 0.035, '#b3b1ae', M.PLAIN, 'b');
  n.box(p, 8.05, 9.1, 0.01, 8.2, 9.55, 0.03, black, M.PLAIN, 'b');
  signs.add(p, 9.25, 9.35, 0.012, 0.62, 0.42, '201', pale, '#9a9a98');
  for (const [a, e] of [[0.9, 1.5], [2.7, 3.4]]) panes(n, p, a, 12.1, e, 13.75, 1, 1);
  panes(n, p, 5.3, 12.2, 7, 13.7, 2, 1);
  // The loggia, and the slot beside it.
  for (const [a, e] of [[7.8, 9.35], [9.62, 9.95]]) {
    n.box(p, a, 12.25, 0, e, 13.95, 0.012, '#8d8b8c', M.RENDER, 'b');
    n.box(p, a, 13.6, 0.01, e, 13.95, 0.032, '#6c6a6d', M.RENDER, 'b');
    n.box(p, a - 0.04, 12.13, 0, e + 0.04, 12.25, 0.12, pale, M.PLAIN, 'b');
  }
  panes(n, p, 7.95, 12.32, 8.4, 13.65, 1, 1, black, M.GLASS, 0.01);
  stays(n, p, [1.6, 5, 9.6], 11.38, 1.9);
  signs.add(p, 5.6, 11.13, 2.235, 5.4, 0.25, 'BALMAIN PHYSIO + PILATES', '#33353a', white);
  planted(b, -123.9, -116.6, -31.75, 14.8, 1.75, true);

  // Post box, relay box and parking sign by the kerb.
  const q = chunks.at(-102.4, -28.6), Y = ground(-102.4, -28.6), red = '#c43a36', o = new Frame(-102.4, Y, -28.6, 1, 0);
  q.box(o, -0.27, 0, -0.27, 0.27, 1.12, 0.27, red, M.PLAIN, 'd');
  q.rod(o.at(-0.27, 1.12, 0), o.at(0.27, 1.12, 0), 0.27, 0.27, red, 12);
  for (const e of [-0.274, 0.274]) plate(q, new Frame(...o.at(e, 0, 0), 0, e > 0 ? -1 : 1), Array.from({ length: 9 }, (_, i): P2 => [Math.cos((i * Math.PI) / 8) * 0.27, 1.12 + Math.sin((i * Math.PI) / 8) * 0.27]), -0.01, 0.004, red);
  q.box(o, -0.2, 0.98, -0.3, 0.2, 1.05, -0.26, black, M.PLAIN);
  q.box(o, -0.28, 0.62, -0.28, 0.28, 0.82, 0.28, '#f1efe8', M.PLAIN, 'td');
  q.box(o, -0.3, 0, -0.3, 0.3, 0.1, 0.3, '#8f2b2a', M.PLAIN, 'd');
  const R = new Frame(-101.2, ground(-101.2, -28.6), -28.6, 1, 0);
  q.box(R, -0.34, 0.42, -0.24, 0.34, 1.5, 0.24, '#a9ada9', M.PLAIN); q.box(R, -0.07, -0.1, -0.07, 0.07, 0.42, 0.07, '#8f9490', M.PLAIN, 'td');
  block(b, -102.4, -28.6, 0.3, 0.3, 1.3); block(b, -101.2, -28.6, 0.35, 0.25, 1.4);
  const y = postSign(q, -99.6, -28.4, 2.75);
  for (const e of [0, Math.PI]) signs.add(new Frame(-99.6, y, -28.4, -Math.sin(e + 0.3), Math.cos(e + 0.3)), 0, 2, 0.055, 0.34, 0.62, '2P', '#f4f3ee', '#3f7d55', true);
}

/** 203 and 205: a plain grey front with a glazed roller door, and a small verandah over a many-paned window. */
function grey(b: Brush) {
  const m = b.chunks.at(-129, -31), f = front(-131, -124.35), c = '#74777f';
  m.box(f, 0, 8.4, -0.3, 6.65, 15.4, 0, c, M.RENDER, 'bd');
  m.box(f, -0.04, 15.36, -0.42, 6.7, 15.52, 0.07, '#44464d', M.PLAIN);
  panes(m, f, 1.45, 9.62, 3.85, 11.8, 4, 4, black, M.SHOP);
  m.box(f, 1.3, 11.9, 0, 4, 12.16, 0.12, '#e6e5e0', M.PLAIN, 'b');
  for (const x of [1.25, 3.1]) { panes(m, f, x, 12.75, x + 0.82, 14.45, 2, 4); m.box(f, x - 0.14, 12.55, 0, x + 0.96, 12.67, 0.12, c, M.PLAIN, 'b'); }
  m.box(f, 0.45, 10.9, 0, 0.8, 11.5, 0.12, '#5a5d65', M.PLAIN, 'b');

  const g = front(-135, -131), h = b.chunks.at(-133, -31);
  h.box(g, 0, 9, -0.3, 4, 12.6, 0, '#efece4', M.RENDER, 'bd');
  h.box(g, 0, 12.6, -0.3, 4, 15.3, 0, '#c2c4c4', M.RENDER, 'bd');
  h.box(g, 0, 15.3, -0.34, 4, 16.1, 0.03, '#565a62', M.RENDER, 'd');
  h.box(g, -0.03, 16.06, -0.42, 4.03, 16.2, 0.09, '#474b53', M.PLAIN);
  h.box(g, 0.5, 10.32, 0, 3.6, 10.55, 0.22, black, M.PLAIN, 'b');
  panes(h, g, 0.65, 10.68, 3.45, 12.2, 5, 4, white, M.SHOP, 0.12);
  h.box(g, 0.55, 10.55, 0, 3.55, 12.32, 0.13, white, M.PLAIN, 'b');
  for (const x of [0.9, 2.5]) panes(h, g, x, 12.85, x + 0.72, 14.75, 2, 3, '#4d5157');
  balcony(h, g, [[0.03, 0], [3.97, 0]], { d: 1.35, y: 12.72, iron: '#3b3e44', edge: white, rail: M.BARS, timber: true, post: '#ebe7dd', every: 2, high: 0.92, fascia: 0.22, roof: { c: '#d3ccc0', kind: M.IRON, y: 15.36, drop: 0.55, over: 0.3 } });
}

/** 207: the wine and cheese store, white, under an iron verandah. */
function fieldBlend(b: Brush) {
  const m = b.chunks.at(-138, -31), f = front(-141.3, -135), w = 6.3, c = '#f3f0ea', brown = '#5a3d2f';
  m.box(f, 0, 9, -0.3, w, 17, 0, c, M.RENDER, 'bd');
  m.box(f, -0.03, 16.96, -0.4, w + 0.03, 17.1, 0.07, white, M.PLAIN);
  m.box(f, 0, 16.12, 0, w, 16.2, 0.05, '#e3dfd6', M.PLAIN, 'b');
  panes(m, f, 2, 16.4, 2.5, 16.75, 2, 1, '#6d7074');
  hipOver(m, new Frame(0, 0, 0, 1, 0), [[-140.9, -31.8], [-135.3, -31.8], [-132.2, -39.7], [-136.5, -41]], 16.55, 0.55, 0, '#6b7078', M.IRON, '#e9e6df');
  chimney(m, f, 0.25, -0.75, 15.5, 18.1, '#7b5b49', M.BRICK);
  // Ground floor: an open door, the shop window, and a glass door up a step.
  m.box(f, 0.55, 10.2, 0, 1.45, 12.55, 0.05, black, M.PLAIN, 'b');
  m.box(f, 1.36, 10.35, 0.05, 1.44, 12.4, 0.72, black, M.PLAIN);
  panes(m, f, 1.72, 11, 1.98, 12.5, 1, 1);
  panes(m, f, 2.4, 10.85, 4.5, 12.5, 1, 1, black, M.SHOP);
  b.signs.add(f, 3.45, 11.75, 0.085, 1.5, 0.24, 'FIELD BLEND', '#3c3f42', '#e9e2d2');
  panes(m, f, 4.85, 10.35, 5.5, 12.5, 1, 2, white);
  m.box(f, 4.7, 9.6, 0, 5.65, 10.25, 0.32, '#dcd8ce', M.PLAIN, 'bd');
  for (const x of [1.55, 4]) for (const e of [0, 0.62]) panes(m, f, x + e, 13.3, x + e + 0.5, 15.1, 1, 2, '#8d8880');
  balcony(m, f, [[0.05, 0], [w - 0.05, 0]], { d: 1.5, y: 13.15, iron: white, edge: brown, rail: M.BARS, railc: '#fbf9f3', timber: true, post: white, every: 3.1, high: 0.95, fascia: 0.36, roof: { c: '#f2f0ea', kind: M.IRON, y: 16.05, drop: 0.85, over: 0.35 } });
  m.box(f, 0.05, 15.12, 1.48, w - 0.05, 15.22, 1.6, white, M.PLAIN);
  b.signs.add(f, 3.1, 12.82, 1.545, 3.6, 0.3, 'FIELD BLEND wine & cheese store', brown, '#f3ead6');
  // A table for two, and the board on the footpath.
  cafeTable(b.chunks.at(-138, -30), -137.4, -30.1, { top: '#5b5550', chairs: [0.1, 3.1], tone: '#33343a' });
  out(b, front(-141.3, -135), 0.2, 2.2, ['barrel']);
  const x = -135.3, z = -30, y = ground(x, z), a = b.chunks.at(x, z);
  for (const s of [1, -1]) a.poly((s > 0 ? [[-0.3, 0, 0.26], [0.3, 0, 0.26], [0.3, 0.95, 0.02], [-0.3, 0.95, 0.02]] : [[0.3, 0, -0.26], [-0.3, 0, -0.26], [-0.3, 0.95, -0.02], [0.3, 0.95, -0.02]]).map(([u, v, t]): V3 => [x + u, y + v, z + t]), '#e9e6dd', M.PLAIN);
  b.discs.push([-137.4, -30.1, 0.6], [x, z, 0.3]);
}

/** An iron-topped awning with a deep board along its edge. */
function board(m: Mesher, f: Frame, w: number, y: number, out: number, drop: number, deep: number, c: string, iron: string) {
  lean(m, f, 0.02, w - 0.02, y, out, drop, iron, c);
  m.box(f, 0, y - drop - deep, out - 0.05, w, y - drop + 0.03, out + 0.04, c, M.PLAIN);
  for (const x of [0, w - 0.05]) m.box(f, x, y - drop - deep, 0, x + 0.05, y - drop, out, c, M.PLAIN);
}

/** 209 and 211: two tall rendered fronts over black shop windows. */
function pair(b: Brush) {
  const { signs } = b, m = b.chunks.at(-144, -31), flat = new Frame(0, 0, 0, 1, 0);
  const f = front(-147.1, -141.4), w = 5.7, dark = '#34363c';
  m.box(f, 0, 9.8, -0.3, w, 17.35, 0, '#cfcdc6', M.RENDER, 'bd');
  m.box(f, -0.02, 16.86, -0.36, w + 0.02, 17.3, 0.09, '#3f4248', M.PLAIN);
  m.box(f, -0.04, 17.3, -0.42, w + 0.04, 17.4, 0.13, '#dad8d1', M.PLAIN);
  hipOver(m, flat, [[-146.6, -31.9], [-141.8, -31.9], [-137.2, -40.1], [-140.8, -41.5]], 16.75, 0.6, 0, '#cbdae2', M.IRON, '#e9e6df');
  for (const x of [1.75, 3.65]) { panes(m, f, x, 14.8, x + 0.85, 16.2, 3, 4); m.box(f, x - 0.16, 14.58, 0, x + 1.01, 14.72, 0.14, black, M.PLAIN, 'b'); }
  board(m, f, w, 14.5, 2, 0.5, 0.5, dark, '#6a6e74');
  m.box(f, 0.05, 10, 0, w - 0.05, 14.1, 0.07, dark, M.PLAIN, 'bd');
  for (const [x0, x1] of [[0.4, 2.35], [3.45, 5.3]]) {
    panes(m, f, x0, 11.75, x1, 13.35, 6, 4, dark, M.SHOP, 0.07);
    m.box(f, x0, 11.2, 0.07, x1, 11.6, 0.11, '#232529', M.PLAIN, 'b');
  }
  m.box(f, 2.55, 11.1, 0.07, 3.25, 13.2, 0.12, '#417b73', M.PLAIN, 'b');
  for (const x of [2.62, 2.94]) m.box(f, x, 11.3, 0.12, x + 0.24, 12.3, 0.14, '#336660', M.PLAIN, 'b');
  m.box(f, 2.3, 10.4, 0, 3.5, 11.08, 0.45, '#cbb794', M.STONE, 'bd');
  signs.add(f, 0.72, 13, 0.18, 0.55, 0.26, '209', dark, white);
  out(b, f, 3.6, 5.5, ['pots']); out(b, front(-153.3, -147.15), 0.2, 2.1, ['rack'], 'clothes');

  const g = front(-153.3, -147.15), W = 6.15, h = b.chunks.at(-150, -31), lift = '#dedbd6', ink = '#2c2b33';
  h.box(g, 0, 11, -0.3, W, 18.3, 0, '#cbc8c4', M.RENDER, 'bd');
  h.box(g, -0.03, 17.46, 0, W + 0.03, 17.56, 0.08, lift, M.PLAIN, 'b');
  h.box(g, -0.05, 18.05, -0.4, W + 0.08, 18.32, 0.16, lift, M.PLAIN); h.box(g, -0.08, 18.3, -0.44, W + 0.12, 18.52, 0.25, lift, M.PLAIN);
  hipOver(h, flat, [[-152.8, -31.9], [-147.7, -31.9], [-141, -42.4], [-144.4, -44.4]], 17.6, 0.5, 0, '#f0eee8', M.IRON, '#e9e6df');
  for (const x of [1.15, 3.75]) { panes(h, g, x, 15.75, x + 1.1, 17.25, 4, 4, ink); h.box(g, x - 0.3, 15.42, 0, x + 1.4, 15.54, 0.17, lift, M.PLAIN, 'b'); }
  board(h, g, W, 15.2, 2, 0.35, 0.62, ink, '#a3b4c0');
  signs.add(g, 2.35, 14.32, 2.05, 4.1, 0.46, 'Scottish Cashmere Australia', ink, '#dfe3e4');
  signs.add(g, 5.25, 14.32, 2.05, 1.3, 0.46, 'Gramon', ink, '#e8a9cd');
  h.box(g, 0.05, 11.2, 0, W - 0.05, 14.95, 0.07, '#33343b', M.PLAIN, 'bd');
  panes(h, g, 0.55, 12.75, 2.05, 14.15, 4, 3, ink, M.SHOP, 0.07); panes(h, g, 3.75, 12.7, 5.7, 14.15, 5, 3, ink, M.SHOP, 0.07);
  h.box(g, 2.55, 11.9, 0.07, 3.35, 13.85, 0.12, '#e6b4d0', M.PLAIN, 'b');
  h.box(g, 2.8, 12.35, 0.12, 3.1, 12.42, 0.14, '#4a3a44', M.PLAIN, 'b'); h.blob(g.at(2.95, 13.15, 0.14), [0.06, 0.09, 0.03], '#4a3a44', 1, 0, 6);
  signs.add(g, 2.95, 13.98, 0.13, 0.6, 0.27, '211', '#33343b', white);
}

/** 213–215: the sandstone corner, with a blind niche between its windows. */
function corner(b: Brush) {
  out(b, front(-161.4, -153.4), 4.9, 6.8, ['bench']);
  const { signs } = b, m = b.chunks.at(-157, -31), f = front(-161.4, -153.4), w = 8, stone = '#dcc8ac';
  m.box(f, 0, 11.6, -0.3, w, 19, 0, stone, M.STONE, 'bd');
  m.box(f, -0.08, 18.8, -0.4, w + 0.04, 19.12, 0.15, '#e6d6bd', M.RENDER);
  for (const x of [1.45, 5.55]) { panes(m, f, x, 16.55, x + 1.1, 18.3, 2, 2); m.box(f, x - 0.2, 16.3, 0, x + 1.3, 16.45, 0.16, '#6d5c50', M.PLAIN, 'b'); }
  const niche = (e: number): P2[] => [[4 - 0.32 - e, 16.55], [4 + 0.32 + e, 16.55], ...Array.from({ length: 9 }, (_, i): P2 => { const a = (i * Math.PI) / 8; return [4 + Math.cos(a) * (0.32 + e), 18 + Math.sin(a) * (0.32 + e)]; })];
  plate(m, f, niche(0.12), 0, 0.03, '#e6d6bd', M.RENDER); plate(m, f, niche(0), 0.02, 0.045, '#b89d82', M.RENDER);
  m.box(f, 3.45, 16.32, 0, 4.55, 16.46, 0.16, '#6d5c50', M.PLAIN, 'b');
  // Black shopfront between piers of stone.
  m.box(f, 1, 11.8, 0, 6.9, 15.3, 0.06, black, M.PLAIN, 'bd');
  panes(m, f, 1.2, 13, 2.95, 15.1, 2, 1, black, M.SHOP, 0.06); panes(m, f, 4.85, 13, 6.7, 15.1, 3, 1, black, M.SHOP, 0.06);
  door(m, f, 3.9, 12.45, 0.06, '#3a3b40', black, 1.05);
  const ring = (r: number, z: number, c: string) => m.poly(Array.from({ length: 18 }, (_, i): V3 => f.at(2.08 + Math.cos(i * 0.349) * r, 14 + Math.sin(i * 0.349) * r, z)), c, M.PLAIN);
  ring(0.6, 0.165, '#f1efe8'); ring(0.42, 0.18, '#33353a'); ring(0.36, 0.195, '#e6e8e6');
  signs.add(f, 2.08, 13.86, 0.21, 0.5, 0.28, 'VETS', '#e6e8e6', '#33353a', true);
  signs.add(f, 6, 15.6, 1.92, 2.6, 0.3, 'Darling Street Vets', '#2e2e33', white);
  stays(m, f, [1, 4.2, 7.4], 15.95, 1.7, 1.9);
  // The laundry next door has its name in grey on the white edge of its awning.
  const [ax, az, bx, bz] = LAUNDRY, base = Math.max(...[0, 0.25, 0.5, 0.75, 1].map((t) => { const p = Frame.wall(ax, az, bx, bz, 0).at(t * 10.24, 0, 0.4); return ground(p[0], p[2]); })) + 0.06;
  signs.add(Frame.wall(ax, az, bx, bz, base), 2.6, 3.03, 1.555, 2.6, 0.27, 'Laundry', '#eceae4', '#5a6068');
}

/** The north side, 201 to the roundabout, and Queens Place behind. */
export const NORTH: Part = {
  houses, blocks, trees,
  patches: [
    { k: 'pave', p: [[-117, -27.6], [-133, -28.1], [-152.4, -28.1], [-153.6, -26.2], [-157, -27.2], [-160.6, -28.4], [-163.4, -30.1], [-165.4, -32.4], [-168.6, -36.4], [-172.6, -41.8], [-169.4, -44], [-162, -33.6], [-160, -33], [-117, -33]] },
    { k: 'pave', p: [[-139, -95], [-133.2, -89.4], [-129.4, -93.2], [-135.4, -98.8]] },
  ],
  // Shops stand right on the footpath: no garden fences along their lot lines.
  open: [[[-166, -28], [-92, -28], [-92, -32.6], [-163.4, -32.6]], [[-173.5, -44], [-166.6, -31], [-161, -31], [-162.6, -36.4], [-168.4, -44.4]]],
  *build(b) {
    no201(b); yield;
    grey(b); fieldBlend(b); yield;
    pair(b); corner(b);
  },
};
