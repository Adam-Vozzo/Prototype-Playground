import type { Course, Point, Waypoint } from './course';
import { storyFriends, tally, type Book, zoneSize } from './progress';
import { animated, breeze, building, cottage, tree, waypost } from './scenery';
import type { Prop } from './setting';
import { TAU } from './stack';
import { cell, voxel, type Terrain } from './terrain';
import { Volume } from './volume';
import { zones } from './zones';

const ink = 0, coal = 0x292929, slate = 0x555555, stone = 0x909090, silver = 0xcacaca;
const white = 0xffffff, lime = 0xbaff29, gold = 0xffcc1c;

// Grow each cluster in whole courses of cubic leaves. Clipped corners
// keep the silhouette legible when viewed down either axis.
function leaves(v: Volume, x: number, y: number, z: number, radius: number, tone: number) {
  const height = Math.ceil(radius * .6);
  for (let i = -height; i <= height; i++) {
    const r = radius - Math.max(0, Math.abs(i) - 1);
    for (let dz = -r; dz <= r; dz++) {
      const width = Math.min(r, Math.floor(r * 1.56) - Math.abs(dz));
      v.box(x - width, y + i, z + dz, x + width, y + i, z + dz, i < -height / 2 ? coal : tone);
    }
  }
}

function mother(v: Volume, sway: number) {
  // A broad, buttressed trunk with an arched door and an illuminated heart.
  for (let y = -2; y <= 19; y++) v.disc(0, y, 0, y <= 1 ? 9 : y <= 4 ? 7 : 5, slate);
  for (const sign of [-1, 1]) {
    v.box(sign * 5 - 1, 0, -2, sign * 5 + 1, 13, 2, coal);
    v.box(sign * 7 - 3, 12, -2, sign * 7 + 3, 15, 2, slate);
    v.box(sign * 9 - 1, 13, -2, sign * 9 + 1, 20, 2, slate);
    v.box(sign * 8 - 1, 14, 2, sign * 8 + 1, 20, 6, slate);
    v.box(sign * 7 - 2, 0, 1, sign * 7 + 2, 2, 3, slate);
    v.box(sign * 4 - 1, 1, 3, sign * 4 + 1, 7, 5, stone);
  }
  for (let y = 0; y <= 10; y++) {
    const r = 4 - Math.max(0, y - 8);
    v.box(-r, y, 4, r, y, 8, silver);
    if (y < 10) v.box(1 - r, y, 7, r - 1, y, 8, ink);
  }
  v.box(-4, 0, 8, 4, 0, 11, stone);
  v.box(-3, 1, 8, 3, 1, 10, slate);
  for (const [j, row] of ['01010', '11111', '11111', '01110', '00100'].entries()) {
    for (let i = 0; i < row.length; i++) if (row[i] === '1') v.dot(i - 2, 8 - j, 8, lime);
  }

  leaves(v, 0, 20, -5, 7, stone);
  leaves(v, -7, 19, -1, 5, silver);
  leaves(v, 7, 20, -2, 5, silver);
  leaves(v, -5, 21, 5, 5, stone);
  leaves(v, 4, 19, 5, 6, stone);
  leaves(v, 2, 25, 1, 8, silver);
  leaves(v, -5, 26, 0, 6, white);
  leaves(v, 2, 29, 3, 5, white);
  leaves(v, 7, 26, 0, 4, silver);
  leaves(v, -8, 23, 2, 4, silver);
  // Lanterns hanging from opposite limbs, visible from the entry path.
  for (const [x, z, low] of [[-10, 3, 9], [6, 9, 8], [10, -4, 10], [-4, -9, 11]]) {
    const end = x + sway;
    v.box(x, 16, z, x, 20, z, ink);
    v.box(Math.min(x, end), 16, z, Math.max(x, end), 16, z, ink);
    v.box(end, low + 3, z, end, 16, z, ink);
    v.box(end - 1, low + 3, z - 1, end + 1, low + 3, z + 1, coal);
    v.box(end - 1, low, z - 1, end + 1, low + 2, z + 1, lime);
    v.dot(end, low - 1, z, ink);
  }
}

function orchardTree(tint: number, clears: number, fruit: number, shape: number) {
  const v = new Volume();
  // A low stone planter stays in place while the sapling grows.
  v.disc(0, -1, 0, 6, coal);
  v.disc(0, 0, 0, 6.3, slate);
  v.disc(0, 1, 0, 6.3, silver);
  v.disc(0, 1, 0, 5.3, ink);
  for (const s of [-1, 1]) {
    v.box(-1, 0, s * 6, 1, 1, s * 6, tint);
    v.box(s * 6, 0, -1, s * 6, 1, 1, tint);
  }
  if (!clears) {
    v.box(-1, 2, 0, 0, 8, 1, stone);
    for (let i = 1; i <= 5; i++) {
      const wide = i > 1 && i < 5 ? 2 : 1;
      const low = 6 + Math.ceil(i * (shape === 1 ? .9 : .52));
      const high = 7 + Math.ceil(i * (shape === 2 ? .6 : 1));
      v.box(-i, low, -wide, -i, low + wide, wide, i === 5 ? white : silver);
      v.box(i, high, -wide, i, high + wide, wide, i === 5 ? white : tint);
    }
    return v;
  }

  const rise = Math.min(clears, 4) - 1;
  v.box(-1, 2, -1, 1, 11 + rise, 1, slate);
  v.box(-4, 6 + rise, -1, 4, 7 + rise, 1, stone);
  leaves(v, 0, 12 + rise, 0, 7, shape === 2 ? silver : stone);
  leaves(v, 0, 17 + rise, 0, 4, shape === 2 ? white : silver);
  if (shape === 1) leaves(v, 0, 20 + rise, 0, 3, white);
  if (shape === 2) leaves(v, -3, 16 + rise, -2, 3, stone);
  const tip = (shape === 1 ? 23 : 21) + rise;
  v.box(-1, tip, 0, 1, tip, 1, tint);
  // Attach each fruit to a face, starting at the two most visible corners.
  const sockets = [
    [5, 12, 5], [4, 17, 1], [0, 12, 7], [7, 12, 0],
    [-1, 17, 4], [-5, 12, 5], [5, 12, -5], [4, 17, -3],
    [-7, 12, 0], [0, 12, -7], [-4, 17, -2], [-5, 12, -5],
    [-3, 12, 7], [0, 17, -4], [7, 12, -3], [-7, 12, -3],
  ];
  for (const [x, level, z] of sockets.slice(0, fruit)) {
    const y = level + rise;
    const x0 = x < 0 ? x - 1 : x, z0 = z < 0 ? z - 1 : z;
    v.box(x0, y, z0, x0 + 1, y + 1, z0 + 1, gold);
    v.dot(x, y + 2, z, ink);
    v.dot(x0, y + 1, z0 + 1, white);
  }
  return v;
}

function furniture() {
  const lamp = new Volume(), bench = new Volume(), bed = new Volume(), flowers = new Volume();
  lamp.box(-1, -1, -1, 1, 1, 1, slate);
  lamp.box(0, 2, 0, 0, 7, 0, stone);
  lamp.box(-2, 7, -2, 2, 7, 2, ink);
  lamp.box(-1, 8, -1, 1, 11, 1, white);
  lamp.box(-2, 12, -2, 2, 12, 2, slate);
  lamp.box(-1, 13, -1, 1, 13, 1, silver);
  for (const x of [-5, 5]) {
    bench.box(x - 1, -1, -1, x + 1, 3, 1, coal);
    bench.box(x, 3, -2, x, 7, -2, slate);
  }
  bench.box(-7, 3, -2, 7, 4, 2, stone);
  bench.box(-7, 6, -2, 7, 7, -1, silver);
  bed.box(-5, -1, -2, 5, 1, 2, slate);
  bed.box(-5, 2, -2, 5, 2, 2, stone);
  bed.box(-4, 2, -1, 4, 2, 1, ink);
  for (const [x, z, h] of [[-3, 0, 5], [0, -1, 6], [3, 1, 4]]) {
    for (const v of [bed, flowers]) {
      const y = v === bed ? 3 : 0;
      v.box(x, y, z, x, h - 3 + y, z, slate);
      v.box(x, h - 3 + y, z, x + 1, h - 2 + y, z + 1, x ? silver : white);
    }
  }
  return { lamp, bench, bed, flowers };
}

// Looking out from the mother tree, a district's four paths read from
// left to right. Half steps sit in the gardens between districts.
const avenue = 26.4;
const facing = (i: number) => Math.PI / 4 - i * TAU / zones.length;
function radial(i: number, radius: number, right = 0): Point {
  const c = Math.cos(facing(i)), s = Math.sin(facing(i));
  return { x: right * c - radius * s, z: -right * s - radius * c, y: 0 };
}
const ponds = [2.5, 6.5, 10.5].map(i => radial(i, 18.4));

function gardenLand(): Terrain {
  // Each lobe of the shoreline cradles a raised garden. Keep every
  // travelling path on a single plane, including the outer gate walk.
  const align = (x: number) => Math.round(x / cell) * cell;
  function shore(x: number, z: number, r: number) {
    if (r < 27) {
      let nearest = Infinity;
      for (const p of ponds) nearest = Math.min(nearest, (x - p.x) ** 2 + (z - p.z) ** 2);
      return Math.min(38 - r, Math.sqrt(nearest) - 2.35);
    }
    return 40.1 - 1.55 * Math.cos(zones.length * Math.atan2(x, z)) +
      .5 * Math.sin(x * .82) + .56 * Math.cos(z * .83) - r;
  }
  const bank = (x: number, z: number) => {
    const u = align(x), v = align(z);
    return shore(u, v, Math.sqrt(u * u + v * v));
  };
  return {
    devices: [], crossings: [],
    height(x, z) {
      const u = align(x), v = align(z), r = Math.sqrt(u * u + v * v);
      const d = shore(u, v, r);
      if (d < 0) return -1;
      if (d < 1.1) return -.25;
      return r < 2.65 || r >= 32.25 ? .25 : 0;
    },
    waterDistance: bank,
    wet: (x, z) => bank(x, z) < 0,
  };
}

// Author in the arrival view's axes. Positive v is towards the player.
export const at = (u: number, v: number, y = 0): Point => ({
  x: (v + u) * Math.SQRT1_2, z: (v - u) * Math.SQRT1_2, y,
});

export function grove(book: Book) {
  const props: Prop[] = [], friends: Point[] = [];
  const plots: { tree: Point; landmark: Point; bonus: Point; arrival: Point; gates: Point[]; angle: number; height: number }[] = [];
  const land = gardenLand();
  const ground = (p: Point) => ({ ...p, y: land.height(p.x, p.z) });
  const place = (p: Point, model: Volume, shadow: number, solid = false, yaw = 0, mill = false) =>
    props.push({ p: ground(p), model, shadow, solid, yaw, mill });
  const { lamp, bench, bed, flowers } = furniture();
  const stops: Waypoint[] = [];
  const stop = (p: Point) => stops.push({ ...ground(p), size: 3 }) - 1;
  const node = (u: number, v: number) => stop(at(u, v));
  const start = node(0, 5.25), plaza = node(0, 3.2);
  const east = node(3.5, 0), north = node(0, -3.5), west = node(-3.5, 0);
  const ring: number[] = [];
  const se = node(2.86, 2.4), ne = node(2.85, -2.4);
  const sw = node(-2.86, 2.4), nw = node(-2.85, -2.4);
  const trails = [ring, [plaza, se, east, ne, north, nw, west, sw, plaza], [start, plaza]];
  const heart = animated(mother, breeze);
  heart.vents = [[-12, 22, 4, 'petal'], [9, 22, 6, 'petal']];
  place(at(0, 0), heart, 1.95, true, .48);
  place(at(-5.75, .45), cottage(), 1.28, true, 1.26);
  place(at(5.8, .25), bench, .8, true);
  place(at(5.4, -1.32), bed, .77);

  for (const side of [-1, 1]) {
    place(at(side * 2.13, 4.05), lamp, .34, true);
    place(at(side * 3.58, 4.4), bed, .67);
    place(at(side * 1.83, 6.74), flowers, .22);
    place(at(side * 2.47, -4.9), lamp, .34, true);
    place(at(side * 5.28, -3.42), flowers, .24);
  }
  // Two promenades and six spokes keep the short trips short. Each
  // interval on the broad outer walk is one comfortable sling.
  const inner = zones.map((_, i) => stop(radial(i, 11.1)));
  trails.push([...inner, inner[0]]);
  for (const [i, exit] of [north, ne, se, start, sw, nw].entries()) {
    trails.push([exit, inner[i * 2]]);
  }
  const gateRows: number[][] = [];
  const house = cottage();
  for (const [i, zone] of zones.entries()) {
    const angle = facing(i);
    const court = (x: number, forward: number) => ground(radial(i, avenue + forward, x));
    // Room to line up the four Story gates and the central Bonus portal.
    const arrival = stop(court(0, -1.2));
    ring.push(arrival, stop(radial(i + .5, avenue - 1.2)));
    trails.push([inner[i], stop(radial(i, 18.75)), arrival]);
    const gates = [court(-6.3, 3.45), court(-3.15, 4.25), court(3.15, 4.25), court(6.3, 3.45)];
    const bonus = court(0, 4.95);
    const row = [gates[0], gates[1], bonus, gates[2], gates[3]].map(stop);
    gateRows.push(row);
    trails.push(row, [row[1], arrival, row[3]], [arrival, row[2]]);

    // The skyline is behind the gates even when a tree is fully grown.
    // Leave the entire foreground open for cross-court shots.
    const landmark = court(-3.2, 8.55);
    place(landmark, building(i), 1.46, true, angle + .42, i === 0);
    const stats = tally(book, i * zoneSize, zoneSize);
    const plant = orchardTree(zone.rgb, stats.clear, stats.fruit, i % 3);
    const plot = court(2.9, 7.95);
    plots.push({ tree: plot, landmark, bonus, gates, arrival: stops[arrival], angle, height: plant.bake().top * voxel });
    place(plot, plant, .9, true, angle - .36);
    const rescued = storyFriends(book, i);
    for (let j = 0; j < rescued; j++) {
      friends.push(court([1.3, 4.5, 2.15, 3.66][j], [7.55, 7.65, 6.47, 6.47][j]));
    }

    const trees = [tree(i), tree(i, 1), tree(i, 2)];
    place(court(-7.24, 6.81), trees[0], .77, true, angle);
    place(court(-6.32, 9.36), trees[1], .77, true, angle + .58);
    place(court(6.32, 9.36), trees[2], .77, true, angle - .42);
    place(court(.62, 10.52), trees[i % 3], .77, true, angle + .92);
    place(court(6.08, 6.43), lamp, .34, true, angle);
    place(court(-5.82, 5.18), flowers, .24, false, angle);
    place(court(4.27, -2.67), flowers, .24, false, angle);
    place(court(-4.46, -2.86), bed, .67, false, angle);

    // Between the spokes, a recurring sequence of cottage, copse,
    // pond and overlook gives each turn of the ring a local landmark.
    const nook = (x: number, radius: number) => radial(i + .5, radius, x);
    const yaw = facing(i + .5);
    place(radial(i, 14.65, 2), waypost(i), .65, true, angle + .4);
    if (i % 4 === 0) {
      place(nook(-.36, 18.8), house, 1.28, true, yaw + .54);
      place(nook(1.86, 20.54), trees[1], .77, true, yaw);
      place(nook(-1.74, 16.63), bed, .67, false, yaw);
    } else if (i % 4 === 1) {
      place(nook(-1.2, 16.74), trees[0], .77, true, yaw);
      place(nook(1.35, 18.41), trees[2], .77, true, yaw + .34);
      place(nook(-1.34, 20.51), trees[1], .77, true, yaw);
    } else if (i % 4 === 2) {
      place(nook(.12, 22.82), bench, .8, true, yaw);
      place(nook(-2.24, 21.76), flowers, .22, false, yaw);
      place(nook(2.1, 14.91), flowers, .22, false, yaw);
    } else {
      place(nook(.1, 19.3), bench, .8, true, yaw);
      place(nook(-1.86, 19.67), lamp, .34, true, yaw);
      place(nook(1.89, 20.8), trees[0], .77, true, yaw);
      place(nook(-.4, 17.33), bed, .67, false, yaw);
    }
    place(nook(.04, 13.71), flowers, .22, false, yaw);
    if (i % 4 !== 2) place(nook(-.68, 22.56), flowers, .22, false, yaw);
  }
  ring.push(ring[0]);
  for (const [i, row] of gateRows.entries()) {
    trails.push([row[4], gateRows[(i + 1) % zones.length][0]]);
  }
  const course: Course = {
    name: 'Home Orchard', world: 44, par: 0, goal: 'flag', lesson: '', stops, trails,
    cache: at(0, 4), gems: [],
  };
  const water: Point[] = ponds.flatMap(p => [-1, 0, 1].map(d => ({ x: p.x + d, z: p.z + d * .6, y: -1 })));
  for (let i = 0; i < 156; i++) {
    const angle = i * TAU / 156, r = 41.8 + Math.sin(i * 7.8);
    const p = at(r * Math.cos(angle), r * Math.sin(angle), -1);
    if (land.waterDistance(p.x, p.z) < -.65) water.push(p);
  }
  return { course, land, props, plots, friends, water };
}
