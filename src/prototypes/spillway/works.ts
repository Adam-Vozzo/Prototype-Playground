import { orchard } from './orchard';
import { shoreLanding } from './landings';
import { towerDoor } from './quayExit';
import { concourses } from './station';
import { viaduct } from './viaduct';
import { serviceWorks } from './serviceWorks';
import { outfallWalk } from './outfallWalk';
import { baths } from './baths';
import { arcadeQuays } from './arcadeQuay';
import { courts } from './courts';
import { conservatory } from './conservatory';
import { waterfront } from './waterfront';
import { civic } from './civic';
import { rooftops } from './rooftops';
import { powerhouse } from './outfall';
import { gantries } from './gantry';
import { horizon } from './horizon';
import { stairs } from './flight';
import { terraces } from './terraces';
import { windsocks } from './windsocks';
import { machinery } from './machinery';
import { fenestration } from './fenestration';
import { headhouse } from './headhouse';
import { beacons } from './beacons';
import { apron } from './apron';
import { treads } from './treads';
import { halls } from './arcades';
import * as T from 'three';
import { casting, orange, pale, randomSource, steel } from './casting';
import {
  center,
  districts,
  forks,
  seed,
  finish,
  finale,
  hasIntake,
  height,
  lips,
  slabs,
  track,
  wallEntry,
  walls,
  type Slab,
} from './course';
import { createFlora } from './flora';
import type { Solid } from './collision';

// Slabs, soffits and bearings share one mix. A darker finish belongs to
// the lined bays and submerged plant housings. Weathering follows position.
const dark = 0x7c8b89,
  chalk = 0xfffffa;
type Point = [number, number, number];
type Waterfall = (x: number, top: number, d: number, width: number, bottom?: number) => void;

export function waterworks(
  scene: T.Scene,
  waterfall: Waterfall,
  solids: Solid[] = [],
  obstruction?: (
    x: number,
    z: number,
    w: number,
    depth: number,
    top: number,
    dx?: number,
    dy?: number,
    bottom?: number,
  ) => void,
) {
  const random = randomSource(778 ^ seed);
  const forms = casting(scene, obstruction);
  const plants = createFlora(scene, seed + 773);
  const { streamer, update } = windsocks(scene, forms, solids);

  // Solid coordinates are on the upper, near edge of each construction.
  // The course builds the contact shapes of its own roofs and obstacles.
  function solid(x: number, y: number, d: number, width: number, h: number, depth: number, dx = 0, dy = 0) {
    solids.push({ x, y, d, width, depth, height: h, dx, dy });
  }
  function block(
    x: number,
    y: number,
    d: number,
    width: number,
    h: number,
    depth: number,
    color = pale,
    dx = 0,
    dy = 0,
  ) {
    forms
      .at(d)
      .rock.box(x, y, -d - depth / 2, width, h, depth, color, dx * depth, dy * depth, h > 15 ? 0.29 : 0.69);
    solid(x, y, d, width, h, depth, dx, dy);
  }
  // Continuous return bends meet round posts, bolted foot plates and a
  // recessed centre rail. The straight runs terminate inside their sockets.
  function rail(x: number, y: number, d: number, length: number, slope = 0, color = orange) {
    const { trim } = forms.at(d);
    const n = Math.ceil(length / 2.32);
    const p = (u: number, h: number): Point => [x, y + slope * u + h, -d - u];
    const r = 0.042,
      elbow = 0.188;
    solid(x, y + 1.035, d - r, 2 * r, 1.08, length + 2 * r, 0, slope);
    for (let i = 0; i <= n; i++) {
      const u = (length * i) / n;
      const end = i === 0 || i === n;
      trim.pipe(p(u, -0.054), p(u, 0.039), 0.115, steel);
      trim.pipe(p(u, 0.036), p(u, 0.113), 0.064, 0x7a8581);
      trim.pipe(p(u, 0.1), p(u, end ? 1 - elbow : 1), r, color);
      if (end) trim.bend(p(u, 1 - elbow), p(u, 1), p(i ? u - elbow : elbow, 1), r, color);
      for (const a of [-1, 1]) {
        const q: Point = [x + a * 0.09, p(u, 0.039)[1], -d - u];
        trim.pipe(q, [q[0], q[1] + 0.014, q[2]], 0.013, 0x87918c, 12);
      }
    }
    // Sleeves seat over both sides of the swept joint.
    trim.pipe(p(elbow, 1), p(length - elbow, 1), r, color);
    for (const u of [elbow, length - elbow]) trim.pipe(p(u - 0.025, 1), p(u + 0.025, 1), r + 0.003, color);
    trim.pipe(p(0, 0.49), p(length, 0.49), 0.026, color);
  }

  function garden(
    x: number,
    y: number,
    d: number,
    width: number,
    depth: number,
    tree = 0,
    density = 0.65,
    dy = 0,
  ) {
    const z = -d - depth / 2;
    plants.meadow(x, y + (dy * depth) / 2, z, width - 0.09, depth - 0.09, density, dy);
    if (tree) {
      plants.pine(x, y + (dy * depth) / 2, z, tree);
      const w = tree * 0.065;
      solid(x + 0.14, y + (dy * depth) / 2 + tree * 0.57, -z - w / 2, w, tree * 0.61, w);
    }
    if (width > 2.2)
      for (let i = 0; i < 4; i++) plants.vine(x + width * 0.17 + i * 0.22, y, -d, 0.68 + random() * 1.8);
    plants.shrub(x - 0.21 * width, y + dy * 0.31 * depth, z + 0.19 * depth, 0.38 + random() * 0.48);
  }
  function bed(
    x: number,
    y: number,
    d: number,
    width: number,
    depth: number,
    tree = 0,
    density = 0.65,
    dy = 0,
  ) {
    block(x, y, d, width, y + 142, depth, pale, 0, dy);
    garden(x, y, d, width, depth, tree, density, dy);
  }

  function stencil(label: string, x: number, y: number, d: number, size: number, ink: string) {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 384;
    const ctx = canvas.getContext('2d')!;
    ctx.font = '900 412px Arial, sans-serif';
    ctx.fillStyle = ink;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, 256, 217, 482);
    const grain = randomSource(773 ^ Number(label));
    for (let i = 0; i < 5300; i++) ctx.clearRect(grain() * 512, grain() * 384, grain() * 2, grain() * 2);
    const map = new T.CanvasTexture(canvas);
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = 8;
    const decal = new T.Mesh(
      new T.PlaneGeometry((size * 4) / 3, size),
      new T.MeshLambertMaterial({
        map,
        alphaTest: 0.45,
        polygonOffset: true,
        polygonOffsetUnits: -1,
        polygonOffsetFactor: -1,
      }),
    );
    decal.position.set(x, y, -d + 0.005);
    decal.receiveShadow = true;
    scene.add(decal);
  }

  // Each chevron lies on the actual surface, including the shear of a bend.
  function arrow(s: Slab, d: number, off: number, w: number, color: number, heading = s.dx) {
    const { markings } = forms.at(d);
    const point = (a: number, b: number): Point => [
      center(s, d) + (b - d) * heading + a + off,
      height(s, b) + 0.003,
      -b,
    ];
    for (const side of [-1, 1]) {
      const u = w * side,
        tip = d + w * 0.72;
      markings.face(
        point(u, d),
        point(0, tip),
        point(0, tip + 0.35 * w),
        point(u, d + 0.35 * w),
        color,
        1,
        1,
        undefined,
        [
          0.5 + u / 3.15,
          0.2,
          0.5,
          0.2 + (w * 0.72) / 3.15,
          0.5,
          0.2 + (w * 1.07) / 3.15,
          0.5 + u / 3.15,
          0.2 + (w * 0.35) / 3.15,
        ],
      );
    }
  }

  const glazing = fenestration(forms);

  function stripe(s: Slab, start: number, end: number, off: number, w: number, col: number, lift = 0.002) {
    const p = (u: number, d: number): Point => [center(s, d) + off + u, height(s, d) + lift, -d];
    const gain = start >= finish - 0.5 && col === chalk ? 1.85 : 1;
    forms
      .at(start)
      .markings.face(p(-w / 2, start), p(w / 2, start), p(w / 2, end), p(-w / 2, end), col, gain, gain);
  }

  const cuts = forks.flatMap((f) => f.shortcut);
  for (const s of [...slabs, ...cuts]) {
    const { rock, markings } = forms.at(s.start);
    const depth = s.end - s.start,
      dx = s.dx * depth,
      dy = s.dy * depth;
    const z = -(s.end + s.start) / 2;
    const enter = cuts.includes(s)
      ? !forks.some((f) => f.shortcut[0] === s)
      : s.start > 0 && !slabs.some((prev) => prev.end === s.start);
    const exit =
      s.step || lips.includes(s) || (cuts.includes(s) && !slabs.some((next) => next.start === s.end));
    // Keep the full volume underneath. A route is the roof of a building,
    // with the same outline on the way up a missed ledge as from above.
    rock.box(s.x, s.y, z, s.width, 160, depth, pale, dx, dy, 0.16);
    if (depth > 5 && s.y + dy > -123) glazing(s.x, s.y + dy - 1.7, s.start, s.width, depth, 2, s.dx, enter);
    if (s.service) continue;
    const lock = finale === 'locks' && s.start >= districts.at(-1)!.start;
    const start = s.start + (enter ? (lock ? 0.56 : 0.24) : 0),
      end = s.end - (exit ? 0.51 : 0);
    if (exit)
      for (const side of [-1, 1]) {
        const edge = side * (s.width / 2 - 0.24);
        stripe(s, Math.max(start, end - 3.4), end, edge, 0.13, orange);
        for (let i = 1; i <= 3; i++)
          stripe(s, end - i * 0.69, end - i * 0.69 + 0.094, edge - side * 0.23, 0.25, chalk);
      }
    if (enter) {
      stripe(s, s.start, start, 0, s.width, orange);
      if (lock) stripe(s, start, start + 0.135, 0, s.width, steel);
      const a = s.x - s.width / 2,
        b = s.x + s.width / 2;
      for (const [t, h, c] of [
        [0, 0.42, orange],
        [-0.53, 0.083, chalk],
      ]) {
        markings.face(
          [a, s.y + t - h, -s.start + 0.003],
          [b, s.y + t - h, -s.start + 0.003],
          [b, s.y + t, -s.start + 0.003],
          [a, s.y + t, -s.start + 0.003],
          c,
        );
      }
    }
    if (exit) {
      const wall = walls.find((w) => w.lip === s.end);
      const side = wall?.side ?? (s.x < 0 ? -1 : 1);
      const pole = s.end - 0.28;
      if (!s.step) streamer(center(s, pole) + side * (s.width / 2 - 0.17), height(s, pole), pole, 2.35);
      stripe(s, end, s.end, 0, s.width, orange);
      for (let i = -s.width / 2 + 0.65; i < s.width / 2 - 0.14; i += 0.76)
        stripe(s, end + 0.05, end + 0.28, i, 0.29, chalk, 0.006);
      const split = hasIntake && s === lips[0];
      if (lock) {
        // Read the exit before the far deck comes into view. Aim the
        // chevrons through the first four metres of the receiving roof.
        const next = track(s.end + 5);
        for (const remaining of [8.4, 6.8, 3.5, 2.35]) {
          const at = s.end - remaining;
          const aim = (center(next, next.start + 4) - center(s, at)) / (next.start + 4 - at);
          arrow(s, at, 0, remaining > 4 ? 1.23 : 0.91, orange, aim);
        }
      } else
        for (const offset of wall ? [-3, 3] : split ? [-3.65, 3.65] : [0])
          for (let j = 0; j < 2; j++) arrow(s, s.end - 3.5 + j * 1.15, offset, split ? 0.76 : 0.91, orange);
    }
  }
  beacons(forms);
  machinery(forms, plants);

  for (const wall of walls) {
    const { x, y, start, end, side } = wall;
    const { rock, trim, markings } = forms.at(start);
    const flare = wallEntry(wall);
    const middle = -flare.d - flare.depth / 2;
    const bend = flare.dx * flare.depth;
    // Paint only the running surface. Leave concrete returns and relief visible.
    rock.box(flare.x, y + 5, middle, flare.width, 160, flare.depth, pale, bend);
    const z = -(start + end) * 0.5;
    rock.box(x - side, y + 5, z, 2, 160, end - start, pale);
    const point = (d: number, v: number, offset = 0.003): Point => [
      x + side * offset - Math.max(0, start - d) * flare.dx,
      y + v,
      -d,
    ];
    function enamel(a: number, b: number, low: number, high: number, colour: number, offset = 0.003, lean = 0) {
      markings.face(
        point(a, low, offset),
        point(b, low, offset),
        point(b + lean, high, offset),
        point(a + lean, high, offset),
        colour,
      );
    }
    for (const [a, b] of [
      [flare.d, start],
      [start, end],
    ]) {
      enamel(a, b, 0.26, 1.96, orange);
      enamel(a, b, 0.08, 0.16, orange);
    }
    for (let d = start + 0.44; d < end - 1.3; d += 1.78) enamel(d, d + 0.235, 0.445, 1.78, chalk, 0.007, 0.72);
    const bridge = wall.lip - 2.41,
      span = 1.91;
    const bars = Math.ceil((end - start) / 2.6);
    for (let i = 0; i < bars; i++) {
      const a = start + ((end - start) * i) / bars;
      const b = start + ((end - start) * (i + 1)) / bars;
      const c = -(a + b) * 0.5;
      // Leave a solid bearing where the crossing and its pipes return.
      if (b <= bridge || a >= bridge + span) {
        trim.box(x + side * 0.017, y + 4.47, c, 0.038, 0.84, b - a - 0.22, steel);
        for (let j = 0; j < 6; j++)
          trim.box(x + side * 0.061, y + 4.43 - j * 0.131, c, 0.083, 0.043, b - a - 0.29, 0x849c9c);
      }
      if (i > 0 && (a < bridge || a > bridge + span)) {
        trim.box(x + side * 0.006, y + 4.97, -a, 0.017, 4.73, 0.018, 0x425552);
        for (const h of [2.21, 3.31, 4.75])
          for (const t of [-0.125, 0.125])
            trim.pipe(point(a + t, h, 0.001), point(a + t, h, 0.017), 0.034, steel, 18);
      }
    }
    trim.box(x + side * 0.057, y + 3.52, z, 0.126, 0.064, end - start, 0x8b9596);
    // The pipe bridge is 19 m long and steps down 170 mm at the wall.
    // Carry the gallery slab below both mains so the last pipe does not
    // stop in midair under the open bay. Both ends have flanged sockets.
    const zinc = 0x91a09f,
      centre = -bridge - span * 0.5;
    trim.box(x + side * 19.395, y + 4.319, centre, 0.8, 0.429, span + 0.18, steel);
    trim.box(x + side * 19.395, y + 3.89, centre, 0.806, 0.045, span + 0.19, zinc);
    for (const near of [true, false]) {
      const along = (n: number) => x + side * (near ? n : 19 - n);
      const plateY = y + (near ? 5 : 4.83);
      trim.box(along(0.024), plateY - 0.003, centre, 0.054, plateY - y - 3.877, span + 0.14, steel);
      for (const u of [0.46, 1.45]) {
        const at = (n: number, h = 0, v = 0): Point => [along(n), y + 4.19 + h, -bridge - u + v];
        trim.pipe(at(0.046), at(0.093), 0.298, zinc, 36);
        trim.pipe(at(0.092), at(0.13), 0.234, steel, 36);
        for (let k = 0; k < 8; k++) {
          const angle = (Math.PI * k) / 4;
          const h = 0.266 * Math.sin(angle),
            v = 0.266 * Math.cos(angle);
          trim.pipe(at(0.092, h, v), at(0.112, h, v), 0.018, steel, 6);
        }
      }
      // Bed both rolled beams into steel bearing shoes either side of the mains.
      for (const f of [0.061, span - 0.061]) {
        trim.box(along(0.15), y + 4.236, -bridge - f, 0.215, 0.062, 0.201, zinc);
        trim.box(along(0.091), y + 4.174, -bridge - f, 0.093, 0.145, 0.114, steel);
      }
      // Nosing spans the seam. All fasteners remain below step height.
      trim.box(along(-0.027), plateY + 0.017, centre, 0.171, 0.022, span - 0.027, zinc);
      for (const f of [0.105, 0.34, 0.955, span - 0.34, span - 0.105]) {
        trim.pipe(
          [along(-0.035), plateY + 0.016, -bridge - f],
          [along(-0.035), plateY + 0.021, -bridge - f],
          0.023,
          steel,
          16,
        );
      }
    }
    rail(x - side * 1.77, y + 5, wall.lip + 0.25, end - wall.lip - 0.7, 0, steel);
  }

  // Each cylindrical surface has a continuous unwrap and radial normals.
  // The enamel is a section of the casting, including the return inside
  // the opening. Recess the footings behind both faces of the arch.
  function ring(d: number, r: number, band: number, depth: number, accent: number) {
    const { rock, trim } = forms.at(d),
      s = track(d);
    const x = center(s, d),
      u = r - band,
      y = height(s, d + depth) + u - 3.55;
    const n = 256,
      tau = Math.PI * 2;
    const point = (a: number, rad: number, z: number): Point => [
      x + Math.cos(a) * rad,
      y + Math.sin(a) * rad,
      -d - z,
    ];
    const norm = (a: number, sign: number): Point => [sign * Math.cos(a), sign * Math.sin(a), 0];
    for (let i = 0; i < n; i++) {
      const a = (tau * i) / n,
        b = (tau * (i + 1)) / n;
      const stripe = u + band * 0.128;
      const xy = ([x, y]: Point) => [x / 3.15, y / 3.15];
      const front = [point(a, stripe, 0), point(a, r, 0), point(b, r, 0), point(b, stripe, 0)] as const;
      rock.face(...front, pale, 1, 1, undefined, front.flatMap(xy));
      const back = [point(a, r, depth), point(a, u, depth), point(b, u, depth), point(b, r, depth)] as const;
      rock.face(...back, pale, 1, 1, undefined, back.flatMap(xy));
      trim.face(point(a, u, 0), point(a, stripe, 0), point(b, stripe, 0), point(b, u, 0), accent);
      const ni = [norm(a, -1), norm(b, -1), norm(b, -1), norm(a, -1)];
      const inset = 0.2 * depth;
      trim.face(point(a, u, 0), point(b, u, 0), point(b, u, inset), point(a, u, inset), accent, 1, 1, ni);
      const fu = (a * u) / 3.15,
        gu = (b * u) / 3.15,
        t = (depth - inset) / 3.15;
      rock.face(
        point(a, u, inset),
        point(b, u, inset),
        point(b, u, depth),
        point(a, u, depth),
        pale,
        0.88,
        0.63,
        ni,
        [fu, 0, gu, 0, gu, t, fu, t],
      );
      rock.face(
        point(a, r, 0),
        point(a, r, depth),
        point(b, r, depth),
        point(b, r, 0),
        pale,
        1,
        1,
        [norm(a, 1), norm(a, 1), norm(b, 1), norm(b, 1)],
        [0, fu, depth / 3.15, fu, depth / 3.15, gu, 0, gu],
      );
    }
    for (const side of [-1, 1]) {
      block(x + side * (r - band * 0.5), y, d + 0.41, band * 0.82, y + 145, depth - 0.82, pale);
    }
    // Narrow vertical chords approximate the curved opening for contacts.
    const count = Math.ceil(r / 0.12),
      width = (2 * r) / count;
    for (let i = 0; i < count; i++) {
      const off = -r + width * (i + 0.5);
      const outer = Math.sqrt(r * r - off * off),
        inner = Math.sqrt(Math.max(0, u * u - off * off));
      solid(x + off, y - inner, d, width, outer - inner, depth);
      solid(x + off, y + outer, d, width, outer - inner, depth);
    }
  }
  if (hasIntake) ring(76, 26, 4, 5.4, orange);
  if (finale === 'spillway') {
    ring(finish - 2, 24, 3.4, 5, orange);
    ring(finish + 9, 23.6, 2.7, 3, steel);
  }

  // Long faces break into narrow service shafts, external pipework, shadowed
  // control rooms and planted setbacks. The intake side is left open to sea.
  function conduit(x: number, y: number, d: number, h: number, r: number, col: number) {
    const { trim } = forms.at(d);
    const start: Point = [x, y, -d - 0.14],
      end: Point = [x, y - r * 3, -d + 1.7 * r];
    trim.bend(start, [x, y, -d + 1.7 * r], end, r, col);
    trim.pipe(end, [x, y - h, -d + 1.7 * r], r, col, 28);
    trim.bend(
      [x, y - h, -d + 1.7 * r],
      [x, y - h - r * 3, -d + 1.7 * r],
      [x, y - h - r * 3, -d - 0.15],
      r,
      col,
    );
    for (let i = r * 4; i < h; i += 4.25) {
      trim.pipe([x, y - i, -d + 1.7 * r], [x, y - i - 0.13, -d + 1.7 * r], r * 1.18, steel);
      trim.box(x, y - i, -d + 0.4 * r, r * 1.65, 0.12, r * 1.37, steel);
    }
  }
  function mast(x: number, y: number, d: number, h: number) {
    const { trim } = forms.at(d);
    for (let i = 0; i < 7; i++)
      trim.pipe(
        [x, y + (h * i) / 7, -d],
        [x, y + (h * (i + 1)) / 7, -d],
        h * (0.012 - i * 0.0014),
        i % 2 ? orange : pale,
      );
    for (let j = 1; j <= 3; j++) {
      const z = y + h * (0.42 + 0.13 * j);
      trim.pipe([x - (0.19 * h) / j, z, -d], [x + (0.19 * h) / j, z, -d], 0.037, steel);
    }
    trim.box(x, y + 0.52, -d, 0.42, 0.55, 0.42, steel);
    solid(x, y + h, d - 0.13, 0.26, h, 0.26);
  }

  function tower(x: number, y: number, d: number, w: number, len: number, label = '', cascade = false) {
    const side = x < 0 ? -1 : 1;
    const { trim, windows } = forms.at(d);
    if (cascade) {
      // The sheet starts in an open race between two massive sluice jambs.
      // A recessed inlet and steel rake feed a spill lip that projects past
      // the sun-shaded maintenance walkway below the gatehouse.
      const gap = w * 0.56,
        outlet = d - 1.28;
      block(x, y - 0.64, d, gap, y + 144, len, dark);
      const cheek = (w - gap) / 2;
      for (const sign of [-1, 1]) {
        const ax = x + (sign * (gap + cheek)) / 2;
        block(ax, y + 3.28, d - 1.81, cheek, y + 146, len + 1.81, pale);
        block(ax, y + 3.51, d - 1.94, cheek + 0.18, 0.29, len + 2, pale);
        const shaft = ax + sign * 0.24;
        trim.box(shaft, y + 2.65, -d + 1.84, 0.16, y + 131, 0.12, steel);
        trim.box(shaft, y + 1.87, -d + 1.86, 0.19, 2.65, 0.14, orange);
        for (let i = 0; i < 4; i++)
          plants.vine(ax + cheek * (random() - 0.5) * 0.9, y + 3.51, -d + 1.94, random() * 2.7 + 1);
      }
      block(x, y + 3, d + 0.98, gap, 3.65, len - 0.98, steel);
      for (let i = 0; i < 15; i++)
        trim.box(x + gap * (i / 15 - 0.465), y + 1.71, -d - 0.84, 0.089, 2.34, 0.42, dark);
      block(x, y + 3.39, d - 0.45, gap + 0.07, 1.97, len + 0.29, pale);
      trim.box(x, y + 1.54, -d + 0.485, gap, 0.13, 0.11, orange);
      // The water floor meets the curved sheet under the sill.
      windows.box(x, y - 0.135, -d + 0.03, gap, 0.5, 2.32, 0x55aaa9);
      block(x, y - 0.38, d - 1.04, gap, 0.86, 1.12, steel);
      waterfall(x, y - 0.09, outlet, gap - 0.12);
      solid(x, y - 0.04, outlet - 0.035, gap + 0.14, 0.72, 2.42);
      const roof = y + 3.39;
      block(x, roof + 2, d + len * 0.21, w * 0.63, 2, len * 0.63, steel);
      block(x, roof + 2.35, d + len * 0.21 - 0.62, w * 0.79, 0.38, len * 0.63 + 0.97, pale);
      glazing(x, roof + 1.84, d + len * 0.21, w * 0.63, len * 0.63, 1, 0, true, 'control');
      rail(x - side * (w * 0.5 - 0.33), y + 3.51, d + 0.07, len - 0.65, 0, steel);
      if (w > 12) mast(x, roof + 2.35, d + 0.41 * len, 6);
      for (let i = 0; i < 3; i++) {
        const ax = x - side * (w * 0.5 + 0.025);
        // Keep a full head and weather hood underneath the tower coping.
        const doorY = y + 0.61 - i * 6,
          doorD = d + len * 0.58;
        block(ax, doorY, d + 0.92, 2.25, 0.45, len - 1.48, pale);
        rail(ax - side * 0.99, doorY, d + 1.12, len - 1.88, 0, steel);
        towerDoor(forms, ax, doorY, doorD, side, d + 1.75);
      }
      return;
    }
    if (label) return civic(forms, plants, solids, x, y, d, w, len, label, stencil);
    block(x, y, d, w, y + 143, len, pale);
    const far = x + side * (w * 0.5 - 0.41);
    block(far, y + 2.42, d - 0.61, 0.84, y + 146, len + 1.46, pale);
    {
      for (let j = 0; j < 5; j++) {
        const ax = x + side * w * (j * 0.18 - 0.39);
        block(ax, y + 1.82, d - 0.79, 0.55, y + 144, 1.2, pale);
        if (j === 0 || j === 3) conduit(ax + side * 0.78, y - 1, d, y + 121, 0.27, 0x566668);
      }
      block(x, y + 1.96, d - 1, w + 0.42, 0.38, len + 1.35, pale);
      block(x, y + 1.58, d + len - 1.03, w - 0.42, 1.58, 0.96, pale);
      for (const sign of [-1, 1])
        block(x + sign * (w / 2 - 0.64), y + 1.58, d + 0.33, 1.28, 1.58, len - 1.36, dark);
      glazing(x, y - 0.4, d, w, len, 8, 0, true, 'piers');
      garden(x, y + 1.96, d - 0.98, w - 1.75, len * 0.6, 6, 0.23);
    }
  }

  // Two discharge bays share a planted retaining wall. Their outlets sit
  // lower than the gatehouses and project out from beneath the control deck.
  function weir(x: number, y: number, d: number, w: number, crossing = false) {
    const { trim, windows } = forms.at(d);
    const opening = w * 0.29;
    // The outer jambs extend one metre into the body. Recess both side
    // elevations behind those jambs so no two exposed faces share a plane.
    const bodyWidth = w - 0.38;
    block(x, y - 1, d, bodyWidth, y + 143, 12, dark);
    block(x, y + 3, d + 1, bodyWidth, 4, 11, steel);
    // Reserve a full structural bay for the transfer mains. On the two
    // linked lock houses the control room starts behind the bridge seat.
    const office = crossing ? 6.61 : 1.02;
    glazing(x, y + 2.42, d + office, bodyWidth, 11.96 - office, 1, 0, false, 'control');
    block(x, y + 3.65, d - 0.69, w + 0.53, 0.74, 13, pale);
    const rib = (w - opening * 2) / 3;
    for (let j = -1; j <= 1; j++) {
      const ax = x + j * (rib + opening);
      block(ax, y + 2.91, d - 1.3, rib, y + 145, 2.31, pale);
      trim.box(ax, y + 2.65, -d + 1.31, rib * 0.35, y + 131, 0.16, steel);
      trim.box(ax, y + 1.12, -d + 1.4, rib * 0.26, 0.22, 0.07, orange);
    }
    for (const sign of [-1, 1]) {
      const ax = x + sign * (opening + rib) * 0.5;
      windows.box(ax, y - 0.048, -d + 0.14, opening, 1, 2.29, 0x4c9998);
      block(ax, y - 0.29, d - 1.37, opening, 1.1, 1.44, steel);
      waterfall(ax, y, d - 1.58, opening - 0.08);
      solid(ax, y + 0.05, d - 1.62, opening, 0.82, 2.62);
      for (let j = 0; j < 10; j++)
        trim.box(ax + ((j - 4.5) * opening) / 10, y + 2.96, -d - 0.84, 0.071, 3.14, 0.4, 0x778788);
      const railX = x + sign * (w * 0.5 - 0.32);
      if (crossing && x * sign < 0) {
        rail(railX, y + 3.65, d, 2.96, 0, steel);
        rail(railX, y + 3.65, d + 5.84, 5.16, 0, steel);
      } else rail(railX, y + 3.65, d, 11, 0, steel);
      // Deep inspection walk wrapping the operating room. Both pipes
      // return into the gatehouse, carried on spacer brackets below.
      const X = (r: number) => x + sign * (bodyWidth * 0.5 + r);
      block(X(0.59), y - 0.46, d + 1.03, 1.18, 0.28, 10.9, pale);
      rail(X(1.1), y - 0.46, d + 1.13, 10.66, 0, steel);
      for (const v of [1.14, 11.79]) {
        for (const h of [0.04, 0.54]) trim.pipe([X(0), y + h, -d - v], [X(1.1), y + h, -d - v], 0.038, steel);
      }
      for (let i = 0; i < 4; i++) {
        const v = 1.23 + i * 3.47;
        block(X(0.41), y - 0.74, d + v, 0.82, 0.59, 0.25, pale);
        if (i === 0 || i === 3) block(X(0.095), y - 1.33, d + v, 0.19, y + 140, 0.25, pale);
      }
      for (const v of [3.17, 3.69]) {
        const top = y - 1.62,
          foot = -126.6,
          r = 0.156,
          z = -d - v;
        const p = (a: number, h: number): Point => [X(a), h, z];
        trim.bend(p(-0.04, top), p(0.38, top), p(0.38, top - 0.42), r, steel);
        trim.pipe(p(0.38, top - 0.42), p(0.38, foot + 0.42), r, steel);
        trim.bend(p(0.38, foot + 0.42), p(0.38, foot), p(-0.04, foot), r, steel);
        for (let f = top - 1; f > foot + 0.58; f -= 3.35) {
          trim.box(X(0.16), f, z, 0.33, 0.11, 0.19, steel);
          trim.pipe(p(0.38, f + 0.035), p(0.38, f - 0.145), 0.19, 0xb0bbb9);
        }
      }
      // A sheltered louvred bay in the high blank wall below the walk.
      block(X(0.045), y - 1.91, d + 5.6, 0.09, 3.9, 4.56, 0x23383b);
      for (let i = 0; i < 15; i++)
        trim.box(X(0.14), y - 2.08 - i * 0.244, -d - 7.88, 0.23, 0.088, 4.37, 0x708984);
      for (const v of [5.59, 7.84, 10.09]) block(X(0.14), y - 1.88, d + v, 0.28, 3.98, 0.076, pale);
      for (const v of [2.1, 2.46, 8.55, 8.98, 9.39]) {
        plants.vine(X(0.46), y + 3.65, -d - v, 1.83 + 1.21 * Math.sin(v * 7), (sign * Math.PI) / 2);
      }
    }
    if (crossing) garden(x, y + 3.65, d + 6.56, w - 2.3, 5.48, 6, 0.53);
    else garden(x, y + 3.65, d - 0.69, w - 1.8, 12, 7, 0.3);
    block(x, y + 4.6, d + 9, w * 0.79, 0.95, 2.45, pale);
  }

  const hall = halls(forms, block, plants, solid);
  terraces(forms, plants, solids);
  stairs(forms, plants, solids);
  gantries(forms, solids);
  horizon(forms, plants, solids);
  if (finale === 'spillway') powerhouse(forms, plants, solids);
  for (const side of [-1, 1]) {
    rail(side * 5.3, 0, -5, 7.18);
    bed(side * 4.21, 0.16, -1.7, 1.9, 4.65, 0, 1.4);
    if (hasIntake) bed(side * 4.21, 0.14, 3, 1.89, 3.4, 0, 1.4, slabs[1].dy);
    bed(side * 8.32, -0.15, -5, 4.64, 8, side === 1 ? 7.2 : 5.6, 0.84);
  }
  if (hasIntake) {
    tower(-29.85, 9.35, 32.1, 11.25, 8.25, '01');
    conservatory(forms, plants, solids, -37, 11.6, 19, 7.9, obstruction);
    tower(28.85, 7, 36.85, 12.55, 9.5, '', true);
    tower(31, 4.5, 55, 13, 13);
    weir(-29.5, -3.65, 55, 11.3);
    hall(0, -4.15, 51, 15.5, 11, true);
  }

  for (const { entry, middle, side, shortcut } of forks) {
    const x = entry.x;
    // An occupied lift house on the narrow central plot. Its offset leaves
    // a gutter between the shutter's guide pier and the glazing.
    const offset = side * 1.05;
    const d = middle.start + 0.35;
    const top = middle.y + 8.4;
    const depth = middle.end - middle.start - 0.7;
    const width = 10.25;
    block(x + offset, top, d, width, top + 145, depth, pale);
    glazing(x + offset, top - 0.43, d, width, depth, 6, 0, true, 'control');
    block(x + offset, top + 0.39, d - 0.38, width + 0.86, 0.42, depth + 0.76, pale);
    garden(x + offset, top + 0.39, d - 0.17, width - 0.31, depth + 0.32, 6.2, 0.61);
    for (const sign of [-1, 1]) {
      const u = x + offset + sign * (width / 2 - 0.19);
      block(u, top + 0.01, d - 0.4, 0.57, top + 145, 0.53, pale);
      conduit(u - sign * 0.63, top - 0.28, d, top + 124, 0.104, steel);
    }
    // The long way under a loading bay and the short way over two light wells.
    // Leave enough room for the return ramp to clear the falling water.
    hall(middle.x, middle.y + 7.2, middle.start + 2.6, 14.2, 12.5, true);
    weir(middle.x + side * 19, middle.y + 2.64, middle.start + 3.8, 14);
    const lower = shortcut[1];
    conservatory(forms, plants, solids, lower.x - side * 17, lower.y + 5, d + 8, 8, obstruction);
    for (const way of [side, -side]) {
      const lead = way * (way === side ? 1.85 : 1.36);
      for (const pos of [entry.end - 5.9, entry.end - 4.4]) {
        const a = way * 2.7 + (pos - entry.end + 5.9) * way * 0.48;
        const p = (u: number, v: number): Point => [
          x + a + u + v * lead * 0.43,
          height(entry, pos + v) + 0.005,
          -pos - v,
        ];
        const { markings } = forms.at(entry.start);
        for (const k of [-1, 1])
          markings.face(p(k * 0.79, 0), p(0, 0.56), p(0, 0.84), p(k * 0.79, 0.28), orange);
      }
    }
  }

  for (const [i, zone] of districts.entries()) {
    if (zone.kind === 'intake' || (zone.kind === 'outfall' && finale !== 'spillway')) continue;
    const { start, kind, side } = zone;
    const s = track(start + 1),
      x = center(s, start),
      y = height(s, start);
    const sign = kind === 'wall' ? -side : side;
    const number = String(i + 1).padStart(2, '0');
    const setback = kind === 'wall' ? 16 : kind === 'arcade' ? 17 : kind === 'atrium' ? 24 : 34;
    tower(x + sign * setback, y + 9, start + 1, 10, 10, number);
    if (kind === 'arcade') {
      // Twin courtyards frame an elevated service passage. Go over the
      // intake on its roof or run the narrower open lane beside it.
      hall(x, y + 6.8, start + 12, 15, 11, false);
      const bend = track(s.end + 1);
      const d = bend.end + 5;
      conservatory(
        forms,
        plants,
        solids,
        center(bend, bend.end) - sign * 36,
        height(bend, bend.end) + 7,
        d + 8,
        8.8,
        obstruction,
      );
    } else if (kind === 'wall') {
      const w = walls.find((w) => w.start >= start && w.end < zone.end)!;
      // The painted face is part of a bank of pump rooms.
      block(w.x - side * 6.25, w.y + 2, w.start + 0.27, 8.5, w.y + 146, w.end - w.start - 0.54, dark);
      glazing(w.x - side * 6.25, w.y + 0.36, w.start + 0.27, 8.5, w.end - w.start - 0.54, 6);
      garden(w.x - side * 6.25, w.y + 2, w.start + 0.27, 8.5, w.end - w.start - 0.54, 7, 0.29);
      if (w === walls[0]) tower(x + side * 38, w.y + 6, w.lip + 8, 15, 15, '', true);
      else weir(x + side * 38, w.y + 1, w.lip + 8, 14);
    } else if (kind === 'atrium') {
      const ledge = track(s.end + 2);
      hall(ledge.x, ledge.y + 8, s.end + 2, 16, 16, true);
      weir(ledge.x - sign * 36, ledge.y + 1, ledge.end + 3, 15);
    } else if (kind === 'roofs') {
      const ledge = track(s.end + 5);
      tower(ledge.x - sign * 29, ledge.y + 4, ledge.start + 4, 13.6, 13);
    } else {
      const end = track(finish);
      bed(-13.3, end.y + 0.27, finish - 13.8, 5.6, 10.9, 6.5, 0.6);
      rail(-10, end.y, finish - 13, 9, 0, steel);
    }
  }
  if (finale !== 'spillway') {
    const zone = districts.at(-1)!;
    const approach = track(zone.start + 1),
      bay = track(approach.end + 5);
    const { side } = zone;
    const y = track(finish).y;
    if (finale === 'garden') {
      for (const sign of [-1, 1]) {
        const u = bay.x + sign * 10.29;
        bed(u, bay.y + 0.38, bay.start, 4.58, bay.end - bay.start, sign === side ? 7.2 : 5, 0.72, bay.dy);
        bed(sign * 13.5, y + 0.49, finish + 0.92, 6, 13, sign === side ? 9 : 6);
      }
      bed(-13.7, y + 0.24, finish - 12.9, 6.4, 12.82, 7.2);
      conservatory(forms, plants, solids, bay.x + side * 23, bay.y + 4.7, bay.start + 10, 8, obstruction);
      arrow(approach, approach.end - 4, side * 4.32, 1.08, orange);
    } else if (finale === 'pier') {
      hall(bay.x, bay.y + 7.21, bay.start + 1.4, 14.8, 12.6, true);
      weir(bay.x + side * 21, bay.y + 3.2, bay.start + 3, 14.5);
      rail(-10.1, y, finish - 13, 9, 0, steel);
      for (const sign of [-1, 1]) rail(sign * 10.16, y, finish - 2.06, 14, 0, steel);
    } else {
      for (const sign of [-1, 1]) {
        weir(sign * 18.55, y + 5.25, finish + 2.4, 12, true);
        rail(sign * 10.02, y, finish + 0.09, 17.9, 0, steel);
      }
      tower(bay.x + side * 16, bay.y + 2.15, bay.start + 1.23, 12.65, 12, '', true);
    }
    if (finale === 'garden') stripe(track(finish), finish - 0.69, finish - 0.5, 0, 15.5, orange);
    for (const sign of [-1, 1]) streamer(sign * (finale === 'garden' ? 7.48 : 9.14), y, finish - 0.71, 3.67);
    shoreLanding(forms, plants, solids);
  }
  arcadeQuays(forms, plants, solids);
  waterfront(forms, plants, solids);
  for (let j = 0; j < 2; j++)
    for (let i = -9; i < 9; i++)
      stripe(track(finish), finish + j - 0.5, finish + j + 0.5, i + 0.5, 1, (i + j) % 2 ? chalk : steel);
  const plantHouse = headhouse(forms, block, plants, scene, solids);
  apron(forms);
  rooftops(forms, plants, solids, scene);
  courts(forms, plants, solids, scene);
  baths(forms, plants, solids);
  if (finale === 'spillway') outfallWalk(forms, plants, solids);
  serviceWorks(forms, plants, solids);
  // Trailing growth comes last to preserve the other gardens' seeded layout.
  for (const { x, y, side, start, end } of walls)
    for (const a of [start + 8.77, start + 9.03, start + 9.24, end - 2.4, end - 1.23, end - 1.02, end - 1.4])
      plants.vine(x + side * 0.092, y + 4.98, -a, 1.39 + 0.92 * Math.cos(a * 9), (side * Math.PI) / 2);
  plantHouse();
  viaduct(forms, plants, solids);
  concourses(forms, plants, solids);
  orchard(forms, plants, solids);
  const updatePads = treads(forms, scene);
  forms.build();
  plants.build();
  return (time: number, d: number) => {
    update(time, d);
    updatePads(time);
  };
}
