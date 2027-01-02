import type { CarStats, Mods } from '../core/types';

export type Tag = 'draft' | 'slide' | 'nerve' | 'heat' | 'damage' | 'rain' | 'tunnel' | 'boost' | 'body' | 'money';
export type Slot = 'engine' | 'air' | 'tyres' | 'legs' | 'shell' | 'cabin';

/** Money and other things the driving doesn't know about. Added to neutral like Mods. */
export interface Perks {
  /** × yen from near misses, from everything. */ nearCash: number; cash: number;
  /** Yen per kilometre, and for each 1% of condition a hit costs you: always less than it costs to repair. */ kmCash: number; hitCash: number;
  /** × shop prices. */ price: number;
}
export const PERKS: Perks = { nearCash: 1, cash: 1, kmCash: 0, hitCash: 0, price: 1 };

export interface Part {
  id: string; name: string; slot: Slot; tier: 1 | 2 | 3; tags: Tag[];
  /** × each stat. */
  stats?: Partial<CarStats>;
  /** What each Mod reads with only this fitted. Several parts add up their differences from neutral. */
  mods?: Partial<Mods>;
  perks?: Partial<Perks>;
}

/** One of each, three things in the cabin. Fitting a part in a full slot takes the old one off. */
export const SLOTS: Record<Slot, { room: number }> = {
  engine: { room: 1 },
  air: { room: 1 },
  tyres: { room: 1 },
  legs: { room: 1 },
  shell: { room: 1 },
  cabin: { room: 3 },
};

/** Three parts with the same tag make a habit. */
export const HABITS: Record<Tag, { word: string; mods?: Partial<Mods>; stats?: Partial<CarStats>; perks?: Partial<Perks> }> = {
  draft: { word: 'Slipstream', mods: { draftWide: 1.35, draftPower: 1.3 } },
  slide: { word: 'Slides', mods: { slideCool: 6, slideHeal: 0.6 } },
  nerve: { word: 'Near misses', mods: { nearNerve: 1.35, chainPower: 1.5 } },
  heat: { word: 'Heat', mods: { heatLimit: 125 } },
  damage: { word: 'Damage', mods: { mend: 0.2, hitNerve: 10 } },
  rain: { word: 'Rain', mods: { rainNerve: 4, rainBoost: 0.3 } },
  tunnel: { word: 'Tunnels', mods: { tunnelBoost: 0.4, tunnelNerve: 6 } },
  boost: { word: 'Boost', mods: { boostCost: 0.75 } },
  body: { word: 'Body', mods: { guard: 1 }, stats: { bodyMax: 1.15 } },
  money: { word: 'Money', perks: { cash: 1.5 } },
};

export const PARTS: Part[] = [
  // ── engine
  { id: 'cams', name: 'Sport camshaft', slot: 'engine', tier: 1, tags: ['boost'], stats: { accel: 1.14 } },
  { id: 'diesel', name: 'Bus engine', slot: 'engine', tier: 1, tags: ['heat', 'body'], stats: { bodyMax: 1.12 }, mods: { heatLimit: 130 } },
  { id: 'redpaint', name: 'Red paint', slot: 'engine', tier: 2, tags: ['heat'], mods: { hotPower: 0.24 } },
  { id: 'stroke', name: 'Big pistons', slot: 'engine', tier: 2, tags: ['draft'], stats: { top: 1.07, grip: 0.97 } },
  { id: 'lastbreath', name: 'Emergency engine', slot: 'engine', tier: 2, tags: ['damage'], mods: { hurtPower: 0.4 } },
  { id: 'raincarb', name: 'Rain carburettor', slot: 'engine', tier: 2, tags: ['rain'], mods: { rainPower: 0.18, rainCool: 1.6 } },
  { id: 'wired', name: 'Boost spark plug', slot: 'engine', tier: 3, tags: ['nerve', 'boost'], mods: { nervePower: 0.26 } },
  { id: 'second', name: 'Twin turbo', slot: 'engine', tier: 3, tags: ['boost', 'heat'], mods: { boostPower: 1.5, boostHeat: 1.3 } },
  // ── air
  { id: 'megaphone', name: 'Megaphone exhaust', slot: 'air', tier: 1, tags: ['tunnel'], mods: { tunnelPower: 0.16, tunnelNerve: 8 } },
  { id: 'radiator', name: 'Truck radiator', slot: 'air', tier: 1, tags: ['heat'], stats: { cooling: 1.4 } },
  { id: 'snorkel', name: 'Snorkel', slot: 'air', tier: 1, tags: ['draft', 'heat'], mods: { draftHeat: 0.35 } },
  { id: 'washers', name: 'Bonnet spacers', slot: 'air', tier: 1, tags: ['heat', 'damage'], stats: { cooling: 1.15 }, mods: { cookedTime: 0.5 } },
  { id: 'icebox', name: 'Ice box', slot: 'air', tier: 2, tags: ['heat', 'nerve'], mods: { nearCool: 7 } },
  { id: 'screamer', name: 'Screamer exhaust', slot: 'air', tier: 2, tags: ['boost', 'heat'], mods: { boostCost: 0.68, boostHeat: 1.15 } },
  { id: 'whistle', name: 'Turbo whistle', slot: 'air', tier: 2, tags: ['nerve', 'boost'], mods: { nearFree: 1.2 } },
  { id: 'echobox', name: 'Echo box', slot: 'air', tier: 3, tags: ['tunnel', 'boost'], mods: { tunnelBoost: 0.65, tunnelCool: 2 } },
  { id: 'fever', name: 'Hot thermostat', slot: 'air', tier: 3, tags: ['heat', 'nerve'], mods: { hotNerve: 9, hotBoost: 0.4 } },
  // ── tyres
  { id: 'bald', name: 'Bald tyres', slot: 'tyres', tier: 1, tags: ['slide'], stats: { grip: 0.96 }, mods: { slideScrub: 0.55 } },
  { id: 'ribbed', name: 'Rain tyres', slot: 'tyres', tier: 1, tags: ['rain'], stats: { grip: 1.03 }, mods: { rainGrip: 0.85 } },
  { id: 'retread', name: 'Taxi tyres', slot: 'tyres', tier: 1, tags: ['body', 'money'], stats: { grip: 1.04 }, mods: { brakeGrip: 0.14 }, perks: { kmCash: 600 } },
  { id: 'bricks', name: 'Heated tyres', slot: 'tyres', tier: 2, tags: ['draft', 'heat'], mods: { draftGrip: 0.15, hotGrip: 0.08 } },
  { id: 'soft', name: 'Soft tyres', slot: 'tyres', tier: 2, tags: ['nerve'], stats: { grip: 1.1 } },
  { id: 'chalk', name: 'Drift tyres', slot: 'tyres', tier: 2, tags: ['slide', 'nerve'], mods: { slideNerve: 1.5, slideKick: 1.4 } },
  { id: 'monsoon', name: 'Monsoon tyres', slot: 'tyres', tier: 3, tags: ['rain', 'slide'], mods: { rainGrip: 1.4, rainBoost: 0.35 } },
  // ── legs
  { id: 'cut', name: 'Cut springs', slot: 'legs', tier: 1, tags: ['draft'], mods: { fastGrip: 0.14, jolt: 1.3 } },
  { id: 'bigbrakes', name: 'Big brakes', slot: 'legs', tier: 1, tags: ['body'], stats: { brake: 1.28 }, mods: { brakeGrip: 0.1 } },
  { id: 'rack', name: 'Quick steering', slot: 'legs', tier: 1, tags: ['nerve', 'boost'], mods: { chainTime: 1.6, boostGrip: 0.35 } },
  { id: 'welded', name: 'Drift gears', slot: 'legs', tier: 2, tags: ['slide'], mods: { slideNerve: 1.7, slideGrip: 1.15 } },
  { id: 'swan', name: 'Soft suspension', slot: 'legs', tier: 2, tags: ['money', 'body'], mods: { jolt: 0.5 }, perks: { cash: 1.25 } },
  { id: 'grindrail', name: 'Rail grinders', slot: 'legs', tier: 2, tags: ['damage', 'nerve'], mods: { wallNerve: 16, wallDamage: 0.4, wallScrub: 0.5 } },
  { id: 'pendulum', name: 'Pendulum', slot: 'legs', tier: 3, tags: ['slide', 'boost'], mods: { slideFree: 1.8, slideKick: 1.2 } },
  // ── shell
  { id: 'towbar', name: 'Tow-truck bumper', slot: 'shell', tier: 1, tags: ['body', 'damage'], mods: { hitDamage: 0.7, bully: 0.36 } },
  { id: 'speedtape', name: 'Repair tape', slot: 'shell', tier: 1, tags: ['damage'], mods: { mend: 0.18 } },
  { id: 'lacquer', name: 'Thick lacquer', slot: 'shell', tier: 1, tags: ['body'], stats: { bodyMax: 1.25 } },
  { id: 'longtail', name: 'Long tail', slot: 'shell', tier: 2, tags: ['draft'], mods: { draftReach: 1.5, draftPower: 1.25 } },
  { id: 'paper', name: 'Paper doors', slot: 'shell', tier: 2, tags: ['boost'], stats: { accel: 1.1, top: 1.03, fragile: 1.2, mass: 0.88 } },
  { id: 'wing', name: 'Rear wing', slot: 'shell', tier: 2, tags: ['nerve', 'draft'], mods: { fastGrip: 0.2 } },
  { id: 'plate', name: 'Lucky shrine', slot: 'shell', tier: 3, tags: ['body'], mods: { guard: 2 } },
  { id: 'gold', name: 'Gold repair', slot: 'shell', tier: 3, tags: ['damage', 'boost'], mods: { hurtBoost: 0.8, mend: 0.15 } },
  { id: 'dodgem', name: 'Bumper-car body', slot: 'shell', tier: 3, tags: ['damage', 'nerve'], mods: { bully: 0.75, hitDamage: 0.75, hitNerve: 14 } },
  // ── cabin
  { id: 'dice', name: 'Fluffy dice', slot: 'cabin', tier: 1, tags: ['nerve'], mods: { nearReach: 0.45 } },
  { id: 'coffee', name: 'Canned coffee', slot: 'cabin', tier: 1, tags: ['boost'], mods: { nerveDrip: 1.8 } },
  { id: 'cat', name: 'Lucky cat', slot: 'cabin', tier: 1, tags: ['money'], perks: { nearCash: 2 } },
  { id: 'grudge', name: 'Revenge note', slot: 'cabin', tier: 1, tags: ['draft', 'damage'], mods: { behindNerve: 5, behindBoost: 0.25 } },
  { id: 'badge', name: 'Police badge', slot: 'cabin', tier: 1, tags: ['money'], mods: { notice: 0.5, shake: 1.6 }, perks: { price: 0.9 } },
  { id: 'umbrella', name: 'Umbrella', slot: 'cabin', tier: 1, tags: ['rain'], mods: { rainNerve: 6 } },
  { id: 'stetho', name: 'Stethoscope', slot: 'cabin', tier: 2, tags: ['nerve', 'body'], mods: { nearHeal: 1.2 } },
  { id: 'tape', name: 'Mixtape', slot: 'cabin', tier: 2, tags: ['nerve', 'money'], mods: { chainPower: 1.7 } },
  { id: 'mirror', name: 'Wide mirror', slot: 'cabin', tier: 2, tags: ['draft'], mods: { draftShield: 0.6 } },
  { id: 'fork', name: 'Tuning fork', slot: 'cabin', tier: 2, tags: ['tunnel', 'nerve'], mods: { tunnelNerve: 12, nerveDrip: 1 } },
  { id: 'lighthouse', name: 'Lighthouse lamp', slot: 'cabin', tier: 2, tags: ['draft'], mods: { flashSpirit: 7, flashClears: 0.5 } },
  { id: 'invoice', name: 'Blank invoices', slot: 'cabin', tier: 2, tags: ['damage', 'money'], stats: { fragile: 0.9 }, perks: { hitCash: 50 } },
  { id: 'wrongside', name: 'Upside-down map', slot: 'cabin', tier: 2, tags: ['nerve', 'boost'], mods: { oncomingNerve: 9, nerveDrip: 1 } },
  { id: 'gloves', name: 'White gloves', slot: 'cabin', tier: 3, tags: ['draft', 'boost'], mods: { passSpirit: 12, passFree: 1.5 } },
  { id: 'starmap', name: 'Star map', slot: 'cabin', tier: 3, tags: ['nerve', 'draft'], mods: { nearSpirit: 4 } },
  { id: 'scarf', name: 'Racing scarf', slot: 'cabin', tier: 3, tags: ['boost', 'heat'], mods: { aheadNerve: 5, theirDrain: 1.25 } },
];
export const partById = (id: string): Part | undefined => PARTS.find((p) => p.id === id);
export const PRICE = [0, 9000, 18000, 34000] as const;
