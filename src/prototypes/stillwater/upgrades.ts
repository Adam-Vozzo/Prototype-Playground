export const upgrades = {
  current: ['Slipstream', 'Cruise 15% faster.'],
  surge: ['Undertow', 'Dash sends a wider, stronger shockwave.'],
  shell: ['Pearl shell', 'Gain 0.3s more dash protection.'],
  tide: ['Fast tide', 'Shorten dash cooldown.'],
  mend: ['Renewal', 'Repair 4 HP and gain speed.'],
  frost: ['Cold front', 'Dashing slows nearby drones.'],
  twin: ['Twin light', 'Fire an extra parallel bolt.'],
  arc: ['Arc relay', 'Chain a bolt to a second target.'],
  tempo: ['Quick pulse', 'Fire 20% more often.'],
  lens: ['Focus', 'Increase bolt damage by 35%.'],
  split: ['Afterglow', 'Extend prism fire by 1.5s.'],
  blast: ['Starburst', 'Hits damage nearby drones.'],
  blades: ['Tidal blades', 'Orbiting blades cut through drones on contact.'],
  jet: ['Jet stream', 'Dash leaves a burning trail and recharges faster.'],
  aegis: ['Aegis', 'A shield blocks one hit and rebuilds every 8s.'],
  halo: ['Corona', 'Release a nova of bolts every 2s.'],
  seeker: ['Fireflies', 'Paired pods hunt nearby targets automatically.'],
  lance: ['Trident', 'Add two piercing bolts to every volley.'],
} as const;
export type Upgrade = keyof typeof upgrades;
export type Role = 'attack' | 'motion';
const regular: Record<Role, Upgrade[]> = {
  attack: ['twin', 'arc', 'tempo', 'lens', 'split', 'blast'],
  motion: ['current', 'surge', 'shell', 'tide', 'mend', 'frost'],
};
const cores: Record<Role, Upgrade[]> = {
  attack: ['halo', 'seeker', 'lance'],
  motion: ['blades', 'jet', 'aegis'],
};
export function choices(role: Role, core: boolean, levels: Partial<Record<Upgrade, number>>) {
  if (core) return cores[role];
  const limits: Partial<Record<Upgrade, number>> = {
    twin: 2,
    tempo: 4,
    split: 3,
    current: 4,
    shell: 3,
    tide: 4,
  };
  const pool = regular[role].filter((k) => (levels[k] ?? 0) < (limits[k] ?? Infinity));
  const result: Upgrade[] = [];
  while (pool.length && result.length < 3)
    result.push(...pool.splice(Math.floor(Math.random() * pool.length), 1));
  return result;
}
export function elapsed(seconds: number) {
  return [Math.floor(seconds / 60), Math.floor(seconds % 60)]
    .map((v) => String(v).padStart(2, '0'))
    .join(':');
}

export const mutations = {
  ember: ['Furnace', 'Deal 60% more weapon damage.', 'Each hit costs one extra armour plate.'],
  current: ['Slipstream drive', 'Dash recharges twice as fast.', 'Weapons deal 25% less damage.'],
  hunger: ['Undercurrent', 'Collect double XP from motes.', 'Walk 20% slower.'],
} as const;
export type Mutation = keyof typeof mutations;
