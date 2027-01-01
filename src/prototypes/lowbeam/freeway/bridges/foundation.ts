import type { Link } from '../layout/index.ts';
import { seaLevel } from '../view.ts';
import { Station, type Stock, type Finish, sides, box, bevel, coal, zinc, grout, iron, stone } from './stock.ts';
import { bearings } from './viaduct.ts';
import { offset, type Span } from './plan.ts';

// A deep steel edge below the cornice. The transverse diaphragms reach
// inboard to both ordinary girders and carry the sockets over the water.
export function edgeGirders(stock: Stock, link: Link, span: Span, paint: Finish) {
  const { edge, feet } = span;
  const overhang = edge + .78;
  const inner = 5.03 + offset;
  const w = overhang - inner;
  for (let bay = 1; bay < feet.length; bay++) {
    const s = feet[bay - 1], length = feet[bay] - s;
    const count = Math.ceil(length / 10);
    let a = new Station(stock, link, s);
    for (let i = 1; i <= count; i++) {
      const b = new Station(stock, link, s + length * i / count);
      for (const k of sides) {
        const x = k * (inner + .5 * w);
        stock.join(a.section(x, -.69, w, .44), b.section(x, -.69, w, .44), iron);
        stock.join(a.section(k * edge, -1.72, .53, 1.97), b.section(k * edge, -1.72, .53, 1.97), paint);
        stock.join(a.section(k * edge, -2.68, 1.34, .22), b.section(k * edge, -2.68, 1.34, .22), zinc, box, 1);
        stock.join(a.section(k * (overhang - .12), -.58, .25, .29),
          b.section(k * (overhang - .12), -.58, .25, .29), zinc, box, 1);
        stock.beam(a.at(k * (edge + .32), -2.65), b.at(k * (edge + .32), -.86), .21, .26, zinc, 1);
      }
      if (i < count) {
        b.block(0, -1.91, 0, edge * 2, 1.44, .43, iron, 1);
        b.block(0, -2.57, 0, edge * 2, .17, .84, paint, 1);
      }
      a = b;
    }
  }
}

// Make the main shafts wider than the ordinary piers. The pad at the
// waterline is deep enough to disappear into either a quay or open water.
export function foundation(q: Station, edge: number, leg: number, tower: boolean) {
  const foot = seaLevel - q.p.y;
  const width = tower ? 4.8 : 3.1;
  const depth = tower ? 7.4 : 4.35;
  const head = tower ? 3.28 : 2.15;
  const inside = tower ? leg : offset + (edge - offset) * .63;
  const breadth = Math.max(edge + 1, inside + width * .5);
  q.block(0, foot + .28, 0, breadth * 2 + 3.1, 4.5, depth + 7, grout, 0, bevel);
  q.block(0, foot + 2.46, 0, breadth * 2 + 3.36, .52, depth + 7.35, stone, 1, bevel);
  q.block(0, -3.12 - .5 * head, 0, breadth * 2, head, depth, stone, 0, bevel);
  bearings(q, depth * .64);
  for (const k of sides) {
    const x = inside * k;
    q.stock.join(q.course(x, foot + 2.47, width * 1.12, depth, .58),
      q.course(x, -3.08 - head, width, depth - .35, 1.25), stone, bevel);
    q.block(k * edge, -2.91, 0, 1.46, .46, depth * .73, coal);
    q.block(x, foot + 2.89, 0, width * 1.32, .85, depth + 1, stone, 1, bevel);
    if (tower) q.block(x, -1.16, 0, width, 4.21, depth, stone, 0, bevel, 1.56);
  }
}
