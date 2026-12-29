/**
 * Up the still heddle: two iron staves with a space between, 88 m, and the harbour somebody built round it. Net-menders and lamplighters did, to tie a town to the one thing that had
 * stopped moving, and they had one idea and used it seven times: a round landing on ribs from an iron collar (landing.ts). The big one at the foot lies half on the Creel's roof and has
 * a gangway to the town's gate; five more go up, each with its lantern under it; the last has a gangway to the Harness. In the head of the heddle burns the harbour light.
 * Between the staves for whoever climbs walls. By the rings outside for whoever throws a line: what is pink is an arm with a ring on it, and nothing else is.
 * Every landing shuts one half of the space, so nobody falls further than the last one. Who misses a ring comes down on the big one.
 */
import type { Coat, Mason } from '../../../areas/mason';
import type { Shape } from '../../types';
import { numerals } from '../../kits/bearers';
import { beam, deco, lamp, laced, ring, shade, tube, turned, type P } from './kit';
import { stageEdge, townGate } from './moorgate';
import { davit, trimQuay } from './laundry';
import { landed, painted } from './paint';
import { boards as plank, green, iron as grey, washing } from './bits';
import { STAVE, bent, boards, bollard, coil, collar, cope, floor, gangway, landing, lantern, nose, perch, rib, sling, steel, toward } from './landing';

export { STAVE };
/** Heights of the decks. */
export const DECKS = [0, 17, 35, 53, 71, 88];
/** Which half of the space is open at each deck: -1 north, 1 south. One climbs out through that, and steps off beside it. */
const hole = (i: number) => (i % 2 ? 1 : -1);

/** The arms with the rings on. Nothing else up here has it. */
const pink = 0xf0408c;
const iron = { ...grey, tex: 'reediron', tint: 0xc4ced6 },
  line = { tex: 'twist', tint: 0xfff0d0, solid: 'cloth', cell: 6 } as const;

/** Where the staves end, and the light stands on them. */
const HEAD = 92.4;
/** The big one's half width, and the others'. */
const BIG = 11.3,
  R = 6.3;

export const mooring: Shape = (m, r) => {
  r.daylight();
  r.outlook();
  const { x: X, z: Z, gap, thick, deep } = STAVE,
    out = gap + thick,
    stave = { ...iron, tex: 'reedSteel', tint: 0x495969, uv: 4, cell: 4 };

  // The staves: one long flat each, with a seam where the smith stopped for the night.
  for (const s of [-1, 1]) {
    m.box(X + s * (gap + thick / 2), -0.6, Z, thick, HEAD + 0.6, deep, stave, 'tb');
    // Two rolled edges and the dark face between them, burnished
    // by the harness. Keep the paint and the hand seam on the flat.
    const x = X + s * (gap + thick / 2);
    const lip = deco({ ...stave, tint: 0xb7d2d4, glow: 0.51 });
    for (const end of [-1, 1]) {
      const z = Z + end * deep / 2;
      for (const hand of [-1, 1]) {
        const u = x + hand * (thick / 2 - 0.064);
        m.bar([u, 0, z], [u, HEAD, z], 0.072, hand === 1 ? lip : { ...lip, tint: 0x728c98 }, 7);
      }
      for (const y of DECKS) {
        const bracket = deco({ ...steel, tint: 0x324457 });
        m.box(x, y + 0.05, z + end * 0.045, 1.07, 0.78, 0.1, bracket);
        for (const k of [-1, 1]) {
          const u = x + k * 0.35;
          m.bar([u, y + 0.58, z + end * 0.09], [u, y + 0.58, z + end * 0.19], 0.098, lip, 6);
        }
      }
    }
    for (const y of [29, 46.5, 64.5]) m.box(X + s * (gap + thick / 2), y, Z, thick + 0.1, 0.3, deep + 0.1, { ...iron, tint: 0x98a8b4, cell: 9 });
  }

  DECKS.forEach((y, i) => {
    const h = hole(i);
    if (i) {
      const top = i === DECKS.length - 1,
        q = r.doors['ha-moor'].at,
        to: [number, number, number] = [q[0], q[2] - 0.05, 1.6],
        [lx, lz] = nose(R, 0, 0.12);
      landing(m, { y, r: R, ...(top ? { mouths: [[toward(to[0], to[1]), 2.1]] } : {}) });
      if (top) sling(m, y, to, trimQuay(m, gangway(m, y, R, 2.1, to)), 3.5, HEAD - 0.4, { own: true });
      m.box(X, y - 0.2, Z - (h * deep) / 4, gap * 2, 0.2, deep / 2, floor);
      m.box(X, y - 0.5, Z - h * 0.14, gap * 2 - 0.02, 0.47, 0.26, rib);
      // Which one it is, as on a stair.
      for (const s of [-1, 1]) numerals(m, X + s * (out + 0.02), y + 1.5, Z + (s > 0 ? -1.1 : 1.6), (s * Math.PI) / 2, i, 2.3, 0x4a6478);
      landed(m, i, y, X, Z + h * 1.8, gap);
      // Its lantern, on the end of a rib, on the side one comes in from: five of them in a row, from below.
      lantern(m, r, lx, y - 0.46, lz);
    }
    // The way on: laced on both walls as far up as the next deck.
    const next = DECKS[i + 1];
    if (!next) return;
    const z = Z + hole(i + 1) * 1.8;
    laced(m, X - gap, y + 0.3, z, next - y - 0.8, { yaw: Math.PI / 2 });
    laced(m, X + gap, y + 0.3, z, next - y - 0.8, { yaw: -Math.PI / 2 });
    painted(m, i, y, next, X, Z, gap, out, z);
    // And outside, for whoever has a line: three rings on arms, and beyond each of the first two a small landing to come down on and look for
    // the next. First north, then south, then in over the edge of the next deck.
    const side = X + 8;
    for (const [k, x, z, way] of [[0.28, side, 1, -1], [0.66, side, 1.2, 1], [1 + 1.4 / (next - y), side - 1.1, 1.2, 0]] as const) {
      const at: P = [x, y + (next - y) * k, z];
      // Not to stand on: whoever came down on one was left on a stick with nothing under them.
      // A painted spar and its brace, each in an iron shoe on the stave; where they meet a collar, and one on the end.
      const stick: Coat = { tex: 'washedoak', tint: pink, glow: 0.35, solid: false, cell: 6 },
        root = X + out,
        // It ends short of the ring: whoever is drawn up to that goes on past it, and an iron reaches the rest of the way to the cord.
        tip = x - 0.7,
        up = (u: number) => at[1] + 1.15 - (0.16 * (u - root)) / (tip - root),
        knee = root + 2.8;
      tube(m, [[root + 0.05, up(root), z], [tip, up(tip), z]], (t) => 0.15 - 0.05 * t, stick, { n: 8, caps: false });
      tube(m, [[root + 0.05, at[1] - 0.6, z], [knee, up(knee) - 0.1, z]], 0.1, stick, { n: 7, caps: false });
      tube(m, [[tip - 0.05, up(tip), z], [x - 0.07, up(tip) + 0.03, z]], 0.022, { ...iron, solid: false }, { n: 4, caps: false });
      tube(m, ring(x, up(tip) + 0.03, z, 0.075, { n: 6 }), 0.02, { ...iron, solid: false }, { n: 4, caps: false });
      shoe(m, root, up(root), z, 0.17, 0);
      shoe(m, root, at[1] - 0.6, z, 0.12, Math.atan2(up(knee) + 0.5 - at[1], 2.8));
      for (const [u, k] of [[knee - 0.12, 0.17], [knee + 0.14, 0.17], [tip - 0.04, 0.13]] as const) m.bar([u - 0.05, up(u), z], [u + 0.05, up(u), z], k, { ...iron, solid: false, cell: 9 }, 8);
      m.box(knee, up(knee) - 0.27, z, 0.34, 0.2, 0.05, { ...iron, solid: false, cell: 9 });
      // A rag hung over the end of it, with two tails (the third one's by the stave and short, for there one comes in under the arm): that is how one knows it from below, and which way the wind is.
      const [u0, u1, long] = way ? [tip - 1.24, tip - 0.14, 1.55] : [root + 0.72, root + 1.5, 0.6],
        mid = (u0 + u1) / 2,
        rag: Coat = { tex: 'cloth', tint: pink, glow: 0.45, double: true, sway: true, solid: false, cell: 9 },
        lap = (u: number, down: number): P => [u, up(u) - 0.09 - down * long, z + 0.02];
      m.quad(lap(u0, 0.75), lap(u1, 0.75), lap(u1, 0), lap(u0, 0), rag, [[0, 0.6], [0.6, 0.6], [0.6, 0], [0, 0]]);
      m.quad(lap(u0, 1.3), lap(u0 + 0.09, 1.26), lap(mid, 0.75), lap(u0, 0.75), rag, [[0, 1], [0.07, 0.97], [0.3, 0.6], [0, 0.6]]);
      m.quad(lap(u1 - 0.09, 1.26), lap(u1, 1.3), lap(u1, 0.75), lap(mid, 0.75), rag, [[0.53, 0.97], [0.6, 1], [0.6, 0.6], [0.3, 0.6]]);
      for (const u of [u0 + 0.06, u1 - 0.06]) m.bar([u - 0.035, up(u), z], [u + 0.035, up(u), z], 0.15, { ...line, solid: false }, 8);
      r.mark('ring', ...at);
      if (way) perch(m, side + 0.5, at[1] - 1.7, 1 + way * 3.6);
    }
  });

  foot(m, r);
  stageEdge(m, r);
  davit(m, DECKS[DECKS.length - 1]);

  // The harbour light, on the head of the heddle: the last thing one climbs to, and from the town the first one sees.
  m.box(X, HEAD, Z, out * 2 + 0.7, 0.45, deep + 0.7, { ...steel, tint: 0x6c7a84 });
  const [glass, eight] = [HEAD + 0.45, (k: number, q: number): P => [X + Math.sin((k + 0.5) * 0.7854) * q, 0, Z + Math.cos((k + 0.5) * 0.7854) * q]];
  turned(m, X, glass, Z, [[0, 1.5], [0.3, 1.5], [0.3, 1.32]], 8, { ...steel, tint: 0x6c7a84 }, { turn: 0.3927 });
  turned(m, X, glass + 0.3, Z, [[0, 1.3], [1.75, 1.3]], 8, { tint: 0xffc27a, glow: 0.85, solid: 'glass' }, { turn: 0.3927, caps: false });
  turned(m, X, glass + 2.05, Z, [[0, 1.75], [0.16, 1.75], [0.85, 0.55], [1.05, 0.5], [1.15, 0]], 8, { ...steel, tint: 0x6c7a84 }, { turn: 0.3927 });
  for (let k = 0; k < 8; k++) {
    const [x, , z] = eight(k, 1.34);
    m.bar([x, glass + 0.25, z], [x, glass + 2.1, z], 0.08, { ...steel, solid: false, tint: 0x4c5860 }, 4);
  }
  m.lamp(X, glass + 1.1, Z + 2.4, 0xffc27a, 20, 2.6);
  r.halo(X, glass + 1.2, Z, 0xffc27a, 7, 0.7, 0.06);

  // First lift: washing, one long line of it from the landing down to the Creel's roof. It gets the best wind in the valley, when there is one.
  const mast: P = [-14.5, 5.4, 6];
  m.bar([mast[0], -0.4, mast[2]], [mast[0], mast[1] + 0.3, mast[2]], 0.14, { ...rib, solid: 'wood' }, 7, 0.1);
  washing(m, [X - R + 0.2, 16.6, Z + 0.6], mast, [0xf4ecdc, 0xe8dcc4, 0xf4ecdc, 0xecd8cc, 0xf4ecdc, 0xe8e4d6, 0xf4ecdc], 2.6);

  // Second: the harbour-master's hut, no bigger than he needed. It leans on the heddle, and its roof does too.
  m.at(X - out, DECKS[2], Z, 0, () => {
    const wall: Coat = { ...plank, tint: green, cell: 4 },
      [w, d, lo, hi] = [2.9, 3.4, 2.5, 3.7],
      up = (x: number) => hi + ((lo - hi) * -x) / w,
      side = (z: number, s: number, a: number, b: number, y0 = 0) => {
        const f: P[] = [[a, y0, z], [b, y0, z], [b, up(b), z], [a, up(a), z]];
        m.quad(...((s > 0 ? f : f.reverse()) as [P, P, P, P]), wall);
      };
    // North wall whole; in the south one the door, in the west one a window with the lamp in it.
    for (const s of [-1, 1]) side(-d / 2 + 0.06 * s, s, -w, 0);
    for (const s of [-1, 1]) side(d / 2 + 0.06 * s, s, -w, -1.7), side(d / 2 + 0.06 * s, s, -1.7, -0.5, 2.2), side(d / 2 + 0.06 * s, s, -0.5, 0);
    m.box(-w, 0, 0, 0.12, 1.1, d, wall, 'b');
    m.box(-w, 2, 0, 0.12, lo - 2, d, wall);
    for (const s of [-1, 1]) m.box(-w, 1.1, s * (d / 4 + 0.3), 0.12, 0.9, d / 2 - 0.6, wall, 'tb');
    m.quad([-w, 1.1, -0.6], [-w, 1.1, 0.6], [-w, 2, 0.6], [-w, 2, -0.6], { tint: 0xffc27a, glow: 0.8, solid: false, double: true });
    for (const x of [-w, -1.7, -0.5]) m.box(x, 0, d / 2, 0.16, x === -w ? lo : 2.3, 0.2, { ...rib, solid: 'wood' }, 'b');
    m.box(-1.1, 2.2, d / 2, 1.36, 0.14, 0.2, rib);
    m.quad([-w - 0.35, up(-w - 0.35) + 0.12, d / 2 + 0.35], [0, hi + 0.12, d / 2 + 0.35], [0, hi + 0.12, -d / 2 - 0.35], [-w - 0.35, up(-w - 0.35) + 0.12, -d / 2 - 0.35], { tex: 'shingle', tint: 0x8c6c58, solid: 'wood', cell: 3 });
    m.quad([-w - 0.35, up(-w - 0.35), -d / 2 - 0.35], [0, hi, -d / 2 - 0.35], [0, hi, d / 2 + 0.35], [-w - 0.35, up(-w - 0.35), d / 2 + 0.35], rib);
    for (const s of [-1, 1]) beam(m, [-w - 0.35, up(-w - 0.35) + 0.06, s * (d / 2 + 0.35)], [0, hi + 0.06, s * (d / 2 + 0.35)], 0.08, 0.2, rib);
    beam(m, [-w - 0.35, up(-w - 0.35) + 0.06, -d / 2 - 0.38], [-w - 0.35, up(-w - 0.35) + 0.06, d / 2 + 0.38], 0.08, 0.2, rib);
    m.box(-1.6, 0.8, -1.15, 1.8, 0.08, 0.9, rib);
    for (const x of [-2.4, -0.8]) m.box(x, 0, -0.8, 0.1, 0.8, 0.1, deco(rib), 'tb');
    m.zone('shelter', -w / 2, 0, 0, w, 2.7, d);
  });
  lamp(m, r, X - out - 1.4, DECKS[2] + 3.1, Z - 0.2, { drop: 0.7, reach: 9, power: 2 });
  r.mark('page', X - out - 1.1, DECKS[2] + 1.3, Z + 0.4);
  // The post hangs outside so the boatman can leave it without knocking.
  const hook = X - out - 2.3;
  for (const s of [-1, 1]) beam(m, [hook, DECKS[2] + 1.94, Z + 1.81], [hook + s * 0.42, DECKS[2] + 1.27, Z + 1.84], 0.042, 0.069, { ...rib, solid: false });
  m.bar([hook, DECKS[2] + 1.94, Z + 1.7], [hook, DECKS[2] + 1.94, Z + 1.87], 0.06, { ...iron, solid: false }, 7);
  r.mark('post', hook, DECKS[2] + 1.26, Z + 1.84);

  // Under the third, the weather. It hangs about here, two hundred metres over the sill, and goes nowhere, like everything else. It is quite small.
  r.mist(X, 41.5, Z, 25, 8, 25, 0xfbf6ee, 0.085);
  m.zone('wind', 0, 56, 0, 36, 13, 36, { way: [-3.2, 0, 0.6] });
  // The lee of a sail made of old ticking. Two bent outriggers
  // span the bench. The open end looks west into the valley.
  const seat = DECKS[4], base = X - 4.4;
  const canvas = deco({ tex: 'cloth', tint: 0xfbe3c1, glow: 0.61, double: true });
  const arm = deco({ ...steel, tint: 0x385262 });
  const path = (t: number, across: number): P => [base + 2.1 - t * 3.18,
    seat + 3.76 - 0.96 * t - 0.43 * Math.sin(Math.PI * t) - 0.16 * (1 - across ** 2),
    Z + 1 + across * 1.78];
  for (const k of [-1, 1]) {
    tube(m, Array.from({ length: 13 }, (_, i) => path(i / 12, k)), 0.072, arm, { n: 7 });
    beam(m, [base + 2.1, seat + 1.6, Z + 1 + k * 1.78], path(0.72, k), 0.11, 0.14, arm);
    m.bar(path(k < 0 ? 0 : 1, -1), path(k < 0 ? 0 : 1, 1), 0.058, arm, 7);
  }
  for (let i = 0; i < 11; i++) {
    const l = i / 5.5 - 1, h = l + 1 / 5.5;
    const cloth = i % 4 === 1 ? { ...canvas, tint: 0x477b80 } : canvas;
    for (let j = 0; j < 12; j++) {
      const a = j / 12, b = (j + 1) / 12;
      m.quad(path(a, l), path(b, l), path(b, h), path(a, h), cloth);
    }
    const hem = (v: number, u: number): P => { const [x, y, z] = path(1, v); return [x - 0.045, y - u, z]; };
    m.quad(path(1, l), path(1, h), hem(h, 0.18), hem(l, 0.18), cloth);
    m.tri(hem(l, 0.18), hem(h, 0.18), hem((l + h) / 2, 0.26), cloth);
  }
  for (const s of [-1, 1]) {
    beam(m, [base + 0.27, seat + 0.35, Z + 1 + s * 1.24], [base + 0.37, seat + 1.15, Z + 1 + s * 1.24], 0.1, 0.11, arm);
    m.box(base + 0.35, seat + 0.81 + s * 0.12, Z + 1, 0.12, 0.21, 3, deco({ ...floor, tint: 0x498584 }));
  }
  m.box(X - 4.4, DECKS[4] + 0.42, Z + 1, 0.6, 0.1, 3, floor);
  for (const s of [-1.2, 1.2]) m.box(X - 4.4, DECKS[4], Z + 1 + s, 0.5, 0.42, 0.12, deco(rib), 'tb');
  r.mark('bench', X - 4.4, DECKS[4] + 0.52, Z + 1, -Math.PI / 2);

  r.mark('spawn.top', 8.5, 88.35, 9, Math.PI);
  r.mark('spawn.hut', X + 4, DECKS[2] + 0.1, Z, -Math.PI / 2);
};

/** What a pole `r` thick stands in, where it comes out of a stave's outer face at x: a plate with four bolts and a collar, which looks up by `lean`. */
function shoe(m: Mason, x: number, y: number, z: number, r: number, lean: number) {
  const c: Coat = { ...iron, tint: 0x7c8890, solid: false, cell: 99 },
    [w, h] = [r * 4, r * 5];
  m.box(x + 0.045, y - h / 2, z, 0.09, h, w, c, 'w');
  m.bar([x + 0.05, y, z], [x + 0.05 + Math.cos(lean) * r * 2.4, y + Math.sin(lean) * r * 2.4, z], r * 1.35, c, 8);
  for (const u of [-1, 1]) for (const v of [-1, 1]) m.box(x + 0.105, y + v * (h / 2 - 0.07) - 0.035, z + u * (w / 2 - 0.07), 0.05, 0.07, 0.07, { ...c, tint: 0xb4bec4 }, 'wtb');
}

/** The window in the Creel's roof: how far its frame goes each way, and how high its sash is hinged, for that is something that moves (rooms.live.ts). Waist high: one falls in on purpose. */
export const WINDOW = { x: 1.72, z: 1.92, rim: 0.22, y: 0.9 };

/** The foot: the big landing, the Creel's roof that half of it lies on, and in the roof a window. */
function foot(m: Mason, r: Parameters<Shape>[1]) {
  const { x: X, z: Z, gap, thick, deep } = STAVE,
    q = r.doors['se-mooring'].at,
    [hx, , hz] = r.doors['cr-behind'].at,
    to: [number, number, number] = [q[0], q[2] - 0.05, 2.4],
    way = toward(to[0], to[1]),
    west = -1.5,
    mouth = 3.1,
    /** A point on the big floor: so far out, that way. */
    on = (a: number, d: number): [number, number] => [X + Math.sin(a) * d, Z + Math.cos(a) * d];
  boards(m, { y: 0, r: BIG, mouths: [[way, mouth], [west, 2.3]], n: 48, board: 0.95, deep: 0.6 });
  m.box(X, -0.2, Z, gap * 2, 0.2, deep, floor);
  collar(m, 0.34, 0.68, 0.2);
  townGate(m, r);
  sling(m, 0, to, trimQuay(m, gangway(m, 0, BIG, mouth, to, 2.9)), 4.9, 13.85, { r: 0.2 });
  // The town's own two ropes come in at the gate through an iron eye, low along the gangway's edge, and are made fast on either side of its mouth. What is left of each lies beside it.
  for (const s of [-1, 1]) {
    const [bx, bz] = on(way + s * 0.36, BIG - 1.5),
      eye: P = [q[0] + s * 2.02, 0.34, q[2] - 0.7];
    bollard(m, bx, 0, bz);
    // The west rope is taken down through two brass fairleads and under the loading bay.
    const onRope = (t: number, h = eye[1] + (0.6 - eye[1]) * t - 0.7 * t * (1 - t)): P =>
      [eye[0] + (bx + s * 0.3 - eye[0]) * t, h, eye[2] + (bz - eye[2]) * t];
    if (s < 0) for (const t of [0.45, 0.82]) {
      const [x, , z] = onRope(t);
      m.bar([x, -0.24, z], [x, 0.19, z], 0.16, { ...steel, tint: 0xc09858, solid: false }, 10);
    }
    const course = s > 0 ? Array.from({ length: 8 }, (_, i) => onRope(i / 7)) :
      [eye, onRope(0.21), onRope(0.42, 0.25), onRope(0.45, 0.15), onRope(0.46, -0.32), onRope(0.81, -0.32), onRope(0.82, 0.15), onRope(0.85, 0.26), onRope(1)];
    tube(m, course, 0.075, { ...line, solid: false, tint: 0xe8d8b6 }, { n: 6, caps: true });
    m.box(eye[0], 0, eye[2] - 0.02, 0.5, 0.56, 0.2, { ...steel, cell: 9 }, 'b');
    coil(m, ...((([x, z]) => [x, 0, z]) (on(way + s * 0.6, BIG - 1.7)) as [number, number, number]), 0.9, way + s);
  }
  for (const s of [-1, 1]) lamp(m, r, q[0] + s * 1.7, 3.7, q[2] - 1.1, { drop: 0.5, size: 1.5, reach: 11, power: 1.7 });
  // Halfway out a ring of darker boards lies let in: under it runs the timber that the ribs carry.
  for (let i = 0; i < 48; i++) {
    const [a, b] = [i, i + 1].map((k) => (k / 48) * Math.PI * 2),
      [p, u, v, w] = [on(a, 7.6), on(b, 7.6), on(b, 7.05), on(a, 7.05)].map(([x, z]): P => [x, 0.012, z]);
    m.quad(p, u, v, w, { ...cope, solid: false, tint: shade(0x9a7450, i % 6 ? 1 : 0.86) });
  }
  // Where something heavy once came down, new boards the other way, and since this is Selvage they are not nailed but sewn.
  {
    const [x, z] = on(0.42, 9.3);
    m.at(x, 0, z, 0.24, () => {
      for (let i = 0; i < 6; i++) m.box(-1.45 + (i + 0.5) * 0.483, -0.04, ((i * 3) % 4) * 0.05 - 0.08, 0.475, 0.075, 2.1 + ((i * 5) % 3) * 0.14, { ...floor, tint: shade(0xe6d4b0, 0.95 + (i % 3) * 0.04), cell: 9 }, 'b');
      for (let i = 0; i < 6; i++) for (const s of [-1, 1]) m.bar([-1.3 + i * 0.52, 0.045, s * 0.92], [-1.12 + i * 0.52, 0.035, s * 1.36], 0.035, { ...line, solid: false, tint: 0x9a6a52 }, 5);
      for (let i = 0; i < 4; i++) for (const s of [-1, 1]) m.bar([s * 1.24, 0.045, -0.75 + i * 0.5], [s * 1.68, 0.035, -0.6 + i * 0.5], 0.035, { ...line, solid: false, tint: 0x9a6a52 }, 5);
    });
  }
  // The other half hangs out over the drop. For that the east stave goes on down, and four ribs come out of a shoe on it.
  const [sx, low] = [X + gap + thick / 2, -6];
  m.box(sx, low - 1.4, Z, thick, -low + 0.8, deep, { ...iron, uv: 4, cell: 4 }, 't');
  m.box(sx, low - 0.4, Z, thick + 0.34, 0.8, deep + 0.34, steel);
  for (let i = 0; i < 4; i++) {
    const a = ((i + 0.5) / 4) * Math.PI,
      [s, c] = [Math.sin(a), Math.cos(a)],
      k = Math.min((thick / 2 + 0.17) / s, (deep / 2 + 0.17) / Math.max(1e-6, Math.abs(c)));
    bent(m, [sx + s * k, low, Z + c * k], [X + s * (BIG - 0.5), -0.42, Z + c * (BIG - 0.5)], 0.42, 0.52, rib, 5);
    beam(m, [X + s * (BIG - 0.5), -0.36, Z + c * (BIG - 0.5)], [X + s * (BIG + 0.35), -0.36, Z + c * (BIG + 0.35)], 0.42, 0.42, deco(rib));
  }
  // The roof: long courses, the same as on the houses down there. It has nothing on it but a window.
  const roof: Coat = { tex: 'shingle', tint: 0x6c5450, solid: 'wood', cell: 3 },
    { x: wx, z: wz, rim, y: sill } = WINDOW;
  for (const [x0, x1, z0, z1] of [[-18, hx - wx, -10, 18], [hx + wx, 2, -10, 18], [hx - wx, hx + wx, -10, hz - wz], [hx - wx, hx + wx, hz + wz, 18]]) m.box((x0 + x1) / 2, -0.62, (z0 + z1) / 2, x1 - x0, 0.32, z1 - z0, roof, 'b'), m.quad([x0, -0.62, z0], [x1, -0.62, z0], [x1, -0.62, z1], [x0, -0.62, z1], { tex: 'plank', tint: 0x967869, solid: false, cell: 6 });
  // Where the landing lies on it, lead is dressed up against the boards, and the ends of the timbers it lies on look out over that.
  for (let i = 0; i < 30; i++) {
    const [a, b] = [i, i + 1].map((k) => 3.42 + (k / 30) * 2.72),
      p = (a: number, d: number, h: number): P => [on(a, d)[0], h, on(a, d)[1]];
    m.quad(p(a, BIG + 0.3, -0.285), p(b, BIG + 0.3, -0.285), p(b, BIG - 0.02, -0.16), p(a, BIG - 0.02, -0.16), { ...steel, solid: false, tint: 0x8c98a4 });
  }
  // And on the west side it has no coping but an apron of boards, trodden hollow, down on to the slates.
  {
    const f = Math.sqrt(BIG * BIG - 2.3 * 2.3),
      [x, z] = on(west, f);
    m.at(x, 0, z, west, () => {
      for (let i = 0; i < 6; i++) {
        const [u, v] = [i, i + 1].map((k) => -2.3 + (k / 6) * 4.6),
          l = 1.7 + ((i * 5) % 3) * 0.16;
        m.quad([u, -0.27, l], [v, -0.27, l], [v, 0.01, -0.1], [u, 0.01, -0.1], { ...floor, tint: shade(0xb09a78, 0.94 + ((i * 7) % 4) * 0.04) });
        m.quad([u, -0.31, l], [v, -0.31, l], [v, -0.27, l], [u, -0.27, l], rib);
      }
      for (const s of [-1, 1]) m.tri([s * 2.3, -0.3, 0], [s * 2.3, -0.3, 1.75], [s * 2.3, 0, 0], { ...rib, double: true });
    });
  }
  // Where the coping all but touches the frame it carries a breast of boards. Without it one ran off the edge there and was over the coaming and in before one had meant to.
  {
    const [from, to, bays, d] = [-1.14, -0.64, 3, BIG - 0.25],
      da = (to - from) / bays,
      long = 2 * d * Math.sin(da / 2);
    for (let i = 0; i <= bays; i++) {
      const a = from + i * da,
        [x, z] = on(a, d);
      m.at(x, 0.14, z, a, () => m.box(0, 0, 0, 0.2, 0.86, 0.2, { ...rib, solid: 'wood' }, 'b'));
      if (i === bays) continue;
      const [u, w] = on(a + da / 2, d * Math.cos(da / 2));
      m.at(u, 0.14, w, a + da / 2, () => {
        m.box(0, 0.04, 0, long - 0.16, 0.6, 0.09, { ...floor, tint: shade(0xb8966c, 0.96 + (i % 2) * 0.05) });
        m.box(0, 0.68, 0, long - 0.16, 0.1, 0.17, rib);
      });
    }
  }
  for (const s of [-1, 1]) {
    m.box(hx + s * (wx - rim / 2), -0.62, hz, rim, sill + 0.6, wz * 2, rib);
    m.box(hx, -0.62, hz + s * (wz - rim / 2), (wx - rim) * 2, sill + 0.6, rim, rib, 'ew');
    // What the sash lies back against when it is open.
    m.box(hx - wx - 0.91, -0.32, hz + s * 1.5, 0.29, sill + 2.25, 0.29, { ...rib, solid: 'wood' }, 'b');
    beam(m, [hx - wx - 2.1, -0.32, hz + s * 1.5], [hx - wx - 0.97, sill + 1.3, hz + s * 1.5], 0.13, 0.15, deco(rib));
  }
  m.bar([hx - wx - 0.91, sill + 1.93, hz - 1.75], [hx - wx - 0.91, sill + 1.93, hz + 1.75], 0.14, { ...rib, solid: 'wood' }, 10);
  // Flash the coaming below the moving sash. The irons continue down the inside of the well.
  const lip = deco({ tex: 'girder', tint: 0xe0ab62, glow: 0.5 });
  for (const s of [-1, 1]) {
    m.box(hx + s * (wx - rim / 2), sill - 0.13, hz, rim + 0.05, 0.12, wz * 2, lip);
    m.box(hx, sill - 0.13, hz + s * (wz - rim / 2), (wx - rim) * 2, 0.12, rim + 0.05, lip);
    for (const k of [-1, 1]) {
      const x = hx + s * (wx - 0.1), z = hz + k * (wz - 0.1);
      m.box(x, -0.29, z, 0.31, 1.19, 0.31, deco({ tex: 'girder', tint: 0x567064, glow: 0.45 }));
      for (const y of [0.03, 0.63]) m.box(x, y, z, 0.34, 0.1, 0.34, lip);
    }
    m.bar([hx + s * 0.52, sill - 0.14, hz + wz - 0.25], [hx + s * 0.52, -0.61, hz + wz - 0.25], 0.064, lip, 6);
  }
  for (let i = 0; i < 4; i++) m.bar([hx - 0.56, 0.61 - i * 0.39, hz + wz - 0.25], [hx + 0.56, 0.61 - i * 0.39, hz + wz - 0.25], 0.059, lip, 7);
  m.lamp(hx, -0.9, hz, 0xffb060, 10, 2.4);
  r.halo(hx, 0.2, hz, 0xffb060, 5, 0.5, 0.1);
  r.mark('hole', hx, 0.3, hz);
}
