/** The String Nave, the Choir beside it, the West Window and the box behind it. */
import type { Shapes } from '../../types';
import { laced } from '../../../player/holds';
import { after, along, beam, boards, c, chance, deck, deco, flight, four, ground, base, hanging, k, lampHung, lid, onWall, plate, plaster, porch, porches, rail, ringOn, row, shade, shell, side, spot, timber, tube, type Kit, type Mason, type P } from './office';

/** Where the harp stands, down the middle of the nave under the east top beam; `live` plucks it. */
export const HARP = { x: [-4.2, -2, 0.2], z0: -12, z1: 38, each: 1.25, to: 30, gaps: [[10, 15.5]] as [number, number][] };
export const inGap = (z: number) => HARP.gaps.some(([a, b]) => z > a && z < b);

const shapes: Shapes = {
  nave(m, r) {
    base(m, r);
    shell(m, r, { w: row(r, 'w', { y: 3, w: 3.8, h: 25 }, { from: -34, to: 28 }), s: row(r, 's', { y: 4, w: 4.2, h: 24, power: 1 }, { from: -13, to: 13 }) }, { rails: [1.15, 30] });
    lid(m, r, { way: 'x' });
    porches(m, r);
    // The harp. Every string of it is tied to the great beam over it.
    const { x, z0, z1, each, to } = HARP,
      spans: [number, number][] = [[z0, HARP.gaps[0][0]], [HARP.gaps[0][1], z1]];
    for (const [a, b] of spans) {
      m.box(-2, 0, (a + b) / 2, 6.4, 0.3, b - a, { ...timber, cell: 3 }, 'b');
      for (const X of x) k.strings(m, [X, 0.3, a + 0.4], [X, 0.3, b - 0.4], to - 0.3, { each, r: 0.03, rails: false });
    }
    // Felt where an office walks, marble where a visitor does.
    k.runner(m, [[11, 0, -33], [11, 0, 43]], 3);
    k.runner(m, [[-10.5, 0, 43], [-10.5, 0, -33]], 3);
    for (const p of [[11, -33], [11, 5], [11, 43], [-10.5, 43], [-10.5, 5], [-10.5, -33]]) r.mark('walk', p[0], 0, p[1]);
    // North end: a gallery at the height of the refectory, one far up from the court, and between them the strings of a chair.
    deck(m, -15, -47.4, 21.4, -41.9, 6, { open: 'ne', hung: 's', to: 33.3, each: 6 });
    flight(m, 3.4, 0, -40, 3.4, 6, -Math.PI / 2);
    deck(m, 11.2, -41.9, 14.8, -38.2, 6, { open: 'n', hung: 's', to: 47, each: 3.6 });
    deck(m, -12, -47.4, 5, -41.9, 34, { open: 'n', hung: 's', to: 47 });
    r.mark('chair', 0, 0, -40.1);
    // East: up at the height of a Heddle's back.
    flight(m, 18.9, 6, -41.9, 3.4, 8, Math.PI, { hung: 47 });
    deck(m, 16.4, -31.4, 21.4, 28, 14, { open: 'e', hung: 'w', to: 47, each: 6 });
    flight(m, 18.9, 0, 46, 3.4, 14, 0, { foot: 0 });
    // South-west: the window-keeper's office, with its door on the inside.
    const h = 8.6;
    m.box(-18, 0, 34, 7, h, 0.5, plaster, 'wb');
    m.box(-14.6, 0, 40.7, 0.5, h, 13.4, plaster, 'sb');
    for (const [X, Z, w, d] of [[-18.2, 34, 6.4, 0.8], [-14.6, 40.5, 0.8, 13.8]]) m.box(X, h, Z, w, 0.3, d, timber);
    laced(m, -20.9, 0.4, 33.72, h - 0.6, { yaw: Math.PI });
    laced(m, -21.36, 0.4, 32.8, h - 0.6, { yaw: Math.PI / 2 });
    m.zone('updraft', -12.4, 0, 39.3, 3.2, h + 3, 4.4, { force: 34 });
    for (let i = 0; i < 4; i++) m.box(-13.2 - 0.55 * i, 0.02, 39.3, 0.08, 0.05, 4.4, deco({ tex: 'iron', tint: 0x8c8068 }));
    for (let i = 0; i < 4; i++) m.box(-16, 0, 45.9 - i * 1.7, 2.2, 1.7 * (i + 1), 1.7, { ...timber, cell: 3 }, 'b');
    lampHung(m, r, 11, 47, -20, 24, { reach: 26, power: 0.9, size: 2 });
    lampHung(m, r, 11, 47, 20, 24, { reach: 26, power: 0.9, size: 2 });
    for (const z of [-24, -10, 4, 18]) r.mark('perch', 16.6, 14.9, z);
    for (const z of [-8, 12, 34]) r.mark('perch', -2, 40.1, z);
  },

  choir(m, r) {
    base(m, r);
    shell(m, r, { s: row(r, 's', { y: 3, w: 3.4, h: 21, power: 1 }, { from: -5 }), e: row(r, 'e', { y: 3, w: 3, h: 21, power: 0.6 }) });
    lid(m, r);
    porches(m, r);
    const top = 27;
    // Boxes, as at the opera: one to come in by, one in the middle of the air, one across, one at the way on, one for whoever is good at this.
    deck(m, -17.4, -5.5, -12, 5.5, 16, { open: 'w', hung: 'e', to: top });
    deck(m, -2.6, -0.6, 2.6, 4.6, 13, { hung: 'ew', to: top, each: 5 });
    deck(m, 12.4, -6, 17.4, 6, 17, { open: 'e', hung: 'w', to: top });
    deck(m, -11, -17.4, 2, -12.4, 10, { open: 'n', hung: 's', to: top });
    deck(m, 10.8, -17.4, 17.4, -11.2, 21.6, { open: 'ne', hung: 's', to: top });
    spot(r, 'ha-spool-choir', 14.4, 21.7, -14.6);
    // Whoever falls walks up again, and past the sheet music.
    flight(m, 2.2, 0, 16, 2.7, 8, Math.PI / 2, { pitch: 0.4, foot: 0 });
    deck(m, -17.4, 14.7, -7, 17.4, 8, { open: 'sw' });
    flight(m, -15.4, 8, 14.7, 3, 8, 0, { pitch: 0.4, hung: top });
    // The bell-ringer's rope: for whoever would rather climb than ask.
    k.sally(m, 3.2, 14.5, -13.4, 14);
    beam(m, [3.2, 14.6, -17.4], [3.2, 14.6, -12.6], 0.3, 0.4, timber);
    // Stalls, and who sits in them: note by note.
    const seats: [number, number, number, number][] = [[-15.6, 16, -4.2, Math.PI / 2], [-15.6, 16, 4.4, Math.PI / 2], [-1.6, 13, 3.9, Math.PI], [1.6, 13, 3.9, Math.PI], [16.3, 17, -3.4, -Math.PI / 2], [16.3, 17, 3.4, -Math.PI / 2], [-9.4, 10, -16.4, 0], [12, 21.6, -16.4, 0]];
    for (const [x, y, z, yaw] of seats) {
      k.stall(m, x, y, z, { yaw, perch: true });
      r.mark('perch', x + Math.sin(yaw) * -0.14, y + 1.15, z + Math.cos(yaw) * -0.14, yaw);
    }
    // The floors that notes hold up: middle, width, depth.
    for (const [x, y, z] of [[-7.2, 14.6, 2], [0, 11.6, -6.6], [7.5, 15, 2], [14.6, 19.6, -8.6]] as P[]) r.mark('floor', x, y, z);
    lampHung(m, r, 0, top, 2, 6, { reach: 20, power: 0.8, size: 1.6 });
  },

  gallery(m, r) {
    // Not a wall: the biggest window there is, with nobody left to clean it. East is the nave's flank, north a buttress.
    side(m, r, 'e', { rails: [5.15] });
    side(m, r, 'n', { rails: [25.15] });
    porches(m, r);
    deck(m, -13, -13.4, 15.4, 13.4, 4, { open: 'ne', hung: 's', to: 35, each: 5.6, coat: { ...boards, cell: 1.8 } });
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
    // Up inside the jamb to the box.
    flight(m, 12, 4, -8.4, 2.8, 20, Math.PI / 2, { pitch: 0.4, hung: 40 });
    deck(m, -13.4, -13.4, -10.4, -6.8, 24, { open: 'nw', hung: 'e', to: 42 });
    deck(m, -10.4, -13.4, 3.4, -10.2, 24, { open: 'nw', hung: 's', to: 42 });
    // A rope under the arch, to be on when the reed goes by.
    k.sally(m, -12.6, 38, 1, 33);
    r.mark('rope', -12.6, 6, 1);
    // The one pane left.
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
  },

  confessional(m, r) {
    base(m, r, { ...boards, cell: 2 });
    shell(m, r, { w: [{ at: -4, y: 5, w: 1.4, h: 4 }] }, { step: 4 });
    lid(m, r, { step: 4, deep: 0.5 });
    porches(m, r);
    // Two boxes and a grille.
    const T = -5.4,
      F = -1.2;
    for (const x of [-4.6, 0, 4.6]) m.box(x, 0, (T + F) / 2 - 0.9, x ? 0.3 : 0.24, x ? 5.4 : 1.5, F - T + 1.8, { ...timber, cell: 2 }, 'b');
    m.box(0, 3, (T + F) / 2 - 0.9, 0.24, 2.4, F - T + 1.8, { ...timber, cell: 2 }, 'b');
    m.box(0, 5.4, (T + F) / 2 - 0.9, 9.9, 0.3, F - T + 2, { ...timber, cell: 2 });
    for (const x of [-4, -0.7, 0.7, 4]) m.box(x, 0, F, 1.1, 4.4, 0.24, { ...timber, cell: 2 }, 'b');
    for (const x of [-2.3, 2.3]) m.box(x, 0, T + 0.1, 3.6, 1, 1, { ...timber, cell: 2 }, 'b', { ...k.felt, tint: k.hue.plum });
    for (let i = 0; i < 9; i++) m.box(0, 1.5, T - 0.9 + i * 0.55, 0.05, 1.5, 0.06, deco({ tex: 'iron', tint: 0x8c8068 }));
    r.mark('snell', 2.3, 1, T + 0.3, 0);
    r.mark('seat', -2.3, 1, T + 0.3, 0);
    spot(r, 'ha-page-box', -3.7, 0.1, 3.6);
    // Something behind a glass with no handle.
    r.mark('glass', 5.6, 1, 4.4, -Math.PI / 2);
    m.box(6.7, 0, 4.4, 1.4, 1, 2.2, { ...timber, cell: 2 }, 'b');
    spot(r, 'ha-patch-box', 6.7, 1.1, 4.4);
    k.sconce(m, r, 0, 4.6, F + 0.14, 0, { reach: 9 });
  },
};
export default shapes;
void [after, c, chance, four, ground, hanging, plate, porch, ringOn];
export type { Kit, Mason };
