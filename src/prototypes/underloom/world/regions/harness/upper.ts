/** Up under the trusses: the Tuning Room, the Penitents' Stair, the Provost's Court. */
import type { Shapes } from '../../types';
import { base, beam, boards, deck, deco, flight, four, hanging, k, lampHung, lid, plaster, plate, porches, row, shell, spot, stuffing, timber, trunk, type P } from './office';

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
    base(m, r);
    shell(m, r, { s: row(r, 's', { y: 4, w: 3.4, h: 15, power: 1 }, { from: -8, to: 6 }), w: [{ at: -8, y: 4, w: 3.4, h: 15, power: 1 }] }, { rails: [1.15] });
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
    r.mark('hum', x, 1.4, z);
    // a floor plate loose in its bed,
    m.box(-7, 0, -2, 4.4, 0.1, 4.4, { ...timber, cell: 2 }, 'b');
    r.mark('hum', -7, 0.1, -2);
    // and somebody asleep on his back.
    m.box(7.4, 0, -12.6, 6, 0.4, 3.4, { ...timber, cell: 2 }, 'b', { ...k.felt });
    r.mark('sleeper', 7.4, 0.4, -12.6, Math.PI / 2);
    r.mark('bed', -4.6, 0, 13, Math.PI);
    lampHung(m, r, -4.6, 23.4, 12.4, 19.6, { reach: 8, power: 1.2 });
    m.box(14.4, 0, 3.4, 1.8, 2.6, 2.6, { ...timber, cell: 2 }, 'b');
    r.mark('pocket', 12.6, 14.1, -13.4);
    for (const [cx, cz, yaw] of [[-12.6, 11.6, 0.2], [-11.2, 12.6, 0.7]]) r.mark('crate', cx, 0, cz, yaw);
    for (const p of [[-9, 23, -1], [6, 23, 6]]) r.mark('perch', p[0], 5, p[2]);
    lampHung(m, r, 6, 23.4, -4, 14, { reach: 14, power: 0.9 });
  },

  penitents(m, r) {
    base(m, r, { ...boards, cell: 2 });
    shell(m, r, { w: row(r, 'w', { y: 21, w: 3.2, h: 20, power: 1 }, { to: 3 }), s: row(r, 's', { y: 21, w: 3.2, h: 20, power: 1 }) }, { rails: [1.15, 20] });
    lid(m, r);
    porches(m, r);
    // Out of the middle of the floor comes the Creel's flue, and its warm brown air.
    m.box(0, 0, -1, 7, 2.2, 7, { ...plaster, tint: 0xc8b090 }, 'b', { tex: 'iron', tint: 0x6a5f50, solid: 'grate' });
    m.box(0, 2.2, -1, 7.6, 0.4, 7.6, timber, 'b', { tex: 'iron', tint: 0x6a5f50, solid: 'grate' });
    m.zone('updraft', 0, 2.6, -1, 6.4, 38, 6.4, { force: 30 });
    TREADS.forEach(({ at: [x, y, z], way }, i) => {
      const long = 1.86,
        wide = 3.7,
        w = way === 'x' ? long : wide,
        d = way === 'x' ? wide : long;
      m.box(x, y - 0.22, z, w, 0.22, d, { ...plate, cell: 4 });
      // Its string, on the side of the air, and the ledger along the wall.
      const ix = way === 'x' ? x : x - Math.sign(x) * (wide / 2 - 0.08),
        iz = way === 'x' ? z - Math.sign(z) * (wide / 2 - 0.08) : z;
      if (i % 2) hanging(m, ix, y + 0.1, iz, 47, false);
    });
    deck(m, -11.4, 9.3, -7.4, 15.4, 16, { open: 'ws', hung: 'e', to: 47, each: 3 });
    deck(m, 6, -15.4, 11.4, -9.4, 38, { open: 'ne', hung: 'w', to: 47 });
    spot(r, 'ha-notion-chalk', 9, 38.1, -12.8);
    for (const p of [[8, -2], [8, 9], [-8, 9], [-8, -2]]) r.mark('walk', p[0] * 0.75, 0, p[1]);
    lampHung(m, r, 9.4, 47.4, 2, 34, { reach: 14, power: 0.9 });
    lampHung(m, r, -9.4, 47.4, -8, 28, { reach: 14, power: 0.9 });
  },

  court(m, r) {
    base(m, r, undefined, 1.8);
    shell(
      m,
      r,
      {
        w: row(r, 'w', { y: 3, w: 4, h: 24, power: 1 }, { from: -15 }),
        s: [{ at: -16, y: 3, w: 4, h: 24, power: 1 }, ...[-4, 4, 12, 20].map((at) => ({ at, y: 16, w: 3.6, h: 12, power: 0.6 }))],
      },
      { rails: [1.15, 28] },
    );
    lid(m, r, { way: 'x' });
    porches(m, r);
    // All the other storeys hang from this one, and this one hangs from the roof, by these.
    four(m, r);
    r.mark('provost', 0, 0, 1, 0);
    r.mark('hob', 11.4, 0, 20.4, Math.PI);
    k.sally(m, 3.4, 31, 21.4, 30);
    r.mark('sally', 3.4, 3, 21.4);
    // Up along the north wall to the door that nobody has gone out by since.
    flight(m, 5.6, 0, -21.6, 3.4, 18, Math.PI / 2, { pitch: 0.44, foot: 0 });
    deck(m, -23.4, -23.4, -16.4, -17.6, 18, { open: 'nw', hung: 'es', to: 31 });
    lampHung(m, r, 0, 31.4, 0, 9, { reach: 26, power: 0.9, size: 2 });
    for (const [x, z] of [[-9, -14], [9, -14], [9, 12], [-9, 12]]) r.mark('beadle', x, 0, z);
    void beam;
    void deco;
  },
};
export default shapes;
