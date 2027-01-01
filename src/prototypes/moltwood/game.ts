import { answer, blown, carry, cry, escort, GUST, refuge } from './refuge.ts';
import type { Refuge, RescueCue } from './refuge.ts';
import { clamp, habitat, HEIGHT, HOME, makeLand, random, relics, sq, TAU, wet, WIDTH } from './world.ts';
import type { Land, Point, Roost } from './world.ts';
import { allParts, blankBuild, dawnTraits, familyRank, gifts, partner, traits } from './traits.ts';
import type { Build, Family, Part } from './traits.ts';
import { advanceEncounter, chargeTrail, COUNTER_TIME, newEncounter, pursuit, strikeRadius, volley } from './guardians.ts';
import type { Encounter } from './guardians.ts';
import { flies, grazer, guardians, resident, species } from './bestiary.ts';
import type { Species } from './bestiary.ts';
import { advanceTactic, protection } from './tactics.ts';
import { launch, spinShell, turnSpore } from './shell.ts';
import type { Spin } from './shell.ts';
import { churn, crossingAt, recede } from './crossing.ts';
import type { Watch } from './history.ts';
import type { Crossing } from './crossing.ts';
import { BILL_REACH, fish, fishingGrounds, RECOVER, RETURN, THRUST } from './heron.ts';
import { flightPath, intercept, migrate, weather } from './migration.ts';
import type { Hatchling, Migration } from './migration.ts';
import { advanceEcho, borrow, echoTrail } from './afterimage.ts';
import type { Echo } from './afterimage.ts';
import { followComet, launchComet, newComet, school } from './comet.ts';
import type { Comet } from './comet.ts';
import { addKits, lanternTrail, shelter, spark, tend } from './lantern.ts';
import type { Kit, Lantern, LightEvent } from './lantern.ts';
import { advanceForm, blockHit, callHome, finishTrace, forms, inWake, newWild, restAtHome, sow, startTrace, takeFlight, visit, weirBird } from './wild.ts';
import type { Bloom, WeirBird, Wild, WildCue } from './wild.ts';
import { diveSaw, fishingLane, GOLD_RADIUS, SAW_RADIUS, sawGold, swimSaw, turnSaw } from './sawfish.ts';
import type { Sawfish } from './sawfish.ts';
import { advanceTide, newTide, takePearl } from './tide.ts';
import type { Opening, Tide } from './tide.ts';
import { fall, ripen, shake, stem } from './windfall.ts';
import type { Orchard } from './windfall.ts';
import { bury, CATCH_REACH, catchDart, dawnParts, dig, hook, leaveKnot, onThread, rebound, sniff, stretch, THREAD_REACH, windSpring } from './dawn.ts';
import type { Dawn, DawnCue } from './dawn.ts';

export const tuning = {
  speed: 94, leap: 345, flight: .185, recharge: .81,
  ready: .52, invulnerable: 1.18, daylight: 56, endurance: 35, nourishment: 1,
  darkness: .88, dapple: 1,
};
export { allSpecies, guardians, species } from './bestiary.ts';
export type { Species } from './bestiary.ts';
export type Behaviour = 'wander' | 'feed' | 'flee' | 'stalk' | 'warn' | 'rush' | 'rest' | 'dazed' | 'roll' | 'guard';
export type Strike = 'rush' | 'fan' | 'burst' | 'leap' | 'jab';
export type Phase = 'roam' | 'molt' | 'won' | 'lost';
export type Cue = 'bite' | 'heal' | 'spit' | 'smack' | 'burst' | 'dash' | 'counter' | 'hurt' | 'shield' |
  'upgrade' | 'molt' | 'warning' | 'boss' | 'triumph' | 'lost' | 'won' | 'step' | 'swim' | 'swish' | 'snap' | 'decoy' | 'poof' | 'skip' | 'bell' | 'awaken' | 'revive' | 'call' | 'ready' | 'sting' | 'roll' | 'bonk' | 'echo' | 'whisper' | 'steal' | 'flight' | 'ring' | 'briar' | 'bind' | 'sprout' | 'flare' | 'bloom' | 'cache' | 'cricket' | 'wing' | 'shake' | 'drop' | 'spray' | 'fizz' | 'clack' | 'flood' | 'ebb' | 'pearl' | 'salvo' | 'sawcut' | 'fountain' | LightEvent | WildCue | DawnCue | RescueCue;
export interface Effect extends Point {
  cue: Cue;
  actor?: Species;
  resident?: Pick<Kit,'coat'|'gold'>;
  tint: string;
  value: number;
  target?: Point;
}
interface Body extends Point {
  id: number;
  vx: number;
  vy: number;
  face: number;
  hp: number;
  max: number;
  stride: number;
  flash: number;
  swimming: boolean;
}
export interface Beast extends Body {
  kind: Species;
  mode: Behaviour;
  boss: boolean;
  peaceful: boolean;
  r: number;
  timer: number;
  windup: number;
  wait: number;
  target: Point;
  dx: number;
  dy: number;
  turn: number;
  attack: Strike;
  burstCount?: number;
  lastLeap: number;
  caughtPrey: boolean;
  // Track the intended grazer separately. The attack itself always follows the locked point.
  quarry?: Beast;
  rescued?: boolean;
  leavingUntil?: number;
  born: number;
  forageAfter: number;
  fed: number;
  gifted: boolean;
  roll?: Spin;
  perch?: Point;
  retract?: number;
  baited?: boolean;
  assisted?: boolean;
}
export interface Fruit extends Point {
  id: number;
  kind: 'sun' | 'rose' | 'pear' | 'moon' | 'plum';
  value: number;
  age: number;
}
export interface Shot extends Point {
  owner?: number;
  credited?: boolean;
  petal?: boolean;
  facet?: boolean;
  pearl?: boolean;
  vx: number;
  vy: number;
  life: number;
  id: number;
  good: boolean;
  hue: string;
  damage: number;
}
export interface Follower extends Point {
  target: Beast | null;
  meal: Fruit | null;
  carrying: boolean;
  wait: number;
  face: number;
}
export interface Input { x: number; y: number; pounce: boolean }
export interface Score { fruit: number; prey: number; hunts: number; parries: number; avoided: number; victories: number; steps: number }
export interface Hero extends Body {
  parts: Build;
  xp: number;
  level: number;
  aim: Point;
  shield: boolean;
  shieldClock: number;
  invincible: number;
  leap: number;
  recharge: number;
  buffer: number;
  serial: number;
  counterSerial: number;
  swipe: number;
  tongue: number;
  spring: number;
  still: number;
  hurtBy: string;
}
export interface Game {
  seed: number;
  rng: () => number;
  serial: number;
  land: Land;
  hero: Hero;
  beasts: Beast[];
  fruits: Fruit[];
  orchard: Orchard;
  dawn: Dawn;
  shots: Shot[];
  crossings: Crossing[];
  brambles: (Point & {ttl:number})[];
  blooms: Bloom[];
  bees: Follower[];
  effects: Effect[];
  boss: Beast | null;
  phase: Phase;
  time: number;
  day: number;
  winter: boolean;
  timer: number;
  encounter: Encounter;
  echo: Echo | null;
  comet: Comet;
  refuge: Refuge|null;
  lantern: Lantern|null;
  tide: Tide|null;
  wild: Wild|null;
  kite: WeirBird|null;
  flight: Migration | null;
  flock: Hatchling[];
  step: number;
  forage: number;
  call: number;
  freeze: number;
  score: Score;
  watches:Watch[];
  options: Part[];
  banner: string;
  bannerTime: number;
  decoy: (Point & { ttl: number }) | null;
  rerolls: number;
  charge: number;
  marker: number;
  pinned: Part | null;
  rebirth: boolean;
  chime: number;
  near: Roost | null;
}

/** First growth is a three-fruit trail. Later choices last long enough to try in play. */
export const nextFeast = (h: Hero) => h.level === 0 ? 3 : Math.floor(6 + h.level * 2 + h.level ** 2 * 1.4);
export const readyIn = (h: Hero) => tuning.recharge - h.parts.moth * .09;
export const hasGift = (h: Hero, family: Family) => familyRank(h.parts, family) >= 3;
export const distance = (a: Point, b: Point) => Math.sqrt(sq(a, b));
export const move = (p: Point, v: Point, length: number) => ({ x: p.x + v.x * length, y: p.y + v.y * length });
export function toward(a: Point, b: Point) {
  const d = distance(a, b) || 1;
  return { x: (b.x - a.x) / d, y: (b.y - a.y) / d };
}
function nearest<T extends Point>(list: T[], p: Point, r: number, ok: (e: T) => boolean) {
  let best = r * r;
  let found: T | undefined;
  for (const e of list) {
    const d = sq(e, p);
    if (d < best && ok(e)) {
      found = e;
      best = d;
    }
  }
  return found;
}

export function createGame(seed: number, pinned: Part | null = null, champion: Build | null = null, lights = false, afterSpring=false, coast=false): Game {
  const shore=afterSpring && coast && !champion && !lights;
  const hearts = champion || lights || shore ? 5 : 6;
  const h: Hero = {
    ...HOME, id: 0, vx: 0, vy: 0, hp: hearts, max: hearts, face: 1, stride: 0, flash: 0, swimming: false,
    parts: blankBuild(), level: 0, xp: 0, aim: { x: 1, y: 0 }, shield: false, shieldClock: 0,
    invincible: 0, leap: 0, recharge: 0, buffer: 0, serial: 0, counterSerial: -1, swipe: 0, tongue: 0, spring: 0,
    still: 0, hurtBy: '',
  };
  const land = makeLand(seed,shore);
  const g: Game = {
    seed, rng: random(seed + 5657), serial: 0, land, comet:newComet(seed,land.sites), hero: h, beasts: [], fruits: [], orchard:new Map(), dawn:dawnParts(),
    lantern:lights && !champion ? lanternTrail(land) : null,
    refuge:champion||lights||shore?null:refuge(),
    tide:shore ? newTide(land) : null,
    wild:afterSpring && !champion && !lights && !shore ? newWild() : null,
    kite:!afterSpring && !champion && !lights ? weirBird(land.sites[1]) : null,
    shots: [], crossings: [], brambles: [], blooms: [], bees: [], effects: [], boss: null, phase: 'roam', time: 0, day: 0, winter: false, timer: tuning.daylight,
    encounter: newEncounter(), echo: champion ? echoTrail(champion) : null, flight: null, flock: [], step: 0, forage: 0, call: 1.3, freeze: 0, options: [], banner: '', bannerTime: 0,
    decoy: null, rerolls: 2, charge: 0, marker: -1, pinned, rebirth: false, chime: 0, near: null,
    watches:[],
    score: { fruit: 0, prey: 0, hunts: 0, parries: 0, avoided: 0, victories: 0, steps: 0 },
  };
  if(g.lantern||g.tide)g.comet.stage='gone';
  for (let n = 0; n < 135; n++) {
    const p = fling(g);
    if (sq(p, HOME) > 158 ** 2) fruit(g, p);
  }
  for (let n = 0; n < 86; n++) {
    const p = fling(g);
    if (sq(p, HOME) > 220 ** 2) spawn(g, p, local(g, p));
  }
  for (const [x, y] of [[29, -4], [54, -8], [78, -14], [121, 52], [145, 54], [-26, -44], [-52, -75], [-74, 40], [-91, 47], [-81, 52]]) {
    fruit(g, { x: h.x + x, y: h.y + y }, 'sun');
  }
  for (const [kind, dx, dy] of [['peep', 98, -34], ['peep', -81, 4], ['snail', -32, 69], ['fox', 181, 2], ['newt', 164, 108], ['snail', 39, -85]] as const) {
    const b = spawn(g, { x: h.x + dx, y: h.y + dy }, kind);
    b.wait = 1.2;
    b.timer = .75 + g.rng();
  }
  if(g.tide)seedBeds(g);
  return g;
}

/** In the flooded strand, shellfish mark the birds' fishing grounds.
 * A second pair visits after dark. Keep their first perch in reach. */
function seedBeds(g:Game) {
  if(!g.tide)return;
  for(const q of g.tide.clams) {
    const side=q.x<HOME.x?-1:1;
    if(g.day===0)spawn(g,{x:q.x-side*39,y:q.y-4},'snail');
    if(q.region%2===g.day) {
      const wader=spawn(g,{x:q.x+side*38,y:q.y+12},'heron');
      wader.wait=2.15;
    }
  }
}

function effect(g: Game, p: Point, cue: Cue, tint = '#fff9ce', value = 1, target?: Point) {
  if (sq(g.hero, p) < 460 ** 2 || cue === 'triumph' || cue === 'kit') {
    const actor = 'kind' in p && 'mode' in p ? (p as Beast).kind : undefined;
    const resident = 'coat' in p && typeof p.coat==='number' && 'gold' in p && typeof p.gold==='boolean'
      ? {coat:p.coat,gold:p.gold} : undefined;
    g.effects.push({ x: p.x, y: p.y, actor, resident, cue, tint, value, target });
  }
}
function announce(g: Game, message: string, ttl = 2.15) {
  g.banner = message;
  g.bannerTime = ttl;
}
function bound(p: Point, edge = 22) {
  p.x = clamp(p.x, edge, WIDTH - edge);
  p.y = clamp(p.y, edge, HEIGHT - edge);
}
function fling(g: Game, r = 0) {
  if (!r) return { x: 32 + g.rng() * (WIDTH - 64), y: 32 + g.rng() * (HEIGHT - 64) };
  let p: Point;
  let n = 0;
  do {
    const angle = TAU * g.rng();
    p = { x: g.hero.x + Math.cos(angle) * r, y: g.hero.y + Math.sin(angle) * r };
    bound(p, 34);
  } while (sq(g.hero, p) < r * r * .75 && ++n < 12);
  return p;
}
function local(g: Game, p: Point): Species {
  return resident(g.land, p, g.rng());
}
export function fruit(g: Game, p: Point, kind?: Fruit['kind']) {
  const zone = habitat(g.land, p.x, p.y);
  kind ??= g.rng() < .026 ? 'rose' : zone === 3 ? 'plum' : wet(g.land, p.x, p.y) ? 'pear' : 'sun';
  const morsel: Fruit = { x: p.x, y: p.y, kind, id: ++g.serial, value: kind === 'moon' ? 4 : kind === 'plum' ? 2 : 1, age: 0 };
  bound(morsel, 20);
  g.fruits.push(morsel);
  return morsel;
}
function shakeTrees(g:Game,p:Point,radius:number) {
  if(!g.orchard.size)return 0;
  return shake(g.orchard,p,radius,b=>{
    effect(g,stem(b),'shake',b.kind==='plum'?'#ffd568':'#bded7a');
  });
}
export function spawn(g: Game, p: Point, kind: Species): Beast {
  const spec = species[kind];
  const boss = spec.role === 'guardian';
  const hp = boss ? Math.round(spec.hp * (g.echo ? 1.26 : 1)) : spec.hp + g.day * 2;
  const b: Beast = {
    id: ++g.serial, kind, x: p.x, y: p.y, vx: 0, vy: 0, hp, max: hp, r: spec.r, boss,
    peaceful: species[kind].role === 'grazer', face: g.rng() < .5 ? 1 : -1, stride: g.rng() * TAU,
    mode: 'wander', target: { x: p.x, y: p.y }, timer: g.rng(), windup: 0, wait: .65, flash: 0,
    swimming: !g.winter && wet(g.land, p.x, p.y), dx: 0, dy: 0, turn: 0, attack: 'rush', lastLeap: -1,
    caughtPrey: false, born:g.time, forageAfter:0, fed: 0, gifted: false,
  };
  if(kind==='heron')b.perch={x:p.x,y:p.y};
  g.beasts.push(b);
  return b;
}

function available(g:Game,p:Part) {
  const rank=g.hero.parts[p];
  return rank<2 && (g.day>0 || rank>0 || p===g.pinned || !dawnTraits.includes(p));
}
function offer(g: Game, skipped: readonly Part[] = []) {
  const parts = g.hero.parts;
  const eligible = allParts.filter(p => available(g,p));
  const cards: Part[] = [];
  if (g.comet.reward === 'pending') {
    const family=school(g.comet.to);
    const gifts=eligible.filter(key=>traits[key].family===family);
    while (gifts.length && cards.length < 3) {
      const pick = gifts.splice(Math.floor(g.rng()*gifts.length),1)[0];
      cards.push(pick);
      eligible.splice(eligible.indexOf(pick),1);
    }
    g.comet.reward=cards.length ? 'offered' : 'spent';
  } else if (g.comet.reward === 'offered') g.comet.reward='spent';
  while (cards.length < 3 && eligible.length) {
    // Fill from unseen cards before considering a repeat. This also applies to rank II.
    const fresh = eligible.filter(p => !skipped.includes(p));
    const pool = fresh.length ? fresh : eligible;
    let preferred: Part[] = [];
    if (!g.hero.level && !cards.length && g.pinned && pool.includes(g.pinned)) preferred = [g.pinned];
    else if (!g.hero.level && (!cards.length || cards.length === 1 && (cards[0]==='thread'||traits[cards[0]].family !== 'Hunter'))) {
      preferred = pool.filter(p => traits[p].family === 'Hunter' && p!=='thread');
    } else if (!g.hero.level && cards.length === 1) {
      preferred = pool.filter(p => p === 'crown' || p === 'whisker' || p === 'hood');
    } else if (!cards.length && pool.some(p => parts[p]) && g.rng() < .68) {
      preferred = pool.filter(p => parts[p]);
    } else if (cards.length === 1 && g.rng() < .55) {
      preferred = pool.filter(p => partner(parts,p));
    } else if (cards.length === 2) {
      preferred = pool.filter(p => !cards.some(x => traits[x].family === traits[p].family));
      if(g.day>0 && !cards.some(p=>dawnTraits.includes(p)) && !dawnTraits.some(p=>parts[p])) {
        const newParts=preferred.filter(p=>dawnTraits.includes(p));
        if(newParts.length)preferred=newParts;
      }
    }
    const list = preferred.length ? preferred : pool;
    const choice = list[Math.floor(g.rng() * list.length)];
    cards.push(choice);
    eligible.splice(eligible.indexOf(choice), 1);
  }
  g.options = cards;
  g.pinned = null;
  g.phase = 'molt';
}
export function canReroll(g: Game) {
  return g.phase === 'molt' && g.rerolls > 0 && allParts.some(p => available(g,p) && !g.options.includes(p));
}
export function reroll(g: Game) {
  if (!canReroll(g)) return;
  g.rerolls--;
  offer(g, g.options);
  effect(g, g.hero, 'skip');
}
export function evolve(g: Game, choice: Part) {
  if (g.phase !== 'molt' || !g.options.includes(choice)) return;
  const h = g.hero;
  h.xp = Math.max(0, h.xp - nextFeast(h));
  h.level++;
  const link = partner(h.parts, choice);
  if (g.comet.reward === 'offered') g.comet.reward = 'spent';
  h.parts[choice]++;
  h.recharge = h.leap = h.buffer = 0;
  h.invincible = 1.05;
  h.spring = .35;
  if (choice === 'thorn') {
    h.max++;
    h.hp += 2;
  }
  if (choice === 'crown') g.bees.push({ x: h.x, y: h.y, face: 1, target: null, meal: null, carrying: false, wait: .4 });
  if (choice === 'shell') h.shield = true;
  if (choice==='snout' && h.parts.snout===1)g.dawn.pantries=bury(g.land,h);
  h.hp = Math.min(h.max, h.hp);
  g.phase = 'roam';
  g.options = [];
  const family = traits[choice].family;
  const gift = familyRank(h.parts, family) === 3;
  if(gift && g.wild)callHome(g);
  if (link && gift) announce(g, link.name + ' + ' + family + ' unlocked', 3.35);
  else if (link) announce(g, link.name + ' • ' + link.detail, 3.35);
  else if (gift) announce(g, gifts[family], 3);
  else announce(g, traits[choice].name + (h.parts[choice] === 2 ? ' II' : ''));
  effect(g, h, 'upgrade', traits[choice].tint, 1.4);
}
function heal(g: Game, amount: number) {
  const h = g.hero;
  if (g.phase !== 'roam' || h.hp <= 0 || h.hp >= h.max) return;
  h.hp = Math.min(h.max, h.hp + amount);
  effect(g, h, 'heal', '#fc8092', amount);
}
function shield(g: Game) {
  g.hero.shield = true;
  effect(g, g.hero, 'shield', '#bdfcfe');
}
function hurt(g: Game, source: Beast | Shot | Echo | Sawfish) {
  const h = g.hero;
  if (g.phase !== 'roam' || h.leap > 0 || h.invincible > 0 || h.hp <= 0) return;
  if(g.wild && blockHit(g.wild,h)) {
    h.invincible=.45;
    effect(g,h,'brace',forms.Keeper.hue);
    effect(g,h,'burst',forms.Keeper.hue,42);
    return;
  }
  const v = toward(source, h);
  h.vx += v.x * 155;
  h.vy += v.y * 155;
  h.invincible = tuning.invulnerable;
  if (h.shield) {
    h.shield = false;
    h.shieldClock = h.parts.shell === 2 ? 7.5 : 15;
    effect(g, h, 'shield', '#f9c4e5', -1);
    if (h.parts.shell && h.parts.thorn) {
      project(g, h, source, 12, TAU / 12, 173, 4, '#ffc1af', true, 'petal');
      g.freeze = Math.max(g.freeze, .045);
      effect(g, h, 'briar', '#ff8fb5');
    }
  } else {
    h.hp = Math.max(0, h.hp - 1);
    h.flash = .14;
    h.hurtBy = 'kind' in source ? species[source.kind].name : 'family' in source ? 'your echo' : 'a spore';
    effect(g, h, 'hurt', '#ff7963', 1);
    g.freeze = Math.max(g.freeze, .06);
  }
  if (h.hp === 0 && g.rebirth) {
    g.rebirth = false;
    h.hp = 3; h.shield = true; h.invincible = 2.5;
    g.shots.length = 0;
    effect(g, h, 'revive', '#ffceff', 2);
    announce(g, 'The loom wove you back', 2.6);
    wave(g, h, 101, 8, '#c781f1', true);
    return;
  }
  if (h.hp === 0) {
    g.phase = 'lost';
    effect(g, h, 'lost', '#ffd5a2');
    return;
  }
  if (h.parts.thorn) wave(g, h, 72, 10, '#cbea85');
}
function kill(g: Game, b: Beast, byPlayer: boolean) {
  if (b.boss) {
    finishDay(g, byPlayer || !!b.assisted);
    return;
  }
  leaveKnot(g.dawn,b,byPlayer);
  if (byPlayer) {
    if (b.peaceful) g.score.prey++; else g.score.hunts++;
    if (hasGift(g.hero, 'Hunter')) g.hero.recharge = 0;
    if (sq(g.hero,b) <= 148 ** 2) g.freeze = Math.max(g.freeze, .027);
  }
  if (b.fed >= 2) fruit(g, b, 'moon');
  const count = b.peaceful || !byPlayer ? 1 : 2;
  for (let i = 0; i < count; i++) fruit(g, { x: b.x + i * 9, y: b.y + i * 4 }, g.rng() < .055 ? 'rose' : b.peaceful ? 'sun' : 'plum');
  effect(g, b, 'poof', species[b.kind].hue);
}
function hit(g: Game, b: Beast, damage: number, from: Point, byPlayer = true) {
  if (g.phase !== 'roam' || b.hp <= 0 || (b.leavingUntil??0)>g.time) return;
  if (byPlayer && b.boss) b.assisted = true;
  const armour = b.boss && g.encounter.tactic;
  if (armour) damage = protection(armour, damage);
  b.hp -= damage;
  b.flash = armour ? .055 : .092;
  if (b.mode !== 'warn' && b.mode !== 'rush') {
    const v = toward(from, b);
    const push = b.boss ? 32 : 140;
    b.vx += v.x * push;
    b.vy += v.y * push;
  }
  effect(g, b, 'smack', armour ? '#8bf6f5' : byPlayer ? '#fff7b1' : '#fcb39a', damage);
  if (b.hp <= 0) kill(g, b, byPlayer);
}
function wave(g: Game, p: Point, radius: number, damage: number, color: string, stun = false, waterBonus = 0) {
  effect(g, p, 'burst', color, radius);
  for (const b of g.beasts) {
    if (b.hp <= 0 || b.peaceful || sq(b, p) > (radius + b.r) ** 2) continue;
    hit(g, b, damage + (b.swimming || weather(g) === 'rain' ? waterBonus : 0), p);
    if (stun && !b.boss) rest(b, .85, true);
  }
}
function bite(g: Game, f: Fruit) {
  const h = g.hero;
  g.score.fruit++;
  if(g.wild) {
    const patch=sow(g.wild,h);
    if(patch) {
      g.blooms.push(patch);
      effect(g,patch,'bloom',forms.Gatherer.hue);
    }
  }
  if (g.lantern) {
    const light=spark(g.lantern,h);
    if(light)effect(g,h,light,'#b8fafd',g.lantern.sparks);
  }
  h.xp += f.value * tuning.nourishment + (h.parts.whisker && f.kind === 'sun' ? .25 : 0);
  if (f.kind === 'rose' || f.kind === 'moon') {
    heal(g, f.kind === 'moon' ? 2 : 1);
    if (hasGift(h, 'Keeper')) shield(g);
  }
  if (h.parts.whisker === 2 && g.score.fruit % 16 === 0) heal(g, 1);
  h.swipe = .14;
  effect(g, f, 'bite', f.kind === 'rose' ? '#ff89a4' : '#ffec82', f.value);
  if (h.parts.glow && g.score.fruit % 3 === 0) wave(g, h, 86, 6 * h.parts.glow, '#9ffcf7', h.parts.glow === 2);
  if (g.phase === 'roam' && hasGift(h, 'Gatherer')) {
    const target = nearest(g.beasts, h, 172, b => b.hp > 0 && !b.peaceful);
    if (target) project(g, h, target, 3, .26, 202, 3, '#ffec82', true);
  }
}
function explore(g: Game, dt: number) {
  const h = g.hero;
  g.near = null;
  g.chime -= dt;
  for (const p of g.land.sites) {
    const d = sq(h, p);
    if (d < 169 ** 2) p.seen = true;
    if (p.awake) {
      const last = p.elapsed;
      p.elapsed += dt;
      if (p.region === 0 && Math.floor(last / 6) !== Math.floor(p.elapsed / 6)) {
        g.chime = .58;
        const shaken=shakeTrees(g,h,78);
        if (shaken || g.fruits.some(f => sq(h, f) < 98 ** 2)) effect(g, h, 'bell', '#fff1b3', .65);
      }
      continue;
    }
    if (d < 77 ** 2) g.near = p;
    if (h.leap <= 0 || d > 29 ** 2) continue;
    g.near = null;
    p.awake = true;
    if (g.marker === p.region) g.marker = -1;
    g.rerolls++;
    h.invincible = Math.max(h.invincible, 1.42);
    if (p.region === 0) {
      g.chime = .6;
      shakeTrees(g,h,78);
    }
    if (p.region === 1) {
      h.recharge = 0;
      if (g.boss) g.kite=null;
      else if (g.kite) takeFlight(g.kite,h);
    }
    if (p.region === 3) g.rebirth = true;
    const relic = relics[p.region];
    const takeoff = !g.day && !g.boss && launchComet(g.comet,p);
    if (takeoff) {
      announce(g, relic.label + ' • Run through three blue rings', 2.45);
      effect(g,p,'flight','#aaffef');
    } else announce(g, relic.label + ' • ' + relic.gift, 3.6);
    effect(g, p, 'awaken', relic.tint, 1.85);
    for (const x of [-1, 0, 1]) fruit(g, { x: p.x + x * 18, y: p.y + 22 }, x === 0 ? 'rose' : 'moon');
    wave(g, p, 85, 3, relic.tint, true);
  }
}
function foraging(g: Game, dt: number) {
  const h = g.hero;
  const radius = g.chime > 0 ? 98 : 17 + (h.parts.whisker ? 19 : 0) + (h.leap > 0 ? 7 : 0);
  for (let i = g.fruits.length - 1; i >= 0; i--) {
    const f = g.fruits[i];
    f.age += dt;
    const d = sq(h, f);
    if (d < 14 ** 2) {
      g.fruits.splice(i, 1);
      bite(g, f);
      if (g.phase !== 'roam') return;
    } else if (d < radius ** 2) {
      const dir = toward(f, h);
      f.x += dir.x * dt * 230;
      f.y += dir.y * dt * 230;
    } else if (f.age > 64 && d > 240 ** 2) g.fruits.splice(i, 1);
  }
  // Food counts immediately, but choosing a card clears the old pose. Finish the
  // original pounce first so its tail wave and roost ember both land exactly once.
  if (h.leap <= 0 && h.xp >= nextFeast(h) && allParts.some(p=>available(g,p)) && g.phase === 'roam') {
    offer(g);
    effect(g, h, 'molt', '#fff6c1');
  }
}
function project(g: Game, p: Point, target: Point, count: number, spread: number, speed: number, damage: number, hue: string, good = false, style?:'petal'|'facet'|'pearl') {
  const a = Math.atan2(target.y - p.y, target.x - p.x);
  const owner = !good && 'mode' in p ? (p as Beast).id : undefined;
  for (let i = 0; i < count; i++) {
    const angle = a + (i - (count - 1) / 2) * spread;
    g.shots.push({ id: ++g.serial, x: p.x, y: p.y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
      hue, damage, life: good ? 1.25 : 1.8, good, owner, credited:good, petal:style==='petal', facet:style==='facet', pearl:style==='pearl' });
  }
  if (style!=='petal' && style!=='pearl') effect(g, p, 'spit', hue);
}
/** Each threat still turns or breaks individually. A pounce earns the common reward once. */
function rewardCounter(g: Game, point: Point, target: Point | null, weight: number, hold: number) {
  const h = g.hero;
  if (h.leap > 0) {
    if (h.counterSerial === h.serial) return;
    h.counterSerial = h.serial;
  }
  g.score.parries++;
  h.recharge = 0;
  h.invincible = Math.max(.55, h.invincible);
  if (h.parts.sail) {
    heal(g, h.parts.sail);
    if (h.parts.horn) {
      const aim = target ?? nearest(g.beasts, h, 192, b => b.hp > 0 && !b.peaceful) ?? move(h, h.aim, 60);
      project(g, h, aim, 3, .45, 232, 4, '#ffce76', true);
    }
  }
  effect(g, point, 'counter', '#fff5ae', weight);
  if (sq(h,point) <= 148 ** 2) g.freeze = Math.max(g.freeze, hold);
}
function followTrail(g: Game, e: Echo, dt: number) {
  const partner=e.partner;
  if (partner) {
    // A scattered echo returns once as a second, longer pounce. It catches
    // darts and reaches wards, but earns no extra credit for touching one foe twice.
    partner.age+=dt;
    partner.x+=partner.aim.x*320*dt;
    partner.y+=partner.aim.y*320*dt;
    bound(partner,24);
    for (const b of g.beasts) {
      if (b.peaceful || b.hp<=0 || partner.hits.has(b.id) || sq(b,partner)>(b.r+15)**2) continue;
      partner.hits.add(b.id);
      hit(g,b,12,partner);
      if (g.phase!=='roam') return;
    }
    for (const s of g.shots) if (!s.good && sq(s,partner)<17**2) {
      turnSpore(s,9,true);
      effect(g,s,'shield','#ffc1ef');
    }
    if (partner.age>=.44) e.partner=null;
  }
  advanceEcho(g, e, dt, event => {
    switch (event) {
      case 'release': effect(g, e, 'echo', '#ff94de'); break;
      case 'windup': effect(g, e.chase?.to ?? e, 'whisper', '#ffb4db'); break;
      case 'touch': hurt(g, e); break;
      case 'shoot':
        effect(g, e, 'flare', '#ff94d8');
        project(g, e, g.hero, 1, 0, 115, 1, '#ff695a');
        break;
      case 'steal': effect(g, e, 'steal', '#ffe77c'); break;
      case 'counter': {
        rewardCounter(g, e, g.boss, 1.6, .10);
        effect(g, e, 'poof', '#ff77ca');
        for (const [i, f] of e.stolen.entries()) {
          f.x = e.x + (i - 1) * 10;
          f.y = e.y + 5;
          f.age = 0;
          g.fruits.push(f);
        }
        e.stolen.length = 0;
        if (e.count % 3 === 0) {
          g.rerolls++;
          announce(g, 'Three echoes scattered • Extra redraw');
        }
        break;
      }
    }
  });
}
function projectiles(g: Game, dt: number) {
  if (!g.shots.length) return;
  const h = g.hero, wake=g.wild??g.kite;
  // Resolve incoming contact before outgoing hits regardless of creation order.
  // Snapshot both groups so a reflected spore never advances twice in one step.
  const flight = g.shots.filter(s => s.good);
  for (const s of g.shots) if (!s.good) flight.push(s);
  for (let i = flight.length - 1; i >= 0; i--) {
    const s = flight[i];
    s.life -= dt;
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    if (s.good) {
      const target = nearest(g.beasts, s, 100, b => b.hp > 0 && !b.peaceful);
      if (target) {
        const v = toward(s, target);
        s.vx += (v.x * 220 - s.vx) * dt * 6;
        s.vy += (v.y * 220 - s.vy) * dt * 6;
        if (sq(target, s) < (target.r + 4) ** 2) {
          hit(g, target, s.damage, s, s.credited !== false);
          s.life = 0;
        }
      }
    } else if (wake && inWake(wake,h,s)) {
      turnSpore(s,5,true);
      effect(g,s,'bonk',forms.Skipper.hue);
    } else if (h.parts.scale && h.leap<=0 && sq(s,h)<CATCH_REACH**2 && catchDart(g.dawn,h)) {
      s.life=0;
      effect(g,s,'catch',traits.scale.tint,g.dawn.darts);
    } else if (g.crossings.length && !(h.leap>0 && sq(s,h)<11**2) && crossingAt(g,s,true)) {
      s.life=0;
      effect(g,s,'fizz',g.winter?'#efecff':'#93ffec',g.winter?2:1);
    } else if (g.flock.length && intercept(g, s)) {
      effect(g, s, 'shield', s.hue);
    } else if (sq(s, h) < 11 ** 2) {
      if (h.leap > 0) {
        turnSpore(s, 7, true);
        rewardCounter(g, h, g.boss, 1, .065);
      } else {
        hurt(g, s);
        s.life = 0;
      }
    } else {
      // Hunters can catch the grazers they aim at. Even a stationary Thimble
      // deflects a dart, so a player can take shelter behind its shell.
      const prey = nearest(g.beasts, s, 20, b => b.peaceful && b.hp > 0 && sq(b,s) <= (b.r + 3) ** 2);
      if (prey?.kind === 'snail') {
        turnSpore(s, prey.roll?.gilded ? 13 : 7, !!prey.roll?.player);
        effect(g, prey, 'bonk', '#ffeaa5');
      } else if (prey) {
        hit(g, prey, s.damage, s, false);
        s.life = 0;
        if (prey.hp <= 0 && s.owner !== undefined) {
          const hunter = g.beasts.find(b => b.id === s.owner && b.hp > 0);
          if (hunter) nourish(g, hunter);
        }
      }
    }
    if (g.phase !== 'roam' || !g.shots.length) return;
  }
  for (let i = g.shots.length - 1; i >= 0; i--) {
    const s = g.shots[i];
    if (s.life <= 0 || s.x < 0 || s.y < 0 || s.x >= WIDTH || s.y >= HEIGHT) g.shots.splice(i, 1);
  }
}
export const SNARE_RADIUS = 26;
function bind(g: Game, b: Beast) {
  rest(b, .82, true);
  b.vx = b.vy = 0;
  effect(g, b, 'bind', '#b3f37f', 1, b);
}
/** A lethal snap leaves one chance for the bramble to catch a second hunter. */
function checkSnares(g: Game, dt: number) {
  for (let i = g.brambles.length - 1; i >= 0; i--) {
    const trap = g.brambles[i];
    trap.ttl -= dt;
    if (trap.ttl <= 0) {
      // A spent loop stays put as a wildflower, distinct from loose fruit.
      g.blooms.push({x:trap.x,y:trap.y,ttl:8});
      effect(g,trap,'bloom','#ffe699');
      g.brambles.splice(i, 1);
      continue;
    }
    const prey = nearest(g.beasts, trap, SNARE_RADIUS,
      b => b.hp > 0 && !b.peaceful && !b.boss && b.mode !== 'dazed');
    if (prey) {
      bind(g, prey);
      g.brambles.splice(i, 1);
    }
  }
}
function tendBlooms(g:Game, dt:number) {
  for(let i=g.blooms.length-1;i>=0;i--){
    const p=g.blooms[i];
    if(p.sun && g.wild && g.hero.leap>0 && p.born!==g.hero.serial && sq(p,g.hero)<24**2) {
      g.blooms.splice(i,1);
      g.wild.count++;
      project(g,p,move(p,g.hero.aim,20),7,TAU/7,191,4,forms.Gatherer.hue,true,'petal');
      effect(g,p,'scatter',forms.Gatherer.hue);
      continue;
    }
    if((p.ttl-=dt)>0)continue;
    g.blooms.splice(i,1);
    fruit(g,p,'pear');
  }
}
function uncover(g:Game, b:Beast) {
  // Several animals can see a flower, but only its first visitor opens the patch.
  const i=g.blooms.findIndex(p=>p===b.target);
  if(i<0 || !b.peaceful)return;
  const [p]=g.blooms.splice(i,1);
  nourish(g,b);
  if(p.sun && g.wild) {
    g.wild.count++;
    fruit(g,p,'rose');
    effect(g,b,'share','#ffbd9b');
    return;
  }
  for(let j=0;j<3;j++){
    const a=j*TAU/3-.35;
    fruit(g,{x:p.x+Math.cos(a)*22,y:p.y+Math.sin(a)*22},j===0?'plum':'pear');
  }
  effect(g,b,'cache','#ffdc75');
}
function follow(g: Game, dt: number) {
  const h = g.hero;
  h.tongue -= dt;
  if (h.parts.tongue && h.tongue <= 0) {
    const target = nearest(g.beasts, h, h.parts.tongue === 2 ? 102 : 75, b => b.hp > 0 && !b.peaceful);
    if (target) {
      h.tongue = .92;
      effect(g, h, 'snap', '#ffa1a7', 1, target);
      hit(g, target, 4 * h.parts.tongue, h);
      if (h.parts.hood && h.still > .5 && !target.boss) {
        if (target.hp > 0) bind(g, target);
        else {
          g.brambles.push({x:target.x, y:target.y, ttl:2.25});
          effect(g, target, 'sprout', '#98efac');
        }
      }
    }
  }
  g.bees.forEach((bee, i) => {
    if (g.phase !== 'roam') return;
    bee.wait -= dt;
    const a = g.time * 3 + i * Math.PI;
    const side = (i === 0 ? -1 : 1) * h.face;
    const home = { x: h.x + side * (22 + Math.sin(a) * 5), y: h.y - 13 + Math.cos(a) * 5 };
    if (!bee.carrying && bee.wait <= 0 && !bee.target) {
      bee.target = nearest(g.beasts, h, 125, b => b.hp > 0 && !b.peaceful) ?? null;
      if (bee.target) bee.meal = null;
      else if (h.parts.whisker && !bee.meal) {
        bee.meal = nearest(g.fruits, h, 118, f => !g.bees.some(other => other.meal === f)) ?? null;
      }
    }
    if (!bee.carrying && bee.meal && (!g.fruits.includes(bee.meal) || sq(bee.meal, h) > 155 ** 2)) bee.meal = null;
    if (bee.target && (bee.target.hp <= 0 || sq(bee.target, h) > 176 ** 2)) bee.target = null;
    const target = bee.carrying ? h : bee.target ?? bee.meal ?? home;
    const dir = toward(bee, target);
    const step = Math.min(distance(bee, target), (bee.target || bee.meal ? 225 : 151) * dt);
    bee.x += dir.x * step;
    bee.y += dir.y * step;
    if (Math.abs(dir.x) > .05) bee.face = Math.sign(dir.x);
    if (bee.meal && bee.carrying) {
      bee.meal.x = bee.x;
      bee.meal.y = bee.y;
      if (sq(h, bee) < 16 ** 2) {
        bite(g, bee.meal);
        bee.meal = null;
        bee.carrying = false;
        bee.wait = .85;
      }
    } else if (bee.meal && sq(bee, bee.meal) < 7 ** 2) {
      const ix = g.fruits.indexOf(bee.meal);
      if (ix >= 0) {
        g.fruits.splice(ix, 1);
        bee.carrying = true;
      } else bee.meal = null;
    } else if (bee.target && sq(bee, bee.target) < (bee.target.r + 5) ** 2) {
      effect(g, bee, 'sting', '#ffda51');
      hit(g, bee.target, 4, bee);
      bee.wait = .95;
      bee.target = null;
    }
  });
}
function releaseLure(g: Game) {
  if (g.decoy && g.hero.parts.glow) wave(g, g.decoy, 65, 5 + g.hero.parts.glow, '#beabff');
  g.decoy = null;
}
function leap(g: Game) {
  const h = g.hero;
  // An attempted leap into a solid edge has no takeoff. A diagonal skim along
  // that edge still has room, and a buffered press can turn back into the grove.
  const check = move(h, h.aim, 18);
  bound(check, 30);
  if (sq(h,check) < 9 ** 2) return;
  h.buffer = 0;
  h.recharge = readyIn(h);
  h.leap = tuning.flight;
  h.invincible = Math.max(h.invincible, tuning.flight + (hasGift(h, 'Skipper') ? .115 : .045));
  h.serial++;
  if(g.refuge?.escort)answer(g);
  if(g.wild)startTrace(g.wild,h);
  if (g.echo?.ready) {
    borrow(g.echo,g);
    effect(g,h,'echo','#a5efff');
  }
  h.swipe = .12;
  h.face = Math.sign(h.aim.x) || h.face;
  g.charge = h.parts.hood === 2 && h.still > .5 ? 9 : 0;
  if (h.parts.moth === 2 || h.parts.moth && h.parts.glow) {
    releaseLure(g);
    if (g.phase !== 'roam') return;
    g.decoy = { x: h.x, y: h.y, ttl: .92 };
    effect(g, h, 'decoy', '#efa9f5');
  }
  effect(g, h, 'dash', '#fff4a5', h.parts.moth + 1);
  if(g.dawn.darts) {
    const aim=nearest(g.beasts,h,168,b=>!b.peaceful && b.hp>0) ?? move(h,h.aim,65);
    project(g,h,aim,g.dawn.darts,.27,242,8,traits.scale.tint,true,'facet');
    g.dawn.darts=0;
  }
  if (h.parts.thorn === 2) wave(g, h, 52, 5, '#bce76f');
}
function rollThimble(g: Game, b: Beast, dir: Point, player: boolean) {
  const spin = launch(g, b, dir, player);
  effect(g, b, 'roll', spin.gilded ? '#ffc1db' : '#ffe084');
  if (spin.gilded && !g.hero.shield) shield(g);
}
function tumble(g: Game, b: Beast, dt: number) {
  const spin = b.roll!;
  const bounce = () => effect(g, b, 'bonk', '#ffeaa5');
  const stopped = spinShell(g, b, dt, target => {
    if (g.phase !== 'roam') return;
    const power = spin.gilded ? 20 : spin.player ? 13 : 8;
    hit(g, target, power, b, spin.player);
    if (g.phase !== 'roam') return;
    if (!target.boss && target.hp > 0) rest(target, .8, true);
    if (spin.gilded && g.hero.parts.thorn) wave(g, b, 48, 5, '#f5b9c6');
    bounce();
  }, bounce);
  if (g.phase==='roam'){
    if (!stopped && churn(g,b,spin))effect(g,b,'spray',spin.gilded?'#ffacc3':'#bcffff',g.winter?2:1);
    shakeTrees(g,b,b.r+8);
    if(spin.player)harvest(g,b,'thimble');
  }
  if (stopped) rest(b, .72);
}
function harvest(g:Game,p:Point,how:Opening) {
  if(!g.tide||g.winter)return false;
  const clam=takePearl(g.tide,p,how);
  if(!clam)return false;
  g.rerolls++;
  effect(g,clam,'pearl','#ffecfe',g.tide.pearls,g.hero);
  if(!g.boss)announce(g,g.tide.pearls+'/4 pearls • Land in water near a hunter',3.15);
  return true;
}

function pearlVolley(g:Game) {
  const t=g.tide,h=g.hero;
  if(!t||!t.charge||!h.swimming||g.winter)return;
  const target=nearest(g.beasts,h,196,b=>b.hp>0&&!b.peaceful);
  if(!target)return;
  project(g,h,target,t.charge,.29,248,12,'#ffd6f2',true,'pearl');
  effect(g,h,'salvo','#ffedff',t.charge);
  t.charge=0;
}

function ricochet(g:Game,s:Sawfish,pounce:boolean) {
  const t=g.tide;
  if(!t||!turnSaw(g,s))return;
  t.turns++;
  if(pounce)rewardCounter(g,s,null,1.23,.095);
  else effect(g,s,'fizz','#c8ffff');
  t.charge=t.pearls;
  effect(g,s,'fountain','#fffcac',2);
  if(!g.boss)announce(g,t.pearls?'Glintsaw turned • Pearls ready':'Glintsaw turned',2.25);
}

function fishPass(g:Game,dt:number) {
  const t=g.tide;
  if(!t||g.winter||g.boss)return;
  const s=t.saw;
  if(!s) {
    if(g.step%6!==0)return;
    t.saw=fishingLane(g);
    if(t.saw) {
      t.visited=true;
      effect(g,t.saw,'warning','#ff9772');
    }
    return;
  }
  const event=swimSaw(s,dt);
  if(event==='gone'){t.saw=null;return;}
  if(event==='strike')effect(g,s,'sawcut','#d2fff2');
  if(event==='flip')effect(g,s,'swim','#fff0bf',2);
  const h=g.hero;
  if(s.mode==='cut'){
    if(h.leap>0&&sq(h,s)<GOLD_RADIUS**2){ricochet(g,s,true);return;}
    if(crossingAt(g,s,true)){ricochet(g,s,false);return;}
    if(h.swimming&&sq(h,s)<SAW_RADIUS**2&&h.leap<=0) {
      hurt(g,s);
      diveSaw(s);
      return;
    }
    for(const b of g.beasts) {
      if(!b.peaceful||b.hp<=0||b.roll||!b.swimming||s.hits.has(b.id)||sq(b,s)>(b.r+9)**2)continue;
      s.hits.add(b.id);
      if(b.kind==='snail')rollThimble(g,b,{x:s.face,y:0},false);
      else rest(b,1.06,true);
    }
  } else if(s.mode==='return'){
    for(const b of g.beasts){
      if(b.peaceful||b.hp<=0||b.boss||s.hits.has(b.id)||sq(s,b)>(b.r+17)**2)continue;
      s.hits.add(b.id);
      hit(g,b,16,s);
      if(b.hp>0)rest(b,1.43,true);
    }
  }
  if(s.timer===0&&(s.mode==='cut'||s.mode==='return')) {
    diveSaw(s);
    effect(g,s,'swim','#c1ffff',2);
  }
}

function land(g: Game) {
  const h = g.hero;
  if(g.wild)finishTrace(g.wild,h);
  if (h.parts.tail) {
    for (const b of g.beasts) {
      if (b.kind === 'snail' && b.hp > 0 && !b.roll && sq(b, h) < 57 ** 2) rollThimble(g, b, toward(h, b), true);
    }
    const surge = !!h.parts.fin && (h.swimming || weather(g) === 'rain' || (g.winter && wet(g.land, h.x, h.y)));
    const radius = 47 + h.parts.tail * 6 + (surge ? 32 : 0);
    shakeTrees(g,h,radius);
    wave(g, h, radius, h.parts.tail * 5,
      surge ? '#87f9fa' : '#ffdb70', surge, h.parts.tail === 2 ? 4 : 0);
  }
  if (g.phase !== 'roam') return;
  pearlVolley(g);
  if(h.parts.thread && !g.dawn.thread && !g.dawn.knot) {
    const target=nearest(g.beasts,h,THREAD_REACH,b=>!b.peaceful && b.hp>0);
    if(target && hook(g.dawn,target))effect(g,target,'hook',traits.thread.tint);
  }
  if(rebound(g.dawn,h))effect(g,h,'spring',traits.heel.tint);
  if (g.land.sites[2].awake) {
    const target = nearest(g.beasts, h, 130, b => b.hp > 0 && !b.peaceful);
    if (target) project(g, h, target, 1, 0, 185, 5, '#ff9437', true);
  }
  h.spring = .19;
  effect(g, h, h.swimming ? 'swim' : 'step', h.swimming ? '#c6fffe' : '#fff4bd', 2);
}
function searchPantry(g:Game) {
  const h=g.hero,d=g.dawn;
  if(sniff(d,h) && d.scent && g.time>=d.nextSniff && !g.boss) {
    d.nextSniff=g.time+1.4;
    effect(g,d.scent,'sniff',traits.snout.tint);
  }
  const p=dig(d,h);
  if(!p)return;
  for(let i=0;i<4;i++) {
    const a=TAU*i/4+.33;
    fruit(g,{x:p.x+Math.cos(a)*16,y:p.y+Math.sin(a)*16},i%2?'plum':'sun');
  }
  if(h.parts.snout===2)fruit(g,p,'rose');
  effect(g,p,'dig',traits.snout.tint);
}
function snapThread(g:Game,dt:number) {
  const h=g.hero,d=g.dawn;
  const b=stretch(d,h,dt);
  if(!b)return;
  effect(g,b,'tear',traits.thread.tint,1,{x:h.x,y:h.y});
  if(catchDart(d,h))effect(g,h,'catch',traits.scale.tint,d.darts);
  for(const enemy of g.beasts) {
    if(enemy.hp<=0 || enemy.peaceful || !onThread(h,b,enemy))continue;
    hit(g,enemy,10,h);
    if(g.phase!=='roam')return;
  }
  if(h.parts.thread===2)wave(g,b,55,6,traits.thread.tint,true);
}
/** Resolve a rescue before contact damage so a grazer running in front
 * of the hunter survives even if it was spawned first. */
function protect(g:Game){
  const call=g.refuge?.call;
  if(!call)return;
  const h=g.hero,b=call.hunter;
  const gold=b.mode==='rush'||(b.mode==='warn'&&b.timer<=COUNTER_TIME);
  const contact=sq(b,h)<=(b.r+(h.parts.horn===2?18:13))**2 ||
    b.attack==='jab'&&sq(h,b.target)<strikeRadius(b)**2;
  const saved=carry(g,gold&&contact&&b.hp>0&&b.lastLeap!==h.serial?b:undefined);
  if(saved)effect(g,saved,'rescue',species[saved.kind].hue);
}
function aid(g:Game,a:Beast){
  const h=g.hero;
  effect(g,a,'answer',species[a.kind].hue);
  if(a.kind==='peep'){
    for(const s of g.shots)if(blown(s,a,h))turnSpore(s,7,true);
    wave(g,a,GUST,8,'#a2fbff',true);
  }else if(a.kind==='hare'){
    for(let j=0;j<3;j++){
      const p=move(a,{x:Math.cos(j*TAU/3),y:Math.sin(j*TAU/3)},19);
      bound(p);
      fruit(g,p,j===0?'moon':'plum');
    }
    wave(g,a,37,5,'#ffe36d',true);
  }else{
    if(!h.shield)shield(g);
    else heal(g,1);
    wave(g,a,40,4,'#ffa8d6',true);
  }
}
function steer(g: Game, input: Input, dt: number) {
  const h = g.hero;
  h.invincible = Math.max(0, h.invincible - dt);
  h.flash = Math.max(0, h.flash - dt);
  h.swipe = Math.max(0, h.swipe - dt);
  h.spring = Math.max(0, h.spring - dt);
  const ice = g.winter && wet(g.land, h.x, h.y);
  // Fins refill on the water, not while airborne. Leave a gap between skims
  // unless the player actually crosses a bank, counters or earns a refresh.
  const skimming = h.parts.fin && (h.swimming || ice) && h.leap <= 0;
  h.recharge = Math.max(0, h.recharge - dt * (skimming ? 2.4 : 1));
  if (h.parts.shell && !h.shield && (h.shieldClock -= dt) <= 0) shield(g);
  const strength = Math.hypot(input.x, input.y);
  h.buffer = input.pounce ? .12 : h.buffer - dt;
  if (h.leap <= 0) {
    if (strength > .05) {
      h.aim.x = input.x / strength;
      h.aim.y = input.y / strength;
      if (Math.abs(input.x) > .08) h.face = Math.sign(input.x);
    }
    if (h.buffer > 0 && h.recharge <= 0) leap(g);
    if (g.phase !== 'roam') return;
  }
  if (h.leap > 0) {
    const speed = (tuning.leap + (h.parts.moth ? 103 : 0)) * (.74 + .52 * h.leap / tuning.flight);
    h.vx = h.aim.x * speed;
    h.vy = h.aim.y * speed;
    h.still = 0;
  } else {
    const footing=(ice || h.swimming) && crossingAt(g,h);
    const waterSpeed = h.parts.fin ? 1.36 : footing ? 1.19 : g.land.sites[1].awake ? 1 : .67;
    const breeze = weather(g) === 'wind' ? 1.13 : ice ? 1.28 : 1;
    const glide = h.spring > 0 && hasGift(h, 'Skipper') ? 1.35 : 1;
    const gust = g.comet.wind > 0 ? 1.48 : 1;
    // The kite replaces slower walking and never stacks with the fastest boosts.
    const stride = tuning.speed * (h.parts.sail ? 1.23 : 1);
    const speed = stride * Math.max((g.wild?.ride || g.kite?.ride) ? 1.87 : 0, glide * gust * breeze * (h.swimming ? waterSpeed : 1));
    const mult = speed / Math.max(1, strength);
    const accel = 1 - Math.exp(-dt / (ice && !h.parts.fin && !footing ? (strength ? .121 : .24) : strength ? .046 : .064));
    h.vx += (input.x * mult - h.vx) * accel;
    h.vy += (input.y * mult - h.vy) * accel;
    h.still = h.still + dt;
  }
  const fromX = h.x, fromY = h.y;
  h.x += h.vx * dt;
  h.y += h.vy * dt;
  bound(h, 30);
  const travelled = Math.hypot(h.x - fromX, h.y - fromY);
  if (h.leap > 0 && travelled < .1) h.leap = Math.min(h.leap, dt);
  if (dt > 0) {
    h.vx = (h.x - fromX) / dt;
    h.vy = (h.y - fromY) / dt;
  }
  g.score.steps += travelled;
  if(h.parts.heel && h.leap<=0 && strength>.08 && h.flash<=0 &&
     windSpring(g.dawn,h.parts.heel,travelled))effect(g,h,'primed',traits.heel.tint);
  const previous = h.stride;
  h.stride += travelled * .225;
  const atRiver = wet(g.land, h.x, h.y);
  const inWater = !g.winter && atRiver;
  if (atRiver !== (h.swimming || ice)) {
    if (g.land.sites[1].awake) h.recharge = 0;
    effect(g, h, g.winter ? 'step' : 'swim', '#b7fff5', 1.6);
    if (!atRiver && h.parts.fin === 2) wave(g, h, 70, 7, '#7debf2', true);
  }
  if (g.phase !== 'roam') return;
  h.swimming = inWater;
  if (h.leap <= 0 && Math.floor(previous / Math.PI) !== Math.floor(h.stride / Math.PI)) {
    effect(g, h, inWater ? 'swim' : 'step', inWater ? '#b7fff5' : g.winter ? '#ebfcff' : '#add264', .5);
  }
  explore(g, dt);
  if(h.parts.snout)searchPantry(g);
  if(g.kite?.aim) {
    const done=visit(g.kite,h,dt,(cue,p)=>effect(g,p,cue,forms.Skipper.hue));
    if(done)g.kite=null;
  }
  if(g.wild) {
    const w=g.wild;
    const quiet=h.leap<=0 && h.flash<=0 && Math.hypot(h.vx,h.vy)<24 && strength<.2;
    if(w.form) {
      const form=forms[w.form];
      advanceForm(w,h,quiet,dt,(cue,p)=>{
        effect(g,p,cue,form.hue);
        if(cue==='ignite')wave(g,p,58,9,form.hue,true);
      });
      if(g.phase!=='roam')return;
    } else if(w.formsReady) {
      if(!g.boss && !g.flight?.joined && g.bannerTime<=0 && g.comet.stage!=='flying')w.hint=Math.max(0,w.hint-dt);
      const family=restAtHome(w,g,quiet,dt);
      if(family) {
        const form=forms[family];
        announce(g,form.name+' • '+form.lesson,4.8);
        effect(g,h,'change',form.hue);
        effect(g,h,'burst',form.hue,55);
      }
    }
  }
  if (h.leap > 0) {
    shakeTrees(g,h,21);
    harvest(g,h,'feet');
    const fish=g.tide?.saw;
    if(fish&&sawGold(fish)&&sq(h,fish)<GOLD_RADIUS**2)ricochet(g,fish,true);
    if(g.refuge?.call)protect(g);
    for (const b of g.beasts) {
      if (b.hp <= 0 || b.lastLeap === h.serial || (b.leavingUntil??0)>g.time) continue;
      const counter = b.mode === 'rush' || (b.mode === 'warn' && b.timer <= COUNTER_TIME);
      const tip=counter && b.attack==='jab' && sq(h,b.target)<strikeRadius(b)**2;
      if(!tip && sq(b, h) > (b.r + (h.parts.horn === 2 ? 18 : 13)) ** 2)continue;
      b.lastLeap = h.serial;
      if (b.kind === 'snail') {
        rollThimble(g, b, h.aim, true);
        continue;
      }
      let damage = 5 + (h.parts.horn ? 5 : 0) + (h.parts.horn === 2 ? 6 : 0) + g.charge;
      if (counter) {
        damage += 9;
        rewardCounter(g, tip?b.target:b, b, 1.35, .10);
        rest(b, 1.04, true);
      } else if (!b.boss && b.mode !== 'warn') rest(b, .54, true);
      hit(g, b, damage, h);
      if (g.phase !== 'roam') return;
    }
    h.leap = Math.max(0, h.leap - dt);
    if (h.leap === 0) land(g);
  }
}

function rest(b: Beast, delay: number, stunned = false) {
  b.quarry = undefined;
  b.mode = stunned ? 'dazed' : 'rest';
  b.timer = delay;
  b.wait = delay + .26;
  b.vx *= .16;
  b.vy *= .16;
}
function threatened(g:Game,b:Beast,a:Beast){
  if(cry(g,b,a))effect(g,a,'cry',species[a.kind].hue);
}
function attack(g: Game, b: Beast, prey: Point) {
  const v = toward(b, prey);
  b.attack = b.kind === 'stag' ? (b.turn % 4 === 1 ? 'burst' : b.turn % 4 === 3 ? 'fan' : 'rush')
    : b.kind==='heron'?'jab': b.kind === 'mole' ? 'leap' : b.kind === 'spitter' ? 'fan' : b.kind === 'owl' ? (b.turn % 3 === 2 ? 'rush' : 'fan')
    : b.kind === 'toad' ? (b.turn % 2 ? 'burst' : 'leap') : b.kind === 'boar' && b.turn % 3 === 2 ? 'burst' : 'rush';
  const reach = b.attack==='jab'?Math.min(distance(b,prey),BILL_REACH): b.attack === 'leap' ? Math.min(distance(b, prey), 140) : b.kind === 'stag' ? 186 : b.boss ? 152 : b.kind === 'bat' ? 114 : 94;
  b.mode = 'warn';
  b.quarry = 'peaceful' in prey && prey.peaceful ? prey as Beast : undefined;
  if(b.quarry)threatened(g,b,b.quarry);
  b.target = move(b, v, reach);
  // Wild prey sometimes draw jabs, too. Only a player, their lure or a
  // player-made crossing can trick a Needlebill into cracking a clam.
  if(b.attack==='jab')b.baited=prey===g.hero||prey===g.decoy||!('kind' in prey);
  bound(b.target);
  const heading = toward(b, b.target);
  b.dx = heading.x;
  b.dy = heading.y;
  b.burstCount = b.attack === 'burst' ? b.hp < b.max * .5 ? 14 : 10 : undefined;
  b.face = Math.sign(heading.x) || b.face;
  const rapid = b.kind === 'bat' && b.turn % 2 === 1;
  b.windup = b.timer = tuning.ready + (b.boss ? .19 : rapid ? -.11 : 0) + (b.attack==='jab'?.24:b.attack === 'leap' ? .20 : 0);
  b.turn++;
  b.vx = b.vy = 0;
  if (sq(b, g.hero) < 172 ** 2) effect(g, b, 'warning', '#ff7a69', b.boss ? 1.3 : 1);
}
function strike(g: Game, b: Beast) {
  if (b.attack === 'fan' || b.attack === 'burst') {
    const { count, spread } = volley(b);
    project(g, b, b.target, count, spread, b.boss ? 125 : 95, 1, '#ff695a');
    rest(b, b.boss ? .76 : 1.22);
  } else {
    b.mode = 'rush';
    if(b.attack==='jab') {
      b.timer=THRUST;
      effect(g,b,'swish','#ffb856',.85);
      return;
    }
    b.timer = b.attack === 'leap' ? .36 : b.boss ? .39 : .34;
    b.vx = (b.target.x - b.x) / b.timer;
    b.vy = (b.target.y - b.y) / b.timer;
    b.caughtPrey = false;
    chargeTrail(g, b);
    effect(g, b, 'swish', '#ffa263', b.boss ? 1.4 : .75);
  }
}
function nourish(g: Game, b: Beast) {
  if (b.boss) return;
  b.fed++;
  b.forageAfter = g.time + (b.fed < 2 ? 6 : 18);
  if (b.fed === 2) {
    b.max += 3;
    b.hp = b.max;
    effect(g, b, 'burst', species[b.kind].hue, 21);
  } else {
    b.hp = Math.min(b.max, b.hp + 2);
    effect(g, b, 'step', species[b.kind].hue, 1);
  }
}
/** Only the ring at the tip can hurt. A strike on a player-launched
 * shell's passage misses its prey and leaves the wader open. */
function jab(g:Game,b:Beast){
  if(b.timer>0)return;
  const p=b.target,r=strikeRadius(b);
  rest(b,RECOVER);
  b.retract=RETURN;
  effect(g,p,'clack','#ffe08e');
  effect(g,p,'swim','#ceffff',1.7);
  if(b.baited && harvest(g,p,'bill')) {
    rest(b,1.32,true);
    hit(g,b,7,p);
    return;
  }
  if(crossingAt(g,p,true)) {
    effect(g,p,'fizz','#b1f9ff');
    if(!b.gifted) {
      b.gifted=true;
      fruit(g,p,'pear');
    }
    rest(b,1.32,true);
    hit(g,b,7,p);
    return;
  }
  if(g.decoy&&sq(p,g.decoy)<r*r) {
    releaseLure(g);
    return;
  }
  if(sq(g.hero,p)<r*r) {
    hurt(g,b);
    return;
  }
  const prey=nearest(g.beasts,p,r,other=>other.hp>0 && other.peaceful && !other.roll);
  if(prey?.kind==='snail') {
    rollThimble(g,prey,{x:b.dx,y:b.dy},false);
    rest(b,.81,true);
  }else if(prey){
    hit(g,prey,6,b,false);
    if(prey.hp<=0)nourish(g,b);
  }
}
function dash(g: Game, b: Beast, dt: number) {
  // Interpolate to the locked endpoint. No sideways impulse or final partial
  // step may carry the hitbox beyond the strip that was shown at takeoff.
  const step = b.timer > 0 ? dt / (b.timer + dt) : 1;
  const dx = (b.target.x - b.x) * step, dy = (b.target.y - b.y) * step;
  b.stride += Math.hypot(dx,dy) * .054;
  b.x += dx;
  b.y += dy;
  b.swimming = !g.winter && wet(g.land, b.x, b.y);
  const ground = b.attack !== 'leap' || b.timer <= 0;
  const reach = strikeRadius(b);
  if (ground)shakeTrees(g,b,reach);
  if (ground && sq(b, g.hero) < reach ** 2) hurt(g, b);
  if (g.phase !== 'roam') return;
  if (ground && !b.caughtPrey) {
    const found = nearest(g.beasts, b, reach, other => other.hp > 0 && other.peaceful && !other.roll);
    if (found) {
      b.caughtPrey = true;
      if (found.kind === 'snail') {
        rollThimble(g, found, { x:b.dx, y:b.dy }, false);
        if (!b.boss) rest(b, .6, true);
      } else {
        hit(g, found, 6, b, false);
        if (found.hp <= 0) nourish(g, b);
      }
    }
  }
  if (b.timer <= 0) {
    effect(g, b, 'step', '#efc883', b.boss ? 2 : .9);
    rest(b, b.boss ? .87 : b.kind === 'bat' && b.turn % 2 === 1 ? .10 : .92);
  }
}
function think(g: Game, b: Beast) {
  const h = g.hero;
  const alert = h.parts.hood && h.still > .5 ? 61 : g.lantern?.origin ? 189 : 145;
  const d = sq(b, h);
  // A sleeping kit is vulnerable. A lit one has a pocket of calm. Only uncommitted
  // ordinary hunters turn away, so every attack still follows its marked path.
  if(g.lantern && !b.peaceful && !b.boss) {
    if(b.mode==='flee' && b.timer>0)return;
    const lamp=shelter(g.lantern,b);
    if(lamp) {
      const v=toward(lamp,b);
      if (!v.x && !v.y)v.x=1;
      b.target=move(b,v,84);
      bound(b.target,28);
      if(sq(b,b.target)<32**2) {
        b.target=move(b,{x:-v.y,y:v.x},83);
        bound(b.target,28);
      }
      b.mode='flee';
      b.timer=.68;
      return;
    }
  }
  if(b.kind==='heron') {
    const prey=fish(g,b);
    if(prey)attack(g,b,prey);
    return;
  }
  if (b.peaceful) {
    const predator = nearest(g.beasts, b, 72, other => !other.peaceful && other.hp > 0);
    if (b.kind === 'ray' && b.fed > 0 && !b.gifted && h.hp < h.max && d < 132 ** 2 && !predator) {
      b.mode = 'wander';
      b.target = { x: h.x, y: h.y };
      if (d < 35 ** 2) {
        b.gifted = true;
        heal(g, 1);
        rest(b, .75);
        effect(g, b, 'bell', '#ffc3dc', .7);
      }
      return;
    }
    if(g.lantern && !predator) {
      // The first visitor shares a meal with this kit. Animals in immediate
      // danger keep fleeing and an occupied shelter no longer calls the herd.
      const fire=nearest(g.lantern.kits,b,172,k=>k.lit&&!k.visitor);
      if(fire) {
        b.target=fire;
        b.mode='feed';
        return;
      }
    }
    if (predator || (d < 57 ** 2 && !h.parts.hood)) {
      const dir = toward(predator ?? h, b);
      b.target = move(b, dir, 65);
      bound(b.target, 28);
      if (b.kind === 'hare' && b.mode !== 'flee' && b.wait <= 0) {
        fruit(g, b, 'sun');
        b.wait = 8.4;
        b.vx = dir.x * 158; b.vy = dir.y * 158;
        effect(g, b, 'step', '#d3f87b', 1.4);
      }
      b.mode = 'flee';
      return;
    }
    // A bloom offers shelter and food to a grazer. A real threat still takes priority.
    if (g.blooms.length) {
      const patch = nearest(g.blooms,b,185,() => true);
      if(patch) {
        b.target=patch;
        b.mode='feed';
        return;
      }
    }
  } else {
    const animal = b.boss ? null : nearest(g.beasts, b, 122, a => a.peaceful && !a.roll && a.hp > 0);
    const bait = g.decoy && sq(b, g.decoy) < 148 ** 2 ? g.decoy : null;
    const prey = bait ?? (b.boss || (d < alert ** 2 && (!animal || d < sq(b, animal) * 1.5)) ? h : animal);
    if (prey) {
      b.mode = 'stalk';
      if(animal && prey===animal)threatened(g,b,animal);
      b.target = { x: prey.x, y: prey.y };
      const reach = b.boss ? (b.kind === 'owl' || b.kind === 'stag' ? 165 : 118) : b.kind === 'spitter' || b.kind === 'mole' ? 117 : b.kind === 'bat' ? 93 : 61;
      if (b.wait <= 0 && sq(prey, b) < reach ** 2) attack(g, b, prey);
      return;
    }
  }
  const food = g.time >= b.forageAfter && nearest(g.fruits, b, b.peaceful ? 83 : 57,
    f => f.age > 1.75 && f.kind !== 'moon' && f.kind !== 'rose');
  if (food) {
    b.target = food;
    b.mode = 'feed';
    return;
  }
  if (b.mode !== 'wander' || b.timer <= 0) {
    b.timer = 1 + g.rng() * 2.8;
    const dir = g.rng() * TAU;
    const r = g.rng() < .27 ? 0 : g.rng() * 72;
    b.target = { x: b.x + Math.cos(dir) * r, y: b.y + Math.sin(dir) * r };
    bound(b.target, 34);
    b.mode = 'wander';
  }
}
function wildlife(g: Game, b: Beast, dt: number) {
  if (b.hp <= 0) return;
  b.timer -= dt;
  if(b.retract)b.retract=Math.max(0,b.retract-dt);
  b.flash = Math.max(0, b.flash - dt);
  b.wait -= dt;
  if (b.mode === 'guard') {
    b.vx = b.vy = 0;
    b.swimming = !g.winter && wet(g.land,b.x,b.y);
    return;
  }
  if (b.mode === 'roll') {
    tumble(g, b, dt);
  } else if (b.mode === 'rush') {
    if(b.attack==='jab')jab(g,b);
    else dash(g, b, dt);
  } else if (b.mode === 'warn') {
    if (b.timer <= 0) strike(g, b);
  } else {
    const resting = b.mode === 'rest' || b.mode === 'dazed';
    if (resting && b.timer <= 0) b.mode = 'wander';
    if (!resting && (b.boss || (g.step + b.id) % 7 === 0)) think(g, b);
    const mult = b.boss ? pursuit(g, b) : b.mode === 'flee' ? 1.68 : b.mode === 'wander' ? .58 : 1;
    b.swimming = !g.winter && wet(g.land, b.x, b.y);
    const water = b.swimming && !flies(b.kind) ? b.kind === 'newt' ? 1.50 : .71 : 1;
    const speed = species[b.kind].speed * mult * water * (b.fed >= 2 ? 1.14 : 1);
    const d = distance(b, b.target);
    const towardTarget = d < 3 || (b.mode as Behaviour) === 'warn' || resting ? 0 : speed / d;
    const accel = 1 - Math.exp(-dt / .093);
    b.vx += ((b.target.x - b.x) * towardTarget - b.vx) * accel;
    b.vy += ((b.target.y - b.y) * towardTarget - b.vy) * accel;
    if (Math.abs(b.vx) > 3) b.face = Math.sign(b.vx);
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    bound(b);
    const stride = b.stride;
    b.stride += Math.hypot(b.vx, b.vy) * dt * .16;
    if (b.kind==='hare' && b.mode==='flee' && !b.swimming && Math.floor(b.stride / TAU)>Math.floor(stride / TAU)) {
      effect(g, {x:b.x-b.face*7,y:b.y}, 'step', g.winter ? '#edfaff' : '#f5df8a', g.winter ? 1.2 : .6);
    }
    if (b.mode === 'feed' && d < 7) {
      const i = g.fruits.indexOf(b.target as Fruit);
      if (i >= 0) {
        g.fruits.splice(i, 1);
        nourish(g, b);
      } else {
        const lamp=g.lantern?.kits.find(k=>k===b.target && k.lit && !k.visitor);
        if(lamp && b.peaceful) {
          lamp.visitor=true;lamp.heart=1.45;lamp.joy=.88;
          nourish(g,b);
          fruit(g,{x:lamp.x+17,y:lamp.y+20},lamp.gold?'plum':'pear');
          effect(g,lamp,'share','#ffbc89');
          rest(b,2.32);
          return;
        }
        if(g.blooms.length)uncover(g,b);
      }
      rest(b, 1.2);
    }
  }
}
export const WINTER_DAWN = 18;
export const canEnterWinter = (g: Game) => g.phase === 'won' && !g.winter &&
  g.day === guardians.length && g.land.sites.every(p => p.awake);

/** The first win is already recorded. The winter hunt is an optional extra encounter. */
export function enterWinter(g: Game) {
  if (!canEnterWinter(g)) return false;
  g.phase = 'roam';
  g.winter = true;
  if(g.tide)g.tide.saw=null;
  g.orchard.clear();
  g.crossings.length=0;
  g.kite=null;
  g.dawn.thread=null;
  g.dawn.knot=null;
  g.timer = WINTER_DAWN;
  g.freeze = 0;
  g.marker = -1;
  g.hero.hp = g.hero.max;
  g.hero.invincible = 2.5;
  g.hero.shield = true;
  g.hero.swimming = false;
  g.hero.leap = g.hero.recharge = 0;
  g.hero.vx = g.hero.vy = 0;
  g.shots.length = g.brambles.length = g.blooms.length = 0;
  g.beasts = g.beasts.filter(b => !b.boss && b.kind!=='heron' && b.hp > 0 && sq(b, g.hero) > 106 ** 2);
  for (const b of g.beasts) {
    b.swimming=false;
    if(b.roll)b.roll.crossing=undefined;
  }
  effect(g, g.hero, 'awaken', '#ccffff', 2);
  announce(g, 'The rivers froze • Slide across the ice', 4);
  return true;
}

export function callGuardian(g: Game) {
  const b = spawn(g, fling(g, 165), g.winter ? 'stag' : guardians[g.day]);
  g.boss = b;
  if(g.tide)g.tide.saw=null;
  g.flight = null;
  g.encounter = newEncounter();
  if (g.echo) g.encounter.next = 2.1;
  g.timer = tuning.endurance + (g.winter ? 8 : 0);
  rest(b, .89);
  effect(g, b, 'boss', species[b.kind].hue, 2);
  announce(g, 'Strike or outlast ' + species[b.kind].name, 2.6);
}
function finishDay(g: Game, defeated: boolean) {
  const b = g.boss;
  if (!b || g.phase !== 'roam' || g.hero.hp <= 0) return;
  g.watches.push({kind:b.kind,defeated,seconds:Math.round((g.time-b.born)*1000)/1000});
  b.hp = 0;
  if(g.dawn.thread===b)g.dawn.thread=null;
  g.boss = null;
  g.encounter = newEncounter();
  g.timer = tuning.daylight;
  g.day++;
  if(g.day===1&&!g.tide)g.orchard=ripen(g.land);
  g.hero.invincible = 2;
  g.shots.length = 0;
  if (defeated) {
    g.score.victories++;
    g.rerolls++;
    effect(g, b, 'triumph', species[b.kind].hue, 2);
    fruit(g, b, 'moon');
    announce(g, species[b.kind].name + ' defeated');
  } else {
    g.score.avoided++;
    effect(g, b, 'poof', '#f4c698', 2);
    announce(g, species[b.kind].name + ' lost your scent');
  }
  if (sq(g.hero,b) <= 180 ** 2) g.freeze = .105;
  heal(g, defeated ? 2 : 1);
  if (g.day >= guardians.length) {
    g.phase = 'won';
    effect(g, g.hero, 'won', '#ffe081', 2);
  } else {
    if(g.lantern) {
      const path=g.lantern;
      // Carry warmth between watches. A fresh route begins where dawn finds
      // Rye, so a completed watch cannot bank a golden trip into the next one.
      if(path.lit===path.kits.length && path.origin) {
        path.origin={x:g.hero.x,y:g.hero.y};
        path.reach=0;
      }
      addKits(path,g.land);
      announce(g,'Two more kits call in the dark',3.2);
    } else if(!g.tide)g.flight=flightPath(g);
    if(g.day===1&&g.tide)seedBeds(g);
    else if(g.day===1) for(const p of fishingGrounds(g.land)) {
      const wader=spawn(g,p,'heron');
      wader.wait=2.15;
    }
  }
}
/** Hunters can roll a Thimble but never eat it. Let one mature shell at a time
 * leave a crowded grove beyond the camera. Existing cover and active rolls stay. */
function disperse(g: Game) {
  const shells = g.beasts.filter(b => b.kind === 'snail');
  if (shells.length <= 17) return shells.length;
  const elder = shells.find(b => !b.roll && g.time - b.born > 30 && b.fed >= 2 && sq(b,g.hero) > 520 ** 2);
  if (!elder) return shells.length;
  g.beasts.splice(g.beasts.indexOf(elder),1);
  spawn(g, elder, grazer(g.land, elder, g.rng()));
  return shells.length - 1;
}
function restock(g: Game, p: Point, shells: number, hunt = false, graze = false) {
  const kind = graze ? grazer(g.land, p, g.rng()) : resident(g.land, p, g.rng(), hunt);
  if (kind === 'snail' && (shells >= 20 || g.beasts.some(b => b.kind === 'snail' && sq(p,b) < 106 ** 2))) {
    spawn(g, p, grazer(g.land, p, g.rng()));
  } else spawn(g, p, kind);
}
function replenish(g: Game, dt: number) {
  g.forage -= dt;
  g.call -= dt;
  if (g.forage < 0) {
    g.forage = .64;
    const supply = g.fruits.filter(f => sq(f, g.hero) < 194 ** 2).length;
    if (supply < 8 + g.hero.parts.hood * 2) {
      const p = fling(g, 102 + g.rng() * 60);
      fruit(g, p);
      if (g.rng() < .64) fruit(g, { x: p.x + 14, y: p.y - 4 });
    }
    if (g.fruits.length < 138) {
      fruit(g, fling(g));
      fruit(g, fling(g));
    }
  }
  if (g.call <= 0) {
    g.call = 1.42;
    const shells = disperse(g);
    const nearby = g.beasts.filter(b => sq(b, g.hero) < 203 ** 2);
    const hostile = nearby.filter(b => !b.peaceful).length;
    if (nearby.length < 8 + g.day && g.beasts.length < 115) {
      const p = fling(g, 212);
      const grazing = nearby.filter(b => b.peaceful && b.kind !== 'snail').length;
      restock(g, p, shells, hostile < 2 + g.day, !!hostile && grazing < 2);
    }
    if (g.beasts.length < 78) {
      const p = fling(g);
      if (sq(g.hero, p) > 200 ** 2) restock(g, p, shells);
    }
  }
}

/** Call at a fixed step. Events are consumed by audio and visuals once per display frame. */
export function tick(g: Game, input: Input, dt: number) {
  if (g.phase !== 'roam') return;
  if (g.freeze > 0) {
    g.freeze -= dt;
    if (input.pounce) g.hero.buffer = .12;
    return;
  }
  g.time += dt;
  if(g.tide&&!g.winter&&advanceTide(g.tide,g.land,g.time,dt)&&!g.boss) {
    if(g.tide.direction)effect(g,g.hero,g.tide.direction>0?'flood':'ebb','#bdeffe');
    else if(g.tide.stage==='high'&&g.tide.charge)effect(g,g.hero,'pearl','#ffc6ff',0);
  }
  if(g.crossings.length)recede(g);
  g.step++;
  g.timer -= dt;
  g.bannerTime -= dt;
  if (g.decoy && (g.decoy.ttl -= dt) <= 0) releaseLure(g);
  if (g.phase !== 'roam') return;
  if (g.timer <= 0) {
    if (g.boss) finishDay(g, false);
    else callGuardian(g);
    if (g.phase !== 'roam') return;
  }
  if(g.refuge){
    const guest=escort(g,dt);
    if(guest)aid(g,guest);
    if(g.phase!=='roam')return;
  }
  steer(g, input, dt);
  if (g.phase !== 'roam') return;
  if (g.lantern) {
    const h=g.hero;
    const quiet=h.leap<=0 && h.flash<=0 && Math.hypot(h.vx,h.vy)<24 && Math.hypot(input.x,input.y)<.20;
    const lamp=tend(g.lantern,h,quiet,dt,(cue,p)=>{
      if(cue!=='kit'||!g.boss)effect(g,p,cue,cue==='kit'?'#a6e4ff':'#ffdf8b');
    });
    if(lamp){
      heal(g,1);
      if(lamp.gold){shield(g);g.rerolls++;}
      effect(g,lamp,'burst','#fff0ad',lamp.gold?116:82);
      const count=g.lantern.lit+'/6 awake';
      announce(g,count+(lamp.gold?' • Golden shield and redraw':' • Hunters shy from the glow'),3.1);
    }
  }
  if(g.tide)fishPass(g,dt);
  if(g.phase!=='roam')return;
  if (g.echo) followTrail(g, g.echo, dt);
  if (g.phase !== 'roam') return;
  const delivery = followComet(g,dt,p => effect(g, p, 'ring', '#caffe7', g.comet.count));
  if (delivery === 'home') {
    g.rerolls++;
    announce(g, 'Cometwing delivery • ' + school(g.comet.to) + ' choices at your next molt', 3.7);
    effect(g,g.comet.to,'flight','#bffeff',2);
  } else if (delivery === 'missed') announce(g, 'The Cometwings flew on');
  const flight = g.flight;
  const journey = migrate(g, dt);
  if (flight) {
    if (journey === 'joined') {
      announce(g, 'Lead the hatchling to the ' + relics[flight.home.region].title, 3.5);
      effect(g, flight.bird, 'bell', '#edfbff', 1.2);
    } else if (journey === 'home') {
      g.rerolls++;
      heal(g, 2);
      announce(g, 'Home at last • Your new friend reflects spores', 3.5);
      effect(g, flight.home, 'awaken', '#fff3bc', 2);
    } else if (flight.elapsed >= 3 && flight.elapsed - dt < 3 && !flight.joined) {
      announce(g, 'A lost hatchling • Find the little bird before night', 3.45);
    }
  }
  if (g.boss) {
    const boss = g.boss, h = g.hero;
    advanceTactic(g, boss, dt, ({name,point,credited}) => {
      if (name === 'begin') {
        effect(g, boss, 'shield', '#90f3ed');
        effect(g, boss, 'call', species[boss.kind].hue);
      } else if (name === 'eat') {
        effect(g, point, 'bite', '#ddffbd', 2);
      } else if (name === 'ward') {
        if (credited) h.recharge = 0;
        effect(g, point, 'bell', '#fff5af');
        effect(g, point, 'burst', '#fff5af', 24);
      } else if (name === 'broken') {
        if (credited) {
          h.invincible = Math.max(h.invincible, .66);
          rewardCounter(g, boss, boss, 2, .11);
        }
        rest(boss, 1.4, true);
        if (boss.kind === 'toad') fruit(g, boss, 'rose');
        g.encounter.pulse = Math.max(g.encounter.pulse, .72);
        hit(g, boss, 20, h, credited);
      } else {
        // Re-enter the normal forecast cycle. A completed guard never hits without warning.
        rest(boss, .35);
        g.encounter.pulse = Math.min(g.encounter.pulse, .62);
      }
    });
    advanceEncounter(g, dt, fierce => effect(g, h, 'warning', '#ff8356', fierce ? 1.9 : 1.45), (p, counter) => {
      if (counter) {
        rewardCounter(g, p, boss, 1.16, .075);
        project(g, p, boss, 1, 0, 245, 11, '#ffe98b', true);
      } else {
        effect(g, p, 'burst', '#ff8557', p.radius);
        if (sq(p, h) < p.radius ** 2) hurt(g, boss);
      }
    });
  }
  if (g.phase !== 'roam') return;
  follow(g, dt);
  if (g.phase !== 'roam') return;
  if(g.orchard.size)fall(g.orchard,dt,b=>{
    const f=fruit(g,b.landing,b.kind);
    effect(g,f,'drop','#ffedaf');
  });
  if (g.blooms.length) tendBlooms(g, dt);
  if (g.brambles.length) checkSnares(g, dt);
  for (const b of g.beasts) {
    wildlife(g, b, dt);
    if (g.phase !== 'roam') return;
  }
  if(g.dawn.thread || g.dawn.knot)snapThread(g,dt);
  if(g.phase!=='roam')return;
  projectiles(g, dt);
  if (g.phase !== 'roam') return;
  foraging(g, dt);
  for (let i = g.beasts.length - 1; i >= 0; i--) if (g.beasts[i].hp <= 0) g.beasts.splice(i, 1);
  if (g.phase === 'roam') replenish(g, dt);
}
