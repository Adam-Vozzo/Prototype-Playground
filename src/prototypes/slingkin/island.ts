import { campaign, journey, type Course, type Point, type Waypoint } from './course';
import { at } from './grove';
import { routes, type Book } from './progress';
import { animated, breeze, tree, waypost } from './scenery';
import type { Prop } from './setting';
import { random, TAU } from './stack';
import { cell, type Terrain } from './terrain';
import { Volume } from './volume';
import { zones } from './zones';

const paths = routes(campaign, journey.length);
const doors = [
  [-7.15, -7.6], [-2.48, -9], [2.48, -9], [7.15, -7.6],
  [9.4, -2.65], [9.4, 2.65], [7.15, 7.6], [2.48, 9],
  [-2.48, 9], [-7.15, 7.6], [-9.4, 2.65], [-9.4, -2.65],
];

function islandLand(zone: number): Terrain {
  // Different bays and headlands at each stop. The lowest tide line
  // still leaves room for the entire promenade and its stone thresholds.
  const headlands = 4 + zone % 5, phase = zone * 2.4;
  const bank = (x: number, z: number) => {
    const u = Math.round(x / cell) * cell, v = Math.round(z / cell) * cell;
    const r = Math.sqrt(u * u + v * v);
    const a = Math.atan2(v, u);
    const edge = 13.48 + .77 * Math.cos(a * headlands + phase)
      + .48 * Math.sin(a * 11 - phase) + .25 * Math.cos(a * 17 + phase);
    return Math.max(12.68, edge) - r;
  };
  return {
    devices: [], crossings: [],
    height(x, z) {
      const d = bank(x, z);
      return d < 0 ? -1 : d < .65 ? -.25 : 0;
    },
    waterDistance: bank,
    wet: (x, z) => bank(x, z) < 0,
  };
}

function flowers(tint: number) {
  return animated((v, bend) => {
    for (const [x, y, z] of [[-3, 3, 1], [0, 5, 0], [3, 2, -1]]) {
      v.box(x, -1, z, x, y - 1, z, 0x747474);
      v.dot(x + bend, y - 1, z, 0x747474);
      v.box(x + bend, y, z, x + bend + 1, y + 1, z + 1, x ? 0xdddddd : tint);
    }
  }, breeze);
}

// Low lanterns mark the near shore without obscuring the front row.
function beacon(tint: number) {
  const v = new Volume();
  v.box(-3, -2, -3, 3, 0, 3, 0x292929);
  v.box(-2, 1, -2, 2, 2, 2, 0x878787);
  v.box(-1, 3, -1, 1, 5, 1, tint);
  v.dot(0, 4, 1, 0xffffff);
  v.box(-2, 6, -2, 2, 6, 2, 0x555555);
  v.box(-1, 7, -1, 1, 7, 1, 0xaaaaaa);
  return v;
}

export function bonusIsland(zone: number, book: Book) {
  const land = islandLand(zone), region = zones[zone];
  const arrival = at(0, 4.1), home = at(0, 0);
  const gates = doors.map(([x, y]) => at(x, y));
  const stops: Waypoint[] = [];
  const stop = (p: Point) => stops.push({ ...p, size: 3 }) - 1;
  const start = stop(arrival), center = stop(home);
  const ring = gates.map(stop);
  const trails = [[...ring, ring[0]]];
  // The central arch opens onto four forked avenues. The corners get
  // intermediate landings too, so no connection needs a maximum pull.
  const forks = [stop(at(0, -3.6)), stop(at(3.6, 0)), start, stop(at(-3.6, 0))];
  for (const [i, fork] of forks.entries()) {
    const [u, v] = doors[i * 3];
    const corner = stop(at(u / 2, v / 2));
    trails.push([center, corner, ring[i * 3]], [center, fork], [ring[i * 3 + 1], fork, ring[i * 3 + 2]]);
  }
  const course: Course = {
    name: region.name + ' Island', world: zone * 4, par: 0, goal: 'flag', lesson: '',
    stops, trails, cache: home, gems: [],
  };

  const props: Prop[] = [], friends: Point[] = [], water: Point[] = [];
  const place = (x: number, y: number, model: Prop['model'], shadow: number, turn = 0, solid = false) => {
    const p = at(x, y);
    p.y = land.height(p.x, p.z);
    props.push({ p, model, shadow, solid, yaw: Math.PI / 4 + turn });
  };
  const rand = random(714 + zone * 49);
  const trees = [tree(zone), tree(zone, 1), tree(zone, 2)];
  const bloom = flowers(region.rgb), lamp = beacon(region.rgb);
  // Everything solid is beyond the outer ring. Keep tall silhouettes
  // on the far bank and a low, open beach in front of the player.
  place(0, -11.22, waypost(zone), .75, .32, true);
  for (const side of [-1, 1]) {
    for (const [x, y] of [[4.87, -10.24], [9.28, -7.48], [11.75, -.1]]) {
      const species = trees[Math.floor(rand() * trees.length)];
      place(side * x, y + .25 * (rand() - .5), species, .75, rand() - .5, true);
    }
    place(side * 10.32, 5.35, lamp, .45, side * .4, true);
    place(side * 9.18, 6.61, bloom, .25, -side * .8);
    place(side * 1.28, 11.26, bloom, .25, side * .64);
    place(side * 6.62, .1, bloom, .25, side * .5);
    place(side * 4.28, -6.34, bloom, .25, -side * .34);
    place(side * 4.72, 6.06, bloom, .25, side * .36);
  }
  // Each rescued neighbour waits just beside their own numbered door.
  for (const [i, id] of paths.chapter(zone, true).entries()) {
    if (!book[id]?.rescued) continue;
    const [x, y] = doors[i];
    // Keep the far shore's pair in front of the two trees behind them.
    const beside = x + Math.sign(x) * (Math.abs(x) < 3 ? 1.68 : -1.68);
    friends.push(at(beside, y === -9 ? y : y - .42));
  }
  for (let i = 0; i < 56; i++) {
    const angle = i * TAU / 56, r = 14.6 + rand() * 1.58;
    const p = at(Math.cos(angle) * r, Math.sin(angle) * r, -1);
    if (land.waterDistance(p.x, p.z) < -.54) water.push(p);
  }
  return { course, land, props, friends, water, arrival, home, gates, zone };
}
