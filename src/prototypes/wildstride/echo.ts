import { stations, roadOffers } from './roads.ts';
import type { FieldWork } from './hero.ts';
import type { State, Site, Supply } from './roam.ts';
import { ground } from './geography.ts';

// Destinations are sockets in the scene. A job can be interrupted or done
// after a detour. Player movement is always solved on the terrain.
export const places = {
  woolly: [2, 92, 'Blue wool', 'fence'],
  bells: [-8, 72.7, 'Silent tower', 'rope'],
  stile: [33, 82, 'Sheepfold', 'pen'],
  way: [38, 50, 'Fallen cart', 'cart'],
  arch: [14, 24, 'Broken span', 'flag'],
  shear: [4, 28, 'Shepherd', 'person'],
  trace: [-6, 48, 'Towrope', 'rope'],
  plank: [-12.4, 30, 'Service walk', 'planks'],
  lever: [-40, 54, 'Old lumberyard', 'yard'],
  sluice: [-18, 23.7, 'Sluice gate', 'gate'],
  iva: [-20, 40, 'Iva’s mill', 'person'],
  reeds: [-49, 87, 'Retting pools', 'flax'],
  loom: [-22, 117, 'Weaver’s shed', 'loom'],
  smith: [37, 103, 'Copper hearth', 'smith'],
  spring: [39, 69, 'Spring well', 'well'],
  post: [2, 22.6, 'South post', 'post'],
  north: [2, 1.3, 'North post', 'post'],
  watcher: [-25, -20, 'Cold watch', 'beacon'],
  print: [-42, -52, 'Wolf tracks', 'den'],
  glass: [12, -48, 'Lookout', 'scope'],
  vane: [41, -33, 'Wind bell', 'vane'],
  echo: [14, -2, 'North arch', 'flag'],
  leverhead: [37, -5, 'East winch', 'gear'],
  cog: [52, -46, 'Abandoned crane', 'crane'],
  counter: [-15, -40, 'Quarry weights', 'stone'],
  cradle: [32, 23, 'Lift platform', 'post'],
  drag: [-39, -9, 'Ferry mooring', 'post'],
  canvas: [-44, -43, 'Sail loft', 'loom'],
  tar: [27, -44, 'Pitch kiln', 'kiln'],
  keel: [-29.3, 34, 'South slip', 'post'],
  flag: [1, 121, 'Shepherd’s croft', 'pen'],
  cedar: [-45, 111, 'Old cedar', 'cedar'],
  finalLift: [32, -6, 'North landing', 'flag'],
  finalFerry: [-32, -12, 'North landing', 'flag'],
  overlook: [-10, -32, 'Beacon ridge', 'beacon'],
  moss: [-43, 65, 'Badger trail', 'den'],
  secret: [50, 82, 'Honey hollow', 'den'],
  island: [-50, -14, 'Sunken boat', 'cart'],
  hutFrost: [stations.frost[0], stations.frost[1] + 3.9, 'Pinewatch', 'station'],
  hutFen: [stations.fen[0], stations.fen[1] + 3.9, 'Salt House', 'station'],
  hutCrag: [stations.crag[0], stations.crag[1] + 3.9, 'Cliff Forge', 'station'],
} as const;
export type Place = keyof typeof places;
export type Route = 'lift' | 'ferry';
export type TracePoint = [number, number, number, number]; // elapsed deciseconds, x/y/z centimetres
export interface Entry {
  at: number;
  name: string;
  line: string;
}
export interface Opening {
  approach: 'walk' | 'sluice';
  choice: Route | null;
  follow: boolean;
  mill: boolean;
  line: boolean;
  reveal: number;
  built: boolean;
  convoy: number;
  finished: boolean;
  tasks: string[];
  focus: string;
  log: Entry[];
  trail: TracePoint[];
}
export function opening(): Opening {
  return {
    follow: true,
    approach: 'walk',
    choice: null,
    mill: false,
    line: false,
    reveal: 0,
    built: false,
    convoy: 0,
    finished: false,
    tasks: [],
    focus: '',
    log: [],
    trail: [],
  };
}
// Preserve the route and timing of long saves. Only thin older straight
// stretches that can be interpolated within 4 cm. Retain turns, waits,
// significant height changes, event timestamps and the whole recent outing.
const maxTrail = 42000;
function compact(o: Opening) {
  const a = o.trail,
    keep = new Set(o.log.map((e) => e.at));
  let j = 1;
  for (let i = 1; i < a.length; i++) {
    const p = a[j - 1],
      q = a[i],
      r = a[i + 1];
    if (i < a.length - 2500 && !keep.has(q[0]) && r[0] > q[0] && q[0] > p[0] && r[0] - p[0] <= 50) {
      const u = (q[0] - p[0]) / (r[0] - p[0]);
      if (
        Math.abs(p[1] + (r[1] - p[1]) * u - q[1]) < 4 &&
        Math.abs(p[2] + (r[2] - p[2]) * u - q[2]) < 4 &&
        Math.abs(p[3] + (r[3] - p[3]) * u - q[3]) < 4
      )
        continue;
    }
    a[j++] = q;
  }
  a.length = j;
  if (a.length >= maxTrail) a.splice(0, 2000);
}
export function record(s: State, forced = false) {
  const o = s.opening;
  if (!o) return;
  const a = o.trail,
    last = a.at(-1);
  const x = Math.round(s.x * 100),
    z = Math.round(s.z * 100),
    t = Math.round(s.time * 10);
  if (
    last &&
    ((!forced && Math.hypot(last[1] - x, last[3] - z) < 185) ||
      (last[0] === t && last[1] === x && last[3] === z))
  )
    return;
  if (a.length >= 30000 && a.length % 2000 === 0) compact(o);
  a.push([t, x, Math.round(ground(s.x, s.z) * 100), z]);
}
export function note(s: State, name: string, line: string) {
  const o = s.opening;
  if (!o) return;
  record(s, true);
  if (o.log.length >= 480) o.log.splice(0, 30);
  o.log.push({ at: Math.round(s.time * 10), name, line });
}
export interface Job {
  id: string;
  place: Place;
  name: string;
  detail: string;
  art: string;
  line: string;
  act: FieldWork;
  need: [Supply, number][];
  optional?: boolean;
  leg?: { index: number; total: number; work: string; region?: string };
}
function job(
  place: Place,
  name: string,
  detail: string,
  art: string,
  line: string,
  act: FieldWork = 'gather',
  need: [Supply, number][] = [],
  id: string = place,
): Job {
  return { place, name, detail, art, line, act, need, id };
}
// These observations are independent. They can arrive from either side of
// the river, in any order, on the way to entirely unrelated work.
export const findings: Record<Place, string> = {
  hutFrost: 'The last weather report is still on the wall. Four storms, each closer than the last.',
  hutFen: 'The tide left a thin crust of salt in the empty pans. Fish could keep for months here.',
  hutCrag: 'Someone has swept the forge clean. The smith left a mould for casting lamp frames.',
  woolly: 'Blue wool snagged on a broken rail. Moss picked up the scent.',
  bells: 'The bell rope was cut clean through. The bell we hear must be somewhere else.',
  stile: 'The gate is open. Every hoofprint leads downhill.',
  way: 'A wheel has come off the cart. Blue wool is caught in the spokes.',
  arch: 'The middle of the bridge is gone. Two rope posts still face each other.',
  shear: 'The shepherd is counting his sheep. “They keep following that bell.”',
  trace: 'The towrope runs all the way to the mill. Its wheel has stopped.',
  plank: 'The service walk is missing a plank. Someone is knocking from inside.',
  lever: 'A length of oak here would make a fine lever.',
  sluice: 'Silt has jammed the gate. There’s a light behind the wheel.',
  iva: 'Iva the ropewright is trapped in the mill. The walkway and the sluice both lead inside.',
  reeds: 'The weaver soaked her flax here. There are boot prints under the water.',
  loom: 'A blue thread still runs through the shuttle. The last strip is wide enough for a blanket.',
  smith: 'A hook lies on the anvil. The smith stamped a bell into the iron.',
  spring: 'The bucket is tied with the same blue cord as the shepherd’s coat.',
  post: 'The iron pegs still hold. A climbing line could span the cut.',
  north: 'Deep grooves run through this post. Someone used to haul more than people across.',
  watcher: 'Cold ashes in the brazier. Someone left a bundle of dry sticks underneath.',
  print: 'Moss stopped at a line of wolf prints in the snow.',
  glass: 'The old spyglass is pointed at the sheepfold across the gorge.',
  vane: 'Each gust swings the bell. The wind has been calling the sheep toward the broken span.',
  echo: 'A shepherd’s signal flag lies folded in the arch.',
  leverhead: 'The east winch is missing a single tooth.',
  cog: 'A spare gear hangs from the crane. The quarry track is steep with loose stone.',
  counter: 'Each stone bears the weight of a sheep in chalk.',
  cradle: 'The lift platform is still sound. A fresh cable would carry a few sheep at a time.',
  drag: 'A towline lies tangled in the reeds.',
  canvas: 'The sailcloth is still dry under the eaves.',
  tar: 'There’s enough pitch in this pot to seal a boat.',
  keel: 'The ferry has a split seam. Once patched, it could carry the whole flock.',
  flag: 'A horn hangs beside the shepherd’s door. Moss knows the sound.',
  cedar: 'Sound timber under the bark. The yard has been empty for a long time.',
  finalLift: 'The lift’s northern cradle sits above a narrow trail into the crags.',
  finalFerry: 'A muddy trail leads west from the landing.',
  overlook: 'Three paths fan out below. Someone scratched the outline of a bell into the stone.',
  moss: 'Moss is pawing at a patch of earth under the roots.',
  secret: 'Wild bees took over this hollow oak. There’s wax under the old comb.',
  island: 'Through the ribs of the wreck I can see two rolls of dry flax.',
};

export function observe(s: State, place: Place) {
  const h = s.home!,
    o = s.opening!;
  if (h.seen.includes(place)) return false;
  h.seen.push(place);
  h.unread = true;
  const line =
    o.mill && place === 'iva'
      ? 'The mill turns again. Iva is back at her bench.'
      : o.convoy === 1 && place === 'shear'
        ? 'Hoofprints lead to the new crossing.'
        : o.tasks.includes('post') && place === 'post'
          ? 'Our rope is holding. Moss is already halfway across.'
          : findings[place];
  note(s, places[place][2], line);
  return true;
}

// Only explicit orders take these jobs. They never replace a food run,
// trigger a camera cut on discovery or take materials from a house project.
export function opportunities(s: State): Job[] {
  const h = s.home!,
    o = s.opening!;
  const seen = (...k: Place[]) => k.some((p) => h.seen.includes(p));
  const did = (id: string) => o.tasks.includes(id);
  const jobs: Job[] = [];
  if (o.line && !did('post'))
    jobs.push(
      job('post', 'Rig crossing', 'North bank', 'rope', 'The line is taut. The north bank is open.', 'craft'),
    );
  if (!o.mill && seen('iva', 'trace', 'plank', 'sluice', 'shear')) {
    if (!did('plank') && !did('sluice'))
      jobs.push(
        job(
          'plank',
          'Fix the walk',
          'Free Iva',
          'wood',
          'The boards hold. Iva can reach the door.',
          'craft',
          [['wood', 1]],
        ),
        job(
          'sluice',
          'Pry the sluice',
          'Free Iva',
          'bench',
          'Water drains from the mill. Iva climbs the ladder.',
          'craft',
          [['flint', 1]],
        ),
      );
    else
      jobs.push(
        job(
          'iva',
          'Help Iva',
          'Restart mill',
          'rope',
          'Iva starts the wheel. She can spin a climbing line from a single bundle of flax.',
          'gather',
          [],
          'rescue',
        ),
      );
  }
  if (o.mill && !o.line)
    jobs.push(
      job(
        'iva',
        'Spin with Iva',
        'Climbing line',
        'rope',
        'Iva wound the last strand tight. The climbing line is ready.',
        'craft',
        [['flax', 1]],
        'braid',
      ),
    );
  if (o.choice && !o.built) {
    jobs.push(
      o.choice === 'lift'
        ? job(
            'cradle',
            'Rig lift',
            'Carry two loads',
            'lift',
            'The lift is ready. The shepherd can move his flock.',
            'craft',
            [
              ['wood', 2],
              ['flint', 2],
            ],
          )
        : job(
            'keel',
            'Patch ferry',
            'Carry the flock',
            'ferry',
            'The ferry floats again. There’s space for the whole flock.',
            'craft',
            [
              ['wood', 2],
              ['wax', 2],
            ],
          ),
    );
  }
  if (o.built && !o.convoy)
    jobs.push(
      job(
        'shear',
        'Lead flock',
        'Start crossing',
        'sheep',
        'The shepherd calls the flock together.',
        'gather',
        [],
        'herd',
      ),
    );
  if (o.convoy === 1 && !did('landing'))
    jobs.push(
      job(
        o.choice === 'lift' ? 'finalLift' : 'finalFerry',
        'Meet shepherd',
        'Across the cut',
        'sheep',
        'The shepherd hands us a torn survey flag. The mark matches the silent tower.',
        'gather',
        [],
        'landing',
      ),
    );
  if (did('landing') && !o.finished)
    jobs.push(
      job(
        'overlook',
        'Fly the flag',
        'Beacon ridge',
        'star',
        'We hoisted the flag where the shepherd can see it.',
        'craft',
      ),
    );
  const extras = [
    job(
      'vane',
      'Bind bell',
      'Silence the call',
      'altar',
      'The clapper rests against the wool. The sheep can graze in peace.',
      'gather',
      [['wool', 1]],
    ),
    job('watcher', 'Light beacon', 'Mark the ridge', 'fire', 'An orange flame marks the pass.', 'craft', [
      ['wood', 1],
    ]),
    job('echo', 'Raise signal', 'Mark the gap', 'travel', 'The shepherd waves back.', 'craft'),
    job('moss', 'Dig with Moss', 'Food cache', 'wolf', 'Moss dug up a cache of winter berries.'),
    job('secret', 'Gather comb', '2 beeswax', 'wax', 'Enough wax to waterproof a pair of boots.'),
    job('island', 'Salvage sail', '2 flax', 'flax', 'Two rolls of flax, still dry inside the wreck.'),
    job(
      'glass',
      'Use spyglass',
      'Scout the gorge',
      'clue',
      'A lift to the east and a ferry to the west. The mill sits between them.',
    ),
  ];
  for (const j of extras) if (seen(j.place) && !did(j.id)) jobs.push({ ...j, optional: true });
  return jobs.concat(roadOffers(s));
}
export function canOfferCable(s: State) {
  const o = s.opening!;
  return o.mill && o.tasks.includes('post') && !o.choice && s.home!.seen.includes('shear');
}
export function fromSave(raw: Opening): Opening {
  const o = opening();
  if (!raw || !Array.isArray(raw.tasks)) return o;
  o.tasks = [...new Set(raw.tasks.filter((x) => typeof x === 'string' && x.length <= 18))].slice(0, 80);
  o.follow = raw.follow !== false;
  o.approach = o.tasks.includes('sluice') ? 'sluice' : 'walk';
  o.mill = o.tasks.includes('rescue');
  o.line = o.tasks.includes('braid');
  o.choice = o.line && (raw.choice === 'lift' || raw.choice === 'ferry') ? raw.choice : null;
  o.built = !!o.choice && o.tasks.includes(o.choice === 'lift' ? 'cradle' : 'keel');
  o.convoy =
    o.built && o.tasks.includes('herd') && Number.isFinite(raw.convoy)
      ? Math.min(1, Math.max(0.00001, raw.convoy))
      : 0;
  o.finished = o.convoy === 1 && o.tasks.includes('overlook');
  o.focus = typeof raw.focus === 'string' ? raw.focus : '';
  o.trail = Array.isArray(raw.trail)
    ? raw.trail
        .slice(-maxTrail)
        .filter(
          (p, i, a) =>
            Array.isArray(p) &&
            p.length === 4 &&
            p.every(Number.isSafeInteger) &&
            p[0] >= 0 &&
            (!i || p[0] >= a[i - 1]?.[0]) &&
            Math.abs(p[1]) <= 15500 &&
            Math.abs(p[2]) < 9000 &&
            Math.abs(p[3]) <= 15500,
        )
    : [];
  o.log = Array.isArray(raw.log)
    ? raw.log
        .filter((e) => e && Number.isFinite(e.at) && typeof e.name === 'string' && typeof e.line === 'string')
        .slice(-480)
    : [];
  return o;
}
// Separate the small point of interaction from the solid structures behind it.
// The same list reserves the foundations when scattering trees.
export const yards: Partial<Record<Place, number>> = {
  loom: 3,
  smith: 3,
  flag: 3,
  canvas: 3,
  stile: 2.6,
  lever: 2.2,
  cedar: 2.2,
  cog: 2.2,
  counter: 1.9,
  tar: 1.9,
  reeds: 2.1,
  vane: 1.6,
  overlook: 1.7,
  secret: 1.5,
};
export function foundations() {
  return (Object.keys(yards) as Place[]).map((p) => ({
    x: places[p][0],
    z: places[p][1] - 3.25,
    obstacle: yards[p]!,
  }));
}
export function storySite(p: Place, id: number): Site {
  const [x, z] = places[p];
  return {
    x,
    z,
    id,
    size: 1,
    kind: 'story',
    area: p === 'hutFrost' ? 'frost' : p === 'hutFen' ? 'fen' : p === 'hutCrag' ? 'crag' : 'vale',
    obstacle: p === 'spring' || p === 'way' || p === 'glass' || p === 'watcher' ? 0.72 : 0.28,
    reach: p === 'iva' ? 1.6 : p === 'shear' ? 2 : 1,
    place: p,
  };
}
