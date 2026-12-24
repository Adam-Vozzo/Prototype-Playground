import { strip } from '../land';
import type { P2, Part } from '../section';
import { M } from '../shaders';
import type { House } from '../town';
import { way } from './north-kit';

// The side streets north of Darling Street, out to where the painting ends: Mort, College, Church, Phillip, Short and
// Rowntree Streets. Their roofs and plans are true to life, their fronts mostly a guess.
/** A house on its lot: the lot's front from left to right as seen from the street, how far back it stands, and how much is left free at either end. */
function home([l, r]: [P2, P2], set: number, free: [number, number], d: number, s: number, roof: House['roof'], rc: string, wc: string, more: Partial<House> = {}): House {
  const [u, v] = way(l, r), at = ([x, z]: P2, k: number): P2 => [x + u * k + v * set, z + v * k - u * set];
  return { f: [...at(l, free[0]), ...at(r, -free[1])], d, s, roof, rc, rk: 'iron', wall: 'render', wc, trim: '#f4efe2', ...more };
}
const plain = { plain: true } as const;

// Lot fronts, left to right as seen from the street.
const COL1: [P2, P2] = [[-507.2, -186], [-512, -176.8]], COL3: [P2, P2] = [[-505.2, -189.8], [-507.2, -186]], COL5: [P2, P2] = [[-502.8, -194.4], [-505, -190.2]], COL7: [P2, P2] = [[-498.2, -203.3], [-502.6, -194.7]];
const COL2: [P2, P2] = [[-519.1, -189.8], [-513, -201.5]], COL4: [P2, P2] = [[-513, -201.5], [-510, -207.4]], COL6: [P2, P2] = [[-510, -207.4], [-507.4, -212.4]];
const CH5: [P2, P2] = [[-552.9, -218.3], [-557.6, -209.4]], CH7: [P2, P2] = [[-550.4, -223], [-552.9, -218.3]], CH9: [P2, P2] = [[-548.2, -227.2], [-550.4, -223]], CH11: [P2, P2] = [[-543.5, -236.1], [-548.2, -227.2]];
const CH2: [P2, P2] = [[-573.4, -212], [-569.7, -219]], CH4: [P2, P2] = [[-569.7, -219], [-567.6, -223]], CH6: [P2, P2] = [[-567.6, -223], [-565, -228]], CH8: [P2, P2] = [[-565, -228], [-562.8, -232.1]], CH10: [P2, P2] = [[-562.8, -232.1], [-560.3, -236.9]];
const PH9: [P2, P2] = [[-607.8, -235.1], [-610.3, -229.2]], PH11: [P2, P2] = [[-603.2, -245.6], [-607.8, -235.1]], PH11A: [P2, P2] = [[-599, -255.5], [-603.2, -245.6]];
const PH2: [P2, P2] = [[-622.4, -230.4], [-618, -240.8]], PH6: [P2, P2] = [[-618, -240.8], [-615.8, -245.9]], PH8: [P2, P2] = [[-615.8, -245.9], [-613.6, -250.9]], PH10: [P2, P2] = [[-613.6, -250.9], [-611.5, -255.8]];
const SH1: [P2, P2] = [[-659, -252.8], [-661.7, -244.1]], SH3: [P2, P2] = [[-656, -262.8], [-659, -252.8]], SH2: [P2, P2] = [[-673.4, -241.7], [-671.6, -247.4]], SH6: [P2, P2] = [[-671.6, -247.4], [-670.2, -251.9]], SH8: [P2, P2] = [[-670.2, -251.9], [-667.1, -262.3]], SH10: [P2, P2] = [[-667.1, -262.3], [-665.5, -267.5]];
const RO1: [P2, P2] = [[-708.5, -264], [-711.7, -253.4]], RO3: [P2, P2] = [[-706.8, -269.4], [-708.5, -264]], RO5: [P2, P2] = [[-705.3, -274.2], [-706.8, -269.4]], MO2: [P2, P2] = [[-477.6, -158.8], [-473.3, -167]], MO4: [P2, P2] = [[-473.3, -167], [-468.5, -176.1]];
const slate = '#6b6b71', tile = '#c8694a', grey = '#9ba5ac', pale = '#e3e6e5';

const houses: House[] = [
  home(MO2, 0.4, [0.3, 0.3], 14.5, 2, 'flat', '#a9c0b6', '#dfd8c8', { at: '2 Mort Street', door: '#3f5a55', dn: 'wdw', up: 'www' }),
  home(MO4, 1.4, [0.2, 0.2], 10.2, 2, 'gable', '#b1c3cd', '#e6dfd0', { at: '4 Mort Street', door: '#4a5873', ver: { d: 1.5, c: '#a9bac4', bal: true, lace: true, iron: '#5b666d' }, dn: 'dwwd', up: 'ffff', chim: [[0.5, 0.4]] }), home(MO4, 11.6, [0.4, 3], 7, 1, 'skillion', '#b9c8cf', '#e6dfd0', plain),
  // ── College Street ───────────────────────────────────────────────────────
  home(COL1, 0.7, [0.6, 0.5], 11.6, 2, 'hip', slate, '#a5674f', { at: '1 College Street', rk: 'slate', wall: 'brick', door: '#3f4a44', dn: 'w.d.w', up: 'w.w.w', chim: [[0.2, 0.4], [0.8, 0.6]] }), home(COL1, 12.3, [1.2, 0.8], 4.6, 1, 'skillion', pale, '#ddd5c6', plain),
  home(COL3, 1.6, [0.05, 0.05], 13.5, 2, 'gable', '#a0bad2', '#dfe3e4', { at: '3 College Street', door: '#33435f', ver: { d: 1.4, c: '#8fa9c2', bal: true, lace: true, iron: '#4a5873' }, dn: 'dw', up: 'ff', chim: [[0.95, 0.3]] }),
  home(COL5, 1.6, [0.05, 0.05], 12.6, 2, 'gable', '#aab3b6', '#d9c7a8', { at: '5 College Street', door: '#6f3f3c', ver: { d: 1.4, c: '#8d9599', bal: true, lace: true, iron: '#5f5751' }, dn: 'dw', up: 'ff', chim: [[0.95, 0.3]] }),
  home(COL7, 1.5, [0.4, 0.4], 11, 1, 'hip', pale, '#e9dfcb', { at: '7 College Street', wall: 'board', door: '#3f6357', eave: 3.8, ver: { d: 1.6, c: '#d3d8d7' }, dn: 'wwdww', chim: [[0.3, 0.5]] }),
  home(COL2, 1, [1.7, 1.3], 7.6, 2, 'hip', '#a3adb3', '#ddd6c6', { at: '2 College Street', door: '#3f4a52', ver: { d: 1.5, c: '#8d989f', bal: true, lace: true, iron: '#59636a' }, dn: 'w.d.w', up: 'f.f.f', chim: [[0.12, 0.5]] }), home(COL2, 8.6, [1.4, 1.2], 11.4, 1, 'flat', '#eceae5', '#e3dfd5', { ...plain, eave: 4 }),
  home(COL4, 1.2, [0.3, 0.3], 9.6, 1, 'hipF', '#6d6865', '#b0614a', { at: '4 College Street', rk: 'tile', wall: 'brick', door: '#33424a', eave: 3.7, ver: { d: 1.4, c: '#8a8580' }, dn: 'Wd' }), home(COL4, 10.8, [0.6, 0.8], 6, 1, 'skillion', grey, '#ddd5c6', plain),
  home(COL6, 1.8, [0.1, 0.1], 11.5, 1, 'hipF', '#b7bfc1', '#e3dccd', { at: '6 College Street', door: '#4a3d38', eave: 3.8, ver: { d: 1.4, c: '#a5aeb1' }, dn: 'wd' }),
  // ── Church Street ────────────────────────────────────────────────────────
  home(CH5, 1.6, [0.3, 0.3], 21, 2, 'gableF', '#9aa9b6', '#e9e6dd', { at: '5 Church Street', door: '#4b4f55', trim: '#5c6168', pitch: 0.22, dn: 'g.dv', up: 'v.vv', dark: '#5c6168', solar: true }),
  home(CH7, 1.4, [0.05, 0.05], 11, 2, 'gable', '#b3a48f', '#d8c3a2', { at: '7 Church Street', door: '#5b3a34', ver: { d: 1.4, c: '#9a8b78', bal: true, lace: true, iron: '#6d5b4a' }, dn: 'wd', up: 'ff', chim: [[0.05, 0.4]] }), home(CH9, 1.4, [0.05, 0.05], 11, 2, 'gable', '#c2c9cb', '#c9d2d0', { at: '9 Church Street', door: '#33424a', ver: { d: 1.4, c: '#a9b1b3', bal: true, lace: true, iron: '#4b5b60' }, dn: 'wd', up: 'ff', chim: [[0.05, 0.4]] }),
  home(CH11, 2, [0.8, 1], 11, 1, 'hip', '#a9b1b3', '#e6dcc4', { at: '11A Church Street', wall: 'board', door: '#3f6357', eave: 3.8, ver: { d: 1.6, c: '#8f989b' }, dn: 'w.d.w' }),
  // The navy house with a white balcony, just past the breeze blocks.
  home(CH2, 0.9, [0.4, 0.1], 9.6, 2, 'hipF', '#86a2c6', '#566179', { at: '2 Church Street', trim: '#f1efe8', door: '#e6e3da', deck: { d: 1.2, c: '#f1efe8', rail: 'bars', railc: '#f1efe8' }, dn: 'w.dw', up: 'f.f' }), home(CH2, 10.6, [0.3, 0.2], 10.4, 1, 'gableF', '#6b80b4', '#c9ccd2', { ...plain, eave: 4.6, solar: true }),
  home(CH4, 0.9, [0.05, 0.05], 9.4, 2, 'gable', '#9db9d2', '#b98d6d', { at: '4 Church Street', door: '#4a3d38', ver: { d: 1.4, c: '#8c7768', bal: true, lace: true, iron: '#7a6455' }, dn: 'wd', up: 'ff' }), home(CH6, 0.9, [0.05, 0.3], 9.4, 2, 'gable', '#c3d3db', '#ece9e0', { at: '6 Church Street', door: '#4a5873', ver: { d: 1.4, c: '#cfd6d8', bal: true, lace: true }, dn: 'wd', up: 'ff', chim: [[0.95, 0.4]] }),
  home([CH4[0], CH6[1]], 10.4, [0.6, 0.7], 9.6, 1, 'gableF', '#cdb48b', '#d9cbb0', { ...plain, eave: 4.4, pitch: 0.2, solar: true }),
  home([CH8[0], CH10[1]], 1.2, [0.2, 0.3], 9, 2, 'hip', '#bcc8ce', '#dcd6c8', { at: '8–10 Church Street', door: '#3f4a52', ver: { d: 1.4, c: '#a3b0b6', bal: true, lace: true, iron: '#5a656b' }, dn: 'wddw', up: 'ffff', chim: [[0.5, 0.5]] }), home([CH8[0], CH10[1]], 10.2, [0.5, 0.6], 7, 1, 'skillion', '#cbd4d8', '#ddd6c8', plain),
  // ── Phillip Street ───────────────────────────────────────────────────────
  home(PH9, 0.6, [0.3, 0.3], 17.5, 1, 'gableF', '#eae8e1', '#e6d3a3', { at: '9 Phillip Street', door: '#5b3a34', eave: 4.6, pitch: 0.3, dn: 'g.dw', dark: '#8a7a64' }),
  home(PH11, 1.2, [0.5, 0.6], 15.5, 1, 'gable', '#63666c', '#d3d0c6', { at: '11 Phillip Street', wall: 'board', door: '#33424a', eave: 3.8, pitch: 0.42, ver: { d: 1.6, c: '#7a7e84' }, dn: 'ww.d.ww', solar: true }),
  home(PH11A, 1, [0.4, 0.5], 8.6, 2, 'gable', '#c2b37b', '#ded2b4', { at: '11A Phillip Street', door: '#3f6357', ver: { d: 1.5, c: '#b3a56f', bal: true, lace: true, iron: '#6d6549' }, dn: 'dwwd', up: 'ffff', chim: [[0.5, 0.4]] }), home(PH11A, 9.8, [0.8, 1.6], 7, 1, 'skillion', '#bfb98f', '#ded2b4', plain),
  home(PH2, 0.9, [0.6, 0.1], 8.6, 2, 'hip', '#7f90a5', '#e3dccd', { at: '2–4 Phillip Street', door: '#33435f', ver: { d: 1.4, c: '#6f8096', bal: true, lace: true, iron: '#4a5873' }, dn: 'wddw', up: 'ffff', chim: [[0.5, 0.5], [0.05, 0.4]] }), home(PH2, 9.6, [0.9, 5.4], 7.4, 1, 'skillion', '#b3b6b4', '#ddd6c8', plain), home(PH2, 9.6, [6, 0.6], 7.4, 1, 'skillion', '#8492a3', '#d6d0c4', plain),
  home(PH6, 0.9, [0.05, 0.05], 9, 2, 'gable', '#66625f', '#cfc4b0', { at: '6 Phillip Street', door: '#4a3d38', ver: { d: 1.4, c: '#7d7873', bal: true, lace: true, iron: '#5a514a' }, dn: 'wd', up: 'ff', dorm: 1 }), home(PH6, 10, [0.6, 0.6], 6.4, 1, 'skillion', '#d3c79f', '#d9d0bf', plain),
  home(PH8, 0.9, [0.05, 0.05], 9, 2, 'gable', '#879d9f', '#c3cfca', { at: '8 Phillip Street', door: '#3f5a55', ver: { d: 1.4, c: '#7a9092', bal: true, lace: true, iron: '#4f6466' }, dn: 'wd', up: 'ff', dorm: 1, chim: [[0.05, 0.4]] }), home(PH8, 10, [0.6, 0.6], 6.4, 1, 'skillion', '#93a6a6', '#d3d5cc', plain),
  home(PH10, 0.9, [0.05, 0.05], 9, 2, 'gable', '#8f979e', '#e6dcc8', { at: '10 Phillip Street', door: '#6f3f3c', ver: { d: 1.4, c: '#8a9298', bal: true, lace: true, iron: '#5b6368' }, dn: 'wd', up: 'ff', dorm: 1 }), home(PH10, 10, [0.6, 0.6], 6.4, 1, 'skillion', '#aeb5b8', '#ddd6c8', plain),
  // ── Short Street ─────────────────────────────────────────────────────────
  home(SH1, 1.4, [0.3, 0.4], 15, 2, 'flat', '#f0efea', '#eeece6', { at: '1 Short Street', trim: '#5c6168', door: '#8a5a3c', dark: '#5c6168', dn: 'g.dv', up: 'v.vv', par: 0.4 }), home(SH3, 1.6, [0.4, 0.4], 12.5, 2, 'hipF', '#868d95', '#c9ccca', { at: '3 Short Street', door: '#33424a', ver: { d: 1.5, c: '#767d85', bal: true, iron: '#5b6167' }, dn: 'wwd', up: 'fff', solar: true }),
  home(SH2, 1.2, [0.4, 0.1], 13.4, 2, 'gable', '#aab5bc', '#e6e1d3', { at: '2 Short Street', door: '#4a5a58', ver: { d: 1.4, c: '#9aa6ae', bal: true, lace: true, iron: '#5b666d' }, dn: 'wd', up: 'ff', chim: [[0.05, 0.4]] }), home(SH6, 1.2, [0.05, 0.05], 14.4, 1, 'gable', '#a3a9aa', '#cfd5ce', { at: '6 Short Street', door: '#6f3f3c', eave: 3.9, ver: { d: 1.5, c: '#8d9496' }, dn: 'wd' }),
  home(SH8, 2.6, [0.4, 0.4], 9.8, 1, 'hip', tile, '#a5604a', { at: '8 Short Street', rk: 'tile', wall: 'brick', door: '#3f4a44', eave: 3.8, ver: { d: 2.2, c: '#c9c0ae', flat: true }, dn: 'W.d.W', chim: [[0.3, 0.4], [0.75, 0.6]] }), home(SH8, 12.4, [0.6, 0.8], 6, 1, 'flat', '#eeece6', '#e3dfd5', plain),
  home(SH10, 1.4, [0.1, 0.1], 11, 1, 'hipF', '#aab2b6', '#dfd6c4', { at: '10 Short Street', door: '#33435f', eave: 3.8, ver: { d: 1.4, c: '#98a1a6' }, dn: 'wd', chim: [[0.95, 0.5]] }),
  // ── Rowntree Street ──────────────────────────────────────────────────────
  home(RO1, 3.4, [1.4, 1.8], 14.5, 1, 'gableF', '#8d969d', '#e3dccd', { at: '1 Rowntree Street', wall: 'board', door: '#3f6357', eave: 3.9, pitch: 0.5, ver: { d: 1.6, c: '#7f888f' }, dn: 'w.dw', solar: true }),
  home(RO3, 1.6, [0.05, 0.05], 7, 2, 'gable', '#ecebe6', '#ddd5c6', { at: '3 Rowntree Street', door: '#5b3a34', ver: { d: 1.4, c: '#d6d8d6', bal: true, lace: true, iron: '#59636a' }, dn: 'wd', up: 'ff' }), home(RO3, 8.6, [0.3, 0.3], 8, 1, 'gableF', '#5f656e', '#d3d0c6', { ...plain, eave: 4 }),
  home(RO5, 1.6, [0.05, 0.05], 14, 2, 'gable', '#eae9e4', '#cfd8dc', { at: '5 Rowntree Street', door: '#33435f', ver: { d: 1.4, c: '#d6d8d6', bal: true, lace: true, iron: '#4a5873' }, dn: 'wd', up: 'ff' }),
];

const trees: Part['trees'] = [
  // Yards between Mort and College Streets.
  [-491, -168.6, 2.3, 'leafy'], [-486.4, -186.6, 2.6, 'leafy'], [-497, -164.6, 1.5, 'shrub'], [-489, -166.2, 1.3, 'shrub'], [-484.6, -181, 1.7, 'leafy'],
  // College Street's own trees, and the paved garden behind 311.
  [-503.6, -194.8, 2.4, 'leafy', -504.8, -195.2], [-509.2, -209.4, 2.2, 'leafy', -508.6, -208.8], [-499.6, -203.4, 1.8, 'leafy', -500.3, -203.6], [-535.4, -189.6, 1.8, 'magnolia'], [-531, -187.4, 1.4, 'shrub'], [-537, -186.4, 1.3, 'shrub'], [-546, -198, 2.4, 'plum'], [-541.6, -196.2, 1.6, 'shrub'], [-526.4, -205, 2.2, 'leafy'], [-521, -204.2, 1.7, 'shrub'], [-531.4, -204.8, 1.6, 'lime'],
  // Between Church and Phillip Streets.
  [-587.2, -236, 3.1, 'leafy'], [-590.4, -225.6, 2.4, 'leafy'], [-588.6, -217.6, 1.8, 'shrub'], [-583.2, -242.4, 2.4, 'leafy'], [-586.6, -248.4, 2.4, 'lime'], [-594, -229.4, 1.4, 'shrub'], [-550.2, -228, 1.9, 'leafy', -549.7, -227.6], [-561, -239.4, 1.8, 'leafy', -561.2, -238.8],
  // The palms and dark trees behind Phillip Street.
  [-641.6, -243.6, 2.8, 'palm'], [-640.2, -250.8, 2.8, 'palm'], [-637.8, -256.8, 2.6, 'palm'], [-642.6, -247.4, 2.3, 'leafy'], [-635.4, -246.4, 1.9, 'leafy'], [-640.6, -258.4, 2.3, 'leafy'], [-612.4, -254, 2.2, 'leafy', -610.6, -253.2], [-617.6, -236.6, 1.6, 'shrub'], [-646.6, -245.6, 1.8, 'shrub'],
  // Short and Rowntree Streets.
  [-660.2, -248.2, 2.2, 'magnolia', -659.6, -248.6], [-688.6, -252.4, 2, 'leafy'], [-690.4, -259, 2.7, 'leafy'], [-689, -265.4, 2.9, 'leafy'], [-692, -270, 2, 'shrub'], [-710.8, -262, 3.4, 'leafy', -709.6, -261.6], [-711.6, -256.4, 3.2, 'gum', -710, -256.2], [-706.6, -270.4, 1.8, 'leafy'],
];

export const BACKS: Part = {
  houses, trees,
  patches: [
    // Parking behind the shops, reached from the side streets.
    { k: 'pave', p: [[-519.3, -189.6], [-521.9, -184.6], [-532, -190], [-540.6, -195.2], [-538.6, -199.4]] }, { k: 'pave', p: [[-512, -176.8], [-514.2, -172.6], [-505.6, -167.8], [-499.7, -170.4]] },
    { k: 'pave', p: [[-661.7, -244.1], [-659, -235.4], [-650.6, -233], [-645.4, -238.6]] }, { k: 'pave', p: [[-592.9, -221.5], [-589.6, -227.7], [-607.8, -235.1], [-610.3, -229.2]] }, { k: 'pave', p: [[-673.4, -241.7], [-674.6, -237.8], [-684, -240.6], [-682.8, -244.6]] },
    { k: 'pave', p: [[-711.7, -253.4], [-712.8, -250.1], [-692.4, -243.6], [-691.4, -247.2]] },
  ],
  open: [
    [[-509, -178], [-515.4, -172], [-506, -167], [-499, -170.8]], [[-517.6, -190.4], [-523, -183.2], [-541.4, -194.6], [-538.4, -200.4]], [[-663, -245], [-660, -234.6], [-644, -231], [-644, -240]], [[-591, -219.6], [-588.4, -228.4], [-608.4, -236.4], [-611.4, -228.4]], [[-672, -242.6], [-673.6, -236.6], [-685, -240], [-683.6, -245.4]],
    [[-713.4, -254.2], [-713.8, -249.2], [-691.6, -242.6], [-690.4, -248]],
    // Where a lot line runs along the face of a wall.
    [[-517.9, -218.5], [-514.5, -218.5], [-514.5, -215.1], [-517.9, -215.1]], [[-514.1, -216.6], [-510.7, -216.6], [-510.7, -213.2], [-514.1, -213.2]], [[-505.3, -190.6], [-501.9, -190.6], [-501.9, -187.2], [-505.3, -187.2]], [[-504.1, -196.9], [-500.7, -196.9], [-500.7, -193.5], [-504.1, -193.5]], [[-668.7, -264.5], [-665.3, -264.5], [-665.3, -261.1], [-668.7, -261.1]],
  ],
  // Cars that live off the street.
  cars: [[-508.4, -172.2, 27, '#eceae5', 'wagon'], [-657.9, -239.8, 18, '#dfe1e2', 'wagon'], [-678.4, -240.6, 16, '#efede8', 'van']],
  build({ chunks }) {
    // A round terrace of red brick in the garden behind 311.
    const m = chunks.at(-539, -190), P = (r: number, k: number): P2 => [-539 + Math.cos(k * 0.5236) * r, -190.4 + Math.sin(k * 0.5236) * r];
    for (let k = 0; k < 6; k++) strip(m, ...P(2.5, k), ...P(2.5, k + 6), 1.35, '#b06a50', M.BRICK, 0.03);
  },
};
