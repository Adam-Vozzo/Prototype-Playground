import { age, seasonAt, seasonLength, seasons, yearLength, type Season } from './seasons.ts';
import type { State, Site } from './roam.ts';
import { has } from './roads.ts';

export const species = {
  autumn: 'Rowan',
  winter: 'Star pine',
  spring: 'Flowering cherry',
  summer: 'Wild apple',
};
export const gifts = {
  autumn: 'Refill the berry pouch',
  winter: 'Store 2 logs at home',
  spring: 'Store 3 meals at home',
  summer: 'Restore energy',
};
type Tree = { season: Season; planted: number; picked: number };
export interface Groves {
  trees: Record<number, Tree>;
  watch: boolean;
  target: number;
  stock: Season | null;
}
export function groveSave(raw?: Groves, now = 0): Groves {
  const g: Groves = {
    trees: {},
    watch: raw?.watch === true,
    target: Number.isSafeInteger(raw?.target) ? raw!.target : -1,
    stock: raw?.stock && seasons.includes(raw.stock) ? raw.stock : null,
  };
  for (const [id, t] of Object.entries(raw?.trees ?? {}).slice(0, 17)) {
    if (
      !Number.isSafeInteger(+id) ||
      !t ||
      !seasons.includes(t.season) ||
      !Number.isFinite(t.planted) ||
      t.planted < 0 ||
      t.planted > now
    )
      continue;
    g.trees[+id] = {
      season: t.season,
      planted: t.planted,
      picked: Number.isSafeInteger(t.picked) ? t.picked : -1,
    };
  }
  return g;
}
export const treeCount = (s: State) => Object.keys(s.groves.trees).length;
// The gardeners keep unused seedlings at the lodge. Their variety is
// determined when the ranger starts the walk, even if he crosses a season en route.
export function stock(s: State, total = 17) {
  if (!has(s, 'festival')) return 0;
  const start = seasonAt({ ...s, time: s.roads!.celebrated });
  return Math.max(0, Math.min(total, 1 + seasonAt(s) - start) - treeCount(s));
}
export function treeAt(s: State, p: Site) {
  const t = s.groves?.trees[p.id];
  if (!t || p.kind !== 'cairn') return;
  const growth = Math.min(1, Math.max(0, (s.time - t.planted) / yearLength));
  const stamp = Math.floor(age(s) / seasonLength);
  return {
    season: t.season,
    growth,
    ripe: growth >= 1 && t.picked !== stamp && t.season === seasons[stamp % 4],
  };
}
export function harvestTree(s: State, p: Site, max: number) {
  const tree = treeAt(s, p);
  if (!tree?.ripe) return;
  const f = s.farm!,
    home = s.home!;
  switch (tree.season) {
    case 'autumn':
      if (s.bag.berries >= 6) return;
      s.bag.berries = 6;
      break;
    case 'winter':
      if (f.wood >= 8) return;
      f.wood = Math.min(8, f.wood + 2);
      break;
    case 'spring':
      if (f.food >= 12) return;
      f.food = Math.min(12, f.food + 3);
      break;
    case 'summer':
      if (home.energy > max * 0.8) return;
      home.energy = max;
      break;
  }
  s.groves.trees[p.id].picked = seasonAt(s);
  return (
    species[tree.season] +
    ' · ' +
    {
      autumn: 'Berry pouch full',
      winter: 'Woodpile topped up',
      spring: 'Meals sent home',
      summer: 'Rested in the shade',
    }[tree.season]
  );
}
