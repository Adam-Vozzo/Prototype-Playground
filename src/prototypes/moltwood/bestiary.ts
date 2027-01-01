import { habitat, wet } from './world.ts';
import type { Land, Point } from './world.ts';

interface Entry {
  name: string;
  role: 'grazer' | 'hunter' | 'guardian';
  hp: number;
  speed: number;
  r: number;
  hue: string;
  note: string;
}

export const species = {
  peep: { name: 'Skypip', role: 'grazer', hp: 2, speed: 44, r: 7, hue: '#69e2eb',
    note: 'Pounce over a calling Skypip. Your next pounce near a hunter sends it swooping in to turn darts back.' },
  snail: { name: 'Thimble', role: 'grazer', hp: 4, speed: 19, r: 9, hue: '#ffe05b',
    note: 'Pounce to roll one. Follow its foam to cross faster, block darts and grip ice. A Lotus shell restores your shield.' },
  hare: { name: 'Windhare', role: 'grazer', hp: 3, speed: 57, r: 9, hue: '#edf38e',
    note: 'Fruit tumbles from its ears. Save a calling hare and pounce near a hunter to dig up a feast.' },
  ray: { name: 'Lotus ray', role: 'grazer', hp: 5, speed: 42, r: 10, hue: '#f99cc9',
    note: 'A fed ray mends a heart. Save a calling ray and pounce near a hunter to gain a shield.' },
  fox: { name: 'Cinderfox', role: 'hunter', hp: 7, speed: 54, r: 10, hue: '#f67045',
    note: 'Watch for a long coral strip. Sidestep or pounce during the final gold arrows.' },
  newt: { name: 'Rivermouth', role: 'hunter', hp: 9, speed: 50, r: 11, hue: '#58cdb8',
    note: 'Water only makes this hunter faster. Cross the bank to break a chase.' },
  spitter: { name: 'Dartcap', role: 'hunter', hp: 6, speed: 38, r: 9, hue: '#dd75d7',
    note: 'Spits a fan of spores from a distance. Pounce through them to send them back.' },
  mole: { name: 'Coalnut', role: 'hunter', hp: 12, speed: 41, r: 12, hue: '#fa983c',
    note: 'Breaks the soil under your feet. The coral circle marks its landing.' },
  bat: { name: 'Inkmoth', role: 'hunter', hp: 7, speed: 57, r: 9, hue: '#ae86f5',
    note: 'A hunter of Moonfen. After the first dart it banks and darts again.' },
  boar: { name: 'Hollowback', role: 'guardian', hp: 146, speed: 62, r: 22, hue: '#ff9949',
    note: 'Puffballs sprout in its tracks. Pounce on a gold root to break its guard. A Thunder tail gives you extra reach.' },
  owl: { name: 'Nightkite', role: 'guardian', hp: 216, speed: 78, r: 20, hue: '#bda0fc',
    note: 'Catch a gold feather when it climbs. Silk wings or Feather ears let you pounce at the bird itself.' },
  toad: { name: 'The Gullet', role: 'guardian', hp: 282, speed: 71, r: 24, hue: '#8ae89e',
    note: 'Inhales fruit to heal. Feed it a decoy or rolling shell. With a Burr coat, pounce straight into its mouth.' },
  heron: { name: 'Needlebill', role: 'hunter', hp: 12, speed: 31, r: 12, hue: '#7ca2ed',
    note: 'It strikes splashes near shallows and pearl beds. Swim quietly with fins, leap through the gold ring or roll a Thimble into the water.' },
  saw: { name:'Glintsaw', role:'hunter', hp:1, speed:246, r:14, hue:'#34bdd9',
    note:'After dawn, flee to sand or turn its gold bill with a pounce or a Thimble wake. The returning fish refills your pearls and scatters hunters.' },
  stag: { name: 'Rimeheart', role: 'guardian', hp: 346, speed: 84, r: 25, hue: '#8bf1f2',
    note: 'A winter visitor. Slip between the rows of crystals. Pounce through two gold-footed spires to break its guard.' },
} as const satisfies Record<string, Entry>;

export type Species = keyof typeof species;
export const guardians: Species[] = ['boar', 'owl', 'toad'];
export const allSpecies = Object.keys(species) as Species[];
export const flies = (kind: Species) => kind === 'owl' || kind === 'peep' || kind === 'bat' || kind === 'ray';

/** An opening in the undergrowth draws a local grazer, including a ray where the ground is wet. */
export function grazer(land: Land, p: Point, t: number): Species {
  const zone = habitat(land, p.x, p.y);
  if (wet(land, p.x, p.y)) return 'ray';
  if (zone === 0 && t < .56) return 'hare';
  if (zone === 1 && t < .49) return 'ray';
  return 'peep';
}

/** A roll selects an ecological niche before the local species. Shorelines blend both pools. */
export function resident(land: Land, p: Point, t: number, hunt = false): Species {
  const zone = habitat(land, p.x, p.y);
  const pond = wet(land, p.x, p.y);
  if (!hunt && t < .61) {
    if (pond && t < .42) return 'ray';
    return t < .41 ? grazer(land,p,t/.41) : 'snail';
  }
  const r = hunt ? t : (t - .61) / .39;
  if (pond) return 'newt';
  if (zone === 3) return r < .53 ? 'bat' : 'spitter';
  if (zone === 2 && r < .49) return 'mole';
  if (zone === 1 && r < .47) return 'newt';
  return r > .82 ? 'spitter' : 'fox';
}
