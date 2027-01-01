import type { Link } from '../layout/index.ts';
import { offset as centre, type Span } from './plan.ts';
import { Station, type Stock, type Finish, sides, box, bevel, round,
  zinc, iron, coal, pearl, sodium, white } from './stock.ts';
import { stay, beacon, silver, brass, copper } from './stays.ts';

const persimmon: Finish = [.69, .153, .049, 0];
const china: Finish = [.245, .443, .465, 0];
const amber: Finish = [.698, .335, .094, 0];

export const mastBase = 9.41 + centre;

// The two red forks are on the inside of Signal Ridge's turn. Across
// Channel Spur the long mast leans over both decks and fans out to each
// edge. Zinc Inlet has two separate harps with the sky between them.
export function mast(stock: Stock, link: Link, span: Span, pier: number) {
  const { design, feet, edge } = span;
  const ridge = design === 'ridge', spur = design === 'spur';
  const s = feet[pier], q = new Station(stock, link, s);
  const h = ridge ? (pier === 1 ? 72 : 62) : spur ? 91 : 55;
  const finish = ridge ? persimmon : spur ? china : amber;

  for (const k of sides) {
    if (ridge && k > 0 || spur && k < 0) continue;
    const root = k * mastBase;
    const run = ridge ? (pier === 1 ? -14 : 11) : spur ? 22 : 0;
    const offset = ridge ? k * 6.63 : spur ? -13.73 - centre * .62 : k * 1.61;
    const x = (t: number) => root + offset * Math.max(0, (t - .15) / .85);
    const z = (t: number) => run * t;
    const w = (t: number) => (spur ? 4.45 : 3.64) - t * (spur ? 2.34 : 2.05);
    const d = (t: number) => 6.34 - t * 3.61;
    const foot = q.course(root, .8, w(0), d(0), .52);
    const knee = q.course(root, .15 * h, w(.15), d(.15), 1.09, z(.15));
    const tip = q.course(x(1), h, w(1), d(1), .92, z(1));
    stock.join(foot, knee, finish, bevel);
    stock.join(knee, tip, finish, bevel);
    q.block(root, 1.42, 0, 4.71, 2.31, 7.32, zinc, 0, bevel);
    q.block(root, 2.66, 0, 4.85, .27, 7.47, iron, 0, bevel);
    q.block(root, .15 * h, z(.15), w(.15) + .27, .61, d(.15) + .29, zinc, 1, bevel);
    q.block(root - k * 2.31, 1.46, 0, .32, 1.57, 3.48, iron, 2);
    q.block(root - k * 2.47, 1.46, 0, .106, 1.27, 3.08, zinc, 2);
    for (const dir of sides) {
      // A steel spine behind the cable eyes continues down the cheek
      // to the light. Give the broad enamel face a dark inner return.
      const strip = (t: number) => q.course(x(t), t ? t * h : .8, w(t) * .32, .16,
        t ? 1.11 : .64, z(t) + dir * d(t) * .5);
      stock.join(strip(0), strip(.15), zinc, box, 1);
      stock.join(strip(.15), strip(1), zinc, box, 1);
      q.block(root - k * 2.526, 1.47, dir * 1.15, .074, 1.21, .091, coal, 2);
      q.block(root, 2.92, dir * 3.52, 2.69, .32, .71, coal, 1);
      q.block(root, 3.09, dir * 3.59, 2.37, .09, .52, ridge ? sodium : white, 1);
    }

    // Splay the return prong towards the roadway. The fork opens
    // against the sky even when seen straight up the line of stays.
    const returnX = (t: number) => root - k * 6.71 * (t - .15) / .69;
    const returnZ = (t: number) => z(.15) + (-.58 * run - z(.15)) * (t - .15) / .69;
    if (ridge) {
      const tipX = returnX(.84), tipZ = returnZ(.84), tipY = .84 * h;
      stock.join(knee, q.course(tipX, tipY, 1.64, 2.41, .83, tipZ), copper, bevel);
      for (let i = 1; i <= 3; i++) {
        const y = .25 + i * .144;
        const joint = q.at(returnX(y), y * h, returnZ(y));
        stock.beam(q.at(x(y), y * h, z(y)), joint, 1.13, 1.08, finish);
        stock.beam(joint, q.at(x(y + .144), (y + .144) * h, z(y + .144)), .56, .57, amber);
      }
      q.block(tipX, tipY, tipZ, 2.07, .68, 2.84, zinc, 0, bevel);
      q.block(tipX, tipY + .76, tipZ, 1.56, 1, 2.19, sodium);
      q.block(tipX, tipY + 1.36, tipZ, 1.94, .31, 2.69, iron);
      beacon(q, tipX, tipY + 1.46, tipZ);
    }

    q.block(x(1), h, z(1), w(1) + .36, .49, d(1) + .36, zinc, 0, bevel);
    q.block(x(1), h + 1.31, z(1), w(1) * .71, 2.37, d(1) * .81, ridge ? sodium : pearl);
    q.block(x(1), h + 2.54, z(1), w(1) + .14, .21, d(1) + .11, iron);
    stock.beam(q.at(x(1), h + 2.51, z(1)), q.at(x(1), h + 6.13, z(1)), .42, .42, pearl, 0, round);
    beacon(q, x(1), h + 6, z(1));

    for (const dir of sides) {
      const reach = Math.abs(feet[pier + dir] - s);
      const n = ridge ? 12 : spur ? 15 : 11;
      for (let i = 0; i < n; i++) {
        const t = i / (n - 1);
        const u = (ridge ? .47 : spur ? .61 : .24) * (1 - t) + t * .946;
        const branch = ridge && dir * run < 0;
        const y = (branch ? u * .84 : u) * h;
        const dist = branch ? returnZ(u * .84) + dir * 1.16 :
          z(u) + dir * d(u) * .47;
        const anchor = new Station(stock, link, s + dir * (28 + (reach - 36) * t));
        for (const side of sides) {
          if (!spur && side !== k) continue;
          const seat = branch ? returnX(y / h) : x(y / h) + (spur ? side * .56 : 0);
          stay(anchor, side * edge, q.at(seat, y, dist), ridge ? brass : silver, spur ? .298 : .263);
          q.block(seat, y, dist, .96, 1.05, .59, iron, 1, box);
        }
      }
    }
  }
}
