import type { Vector3 } from 'three';
import type { Link } from '../layout/index.ts';
import { seaLevel } from '../view.ts';
import { fuelSite, vergeWidth, placeSite } from '../service-sites.ts';
import { Station, type Stock, type Finish, sides, box, bevel, round,
  coal, stone, zinc, iron, grout, sodium, pearl, white } from './stock.ts';
import { supports, offset, type Crossing, type Span } from './plan.ts';

const oxide: Finish = [.094, .047, .031, 0];
const enamel: Finish = [.026, .083, .093, 0];
const lit: Finish = [.245, .176, .108, 1];
const cool: Finish = [.127, .186, .226, 1];
const cap = -3.12;
const web = .623;

// Two independent load paths continue beneath each one-lane branch.
// Cut on the same radial plane at the ends of consecutive segments.
function girders(stock: Stock, link: Link, paint: Finish) {
  let a = new Station(stock, link, 0);
  const count = Math.ceil(link.length / 18);
  for (let i = 1; i <= count; i++) {
    const b = new Station(stock, link, i * link.length / count);
    for (const k of sides) {
      const u = k * a.half * web, v = k * b.half * web;
      stock.join(a.section(u, -1.95, .46, 1.57), b.section(v, -1.95, .46, 1.57), paint);
      stock.join(a.section(u, -2.70, .99, .18), b.section(v, -2.70, .99, .18), iron, box, 1);
    }
    a = b;
  }
}

function bearing(site: Station, x: number, depth = 1.41) {
  // Keep the rubber pad seated in the girder web where a short crest
  // lifts the 18 m chord above the lower flange on the distant mesh.
  site.block(x, -2.845, 0, 1.12, .58, depth, coal);
  site.block(x, -3.066, 0, 1.37, .125, depth + .25, zinc, 2);
}

export function bearings(site: Station, depth = 1.41) {
  if (site.half > 5) {
    for (const road of sides) for (const k of sides) {
      bearing(site, road * offset + (site.half - offset) * web * k, depth);
    }
  } else for (const k of sides) bearing(site, site.half * web * k, depth);
}

// The left service decks gain two more girder lines. Start each one on
// a diaphragm once the taper has room for another full bearing. Leave
// the two through girders in place all the way underneath the station.
function apron(stock: Stock, link: Link, paint: Finish, sites: number[]) {
  for (const site of [fuelSite(link.id), placeSite(link.id)]) {
    if (site) apronWebs(stock, link, paint, sites, site.s);
  }
}

function apronWebs(stock: Stock, link: Link, paint: Finish, sites: number[], centre: number) {
  const step = 8;
  for (const fraction of vergeWidth(link.id,centre)>20?[1,.8,.6,.4,.2]:[1,.5]) {
    const offset = (s: number) => -link.half(s) * web - vergeWidth(link.id, s) * fraction;
    function limit(dir: number) {
      let s: number = centre;
      while (s >= step && s <= link.length - step && vergeWidth(link.id, s + dir * step) * fraction >= 1.38) {
        s += dir * step;
      }
      return s;
    }
    const start = limit(-1), end = limit(1);
    let a = new Station(stock, link, start);
    for (let s = start; s <= end; s += step) {
      const b = new Station(stock, link, s);
      const x = offset(s);
      if (s > start) {
        const prev = offset(s - step);
        stock.join(a.section(prev, -1.96, .44, 1.59), b.section(x, -1.96, .44, 1.59), paint);
        stock.join(a.section(prev, -2.71, .91, .19), b.section(x, -2.71, .91, .19), zinc, box, 1);
      }
      const terminal = s === start || s === end;
      if (terminal || fraction === 1 && (s - centre) % (step * 2) === 0) {
        const width = vergeWidth(link.id, s);
        b.block(-b.half * web - width * .5, -1.94, 0, width + .55, 1.46,
          terminal ? .84 : .32, iron, terminal ? 0 : 1);
      }
      a = b;
    }
    for (const s of sites) {
      if (s >= start && s <= end) bearing(new Station(stock, link, s), offset(s));
    }
  }
}

function pier(site: Station, crossing: boolean, warm: boolean, extra: number) {
  const { stock, half } = site;
  // At a service bay the right-hand edge stays put. Move the column
  // and footing half the extra width so the cap is loaded on both sides.
  const centre = -.5 * extra;
  const stem = Math.min(half * .78, 3.17) + extra * .14;
  const neck = (crossing ? -8.88 : -6.93) - extra * .27;
  // On the shallow return span at Old Customs the pile cap has to
  // descend below the waterline to leave a positive length of stem.
  const h = Math.min(seaLevel - site.p.y, neck - 2.6);
  const depth = (crossing ? 3.42 : 2.52) + extra * .085;
  // At the inner nose the flyover is only one lane wide. A short
  // hammerhead and tucked drain leave the adjoining shoulder free.
  const top = half * (crossing && half < 3 ? 1.48 : 1.67) + extra;
  const paint = crossing ? (warm ? lit : cool) : stone;
  site.block(centre, h + .12, 0, Math.min(half * 1.75, 6.12) + extra * .3,
    3.54, depth + 2.4, grout, 0, bevel);
  stock.join(site.course(centre, h + 1.82, stem * 1.07, depth, crossing ? .16 : .49),
    site.course(centre, neck, stem, depth, crossing ? .77 : .65), paint, bevel);
  stock.join(site.course(centre, neck, stem, depth, crossing ? .77 : .65),
    site.course(centre, cap - 1.06, top, depth + .62, 1.08), paint, bevel);
  site.block(centre, cap - .57, 0, top + .2, 1.14, depth + .77, stone, 0, bevel);
  bearings(site);
  if (!crossing) return;

  // Longitudinal knees carry the downstand on either side of a lower
  // roadway. A recessed strip on each cheek throws light onto the splay.
  for (const dir of sides) {
    const lamp = warm ? sodium : white;
    const a = dir * (depth * .5 + .27);
    site.block(centre, cap - .85, a, top * .79, .41, .41, iron, 0);
    site.block(centre, cap - 1.08, a + dir * .12, top * .67, .082, .32, lamp);
    for (const k of sides) {
      const x = k * half * web;
      stock.beam(site.at(centre + k * (half < 3 ? .76 : 1.08), -8.08, dir * .72),
        site.at(x, -3.08, dir * 6.8), half < 3 ? .65 : .94, 1.15, paint, 0, bevel, .61, 1.34);
      site.block(x, -3.14, dir * 5.25, 1.07, .74, 6.49, iron);
      site.block(x, -3.49, dir * 5.25, 1.28, .12, 6.51, zinc, 1);
      site.block(x, -3.62, dir * 6.22, 1.39, .24, 1.76, iron, 1);
      site.block(x, -3.69, dir * 6.22, 1.54, .116, 1.92, zinc, 1);
      for (const side of sides) {
        site.block(x + side * .62, -3.81, dir * 6.22, .125, .15, 1.56, coal, 2);
      }
    }
  }
  site.block(centre, neck - .14, 0, stem + .14, .27, depth + .14, grout, 1, bevel);
}

// On the high X5 crossing the first sight from Bay 06 is the underside.
// Carry two steel ribs from the cheeks of the piers up to the main webs.
// Springings are low enough to read from a coupe, high above the lamps.
function quayArch(stock: Stock, link: Link, gap: Crossing) {
  const marine: Finish = [.092, .204, .252, 0];
  const satin: Finish = [.247, .446, .482, 0];
  const ring = (i: number) => {
    const u = i / 6, curve = u * u;
    const q = new Station(stock, link, gap.s + u * gap.half);
    return { q, x: 2.99 - 1.86 * curve, y: -3.83 - 9.21 * curve, light: .63 + .62 * curve };
  };
  for (const end of sides) {
    const { q, y } = ring(end * 6);
    // Spread each downward thrust across the face of the concrete stem.
    q.block(0, y + .86, -end * 1.66, 3.6, 2.31, .76, iron, 0, bevel);
    q.block(0, y - .26, -end * 1.64, 3.82, .28, 1.22, zinc, 1);
    q.block(0, y - .18, 0, 3.42, .38, 3.66, grout, 1, bevel);
  }
  let a = ring(-6);
  for (let i = -5; i <= 6; i++) {
    const b = ring(i);
    for (const side of sides) {
      const x = b.x * side;
      stock.join(a.q.section(a.x * side, a.y, .81, 1.19, a.light),
        b.q.section(x, b.y, .81, 1.19, b.light), marine);
      stock.join(a.q.section(a.x * side, a.y - .58, 1.1, .19, a.light),
        b.q.section(x, b.y - .58, 1.1, .19, b.light), satin);
      if (Math.abs(i) < 6) {
        stock.beam(b.q.at(x, b.y + .32), b.q.at(2.99 * side, -2.55), .37, .38, iron);
      }
      if (Math.abs(i) === 5) {
        b.q.block(x, b.y + .54, 0, 1.3, .56, .79, iron, 1);
        b.q.block(x, b.y + .83, 0, 1.11, .12, .58, white, 1);
      }
    }
    if (i % 3 === 0) b.q.block(0, b.y, 0, 2 * b.x, .68, .46, iron);
    a = b;
  }
}

// Canal Road crosses Kiln Cut at a shallow angle. The 74 m opening
// leaves over 60 m between the knees. Deepen both webs with a steel
// undertruss, running continuously from one bearing shoe to the next.
function skewTrusses(stock: Stock, link: Link, gap: Crossing) {
  const bronze: Finish = [.218, .138, .077, 0];
  const reach = gap.half - 6.22;
  const panels = 2 * Math.round(reach / 5.2);
  const node = (i: number) => {
    const t = 2 * i / panels - 1;
    const q = new Station(stock, link, gap.s + t * reach);
    return { q, x: q.half * web, y: -4.21 + 1.01 * t * t };
  };
  let a = node(0);
  for (let i = 1; i <= panels; i++) {
    const b = node(i), c = node(i - .5);
    for (const k of sides) {
      const x = a.x * k, nextX = b.x * k;
      stock.join(a.q.section(x, a.y, .64, .39), b.q.section(nextX, b.y, .64, .39), bronze);
      const top = c.q.at(c.x * k, -2.53);
      stock.beam(a.q.at(x, a.y), top, .29, .31, zinc, i === 1 ? 0 : 1);
      stock.beam(b.q.at(nextX, b.y), top, .29, .31, zinc, i === panels ? 0 : 1);
      b.q.block(nextX, b.y, 0, .76, .49, .73, iron, 2);
    }
    if (i % 2 === 1) b.q.block(0, b.y, 0, b.x * 2, .23, .43, zinc, 1);
    a = b;
  }
}

// Return the drain into the footing beside the pier. The first bend
// lands at the end of the suspended run. Follow the splay of the cap
// rather than cutting a vertical pipe through its shoulder.
function downpipe(q: Station, side: number, inlet: Vector3) {
  const stem = Math.min(q.half * .78, 3.17) * .5;
  const outer = q.half - (q.half < 3 ? .74 : .24), inner = stem + .205;
  const bottom = seaLevel - q.p.y + 1.764;
  const head = q.at(side * outer, -2.216);
  const elbow = q.at(side * outer, -4.316);
  const knee = q.at(side * inner, -8.973);
  const pipe = (a: Vector3, b: Vector3) => q.stock.beam(a, b, .222, .222, zinc, 1, round);
  pipe(inlet, head);
  pipe(head, elbow);
  pipe(elbow, knee);
  pipe(knee, q.at(side * inner, bottom));
  for (const y of [-2.23, -4.17]) {
    q.block(side * outer, y, 0, .322, .206, .326, iron, 1, bevel);
  }
  q.block(side * (outer - .296), -3.658, 0, .786, .24, .314, iron, 1);
  for (let y = -9.07; y > bottom + .34; y -= 5.45) {
    q.block(side * (stem + .127), y, 0, .489, .149, .331, iron, 2);
  }
}

function flyover(stock: Stock, link: Link, gap: Crossing, warm: boolean, fixed: number[]) {
  if (gap.under === 0 && !gap.ramp) quayArch(stock, link, gap);
  if (gap.half > 32 && !gap.ramp) skewTrusses(stock, link, gap);
  const centre = new Station(stock, link, gap.s);
  const rows = Math.ceil(2 * gap.half / 4.9);
  for (let i = 0; i <= rows; i++) {
    const s = gap.s - gap.half + 2 * gap.half * i / rows;
    const q = new Station(stock, link, s);
    const width = q.half * 1.89;
    if (i && i < rows) {
      q.block(0, -1.89, 0, width, 1.4, .19, iron);
      q.block(0, -2.55, 0, width, .16, .43, zinc);
      if (i % 2 === 0) {
        // Alternating cross frames. The two diagonals pass either side
        // of a common centre plate between successive diaphragms.
        const pitch = 2 * gap.half / rows;
        const a = new Station(stock, link, s - pitch);
        const joint = new Station(stock, link, s - .5 * pitch);
        joint.block(0, -2.332, 0, .573, .32, .491, zinc, 1);
        for (const k of sides) {
          const y = -2.332 + k * .084;
          const x = q.half * web * k;
          stock.beam(a.at(k * a.half * web, y), q.at(-x, y), .214, .148, zinc, 1);
          q.block(-x + k * .27, y, 0, .46, .519, .423, iron, 2);
          a.block(k * (a.half * web - .27), y, 0, .46, .519, .423, iron, 2);
        }
      }
    }
    for (const k of sides) {
      const x = k * q.half * web;
      // Seat the stiffener into the web itself. The curved survey can
      // put its inner edge clear of the straight chord when the lower
      // flange is absent in the distant model.
      q.block(x + k * .17, -1.97, 0, .45, 1.39, .19, zinc);
      if (i % 2 === 1 && i < rows) {
        q.block(x - k * .93, -2.72, 0, 1.36, .24, .66, coal);
        q.block(x - k * .93, -2.857, 0, 1.16, .078, .44, warm ? sodium : white);
      }
    }
  }
  for (const k of sides) {
    const x = k * (centre.half - .24);
    const run = gap.half * .9;
    const count = Math.ceil(2 * run / 8);
    let a = new Station(stock, link, gap.s - run);
    for (const dir of sides) {
      const at = gap.s + dir * gap.half;
      const inlet = new Station(stock, link, gap.s + dir * run).at(x, -1.82);
      // Old Customs shares a middle pier. Terminate at a scupper in
      // the slab where the two ordinary supports are absent.
      if (fixed.some(s => Math.abs(s - at) < .01)) {
        downpipe(new Station(stock, link, at), k, inlet);
      } else {
        const stop = new Station(stock, link, gap.s + dir * run);
        stop.block(x, -1.539, 0, .426, .692, .344, iron, 1);
      }
    }
    for (let i = 1; i <= count; i++) {
      const b = new Station(stock, link, gap.s + run * (2 * i / count - 1));
      stock.join(a.section(x, -1.52, .28, .54), b.section(x, -1.52, .28, .54), iron);
      stock.join(a.section(x, -1.82, .2, .18), b.section(x, -1.82, .2, .18), pearl, round);
      b.block(x, -1.74, 0, .41, .47, .34, zinc, 1);
      a = b;
    }
  }
}

export function viaduct(stock: Stock, link: Link, gaps: Crossing[], bridge?: Span) {
  const warm = link.code[0] !== 'X';
  const paint = warm ? (link.code[0] === 'W' ? oxide : iron) : enamel;
  girders(stock, link, paint);
  // At a throat two full-width webs become four narrow ones. Land
  // every web on the same end diaphragm, once on the common deck.
  for (const s of [0, link.length]) {
    if ((s ? link.next : link.prev).length < 2) continue;
    const q = new Station(stock, link, s);
    q.block(0, -1.99, 0, 9.1, 1.62, 1.13, iron);
    q.block(0, -2.79, 0, 9.38, .18, 1.49, zinc, 1);
    for (const k of sides) {
      q.block(k * 2.4, -2.04, 0, .25, 1.43, 1.46, zinc, 1);
    }
  }
  const { ordinary, fixed } = supports(link, gaps, bridge);
  apron(stock, link, paint, [...ordinary, ...fixed]);
  for (const s of ordinary) {
    // The portal headwalls and their foundations carry both enclosed
    // lanes. The adjacent skyway still needs its own supports above them.
    if(!link.tunnel(s))pier(new Station(stock, link, s), false, warm, vergeWidth(link.id, s));
  }
  for (const s of fixed) pier(new Station(stock, link, s), true, warm, vergeWidth(link.id, s));
  for (const gap of gaps) flyover(stock, link, gap, warm, fixed);
}
