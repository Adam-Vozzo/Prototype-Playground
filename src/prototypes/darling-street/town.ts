/**
 * The survey: everything within about 100 m of 200 Darling Street, Balmain, traced
 * from 6 cm NSW Spatial Services aerial imagery over the state cadastre.
 *
 * Coordinates are metres from 200 Darling Street: x east, z south. A building is given by the
 * line of its front wall, from left to right as you face it from the street, and its depth back
 * from there. Heights come from LiDAR and shadows. Fronts along Darling Street between Queens Place and
 * the Watch House, and around the block through Stephen, Gladstone and Ann Streets, were checked against
 * the owner's screen recording of street-level imagery (a `special`, or a `dn`/`up` pattern of openings);
 * the rest are informed guesses. See tools/darling-street/README.md.
 */
export type Roof = 'gable' | 'gableF' | 'hip' | 'hipF' | 'skillion' | 'flat';
export type Wall = 'render' | 'brick' | 'board' | 'stone';
export type RoofKind = 'iron' | 'tile' | 'slate' | 'flat';

export interface House {
  /** Front wall, left end then right end, facing it from the street. */
  f: [number, number, number, number];
  /** Depth back from the front wall. */
  d: number;
  /** Storeys, or an explicit wall height in metres when above 5. */
  s: number;
  roof: Roof;
  rc: string;
  rk: RoofKind;
  wall: Wall;
  wc: string;
  trim?: string;
  door?: string;
  /** Street address, for the "you are at" label. */
  at?: string;
  sign?: string;
  /** Shopfront windows on the ground floor. */
  shop?: string;
  /** Street awning: depth in metres, colour, optional stripes. */
  awn?: { d: number; c: string; stripe?: string; side?: 'l' | 'r' };
  /** Verandah over the ground floor; `bal` makes it a two-storey balcony with iron lace. */
  ver?: { d: number; c: string; bal?: boolean; lace?: boolean; iron?: string; wing?: string; blind?: string; slats?: string };
  /** Parapet height above the eaves, and the crest in the middle of it. */
  par?: number;
  ped?: 'arch' | 'tri' | 'curl';
  wing?: string;
  /** Exact openings, one letter per bay: see `bays` in kit.ts. `dn` is the ground floor, `up` the floor above. */
  dn?: string;
  up?: string;
  /** Distance along the front of an arched doorway. */
  arch?: number;
  /** Colour of dark joinery: shutters, garage doors, French doors. */
  dark?: string;
  /** Front corner cut off at 45 degrees: positive for the right-hand one, negative for the left. */
  cut?: number;
  /** Floor level in metres above 200 Darling Street, and wall height, where they aren't the usual ones. */
  floor?: number;
  eave?: number;
  /** Paint on the side walls, left then right. */
  sc?: [string?, string?];
  /** Rows of parallel gables behind a shaped front. */
  folds?: number;
  dorm?: number;
  /** Chimneys as [across 0..1, back 0..1]. */
  chim?: [number, number][];
  /** Windows across the front; 0 for blank. */
  n?: number;
  solar?: boolean;
  /** No front detail: rear wings and sheds. */
  plain?: boolean;
  modern?: boolean;
  special?: Special;
}
/** Buildings with a front of their own. The first four are in buildings.ts, the rest in fronts.ts. */
export type Special = 'watchhouse' | 'cottage177' | 'postoffice' | 'warehouse'
  | 'papajoe' | 'porch' | 'redrow' | 'cafe' | 'splay' | 'scroll' | 'glazed' | 'leanto' | 'halfround' | 'darkglass' | 'arches'
  | 'garages' | 'boarded' | 'pacific' | 'terrace' | 'trellis' | 'barn' | 'lane' | 'clad' | 'carport' | 'twin' | 'piers';

const C = {
  white: '#efebe0', cream: '#eadfc4', grey: '#a9b1b3', pale: '#cfd5d3', slate: '#565c66', dark: '#4a4a4e', charcoal: '#3f4248',
  blue: '#7d93ad', navy: '#4a5873', teal: '#8aa39c', green: '#3f6357', sage: '#b9c6ae', rust: '#a5583c', red: '#a8463c', orange: '#cf7446',
  terra: '#d98a5e', brown: '#7d6455', sand: '#e3cf9e', iron: '#b9bfbe', butter: '#ecd9a0', blush: '#e4bfa9', sky: '#b9ccd3', mint: '#c3d5c4',
  brick: '#b0614a', darkbrick: '#8f5344', stone: '#d9b985', lilac: '#c9c2d0', ochre: '#d6a862', putty: '#d8cdb9',
};

export const HOUSES: House[] = [
  // ── Darling Street, south side, east of Ann Street ───────────────────────
  { f: [14.3, -17.3, 7.4, -16.9], d: 10.6, s: 2, roof: 'hip', rc: '#5b6672', rk: 'iron', wall: 'render', wc: '#e6d8bd', trim: '#4a5058', door: '#3b4047', at: '196 Darling Street', sign: 'Papa Joe & Co', special: 'papajoe', chim: [[0.85, 0.5]] },
  { f: [14.7, -6.7, 7.8, -6.3], d: 8, s: 2, roof: 'hipF', rc: '#5b6672', rk: 'iron', wall: 'render', wc: '#e6d8bd', trim: '#4a5058', plain: true },
  { f: [7.3, -13.9, 2.3, -13.6], d: 8.3, s: 2, roof: 'gable', rc: C.grey, rk: 'iron', wall: 'render', wc: '#d8cba9', trim: '#e9e2d2', door: '#3c4246', at: '198 Darling Street', ver: { d: 1.4, c: '#8d9294', bal: true, lace: true, iron: '#4b5153' }, par: 0.75, ped: 'arch', dn: 'ds', up: 'f', dark: '#3f464a', chim: [[0.97, 0.25], [0.97, 0.8]] },
  { f: [7.3, -5.4, 3.8, -5.2], d: 7, s: 1, roof: 'skillion', rc: C.white, rk: 'iron', wall: 'render', wc: '#d8cba9', plain: true },
  { f: [2.2, -13.9, -2.8, -13.7], d: 8.6, s: 2, roof: 'gable', rc: C.white, rk: 'iron', wall: 'render', wc: '#f4ebd6', trim: '#faf3e2', door: '#3d4348', at: '200 Darling Street', ver: { d: 1.4, c: '#b9bfc0', bal: true, lace: true, iron: '#7d8488' }, par: 0.75, ped: 'tri', dn: 'Wd', up: 'ww', chim: [[0.03, 0.75]] },
  { f: [1.7, -5.2, -1.6, -5], d: 5, s: 2, roof: 'skillion', rc: C.white, rk: 'iron', wall: 'render', wc: C.white, plain: true },
  { f: [1.8, -0.2, -1.4, 0], d: 6.6, s: 1, roof: 'skillion', rc: C.iron, rk: 'iron', wall: 'board', wc: C.white, plain: true },
  { f: [-2.9, -13.6, -7.9, -13.3], d: 8.6, s: 2, roof: 'gable', rc: C.white, rk: 'iron', wall: 'render', wc: '#6e4844', trim: '#f1ece2', door: '#3a2f30', at: '202 Darling Street', ver: { d: 1.4, c: '#a7adae', bal: true, lace: true, iron: '#54474a', wing: '#efeae0', blind: '#574b4c' }, par: 0.75, ped: 'arch', wing: '#8d5a4c', dn: 'dw', up: 'ww', chim: [[0.97, 0.3], [0.97, 0.75]] },
  { f: [-2.5, -5, -6.2, -4.8], d: 4.8, s: 2, roof: 'skillion', rc: C.white, rk: 'iron', wall: 'render', wc: '#e6ddd2', plain: true },
  { f: [-8, -13.6, -12.9, -13.3], d: 9, s: 2, roof: 'gable', rc: C.white, rk: 'iron', wall: 'render', wc: '#edeadf', trim: '#f8f2e4', door: '#2f3f60', at: '204 Darling Street', solar: true, ver: { d: 1.5, c: '#9aa6b0', bal: true, lace: true, iron: '#34456a' }, par: 0.7, ped: 'curl', dn: 'dw', up: 'ff', dark: '#3a4a6d' },
  { f: [-7.5, -3.6, -12.3, -3.4], d: 4.6, s: 1, roof: 'skillion', rc: C.white, rk: 'iron', wall: 'render', wc: '#edeadf', solar: true, plain: true },
  { f: [-13.3, -14.2, -27, -13.7], d: 8.2, s: 2, roof: 'gable', rc: C.red, rk: 'iron', wall: 'render', wc: '#e2cfa4', trim: '#4a5054', door: '#3d2f2e', at: '206–208 Darling Street', sign: 'Ryokan Gojyuan', special: 'redrow', chim: [[0.02, 0.66], [0.34, 0.66], [0.98, 0.5]] },
  { f: [-12.4, -7.2, -17.2, -7], d: 8.2, s: 1, roof: 'skillion', rc: C.terra, rk: 'tile', wall: 'render', wc: C.butter, plain: true },
  { f: [-20.8, -6.4, -26.2, -6.1], d: 5.6, s: 1, roof: 'skillion', rc: C.red, rk: 'iron', wall: 'render', wc: C.butter, plain: true },
  { f: [-18.6, -1.2, -21.2, -1.1], d: 11, s: 1, roof: 'gableF', rc: C.dark, rk: 'iron', wall: 'board', wc: C.putty, plain: true },
  { f: [-27.2, -14.6, -32.3, -14.3], d: 10.8, s: 2, roof: 'skillion', rc: C.iron, rk: 'iron', wall: 'render', wc: '#e9e4d6', trim: '#f2f1ec', door: '#3a4044', at: '210 Darling Street', par: 0.9, dn: 'dbd', up: 'ww', dark: '#454b50' },
  { f: [-32.7, -15.9, -41, -15.55], d: 11.8, s: 2, roof: 'hip', rc: C.dark, rk: 'tile', wall: 'render', wc: '#d9cda9', trim: '#463d39', door: '#33302f', at: '212 Darling Street', sign: 'Ciao Thyme', special: 'cafe', cut: 1.6 },
  // ── Darling Street, south side, west of Ann Street ───────────────────────
  { f: [-52, -13.7, -60.5, -13.23], d: 8.4, s: 2, roof: 'hip', rc: C.orange, rk: 'tile', wall: 'render', wc: '#efe8d6', trim: '#f3f0e8', door: '#26282c', at: '214 Darling Street', special: 'splay', cut: -1.9 },
  { f: [-60.5, -13.23, -66.5, -12.9], d: 8.6, s: 2, roof: 'gableF', rc: C.orange, rk: 'tile', wall: 'render', wc: '#f3ecdb', trim: '#f8f6f0', door: '#32363b', at: '214 Darling Street', special: 'scroll' },
  { f: [-51.6, 1.2, -51.9, -5], d: 5.8, s: 2, roof: 'gableF', rc: C.pale, rk: 'iron', wall: 'render', wc: '#dccdab', trim: '#4a4d50', door: '#4a4743', plain: true, dn: 'b.', up: 'ww', arch: 5.4, eave: 5.6 },
  { f: [-51.4, 9.8, -51.6, 1.3], d: 5.8, s: 1, roof: 'skillion', rc: C.charcoal, rk: 'iron', wall: 'render', wc: '#dccdab', trim: '#cbbd9c', door: '#3a3c40', plain: true, dn: 'gdb', dark: '#6d7884' },
  { f: [-61.2, -4.5, -66, -4.3], d: 8.5, s: 1, roof: 'skillion', rc: C.charcoal, rk: 'iron', wall: 'render', wc: '#e2ddcf', plain: true },
  { f: [-67, -12.6, -73.2, -12.3], d: 8.3, s: 2, eave: 4.5, roof: 'gableF', rc: '#8b8a86', rk: 'iron', wall: 'board', wc: '#e0cda2', trim: '#5d4a3c', door: '#4a382e', at: '216 Darling Street', special: 'porch' },
  { f: [-73.8, -13.7, -80.8, -13.4], d: 20.6, s: 2, roof: 'hipF', rc: '#d9cc9c', rk: 'iron', wall: 'render', wc: '#ece9e0', trim: '#5a6066', door: '#3e4448', at: '218 Darling Street', awn: { d: 1.8, c: '#55595e' }, chim: [[0.8, 0.2]], n: 2 },
  { f: [-81.4, -14, -87.8, -13.7], d: 16.4, s: 2, roof: 'skillion', rc: C.white, rk: 'iron', wall: 'render', wc: C.white, trim: '#8f9ca3', door: '#5a6a72', at: '220 Darling Street', shop: '#5a6a72', par: 1.1, awn: { d: 0.9, c: C.white }, n: 3 },
  { f: [-89.3, -13.6, -98.4, -13.1], d: 13, s: 2, roof: 'hip', rc: C.green, rk: 'iron', wall: 'render', wc: C.cream, trim: C.green, door: C.green, at: '222 Darling Street', sign: 'McGrath', shop: C.green, awn: { d: 1.2, c: C.green }, n: 4 },
  { f: [-100.2, -12.2, -109.8, -11.7], d: 9.2, s: 1, roof: 'hip', rc: '#b3a197', rk: 'iron', wall: 'brick', wc: C.brick, trim: C.cream, door: '#54443c', at: '224 Darling Street', sign: 'Aroma Ki', shop: '#54443c', awn: { d: 1.5, c: C.pale }, chim: [[0.72, 0.5]], n: 4 },
  { f: [-100.6, -3, -104, -2.8], d: 5, s: 1, roof: 'gableF', rc: C.iron, rk: 'iron', wall: 'brick', wc: C.brick, plain: true },
  // ── Darling Street, south side, east of Stephen Street ───────────────────
  { f: [40.2, -15.5, 30.1, -15], d: 29.8, s: 3, eave: 8, roof: 'hipF', rc: '#b4553f', rk: 'tile', wall: 'brick', wc: '#b85c42', trim: '#ece7da', door: '#4a3630', at: '190–194 Darling Street', special: 'garages' },
  { f: [53.8, -16.9, 43.3, -16.4], d: 8, s: 2, roof: 'flat', rc: C.white, rk: 'flat', wall: 'render', wc: '#e2d2ab', trim: '#cbb98f', door: '#3d3431', at: '188–190 Darling Street', special: 'boarded', eave: 5.9 },
  { f: [53.6, -8.4, 43.9, -8], d: 7.8, s: 1, roof: 'flat', rc: C.white, rk: 'flat', wall: 'render', wc: C.white, plain: true },
  { f: [58, -20.2, 53.9, -19.95], d: 8.6, s: 1, roof: 'gable', rc: '#6b7278', rk: 'iron', wall: 'board', wc: '#5c646b', trim: '#f2f0ea', door: '#33383d', at: '188A Darling Street', ver: { d: 1.3, c: '#7a8187', slats: '#e9e6dc' }, dn: 'dw' },
  { f: [64.2, -18.7, 58.8, -18.4], d: 8.3, s: 2, roof: 'gable', rc: C.orange, rk: 'tile', wall: 'render', wc: '#ecdfc0', trim: '#f7f2e4', door: '#546b5c', at: '186 Darling Street', dn: 'dA', up: 'AA', sc: [undefined, '#dc9a92'], chim: [[0.98, 0.45]] },
  { f: [69.6, -18.9, 64.2, -18.7], d: 8.3, s: 2, roof: 'gable', rc: C.orange, rk: 'tile', wall: 'render', wc: C.lilac, trim: C.white, door: '#5a4a6b', at: '184 Darling Street', ver: { d: 2, c: C.slate, bal: true, lace: true }, chim: [[0.02, 0.45]], n: 2 },
  { f: [64.2, -10.4, 60.5, -10.2], d: 4.6, s: 1, roof: 'skillion', rc: C.red, rk: 'iron', wall: 'render', wc: C.blush, plain: true },
  { f: [68.6, -10.6, 64.4, -10.4], d: 4.4, s: 1, roof: 'flat', rc: C.white, rk: 'flat', wall: 'render', wc: C.lilac, plain: true },
  { f: [75.3, -19.3, 69.9, -19], d: 8.3, s: 2, roof: 'gable', rc: C.charcoal, rk: 'tile', wall: 'render', wc: C.white, trim: '#2f3436', door: '#23282b', at: '182 Darling Street', ver: { d: 1.7, c: C.white, bal: true, lace: true }, chim: [[0.02, 0.5], [0.98, 0.5]], par: 0, n: 2 },
  { f: [74, -11, 70.3, -10.8], d: 4.2, s: 1, roof: 'skillion', rc: C.sand, rk: 'iron', wall: 'render', wc: C.white, plain: true },
  { f: [89.6, -20.3, 77, -19.3], d: 36, s: 5.6, roof: 'gableF', rc: C.slate, rk: 'iron', wall: 'brick', wc: C.darkbrick, trim: '#ddd6c4', door: '#556069', at: '180 Darling Street', sign: 'Bannerworks', special: 'warehouse', par: 0.6, n: 3 },
  { f: [97, -21, 91, -20.7], d: 19.4, s: 2, roof: 'gableF', rc: C.white, rk: 'iron', wall: 'render', wc: C.cream, trim: C.white, door: '#4a6a80', at: '178 Darling Street', ver: { d: 1.7, c: C.white, bal: true, lace: true }, solar: false, n: 2 },
  { f: [101.9, -21.1, 97.2, -20.9], d: 12, s: 2, roof: 'gable', rc: C.white, rk: 'iron', wall: 'render', wc: C.cream, trim: C.white, door: '#4a6a80', at: '176 Darling Street', ver: { d: 1.7, c: C.white, bal: true, lace: true }, n: 2 },
  { f: [106.9, -21.7, 102.1, -21.4], d: 15.2, s: 2, roof: 'gable', rc: C.navy, rk: 'iron', wall: 'board', wc: C.sky, trim: C.white, door: '#33466b', at: '174 Darling Street', n: 2 },
  { f: [113.7, -23.2, 108, -22.9], d: 14, s: 2, roof: 'hipF', rc: C.white, rk: 'iron', wall: 'render', wc: C.putty, trim: C.white, door: '#66504a', at: '172 Darling Street', n: 2 },
  // ── Darling Street, north side ───────────────────────────────────────────
  { f: [-66.4, -31.2, -60.8, -31], d: 12.6, s: 2, roof: 'gable', rc: C.charcoal, rk: 'iron', wall: 'render', wc: '#777c82', trim: '#2f3338', door: '#2f3338', at: '193 Darling Street', special: 'darkglass' },
  { f: [-59.5, -32, -51, -31.7], d: 11, s: 2, roof: 'gableF', folds: 2, rc: C.teal, rk: 'iron', wall: 'render', wc: '#b9bdbf', trim: '#33383e', door: '#33383e', at: '193 Darling Street', special: 'halfround', solar: true },
  { f: [-58.8, -43, -50.5, -42.8], d: 6, s: 2, roof: 'gableF', rc: C.teal, rk: 'iron', wall: 'render', wc: '#a9adb0', plain: true },
  { f: [-49.2, -32, -43.3, -31.8], d: 11.6, s: 2, roof: 'gableF', rc: C.teal, rk: 'iron', wall: 'render', wc: '#a7b1b8', trim: '#3c4248', door: '#3c4248', at: '193 Darling Street', special: 'glazed', solar: true },
  { f: [-43.3, -32.4, -41, -32.3], d: 9, s: 1, roof: 'skillion', rc: '#67727b', rk: 'iron', wall: 'board', wc: '#a7b1b8', special: 'leanto' },
  { f: [-34.3, -30.3, -25.75, -30.6], d: 11.3, s: 2, eave: 7.3, roof: 'hip', rc: C.dark, rk: 'slate', wall: 'stone', wc: C.stone, trim: C.cream, door: '#2f4a94', at: '191 Darling Street', special: 'arches', sc: ['#d8d6cd', '#d8d6cd'], chim: [[0.12, 0.28], [0.12, 0.72], [0.88, 0.28], [0.88, 0.8]] },
  { f: [-25.7, -30.6, -23, -30.7], d: 11.2, s: 2, eave: 7.2, roof: 'skillion', rc: C.white, rk: 'iron', wall: 'render', wc: '#d8d6cd', trim: '#5b5450', plain: true, dn: 'p', up: 'w' },
  { f: [-26, -32.5, -23.4, -32.4], d: 9.6, s: 1, roof: 'skillion', rc: C.white, rk: 'iron', wall: 'board', wc: C.cream, plain: true },
  { f: [-39.4, -45.2, -32.8, -50.8], d: 4.6, s: 1, roof: 'hip', rc: C.white, rk: 'iron', wall: 'board', wc: C.white, plain: true },
  { f: [52.3, -35.3, 58.1, -41.4], d: 8.2, s: 2, floor: -3.6, eave: 7.2, roof: 'hip', rc: C.dark, rk: 'slate', wall: 'stone', wc: '#cbb48b', trim: '#ecd48a', door: '#2f3a38', at: 'the Watch House, 179 Darling Street', special: 'watchhouse', n: 3 },
  { f: [58.15, -41.45, 59.8, -43.2], d: 7, s: 1, floor: -3.6, eave: 3.3, roof: 'flat', rc: '#c9a08c', rk: 'flat', wall: 'render', wc: '#e6dcc6', plain: true, dn: '.' },
  { f: [41.4, -45.8, 44.6, -42.6], d: 9, s: 1, eave: 3, roof: 'hip', rc: C.dark, rk: 'slate', wall: 'stone', wc: '#cfb88f', plain: true, dn: '.' },
  { f: [66.4, -36.2, 73.4, -36.5], d: 4.4, s: 1, roof: 'hip', rc: '#8a8177', rk: 'tile', wall: 'stone', wc: C.stone, trim: C.white, door: '#4a3130', at: '177 Darling Street', special: 'cottage177', n: 2 },
  { f: [61.4, -42, 70.8, -42.4], d: 4.4, s: 1, roof: 'skillion', rc: C.white, rk: 'iron', wall: 'board', wc: C.cream, plain: true },
  { f: [80, -36.8, 88.6, -37.2], d: 7.4, s: 1, roof: 'hip', rc: C.slate, rk: 'slate', wall: 'render', wc: C.putty, trim: C.white, door: '#3f5a6b', at: '171 Darling Street', n: 3 },
  { f: [73.2, -45.4, 78.8, -40], d: 8, s: 2, roof: 'hip', rc: C.slate, rk: 'slate', wall: 'render', wc: C.sky, plain: true },
  // ── Colgate Avenue ───────────────────────────────────────────────────────
  { f: [14.9, -49.7, 22.6, -57.2], d: 16.6, s: 2, roof: 'gable', rc: C.white, rk: 'iron', wall: 'render', wc: C.white, trim: '#6f7d80', door: '#8c5b3c', at: '2 Colgate Avenue', modern: true, solar: true, n: 3 },
  { f: [-2.2, -62.3, 2.3, -66.6], d: 6.4, s: 1, roof: 'flat', rc: C.white, rk: 'flat', wall: 'render', wc: C.white, plain: true },
  { f: [2, -67.8, 5.2, -71], d: 4.8, s: 1, roof: 'flat', rc: C.white, rk: 'flat', wall: 'render', wc: C.white, plain: true },
  { f: [20, -63.6, 25.6, -69], d: 13, s: 2, roof: 'gableF', rc: C.brown, rk: 'tile', wall: 'brick', wc: C.darkbrick, trim: C.cream, door: '#3a4a44', at: '2A Colgate Avenue', solar: true, n: 2 },
  { f: [27.4, -65.4, 31, -68.9], d: 5, s: 2, roof: 'flat', rc: C.brown, rk: 'flat', wall: 'brick', wc: C.darkbrick, trim: C.cream, door: '#5a3a30', at: '4 Colgate Avenue', n: 2 },
  { f: [23.4, -69.4, 26.7, -72.6], d: 11.4, s: 1, roof: 'gableF', rc: C.white, rk: 'iron', wall: 'render', wc: C.white, plain: true },
  { f: [32.8, -67.6, 36.7, -71.6], d: 12, s: 1, roof: 'gableF', rc: C.blue, rk: 'iron', wall: 'board', wc: C.pale, trim: C.white, door: '#4d6980', at: '4A Colgate Avenue', n: 2 },
  { f: [38.6, -61.6, 43, -65.6], d: 6.6, s: 1, roof: 'skillion', rc: C.teal, rk: 'iron', wall: 'board', wc: C.sage, plain: true },
  { f: [41.2, -67.9, 45.8, -72.2], d: 13.6, s: 1, roof: 'gableF', rc: C.brown, rk: 'tile', wall: 'brick', wc: C.brick, trim: C.cream, door: '#3f5a50', at: '6 Colgate Avenue', solar: true, n: 2 },
  { f: [53.2, -79, 60.3, -85.4], d: 11.6, s: 2, roof: 'hip', rc: C.orange, rk: 'tile', wall: 'brick', wc: C.brick, trim: C.cream, door: '#55423a', at: '6A Colgate Avenue', n: 3 },
  { f: [59.4, -87.5, 65.4, -92.6], d: 10.4, s: 2, roof: 'hip', rc: '#a8775c', rk: 'tile', wall: 'brick', wc: C.darkbrick, trim: C.cream, door: '#55423a', at: '8A Colgate Avenue', n: 3 },
  { f: [68.6, -95.5, 75.4, -101.6], d: 12, s: 2, roof: 'hip', rc: '#b17f60', rk: 'tile', wall: 'brick', wc: C.brick, trim: C.cream, door: '#55423a', at: '10 Colgate Avenue', n: 3 },
  { f: [52.2, -64.2, 46.3, -58.6], d: 11.6, s: 1, roof: 'flat', rc: C.white, rk: 'flat', wall: 'render', wc: C.pale, trim: '#6f7d80', door: '#9b5b3e', at: '1 Colgate Avenue', modern: true, n: 2 },
  { f: [62.4, -70.3, 56.3, -65.2], d: 14, s: 2, roof: 'gable', rc: C.blue, rk: 'iron', wall: 'render', wc: C.sky, trim: C.white, door: '#47586a', at: '3 Colgate Avenue', n: 3 },
  { f: [71.3, -78, 63, -69.8], d: 12.6, s: 3, roof: 'flat', rc: C.pale, rk: 'flat', wall: 'render', wc: C.white, trim: '#77858a', door: '#7a8a8f', at: '3A Colgate Avenue', modern: true, ver: { d: 1.4, c: C.white, bal: true }, n: 3 },
  { f: [80, -86.7, 71.3, -78], d: 14.4, s: 3, roof: 'flat', rc: C.white, rk: 'flat', wall: 'render', wc: '#e8e2d3', trim: '#77858a', door: '#7a8a8f', at: '3A Colgate Avenue', modern: true, ver: { d: 1.4, c: C.white, bal: true }, n: 3 },
  { f: [89.4, -96, 80, -86.7], d: 14.4, s: 3, roof: 'flat', rc: C.pale, rk: 'flat', wall: 'render', wc: C.white, trim: '#77858a', door: '#7a8a8f', at: '3A Colgate Avenue', modern: true, ver: { d: 1.4, c: C.white, bal: true }, n: 3 },
  { f: [94.4, -100.6, 89.4, -96], d: 12, s: 2, roof: 'flat', rc: C.white, rk: 'flat', wall: 'render', wc: '#e8e2d3', trim: '#77858a', door: '#7a8a8f', modern: true, n: 2 },
  { f: [92.2, -64.3, 81, -54], d: 9.4, s: 2, roof: 'flat', rc: C.white, rk: 'flat', wall: 'render', wc: C.white, trim: '#77858a', door: '#7a8a8f', modern: true, n: 4 },
  // ── Duncan Street ────────────────────────────────────────────────────────
  { f: [23.9, -104.8, 29.4, -100.2], d: 13.6, s: 2, roof: 'gableF', rc: C.white, rk: 'iron', wall: 'render', wc: C.white, trim: '#6f7d80', door: '#41586b', at: '2 Duncan Street', n: 2 },
  { f: [33.1, -101.6, 41.2, -94.2], d: 16.6, s: 1, roof: 'gableF', rc: C.orange, rk: 'tile', wall: 'brick', wc: C.brick, trim: C.cream, door: '#3a5048', at: '4 Duncan Street', ver: { d: 1.5, c: C.iron }, n: 3 },
  { f: [38.9, -89.8, 41.2, -87.6], d: 6, s: 1, roof: 'flat', rc: C.sage, rk: 'iron', wall: 'board', wc: C.sage, plain: true },
  // ── Waterview Street and Queens Place ────────────────────────────────────
  { f: [-97, -53.7, -90.1, -47.3], d: 9.2, s: 2, roof: 'hip', rc: C.grey, rk: 'iron', wall: 'stone', wc: '#cdc3a8', trim: '#e9e3d2', door: '#b5202c', at: 'the Old Post Office, 1 Queens Place', special: 'postoffice', par: 0.7, n: 3 },
  { f: [-85.9, -56.4, -75, -66.4], d: 7.4, s: 1, roof: 'gable', rc: C.teal, rk: 'iron', wall: 'render', wc: C.cream, trim: C.white, door: '#3f5a50', at: '2–4 Waterview Street', chim: [[0.5, 0.5]], n: 4 },
  { f: [-89.6, -62, -85.4, -66.1], d: 6.4, s: 1, roof: 'skillion', rc: C.slate, rk: 'iron', wall: 'render', wc: C.pale, plain: true },
  { f: [-85, -66.9, -81.4, -70.4], d: 7, s: 1, roof: 'hip', rc: C.teal, rk: 'iron', wall: 'render', wc: C.cream, plain: true },
  { f: [-75.3, -69, -71.3, -73.7], d: 13, s: 2, roof: 'hipF', rc: C.slate, rk: 'iron', wall: 'board', wc: C.butter, trim: C.white, door: '#5a4a44', at: '6 Waterview Street', n: 2 },
  { f: [-73.6, -76.1, -68.9, -80.7], d: 18.6, s: 2, roof: 'gableF', rc: C.white, rk: 'iron', wall: 'render', wc: C.white, trim: '#5f6b6f', door: '#8c5b3c', at: '8 Waterview Street', modern: true, solar: true, n: 2 },
  { f: [-66.2, -82.3, -60, -87.8], d: 15.6, s: 2, roof: 'gable', rc: C.pale, rk: 'iron', wall: 'board', wc: C.sky, trim: C.white, door: '#384f63', at: '10–12 Waterview Street', n: 3 },
  { f: [-54.5, -88.1, -49, -93.6], d: 11.4, s: 2, roof: 'hip', rc: C.grey, rk: 'iron', wall: 'board', wc: C.white, trim: '#6b7d86', door: '#7a3b36', at: '14 Waterview Street', ver: { d: 1.4, c: C.grey }, chim: [[0.2, 0.6]], n: 2 },
  { f: [-50.3, -97.1, -43.9, -103.5], d: 12.6, s: 1, roof: 'gable', rc: C.pale, rk: 'iron', wall: 'board', wc: C.mint, trim: C.white, door: '#4f665a', at: '16–18 Waterview Street', n: 3 },
  { f: [-38.7, -98.6, -33.4, -103.6], d: 8, s: 1, roof: 'gable', rc: C.rust, rk: 'iron', wall: 'board', wc: C.putty, trim: C.white, door: '#5b3a34', at: '20–22 Waterview Street', n: 2 },
  { f: [-31.3, -105.4, -25, -111.4], d: 8, s: 2, roof: 'flat', rc: C.white, rk: 'flat', wall: 'render', wc: C.white, trim: '#6f7d80', door: '#6f7d80', at: '24 Waterview Street', modern: true, n: 2 },
  { f: [-68.6, -57.1, -75.8, -50.4], d: 4.2, s: 1, roof: 'gable', rc: C.white, rk: 'iron', wall: 'board', wc: C.cream, trim: C.white, door: '#5a6a72', at: '3 Waterview Street', n: 3 },
  { f: [-62.3, -63.2, -68.4, -57.3], d: 7, s: 1, roof: 'gable', rc: C.orange, rk: 'tile', wall: 'board', wc: C.butter, trim: C.white, door: '#5a6a72', at: '3 Waterview Street', n: 2 },
  { f: [-64.7, -53.4, -69.2, -48.6], d: 5.6, s: 1, roof: 'gable', rc: C.red, rk: 'iron', wall: 'board', wc: C.cream, plain: true },
  { f: [-57, -59.6, -62.8, -53.4], d: 3.8, s: 1, roof: 'skillion', rc: C.pale, rk: 'iron', wall: 'board', wc: C.cream, plain: true },
  { f: [-55.6, -71, -61.4, -65.2], d: 7.2, s: 1, roof: 'flat', rc: C.pale, rk: 'flat', wall: 'render', wc: C.pale, trim: C.slate, door: '#c79550', at: '5 Waterview Street', modern: true, n: 2 },
  { f: [-18.2, -105.2, -22.9, -100.5], d: 14.4, s: 1, roof: 'gable', rc: C.pale, rk: 'iron', wall: 'board', wc: C.sky, trim: C.white, door: '#354c60', at: '21–23 Waterview Street', n: 2 },
  { f: [-6.8, -109.3, -13.2, -103.2], d: 15, s: 2, roof: 'gable', rc: C.grey, rk: 'iron', wall: 'render', wc: C.pale, trim: C.slate, door: '#6a4a3a', at: '25 Waterview Street', solar: true, n: 3 },
  { f: [15.2, -89.3, 21.5, -95.4], d: 4.4, s: 1, roof: 'gable', rc: C.white, rk: 'iron', wall: 'board', wc: C.white, plain: true },
  // ── Ann Street ───────────────────────────────────────────────────────────
  { f: [-51.1, 18.9, -51.5, 10.4], d: 10, s: 1, eave: 3.9, floor: 6.7, roof: 'gable', rc: C.pale, rk: 'iron', wall: 'render', wc: '#e9ece5', trim: '#c9d8c8', door: '#8fae9a', at: '1 Ann Street', special: 'twin' },
  { f: [-50.6, 27, -51, 19], d: 12, s: 1, eave: 3.9, floor: 7.5, roof: 'gable', rc: C.pale, rk: 'iron', wall: 'render', wc: '#7b8188', trim: '#f3f1ea', door: '#7a2f38', at: '3 Ann Street', special: 'twin' },
  { f: [-50.3, 54.6, -50.8, 48.6], d: 9.6, s: 1, roof: 'gable', rc: C.white, rk: 'iron', wall: 'board', wc: C.sky, trim: C.white, door: '#5a4a6b', at: '7 Ann Street', ver: { d: 1.2, c: C.white }, n: 2 },
  { f: [-49.4, 61.9, -49.7, 57], d: 13, s: 1, roof: 'gable', rc: C.sage, rk: 'iron', wall: 'board', wc: C.cream, trim: C.sage, door: '#5b6b4a', at: '9 Ann Street', ver: { d: 1.2, c: C.sage }, n: 2 },
  { f: [-48.3, 69.6, -48.8, 62.5], d: 9.6, s: 2, roof: 'gable', rc: C.pale, rk: 'iron', wall: 'render', wc: C.butter, trim: C.white, door: '#76403a', at: '11 Ann Street', ver: { d: 1.3, c: C.grey, bal: true, lace: true }, chim: [[0.02, 0.5]], n: 2 },
  { f: [-47.9, 77, -48.3, 69.6], d: 9.6, s: 2, roof: 'gable', rc: C.pale, rk: 'iron', wall: 'render', wc: C.blush, trim: C.white, door: '#38536a', at: '13 Ann Street', ver: { d: 1.3, c: C.grey, bal: true, lace: true }, n: 2 },
  { f: [-59, 78, -59.4, 63], d: 4.6, s: 1, roof: 'skillion', rc: C.pale, rk: 'iron', wall: 'render', wc: C.butter, plain: true },
  { f: [-47.9, 89, -48.4, 79], d: 10, s: 1, roof: 'hip', rc: C.slate, rk: 'slate', wall: 'brick', wc: C.brick, trim: C.cream, door: '#2f4a44', at: '15 Ann Street', solar: true, ver: { d: 1.4, c: C.slate }, n: 3 },
  { f: [-47.3, 96.5, -47.7, 90], d: 14.6, s: 2, roof: 'gable', rc: C.pale, rk: 'iron', wall: 'render', wc: C.mint, trim: C.white, door: '#4f665a', at: '17 Ann Street', ver: { d: 1.3, c: C.pale, bal: true, lace: true }, n: 2 },
  { f: [-46.9, 104, -47.3, 96.5], d: 14.6, s: 2, roof: 'gable', rc: C.pale, rk: 'iron', wall: 'render', wc: C.cream, trim: C.white, door: '#5a4a44', at: '19 Ann Street', ver: { d: 1.3, c: C.pale, bal: true, lace: true }, n: 2 },
  { f: [-38.9, 6.8, -38.4, 16.2], d: 5, s: 2, roof: 'hip', rc: C.red, rk: 'tile', wall: 'render', wc: '#eeece4', trim: '#f8f6ef', door: '#8e2f33', at: '2–4 Ann Street', dn: 'wdwdw', up: 'wwww' },
  { f: [-39.4, -3, -39.2, 2.2], d: 3.6, s: 1, roof: 'skillion', rc: C.iron, rk: 'iron', wall: 'render', wc: '#e4d8bb', trim: '#d3c6a6', plain: true, dn: 'g.', dark: '#7d848a' },
  { f: [-38.9, 2.9, -38.7, 6.2], d: 5, s: 1, roof: 'gableF', rc: C.white, rk: 'iron', wall: 'board', wc: '#f0eee6', trim: '#f8f6ef', door: '#7b2a30', ver: { d: 0.8, c: '#6f9a9c' }, dn: 'dw' },
  { f: [-33.9, 6.9, -33.4, 16], d: 5, s: 1, roof: 'skillion', rc: C.grey, rk: 'iron', wall: 'render', wc: '#eeece4', plain: true },
  { f: [-37.5, 16.8, -36.9, 24], d: 9.8, s: 1, roof: 'hip', rc: '#5c4a40', rk: 'tile', wall: 'render', wc: '#a3907a', trim: '#6b6258', door: '#4a4b50', at: '6 Ann Street', dn: 'wd' },
  { f: [-37.4, 40.1, -36.9, 45.3], d: 10.4, s: 1, roof: 'hipF', rc: C.red, rk: 'tile', wall: 'brick', wc: C.brick, trim: C.cream, door: '#2f4a44', at: '10 Ann Street', n: 2 },
  { f: [-34.9, 45.9, -34.6, 50.5], d: 8.6, s: 2, roof: 'gable', rc: C.grey, rk: 'iron', wall: 'render', wc: C.cream, trim: C.white, door: '#38536a', at: '12 Ann Street', ver: { d: 1.4, c: C.white, bal: true, lace: true }, n: 2 },
  { f: [-34.6, 50.5, -34.3, 55.2], d: 8.6, s: 2, roof: 'gable', rc: C.grey, rk: 'iron', wall: 'render', wc: C.sky, trim: C.white, door: '#76403a', at: '14 Ann Street', ver: { d: 1.4, c: C.white, bal: true, lace: true }, n: 2 },
  { f: [-34.3, 55.2, -34, 60.2], d: 8.6, s: 2, roof: 'gable', rc: C.white, rk: 'iron', wall: 'render', wc: C.white, trim: C.white, door: '#2f4a44', at: '16 Ann Street', ver: { d: 1.4, c: C.white, bal: true, lace: true }, n: 2 },
  { f: [-26, 46.4, -25.5, 60], d: 5, s: 1, roof: 'skillion', rc: C.white, rk: 'iron', wall: 'render', wc: C.white, plain: true },
  { f: [-34.4, 61.1, -34.2, 64.9], d: 8.8, s: 2, roof: 'gable', rc: C.white, rk: 'iron', wall: 'render', wc: C.blush, trim: C.white, door: '#4a5873', at: '18 Ann Street', ver: { d: 1.3, c: C.white, bal: true, lace: true }, n: 2 },
  { f: [-34.2, 64.9, -34, 68.7], d: 8.8, s: 2, roof: 'gable', rc: C.pale, rk: 'iron', wall: 'render', wc: C.cream, trim: C.white, door: '#5b7b6f', at: '20 Ann Street', ver: { d: 1.3, c: C.pale, bal: true, lace: true }, n: 2 },
  { f: [-34, 68.7, -33.8, 72.4], d: 8.8, s: 2, roof: 'gable', rc: C.pale, rk: 'iron', wall: 'render', wc: C.mint, trim: C.white, door: '#7b2f2b', at: '22 Ann Street', ver: { d: 1.3, c: C.pale, bal: true, lace: true }, n: 2 },
  { f: [-33.8, 72.4, -33.6, 76.2], d: 8.8, s: 2, roof: 'gable', rc: C.charcoal, rk: 'iron', wall: 'render', wc: C.sky, trim: C.white, door: '#23282b', at: '24 Ann Street', ver: { d: 1.3, c: C.white, bal: true, lace: true }, n: 2 },
  { f: [-25, 61.5, -24.4, 75.6], d: 7.4, s: 1, roof: 'skillion', rc: C.grey, rk: 'iron', wall: 'render', wc: C.white, plain: true },
  { f: [-34.2, 76.8, -33.8, 84.4], d: 11.2, s: 1, roof: 'gable', rc: C.grey, rk: 'iron', wall: 'board', wc: C.white, trim: '#7f8f96', door: '#4a5873', at: '26 Ann Street', ver: { d: 1.2, c: C.white }, n: 2 },
  { f: [-33.8, 84.4, -33.5, 91], d: 11.2, s: 1, roof: 'gable', rc: C.grey, rk: 'iron', wall: 'board', wc: C.butter, trim: C.white, door: '#546b5c', at: '28 Ann Street', ver: { d: 1.2, c: C.white }, n: 2 },
  { f: [-33.4, 92, -33, 99.6], d: 7.8, s: 1, roof: 'gable', rc: C.grey, rk: 'iron', wall: 'board', wc: C.sage, trim: C.white, door: '#a34b3a', at: '30 Ann Street', ver: { d: 1.2, c: '#f4f2ea' }, n: 2 },
  { f: [-32.9, 100.8, -32.5, 108.4], d: 9, s: 1, roof: 'hip', rc: C.grey, rk: 'iron', wall: 'brick', wc: C.brick, trim: C.cream, door: '#3a5048', at: '32 Ann Street', n: 2 },
  // ── Gladstone Street, north side ─────────────────────────────────────────
  { f: [-108.6, 27.4, -101, 27], d: 12, s: 1, roof: 'hip', rc: C.grey, rk: 'iron', wall: 'board', wc: C.cream, trim: C.white, door: '#5b6b4a', at: '19 Gladstone Street', ver: { d: 1.2, c: '#efe6c0' }, n: 2 },
  { f: [-98, 28.3, -93.3, 28], d: 15.6, s: 2, roof: 'gable', rc: C.white, rk: 'iron', wall: 'render', wc: C.pale, trim: C.white, door: '#46555c', at: '17 Gladstone Street', n: 2 },
  { f: [-93.3, 28, -88.2, 27.8], d: 15.6, s: 2, roof: 'gable', rc: C.iron, rk: 'iron', wall: 'render', wc: C.cream, trim: C.white, door: '#76403a', at: '15 Gladstone Street', dorm: 1, n: 2 },
  { f: [-87.3, 27.7, -81, 27.3], d: 16.4, s: 1, roof: 'gable', rc: C.grey, rk: 'iron', wall: 'board', wc: C.sky, trim: C.white, door: '#38536a', at: '13 Gladstone Street', n: 2 },
  { f: [-72.6, 27.2, -65.3, 26.9], d: 13.8, s: 1, roof: 'gableF', rc: C.white, rk: 'iron', wall: 'board', wc: C.white, trim: '#7f8f96', door: '#546b5c', at: '9 Gladstone Street', n: 2 },
  { f: [-25.1, 23.2, -15.7, 22.8], d: 12.4, s: 1, eave: 5.2, roof: 'skillion', rc: C.navy, rk: 'iron', wall: 'render', wc: '#e3d8bd', trim: C.white, door: '#efe6cf', solar: true, special: 'clad' },
  { f: [-15.5, 22.8, -12.1, 22.6], d: 7.8, s: 1, roof: 'flat', rc: C.cream, rk: 'flat', wall: 'render', wc: C.cream, plain: true },
  { f: [-10.5, 15.2, -8, 15.1], d: 5.6, s: 1, roof: 'gableF', rc: C.grey, rk: 'iron', wall: 'board', wc: C.grey, plain: true },
  { f: [-11.6, 23.4, -6.2, 23.1], d: 4.6, s: 1, roof: 'flat', rc: C.white, rk: 'iron', wall: 'board', wc: '#eeece5', special: 'carport' },
  { f: [45.9, 20.3, 53.6, 20], d: 11.8, s: 1, roof: 'gableF', rc: C.red, rk: 'iron', wall: 'board', wc: C.cream, trim: C.white, door: '#7b2f2b', at: '7 Gladstone Street', n: 2 },
  { f: [55.4, 19.6, 59.6, 19.4], d: 12.2, s: 1, roof: 'hipF', rc: C.white, rk: 'iron', wall: 'board', wc: C.sky, trim: C.white, door: '#5a4a6b', at: '5 Gladstone Street', n: 1 },
  { f: [61.3, 17.8, 66.9, 17.5], d: 14.6, s: 1, roof: 'hip', rc: C.pale, rk: 'iron', wall: 'board', wc: C.mint, trim: C.white, door: '#4f665a', at: '3 Gladstone Street', ver: { d: 1.5, c: C.sage }, n: 2 },
  { f: [66.9, 17.5, 72.5, 17.2], d: 14.6, s: 1, roof: 'hip', rc: C.pale, rk: 'iron', wall: 'board', wc: C.white, trim: C.white, door: '#a34b3a', at: '1 Gladstone Street', ver: { d: 1.5, c: C.white }, n: 2 },
  { f: [74, 19, 76.9, 18.9], d: 11.4, s: 1, roof: 'flat', rc: C.sand, rk: 'flat', wall: 'render', wc: C.sand, plain: true },
  // ── Gladstone Street, south side ─────────────────────────────────────────
  { f: [-49.7, 34.8, -81.7, 35.8], d: 10.2, s: 3, floor: 6.5, roof: 'hip', rc: '#6a4a3d', rk: 'tile', wall: 'brick', wc: '#cf8c6c', trim: C.cream, door: '#4a3a34', at: '20–26 Gladstone Street', special: 'piers' },
  { f: [-16.2, 31.6, -24.1, 31.9], d: 4.6, s: 1, roof: 'hip', rc: '#b5aa9a', rk: 'iron', wall: 'board', wc: '#bfc0c1', trim: '#f4f2ec', door: '#a5272f', at: '18 Gladstone Street', ver: { d: 1.15, c: '#b5aa9a', iron: '#4f5458' }, dn: 'wdw' },
  { f: [-11.9, 30, -15.9, 30.2], d: 5.4, s: 1, roof: 'skillion', rc: '#7d5a48', rk: 'tile', wall: 'render', wc: '#c0c0bf', trim: '#8b8d90', plain: true, dn: '..' },
  { f: [-25.4, 30.9, -31.4, 31.2], d: 3.2, s: 1, roof: 'skillion', rc: '#8b8a86', rk: 'iron', wall: 'board', wc: '#d5d6d6', plain: true, dn: '...' },
  { f: [-16.6, 36.5, -23.2, 36.8], d: 4.6, s: 1, roof: 'skillion', rc: C.brown, rk: 'iron', wall: 'board', wc: '#bfc0c1', plain: true },
  { f: [-2, 28.9, -8.7, 29.2], d: 8.6, s: 2, eave: 5.9, roof: 'gableF', rc: '#4b5154', rk: 'iron', wall: 'board', wc: '#d8e2d8', trim: '#eef0ea', door: '#39403f', at: '16 Gladstone Street', special: 'lane' },
  { f: [59.4, 25.3, 54.7, 25.5], d: 10, s: 2, roof: 'skillion', rc: C.white, rk: 'iron', wall: 'render', wc: C.white, trim: '#8f9ca3', door: '#33466b', at: '12 Gladstone Street', par: 0.8, n: 2 },
  { f: [54.7, 25.5, 50.1, 25.7], d: 10, s: 2, roof: 'skillion', rc: C.white, rk: 'iron', wall: 'render', wc: C.cream, trim: '#8f9ca3', door: '#7b2f2b', at: '14 Gladstone Street', par: 0.8, n: 2 },
  { f: [74.2, 27, 65.1, 27.4], d: 9, s: 1, roof: 'hip', rc: C.grey, rk: 'iron', wall: 'board', wc: C.butter, trim: C.white, door: '#3f6357', at: '10 Gladstone Street', chim: [[0.25, 0.62]], n: 3 },
  { f: [74.6, 36.4, 65.6, 36.7], d: 3.4, s: 1, roof: 'skillion', rc: C.rust, rk: 'iron', wall: 'board', wc: C.butter, plain: true },
  { f: [90.6, 23.6, 80.6, 24], d: 9, s: 1, roof: 'hip', rc: C.pale, rk: 'iron', wall: 'render', wc: C.sky, trim: C.white, door: '#38536a', at: '6–8 Gladstone Street', n: 4 },
  { f: [103.2, 23.2, 92, 23.7], d: 8, s: 1, roof: 'gable', rc: C.slate, rk: 'iron', wall: 'board', wc: C.cream, trim: C.white, door: '#76403a', at: '2–4 Gladstone Street', n: 4 },
  // ── Stephen Street, west side ────────────────────────────────────────────
  { f: [15.2, 23, 14.9, 15.2], d: 12, s: 2, eave: 4.6, roof: 'gableF', rc: C.white, rk: 'iron', wall: 'render', wc: '#f1dcbf', trim: '#4f7ea3', door: '#4f7ea3', at: '1 Stephen Street', special: 'trellis' },
  { f: [15.1, 14.4, 14.9, 1.6], d: 5.6, s: 1, roof: 'flat', rc: C.pale, rk: 'flat', wall: 'render', wc: '#ddd0b4', special: 'terrace' },
  { f: [15.4, 35.2, 15.1, 28.4], d: 12, s: 2, eave: 4.7, roof: 'gableF', rc: C.white, rk: 'iron', wall: 'board', wc: '#eef0ef', trim: '#f4f1e8', door: '#5a3f33', at: '3 Stephen Street', special: 'barn' },
  { f: [16.8, 43, 16.4, 36], d: 14.8, s: 2, roof: 'gable', rc: C.pale, rk: 'iron', wall: 'render', wc: C.sky, trim: C.white, door: '#46555c', at: '5 Stephen Street', n: 2 },
  { f: [17.2, 52, 16.9, 44], d: 10, s: 1, roof: 'hip', rc: C.sage, rk: 'iron', wall: 'board', wc: C.white, trim: '#6f8a72', door: '#6f8a72', at: '7 Stephen Street', ver: { d: 1.2, c: C.sage }, n: 2 },
  { f: [7.2, 52.3, 6.9, 45], d: 7.6, s: 1, roof: 'skillion', rc: C.sage, rk: 'iron', wall: 'board', wc: C.white, plain: true },
  { f: [16.6, 58.4, 16.4, 53.6], d: 17.6, s: 2, roof: 'gable', rc: C.iron, rk: 'iron', wall: 'render', wc: C.putty, trim: C.white, door: '#46555c', at: '9 Stephen Street', n: 2 },
  { f: [17.1, 64, 16.9, 59.8], d: 20, s: 2, roof: 'gable', rc: C.pale, rk: 'iron', wall: 'board', wc: C.blush, trim: C.white, door: '#4a5873', at: '11 Stephen Street', ver: { d: 1.2, c: C.grey, bal: true, lace: true }, n: 2 },
  { f: [17.4, 68.6, 17.1, 64], d: 20, s: 2, roof: 'gable', rc: C.pale, rk: 'iron', wall: 'board', wc: C.cream, trim: C.white, door: '#546b5c', at: '13 Stephen Street', ver: { d: 1.2, c: C.grey, bal: true, lace: true }, n: 2 },
  { f: [17.7, 74, 17.5, 69.4], d: 14.6, s: 2, roof: 'gable', rc: C.red, rk: 'tile', wall: 'brick', wc: C.brick, trim: C.cream, door: '#2f4a44', at: '15 Stephen Street', ver: { d: 1.2, c: '#f4f2ea', bal: true, lace: true }, n: 2 },
  { f: [17.4, 81, 17.2, 76.2], d: 12, s: 1, roof: 'flat', rc: C.pale, rk: 'flat', wall: 'render', wc: C.white, trim: C.slate, door: '#5a6a72', at: '19 Stephen Street', awn: { d: 1.2, c: '#f4f2ea', stripe: '#8b9096' }, n: 2 },
  { f: [17.6, 85.2, 17.4, 81.8], d: 8.8, s: 2, roof: 'skillion', rc: C.cream, rk: 'iron', wall: 'render', wc: C.butter, trim: C.white, door: '#7b2f2b', at: '21 Stephen Street', par: 0.8, ver: { d: 1.1, c: C.sky, bal: true, lace: true }, n: 2 },
  { f: [17.8, 88.8, 17.6, 85.2], d: 8.8, s: 2, roof: 'skillion', rc: C.iron, rk: 'iron', wall: 'render', wc: C.sky, trim: C.white, door: '#33466b', at: '23 Stephen Street', par: 0.8, ver: { d: 1.1, c: C.grey, bal: true, lace: true }, n: 2 },
  { f: [17.6, 96.6, 17.3, 89.4], d: 9, s: 2, roof: 'skillion', rc: C.pale, rk: 'iron', wall: 'render', wc: C.cream, trim: C.white, door: '#3f6357', at: '25 Stephen Street', par: 0.8, ver: { d: 1.1, c: C.sage, bal: true, lace: true }, n: 3 },
  { f: [18, 103.8, 17.7, 97], d: 9, s: 2, roof: 'skillion', rc: C.white, rk: 'iron', wall: 'render', wc: C.white, trim: C.white, door: '#76403a', at: '27 Stephen Street', par: 0.8, n: 3 },
  { f: [-3.6, 88.2, -4, 80.8], d: 8.8, s: 2, roof: 'gable', rc: C.white, rk: 'iron', wall: 'board', wc: C.putty, trim: C.white, door: '#5b7b6f', at: '17 Stephen Street', solar: true, n: 2 },
  // ── Stephen Street, east side ────────────────────────────────────────────
  { f: [29.9, 26.6, 30.3, 35.6], d: 13.6, s: 2, eave: 7, roof: 'flat', rc: C.pale, rk: 'flat', wall: 'render', wc: '#ecdcb2', trim: '#6f8896', door: '#6f8896', at: 'the old Pacific Hotel, 4 Stephen Street', special: 'pacific' },
  { f: [43.7, 26, 43.9, 30.4], d: 6, s: 1, roof: 'flat', rc: C.white, rk: 'flat', wall: 'render', wc: C.white, plain: true },
  { f: [30.5, 36.5, 30.8, 41], d: 9, s: 1, roof: 'gable', rc: C.brown, rk: 'slate', wall: 'stone', wc: C.stone, trim: C.cream, door: '#4a3130', at: '6 Stephen Street', n: 2 },
  { f: [34.4, 43, 34.9, 51.4], d: 14.6, s: 1, roof: 'hip', rc: C.slate, rk: 'slate', wall: 'brick', wc: C.brick, trim: C.cream, door: '#2f4a44', at: '8 Stephen Street', ver: { d: 1.6, c: C.slate }, chim: [[0.8, 0.4]], n: 2 },
  { f: [49.5, 42.9, 49.8, 49.4], d: 4.2, s: 1, roof: 'flat', rc: C.white, rk: 'flat', wall: 'render', wc: C.white, plain: true },
  { f: [32, 53.2, 32.4, 62], d: 8.4, s: 1, roof: 'gable', rc: C.terra, rk: 'tile', wall: 'brick', wc: C.brick, trim: C.cream, door: '#3f5a6b', at: '10 Stephen Street', n: 3 },
  { f: [41, 54, 41.2, 60], d: 11.6, s: 1, roof: 'gable', rc: C.iron, rk: 'iron', wall: 'brick', wc: C.brick, plain: true },
  { f: [33.4, 62.9, 33.6, 67.2], d: 9, s: 1, roof: 'hip', rc: C.red, rk: 'tile', wall: 'brick', wc: C.brick, trim: C.cream, door: '#34463f', at: '14 Stephen Street', ver: { d: 1.2, c: C.red }, n: 2 },
  { f: [33.6, 67.2, 33.8, 71.6], d: 9, s: 1, roof: 'hip', rc: C.red, rk: 'tile', wall: 'brick', wc: C.brick, trim: C.cream, door: '#6a4a3a', at: '16 Stephen Street', ver: { d: 1.2, c: C.red }, n: 2 },
  { f: [44.4, 62.1, 44.7, 70.8], d: 7.6, s: 1, roof: 'gable', rc: C.red, rk: 'iron', wall: 'brick', wc: C.brick, plain: true },
  { f: [35, 73.4, 35.2, 79.3], d: 14.6, s: 1, roof: 'hip', rc: C.pale, rk: 'iron', wall: 'brick', wc: C.brick, trim: C.cream, door: '#3a5048', at: '18 Stephen Street', ver: { d: 1.5, c: C.white }, chim: [[0.12, 0.5]], n: 2 },
  { f: [35.2, 79.3, 35.4, 85], d: 14.6, s: 1, roof: 'hip', rc: C.brown, rk: 'tile', wall: 'brick', wc: C.brick, trim: C.cream, door: '#5a4a6b', at: '20 Stephen Street', ver: { d: 1.5, c: C.brown }, chim: [[0.88, 0.5]], n: 2 },
  { f: [35.6, 87, 35.9, 92.8], d: 14, s: 1, roof: 'hip', rc: C.orange, rk: 'tile', wall: 'brick', wc: C.brick, trim: C.cream, door: '#38536a', at: '22 Stephen Street', ver: { d: 1.5, c: C.orange }, chim: [[0.1, 0.5]], n: 2 },
  { f: [35.9, 92.8, 36.2, 98.6], d: 14, s: 1, roof: 'hip', rc: C.orange, rk: 'tile', wall: 'brick', wc: C.brick, trim: C.cream, door: '#3f6357', at: '24 Stephen Street', ver: { d: 1.5, c: C.orange }, n: 2 },
  { f: [36.4, 100.4, 36.8, 110], d: 14, s: 1, roof: 'hip', rc: C.red, rk: 'tile', wall: 'brick', wc: C.brick, trim: C.cream, door: '#4a3a34', at: '26 Stephen Street', ver: { d: 1.4, c: C.red }, chim: [[0.1, 0.5]], n: 3 },
  // ── Waite Avenue ─────────────────────────────────────────────────────────
  { f: [74.4, 49.4, 74.1, 41.6], d: 16.6, s: 1, roof: 'gable', rc: C.sage, rk: 'iron', wall: 'render', wc: C.putty, trim: C.white, door: '#5b6b4a', at: '1A Waite Avenue', n: 3 },
  { f: [73.8, 61.7, 73.5, 52.4], d: 9.6, s: 1, roof: 'gable', rc: C.grey, rk: 'iron', wall: 'board', wc: C.mint, trim: C.white, door: '#3f6357', at: '1 Waite Avenue', dorm: 1, n: 3 },
  { f: [64, 58.4, 63.7, 50.2], d: 6.4, s: 1, roof: 'skillion', rc: '#7fa08c', rk: 'iron', wall: 'board', wc: C.mint, plain: true },
  { f: [75.8, 70.2, 75.6, 64.8], d: 16.4, s: 1, roof: 'gableF', rc: C.iron, rk: 'iron', wall: 'board', wc: C.white, trim: '#7f8f96', door: '#a34b3a', at: '3 Waite Avenue', n: 2 },
  { f: [76.2, 75, 76.1, 71.2], d: 6.4, s: 1, roof: 'flat', rc: C.brown, rk: 'iron', wall: 'brick', wc: C.brick, plain: true },
  { f: [76.8, 83.8, 76.6, 78.2], d: 7.4, s: 1, roof: 'flat', rc: C.pale, rk: 'iron', wall: 'board', wc: C.putty, plain: true },
  { f: [76.9, 90, 76.7, 85.2], d: 6.4, s: 1, roof: 'skillion', rc: C.blue, rk: 'iron', wall: 'board', wc: C.pale, plain: true },
  { f: [77.8, 97, 77.6, 92], d: 6, s: 1, roof: 'skillion', rc: C.slate, rk: 'iron', wall: 'brick', wc: C.brick, plain: true },
  { f: [81, 47.4, 81.2, 53], d: 5.4, s: 1, roof: 'flat', rc: C.slate, rk: 'iron', wall: 'board', wc: C.grey, plain: true },
  { f: [81.3, 55.8, 81.7, 61.8], d: 16, s: 1, roof: 'gable', rc: C.slate, rk: 'iron', wall: 'brick', wc: C.darkbrick, trim: C.cream, door: '#556069', n: 2 },
  { f: [84, 72.5, 84.6, 82.8], d: 9.6, s: 1, roof: 'hip', rc: '#d5dcc4', rk: 'iron', wall: 'board', wc: C.cream, trim: C.white, door: '#5b6b4a', at: '2C Waite Avenue', n: 2 },
  { f: [85.6, 88, 85.9, 95.6], d: 8.4, s: 1, roof: 'hip', rc: C.sand, rk: 'iron', wall: 'board', wc: C.white, trim: C.white, door: '#76403a', n: 2 },
  // ── Fawcett Street ───────────────────────────────────────────────────────
  { f: [-103.6, 38.4, -103.8, 34.2], d: 8, s: 2, roof: 'gable', rc: C.teal, rk: 'iron', wall: 'render', wc: C.cream, trim: C.white, door: '#38536a', at: '1 Fawcett Street', n: 2 },
  { f: [-103.3, 42.6, -103.5, 38.4], d: 8, s: 2, roof: 'gable', rc: C.white, rk: 'iron', wall: 'render', wc: C.blush, trim: C.white, door: '#76403a', at: '3 Fawcett Street', n: 2 },
  { f: [-102.9, 48.4, -103.2, 42.6], d: 8, s: 1, roof: 'gable', rc: C.grey, rk: 'iron', wall: 'board', wc: C.sky, trim: C.white, door: '#4f665a', at: '5 Fawcett Street', n: 2 },
  { f: [-88.3, 48.4, -87.7, 55.4], d: 9.8, s: 1, roof: 'gable', rc: C.sage, rk: 'iron', wall: 'board', wc: C.cream, trim: '#6f8a72', door: '#6f8a72', at: '2 Fawcett Street', dorm: 1, n: 2 },
  { f: [-87.4, 57, -86.9, 64], d: 8.6, s: 1, roof: 'gable', rc: C.brown, rk: 'iron', wall: 'board', wc: C.putty, trim: C.white, door: '#5b3a34', at: '4 Fawcett Street', chim: [[0.5, 0.5]], n: 2 },
  { f: [-87.3, 66.6, -86.8, 77.6], d: 14, s: 1, roof: 'gable', rc: C.white, rk: 'iron', wall: 'render', wc: C.white, trim: C.grey, door: '#a34b3a', at: '6 Fawcett Street', n: 3 },
  { f: [-86.7, 79.6, -86.3, 88.4], d: 16.4, s: 1, roof: 'hipF', rc: C.grey, rk: 'iron', wall: 'board', wc: C.mint, trim: C.white, door: '#4a5873', at: '8 Fawcett Street', n: 2 },
];

/** Buildings whose plan isn't a rectangle. Points run clockwise seen from above. */
export interface Block {
  p: [number, number][];
  hole?: [number, number][];
  /** Wall height in metres. */
  h: number;
  /** Metres above the ground the slab starts, for awnings. */
  y?: number;
  wall: Wall;
  wc: string;
  rc: string;
  trim?: string;
  storeys?: number;
  /** Height of the ground floor, where it is taller than the ones above. */
  gf?: number;
  /** Indices of edges that get shopfronts at street level, and the colour of their joinery. */
  shopEdges?: number[];
  shop?: string;
  /** Shops along an edge, left to right as fractions of it: joinery, then name, fascia and lettering. */
  fronts?: Record<number, [from: number, to: number, c: string, name?: string, bg?: string, fg?: string][]>;
  /** Edges whose upper floors are decks of balconies. */
  flats?: number[];
  signs?: [edge: number, along: number, text: string][];
  at?: string;
  awning?: boolean;
}

export const BLOCKS: Block[] = [
  // 189 Darling Street: the brick triangle around a triangular courtyard.
  {
    p: [[-17.4, -36], [-18.3, -57.4], [-13.9, -57.7], [-13.6, -58.4], [-18, -62.9], [-12.7, -68.2], [14.4, -43.2], [10, -38.6], [8, -38.7], [3.7, -42.5], [3, -41.3], [3, -37]],
    hole: [[-9.8, -44], [0.8, -44.6], [0.8, -45.8], [-10.5, -55.7]],
    h: 9.4, wall: 'brick', wc: '#7f5a4b', rc: '#6a6d70', trim: '#ece9e0', storeys: 3, gf: 4.5, at: '189 Darling Street',
    shopEdges: [7, 6], flats: [11], shop: '#6b6e70',
  },
  // Its shops stand forward of the flats, right on the footpath.
  {
    p: [[-13, -31.9], [-13.2, -36.4], [1.1, -37], [1, -32.2]], h: 2.66, wall: 'render', wc: '#b7b4b2', rc: C.white, trim: '#c4c1bd', storeys: 1, at: '189 Darling Street', shopEdges: [3],
    fronts: { 3: [[0, 0.29, '#77747a'], [0.29, 0.62, '#2f3134', 'Ella Baché', '#2b2d30', '#f3efe6'], [0.63, 1, '#d5d2c9', 'S U E D E', '#b5aeb1', '#fffdf6']] },
  },
  { p: [[-17.2, -32], [-17.1, -36.1], [-13.2, -36.3], [-13.1, -32.1]], h: 0.32, y: 2.7, wall: 'render', wc: C.white, rc: C.white, awning: true },
  // The white café beside it, all but hidden by its vine.
  { p: [[2.8, -32.8], [3.3, -40.6], [8, -38.2], [10.2, -38.1], [14.4, -42], [16.5, -39.9], [10.1, -33.1]], h: 3.1, wall: 'render', wc: '#f1efe8', rc: C.white, trim: '#f7f5ee', storeys: 1, at: '189 Darling Street', shopEdges: [6, 5], shop: '#c9c6bc' },
  // 193: the wedge at the corner of Queens Place.
  { p: [[-69.8, -31.4], [-74.5, -34.7], [-68, -41.6], [-66.6, -41.4], [-66.6, -31.5]], h: 6.6, wall: 'render', wc: '#6d7278', rc: C.charcoal, trim: '#3a3f45', storeys: 2, at: '193 Darling Street', shopEdges: [0, 4], shop: '#2f3338' },
  // 201: the flatiron with shops below and apartments above.
  { p: [[-93.6, -31.2], [-91.8, -34], [-112, -53.6], [-128, -48], [-128, -31]], h: 9.6, wall: 'render', wc: '#8d8781', rc: '#d8d6cc', trim: '#6d6a66', storeys: 3, at: '201 Darling Street', shopEdges: [4, 0], signs: [[4, 0.8, 'LJ Hooker']] },
  { p: [[-93.4, -28.6], [-93.4, -31.4], [-128, -31.2], [-128, -28.2]], h: 0.3, y: 3.1, wall: 'render', wc: C.charcoal, rc: C.charcoal, awning: true },
];

/** Carriageways, kerb to kerb. */
export const ROADS: { name: string; p: [number, number][] }[] = [
  { name: 'Darling Street', p: [[-150, -25], [-100, -27.5], [-90.5, -28.2], [-77, -28.4], [-62, -27.9], [-50, -28], [-38, -28.2], [-23, -29.3], [-10, -30.1], [10, -30.6], [18, -31.3], [32, -31.9], [41, -31.7], [50, -32.3], [60, -33], [71, -33.7], [85, -34.1], [100, -34.8], [150, -37.2], [150, -27.6], [100, -25.5], [60, -23.9], [47, -23.2], [26, -22], [16, -21.2], [0, -20.2], [-25, -18.9], [-40, -18.1], [-51, -17.3], [-75, -16.1], [-100, -14.6], [-150, -11.5]] },
  { name: 'Ann Street', p: [[-51, -18], [-41.3, -18.5], [-42.1, -13.4], [-41.9, 0], [-41.3, 14], [-40.8, 24], [-39.4, 50], [-37.8, 80], [-36.2, 112], [-34, 150], [-43, 150], [-44.8, 112], [-45.8, 80], [-47.4, 50], [-48.8, 24], [-50, 0]] },
  { name: 'Stephen Street', p: [[17, -22], [25.4, -22.4], [26, 0], [26.8, 24], [28.6, 58], [30.2, 92], [32.4, 150], [24, 150], [21.8, 92], [20, 58], [18.6, 24], [17.6, 0]] },
  { name: 'Gladstone Street', p: [[-150, 32.8], [-100, 29.8], [-48, 27.9], [-20, 26], [0, 24.7], [20, 23.4], [50, 21.6], [76, 20.4], [102, 19.2], [150, 16.8], [150, 19.8], [102, 22.4], [76, 23.6], [50, 24.8], [20, 27], [0, 28], [-20, 29.1], [-48, 31], [-100, 33.4], [-150, 36]] },
  { name: 'Fawcett Street', p: [[-95.8, 31], [-90.8, 31], [-89.1, 80], [-87.3, 150], [-92.4, 150], [-94, 80]] },
  { name: 'Waite Avenue', p: [[75.2, 22], [78.8, 22], [80.6, 60], [82.4, 100], [85, 150], [81, 150], [78.2, 100], [76.4, 60]] },
  { name: 'Queens Place', p: [[-77, -27.8], [-78.6, -31.4], [-87.6, -40.2], [-80.6, -47.6], [-82, -50.8], [-88, -44.6], [-90.6, -44.8], [-112.6, -66.2], [-150, -101], [-154, -96.5], [-116, -61], [-96, -42.5], [-90.8, -36], [-90.8, -28]] },
  { name: 'Waterview Street', p: [[-82, -51.8], [-79.4, -47.6], [-76.4, -50], [-61.2, -66.6], [-27.5, -99], [15, -142], [11, -146], [-30.6, -103.4], [-53.6, -81.1], [-68.4, -66.1], [-80.4, -54.4]] },
  { name: 'Colgate Avenue', p: [[14.5, -31], [23, -31.8], [21.6, -35.6], [30.4, -44.2], [37.4, -50.9], [46.2, -59.4], [55.2, -67.4], [63, -74.6], [71, -82.7], [79.1, -91], [84.9, -97.4], [96, -107.6], [132, -141], [128, -144], [86, -103.9], [76, -94.2], [67, -85.4], [60.6, -79.2], [54, -72.9], [47.4, -66.6], [39.4, -59.2], [28.4, -48.2], [18.4, -38.2], [15.2, -34.6]] },
  { name: 'Duncan Street', p: [[47.4, -66.6], [54, -72.9], [51.6, -74.4], [37, -88.8], [27.6, -96], [24.6, -93.6], [33.2, -86], [37.2, -82], [42.6, -76.2], [49, -69.7]] },
  { name: 'Adolphus Street', p: [[97, -34.2], [101.4, -34.4], [101.9, -42], [103.1, -50], [105, -60], [106.2, -70], [107.5, -80], [110.6, -106], [112, -150], [107, -150], [105.6, -106], [102, -80], [100.6, -70], [99.7, -60], [99.1, -50], [98.2, -42]] },
];

/** Ground that isn't garden: gravel, paving, lawns, pools. */
export const PATCHES: { k: 'gravel' | 'pave' | 'grass'; p: [number, number][] }[] = [
  { k: 'gravel', p: [[-29, -83], [-19, -88.5], [-14, -82], [-9, -76.5], [-3, -72.5], [-8, -67], [-13, -68.8], [-19, -63], [-16, -58.8], [-20, -58], [-29.5, -66], [-27, -75]] },
  { k: 'gravel', p: [[-90, 33.6], [-84.6, 33.4], [-83.6, 47.6], [-89.6, 48.4]] },
  { k: 'gravel', p: [[94, -87], [103.4, -84], [101.6, -70], [97, -72]] },
  { k: 'pave', p: [[27.2, 14.6], [42.4, 14.4], [42.8, 22], [27.2, 23]] },
  { k: 'pave', p: [[29.4, -21.6], [40.4, -22.4], [39.6, -15.6], [32, -15.2]] },
  { k: 'pave', p: [[7.8, 2], [15, 1.6], [15.2, 14], [11.4, 14.4], [10, 6]] },
  { k: 'pave', p: [[-64, 3], [-58.4, 2.8], [-58, 9.8], [-64, 9.8]] },
  { k: 'pave', p: [[20, -56], [15.4, -49.6], [21.6, -44.6], [25.4, -49]] },
  { k: 'pave', p: [[33.4, -67], [38.6, -61.4], [34.4, -57.4], [30, -62.4]] },
  { k: 'pave', p: [[-101, -70], [-91.6, -58.2], [-97, -54.4], [-104, -62]] },
  { k: 'pave', p: [[-18, -36.4], [-18, -30], [17.4, -31], [17.4, -39.4], [14.4, -43], [9, -38], [3, -37]] },
  { k: 'pave', p: [[-94, -29], [-128, -29], [-128, -32], [-93, -32]] },
  { k: 'pave', p: [[-66.5, 13], [-73, 13.4], [-73, 9.6], [-66.4, 9.4]] },
  { k: 'pave', p: [[-57.6, 33.6], [-47.6, 33.2], [-47.2, 45.4], [-57.2, 45.8]] },
  { k: 'grass', p: [[19.6, -33.4], [66, -35], [52, -48], [41.6, -57.4]] },
  { k: 'pave', p: [[-26, -28], [-12, -29], [-12, -36.4], [-17.6, -36.4], [-19, -32.6], [-26, -32]] },
  { k: 'pave', p: [[51.2, -34.4], [52.5, -35.4], [46.2, -41.2], [44.8, -43], [43.9, -42.2], [45.2, -39.8]] },
  { k: 'pave', p: [[19, -31], [52, -32], [68, -33], [66.4, -35.1], [54.2, -34.7], [52.2, -35.3], [49.4, -36.6], [44, -35.5], [38.6, -35.2], [30, -34.2], [22.6, -34]] },
  { k: 'grass', p: [[11.6, -45.6], [19.4, -41.2], [-7, -66.6], [-10.6, -66]] },
  { k: 'grass', p: [[-12, 9], [-3.4, 8.6], [-3, 22.6], [-7.6, 23]] },
  { k: 'grass', p: [[-77.4, -30.4], [-74, -35], [-84.6, -45.4], [-88, -41]] },
  { k: 'grass', p: [[92, -104], [104, -98.6], [102.4, -86], [96, -92]] },
  { k: 'grass', p: [[61, 77.6], [70, 77.4], [68, 84], [59.6, 84.4]] },
];

/** Fences and garden walls along the footpaths that were filmed. `base` is the wall the rest stands on. */
export interface Fence { p: number[]; h: number; c: string; k: 'bars' | 'picket' | 'paling' | 'board' | 'lattice' | 'render' | 'iron' | 'stone' | 'brick'; base?: [h: number, c: string, k: 'render' | 'brick' | 'stone']; cap?: string }
export const FENCES: Fence[] = [
  // Darling Street, south side
  { p: [7.2, -16.45, 2.4, -16.2], h: 0.85, c: '#5a5f63', k: 'bars', base: [0.42, '#cfc5b0', 'render'] },
  { p: [2.2, -16.2, -2.7, -15.95], h: 0.85, c: '#4a5054', k: 'bars', base: [0.4, '#eceae3', 'render'] },
  { p: [-2.9, -15.95, -7.8, -15.7], h: 1.5, c: '#dcd5c6', k: 'paling' },
  { p: [-8, -15.7, -12.8, -15.45], h: 1.2, c: '#3b4147', k: 'bars', base: [0.25, '#e3e6ea', 'render'] },
  { p: [57.9, -22.2, 54, -22], h: 1.15, c: '#eceae2', k: 'iron' },
  { p: [53.6, -19.4, 43.4, -18.9], h: 0.9, c: '#d8c193', k: 'stone' },
  { p: [40.8, -19.4, 41.2, 12], h: 1.5, c: '#a8978a', k: 'paling' },
  // The flats on the corner of Stephen Street: low bricks and a wire-thin railing
  { p: [30.4, -19.6, 28, -18.2, 28.6, 13.4], h: 0.85, c: '#8d9596', k: 'bars', base: [0.28, '#b85c42', 'brick'] },
  // North side: behind the planter at the crossing, then the Watch House's front garden
  { p: [2.1, -30.42, 6.3, -30.36], h: 1.1, c: '#5d676b', k: 'bars' },
  { p: [53.7, -34.35, 55.1, -34.45], h: 1.45, c: '#ecd48a', k: 'picket' },
  { p: [55.1, -34.45, 60.6, -34.8, 66.2, -35.3], h: 1.05, c: '#ecd48a', k: 'picket' },
  { p: [60.8, -41.6, 66.3, -39.2], h: 1.9, c: '#6a5a4c', k: 'paling' },
  // The low white wall across Colgate Avenue from the reserve
  { p: [19.6, -41.2, 23.4, -45], h: 0.85, c: '#efece2', k: 'render' }, { p: [25.4, -47, 28.2, -49.8], h: 0.85, c: '#efece2', k: 'render' },
  // 1 and 3 Stephen Street
  { p: [16.7, 23.1, 16.3, 14.9], h: 1.15, c: '#eee3c8', k: 'lattice', base: [0.6, '#bf7a79', 'render'], cap: '#4f7ea3' },
  { p: [15.3, 23.35, 3.2, 23.95], h: 1.5, c: '#f1dcbf', k: 'render', base: [0.5, '#bf7a79', 'render'] },
  { p: [16.9, 35.2, 16.7, 28.4], h: 0.9, c: '#f1efe8', k: 'picket', base: [0.35, '#e9e6dc', 'render'] },
  // Gladstone Street, north side: gates and back fences
  { p: [2.8, 24, 1.6, 24.05], h: 1.8, c: '#7a5b45', k: 'paling' },
  { p: [1.4, 24.05, -2.2, 24.2], h: 1.7, c: '#2f3336', k: 'bars', base: [0.12, '#8b8d90', 'render'] },
  { p: [-2.4, 24.2, -5.9, 24.35], h: 1.75, c: '#76604f', k: 'paling' },
  { p: [-26.2, 26.2, -38, 26.8, -38.5, 24.6], h: 1.05, c: '#b3a791', k: 'render', cap: '#d9d0bd' },
  // Gladstone Street, south side
  { p: [3.3, 29.3, -1.5, 29.6], h: 1.5, c: '#6a5a4c', k: 'paling' },
  { p: [-9.2, 29.5, -11.6, 29.7], h: 1.7, c: '#3a4044', k: 'paling' },
  { p: [-16.3, 30.25, -24.2, 30.55], h: 0.95, c: '#f4f2ec', k: 'picket' },
  { p: [-31.6, 31.1, -37.4, 31.9, -38.2, 33.6], h: 1.7, c: '#a6aaab', k: 'iron' },
  // Ann Street
  { p: [-39.8, 6.8, -39.4, 16.2], h: 0.9, c: '#f4f2ec', k: 'picket' },
  { p: [-39.9, 2.9, -39.8, 6.2], h: 0.9, c: '#f4f2ec', k: 'picket' },
];

/** Surveyed edges with no fence in life: the reserve beside the Watch House is open lawn, and the gum has the corner of Ann Street. */
export const OPEN: [number, number][][] = [[[17, -31], [56, -33.4], [54, -36], [46.6, -41.6], [45.6, -47], [45.4, -55.6], [46.8, -57.6], [44, -59], [16.6, -34]], [[-41.4, 30], [-37.6, 30], [-37.6, 33.4], [-41.4, 33.4]]];

/** Strips of concrete, gutters across side streets and yellow bus-stop pads: from x, z to x, z, width, colour. */
export const SLABS: [number, number, number, number, number, string][] = [
  [29.2, -21.15, 40.4, -21.75, 1.3, '#dcd6c8'], [46.4, -21.9, 50.6, -22.1, 1.7, '#dcd6c8'], [21.6, -33.2, 25, -32.9, 1.5, '#dcd6c8'],
  [-50.2, -17.1, -41.2, -17.8, 0.7, '#cfc4aa'], [15.4, -21.4, 24.6, -21.8, 0.55, '#cfc4aa'], [-40.9, -14.6, -39.9, -17.6, 1.1, '#dcd3bf'], [-51.6, -14.8, -51, -16.8, 1.2, '#dcd3bf'],
  [5, -29, 5.1, -22.1, 1.6, '#aeaaa1'], [12.2, -29.5, 12.4, -22.6, 1.6, '#aeaaa1'], [9.3, -32.6, 9.3, -30.8, 1.1, '#e6cf8e'],
  [40.65, -34.3, 40.8, -32.05, 0.75, '#e9bd36'], [-13.75, -18.75, -13.65, -16.9, 0.75, '#e9bd36'],
];

export const POOLS: { p: [number, number][]; c: string }[] = [
  { p: [[96, 2.3], [97.8, 2.2], [99.6, 4.8], [99.4, 9.2], [95.9, 8.6]], c: '#58a9c9' },
  { p: [[9.8, -96], [14.8, -99.4], [15.8, -97.4], [12.4, -93.6]], c: '#4c9ccb' },
  { p: [[7, -86.4], [8.6, -91], [12.6, -89.8], [12.8, -87.6], [9, -85]], c: '#7fc0a5' },
];

export type TreeKind = 'fig' | 'plane' | 'gum' | 'jac' | 'gold' | 'palm' | 'leafy' | 'shrub' | 'magnolia' | 'autumn';
/**
 * Trees, read off the aerial: middle of the canopy, its radius, the kind, and where the trunk stands if that isn't underneath.
 * From above only the canopy shows, and street trees lean over the road, so `plant` also walks any trunk off the carriageway.
 */
export const TREES: [x: number, z: number, r: number, kind: TreeKind, rootX?: number, rootZ?: number][] = [
  // paperbarks and gums by the crossing, jacarandas around the Watch House
  [23.4, -34.6, 5.2, 'gum', 24.2, -36.6], [28.6, -33.8, 5.2, 'gum', 26.4, -35.6], [31, -42.6, 6.2, 'gum', 31, -41.6], [37.4, -46.4, 5.4, 'gum', 35, -43.4], [26, -40.6, 4.4, 'gum', 28.2, -39.9],
  [46.6, -35, 5.2, 'jac', 49.6, -36.3], [60.8, -37, 5.4, 'jac', 61.6, -38], [42.6, -54, 5, 'jac'],
  // the fig grove behind 189
  [-38, -62, 7.4, 'fig'], [-45, -72, 7.6, 'fig'], [-36, -73, 6.6, 'fig'], [-50, -63, 5, 'fig'], [-33, -83, 7, 'fig'], [-43, -83, 7, 'fig'], [-31, -93, 6.6, 'fig'], [-40, -92, 6.4, 'fig'], [-25, -95.4, 4.6, 'fig'],
  [-25.4, -52.4, 4.6, 'palm'], [-30, -47.6, 3.4, 'leafy'], [-20.6, -37.4, 4.7, 'jac'], [-22, -49, 2.6, 'leafy'], [-37.6, -43, 3.6, 'gold'],
  [-81.6, -41.6, 7, 'plane'], [-79, -35.8, 4.6, 'leafy'], [-71.4, -45.8, 2.2, 'shrub'], [-81.6, -57.4, 3.4, 'gold'], [-75.6, -62.4, 2, 'shrub'], [-101, -57.4, 1.8, 'shrub'],
  [-65.4, -78, 3.4, 'leafy'], [-60.6, -80.6, 3, 'leafy'], [-49.6, -92, 0, 'fig'], [-47, -97.6, 2.4, 'leafy'],
  // Stephen Street planes
  [17, 5, 2.8, 'plane'], [17.2, 9.6, 3, 'plane'], [18.2, 14.2, 3, 'plane', 17.1, 13.4], [19.4, 55, 3, 'plane'], [19.8, 70, 3.2, 'plane'], [21, 87.6, 2.9, 'plane'], [21.4, 98, 3.2, 'plane'], [19.8, 77, 1.5, 'plane'],
  [27, -13.6, 4.6, 'plane'], [26.6, -4.8, 3.8, 'plane'], [26.6, 4, 3.4, 'plane', 27.9, 4.4], [26.8, 10.6, 3.3, 'plane', 27.7, 11.7], [27.4, 40, 3.2, 'plane'], [28, 47.6, 3, 'plane'], [30.4, 66.4, 2.7, 'plane'], [30.4, 76.4, 3, 'plane'], [31.4, 83.4, 3.2, 'plane'], [31.8, 93.6, 2.7, 'plane'], [32.4, 47.4, 3, 'leafy'],
  [28.4, -17.4, 3.2, 'leafy', 29.4, -16.4], [17.8, 31.4, 1.7, 'leafy', 17.7, 31.2], [43.9, -18.8, 2.4, 'leafy'], [61.6, -21.6, 2.8, 'leafy'], [67.6, -22.6, 1.9, 'leafy'], [-6.2, -16.2, 2.1, 'leafy', -6.1, -15], [-4.5, -14.9, 1.15, 'leafy'], [4.6, -16.8, 0, 'shrub'], [-29.4, -18, 3, 'leafy', -28, -17], [-68.4, -14.4, 1.5, 'shrub'],
  // yards
  [-40.6, 3.2, 4.8, 'leafy', -39.3, 3.8], [-36.4, 1.6, 2.8, 'leafy'], [-40.7, 11.2, 1.8, 'leafy', -40.4, 11.6], [-32.8, -1.4, 3.8, 'palm'], [-30, 3.4, 2.6, 'leafy'], [-23, 9, 2.2, 'leafy'], [-15.8, 5.2, 0, 'shrub'], [-14, 11.6, 2.8, 'leafy'], [-4.6, 18.6, 2.4, 'leafy'], [4.6, 11.6, 2.4, 'leafy'], [9, 11.4, 2, 'leafy'], [-0.6, 11, 1.8, 'shrub'], [0.4, 9, 1, 'shrub'],
  [-40.4, 26, 4.4, 'gum', -38.8, 31.4], [-39, 34, 6.4, 'gum', -38.8, 31.4], [-33.6, 32, 3.6, 'gum'], [-10.3, 31, 3.2, 'leafy'], [-12.6, 38, 2.4, 'leafy'], [-20.4, 43, 2, 'leafy'], [-18.6, 46.4, 2.8, 'magnolia'], [-9.6, 41, 3, 'leafy'], [-9, 48.6, 3.6, 'leafy'], [-2.2, 40.6, 2, 'leafy'], [-12, 57, 2.2, 'autumn'],
  [-39, 57.6, 2.4, 'leafy'], [-37.6, 69, 1.8, 'leafy'], [-37.2, 74.4, 1.7, 'leafy'], [-36.6, 79.6, 2.2, 'leafy'], [-36.6, 86, 2.5, 'leafy'], [-35.6, 94, 2.2, 'leafy'], [-45, 93.4, 2.8, 'leafy'],
  [-62.4, 85.4, 3.4, 'gold'], [-67, 47.6, 4, 'leafy'], [-70, 58, 5, 'jac'], [-98.4, 58, 5.4, 'magnolia'], [-100, 51, 2.2, 'leafy'], [-82.6, 41, 1.6, 'shrub'], [-70.6, 5.4, 3, 'leafy'], [-67, 7.4, 2, 'leafy'], [-106, 9.6, 2.8, 'gold'], [-100, 11.6, 3.4, 'leafy'], [-103.6, 5, 1.8, 'leafy'], [-70.6, 11.6, 1.6, 'palm'],
  [58.4, -4, 3, 'gum'], [59, -8.4, 2, 'leafy'], [54.6, 5.6, 2.4, 'gold'], [72, -0.6, 3, 'leafy'], [66, 0.4, 2, 'leafy'], [79, 6.4, 0, 'leafy'], [95.6, 10.6, 1.8, 'leafy'], [92.6, 4, 1.6, 'gold'], [105.4, 3.4, 4.6, 'autumn'], [106, 11.6, 2.6, 'autumn'], [112, 4, 4, 'leafy'],
  [63, 26.4, 1.9, 'leafy'], [62.6, 30, 1.6, 'autumn'], [63.4, 37, 1.6, 'leafy'], [46.4, 33.4, 2.4, 'leafy'], [83.4, 42.6, 4, 'plane'], [75.8, 49.8, 1.6, 'magnolia'], [58, 60, 1.4, 'shrub'],
  [66, 90, 3.4, 'plane'], [67.4, 82.4, 2.8, 'leafy'], [62.4, 86, 2.6, 'leafy'], [60, 96, 3.4, 'plane'], [55.6, 101.4, 2.6, 'magnolia'], [66.4, 74.6, 2.8, 'leafy'], [60, 74.6, 2.4, 'leafy'], [57.6, 67.6, 2.2, 'palm'], [83.6, 66, 0, 'leafy'], [83.4, 86, 2.4, 'leafy'],
  [0, 88, 2.8, 'leafy'], [-2, 94, 3, 'leafy'], [-10, 97, 3.6, 'leafy'], [-17, 85, 2.6, 'leafy'], [-14, 77.4, 2.6, 'leafy'], [-20, 79, 1.9, 'autumn'], [-7.6, 62.6, 2.2, 'leafy'], [-8, 70, 2.2, 'leafy'],
  // north-east: Colgate Avenue and Duncan Street
  [28.4, -59.4, 5, 'gum'], [25, -53.4, 2, 'shrub'], [21.6, -49, 1.7, 'shrub'], [25.4, -88, 5, 'gum'], [31, -84.4, 3.4, 'gum'], [32, -94.6, 4, 'jac'], [15.4, -104.6, 6.4, 'fig'], [22.4, -101.6, 4.6, 'fig'], [10, -111, 6, 'fig'],
  [-8.6, -91.4, 5, 'fig'], [-4, -84, 5.4, 'leafy'], [1.8, -79, 4.6, 'leafy'], [-8, -78.6, 3.6, 'leafy'], [8.2, -80, 4, 'leafy'], [-15, -84, 2.8, 'leafy'],
  [72, -95, 0, 'gum'], [70.6, -93.4, 6.2, 'gum', 68.6, -91.6], [57.4, -78, 0, 'jac'], [51.4, -75.4, 0, 'jac'], [62.4, -84.6, 2, 'shrub'], [81.2, -90, 1.6, 'shrub'], [87.6, -98.4, 1.5, 'shrub'], [102.6, -102.6, 3, 'leafy'], [47.4, -98, 3, 'leafy'], [34.4, -94.6, 0, 'leafy'],
  [92.4, -83, 3.2, 'leafy'], [92, -75, 3, 'magnolia'], [98.4, -66, 5, 'jac'], [67, -52, 2, 'leafy'], [76.4, -56, 2, 'leafy'], [78.6, -62.6, 1.8, 'shrub'], [68.4, -50.4, 0, 'leafy'], [60, -51.6, 1.4, 'shrub'],
];

export type CarKind = 'hatch' | 'wagon' | 'van' | 'ute';
/** Parked cars as the aerial and the footage caught them: x, z, heading in degrees clockwise from east, colour, body. */
export const CARS: [number, number, number, string, CarKind][] = [
  [-29.7, -19.3, 176, '#2f333b', 'hatch'], [-24.4, -19.6, 176, '#3a3e46', 'hatch'],
  [-57.7, -18, 177, '#33373d', 'wagon'], [-62.7, -17.7, 177, '#3f444c', 'hatch'], [-67.6, -17.4, 177, '#eceae4', 'hatch'], [-73, -17.1, 177, '#d9c9a8', 'ute'], [-78.7, -16.9, 177, '#e6e6e2', 'ute'], [-84.6, -16.6, 177, '#b8433a', 'hatch'], [-91, -16.4, 177, '#b9c0c0', 'wagon'], [-96.4, -16, 177, '#eceae4', 'van'], [-103.4, -15.8, 177, '#4d5a72', 'hatch'], [-109, -15.4, 177, '#eceae4', 'wagon'],
  [-48, -26.9, -1, '#6d7782', 'hatch'], [-43.2, -27.1, -1, '#e9ebec', 'hatch'], [-24.4, -28.2, -2, '#eceae4', 'wagon'], [-9.9, -29, -2, '#a9b2a8', 'wagon'], [-4.5, -29.3, -2, '#eceae4', 'hatch'],
  [-103.6, -26.3, 1, '#4b5058', 'hatch'], [-97.4, -26.2, 1, '#eceae4', 'ute'],
  [49, -23.4, 178, '#e4e6e4', 'hatch'], [55, -23.9, 178, '#eceae4', 'hatch'], [66.4, -24.8, 178, '#b8433a', 'hatch'], [71.6, -25.2, 178, '#e0e6d8', 'hatch'], [76.8, -25.4, 178, '#3b3f48', 'wagon'], [82, -25.6, 178, '#eceae4', 'hatch'], [92.6, -26.4, 178, '#32363c', 'hatch'], [98.2, -26.6, 178, '#eceae4', 'hatch'], [104.6, -26.8, 178, '#eceae4', 'wagon'],
  [67.2, -32.4, -2, '#39404c', 'wagon'], [73, -32.8, -2, '#eceae4', 'hatch'], [80, -33.4, -2, '#54606c', 'hatch'], [87, -33.6, -2, '#eceae4', 'wagon'],
  [-49.3, -8.6, -88, '#26292f', 'hatch'], [-49, -1.2, -88, '#dfe3ea', 'wagon'], [-48.2, 15.4, -88, '#5a6066', 'wagon'], [-43.1, -7.2, 92, '#d3dae2', 'hatch'], [-43, 2.2, 92, '#2f3a42', 'hatch'], [-42.8, 8.2, 92, '#8fa09c', 'wagon'], [-42.4, 13.6, 92, '#dfe1df', 'hatch'],
  [-53.4, 32.8, 180, '#2b2e33', 'wagon'],
  [-53.2, 40.4, 2, '#eceae4', 'hatch'], [-45.2, 64.6, 93, '#eceae4', 'ute'], [-44.8, 71, 93, '#5a626c', 'hatch'], [-44.6, 76.6, 93, '#8f9698', 'hatch'], [-44.2, 82.6, 93, '#dfe1df', 'ute'], [-39.8, 52, 93, '#b8433a', 'hatch'], [-39.2, 68, 93, '#cfd2d2', 'hatch'], [-38.6, 73, 93, '#b8534a', 'van'],
  [21.4, 60, 92, '#eceae4', 'hatch'], [21.6, 65.4, 92, '#dfe1df', 'hatch'], [27.4, 58, 92, '#b9c0c0', 'hatch'], [27.8, 72, 92, '#8f9698', 'hatch'], [19.7, 34.8, -88, '#eceae4', 'hatch'], [20, 40.2, -88, '#dfe1df', 'hatch'], [26.1, 38.6, 92, '#2e3138', 'wagon'],
  [18.8, 3.1, -88, '#b9bfc6', 'wagon'], [18.9, 14.8, -88, '#2e3238', 'hatch'], [19.2, 19.4, -88, '#eceae4', 'hatch'], [18.4, -8.6, -88, '#c3c8cc', 'hatch'], [25.2, 10.9, 91, '#b9bec4', 'hatch'], [25.4, 16.4, 91, '#2f3a5c', 'van'], [24.8, -0.8, 91, '#33384a', 'hatch'], [24.6, -6, 91, '#474b52', 'hatch'], [24.4, -11.6, 91, '#c6cbd0', 'wagon'], [28.8, 98.6, 92, '#eceae4', 'hatch'],
  [33.2, 17.4, 88, '#2c3350', 'hatch'], [36.6, 17, 88, '#dfe5e8', 'hatch'], [39.2, 16.8, 88, '#4e6fae', 'hatch'],
  [-13.8, -72, 50, '#c9473d', 'hatch'], [-18.2, -68.4, 50, '#3d4147', 'hatch'], [-24, -61.6, 58, '#eceae4', 'ute'], [-12.6, -74.6, 50, '#eceae4', 'hatch'],
  [16.4, -46.8, 50, '#eceae4', 'hatch'], [-86.4, 42.4, 0, '#b9c0c0', 'hatch'], [76.8, 43.4, 92, '#cdd3d3', 'hatch'], [78.6, 66.6, 92, '#3d5b9c', 'hatch'], [69.6, 21.3, 178, '#4d5a72', 'wagon'],
  [-65.6, -67.8, -46, '#eceae4', 'hatch'], [-68.8, -63.8, -46, '#8fa0b0', 'hatch'], [-74.4, -58.6, -46, '#eceae4', 'ute'], [-79.4, -53.6, -46, '#c9473d', 'hatch'], [-99.6, -52.4, 44, '#eceae4', 'ute'], [-102.6, -56, 44, '#5a7ca6', 'hatch'], [-97.4, -43.8, 44, '#e6e8ea', 'hatch'],
  [39, -80.4, 50, '#eceae4', 'hatch'], [44.6, -76.4, 50, '#6f86b0', 'hatch'], [106.4, -78, 96, '#eceae4', 'hatch'], [108.6, -92, 96, '#e6e6e2', 'hatch'],
];

/** Power poles, some with a street light on an arm over the road. */
export const POLES: [x: number, z: number, lamp?: 1][] = [
  [2.2, -19.1], [-18, -18.2, 1], [-38.7, -17.6], [-72.4, -15.1, 1], [-98.4, -13.7], [27.6, -20.6, 1], [59.2, -23.1], [76, -23.2, 1], [98.4, -24.4],
  [27.5, 21.7, 1], [54, 20.2], [79.8, 18.6, 1], [-50.7, -2.8], [-49.3, 26.2, 1], [-47.6, 61.6], [-46.6, 86.4, 1], [-6.1, 24.2], [-83, 33.6], [26.9, 2.2, 1], [-15, -30.9],
];
/** Overhead lines between poles, by index. */
export const WIRES: [number, number][] = [[4, 3], [3, 2], [2, 1], [1, 0], [0, 5], [5, 6], [6, 7], [7, 8], [5, 18], [18, 9], [9, 10], [10, 11], [16, 9], [13, 16], [17, 13], [2, 12], [12, 13], [13, 14], [14, 15], [19, 0]];
/** Steel street lights on a curved arm: by the bus stop at the reserve, and at 191. */
export const LAMPS: [number, number][] = [[38.6, -32.4], [-34.6, -29]];

/** The zebra crossing outside 189, and lane markings. */
export const ZEBRA = { x0: 4.2, x1: 13.1, z0: -29.7, z1: -21.9 };
/** Planted corners of the crossing, built out into the road. */
export const BEDS: { p: [number, number][]; c: 'plum' | 'green' }[] = [
  { p: [[-0.6, -30.35], [0.5, -29], [2.6, -28.9], [3.4, -29.3], [5.5, -29.35], [5.6, -30.2], [2.4, -30.3]], c: 'plum' },
  { p: [[10.8, -30.9], [10.7, -29.8], [11.4, -29.25], [12.4, -29.3], [12.9, -30], [12.8, -31]], c: 'green' },
  { p: [[7.1, -20.8], [7.1, -21.4], [6.7, -22], [5.6, -22.1], [4.9, -21.5], [4.9, -20.75]], c: 'green' },
  { p: [[13.1, -21.1], [13.1, -21.7], [12.5, -22.5], [11.6, -22.6], [10.9, -22], [10.9, -20.95]], c: 'green' },
];
/** Darling Street's centre line, and the bicycles painted in its lanes: x, z, 1 if riding east. */
export const CENTRE: [number, number][] = [[-118, -20.4], [-62, -22.45], [-37.7, -23.35], [-14.5, -24.4], [3.9, -25.25], [13.2, -25.6], [33.2, -26.7], [57.5, -28.1], [70, -28.6], [118, -30.4]];
export const BIKES: [number, number, 1 | -1][] = [[-21, -27.1, 1], [-0.5, -27.2, 1], [-55, -20.7, -1], [29.5, -24.9, -1], [26.8, -28, 1]];

export interface Place { name: string; note: string; x: number; z: number; look: [number, number] }
export const PLACES: Place[] = [
  { name: '200 Darling Street', note: 'Where the map is centred', x: 0.4, z: -26.4, look: [-0.4, -13] },
  { name: 'Ciao Thyme corner', note: 'Darling and Ann Streets', x: -45.6, z: -22.8, look: [-37, -14] },
  { name: 'The Watch House', note: 'Sandstone lock-up, 1854', x: 57.6, z: -29.4, look: [54.4, -39] },
  { name: 'Stephen Street planes', note: 'A tunnel of leaves', x: 22.4, z: 72, look: [22, 20] },
  { name: 'Gravel yard and figs', note: 'Behind 189 Darling Street', x: -20, z: -72, look: [-40, -72] },
  { name: 'Colgate Avenue', note: 'Down towards the harbour', x: 33, z: -54.4, look: [60, -82] },
  { name: 'Ann Street terraces', note: 'Balconies and iron lace', x: -42.4, z: 46, look: [-35, 64] },
];

export const RADIUS = 102;
