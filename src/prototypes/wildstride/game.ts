import { newRoad, readRoad } from './expedition.ts';
import type { Cue } from './sound';

import { dayLength, settlement, readSettlement, type Activity } from './pinewatch.ts';
export { dayLength };
export const realms = [
  { name: 'Pinewatch', boss: 'The Briar King', drop: 'Heartwood antler', ore: 'Stone', hp: 16 },
  { name: 'Murkfen', boss: 'The Hollow King', drop: 'Smouldering heart', ore: 'Iron', hp: 36 },
  { name: 'Frostfell', boss: 'The Frost King', drop: 'Winter crown', ore: 'Silver', hp: 60 },
];
export const goods = ['wood', 'stone', 'berry', 'hide', 'iron', 'silver'] as const;
export type Good = (typeof goods)[number];
export const names = {
  wood: 'Wood',
  stone: 'Stone',
  berry: 'Berries',
  hide: 'Hide',
  iron: 'Iron',
  silver: 'Silver',
};
export type Cost = Partial<Record<Good, number>>;
export const crafts = ['bench', 'axe', 'hall', 'shield', 'pick', 'forge', 'cloak', 'silver'] as const;
export type Craft = (typeof crafts)[number];
interface Plan {
  name: string;
  info: string;
  cost: Cost;
  needs?: Craft;
  trophy?: number;
  building?: boolean;
}
export const plans: Record<Craft, Plan> = {
  bench: {
    name: 'Workbench',
    info: 'Build a station for tools and armour.',
    cost: { wood: 4, stone: 2 },
    building: true,
  },
  axe: {
    name: 'Flint axe',
    info: 'Double axe damage. Fell pines in one swing.',
    cost: { wood: 2, stone: 2 },
    needs: 'bench',
  },
  hall: {
    name: 'Longhouse',
    info: 'Expand your hut and gain two hearts.',
    cost: { wood: 8, stone: 4 },
    needs: 'bench',
    building: true,
  },
  shield: {
    name: 'Hide shield',
    info: 'Block one hit after each rest at the fire.',
    cost: { hide: 2, wood: 3 },
    needs: 'bench',
  },
  pick: {
    name: 'Antler pick',
    info: 'Unlock Murkfen and mine iron.',
    cost: { wood: 2, stone: 2 },
    needs: 'axe',
    trophy: 0,
  },
  forge: {
    name: 'Iron forge',
    info: 'Upgrade your axe to iron. Deal 4 damage.',
    cost: { wood: 4, iron: 4 },
    needs: 'pick',
    building: true,
  },
  cloak: {
    name: 'Ember cloak',
    info: 'Survive the cold of Frostfell.',
    cost: { hide: 1, iron: 2 },
    needs: 'forge',
    trophy: 1,
  },
  silver: {
    name: 'Silver edge',
    info: 'Temper your axe. Deal 6 damage.',
    cost: { wood: 3, silver: 4 },
    needs: 'cloak',
  },
};
export const newSave = () => ({
  camp: settlement(),
  road: newRoad(),
  bag: { wood: 0, stone: 0, berry: 1, hide: 0, iron: 0, silver: 0 },
  built: Object.fromEntries(crafts.map((c) => [c, false])) as Record<Craft, boolean>,
  won: [false, false, false],
  summoned: [false, false, false],
  runes: [0, 0, 0],
  day: 1,
  realm: 0,
  hp: 5,
  shield: false,
  sound: true,
  speed: 1,
  harvest: {} as Record<string, number>,
  elapsed: 0,
  load: 0,
  x: 0,
  z: 2,
});
export type Save = ReturnType<typeof newSave>;
export function unlocked(s: Save) {
  return s.built.cloak ? 2 : s.built.pick ? 1 : 0;
}
export function maxHP(s: Save) {
  return (s.built.hall ? 7 : 5) + (s.camp.starlight >= 3 ? 1 : 0) + s.runes.filter((mask) => mask === 7).length;
}
export function runeCount(s: Save) {
  return [1, 2, 4].filter((bit) => s.runes[s.realm] & bit).length;
}
export function power(s: Save) {
  return s.built.silver ? 6 : s.built.forge ? 4 : s.built.axe ? 2 : 1;
}
export function restore(raw: string | null): Save {
  const s = newSave();
  if (!raw) return s;
  const n = (a: unknown, fallback = 0) => (typeof a === 'number' && Number.isFinite(a) ? a : fallback);
  try {
    const data = JSON.parse(raw);
    if (!data || typeof data !== 'object') return s;
    for (const k of goods) s.bag[k] = Math.max(0, Math.floor(n(data.bag?.[k])));
    for (const k of crafts) s.built[k] = data.built?.[k] === true;
    s.day = Math.max(1, Math.floor(n(data.day)));
    s.sound = data.sound !== false;
    s.speed = data.speed === 2 || data.speed === 4 ? data.speed : 1;
    s.realm = Math.min(unlocked(s), Math.max(0, Math.floor(n(data.realm))));
    s.won = s.won.map((_, i) => data.won?.[i] === true);
    s.summoned = s.summoned.map((_, i) => data.summoned?.[i] === true);
    s.runes = s.runes.map((_, i) => n(data.runes?.[i]) & 7);
    s.load = Math.min(6, Math.max(0, n(data.load)));
    s.elapsed = Math.max(0, n(data.elapsed));
    s.road = readRoad(data.road);
    s.camp = readSettlement(data.camp, s.elapsed);
    s.hp = Math.min(maxHP(s), Math.max(1, Math.floor(n(data.hp, 5))));
    s.shield = data.shield === true && (s.built.shield || s.camp.caught > 0);
    for (const [k, v] of Object.entries(data.harvest ?? {})) {
      if (/^[012]-\d+$/.test(k) && n(v) > s.elapsed) s.harvest[k] = n(v);
    }
    s.x = Math.max(-17, Math.min(17, n(data.x)));
    s.z = Math.max(-36, Math.min(8, n(data.z, 2)));
    return s;
  } catch {
    return newSave();
  }
}
export function ingredients(cost: Cost) {
  return goods.filter((k) => cost[k] !== undefined);
}
export function missing(s: Save, cost: Cost) {
  return ingredients(cost).filter((k) => s.bag[k] < cost[k]!);
}
export function canBuild(s: Save, k: Craft) {
  const plan = plans[k];
  return (
    !s.built[k] &&
    (!plan.needs || s.built[plan.needs]) &&
    (plan.trophy === undefined || s.won[plan.trophy]) &&
    !missing(s, plan.cost).length
  );
}
export function build(s: Save, k: Craft) {
  if (!canBuild(s, k)) return false;
  for (const good of ingredients(plans[k].cost)) s.bag[good] -= plans[k].cost[good]!;
  s.built[k] = true;
  if (k === 'hall') s.hp += 2;
  if (k === 'shield') s.shield = true;
  return true;
}

export function random(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

export interface Point {
  x: number;
  z: number;
}
export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z);
export type Kind =
  'wood' | 'stone' | 'berry' | 'wolf' | 'boss' | 'bench' | 'fire' | 'hall' | 'altar' | 'rune' | 'stag' | 'ruin';
export interface Actor extends Point {
  id: string;
  kind: Kind;
  home: Point;
  hp: number;
  max: number;
  radius: number;
  runeBit: number;
  hurt: number;
  windup: number;
  cooldown: number;
  aim: Point;
  stride: number;
  angle: number;
}
export const hostile = (a: Actor) => a.kind === 'wolf' || a.kind === 'boss';
export const ore = (s: Save): Good => (s.realm === 2 ? 'silver' : s.realm === 1 ? 'iron' : 'stone');
export const atCamp = (s: Point) => s.z >= -8 && Math.abs(s.x) < 10;

// Each realm has a sheltered hearth, open gathering grounds, a hunting
// corridor, and an arena. The wide central path is always passable.
function populate(s: Save) {
  const all: Actor[] = [];
  const id = s.realm;
  const add = (kind: Kind, x: number, z: number, radius: number, hp = 1, runeBit = 0) => {
    if (id && z < -10 && kind !== 'ruin' && kind !== 'altar' && kind !== 'boss' && kind !== 'rune') {
      // The marsh trail bends west and the high pass winds east.
      x = (id === 1 ? -x : x) + (id === 1 ? -1 : 1) * Math.sin(z * 0.47) * 1.95;
      z += Math.cos(x * 0.58 + id) * 1.25;
    }
    all.push({
      kind,
      x,
      z,
      id: id + '-' + all.length,
      home: { x, z },
      hp,
      max: hp,
      radius,
      runeBit,
      hurt: 0,
      windup: 0,
      cooldown: 0,
      aim: { x, z },
      stride: 0,
      angle: 0,
    });
  };
  add('fire', -2.65, -1.25, 0.78);
  add('bench', -4.25, -3.8, 1);
  add('hall', -7.95, -6.8, 2.9);
  add('altar', [0, -4, 4][id], -32, 1.68);
  add('boss', [0, -4, 4][id], -32, 1.15, realms[id].hp);
  for (const [x, z] of [
    [3.65, -2.15],
    [-5.6, 3.8],
    [7.7, 2.3],
    [-11.8, -1.2],
    [7.15, -7.7],
    [-3.8, -10.7],
    [10.3, -14.1],
    [-13, -13],
    [-8, -17.7],
    [4, -20.3],
    [14.8, -23],
    [-14.1, -28],
    [14, -34],
  ]) {
    add('wood', x + (id ? Math.sin(z) * 1.2 : 0), z, 0.51, 2);
  }
  for (const [x, z] of [
    [2.8, -6.2],
    [6, 4.75],
    [-10.65, 3.3],
    [-9.6, -12.55],
    [11.4, -9.67],
    [1.13, -15.42],
    [10.4, -22.2],
    [-10.3, -23.22],
    [-12.6, -34],
  ])
    add('stone', x, z, 0.83, 2);
  for (const [x, z] of [
    [-3.65, 2.32],
    [3.7, -10.9],
    [12.3, -3.94],
    [-6, -14.25],
    [7.3, -18.24],
    [-3.06, -22],
    [12.3, -30.5],
  ])
    add('berry', x, z, 0.54);
  for (const [x, z] of [
    [-2.13, -14.4],
    [8.6, -19.4],
    [-10, -21.43],
    [-0.75, -23.5],
  ])
    add('wolf', x, z, 0.52, 3 + id * 3);
  add('rune', 8.75, -4.3, 0.66, 1, 1);
  add('rune', [-15, 14, -14][id], [-16, -11, -22][id], 0.66, 1, 2);
  add('rune', [15, -14, 14][id], [-29, -26, -28][id], 0.66, 1, 4);
  // Keep the original IDs stable for previously saved harvest timers.
  add('stag', -1.9, -8.7, 0.5);
  // Leave room to pass either side after the realm-specific tree offsets.
  add('ruin', [6.5, 5.2, 4.05][id], -14, 1.72);
  return all;
}

export type Command = 'craft' | 'rest' | 'victory' | 'death' | 'travel';
export interface Event {
  cue?: Cue;
  text?: string;
  target?: Actor;
  command?: Command;
  good?: Good;
}
export type Emit = (event: Event) => void;
export function adventure(s: Save, emit: Emit) {
  return {
    s,
    emit,
    actors: populate(s),
    activity: null as Activity | null,
    progress: 0,
    pup: { x: s.x - 1.15, z: s.z + 0.55, angle: 0, stride: 0, berry: null as Actor | null, carrying: false },
    angle: 0,
    stride: 0,
    speed: 5.25,
    swing: 0,
    cooldown: 0,
    roll: 0,
    dodgeWait: 0,
    invulnerable: 0,
    attack: null as Actor | null,
    boss: false,
    lock: null as Actor | null,
    destination: null as Point | null,
    walk: { x: 0, z: 0 },
    hold: false,
    dodge: { x: 0, z: -1 },
  };
}
export type Game = ReturnType<typeof adventure>;
export function alive(g: Game, a: Actor) {
  if (a.kind === 'boss') return g.boss && a.hp > 0;
  if (a.kind === 'altar' && g.boss) return false;
  if (a.kind === 'rune') return !(g.s.runes[g.s.realm] & a.runeBit);
  return !g.s.harvest[a.id] || g.s.harvest[a.id] <= g.s.elapsed;
}
export function stop(g: Game) {
  g.hold = false;
  g.walk = { x: 0, z: 0 };
  g.destination = g.lock = null;
}
function reset(g: Game) {
  Object.assign(g, adventure(g.s, g.emit));
}
export function travel(g: Game, id: number) {
  if (!Number.isInteger(id) || id < 0 || id > unlocked(g.s) || g.boss) return;
  g.s.realm = id;
  g.s.load = 0;
  g.s.x = 0;
  g.s.z = 2;
  reset(g);
  g.emit({ cue: 'travel', text: realms[id].name });
}
export function rest(g: Game) {
  // Waking at the next dawn also resets weather and daily camp work.
  g.s.elapsed = (Math.floor(g.s.elapsed / dayLength) + 1) * dayLength;
  g.s.day++;
  g.s.load = 0;
  g.s.hp = maxHP(g.s);
  g.s.shield = g.s.built.shield;
  g.s.harvest = {};
  g.s.x = 0;
  g.s.z = 2;
  reset(g);
  g.emit({ cue: 'rest', text: 'Day ' + g.s.day + ' · Rested' });
}
export function eat(g: Game) {
  const s = g.s;
  if (!s.bag.berry) return g.emit({ text: 'Find red berries in the undergrowth' });
  if (s.hp >= maxHP(s)) return g.emit({ text: 'Already at full health' });
  const healed = Math.min(2, maxHP(s) - s.hp);
  s.bag.berry--;
  s.hp = Math.min(maxHP(s), s.hp + 2);
  g.emit({ cue: 'eat', text: 'Ate berries · +' + healed + ' health' });
}

export function nearest(g: Game, k: Kind) {
  return g.actors
    .filter((a) => a.kind === k && alive(g, a))
    .sort((a, b) => distance(a, g.s) - distance(b, g.s))[0];
}
export const requirement: Craft[] = ['axe', 'forge', 'silver'];
export function goal(g: Game) {
  const s = g.s,
    id = s.realm;
  const need = (k: Craft) => {
    const cost = plans[k].cost;
    const first = missing(s, cost)[0];
    const target: Kind = first === 'wood' ? 'wood' : first === 'hide' ? 'wolf' : first ? 'stone' : 'bench';
    const verb = plans[k].building ? 'Build ' : 'Craft ';
    return {
      title: verb + (/^[aeiou]/i.test(plans[k].name) ? 'an ' : 'a ') + plans[k].name.toLowerCase(),
      cost,
      target: nearest(g, target),
      detail: first ? 'Gather materials' : atCamp(s) ? 'Make it at camp' : 'Return to camp',
    };
  };
  if (g.boss)
    return { title: realms[id].boss, detail: 'Leave the red circle, then strike', target: nearest(g, 'boss') };
  if (s.won[2]) return { title: 'Keeper of the wilds', detail: 'All three guardians defeated', target: undefined };
  if (s.won[id]) {
    if (id === 0 && !s.built.pick) return need('pick');
    if (id === 1 && !s.built.cloak) return need('cloak');
    return {
      title: 'Travel to ' + realms[unlocked(s)].name,
      detail: 'Choose a realm on the map',
      target: undefined,
    };
  }
  if (!s.built.bench) return need('bench');
  if (!s.built[requirement[id]]) return need(requirement[id]);
  if (!s.summoned[id] && !s.bag.hide)
    return { title: 'Hunt a wolf', detail: 'Take one hide to the altar', target: nearest(g, 'wolf') };
  return {
    title: 'Summon ' + realms[id].boss.replace('The ', 'the '),
    detail: s.summoned[id] ? 'Return to the northern altar' : 'Offer a hide at the northern altar',
    target: nearest(g, 'altar'),
  };
}

export function focus(g: Game) {
  let target: Actor | undefined,
    best = Infinity;
  for (const a of g.actors) {
    if (!alive(g, a)) continue;
    const d = distance(a, g.s) - a.radius;
    if (d > 1.98) continue;
    const score = d - (hostile(a) ? 6 : 0);
    if (score < best) {
      target = a;
      best = score;
    }
  }
  return target;
}
export function label(g: Game, a?: Actor) {
  switch (a?.kind) {
    case 'stag':
      return 'Track stag';
    case 'ruin':
      return 'Search ruins';
    case 'wolf':
      return 'Hunt wolf';
    case 'fire':
      return 'Rest';
    case 'hall':
    case 'bench':
      return 'Craft';
    case 'altar':
      return g.s.won[g.s.realm] ? 'Inspect' : 'Summon';
    case 'stone':
      return 'Mine ' + names[ore(g.s)].toLowerCase();
    case 'wood':
      return 'Chop pine';
    case 'berry':
      return 'Pick berries';
    case 'rune':
      return 'Attune';
    default:
      return 'Attack';
  }
}
export function dodge(g: Game) {
  if (g.dodgeWait > 0 || g.s.hp <= 0) return;
  const length = Math.hypot(g.walk.x, g.walk.z);
  if (length > 0.1) g.dodge = { x: g.walk.x / length, z: g.walk.z / length };
  else {
    // Backstep by default. Look for clear ground to either side if a trunk,
    // altar, or the edge of the clearing would cut the roll short.
    for (const offset of [0, 1, -1, 2, -2, 0.5, -0.5, 1.5, -1.5]) {
      const x = Math.sin(g.angle + (offset * Math.PI) / 2),
        z = Math.cos(g.angle + (offset * Math.PI) / 2);
      const end = { x: g.s.x + x * 3.5, z: g.s.z + z * 3.5 };
      if (Math.abs(end.x) > 17 || end.z < -36 || end.z > 8) continue;
      const blocked = g.actors.some((b) => {
        if (!alive(g, b) || hostile(b) || b.kind === 'berry' || b.kind === 'stag') return false;
        const t = Math.max(0, Math.min(3.5, (b.x - g.s.x) * x + (b.z - g.s.z) * z));
        return Math.hypot(b.x - g.s.x - t * x, b.z - g.s.z - t * z) < b.radius + 0.26;
      });
      if (!blocked) {
        g.dodge = { x, z };
        break;
      }
    }
  }
  g.lock = g.destination = null;
  g.roll = 0.35;
  g.dodgeWait = 1.48;
  g.invulnerable = 0.44;
  g.emit({ cue: 'roll' });
}
export function action(g: Game, a = focus(g)) {
  if (g.cooldown > 0 || g.roll > 0 || g.s.hp <= 0) return;
  const s = g.s,
    id = s.realm;
  if (a && (!alive(g, a) || distance(s, a) > a.radius + 2.1)) return;
  if (a?.kind === 'bench' || a?.kind === 'hall') return g.emit({ command: 'craft' });
  if (a?.kind === 'fire') return g.emit({ command: 'rest' });
  if (a?.kind === 'rune') {
    g.hold = false;
    s.runes[id] |= a.runeBit;
    const count = runeCount(s);
    s.hp = Math.min(maxHP(s), s.hp + 1);
    g.emit({
      cue: 'forge',
      target: a,
      text:
        count === 3
          ? 'Runestones united · +1 max health'
          : 'Runestone ' + count + '/3 · Find all three for a heart',
    });
    return;
  }
  if (a?.kind === 'altar') {
    g.hold = false;
    if (s.won[id]) return g.emit({ text: realms[id].boss + ' has fallen' });
    if (g.boss) return;
    if (!s.built[requirement[id]])
      return g.emit({ text: 'Craft the ' + plans[requirement[id]].name.toLowerCase() + ' first' });
    if (!s.summoned[id] && !s.bag.hide) return g.emit({ text: 'Bring one hide as an offering' });
    if (!s.summoned[id]) s.bag.hide--;
    s.summoned[id] = true;
    g.boss = true;
    const boss = nearest(g, 'boss')!;
    boss.cooldown = 1.1;
    boss.x = s.x;
    boss.z = s.z - 3.35;
    g.emit({ cue: 'boss', text: realms[id].boss + ' awakens', target: boss });
    return;
  }
  if (a) g.angle = Math.atan2(s.x - a.x, s.z - a.z);
  g.swing = 0.001;
  g.cooldown = 0.54;
  g.attack = a ?? null;
  g.emit({ cue: 'swing' });
}

function impact(g: Game, a: Actor) {
  if (!alive(g, a) || distance(g.s, a) > a.radius + 2.65) return;
  const s = g.s;
  a.hurt = 0.28;
  a.hp -= hostile(a)
    ? power(s)
    : (a.kind === 'wood' && s.built.axe) || (a.kind === 'stone' && s.built.pick)
      ? 2
      : 1;
  const cue = a.kind === 'wood' ? 'chop' : a.kind === 'stone' ? 'mine' : a.kind === 'berry' ? 'berry' : 'strike';
  g.emit({ cue, target: a });
  if (a.hp > 0) return;
  if (a === g.lock) stop(g);
  if (a.kind === 'boss') {
    s.won[s.realm] = true;
    g.boss = false;
    g.emit({ cue: 'win', command: 'victory', target: a });
    return;
  }
  if (a.kind === 'ruin') {
    const metal = ore(s);
    s.bag[metal] += 3;
    s.bag.berry += 2;
    s.load = Math.min(6, s.load + 3);
    s.harvest[a.id] = s.elapsed + 95;
    g.emit({ cue: 'forge', text: 'Ruins  +3 ' + names[metal] + '   +2 Berries', target: a, good: metal });
    return;
  }
  const good =
    a.kind === 'wolf' || a.kind === 'stag'
      ? 'hide'
      : a.kind === 'stone'
        ? ore(s)
        : a.kind === 'berry'
          ? 'berry'
          : 'wood';
  const amount = good === 'hide' ? 1 : 2;
  s.harvest[a.id] = s.elapsed + (hostile(a) ? 60 : 45);
  s.bag[good] += amount;
  s.load = Math.min(6, s.load + amount);
  const source = a.kind === 'wolf' ? 'Wolf  ' : a.kind === 'stag' ? 'Stag  ' : '';
  g.emit({ text: source + '+' + amount + ' ' + names[good], good, target: a });
}

// The deer browses along the trail. Once flushed it can sprint briefly,
// then tires. A persistent hunt always catches up.
function deer(g: Game, a: Actor, dt: number) {
  if (g.lock === a && distance(a, g.s) < 6 && a.cooldown === 0) a.cooldown = 4;
  if (a.cooldown !== 0) a.cooldown = Math.max(-6, a.cooldown - dt) || -0.001;
  if (a.cooldown <= -6) a.cooldown = 0;
  const sprint = a.cooldown > 0;
  const x = sprint ? a.home.x + 6 : a.home.x + 2.8 * Math.sin(g.s.elapsed * 0.37),
    z = sprint ? a.home.z - 7 : a.home.z + 1.6 * Math.cos(g.s.elapsed * 0.23);
  const d = Math.hypot(x - a.x, z - a.z);
  const speed = sprint ? 3.5 : a.cooldown < -0.05 ? 0.45 : 0.9;
  const step = Math.min(dt * speed, d);
  if (d < 0.05 || (Math.abs((g.s.elapsed % 12) - 7) < 1.9 && !sprint)) {
    a.stride = 0;
    return;
  }
  a.angle = Math.atan2(a.x - x, a.z - z);
  a.x += ((x - a.x) * step) / d;
  a.z += ((z - a.z) * step) / d;
  a.stride += step * 3.35;
}

function enemy(g: Game, a: Actor, dt: number) {
  const s = g.s,
    boss = a.kind === 'boss',
    d = distance(a, s);
  a.cooldown = Math.max(0, a.cooldown - dt);
  if (a.windup > 0) {
    a.windup = Math.max(0, a.windup - dt);
    if (!a.windup) {
      a.cooldown = boss ? 1.3 - 0.21 * s.realm : 1.22;
      g.emit({ cue: 'bite', target: a });
      if (distance(s, a.aim) < (boss ? 2.95 : 1.57) && !g.invulnerable) {
        g.invulnerable = 0.81;
        if (s.shield) {
          s.shield = false;
          g.emit({ cue: 'shield', text: 'Shield blocked the blow' });
        } else {
          s.hp = Math.max(0, s.hp - (boss ? 2 : 1));
          g.emit({ cue: 'hit' });
          if (!s.hp) g.emit({ cue: 'fail', command: 'death' });
        }
      }
    }
    return;
  }
  if (!boss && (d > 7 || s.z > -8 || (g.boss && s.z < -24))) {
    a.stride = 0;
    return;
  }
  if (boss && (d > 15 || s.z > -12)) {
    g.boss = false;
    a.hp = a.max;
    a.x = a.home.x;
    a.z = a.home.z;
    g.emit({ text: 'Guardian withdrew · Return to the altar' });
    return;
  }
  a.angle = Math.atan2(a.x - s.x, a.z - s.z);
  if (boss) {
    // The floating guardian keeps the player in front of its antlers.
    const dx = s.x - a.x,
      dz = s.z - 2.13 - a.z;
    const approach = Math.min(1, (dt * 3.1) / Math.max(0.001, Math.hypot(dx, dz)));
    a.x += dx * approach;
    a.z += dz * approach;
  } else if (d > 1.51) {
    const step = dt * (2.7 + s.realm * 0.24);
    a.stride += step * 3.3;
    a.x -= Math.sin(a.angle) * step;
    a.z -= Math.cos(a.angle) * step;
  } else a.stride = 0;
  if (d < (boss ? 6.4 : 1.88) && !a.cooldown) {
    a.windup = boss ? 1.16 : 0.8;
    a.aim = { x: s.x, z: s.z };
    if (!boss) g.emit({ cue: 'howl', target: a });
  }
}

function walk(g: Game, dx: number, dz: number, dt: number) {
  const s = g.s,
    length = Math.hypot(dx, dz);
  if (length < 0.05) {
    g.stride = 0;
    return;
  }
  const step = dt * (g.roll ? 10.6 : g.swing ? 2.15 : g.speed) * Math.min(1, Math.max(0.52, length));
  const x = s.x,
    z = s.z;
  s.x += (dx / length) * step;
  s.z += (dz / length) * step;
  for (const a of g.actors) {
    if (!alive(g, a) || hostile(a) || a.kind === 'berry' || a.kind === 'stag') continue;
    const d = distance(s, a);
    if (d < a.radius + 0.27 && d > 0.0001) {
      const k = (a.radius + 0.27) / d;
      s.x = a.x + (s.x - a.x) * k;
      s.z = a.z + (s.z - a.z) * k;
    }
  }
  s.x = Math.max(-17, Math.min(17, s.x));
  s.z = Math.max(-36, Math.min(8, s.z));
  if (!g.swing) g.angle = Math.atan2(-dx, -dz);
  const stride = g.stride;
  g.stride += Math.hypot(s.x - x, s.z - z) * 2.51;
  if (!g.roll && Math.floor(stride / Math.PI) !== Math.floor(g.stride / Math.PI)) g.emit({ cue: 'step' });
}

export function advance(g: Game, seconds: number) {
  const s = g.s;
  while (seconds > 0 && s.hp > 0) {
    const dt = Math.min(1 / 60, seconds);
    seconds -= dt;
    const prevDay = Math.floor(s.elapsed / dayLength);
    s.elapsed += dt;
    if (prevDay !== Math.floor(s.elapsed / dayLength)) s.day++;
    g.cooldown = Math.max(0, g.cooldown - dt);
    g.roll = Math.max(0, g.roll - dt);
    g.dodgeWait = Math.max(0, g.dodgeWait - dt);
    g.invulnerable = Math.max(0, g.invulnerable - dt);
    if (g.swing) {
      const prev = g.swing;
      g.swing += dt / 0.5;
      if (prev < 0.45 && g.swing >= 0.45 && g.attack) impact(g, g.attack);
      if (g.swing >= 1) {
        g.swing = 0;
        g.attack = null;
      }
    }
    for (const a of g.actors) {
      a.hurt = Math.max(0, a.hurt - dt);
      if (s.harvest[a.id] && s.harvest[a.id] <= s.elapsed) {
        delete s.harvest[a.id];
        Object.assign(a, { hp: a.max, x: a.home.x, z: a.home.z, windup: 0 });
      }
      if (a.kind === 'stag' && alive(g, a)) deer(g, a, dt);
      if (hostile(a) && alive(g, a)) enemy(g, a, dt);
      if (!s.hp) return;
    }
    if (g.roll) walk(g, g.dodge.x, g.dodge.z, dt);
    else if (g.lock || g.destination) {
      const a = g.lock;
      const to = (a || g.destination)!;
      if (!a) {
        for (const b of g.actors) {
          if (
            hostile(b) ||
            b.kind === 'berry' ||
            b.kind === 'stag' ||
            !alive(g, b) ||
            distance(to, b) >= b.radius + 0.27
          )
            continue;
          const angle = Math.atan2(s.x - b.x, s.z - b.z);
          to.x = b.x + Math.sin(angle) * (b.radius + 0.28);
          to.z = b.z + Math.cos(angle) * (b.radius + 0.28);
        }
      }
      const d = distance(s, to);
      if (a && !alive(g, a)) stop(g);
      else if (d < (a ? a.radius + 1.35 : 0.15)) {
        g.stride = 0;
        if (a && !g.cooldown) {
          g.angle = Math.atan2(s.x - a.x, s.z - a.z);
          if (['bench', 'hall', 'fire', 'altar', 'rune'].includes(a.kind)) stop(g);
          action(g, a);
        } else if (!a) stop(g);
      } else {
        let dx = to.x - s.x,
          dz = to.z - s.z;
        // Skirt solid obstacles on tap-to-walk routes.
        for (const b of g.actors) {
          if (
            b === a ||
            hostile(b) ||
            b.kind === 'berry' ||
            b.kind === 'stag' ||
            !alive(g, b) ||
            distance(s, b) > b.radius + 1
          )
            continue;
          const u = b.x - s.x,
            v = b.z - s.z;
          const along = (dx * u + dz * v) / d;
          if (along <= 0 || along >= d) continue;
          const cross = (dx * v - dz * u) / d;
          if (Math.abs(cross) > b.radius + 0.26) continue;
          const side = cross < 0 ? -1 : 1;
          dx = side * v;
          dz = -side * u;
          break;
        }
        walk(g, dx, dz, dt);
      }
    } else {
      walk(g, g.walk.x, g.walk.z, dt);
      if (g.hold) action(g);
    }
  }
}
