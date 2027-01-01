import type { Vector3 } from 'three';
import { offset } from './plan.ts';
import { bedding, landing, runoff, stud } from './access.ts';
import type { Link } from '../layout/index.ts';
import { Station, type Finish, type Stock, sides, box, bevel, round,
  iron, coal, zinc, pearl, white, red, sodium } from './stock.ts';

export const silver: Finish = [.318, .527, .674, 2];
export const brass: Finish = [.96, .49, .19, 2];
export const copper: Finish = [.46, .191, .086, 0];

// Sockets stand clear of the running rail. A tapered fairing bridges the
// steel anchor box and the smaller exposed diameter of the cable.
export function stay(site: Station, x: number, top: Vector3, rope: Finish, size = .287) {
  const stock = site.stock;
  const bottom = site.at(x, .96);
  const dir = top.clone().sub(bottom).normalize();
  const along = (s: number) => bottom.clone().addScaledVector(dir, s);
  // A raked socket with a pin through the inboard cheek. The longer
  // heel of the casting always points away from the tower.
  const k = Math.sign(x), pull = Math.sign(dir.dot(site.f));
  const shell = (t: number, gain: number) => site.course(x, -.49 + 1.55 * t,
    1.41 - .37 * t, 2.62 - 1.34 * t, gain, (-.23 + .41 * t) * pull);
  const shoulder = shell(.84, 1.17);
  stock.join(shell(0, .17), shoulder, zinc, bevel);
  stock.join(shoulder, shell(1, .09), zinc, bevel);
  stock.join(site.course(x, .971, 1.16, 1.48, .48, .18 * pull),
    site.course(x, 1.151, 1.16, 1.48, 1.24, .18 * pull), iron, bevel, 1);
  bedding(site, x, 1.49, 2.74, -.23 * pull);
  site.block(x, -.365, -.23 * pull, 1.49, .35, 2.74, coal, 1);
  site.block(x, -.118, -.23 * pull, 1.45, .16, 2.68, zinc, 2, box, .76);
  for (const end of sides) {
    stud(site, x + end * .492, -.038, -1.399 * pull);
    stud(site, x - k * .462, 1.151, .18 * pull + end * .503);
    // Trace runoff from the cap along each of the two different slopes.
    const rake = (.67 * end - .41 * pull) / 1.55;
    const lip = .18 * pull + .64 * end + .08 * rake;
    runoff(site, x - k * .311, .98, lip, .302 + .115 * Math.sin(site.p.z + end), rake);
  }
  const pin = (r: number) => site.at(x - k * r, .31, -.13 * pull);
  stock.beam(pin(.53), pin(.699), .674, .674, iron, 2, bevel, .34, 1.29, .9);
  stock.beam(pin(-.681), pin(.725), .444, .444, coal, 2, round);
  stock.beam(pin(-.716), pin(.771), .312, .312, zinc, 2, round, .84, 1.38);
  stock.beam(bottom, top, size, size, rope, 0, round, .43, 1.14);
  stock.beam(bottom, along(3.81), .74, .74, pearl, 1, round, .49, .74, .64);
  // The lower split shoe takes the pull. Keep the collar and tail on
  // the line of the cable, also where the tower leans across the deck.
  stock.beam(along(-.09), along(.894), .919, .919, iron, 1, round, .13, 1.46, .85);
  stock.beam(along(.745), along(.851), .829, .829, pearl, 2, round);
  stock.beam(along(3.76), along(4.18), .443, .443, zinc, 2, round, 1, 1, .77);
  for (const t of [2.78, 3.52]) stock.beam(along(t), along(t + .17), .59, .59, coal, 2, round);
}

export function beacon(q: Station, x: number, y: number, z = 0) {
  q.block(x, y + .35, z, .73, .78, .73, coal, 0, round);
  q.block(x, y + 1.04, z, .57, .64, .57, red, 0, round);
}

// The narrowing at the peak makes a sheltered control room. Its two
// recessed windows face the two runs of approaching stays.
function lantern(q: Station) {
  q.block(0, 88.3, 0, 10.21, 2, 5.48, zinc, 0, bevel);
  q.block(0, 91.3, 0, 7.96, 4.13, 4.63, iron);
  q.block(0, 93.69, 0, 9.18, .7, 5.64, coal, 0, bevel);
  q.stock.join(q.course(0, 94, 8.75, 5.24, .76), q.course(0, 95.45, 5.99, 3.81, .53), copper, bevel);
  for (const k of sides) {
    q.block(0, 91.58, k * 2.34, 6.72, 3.18, .21, sodium);
    q.block(0, 89.31, k * 2.68, 10.93, .34, .71, copper);
    q.block(0, 90.06, k * 2.51, 6.4, .23, .76, zinc);
    for (let i = -2; i <= 2; i++) {
      q.block(i * 1.48, 91.56, k * 2.53, .14, 3.14, .21, iron);
    }
    q.block(k * 4.51, 97.59, 0, 2.31, .6, 3.98, zinc, 0, bevel);
    beacon(q, k * 4.51, 97.84);
  }
}

function crosshead(q: Station) {
  const extra = 2 * offset;
  q.block(0, 18.41, 0, 22.42 + extra, 2.41, 4.23, pearl, 0, box, .79);
  q.block(0, 17.18, 0, 22.83 + extra, .33, 4.71, zinc);
  q.block(0, 19.62, 0, 22.83 + extra, .32, 4.77, zinc);
  for (const k of sides) {
    const z = k * 2.18;
    q.block(0, 18.39, z, 19.51 + extra, 1.93, .2, iron);
    q.block(0, 18.27, z + k * .13, 19.25 + extra, 1.37, .25, zinc);
    q.block(0, 17.56, z + k * .17, 17.46 + extra, .091, .29, white);
    q.block(0, 20.84, z, 20.8 + extra, .072, .093, pearl, 1);
    for (let i = -13; i <= 13; i++) {
      q.block(i * 1.14, 18.44, z + k * .28, .104, 2.23, .28, pearl, 1, box, .86);
      q.block(i * 1.14, 20.33, z, .075, 1.14, .082, zinc, 1);
    }
    q.stock.beam(q.at(k * (10.64 + offset), 10.64), q.at(k * (4.82 + offset), 17.94), 3.57, 2.14,
      pearl, 0, bevel, .53, .92);
    const leg = k * (10.81 + offset);
    q.stock.join(q.course(leg, .87, 4.59, 7.9, .52),
      q.course(leg, 3.95, 4.59, 7.9, 1.12), zinc, bevel);
    landing(q, k, 10.81 + offset - 4.59 * .5);
    for (const face of sides) {
      // The projector shelf is deep enough to hide its own attachment
      // on approach. Show the wall return and both knees from below.
      q.stock.join(q.course(leg, 1.98, 3.35, .106, .62, face * 3.91),
        q.course(leg, 2.57, 3.35, .152, .11, face * 3.924), zinc, box, 2);
      for (const end of sides) {
        const seat = leg + end * 1.18;
        q.stock.beam(q.at(seat, 1.73, face * 3.85), q.at(seat, 2.582, face * 4.539),
          .186, .24, iron, 1, box, .49, 1.39);
      }
      q.block(leg, 2.73, face * 4.09, 3.3, .44, 1.46, iron, 1);
      for (const i of [-1, 0, 1]) {
        q.stock.join(q.course(leg + i, 2.91, .83, .81, .36, face * 4.36),
          q.course(leg + i, 3.47, .76, .76, 1.67, face * 4.36), iron, box, 1);
        q.block(leg + i, 3.47, face * 4.36, .68, .084, .68, white, 1);
      }
    }
  }
  for (let i = -5; i <= 5; i++) {
    q.block(i * 2, 16.85, 0, 1.51, .51, 1.09, coal, 1);
    q.block(i * 2, 16.55, 0, 1.21, .116, .77, white, 1);
  }
}

// [height above deck, lateral offset, face width, depth, light]
type Ring = [number, number, number, number, number];
const facets: Ring[] = [
  [.78, 10.81 + offset, 4.18, 7.03, .38], [4, 10.81 + offset, 4.11, 6.93, 1.48],
  [18.5, 10.81 + offset, 3.76, 6.43, .9], [40, 15.61 + offset, 3.43, 5.92, .57],
  [46, 15.61 + offset, 3.24, 5.67, .57], [83, 4.51, 2.73, 4.43, 1.17],
  [89, 4.51, 2.42, 4.14, .81], [97.31, 4.51, 2.03, 3.75, .53],
];
const porcelain: Finish = [.217, .405, .645, 0];

export function lanternTower(stock: Stock, link: Link, s: number, before: number, after: number, edge: number) {
  const q = new Station(stock, link, s);
  for (const k of sides) {
    const at = ([y, x, w, d, gain]: Ring) => q.course(k * x, y, w, d, gain);
    for (let i = 1; i < facets.length; i++) {
      const a = facets[i - 1], b = facets[i];
      stock.join(at(a), at(b), porcelain, bevel);
      if (i < facets.length - 1) q.block(k * b[1], b[0], 0, b[2] + .14, .206, b[3] + .19, zinc, 1, bevel);
      // A narrow stainless return on the outer fold catches the sky.
      const fold = ([y, x, w, d, gain]: Ring) => q.course(k * (x + w * .49), y, .156, d * .29, gain);
      stock.join(fold(a), fold(b), pearl, box, 1);
      // Keep the end faces distinct from the stays even in silhouette.
      // The steel socket strip sits in the shaded centre of a boxed leg.
      for (const dir of sides) {
        const sill = ([y, x, w, d, gain]: Ring) => q.course(k * x, y, w * .37, .19, gain, dir * d * .5);
        stock.join(sill(a), sill(b), zinc);
        const fillet = ([y, x, w, d, gain]: Ring) =>
          q.course(k * (x - .346 * w), y, w * .108, .18, gain, dir * d * .499);
        stock.join(fillet(a), fillet(b), pearl, box, 1);
      }
    }
    for (const dir of sides) {
      const reach = dir < 0 ? before : after;
      const count = Math.round(reach / 15.3);
      for (let i = 0; i < count; i++) {
        const t = i / (count - 1);
        const y = 46.5 + 36.2 * t, x = k * (15.61 + offset - (.3 + offset / 37) * (y - 46));
        const z = dir * (2.835 - (y - 46) * .62 / 37);
        const root = new Station(stock, link, s + dir * (23 + (reach - 30) * t));
        stay(root, edge * k, q.at(x, y, z), silver);
        q.block(x, y, z, 1.26, 1.12, .68, pearl, 1, box, .66);
        q.block(x, y, z * 1.054, .81, .76, .47, iron, 2);
      }
    }
  }
  lantern(q);
  crosshead(q);
}
