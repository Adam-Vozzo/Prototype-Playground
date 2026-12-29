import { campaign, journey, type Course, type Goal, type Point } from './course.ts';
import { completionModelStart, models, zoneModelStart } from './wardrobe.ts';
import { zones } from './zones.ts';

export const zoneSize = 16;
export const saveKey = 'slingkin:save:4';
const priorAtlas = 'slingkin:save:3';
// These routes retain their original landing coordinates in this edition.
const sameTerrain = new Set([0, 1, 18, 34, 48, 64, 80, 96, 112, 128, 144, 161, 176, 191]);
const original = 'slingkin:save:1', connected = 'slingkin:save:2';

type Score = { shots: number; gems: number; rescued: boolean; fruit?: boolean };
type Checkpoint = { shots: number; gems: number[]; rescued: boolean; feet: Point; angle: number; facing?: number };
export type Book = (Score | null)[];
export type Progress = {
  level: number;
  book: Book;
  runs: Record<number, Checkpoint>;
  audio: boolean;
  music: boolean;
  zoom: number;
  model: number;
  unlocked: number[];
  gift?: number;
  reunions: number[];
  completions: number[];
};

// Story levels aren't necessarily the first four course IDs in a zone.
const chapters = zones.map((_, zone) =>
  campaign.filter(id => Math.floor(id / zoneSize) === zone));

export function storyFriends(book: Book, zone: number) {
  return chapters[zone]?.filter(id => book[id]?.rescued).length ?? 0;
}

function reunited(book: Book, zone: number) {
  return chapters[zone]?.length > 0 && storyFriends(book, zone) === chapters[zone].length;
}

function grantReunions(state: Progress) {
  for (const zone of chapters.keys()) {
    const id = zoneModelStart + zone;
    if (state.unlocked.includes(id) || !reunited(state.book, zone)) continue;
    state.unlocked.push(id);
    state.reunions.push(id);
  }
}

// The first full set opens a chest. Subsequent chests take two sets.
// Only improvements to a level's best gem count fill the meter.
const chestPool = Array.from({ length: zoneModelStart - 1 }, (_, i) => i + 1);
const firstCost = 3, cost = 6;
export const chestCost = (chestNumber: number) => chestNumber === 1 ? firstCost : cost;
export function chestMeter(book: Book) {
  const total = tally(book).gems;
  const extra = total - firstCost;
  const earned = Math.min(chestPool.length, 1 + Math.floor(extra / cost));
  return { earned, full: earned === chestPool.length,
    gems: extra < 0 ? total : extra % cost, goal: chestCost(earned + 1) };
}

function grantChests(state: Progress) {
  const { earned } = chestMeter(state.book);
  const locked = chestPool.filter(id => !state.unlocked.includes(id));
  let gift: number | undefined;
  while (chestPool.length - locked.length < earned) {
    const [id] = locked.splice(Math.floor(Math.random() * locked.length), 1);
    state.unlocked.push(id);
    gift = id;
  }
  return gift;
}

export function equipModel(state: Progress, id: number) {
  if (state.unlocked.includes(id)) state.model = id;
}

// A stable id addresses the save. Display positions and the Next button use
// the order of the chosen route, never the adjacency of ids in that save.
export function routes(story: number[], count: number) {
  const inStory = new Set(story);
  const bonus = Array.from({ length: count }, (_, i) => i).filter(i => !inStory.has(i));
  const optional = (n: number) => !inStory.has(n);
  const chapter = (zone: number, extra = false) =>
    (extra ? bonus : story).filter(n => Math.floor(n / zoneSize) === zone);
  const number = (n: number) => {
    const zone = Math.floor(n / zoneSize);
    const pos = chapter(zone, optional(n)).indexOf(n);
    return (zone + 1) + '-' + (optional(n) ? 'B' : '') + (pos + 1);
  };
  const next = (book: Book, n: number) => {
    const sequence = optional(n) ? bonus : story;
    return sequence[sequence.indexOf(n) + 1] ?? story.find(i => !book[i]) ?? story[0];
  };
  const finale = (book: Book, n: number, prior: Score | null) => inStory.has(n) &&
    ((!prior && story.every(i => book[i])) || (!prior?.fruit && story.every(i => book[i]?.fruit)));
  return { optional, chapter, number, next, finale, bonus };
}

// Award the route before the full journey if both finish on the same flag.
// The saved model IDs follow this order, independent of which route came first.
const completionRoutes = [campaign, routes(campaign, journey.length).bonus, journey.map((_, i) => i)];

export function completionProgress(book: Book, id: number) {
  const route = completionRoutes[id - completionModelStart];
  return { clear: route.filter(i => book[i]).length, total: route.length };
}

function completed(book: Book, id: number) {
  return completionRoutes[id - completionModelStart]?.every(i => book[i]);
}

function grantCompletions(state: Progress) {
  for (const index of completionRoutes.keys()) {
    const id = completionModelStart + index;
    if (state.unlocked.includes(id) || !completed(state.book, id)) continue;
    state.unlocked.push(id);
    state.completions.push(id);
  }
}

function validShots(n: number) {
  return Number.isSafeInteger(n) && n > 0;
}

// Carry over rewards by stable course id. Only resume an unfinished
// attempt if the saved landing and pickups belong to this layout.
export function readProgress(courses: Course[], storage?: Pick<Storage, 'getItem'>): Progress {
  const state: Progress = { level: 0, book: Array(courses.length).fill(null), runs: {}, audio: true, music: true, zoom: 1,
    model: 0, unlocked: [0], reunions: [], completions: [] };
  if (!storage) return state;
  for (const key of [saveKey, priorAtlas, connected, original]) {
    try {
      const raw = storage.getItem(key);
      if (!raw) continue;
      const data = JSON.parse(raw);
      if (!Array.isArray(data?.book)) continue;
      const legacy = key === original;
      const index = (n: number) => legacy ? Math.floor(n / 4) * zoneSize + n % 4 : n;
      if (Number.isInteger(data.level) && courses[index(data.level)]) state.level = index(data.level);
      state.audio = data.audio !== false;
      state.music = data.music !== false;
      if (Number.isFinite(data.zoom) && data.zoom > 0) state.zoom = data.zoom;
      for (let n = 0; n < (legacy ? 12 : courses.length); n++) {
        const target = index(n), course = courses[target];
        if (!course) continue;
        const score = data.book[n];
        if (score && validShots(score.shots)) {
          const gems = Number.isInteger(score.gems) ? Math.max(0, Math.min(3, score.gems)) : 0;
          const entry: Score = { shots: score.shots, rescued: score.rescued === true, gems };
          // A revised par must never take back fruit earned on an earlier layout.
          if (!legacy && (score.fruit === true || score.crowned === true) && gems === 3 && entry.rescued) entry.fruit = true;
          state.book[target] = entry;
        }
        const compatible = key === saveKey || (key === priorAtlas && sameTerrain.has(n));
        const run = compatible && data.runs?.[n];
        if (!run || !validShots(run.shots) || !Array.isArray(run.gems) || run.gems.length > 3) continue;
        const { x, y, z } = run.feet ?? {};
        if (![x, y, z, run.angle].every(Number.isFinite) || Math.max(Math.abs(x), Math.abs(y), Math.abs(z)) > 5000) continue;
        const gems: number[] = [];
        for (const id of run.gems) {
          if (Number.isInteger(id) && course.gems[id] && !gems.includes(id) && canCollect(course.goal, gems.length, id)) gems.push(id);
        }
        state.runs[n] = { shots: run.shots, gems, rescued: run.rescued === true, feet: { x, y, z }, angle: run.angle };
        if (Number.isFinite(run.facing)) state.runs[n].facing = run.facing;
      }
      const { earned } = chestMeter(state.book);
      let chests = 0, lastChest = 0;
      if (Array.isArray(data.unlocked)) {
        for (const id of data.unlocked) {
          if (!Number.isInteger(id) || !models[id] || state.unlocked.includes(id)) continue;
          if (id < zoneModelStart) {
            if (chests >= earned) continue;
            chests++;
            lastChest = id;
          } else if (id < completionModelStart) {
            if (!reunited(state.book, id - zoneModelStart)) continue;
          } else if (!completed(state.book, id)) continue;
          state.unlocked.push(id);
        }
      }
      if (lastChest && data.gift === lastChest) state.gift = lastChest;
      // Restore only earned awards still awaiting acknowledgement. A returning
      // player may have a chest, a reunion and two completions from one clear.
      state.reunions = state.unlocked.filter(id => id >= zoneModelStart && id < completionModelStart &&
        Array.isArray(data.reunions) && data.reunions.includes(id));
      state.completions = state.unlocked.filter(id => id >= completionModelStart &&
        Array.isArray(data.completions) && data.completions.includes(id));
      // Previous saves get their chest credit silently. Newly recognised
      // reunions and completions receive the same fanfare as a live clear.
      grantChests(state);
      grantReunions(state);
      grantCompletions(state);
      equipModel(state, data.model);
      break;
    } catch { /* Try the original save, then play in memory. */ }
  }
  return state;
}

export function earnsFruit(run: Score, par: number) {
  return run.gems === 3 && run.rescued && run.shots <= par + 2;
}

export function recordClear(state: Progress, n: number, shots: number, gems: number, rescued: boolean, par: number) {
  const best = state.book[n];
  const result: Score = { shots: Math.min(best?.shots ?? Infinity, shots), gems: Math.max(best?.gems ?? 0, gems),
    rescued: rescued || !!best?.rescued };
  // Fast and thorough clears can be separate records. Golden fruit requires both
  // on the same run, so it can't be inferred from those lifetime bests.
  if (best?.fruit || earnsFruit({ shots, gems, rescued }, par)) result.fruit = true;
  state.book[n] = result;
  delete state.runs[n];
  const gift = grantChests(state);
  if (gift !== undefined) state.gift = gift;
  grantReunions(state);
  grantCompletions(state);
}

export function tally(book: Book, start = 0, length = book.length) {
  let gems = 0, friends = 0, clear = 0, fruit = 0;
  for (let i = start; i < start + length; i++) {
    const r = book[i];
    if (r) { gems += r.gems; friends += Number(r.rescued); fruit += Number(!!r.fruit); clear++; }
  }
  return { gems, friends, clear, fruit };
}

export function canCollect(goal: Goal, taken: number, id: number) {
  return goal !== 'relay' || id === taken;
}

export function objective(course: Course, collected: Set<number>, rescued: boolean, feet: Point) {
  const { goal, cache, gems, stops } = course;
  if (goal !== 'flag' && goal !== 'friend' && collected.size < gems.length) {
    const distance = (p: Point) => Math.hypot(p.x - feet.x, p.y - feet.y, p.z - feet.z);
    const next = goal === 'relay' ? gems[collected.size] :
      gems.filter((_, i) => !collected.has(i)).reduce((a, b) => distance(a) < distance(b) ? a : b);
    return { next, locked: true, label: goal === 'relay' ? 'Gem ' + (collected.size + 1) + ' in order'
      : goal === 'all' && !rescued ? '3 gems + friend' : 'Collect all gems' };
  }
  if ((goal === 'all' || goal === 'friend') && !rescued) return { next: cache, locked: true, label: 'Rescue your friend' };
  return { next: stops.at(-1)!, locked: false, label: 'Reach the flag' };
}
