import { allParts, blankBuild, families } from './traits.ts';
import type { Build, Family, Part } from './traits.ts';
import { allSpecies } from './bestiary.ts';
import type { Species } from './bestiary.ts';
import { readArchive } from './history.ts';
import type { Archive } from './history.ts';
import { clamp } from './world.ts';

export interface Journal {
  runs: number;
  best: number;
  wins: number;
  winterWins: number;
  echoWins: number;
  lanternWins: number;
  bestGold: number;
  tideWins: number;
  bestPearls: number;
  archive: Archive;
  wildForms: Family[];
  wildWins: Family[];
  champion: Build | null;
  known: Part[];
  seen: Species[];
  pinned: Part | null;
  effects: number;
  music: number;
  quiet: boolean;
}
const saveKey = 'moltwood:fieldbook:1';
let revision = 0;

function stored(kind: 'localStorage' | 'sessionStorage') {
  try {
    const record = JSON.parse(window[kind].getItem(saveKey) || 'null');
    if (!Array.isArray(record?.known) || !record.known.every((key: unknown) => typeof key === 'string')) return null;
    if (record.revision != null && (!Number.isSafeInteger(record.revision) || record.revision < 0)) return null;
    if (record.seen != null && !Array.isArray(record.seen)) return null;
    for (const key of ['runs', 'best', 'wins', 'winterWins', 'echoWins', 'lanternWins', 'tideWins']) {
      if (record[key] != null && (!Number.isSafeInteger(record[key]) || record[key] < 0)) return null;
    }
    return record;
  } catch { /* A denied or damaged store must not hide a readable copy. */ }
  return null;
}
export function readJournal(): Journal {
  const base: Journal = { archive:{}, runs: 0, best: 0, wins: 0, winterWins: 0, echoWins: 0, lanternWins: 0, bestGold: 0, tideWins: 0, bestPearls: 0, wildForms:[], wildWins:[], champion:null, known: [], seen: [], pinned: null, effects: .72, music: .62,
    quiet: matchMedia('(prefers-reduced-motion: reduce)').matches };
  try {
    const local = stored('localStorage'), session = stored('sessionStorage');
    const data = session && (!local || (session.revision ?? 0) > (local.revision ?? 0)) ? session : local;
    if (!data) return base;
    revision = Math.max(revision, data.revision ?? 0);
    for (const key of ['runs', 'best', 'wins', 'winterWins', 'echoWins', 'lanternWins', 'tideWins'] as const) {
      if (Number.isSafeInteger(data[key]) && data[key] >= 0) base[key] = data[key];
    }
    if (base.wins && Number.isSafeInteger(data.bestPearls) && data.bestPearls>0 && data.bestPearls<=4)base.bestPearls=data.bestPearls;
    if (base.lanternWins && Number.isSafeInteger(data.bestGold) && data.bestGold >= 0 && data.bestGold <= 6) {
      base.bestGold = data.bestGold;
    }
    for (const key of ['effects', 'music'] as const) {
      if (Number.isFinite(data[key])) base[key] = clamp(data[key]);
    }
    if (typeof data.quiet === 'boolean') base.quiet = data.quiet;
    if (Array.isArray(data.known)) base.known = allParts.filter(k => data.known.includes(k));
    if (Array.isArray(data.seen)) base.seen = allSpecies.filter(k => data.seen.includes(k));
    if (base.known.includes(data.pinned)) base.pinned = data.pinned;
    base.archive=readArchive(data.archive);
    if (base.wins) {
      if(Array.isArray(data.wildForms))base.wildForms=families.filter(k=>data.wildForms.includes(k));
      if(Array.isArray(data.wildWins))base.wildWins=base.wildForms.filter(k=>data.wildWins.includes(k));
      // Older journals only remember the victory. Start their trail with Rye's first shape.
      const build = blankBuild();
      for (const part of allParts) {
        const rank=data.champion?.[part];
        if (rank===1 || rank===2) build[part]=rank;
      }
      base.champion=build;
    }
  } catch { /* Some browsers disallow file URL storage. Keep an in-memory journal. */ }
  return base;
}
export function saveJournal(journal: Journal) {
  // A quota error can leave two otherwise valid copies, even inside the same millisecond.
  revision = Math.max(Date.now(), revision + 1);
  const data = JSON.stringify({ ...journal, revision });
  // file:// storage policies differ between browsers. Save independently in each available store.
  for (const store of ['localStorage','sessionStorage'] as const) {
    try { window[store].setItem(saveKey, data); } catch { /* memory only if neither store is available */ }
  }
}
