import type { Vector3 } from 'three';
import type { Link } from '../layout/index.ts';
import { offset, type Span } from './plan.ts';
import { Station, type Stock, type Finish, sides, box, bevel, round,
  iron, zinc, coal, sodium, white } from './stock.ts';
import { hanger } from './access.ts';
import { beacon } from './stays.ts';

const celadon: Finish = [.137, .445, .391, 0];
const mist: Finish = [.43, .815, .786, 0];
const strand: Finish = [.17, .395, .437, 2];
const crest: Finish = [.44, .86, .76, 2];
const level = [1.46, 63, 76, 63, 1.46];
export const saddle = 9.74 + offset;

function tower(q: Station, height: number) {
  const top = height - 3.1;
  for (const k of sides) {
    const x = k * saddle;
    // The two trays wash the first few metres of the shaft. Let that
    // light die away before the blue-green crossbeam comes into view.
    const flare = q.course(x, 4.65, 3.62, 5.51, 1.43);
    const fade = q.course(x, 8.23, 3.45, 5.32, .81);
    q.stock.join(q.course(x, .68, 3.81, 5.73, .31), flare, celadon, bevel);
    q.stock.join(flare, fade, celadon, bevel);
    q.stock.join(fade, q.course(x, 15, 3.12, 4.95, 1.26), celadon, bevel);
    q.stock.join(q.course(x, 15, 3.12, 4.95, 1.26), q.course(x, top, 2.56, 3.87, .59),
      celadon, bevel);
    q.stock.join(q.course(x, .6, 4.19, 6.05, .21), q.course(x, 3.76, 4.19, 6.05, 1.23), iron, bevel);
    q.block(x, 3.82, 0, 4.27, .36, 6.12, mist, 0, bevel, .73);
    q.block(x, top + 1.86, 0, 2.83, 3.87, 4.4, mist, 0, bevel);
    q.block(x, height + .87, 0, 3.21, .48, 5.21, iron, 0, bevel);
    for (const dir of sides) {
      q.block(x, height - 1.61, dir * 2.24, 1.88, 1, .26, sodium);
      q.block(x, 4.21, dir * 3.09, 2.9, .61, .91, coal, 1);
      q.block(x, 4.52, dir * 3.12, 2.62, .09, .67, white, 1);
      for (const side of sides) {
        const seat = x + side * 1.11;
        q.stock.beam(q.at(seat, 3.06, dir * 2.943), q.at(seat, 4.014, dir * 3.36),
          .193, .234, zinc, 1, box, .25, .91);
      }
    }
    beacon(q, x, height + 1.04);
    // Two shallow wings with their tips fixed to the uprights.
    for (const h of [13.8, top - 4.41]) {
      q.stock.beam(q.at(x, h + 1.51), q.at(0, h), 2.65, 1.52, celadon, 0, bevel, .72, 1.36);
      q.stock.beam(q.at(x, h + .79), q.at(0, h - .72), 2.91, .22, mist);
      q.stock.beam(q.at(x, h + 5.78), q.at(0, h), 1.6, .64, celadon);
      for (const dir of sides) {
        q.stock.beam(q.at(x * .77, h + .66, 1.36 * dir),
          q.at(0, h - .5, 1.36 * dir), .15, .083, white, 1);
      }
    }
  }
}

// Carry the first and last cable into a flared gland on the actual
// end chord. Its abutment spreads the pull down to the pier bearing.
function anchorage(q: Station, x: number, next: Vector3, dir: number) {
  const { stock } = q;
  const root = q.at(x, level[0]);
  const axis = next.clone().sub(root).normalize();
  const along = (d: number) => root.clone().addScaledVector(axis, d);
  stock.join(q.course(x, -2.94, 1.41, 2.63, .37), q.course(x, -.395, 2.58, 6.26, .94), iron, bevel, 1);
  stock.join(q.course(x, -.57, 2.79, 6.5, .24), q.course(x, 1.94, 2.41, 5.61, .89, -.14 * dir),
    celadon, bevel);
  q.block(x, -.31, 0, 2.84, .39, 6.52, iron, 1, bevel);
  q.block(x, 1.94, -.14 * dir, 2.69, .31, 5.94, zinc, 0, bevel, .86);
  stock.beam(along(1.58), along(4.41), 1.43, 1.43, iron, 1, round, .28, 1.64, .73);
  stock.beam(along(3.16), along(3.47), 1.33, 1.33, zinc, 1, round, .46, 1.11);
  stock.beam(along(4.32), along(4.97), 1.08, 1.08, mist, 1, round, .19, .63, .69);
}

export function suspension(stock: Stock, link: Link, span: Span) {
  const { feet, edge } = span;
  for (let i = 1; i < feet.length - 1; i++) tower(new Station(stock, link, feet[i]), level[i]);
  for (let i = 1; i < feet.length; i++) {
    const from = feet[i - 1], length = feet[i] - from;
    const end = i === 1 || i === feet.length - 1;
    const n = Math.round(length / 11.5);
    const sag = end ? 11.6 : (level[i] + level[i - 1]) * .5 - 10.64;
    const point = (t: number) => {
      const q = new Station(stock, link, from + length * t);
      const y = (1 - t) * level[i - 1] + t * level[i] - 4 * sag * t * (1 - t);
      const x = edge + (saddle - edge) * (end ? (i === 1 ? t : 1 - t) : 1);
      return { q, x, y };
    };
    let a = point(0);
    for (let j = 1; j <= n; j++) {
      const b = point(j / n);
      for (const k of sides) {
        const x = b.x * k;
        stock.join(a.q.section(a.x * k, a.y, .64, .64),
          b.q.section(x, b.y, .64, .64), crest, round);
        if (i === 1 && j === 1) anchorage(a.q, k * edge, b.q.at(x, b.y), 1);
        if (i === feet.length - 1 && j === n) anchorage(b.q, k * edge, a.q.at(k * a.x, a.y), -1);
        if (j === n) continue;
        hanger(b.q, k * edge, b.q.at(x, b.y), celadon, strand);
        b.q.block(x, b.y, 0, .81, .82, .69, iron, 1, bevel);
        if (j % 2 === 0) b.q.block(x, b.y + .452, 0, .38, .43, .48, white, 0, round);
      }
      a = b;
    }
  }
}
