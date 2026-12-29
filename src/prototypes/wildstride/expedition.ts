import { chapters, regions, endings, type Bond } from './chronicle.ts';
import type { Save, Emit } from './game.ts';
import { record, dayLength } from './pinewatch.ts';

export const crossings = 192;
export const bonds: Bond[] = ['kin', 'wild', 'craft'];
export const paths = ['High road', 'Low road'];
export const ideals = { kin: 'Fellowship', wild: 'Wilds', craft: 'Making' };
export const vows = { kin: 'Set a common table', wild: 'Follow the herds', craft: 'Raise a new Rimeby' };
export const gifts = [
  ['Orchard key', 'Start each chapter with two extra meals.'],
  ['Pilot’s knot', 'Salvage an extra part from wrecks and sleds.'],
  ['Foxglove wick', 'Shrines and foraging restore more warmth.'],
  ['Hearth tongs', 'Each repair warms you by 12.'],
  ['Swift feather', 'Stride 6% farther per step.'],
  ['River pouch', 'Keep four more meals dry.'],
  ['Sun glass', 'Halve the chill of mountain storms.'],
  ['Supper bell', 'The road home stays open.'],
];
export const climates = [
  ['Falling leaves', 'Hard rain', 'Rain spoils 1 extra food unless you dry it.'],
  ['Sea fog', 'Gale', 'Gales strip heat on the cliffs. Wrecks hold double salvage.'],
  ['Bog lights', 'Cold mist', 'The low road is colder here. Shrines drive off the mist.'],
  ['Cinderfall', 'Ash squall', 'Quench hot iron or repair the road to save 1 food.'],
  ['Crosswind', 'Thunder', 'Towers shelter the next stretch from wind. Fix a mill to cut wind chill.'],
  ['Drizzle', 'Flood', 'Floods soak your supplies. Mend bridges to keep your food dry.'],
  ['Flurries', 'Whiteout', 'Lanterns ease the cold. Firelight is scarce above the snow line.'],
  ['Star snow', 'Black frost', 'The last climb consumes two meals. Keep a fire or a friend close.'],
];
export const treasures = [
  ['Cut apple of amber', 'Moss stole the core. A tiny bee is still caught in it.'],
  ['Siv’s first shoe', 'Inside the heel a parent has marked the length of her foot.'],
  ['Ribbon for a kite', 'There are two sets of teeth marks on the bobbin.'],
  ['Clay gull', 'Blow across the tail and even the real ones answer.'],
  ['Salt ledger', 'Every tenth load went free to the widows of the sound.'],
  ['Name board', 'The little boat was called Both of Us.'],
  ['Lamp for a moth', 'It throws a patch of blue no bigger than a thumb.'],
  ['Bog butter', 'The wrapping holds the shape of a child’s hand.'],
  ['Copper mirror', 'Two faces fit if both lean in close.'],
  ['Bread stamp', 'The village used a different bird for each household.'],
  ['Hammer head', 'Two sets of initials, one almost worn away.'],
  ['Slag rose', 'A smith taught hot iron to grow petals.'],
  ['Pipe of bone', 'Four holes are stopped with wool against the wind.'],
  ['Little sail', 'Too small for a boat. Just right for a sled.'],
  ['Nest of red thread', 'The birds have been carrying news for years.'],
  ['Fish bell', 'A blackened float still smells of smoke.'],
  ['Door peg', 'Each notch is a spring the water came too high.'],
  ['Wedding wreath', 'Fern roots grew through the silver.'],
  ['Ice lens', 'Even a weak sun burns a hole through paper.'],
  ['Carved runner', 'The whole range reduced to a line on a toy ski.'],
  ['Copper mitten', 'For a statue no taller than Moss.'],
  ['Wooden chair', 'The chair from a dollhouse, one leg mended with gold.'],
  ['Last coal', 'Warm still, under a hundred feet of ice.'],
  ['Spare spoon', 'Someone kept a place for a late arrival.'],
];
export const gear = [
  ['Wool coat', 'Lose 7% less warmth.'],
  ['Flask', 'Cooked food gives 6 more warmth.'],
  ['Bigger pack', 'Carry 2 more food and 5 more parts.'],
  ['Tinderbox', 'Gain 5 warmth at each fork.'],
];
type Phase = 'fork' | 'walk' | 'work' | 'recover' | 'story' | 'result' | 'finale' | 'home';
const phases: Phase[] = ['fork', 'walk', 'work', 'recover', 'story', 'result', 'finale', 'home'];
export function newRoad() {
  return {
    seed: 0,
    oldPass: false,
    foraging: false,
    active: false,
    started: false,
    leg: 0,
    lane: 0,
    phase: 'fork' as Phase,
    distance: 0,
    stop: 0,
    remaining: 16,
    duration: 16,
    choice: -1,
    auto: false,
    delegated: [] as number[],
    aid: [] as number[],
    warmth: 86,
    meals: 5,
    parts: 3,
    rank: [0, 0, 0, 0],
    answers: [] as number[],
    lanes: [] as number[],
    finds: [] as number[],
    finish: null as Bond | null,
    time: 0,
    metres: 0,
    stops: 0,
    fires: 0,
    mended: 0,
    supper: 0,
    hunger: 0,
    shelter: false,
    dry: false,
    scent: false,
    tactic: 0,
    news: [] as string[],
    free: false,
  };
}
export type Road = ReturnType<typeof newRoad>;
const cap = (n: number, max: number) => Math.min(max, Math.max(0, n));
export const chapter = (r: Road) => Math.floor(r.leg / 4);
export const region = (r: Road) => Math.floor(r.leg / 24);
export const bells = (r: Road) => Math.floor(r.answers.length / 6);
export function affinities(r: Road) {
  const score = { kin: 0, wild: 0, craft: 0 };
  r.answers.forEach((a, i) => score[chapters[i].choices[a].bond]++);
  return score;
}
export const limits = (r: Road) => ({
  meals: 9 + r.rank[2] * 2 + (bells(r) >= 6 ? 4 : 0),
  parts: 20 + r.rank[2] * 5,
});
export const cost = (rank: number) => 6 + rank * 5;
export const ceiling = (r: Road) => Math.min(5, region(r) + 1 + (r.free ? 5 : 0));
export function readRoad(raw: unknown) {
  const r = newRoad();
  if (!raw || typeof raw !== 'object') return r;
  const a = raw as Partial<Road>;
  const num = (value: unknown, fallback = 0, max = 1e9) =>
    typeof value === 'number' && Number.isFinite(value) ? cap(value, max) : fallback;
  const int = (v: unknown, max: number, fallback = 0) => Math.floor(num(v, fallback, max));
  for (const k of ['started', 'active', 'shelter', 'dry', 'scent', 'auto'] as const) r[k] = a[k] === true;
  if (!r.started) r.active = false;
  r.seed = int(a.seed, 4294967295);
  r.phase = phases.includes(a.phase!) ? a.phase! : 'fork';
  r.leg = int(a.leg, crossings - 1);
  r.lane = int(a.lane, 1);
  r.tactic = int(a.tactic, 2);
  r.answers = Array.isArray(a.answers) ? a.answers.slice(0, 48).map((i) => int(i, 1)) : [];
  r.finish = r.answers.length === 48 && a.finish && bonds.includes(a.finish) ? a.finish : null;
  r.free = !!r.finish && a.free === true;
  if (!r.free) {
    r.leg = Math.min(r.leg, r.answers.length * 4 + 3);
    if (r.finish) r.phase = 'home';
    else if (r.answers.length > chapter(r)) {
      r.leg = r.answers.length * 4 - 1;
      r.phase = r.phase === 'finale' && r.answers.length === 48 ? 'finale' : 'result';
    } else if (
      r.phase === 'finale' ||
      r.phase === 'result' ||
      r.phase === 'home' ||
      (r.phase === 'story' && r.leg % 4 !== 3)
    )
      r.phase = 'fork';
  }
  if (r.free && ['story', 'result', 'finale'].includes(r.phase)) r.phase = 'home';
  r.lanes = Array.isArray(a.lanes) ? a.lanes.slice(0, 192).map((i) => int(i, 3)) : [];
  r.finds = Array.isArray(a.finds)
    ? [...new Set(a.finds.filter((i) => Number.isInteger(i) && i >= 0 && i < 24))]
    : [];
  for (const key of ['delegated', 'aid'] as const) {
    const list = a[key];
    r[key] = Array.isArray(list)
      ? [
          ...new Set(
            list.filter((i) => Number.isInteger(i) && i >= 0 && i < (key === 'aid' ? 48 : r.answers.length)),
          ),
        ]
      : [];
  }
  r.news = Array.isArray(a.news)
    ? a.news
        .slice(0, 8)
        .filter((x) => typeof x === 'string')
        .map((x) => x.slice(0, 150))
    : [];
  r.rank = r.rank.map((_, i) => int(a.rank?.[i], 5));
  for (const k of ['time', 'metres', 'stops', 'fires', 'mended'] as const) r[k] = num(a[k]);
  r.supper = int(a.supper, 2);
  r.hunger = int(a.hunger, 46);
  r.meals = int(a.meals, limits(r).meals, 5);
  r.parts = int(a.parts, limits(r).parts, 3);
  r.warmth = num(a.warmth, 86, 100);
  // Before the expanded routes a saved order referred to a slot on the old road.
  // Retain that particular stretch until the next junction, then use the new geography.
  r.oldPass = r.started && r.phase !== 'fork' && (a.oldPass === undefined || a.oldPass === true);
  const route = chart(r);
  r.stop = int(a.stop, route.sites.length - 1);
  r.distance = num(a.distance, 0, route.sites[r.stop].at);
  r.duration = num(a.duration, 10, 60);
  r.remaining = num(a.remaining, r.duration, r.duration);
  r.choice = a.choice === -1 ? -1 : int(a.choice, 2);
  r.foraging = r.choice === 2 && (a.foraging === true || r.meals === 0);
  if (r.phase === 'work' && r.choice < 0) r.choice = 0;
  if (r.phase === 'work' || r.phase === 'recover') r.duration = Math.max(1, r.duration);
  return r;
}

// The same seed lays out both branches independently. Previewing an unvisited
// branch never advances a random stream or changes the other branch.
function mix(n: number) {
  n = Math.imul(n ^ (n >>> 16), 0x7feb352d);
  n = Math.imul(n ^ (n >>> 15), 0x846ca68b);
  return (n ^ (n >>> 16)) >>> 0;
}
export const titles: Record<string, string> = {
  bell: 'Signal bell',
  shelter: 'Wind shelter',
  cache: 'Supply sled',
  tracks: 'Deer tracks',
  fallen: 'Fallen pine',
  bramble: 'Wild berries',
  mushroom: 'Mushroom ring',
  ore: 'Ore seam',
  spring: 'Spring',
  hive: 'Wild hive',
  net: 'Fishing spot',
  traveler: 'Road courier',
  forge: 'Open kiln',
  shrine: 'Votive stones',
  wreck: 'Broken prow',
  beast: 'White hind',
  bridge: 'Split bridge',
  orchard: 'Old orchard',
  tower: 'Signal mill',
  gate: 'Stone gate',
};
const lands = [
  'orchard orchard traveler beast bridge',
  'wreck wreck cache bridge tower',
  'shrine beast shrine gate bridge',
  'forge forge gate cache traveler',
  'tower beast traveler orchard gate',
  'bridge wreck beast shrine bridge',
  'cache gate shrine traveler tower',
  'bell forge gate beast shelter',
];
export type Site = { at: number; kind: string; side: number; treasure: number; crisis: boolean; story: boolean };
function originalPass(r: Road, lane: number, leg: number) {
  const seed = mix(r.seed ^ Math.imul(leg + 1, 0x9e3779b9) ^ (lane * 0x72fbde2));
  let cursor = seed;
  const rand = (n: number) => Math.floor((mix(++cursor) / 4294967296) * n);
  const area = Math.floor(leg / 24),
    length = 265 + rand(60) + (lane ? 0 : 9),
    storm = rand(10) < (leg === 0 ? 0 : 3 + Math.floor(area / 3));
  const count = 4 + rand(2);
  const pool = (
    lands[area] + (lane ? ' shelter shelter orchard traveler beast' : ' cache tower forge gate shrine')
  ).split(' ');
  const relic = Math.floor(leg / 8);
  const treasureLane = mix(r.seed + relic * 97) % 2;
  const hidden = (leg % 8 === 2 || leg % 8 === 5 || leg % 8 === 7) && lane === treasureLane;
  const sites: Site[] = [];
  for (let i = 0; i < count; i++) {
    const last = i === count - 1,
      story = last && leg % 4 === 3 && !r.free;
    let kind = pool[rand(pool.length)];
    if (i && kind === sites[i - 1].kind) kind = lane ? 'traveler' : 'cache';
    if (i === 0 && leg === 0) kind = lane ? 'orchard' : 'cache';
    if (i === 1 && leg % 4 === 0) kind = 'shelter';
    if (i === count - 2)
      kind = ['orchard', 'wreck', 'shrine', 'forge', 'tower', 'bridge', 'shelter', 'beast'][area];
    if (!lane && area === 4 && i === 0) kind = 'tower';
    if (last)
      kind = story
        ? chapters[Math.floor(leg / 4)].site
        : leg % 4 === 1
          ? 'traveler'
          : leg % 4 === 2
            ? 'gate'
            : lane
              ? 'shelter'
              : 'bell';
    const at = last ? length : i === 0 ? 12 + rand(10) : Math.round((length * i) / (count - 1)) + rand(14) - 7;
    sites.push({
      at,
      kind: kind === 'beast' && !story ? 'tracks' : kind,
      side: rand(2) * 2 - 1,
      treasure: i === 1 && hidden ? relic : -1,
      crisis: i === count - 2,
      story,
    });
  }
  return { seed, length, area, storm, sites, lane, leg, hidden: hidden && !r.finds.includes(relic) };
}
// The place, not a stop number, sets the local ecology. Each path uses
// a shuffled set with no replacement. A fork always offers different resources.
const habitats = [
  ['bramble', 'fallen', 'hive', 'orchard', 'mushroom', 'tracks', 'spring', 'bridge', 'shelter', 'traveler'],
  ['net', 'wreck', 'bridge', 'spring', 'tower', 'fallen', 'ore', 'cache', 'traveler', 'shelter'],
  ['mushroom', 'bramble', 'spring', 'shrine', 'net', 'fallen', 'hive', 'tracks', 'gate', 'bridge'],
  ['ore', 'forge', 'cache', 'spring', 'gate', 'fallen', 'traveler', 'shelter', 'shrine'],
  ['tower', 'hive', 'bramble', 'tracks', 'traveler', 'spring', 'orchard', 'gate', 'shelter'],
  ['net', 'mushroom', 'wreck', 'spring', 'bridge', 'shrine', 'fallen', 'bramble', 'traveler'],
  ['ore', 'cache', 'shrine', 'tower', 'tracks', 'gate', 'shelter', 'spring', 'fallen'],
  ['tracks', 'shelter', 'gate', 'cache', 'ore', 'traveler', 'shrine', 'forge', 'fallen'],
];
const specialties = ['orchard', 'wreck', 'shrine', 'forge', 'tower', 'bridge', 'shelter', 'tracks'];
const foraging = ['orchard', 'net', 'mushroom', 'traveler', 'hive', 'net', 'tracks', 'shelter'];
export function chart(r: Road, lane = r.lane, leg = r.leg) {
  if (r.oldPass && leg === r.leg && lane === r.lane) return originalPass(r, lane, leg);
  const seed = mix(r.seed ^ Math.imul(leg + 1, 0x9e3779b9) ^ (lane * 0x72fbde2));
  let cursor = seed;
  const rand = (n: number) => Math.floor((mix(++cursor) / 4294967296) * n);
  const area = Math.floor(leg / 24),
    entry = Math.floor(leg / 4),
    destination = chapters[entry].site;
  const opening = leg < 4;
  const length = opening ? [58, 78, 99, 126][leg] + rand(11) : 208 + rand(97) + rand(77) + (lane ? 0 : 8);
  const storm = !opening && rand(10) < 3 + Math.floor(area / 3);
  const story = leg % 4 === 3 && !r.free;
  const relic = Math.floor(leg / 8);
  const hidden = [2, 5, 7].includes(leg % 8) && lane === mix(r.seed + relic * 97) % 2;
  const count = opening ? [2, 2, 3, 3][leg] : Math.max(2, Math.min(6, Math.round(length / (53 + rand(53)))));
  const slots = Array<string>(count).fill('');
  if (story) slots[count - 1] = destination;
  if (opening) {
    const first = [
      lane ? 'orchard' : 'cache',
      lane ? 'hive' : 'fallen',
      lane ? 'bramble' : 'ore',
      lane ? 'tracks' : 'bridge',
    ];
    slots[0] = first[leg];
    if (leg === 0) slots[1] = lane ? 'fallen' : 'bramble';
    if (leg === 1) slots[1] = lane ? 'mushroom' : 'spring';
  }
  const free = () => slots.flatMap((k, i) => (k ? [] : [i]));
  function scatter(kind: string) {
    const gaps = free();
    if (gaps.length && !slots.includes(kind)) slots[gaps[rand(gaps.length)]] = kind;
  }
  const local = habitats[area];
  if (!opening) {
    const rich = local.filter((k) =>
      lane
        ? ['bramble', 'orchard', 'net', 'tracks', 'mushroom', 'hive', 'traveler', 'shelter'].includes(k)
        : ['ore', 'cache', 'fallen', 'forge', 'wreck', 'gate'].includes(k),
    );
    scatter(rich[rand(rich.length)] || (lane ? foraging[area] : 'cache'));
    if (leg === 4) scatter('shelter');
    if (storm || rand(4) === 0) scatter(specialties[area]);
  }
  for (const i of free()) {
    const pool = local.filter((k) => !slots.includes(k) && (story || k !== destination));
    slots[i] = pool[rand(pool.length)];
  }
  const special = slots.indexOf(specialties[area]);
  const findAt = hidden ? rand(count - Number(story)) : -1;
  const weights = slots.map(() => 0.52 + rand(100) / 100),
    total = weights.slice(1).reduce((a, b) => a + b, 0);
  const first = opening ? 11 + rand(8) : 13 + rand(39);
  let cursorM = first;
  const sites = slots.map((kind, i): Site => {
    if (i > 0) cursorM += (weights[i] * (length - first)) / total;
    const finalStory = story && i === count - 1;
    return {
      kind,
      at: i === count - 1 ? length : Math.round(cursorM),
      side: rand(2) * 2 - 1,
      treasure: i === findAt ? relic : -1,
      crisis: !opening && !finalStory && i === special && (storm || rand(2) === 1),
      story: finalStory,
    };
  });
  return { seed, length, area, storm, sites, lane, leg, hidden: hidden && !r.finds.includes(relic) };
}
export type Route = ReturnType<typeof chart>;
export function weather(route: Route) {
  return climates[route.area][route.storm ? 1 : 0];
}
export const stride = (r: Road) => 2.02 * (bells(r) >= 5 ? 1.06 : 1);
export function chill(s: Save, route: Route) {
  const r = s.road,
    a = route.area;
  const exposure = a === 2 ? route.lane === 1 : !route.lane;
  const storm =
    route.storm && !(r.phase === 'fork' ? r.aid.includes(chapter(r)) : r.shelter)
      ? (bells(r) >= 7 ? 10 : 20) + (a === 1 || a === 4 ? 12 : 0)
      : 0;
  return (
    Math.max(
      20,
      39 +
        a * 10 +
        (exposure ? 25 : 0) +
        storm -
        (s.built.cloak ? 9 : 0) -
        (a === 6 && s.camp.sites.lanterns === 2 ? 14 : 0),
    ) *
    (1 - r.rank[0] * 0.07) *
    Math.min(1, route.length / 210)
  );
}
export function trailLog(r: Road, line: string) {
  r.news.unshift(line);
  r.news.length = Math.min(8, r.news.length);
}
export function improve(r: Road, index: number) {
  const rank = r.rank[index];
  if (rank === undefined || rank >= ceiling(r) || r.parts < cost(rank)) return false;
  if (!Number.isInteger(index) || index < 0 || index > 3 || r.parts - cost(rank) < reserve(r).parts) return false;
  r.parts -= cost(rank);
  r.rank[index]++;
  trailLog(r, gear[index][0] + ' • Rank ' + (rank + 1));
  return true;
}
export function depart(s: Save, seed: number) {
  const r = s.road;
  if (!r.started) {
    r.started = true;
    r.seed = seed >>> 0;
    s.camp.found = Math.max(s.camp.found, 1);
    s.camp.spotted = Math.max(s.camp.spotted, 1);
    record(s, 'Moss found a spoon on the path to Honeyvale.');
    if (s.camp.sites.dock === 2) r.meals += 3;
    if (s.built.bench) r.parts += 3;
  }
  r.active = true;
}
function transition(r: Road, phase: Phase, seconds = 0) {
  r.phase = phase;
  r.remaining = r.duration = seconds;
}
export function takeRoad(s: Save, lane: number) {
  const r = s.road;
  if (r.phase !== 'fork' || (lane !== 0 && lane !== 1)) return;
  r.oldPass = false;
  r.lane = lane;
  r.distance = 0;
  r.stop = 0;
  r.choice = -1;
  r.shelter = r.aid.includes(chapter(r));
  if (r.shelter) r.warmth = cap(r.warmth + 8, 100);
  r.dry = false;
  r.scent = false;
  r.lanes[r.leg] = (r.lanes[r.leg] || 0) | (1 << lane);
  if (r.leg % 4 === 0 && bells(r) >= 1) r.meals = cap(r.meals + 2, limits(r).meals);
  r.warmth = cap(r.warmth + r.rank[3] * 5 + (s.built.hall ? 4 : 0), 100);
  transition(r, 'walk');
}
export function revisit(r: Road, leg: number) {
  if (!r.finish || !Number.isInteger(leg) || leg < 0 || leg >= crossings) return;
  r.free = true;
  r.oldPass = false;
  r.leg = leg;
  r.supper = r.hunger = 0;
  r.stop = 0;
  r.distance = 0;
  r.choice = -1;
  r.active = true;
  transition(r, 'fork', 10);
}
function next(r: Road) {
  r.oldPass = false;
  r.shelter = false;
  r.dry = false;
  if (r.free) {
    transition(r, 'home');
    return;
  }
  if (r.leg === crossings - 1) {
    transition(r, 'finale');
    return;
  }
  r.leg++;
  r.stop = 0;
  r.distance = 0;
  r.choice = -1;
  transition(r, 'fork', 10);
}
export function decide(s: Save, pick: number) {
  const r = s.road;
  if (r.phase !== 'story' || r.answers.length !== chapter(r) || (pick !== 0 && pick !== 1)) return;
  const c = chapters[chapter(r)],
    choice = c.choices[pick];
  r.answers.push(pick);
  const b = choice.bond;
  if (b === 'kin') r.meals = cap(r.meals + 4, limits(r).meals);
  if (b === 'wild') r.warmth = 100;
  if (b === 'craft') r.parts = cap(r.parts + 5, limits(r).parts);
  record(s, c.title + ' · ' + choice.label);
  s.bag.wood += 2;
  s.bag.stone++;
  if (r.answers.length % 6 === 0) {
    s.bag.hide++;
    record(s, regions[region(r)].name + ' • ' + gifts[bells(r) - 1][0]);
  }
  transition(r, 'result');
}
export function continueRoad(r: Road) {
  if (r.phase === 'result') next(r);
}
export function finish(s: Save, bond: Bond) {
  const r = s.road;
  if (r.phase !== 'finale' || !bonds.includes(bond)) return;
  r.finish = bond;
  record(s, endings[bond].title);
  transition(r, 'home');
}
type Move = {
  name: string;
  kind: string;
  heat: number;
  food: number;
  parts: number;
  effect: string;
  seconds: number;
  note: string;
  full?: string;
};
const move = (
  name: string,
  kind: string,
  heat: number,
  food: number,
  parts: number,
  effect = '',
  seconds = 10,
  note = '',
): Move => ({ name, kind, heat, food, parts, effect, seconds, note });
const actions: Record<string, Move[]> = {
  bell: [
    move('Call out', 'star', 16, 2, 0, 'call', 9, 'Smoke rises in answer.'),
    move('Retune', 'bench', 5, 0, -2, 'mend', 13, 'Another voice joins the valley.'),
  ],
  shelter: [
    move('Light fire', 'fire', 47, 0, 0, '', 12, 'Pine resin crackles.'),
    move('Split timber', 'wood', 5, 0, 3),
  ],
  cache: [move('Take parts', 'stone', 0, 0, 4), move('Take bread', 'berry', 2, 3, 0)],
  traveler: [
    move('Buy food', 'berry', 0, 4, -2),
    move('Trade food', 'bench', 0, -1, 4, 'call', 10, 'The courier leaves a parcel.'),
  ],
  forge: [move('Forge parts', 'bench', 16, 0, 3), move('Bank coals', 'fire', 52, 0, -2, 'ward', 12)],
  shrine: [
    move('Leave food', 'rune', 40, -1, 0, 'ward', 9, 'The stones hold back the wind.'),
    move('Gather flint', 'stone', 0, 0, 3),
  ],
  wreck: [move('Strip hull', 'wood', -6, 0, 4), move('Haul nets', 'fish', 4, 3, 0)],
  tracks: [
    move('Follow prints', 'stag', -3, 4, 0, 'track', 9, 'Moss finds a patch of edible roots.'),
    move('Collect antler', 'stone', 0, 0, 3),
  ],
  bramble: [move('Pick berries', 'berry', 0, 3, 0), move('Cut canes', 'wood', 0, 0, 2)],
  fallen: [move('Cut timber', 'wood', 0, 0, 4), move('Light a fire', 'fire', 35, 0, 0)],
  mushroom: [move('Gather caps', 'berry', 0, 3, 0), move('Cook stew', 'fire', 26, 0, 0, '', 13)],
  ore: [move('Mine ore', 'stone', -3, 0, 5), move('Collect flint', 'bench', 0, 0, 2, 'ward', 7)],
  spring: [move('Fill flask', 'fire', 23, 0, 0, 'dry', 6), move('Dig roots', 'berry', 0, 2, 0)],
  hive: [move('Take honey', 'berry', 0, 4, 0), move('Seal pack', 'bench', 0, 0, 2, 'dry')],
  net: [move('Check nets', 'fish', 0, 4, 0), move('Mend nets', 'bench', 0, 6, -2, 'mend', 12)],
  beast: [
    move('Trail herd', 'stag', -5, 4, 0, 'track', 13, 'Moss finds a game trail.'),
    move('Offer fruit', 'wolf', 43, -1, 0, 'ward'),
  ],
  bridge: [
    move('Lay planks', 'bench', 0, 0, -2, 'mend', 13, 'Boot prints cross the new span.'),
    move('Fish below', 'fish', -6, 4, 0),
  ],
  orchard: [move('Pick fruit', 'berry', 0, 4, 0), move('Cut branches', 'wood', 4, 0, 3)],
  tower: [
    move('Raise sails', 'travel', 8, 0, -2, 'mend', 13, 'The mill turns in the wind.'),
    move('Find grain', 'berry', 5, 3, 0),
  ],
  gate: [
    move('Lift gate', 'bench', 8, 0, -3, 'mend', 14, 'A line of carts rolls through.'),
    move('Dig ruins', 'ruin', -5, 0, 5),
  ],
};
const tests = [
  move('Dry fruit', 'fire', 21, 2, 0, 'dry', 12, 'Fresh rings of apple hang by the fire.'),
  move('Caulk prow', 'bench', 12, 0, -3, 'mend', 12, 'Fishermen signal from the lee.'),
  move('Kindle wick', 'star', 23, 0, -1, 'ward', 11, 'Blue sparks lift from the mire.'),
  move('Quench', 'stone', 0, -1, 6, 'dry', 14, 'Steam rises from the blade.'),
  move('Braid rope', 'wood', 0, -1, 4, 'ward', 12, 'You rig a windbreak.'),
  move('Ferry', 'travel', 0, 2, 3, 'dry', 12, 'Dry bags reach the far bank.'),
  move('Melt ice', 'fire', 55, -1, 0, 'ward', 14, 'The valley appears in a break in the snow.'),
  move('Join herd', 'wolf', 24, -1, 0, 'call', 13, 'The herd breaks a trail for you.'),
];
function canCook(site: Site, r: Road) {
  return (
    !(r.choice === 2 && r.foraging) &&
    r.meals > 0 &&
    (site.crisis || !['shelter', 'forge', 'orchard', 'beast', 'fallen', 'spring', 'mushroom'].includes(site.kind))
  );
}
function findHere(site: Site, r: Road) {
  return site.treasure >= 0 && !r.finds.includes(site.treasure);
}
export function arrivalWarmth(s: Save, route: Route) {
  const r = s.road;
  return Math.max(0, r.warmth - ((route.sites[r.stop].at - r.distance) * chill(s, route)) / route.length);
}
export function offers(s: Save, route: Route) {
  const r = s.road,
    site = route.sites[r.stop],
    b = affinities(r);
  const menu = actions[site.kind].map((a) => ({ ...a }));
  if (site.crisis) menu[1] = { ...tests[route.area] };
  for (const a of menu) {
    if (a.parts > 0) {
      if (route.area === 1 && site.kind === 'wreck') a.parts *= 2;
      if (bells(r) >= 2 && ['wreck', 'cache'].includes(site.kind)) a.parts++;
      if (s.built.forge || b.craft >= 6) a.parts++;
    }
    if (a.food > 0 && b.wild >= 6) a.food++;
    if (a.effect === 'call' && b.kin >= 12) a.food++;
    if (a.effect === 'call' && b.kin >= 6 && (!a.food || !a.parts)) a.heat += 12;
    if (a.effect === 'mend') {
      if (bells(r) >= 4 && (!a.food || !a.parts)) a.heat += 12;
      if (b.craft >= 12 || s.built.silver) a.parts++;
    }
    if (site.kind === 'shrine' && bells(r) >= 3) a.heat += 16;
  }
  const meals = move('Hot meal', 'fire', 28 + r.rank[1] * 6, -1, 0, '', 8);
  const moss = move(
    'Forage',
    'wolf',
    bells(r) >= 3 ? 6 : 2,
    (s.camp.sites.den === 2 || b.wild >= 12 ? 2 : 1) + Number(r.scent),
    0,
    'track',
    8,
  );
  if (findHere(site, r)) menu.push(move('Dig here', 'clue', -4, 0, 0, 'find', 13));
  else menu.push(canCook(site, r) ? meals : moss);
  // Don't let an unaffordable or useless trade turn into a one-way debit.
  // Use destination warmth so a walk up to a fire still offers a useful rest.
  const max = limits(r);
  const arrival = arrivalWarmth(s, route);
  for (const a of menu) {
    if (['find', 'mend'].includes(a.effect)) continue;
    const hasBenefit =
      (a.parts > 0 && r.parts < max.parts) ||
      (a.food > 0 && r.meals < max.meals) ||
      (a.heat > 0 && arrival < 99.5 && ((!a.food && !a.parts) || a.heat >= 10)) ||
      (a.effect === 'dry' && !r.dry) ||
      (a.effect === 'ward' && !r.shelter);
    if (!hasBenefit) a.full = a.food > 0 ? 'Food full' : a.parts > 0 ? 'Parts full' : 'Warm enough';
  }
  if (menu.every((a) => !can(r, a))) menu[2] = move('Walk on', 'travel', 0, 0, 0, 'pass', 1);

  return menu;
}
// Purchases leave the materials committed to a selected job in the pack.
export function reserve(r: Road) {
  const held = { parts: 0, food: 0 };
  if (r.choice < 0 || !(r.phase === 'walk' || r.phase === 'work')) return held;
  const site = chart(r).sites[r.stop];
  if (r.choice === 2) return { parts: 0, food: !findHere(site, r) && canCook(site, r) ? 1 : 0 };
  const a = site.crisis && r.choice === 1 ? tests[region(r)] : actions[site.kind][r.choice];
  return { parts: Math.max(0, -a.parts), food: Math.max(0, -a.food) };
}
export function eat(s: Save) {
  const r = s.road;
  if (Math.ceil(r.warmth) >= 100 || r.meals <= reserve(r).food || r.phase === 'recover') return 0;
  const amount = Math.min(100 - r.warmth, 28 + 6 * r.rank[1]);
  r.meals--;
  r.warmth += amount;
  return Math.round(amount);
}
// Camp and the expedition share stores. The camp recipe costs one load
// of wood and stone. Recovered food can also be packed for the road.
export function supplyCamp(s: Save, type: 'food' | 'parts', apply = true) {
  const r = s.road;
  if (type === 'food') {
    const n = Math.min(limits(r).meals - r.meals, s.bag.berry, 3);
    if (apply) {
      s.bag.berry -= n;
      r.meals += n;
    }
    return n;
  }
  if (s.bag.wood < 2 || s.bag.stone < 1 || limits(r).parts - r.parts < 3) return 0;
  if (apply) {
    s.bag.wood -= 2;
    s.bag.stone--;
    r.parts += 3;
  }
  return 3;
}
export function preview(s: Save, route: Route, a: Move) {
  if (a.full) return a.full;
  if (a.effect === 'pass') return 'No stop';
  const r = s.road;
  const start = arrivalWarmth(s, route);
  const max = limits(r);
  return (
    outcome({
      ...a,
      heat: Math.round(Math.min(100 - start, a.heat)),
      food: Math.min(max.meals - r.meals, a.food),
      parts: Math.min(max.parts - r.parts, a.parts),
    }) || 'Pack full'
  );
}
export const can = (r: Road, a: Move) => !a.full && r.parts + a.parts >= 0 && r.meals + a.food >= 0;
export function outcome(a: Move) {
  const items: string[] = [];
  if (a.heat && ((!a.food && !a.parts) || a.heat < 0 || a.heat >= 10))
    items.push((a.heat > 0 ? '+' : '') + a.heat + ' warmth');
  if (a.food) items.push((a.food > 0 ? '+' : '') + a.food + ' food');
  if (a.parts) items.push((a.parts > 0 ? '+' : '') + a.parts + ' parts');
  const sub: Record<string, string> = { ward: 'Shelter', mend: 'Repair', find: 'Heirloom', dry: 'Dry bag' };
  if (a.effect === 'find') return 'Keepsake' + (a.heat ? ' · ' + a.heat + ' warmth' : '');
  if (sub[a.effect] && !items.some((x) => x.startsWith('+'))) items.unshift(sub[a.effect]);
  return items.sort((a, b) => Number(a.startsWith('-')) - Number(b.startsWith('-'))).join(' · ');
}
export function automatic(r: Road, moves: Move[], warmth = r.warmth) {
  let pick = 0,
    best = -Infinity;
  const max = limits(r);
  for (const [i, a] of moves.entries()) {
    if (!can(r, a)) continue;
    const utility =
      (a.effect === 'find' ? (r.leg % 24 < 8 ? 80 : -20) : 0) +
      (a.effect === 'mend' ? (r.tactic === 2 ? 35 : 10) : 0) +
      Math.min(100 - warmth, a.heat) * (warmth < 44 ? 1.3 : 0.18) +
      Math.min(max.meals - r.meals, a.food) * (r.meals < 3 ? 10 : 2) +
      Math.min(max.parts - r.parts, a.parts) * (r.tactic === 2 ? 6 : 3);
    if (utility > best) {
      best = utility;
      pick = i;
    }
  }
  return pick;
}
export function recommended(s: Save) {
  const r = s.road,
    high = chart(r, 0),
    low = chart(r, 1);
  if (r.tactic === 1) return 1;
  if (r.tactic === 2) return 0;
  if (r.leg % 24 < 8 && (high.hidden || low.hidden)) return Number(low.hidden);
  if (r.warmth < 40) return Number(chill(s, low) < chill(s, high));
  if (r.meals < 3) return 1;
  return r.parts < 6 ? 0 : Number(high.storm || (!low.storm && r.leg % 2 === 1));
}
export function guide(r: Road, index: number, seconds?: number) {
  if (!Number.isInteger(index) || index < 0 || index > 2 || (r.phase !== 'walk' && r.phase !== 'work')) return;
  if (r.phase === 'work' && seconds && seconds > 0) {
    r.remaining *= seconds / r.duration;
    r.duration = seconds;
  }
  // Loading food from camp must never turn a foraging order into cooking.
  r.foraging = index === 2 && (r.meals === 0 || (r.choice === 2 && r.foraging));
  r.choice = index;
}
export function foodCost(r: Road, route: Route) {
  let toll = 1 + Number(route.area === 7 || (route.area === 3 && !r.dry));
  if (route.storm && !r.dry && !r.shelter && (route.area === 0 || route.area === 5)) toll++;
  return toll;
}
export function supperText(r: Road) {
  return [r.supper ? 'Supper −' + r.supper + ' food' : '', r.hunger ? 'Hunger −' + r.hunger + ' warmth' : '']
    .filter(Boolean)
    .join(' · ');
}
function paySupper(r: Road, route: Route) {
  const toll = foodCost(r, route);
  r.supper = Math.min(r.meals, toll);
  r.hunger = Math.round(Math.min(r.warmth, (toll - r.supper) * 23));
  r.warmth = cap(r.warmth - (toll - r.supper) * 23, 100);
  r.meals -= r.supper;
  trailLog(r, paths[r.lane] + ' · ' + supperText(r));
}
function resolve(s: Save, route: Route, emit: Emit) {
  const r = s.road,
    site = route.sites[r.stop];
  const menu = offers(s, route);
  const a = r.choice >= 0 && can(r, menu[r.choice]) ? menu[r.choice] : menu[automatic(r, menu)];
  const max = limits(r),
    prev = [r.warmth, r.meals, r.parts];
  r.warmth = cap(r.warmth + a.heat, 100);
  r.meals = cap(r.meals + a.food, max.meals);
  r.parts = cap(r.parts + a.parts, max.parts);
  if (a.effect === 'find') r.finds.push(site.treasure);
  if (a.effect === 'mend') {
    r.mended++;
    s.bag.wood++;
    s.bag.stone++;
    r.dry = true;
  }
  if (a.effect === 'ward' || a.effect === 'mend') r.shelter = true;
  if (a.effect === 'dry') r.dry = true;
  if (a.effect === 'track') r.scent = true;
  if (a.effect === 'call') s.bag.berry++;
  const line =
    a.effect === 'pass'
      ? 'Continuing along the trail'
      : a.effect === 'find'
        ? treasures[site.treasure][0]
        : a.name +
          '  ' +
          (outcome({
            ...a,
            heat: Math.round(r.warmth - prev[0]),
            food: r.meals - prev[1],
            parts: r.parts - prev[2],
          }) || '• Full pack');
  trailLog(r, (a.note ? a.note + ' ' : '') + line);
  r.foraging = false;
  r.stops++;
  r.choice = -1;
  if (r.stop === route.sites.length - 1) {
    paySupper(r, route);
    next(r);
  } else {
    r.stop++;
    transition(r, 'walk');
  }
  emit({
    cue:
      a.effect === 'find'
        ? 'pup'
        : a.effect === 'mend'
          ? 'build'
          : site.kind === 'bell'
            ? 'bell'
            : a.food > 0
              ? 'berry'
              : a.heat > 20
                ? 'rest'
                : 'mine',
    text: line,
  });
}

// Integrate to the next event, independent of frame rate. Chapter choices
// wait for a reader, but the sky, camp clock and sleeping companions continue.
export function expedition(s: Save, emit: Emit) {
  const r = s.road;
  let route: Route | undefined;
  function arrival() {
    transition(r, 'story');
    const i = chapter(r);
    if (r.auto && r.answers.length !== i) r.auto = false;
    if (r.auto) {
      const needs = { kin: 3 - r.meals, wild: (50 - r.warmth) / 8, craft: (7 - r.parts) / 2 };
      const choices = chapters[i].choices;
      const diff = needs[choices[0].bond] - needs[choices[1].bond];
      const pick = Math.abs(diff) < 0.5 ? mix(r.seed + i) % 2 : Number(diff < 0);
      decide(s, pick);
      r.delegated.push(i);
      trailLog(r, 'Moss chose “' + choices[pick].label + '” · See journal.');
      continueRoad(r);
    }
    emit({ cue: 'bell', text: chapters[i].title });
  }
  const current = () => {
    if (
      !route ||
      route.leg !== r.leg ||
      route.lane !== r.lane ||
      route.sites.at(-1)!.story !== (!r.free && r.leg % 4 === 3)
    )
      route = chart(r);
    return route;
  };
  function tick(dt: number) {
    if (!r.active || !Number.isFinite(dt) || dt <= 0) return;
    const cycle = Math.floor(s.elapsed / dayLength);
    s.elapsed += dt;
    s.day += Math.floor(s.elapsed / dayLength) - cycle;
    while (dt > 1e-7) {
      if ((r.phase === 'story' && !r.auto) || ['result', 'finale', 'home'].includes(r.phase)) return;
      const path = current();
      if (r.phase === 'story' && r.auto) {
        arrival();
        continue;
      }
      if (r.phase === 'walk') {
        if (r.warmth <= 0) {
          r.parts = Math.max(0, r.parts - 2);
          r.fires++;
          transition(r, 'recover', 18);
          trailLog(r, 'Moss found shelter. Up to two parts went into the fire.');
          emit({ cue: 'rest', text: 'Out of warmth · Moss built a fire' });
          continue;
        }
        const site = path.sites[r.stop];
        const speed = stride(r),
          loss = chill(s, path) / path.length;
        const metres = Math.min(dt * speed, site.at - r.distance, r.warmth / loss);
        const seconds = metres / speed;
        r.time += seconds;
        r.metres += metres;
        r.distance += metres;
        r.warmth = Math.max(0, r.warmth - loss * metres);
        if (r.warmth < 0.00001) r.warmth = 0;
        dt -= seconds;
        if (r.distance >= site.at - 0.00001) {
          r.distance = site.at;
          if (site.story) {
            paySupper(r, path);
            arrival();
            continue;
          }
          const menu = offers(s, path);
          if (r.choice < 0 || !can(r, menu[r.choice])) {
            r.choice = automatic(r, menu);
            r.foraging = r.choice === 2 && r.meals === 0;
          }
          if (menu[r.choice].effect === 'pass') {
            resolve(s, path, emit);
            continue;
          }
          transition(r, 'work', menu[r.choice].seconds);
          emit({ cue: site.kind === 'beast' ? 'howl' : 'step' });
        }
      } else {
        const delta = Math.min(dt, r.remaining);
        dt -= delta;
        r.time += delta;
        r.remaining -= delta;
        if (r.remaining > 1e-7) continue;
        if (r.phase === 'work') resolve(s, path, emit);
        else if (r.phase === 'fork') takeRoad(s, recommended(s));
        else if (r.phase === 'recover') {
          r.warmth = 63;
          r.meals = Math.max(1, r.meals);
          r.choice = -1;
          transition(r, 'walk');
          emit({ cue: 'pup', text: 'Warm again · Back on the trail' });
        }
      }
    }
  }
  return { tick, current };
}
