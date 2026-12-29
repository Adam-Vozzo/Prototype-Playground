/** Above the street: the terrace, Quillon's tower under its thimble, the bridge, and the way out to the eyelet. */
import * as T from 'three';
import type { Coat, P } from '../mason';
import { EYE, half, heddleYaw, wire } from './hull';
import { cell } from './paint';
import { oak, tint, trim, type Kit } from './kit';

export const TOP = 5;
export const loft = { x: -12.6, z: -18.4, r: 4, h: 10 };
const deg = Math.PI / 180,
  tau = Math.PI * 2;

export function heights(k: Kit) {
  terrace(k);
  stairway(k);
  tower(k);
  thimble(k);
  cottage(k);
  bridge(k);
  belt(k);
}

const rim = (z: number) => -(half(z) - 0.35);
function terrace(k: Kit) {
  const { m } = k,
    flags: Coat = { tex: 'slab', tint: 0xb3a284, cell: 1.8 },
    rubble: Coat = { tex: 'stone', tint: 0xb8a0a4, foot: 0.45, cell: 2.4 };
  // Under the moss they aren't drawn.
  for (const [a, b, unseen] of [[-18, -11.1, true], [-11.1, -9, false]] as const) m.quad([a, TOP, 0.8], [b, TOP, 0.8], [b, TOP, -7], [a, TOP, -7], { ...flags, unseen });
  m.quad([rim(0.8), TOP, 0.8], [-18, TOP, 0.8], [-18, TOP, -7], [rim(-7), TOP, -7], flags);
  for (const [s, n, x] of [
    [2, 0.8, -9],
    [-7, -11, -9],
    [-11, -14, -2.5],
    [-14, -19, -2.5],
    [-19, -24, -2.5],
  ])
    m.quad([rim(s), TOP, s], [x, TOP, s], [x, TOP, n], [rim(n), TOP, n], flags);
  // Moss has had the south end for years.
  m.quad([-18.6, TOP + 0.03, 1.2], [-10.8, TOP + 0.03, 1.6], [-10.4, TOP + 0.03, -7.4], [-18.8, TOP + 0.03, -8.2], {
    tex: 'cloth', double: true,
    tint: 0x7a7852,
    solid: 'earth',
    cell: 1.6,
  });
  // Retaining walls.
  const face = (x: number, z: number, yaw: number, w: number, dress: () => void) =>
    m.at(x, 0, z, yaw, () => {
      m.quad([-w / 2, 0, 0], [w / 2, 0, 0], [w / 2, TOP, 0], [-w / 2, TOP, 0], rubble);
      m.box(0, TOP - 0.28 + k.across() * 0.012, 0.06 + k.across() * 0.01, w + 0.06, 0.29, 0.3, { tex: 'slab', tint: tint.pale, cell: 2.4 }, 'nb');
      dress();
    });
  face(-9, -2.2, Math.PI / 2, 8.4, () => {});
  const s = rim(2);
  face((s - 9) / 2, 2, 0, -9 - s, () => {
    // The alley behind the pipes. There is a door painted here, with a painted key.
    for (const x of [-3.4, -2.9, 3.9]) k.pipe(x, 4.7, 0.16, x === 3.9);
    m.bar([-4.6, 3.3, 0.2], [4.8, 3.1, 0.2], 0.1, { tex: 'iron', tint: 0xa8623e, solid: false }, 6);
    k.panel(0.6, 0, 1.25, 2.3, 'doorround', 0.015, { tint: 0xc8b898 });
    k.drip([-4.8, 4.7, 0.23], [3, 4.7, 0.23], 1.6);
    k.wallLamp(2.2, 2.6, { radius: 6.5, power: 0.85 });
    k.tufts([-4.8, 0, 0.12], [4.8, 0, 0.12], 7, 0.5);
  });
  face(-5.75, -11, 0, 6.5, () => {
    k.door(1.7, 'doorround', { w: 1.35 });
    k.window(-0.6, 1, 1.05, 1.35, 'home', { shutters: true, box: true });
    k.window(-2.5, 1.1, 0.8, 1.05, 'dark', { shutters: true });
    k.window(0.4, 3.35, 0.8, 0.8, 'lit');
    k.boots(2.7, 0, 0.5, -0.5);
    k.drip([-3, 4.72, 0.22], [0, 4.72, 0.22], 0.9);
    k.wallLamp(0.55, 2.7, { radius: 6.5, power: 1.1 });
  });
  face(-2.5, -17.5, Math.PI / 2, 13, () => shops(k));
  face((rim(-24) - 2.5) / 2, -24, Math.PI, -2.5 - rim(-24), () => {
    k.window(-4.4, 1.2, 1, 1.3, 'reader', { shutters: true, hood: true });
    k.door(-2.6, 'door');
    k.pipe(-0.8, 4.7);
    k.drip([-6, 4.72, 0.22], [2, 4.72, 0.22], 1.3);
    k.tufts([-6, 0, 0.12], [1, 0, 0.12], 5, 0.5);
  });
  // The outboard side, seen only from below and from the wire.
  for (const [a, b] of [
    [2, -14],
    [-14, -24],
  ])
    m.quad([rim(b), 0, b], [rim(a), 0, a], [rim(a), TOP, a], [rim(b), TOP, b], { ...rubble, cell: 3 });
  k.drip([rim(0) - 0.02, TOP, 0], [rim(-13) - 0.02, TOP, -13], 1.8);

  for (const line of [
    [[-9.05, 1.95], [-9.05, -4.9]],
    [[-9.05, -6.5], [-9.05, -10.9]],
    [[-8.9, -11.05], [-2.55, -11.05], [-2.55, -13.8]],
    [[-2.55, -16.2], [-2.55, -23.95], [-8.4, -23.95]],
    [[rim(1.9) + 0.1, 1.9], [rim(-14) + 0.1, -14], [rim(-23) + 0.1, -23]],
    [[rim(1.9) + 0.1, 1.92], [-14.6, 1.92]],
  ])
    k.rail(line.map(([x, z]): P => [x, TOP, z]), 1, 'lace');

  feltTree(k);
  // A sundial. The shuttle stopped at a quarter to something and so did this.
  m.lathe(-10.6, TOP, -9.2, [[0, 0.42], [0.12, 0.42], [0.2, 0.2], [0.85, 0.17], [0.95, 0.44], [1.03, 0.44]], 8, {
    tex: 'slab',
    tint: 0xc2b190,
    cell: 9,
  });
  const fin: [P, P, P] = [[-10.75, TOP + 1.04, -9.2], [-10.35, TOP + 1.04, -9.05], [-10.7, TOP + 1.42, -9.18]],
    copper: Coat = { tex: 'verdigris', tint: tint.copper, solid: false };
  m.tri(fin[0], fin[1], fin[2], copper);
  m.tri(fin[1], fin[0], fin[2], copper);
  // A game left half played, two sorts of button.
  // It is played where one looks out to the west with a fire behind one, down on the deck.
  const [gx, gz] = [-18.6, -26.6];
  k.table(gx, 0, gz, 1, 1, 0.3);
  k.bench(gx + 1.05, 0, gz, 1.7, -Math.PI / 2);
  k.stool(gx - 0.1, 0, gz - 1);
  k.lantern(gx + 0.36, 1.36, gz - 0.3, { drop: 0.02, radius: 7.5, power: 1.9, size: 0.95 });
  for (let i = 0; i < 6; i++)
    m.lathe(gx - 0.25 + (i % 3) * 0.2, 0.8, gz - 0.15 + ((i * 7) % 4) * 0.14, [[0, 0.05], [0.03, 0.05]], 6, {
      tex: 'iron',
      tint: i % 2 ? 0xd8caa4 : 0x5a4236,
      solid: false,
      cell: 9,
    });
  k.lampPost(-9.7, TOP, -11.9, 0.4, { radius: 9 });
  k.lampPost(-17.6, TOP, -8.6, 1.2, { radius: 8.5 });
  k.tufts([-18.8, TOP, 1.3], [-10, TOP, 1.4], 8, 0.4, 0x858a5a);
  k.tufts([-19, TOP, 0], [-19.2, TOP, -9], 7, 0.5, 0x858a5a);
  m.box(
    -9.9, TOP, 0.6, 0.9, 0.5, 1.8, { tex: 'slab', tint: tint.pale, cell: 9 }, 'b',
    { tex: 'cloth', double: true, tint: 0x74724e, solid: 'earth' }
  );
  k.tufts([-9.9, TOP + 0.48, 1.2], [-9.9, TOP + 0.48, 0], 4, 0.7, 0x7f8559);
  // From the tree to a post by the rail, where the wind is.
  m.bar([-18.5, TOP, -12.4], [-18.5, TOP + 3.3, -12.4], 0.08, { ...oak, tint: 0x7d6a50 }, 5);
  k.washing(
    [-14.6, TOP + 3.3, -4.6], [-18.5, TOP + 3.1, -12.4], 0.45,
    ['sheet', '', 'shirt', 'towel', 'greensheet', 'socks', 'apron']
  );
}

/** Grown from a bale somebody left out. It drops lint in autumn, if it is autumn. */
function feltTree(k: Kit) {
  const { m } = k;
  m.at(-14.2, TOP, -3.6, 0.4, () => {
    const bark: Coat = { tex: 'plank', tint: 0x6e5442, solid: 'wood', uv: 1.6, foot: 0.5, cell: 2 };
    m.lathe(0, 0, 0, [[0, 0.62], [0.4, 0.42], [1.5, 0.32], [2.6, 0.27]], 7, bark, false);
    const limbs: [P, P, number][] = [
      [[0, 2.4, 0], [0.9, 4.1, 0.4], 0.24],
      [[0, 2.4, 0], [-1.1, 3.9, 0.5], 0.22],
      [[0, 2.4, 0], [0.1, 4.4, -0.9], 0.22],
      [[0.9, 4.1, 0.4], [1.7, 5, 0.1], 0.14],
      [[-1.1, 3.9, 0.5], [-1.9, 4.7, 1], 0.13],
    ];
    for (const [a, b, q] of limbs) m.bar(a, b, q, { ...bark, foot: 0 }, 5, q * 0.6);
    for (const [x, y, z, s] of [
      [1.5, 4.4, 0.2, 2.6],
      [-1.6, 4.1, 0.9, 2.5],
      [0.1, 4.5, -1.1, 2.6],
      [0.2, 5.3, 0.3, 2.7],
      [-0.7, 4.9, 1.4, 2],
      [0.9, 4.2, 1.4, 2],
    ])
      for (let i = 0; i < 3; i++)
        m.card(
          x, y - s * 0.55, z, s * 1.15, s, (i * Math.PI) / 3 + x,
          { tex: 'grass', tint: i ? 0xb47a4e : 0xc99258, glow: 0.24, sway: true, cell: 1.6 }
        );
    // Bench built round it.
    for (let i = 0; i < 8; i++) {
      const a = i * 45 * deg;
      m.at(Math.sin(a) * 1.25, 0, Math.cos(a) * 1.25, a, () => {
        m.box(0, 0.38, 0, 0.92, 0.09, 0.4, { ...oak, tint: tint.board, cell: 9 }, 'b');
        m.box(0, 0, 0, 0.14, 0.38, 0.3, { ...trim, cell: 9 }, 'tb');
      });
    }
  });
}

/** Shopfronts cut into the terrace's foot, along the street to the gate. */
function shops(k: Kit) {
  for (const x of [-6.2, -3.1, 0.2, 3.3, 6.2]) k.beam([x, 0, 0.08], [x, 4.6, 0.08], 0.3, 0.26, trim, 'tb');
  k.beam([-6.3, 3.05, 0.1], [6.3, 3.05, 0.1], 0.26, 0.26, trim);
  k.window(-4.6, 0.95, 2.1, 1.35, 'shop', { cast: 5 });
  k.door(-1.5, 'doorlit');
  k.window(1.8, 0.95, 1.1, 1.4, 'home', { shutters: true, box: true });
  k.door(4.7, 'door', { w: 1.5 });
  k.awning(-4.65, 2.95, 2.9, 1.5, 0.5, 0x6f8068);
  for (const [x, kind] of [
    [-4.6, 'dark'],
    [-1.5, 'lit'],
    [1.8, 'reader'],
    [4.8, 'dark'],
  ] as [number, string][])
    k.window(x, 3.4, 0.9, 0.85, kind, { shutters: kind !== 'dark' });
  k.sign(3.35, 2.1, 'gate', 1.2);
  k.wallLamp(0.2, 2.5, { radius: 8, power: 1.2 });
  k.crate(-6, 0, 0.75, 0.8);
  k.pot(-2.6, 0, 0.5, 0.5, 0.24);
  k.barrel(3.6, 0, 0.55, 0.9, 0.34);
  k.boots(5.8, 0, 0.45, 0.3);
}

function stairway(k: Kit) {
  const { m } = k,
    stone: Coat = { tex: 'stone', tint: 0xbca4a6, solid: 'stone' },
    flat: Coat = { tex: 'slab', tint: 0xb3a284 };
  m.at(-7.6, 0, 4.2, Math.PI, () => {
    k.steps(0, 0, 0, 2.6, 10, 0.25, 0.4, stone);
    m.box(0, 0, 4.6, 2.6, 2.5, 1.2, { ...stone, foot: 0.5 }, 'b', flat);
    k.steps(0, 2.5, 5.2, 2.6, 10, 0.25, 0.4, stone);
    m.box(0, 0, 10, 2.6, TOP, 1.6, { ...stone, foot: 0.5, cell: 2 }, 'b', flat);
    // The open side; local -x is the square.
    k.rail(
      [[-1.22, 0.25, 0.2], [-1.22, 2.5, 4], [-1.22, 2.5, 5.2], [-1.22, TOP, 9.2], [-1.22, TOP, 10.7], [1.2, TOP, 10.7]],
      0.95, 'lace'
    );
    // A door one forearm high, let into the side of the stair. There is a light on.
    m.at(-1.31, 0, 7.4, -Math.PI / 2, () => {
      k.panel(0, 0.06, 0.52, 0.95, 'doorlit', 0.03);
      k.beam([-0.36, 1.06, 0.05], [0.36, 1.06, 0.05], 0.12, 0.14, trim);
      m.box(0, 0, 0.24, 0.6, 0.06, 0.34, { tex: 'slab', tint: tint.pale, cell: 9 }, 'b');
      k.window(0.85, 0.5, 0.36, 0.4, 'lit');
      k.pot(-0.55, 0, 0.25, 0.24, 0.12);
      k.halo(0, 0.7, 0.08, tint.lamp, 1.6, 0.35);
      k.light(0.2, 0.7, 0.6, tint.lamp, 4, 0.7);
    });
    m.at(-1.31, 0, 9.4, -Math.PI / 2, () => {
      k.drip([-1.2, 4.8, 0.02], [1.6, 4.8, 0.02], 1.4);
      // Bedding, out over the side where there's sun in the mornings.
      k.quilt(-0.75, 4.3, 1.9, 2.5, 0xc7a9b8, 'ruggreen');
    });
    m.at(-1.31, 0, 5.4, -Math.PI / 2, () => k.mural(-0.2, 0.75, 1, 'mflowers', 0xead6b2));
  });
  k.beam([-6.4, 2.6, -0.4], [-6.4, 5.95, -0.4], 0.1, 0.1, trim);
  k.beam([-6.4, 5.9, -0.4], [-6.6, 5.95, 0.3], 0.08, 0.08, trim);
  k.lantern(-6.5, 5.9, 0.2, { drop: 0.25, radius: 7, power: 0.9 });
}

/** Eight walls, a stair up the inside, and a lens the size of a cartwheel looking at the heddle. */
function tower(k: Kit) {
  const { m } = k,
    { x, z, r, h } = loft,
    w = 2 * r * Math.tan(22.5 * deg),
    out: Coat = { tex: 'sv-wash', tint: 0xc8b8c4, foot: 0.45, cell: 2.6 },
    inn: Coat = { tex: 'sv-wash', tint: 0x6c5b45, foot: 0.5, cell: 1.9 };
  // One opening in each wall, clockwise from the south: [x, width, sill, height].
  const holes: [number, number, number, number][] = [
    [0, 1.6, 0, 2.6],
    [0, 0.95, 1.2, 1.3],
    [0, 0.95, 7.2, 1.4],
    [0, 1.3, 4.7, 2.4],
    [0, 2.7, 5.35, 2.7],
    [0.3, 0.95, 7, 1.3],
    [0, 0.95, 3.4, 1.4],
    [0, 0.95, 6.6, 1.4],
  ];
  const door = 0,
    balcony = 3,
    lens = 4;
  m.at(x, TOP, z, 0, () => {
    holes.forEach(([ox, ow, oy, oh], i) => {
      const a = i * 45 * deg;
      m.at(Math.sin(a) * r, 0, Math.cos(a) * r, a, () => {
        k.wall(w, h, 0.3, [{ x: ox, w: ow, y: oy, h: oh }], out, inn);
        k.beam([w / 2, 0, 0], [w / 2, h, 0], 0.26, 0.26, trim, 'tb');
        k.beam([-w / 2, h - 0.1, 0.06], [w / 2, h - 0.1, 0.06], 0.2, 0.2, trim, 'tb');
        if (i !== balcony && i !== lens) k.beam([-w / 2, 4.6, 0.04], [w / 2, 4.6, 0.04], 0.2, 0.16, trim, 'tb');
        if (i === door) {
          for (const s of [-1, 1]) k.beam([s * 0.915, 0, 0.06], [s * 0.915, 2.7, 0.06], 0.2, 0.25, trim, 'tb');
          k.beam([-1.15, 2.76, 0.07], [1.15, 2.76, 0.07], 0.24, 0.26, trim);
          k.fascia(0, 3.1, 'lenses', 2.3);
          m.box(0, 0, 0.42, 2, 0.15, 0.8, { tex: 'slab', tint: tint.pale, cell: 2 }, 'b');
          k.wallLamp(-1.25, 2.4, { radius: 7.5, power: 1.05, out: 0.5 });
          k.panel(1.25, 1.1, 0.42, 0.55, 'paper', 0.03);
          k.banner(0, 9.3, 'eye', 1.5, 4.2, 0.4);
        } else if (i !== balcony && i !== lens) {
          k.panel(ox, oy, ow, oh, i % 2 ? 'home' : 'lit', -0.12, { double: true, glow: 0.85, solid: 'glass' });
          m.box(ox, oy - 0.135, 0.1, ow + 0.3, 0.12, 0.26, trim, 'nb');
          k.beam([ox - ow / 2 - 0.1, oy + oh + 0.075, 0.05], [ox + ow / 2 + 0.1, oy + oh + 0.075, 0.05], 0.14, 0.14, trim);
          k.halo(ox, oy + 0.6, -0.08, 0xffa24e, 2.6, 0.32);
        }
        if (i === 7) k.drip([-1.4, 9.7, 0.14], [1, 9.7, 0.14], 2.2);
      });
    });
    greatLens(k, r);
    furnish(k, r);
    outside(k, r, w);
    // Over the balcony, so that from the square one sees that there is something up there to go to.
    m.at(r, 0, 0, Math.PI / 2, () => k.wallLamp(1.1, 7.3, { radius: 8, power: 1.7 }));
  });
}
/** Ground for looking at the heddle with. It turns things over, as lenses do; nobody has said which way up is right. */
function greatLens(k: Kit, r: number) {
  const { m } = k;
  m.at(0, 6.7, -r + 0.02, Math.PI, () => {
    const n = 16,
      p = (q: number, i: number, d: number): P => [Math.cos((i / n) * tau) * q, Math.sin((i / n) * tau) * q, d],
      brass: Coat = { tex: 'iron', tint: tint.brass, solid: 'metal', cell: 9 };
    for (let i = 0; i < n; i++) {
      m.quad(p(1.3, i, 0.16), p(1.96, i, 0.08), p(1.96, i + 1, 0.08), p(1.3, i + 1, 0.16), brass);
      m.quad(p(1.3, i + 1, -0.42), p(1.96, i + 1, -0.34), p(1.96, i, -0.34), p(1.3, i, -0.42), brass);
      m.quad(p(1.3, i + 1, 0.16), p(1.3, i + 1, -0.42), p(1.3, i, -0.42), p(1.3, i, 0.16), { ...brass, tint: 0x7d6440 });
    }
    m.quad(
      [-1.32, -1.32, -0.12], [1.32, -1.32, -0.12], [1.32, 1.32, -0.12], [-1.32, 1.32, -0.12],
      { tex: 'sv-town', glow: 0.92, double: true, solid: 'glass', cell: 9 }, cell('lens')
    );
    k.halo(0, 0, -0.7, 0xf0dcae, 5.4, 0.4);
    k.light(0, -0.2, -1.2, 0xf3dcae, 9, 1.1);
  });
}
function furnish(k: Kit, r: number) {
  const { m } = k,
    R = r - 0.34,
    corner = R / Math.cos(22.5 * deg),
    at = (q: number, a: number): [number, number] => [Math.sin(a * deg) * q, Math.cos(a * deg) * q];
  const floor = Array.from({ length: 8 }, (_, i): P => {
    const [x, z] = at(corner, i * 45 + 22.5);
    return [x, 0.05, z];
  });
  m.poly(floor, { tex: 'plank', tint: 0x93795a, solid: 'wood', cell: 1.6 });
  m.quad(
    [-1.5, 0.07, 2.6], [1.6, 0.07, 2.5], [1.5, 0.07, -1.2], [-1.6, 0.07, -1.1],
    { tex: 'sv-town', solid: 'cloth', double: true, cell: 1.3 }, cell('ruggreen')
  );
  // Stair up the west wall.
  const step: Coat = { tex: 'plank', tint: tint.board, solid: 'wood', cell: 9, uv: 2 },
    N = 18,
    rise = 4.7 / N;
  for (let i = 0; i < N; i++) {
    const a0 = -22 - 7.9 * i,
      a1 = a0 - 7.9,
      y = 0.038 + rise * (i + 1);
    m.prism([at(R + 0.2, a1), at(R + 0.2, a0), at(2.4, a0), at(2.4, a1)], y - 0.16, y, step);
    const [px, pz] = at(2.45, a0 - 3.9),
      [qx, qz] = at(2.45, a0 - 11.8);
    if (i % 3 === 0) k.beam([px, y, pz], [px, y + 0.95, pz], 0.08, 0.08, trim, 'tb');
    if (i < N - 1) k.beam([px, y + 0.92, pz], [qx, y + 0.92 + rise, qz], 0.09, 0.07, { ...trim, solid: 'wood' }, 'tb');
    // A board up the inside for the book trolley. It also keeps shoulders on the rail clear of the risers.
    const ramp: Coat = { ...step, tint: 0xa98a62 },
      lip = (q: number, a: number, h: number): P => [at(q, a)[0], h + 0.012, at(q, a)[1]],
      from = a0 + 7.9,
      y0 = y - rise;
    m.quad(lip(2.4, from, y0), lip(2.4, a0, y), lip(2.82, a0, y), lip(2.82, from, y0), ramp);
    m.tri(lip(2.82, from, y0), lip(2.82, a0, y), lip(2.82, a0, y0), { ...ramp, solid: false });
  }
  // Gallery under the lens.
  const y = 4.7;
  m.prism(
    [[-0.22, -0.55], [R, -0.55], [R, -1.5], [1.52, -R], [-1.4, -R]], y - 0.2, y + 0.05,
    { tex: 'plank', tint: tint.board, solid: 'wood', cell: 1.6 }
  );
  k.beam([-0.3, y - 0.3, -0.62], [R + 0.1, y - 0.3, -0.62], 0.22, 0.24, trim);
  k.rail([[R, y + 0.05, -0.6], [-0.2, y + 0.05, -0.6], [-0.75, y + 0.05, -2.1]]);
  k.table(2.7, y + 0.05, -1.5, 0.9, 0.7, 0.8, 0.85);
  k.pot(2.7, y + 0.9, -1.5, 0.2, 0.09, 0x6f8a7a, false);
  // Shelves, desk, and everything that ever needed writing down.
  for (const [a, s, t] of [
    [90, 2.7, 3.4],
    [135, 2.6, 3.4],
    [180, 2.6, 3.2],
  ]) {
    const [sx, sz] = at(R, a);
    m.at(sx, 0.05, sz, (a + 180) * deg, () => {
      m.box(0, 0, 0.18, s + 0.14, t + 0.07, 0.36, trim, 'nb');
      for (const q of [-1, 1]) k.panel((q * s) / 4, 0.04, s / 2, t, 'shelf', 0.37, { tint: q > 0 ? 0xe8dcc8 : 0xffffff });
    });
  }
  k.table(2.35, 0.05, 1.5, 1.4, 0.8, -0.75);
  k.stool(1.7, 0.05, 0.8);
  for (const [x, z, a] of [
    [2.2, 1.7, 0.3],
    [2.6, 1.3, -0.5],
  ])
    m.at(
      x, 0.87, z, a,
      () => m.quad(
        [-0.2, 0, 0.27], [0.2, 0, 0.27], [0.2, 0, -0.27], [-0.2, 0, -0.27], { tex: 'sv-town', solid: false, double: true, cell: 9 },
        cell('paper')
      )
    );
  for (const [x, z, n] of [
    [-1.9, 0.9, 4],
    [0.4, -2.9, 6],
    [-1.6, 1.5, 3],
  ])
    for (let i = 0; i < n; i++)
      m.at(x, 0.05 + i * 0.13, z, k.pick(-0.5, 0.5), () =>
        m.box(
          0, 0, 0, 0.5, 0.13, 0.38,
          { tex: 'cloth', double: true, tint: [0xc2a878, 0x8a5a44, 0x6f7a62, 0xd2c4a0][(i + n) % 4], solid: 'wood', uv: 0.8, cell: 9 },
          'b'
        ),
      );
  // Pages on strings, all the way up the well.
  for (const [a, b, ya, yb, sag] of [
    [20, 160, 3.4, 3.7, 0.3],
    [75, -120, 5.6, 6.2, 0.5],
    [-20, 110, 6.6, 6.4, 0.4],
    [-60, 60, 7.6, 7.9, 0.5],
    [10, -140, 8.6, 8.3, 0.4],
    [-85, 95, 9.1, 9.2, 0.55],
    [40, 200, 8.2, 8.6, 0.4],
  ]) {
    const p = at(R, a),
      q = at(R, b);
    k.strip([p[0], ya, p[1]], [q[0], yb, q[1]], sag, 'papers', 0.62, 4);
  }
  k.beam([-R, 9.3, 0], [R, 9.3, 0], 0.22, 0.26, trim, 'tb');
  k.lantern(0.2, 9.2, 0, { drop: 4.2, radius: 8.5, power: 0.5, size: 1.3, lone: false });
  // The one he works by.
  k.lantern(1.9, 4.45, -0.7, { drop: 1.5, radius: 8.5, power: 2.6 });
  // And one on the wall over the foot of the stair, which is the way up for everybody.
  m.at(...((p) => [p[0], 0, p[1]] as P)(at(R, -45)), 135 * deg, () => k.wallLamp(-0.9, 2.95, { radius: 6.5, power: 1.9, out: 0.45 }));
  m.quad(
    [-3.9, 9.9, -3.9], [3.9, 9.9, -3.9], [3.9, 9.9, 3.9], [-3.9, 9.9, 3.9],
    { tex: 'plank', tint: 0x6e5a44, solid: 'wood' }
  );
}
/** Balcony outside the lens, then buttons for steps, round and up to the brim. */
function outside(k: Kit, r: number, w: number) {
  const { m } = k;
  for (const i of [2, 3, 4])
    m.at(Math.sin(i * 45 * deg) * r, 4.7, Math.cos(i * 45 * deg) * r, i * 45 * deg, () => {
      const o = 1.5,
        e = w / 2 + o * Math.tan(22.5 * deg);
      m.quad([-e, 0, o], [e, 0, o], [w / 2, 0, 0], [-w / 2, 0, 0], { tex: 'plank', tint: tint.board, solid: 'wood' });
      m.quad([-w / 2, -0.16, 0], [w / 2, -0.16, 0], [e, -0.16, o], [-e, -0.16, o], trim);
      m.quad([-e, -0.16, o], [e, -0.16, o], [e, 0, o], [-e, 0, o], trim);
      m.quad(
        [-e, 0.01, o], [e, 0.01, o], [e - 0.05, 0.01, o - 0.1], [0.05 - e, 0.01, o - 0.1],
        { ...trim, tint: 0xd8ccb0, cell: 9 }
      );
      for (const s of [-1, 0, 1]) k.knee(s * 1.3, -0.16, 1.35, 1.1, 0.2);
      const edge: P[] = [[-e, 0, o - 0.06], [e, 0, o - 0.06]];
      k.rail(i === 4 ? [...edge, [w / 2, 0, 0.05]] : edge, 0.9);
    });
  // The last two stand well out, clear of the brim overhead.
  [
    [44, 5.95, 0.95],
    [12, 7.2, 0.95],
    [-20, 8.4, 1.7],
    [-46, 9.5, 2.2],
  ].forEach(([a, h, out], i) => button(k, Math.sin(a * deg) * (r + out), h, Math.cos(a * deg) * (r + out), i, r + out, out));
  const R = (r + 0.75) / Math.cos(22.5 * deg),
    brim = Array.from({ length: 8 }, (_, i): [number, number] => [Math.sin((i * 45 + 22.5) * deg) * R, Math.cos((i * 45 + 22.5) * deg) * R]);
  m.prism(brim, 9.95, 10.3, { tex: 'verdigris', tint: tint.copper, solid: 'metal', cell: 99 });
}
/** A coat button big enough to stand on, `back` metres from the frame's axis, on a bracket `out` metres long. */
function button(k: Kit, x: number, y: number, z: number, i: number, back: number, out = 0.95) {
  const { m } = k;
  m.lathe(x, y - 0.2, z, [[0, 0.72], [0.08, 0.86], [0.16, 0.86], [0.2, 0.76]], 10, {
    tex: 'sv-wash',
    // All of them pale: they are the way up, and have to be told from below as one row.
    tint: [0xfff0c4, 0xf4dcae][i % 2],
    glow: 0.35,
    solid: 'wood',
    cell: 9,
    uv: 1.4,
  });
  // Turned, as buttons are: a rim one feels under one's boots, four holes, and the thread it hung on by, each time another.
  const flat: Coat = { tex: 'iron', solid: false, cell: 9 },
    n = 12,
    round = (r: number, up: number, j: number): P => [x + Math.sin((j / n) * tau) * r, y + up, z + Math.cos((j / n) * tau) * r],
    ring = (r0: number, u0: number, r1: number, u1: number, tint: number) => {
      for (let j = 0; j < n; j++) m.quad(round(r1, u1, j), round(r1, u1, j + 1), round(r0, u0, j + 1), round(r0, u0, j), { ...flat, tint });
    };
  ring(0.5, 0.004, 0.6, 0.05, 0xb89468);
  ring(0.6, 0.05, 0.75, 0.04, 0xfff0cc);
  const hole = 0.17,
    thread: Coat = { tex: 'rope', tint: [0xc06a4c, 0x5f9c8c, 0x8a6a9a][i % 3], solid: false, cell: 9 };
  for (const a of [-1, 1]) for (const b of [-1, 1]) m.poly(Array.from({ length: 6 }, (_, j): P => [x + a * hole + Math.sin((j / 6) * tau) * 0.1, y + 0.012, z + b * hole + Math.cos((j / 6) * tau) * 0.1]), { ...flat, tint: 0x2c221a });
  for (const a of [-1, 1]) i % 2
    ? m.bar([x + a * hole, y + 0.02, z - hole], [x + a * hole, y + 0.02, z + hole], 0.05, thread, 3)
    : m.bar([x - hole, y + 0.02 + (a > 0 ? 0.02 : 0), z - a * hole], [x + hole, y + 0.02 + (a > 0 ? 0.02 : 0), z + a * hole], 0.05, thread, 3);
  // One end of it was never cut off.
  m.bar([x + hole, y - 0.2, z + hole], [x + hole + 0.1, y - 0.85, z + hole + 0.06], 0.022, thread, 3);
  const t = (back - out - 0.25) / back;
  k.beam([x, y - 0.24, z], [x * t, y - 0.3 - out * 0.7, z * t], 0.16, 0.16, trim);
}
/** The roof is a thimble. Its previous owner has not come back for it. */
const DOME = TOP + 10.3;
export const SUMMIT = DOME + 5.2;
function thimble(k: Kit) {
  const { m } = k,
    { x, z } = loft,
    n = 12,
    rows: [number, number][] = [
      [0, 4.05],
      [0.45, 4.15],
      [0.6, 3.85],
      [2.4, 3.5],
      [3.8, 2.75],
      [4.7, 1.75],
      [5.05, 1.5],
    ];
  m.at(x, DOME, z, 0.13, () => {
    const p = (q: number, i: number, y: number): P => [Math.sin((i / n) * tau) * q, y, Math.cos((i / n) * tau) * q];
    for (let j = 1; j < rows.length; j++)
      for (let i = 0; i < n; i++) {
        const [y0, r0] = rows[j - 1],
          [y1, r1] = rows[j];
        m.quad(
          p(r0, i, y0), p(r0, i + 1, y0), p(r1, i + 1, y1), p(r1, i, y1),
          { tex: 'sv-town', tint: j < 3 ? 0xc9b98c : 0xffffff, solid: 'metal', double: true, cell: 1.8 }, cell('thimble')
        );
      }
    [
      [-84, 1.25, 4.45],
      [-122, 2.45, 4.25],
      [-162, 3.6, 3.75],
    ].forEach(([a, h, q], i) => button(k, Math.sin(a * deg) * q, h, Math.cos(a * deg) * q, i + 1, q));
    m.lathe(0, 5, 0, [[0, 1.75], [0.12, 1.8], [0.2, 1.8]], 10, { tex: 'plank', tint: tint.board, solid: 'wood', cell: 2 });
  });
  // Mast, lamp, and the blocks the belt is made fast to.
  const y = SUMMIT,
    iron: Coat = { tex: 'iron', tint: 0x6a6258, solid: false };
  m.bar([x + 0.9, y, z + 0.7], [x + 0.9, y + 3.2, z + 0.7], 0.08, iron, 5);
  m.hold([x + 0.9, y + 0.4, z + 0.7], [x + 0.9, y + 3.1, z + 0.7], 'pole');
  k.beam([x + 0.9, y + 3.1, z + 0.7], [x + 0.1, y + 3.25, z + 0.5], 0.07, 0.07, iron);
  k.lantern(x + 0.1, y + 3.2, z + 0.5, { drop: 0.2, radius: 7, power: 1.1 });
  // Lights from the head of the square's stair to the mast, and from the mast along the belt: the same line, all the way to the seat in the heddle.
  const head: P = [x + 0.9, y + 3.1, z + 0.7];
  // First up to the lamp on the terrace, over Quillon's door, to the rail of the balcony and to the brim: each a place one comes to.
  const way: P[] = [[-6.4, 5.95, -0.4], [-9.7, TOP + 3.1, -11.9], [-11.5, TOP + 3.66, -14.2], [-7.15, TOP + 5.6, -16.2], [-7.85, TOP + 10.35, -16.43], head];
  for (const [i, [sag, n]] of [[0.7, 8], [0.2, 2], [0.4, 3], [0.05, 3], [0.1, 6]].entries()) k.festoon(way[i], way[i + 1], sag, n, 0, 1.9);
  k.festoon(head, [-18.02, SEAT + 2.5, -43.22], 1, 13, 0);
  for (const s of [-1, 1]) k.beam([x + s * 0.8, y, z - 1.2], [x + s * 0.8, y + 0.6, z - 1.35], 0.14, 0.2, oak, 'b');
}

function cottage(k: Kit) {
  const { m } = k;
  k.house({
    x: -5.7,
    y: TOP,
    z: -20.9,
    yaw: 0.06,
    w: 4.8,
    d: 4.4,
    floors: [2.7],
    color: 0x8a7058,
    tex: ['plank'],
    plinth: 0.35,
    lean: [0.8, -2.2],
    roof: { kind: 'z', rise: 2.6, sag: 0.14, coat: { tex: 'shingle', tint: 0x77664e, solid: 'wood' } },
    face: (_f, side) => {
      if (side === 's') {
        k.door(1.2, 'doorlit', { porch: true });
        k.window(-1.1, 0.85, 1.2, 1.25, 'reader', { shutters: true, box: true });
        k.wallLamp(2.1, 2.2, { radius: 7, power: 1.15, out: 0.4 });
      } else k.window(side === 'e' ? 0.4 : -0.3, 0.9, 0.9, 1.15, { e: 'lit', w: 'dark', n: 'home' }[side], { shutters: true });
    },
    gable: (side) => k.porthole(0, 0.95, side === 's' ? 0.46 : 0.36),
  });
  m.box(-6.9, TOP + 2.8, -22, 0.65, 2.6, 0.6, { tex: 'stone', tint: 0xa07a62, uv: 1.3, cell: 9, foot: 0.3 }, 'b');
  m.lathe(
    -6.9, TOP + 5.4, -22, [[0, 0.18], [0.5, 0.13], [0.54, 0.18]], 6,
    { tex: 'sv-wash', tint: tint.rust, solid: false, cell: 9 }
  );
  k.flues.push(m.world(-6.9, TOP + 6, -22));
  k.barrel(-8.5, TOP, -19.6, 0.95);
  k.bucket(-8.4, TOP, -18.8);
  k.boots(-3.7, TOP + 0.16, -18.2, 0.4);
  k.pot(-7.6, TOP, -18.1, 0.55, 0.25);
  k.pot(-2.95, TOP, -18.4, 0.5, 0.2, 0x7a6a5a);
  k.bench(-3.6, TOP, -12.1, 1.7, 0);
  // Round the back of the loft, where the terrace has no rail: a seat for two, and what they were drinking.
  k.bench(-13.3, TOP, -22.86, 1.8, Math.PI);
  for (const s of [0, 1]) m.lathe(
    -13.5 + s * 0.34, TOP + 0.4, -22.95, [[0, 0.05], [0.11, 0.07]], 7,
    { tex: 'sv-wash', tint: s ? 0xd8c8a4 : 0x7f9a8a, solid: false, cell: 9 }, false
  );
}

/** The bridge over the street to the drying house. The middle has been about to be mended for some time. */
export const gap = { x0: 0.9, x1: 2.7, z: -15 };
const along = (x: number) => (x + 2.5) / 8.45;
export const bridgeY = (x: number) => TOP - 0.3 * along(x) + Math.sin(along(x) * Math.PI) * 0.34;
function bridge(k: Kit) {
  const { m } = k,
    z = gap.z,
    boards: Coat = { tex: 'plank', tint: tint.board, solid: 'wood', cell: 1.2 };
  for (const row of [
    [-2.6, -1.4, -0.2, gap.x0],
    [gap.x1, 3.9, 5, 6],
  ])
    for (let i = 1; i < row.length; i++) {
      const a = row[i - 1],
        b = row[i],
        post = b === gap.x0 ? b - 0.1 : b,
        p = (x: number, q: number, up = 0): P => [x, bridgeY(x) + up, z + q];
      m.quad(p(a, 1), p(b, 1), p(b, -1), p(a, -1), boards);
      m.quad(p(a, -1, -0.14), p(b, -1, -0.14), p(b, 1, -0.14), p(a, 1, -0.14), { ...trim, tint: tint.tar });
      for (const s of [-1, 1]) {
        k.beam(p(a, s * 0.98, -0.1), p(b, s * 0.98, -0.1), 0.18, 0.3);
        k.beam(p(a, s, 0.92), p(b, s, 0.92), 0.1, 0.09, trim, 'tb');
        k.beam(p(post, s), p(post, s, 0.98), 0.11, 0.11, trim, 'b');
        m.clip((a + b) / 2, Math.min(bridgeY(a), bridgeY(b)), z + s, b - a, 1, 0.08, 'wood');
      }
    }
  // Splintered ends, reaching for each other.
  for (const [x, s] of [
    [gap.x0, 1],
    [gap.x1, -1],
  ])
    for (let i = 0; i < 4; i++) {
      const q = z - 0.75 + i * 0.5;
      k.beam(
        [x - s * 0.2, bridgeY(x) - 0.06, q],
        [x + s * k.pick(0.12, 0.42), bridgeY(x) - k.pick(0.08, 0.2), q + k.pick(-0.06, 0.06)], 0.3, 0.06,
        { ...trim, tint: tint.board }
      );
    }
  // Braces underneath and a portal at each end.
  for (const s of [-0.8, 0.8]) {
    k.beam([-2.5, 2.7, z + s], [0.7, bridgeY(0.7) - 0.25, z + s], 0.24, 0.24, oak);
    k.beam([6.9, 2.6, z + s], [2.9, bridgeY(2.9) - 0.25, z + s], 0.24, 0.24, oak);
  }
  for (const x of [-2.2, 5.6]) {
    for (const s of [-1, 1]) k.beam([x, bridgeY(x) - 0.2, z + s * 1.06], [x, 7.35, z + s * 0.9], 0.18, 0.18);
    k.beam([x, 7.35, z - 1.25], [x, 7.35, z + 1.25], 0.2, 0.22, oak);
    k.lantern(x, 7.3, z, { drop: 0.25, radius: 8, power: 1.15 });
  }
  k.strip([-2.2, 7.2, z + 1], [5.6, 7.2, z + 1], 0.55, 'bunting', 0.55, 4);
}

/** A drive belt off some larger machine, made fast to the empty eye of the nearest wire. */
export const SEAT = EYE - 8.7;
function belt(k: Kit) {
  const { m } = k,
    [wx, wz] = wire,
    a = new T.Vector3(loft.x, SUMMIT + 0.02, loft.z - 1.7),
    b = new T.Vector3(wx + Math.sin(heddleYaw) * 1.4, SEAT + 0.02, wz + Math.cos(heddleYaw) * 1.4),
    n = 12,
    c: Coat = { tex: 'cloth', tint: 0x8f6a4a, solid: 'cloth', double: true, cell: 9 };
  const side = new T.Vector3(b.z - a.z, 0, -(b.x - a.x)).normalize().multiplyScalar(-0.62);
  const p = (t: number, s: number, up = 0): P => {
    const v = a.clone().lerp(b, t);
    return [v.x + side.x * s, v.y - 4 * 0.8 * t * (1 - t) + up, v.z + side.z * s];
  };
  for (let i = 0; i < n; i++) {
    const t = i / n,
      u = (i + 1) / n;
    m.quad(p(t, -1), p(t, 1), p(u, 1), p(u, -1), c);
    for (const s of [-0.86, 0.86])
      m.quad(p(t + 0.012, s - 0.05, 0.012), p(t + 0.012, s + 0.05, 0.012), p(u - 0.012, s + 0.05, 0.012), p(u - 0.012, s - 0.05, 0.012), {
        tex: 'iron',
        tint: 0xd8c69c,
        solid: false,
        cell: 9,
      });
  }
  // One hand-line, for confidence.
  k.cord(p(0, 1.05, 1.2), p(1, 1.05, 1.15), 0.85, 0.03, { tex: 'rope', tint: tint.rope, cell: 9 }, true);
  for (const t of [0, 1]) k.beam(p(t, 1.05, -0.1), p(t, 1.05, 1.3), 0.1, 0.1, oak);

  // The seat in the eye.
  m.at(wx, SEAT, wz, heddleYaw, () => {
    const wood: Coat = { ...oak, tint: tint.board };
    k.deck(0, 0, 0.1, 3.7, 2.9);
    m.box(0, 0, -0.95, 1.1, 0.42, 0.5, wood, 'b');
    m.box(0, 0.42, -1.2, 1.1, 0.75, 0.08, wood, 'b');
    m.box(0.1, 0.42, -0.95, 0.7, 0.07, 0.46, { tex: 'cloth', double: true, tint: 0xb07a5c, solid: false, uv: 1 }, 'b');
    m.lathe(1.1, 0, -0.7, [[0, 0.2], [0.5, 0.17], [0.52, 0.26], [0.56, 0.26]], 7, { ...wood, cell: 9 });
    m.lathe(
      1.1, 0.56, -0.7, [[0, 0.1], [0.12, 0.14], [0.2, 0.05], [0.24, 0.02]], 7,
      { tex: 'verdigris', tint: 0xa8785a, solid: false, cell: 9 }
    );
    k.beam([-1.55, 0, -0.5], [-1.55, 2.5, -0.5], 0.12, 0.12, oak);
    k.beam([-1.6, 2.5, -0.55], [-1.2, 2.6, -0.1], 0.09, 0.09);
    k.lantern(-1.3, 2.55, -0.2, { drop: 0.2, radius: 7.5, power: 1.3 });
    k.rail([[-1.8, 0, 1.4], [-1.8, 0, -1.3], [1.8, 0, -1.3], [1.8, 0, 1.4]], 0.85, 'rope');
    k.strip([-1.8, 1.9, -1.3], [1.8, 1.9, -1.3], 0.3, 'bunting', 0.4, 2);
    // Two boards bolted to the eye, one to a side: a place to come down on after each ring, and look for the next. From the second the ledge is one jump.
    for (const [y, s] of [[2.4, 1], [7.9, -1]] as const) {
      const x = s * (y > 5 ? 3.1 : 2.5);
      k.deck(x, y, 0.35, 2, 1.9);
      for (const z of [-0.4, 1.1]) k.beam([x - s * 0.7, y - 0.18, z], [x + s * 0.95, y - 1.5, z * 0.4], 0.14, 0.16, trim);
      k.halo(x, y + 0.3, 0.35, tint.lamp, 1.8, 0.3);
    }
  });
}
