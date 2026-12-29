import type { Merge, Run } from './engine.ts';

export type Growth = Record<number, number>;
export const form = (value: number) => Math.min(2048, value);
export const ranks = Array.from({ length: 11 }, (_, i) => 2 ** (i + 1));

// Lifetime XP thresholds. A 4 trains both when two 2s meet and when two
// 4s meet. Rare species need far fewer encounters to change shape.
const thresholds: Record<number, number[]> = {
  2:    [22, 55, 98, 150, 212, 283, 365, 457, 560, 673, 800],
  4:    [32, 86, 160, 248, 350, 468, 605, 760, 930, 1120, 1330],
  8:    [22, 52, 94, 140, 198, 265, 340, 425, 520, 625, 740],
  16:   [13, 30, 52, 80, 114, 152, 195, 243, 296, 355, 420],
  32:   [8, 17, 28, 41, 57, 74, 94, 116, 140, 167, 196],
  64:   [5, 10, 16, 23, 31, 40, 50, 61, 73, 86, 100],
  128:  [3, 6, 9, 13, 17, 22, 27, 33, 39, 46, 54],
  256:  [2, 4, 6, 8, 11, 14, 17, 21, 25, 29, 34],
  512:  [2, 3, 4, 6, 8, 10, 12, 14, 17, 20, 24],
  1024: [2, 3, 4, 5, 6, 7, 8, 10, 12, 14, 16],
  2048: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
};
export const maxLevel = thresholds[2].length + 1;
export const milestones = (value: number) => thresholds[form(value)];

export function stageOf(growth: Growth, value: number) {
  const xp = growth[form(value)] ?? 0;
  const next = milestones(value).findIndex(n => n > xp);
  return next < 0 ? maxLevel : next + 1;
}

// Both the roster and live strip show progress within the current level.
export function trainingProgress(growth: Growth, value: number) {
  const level = stageOf(growth,value);
  const goals = milestones(value);
  const total = growth[form(value)] ?? 0;
  const start = goals[level - 2] ?? 0;
  const target = (goals[level - 1] ?? start) - start;
  const xp = total - start;
  return { level, xp, target, total, fraction:target ? xp / target : 1 };
}

export function train(xp: Growth, merges: Merge[]) {
  const growth = { ...xp };
  const evolved: { value: number; at: number }[] = [];
  for (const { value, at } of merges) {
    // A pair above 2048 can only train the last form once.
    for (const rank of new Set([form(value / 2), form(value)])) {
      const n = (growth[rank] ?? 0) + 1;
      growth[rank] = n;
      if (milestones(rank).includes(n)) evolved.push({ value: rank, at });
    }
  }
  return { growth, evolved };
}

// Stars belong to the critters that the player matched, in any direction.
// Every evolution triples that pair's payout. All matches on a single
// swipe use the levels just earned, independent of the order of the rows.
export const pairStars = (value: number, level: number) => form(value) / 2 * 3 ** (level - 1);

export const zones = [
  { name:'Dewdrop Dock',     stars:1,      goal:2_500,       spots:[1,2],           host:2 },
  { name:'Petal Path',       stars:10,     goal:27_500,      spots:[0,3,12,15],     host:4 },
  { name:'Raindrop Port',    stars:50,     goal:230_000,     spots:[1,5,9,13],      host:8 },
  { name:'Honeyhill Town',   stars:500,    goal:1_650_000,   spots:[1,2,4,7,8,11,13,14], host:16 },
  { name:'Snowbell Pass',    stars:5_000,  goal:10_000_000,  spots:[5,6,9,10],      host:32 },
  { name:'Aurora Peak',      stars:50_000, goal:62_000_000, spots:[],              host:64 },
];

export function zoneGlows(zone: number, i: number) {
  return zones[zone - 1].spots.includes(i);
}

export function scoreMove(run: Run, merges: Merge[], board: number[], spawn: number,
  slides: { from: number; to: number }[], xp: Growth) {
  const { growth } = train(xp, merges);
  const rewards = merges.map(({at,value:result}) => {
    const value = form(result / 2);
    return { value, at, stars:pairStars(value,stageOf(growth,value)) };
  });
  // A badge pays once for each marked critter that actually merged.
  const rule = zones[run.zone - 1];
  let sparks = 0;
  const lights: number[] = [];
  for (const {from,to} of slides) {
    if (!run.lights.includes(from)) continue;
    if (merges.some(m => m.at === to)) sparks += rule.stars;
    else if (!rule.spots.length && !merges.length) lights.push(to);
  }
  if (rule.spots.length) {
    for (const i of rule.spots) if (board[i]) lights.push(i);
  } else lights.push(spawn);
  const gain = rewards.reduce((sum, r) => sum + r.stars, sparks);
  return { gain, sparks, rewards, lights };
}
