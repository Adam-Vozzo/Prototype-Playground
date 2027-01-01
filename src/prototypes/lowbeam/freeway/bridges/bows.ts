import type { Link } from '../layout/index.ts';
import type { Span } from './plan.ts';
import { Station, type Stock, type Finish, sides, box, bevel, round,
  zinc, iron, coal, sodium, white } from './stock.ts';
import { copper } from './stays.ts';

const enamel: Finish = [.072, .286, .279, 0];
const sandstone: Finish = [.77, .448, .244, 0];
const wire: Finish = [.33, .431, .51, 2];

// In the open bays the web leans out towards the water. The taller tied
// arches lean in and share a light crown truss across the carriageway.
export function arch(stock: Stock, link: Link, span: Span, bay: number) {
  const { feet, edge } = span;
  const a = feet[bay - 1], length = feet[bay] - a;
  const open = span.design === 'customs';
  const n = open ? 14 : 20;
  const rise = open ? (bay % 2 ? 14 : 18) : length * .157;
  const metal = open ? enamel : copper;
  const flange = open ? zinc : sandstone;
  const locate = (i: number) => {
    const t = i / n, h = 4 * t * (1 - t);
    const q = new Station(stock, link, a + 2.1 + (length - 4.2) * t);
    const x = edge + (open ? 1.52 : -2.41) * h;
    const y = .34 + h * rise;
    return { q, x, y, gain: .64 + .36 * Math.cos(4 * Math.PI * t) ** 2 };
  };

  let p = locate(0);
  for (let i = 1; i <= n; i++) {
    const b = locate(i);
    for (const k of sides) {
      const u = k * p.x, v = k * b.x;
      const h = open ? 1.12 : 1.82;
      stock.join(p.q.section(u, p.y, 1.04, h, p.gain),
        b.q.section(v, b.y, 1.04, h, b.gain), metal, bevel);
      for (const side of sides) {
        const offset = side * h * .5;
        stock.join(p.q.section(u, p.y + offset, 1.32, .16, p.gain),
          b.q.section(v, b.y + offset, 1.32, .16, b.gain), flange, box, side === 1 ? 0 : 1);
      }
      if (i < n) {
        // Paired diagonals to the running tie. The clevis hides both
        // cut ends and the small change of heading at each panel.
        const foot = b.q.at(k * edge, .51);
        b.q.block(k * edge, .14, 0, .82, 1.43, 1.32, metal);
        b.q.block(k * edge, .88, 0, .96, .16, 1.28, zinc, 1);
        b.q.block(v, b.y - .47 * h, 0, .78, .93, .86, iron, 1);
        const size = open ? .24 : .195;
        stock.beam(foot, b.q.at(v, b.y), size, size, wire, 0, round, .43, 1.09);
        if (i > 1 && i < n - 1) {
          const upper = i <= n / 2 ? locate(i + 1) : p;
          if (i !== n / 2) stock.beam(foot, upper.q.at(k * upper.x, upper.y),
            size, size, open ? enamel : wire, 0, round, .63, .86);
        }
        if (i % 3 === 1) {
          b.q.block(k * (edge - .39), .57, 0, .34, .27, .72, coal, 1);
          b.q.block(k * (edge - .48), .73, 0, .24, .073, .52, open ? white : sodium, 1);
        }
      } else {
        for (const end of [locate(0), b]) {
          end.q.block(k * edge, .14, 0, 1.53, 1.26, 3.9, iron, 0, bevel);
          end.q.block(k * edge, .15, 0, 1.62, .26, 4.1, flange, 1);
        }
      }
    }
    if (!open && i >= 3 && i <= n - 3) {
      if (i % 2 === 1) {
        b.q.block(0, b.y, 0, b.x * 2, .72, .95, metal);
        b.q.block(0, b.y - .37, 0, b.x * 2, .12, 1.16, flange, 1);
      }
      if (i > 3) {
        const k = i % 2 ? -1 : 1;
        stock.beam(p.q.at(p.x * k, p.y), b.q.at(-b.x * k, b.y), .38, .35, metal);
      }
    }
    p = b;
  }
}
