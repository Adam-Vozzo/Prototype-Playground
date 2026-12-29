import {
  observe,
  opportunities,
  canOfferCable,
  foundations,
  fromSave,
  note,
  opening,
  places,
  record,
  storySite,
  type Opening,
  type Place,
  type Job,
  type Route,
} from './echo.ts';
import {
  settle,
  type Home,
  type Project,
  recipes,
  nextProject,
  chooseWork,
  needs,
  night,
  possible,
  completeProject,
  energyMax,
  mealRange,
  remember,
} from './livelihood.ts';
import { biome, riverZ, radius, across, rng, type Biome } from './geography.ts';
import type { Cue } from './sound.ts';
import type { FieldWork } from './hero.ts';
import { fieldAction, gestureTimes } from './field-actions.ts';
import {
  stations,
  districts,
  gates,
  roads,
  has,
  onRoad,
  convoySeconds,
  completeRun,
  traffic,
  medals,
  pages,
  type Roads,
} from './roads.ts';
import { climate, seasonOf, seasonAt } from './seasons.ts';
import {
  farmstead,
  planChore,
  updateFarm,
  finishChore,
  cropReady,
  canPlant,
  canCook,
  berryYield,
  reserves,
  type Farm,
  type Chore,
} from './winter.ts';
import { groveSave, harvestTree, species, treeCount, stock, treeAt } from './groves.ts';
import { clearFences, nearRail, rails } from './fences.ts';

export const realms = ['frost', 'fen', 'crag'] as const;
export type Realm = (typeof realms)[number];
export const supplies = ['wool', 'flax', 'wax', 'wood', 'flint', 'berries'] as const;
export type Supply = (typeof supplies)[number];
export type Kind = 'home' | Supply | Realm | 'tower' | 'cairn' | 'story';
export type Point = { x: number; z: number };
export type Site = Point & {
  id: number;
  place?: Place;
  kind: Kind;
  area: Biome;
  size: number;
  obstacle: number;
  reach: number;
};
export const names = { vale: 'Birch Vale', frost: 'Frostfell', fen: 'Reed Marsh', crag: 'Red Crags' };
export const gear: Record<
  Realm,
  {
    name: string;
    need: [Supply, number][];
    lock: string;
    place: string;
    part: string;
    verb: string;
    perk: string;
  }
> = {
  frost: {
    name: 'Wool coat',
    need: [
      ['wool', 3],
      ['flax', 2],
    ],
    lock: 'Too cold without a coat',
    place: 'Ice chapel',
    part: 'Silver clapper',
    verb: 'Break the ice',
    perk: 'The coat keeps out the cold.',
  },
  fen: {
    name: 'Waxed boots',
    need: [
      ['wax', 2],
      ['flax', 3],
    ],
    lock: 'Deep mud needs waxed boots',
    place: 'Old ferry',
    part: 'Bell rope',
    verb: 'Untie the rope',
    perk: 'The boots let you cross the bog.',
  },
  crag: {
    name: 'Climbing picks',
    need: [
      ['flint', 3],
      ['wood', 2],
    ],
    lock: 'Loose rock needs climbing picks',
    place: 'Copper mine',
    part: 'Copper rim',
    verb: 'Mine copper',
    perk: 'The picks grip the red cliffs.',
  },
};
export const label: Record<Kind, string> = {
  wood: 'Timber',
  flint: 'Flint',
  flax: 'Flax',
  wool: 'Wool',
  wax: 'Beeswax',
  berries: 'Berries',
  home: 'Homestead',
  story: 'Trail',
  tower: 'Bell tower',
  cairn: 'Stone cairn',
  frost: 'Ice chapel',
  fen: 'Old ferry',
  crag: 'Copper mine',
};
export const verbs: Record<Kind, string> = {
  wood: 'Cut wood',
  flint: 'Mine flint',
  flax: 'Pick flax',
  wool: 'Shear sheep',
  wax: 'Get wax',
  berries: 'Pick berries',
  home: 'Return home',
  story: 'Follow trail',
  tower: 'Mend bell',
  cairn: 'Search cairn',
  frost: 'Break ice',
  fen: 'Get rope',
  crag: 'Mine copper',
};
export const isRealm = (s: string): s is Realm => realms.includes(s as Realm);
export const isSupply = (s: string): s is Supply => supplies.includes(s as Supply);
export const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z);
const { PI, sin, cos, atan2, min, max, round, floor } = Math;
export const workTime: Record<FieldWork, number> = { chop: 0.82, mine: 0.9, craft: 0.65, gather: 0.75 };
export function populate(seed: number, story = false) {
  const list: Site[] = [],
    random = rng(seed);
  function add(kind: Kind, x: number, z: number, size = 1) {
    const obstacle =
      kind === 'tower'
        ? 1.95
        : isRealm(kind)
          ? 1.08
          : kind === 'wood'
            ? 0.56
            : kind === 'wool'
              ? 0.57
              : kind === 'flint'
                ? 0.78
                : kind === 'wax'
                  ? 0.57
                  : kind === 'cairn'
                    ? 0.56
                    : 0.27;
    const reach =
      kind === 'tower'
        ? 2.12
        : isRealm(kind)
          ? 1.36
          : kind === 'wood'
            ? 1.17
            : kind === 'flint'
              ? 1.21
              : kind === 'wool'
                ? 0.88
                : 0.81;
    list.push({ kind, x, z, area: biome(x, z), size, obstacle, reach, id: list.length });
  }
  if (story) {
    add('tower', -8, 69, 1.55);
    add('frost', 12 + round(14 * random()), -117, 1.72);
    list[1].reach = 2.14;
    list[1].obstacle = 1.82;
    add('fen', -119, -22, 1.6);
    add('crag', 109, -35, 1.65);
    list[2].reach = 1.52;
    list[3].reach = 1.38;
    for (const k of Object.keys(places) as Place[])
      if (places[k][3] !== 'station') list.push(storySite(k, list.length));
    for (const [x, z] of [
      [-6.1, 96],
      [-10, 92],
      [8.9, 92],
      [6.8, 98],
      [-8.5, 109],
      [10, 106],
      [-15, 82],
      [17, 80],
      [-16, 63],
      [22, 51],
    ])
      add('wood', x, z, 1.11);
    for (const [x, z] of [
      [-3.9, 98.15],
      [3.8, 94],
      [-35, 91],
      [-37, 87],
      [-40, 89],
      [13, 64],
      [-30, 76],
      [-23, 98],
      [35, 73],
    ])
      add('flax', x, z);
    for (const [x, z] of [
      [23, 92],
      [29, 103],
      [33, 107],
      [-29, 67],
      [-12, -24],
      [33, -17],
    ])
      add('flint', x, z);
    for (const [x, z] of [
      [-14, 58],
      [20, -31],
      [-18, -39],
      [6, 82],
      [-35, 49],
    ])
      add('wax', x, z);
    for (const [x, z] of [
      [-4, 89],
      [23, 74],
      [-19, 51],
      [31, -11],
      [-12, -37],
      [16, 32],
      [-27, 100],
    ])
      add('berries', x, z);
    const buildings = foundations();
    const vacant = (x: number, z: number, d: number) =>
      !buildings.some((p) => (x - p.x) ** 2 + (z - p.z) ** 2 < (p.obstacle + 2) ** 2) &&
      !list.some(
        (p) => (p.x - x) ** 2 + (p.z - z) ** 2 < Math.max(d, p.kind === 'story' ? 4 : p.obstacle + 2.1) ** 2,
      );
    const allow = (x: number, z: number) => {
      if (Math.hypot(x, z) > radius - 4 || Math.abs(z - riverZ(x)) < 15) return false;
      if (z > 0 && z < 45 && x > -47 && x < 47) return false;
      if ((Math.abs(x + 32) < 4.4 && z >= -14 && z < 0) || (Math.abs(x - 32) < 4.4 && z >= -9 && z < 0))
        return false;
      if (z >= 66 && z <= 119 && Math.abs(x) < 5.1) return false;
      if (z > 23 && z < 109 && x > -0.38 * (104 - z) - 4 && x < 0.18 * (104 - z) + 4) return false;
      return true;
    };
    function seedSites(kind: Kind, n: number, area?: Biome) {
      for (let i = 0, tries = 0; i < n && tries++ < n * 110;) {
        const x = (random() - 0.5) * 300,
          z = (random() - 0.5) * 300;
        if (
          !allow(x, z) ||
          (area && biome(x, z) !== area) ||
          !vacant(x, z, kind === 'wood' ? 4.8 : kind === 'cairn' ? 14 : 3)
        )
          continue;
        add(kind, x, z, 0.8 + random() * 0.48);
        i++;
      }
    }
    seedSites('cairn', 8, 'vale');
    seedSites('cairn', 9);
    for (const kind of ['wool', 'flax', 'wax', 'flint', 'berries'] as const)
      seedSites(kind, kind === 'berries' ? 36 : 15, 'vale');
    seedSites('wood', 178, 'vale');
    seedSites('wood', 570);
    seedSites('berries', 73);
    seedSites('flint', 45);
    seedSites('wool', 11, 'frost');
    seedSites('flax', 15, 'fen');
    clearFences(list);
    // Keep doors and forecourts open, including the view from the south.
    // Consuming additional draws while scattering would move saved resources.
    const chapel = list[1];
    const inside = (x: number, z: number) =>
      districts.some((g) => {
        const dx = x - stations[g][0],
          dz = z - stations[g][1];
        return dx * dx + dz * dz < 49 || (dz > 0 && dz < 13 && Math.abs(dx) < 4.5);
      }) ||
      [list[2], list[3]].some(
        (p) =>
          Math.abs(z - p.z) < 10.5 &&
          (x - p.x) * (p.kind === 'fen' ? 1 : -1) > -13 &&
          (x - p.x) * (p.kind === 'fen' ? 1 : -1) < 7,
      ) ||
      (Math.abs(x - chapel.x) < 8 && z > chapel.z - 15 && z < chapel.z + 7);
    for (const p of list) {
      if (p.id <= 3 || !inside(p.x, p.z)) continue;
      search: for (let ring = 1; ring < 28; ring++) {
        for (let n = 0; n < 24; n++) {
          const x = p.x + ring * Math.sin((Math.PI * n) / 12),
            z = p.z + ring * Math.cos((Math.PI * n) / 12);
          if (inside(x, z) || !allow(x, z) || biome(x, z) !== p.area || !vacant(x, z, 4.3)) continue;
          p.x = x;
          p.z = z;
          break search;
        }
      }
    }
    for (const g of districts) list.push(storySite(gates[g], list.length));
    return list;
  }
  add('tower', -9, -3);
  add('frost', 5 + round(12 * random()), -68);
  add('fen', -69, round(19 * random()));
  add('crag', 67, round(21 * random()));
  add('wool', 2, 1);
  add('flax', -4.6, 5.8);
  add('wood', -6, 12, 1.04);
  add('wood', 7.5, 6, 0.94);
  add('wax', 9.4, -3.5);
  add('flint', 6, 15);
  add('berries', -2.6, 15);
  add('cairn', -14, -17);
  add('cairn', 2.8, 58);
  function scatter(kind: Kind, count: number, area: Biome, center?: Point, spread = 12) {
    for (let i = 0; i < count; i++) {
      for (let k = 0; k < 120; k++) {
        const x = center ? center.x + (random() - 0.5) * spread : random() * 166 - 83;
        const z = center ? center.z + (random() - 0.5) * spread : random() * 166 - 83;
        if (
          Math.hypot(x, z) > radius - 4 ||
          biome(x, z) !== area ||
          Math.hypot(x, z - 10) < 7 ||
          (Math.abs(x) < 4 && z > -24 && z < 8)
        )
          continue;
        const gap = kind === 'wood' ? 3.6 : kind === 'cairn' ? 9 : 3;
        if (list.some((p) => Math.hypot(p.x - x, p.z - z) < max(gap, p.obstacle + 2.3))) continue;
        add(kind, x, z, 0.8 + random() * 0.44);
        break;
      }
    }
  }
  for (const [x, z] of [
    [-17, 14],
    [17, -11],
    [5, 37],
  ])
    scatter('wool', 4, 'vale', { x, z }, 16);
  for (const [x, z] of [
    [-13, -9],
    [12, 20],
    [20, 44],
  ])
    scatter('flax', 6, 'vale', { x, z }, 18);
  scatter('wax', 10, 'vale');
  scatter('flint', 15, 'vale');
  for (const area of ['vale', ...realms] as const) {
    scatter('cairn', area === 'vale' ? 2 : 3, area);
    scatter('berries', area === 'vale' ? 21 : 10, area);
    scatter('wood', area === 'vale' ? 102 : area === 'crag' ? 42 : 82, area);
    if (area !== 'vale') {
      scatter('flint', area === 'crag' ? 26 : 8, area);
      scatter(area === 'fen' ? 'flax' : area === 'frost' ? 'wool' : 'wax', 9, area);
    }
  }
  return list;
}
export function fresh(seed: number) {
  return {
    seed,
    opening: undefined as Opening | undefined,
    home: undefined as Home | undefined,
    farm: undefined as Farm | undefined,
    roads: undefined as Roads | undefined,
    groves: groveSave(),
    x: 0,
    z: 10,
    yaw: PI,
    time: 0,
    metres: 0,
    foodAt: 88,
    goal: 'frost' as Realm | 'tower',
    speed: 1,
    sound: true,
    bag: { wool: 0, flax: 0, wax: 0, wood: 0, flint: 0, berries: 2 },
    worn: [] as Realm[],
    parts: [] as Realm[],
    done: false,
    harvested: {} as Record<number, number>,
    explored: [] as number[],
    order: -1,
    visiting: false,
    roaming: false,
    crafting: false,
    work: 0,
    wait: 0,
  };
}
export type State = ReturnType<typeof fresh>;
export function firstJourney(seed: number) {
  const s = fresh(seed);
  s.z = 105;
  s.opening = opening();
  s.home = settle();
  s.farm = farmstead();
  s.roads = roads();
  s.roaming = true;
  s.bag.berries = 1 + floor(rng(Math.imul(seed, 15239))() * 4);
  note(s, 'Birch Vale', 'Old stone footings in a clearing. A good place to put down roots.');
  return s;
}
export function loadValley(data: string | null, seed: number): State {
  try {
    const raw = JSON.parse(data || 'null') as State;
    if (!raw || !Number.isSafeInteger(raw.seed) || raw.seed <= 0 || raw.seed > 4294967295) return fresh(seed);
    const s = fresh(raw.seed),
      finite = (v: number, d = 0) => (Number.isFinite(v) ? v : d);
    if (raw.opening) {
      s.opening = fromSave(raw.opening);
      s.home = settle(raw.home);
      s.z = 104;
    }
    s.time = max(0, finite(raw.time));
    if (s.home) s.farm = farmstead(raw.farm, s.time);
    s.metres = max(0, finite(raw.metres));
    s.foodAt = min(s.home ? mealRange(s.home) : 88, max(0, finite(raw.foodAt, 88)));
    s.speed = [1, 2, 4].includes(raw.speed) ? raw.speed : 1;
    s.sound = raw.sound !== false;
    s.worn = realms.filter((g) => raw.worn?.includes(g));
    s.parts = s.worn.filter((g) => raw.parts?.includes(g));
    s.done = raw.done === true && s.parts.length === 3;
    s.goal = isRealm(raw.goal) || (raw.goal === 'tower' && s.parts.length === 3) ? raw.goal : 'frost';
    for (const k of supplies) s.bag[k] = max(0, min(k === 'berries' ? 6 : 12, floor(finite(raw.bag?.[k]))));
    const area = biome(raw.x, raw.z);
    if (Math.hypot(raw.x, raw.z) <= radius && (area === 'vale' || s.worn.includes(area))) {
      s.x = raw.x;
      s.z = raw.z;
      s.yaw = finite(raw.yaw, PI);
    }
    s.order = Number.isInteger(raw.order) ? raw.order : -1;
    if (s.home) {
      s.roads = roads(raw.roads, s.time);
      if (has(s, 'festival')) s.groves = groveSave(raw.groves, s.time);
      // New stations follow every old resource. Only the home's index changed.
      if (!raw.roads && s.order >= 0 && s.order === populate(s.seed, true).length - 3) s.order += 3;
      if (!s.roads.route || !has(s, 'guide-' + s.roads.route) || !onRoad(s, s.roads.route))
        s.roads.route = null;
    }
    s.roaming = raw.roaming === true;
    s.visiting = raw.visiting === true;
    s.crafting = raw.crafting === true;
    s.work = max(0, min(finite(raw.work), 5));
    s.wait = max(0, min(finite(raw.wait), has(s, 'festival') ? 24 : 6));
    s.explored = [
      ...new Set((raw.explored || []).filter((n) => Number.isInteger(n) && n >= 0 && n < across * across)),
    ];
    for (const [k, v] of Object.entries(raw.harvested || {}))
      if (Number.isInteger(+k) && +k >= 0 && +k < 6000 && Number.isFinite(v) && v > s.time)
        s.harvested[+k] = v;
    if (s.opening && !raw.home) {
      // Old trail saves keep their inventory, works and history. Retire the forced chapter order.
      s.roaming = true;
      s.order = -1;
      s.crafting = false;
      s.work = 0;
      s.opening.focus = '';
      for (const key of Object.keys(places) as Place[])
        if (s.opening.tasks.includes(key)) s.home!.seen.push(key);
      if (s.opening.mill && !s.home!.seen.includes('iva')) s.home!.seen.push('iva');
    }
    return s;
  } catch {
    return fresh(seed);
  }
}
export function requirement(s: State, g: Realm) {
  return gear[g].need.filter(([kind, n]) => s.bag[kind] < n);
}
export function accessible(s: State, area: Biome) {
  return area === 'vale' || s.worn.includes(area);
}
export const cell = (x: number, z: number) => floor((z + radius) / 4) * across + floor((x + radius) / 4);
export const cooldown = (s: State, p: Site) => (s.harvested[p.id] || 0) > s.time;
export const available = (s: State, p: Site) =>
  accessible(s, p.area) &&
  !cooldown(s, p) &&
  (p.kind === 'tower'
    ? s.parts.length === 3 && !s.done
    : isRealm(p.kind)
      ? !s.parts.includes(p.kind)
      : !isSupply(p.kind) || s.bag[p.kind] < (p.kind === 'berries' ? 6 : 12));

// Route over the same collision and equipment checks used by the simulation.
// Grid neighbours are only proposals. A final line-of-sight pass removes zigzags.
export function navigator(s: State, sites: Site[]) {
  type Blocker = (typeof rails)[number] | { x: number; z: number; obstacle: number };
  const bins = new Map<number, Blocker[]>();
  const bin = (x: number, z: number) => floor((x + radius) / 5) + floor((z + radius) / 5) * 96;
  for (const p of s.opening ? [...sites, ...foundations(), ...rails] : sites) {
    for (let x = -1; x <= 1; x++)
      for (let z = -1; z <= 1; z++) {
        const k = bin(p.x, p.z) + x + z * 96;
        if (!bins.has(k)) bins.set(k, []);
        bins.get(k)!.push(p);
      }
  }
  function clear(x: number, z: number, extra = 0) {
    if (x * x + z * z > (radius - 1) ** 2 || !accessible(s, biome(x, z))) return false;
    if (s.home && Math.abs(x) <= 2.45 + extra && z >= 96.3 - extra && z <= 100.7 + extra) return false;
    if (s.home && x >= -4.13 - extra && x <= -1.9 + extra && z >= 99.4 - extra && z <= 100.95 + extra)
      return false;
    if (
      s.home?.built.includes('garden') &&
      x >= 1.95 - extra &&
      x <= 4.85 + extra &&
      z >= 98.35 - extra &&
      z <= 100.95 + extra
    )
      return false;
    const o = s.opening;
    if (o) {
      if (
        sites[1]?.kind === 'frost' &&
        Math.abs(x - sites[1].x) < 5.96 + extra &&
        z > sites[1].z - 11.6 - extra &&
        z < sites[1].z + 0.92 + extra
      )
        return false;
      for (let i = 2; i <= 3; i++) {
        const p = sites[i];
        if (!p || Math.abs(z - p.z) >= 8.5 + extra) continue;
        const d = (x - p.x) * (i === 2 ? 1 : -1);
        if (d > -10 - extra && d < 0.5 + extra) return false;
      }
      for (const g of districts) {
        const [u, w] = stations[g];
        if ((x - u) ** 2 + (z - w) ** 2 < (3.5 + extra) ** 2) return false;
      }
      if (x > -27.6 && x < -14.2 && z > 25.3 && z < 38.65) return false;
      if ((x + 22) ** 2 + (z - 40) ** 2 < 1.2 || (x + 13.9) ** 2 + (z - 32) ** 2 < 0.8) return false;
      const lift = Math.abs(x - 32);
      if (lift > 1.69 && lift < 3.95 && ((z > 21 && z < 24.35) || (z > -0.35 && z < 3))) return false;
      const slip = Math.abs(x + 32);
      if (z > -7.6 && z < 31.6 && slip < 4.5 && (slip > 1.32 || !onRoad(s, 'ferry'))) return false;
      if (Math.abs(z - riverZ(x)) < 9.1) {
        const footway = Math.abs(x - 2) < 0.23 && o.tasks.includes('post');
        const publicWay = Math.abs(Math.abs(x) - 32) < 1.17 && onRoad(s, x < 0 ? 'ferry' : 'lift');
        if (!publicWay && !footway) return false;
      }
    }
    const near = bins.get(bin(x, z));
    if (near)
      for (const p of near) {
        const pad = p.obstacle + extra;
        if ('halfX' in p ? nearRail(p, x, z, pad) : (x - p.x) ** 2 + (z - p.z) ** 2 < pad * pad) return false;
      }
    return true;
  }
  function line(a: Point, b: Point) {
    const n = Math.ceil(dist(a, b) * 5);
    for (let i = 1; i <= n; i++)
      if (!clear(a.x + ((b.x - a.x) * i) / n, a.z + ((b.z - a.z) * i) / n, 0.021)) return false;
    return true;
  }
  function route(target: Site) {
    if (!accessible(s, target.area)) return [];
    const tangent = (from: Point) => {
      const a =
        (target.place && isRealm(target.area) && target.place === gates[target.area]) ||
        target.place === 'iva' ||
        target.place === 'shear' ||
        (s.home && target.kind === 'frost') ||
        (target.kind === 'home' && target.x === 3.4)
          ? 0
          : s.home && target.kind === 'fen'
            ? PI / 2
            : s.home && target.kind === 'crag'
              ? -PI / 2
              : atan2(from.x - target.x, from.z - target.z);
      return { x: target.x + sin(a) * target.reach, z: target.z + cos(a) * target.reach };
    };
    const end = tangent(s);
    if (line(s, end)) return [end];
    const grid = radius * 2 + 1,
      key = (x: number, z: number) => x + radius + (z + radius) * grid;
    const point = (i: number) => ({ x: (i % grid) - radius, z: floor(i / grid) - radius });
    const origin = { x: round(s.x), z: round(s.z) };
    // A* orders the frontier by distance, with a small bias towards the
    // appropriate crossing when the next goal lies across the water.
    const prev = new Map<number, number>(),
      cost = new Map<number, number>(),
      closed = new Set<number>();
    const front: { id: number; score: number }[] = [];
    function push(p: Point, id: number, n: number) {
      let estimate = dist(p, target);
      const o = s.opening;
      if (
        o &&
        ((p.z >= riverZ(p.x) + 9 && target.z <= riverZ(target.x) - 9) ||
          (p.z <= riverZ(p.x) - 9 && target.z >= riverZ(target.x) + 9))
      ) {
        const z = p.z >= 21 ? 21 : 3;
        const via = (x: number) =>
          Math.hypot(p.x - x, p.z - z) + 18 + Math.hypot(target.x - x, target.z - (24 - z));
        estimate =
          o.convoy === 1
            ? Math.min(
                via(o.choice === 'lift' ? 32 : -32),
                has(s, 'spare') ? via(o.choice === 'lift' ? -32 : 32) : Infinity,
                via(2),
              )
            : via(2);
      }
      const item = { id, score: n + estimate * 1.07 };
      cost.set(id, n);
      let i = front.length;
      while (i > 0 && front[(i - 1) >> 1].score > item.score) {
        front[i] = front[(i - 1) >> 1];
        i = (i - 1) >> 1;
      }
      front[i] = item;
    }
    function pop() {
      const first = front[0],
        tail = front.pop()!;
      if (front.length) {
        let i = 0;
        while (2 * i + 1 < front.length) {
          let j = 2 * i + 1;
          if (front[j + 1]?.score < front[j].score) j++;
          if (front[j].score >= tail.score) break;
          front[i] = front[j];
          i = j;
        }
        front[i] = tail;
      }
      return first.id;
    }
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++) {
        const p = { x: origin.x + i, z: origin.z + j };
        if (line(s, p)) push(p, key(p.x, p.z), dist(s, p));
      }
    while (front.length) {
      const id = pop();
      if (closed.has(id)) continue;
      closed.add(id);
      const p = point(id);
      if (dist(p, target) < target.reach + 1.5 && line(p, tangent(p))) {
        const steps = [tangent(p)];
        let k: number | undefined = id;
        while (k !== undefined) {
          steps.push(point(k));
          k = prev.get(k);
        }
        const path: Point[] = [];
        let from: Point = s;
        while (steps.length) {
          let j = 0;
          while (j < steps.length - 1 && !line(from, steps[j])) j++;
          from = steps[j];
          path.push(from);
          steps.length = j;
        }
        return path;
      }
      for (const delta of [-1, 1, -grid, grid, -grid - 1, -grid + 1, grid - 1, grid + 1]) {
        const to = id + delta;
        if (closed.has(to)) continue;
        const n = cost.get(id)! + (Math.abs(delta) === 1 || Math.abs(delta) === grid ? 1 : Math.SQRT2);
        if (n >= (cost.get(to) ?? Infinity)) continue;
        const next = point(to);
        if (!clear(next.x, next.z, 0.021)) {
          closed.add(to);
          continue;
        }
        if (!line(p, next)) continue;
        prev.set(to, id);
        push(next, to, n);
      }
    }
    return [];
  }
  // Old saves may be standing on a rail or a newly solid wall. Step off
  // locally, preferring the direction we came from in a tie. Require an
  // exit to the routing grid so a tiny pocket cannot trap the next order.
  function reentry(): Point | undefined {
    for (let step = 1; step <= 96; step++) {
      for (let i = 0; i < 32; i++) {
        const angle = s.yaw + PI + (i * PI) / 16;
        const x = s.x + sin(angle) * step * 0.1;
        const z = s.z + cos(angle) * step * 0.1;
        if (!clear(x, z, 0.08)) continue;
        const node = { x: round(x), z: round(z) };
        if (line({ x, z }, node)) return { x, z };
      }
    }
  }
  return { route, clear, reentry };
}
export type Signal = {
  reward?: string;
  discovery?: boolean;
  text?: string;
  cue?: Cue;
  hit?: Site;
  finished?: boolean;
};
export function roam(s: State, emit: (event: Signal) => void = () => {}) {
  const o = s.opening;
  const sites = populate(s.seed, !!o);
  const home = s.home,
    farm = s.farm;
  if (home)
    sites.push({
      kind: 'home',
      id: sites.length,
      x: 0,
      z: 101.9,
      area: 'vale',
      obstacle: 0,
      reach: 0.77,
      size: 1,
    });
  const garden = { ...sites.at(-1)!, x: 3.4, z: 100.48, reach: 1 };
  function workplace(p: Site) {
    return p?.kind === 'home' && home?.intent === 'farm' && (farm?.job === 'sow' || farm?.job === 'harvest')
      ? garden
      : p;
  }
  const nav = navigator(s, sites);
  const explored = new Set(s.explored);
  const moves: Point[] = [];
  let lastCell = -1,
    walking = false;
  if (!nav.clear(s.x, s.z)) {
    const nearby = o && nav.reentry();
    if (nearby) Object.assign(s, nearby);
    else {
      s.x = 0;
      s.z = o ? 104 : 10;
      s.order = -1;
      s.crafting = false;
    }
  }
  const busy = () =>
    !!o && (o.reveal > 0 || (!!s.roads?.route && !has(s, 'welcome')) || (o.convoy > 0 && o.convoy < 1));
  const reachable = (p: Site) => !o || o.tasks.includes('post') || p.z > riverZ(p.x) + 9;
  function nearest(kind: Kind) {
    return sites
      .filter((p) => p.kind === kind && available(s, p) && reachable(p))
      .sort((a, b) => dist(s, a) - dist(s, b))[0] as Site | undefined;
  }
  function cancel() {
    s.order = -1;
    s.crafting = false;
    s.groves.target = -1;
    s.groves.stock = null;
    s.visiting = false;
    s.work = 0;
    moves.length = 0;
    s.wait = 0;
    walking = false;
  }
  function direct(p: Site) {
    if (!p || !available(s, p) || !reachable(p) || busy()) return false;
    if (p.kind === 'story') {
      const j = current();
      if (!j || j.place !== p.place || j.need.some(([k, n]) => s.bag[k] < n)) return false;
    }
    if (s.order === p.id && !s.visiting) return true;
    const path = nav.route(workplace(p));
    if (!path.length) return false;
    cancel();
    record(s, true);
    s.order = p.id;
    moves.push(...path);
    return true;
  }
  // Visiting a known landmark is a navigation order. It never pays out a second relic.
  function visit(p: Site) {
    if (
      busy() ||
      !p ||
      !reachable(p) ||
      !accessible(s, p.area) ||
      (p.kind !== 'story' &&
        p.kind !== 'tower' &&
        !(home && isSupply(p.kind)) &&
        !treeAt(s, p) &&
        (!isRealm(p.kind) || !s.parts.includes(p.kind)))
    )
      return false;
    const path = nav.route(p);
    if (!path.length) return false;
    cancel();
    if (home) {
      home.intent = 'investigate';
      record(s, true);
    }
    s.roaming = true;
    s.visiting = true;
    s.order = p.id;
    moves.push(...path);
    return true;
  }
  function seek(kind: Kind) {
    // A grove can be approachable on one side of a ravine only.
    const candidates = sites
      .filter((p) => p.kind === kind && reachable(p) && available(s, p))
      .sort((a, b) => dist(s, a) - dist(s, b));
    return candidates.some(direct);
  }
  function sew() {
    if (home || !isRealm(s.goal) || s.worn.includes(s.goal) || requirement(s, s.goal).length) return;
    cancel();
    s.crafting = true;
  }
  const destinations = new Map(sites.filter((p) => p.place).map((p) => [p.place!, p]));

  function options() {
    return home && !busy()
      ? opportunities(s).filter(
          (j) => reachable(destinations.get(j.place)!) && accessible(s, destinations.get(j.place)!.area),
        )
      : [];
  }
  function current() {
    return o?.focus ? options().find((j) => j.id === o.focus) : undefined;
  }
  function chase(job: Job) {
    if (!o || !home || busy()) return false;
    const missing = job.need.find(([k, n]) => s.bag[k] < n);
    home.intent = 'investigate';
    return missing ? seek(missing[0]) : direct(destinations.get(job.place)!);
  }
  function order(id: string) {
    const job = options().find((j) => j.id === id);
    if (!job || !home || !o) return false;
    const before = o.focus,
      intent = home.intent;
    if (before !== id && sites[s.order]?.kind === 'story' && sites[s.order]?.place === job.place) cancel();
    o.focus = id;
    if (!chase(job)) {
      o.focus = before;
      home.intent = intent;
      return false;
    }
    if (id.startsWith('run-') && s.roads) s.roads.accepted[id.slice(4) as Realm] ??= seasonAt(s);
    emit({ text: job.name + ' · ' + job.detail, cue: 'click' });
    return true;
  }
  function commit(choice: Route) {
    if (!o || !home || busy() || !canOfferCable(s) || !['lift', 'ferry'].includes(choice)) return false;
    o.choice = choice;
    if (!order(choice === 'lift' ? 'cradle' : 'keel')) {
      o.choice = null;
      return false;
    }
    note(
      s,
      choice === 'lift' ? 'High lift' : 'Tow ferry',
      choice === 'lift'
        ? 'Iva’s cable will carry the flock in two loads.'
        : 'Iva’s cable can tow the whole flock across.',
    );
    return true;
  }

  function directSupply(p: Site) {
    if (!direct(p)) return false;
    if (home) home.intent = 'gather';
    return true;
  }
  function focus(drive: Home['drive']) {
    if (!home || !o || busy()) return false;
    cancel();
    o.focus = '';
    home.drive = drive;
    if (farm) farm.job = null;
    home.trip = null;
    s.roaming = true;
    if (!home.pinned) home.project = null;
    plan();
    return true;
  }
  function pursue(project: Project) {
    if (!home || !o || busy() || !possible(s, project)) return false;
    cancel();
    o.focus = '';
    home.drive = 'free';
    home.trip = null;
    s.roaming = true;
    home.project = project;
    if (farm) farm.job = null;
    home.pinned = true;
    plan();
    return true;
  }
  function roamNearby() {
    if (!home) return false;
    const candidates = sites.filter(
      (p) => reachable(p) && available(s, p) && (isSupply(p.kind) || p.kind === 'cairn'),
    );
    const missing = home.project ? needs(s, home.project).map(([k]) => k) : [];
    for (const p of chooseWork(s, candidates, explored, cell, missing)) {
      if (direct(p)) {
        home.intent = 'roam';
        return true;
      }
    }
    // A full pack is still a good reason to scout. Aim for an unfamiliar
    // grove or rocky outcrop and look around without farming it again.
    const lookouts = sites.filter(
      (p) =>
        (p.kind === 'flint' || p.kind === 'wood') &&
        reachable(p) &&
        accessible(s, p.area) &&
        !cooldown(s, p) &&
        dist(s, p) > 12,
    );
    for (const p of chooseWork(s, lookouts, explored, cell, [])) {
      if (visit(p)) {
        home.intent = 'roam';
        return true;
      }
    }
    return false;
  }
  function provision() {
    if (!home || s.bag.berries === 6) return false;
    if (seek('berries') || seek('cairn')) {
      home.intent = 'stock';
      return true;
    }
    return false;
  }
  function tend(job: Chore) {
    if (!farm || !home || busy()) return false;
    if (
      (job === 'sow' && !canPlant(s)) ||
      (job === 'harvest' && (!cropReady(s) || farm.food >= 12)) ||
      (job === 'warm' && !canCook(s))
    )
      return false;
    const before = home.intent,
      previous = farm.job;
    home.intent = 'farm';
    farm.job = job;
    // Replan even if we are walking to the house. The seed bed has a separate work point.
    const target = sites.at(-1)!;
    const path = nav.route(workplace(target));
    if (!path.length) {
      home.intent = before;
      farm.job = previous;
      return false;
    }
    cancel();
    record(s, true);
    s.order = target.id;
    moves.push(...path);
    return true;
  }
  function plant(site?: Site, variety = seasonOf(s)) {
    if (!home || !o || busy() || !stock(s, total)) return false;
    const targets = site ? [site] : stones.slice().sort((a, b) => dist(s, a) - dist(s, b));
    for (const p of targets) {
      if (!p || p.kind !== 'cairn' || s.groves.trees[p.id] || !reachable(p)) continue;
      const path = nav.route(p);
      if (!path.length) continue;
      cancel();
      s.groves.target = s.order = p.id;
      s.groves.stock = variety;
      home.intent = 'investigate';
      s.roaming = true;
      moves.push(...path);
      record(s, true);
      return true;
    }
    return false;
  }
  function daily() {
    if (!home || !farm || !o || busy()) return;
    farm.job = null;
    const c = climate(s);
    const rest = () => {
      home.intent = 'rest';
      return direct(sites.at(-1)!);
    };
    if (home.drive === 'rest' && rest()) return;
    const byHouse = dist(s, sites.at(-1)!) < 18;
    const onDuty = !!s.roads?.watch && o.focus.startsWith('run-');
    const availableTime =
      home.drive === 'prepare' || (home.drive === 'free' && !home.pinned && !home.trip && !o.focus);
    if (canCook(s, c) && (availableTime || onDuty || home.energy <= 0) && tend('warm')) return;
    if (home.drive === 'forage') {
      if (provision()) return;
      home.drive = 'free';
    }
    // Survival can interrupt an errand without losing its destination.
    if (!s.bag.berries && provision()) return;
    if (home.energy <= 0) {
      const refuges = districts.filter((g) => has(s, 'hut-' + g)).map((g) => destinations.get(gates[g])!);
      const nearest = refuges.sort((a, b) => dist(s, a) - dist(s, b))[0];
      if (nearest && dist(s, nearest) < dist(s, sites.at(-1)!) && visit(nearest)) {
        home.intent = 'rest';
        return;
      }
      if (rest()) return;
    }
    const request = current();
    if (request && chase(request)) return;
    if (o.focus) {
      emit({ text: 'Order on hold · Check supplies in Lantern roads' });
      o.focus = '';
    }
    const preparing = home.drive === 'prepare';
    if (preparing && reserves(s, c).full) home.drive = 'free';
    if (
      home.drive === 'prepare' ||
      (availableTime &&
        (!home.project || (home.project !== 'garden' && c.season === 'winter' && !home.pinned)))
    ) {
      const chore = planChore(s, c, byHouse);
      if (chore === 'wood' || chore === 'berries') {
        if (seek(chore)) {
          home.intent = 'farm';
          return;
        }
      } else if (chore && tend(chore)) return;
    }
    // A line is a tool with a use, even for a ranger who never meets Iva.
    if (
      o.line &&
      !o.tasks.includes('post') &&
      !home.pinned &&
      !home.trip &&
      (home.drive === 'roam' || !home.project)
    ) {
      o.focus = 'post';
      const j = current();
      if (j && chase(j)) return;
      o.focus = '';
    }
    if (home.drive === 'roam') {
      if (!roamNearby()) s.wait = 4;
      return;
    }

    if (home.trip) {
      if (!o.line) home.project = 'line';
      else if (!o.tasks.includes('post')) {
        o.focus = 'post';
        if (chase(current()!)) return;
        o.focus = '';
      } else if (!s.worn.includes(home.trip)) home.project = home.trip;
      else if (!s.parts.includes(home.trip) && seek(home.trip)) {
        home.intent = 'outing';
        return;
      } else home.trip = null;
    }
    if (home.project && !possible(s, home.project)) {
      home.project = null;
      home.pinned = false;
    }
    if (
      !home.project &&
      s.groves.watch &&
      availableTime &&
      (c.storm < 0 || farm.fire > 0) &&
      (c.season === 'spring' || c.season === 'summer' || reserves(s, c).full) &&
      plant()
    )
      return;
    if (
      !home.project &&
      s.roads?.watch &&
      availableTime &&
      (c.storm < 0 || farm.fire > 0) &&
      ((c.season !== 'autumn' && c.season !== 'winter') || reserves(s, c).full)
    ) {
      const post = s.roads.watch;
      const run = options()
        .filter((j) => j.id.startsWith('run-') && (post === 'all' || j.leg?.region === post))
        .sort((a, b) => dist(s, destinations.get(a.place)!) - dist(s, destinations.get(b.place)!))[0];
      if (run && order(run.id)) return;
    }
    if (!home.project) {
      const next = nextProject(s);
      const nearby = nearest('berries');
      const hungry = s.bag.berries < 3 && nearby && dist(s, nearby) < (s.bag.berries === 1 ? 42 : 14);
      if (hungry && provision()) return;
      if (home.energy < 65 && dist(s, sites.at(-1)!) < 22 && rest()) return;
      // Leave room for self-directed forays even while the house is growing.
      const wander = rng((s.seed * 36599 + home.turns * 104729) >>> 0)();
      if ((!next || wander < (night(s) ? 0.12 : 0.32)) && roamNearby()) return;
      home.project = next;
    }
    if (home.project) {
      home.intent = 'project';
      const missing = needs(s, home.project);
      if (!missing.length && direct(sites.at(-1)!)) return;
      const candidates = missing
        .map(([k]) => nearest(k))
        .filter((p): p is Site => !!p)
        .sort((a, b) => dist(s, a) - dist(s, b));
      // Pick a meal if it is on the way. Never drag a builder across the valley for a side errand.
      const meal = s.bag.berries < 3 ? nearest('berries') : undefined;
      const first = candidates[0];
      if (
        first &&
        meal &&
        dist(s, meal) < 14 &&
        dist(meal, first) + dist(s, meal) < dist(s, first) + 3.5 &&
        direct(meal)
      ) {
        home.intent = 'stock';
        return;
      }
      if (candidates.some(direct) || missing.some(([k]) => seek(k))) return;
    }
    if (!roamNearby() && !provision()) {
      s.wait = 4;
      home.turns++;
    }
  }
  function progress(job: Job) {
    if (!o || o.tasks.includes(job.id)) return;
    for (const [k, n] of job.need) {
      if (s.bag[k] < n) return;
    }
    for (const [k, n] of job.need) s.bag[k] -= n;
    if (job.leg && s.roads) {
      const { index, total, work } = job.leg;
      if (index + 1 < total) {
        s.roads.steps[job.id] = index + 1;
        emit({ text: work + ' · ' + (index + 1) + '/' + total, cue: 'click' });
        record(s, true);
        return;
      }
      delete s.roads.steps[job.id];
      if (job.id.startsWith('run-')) {
        const g = job.id.slice(4) as Realm;
        const earned = completeRun(s, g);
        o.focus = '';
        if (home) home.unread = true;
        note(s, job.name, job.line);
        const n = medals(s, g);
        const honour = n === 1 ? 'Lodge banner' : n === 4 ? 'Gold crest' : n === 8 ? 'Porch lantern' : '';
        if (pages(s) === 36 && has(s, 'welcome') && !has(s, 'festival') && !has(s, 'invitation')) {
          o.tasks.push('invitation');
          note(
            s,
            'Lantern Night',
            'The keepers are ready. Invite them to light the valley in Seasonal work.',
          );
          emit({ text: 'Lantern Night · Ready in Seasonal work', cue: 'win', reward: 'star' });
        } else if (honour)
          emit({ text: honour + ' · ' + names[g] + ' · ' + n + ' delivered', cue: 'forge', reward: 'star' });
        else emit({ text: job.name + ' · ' + earned, cue: 'forge', reward: job.art });
        return;
      }
      if (job.id.startsWith('guide-')) {
        s.roads.route = job.id === 'guide-lift' ? 'lift' : 'ferry';
        s.roads.start = s.time;
        o.follow = true;
      }
      if (job.id.startsWith('hut-') && home) home.energy = energyMax(home);
      if (job.id === 'festival') s.roads.celebrated = s.time;
      if (job.id === 'freight' && farm) {
        farm.food -= 2;
        farm.wood--;
      }
      if (home) home.unread = true;
    }
    o.tasks.push(job.id);
    o.focus = '';
    if (job.id === 'sluice') o.approach = 'sluice';
    if (job.id === 'rescue') o.mill = true;
    if (job.id === 'wind' && home) observe(s, 'vane');
    if (job.id === 'glass' && home) for (const loc of ['cradle', 'keel', 'shear'] as const) observe(s, loc);
    if (['rescue', 'braid', 'watcher', 'wind'].includes(job.id))
      s.bag.berries = Math.min(6, s.bag.berries + 2);
    if (job.id === 'braid') {
      o.line = true;
      o.reveal = 0.001;
    }
    if (job.id === 'cradle' || job.id === 'keel') o.built = true;
    if (job.id === 'herd') o.convoy = 0.00001;
    if (job.optional) {
      if (job.id === 'moss') s.bag.berries = Math.min(6, s.bag.berries + 3);
      if (job.id === 'secret') s.bag.wax = Math.min(12, s.bag.wax + 2);
      if (job.id === 'island') s.bag.flax = Math.min(12, s.bag.flax + 2);
    }
    if (job.id === 'overlook') {
      o.finished = true;
      s.roaming = true;
    }
    note(s, job.name, job.line);
    if (job.leg) {
      if (job.id.startsWith('guide-')) emit({ text: job.line, cue: 'bell' });
      else
        emit({
          text: job.name + ' · ' + job.detail,
          reward: job.art,
          cue: job.id.startsWith('light-') || job.id === 'relay' ? 'bell' : 'forge',
        });
      return;
    }
    const cue =
      job.id === 'overlook'
        ? 'win'
        : job.id === 'braid'
          ? undefined
          : ['arch', 'watcher', 'vane'].includes(job.id)
            ? 'bell'
            : job.optional
              ? 'pup'
              : job.id === 'spring' || job.id === 'reeds'
                ? 'catch'
                : job.id === 'smith'
                  ? 'forge'
                  : job.act === 'craft' && !fieldAction(job.act, job.place)
                    ? 'wood'
                    : 'click';
    emit({ text: job.line, cue });
  }
  function plan() {
    if (home) {
      daily();
      return;
    }
    if (s.done || s.roaming) {
      if (!s.bag.berries && seek('berries')) return;
      if (seek('cairn')) return;
      const near = supplies
        .map(nearest)
        .filter((p): p is Site => !!p)
        .sort((a, b) => dist(s, a) - dist(s, b));
      if (!near.some(direct)) s.wait = 2;
      return;
    }
    if (s.parts.length === 3) {
      s.goal = 'tower';
      seek('tower');
      return;
    }
    let g = s.goal;
    if (g === 'tower' || s.parts.includes(g)) {
      g = realms.find((x) => !s.parts.includes(x))!;
      s.goal = g;
    }
    if (!s.bag.berries && seek('berries')) return;
    if (s.worn.includes(g)) {
      if (!seek(g)) s.wait = 1;
      return;
    }
    const needs = requirement(s, g);
    if (!needs.length) {
      sew();
      return;
    }
    const choices = needs
      .map(([k]) => nearest(k))
      .filter((p): p is Site => !!p)
      .sort((a, b) => dist(s, a) - dist(s, b));
    if (!choices.some(direct)) s.wait = 1;
  }
  function choose(g: Realm) {
    if (busy() || s.parts.includes(g)) return;
    if (home && o) {
      o.focus = '';
      home.project = null;
      home.pinned = false;
      home.drive = 'free';
      home.trip = g;
    }
    cancel();
    s.roaming = false;
    s.goal = g;
    plan();
    emit({
      text: s.worn.includes(g)
        ? gear[g].place
        : names[g] + ' needs ' + (g === 'frost' ? 'a ' : '') + gear[g].name.toLowerCase(),
      cue: 'travel',
    });
  }
  function task() {
    const p = workplace(sites[s.order]),
      k = p?.kind;
    const j = k === 'story' ? current() : undefined;
    if (k === 'home' && home) {
      if (home.intent === 'farm')
        return {
          act: 'gather',
          action: undefined,
          site: p,
          cycles: 3,
          duration: farm?.job === 'warm' ? 0.92 : 0.73,
        } as const;
      const sewing = home.project === 'frost' || home.project === 'fen' || home.project === 'line';
      const act: FieldWork = home.intent === 'rest' ? 'gather' : 'craft';
      return {
        act,
        action: sewing && act === 'craft' ? ('braid' as const) : undefined,
        site: p,
        cycles: home.intent === 'rest' ? 2 : 4,
        duration: home.intent === 'rest' ? 1.3 : 0.69,
      };
    }
    const act: FieldWork = j
      ? j.act
      : s.crafting || k === 'tower'
        ? 'craft'
        : k === 'wood'
          ? 'chop'
          : ['flint', 'crag', 'frost'].includes(k)
            ? 'mine'
            : 'gather';
    const action = fieldAction(act, p?.place, k);
    const cycles =
      k === 'wood' && home?.built.includes('axe')
        ? 1
        : j
          ? j.act === 'gather'
            ? 2
            : 4
          : s.crafting || k === 'tower'
            ? 3
            : isRealm(k) || k === 'wood' || k === 'flint'
              ? 2
              : 1;
    const timing = action ? gestureTimes[action] : { cycles, duration: workTime[act] };
    return { act, action, site: p, ...timing } as const;
  }
  function complete() {
    const p = sites[s.order],
      k = p?.kind;
    if (home && p) {
      home.turns++;
      remember(home, p);
    }
    if (k === 'home' && home) {
      if (home.intent === 'farm' && farm?.job) {
        const job = farm.job,
          before = reserves(s).full;
        const text = finishChore(s, job);
        farm.job = null;
        if (job === 'warm' && text) {
          home.energy = energyMax(home);
          s.foodAt = mealRange(home);
        }
        if (!before && reserves(s).full) {
          if (home.drive === 'prepare') home.drive = 'free';
          note(s, 'Winter stores', 'The pantry and woodpile will see us through the coming storms.');
          emit({
            text: 'Winter stores ready · ' + reserves(s).ready + ' storms covered',
            reward: 'stew',
            cue: 'forge',
          });
        } else if (text) emit({ text, cue: job === 'warm' ? 'eat' : job === 'stock' ? 'wood' : 'berry' });
      } else if (home.intent === 'rest') {
        home.energy = energyMax(home);
        if (home.drive === 'rest') home.drive = 'free';
        emit({ text: 'Rested · ' + home.energy + ' m of fresh legs', cue: 'eat' });
      } else if (home.project) {
        const id = home.project;
        if (completeProject(s, id))
          emit({
            text: recipes[id].name + ' · ' + recipes[id].effect,
            reward: id === 'line' ? undefined : recipes[id].art,
            cue: id === 'line' ? undefined : 'forge',
          });
      }
    } else if (k === 'story') {
      const j = current();
      if (j && p.place === j.place) progress(j);
    } else if (s.crafting && isRealm(s.goal)) {
      const g = s.goal;
      if (!requirement(s, g).length && !s.worn.includes(g)) {
        for (const [key, n] of gear[g].need) s.bag[key] -= n;
        s.worn.push(g);
        emit({ text: gear[g].name + ' equipped · ' + names[g] + ' open', cue: 'forge' });
      }
    } else if (k === 'tower') {
      s.done = true;
      if (home) {
        note(
          s,
          'A second bell',
          'Our bell rang once. Another answered from beyond the ridge. The keeper left a lens on the lookout.',
        );
        home.unread = true;
        emit({ cue: 'bell', text: 'The bell answers · Look for the keeper’s lens', reward: 'altar' });
      } else emit({ cue: 'win', text: 'The bell rings across the valley', finished: true });
    } else if (isRealm(k)) {
      s.parts.push(k);
      if (home) {
        home.trip = null;
        note(s, gear[k].place, gear[k].part + ' recovered. ' + s.parts.length + ' of 3 pieces found.');
        const find = {
          frost: ['Snowroot', 'A green shoot under the chapel ice. We can grow these roots all winter.'],
          fen: [
            'Marsh salt',
            'The ferryman kept his roots in brine. Salting each harvest gives us two more meals.',
          ],
          crag: [
            'Iron wedge',
            'The miners split their kindling with this wedge. Each timber gives us four logs.',
          ],
        }[k];
        note(s, find[0], find[1]);
        home.unread = true;
      }
      s.roaming = true;
      s.goal = s.parts.length === 3 ? 'tower' : realms.find((g) => !s.parts.includes(g))!;
      emit({
        cue: 'bell',
        reward: home ? { frost: 'garden', fen: 'stew', crag: 'logs' }[k] : undefined,
        text: home
          ? {
              frost: 'Snowroot · Grow crops through winter',
              fen: 'Marsh salt · +2 meals per harvest',
              crag: 'Iron wedge · Twice the firewood',
            }[k]
          : gear[k].part + ' recovered · ' + s.parts.length + '/3',
      });
    } else if (k === 'cairn') {
      if (!cooldown(s, p)) s.bag.berries = min(6, s.bag.berries + 2);
      s.harvested[p.id] = Number.MAX_SAFE_INTEGER;
      if (s.groves.stock && s.groves.target === p.id && stock(s, total)) {
        const season = s.groves.stock;
        s.groves.trees[p.id] = { season, planted: s.time, picked: -1 };
        const num = treeCount(s),
          title = species[season] + ' planted',
          count = num + '/' + total + ' trail gardens';
        const finished = num === total;
        if (finished) s.groves.watch = false;
        note(
          s,
          finished ? 'A living trail' : title,
          finished
            ? 'Moss and I walked the old paths again. A tree now marks every cairn in the valley.'
            : count + ' · ' + names[p.area],
        );
        emit({
          text: finished ? 'A living trail · Trees at all ' + total + ' cairns' : title + ' · ' + count,
          reward: finished ? 'star' : 'garden',
          cue: finished ? 'win' : 'berry',
        });
      } else emit({ text: 'Found a trail cache · ' + found() + '/' + total + ' cairns', cue: 'pup' });
    } else if (isSupply(k)) {
      const doubled =
        (k === 'wood' && home?.built.includes('axe')) || (k === 'flint' && home?.built.includes('bench'));
      const count =
        k === 'berries'
          ? min(6 - s.bag.berries, farm ? berryYield[seasonOf(s)] : 3)
          : min(12 - s.bag[k], doubled ? 2 : 1);
      s.bag[k] += count;
      s.harvested[p.id] =
        s.time +
        (k === 'wood' || k === 'flint'
          ? 480
          : k === 'wool'
            ? 215
            : k === 'berries' && farm
              ? { summer: 85, autumn: 150, winter: 390, spring: 128 }[seasonOf(s)]
              : 150);
      emit({ text: '+' + count + ' ' + label[k].toLowerCase(), cue: k === 'berries' ? 'berry' : 'catch' });
    }
    cancel();
    s.wait =
      k === 'home'
        ? busy()
          ? 0
          : 2
        : k === 'story'
          ? busy()
            ? 0
            : s.roads?.celebrated === s.time
              ? 24
              : 3.8
          : k === 'tower'
            ? 6
            : isRealm(k)
              ? 3.2
              : 0.48;
  }
  const stones = sites.filter((p) => p.kind === 'cairn');
  const total = stones.length;
  for (const key of Object.keys(s.groves.trees))
    if (sites[+key]?.kind !== 'cairn') delete s.groves.trees[+key];
  const found = () => sites.filter((p) => p.kind === 'cairn' && cooldown(s, p)).length;
  if (s.groves.target !== s.order || sites[s.groves.target]?.kind !== 'cairn') {
    s.groves.target = -1;
    s.groves.stock = null;
  }
  const original = s.order,
    oldWork = s.work;
  s.order = -1;
  if (
    original >= 0 &&
    s.groves.target === original &&
    sites[original]?.kind === 'cairn' &&
    plant(sites[original], s.groves.stock ?? seasonOf(s))
  ) {
    s.work = oldWork;
  } else if (s.visiting && visit(sites[original])) {
    s.work = 0;
    if (home && isSupply(sites[original].kind)) home.intent = 'roam';
  } else if (s.crafting && isRealm(s.goal) && !s.worn.includes(s.goal) && !requirement(s, s.goal).length) {
    s.order = -1;
  } else if (original >= 0 && direct(sites[original])) {
    s.work = oldWork;
  } else {
    const wait = s.wait;
    cancel();
    if (wait) s.wait = wait;
    else plan();
  }
  function turn(to: number, dt: number) {
    const diff = atan2(sin(to - s.yaw), cos(to - s.yaw));
    s.yaw += max(-dt * 7, min(dt * 7, diff));
    return Math.abs(diff);
  }
  let noticeAt = 0;
  function advance(dt: number) {
    s.time += dt;
    const c = farm ? climate(s) : undefined;
    if (c) {
      const text = updateFarm(s, dt, c);
      if (text) emit({ text, cue: c.storm >= 0 ? 'travel' : 'bell' });
    }
    if (o && s.roads?.route && !has(s, 'welcome')) {
      walking = false;
      const elapsed = s.time - s.roads.start;
      if (elapsed >= convoySeconds) {
        o.tasks.push('welcome');
        note(
          s,
          'Home at last',
          'Four lanterns crossed by ' +
            (s.roads.route === 'lift' ? 'the high lift' : 'the tow ferry') +
            '. At the last bend the shepherd rang his handbell. This time every light turned home.',
        );
        if (home) home.unread = true;
        emit({
          cue: 'win',
          text: 'The caravan is home · The road stays open',
          reward: 'star',
          finished: true,
        });
      } else if ([8, 34, 64].some((n) => elapsed >= n && elapsed - dt < n)) emit({ cue: 'bell' });
      return;
    }
    if (o && o.reveal > 0) {
      walking = false;
      const before = o.reveal;
      o.reveal += dt / s.speed;
      if (before < 1.04 && o.reveal >= 1.04) emit({ cue: 'forge' });
      if (before < 1.92 && o.reveal >= 1.92) emit({ cue: 'wood' });
      if (o.reveal >= 2.6) o.reveal = 0;
      return;
    }
    if (o && o.convoy > 0 && o.convoy < 1) {
      walking = false;
      o.convoy = min(1, o.convoy + dt / 65);
      if (o.convoy === 1) {
        note(s, 'Safe crossing', 'The shepherd and his flock reached the north bank.');
        emit({ cue: 'bell', text: 'The whole flock is safe. Follow them across.' });
      }
      return;
    }
    const tile = cell(s.x, s.z);
    if (tile !== lastCell) {
      lastCell = tile;
      // A scout can change course mid-walk when the wind shifts. Leave a
      // player's explicit destination, harvest and story orders alone.
      if (
        home?.drive === 'free' &&
        c &&
        farm &&
        !home.pinned &&
        !home.trip &&
        !s.visiting &&
        ((!o?.focus && home.intent === 'roam') ||
          (s.groves.watch && s.groves.target >= 0) ||
          (s.roads?.watch && o?.focus.startsWith('run-') && home.intent !== 'farm')) &&
        moves.length &&
        canCook(s, c) &&
        tend('warm')
      ) {
        emit({ text: 'Storm coming · Heading home for stew', cue: 'travel' });
      }
      if (!explored.has(tile)) {
        explored.add(tile);
        s.explored.push(tile);
      }
    }
    walking = false;
    if (home && o && s.metres >= noticeAt) {
      noticeAt = s.metres + 1.25;
      if (has(s, 'festival')) {
        for (const p of stones) {
          if (!s.groves.trees[p.id] || dist(s, p) > 5.5) continue;
          const message = harvestTree(s, p, energyMax(home));
          if (message) emit({ text: message, cue: 'berry' });
        }
      }
      for (const [place, p] of destinations) {
        if (
          home.seen.includes(place) ||
          dist(s, p) > (['iva', 'arch', 'bells', 'shear'].includes(place) ? 10 : has(s, 'lantern') ? 16 : 5.5)
        )
          continue;
        if (observe(s, place))
          emit({ text: o.log.at(-1)!.line.split(/(?<=[.?!]) /)[0], cue: 'pup', discovery: true });
        break;
      }
    }
    if (s.wait > 0) {
      s.wait = max(0, s.wait - dt);
      return;
    }
    if (s.order < 0 && !s.crafting) {
      plan();
      return;
    }
    if (moves.length) {
      const next = moves[0],
        d = dist(s, next);
      if (d < 0.005) {
        moves.shift();
        return;
      }
      if (turn(atan2(next.x - s.x, next.z - s.z), dt) > 0.85) return;
      const crossing = o && Math.abs(s.z - riverZ(s.x)) < 9;
      const speed = crossing
        ? Math.abs(s.x - 2) < 2
          ? 0.99
          : 1.64
        : home
          ? (s.bag.berries ? 1.93 : 1.46) * (home.energy > 0 ? 1 : 0.82)
          : s.bag.berries
            ? 2.64
            : 1.78;
      const exposed = !!c && c.storm >= 0 && farm!.fire <= 0;
      const coat = s.worn.includes('frost');
      const amount = min(
        d,
        dt *
          speed *
          (home && !crossing && has(s, 'crew-crag') ? 1.12 : 1) *
          (exposed && !coat && !crossing ? 0.76 : 1),
      );
      s.x += ((next.x - s.x) * amount) / d;
      s.z += ((next.z - s.z) * amount) / d;
      walking = true;
      s.metres += amount;
      if (home && c) {
        const nightCost = night(s) && !home.built.includes('lodge') ? 0.45 : 0;
        const coldCost =
          farm!.fire > 0
            ? 0
            : (exposed ? 1.5 : 0.35 * c.snow) * (coat ? 0.18 : 1) * (has(s, 'crew-frost') ? 0.5 : 1);
        const damp = s.worn.includes('fen') ? 0 : c.rain * 0.35;
        home.energy = max(0, home.energy - amount * (1 + nightCost + coldCost + damp));
      }
      s.foodAt -=
        amount * (has(s, 'crew-fen') ? 0.8 : 1) * (farm && farm.fire > 0 ? 0.25 : exposed ? 1.45 : 1);
      if (s.foodAt <= 0) {
        s.foodAt = home ? mealRange(home) : 88;
        if (s.bag.berries) {
          s.bag.berries--;
          emit({ cue: 'eat', text: home ? undefined : 'Ate 1 berry · ' + s.bag.berries + ' left' });
        }
      }
      record(s, amount >= d);
      if (amount >= d) moves.shift();
      return;
    }
    if (s.visiting) {
      const p = sites[s.order];
      if (home) {
        remember(home, p);
        home.turns++;
      }
      if (home && isRealm(p.area) && p.place === gates[p.area] && has(s, 'hut-' + p.area)) {
        home.energy = energyMax(home);
        s.foodAt = mealRange(home);
        emit({ cue: 'eat', text: 'Rested · ' + places[p.place][2] });
      }
      if (p.place && home) observe(s, p.place);
      else if (!isSupply(p.kind)) emit({ text: label[p.kind] + ' · Exploring nearby', cue: 'pup' });
      cancel();
      s.wait = 3;
      return;
    }
    const { site, act, action, duration, cycles } = task();
    if (site && turn(atan2(site.x - s.x, site.z - s.z), dt) > 0.1) return;
    const cycle = floor(s.work / duration),
      contact = duration * (cycle + 0.55);
    if (s.work < contact && s.work + dt >= contact) {
      if (site?.kind === 'home' && home?.intent === 'farm') {
        if (!cycle) emit({ cue: farm?.job === 'warm' ? 'eat' : farm?.job === 'stock' ? 'wood' : 'berry' });
      } else if (site?.kind === 'home' && home?.intent === 'rest') {
        if (!cycle) emit({ cue: 'eat' });
      } else if (action) {
        const cue = gestureTimes[action].contact;
        if (cue) emit({ cue });
      } else
        emit({
          cue:
            act === 'mine'
              ? 'mine'
              : act === 'chop'
                ? 'chop'
                : act === 'gather'
                  ? 'berry'
                  : s.crafting && s.goal !== 'crag'
                    ? 'click'
                    : 'build',
          hit: site?.kind === 'story' && act === 'gather' ? undefined : site,
        });
    }
    s.work += dt;
    if (s.work >= cycles * duration) complete();
  }
  function tick(dt: number) {
    if (!Number.isFinite(dt)) return;
    while (dt > 1e-7) {
      const d = min(dt, 1 / 30);
      advance(d);
      dt -= d;
    }
  }
  return {
    s,
    sites,
    focus,
    pursue,
    tend,
    directSupply,
    order,
    options,
    traffic: () => traffic(s),
    plant,
    stones,
    commit,
    current,
    busy,
    destinations,
    nav,
    moves,
    tick,
    nearest,
    seek,
    direct,
    visit,
    choose,
    task,
    sew,
    plan,
    found,
    total,
    get walking() {
      return walking;
    },
    get target() {
      return workplace(sites[s.order]) as Site | undefined;
    },
  };
}
export type Valley = ReturnType<typeof roam>;
