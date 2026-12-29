/** The String Nave, the Choir beside it, the West Window and the box behind it. */
import type { Shapes } from '../../types';
import { whispered, glaziers } from './last';
import { belfry, stalls, walnut } from './hours';
import { laced } from '../../../player/holds';
import { choirStall, crossing } from './crossing';
import { NOTE, along, banner, base, boots, cheer, beam, boards, chance, deck, deco, flight, ground, k, lampHung, lid, lines, marble, onWall, plaster, porches, quilt, rail, ruleStone, row, shade, sheet, shell, side, spot, timber, tube, turned, type Kit, type Mason, type P } from './office';

/** Where the harp stands, down the middle of the nave; `live` plucks it. */
export const HARP = { x: [-4.2, -2, 0.2], z0: -12, z1: 38, each: 1.25, to: 37, gaps: [[10, 15.5]] as [number, number][] };
export const inGap = (z: number) => HARP.gaps.some(([a, b]) => z > a && z < b);
/** The neck of it: the long strings are to the north. */
export const neck = (z: number) => {
  const t = Math.min(1, Math.max(0, (HARP.z1 + 1.5 - z) / (HARP.z1 + 1.5 - HARP.z0)));
  return 13 + 24 * t ** 1.7 - 2.6 * Math.sin(t * Math.PI) * (1 - t);
};
const gilt = deco({ tex: 'bellmetal', tint: 0xffda89, glow: 0.66, cell: 99 });
const blue = 0x325aca;

/** The great Post stands in front of the harp. Wrap the tuning pins
 * round it so the first strings can be seen from the Narthex. */
function tuningPins(m: Mason, r: Kit) {
  for (const yaw of [Math.PI, -Math.PI / 2, Math.PI / 2]) {
    m.at(-2, 0, -22, yaw, () => {
      for (const y of [0.42, 1.34, 34.8, 35.25]) m.box(0, y, 6.04, 11.78, 0.24, 0.1, gilt, 'n');
      for (let i = -7; i <= 7; i++) {
        const x = i * 0.78, y = 2.4 + 7 * ((i + 7) / 14) ** 2;
        m.bar([x, y, 5.91], [x, y, 6.54], 0.16, gilt, 5);
        m.bar([x, y, 6.37], [x, 35.4, 6.21], 0.063, deco({ tint: 0xf6bc7d, glow: 0.36 }), 3);
        m.bar([x, y + 0.47, 6.37], [x, y + 0.89, 6.37], 0.081, gilt, 3);
      }
    });
  }
  // The paired brass rails finish in the corner stiles. Keep their
  // bright cut ends out of the aisle. Keep the corner trim flush
  // with the line of the rails. The great Post takes the collision.
  for (const x of [-7.97, 3.97]) for (const z of [-27.97, -16.03]) {
    m.box(x, 0, z, 0.29, 35.8, 0.29, deco({ ...walnut, tint: 0x553139, cell: 4 }), 'b');
    for (const y of [0, 1.66, 34.55, 35.6]) m.box(x, y, z, 0.32, 0.13, 0.32, deco({ tex: 'bellmetal', tint: 0xc98641, glow: 0.25 }), 'b');
  }
  for (const [x, z] of [[-9.7, -22], [5.7, -22], [-2, -29.7]]) lampHung(m, r, x, 47.4, z, 39.8, { reach: 18, power: 2.8, size: 3.4 });
}

/** Cross the aisle beneath a succession of hanging eyes. Each is
 * attached to a roof beam and frames the next one down the hall. */
function eyes(m: Mason, bays: number[]) {
  for (const z of bays.filter(z => z >= -34 && z <= 37)) {
    const x = 10.6;
    const at = (i: number): P => [x + Math.sin(i * Math.PI / 8) * 3.26, 10.5 + Math.cos(i * Math.PI / 8) * 4.68, z];
    tube(m, Array.from({ length: 17 }, (_, i) => at(i)), 0.13, gilt, { n: 4, caps: false });
    for (const i of [0, 2, 14]) {
      const a = at(i);
      m.bar(a, [a[0], 47.24, z], 0.045, deco({ tint: 0xffebbb, glow: 0.56 }), 3);
    }
    m.bar(at(0), [x, 10.6, z], 0.048, gilt, 4);
    turned(m, x, 9.4, z, [[0, 0.04], [0.74, 0.41], [1.45, 0.12]], 6, deco({ tint: 0xffedb3, glow: 1 }));
    if ((z + 2) % 24 === 0) m.lamp(x, 9.55, z, k.hue.lamp, 16, 1.4);
  }
}

/** The five lines close behind the ringer, spreading out to the conductor's
 * desk. One stone slab to walk on. Its visible faces tile the same plane,
 * sharing edges and the paving's grain all the way out to the walls. */
function stave(m: Mason, r: Kit, x: number, z: number) {
  const paving = deco({ ...marble, tint: 0xa3adbf, glow: 0.25 }),
    slate = { ...paving, tint: 0x344664 },
    ivory = { ...paving, tint: 0xffdf99, glow: 0.52 },
    n = 56, w = r.w / 2 - 0.6, d = r.d / 2 - 0.6;
  // A multiple of eight puts a joint exactly at each corner of the room.
  const edges = Array.from({ length: n }, (_, i) => {
    const angle = Math.PI * 2 * i / n, u = Math.sin(angle), v = Math.cos(angle),
      scale = Math.max(Math.abs(u), Math.abs(v));
    return {
      eye: (radius: number): P => [x + radius * u, 0, z + radius * v],
      line: (k: number, inset: number): P => {
        // Each oval reaches four metres farther towards the desk but only
        // a handspan farther back. Narrow the inlay on that side too.
        const front = 3.6 + k * 4.1, back = 1.92 + k * 0.44,
          cut = inset * (0.72 + 0.28 * v);
        return [x - 0.7 * k + u * (2.66 + 2.7 * k - cut), 0,
          z + (front - back) / 2 + v * ((front + back) / 2 - cut)];
      },
      wall: [w * u / scale, 0, d * v / scale] as P,
    };
  });
  for (let i = 0; i < n; i++) {
    const a = edges[i], b = edges[(i + 1) % n];
    let left = a.eye(0.18), right = b.eye(0.18);
    const lay = (nextLeft: P, nextRight: P, coat: typeof paving) => {
      m.quad(left, nextLeft, nextRight, right, coat);
      left = nextLeft;
      right = nextRight;
    };
    m.tri([x, 0, z], left, right, slate);
    lay(a.eye(0.32), b.eye(0.32), ivory);
    lay(a.eye(1.38), b.eye(1.38), { ...paving, tint: 0xd6cbb8 });
    lay(a.eye(1.52), b.eye(1.52), ivory);
    for (let k = 0; k < 5; k++) {
      lay(a.line(k, 0.52), b.line(k, 0.52), paving);
      lay(a.line(k, 0.15), b.line(k, 0.15), slate);
      lay(a.line(k, 0), b.line(k, 0), ivory);
    }
    lay(a.wall, b.wall, paving);
  }
  base(m, r, { ...marble, unseen: true });
}

const shapes: Shapes = {
  nave(m, r) {
    // Marble, with a darker band across it at every pair of posts.
    const bays = lines(r, 2, { edge: 0.8 }),
      edge = r.d / 2 - 0.6;
    let z = -edge;
    const aisle = { ...marble, tint: 0x726783, glow: 0.02 };
    r.mist(0, 0, 0, 46, 50, 98, 0x8a779c, 0.0058);
    for (const id of ['start', 'ha-2']) r.mark('spawn.' + id, -19.62, 0.04, -43.85, 0.81);
    for (const b of [...bays, edge + 9]) {
      const to = Math.min(edge, b - 0.45);
      if (to > z) ground(m, -21.4, z, 21.4, to, 0, aisle, 1.38);
      if (b < edge) ground(m, -21.4, b - 0.45, 21.4, b + 0.45, 0, { ...aisle, tint: 0x433a55 });
      z = b + 0.45;
    }
    const violet = { ...plaster, tint: 0x42334f, glow: 0.035, cell: 4 };
    shell(m, r, { w: row(r, 'w', { y: 1.9, w: 4.75, h: 26, power: 1.45 }, { from: -34, to: 28 }), s: row(r, 's', { y: 4, w: 4.2, h: 24, power: 1 }, { from: -13, to: 13 }) }, { rails: [30], coat: violet, posts: false });
    lid(m, r, { way: 'x' });
    // Arches of timber from wall to wall: what makes a nave of a hall.
    for (const b of bays)
      for (const s of [-1, 1]) {
        const pts: P[] = [[21.2, 27.4, b], [17.8, 34.6, b], [12.4, 40.4, b], [6, 44.4, b], [0, 46.4, b]];
        for (let i = 1; i < pts.length; i++) beam(m, [s * pts[i - 1][0], pts[i - 1][1], b], [s * pts[i][0], pts[i][1], b], 0.6, 0.85 - i * 0.07, deco({ ...timber, cell: 5 }));
        // Each springer sits in a pair of oak corbels built into the wall.
        m.box(s * 21, 26.2, b, 0.9, 1.4, 1, deco(walnut));
        for (const t of [-1, 1])
          beam(m, [s * 21.4, 24.6, b + t * 0.31], [s * 20.72, 26.2, b + t * 0.31], 0.26, 0.3, deco(timber));
      }
    porches(m, r, ['ha-4']);
    crossing(m, r, violet);
    // The office wrapped the side facing the gallery in felt to quiet the tuning pins.
    // The other three faces still carry the storey numbers.
    for (let i = 0; i < 16; i++) {
      const x = -7.76 + 0.72 * i;
      m.box(x + 0.36, 1.44, -28.075, 0.72, 33.36, 0.114,
        deco({ tex: 'greyfelt', tint: i % 2 ? 0x453549 : 0x503948, cell: 4 }), 'stbew');
    }
    tuningPins(m, r);
    eyes(m, bays);
    belfry(m, r, bays);
    // The harp: a foot of timber along the floor, a pillar at the end where the long strings are, and the neck they all hang from.
    const { x, z0, z1, each } = HARP,
      spans: [number, number][] = [[z0, HARP.gaps[0][0]], [HARP.gaps[0][1], z1]],
      thread = chance(m, 0, 0, 0, 8);
    for (const [a, b] of spans) {
      m.box(-2, 0, (a + b) / 2, 6.4, 0.3, b - a, { ...timber, cell: 3 }, 'b');
      for (const X of x) {
        m.box(X, 0.3, (a + b) / 2, 0.34, 0.12, b - a - 0.4, { tex: 'bellmetal', tint: k.hue.bell, solid: 'metal', cell: 6 }, 'b');
        const n = Math.round((b - a - 0.8) / each);
        for (let i = 0; i <= n; i++) {
          const Z = a + 0.4 + ((b - a - 0.8) * i) / n,
            top = neck(Z),
            thick = 0.022 + 0.024 * (top / 37);
          const wire = deco({ tint: shade(i % 7 ? 0xffdb94 : 0xc88759, 0.7 + thread() * 0.3), glow: 0.52 });
          m.bar([X, 0.4, Z], [X * 0.5 - 1, top, Z], thick * 1.28, wire, 3);
          if (X === -2) continue;
          const h = 2 + 4 * (1 + Math.sin(Z * 0.21)), mid = X - (1 + X / 2) * (h - 0.4) / (top - 0.4);
          turned(m, mid, h, Z, [[0, 0.06], [0.54, 0.18], [1.08, 0.06]], 4, gilt, { caps: false });
        }
      }
    }
    const spine = Array.from({ length: 19 }, (_, i): P => {
      const Z = z0 - 1.6 + ((z1 + 2.6 - z0) * i) / 18;
      return [-2, neck(Z) + 0.35, Z];
    });
    tube(m, spine, 0.75, { ...timber, solid: 'wood', cell: 3 }, { n: 7 });
    tube(m, spine.map(([X, y, Z]): P => [X, y - 0.62, Z]), 0.34, deco({ tex: 'bellmetal', tint: k.hue.bell, cell: 6 }), { n: 5, caps: false });
    for (const Z of bays.filter((b) => b > z0 && b < z1)) for (const s of [-1, 1]) m.bar([-2, neck(Z) + 0.8, Z], [-2 + s * 3, 46.9, Z], 0.06, deco({ tex: 'iron', tint: 0x9a8a68 }), 4);
    k.column(m, -2, 0, z0 - 1.9, 2.4, 37.4);
    turned(m, -2, 37.2, z0 - 1.9, [[0, 1.5], [0.6, 1.9], [1.3, 1.2], [2.1, 1.7], [3, 0.4], [3.6, 0.06]], 10, deco({ tex: 'bellmetal', tint: k.hue.bell }));
    k.column(m, -2, 0, z1 + 1.1, 1.5, neck(z1 + 1.1) + 0.2);
    // Felt where an office walks, marble where a visitor does.
    // The quiet walk turns under the windows, joins both doors and
    // meets the blue step of the chair. Butt the seams at each turn.
    const runner = (a: P, b: P, width = 3) => {
      k.runner(m, [a, b], width, { tint: 0x85658a });
      // The edge is doubled over and sewn down with a narrow stripe of buff wool.
      const along = a[0] === b[0], d = Math.hypot(b[0] - a[0], b[2] - a[2]);
      for (const side of [-1, 1]) for (const [inset, w] of [[0.18, 0.086], [0.34, 0.034]]) {
        const off = side * (width / 2 - inset);
        m.box((a[0] + b[0]) / 2 + (along ? off : 0), 0.031, (a[2] + b[2]) / 2 + (along ? 0 : off),
          along ? w : d, 0.012, along ? d : w, deco({ ...k.felt, tint: 0xf0bb8c, cell: 2 }), 'bnsew');
      }
    };
    runner([-12, 0, 43], [12.5, 0, 43]);
    runner([11, 0, -33.84], [11, 0, 41.5]);
    runner([-10.5, 0, 41.5], [-10.5, 0, -41.2]);
    runner([-9, 0, -35.34], [12.5, 0, -35.34]);
    runner([-19, 0, -42.7], [-9, 0, -42.7]);
    runner([12.5, 0, 16.3], [19, 0, 16.3], 2.55);
    // A blue binding on the three edges where the chair stops.
    for (const [y, z] of [[0, -38.4], [6, -41.91], [34, -41.91]]) {
      m.box(0, y, z + (y ? -0.78 : 0.78), 4.4, 0.025, 1.56, deco({ ...k.felt, tint: blue, glow: 0.64 }), 'b');
      if (y) m.box(0, y - 1.3, z + 0.08, 4.4, 1.31, 0.08, deco({ ...k.felt, tint: blue, glow: 0.57 }), 'n');
    }
    for (const x of [-1.94, 1.94]) {
      m.bar([x, 0, -40.1], [x, 47.4, -40.1], 0.078, gilt, 5);
      lampHung(m, r, x, 47.4, -40.35, 42.52, { reach: 13, power: 2.2, size: 2.35 });
    }
    // Beneath the gallery the beadle rings the quarter on the small bells first.
    for (const [x, drop] of [[-10.8, 2.6], [-4.23, 2.36]]) {
      const Z = x < -8 ? -45.2 : -43.44;
      lampHung(m, r, x, 5.71, Z, drop, { reach: 8, power: 2.6, size: 1.57 });
      for (const s of [-1, 1]) {
        const length = 0.85 + 0.21 * s;
        k.bell(m, x, 4.72, Z + s * 0.86, length, { solid: false, rod: 1.01 });
      }
    }
    for (const p of [[11, -33], [11, 5], [11, 43], [-10.5, 43], [-10.5, 5], [-9.9, -29.2]]) r.mark('walk', p[0], 0, p[1]);
    // Under the windows, places to sit and be sorry.
    for (const b of lines(r, 2, { off: 4 }).filter((b) => b > -33 && b < 31)) stalls(m, b);
    // North end: a gallery at the height of the refectory, one far up from the court, and between them the strings of a chair.
    deck(m, -12.45, -47.4, -6.23, -44.08, 6, { open: 'ne', hung: 's', to: 33.3, each: 6, hold: 0 });
    deck(m, -6.23, -47.4, 21.4, -41.9, 6, { open: 'new', hung: 's', to: 33.3, each: 6, hold: 0 });
    flight(m, 3.4, 0, -40, 3.4, 6, -Math.PI / 2);
    deck(m, 11.2, -41.9, 14.8, -38.2, 6, { open: 'n', hung: 's', to: 47, each: 3.6 });
    deck(m, -12, -47.4, 5, -41.9, 34, { coat: { ...boards, tint: 0x88686b }, open: 'n', hung: 's', to: 47 });
    r.mark('chair', 0, 0, -40.1);
    // The underside of the organ loft. Each bracket lands on the chest behind the pipes.
    for (const x of [-11.93, -7.75, -1.05, 5.65, 12.35, 19.05]) {
      m.box(x, 0, -46.25, 0.38, 5.32, 0.45, walnut, 'tb');
      beam(m, [x, 2.05, -46.14], [x, 5.38, x < -6.23 ? -44.35 : -42.17], 0.34, 0.41, walnut);
      m.box(x, 1.88, -46.25, 0.48, 0.34, 0.54, gilt);
    }
    // Air coming off the large pipes catches an open hat just beyond the cut rail.
    m.zone('updraft', -4.9, 1.8, -37.3, 6.1, 8.9, 4.7, { force: 29 });
    // The organ, which has only been breathing.
    k.pipes(m, 11, 6, -46.5, 9.4, 25);
    ruleStone(m, r, -3.5, 40.4, -47.1, 11);
    // East: up at the height of a Heddle's back.
    flight(m, 18.9, 6, -41.9, 3.4, 8, Math.PI, { hung: 47 });
    deck(m, 16.4, -31.4, 21.4, 28, 14, { open: 'e', hung: 'w', to: 47, each: 6 });
    flight(m, 18.9, 0, 46, 3.4, 14, 0, { foot: 0 });
    bays.forEach((b, i) => {
      if (b <= -34 || b >= 40) return;
      for (const s of [-1, 1]) m.box(21.09, 32.91, b + 4 + s * 1.65, 0.68, 0.18, 0.18, deco(walnut));
      banner(m, 21.1, 33, b + 4, 3, 13, -Math.PI / 2, cheer(r, i, i % 2 ? 0x9a7896 : 0xc6a88b));
    });
    k.pew(m, 20.6, 14, -10, 6, { yaw: -Math.PI / 2 });
    k.pew(m, 20.6, 14, 6, 6, { yaw: -Math.PI / 2 });
    m.box(18.6, 0, -30, 3.08, 0.21, 2.87, walnut, 'b');
    k.nook(m, r, 18.6, 0.21, -30, 'bells', { s: 3.4 });
    // See straight through the keeper's grille to the short end of
    // the harp. The wires share a collision face so the keeper can
    // climb from the lacing across the corner without snagging.
    r.mark('spawn.ha-16', -19.55, 0.04, 39.3, 2.18);
    const h = 7.05, brass = { tex: 'bellmetal', tint: 0xe6b477, solid: 'metal', glow: 0.41, cell: 9 } as const;
    m.box(-20.64, 0, 34, 1.7, h, 0.5, plaster, 'wbt');
    for (const [X, Z, w, d] of [[-18.2, 34, 6.4, 0.8], [-14.6, 40.5, 0.8, 13.8]]) {
      m.box(X, h, Z, w, 0.3, d, timber);
      m.box(X, 0, Z, w - 0.04, 0.29, d - 0.04, timber, 'b');
    }
    m.box(-14.6, 0, 44.4, 0.9, h, 0.9, timber, 'b');
    m.clip(-17.2, 0.27, 34, 5.2, h - 0.25, 0.5, 'metal');
    m.clip(-14.6, 0.27, 40.7, 0.5, h - 0.25, 13.4, 'metal');
    const wire = deco({ ...brass, tint: 0x84617e, glow: 0.25 });
    // The strings are combed aside at eye level for the keeper.
    // The sill and the continuous climbing face are the same as before.
    function screen(x: number, z: number, alongZ: boolean, i: number) {
      const distance = alongZ ? z - 35.68 : x + 17.29;
      const spread = Math.sign(distance) * 0.67 * Math.max(0, 1 - Math.abs(distance) / 1.69);
      const at = (height: number, k: number): P => [x + (alongZ ? 0 : spread * k), height, z + (alongZ ? spread * k : 0)];
      if (!spread) m.box(x, 0.21, z, 0.038, h - 0.15, 0.038, wire, 'tb');
      else tube(m, [at(0.25, 0), at(1.18, 1), at(2.65, 1), at(5.18, 0.23), at(h + 0.06, 0)], 0.022, wire, { n: 4, caps: false });
      if (i % 2 === 0) m.bar(at(0.26, 0), at(0.64, 0.42), 0.049, deco(brass), 5);
    }
    for (let i = 0; i <= 27; i++) if (i !== 21 && i !== 22) screen(-14.6, 34 + i * 0.48, true, i);
    for (let i = 1; i <= 10; i++) screen(-14.6 - i * 0.49, 34, false, i);
    m.lamp(-18, 5, 41, k.hue.lamp, 13, 1.2);
    laced(m, -20.9, 0.4, 33.72, h - 0.6, { yaw: Math.PI });
    laced(m, -21.36, 0.4, 32.8, h - 0.6, { yaw: Math.PI / 2 });
    m.zone('updraft', -12.4, 0, 39.3, 3.2, h + 3, 4.4, { force: 34 });
    for (let i = 0; i < 4; i++) m.box(-13.2 + 0.55 * i, 0.02, 39.3, 0.08, 0.05, 4.4, deco({ tex: 'iron', tint: 0x8c8068 }));
    for (let i = 0; i < 4; i++) {
      const y = 1.46 * (i + 1), z = 46.38 - i * 1.46;
      m.box(-16, 0, z, 2.2, y - 0.16, 1.46, { ...timber, cell: 3 }, 'b');
      m.box(-16, y - 0.16, z, 2.3, 0.16, 1.51, brass, 'b');
    }
    lampHung(m, r, 11, 47, -20, 24, { reach: 26, power: 0.9, size: 2 });
    lampHung(m, r, 11, 47, 20, 24, { reach: 26, power: 0.9, size: 2 });
    for (const Z of [-24, -10, 4, 18]) r.mark('perch', 16.6, 14.9, Z);
    for (const Z of [-8, 6, 24]) r.mark('perch', -2, neck(Z) + 1.15, Z);
  },

  choir(m, r) {
    const xBell = 3.2, zBell = -13.4;
    stave(m, r, xBell, zBell);
    // The walls fold up like two open wings behind the stalls.
    // The first two stalls carry the tune. After the Court all
    // the feathers catch the gold and every stall can answer.
    const sung = r.flag('#provost');
    const sky = { ...boards, tint: 0x203849, glow: 0.14, cell: 5 };
    shell(m, r, { s: [-11, 0, 11].map(at => ({ at, y: 9.7, w: 3.74, h: 16.3, power: 1.8 })) }, { rails: [], posts: false, coat: sky });
    lid(m, r, { coat: { tint: 0xbfd2df, glow: 0.3 } });
    r.mist(0, 0, 0, 38, 30, 38, 0x3f576a, 0.0031);
    r.mark('spawn.ha-4', -15.05, 16.02, 0.3, 1.19);
    for (const s of ['s', 'e', 'w'] as const) onWall(m, r, s, () => {
      for (let i = -7; i <= 7; i++) {
        if ((s === 'w' && Math.abs(i) < 3) || (s === 's' && (Math.abs(i) < 2 || Math.abs(Math.abs(i) - 5) <= 1))) continue;
        const x = i * 2.27, toe = 3 + 10 * (Math.abs(i) / 7) ** 1.8;
        // Draw the wall flutes in behind the two stalls on the east shelf.
        const relief = s === 'e' && Math.abs(i) <= 3 ? 0.13 : 1;
        const feather = (t: number, w: number): P => [
          x * (0.66 + 0.34 * t) + w * (0.16 + Math.sin(t * 2.17) * 1.08),
          toe + t * (27.36 - toe), relief * (0.16 + (1 - w * w) * 0.57 + Math.sin(t * Math.PI) * 0.18),
        ];
        for (const sign of [-1, 1]) for (let j = 0; j < 5; j++)
          m.quad(feather(j / 5, 0), feather(j / 5, sign), feather((j + 1) / 5, sign), feather((j + 1) / 5, 0),
            deco({ tex: 'greyfelt', tint: sign < 0 ? 0x517583 : 0x294863, glow: 0.27, double: true }));
        m.bar(feather(0, 0), feather(1, 0), sung ? 0.14 : 0.07, deco({ tint: sung ? 0xffbb32 : 0xffecbf, glow: sung ? 1 : 0.74 }), 4);
        if (sung) {
          for (let j = 0; j < 5; j++) m.bar(feather(j / 5, -1), feather((j + 1) / 5, -1), 0.082, gilt, 4);
        }
        if (i % 3 === 0) m.lamp(x * 0.83, toe + 4, 1.6, 0xe2f7ff, 12, 2.35);
      }
    });
    crossing(m, r, sky);
    // A single enormous open fan behind the two highest voices. Each
    // quill is mortised into the rail and has two folded vanes of silk.
    m.box(17.03, 17, 0, 0.45, 0.41, 5.32, deco(walnut));
    for (let j = -9; j <= 9; j++) {
      const a = j * 0.145, h = 8.48 + 0.84 * Math.cos(j * 1.82);
      const quill = (t: number, s: number): P => {
        const w = 0.64 * s * Math.sin(Math.PI * t * 0.92) * Math.sqrt(t);
        return [17.02 - 0.16 * Math.sin(t * Math.PI) + 0.19 * Math.abs(w), 17.2 + h * t * Math.cos(a) - w * Math.sin(a), j * 0.27 + h * t * Math.sin(a) + w * Math.cos(a)];
      };
      for (let i = 0; i < 9; i++) {
        const u = i / 9, v = (i + 1) / 9;
        m.bar(quill(u, 0), quill(v, 0), 0.046, gilt, 4);
        for (const s of [-1, 1]) m.quad(quill(u, 0), quill(u, s), quill(v, s), quill(v, 0),
          deco({ tex: 'greyfelt', tint: i >= 7 ? 0xffac46 : s > 0 ? 0xb23326 : 0xef6924, double: true, glow: 0.65 }));
      }
    }
    m.lamp(14.5, 21.32, 0, 0xffaa55, 10, 4.1);
    for (const d of Object.values(r.doors)) if (d.id !== 'ha-4') m.at(...d.at, d.yaw, () => {
      const a = Array.from({ length: 15 }, (_, j): P => [Math.cos(j * Math.PI / 14) * (d.wide / 2 + 0.22), d.high + Math.sin(j * Math.PI / 14), 0.83]);
      const light = { ...gilt, tint: 0xffecaf, glow: 1.48 };
      tube(m, a, 0.18, light, { caps: false });
      for (const end of [a[0], a[14]]) m.bar(end, [end[0], -0.035, end[2]], 0.18, light, 6);
      m.lamp(0, d.high, 1.5, 0xffecb7, 9, 2.7);
    });
    const top = 27.38;
    const chalk = { ...boards, tint: 0x976a45, glow: 0.14 };
    // A sweep of yellow beneath the first two birds ends between
    // the suspending cords, on the lip of the first crossing.
    m.box(-12.92, 16.004, 0, 1.76, 0.024, 9.84, deco({ tex: 'greyfelt', tint: 0xe1a128, glow: 0.68 }), 'b');
    for (let i = 0; i < 9; i++) {
      const z = (i - 4) * 1.09;
      m.tri([-11.96, 16, z - 0.54], [-11.96, 16, z + 0.54], [-11.92, 15.03, z], deco({ tint: 0xffc02c, glow: 0.7, double: true }));
    }
    // Boxes, as at the opera: one to come in by, one in the middle of the air, one across, one at the way on, one for whoever is good at this.
    deck(m, -17.4, -5.5, -12, 5.5, 16, { coat: chalk, open: 'w', hung: 'e', to: top });
    deck(m, -2.6, -0.6, 2.6, 4.6, 13, { coat: chalk, hung: 'ew', to: top, each: 5 });
    deck(m, 12.4, -6, 17.4, 6, 17, { coat: chalk, open: 'e', hung: 'w', to: top });
    deck(m, -11, -17.4, 2, -12.4, 10, { open: 'n', hung: 's', to: top });
    deck(m, 10.8, -17.4, 17.4, -11.2, 21.6, { open: 'ne', hung: 's', to: top });
    spot(r, 'ha-spool-choir', 14.4, 21.7, -14.6);
    // Each balcony has the belly of a nest. The woven bowls stop
    // just inside the wooden rims so the top remains one clear deck.
    for (const [x, y, z, w, d] of [[-14.7, 16, 0, 5.4, 11], [0, 13, 2, 5.2, 5.2], [14.9, 17, 0, 5, 12], [-4.5, 10, -14.9, 13, 5], [14.1, 21.6, -14.3, 6.6, 6.2]]) {
      const rib = (i: number, j: number): P => {
        const u = Math.PI * i / 12, s = 0.49 * Math.cos(j * 0.3);
        return [x + s * w * Math.sin(u), y - 0.22 - 2.24 * Math.sin(j * 0.3), z + s * d * Math.cos(u)];
      };
      for (let j = 0; j < 5; j++) for (let i = 0; i < 24; i++) {
        m.quad(rib(i, j), rib(i + 1, j), rib(i + 1, j + 1), rib(i, j + 1),
          deco({ tex: 'twist', tint: j % 2 ? 0x585576 : 0xc39674, glow: 0.34, double: true }));
      }
      turned(m, x, y - 2.69, z, [[0, 0.04], [0.24, 0.51], [0.35, 0.59]], 8, gilt);
    }
    // The brass bands carry on under the nests, meeting at the finial.
    for (const [x, y, z, w, d] of [[-14.7, 16, 0, 5.4, 11], [0, 13, 2, 5.2, 5.2], [14.9, 17, 0, 5, 12], [-4.5, 10, -14.9, 13, 5], [14.1, 21.6, -14.3, 6.6, 6.2]]) {
      for (let k = 0; k < 12; k++) {
        const a = k * Math.PI / 6;
        const arc = Array.from({ length: 8 }, (_, i): P => [x + 0.5 * w * Math.cos(i * 0.22) * Math.sin(a), y - 0.14 - 2.4 * Math.sin(i * 0.22), z + 0.5 * d * Math.cos(i * 0.22) * Math.cos(a)]);
        tube(m, arc, 0.066, gilt, { n: 4, caps: false });
      }
      k.bell(m, x, y - 2.61, z, 1.43, { solid: false, rod: 0.27 });
      m.lamp(x, y - 4.52, z, 0xff932a, 7, 2.8);
    }
    // Whoever falls walks up again, and past the sheet music.
    flight(m, 2.2, 0, 16, 2.7, 8, Math.PI / 2, { pitch: 0.4, foot: 0 });
    deck(m, -17.4, 14.7, -7, 17.4, 8, { open: 'sw' });
    flight(m, -15.4, 8, 14.7, 3, 8, 0, { pitch: 0.4, hung: top });
    // Carry the flutes behind the lower stop, far enough back for the rope to clear.
    for (let i = 0; i < 10; i++) {
      const x = 2.74 + 0.76 * i, h = 6.21 + 0.45 * i + Math.sin(i * 0.65) * 2.4;
      turned(m, x, 0, -17.14, [[0, 0.21], [0.7, 0.34], [h, 0.34], [h + 0.14, 0.38]], 9,
        { tex: 'bellmetal', tint: i % 2 ? 0xd07e49 : 0x72b3bf, glow: 0.47, solid: 'metal' }, { caps: 'top', cap: deco({ tint: 0x283141 }) });
      m.box(x, 1.53, -16.82, 0.37, 0.54, 0.084, deco({ tint: 0x271a37 }));
      m.box(x, 1.45, -16.8, 0.41, 0.09, 0.13, gilt);
    }
    m.lamp(5.95, 3.4, -15.8, 0xffcd6e, 7.3, 3.8);
    // The bell-ringer's rope: for whoever would rather climb than ask.
    k.sally(m, xBell, 14.5, zBell, 14);
    turned(m, xBell, 0.35, zBell, [[0, 0.05], [0.07, 0.13], [0.18, 0.14], [0.27, 0.06], [0.34, 0.05]], 9, gilt);
    m.lamp(xBell, 2.4, zBell, 0xffd98e, 8, 2.5);
    beam(m, [3.2, 14.6, -17.4], [3.2, 14.6, -12.6], 0.3, 0.4, timber);
    // Stalls, and who sits in them: note by note.
    // Low ones first: a bird finds the end of the row that is its own. Each note has a colour, and a cord of it goes from the seat over to its floor.
    const floors = [[-7.2, 14.6, 2], [0, 11.6, -6.6], [7.5, 15, 2], [14.6, 19.6, -8.6]] as P[],
      of = [0, 0, 1, 1, 2, 3, 3, 4],
      seats: [number, number, number, number][] = [[-15.6, 16, -4.2, Math.PI / 2], [-16.11, 16, 2.96, Math.PI / 2], [-1.6, 13, 3.9, Math.PI], [1.6, 13, 3.9, Math.PI], [16.3, 17, -3.4, -Math.PI / 2], [16.3, 17, 3.4, -Math.PI / 2], [-9.4, 10, -16.4, 0], [12, 21.6, -16.4, 0]];
    for (const [i, [x, y, z, yaw]] of seats.entries()) {
      m.at(x, y, z, yaw, () => {
        choirStall(m, of[i], sung, i === 0 ? 1 : i === 1 ? -1 : 0);
        m.bar([0, 3.42, -0.37], [0, 26.96 - y, -0.37], 0.04, gilt, 4);
      });
      m.lamp(x + Math.sin(yaw), y + 2.7, z + Math.cos(yaw), 0xffebbb, 6, 2.95);
      const back: P = [x - Math.sin(yaw) * 0.95, y + 3.5, z - Math.cos(yaw) * 0.95],
        over = floors[Math.min(3, of[i])],
        cord = deco({ tint: NOTE[of[i]], glow: 0.28 });
      m.bar(back, [back[0], top - 0.9, back[2]], 0.047, cord, 3);
      m.bar([back[0], top - 0.9, back[2]], [over[0], top - 0.9, over[2]], 0.03, cord, 3);
      turned(m, back[0], top - 1.05, back[2], [[0, 0.05], [0.1, 0.16], [0.3, 0.16], [0.4, 0.05]], 6, deco({ tex: 'bellmetal', tint: k.hue.bell }));
      r.mark('perch', x + Math.sin(yaw) * -0.14, y + 1.15, z + Math.cos(yaw) * -0.14, yaw);
    }
    // The floors that notes hold up: middle, width, depth.
    for (const [x, y, z] of floors) {
      r.mark('floor', x, y, z);
      m.box(x, top - 1.3, z, 4.2, 0.4, 0.4, deco(timber));
      m.box(x, top - 0.9, z, 0.3, 0.9, 0.3, deco(timber), 'tb');
    }
    // Spring the ribs above the high stall and its spool.
    k.vault(m, 0, 25.8, 0, 34.6, 34.6, 1, { web: false, r: 0.28 });
    const q = chance(m, 0, 0, 0, 12);
    for (let i = 0; i < 20; i++) sheet(m, -12 + q() * 26, 0, -12 + q() * 22, q() * 6, 0.8 + q() * 0.7);
    m.at(0.4, 0, 6.4, 0, () => {
      m.box(0, 0, 0, 3.4, 0.5, 2.6, { ...timber, cell: 2 }, 'b', { ...k.felt, tint: k.hue.plum });
      m.box(0, 0.5, 0.8, 0.24, 1.5, 0.24, deco(timber), 'b');
      m.quad([-0.9, 1.75, 0.35], [-0.9, 2.35, 1.15], [0.9, 2.35, 1.15], [0.9, 1.75, 0.35], { ...timber, double: true, solid: false, cell: 9 });
      for (const e of [-0.42, 0.42]) m.quad([e - 0.36, 1.86, 0.42], [e + 0.36, 1.86, 0.42], [e + 0.36, 2.36, 1.08], [e - 0.36, 2.36, 1.08], deco({ tint: 0xf4ecd8 }));
    });
    for (const z of [-7, 3, 11]) k.pew(m, -14.6, 0, z, 5, { yaw: Math.PI / 2 });
    lampHung(m, r, 0, top, 2, 6, { reach: 20, power: 0.8, size: 1.6 });
  },

  gallery(m, r) {
    // Not a wall: the biggest window there is, with nobody left to clean it. East is the nave's flank, north a buttress.
    const silver = { ...plaster, tint: 0x51638c, glow: 0.15 };
    r.mist(0, 3, 0, 33, 41, 29, 0x354665, 0.0029);
    side(m, r, 'e', { rails: [5.15], coat: silver });
    side(m, r, 'n', { rails: [25.15], coat: silver });
    porches(m, r);
    deck(m, -13, -13.4, 15.4, 13.4, 4, { open: 'ne', hung: 's', to: 35, each: 5.6, coat: { ...boards, tint: 0x804544, cell: 1.8 } });
    for (const z of [-11.8, 11.8]) {
      k.column(m, -13.6, 0, z, 2.6, 27);
      r.mark('pier', -13.6, 27, z);
    }
    // The arch, from pier to pier and over to the wall.
    const arch = (a: P, b: P, rise: number) => {
      const pts = Array.from({ length: 13 }, (_, i): P => {
        const t = i / 12,
          s = Math.abs(t * 2 - 1);
        return [a[0] + (b[0] - a[0]) * t, a[1] + rise * Math.sqrt(1 - s ** 1.9), a[2] + (b[2] - a[2]) * t];
      });
      tube(m, pts, 0.8, { ...plaster, solid: 'stone', cell: 4 }, { n: 6 });
      tube(m, pts.map(([x, y, z]): P => [x, y - 1.1, z]), 0.34, deco({ ...plaster, tint: shade(k.hue.stone, 1.15) }), { n: 5 });
    };
    arch([-13.6, 27, -11.8], [-13.6, 27, 11.8], 13);
    arch([-13.6, 27, 11.8], [15.2, 27, 11.8], 13);
    beam(m, [-13.6, 27.4, 11.8], [15.2, 27.4, 11.8], 0.7, 0.8, timber);
    // A broken section of the reed, hoisted against the south arch.
    // Leave the missing teeth open on the moving comb beyond.
    const rust = deco({ tex: 'bellmetal', tint: 0xf15514, glow: 0.84 });
    const steel = deco({ tex: 'iron', tint: 0x333746, glow: 0.29 });
    const bronze = deco({ tint: 0xffb12d, glow: 0.96 });
    for (const x of [-11, 2]) {
      m.bar([x, 27.5, 11.7], [x, 38, 11.7], 0.19, steel, 6);
      m.bar([x, 37.7, 11.7], [x < 0 ? -7 : 6, 37.7, 11.7], 0.19, steel, 6);
    }
    for (const y of [15.3, 28.1, 36.7]) {
      m.box(-4.5, y, 11.24, 14.4, 0.84, 0.69, rust);
      m.box(-4.5, y + 0.13, 10.85, 14.48, 0.105, 0.12, bronze);
      for (const x of [-11, -8, -5, -2, 2]) m.bar([x, y + 0.51, 11], [x, y + 0.51, 10.71], 0.21, bronze, 6);
    }
    for (let i = 0; i <= 15; i++) {
      if (i === 5 || i === 6 || i === 13) continue;
      const x = -10.8 + 0.84 * i;
      const start: P = [x, 28.7, 11.24], end: P = [x, 36.8, 11.24];
      const throat: P = [x + (i === 4 ? 0.56 : i === 7 ? -0.59 : 0), 30.9 + 0.29 * (i % 3), 11.04];
      for (const a of [start, end]) beam(m, throat, a, 0.23, 0.46, i % 4 ? steel : rust);
      m.bar(start, [x, 29.47 + 0.14 * (i % 4), 11.19], 0.216, rust, 6);
      const foot: P = [x, 15.85, 11.24];
      const knee: P = [x + (i === 7 ? -0.85 : 0), 22 + 0.29 * (i % 4), 10.71];
      for (const a of [foot, start]) beam(m, knee, a, 0.31, 0.54, i % 3 === 1 ? steel : rust);
      for (const dy of [-0.54, 0.54]) {
        m.box(knee[0], knee[1] + dy, 10.68, 0.51, 0.17, 0.68, bronze);
      }
    }
    for (const x of [-9.2, 0.7]) m.lamp(x, 24.5, 9.1, 0xff8328, 9, 3.6);
    // Up inside the jamb to the box.
    flight(m, 12, 4, -8.4, 2.8, 20, Math.PI / 2, { pitch: 0.4, hung: 40 });
    deck(m, -13.4, -13.4, -10.4, -6.8, 24, { open: 'nw', hung: 'e', to: 42 });
    deck(m, -10.4, -13.4, 3.4, -10.2, 24, { open: 'nw', hung: 's', to: 42 });
    // The flights hang on two wall brackets. The second row of cords
    // goes up beyond the first beam to the landing's own header.
    const oak = deco({ ...timber, tint: 0x95765b, glow: 0.28 });
    for (const x of [-10.45, 3, 10]) {
      beam(m, [x, 40.12, -13.55], [x, 40.12, -6.23], 0.55, 0.56, oak);
      beam(m, [x, 35.3, -13.47], [x, 40, -7.15], 0.4, 0.46, oak);
      if (x < 4) beam(m, [x, 40, -10.25], [x, 42.12, -10.25], 0.53, 0.53, oak);
    }
    for (const z of [-10.06, -6.74]) beam(m, [-10.7, 39.85, z], [15.5, 39.85, z], 0.42, 0.49, oak);
    beam(m, [-10.45, 42, -13.48], [-10.45, 42, -6.88], 0.46, 0.5, oak);
    beam(m, [-10.52, 42, -10.25], [3.45, 42, -10.25], 0.46, 0.51, oak);
    // Behind the reed, the long sill's hangers bear on the arch.
    beam(m, [-13.2, 35, 13.35], [15.46, 35, 13.35], 0.48, 0.61, oak);
    for (const x of [-10.8, 12.4]) beam(m, [x, 35, 13.35], [x, 35, 11.5], 0.44, 0.47, oak);
    glaziers(m, r);
    // The glazing bars are still there. Across the gap the two fans
    // almost meet, leaving the swing of the rope clear in the middle.
    const lead = deco({ tex: 'iron', tint: 0x32426d, glow: 0.12 });
    const jamb = -14.24;
    for (const s of [-1, 1]) {
      for (let i = 0; i < 6; i++) {
        const top = 5 + i * 0.94, start = 5 + i * 2.5;
        const fan = Array.from({ length: 12 }, (_, j): P => {
          const t = j / 11;
          return [jamb, start + t * (27 - start), s * (11.64 - Math.sin(t * Math.PI * 0.5) * (11.64 - top))];
        });
        tube(m, fan, 0.116, lead, { n: 5, caps: false });
        const h = 26.8 + 12.9 * Math.sqrt(1 - (top / 11.8) ** 1.9);
        m.bar(fan[11], [jamb, h, s * top], 0.102, lead, 5);
      }
    }
    beam(m, [jamb, 27, -11.8], [jamb, 27, 11.8], 0.31, 0.42, lead);
    // A rope under the arch, to be on when the reed goes by.
    beam(m, [-13.6, 39.6, 1], [-12.6, 38, 1], 0.25, 0.32, oak);
    m.bar([-12.6, 38, 0.74], [-12.6, 38, 1.26], 0.18, bronze, 10);
    k.sally(m, -12.6, 38, 1, 33);
    r.mark('rope', -12.6, 6, 1);
    // A half-round fanlight over the last pane. Its sill is the
    // existing lintel. Keep the blue within the leading.
    const blueGlass = deco({ tint: 0x2464c1, glow: 0.68, double: true });
    const rim = Array.from({ length: 17 }, (_, i): P => {
      const a = i * Math.PI / 16;
      return [14.91, 8.57 + 1.52 * Math.sin(a), 7 + 1.5 * Math.cos(a)];
    });
    const hub: P = [14.91, 8.57, 7];
    for (let i = 1; i < rim.length; i++) {
      m.tri(hub, rim[i - 1], rim[i], i % 8 < 4 ? blueGlass : { ...blueGlass, tint: 0x478ed4 });
      if (i < 16 && i % 4 === 0) m.bar(hub, rim[i], 0.048, lead, 5);
    }
    tube(m, rim, 0.09, lead, { n: 5, caps: false });
    m.lamp(13, 6, 7, 0x399aff, 12, 3.1);
    onWall(m, r, 'e', () => {
      const u = along('e', 0, 7);
      m.box(u, 4, 0.35, 2.4, 1, 0.7, plaster, 'nb');
      for (const s of [-1, 1]) m.box(u + s * 1.35, 4, 0.4, 0.3, 4.3, 0.8, timber, 'nb');
      m.box(u, 8.2, 0.4, 3.2, 0.4, 0.9, timber, 'n');
    });
    r.mark('glass', 14.4, 5, 7, -Math.PI / 2);
    spot(r, 'ha-temper-window', 15.1, 5.1, 7);
    rail(m, [[-12.8, 4, 13], [15, 4, 13]]);
    r.mark('look', -9, 4, 8, -2.4);
    // Of the rest, what fell inwards.
    const q = chance(m, 0, 0, 0, 5);
    for (let i = 0; i < 34; i++) {
      const [x, z] = [-11 + q() * 9 * q() * 2, -11 + q() * 22],
        s = 0.16 + q() * 0.4,
        a = q() * 6,
        at = (t: number, R: number): P => [x + Math.sin(a + t) * R, 4.04 + i * 0.0008, z + Math.cos(a + t) * R];
      const A = at(0, s), B = at(2.1, s * (0.5 + q())), C = at(4.2, s);
      const tint = [0x2daaa4, 0xd74339, 0x2464ce, 0xe39719][i % 4];
      const split = (u: number): P => [A[0] + u * (C[0] - A[0]), A[1], A[2] + u * (C[2] - A[2])];
      const chip = split(0.36);
      m.tri(A, B, chip, deco({ tint: [0x215691, 0x982554, 0x4cc6bb, 0xb84026][i % 4], glow: 0.56, double: true }));
      m.tri(chip, B, C, deco({ tint, glow: 0.66, double: true }));
      m.bar(B, chip, 0.013, deco({ tex: 'iron', tint: 0x33213b }), 4);
      // A lead edge, with a chip of the silvering still on one face.
      for (const [from, to] of [[A, B], [B, C], [C, A]]) m.bar(from, to, 0.018, deco({ tex: 'iron', tint: 0x3f2930 }), 5);
      m.bar([A[0], A[1] + 0.018, A[2]], [B[0], B[1] + 0.018, B[2]], 0.011, deco({ tint: 0xffbf57, glow: 0.83 }), 5);
    }
    // Two rows of seats still face it.
    for (const z of [-3.4, 2.4, 8.2]) for (const x of [-5.4, -1.8]) k.pew(m, x, 4, z, 4.4, { yaw: -Math.PI / 2 });
    // And the person who used to clean it left at tea time.
    m.box(5.4, 4, 10.6, 2.4, 0.12, 1.2, { ...timber, cell: 2 }, '');
    for (const [x, z] of [[4.3, 10.1], [6.5, 10.1], [4.3, 11.1], [6.5, 11.1]]) m.bar([x, 4, z], [x, 34, z], 0.03, deco({ tint: k.hue.string }), 3);
    m.clip(5, 4.12, 10.6, 0.49, 0.38, 0.49, 'wood');
    turned(m, 5, 4.12, 10.6, [[0, 0.2], [0.36, 0.27], [0.38, 0.2]], 8, deco({ tex: 'plank', tint: 0xb09070 }));
    for (const [x, z, h] of [[-13.6, -11.8, 6], [-13.6, 11.8, 6]]) for (let i = 0; i < 3; i++) m.box(x, h + i * 7, z, 3.1, 0.3, 3.1, { ...plaster, tint: shade(k.hue.stone, 1.1), cell: 3 });
  },

  confessional(m, r) {
    base(m, r, { ...boards, tint: 0x73526a, cell: 2 });
    shell(m, r, { w: [{ at: -4, y: 5, w: 1.4, h: 4, power: 0.45 }] }, { step: 4, coat: { ...plaster, tint: 0x351b32, glow: 0.1 } });
    lid(m, r, { step: 4, deep: 0.5 });
    porches(m, r);
    whispered(m, r);
    // Two boxes and a grille.
    const T = -5.4,
      F = -1.2;
    for (const x of [-4.6, 0, 4.6]) m.box(x, 0, (T + F) / 2 - 0.9, x ? 0.3 : 0.24, x ? 5.4 : 0.81, F - T + 1.8, { ...timber, cell: 2 }, 'b');
    m.box(0, 3, (T + F) / 2 - 0.9, 0.24, 2.4, F - T + 1.8, { ...timber, cell: 2 }, 'b');
    m.box(0, 5.4, (T + F) / 2 - 0.9, 9.9, 0.3, F - T + 2, { ...timber, cell: 2 });
    for (const x of [-4, -0.7, 0.7, 4]) m.box(x, 0, F, 1.1, 4.4, 0.24, { ...timber, cell: 2 }, 'b');
    m.box(0, 0, F + 0.02, 0.36, 4.4, 0.3, { ...timber, cell: 2 }, 'b');
    for (const x of [-2.3, 2.3]) m.box(x, 0, T + 0.1, 3.6, 1, 1, { ...timber, cell: 2 }, 'b', { ...k.felt, tint: k.hue.plum });
    // One wall between the two, and in it a hatch no bigger than a face: enough to see a hat, a beak and a ruff, and to know who that is.
    const [H0, H1, S0, S1] = [-4.5, -3.3, 1.72, 2.86],
      panel = { ...timber, tint: 0x49202b, cell: 1.2 };
    m.box(0, 0.81, (-7.2 + H0) / 2, 0.2, 2.19, H0 + 7.2, panel, 'b');
    m.box(0, 0.81, (H1 + F) / 2, 0.2, 2.19, F - H1, panel, 'b');
    m.box(0, 0.81, (H0 + H1) / 2, 0.2, S0 - 0.81, H1 - H0, panel, 'b');
    m.box(0, S1, (H0 + H1) / 2, 0.2, 3 - S1, H1 - H0, panel, 'b');
    m.clip(0, S0, (H0 + H1) / 2, 0.2, S1 - S0, H1 - H0, 'wood');
    const rim0 = deco({ tex: 'bellmetal', tint: 0xfad193, glow: 0.3 });
    for (const y of [S0, S1]) m.box(0, y - 0.05, (H0 + H1) / 2, 0.3, 0.1, H1 - H0 + 0.2, rim0);
    for (const z of [H0, H1]) m.box(0, S0, z, 0.3, S1 - S0, 0.1, rim0);
    for (const z of [H0 + 0.19, H1 - 0.19]) m.bar([0, S0, z], [0, S1, z], 0.031, deco({ tex: 'iron', tint: 0x8c8068 }), 5);
    // His side is shut: a door behind the velvet, a board over it, and the back.
    m.box(2.35, 0, F - 0.1, 2.3, 4.4, 0.14, { ...timber, tint: 0x5c343c, cell: 2 }, 'b');
    for (const y of [0.35, 2.3]) for (const s of [-1, 1]) m.box(2.35 + s * 0.52, y, F, 0.8, 1.6, 0.08, deco({ ...timber, tint: 0x76432f }));
    m.box(2.35, 4.4, F, 4.7, 1.02, 0.24, { ...timber, cell: 2 }, 'b');
    m.box(2.33, 0, -7.17, 4.6, 5.46, 0.2, { ...timber, cell: 2 }, 'b');
    const walnut = deco({ ...timber, tint: 0x76432f });
    for (const y of [0.78, 2.94]) m.box(0, y, -4.19, 0.35, 0.14, 5.94, walnut);
    for (const z of [T + 0.12, F - 0.24]) m.box(0, 0, z, 0.42, 3.12, 0.34, walnut, 'b');
    for (const s of [-1, 1]) m.box(s * 0.34, 0.73, T + 0.11, 0.38, 0.28, 0.84, walnut);
    r.mark('snell', 0.92, 0, -3.88, 0.84);
    r.mark('seat', -2.3, 1, T + 0.3, 0);
    spot(r, 'ha-page-box', -3.7, 0.1, 3.6);
    // A pair of folded ears. A narrow light behind the grille reaches
    // both faces, with just a thread of rose on the curtain hems.
    const brass = deco({ tex: 'bellmetal', tint: 0xfad193, glow: 0.65 });
    for (const x of [-2.3, 2.3]) {
      const lip = Array.from({ length: 17 }, (_, i): P => {
        const a = Math.PI * i / 16;
        return [x + 2.13 * Math.cos(a), 3.32 + 1.87 * Math.sin(a), F + 0.21];
      });
      tube(m, lip, 0.117, brass, { n: 5, caps: false });
      for (const s of [-1, 1]) m.bar([x + s * 2.13, 0.1, F + 0.21], [x + s * 2.13, 3.32, F + 0.21], 0.082, brass, 5);
      m.lamp(x, 2.84, -3.5, 0xffb581, 5.9, 2.5);
    }
    // Something behind a glass with no handle.
    r.mark('glass', 5.6, 1, 4.4, -Math.PI / 2);
    m.box(6.7, 0, 4.4, 1.4, 1, 2.2, { ...timber, cell: 2 }, 'b');
    spot(r, 'ha-patch-box', 6.7, 1.1, 4.4);
    k.sconce(m, r, 0, 4.6, F + 0.14, 0, { reach: 9 });
    // Half-drawn velvet. The last pleat rolls back to show its
    // warmer lining. The weighted hem follows each fold.
    for (const [x, width] of [[-3.5, 1.1], [1.2, 1.5]]) {
      const fold = (i: number, t: number): P => {
        const q = i / 12, wave = q * 5 * Math.PI;
        return [x + width * q + t * t * q * 0.16,
          4.4 - t * (4.22 + 0.063 * Math.sin(wave)),
          F + 0.09 + (0.115 + 0.093 * t) * Math.sin(wave + 0.7 * t)];
      };
      const velvet = deco({ tex: 'greyfelt', double: true, uv: 1.4 });
      for (let i = 0; i < 12; i++) {
        const tint = i >= 10 ? 0xea7782 : [0x9c234e, 0xbe305a, 0x892144, 0x68183b][i % 4];
        for (const [a, b] of [[0, 0.48], [0.48, 0.95], [0.95, 1]])
          m.quad(fold(i, a), fold(i + 1, a), fold(i + 1, b), fold(i, b),
            { ...velvet, tint: b === 1 ? 0xd05b71 : tint, glow: i >= 10 ? 0.39 : 0.18 });
      }
    }
    quilt(m, 7.72, 9.6, 0, 6, 4.4, -Math.PI / 2, undefined, 1);
    quilt(m, -7.72, 8.6, 4, 5, 5, Math.PI / 2, 0xa8a0a4, 2);
    boots(m, -1, 0, 0.4, Math.PI, 1, 0xc79a6c);
    k.pew(m, -4.6, 0, 5.6, 4, { yaw: 2.6 });
    k.runner(m, [[0.3, 0, 5.4], [0.3, 0, 0.2]], 2);
  },
};
export default shapes;
export type { Kit };
