/**
 * CROWNS: what the figures of the deck wear on their heads, each measured on its own card.
 *
 *   crown(k, 'crown', { kind: 'emperor', parent: 'p.skull' })     sits on a head from people.ts, over short or long hair
 *
 * Units are those of `<name>.skull`: base of the skull 0, top 18, brow z 6.3. A crown's rim lies at y 12.6 (`y`), 15 wide.
 * Over a hood or wimple give `grow: 1.12`. In the open air (no parent) it stands with its rim at y 0 if you pass `y: 0`.
 *
 *   emperor     major-04    closed: eight jewelled panels, ribs, a cross            justice   major-11   six turrets, blue stone
 *   empress     major-03    laurel and twelve white stars                           chariot   major-07   laurel, rays, a great star
 *   pope        major-05    three crowns, one on the other; `lappets`               merchant  pentacles-04   low turrets, a coin on top
 *   ace         swords-01   open, 60 wide, with palm and olive (rim at the origin; the Tower's crown lives in its own scene)
 *   queenWands  wands-13    band with leaves and yellow flowers                     kingWands     wands-14      flames
 *   queenCups   cups-13     tall, set with pearls                                   kingCups      cups-14       wide green cap, red cushions
 *   queenSwords swords-13   butterflies                                             kingSwords    swords-14     round arches on a dark band
 *   queenPentacles pentacles-13  closed arcade, two red plumes                      kingPentacles pentacles-14  gold peak with roses over laurel
 *
 *   wreath(k, n, { flower? })                laurel (wands-06, major-21, cups-02 left) or a chaplet of roses (cups-02 right). Same seat as a crown.
 *   glimmer(r, n, t)                         the Empress's stars, taking turns
 *   swayAce(r, n, t)                         palm and olive of the ace, chains with them
 *   palmFrond, oliveBranch(k, n, { length }) hang from the origin down −y
 */
import type { Clay, P2, V3 } from '../engine/clay';
import { hash, mix } from '../engine/color';
import { defineScene, held, wave, type Kit, type NodeOpts, type Rig } from '../engine/kit';
import { person, POSES, SKIN, type Look } from './people';
import { blade, BRONZE, face4, gem, GOLD, LEAF, pentacle, polish, stroke } from './regalia';

const RED = 0xc62f36, ICE = 0xe9f1f4, INNER = 0x8a4a1c, DARK = 0x3a2430;

// ---- a ring to build on: angles in degrees, 0 = brow, + = the wearer's left; heights from the rim
interface Seat { rx: number; rz: number; /** Growth of the ring per unit of height. */ flare: number }
const HEAD: Seat = { rx: 7.5, rz: 8.7, flare: 0.03 };
const on = (W: Seat, a: number, y: number, lift = 0): V3 => { const q = 1 + W.flare * y, t = (a * Math.PI) / 180; return [Math.sin(t) * (W.rx * q + lift), y, Math.cos(t) * (W.rz * q + lift)]; };
/** A piece cut out of sheet gold and bent round the ring: rows [height, from angle, to angle], lowest first. */
function panel(c: Clay, W: Seat, rows: readonly (readonly number[])[], n: number, col: number, o: { inner?: number; lift?: number } = {}): void {
  for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < n; i++) {
    const [y, a, b] = rows[j], [Y, A, B] = rows[j + 1], q = (u: number, v: number) => u + ((v - u) * i) / n, w = (u: number, v: number) => u + ((v - u) * (i + 1)) / n, m = ((q(a, b) + w(a, b)) / 2 / 180) * Math.PI;
    face4(c, on(W, q(a, b), y, o.lift), on(W, w(a, b), y, o.lift), on(W, q(A, B), Y, o.lift), on(W, w(A, B), Y, o.lift), col, [Math.sin(m), 0.05, Math.cos(m)], o.inner);
  }
}
/** A wall whose top follows a line of points [angle, height]. */
function skyline(c: Clay, W: Seat, y0: number, top: readonly P2[], col: number, inner = INNER): void {
  for (let i = 0; i < top.length - 1; i++) { const [a, y] = top[i], [b, Y] = top[i + 1], m = ((a + b) / 360) * Math.PI; if (b - a > 0.1) face4(c, on(W, a, y0), on(W, b, y0), on(W, a, y), on(W, b, Y), col, [Math.sin(m), 0.05, Math.cos(m)], inner); }
}
/** The same few points `n` times round. Angles within one bay. */
const around = (n: number, bay: readonly P2[], from = 0): P2[] => { const w = 360 / n, p = Array.from({ length: n }, (_, i) => bay.map(([a, y]): P2 => [from + a + i * w, y])).flat(); return [...p, [p[0][0] + 360, p[0][1]]]; };
/** Work on the face of the ring at one spot: +z outward, +y up. */
const face = (c: Clay, W: Seat, a: number, y: number, lift: number, f: () => void, roll = 0): void => { c.at(on(W, a, y, lift), [0, a, roll], f); };
/** Flat shape facing +z: rows [y, x from, x to]. */
export function cutout(c: Clay, rows: readonly (readonly number[])[], z: number, col: number, back?: number): void {
  for (let j = 0; j < rows.length - 1; j++) { const [y, a, b] = rows[j], [Y, A, B] = rows[j + 1]; face4(c, [a, y, z], [b, y, z], [A, Y, z], [B, Y, z], col, [0, 0, 1], back); }
}
/** Flat round thing facing +z: pearl, rivet, stone. */
export const dot = (c: Clay, x: number, y: number, z: number, r: number, col: number, n = 6, back?: number): void => { const p = (i: number): V3 => { const a = ((i + 0.5) / n) * Math.PI * 2; return [x + Math.cos(a) * r, y + Math.sin(a) * r, z]; }; for (let i = 0; i < n / 2 - 1; i++) face4(c, p(i), p(n - 1 - i), p(i + 1), p(n - 2 - i), col, [0, 0, 1], back); };
/** A cut stone in a dark setting, facing +z. */
const stone = (c: Clay, x: number, y: number, r: number, col: number): void => { dot(c, x, y, 0, r * 1.35, BRONZE, 8); c.gloss(() => c.at([x, y, 0.05], [90, 0, 0], () => gem(c, [[0, r], [r * 0.45, r * 0.6], [r * 0.45, 0]], 6, col, 30))); };
export const bead = (c: Clay, x: number, y: number, z: number, r: number, col: number, n = 6): void => { c.at([x, y, z], 0, () => gem(c, [[-r, 0], [-r * 0.45, r * 0.95], [r * 0.45, r * 0.95], [r, 0]], n, col)); };
/** Star of `n` points facing +z, a light and a dark half to every point. */
export function star(c: Clay, n: number, R: number, r: number, light: number, dark: number, deep = 0.5): void {
  for (let i = 0; i < n; i++) { const p = (q: number, l: number): V3 => { const a = Math.PI / 2 + (q * Math.PI) / n; return [Math.cos(a) * l, Math.sin(a) * l, 0]; }; for (const s of [-1, 1]) for (const z of [deep, -deep]) face4(c, [0, 0, z], p(i * 2 + s, r), p(i * 2, R), p(i * 2, R), (s > 0) === (z > 0) ? light : dark, [0, 0, z]); }
}
/** An open rose facing +z: five petals and a heart. */
export function rose(c: Clay, r: number, col: number, heart = 0xf2c23e, z = 0): void {
  const dark = mix(col, 0x4a1030, 0.35);
  for (let i = 0; i < 5; i++) { const p = (q: number, l: number, h: number): V3 => { const a = Math.PI / 2 + ((i + q) * Math.PI * 2) / 5; return [Math.cos(a) * l * r, Math.sin(a) * l * r, z + h * r]; }; for (const s of [-0.42, 0.42]) face4(c, [0, 0, z + 0.05], p(s, 0.86, 0.32), p(0, 0.55, 0.1), p(0, 1, 0.2), s < 0 ? col : dark); }
  dot(c, 0, 0, z + 0.36 * r, r * 0.34, heart);
}
/** Laurel lying along the ring: leaves in three rows, climbing from the nape to the brow on both sides. */
function laurel(c: Clay, W: Seat, y: number, col = LEAF, size = 1, rows = 3): void {
  const dark = mix(col, 0x1c3a34, 0.5);
  panel(c, W, [[y - 0.9 * size, -180, 180], [y + 0.9 * size, -180, 180]], 12, mix(col, 0x142a2c, 0.72), { lift: -0.2 });
  for (const s of [-1, 1]) for (let q = 0; q < rows; q++) for (let i = 0; i < 9; i++) {
    const a = s * (168 - i * 19.5 - q * 6), l = 3.5 * size * (0.92 + 0.16 * hash(i, q, 3)), up = (q - (rows - 1) / 2) * 1.25 * size, w = 0.72 * size;
    face(c, W, a, y + up, 0.45 + (q === 1 ? 0.45 : 0), () => c.at([0, 0, 0], [0, s * 13, s * (90 + (q - 1) * -9)], () => { for (const e of [-1, 1]) face4(c, [0, -l * 0.45, 0], [e * w, 0, -0.25], [0, l * 0.12, 0.2], [0, l * 0.62, 0.1], e * s < 0 ? col : dark); }));
  }
}

// ---- the crowns, rim at y 0
type Maker = (c: Clay, g: number, k: Kit, n: string, o: CrownOpts) => void;
const rim = (c: Clay, W: Seat, h: number, g: number, lift = 0.4) => { panel(c, W, [[0, -180, 180], [h, -180, 180]], 16, g, { lift, inner: INNER }); for (const y of [0, h]) panel(c, W, [[y, -180, 180], [y + 0.01, -180, 180]], 16, g, { lift: lift / 2 }); };
const line = (c: Clay, W: Seat, a: number, y0: number, y1: number, w = 0.32, col = BRONZE, lift = 0.12) => panel(c, W, [[y0, a - w * 3.8, a + w * 3.8], [y1, a - w * 3.8, a + w * 3.8]], 1, col, { lift });
const MAKE = {
  emperor(c, g) {
    const W = { ...HEAD, flare: 0.026 }, dark = mix(g, 0xb0621c, 0.45);
    polish(() => {
      skyline(c, W, 0, around(8, [[-22.5, 4.2], [-16, 5.7], [-6, 6.5], [6, 6.5], [16, 5.7]]), g);
      // Ribs and hollows of the closed top, drawn together under a cross.
      const D = [[4.2, 7.9, 9.0], [7.6, 7.1, 8.2], [10, 4.6, 5.3], [11.2, 1.4, 1.6]];
      gem(c, D, 16, (i) => (i & 1 ? g : dark), 90 + 11.25);
      gem(c, [[11, 1.5], [11.8, 1.8], [12.6, 0.8], [13, 0]], 6, g);
      rim(c, W, 1.1, g);
    });
    c.box(0, 14.3, 0, 1, 3.6, 1, 0, BRONZE); c.box(0, 14.7, 0, 3.4, 1, 1, 0, BRONZE);
    // Each panel has its own drawn arch.
    for (let i = 0; i < 8; i++) for (const [a, y, b, Y] of [[-22.5, 4.2, -16, 5.7], [-16, 5.7, -6, 6.5], [-6, 6.5, 6, 6.5], [6, 6.5, 16, 5.7], [16, 5.7, 22.5, 4.2]]) { const m = ((i * 45 + (a + b) / 2) * Math.PI) / 180, e = (u: number, v: number): V3 => on(W, i * 45 + u, v, 0.1); face4(c, e(a, y - 0.55), e(b, Y - 0.55), e(a, y + 0.1), e(b, Y + 0.1), BRONZE, [Math.sin(m), 0, Math.cos(m)], INNER); }
    for (let i = 0; i < 8; i++) { line(c, W, i * 45 + 22.5, 1.1, 4.2); face(c, W, i * 45, 3.5, 0.15, () => stone(c, 0, 0, 1.25, i & 1 ? RED : i === 0 ? ICE : 0x8fc4dc)); }
  },
  empress(c, g, k, n, o) {
    laurel(c, HEAD, 0.6, 0x4f8a48, 1);
    // Fine gold stems carry the stars: nine in a wide fan, three inside it.
    const at: P2[] = [[0, 12.6], [-3.5, 10.2], [3.5, 10.2], [-6.7, 7.9], [6.7, 7.9], [-9.3, 5.4], [9.3, 5.4], [-10.6, 1.9], [10.6, 1.9], [-3.1, 6.2], [3.1, 6.2], [0, 8.3]], deep = (x: number) => 9.6 - x * x * 0.075;
    polish(() => { for (const [x, y] of at) { const a = x * 0.62, z = (v: number) => HEAD.rz * Math.sqrt(Math.max(0, 1 - (v / HEAD.rx) ** 2)); if (y > 3) face4(c, [a - 0.22, 1, z(a)], [a + 0.22, 1, z(a)], [x - 0.22, y, deep(x) - 0.3], [x + 0.22, y, deep(x) - 0.3], g); } });
    for (const q of [0, 1]) k.clay(`${n}.stars${q}`, { parent: n, group: `${o.group ?? n}.stars`, res: 2.4, turn: -0.5 }, (s) => at.forEach(([x, y], i) => { if (i % 2 === q) s.at([x, y, deep(x)], [0, x * 4, -x * 1.6], () => star(s, 6, 1.95, 0.98, 0xffffff, 0xdfe2f0, 0.3)); }));
  },
  justice(c, g) {
    const W = { ...HEAD, flare: 0.036 };
    polish(() => {
      panel(c, W, [[0, -180, 180], [3.6, -180, 180]], 18, g, { inner: INNER });
      for (let i = 0; i < 6; i++) { const a = i * 60; panel(c, W, [[3.6, a - 17, a + 17], [7, a - 19, a + 19], [7.6, a - 20, a + 20]], 2, g, { inner: INNER }); }
    });
    // Courses of masonry, and one square stone over the brow.
    for (let i = 0; i < 18; i++) { const a = i * 20 + 10 * (i % 2), y = 0.9 + (i % 3) * 1.1; if (Math.abs(((a + 180) % 360) - 180) > 14) panel(c, W, [[y, a - 5, a + 4], [y + 0.36, a - 5, a + 4]], 1, BRONZE, { lift: 0.1 }); }
    for (let i = 0; i < 6; i++) panel(c, W, [[5.2, i * 60 - 9, i * 60 + 5], [5.56, i * 60 - 9, i * 60 + 5]], 1, BRONZE, { lift: 0.1 });
    face(c, W, 0, 2.3, 0.2, () => { cutout(c, [[-1.9, -1.9, 1.9], [1.9, -1.9, 1.9]], 0, BRONZE); cutout(c, [[-1.5, -1.5, 1.5], [1.5, -1.5, 1.5]], 0.1, ICE); c.gloss(() => cutout(c, [[-0.95, -0.95, 0.95], [0.95, -0.95, 0.95]], 0.2, 0x5aa6d4)); });
  },
  pope(c, g, k, n, o) {
    const dark = mix(g, 0xa85a1a, 0.5), body = [[0, 7.5, 8.7], [6.2, 8.2, 9.3], [12.2, 6.8, 7.6], [17.4, 3.6, 4], [19.6, 1.5, 1.6], [19.6, 0]];
    gem(c, body, 12, (i) => (i & 1 ? mix(g, dark, 0.45) : g), 15);
    // Three crowns: each a band, and clover leaves standing on it.
    for (const [y, rx, rz, m, s] of [[0, 7.7, 8.9, 8, 1], [6.4, 8.35, 9.45, 8, 1], [12.4, 6.9, 7.7, 6, 0.86]]) {
      const W: Seat = { rx, rz, flare: 0.01 };
      c.at([0, y, 0], 0, () => {
        polish(() => { panel(c, W, [[0, -180, 180], [1.7, -180, 180]], 12, g, { lift: 0.4 }); });
        for (let i = 0; i < m; i++) { const a = (i * 360) / m, e = ((a + 180) % 360) - 180; if (Math.abs(e) > 100) continue; line(c, W, a + 180 / m, 0.5, 1.2, 0.3, BRONZE, 0.45); face(c, W, a, 1.4, 0.5, () => { for (const [q, z, col] of [[0.42, 0, BRONZE], [0, 0.12, g]] as const) { cutout(c, [[0, -0.5 * s - q, 0.5 * s + q], [1.6 * s, -0.5 * s - q, 0.5 * s + q]], z, col); dot(c, -1.15 * s, 1.9 * s, z, 0.85 * s + q, col); dot(c, 1.15 * s, 1.9 * s, z, 0.85 * s + q, col); dot(c, 0, 3.2 * s, z + 0.02, 0.95 * s + q, col); } }); }
      });
    }
    polish(() => { for (const s of [-1, 0, 1]) c.at([s * 0.7, 19.4, 0], [0, 0, -s * 22], () => gem(c, [[0, 0.5], [2.4, 0.4], [2.6, 0.95], [3.2, 0.95], [3.2, 0]], 5, mix(g, BRONZE, 0.55))); });
    if (o.lappets) for (const [id, s] of [['L', 1], ['R', -1]] as const) k.clay(`${n}.lappet${id}`, { parent: n, at: [s * 7.4, 0.6, 1.4], rot: [-10, s * 24, s * 5], group: `${o.group ?? n}.lap${id}`, res: 2, turn: -0.1, wave: { from: [0, 0, 0], along: [0, -o.lappets, 0], amp: [1.4, 0, 1.2], cycles: 2, waves: 0.4 } }, (q) => {
      const L = o.lappets!, W = 1.7; for (let i = 0; i < 5; i++) { const y = -(L * i) / 5, Y = -(L * (i + 1)) / 5, w = W + i * 0.16, v = W + (i + 1) * 0.16; cutout(q, [[Y, -v, v], [y, -w, w]], 0, i === 3 ? BRONZE : g, 0xf4efe6); }
      cutout(q, [[-L - 1.4, -2.5, 2.5], [-L, -2.5, 2.5]], 0, BRONZE);
    });
  },
  chariot(c, g) {
    const W = { ...HEAD, flare: 0.02 };
    laurel(c, HEAD, 0.6, 0x4a7f58, 1);
    polish(() => {
      for (const a of [-84, -58, -34, 34, 58, 84]) panel(c, W, [[1.8, a - 12, a + 12], [7, a, a]], 1, g, { lift: 0.5, inner: INNER });
      face(c, W, 0, 6.6, 1.2, () => star(c, 8, 5.8, 2.8, mix(g, 0xc8741c, 0.42), g, 1));
    });
    // A slip of moon to either side of the star.
    face(c, W, 0, 5.2, 0, () => { for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const p = (q: number, r: number): V3 => { const a = ((8 + q * 13) * Math.PI) / 180; return [s * Math.cos(a) * r, Math.sin(a) * r, -Math.cos(a) * 3]; }, w = (q: number) => 0.85 * Math.sin((Math.PI * (q + 0.35)) / 5.7); face4(c, p(i, 7.6 - w(i)), p(i, 7.6 + w(i)), p(i + 1, 7.6 - w(i + 1)), p(i + 1, 7.6 + w(i + 1)), 0xfbeebc); } });
  },
  merchant(c, g, k, n, o) {
    const W = { ...HEAD, flare: 0.034 };
    polish(() => {
      panel(c, W, [[0, -180, 180], [3.9, -180, 180]], 18, g, { inner: INNER });
      for (let i = 0; i < 6; i++) { const a = i * 60; panel(c, W, [[3.9, a - 20, a + 20], [6.4, a - 21, a + 21]], 2, g, { inner: INNER }); }
      rim(c, W, 0.9, g, 0.3);
    });
    k.pivot(`${n}.coinrest`, { parent: n, at: [0, 5.6, 0], rot: [0, 0, 0] });
    pentacle(k, `${n}.coin`, { parent: `${n}.coinrest`, group: `${o.group ?? n}.coin`, r: 17.2, scale: 0.5, hold: 'rim', res: 1.8 });
  },
  queenWands(c, g) {
    const W = { ...HEAD, flare: 0.045 };
    polish(() => { skyline(c, W, 0, around(6, [[-30, 4], [-15, 4.6], [0, 5.6], [15, 4.6]]), g); rim(c, W, 1, g, 0.3); });
    // Leaves stand up behind three yellow flowers.
    for (let i = 0; i < 13; i++) { const a = -96 + i * 16; face(c, W, a, 3.8 + (i % 2) * 0.5, 0.5, () => c.at([0, 0, 0], [6, 0, (i % 3 - 1) * -20], () => blade(c, 4.4 + (i % 3) * 0.7, 0x5a9a58, 0.3))); }
    for (const [a, y, r] of [[8, 5.4, 1.9], [58, 5.6, 1.7], [-52, 5.4, 1.6]]) face(c, W, a, y, 1.6, () => { dot(c, 0, 0, 0, r * 1.22, 0x7a5a20, 8); dot(c, 0, 0, 0.1, r, 0xf8df6a, 8); dot(c, 0, 0, 0.2, r * 0.48, 0xc8742c); });
  },
  kingWands(c, g) {
    const W = { ...HEAD, flare: 0.05 };
    polish(() => {
      skyline(c, W, 0, around(5, [[-36, 3.2], [-22, 3.4], [0, 4.6], [22, 3.4]]), g); rim(c, W, 1.2, g, 0.3);
      // Each point a flame: a long tongue between two short ones.
      for (let i = 0; i < 5; i++) { const a = i * 72; for (const [d, w, h, lean] of [[-13, 10, 7.6, -7], [13, 10, 8.4, 9], [0, 14, 11, -5]]) panel(c, W, [[3.2, a + d - w, a + d + w], [h * 0.66, a + d - w * 0.74 + lean * 0.1, a + d + w * 0.74 + lean * 0.1], [h, a + d + lean, a + d + lean]], 1, g, { inner: INNER, lift: d ? 0 : 0.25 }); }
    });
    for (let i = 0; i < 5; i++) for (const d of [-6, 6]) face(c, W, i * 72 + 36 + d, 4.2, 0.1, () => stone(c, 0, 0, 0.95, RED));
  },
  queenCups(c, g) {
    const W = { ...HEAD, flare: 0.04 }, pearls = (a: number, y: number, n: number, r: number, R: number) => face(c, W, a, y, 0.15, () => { dot(c, 0, 0, 0, r * 1.5, BRONZE, 8); dot(c, 0, 0, 0.1, r, 0xfff3cf, 8); for (let i = 0; i < n; i++) { const t = (i / n) * Math.PI * 2; dot(c, Math.cos(t) * R, Math.sin(t) * R, 0.04, 0.62, BRONZE); } });
    polish(() => { skyline(c, W, 0, around(6, [[-30, 9.4], [-18, 8.2], [0, 7.7], [18, 8.2]]), g); rim(c, W, 1, g, 0.35); for (let i = 0; i < 6; i++) { const p = on(W, i * 60 + 30, 10, 0.2); bead(c, p[0], p[1], p[2], 1.15, g); } });
    for (let i = 0; i < 6; i++) { pearls(i * 60, 4.4, 7, 1.0, 2.3); for (const y of [2.2, 3.8, 5.4, 7]) face(c, W, i * 60 + 30, y, 0.15, () => dot(c, 0, 0, 0, 0.55, BRONZE)); }
  },
  kingCups(c, g) {
    const W = { ...HEAD, flare: 0.05 }, green = 0x3f6a4c;
    polish(() => { rim(c, W, 1.5, g, 0.4); });
    panel(c, W, [[1.4, -180, 180], [5.8, -180, 180]], 18, green);
    // A gold wave runs round the green.
    polish(() => { for (let i = 0; i < 18; i++) { const a = i * 20; panel(c, W, [[2.2, a - 2.6, a + 2.6], [4.2, a + 7.4, a + 12.6]], 1, g, { lift: 0.15 }); panel(c, W, [[2.2, a + 17.4, a + 22.6], [4.2, a + 7.4, a + 12.6]], 1, g, { lift: 0.18 }); } });
    // Cushions of red under arches of gold, a pearl at every joint.
    const T = { ...W, rx: W.rx + 0.2, rz: W.rz + 0.2 };
    for (let i = 0; i < 6; i++) {
      const a = i * 60;
      panel(c, T, [[5.6, a - 25, a + 25], [7.2, a - 24, a + 24], [8.2, a - 17, a + 17]], 3, RED, { lift: 0.5 });
      polish(() => { const arch = (q: number): P2 => { const t = (q / 8) * Math.PI; return [a - Math.cos(t) * 30, 5.8 + Math.sin(t) ** 0.7 * 2.8]; }; for (let q = 0; q < 8; q++) { const [A, y] = arch(q), [B, Y] = arch(q + 1); face4(c, on(T, A, y - 0.3, 0.7), on(T, B, Y - 0.3, 0.7), on(T, A, y + 0.75, 0.7), on(T, B, Y + 0.75, 0.7), g, [Math.sin((a * Math.PI) / 180), 0, Math.cos((a * Math.PI) / 180)], INNER); } });
    }
    gem(c, [[7.8, 9.6, 11], [9, 7.4, 8.4], [9.6, 3, 3.4], [9.6, 0]], 12, mix(RED, 0x5a1030, 0.3), 15);
    polish(() => { panel(c, T, [[5.2, -180, 180], [6.0, -180, 180]], 18, g, { lift: 0.55 }); for (let i = 0; i < 6; i++) { const p = on(T, i * 60 + 30, 7, 0.9); bead(c, p[0], p[1], p[2], 1.25, g); } bead(c, 0, 10.4, 0, 1.3, g); });
  },
  queenSwords(c, g) {
    const W = { ...HEAD, flare: 0.05 }, lobe = (s: number, x: number, w: number, h: number, lean: number, z: number, col: number, q = 0) => c.at([s * x, 0, z], [0, 0, -s * lean], () => cutout(c, [[-q, -w * 0.3 - q, w * 0.3 + q], [h * 0.4, -w * 0.86 - q, w * 0.86 + q], [h * 0.68, -w - q, w + q], [h * 0.9, -w * 0.68 - q, w * 0.68 + q], [h + q, -w * 0.26 - q, w * 0.26 + q]], 0, col, INNER));
    polish(() => { rim(c, W, 1.7, g, 0.35); });
    for (let i = 0; i < 5; i++) face(c, W, i * 72, 1.6, 0.25, () => {
      // A butterfly: two upper wings, two small ones below, red between.
      polish(() => { for (const s of [1, -1]) { lobe(s, 1.15, 1.95, 7.4, 17, 0, g); lobe(s, 1.6, 1.4, 4, 62, 0.25, g); } });
      c.limb([0, 1.2, -0.1], [0, 5.4, 0.1], 0.5, 0.5, DARK);
      for (const s of [1, -1]) { c.at([s * 1.15, 0, 0.1], [0, 0, -s * 17], () => { stroke(c, [-0.95, 5], [0, 5.7], 0.2, 0.45, 0.02, BRONZE); stroke(c, [0, 5.7], [0.95, 5], 0.45, 0.2, 0.02, BRONZE); }); c.limb([s * 0.35, 5, 0.2], [s * 0.8, 7.7, 0.2], 0.44, 0.44, DARK); }
      cutout(c, [[0.4, 0, 0], [1.9, -0.95, 0.95], [3.6, 0, 0]], 0.36, RED);
    });
  },
  kingSwords(c, g) {
    const W = { ...HEAD, flare: 0.035 }, arch = (a: number, w: number, h: number, y0: number, lift: number, col: number) => panel(c, W, [0, 0.35, 0.62, 0.82, 0.95, 1].map((v) => [y0 + h * v, a - w * Math.sqrt(1 - v * v * 0.94), a + w * Math.sqrt(1 - v * v * 0.94)]), 2, col, { lift, inner: INNER });
    polish(() => { for (const [a, w, h] of [[0, 27, 5.4], [54, 17, 3.8], [-54, 17, 3.8], [92, 16, 3.4], [-92, 16, 3.4], [128, 15, 3.4], [-128, 15, 3.4], [180, 27, 4]]) arch(a, w, h, 5, 0, g); });
    for (const [a, w, h] of [[0, 19, 3.6], [54, 10, 2.1], [-54, 10, 2.1]]) { arch(a, w, h, 5, 0.1, BRONZE); polish(() => arch(a, w - 3, h - 0.6, 5, 0.2, g)); }
    panel(c, W, [[2.2, -180, 180], [5.2, -180, 180]], 18, 0x31263a, { lift: 0.2 });
    for (let i = 0; i < 12; i++) face(c, W, i * 30, 3.7, 0.3, () => { polish(() => { dot(c, 0, 0, 0, 0.8, g); for (const s of [-1, 1]) { stroke(c, [s * 1.1, -0.7], [s * 2.0, 0.5], 0.5, 0.4, 0, g); } }); });
    polish(() => { rim(c, W, 2.3, g, 0.4); panel(c, W, [[4.9, -180, 180], [5.5, -180, 180]], 18, g, { lift: 0.35 }); for (const a of [27, -27, 73, -73]) { const p = on(W, a, 6.4, 0.5); bead(c, p[0], p[1], p[2], 1.15, g); } });
  },
  queenPentacles(c, g) {
    const W = { ...HEAD, flare: 0.022 };
    polish(() => {
      skyline(c, W, 0, around(10, [[-18, 7], [-9, 7.6], [0, 7.9], [9, 7.6]]), g);
      gem(c, [[7, 8.5, 9.8], [8.8, 7.4, 8.6], [10, 4, 4.8], [10.4, 0]], 10, (i) => (i & 1 ? g : mix(g, 0xc8741c, 0.3)), 90);
      rim(c, W, 1.1, g, 0.35); panel(c, W, [[6.7, -180, 180], [7.2, -180, 180]], 20, g, { lift: 0.25 });
    });
    // An arcade, and in every arch a drop.
    for (let i = 0; i < 10; i++) { const a = i * 36; panel(c, W, [[1.6, a - 12, a + 12], [4.4, a - 12, a + 12], [5.6, a - 8, a + 8], [6.1, a, a]], 2, BRONZE, { lift: 0.08 }); polish(() => panel(c, W, [[1.6, a - 9, a + 9], [4.3, a - 9, a + 9], [5.2, a - 5, a + 5], [5.5, a, a]], 2, g, { lift: 0.16 })); face(c, W, a, 2.7, 0.24, () => cutout(c, [[-0.9, -0.5, 0.5], [0, -0.75, 0.75], [1.5, 0, 0]], 0, DARK)); }
    // Two red plumes curl from a gold bud over the brow.
    face(c, W, 0, 8.6, -1.6, () => {
      for (const s of [1, -1]) { const e: P2[] = [[0.2, 0], [0.5, 2], [0.7, 4], [1.5, 6], [3.2, 7], [5, 6.4]], f: P2[] = [[0.2, 0], [2.6, 1], [3.5, 3], [3.6, 4.4], [4.1, 5.4], [5, 6.4]]; for (let i = 0; i < 5; i++) face4(c, [e[i][0] * s, e[i][1], 0], [f[i][0] * s, f[i][1], -0.4], [e[i + 1][0] * s, e[i + 1][1], 0], [f[i + 1][0] * s, f[i + 1][1], -0.4], i & 1 ? RED : mix(RED, 0x5a1030, 0.3)); }
      polish(() => bead(c, 0, 1.3, 0.5, 1.6, g));
    });
  },
  kingPentacles(c, g) {
    const W = { ...HEAD, flare: 0.05 };
    laurel(c, HEAD, 0.2, 0x4f8a48, 0.9, 2);
    c.at([0, 1.7, 0], 0, () => {
      polish(() => { skyline(c, W, 0, [[-180, 6], [-160, 4], [-130, 3.6], [-108, 5.4], [-86, 3.4], [-66, 3.6], [-52, 5.6], [-34, 4.2], [-14, 5.6], [0, 8.6], [14, 5.6], [34, 4.2], [52, 5.6], [66, 3.6], [86, 3.4], [108, 5.4], [130, 3.6], [160, 4], [180, 6]], g); rim(c, W, 0.9, g, 0.3); });
      for (const [a, y, r] of [[0, 8.4, 2.5], [54, 5.8, 2.2], [-54, 5.8, 2.2], [106, 5.4, 2], [-106, 5.4, 2]]) face(c, W, a, y, 0.5, () => { for (const s of [-1, 1]) c.at([s * r * 0.6, -0.5, -0.2], [0, 0, -s * 100], () => blade(c, r * 1.9, 0x5a9a48, 0.34)); rose(c, r, RED); });
    });
  },
} satisfies Record<string, Maker>;
export type CrownKind = keyof typeof MAKE | 'ace';
export interface CrownOpts extends NodeOpts {
  kind?: CrownKind;
  /** Height of its rim over the base of the skull (12.6), and how far it is pushed back or forward (−0.6). */
  y?: number; z?: number;
  /** Degrees it leans back (4). ace: degrees it tips toward us (13); −18 shows its underside, as on the card. */
  lean?: number;
  /** Wider or narrower round the head, 1.1 over a hood. */
  grow?: number;
  gold?: number;
  /** pope: length of the two ribbons behind the ears (none). 26 reaches the chest. */
  lappets?: number;
  res?: number;
}
export function crown(k: Kit, n: string, o: CrownOpts = {}): string {
  const { kind = 'emperor', y = 12.6, z = -0.6, lean = 4, grow = 1, gold = kind === 'merchant' ? 0xeaa844 : GOLD, res = 2.4, lappets: _l, at = [0, 0, 0], rot = [0, 0, 0], scale = 1, group = n, ...node } = o;
  if (kind === 'ace') return aceCrown(k, n, { gold, ...o });
  k.pivot(n, { ...node, group, scale: scale * grow, at: [at[0], at[1] + y, at[2] + z], rot: [rot[0] - lean, rot[1], rot[2]] });
  return k.clay(`${n}.gold`, { parent: n, group, res, turn: -0.05 }, (c) => (MAKE[kind] as Maker)(c, gold, k, n, { ...o, group }));
}
/** The Empress's stars take turns: call every frame. */
export function glimmer(r: Rig, n: string, t: number, beats = 4): void { for (const q of [0, 1]) r.move(`${n}.stars${q}`, 0, 0.35 * wave(t, beats, q * 0.5), 0); }

export interface WreathOpts extends NodeOpts { y?: number; z?: number; lean?: number; grow?: number; leaf?: number; /** Colour of roses set all round: a chaplet instead of a laurel. */ flower?: number; res?: number }
/** Laurel or a chaplet of roses, on the head like a crown. As a ring to hang up: `y: 0, lean: -90`. */
export function wreath(k: Kit, n: string, o: WreathOpts = {}): string {
  const { y = 12, z = -0.6, lean = 8, grow = 1, leaf = 0x5a8f45, flower, res = 2.4, at = [0, 0, 0], rot = [0, 0, 0], scale = 1, ...node } = o;
  return k.clay(n, { ...node, res, scale: scale * grow, at: [at[0], at[1] + y, at[2] + z], rot: [rot[0] - lean, rot[1], rot[2]] }, (c) => {
    laurel(c, HEAD, 0.6, leaf, flower === undefined ? 1.12 : 0.7, flower === undefined ? 3 : 2);
    if (flower !== undefined) for (let i = 0; i < 11; i++) face(c, HEAD, (i * 360) / 11, 0.8, 1, () => rose(c, 2.05, flower, mix(flower, 0xffd070, 0.7)), i * 40);
  });
}

// ================================================================= the crown of the ace, its palm and its olive
export interface BranchOpts extends NodeOpts { length?: number; color?: number; seed?: number; /** To which side it bows: 1 or −1. */ side?: 1 | -1; berries?: number; res?: number }
/** A frond hanging from the origin down −y: one bowed rib and long folded leaflets. ~100 long. */
export function palmFrond(k: Kit, n: string, o: BranchOpts = {}): string {
  const { length: L = 100, color = 0x4f8f45, side = 1, res = 2, seed = 1, ...node } = o, dark = mix(color, 0x1a3c34, 0.5);
  const rib = (v: number): V3 => [side * L * (0.13 * Math.sin(v * Math.PI * 0.95) + 0.06 * v), -L * v + L * 0.07 * Math.sin(v * Math.PI) * (v < 0.3 ? 1 : 0.6), 0];
  return k.clay(n, { ...node, res, turn: node.turn ?? -0.25 }, (c) => {
    const N = 17;
    for (const s of [1, -1]) for (let i = 0; i < N; i++) {
      const v = 0.02 + (i / N) * 0.9, p = rib(v), q = rib(v + 0.02), dir = Math.atan2(q[0] - p[0], q[1] - p[1]), long = L * (0.165 + 0.045 * hash(i, seed, s + 2)) * (0.55 + 0.75 * Math.sin(Math.PI * Math.min(1, v * 0.9 + 0.14))) * (s === side ? 1.05 : 0.8), a = dir + s * (0.62 - 0.36 * v), w = L * 0.021;
      const D: V3 = [Math.sin(a), Math.cos(a), 0], X: V3 = [D[1], -D[0], 0], z = s * 0.4 + (i % 2) * 0.5, g = (u: number, x: number, h: number): V3 => [p[0] + D[0] * u * long + X[0] * x * w + (u > 0.6 ? 0 : 0), p[1] + D[1] * u * long + X[1] * x * w - long * 0.12 * u * u, z + h];
      for (const e of [-1, 1]) { face4(c, g(0, 0, 0.3), g(0.35, e, -0.2), g(0.45, 0, 0.6), g(0.7, e * 0.7, 0), e * s < 0 ? color : dark); face4(c, g(0.45, 0, 0.6), g(0.7, e * 0.7, 0), g(1, 0, 0), g(1, 0, 0), e * s < 0 ? color : dark); }
    }
    for (let i = 0; i < 8; i++) { const a = rib(i / 9), b = rib((i + 1) / 9), w = L * 0.013 * (1 - i / 9); for (const z of [2.6, -1.8]) face4(c, [a[0] - w, a[1], z], [a[0] + w, a[1], z], [b[0] - w * 0.88, b[1], z], [b[0] + w * 0.88, b[1], z], mix(color, 0xf0e08a, 0.45)); }
  });
}
/** A drooping twig of olive with its berries, from the origin down −y. ~90 long. */
export function oliveBranch(k: Kit, n: string, o: BranchOpts = {}): string {
  const { length: L = 90, color = 0x5c8a4c, side = -1, berries = 0xb8323a, res = 2, seed = 3, ...node } = o;
  const twig = (v: number): V3 => [side * L * (0.07 * Math.sin(v * 2.4) + 0.028 * Math.sin(v * 9)), -L * v, 0];
  return k.clay(n, { ...node, res, turn: node.turn ?? -0.25 }, (c) => {
    for (let i = 0; i < 9; i++) { const a = twig(i / 9), b = twig((i + 1) / 9), w = L * 0.009; face4(c, [a[0] - w, a[1], 0], [a[0] + w, a[1], 0], [b[0] - w, b[1], 0], [b[0] + w, b[1], 0], 0x6b4a34); }
    for (let i = 0; i < 12; i++) for (const s of [1, -1]) { const v = 0.05 + (i + (s > 0 ? 0.35 : 0)) / 12.6, l = L * (0.135 - 0.03 * v) * (0.85 + 0.35 * hash(i, seed, s + 1)); c.at([...twig(v).slice(0, 2), s * 0.4] as unknown as V3, [10 * s, 20 * hash(i, 5, seed), s * (118 + 34 * hash(i, seed, 9 + s))], () => blade(c, l, (i + s) % 3 ? color : mix(color, 0xc8d890, 0.25), 0.19)); if (i % 3 === 1 && s > 0) { const p = twig(v + 0.03); dot(c, p[0] + s * L * 0.022, p[1], 1.4, L * 0.014, berries); } }
    const e = twig(1); c.at(e, [0, 0, 180], () => blade(c, L * 0.12, color, 0.2));
  });
}
/** The crown over the ace of swords: rim at the origin, 60 wide, tipped toward us so its ring shows. `.palm` hangs on the right, `.olive` on the left. */
function aceCrown(k: Kit, n: string, o: CrownOpts): string {
  const { gold: g = GOLD, res = 2, kind: _k, y: _y, z: _z, lean = 13, shadow, grow: _g, lappets: _l, group = n, ...node } = o, W: Seat = { rx: 28, rz: 17, flare: 0.012 }, cast: NodeOpts = shadow === undefined ? {} : { shadow };
  k.pivot(n, { ...node, group });
  k.pivot(`${n}.ring`, { parent: n, rot: [lean, 0, 0] });
  k.clay(`${n}.gold`, { parent: `${n}.ring`, group, res, turn: -0.1, ...cast }, (c) => {
    polish(() => {
      panel(c, W, [[0, -180, 180], [7.6, -180, 180]], 20, g, { inner: INNER }); rim(c, W, 1.7, g, 0.8); c.at([0, 6.2, 0], 0, () => panel(c, W, [[0, -180, 180], [1.6, -180, 180]], 20, g, { lift: 0.9, inner: INNER }));
      // Eight points, each a round clover on a waisted stem.
      for (let i = 0; i < 8; i++) face(c, W, i * 45 + 22.5, 7.4, 0, () => { cutout(c, [[0, -4.4, 4.4], [2.2, -1.6, 1.6], [3.6, -1.5, 1.5]], 0, g, INNER); for (const [x, y, r] of [[-2.5, 5, 2.1], [2.5, 5, 2.1], [0, 7.6, 2.5]]) dot(c, x, y, 0.05, r, g, 8, INNER); });
    });
    for (let i = 0; i < 8; i++) { face(c, W, i * 45, 3.9, 0.3, () => stone(c, 0, 0, 1.7, RED)); face(c, W, i * 45 + 22.5, 7.4, 0.25, () => dot(c, 0, 5.6, 0, 1, BRONZE)); }
  });
  // Two short chains with a drop.
  for (const [id, s] of [['L', 1], ['R', -1]] as const) k.clay(`${n}.chain${id}`, { parent: `${n}.ring`, at: [s * 14, 0.4, 14.6], rot: [-lean, 0, 0], group: `${group}.chain`, res, ...cast }, (c) => polish(() => { for (let i = 0; i < 3; i++) { stroke(c, [0, -i * 3.2], [0, -i * 3.2 - 3], 1.5, 0.9, 0, g); } gem(c, [[-15.4, 0], [-13, 1.6], [-9.4, 0.4], [-9.4, 0]], 6, g); }));
  oliveBranch(k, `${n}.olive`, { parent: n, at: [-29, 4, 4], group: `${group}.olive`, length: 74, side: -1, res, ...cast });
  palmFrond(k, `${n}.palm`, { parent: n, at: [28, 9, 4], group: `${group}.palm`, length: 97, side: 1, res, ...cast });
  return n;
}
/** Palm, olive and chains swing a little, each in its own time. */
export function swayAce(r: Rig, n: string, t: number, o: { beats?: number; amp?: number } = {}): void {
  const { beats = 2, amp = 1 } = o;
  r.turn(`${n}.palm`, 0, 0, 2.2 * amp * wave(t, beats)); r.turn(`${n}.olive`, 0, 0, 2.8 * amp * wave(t, beats, 0.2));
  for (const [id, p] of [['L', 0.1], ['R', 0.32]] as const) r.turn(`${n}.chain${id}`, 0, 0, 7 * amp * wave(t, beats * 2, p));
}

// ================================================================= studio
const field = (draw: (k: Kit) => void, tick?: (r: Rig, t: number) => void, top = 0x86b4c8) => defineScene({ loop: 6, build(k) {
  k.sky({ stops: [[-1, mix(top, 0xffffff, 0.2)], [1, top]] });
  k.light({ dir: [-0.66, 0.66, 0.36], tones: 'day', ink: 0.55, area: { r: 170, at: [0, 0, 0] } });
  draw(k);
}, tick, audio: { layers: [] } });
/** Heads in rows of three, their crowns on. */
const heads = (kinds: readonly (readonly [CrownKind | 'laurel' | 'roses', Look, Partial<CrownOpts>?, number?])[], top?: number) => field((k) => {
  kinds.forEach(([kind, look, o, yaw = 0], i) => {
    const n = `p${i}`, row = Math.floor(i / 3);
    k.pivot(`${n}.at`, { at: [(i % 3) * 62 - 62, -205 - row * 84, row * 66], rot: [0, yaw, 0] });
    person(k, n, POSES.stand, { ...look, parent: `${n}.at`, scale: 2 });
    if (kind === 'laurel' || kind === 'roses') wreath(k, `c${i}`, { parent: `${n}.skull`, ...(kind === 'roses' ? { flower: RED } : {}) }); else crown(k, `c${i}`, { kind, parent: `${n}.skull`, ...o });
  });
}, (r, t) => { kinds.forEach(([kind], i) => { r.show(`p${i}.blink`, false); if (kind === 'empress') glimmer(r, `c${i}`, held(t, 48)); }); }, top);
const LADY: Look = { sex: 'woman', skin: SKIN.fair, hair: { style: 'long', color: 0xe0a63e }, top: { color: 0xe8e4da } }, LORD: Look = { skin: SKIN.warm, face: { mood: 'stern' }, hair: { style: 'bob', color: 0xc98a34 }, top: { color: 0xb8323a, neck: 'high' } };
export const majors = heads([
  ['emperor', { ...LORD, age: 'old', hair: { style: 'long', color: 0xe6e2dc }, beard: { style: 'long', color: 0xe6e2dc } }], ['empress', LADY], ['justice', { ...LORD, hair: { style: 'bob', color: 0xe0b860 } }],
  ['pope', { ...LORD, hair: { style: 'short', color: 0xe6e2dc } }, { lappets: 26 }], ['chariot', { ...LORD, hair: { style: 'curls', color: 0xd89a44 }, top: { color: 0x7fb4d0 } }], ['merchant', { ...LORD, hair: { style: 'short', color: 0x2c2028 }, top: { color: 0x2c2430 } }],
]);
export const suitsA = heads([
  ['queenWands', { ...LADY, hair: { style: 'bob', color: 0x6a4028 }, top: { color: 0xe0c040 } }], ['kingWands', { ...LORD, hair: { style: 'bob', color: 0xc0402c }, top: { color: 0x3f6f58 } }, {}, -50], ['queenCups', { ...LADY, hair: { style: 'bun', color: 0xd88a44 } }, {}, -30],
  ['kingCups', { ...LORD, hood: { color: 0x9fc0d0, up: true }, top: { color: 0xb8b840 } }, { grow: 1.12 }], ['queenSwords', { ...LADY, hair: { style: 'long', color: 0xb8402c } }, {}, 50], ['kingSwords', { ...LORD, hood: { color: 0xc8402c, up: true }, top: { color: 0x9fd0e2 } }, { grow: 1.12 }],
]);
export const suitsB = heads([
  ['queenPentacles', { ...LADY, hair: { style: 'long', color: 0x2c3a34 }, top: { color: 0xb8323a } }, {}, -30], ['kingPentacles', { ...LORD, hair: { style: 'bob', color: 0x4a2c20 }, top: { color: 0x2c2430 } }], ['laurel', { ...LORD, hair: { style: 'bob', color: 0xc98a34 } }],
  ['laurel', { ...LORD, hair: { style: 'short', color: 0x3a2420 } }, {}, 50], ['roses', { ...LORD, hair: { style: 'curls', color: 0x2c2028 } }, {}, -40], ['laurel', { ...LADY, hair: { style: 'curls', color: 0xb8622c } }],
], 0xc8a24a);
export const ace = field((k) => crown(k, 'a', { kind: 'ace' }), (r, t) => swayAce(r, 'a', held(t, 48)), 0xc6bbbb);
export const studio = majors;
