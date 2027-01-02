import type { PlaceId, Rgb } from '../core/types';
import type { Tag } from './parts';

/** Someone you can meet out there. You know them by their seal, their car and how they drive. */
export interface Rival {
  id: string;
  name: string; jp: string;
  crew: CrewId;
  /** The same one their graphics are for when you win them (run/cars.ts), and the body drawn for them (cars/looks.ts). */ car: string; paint: Rgb;
  /** The graphics they race in (cars/livery-famous.ts), and the lower half and the wheels to go with them, as on a Skin (run/cars.ts). */ livery?: string; paint2?: Rgb; rims?: Rgb;
  boss?: 1 | 2 | 3;
  /** Acts they turn up in, first to last. */
  acts: [number, number];
  places: PlaceId[];
  /** Only out when it's raining, or only when it's clear. */
  sky?: 'rain' | 'clear';
  /** What they carry, and what they'd like of yours. */
  tags: Tag[];
  /** 0–1 each, turned into a RivalSkill by the run: quick on the straight, brave in corners, blocks and barges, stomach for it. */
  drive: { pace: number; corner: number; rough: number; nerve: number };
}

/** Who they drive with. It's painted on their doors (cars/). */
export type CrewId = 'shift' | 'service' | 'mirror' | 'watch' | 'none';

const GOLD: Rgb = [0.62, 0.4, 0.16];
export const RIVALS: Rival[] = [
  {
    id: 'aoi', name: 'Aoi Tachibana', jp: '橘 葵', crew: 'shift', car: 'hako', paint: [0.93, 0.93, 0.88], livery: 'soba', paint2: [0.93, 0.93, 0.88], acts: [1, 2], places: ['inner', 'bayshore'],
    tags: ['nerve', 'body'], drive: { pace: 0.15, corner: 0.55, rough: 0.1, nerve: 0.35 },
  },
  {
    id: 'ogawa', name: 'Shigeo Ogawa', jp: '小川 茂雄', crew: 'service', car: 'kaku', paint: [0.96, 0.76, 0.08], livery: 'hornet', paint2: [0.09, 0.09, 0.13], rims: [0.07, 0.07, 0.09], acts: [1, 2], places: ['bayshore', 'coast'],
    tags: ['draft', 'body'], drive: { pace: 0.4, corner: 0.2, rough: 0.25, nerve: 0.6 },
  },
  {
    id: 'rin', name: 'Rin Kujo', jp: '九条 凛', crew: 'mirror', car: 'kitsune', paint: [0.8, 0.12, 0.1], livery: 'coast', rims: [0.72, 0.72, 0.7], acts: [1, 3], places: ['coast', 'inner', 'bayshore'],
    tags: ['draft', 'nerve'], drive: { pace: 0.5, corner: 0.5, rough: 0.05, nerve: 0.55 },
  },
  {
    id: 'ran', name: 'Ran Kujo', jp: '九条 蘭', crew: 'mirror', car: 'kitsune', paint: [0.95, 0.94, 0.9], livery: 'west', rims: [0.6, 0.08, 0.07], acts: [1, 3], places: ['coast', 'inner', 'touge'],
    tags: ['boost', 'heat'], drive: { pace: 0.65, corner: 0.45, rough: 0.65, nerve: 0.3 },
  },
  {
    id: 'amamiya', name: 'Sei Amamiya', jp: '雨宮 聖', crew: 'none', car: 'suisei', paint: [0.1, 0.62, 0.56], livery: 'squall', rims: [0.72, 0.74, 0.8], acts: [1, 3], places: ['inner', 'bayshore', 'coast', 'touge'], sky: 'rain',
    tags: ['rain', 'slide'], drive: { pace: 0.55, corner: 0.8, rough: 0.05, nerve: 0.65 },
  },
  {
    id: 'morita', name: 'Genzo Morita', jp: '森田 源三', crew: 'watch', car: 'hachi', paint: [0.94, 0.94, 0.9], livery: 'oil', paint2: [0.94, 0.94, 0.9], rims: [0.8, 0.8, 0.76], acts: [1, 2], places: ['touge'],
    tags: ['slide', 'body'], drive: { pace: 0.1, corner: 0.85, rough: 0.2, nerve: 0.5 },
  },
  {
    id: 'koto', name: 'Koto Hayase', jp: '早瀬 琴', crew: 'none', car: 'suisei', paint: [0.09, 0.13, 0.36], livery: 'sash', rims: GOLD, acts: [1, 3], places: ['inner', 'bayshore'],
    tags: ['tunnel', 'boost'], drive: { pace: 0.6, corner: 0.55, rough: 0.1, nerve: 0.45 },
  },
  {
    id: 'baku', name: 'DJ Baku', jp: '獏', crew: 'shift', car: 'kitsune', paint: [0.3, 0.68, 0.14], livery: 'jade', rims: [0.5, 0.28, 0.12], acts: [2, 3], places: ['bayshore', 'inner'],
    tags: ['nerve', 'money'], drive: { pace: 0.7, corner: 0.4, rough: 0.3, nerve: 0.35 },
  },
  {
    id: 'tetsu', name: 'Tetsu Oyama', jp: '大山 鉄', crew: 'service', car: 'raijin', paint: [0.92, 0.42, 0.08], livery: 'hound', rims: [0.1, 0.1, 0.13], acts: [1, 3], places: ['bayshore', 'inner', 'touge'],
    tags: ['damage', 'body'], drive: { pace: 0.45, corner: 0.35, rough: 0.95, nerve: 0.7 },
  },
  {
    id: 'nami', name: 'Nami Isobe', jp: '磯部 奈美', crew: 'shift', car: 'hako', paint: [0.5, 0.76, 0.9], livery: 'tide', paint2: [0.5, 0.76, 0.9], rims: [0.72, 0.74, 0.76], acts: [2, 3], places: ['coast', 'bayshore'],
    tags: ['money', 'draft'], drive: { pace: 0.4, corner: 0.6, rough: 0.55, nerve: 0.75 },
  },
  {
    id: 'hoshino', name: 'Mr Hoshino', jp: '星野先生', crew: 'watch', car: 'hachi', paint: [0.1, 0.2, 0.56], livery: 'comet', paint2: [0.1, 0.2, 0.56], rims: GOLD, acts: [2, 3], places: ['touge', 'coast'], sky: 'clear',
    tags: ['slide', 'nerve'], drive: { pace: 0.45, corner: 0.75, rough: 0, nerve: 0.4 },
  },
  {
    id: 'kuroda', name: 'Madam Kuroda', jp: '黒田', crew: 'service', car: 'oukan', paint: [0.07, 0.07, 0.1], livery: 'pinstripe', paint2: [0.07, 0.07, 0.1], rims: GOLD, boss: 1, acts: [1, 1], places: ['inner', 'bayshore'],
    tags: ['body', 'draft', 'money'], drive: { pace: 0.45, corner: 0.45, rough: 0.5, nerve: 0.75 },
  },
  {
    id: 'yagi', name: 'Yagi', jp: '八木', crew: 'watch', car: 'hachi', paint: [0.82, 0.1, 0.08], livery: 'summit', paint2: [0.07, 0.07, 0.1], rims: [0.72, 0.72, 0.72], boss: 2, acts: [2, 2], places: ['touge', 'coast'],
    tags: ['slide', 'rain', 'body'], drive: { pace: 0.55, corner: 0.95, rough: 0.2, nerve: 0.85 },
  },
  {
    id: 'shirakawa', name: 'Shirakawa', jp: '白川', crew: 'none', car: 'shiro', paint: [0.86, 0.88, 0.92], livery: 'wanted', rims: [0.72, 0.74, 0.78], boss: 3, acts: [3, 3], places: ['bayshore', 'coast'],
    tags: ['draft', 'boost', 'nerve', 'tunnel'], drive: { pace: 0.85, corner: 0.75, rough: 0.1, nerve: 0.95 },
  },
];
export const rivalById = (id: string): Rival => RIVALS.find((r) => r.id === id) ?? RIVALS[0]!;
export const BOSSES = ['kuroda', 'yagi', 'shirakawa'] as const;
