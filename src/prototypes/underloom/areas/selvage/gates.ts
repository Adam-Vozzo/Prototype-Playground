/** Two gates: the lace one, with the goods quay behind it, and one nobody opens, with the green coming through it. */
import type { ShapeKit } from '../../world/types';
import type { Coat, P } from '../mason';
import { tube } from '../../world/kits/line';
import { half } from './hull';
import { drawn, oak, tint, trim, type Kit } from './kit';

const iron: Coat = { tex: 'iron', tint: 0x5a5148, solid: false, cell: 9 },
  wire = drawn(iron, 1.15);
/** A scroll of ironwork, uncurling from its own middle. */
function curl(k: Kit, x: number, y: number, z: number, r: number, from: number, turns: number, w = 0.055) {
  const n = Math.ceil(Math.abs(turns) * 8),
    p = (i: number): P => {
      const t = i / n,
        a = from + turns * 2 * Math.PI * t,
        q = r * (0.16 + 0.84 * t);
      return [x + Math.cos(a) * q, y + Math.sin(a) * q, z];
    };
  tube(k.m, Array.from({ length: n + 1 }, (_, i) => p(i)), w, wire, { n: 3 });
}
/** A scroll standing on a rail: it winds down to its foot at x, y and runs out along the top, the way `turns` goes. */
function scroll(k: Kit, x: number, y: number, z: number, r: number, turns: number, w: number) {
  curl(k, x, y + r, z, r, (-0.5 - 2 * turns) * Math.PI, turns, w);
  k.m.bar([x - Math.sign(turns) * 0.06, y, z], [x + Math.sign(turns) * r * 1.5, y, z], w, wire, 4);
}
/** The goods gate's opening: its middle, how wide it is, how high its sides go before they begin to lean together, and how high it is in the middle. */
export const GATE = { x: 2, z: -30, w: 5.8, h: 4.9, top: 8.1 };
/** From the street's side of it to the quay's, seen from GATE.z. */
const FRONT = 0.1,
  BACK = -2.7,
  /** Where its leaves hang. */
  LEAF = -1.1;
/** The opening's outline from left to right, u 0..1. Nobody drew it with compasses: it leans a hand towards the river. */
const bow = (u: number, wide = 0): [number, number] => {
  const a = Math.PI * (1 - u),
    r = GATE.w / 2 + wide;
  return [Math.cos(a) * r - Math.sin(a) * 0.14, GATE.h + Math.sin(a) * (GATE.top - GATE.h + wide)];
};
/** How high the gatehouse is over x: it hangs between its shoulders like a cloth between pegs, the other way up. */
const HALF = 5.7,
  eaves = (x: number) => 11.3 - 0.052 * (x + 0.5) ** 2 - (Math.abs(x) > 3.4 ? 0.5 : 0) + 0.06 * Math.sin(x * 2.3);

/** The goods gate, without its leaves: a house of stone with a way through it, stitched round the edge with rope so that it shan't fray. */
export function laceGate(k: Kit) {
  const { m } = k,
    { x, z, w, h } = GATE,
    rubble: Coat = { tex: 'stone', tint: 0xb8a07e, foot: 0.45, cell: 2.4 },
    dressed: Coat = { tex: 'slab', tint: 0xcbb592, solid: 'stone', cell: 3 },
    n = 12;
  m.at(x, 0, z, 0, () => {
    // Both faces: what is over the way through, and what is beside it.
    const face = (a: P, b: P, c: P, d: P, front: boolean, coat = rubble) => (front ? m.quad(a, b, c, d, coat) : m.quad(b, a, d, c, coat));
    for (const [q, front] of [[FRONT, true], [BACK, false]] as const) {
      for (let i = 0; i < n; i++) {
        const [x0, y0] = bow(i / n),
          [x1, y1] = bow((i + 1) / n);
        face([x0, y0, q], [x1, y1, q], [x1, eaves(x1), q], [x0, eaves(x0), q], front);
      }
      for (const s of [-1, 1]) {
        const [u, v] = s < 0 ? [-HALF, -w / 2] : [w / 2, HALF],
          c = (u + v) / 2;
        for (const [e, f] of [[u, c], [c, v]]) face([e, 0, q], [f, 0, q], [f, eaves(f), q], [e, eaves(e), q], front);
      }
    }
    for (const s of [-1, 1]) {
      const e = s * HALF,
        i = (s * w) / 2,
        side = (at: number, top: number, out: number) => (out > 0 ? m.quad([at, 0, FRONT], [at, 0, BACK], [at, top, BACK], [at, top, FRONT], rubble) : m.quad([at, 0, BACK], [at, 0, FRONT], [at, top, FRONT], [at, top, BACK], rubble));
      side(e, eaves(e), s);
      side(i, h, -s);
      // A foot to each pier, and a ledge where the arch begins.
      m.box((e + i) / 2, 0, (FRONT + BACK) / 2, HALF - w / 2 + 0.36, 0.8, FRONT - BACK + 0.4, { ...dressed, foot: 0.4 }, 'b');
      m.box((e + i) / 2 - s * 0.06, h - 0.24, (FRONT + BACK) / 2, HALF - w / 2 + 0.3, 0.3, FRONT - BACK + 0.36, dressed);
      // Long and short stones up the edge of the opening.
      for (let j = 0; j < 6; j++) {
        const long = j % 2 ? 0.62 : 0.98;
        m.box(i + (s * long) / 2 - s * 0.05, 0.8 + j * 0.645, FRONT + 0.02, long, 0.6, 0.3, { ...dressed, tint: [0xd2bd98, 0xbfa888, 0xc9b08a][j % 3], cell: 9 }, 'n');
      }
      k.banner(s * 4.35, 7.7, s < 0 ? 'eye' : 'comb', 1.25, 3.3, 0.62);
      m.at(0, 0, FRONT + 0.05, 0, () => k.wallLamp(s * 3.55, 4.1, { out: 1, radius: 10, power: 1.5 }));
      // Lace fence out to the rail on each side, higher than anybody's hands go from a jump.
      const far = s * half(z) - x;
      k.rail([[e, 0, 0], [far - s * 0.3, 0, 0]], 4.2, 'lace');
      for (let j = 0; j < 2; j++) scroll(k, e + s * (1.2 + j * 2.4), 4.27, 0, 0.42, s * -1.2, 0.045);
    }
    // The way through, and a rib in it for the leaves to shut against.
    for (let i = 0; i < n; i++) {
      const [x0, y0] = bow(i / n),
        [x1, y1] = bow((i + 1) / n);
      m.quad([x0, y0, BACK], [x1, y1, BACK], [x1, y1, FRONT], [x0, y0, FRONT], { ...rubble, tint: 0x9c866c });
      const [a0, b0] = bow(i / n, -0.22),
        [a1, b1] = bow((i + 1) / n, -0.22),
        [f, g] = [LEAF + 0.5, LEAF + 0.12];
      m.quad([a0, b0, f], [a1, b1, f], [x1, y1, f], [x0, y0, f], dressed);
      m.quad([a0, b0, g], [a1, b1, g], [a1, b1, f], [a0, b0, f], dressed);
    }
    // Its stones, no two as long, and the stitches over them: down the face, round the edge, and on to the next.
    const q = 15,
      out = FRONT + 0.24,
      thread: Coat = { tex: 'rope', tint: 0xd8b878, cell: 9, solid: false },
      hem: P[] = [];
    for (let i = 0; i < q; i++) {
      const [u, v] = [(i + 0.04) / q, (i + 0.96) / q],
        long = i === 7 ? 1.35 : i % 2 ? 0.8 : 1.05,
        [a, b, c, d] = [bow(u, -0.03), bow(v, -0.03), bow(v, long), bow(u, long)],
        coat: Coat = { ...dressed, tint: [0xd6c29c, 0xbca482, 0xcab28c, 0xb89c80][(i * 7) % 4], cell: 9 },
        at = ([e, f]: [number, number], g: number): P => [e, f, g];
      m.quad(at(a, out), at(b, out), at(c, out), at(d, out), coat);
      m.quad(at(d, out), at(c, out), at(c, FRONT), at(d, FRONT), coat);
      m.quad(at(a, out), at(d, out), at(d, FRONT), at(a, FRONT), coat);
      m.quad(at(c, out), at(b, out), at(b, FRONT), at(c, FRONT), coat);
      const [e, f] = bow(i / q, 1.32);
      hem.push([e, f, FRONT + 0.1]);
      if (i) tube(m, [[e, f, FRONT + 0.1], [...bow(i / q, 0.6), out + 0.1], [...bow(i / q, -0.06), out + 0.02], [...bow(i / q, -0.08), FRONT - 0.5]] as P[], 0.075, thread, { n: 5 });
    }
    hem.push([...bow(1, 1.32), FRONT + 0.1] as P);
    tube(m, hem, 0.085, thread, { n: 5 });
    // The roof: a course of slabs that stick out, and tiles going back from it.
    const cuts = [-HALF - 0.3, -4.6, -3.4, -3.39, -1.7, 0, 1.7, 3.39, 3.4, 4.6, HALF + 0.3];
    for (let i = 1; i < cuts.length; i++) {
      const [x0, x1] = [cuts[i - 1], cuts[i]],
        [y0, y1] = [eaves(x0), eaves(x1)];
      if (x1 - x0 < 0.1) {
        m.box(x0, Math.min(y0, y1) - 0.1, (FRONT + BACK) / 2, 0.3, Math.abs(y1 - y0) + 0.5, FRONT - BACK + 0.8, dressed, 'b');
        continue;
      }
      k.beam([x0, y0, FRONT + 0.16], [x1, y1, FRONT + 0.16], 0.5, 0.34, dressed);
      k.beam([x0, y0, BACK - 0.16], [x1, y1, BACK - 0.16], 0.5, 0.34, dressed);
      const c = (FRONT + BACK) / 2,
        tile: Coat = { tex: 'shingle', tint: 0x7a5a4c, cell: 2 };
      m.quad([x0, y0 + 0.14, FRONT + 0.3], [x1, y1 + 0.14, FRONT + 0.3], [x1, y1 + 1, c], [x0, y0 + 1, c], tile);
      m.quad([x1, y1 + 0.14, BACK - 0.3], [x0, y0 + 0.14, BACK - 0.3], [x0, y0 + 1, c], [x1, y1 + 1, c], tile);
    }
    // Somebody lives up there, or did: two small windows, not level.
    m.at(0, 0, FRONT + 0.02, 0, () => {
      for (const [px, py] of [[-2.55, 8.55], [2.7, 8.75]]) {
        k.panel(px, py, 0.72, 1, 'lit', 0.03, { glow: 0.88 });
        m.box(px, py - 0.12, 0.08, 1, 0.12, 0.24, { ...trim, cell: 9 }, 'nb');
      }
    });
    k.pennants([-3.3, eaves(-3.3) - 0.35, FRONT + 0.4], [3.3, eaves(3.3) - 0.35, FRONT + 0.4], 0.5);
    k.lantern(-0.1, GATE.top - 0.05, LEAF + 1.1, { drop: 0.9, radius: 11, power: 1.5, size: 1.7 });
    m.box(0, 0, (FRONT + BACK) / 2, w, 0.05, FRONT - BACK, { ...dressed, tint: tint.pale }, 'b');
  });
  watchBox(k);
  // Beyond: three pots at the end of a long arm, and the quay (world/regions/selvage/quay.ts).
  for (const [i, h0, r, c] of [[0, 0.5, 0.24, undefined], [1, 0.4, 0.2, 0x7a6a5a], [2, 0.35, 0.17, undefined]] as const) k.pot(x + 2.5 - i * 0.46, 0, z - 3.1 + (i % 2) * 0.14, h0, r, c);
}

/** Where a leaf turns: `s` -1 west, 1 east. */
export const hinge = (s: number): P => [GATE.x + s * (GATE.w / 2 - 0.08), 0, GATE.z + LEAF];
/** One of the two leaves, from its hinge towards the middle. Wrought, and as high as the arch is where it stands. */
export function gateLeaf(k: Kit, s: number) {
  const { m } = k,
    long = GATE.w / 2 - 0.14,
    high = (u: number) => GATE.h + (GATE.top - GATE.h) * Math.sqrt(Math.max(0, 1 - ((long - u) / (GATE.w / 2 + 0.02)) ** 2)) - 0.34,
    at = (u: number, y: number): P => [-s * u, y, 0],
    n = 8;
  for (const [y, r] of [[0.12, 0.07], [0.34, 0.05], [1.5, 0.05], [3.6, 0.055], [4.6, 0.06]]) m.bar(at(0, y), at(long, y), r, iron, 5);
  m.bar(at(0, 0.05), at(0, high(0.02)), 0.085, iron, 6);
  m.bar(at(long, 0.05), at(long, high(long)), 0.075, iron, 6);
  for (let i = 0; i < 8; i++) m.bar(at((long * i) / 8, high((long * i) / 8)), at((long * (i + 1)) / 8, high((long * (i + 1)) / 8)), 0.075, iron, 5);
  for (let i = 1; i < n; i++) {
    if (s > 0 && i === 3) continue; // one bar short: Hob can fit an arm through and water the pots outside
    m.bar(at((long * i) / n, 0.34), at((long * i) / n, high((long * i) / n)), 0.035, iron, 4);
  }
  // Sheet iron at the foot, a band of lace over one's head, and scrolls: the way between is for looking through.
  m.quad(at(s < 0 ? 0 : long, 0.15), at(s < 0 ? long : 0, 0.15), at(s < 0 ? long : 0, 0.34), at(s < 0 ? 0 : long, 0.34), { ...iron, double: true });
  m.quad(at(s < 0 ? 0 : long, 3.6), at(s < 0 ? long : 0, 3.6), at(s < 0 ? long : 0, 4.6), at(s < 0 ? 0 : long, 4.6), { tex: 'lace', tint: 0x3c362f, solid: false, double: true }, [[0, 0.5], [2, 0.5], [2, 1], [0, 1]]);
  for (const [u, y, r, t] of [[0.8, 5.5, 0.46, 1.4], [1.9, 5.7, 0.62, -1.5], [2.15, 6.85, 0.36, 1.3], [0.62, 2.3, 0.3, 1.2], [2.2, 2.3, 0.3, -1.2]]) curl(k, -s * u, y, 0.05, r, t > 0 ? 0 : Math.PI, s * t, 0.045);
  for (const y of [0.9, 4.6]) m.box(-s * 0.1, y - 0.12, 0, 0.5, 0.24, 0.12, { ...iron, tint: 0x8a7358 });
  m.clip((-s * long) / 2, 0, 0, long, GATE.top - 0.6, 0.16, 'grate');
}

/** Where Hob sits out the rain: a clock-case of a hut, tarred inside, with everything he owns on two shelves. */
function watchBox(k: Kit) {
  const { m } = k,
    tar: Coat = { tex: 'plank', tint: 0x5c4a38, cell: 1.4, foot: 0.3 };
  m.at(7.3, 0, -28.95, -0.12, () => {
    m.box(0, 0, 0, 2.5, 0.14, 1.5, { ...oak, tint: tint.board }, 'b');
    m.box(0, 0.14, -0.62, 2.2, 3, 0.12, tar, 'b');
    for (const s of [-1, 1]) {
      m.box(s * 1.08, 0.14, -0.05, 0.12, 3, 1.2, tar, 'b');
      k.beam([s * 1.1, 0.1, 0.6], [s * 1.02, 3.2, 0.6], 0.16, 0.16);
      k.beam([s * 1, 2.45, 0.6], [s * 0.45, 3, 0.6], 0.09, 0.09, trim, 'tb');
      m.quad([s < 0 ? -1.5 : 0, s < 0 ? 3.02 : 3.75, 0.95], [s < 0 ? 0 : 1.5, s < 0 ? 3.75 : 3.02, 0.95], [s < 0 ? 0 : 1.5, s < 0 ? 3.75 : 3.02, -0.95], [s < 0 ? -1.5 : 0, s < 0 ? 3.02 : 3.75, -0.95], {
        tex: 'shingle',
        tint: 0x7a5a48,
        cell: 1.2,
      });
      m.quad(
        [s < 0 ? 0 : 1.5, s < 0 ? 3.7 : 2.97, 0.95], [s < 0 ? -1.5 : 0, s < 0 ? 2.97 : 3.7, 0.95],
        [s < 0 ? -1.5 : 0, s < 0 ? 2.97 : 3.7, -0.95], [s < 0 ? 0 : 1.5, s < 0 ? 3.7 : 2.97, -0.95], tar
      );
    }
    m.tri([-1.2, 3.1, 0.6], [1.2, 3.1, 0.6], [0, 3.72, 0.6], { ...tar, solid: false });
    m.tri([1.2, 3.1, -0.6], [-1.2, 3.1, -0.6], [0, 3.72, -0.6], { ...tar, solid: false });
    m.tri([-1.2, 3.1, -0.58], [1.2, 3.1, -0.58], [0, 3.72, -0.58], { ...tar, solid: false });
    k.beam([-1.2, 3.12, 0.6], [1.2, 3.12, 0.6], 0.14, 0.14);
    for (const [y, w] of [
      [1.5, 1.2],
      [2.1, 2],
    ]) {
      const x = (2 - w) / 2;
      m.box(x, y, -0.42, w, 0.05, 0.28, { ...oak, tint: tint.board, solid: false });
      for (let i = 0; i < w * 3; i++)
        m.lathe(
          x - w / 2 + 0.2 + i * 0.32, y + 0.05, -0.42, [[0, 0.07], [k.pick(0.1, 0.24), 0.08], [0.27, 0.04]], 6,
          { tex: 'sv-wash', tint: [0x8fa08e, 0xb0805c, 0xc7b48c][i % 3], solid: false, cell: 9 }, false
        );
    }
  });
}

/** The Shaft. It is under the terrace, it is sealed, and it breathes: `amount` of the mist this returns is how deeply. */
export function shaftGate(k: Kit, r: ShapeKit) {
  const { m } = k;
  m.at(-9, 0, -8.7, Math.PI / 2, () => {
    const stone: Coat = { tex: 'stone', tint: 0x8f8a72, foot: 0.55, cell: 1.3 },
      wet: Coat = { tex: 'stone', tint: 0x66705a, foot: 0.4, cell: 1.8 },
      rust: Coat = { tex: 'iron', tint: 0xa8623e, solid: false, cell: 9 },
      w = 3.2,
      h = 3.8;
    m.arch(0, 0, -0.35, 4.6, 4.96, w, h, 0.7, stone, 8);
    for (const s of [-1, 1]) m.box(s * 1.95, 0, 0.22, 0.6, 3.1, 0.4, { ...stone, tint: 0x969078 }, 'nb');
    // Throat behind the bars.
    const D = -4.5,
      a = w / 2 + 0.2;
    m.quad([-a, 0, -0.7], [-a, 0, D], [-a, h, D], [-a, h, -0.7], wet);
    m.quad([a, 0, D], [a, 0, -0.7], [a, h, -0.7], [a, h, D], wet);
    m.quad([-a, h, D], [a, h, D], [a, h, -0.7], [-a, h, -0.7], wet);
    m.quad([-a, 0.02, -0.7], [a, 0.02, -0.7], [a, 0.02, D], [-a, 0.02, D], wet);
    m.quad([-a, 0, D], [a, 0, D], [a, h, D], [-a, h, D], { ...wet, tint: 0xa9c29b, glow: 0.55 });
    // Bars, a bar across the bars, and a plank across that, in case.
    for (let i = 0; i < 9; i++) {
      if (i === 5) continue;
      const x = -w / 2 + 0.2 + (i * (w - 0.4)) / 8;
      m.bar([x, 0, -0.42], [x, h - 1.6 + Math.sqrt(Math.max(0, 2.56 - x * x)), -0.42], 0.06, rust, 5);
    }
    for (const y of [0.9, 2.2]) k.beam([-w / 2, y, -0.4], [w / 2, y, -0.4], 0.14, 0.1, rust);
    m.clip(0, 0, -0.42, w, h, 0.12, 'grate');
    k.beam([-1.75, 1.35, 0.06], [1.8, 1.75, 0.06], 0.26, 0.16, { ...oak, tint: tint.board });
    k.fascia(0, 4.15, 'shaft', 1.9);
    k.drip([-2.2, 4.98, 0.06], [2.2, 4.98, 0.06], 1.2);
    k.tufts([-2.3, 0, 0.4], [2.3, 0, 0.35], 9, 0.55, 0x7c9a6c);
    for (const [x, z] of [
      [-1.1, 0.25],
      [0.9, 0.3],
      [0.2, -0.6],
    ])
      m.card(x, 0, z, 1.1, 0.9, x, { tex: 'grass', tint: 0x7fa070, sway: true, cell: 9 });
    m.lamp(0, 1.6, -2.2, 0x9fe08c, 9, 1.7);
    m.lamp(0, 0.7, 1.1, 0x86c47c, 6.5, 0.95);
    k.halo(0, 1.8, -2.4, 0x7fae74, 5, 0.5, 0.02);
    k.halo(0.2, 2.9, 0, 0x7fae74, 3.2, 0.24, 0.02);
    // Turned by hand: a mist's box doesn't turn with the frame.
    // One, half in and half out: the air of the whole town is the other, and there is room for two.
    r.mist(0, 0, -0.2, 4.6, 3.2, 8.6, 0x9fc48c, 0.1);
  });
  // Someone sits with it. The chair faces the bars, and there is a bowl.
  m.at(-5.6, 0, -8.4, -Math.PI / 2, () => {
    const wood: Coat = { ...oak, tint: tint.board };
    m.box(0, 0.4, 0, 0.5, 0.07, 0.5, wood);
    m.box(0, 0.47, -0.23, 0.5, 0.62, 0.06, wood, 'b');
    for (const a of [-1, 1]) for (const b of [-1, 1]) k.beam(
      [a * 0.2, 0, b * 0.2], [a * 0.2, 0.42, b * 0.2], 0.06, 0.06, trim, 'tb'
    );
    m.lathe(0.55, 0, 0.1, [[0, 0.06], [0.1, 0.09]], 7, { tex: 'sv-wash', tint: 0xb07a58, solid: false, cell: 9 }, false);
  });
}
