import type { Link } from '../layout/index.ts';
import { offset, type Span } from './plan.ts';
import { Station, type Stock, type Finish, sides, box, bevel, round,
  iron, zinc, coal, sodium, white } from './stock.ts';
import { ferrule, fork } from './access.ts';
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
    q.stock.join(q.course(x, .68, 3.81, 5.73, .53), q.course(x, 15, 3.12, 4.95, 1.26),
      celadon, bevel);
    q.stock.join(q.course(x, 15, 3.12, 4.95, 1.26), q.course(x, top, 2.56, 3.87, .59),
      celadon, bevel);
    q.block(x, 2.18, 0, 4.19, 3.16, 6.05, iron, 0, bevel);
    q.block(x, 3.82, 0, 4.27, .36, 6.12, mist, 0, bevel);
    q.block(x, top + 1.86, 0, 2.83, 3.87, 4.4, mist, 0, bevel);
    q.block(x, height + .87, 0, 3.21, .48, 5.21, iron, 0, bevel);
    for (const dir of sides) {
      q.block(x, height - 1.61, dir * 2.24, 1.88, 1, .26, sodium);
      q.block(x, 4.21, dir * 3.09, 2.9, .61, .91, coal, 1);
      q.block(x, 4.52, dir * 3.12, 2.62, .09, .67, white, 1);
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
        if (j === n) continue;
        // The strand passes through its housing to the ledge. It still
        // meets steel when the close-up fittings leave the detail set.
        const foot = b.q.at(k * edge, -.52);
        const top = b.q.at(x, b.y);
        stock.beam(foot, top, .159, .159, strand, 0, round, 1.17, .74);
        b.q.block(k * edge, .11, 0, .86, 1.29, 1.04, zinc, 1);
        b.q.block(k * edge, .81, 0, .915, .14, 1.12, iron, 1);
        const root = foot.clone().lerp(top, 1.163 / (b.y + .52));
        ferrule(b.q, root, top, celadon);
        fork(b.q, k * edge, 1.076, iron);
        b.q.block(x, b.y, 0, .81, .82, .69, iron, 1, bevel);
        if (j % 2 === 0) b.q.block(x, b.y + .452, 0, .38, .43, .48, white, 0, round);
      }
      a = b;
    }
  }
  for (const end of [0, 4]) {
    const q = new Station(stock, link, feet[end]);
    for (const k of sides) {
      q.block(k * edge, .69, 0, 2.79, 2.52, 6.5, celadon, 0, bevel);
      q.block(k * edge, 1.94, 0, 2.98, .31, 6.73, zinc, 0, box);
    }
  }
}
