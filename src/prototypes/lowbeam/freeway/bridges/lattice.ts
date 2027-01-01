import type { Link } from '../layout/index.ts';
import type { Span } from './plan.ts';
import { Station, type Stock, type Finish, sides, box, bevel,
  coal, iron, zinc, pearl, white, sodium } from './stock.ts';

const vermilion: Finish = [.47, .097, .037, 0];
const lead: Finish = [.126, .185, .225, 0];
const green: Finish = [.041, .225, .167, 0];

// Three different panel schedules. The high channel needs a deep
// two-storey web. At the canal the two flanks stop short of the sky.
export function lattice(stock: Stock, link: Link, span: Span, bay: number) {
  const { feet, edge, design } = span;
  const high = design === 'channel', open = design === 'canal';
  const paint = high ? vermilion : open ? green : lead;
  const line = open || high ? zinc : pearl;
  const a = feet[bay - 1], length = feet[bay] - a;
  const n = 2 * Math.round(length / (high ? 31 : 24));
  const height = high ? length * .108 : open ? (bay === 2 ? 13.6 : 10.36) : 16.4;
  const half = high ? .565 : .42;
  function panel(i: number) {
    const q = new Station(stock, link, a + 1.86 + (length - 3.72) * i / n);
    const d = Math.min(i, n - i);
    const y = !d ? .45 : high ? height * Math.min(1, .41 + .174 * d) : height;
    const x = edge + (open ? .07 * y : 0);
    const gain = i % 4 === 0 ? 1.28 : i % 2 === 0 ? .79 : .59;
    return { q, y, x, gain };
  }
  let p = panel(0);
  for (let i = 1; i <= n; i++) {
    const b = panel(i);
    const gate = (i === 1 || i === n - 1);
    for (const k of sides) {
      const x = b.x * k, u = p.x * k;
      const tip = b.q.at(x, b.y), heel = b.q.at(k * edge, .35);
      stock.join(p.q.section(u, p.y, .87, half * 2, p.gain),
        b.q.section(x, b.y, .87, half * 2, b.gain), paint);
      stock.join(p.q.section(u, p.y + half, 1.07, .17, p.gain),
        b.q.section(x, b.y + half, 1.07, .17, b.gain), line, box, 1);
      stock.join(p.q.section(k * edge, .12, 1.06, 1.18),
        b.q.section(k * edge, .12, 1.06, 1.18), paint);
      stock.join(p.q.section(k * edge, .69, 1.23, .17),
        b.q.section(k * edge, .69, 1.23, .17), line, box, 1);
      if (i < n) {
        const web = gate ? 1.03 : i % 2 ? .38 : .58;
        stock.join(b.q.course(k * edge, .35, web, web * 1.2, 1.16),
          b.q.course(x, b.y, web, web * 1.2, b.gain), paint, gate ? bevel : box);
        b.q.block(x, b.y, 0, 1.18, 1.67, 1.74, paint, 1);
        b.q.block(k * edge, .74, 0, 1.24, 1.84, 2.17, iron, 1);
        // A tapered gusset spreads the force along the bottom chord.
        const heelX = k * (edge - .62);
        stock.join(b.q.course(heelX, .49, .18, 3.31, .54),
          b.q.course(k * (edge - .5 * web + (open ? .13 : 0)), 2.31, .14, .83), zinc, box, 2);
        if (gate) {
          stock.join(b.q.course(k * (edge - .51), .4, .12, .49),
            b.q.course(x - k * .51, b.y, .12, .49), zinc, box, 1);
          b.q.block(k * edge, 1.72, 0, 1.26, .24, 2.34, paint, 1);
        }
        if (gate || !(i % 4)) {
          b.q.block(k * (edge - .68), 1.08, 0, .54, .38, 1.44, coal, 1);
          b.q.block(k * (edge - .72), 1.28, 0, .46, .12, 1.17, high ? sodium : white, 1);
        }
      }
      if (i > 1 && i < n) {
        const h = i % 2 ? p.q.at(u, p.y) : tip;
        const l = i % 2 ? heel : p.q.at(k * edge, .35);
        stock.beam(l, h, .62, .73, paint, 0, box, 1.17, .69);
        // A projecting flange gives the light an edge as the web goes by.
        stock.beam(l.clone().addScaledVector(b.q.r, -.31 * k),
          h.clone().addScaledVector(b.q.r, -.31 * k), .081, .96, line, 1, box, .92, .53);
        if (high) stock.join(p.q.section(u, p.y * .53, .39, .38),
          b.q.section(x, b.y * .53, .39, .38), paint);
      }
    }
    if (!open && i < n && b.y > 11.5) {
      b.q.block(0, b.y, 0, edge * 2, gate ? 1.43 : .57, gate ? 1.43 : .51, paint);
      if (gate) {
        b.q.block(0, b.y - .71, 0, edge * 2, .17, 1.56, line);
        b.q.block(0, b.y - .86, 0, edge * 1.48, .13, .51, high ? sodium : white);
        for (const k of sides) {
          stock.beam(b.q.at(edge * k, b.y - 2.97), b.q.at(k * 3.48, b.y),
            .89, .79, paint);
        }
      }
      if (i > 1 && p.y > 11.5) {
        for (const k of sides) stock.beam(p.q.at(edge * k, p.y), b.q.at(-edge * k, b.y),
          .3, .25, high ? paint : zinc);
      }
    }
    p = b;
  }
}
