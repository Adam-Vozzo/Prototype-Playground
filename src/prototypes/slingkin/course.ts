import { designBonuses } from './bonus.ts';
import { designStory } from './story.ts';

export type Point = { x: number; y: number; z: number };
export type Pad = 'spring' | 'ice' | 'fan' | 'bank' | 'portal' | 'brake' | 'thorn';
export type Waypoint = Point & { size: number; kind?: Pad; to?: number };
export type Goal = 'flag' | 'gems' | 'friend' | 'relay' | 'all';
export type Course = {
  name: string;
  bonus?: boolean;
  world: number;
  par: number;
  goal: Goal;
  lesson: string;
  stops: Waypoint[]; // First is the tee, last is the flag.
  trails: number[][]; // Ordered stop indices for each branch of the road.
  cache: Point;
  gems: Point[];
};

function waypoint(x: number, y: number, z: number, size: number, kind?: Pad): Waypoint {
  return { x, y, z, size, kind };
}

// A number puts a gem over a waypoint. A pair suspends it high along a jump.
type Gem = number | [from: number, to: number];

function hole(world: number, name: string, par: number, lesson: string,
  stops: Waypoint[], gems: [Gem, Gem, Gem],
  friend: [number, number, number], trails = [stops.map((_, i) => i)]): Course {
  return {
    world, name, par, stops, trails, goal: 'flag', lesson,
    cache: { x: friend[0], y: friend[1] + .5, z: friend[2] },
    gems: gems.map(gem => {
      if (typeof gem === 'number') {
        const { x, y, z } = stops[gem];
        return { x, y: y + 1.05, z };
      }
      const a = stops[gem[0]], b = stops[gem[1]];
      const rise = a.kind === 'spring' ? 6.15 : 3.35;
      return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 + rise, z: (a.z + b.z) / 2 };
    }),
  };
}

const opening: Record<number, Course> = {
  // Shardwood. Follow the mill road or cross the bridge from the rescue path.
  0: hole(0, 'First Flight', 5, 'Pull away from the first gem. Aim just past the stream.', [
    waypoint(0, 0, 0, 5.4),
    waypoint(0, 0.8, -8.6, 4.2),
    waypoint(3.5, 1.1, -14.9, 4),
    waypoint(11.6, 1.6, -13.9, 4),
    waypoint(15.1, 2.25, -20.6, 4),
    waypoint(13.65, 2.7, -27.8, 4.9),
  ], [1, 3, [4, 5]], [8.6, 1.05, -0.25]),
  1: hole(0, 'Cloverleaf', 8, 'Turn the view at the bend to see the next clearing.', [
    waypoint(0, 0, 0, 4.9),
    waypoint(1.35, 0.45, -8.15, 4),
    waypoint(4.4, 1, -14.4, 4),
    waypoint(11, 0.5, -10.4, 4),
    waypoint(10.45, -0.6, -3, 4),
    waypoint(15.1, -0.2, 2.1, 3.8),
    waypoint(21.2, 0.6, -3.25, 3.8),
    waypoint(19.1, 1.3, -10.6, 3.8),
    waypoint(26.1, 1.5, -16.9, 4.5),
  ], [2, 4, 7], [27, 0.45, -6.4]),

  // Glassworks. A long rebound carries the sprout between observatories.
  16: hole(4, 'Spring Thaw', 5, 'Aim through the spring at the far bank for a long bounce.', [
    waypoint(0, 0, 0, 5),
    waypoint(5.9, 0, -5.9, 4, 'spring'),
    waypoint(15.8, 0.6, -15.8, 4.4),
    waypoint(22, 1.3, -20, 4),
    waypoint(21, 0.5, -27.8, 4),
    waypoint(14.8, 1.2, -33.1, 4),
    waypoint(7.4, 1.8, -36.7, 4.7),
  ], [[1, 2], 3, [4, 5]], [14, 0.95, -23]),
  17: hole(4, 'Icebreaker', 6, 'Check the end of the bounce before you release.', [
    waypoint(-7.1, 0, -4.2, 4.6),
    waypoint(0, 1.2, -8.1, 3.9),
    waypoint(4, 2.2, -14.7, 3.9),
    waypoint(11.95, 1.6, -14.7, 3.8, 'spring'),
    waypoint(25.65, 2.95, -14.7, 4),
    waypoint(31.5, 3.75, -19.7, 4),
    waypoint(27.9, 4.65, -26.5, 4),
    waypoint(21.65, 4.95, -31.3, 4.5),
  ], [2, [3, 4], 6], [25, 3.4, -22.6]),
  // Take the high road for gems or the low spring for a shortcut.
  18: hole(4, 'Snowbridge', 7, 'The high road holds the gems. The lower spring cuts the bend.', [
    waypoint(0, 0, 0, 4.7),
    waypoint(0, 0.9, -8.4, 3.7),
    waypoint(3, 1.45, -15.65, 3.7),
    waypoint(8.2, 0.8, -21.25, 3.7),
    waypoint(16.25, 1.7, -22.7, 3.7),
    waypoint(23.4, 2.3, -25.8, 3.7),
    waypoint(29.1, 3.3, -20, 3.7),
    waypoint(29.2, 1.2, -4.2, 3.7),
    waypoint(22.4, -0.45, 2.24, 4.1),
    waypoint(8, 0, 0.8, 3.8, 'spring'),
    waypoint(27.1, 2.5, -12.2, 4.5),
  ], [1, 3, [5, 6]], [14, 0.6, -15.8], [
    [0, 1, 2, 3, 4, 5, 6, 10],
    [0, 9, 8, 7, 10],
  ]),
  19: hole(4, 'Double Drift', 4, 'Aim through both spring centres to take the double bounce.', [
    waypoint(-3.5, 0, -9.5, 4.8),
    waypoint(3, 0, -6.5, 4),
    waypoint(6.4, -0.7, -13.8, 4.1, 'spring'),
    waypoint(12.26, 0.6, -26.4, 4.1, 'spring'),
    waypoint(18.15, 2, -39.02, 4.2),
    waypoint(25.53, 1.5, -35.29, 4),
    waypoint(27.58, 0.9, -27.16, 4.4),
  ], [[2, 3], [3, 4], 5], [17.89, 1.1, -30.49]),

  // The Kilns. Longer climbs, sharper corners and crossing launch paths.
  34: hole(8, 'Crossfire', 5, 'Two paths cross at the spring. Follow the gems uphill.', [
    waypoint(0, 0, 0, 4.6),
    waypoint(0, 0.85, -8.2, 3.7),
    waypoint(6, 1.25, -13.5, 3.7),
    waypoint(14, 2.1, -13.5, 4, 'spring'),
    waypoint(28.5, 2, -13.5, 3.8),
    waypoint(28.5, 2.85, -21.9, 3.8),
    waypoint(22, 4.2, -27, 3.8),
    waypoint(14, 5.1, -27, 3.8),
    waypoint(14, 1, -5.5, 3.8),
    waypoint(7.5, 0.45, -1.8, 3.8),
    waypoint(29, 4.05, -30, 4.3),
  ], [9, 3, 7], [15, 3.6, -35.2], [
    [0, 9, 8, 3, 7, 6, 10],
    [0, 1, 2, 3, 4, 5, 10],
  ]),
};

// A route is drawn on a compass rose. Digits are keypad headings (8 north,
// 6 east). Spaces end phrases at the three gems and finally the beacon.
// + / - accent a climb or drop, * marks a thorn gate, ! a honey landing.
// A single pull can then traverse any number of launchers. = carries the
// bearing by spring, ~ slides, ^ lifts, > banks and @ warps on a new heading.
// A capital A marks a summit lift, a longer crossing to a higher terrace.
type Plan = [heading: number, name: string, goal: Goal, route: string, lesson: string];

const roads: Record<number, Plan> = {
  48: [180, 'First Frost', 'flag', '8~ 6 38 976', 'Ice carries you past the landing. Watch where the slide stops.'],
  64: [120, 'First Updraft', 'flag', '8^6 9 87 478', 'Land on the fan. Its arrow points across the gap.'],
  80: [60, 'Tuning Fork', 'flag', '8>6 6 99 747~', 'Hit a brass bank to bounce in the direction of its arrow.'],
  96: [0, 'First Light', 'flag', '8@6 98 77 48>77', 'Jump into a violet door to cross the gap in an instant.'],
  112: [300, 'Honey Trap', 'flag', '8! 96 38 77^4>14~', 'Honey shortens your next jump. Aim for the near bank.'],
  128: [240, 'Castaway', 'friend', '88~ 66 332~ 4^2A1', 'Cross the garden to find your friend and take the two lifts home.'],
  144: [180, 'Opening Bell', 'relay', '8>6 93 6@8 7479>6^8', 'Catch gem two before taking the door to gem three.'],
  161: [90, 'Crucible', 'friend', '87* 18+^7 96* 38>4A7=4', 'Cross both thorn gates and take the last bank to the high spring.'],
  176: [60, 'Fallen Apples', 'friend', '89- 3~ 6+7! 8^9A6>3=224^1', 'Rescue your friend before the downhill slide.'],
  191: [330, 'Home at Last', 'all', '87*= 86!6A3 96@6>2 33~14*7A1>1=A3^6', 'Rescue your friend after the ice, then ride five launches up to the mother tree.'],
};

const compass = '89632147';
const devices: Record<string, Pad> = {
  '=': 'spring', '~': 'ice', '^': 'fan', A: 'fan', '>': 'bank', '@': 'portal',
};
const separation = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z);

function rotate(course: Course, radians: number) {
  const c = Math.cos(radians), s = Math.sin(radians);
  for (const p of [...course.stops, ...course.gems, course.cache]) {
    [p.x, p.z] = [p.x * c - p.z * s, p.z * c + p.x * s];
  }
}

// Pick an outside bend for the rescue. Both adjacent plateaus are reachable
// so players can rejoin downstream instead of repeating their last shot.
function hideFriend(stops: Waypoint[], seed: number): Point {
  let best = -Infinity, friend!: Point;
  for (let i = 2; i < stops.length - 1; i++) {
    const a = stops[i - 1], b = stops[i];
    if (a.kind || b.kind) continue;
    const length = separation(a, b);
    for (const side of [-1, 1]) {
      const bow = side * (5.5 + .95 * Math.cos(seed + i));
      const p = {
        x: (a.x + b.x) / 2 - bow * (b.z - a.z) / length,
        z: (a.z + b.z) / 2 + bow * (b.x - a.x) / length,
        y: (a.y + b.y + 1) / 2,
      };
      const clear = Math.min(...stops.filter(q => q !== a && q !== b).map(q => separation(p, q)));
      const score = Math.min(12, clear) + Math.cos(i * 3 + seed) * 1.2 + side * .2;
      if (score > best) { best = score; friend = p; }
    }
  }
  if (!friend) throw new Error('No room for a rescue in level ' + (seed + 1));
  return friend;
}

function road(world: number, id: number, [heading, name, goal, route, lesson]: Plan): Course {
  const stops = [waypoint(0, 0, 0, 4.7)];
  const thorns: number[] = [], gems: Point[] = [];
  const phrases = route.split(' ');
  const rescue = goal === 'all' || goal === 'friend';
  let par = rescue ? 1 : 0;
  let angle = 0;
  const step = (d: string, length: number, rise: number, size = 3.95) => {
    const a = stops.at(-1)!;
    if (d) angle = compass.indexOf(d) * Math.PI / 4;
    stops.push(waypoint(a.x + length * Math.sin(angle), a.y + rise, a.z - length * Math.cos(angle), size));
  };
  for (const [part, phrase] of phrases.entries()) {
    for (let i = 0; i < phrase.length;) {
      par++;
      const digit = phrase[i++];
      const sticky = stops.at(-1)!.kind === 'brake';
      const climb = phrase[i] === '+' ? 1 : phrase[i] === '-' ? -1 : 0;
      if (climb) i++;
      const beat = id * 2.17 + par * 1.23;
      const grade = climb ? 1.5 * climb : Math.sin(beat * .56) * .85 + .1;
      const distance = (sticky ? 4.8 : 7.58) + Math.cos(beat) * (sticky ? .34 : .83) - climb * .4;
      step(digit, distance, grade);
      while (i < phrase.length && !compass.includes(phrase[i])) {
        const op = phrase[i++], pad = stops.at(-1)!;
        if (op === '*') { thorns.push(stops.length - 1); continue; }
        if (op === '!') { pad.kind = 'brake'; continue; }
        pad.kind = devices[op];
        if (op === '=') step('', 14.4, 0);
        if (op === '~') step('', 5.4, 0);
        if (op === '^') step(phrase[i++], 15.2, 2.6, 4.2);
        if (op === 'A') step(phrase[i++], 19, 5.1, 4.2);
        if (op === '>') step(phrase[i++], 9.3, -.25);
        if (op === '@') step(phrase[i++], 17.6, -1.4, 4.1);
      }
    }
    if (part === 3) break;
    const end = stops.at(-1)!, launch = stops.at(-2)!;
    const lift = launch.kind === 'spring' ? 6.55 : launch.kind === 'fan' ? 9.06 : launch.kind === 'bank' ? 3.45 : 0;
    gems.push(lift ? {
      x: (launch.x + end.x) / 2, y: (launch.y + end.y) / 2 + lift, z: (launch.z + end.z) / 2,
    } : { x: end.x, y: end.y + 1.05, z: end.z });
  }
  const cache = hideFriend(stops, id);
  // Device paint and contact share this radius. Shrink aiming targets
  // as earlier skills return and give late thorn gates broader shoulders.
  const pressure = Math.max(0, Math.floor(world / 4) - 3) / 8;
  for (const pad of stops) if (pad.kind && pad.kind !== 'brake') pad.size *= 1 - pressure * .18;
  const path = stops.map((_, i) => i);
  const trails = [path];
  // Mark traversable cuts across switchbacks. The long way still offers
  // collectibles. Both routes share a final approach to the flag.
  for (let i = 1; i < path.length - 3; i++) {
    if (stops[i].kind) continue;
    for (let k = Math.min(i + 7, path.length - 2); k > i + 1; k--) {
      if (stops[k].kind || separation(stops[i], stops[k]) > 9.1 || stops[k].y > stops[i].y + 1) continue;
      trails.push([...path.slice(0, i + 1), ...path.slice(k)]);
      i = k;
      break;
    }
  }
  // The gate's two teeth flank the intended landing, leaving a clear
  // centre line. These off-road hazards are not links in the path graph.
  const flag = stops.pop()!;
  flag.size = 4.65;
  for (const index of thorns) {
    const a = stops[index - 1], b = stops[index];
    const scale = 3.45 / separation(a, b);
    for (const sign of [-1, 1]) {
      const x = b.x + sign * scale * (b.z - a.z), z = b.z - sign * scale * (b.x - a.x);
      const tooth = waypoint(x, b.y, z, 3.4 + pressure * .7, 'thorn');
      if ([...stops, cache, flag].every(p => separation(p, tooth) > 3.17)) stops.push(tooth);
    }
  }
  for (const trail of trails) trail[trail.length - 1] = stops.length;
  const last = stops[path.at(-2)!];
  if (last.kind && ['bank', 'fan', 'portal'].includes(last.kind)) last.to = stops.length;
  stops.push(flag);
  const course = { world, name, stops, par, trails, cache, gems, goal, lesson };
  rotate(course, heading * Math.PI / 180 - Math.atan2(flag.x, -flag.z));
  return course;
}

// Secondary lines use a local frame facing from the fork to the rejoin.
// The first two numbers are indices along the main trail, with -1 for the
// flag. A plain ridge needs another pull. A pad preserves its own mechanics.
// A straight spring or ice cut is measured backwards from the far landing.
type Line = [kind: 'ridge' | 'fan' | 'bank' | 'portal' | 'spring' | 'ice',
  forward: number, sideways: number, rise: number] | ['spring' | 'ice'];
type Fork = [from: number, to: number, entry: Line, chain?: Line];
const forks: Record<string, Fork> = {
  Cloverleaf: [0, 5, ['ridge', 7.5, 2, -1.6]],
  'Spring Thaw': [3, -1, ['spring']],
  Icebreaker: [2, -1, ['spring', 8.88, 0, .75]],
  'First Frost': [3, 7, ['ice']],
  'First Updraft': [2, 6, ['fan', 7, -3, -1.9]],
  'Tuning Fork': [2, 7, ['bank', 7.5, 2, -.5]],
  'First Light': [2, 6, ['portal', 7, -3, -.5]],
  'Honey Trap': [1, 6, ['fan', 3, -4.5, .4]],
  Castaway: [1, 4, ['ice', 9, 0, .3]],
  'Opening Bell': [6, 10, ['portal', 4.5, 6, -.5]],
  Crucible: [2, 7, ['fan', 7.5, -1, .4]],
  'Fallen Apples': [11, -1, ['fan', 5, 6, -.5], ['bank', 22, 4, 3.25]],
  'Home at Last': [3, 6, ['bank', 6, -4, .25]],
};

function addFork(course: Course) {
  const { stops, trails, name, world } = course;
  const fork = forks[name];
  if (!fork) return;
  const [from, to, entry, chain] = fork;
  const path = trails[0], a = stops[path[from]], b = stops[path.at(to)!];
  const distance = separation(a, b), u = (b.x - a.x) / distance, v = (b.z - a.z) / distance;
  const size = world < 12 ? 3.3 : world < 20 ? 2.95 : world < 36 ? 2.7 : 2.55;
  function site([kind, forward = distance - (kind === 'ice' ? 5.4 : 14.4), side = 0, rise = b.y - a.y]: Line) {
    const x = a.x + forward * u - side * v, z = a.z + forward * v + side * u;
    return kind === 'ridge' ? waypoint(x, a.y + rise, z, 3.95) : waypoint(x, a.y + rise, z, size, kind);
  }
  const lane = [site(entry)];
  if (chain) lane.push(site(chain));
  const gate = (name === 'Crucible' ? [-1, 1] : []).map(sign => {
    const p = lane[0], r = sign * 3.34 / separation(p, a);
    return waypoint(p.x - r * (p.z - a.z), p.y, p.z + r * (p.x - a.x), 3.6, 'thorn');
  });

  // Keep the start, every existing pad index and the flag-at-end contract.
  // Relink any original launcher that used the flag as an implicit exit.
  const former = stops.length - 1, flag = former + lane.length + gate.length;
  const last = path.at(-2)!;
  if (['bank', 'portal', 'fan'].includes(stops[last].kind ?? '')) stops[last].to = flag;
  for (const trail of trails) trail[trail.length - 1] = flag;
  const out = lane.at(-1)!;
  if (out.kind === 'bank' || out.kind === 'fan' || out.kind === 'portal') out.to = path.at(to)!;
  stops.splice(former, 0, ...lane, ...gate);
  trails.push([...path.slice(0, from + 1), ...lane.map((_, i) => former + i), ...path.slice(to)]);
}

// Keep stable save ids even where the story and bonus paths interleave.
export const courses: Course[] = [];
rotate(opening[19], 42 * Math.PI / 180);
for (const [key, course] of Object.entries(opening)) courses[Number(key)] = course;
for (const [key, plan] of Object.entries(roads)) {
  const id = Number(key);
  courses[id] = road(Math.floor(id / 4), id, plan);
}
courses.forEach(addFork);

// Four deliberately paced stages per chapter. Keep these separate from
// atlas order so a player can jump into any bonus challenge and return.
export const campaign: number[] = [
  0, 1, 4, 8,           // Shardwood
  16, 17, 18, 19,       // Glassworks
  34, 36, 37, 41,       // The Kilns
  48, 49, 53, 57,       // Rimewater
  64, 66, 68, 69,       // Kite Cliffs
  80, 82, 84, 87,       // Bellfoundry
  96, 101, 102, 107,    // Starwell
  112, 113, 122, 127,   // Honeyfen
  128, 134, 141, 143,   // Tidegarden
  144, 147, 152, 159,   // Night Market
  161, 165, 168, 175,   // Ash Crater
  176, 180, 184, 191,   // The Last Orchard
];

designStory(courses, campaign);
designBonuses(courses, campaign);

export const journey = courses;
