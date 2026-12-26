/** Two gates: lace to the Sampler, and one nobody opens, with the green coming through it. */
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
/** An iron hoop, flat to the gate. */
function hoop(k: Kit, x: number, y: number, a: number, b: number, n: number, w: number) {
  const p = (i: number): P => [x + Math.cos((i / n) * 2 * Math.PI) * a, y + Math.sin((i / n) * 2 * Math.PI) * b, 0];
  tube(k.m, Array.from({ length: n + 1 }, (_, i) => p(i)), w, wire, { n: w > 0.06 ? 5 : 3 });
}

export const GATE = { x: 2, z: -30, w: 5, h: 5 };
/** The gate to the Sampler, without the leaf that goes up and down in it. */
export function samplerGate(k: Kit) {
  const { m } = k,
    { x, z, w, h } = GATE;
  m.at(x, 0, z, 0, () => {
    const stone: Coat = { tex: 'slab', tint: 0xb5a486, foot: 0.45, cell: 1.6 };
    for (const s of [-1, 1]) {
      const px = s * (w / 2 + 1.15);
      // Piers cast like bells, mouth down.
      m.box(px, 0, 0, 2.3, 0.35, 2.3, stone, 'b');
      m.lathe(
        px, 0.35, 0, [[0, 1.08], [0.3, 1.0], [2.6, 0.74], [4.2, 0.66], [4.8, 0.5], [5.1, 0.24]], 10,
        { ...stone, tex: 'stone' }, false
      );
      m.lathe(px, 0.75, 0, [[0, 0.99], [0.16, 0.97]], 10, { tex: 'iron', tint: tint.brass, solid: false, cell: 9 }, false);
      m.lathe(
        px, 5.4, 0, [[0, 0.3], [0.12, 0.34], [0.2, 0.16], [0.9, 0.1]], 8,
        { tex: 'verdigris', tint: tint.copper, solid: false, cell: 9 }
      );
      k.lantern(px, 6.95, 0, { drop: 0.05, radius: 9, power: 1.3, size: 1.5 });
      curl(k, px, 6.5, 0, 0.55, -Math.PI / 2, s * 1.1, 0.05);
      k.banner(px, 4.3, s < 0 ? 'eye' : 'comb', 0.9, 2.3, 0.95);
      // Lace fence out to the rail on each side.
      const far = s * half(z) - x;
      k.rail([[px + s * 0.9, 0, 0], [far - s * 0.3, 0, 0]], 2.7, 'lace');
      for (let i = 0; i < 3; i++) scroll(k, px + s * (1.8 + i * 2), 2.77, 0, 0.42, s * -1.2, 0.045);
      m.box(s * (w / 2 + 0.05), 0, -0.02, 0.16, h + 0.4, 0.3, { ...iron, solid: 'metal' }, 'b');
      curl(k, s * 0.95, h + 1.25, 0, 0.8, s > 0 ? 0 : Math.PI, s * 1.4, 0.06);
      curl(k, s * 2.05, h + 0.92, 0, 0.42, s > 0 ? 0 : Math.PI, s * 1.3, 0.05);
      curl(k, s * 1.4, h + 3.3, 0, 0.62, s > 0 ? Math.PI : 0, s * -1.35, 0.055);
      curl(k, s * 2.7, h + 2.4, 0, 0.45, s > 0 ? Math.PI : 0, s * -1.25, 0.05);
    }
    // Crown: two arcs with rings between, and one eyelet at the top.
    const arcAt = (r: number, a: number): P => [Math.cos(a) * r, h + 0.35 + Math.sin(a) * r * 0.82, 0];
    for (const r of [2.55, 3.2])
      for (let i = 0; i < 10; i++) m.bar(
        arcAt(r, (Math.PI * i) / 10), arcAt(r, (Math.PI * (i + 1)) / 10), r > 3 ? 0.1 : 0.075, iron, 4
      );
    for (let i = 0; i < 11; i++) {
      const [cx, cy] = arcAt(2.875, (Math.PI * (i + 0.5)) / 11);
      hoop(k, cx, cy, 0.27, 0.27, 6, 0.045);
    }
    k.beam([-w / 2 - 0.9, h + 0.32, 0], [w / 2 + 0.9, h + 0.32, 0], 0.2, 0.24, { ...iron, solid: 'metal' });
    hoop(k, 0, h + 4.15, 0.5, 1.02, 14, 0.08);
    m.lathe(
      0, h + 3.75, 0, [[0, 0.26], [0.07, 0.2], [0.3, 0.15], [0.4, 0.05]], 8,
      { tex: 'verdigris', tint: tint.copper, solid: false, cell: 9 }, false
    );
    m.box(0, 0, 0, w + 0.4, 0.07, 0.9, stone, 'b');

  });
  watchBox(k);
  // What he stands on to see to his roof.
  k.crate(9.35, 0, -29.15, 1.3, 0.1);
  k.crate(9.35, 1.04, -29.15, 0.85, -0.25);
  k.barrel(9.3, 0, -28, 1.2, 0.42);
  // Beyond: the bow, two lamps, and whatever is past them.
  for (const [q, side] of [[-35.4, 1], [-40.6, -1]] as const) {
    m.bar([x + side * 1.6, 0, q], [x + side * 1.6, 2.7, q], 0.08, { ...oak, tint: 0x7d6a50 }, 5);
    k.beam([x + side * 1.6, 2.65, q], [x + side * 1.1, 2.72, q], 0.06, 0.06);
    k.lantern(x + side * 1.15, 2.7, q, { drop: 0.1, radius: 6.5, power: 0.95 });
  }
  k.pot(x + 1.6, 0, z - 1.2, 0.5, 0.24);
  k.pot(x + 2.2, 0, z - 1, 0.4, 0.2, 0x7a6a5a);
  k.pot(x + 1.1, 0, z - 0.9, 0.35, 0.17);
}

/** What goes up. Built round the middle of its sill. */
export function gateLeaf(k: Kit) {
  const { m } = k,
    { w, h } = GATE;
  const a = w / 2 - 0.06;
  for (const [p, q, r] of [
    [[-a, 0.1, 0], [a, 0.1, 0], 0.07],
    [[-a, h - 0.05, 0], [a, h - 0.05, 0], 0.08],
    [[-a, 1.3, 0], [a, 1.3, 0], 0.05],
    [[-a, 0, 0], [-a, h, 0], 0.07],
    [[a, 0, 0], [a, h, 0], 0.07],
  ] as [P, P, number][])
    m.bar(p, q, r, iron, 5);
  for (let i = 1; i < 11; i++) {
    if (i === 7) continue; // one bar short: Hob can fit an arm through and water the pots outside
    const q = -a + (2 * a * i) / 11;
    m.bar([q, 0.1, 0], [q, h, 0], 0.035, iron, 4);
  }
  m.quad(
    [-a, 1.35, 0.02], [a, 1.35, 0.02], [a, h - 0.1, 0.02], [-a, h - 0.1, 0.02],
    { tex: 'lace', tint: 0x3c362f, solid: false, double: true }, [[0, 0], [2, 0], [2, 1.5], [0, 1.5]]
  );
  for (const s of [-1, 1])
    for (const t of [-1, 1]) curl(k, s * 0.75, 2.9, 0.05, 0.62, s > 0 ? Math.PI : 0, s * t * 1.5, 0.05);
  m.clip(0, 0, 0, w, h, 0.16, 'grate');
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
