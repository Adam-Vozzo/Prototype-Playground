import type { State, Site, Supply, Realm } from './roam.ts';
import { daySeconds, riverZ, rng } from './geography.ts';
import { climate } from './seasons.ts';
import { note, places, type Place } from './echo.ts';

type Recipe = {
  name: string;
  art: string;
  effect: string;
  cost: [Supply, number][];
  requires?: Project[];
};
export const buildings = ['garden', 'hearth', 'leanTo', 'bench', 'smoker', 'lodge'] as const;
export const tools = ['line', 'axe', 'frost', 'fen', 'crag'] as const;
export type Project = (typeof buildings)[number] | (typeof tools)[number];
export const recipes: Record<Project, Recipe> = {
  garden: {
    name: 'Kitchen garden',
    art: 'garden',
    effect: 'Grow turnips for four winter meals per harvest.',
    cost: [
      ['wood', 2],
      ['flax', 1],
    ],
  },
  hearth: {
    name: 'Stone hearth',
    art: 'fire',
    effect: 'Hot meals give 50% more travel per berry.',
    cost: [
      ['wood', 2],
      ['flint', 1],
    ],
  },
  leanTo: {
    name: 'Lean-to',
    art: 'shelter',
    effect: 'Sleep under cover. Double the distance between rests.',
    cost: [
      ['wood', 3],
      ['flax', 2],
    ],
  },
  bench: {
    name: 'Workbench',
    art: 'bench',
    effect: 'Split twice as much flint. Unlock the woodsman’s axe.',
    cost: [
      ['wood', 3],
      ['flint', 2],
    ],
  },
  smoker: {
    name: 'Drying rack',
    art: 'berry',
    effect: 'Berries last 60 m longer and yield more winter meals.',
    cost: [
      ['wood', 2],
      ['flax', 2],
    ],
    requires: ['hearth'],
  },
  lodge: {
    name: 'Timber lodge',
    art: 'shelter',
    effect: 'A warm bed. Stay rested at night and travel 800 m.',
    cost: [
      ['wood', 5],
      ['wool', 3],
      ['wax', 1],
    ],
    requires: ['leanTo', 'bench'],
  },
  axe: {
    name: 'Woodsman’s axe',
    art: 'wood',
    effect: 'Fell trees in one swing for twice the timber.',
    cost: [
      ['flint', 2],
      ['wood', 1],
    ],
    requires: ['bench'],
  },
  line: {
    name: 'Climbing line',
    art: 'rope',
    effect: 'Rig the posts and open the north bank.',
    cost: [
      ['flax', 3],
      ['flint', 1],
      ['wax', 1],
    ],
  },
  frost: {
    name: 'Wool coat',
    art: 'coat',
    effect: 'Enter Frostfell and lose less energy in the cold.',
    cost: [
      ['wool', 3],
      ['flax', 2],
    ],
  },
  fen: {
    name: 'Waxed boots',
    art: 'boots',
    effect: 'Enter Reed Marsh. Stay dry in heavy rain.',
    cost: [
      ['wax', 2],
      ['flax', 3],
    ],
  },
  crag: {
    name: 'Climbing picks',
    art: 'picks',
    effect: 'Get a grip on the Red Crags.',
    cost: [
      ['flint', 3],
      ['wood', 2],
    ],
  },
};
export const isBuilding = (id: Project) => buildings.some((k) => k === id);
export const isProject = (x: unknown): x is Project => typeof x === 'string' && Object.hasOwn(recipes, x);
export type Drive = 'free' | 'roam' | 'forage' | 'rest' | 'prepare';
export interface Home {
  built: Project[];
  seen: Place[];
  unread: boolean;
  drive: Drive;
  project: Project | null;
  pinned: boolean;
  trip: Realm | null;
  energy: number;
  intent: 'farm' | 'stock' | 'roam' | 'rest' | 'project' | 'outing' | 'investigate' | 'gather';
  recent: number[];
  turns: number;
}
export function settle(raw?: Home): Home {
  return {
    built: Array.isArray(raw?.built) ? [...new Set(raw.built.filter(isProject))] : [],
    seen: Array.isArray(raw?.seen) ? [...new Set(raw.seen.filter((p) => Object.hasOwn(places, p)))] : [],
    unread: !!raw?.unread,
    drive: raw && ['roam', 'forage', 'rest', 'prepare'].includes(raw.drive) ? raw.drive : 'free',
    project: isProject(raw?.project) ? raw.project : null,
    pinned: !!raw?.pinned,
    trip: raw && ['frost', 'fen', 'crag'].includes(raw.trip ?? '') ? raw.trip : null,
    energy: Number.isFinite(raw?.energy) ? Math.max(0, Math.min(800, raw!.energy)) : 245,
    intent:
      raw &&
      ['farm', 'stock', 'roam', 'rest', 'project', 'outing', 'investigate', 'gather'].includes(raw.intent)
        ? raw.intent
        : 'stock',
    recent: Array.isArray(raw?.recent) ? raw.recent.filter(Number.isInteger).slice(-10) : [],
    turns: raw && Number.isSafeInteger(raw.turns) ? raw.turns : 0,
  };
}
export const energyMax = (h: Home) =>
  h.built.includes('lodge') ? 800 : h.built.includes('leanTo') ? 490 : 245;
export const mealRange = (h: Home) =>
  88 + (h.built.includes('hearth') ? 44 : 0) + (h.built.includes('smoker') ? 60 : 0);
export const night = (s: State) => {
  const phase = ((s.time + 84) % daySeconds) / daySeconds;
  return phase > 0.46 && phase < 0.89;
};
export function unlocked(s: State, k: Project) {
  return k === 'line'
    ? !!s.opening?.line
    : k === 'crag' || k === 'fen' || k === 'frost'
      ? s.worn.includes(k)
      : !!s.home?.built.includes(k);
}
export function needs(s: State, k: Project) {
  return recipes[k].cost.filter(([m, n]) => s.bag[m] < n);
}
export function possible(s: State, k: Project) {
  return !unlocked(s, k) && !recipes[k].requires?.some((r) => !unlocked(s, r));
}
export function completeProject(s: State, project: Project) {
  const h = s.home!,
    o = s.opening!;
  if (!possible(s, project) || needs(s, project).length) return false;
  for (const [k, n] of recipes[project].cost) s.bag[k] -= n;
  if (project === 'line') {
    o.line = true;
    o.tasks.push('braid');
    o.reveal = 0.001;
  } else if (project === 'frost' || project === 'fen' || project === 'crag') s.worn.push(project);
  else h.built.push(project);
  if (project === 'hearth' || project === 'smoker') s.foodAt = mealRange(h);
  h.energy = energyMax(h);
  h.pinned = false;
  h.project = null;
  note(s, recipes[project].name, recipes[project].effect);
  return true;
}

// A plan lasts for an outing. Reconsider it on arrival, when supply levels,
// light, distance and the set of places we have already seen can change.
// No quest flags participate in ranking a household project.
export function nextProject(s: State) {
  const h = s.home!,
    bag = s.bag;
  const dark = night(s),
    tired = h.energy < 100;
  const c = climate(s);
  const projects: [Project, number][] = [
    ['garden', c.season === 'autumn' ? 3.1 + c.progress * 8 : c.season === 'winter' ? 0.1 : 4],
    ['leanTo', (dark ? 10 : 2.8) + (tired ? 3 : 0)],
    ['hearth', bag.berries < 3 ? 4.5 : 2.3],
    ['bench', bag.flint >= 2 ? 5 : 2.5],
    ['axe', bag.wood < 3 ? 5 : 2.1],
    ['smoker', bag.berries > 2 ? 4 : 2],
    ['lodge', dark ? 5 : 3.7],
    ['line', h.seen.includes('arch') || h.seen.includes('post') ? 6 : 2.35],
    [
      'frost',
      c.season === 'winter' || (c.season === 'autumn' && c.progress > 0.74)
        ? 7
        : bag.wool >= 2 || h.seen.includes('print')
          ? 4
          : 1.3,
    ],
    ['fen', h.seen.includes('reeds') || bag.wax >= 2 ? 4 : 1.4],
    ['crag', bag.flint > 2 || h.seen.includes('cog') ? 4 : 1.35],
  ];
  const random = rng(Math.imul(s.seed, 81371) + h.turns * 61583);
  let best: Project | null = null,
    value = -Infinity;
  for (const [p, priority] of projects) {
    if (!possible(s, p)) continue;
    // Keep ambitious expeditions a choice. An unguided ranger only
    // outfits himself for conditions he has encountered in the field.
    if (
      p === 'frost' &&
      !h.seen.includes('print') &&
      !h.seen.includes('glass') &&
      c.season !== 'winter' &&
      !(c.season === 'autumn' && c.progress > 0.74)
    )
      continue;
    if (p === 'garden' && c.season === 'winter' && !s.parts.includes('frost')) continue;
    if (p === 'fen' && !h.seen.includes('reeds') && !h.seen.includes('island') && !h.seen.includes('moss'))
      continue;
    if (p === 'crag' && !h.seen.includes('cog') && !h.seen.includes('secret')) continue;
    const costs = recipes[p].cost;
    const available = costs.reduce((n, [m, q]) => n + Math.min(1, bag[m] / q), 0) / costs.length;
    const weight = priority + available * 3 + random() * 2.8;
    if (weight > value) {
      best = p;
      value = weight;
    }
  }
  return best;
}

// Roaming seeks unexplored pockets of resources. Recently visited sites and
// retracing the same patch of ground are expensive, even if a crop regrew.
export function chooseWork(
  s: State,
  candidates: Site[],
  explored: Set<number>,
  tile: (x: number, z: number) => number,
  missing: Supply[],
) {
  const h = s.home!,
    random = rng(Math.imul(s.seed, 362617) + h.turns * 8191);
  const scored: { p: Site; score: number }[] = [];
  for (const p of candidates) {
    if ((p.kind === 'berries' && s.bag.berries >= 6) || h.recent.includes(p.id)) continue;
    const fresh = !explored.has(tile(p.x, p.z));
    const d = Math.hypot(s.x - p.x, s.z - p.z);
    const across = (s.z - riverZ(s.x)) * (p.z - riverZ(p.x)) < 0;
    if (d < 2) continue;
    const value =
      p.kind === 'cairn'
        ? 4
        : missing.includes(p.kind as Supply)
          ? 3.5
          : s.bag[p.kind as Supply] === 0
            ? 1.25
            : 0;
    let edge = 0;
    if (fresh)
      for (const [dx, dz] of [
        [0, 5],
        [5, 0],
        [-5, 0],
        [0, -5],
      ])
        if (!explored.has(tile(p.x + dx, p.z + dz))) edge += 0.65;
    const score = value + edge + (fresh ? 4 : 0) + random() * 4.1 - 0.082 * d - (across ? 2 : 0);
    scored.push({ p, score });
  }
  return scored.sort((a, b) => b.score - a.score).map((a) => a.p);
}
export function remember(h: Home, site: Site) {
  h.recent.push(site.id);
  if (h.recent.length > 10) h.recent.shift();
}
