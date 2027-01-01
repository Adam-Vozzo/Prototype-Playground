import type { CarStats, Mods } from '../core/types';

export type Tag = 'draft' | 'slide' | 'nerve' | 'heat' | 'damage' | 'rain' | 'tunnel' | 'boost' | 'body' | 'money';
export type Slot = 'engine' | 'air' | 'tyres' | 'legs' | 'shell' | 'cabin';

/** Money and other things the driving doesn't know about. Added to neutral like Mods. */
export interface Perks {
  /** × yen from near misses, from everything. */ nearCash: number; cash: number;
  /** Yen per kilometre, per hit taken. */ kmCash: number; hitCash: number;
  /** × shop prices. */ price: number;
}
export const PERKS: Perks = { nearCash: 1, cash: 1, kmCash: 0, hitCash: 0, price: 1 };

export interface Part {
  id: string; name: string; slot: Slot; tier: 1 | 2 | 3; tags: Tag[];
  /** What it does, in plain words with the real numbers. */
  does: string;
  /** One dry line about where it's been. */
  tale: string;
  /** × each stat. */
  stats?: Partial<CarStats>;
  /** What each Mod reads with only this fitted. Several parts add up their differences from neutral. */
  mods?: Partial<Mods>;
  perks?: Partial<Perks>;
}

/** One of each, three things in the cabin. Fitting a part in a full slot takes the old one off. */
export const SLOTS: Record<Slot, { name: string; jp: string; room: number }> = {
  engine: { name: 'Engine', jp: '心臓', room: 1 },
  air: { name: 'Pipes & air', jp: '吸排気', room: 1 },
  tyres: { name: 'Tyres', jp: '足', room: 1 },
  legs: { name: 'Springs & brakes', jp: '足回り', room: 1 },
  shell: { name: 'Bodywork', jp: '外装', room: 1 },
  cabin: { name: 'Cabin', jp: '車内', room: 3 },
};

/** Three parts with the same tag make a habit. */
export const HABITS: Record<Tag, { name: string; jp: string; word: string; does: string; mods?: Partial<Mods>; stats?: Partial<CarStats>; perks?: Partial<Perks> }> = {
  draft: { name: 'Shadow', jp: '影', word: 'Slipstream', does: 'Slipstreams 35% wider, pull 30% harder', mods: { draftWide: 1.35, draftPower: 1.3 } },
  slide: { name: 'Sideways', jp: '横', word: 'Slides', does: 'Slides cool the engine and mend the body', mods: { slideCool: 6, slideHeal: 0.6 } },
  nerve: { name: 'Needle', jp: '針', word: 'Near misses', does: 'Near misses fill 35% more Boost', mods: { nearNerve: 1.35, chainPower: 1.5 } },
  heat: { name: 'Boiler', jp: '湯', word: 'Heat', does: 'Takes 25 more heat', mods: { heatLimit: 125 } },
  damage: { name: 'Stray', jp: '傷', word: 'Damage', does: 'Mends 12 a minute. Hits fill 10 Boost', mods: { mend: 0.2, hitNerve: 10 } },
  rain: { name: 'Weather', jp: '雨', word: 'Rain', does: 'In rain: +4 Boost a second, 30% stronger', mods: { rainNerve: 4, rainBoost: 0.3 } },
  tunnel: { name: 'Echo', jp: '響', word: 'Tunnels', does: 'In tunnels: +6 Boost a second, 40% stronger', mods: { tunnelBoost: 0.4, tunnelNerve: 6 } },
  boost: { name: 'Long breath', jp: '息', word: 'Boost', does: 'Boost lasts a third longer', mods: { boostCost: 0.75 } },
  body: { name: 'Temple bell', jp: '鐘', word: 'Body', does: 'One free hit a road. +15% body', mods: { guard: 1 }, stats: { bodyMax: 1.15 } },
  money: { name: 'Fare', jp: '円', word: 'Money', does: '+50% money', perks: { cash: 1.5 } },
};

export const PARTS: Part[] = [
  // ── engine
  { id: 'cams', name: 'Borrowed cams', slot: 'engine', tier: 1, tags: ['boost'], does: '+14% pull', tale: 'Borrowed, in the sense that he hasn’t noticed.', stats: { accel: 1.14 } },
  { id: 'diesel', name: 'Bus engine internals', slot: 'engine', tier: 1, tags: ['heat', 'body'], does: 'Takes 30 more heat. +12% body', tale: 'Nine hundred thousand kilometres so far. It’s only now getting comfortable.', stats: { bodyMax: 1.12 }, mods: { heatLimit: 130 } },
  { id: 'redpaint', name: 'A bit of red paint', slot: 'engine', tier: 2, tags: ['heat'], does: 'Up to 24% more pull when hot', tale: 'Somebody moved the red line. The engine believed them.', mods: { hotPower: 0.24 } },
  { id: 'stroke', name: 'Long-stroke kit', slot: 'engine', tier: 2, tags: ['draft'], does: '+7% top speed, –3% grip', tale: 'Takes a while to get going. So does a train.', stats: { top: 1.07, grip: 0.97 } },
  { id: 'lastbreath', name: 'Last breath', slot: 'engine', tier: 2, tags: ['damage'], does: 'Up to 40% more pull as the body goes', tale: 'Runs best on fumes and spite.', mods: { hurtPower: 0.4 } },
  { id: 'raincarb', name: 'Rainy-day carburettor', slot: 'engine', tier: 2, tags: ['rain'], does: 'In rain: +18% pull, cools 60% faster', tale: 'Sulks all summer. You’ll get on in June.', mods: { rainPower: 0.18, rainCool: 1.6 } },
  { id: 'wired', name: 'Hard-wired ignition', slot: 'engine', tier: 3, tags: ['nerve', 'boost'], does: 'Up to 26% more pull with Boost full', tale: 'It knows when you’re bluffing.', mods: { nervePower: 0.26 } },
  { id: 'second', name: 'Second heart', slot: 'engine', tier: 3, tags: ['boost', 'heat'], does: 'Boost 50% stronger, heats 30% more', tale: 'Two turbos. They don’t get on, but they get there.', mods: { boostPower: 1.5, boostHeat: 1.3 } },
  // ── air
  { id: 'megaphone', name: 'Megaphone pipe', slot: 'air', tier: 1, tags: ['tunnel'], does: 'In tunnels: +16% pull, +8 Boost a second', tale: 'Legal everywhere there aren’t any people.', mods: { tunnelPower: 0.16, tunnelNerve: 8 } },
  { id: 'radiator', name: 'Radiator off a truck', slot: 'air', tier: 1, tags: ['heat'], does: 'Cools 40% faster', tale: 'Comes with the truck’s flies.', stats: { cooling: 1.4 } },
  { id: 'snorkel', name: 'Snorkel', slot: 'air', tier: 1, tags: ['draft', 'heat'], does: 'Slipstreams heat you 65% less', tale: 'You look ridiculous. You can breathe.', mods: { draftHeat: 0.35 } },
  { id: 'washers', name: 'Bonnet propped on washers', slot: 'air', tier: 1, tags: ['heat', 'damage'], does: 'Cools 15% faster. Boil-overs last half as long', tale: 'Four washers. Eleven yen. Better than the catalogue.', stats: { cooling: 1.15 }, mods: { cookedTime: 0.5 } },
  { id: 'icebox', name: 'Fish-van ice box', slot: 'air', tier: 2, tags: ['heat', 'nerve'], does: 'Near misses cool the engine by 7', tale: 'There may still be a squid in it.', mods: { nearCool: 7 } },
  { id: 'screamer', name: 'Screamer pipe', slot: 'air', tier: 2, tags: ['boost', 'heat'], does: 'Boost lasts 47% longer, heats 15% more', tale: 'The neighbours have written a letter. It’s quite well written.', mods: { boostCost: 0.68, boostHeat: 1.15 } },
  { id: 'whistle', name: 'Blow-off whistle', slot: 'air', tier: 2, tags: ['nerve', 'boost'], does: 'Near misses: 0.8 s of free Boost', tale: 'Like a small bird being very rude.', mods: { nearFree: 0.8 } },
  { id: 'echobox', name: 'Echo box', slot: 'air', tier: 3, tags: ['tunnel', 'boost'], does: 'In tunnels: Boost 65% stronger, cools twice as fast', tale: 'Koto tuned it. It’s in D.', mods: { tunnelBoost: 0.65, tunnelCool: 2 } },
  { id: 'fever', name: 'Fever', slot: 'air', tier: 3, tags: ['heat', 'nerve'], does: 'When hot: up to +9 Boost a second, 40% stronger', tale: 'Do not adjust. Do not touch. Do not stand in front of it.', mods: { hotNerve: 9, hotBoost: 0.4 } },
  // ── tyres
  { id: 'bald', name: 'Bald tyres', slot: 'tyres', tier: 1, tags: ['slide'], does: 'Slides lose 45% less speed. –4% grip', tale: 'The tread wore off. We’re calling it a compound.', stats: { grip: 0.96 }, mods: { slideScrub: 0.55 } },
  { id: 'ribbed', name: 'Umbrella seller’s ribs', slot: 'tyres', tier: 1, tags: ['rain'], does: 'Wet roads cost 85% less grip. +3% grip', tale: 'He sells them out of the same van.', stats: { grip: 1.03 }, mods: { rainGrip: 0.85 } },
  { id: 'retread', name: 'Taxi retreads', slot: 'tyres', tier: 1, tags: ['body', 'money'], does: '+4% grip, +14% braking. ¥600 a km', tale: 'Have been round the city more often than the moon.', stats: { grip: 1.04 }, mods: { brakeGrip: 0.14 }, perks: { kmCash: 600 } },
  { id: 'bricks', name: 'Tyres kept on hot bricks', slot: 'tyres', tier: 2, tags: ['draft', 'heat'], does: '+15% grip in a slipstream, +8% when hot', tale: 'Bring them in at night. Give them names.', mods: { draftGrip: 0.15, hotGrip: 0.08 } },
  { id: 'soft', name: 'Very soft rubber', slot: 'tyres', tier: 2, tags: ['nerve'], does: '+10% grip', tale: 'Good for one night. Well, so are you.', stats: { grip: 1.1 } },
  { id: 'chalk', name: 'Chalked shoulders', slot: 'tyres', tier: 2, tags: ['slide', 'nerve'], does: 'Slides fill 50% more Boost, kick 40% harder', tale: 'Rub it on, slide, see where it’s gone. Repeat until dawn.', mods: { slideNerve: 1.5, slideKick: 1.4 } },
  { id: 'monsoon', name: 'Monsoon set', slot: 'tyres', tier: 3, tags: ['rain', 'slide'], does: 'More grip wet than dry. In rain Boost 35% stronger', tale: 'Amamiya doesn’t lose these. Amamiya is thinking about it.', mods: { rainGrip: 1.4, rainBoost: 0.35 } },
  // ── legs
  { id: 'cut', name: 'Cut springs', slot: 'legs', tier: 1, tags: ['draft'], does: '+14% grip at top speed. Cargo jolts 30% more', tale: 'Hacksaw, twenty minutes, no regrets until the first joint.', mods: { fastGrip: 0.14, jolt: 1.3 } },
  { id: 'bigbrakes', name: 'Brakes off something bigger', slot: 'legs', tier: 1, tags: ['body'], does: 'Brakes 28% harder, with 10% more grip', tale: 'It was a very small lorry.', stats: { brake: 1.28 }, mods: { brakeGrip: 0.1 } },
  { id: 'rack', name: 'Quick steering rack', slot: 'legs', tier: 1, tags: ['nerve', 'boost'], does: 'Near-miss chains last 60% longer. +35% steering on Boost', tale: 'Sneeze and you’re in the next lane.', mods: { chainTime: 1.6, boostGrip: 0.35 } },
  { id: 'welded', name: 'Welded diff', slot: 'legs', tier: 2, tags: ['slide'], does: 'Slides fill 70% more Boost, grip 15% better', tale: 'Goes round corners by arguing with them.', mods: { slideNerve: 1.7, slideGrip: 1.15 } },
  { id: 'swan', name: 'Swan suspension', slot: 'legs', tier: 2, tags: ['money', 'body'], does: '+25% money. Cargo jolts half as much', tale: 'Madam Kuroda had it fitted for the swan.', mods: { jolt: 0.5 }, perks: { cash: 1.25 } },
  { id: 'grindrail', name: 'Rail grinders', slot: 'legs', tier: 2, tags: ['damage', 'nerve'], does: 'On barriers: +16 Boost a second, 60% less damage', tale: 'The barrier’s there. Seems rude not to.', mods: { wallNerve: 16, wallDamage: 0.4, wallScrub: 0.5 } },
  { id: 'pendulum', name: 'Pendulum', slot: 'legs', tier: 3, tags: ['slide', 'boost'], does: 'Clean slides: 1.8 s of free Boost', tale: 'Swing it out, swing it in. Yagi learned it from a gate.', mods: { slideFree: 1.8, slideKick: 1.2 } },
  // ── shell
  { id: 'towbar', name: 'Tow-truck bumper', slot: 'shell', tier: 1, tags: ['body', 'damage'], does: 'Traffic hurts 30% less, slows you 25% less', tale: 'Has a phone number on it, backwards, so people can read it in the mirror.', mods: { hitDamage: 0.7, bully: 0.36 } },
  { id: 'speedtape', name: 'Speed tape', slot: 'shell', tier: 1, tags: ['damage'], does: 'Mends 11 body a minute', tale: 'Silver. They use it on aeroplanes. Try not to think about that.', mods: { mend: 0.18 } },
  { id: 'lacquer', name: 'Twenty coats of lacquer', slot: 'shell', tier: 1, tags: ['body'], does: '+25% body', tale: 'Two days a coat. Forty days. Somebody loved this car.', stats: { bodyMax: 1.25 } },
  { id: 'longtail', name: 'Long tail', slot: 'shell', tier: 2, tags: ['draft'], does: 'Slipstreams reach 50% further, pull 25% harder', tale: 'Won’t fit in the garage. Whose does?', mods: { draftReach: 1.5, draftPower: 1.25 } },
  { id: 'paper', name: 'Paper doors', slot: 'shell', tier: 2, tags: ['boost'], does: '+10% pull, +3% top speed. 20% more damage', tale: 'You can hear people at the lights deciding things about you.', stats: { accel: 1.1, top: 1.03, fragile: 1.2, mass: 0.88 } },
  { id: 'wing', name: 'Somebody’s wing', slot: 'shell', tier: 2, tags: ['nerve', 'draft'], does: '+20% grip at top speed', tale: 'Off a much faster car. It hasn’t been told.', mods: { fastGrip: 0.2 } },
  { id: 'plate', name: 'Shrine plate', slot: 'shell', tier: 3, tags: ['body'], does: 'First two hits on every road are free', tale: 'The priest does cars on Thursdays.', mods: { guard: 2 } },
  { id: 'gold', name: 'Gold in the cracks', slot: 'shell', tier: 3, tags: ['damage', 'boost'], does: 'Under 35 body: Boost +80%, and it mends', tale: 'It’s stronger there now.', mods: { hurtBoost: 0.8, mend: 0.15 } },
  { id: 'dodgem', name: 'Dodgem kit', slot: 'shell', tier: 3, tags: ['damage', 'nerve'], does: 'Traffic goes flying, hurts 25% less, fills 14 Boost', tale: 'From the closed fairground at Shiokaze. The music comes with it.', mods: { bully: 0.75, hitDamage: 0.75, hitNerve: 14 } },
  // ── cabin
  { id: 'dice', name: 'Fluffy dice', slot: 'cabin', tier: 1, tags: ['nerve'], does: 'Near misses count from 45 cm further', tale: 'They swing towards danger. It’s a sort of science.', mods: { nearReach: 0.45 } },
  { id: 'coffee', name: 'Hot can of coffee', slot: 'cabin', tier: 1, tags: ['boost'], does: '+1.8 Boost a second', tale: 'Too sweet. Perfect.', mods: { nerveDrip: 1.8 } },
  { id: 'cat', name: 'Waving cat', slot: 'cabin', tier: 1, tags: ['money'], does: 'Near misses pay double', tale: 'It’s waving at the money. The money waves back.', perks: { nearCash: 2 } },
  { id: 'grudge', name: 'An old grudge', slot: 'cabin', tier: 1, tags: ['draft', 'damage'], does: 'When behind: +5 Boost a second, 25% stronger', tale: 'You don’t even remember what it was about.', mods: { behindNerve: 5, behindBoost: 0.25 } },
  { id: 'badge', name: 'Somebody’s police badge', slot: 'cabin', tier: 1, tags: ['money'], does: 'Police notice half as fast. Shops 10% off', tale: 'Constable Ueda, if you’re reading this, it’s in the ashtray.', mods: { notice: 0.5, shake: 1.6 }, perks: { price: 0.9 } },
  { id: 'umbrella', name: 'Umbrella behind the seat', slot: 'cabin', tier: 1, tags: ['rain'], does: 'In rain: +6 Boost a second', tale: 'He gave you two. You only needed one.', mods: { rainNerve: 6 } },
  { id: 'stetho', name: 'Stethoscope on the mirror', slot: 'cabin', tier: 2, tags: ['nerve', 'body'], does: 'Near misses mend 1.2 body', tale: 'Breathe in. Closer. Closer. Good.', mods: { nearHeal: 1.2 } },
  { id: 'tape', name: 'Baku’s tape', slot: 'cabin', tier: 2, tags: ['nerve', 'money'], does: 'Near-miss chains grow 70% faster', tale: 'Side B is forty minutes of him saying the time.', mods: { chainPower: 1.7 } },
  { id: 'mirror', name: 'Rin’s mirror', slot: 'cabin', tier: 2, tags: ['draft'], does: 'Lose 60% less in a rival’s slipstream', tale: 'Objects in it are more patient than they appear.', mods: { draftShield: 0.6 } },
  { id: 'fork', name: 'Tuning fork', slot: 'cabin', tier: 2, tags: ['tunnel', 'nerve'], does: 'In tunnels: +12 Boost a second. +1 elsewhere', tale: 'Hold it to the dashboard. That’s you, that is.', mods: { tunnelNerve: 12, nerveDrip: 1 } },
  { id: 'lighthouse', name: 'Lamp from a lighthouse', slot: 'cabin', tier: 2, tags: ['draft'], does: 'Flash on a rival’s bumper: takes 7 off them', tale: 'Ships have been turning up.', mods: { flashSpirit: 7, flashClears: 0.5 } },
  { id: 'invoice', name: 'Pad of blank invoices', slot: 'cabin', tier: 2, tags: ['damage', 'money'], does: 'Every hit pays ¥2,500. 10% less damage', tale: 'Tetsu Oyama, 23 Hours. Payable to bearer.', stats: { fragile: 0.9 }, perks: { hitCash: 2500 } },
  { id: 'wrongside', name: 'Map read upside down', slot: 'cabin', tier: 2, tags: ['nerve', 'boost'], does: 'Wrong side: +9 Boost a second. +1 elsewhere', tale: 'Ran navigates. Rin stopped asking.', mods: { oncomingNerve: 9, nerveDrip: 1 } },
  { id: 'gloves', name: 'White gloves', slot: 'cabin', tier: 3, tags: ['draft', 'boost'], does: 'Passing a rival: takes 12 off them, 1.5 s free Boost', tale: 'One finger at a time. No hurry at all.', mods: { passSpirit: 12, passFree: 1.5 } },
  { id: 'starmap', name: 'Star map', slot: 'cabin', tier: 3, tags: ['nerve', 'draft'], does: 'Near misses take 4 off a rival', tale: 'A line from you to him to the lorry. That’s a constellation.', mods: { nearSpirit: 4 } },
  { id: 'scarf', name: 'Front-runner’s scarf', slot: 'cabin', tier: 3, tags: ['boost', 'heat'], does: 'In front: +5 Boost a second, rival tires 25% faster', tale: 'Red, three metres. Mind the wheels.', mods: { aheadNerve: 5, theirDrain: 1.25 } },
];
export const partById = (id: string): Part | undefined => PARTS.find((p) => p.id === id);
export const PRICE = [0, 9000, 18000, 34000] as const;
