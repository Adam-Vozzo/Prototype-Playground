export type Family = 'Hunter' | 'Keeper' | 'Skipper' | 'Gatherer';
export interface Trait { name: string; family: Family; detail: string; again: string; tint: string }
export const traits = {
  horn: { name: 'Briar horns', family: 'Hunter', detail: 'Drive through anything. Pounces deal 5 more damage.', again: 'Add 6 damage and punch a wider path.', tint: '#fd8657' },
  fin: { name: 'Otter fins', family: 'Skipper', detail: 'Swim twice as fast. Recover faster on water.', again: 'Splash enemies when you leave the water.', tint: '#4ddfd5' },
  moth: { name: 'Silk wings', family: 'Skipper', detail: 'Leap farther. Pounce more often.', again: 'Leave a decoy behind each pounce.', tint: '#b795f6' },
  thorn: { name: 'Burr coat', family: 'Keeper', detail: 'Gain a heart. Return a hit with a burst of spines.', again: 'Gain a heart. Burst when you pounce too.', tint: '#93c16b' },
  whisker: { name: 'Silk whiskers', family: 'Gatherer', detail: 'Pull food from far away. Fruit fills you faster.', again: 'Every 16 meals restore a heart.', tint: '#ffb447' },
  tongue: { name: 'Sticky tongue', family: 'Hunter', detail: 'Snap at the nearest predator every second.', again: 'Snap twice as hard, from farther away.', tint: '#eb7ea2' },
  tail: { name: 'Thunder tail', family: 'Hunter', detail: 'Your landing sends out a crushing shockwave.', again: 'Double the shock. Wet foes take extra damage.', tint: '#ffd455' },
  crown: { name: 'Nectar crown', family: 'Keeper', detail: 'A loyal bee hatches and defends you.', again: 'A second bee joins the swarm.', tint: '#ffbd4a' },
  hood: { name: 'Leaf hood', family: 'Gatherer', detail: 'Go unnoticed while walking. Find extra fruit.', again: 'Pounce from cover for a heavy ambush.', tint: '#51cb8e' },
  glow: { name: 'Glow sacs', family: 'Gatherer', detail: 'Every third bite releases a ring of light.', again: 'Each ring stuns and deals twice the damage.', tint: '#78e7f8' },
  sail: { name: 'Feather ears', family: 'Skipper', detail: 'Run 23% faster. Counters mend a heart.', again: 'Counters mend two hearts.', tint: '#90c1ef' },
  shell: { name: 'Lotus shell', family: 'Keeper', detail: 'An unfurling petal shields you every 15 seconds.', again: 'Regrow your shield twice as often.', tint: '#fc93ba' },
  thread: { name: 'Silk hook', family: 'Hunter', detail: 'Hook a hunter on landing. Pull away to cut along the silk.', again: 'Snaps stun nearby hunters in a damaging burst.', tint: '#fa93aa' },
  scale: { name: 'Mirror scales', family: 'Keeper', detail: 'Catch one incoming dart. Pounce to shoot it back.', again: 'Store and launch two darts at once.', tint: '#98e8ff' },
  snout: { name: 'Root snout', family: 'Gatherer', detail: 'Follow the scent. Pounce on buried pantries to dig up food.', again: 'Smell farther. Find a heart in every pantry.', tint: '#ffac68' },
  heel: { name: 'Spring heels', family: 'Skipper', detail: 'Run to wind your heels. A charged landing restores pounce.', again: 'Wind the springs in a much shorter run.', tint: '#aeef7a' },
} as const satisfies Record<string, Trait>;
export type Part = keyof typeof traits;
export type Build = Record<Part, number>;
export const allParts = Object.keys(traits) as Part[];
export const dawnTraits:readonly Part[]=['thread','scale','snout','heel'];
export interface Pair { parts: [Part, Part]; name: string; detail: string }
export const pairs: Pair[] = [
  { parts: ['horn', 'sail'], name: 'Gale', detail: 'Counters launch three seeking thorns.' },
  { parts: ['tail', 'fin'], name: 'Stormwater', detail: 'Water landings stun farther. Thimble wakes stop two extra darts.' },
  { parts: ['tongue', 'hood'], name: 'Snare', detail: 'Covered snaps bind hunters. Spent snares lure grazers to fruit.' },
  { parts: ['moth', 'glow'], name: 'Will-o’-wisp', detail: 'Leave a bursting lure on every pounce.' },
  { parts: ['crown', 'whisker'], name: 'Couriers', detail: 'Idle bees carry fruit back to you.' },
  { parts: ['shell', 'thorn'], name: 'Briar rose', detail: 'A broken shield scatters heavy spines.' },
  { parts: ['thread','scale'], name: 'Glass spinner', detail: 'A snapped thread fills one empty scale.' },
  { parts: ['snout','heel'], name: 'Leapfrog', detail: 'Digging up a pantry winds your heels.' },
];
export function partner(build: Build, key: Part) {
  if (build[key]) return undefined;
  return pairs.find(p => p.parts.includes(key) && p.parts.some(part => build[part] > 0));
}
export const blankBuild = () => Object.fromEntries(allParts.map(k => [k, 0])) as Build;
export const power = (build: Build) => allParts.reduce((sum, k) => sum + build[k], 0);
export const families: Family[] = ['Hunter', 'Keeper', 'Skipper', 'Gatherer'];
export function familyRank(build: Build, family: Family) {
  return allParts.reduce((n, k) => n + (traits[k].family === family ? build[k] : 0), 0);
}
export const gifts: Record<Family, string> = {
  Hunter: 'Hunter • Takedowns refresh your pounce.',
  Skipper: 'Skipper • Land with extra cover and a burst of speed.',
  Keeper: 'Keeper • Your heart fruit also creates a shield.',
  Gatherer: 'Gatherer • Eating bursts into three seeking seeds.',
};
