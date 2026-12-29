/** Up under the trusses: the Tuning Room, the Penitents' Stair, the Provost's Court. */
import type { Shapes } from '../../types';
import { bellAt, greatOrgan } from './organ';
import { lectern, footwell } from './officeFloor';
import { soundboards, choirShadow, tribune } from './soundboards';
import { guides } from './grille';
import { TUNE } from './tune';
import { banner, base, beam, boards, boots, cheer, corona, deck, deco, flight, fork, four, furl, hanging, k, lampHung, lid, marble, NOTE, plaster, plate, porches, quilt, row, shade, sheet, shell, spot, stuffing, timber, trunk, tube, turned, type P } from './office';

/** Every step of the Penitents' Stair: middle and which way it is long. `live` plays them. */
export const TREADS: { at: P; way: 'x' | 'z' }[] = (() => {
  const line: [number, number][] = [[3.6, 13.5], [9.5, 13.5], [9.5, -13.5], [-9.5, -13.5], [-9.5, 8]],
    n = 40,
    long = line.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - line[i][0], p[1] - line[i][1]), 0),
    out: { at: P; way: 'x' | 'z' }[] = [];
  for (let i = 0; i < n; i++) {
    let d = ((i + 0.5) / n) * long,
      j = 0;
    while (d > Math.hypot(line[j + 1][0] - line[j][0], line[j + 1][1] - line[j][1])) d -= Math.hypot(line[j + 1][0] - line[j][0], line[j + 1][1] - line[j][1]), j++;
    const [a, b] = [line[j], line[j + 1]],
      l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    out.push({ at: [a[0] + ((b[0] - a[0]) * d) / l, ((i + 1) * 16) / n, a[1] + ((b[1] - a[1]) * d) / l], way: a[0] === b[0] ? 'z' : 'x' });
  }
  return out;
})();

const shapes: Shapes = {
  tuning(m, r) {
    base(m, r, { ...marble, tint: 0x685d62, glow: 0.052 });
    r.mist(0, 0, 0, 33, 25, 33, 0x494054, 0.003);
    shell(m, r, { s: row(r, 's', { y: 4, w: 3.4, h: 15, power: 1 }, { from: -8, to: 6 }), w: [{ at: -8, y: 4, w: 3.4, h: 15, power: 1 }] }, { rails: [1.15], coat: { ...plaster, tint: 0x243741, glow: 0.078 } });
    lid(m, r);
    porches(m, r);
    four(m, r);
    deck(m, -15.4, 5.2, -12.7, 9.4, 2, { open: 'w' });
    flight(m, -9.94, 0, 7.3, 4, 2, Math.PI / 2);
    flight(m, 13.4, 0, 8, 3.4, 14, 0, { hung: 23.4, foot: 0 });
    deck(m, 2.6, -15.4, 15.4, -9.9, 14, { open: 'ne', hung: 'w', to: 23.4 });
    for (const x of [4.6, 8.6]) hanging(m, x, 14, -9.95, 23.4);
    // Four things that hum. A bell on its frame,
    k.frame(m, -6, 0, -10.6, 5.4);
    r.mark('hum', -6, 2.4, -9.4);
    // a string from floor to roof with a weight missing from its pedal,
    const [x, z] = [1, 1];
    trunk(m, x, z, 0.3, 23.4, 0.16);
    stuffing(m, x, 23.4, z, 0.3, false);
    m.box(x, 0, z, 1.4, 0.4, 1.4, { ...timber, cell: 2 }, 'b');
    // The pedal slides over a brass shoe. Its two cheeks meet the string's foot.
    for (const s of [-1, 1]) {
      m.box(x + s * 0.63, 0, z + 1.44, 0.16, 0.3, 1.68, deco({ tex: 'bellmetal', tint: k.hue.bell }));
    }
    r.mark('hum', x, 1.4, z);
    // a floor plate loose in its bed,
    m.box(-7, 0, -2, 4.4, 0.13, 4.4, { ...timber, cell: 2 }, 'b');
    r.mark('hum', -7, 0.1, -2);
    // and somebody asleep on his back.
    m.box(7.4, 0, -12.6, 6, 0.4, 3.4, { ...timber, cell: 2 }, 'b', { ...k.felt });
    // A rolled blanket under the bell and one under his boots.
    for (const [x0, radius] of [[5.72, 0.27], [7.39, 0.24]]) {
      tube(m, [[x0, 0.45, -13.5], [x0, 0.45, -11.66]], radius, deco({ ...k.felt, tint: 0x987456 }), { n: 12, smooth: true });
    }
    r.mark('sleeper', 7.4, 0.4, -12.6, Math.PI / 2);
    r.mark('spawn.ha-9', 12.41, 0.03, 12.62, -2.05);
    r.mark('spawn.ha-11', 5.34, 14.04, -12.96, 0.12);
    r.mark('spawn.ha-13', -13.72, 2.04, 7.32, 2.04);
    // The little kitchen lift wears the same brass comb at both mouths.
    const brass = deco({ tex: 'bellmetal', tint: 0xf59d42, glow: 0.64 });
    for (const s of [-1, 1]) m.box(-15.19, 2, 7.3 + 2.05 * s, 0.42, 4.77, 0.27, brass, 'b');
    m.box(-15.2, 6.73, 7.3, 0.53, 0.32, 4.63, timber);
    for (let i = -5; i <= 5; i++) m.box(-15.18, 7.05, 7.3 + i * 0.34, 0.28, 1.18, 0.096, brass, 'tb');
    m.box(-15.2, 8.19, 7.3, 0.57, 0.21, 4.62, timber);
    // A counterweight hangs to the left of the grille, roped to a drum.
    m.bar([-14.84, 0.41, 4.38], [-14.84, 23.48, 4.38], 0.086, brass, 6);
    m.bar([-15.31, 7.42, 4.38], [-14.61, 7.42, 4.38], 0.62, brass, 14);
    turned(m, -14.84, 2.9, 4.38, [[0, 0.18], [0.46, 0.44], [2.01, 0.44], [2.38, 0.13]], 12, brass);
    lampHung(m, r, -14, 23.4, 7.3, 16.1, { reach: 7, power: 2.6 });
    // The tall fork over the stair and its twin over the high door.
    for (const [x, y, z] of [[13.38, 8.46, 10.5], [5.32, 18.52, -14.25]]) {
      fork(m, x, y, z, 4.36, 0, 0xffb647);
      m.lamp(x, y + 1.14, z + 0.33, 0xffbd43, 7, 3.5);
    }
    // A graduated rank against the dark side of the stair.
    for (let i = 0; i < 17; i++) {
      const x = 11.41, z = 6.96 - i * 0.94, h = 0.87 + i * 0.706;
      turned(m, x, 0, z, [[0, 0.27], [0.26, 0.31], [0.34, 0.22], [h, 0.22], [h + 0.07, 0.31], [h + 0.23, 0.31]], 8, brass);
      m.bar([x, h + 0.15, z], [11.79, h + 0.15, z], 0.11, brass, 6);
    }
    guides(m, r);
    r.mark('bed', -4.6, 0, 13, Math.PI);
    // A low quilt above the bed, lit from inside. The only still
    // place in a room where four wires demand your attention.
    for (const x of [-8.1, -1.1]) m.bar([x, 3.8, 10.7], [x, 23.4, 10.7], 0.048, deco(timber), 5);
    for (const x of [-8.1, -1.1]) beam(m, [x, 4, 10.7], [x, 4, 15.4], 0.16, 0.16, deco(timber));
    const quiltEdge = (j: number, z: number): P => [-8.1 + 7 * j / 20, 4 - 0.93 * Math.sin(Math.PI * j / 20) + 0.055 * Math.sin(j * 2.5), z];
    for (let i = 0; i < 20; i++) {
      m.quad(quiltEdge(i, 10.7), quiltEdge(i + 1, 10.7), quiltEdge(i + 1, 15.4), quiltEdge(i, 15.4),
        deco({ tex: 'greyfelt', tint: 0xffdcaa, glow: 0.61, double: true }));
      m.bar(quiltEdge(i, 10.7), quiltEdge(i + 1, 10.7), 0.058, deco({ tint: 0xffefc1, glow: 0.8 }), 4);
    }
    lampHung(m, r, -4.6, 3.12, 12.4, 0.7, { reach: 8, power: 1.85 });
    // A folded quilt unrolls from the foot of the bed towards the
    // entry mat. The narrow end picks up the brass on the stair.
    k.runner(m, [[-4.6, 0, 12.6], [12.1, 0, 12.6]], 2.46, { tint: 0xa06c56 });
    for (const s of [-1, 1]) for (const x of [-3.4, -0.2, 3, 6.2, 9.4]) {
      const stitch = (t: number, width: number): P => [x + 1.5 * t, 0.043, 12.6 + s * (width - 0.27 * (1 - Math.abs(t)))];
      for (const a of [-1, 0]) m.quad(stitch(a, 1.15), stitch(a + 1, 1.15), stitch(a + 1, 1.04), stitch(a, 1.04),
        deco({ tint: 0xffc980, glow: 0.57, double: true }));
    }
    m.lamp(-4.55, 1.62, 11.23, 0xff8b2c, 7.6, 3.6);
    m.box(14.4, 0, 3.4, 1.8, 2.6, 2.6, { ...timber, cell: 2 }, 'b');
    r.mark('pocket', 12.6, 14.1, -13.4);
    for (const [cx, cz, yaw] of [[-12.6, 11.6, 0.2], [-11.2, 12.6, 0.7]]) r.mark('crate', cx, 0, cz, yaw);
    for (const p of [[-9, 23, -1], [6, 23, 6]]) r.mark('perch', p[0], 5, p[2]);
    lampHung(m, r, 6, 23.4, -4, 14, { reach: 14, power: 0.9 });
    // Everything that could answer is under felt.
    for (const [x0, w, h, i] of [[-12, 5.4, 9, 1], [-1, 5, 11, 2]]) quilt(m, x0, 18, -15.72, w, furl(r, h), 0, undefined, i);
    quilt(m, 15.72, 18.6, -1.6, 6, furl(r, 12), -Math.PI / 2, 0xa8a0a4, 3);
    quilt(m, -15.72, 18.6, 1.6, 6, furl(r, 9), Math.PI / 2, 0xa8a0a4, 4);
    // Worn paths round the three instruments.
    for (let i = 0; i < 3; i++) for (let j = 0; j < 20; j++) {
      const [a, b] = [j, j + 1].map((v) => (v / 20) * 6.2832),
        c = [[-6, -10.6, 4.1], [x, z, 2.4], [-7, -2, 3.4]][i],
        at = (t: number, R: number): P => [c[0] + Math.sin(t) * R, 0.02, c[1] + Math.cos(t) * R];
      m.quad(at(a, c[2]), at(b, c[2]), at(b, c[2] - 0.34), at(a, c[2] - 0.34), deco({ tex: 'greyfelt', tint: 0xffdf9c, glow: 0.6, cell: 99 }));
    }
    // What the room is for, when it isn't for waiting.
    m.box(-14.3, 0, 0.4, 1.7, 0.7, 8.4, { ...timber, cell: 2 }, 'b');
    for (let i = 0; i < 6; i++) fork(m, -14.3, 0.7, -3 + i * 1.32, 2.9 - i * 0.36, 0, shade(k.hue.bell, 0.9 + (i % 3) * 0.1));
    boots(m, 10.9, 0, -11, 2.6, 1.7, 0x8a7060, 1);
    lectern(m, r);
    k.runner(m, [[13.3, 0, 13], [13.3, 0, 9.4]], 2.4);
  },

  penitents(m, r) {
    base(m, r, { ...boards, tint: 0x663e38, cell: 1.6 });
    footwell(m, r);
    greatOrgan(m);
    // A sounding well. The stair, its shadow and one continuous
    // winding line replace the storeys of the house.
    // The first turn is in the felt lining. Above it the shutters have been taken down.
    shell(m, r, {
      w: [-10, -4, 2].map((at, i) => ({ at, y: 2.8 + 1.52 * i, w: 3.44, h: 16.7, power: 2.9 })),
      s: [-5, 3].map(at => ({ at, y: 22, w: 4.16, h: 18.3, power: 1.65 })),
    }, { rails: [], posts: false, coat: { tex: 'greyfelt', solid: 'stone', tint: 0x201d36, glow: 0.112, cell: 4 } });
    r.mist(0, 0, 0, 25, 49, 33, 0x49354a, 0.0042);
    lid(m, r, { coat: { tint: 0x634447, glow: 0.14 } });
    r.mark('spawn.ha-11', 0.32, 0.02, 12.82, 3.13);
    r.mark('spawn.ha-12', -9.43, 16.02, 11.58, 2.67);
    const bronze = deco({ tex: 'bellmetal', tint: 0xffbc60, glow: 0.72 });
    for (const d of Object.values(r.doors)) {
      m.at(...d.at, d.yaw, () => {
        for (const x of [-1, 1]) m.bar([x * (d.wide / 2 + 0.12), 0, 0.72], [x * (d.wide / 2 + 0.12), d.high, 0.72], 0.13, bronze, 6);
        m.lamp(0, d.high - 0.75, 1.44, 0xffd38b, 9, 2.25);
      });
    }
    for (let i = 0; i < 7; i++) {
      const course: P[] = [];
      for (let j = 0; j <= 48; j++) {
        const a = j * Math.PI / 24, x = Math.sin(a), z = Math.cos(a);
        const d = 1 / (x ** 8 + z ** 8) ** (1 / 8);
        course.push([11.29 * x * d, 4.8 + i * 5.8 + j / 48 * 5.8, 15.28 * z * d]);
      }
      tube(m, course, 0.092, deco({ tex: 'twist', tint: i % 2 ? 0x9c6640 : 0x745035, glow: 0.29 }), { n: 4, caps: false });
    }
    // Lower the flue into the floor. The first brass key is just to
    // the right of the door. The air still runs all the way up.
    const point = (i: number, radius: number): P => [Math.sin(i * Math.PI / 16) * radius, 0.06, Math.cos(i * Math.PI / 16) * radius - 1];
    for (let i = 0; i < 32; i++)
      m.quad(point(i, 0.57), point(i, 3.76), point(i + 0.62, 3.76), point(i + 0.62, 0.57), bronze);
    for (const radius of [0.57, 3.76]) tube(m, Array.from({ length: 33 }, (_, i) => point(i, radius)), 0.08, bronze, { n: 4, caps: false });
    m.lamp(0, 1.6, -1, 0xffc276, 10, 2.36);
    m.zone('updraft', 0, 0, -1, 6.4, 40.6, 6.4, { force: 30 });
    // A ring of graduated clappers. From the lower floor they make a single
    // shadow. Along the last flight the sun picks them out one at a time.
    for (let i = 0; i < 13; i++) {
      const [x, h, z] = bellAt(i), size = 1.46 + i * 0.102;
      m.bar([x, h, z], [x, 47.43, z], 0.076, bronze, 6);
      k.bell(m, x, h, z, size, { rod: 0.74, solid: false, tint: i % 3 ? 0xbe7443 : 0xffce79 });
      const foot = h - size;
      turned(m, x, foot - 0.64, z, [[0, 0.02], [0.33, 0.22], [0.52, 0.086], [0.88, 0.047]], 9, bronze);
      m.lamp(x, foot - 0.25, z, 0xff9645, 5, i % 2 ? 1.44 : 2.1);
    }
    TREADS.forEach(({ at: [x, y, z], way }, i) => {
      const long = 1.86,
        wide = 3.7,
        w = way === 'x' ? long : wide,
        d = way === 'x' ? wide : long;
      // Each tongue has a bright playing edge and a deeper bronze
      // heel underneath. Both can be seen through the open risers.
      m.box(x, y - 0.22, z, w, 0.22, d, { ...plate, tint: 0xbb8744, cell: 4 });
      m.box(x, y - 0.074, z, w + 0.04, 0.06, d + 0.04, deco({ tint: 0xffcc65, glow: 0.85 }), 'tb');
      // The far end of each key is pinned into the sounding well.
      // Only its free end is picked up by the string.
      const along = way === 'x', s = Math.sign(along ? z : x);
      const heel: P = along ? [x, y - 0.21, z + s * 1.58] : [x + s * 1.58, y - 0.21, z];
      const socket: P = along ? [x, y - 0.57, s * 15.48] : [s * 11.48, y - 0.57, z];
      beam(m, heel, socket, 0.46, 0.25, deco({ ...timber, tint: 0x95616a, glow: 0.28 }));
      m.bar(socket, [socket[0] - (along ? 0 : s * 0.24), socket[1], socket[2] - (along ? s * 0.24 : 0)], 0.25, bronze, 8);
      // Its string, on the side of the air, and the ledger along the wall.
      const ix = way === 'x' ? x : x - Math.sign(x) * (wide / 2 - 0.08),
        iz = way === 'x' ? z - Math.sign(z) * (wide / 2 - 0.08) : z;
      if (i % 2) hanging(m, ix, y + 0.1, iz, 47, false);
      else m.bar([ix, y - 0.08, iz], [ix, 47.4, iz], 0.033, deco({ tint: 0xffe9c2, glow: 0.67 }), 3);
      const h = Math.min(y - 0.24, 0.42 + (i % 7) * 0.245);
      turned(m, ix, y - h - 0.22, iz, [[0, 0.026], [0.14, 0.16], [h, 0.081]], 5, deco({ tex: 'bellmetal', tint: 0xc47843, glow: 0.44 }), { caps: false });
      if (i % 6 === 1) m.lamp(ix, y + 0.88, iz, 0xffbb55, 8.4, 1.85);
    });
    deck(m, -11.4, 9.3, -7.4, 15.4, 16, { open: 'ws', hung: 'e', to: 47, each: 3 });
    deck(m, 6, -15.4, 11.4, -9.4, 38, { open: 'ne', hung: 'w', to: 47 });
    spot(r, 'ha-notion-chalk', 9, 38.1, -12.8);
    for (const p of [[8, -2], [8, 9], [-8, 9], [-8, -2]]) r.mark('walk', p[0] * 0.75, 0, p[1]);
    lampHung(m, r, 9.4, 47.4, 2, 34, { reach: 14, power: 0.9 });
    lampHung(m, r, -9.4, 47.4, -8, 28, { reach: 14, power: 0.9 });
    // It is a tune, and it was written down on it, for beginners.
    TREADS.forEach(({ at: [x, y, z], way }, i) => {
      const tint = NOTE[TUNE[i % TUNE.length]],
        u = way === 'x' ? 0.3 : 1.2,
        v = way === 'x' ? 1.2 : 0.3;
      m.quad([x - u, y + 0.02, z + v], [x + u, y + 0.02, z + v], [x + u, y + 0.02, z - v], [x - u, y + 0.02, z - v], deco({ tex: 'greyfelt', tint, cell: 99 }));
    });
    // The rest of the organ. This is the side of it that nobody was meant to see.
    m.box(11, 11.6, 0.6, 1.6, 0.5, 23, { ...timber, cell: 4 });
    k.pipes(m, 11, 12.1, 0.6, 22, 30, { yaw: -Math.PI / 2, n: 15, case: false });
    for (const Z of [-9, 0.6, 10.2]) beam(m, [11.8, 9, Z], [10.6, 11.6, Z], 0.3, 0.4, deco(timber));
    for (const [X, i] of [[-6.4, 0], [3.4, 1]]) banner(m, X, 45, -15.7, 3, 17, 0, cheer(r, 2 + i * 2, i ? 0xb09a78 : k.hue.plum));
    for (const [X, Z] of [[-4.6, 12.6], [-1.4, 12.2], [1.6, 12.7]]) turned(m, X, 0, Z, [[0, 0.5], [0.14, 0.58], [0.3, 0.5]], 9, { ...k.felt, tint: k.hue.plum, cell: 99 }, { caps: 'top' });
  },

  court(m, r) {
    base(m, r, { ...marble, tint: 0x39435c, glow: 0.09 }, 1.6);
    r.mist(0, 0, 0, 49, 33, 49, 0x142948, 0.0023);
    shell(
      m,
      r,
      {
        w: row(r, 'w', { y: 9, w: 2.32, h: 16, power: 0.42 }, { from: -15 }),
        s: [{ at: -16, y: 8.6, w: 2.74, h: 16, power: 0.56 }, ...[-4, 4, 12, 20].map((at) => ({ at, y: 16, w: 3.6, h: 12, power: 0.6 }))],
      },
      { rails: [1.15, 28], coat: { ...plaster, tint: 0x151632, glow: 0.12 } },
    );
    lid(m, r, { way: 'x' });
    porches(m, r);
    // The lower panes are smoked amber. Daylight comes in above the judge.
    for (const { at, y, h, w } of row(r, 'w', { y: 9, w: 2.32, h: 16 }, { from: -15 })) {
      const pane = (u: number, v: number): P => [-23.91, y + v, at + u * w];
      for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) {
        const a = j / 3 - 0.5, b = a + 1 / 3, hi = Math.min(h - 0.94, (i + 1) * 3);
        m.quad(pane(a, i * 3), pane(a, hi), pane(b, hi), pane(b, i * 3),
          deco({ tint: j === 1 ? 0x6384a9 : 0x374572, glow: 0.38 + i * 0.06, double: true }));
      }
    }
    m.quad([-17.37, 8.6, 23.91], [-14.63, 8.6, 23.91], [-14.63, 23.44, 23.91], [-17.37, 23.44, 23.91],
      deco({ tint: 0x2e4569, glow: 0.38, double: true }));
    soundboards(m);
    // All the other storeys hang from this one, and this one hangs from the roof, by these.
    // Carry the load out to the wall above eye level. The listener
    // must be visible before the first step through the east door.
    for (const [x, z] of four(m, r, { from: 10.4 })) {
      // Spread the strain across a pair of mullions. Never land the
      // fork of a great string on an individual pane of the west lights.
      const face = Math.sign(x), oak = deco({ ...timber, tint: 0x79533e, glow: 0.3 });
      // The west wall's piers stand at -18, -10, -2, 6, 14 and 22.
      // Keep the fork clear of the western soundboard. It bears on
      // the last two piers beyond the rim.
      const west = x < 0 && z > 0;
      const mid = west ? 18 : x < 0 ? -13.2 : z, reach = west ? 4 : 4.52;
      m.box(face * 22.99, 7.18, mid, 0.55, 1.04, 2 * reach + 0.84, oak);
      for (const side of [-1, 1]) {
        const end: P = [face * 22.54, 7.7, west ? 18.46 + side * 2 : z + side * 2.7];
        m.bar([x, 10.8, z], end, 0.55, deco({ tex: 'twist', tint: 0xb29c84 }), 8);
        m.box(face * 22.73, 6.95, end[2], 0.65, 1.51, 1.52, deco(timber));
        const band = deco({ tex: 'bellmetal', tint: 0xc39552, glow: 0.48 });
        const pin = mid + side * reach;
        m.box(face * 23.05, 7.07, pin, 0.88, 1.26, 0.38, band);
        m.bar([face * 22.69, 7.7, pin], [face * 22.46, 7.7, pin], 0.14, oak, 6);
      }
    }
    r.mark('spawn.ha-12', 20.26, 0.03, -17.72, -0.83);
    r.mark('spawn.ha-15', -20.84, 18.03, -20.3, 0.85);
    r.mark('provost', 0, 0, 1, 0);
    r.mark('stitch', 0, 0.1, 6);
    r.mark('hob', 11.4, 0, 20.4, Math.PI);
    k.sally(m, 3.4, 31, 21.4, 30);
    r.mark('sally', 3.4, 3, 21.4);
    // Up along the north wall to the door that nobody has gone out by since.
    flight(m, 5.6, 0, -21.6, 3.4, 18, Math.PI / 2, { pitch: 0.44 });
    tribune(m);
    deck(m, -23.4, -23.4, -16.4, -17.6, 18, { open: 'nw', hung: 'es', to: 31 });
    // The copper speaking tube runs down the inside of the west jamb.
    // The little cup at its end is the same shape as the ear through the door.
    const copper = deco({ tex: 'bellmetal', tint: 0xff9f58, glow: 0.49, cell: 2.8 });
    const horn: P[] = [[-23.5, 23.85, -20.7], [-22.91, 23.85, -20.7], [-22.91, 23.85, -19],
      [-22.91, 23.61, -18.55], [-22.91, 23.22, -18.38], [-22.91, 20.84, -18.38]];
    tube(m, horn, 0.19, copper, { n: 12 });
    for (const h of [21.18, 22.86]) {
      m.box(-23.19, h, -18.38, 0.55, 0.15, 0.52, deco(timber), 'w');
      turned(m, -22.91, h, -18.38, [[0, 0.237], [0.16, 0.237]], 12, copper, { caps: false });
    }
    k.bell(m, -22.91, 20.91, -18.38, 1.15, { tint: 0xf09753, solid: false });
    r.mark('answer', -22.91, 19.78, -18.38);
    m.lamp(-22.22, 20.2, -18.65, 0xffb45c, 5, 3.6);
    k.runner(m, [[-16.55, 18, -20.7], [-22.97, 18, -20.7]], 2.56, { tint: 0x753448 });
    // One inverted cup over the whole Court. The boss takes the
    // bottom eight metres, and nothing hangs in that air.
    const metal = deco({ tex: 'bellmetal', tint: 0xe59050, glow: 0.33, double: true, uv: 3.6 });
    const rim = deco({ tint: 0xffdc90, glow: 0.9, double: true });
    turned(m, 0, 15.6, 1, [[0, 8.4], [0.52, 8.6], [1.18, 7.36], [4.4, 5.35], [9.7, 4.64], [11, 3.58], [11.9, 1.7], [12.7, 0.64]], 32, metal, { caps: false });
    for (const [y, radius] of [[15.65, 8.58], [16.6, 7.82], [20, 5.45], [25.3, 4.74]])
      turned(m, 0, y, 1, [[0, radius], [0.14, radius]], 32, rim, { caps: false });
    m.bar([0, 31.55, 1], [0, 13.6, 1], 0.38, metal, 12);
    turned(m, 0, 12.9, 1, [[0, 0.24], [0.74, 1.1], [1.37, 0.98], [2.17, 0.35]], 16, metal);
    for (let i = 0; i < 24; i++) {
      const a = i * Math.PI / 12, point = (d: number, y: number): P => [d * Math.sin(a), y, 1 + d * Math.cos(a)];
      m.bar(point(8.3, 15.83), point(14.8, 30.8), 0.06, rim, 4);
      m.bar(point(14.8, 30.8), point(15.8, 31.5), 0.16, metal, 6);
    }
    // The flutes on the casting turn in under its lip. From the gallery
    // they catch the sun, from the floor the listener stands in their ring.
    for (let i = 0; i < 32; i++) {
      const a = i * Math.PI / 16;
      const at = (q: number, y: number): P => [q * Math.sin(a), y, 1 + q * Math.cos(a)];
      tube(m, [at(8.34, 15.59), at(8.62, 16.12), at(7.4, 16.78), at(5.42, 20), at(4.7, 25.3), at(3.68, 26.6), at(1.72, 27.54)], 0.081, copper, { n: 5, caps: false });
      const n = i % 4 ? 0.57 : 1.44;
      m.bar(at(8.29, 15.54), at(8.29, 15.54 - n), 0.069, rim, 5);
      const [x, y, z] = at(8.29, 15.54 - n);
      turned(m, x, y - 0.29, z, [[0, 0.04], [0.18, 0.17], [0.38, 0.06]], 8, rim);
    }
    // The one red pull stays clear of the fighting circle.
    turned(m, 3.4, 1.65, 21.4, [[0, 0.12], [0.46, 0.32], [4.1, 0.22], [4.4, 0.13]], 10, deco({ tint: 0xf1293b, glow: 0.87 }));
    m.lamp(3.4, 3.1, 20.4, 0xff9d83, 7, 1.35);
    // The tribunal sits directly beneath the mouth of the bell. Its
    // reflector lights the listener without a post in the fighting circle.
    for (let i = 0; i < 16; i++) {
      const a = i * Math.PI / 8;
      m.at(Math.sin(a) * 4.72, 14.24, 1 + Math.cos(a) * 4.72, a, () => {
        const light = deco({ tint: 0xffdf93, double: true, glow: 1 });
        m.quad([-0.79, 0, 0], [0.79, 0, 0], [0.55, 2.22, -1.7], [-0.55, 2.22, -1.7], light);
        m.bar([0, -0.21, 0], [0, 1.53, 3.56], 0.1, copper, 6);
        m.bar([0, 0, 0], [0, 2.22, -1.7], 0.09, rim, 6);
      });
    }
    m.lamp(0, 14.6, 1, 0xffbd66, 20, 3.35);
    m.lamp(2.17, 4.65, -0.96, 0xffcc80, 9.6, 5.4);
    m.lamp(-1.48, 3.58, 3.15, 0xffc884, 8.6, 3.48);
    r.halo(0, 3.64, 1, 0xffcb73, 5.8, 0.22, 0);
    for (const [x, z] of [[-9, -14], [9, -14], [9, 12], [-9, 12]]) r.mark('beadle', x, 0, z);
    // Years of circling the clapper have worn the stone darkest
    // under the swinging lip. Let the wear thin out unevenly.
    const wear = [0, 4.6, 6.9, 8.6, 9.7, 11.4];
    for (let i = 0; i < 48; i++) {
      const at = (j: number, band: number): P => {
        const a = j * Math.PI / 24;
        const scuff = 0.23 * Math.sin(a * 5) + 0.12 * Math.cos(a * 13) + 0.14 * Math.cos(a * 8);
        const d = wear[band] + scuff * band * 0.37;
        return [Math.sin(a) * d, 0.01, 1 + Math.cos(a) * d];
      };
      const stone = deco({ ...marble, cell: 2.4, glow: 0.12 });
      m.tri(at(i, 0), at(i, 1), at(i + 1, 1), { ...stone, tint: 0xb08a63, glow: 0.25 });
      for (let b = 1; b < wear.length - 1; b++) {
        const worn = [0, 0x91705d, 0x674e51, 0x544252, 0x3d3a51][b];
        m.quad(at(i, b), at(i, b + 1), at(i + 1, b + 1), at(i + 1, b),
          { ...stone, tint: shade(worn, 1 + 0.035 * Math.sin(i * 1.7 + b)) });
      }
    }
    // The floor is a bell seen from above, let into the stone.
    const bronze = deco({ tex: 'bellmetal', tint: 0xbb8243, glow: 0.32, cell: 99 }),
      flat = (R: number, w: number, n: number) => {
        for (let i = 0; i < n; i++) {
          const at = (j: number, q: number): P => [Math.sin((j / n) * 6.2832) * q, 0.02, 1 + Math.cos((j / n) * 6.2832) * q];
          m.quad(at(i, R), at(i + 1, R), at(i + 1, R - w), at(i, R - w), bronze);
        }
      };
    flat(15.5, 0.6, 44);
    flat(14.5, 0.16, 44);
    flat(6, 0.3, 28);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * 6.2832 + 0.26,
        [s, c] = [Math.sin(a), Math.cos(a)];
      m.quad([s * 14.3 - c * 0.08, 0.021, 1 + c * 14.3 + s * 0.08], [s * 14.3 + c * 0.08, 0.021, 1 + c * 14.3 - s * 0.08], [s * 6.1 + c * 0.08, 0.021, 1 + c * 6.1 - s * 0.08], [s * 6.1 - c * 0.08, 0.021, 1 + c * 6.1 + s * 0.08], bronze);
    }
    // A ring of hour marks and a line of brass studs lead in from the stair.
    for (let i = 0; i < 60; i++) {
      const a = i * Math.PI / 30, major = i % 5 === 0;
      m.at(Math.sin(a) * 15.88, 0.018, 1 + Math.cos(a) * 15.88, a, () => {
        m.box(0, 0, 0, major ? 0.43 : 0.16, 0.025, major ? 1.25 : 0.45, major ? copper : bronze, 'b');
      });
    }
    for (let i = 0; i < 8; i++) for (const s of [-1, 1])
      turned(m, 20.4 - i * 1.03 + s * 0.95, 0, -17.84 + i * 0.95 + s * 1.03, [[0, 0.15], [0.04, 0.135]], 10, copper, { caps: 'top' });
    // The chapter's seats, along two walls. The chapter was told to go home on the first day, quietly.
    choirShadow(m, () => {
      for (let i = 0; i < 11; i++) k.stall(m, 22.32, 0, -12 + i * 2.5, { yaw: -Math.PI / 2, w: 2.1, h: i === 5 ? 6 : 4.4 });
      for (let i = 0; i < 9; i++) k.stall(m, -14.6 + i * 2.2, 0, 22.32, { yaw: Math.PI, w: 1.9, h: 1.9 });
    });
    m.box(22.1, 0, 0.5, 3.4, 0.24, 28, { ...timber, cell: 4 }, 'be');
    for (const z of [-8.6, 0.5, 9.6]) banner(m, 23.7, 27, z, 3.4, 14, -Math.PI / 2, cheer(r, Math.round(z + 9), z === 0.5 ? k.hue.plum : 0xb09a78));
    for (const x of [-2, 12]) banner(m, x, 29.5, -23.7, 3, 9, 0, cheer(r, x + 2, k.hue.plum));
    corona(m, r, 0, 15.48, 1, 8.3, 15.92, { n: 16, reach: 18.5, power: 0.4 });
    // Where the minute is read out, and hasn't been.
    m.box(-19.6, 0, 2, 3, 0.9, 5, { ...timber, cell: 3 }, 'b', { ...k.felt, tint: k.hue.plum });
    m.box(-18.4, 0.9, 2, 0.5, 1.5, 2.6, { ...timber, cell: 3 }, 'b');
    sheet(m, -18.4, 2.42, 1.6, 1.4, 1);
    sheet(m, -18.4, 2.42, 2.5, 1.7, 1);
  },
};
export default shapes;
