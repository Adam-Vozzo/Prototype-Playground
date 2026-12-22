// A biome is a template: what things are made of, what turns up where, and how the air looks.
import type { BiomeId, Material, Mood } from './world.ts';

type Weights = readonly (readonly [string, number])[];

/** Six swatches make a whole palette (plus water). Everything else is blended from them. */
export interface Swatches {
  sky: string;
  haze: string;
  mid: string;
  near: string;
  sun: string;
  leaf: readonly [string, string]; // stem → tip
  bloom: string; // the one accent
  glow: string;
  water: string;
}

export interface Biome {
  id: BiomeId;
  name: string;
  line: string;
  /** Dawn, day, dusk, night. */
  times: readonly [Swatches, Swatches, Swatches, Swatches];
  main: readonly Material[]; // what Build starts with, in order of use
  face: Weights;
  faceRate: number;
  floor: Weights;
  floorRate: number;
  hang: Weights;
  hangRate: number;
  gap: Weights;
  gapRate: number;
  plants: Weights;
  plantRate: number;
  mood: Mood;
}

export const BIOME: Record<BiomeId, Biome> = {
  bells: {
    id: 'bells',
    name: 'Bell Ravine',
    line: 'A foundry strung across a gorge',
    times: [
      { sky: '#ecd0b8', haze: '#c9a19b', mid: '#80637a', near: '#241433', sun: '#ffdca6', leaf: ['#3b3a4a', '#a8a860'], bloom: '#e8743c', glow: '#ffd58c', water: '#8a7f96' },
      { sky: '#bccac7', haze: '#94a8a8', mid: '#5d6f78', near: '#211527', sun: '#efe2c3', leaf: ['#2d3f38', '#88a75c'], bloom: '#dd7a3a', glow: '#ffd08a', water: '#54797d' },
      { sky: '#e9a66c', haze: '#bd7560', mid: '#6d3f56', near: '#1d102b', sun: '#ffc27a', leaf: ['#33263a', '#a08a4a'], bloom: '#ff8f4a', glow: '#ffdf9a', water: '#7a4a5e' },
      { sky: '#34506a', haze: '#273e58', mid: '#1b2944', near: '#090915', sun: '#9cc3e0', leaf: ['#12222c', '#3f7f78'], bloom: '#d0703e', glow: '#ffc56e', water: '#1c3a52' },
    ],
    main: ['rock', 'timber', 'stone'],
    face: [['port', 2], ['grille', 2], ['box', 2], ['pipe', 3], ['hatch', 1], ['window', 1]],
    faceRate: 0.2,
    floor: [['mast', 4], ['lamp', 1], ['frame', 1], ['fence', 1], ['pots', 1], ['bell', 1]],
    floorRate: 0.055,
    hang: [['chain', 4], ['cord', 2], ['vine', 5], ['cloth', 1], ['wire', 2]],
    hangRate: 0.075,
    gap: [['wire', 6], ['chain', 3], ['bundle', 2], ['truss', 2], ['beam', 2]],
    gapRate: 0.1,
    plants: [['fern', 5], ['reed', 1], ['shelf', 2], ['shrub', 1]],
    plantRate: 0.3,
    mood: { overgrown: 0.4, ruined: 0.45, wet: 0.35, foggy: 0.45, sunX: -0.5, sunY: 0.7, time: 1, water: 0, weather: 'drift' },
  },
  glass: {
    id: 'glass',
    name: 'Glasshouse Drift',
    line: 'Iron conservatories, burst by what they grew',
    times: [
      { sky: '#efd9c0', haze: '#c9bb98', mid: '#7f8a78', near: '#2b1638', sun: '#fff0c8', leaf: ['#33503f', '#b9cf68'], bloom: '#f2708a', glow: '#fff0a8', water: '#8fa694' },
      { sky: '#d5dba2', haze: '#abba84', mid: '#667f63', near: '#26122f', sun: '#fff5c0', leaf: ['#2c4d2f', '#a0d050'], bloom: '#f27457', glow: '#fff2a0', water: '#6f9a7c' },
      { sky: '#e8b078', haze: '#b98a62', mid: '#6a5a52', near: '#240f2c', sun: '#ffd58a', leaf: ['#2f3f2c', '#b0a848'], bloom: '#ff6a6a', glow: '#ffe08a', water: '#8a7460' },
      { sky: '#29506a', haze: '#1e3f50', mid: '#152c38', near: '#0b0714', sun: '#a4d8d0', leaf: ['#10302c', '#3fb08a'], bloom: '#e8669a', glow: '#d8ff9a', water: '#174650' },
    ],
    main: ['glass', 'brick', 'lattice'],
    face: [['window', 3], ['grille', 2], ['pipe', 2], ['box', 1], ['fan', 1]],
    faceRate: 0.2,
    floor: [['tree', 2], ['lamp', 1], ['tank', 1], ['pots', 3], ['fence', 1], ['pillar', 1]],
    floorRate: 0.05,
    hang: [['vine', 10], ['cord', 1], ['hose', 1], ['chain', 1]],
    hangRate: 0.14,
    gap: [['wire', 3], ['beam', 2], ['truss', 2], ['bundle', 1]],
    gapRate: 0.07,
    plants: [['leaf', 5], ['fern', 3], ['curl', 3], ['reed', 2], ['shrub', 3], ['shelf', 1]],
    plantRate: 0.75,
    mood: { overgrown: 0.75, ruined: 0.4, wet: 0.55, foggy: 0.4, sunX: 0.45, sunY: 0.8, time: 1, water: 34, weather: 'drift' },
  },
  kilns: {
    id: 'kilns',
    name: 'Kiln Ward',
    line: 'Ovens that never quite went out',
    times: [
      { sky: '#d9a583', haze: '#a37567', mid: '#5a4554', near: '#101726', sun: '#ffc894', leaf: ['#33383c', '#8f9678'], bloom: '#46c8ba', glow: '#ff9a48', water: '#6a5a68' },
      { sky: '#d19e70', haze: '#9c6b56', mid: '#523f4a', near: '#0e1522', sun: '#ffbe80', leaf: ['#323a36', '#929670'], bloom: '#3fc0b4', glow: '#ff8f3e', water: '#5a4c54' },
      { sky: '#c4623e', haze: '#873f38', mid: '#46283c', near: '#0a101d', sun: '#ff9a5a', leaf: ['#2a2a34', '#7f7a5c'], bloom: '#4fd6c8', glow: '#ffa04a', water: '#55303c' },
      { sky: '#3a3048', haze: '#2a2438', mid: '#1b1a2c', near: '#05070e', sun: '#c08a78', leaf: ['#16191f', '#4a5a50'], bloom: '#36b0a8', glow: '#ff7f30', water: '#241e30' },
    ],
    main: ['brick', 'stone', 'plate'],
    face: [['hatch', 3], ['grille', 3], ['pipe', 4], ['duct', 2], ['box', 2], ['port', 1], ['fan', 1]],
    faceRate: 0.24,
    floor: [['pots', 6], ['lamp', 1], ['engine', 1], ['tank', 1], ['mast', 1], ['kiln', 1]],
    floorRate: 0.06,
    hang: [['chain', 5], ['cord', 3], ['hose', 2], ['cloth', 2], ['wire', 1]],
    hangRate: 0.08,
    gap: [['truss', 3], ['chain', 3], ['wire', 3], ['beam', 2], ['hose', 1]],
    gapRate: 0.09,
    plants: [['shelf', 3], ['curl', 1], ['shrub', 1], ['reed', 1]],
    plantRate: 0.14,
    mood: { overgrown: 0.18, ruined: 0.5, wet: 0.2, foggy: 0.5, sunX: 0.2, sunY: 0.35, time: 1.35, water: 0, weather: 'drift' },
  },
};

export function pickWeighted(list: Weights, u: number): string {
  let sum = 0;
  for (const [, w] of list) sum += w;
  u *= sum;
  for (const [k, w] of list) if ((u -= w) < 0) return k;
  return list[list.length - 1][0];
}
