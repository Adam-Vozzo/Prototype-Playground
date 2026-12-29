import type { Project } from './livelihood.ts';
import type { Job, Place, Route } from './echo.ts';
import type { State, Realm, Supply } from './roam.ts';
import { seasonAt, seasons, type Season } from './seasons.ts';

export const stations = { frost: [-23, -96], fen: [-93, -25], crag: [89, -62] } as const;
export const gates = { frost: 'hutFrost', fen: 'hutFen', crag: 'hutCrag' } as const;
export const inns = { frost: 'Pinewatch', fen: 'Salt House', crag: 'Cliff Forge' };
export const districts = Object.keys(stations) as Realm[];
export const has = (s: State, id: string) => !!s.opening?.tasks.includes(id);
export const onRoad = (s: State, r: Route) =>
  s.opening?.convoy === 1 && (s.opening.choice === r || has(s, 'spare'));
export const convoySeconds = 72;

export interface Roads {
  // A completed leg stays complete if the ranger is redirected to another job.
  steps: Record<string, number>;
  route: Route | null;
  start: number;
  celebrated: number;
  // Each settlement keeps the current season's commission until delivered.
  shifts: Partial<Record<Realm, number>>;
  delivered: Partial<Record<Realm, number>>;
  watch: Realm | 'all' | null;
  // Select the next job for this particular season. Skipping a winter does
  // not skip its story or reset the rest of the year.
  history: Partial<Record<Realm, number[]>>;
  accepted: Partial<Record<Realm, number>>;
}

export function roads(raw?: Roads, now = 0): Roads {
  const safe = (n: number | undefined, max = 1e7) =>
    Number.isSafeInteger(n) && n! >= 0 ? Math.min(max, n!) : 0;
  const r: Roads = {
    steps: {},
    route: raw?.route === 'lift' || raw?.route === 'ferry' ? raw.route : null,
    start: Number.isFinite(raw?.start) ? Math.max(0, Math.min(now, raw!.start)) : 0,
    celebrated: Number.isFinite(raw?.celebrated) ? Math.max(0, Math.min(now, raw!.celebrated)) : 0,
    watch: raw?.watch === 'all' || districts.includes(raw?.watch as Realm) ? raw!.watch : null,
    shifts: {},
    delivered: {},
    accepted: {},
    history: {},
  };
  if (!raw) return r;
  for (const [k, v] of Object.entries(raw.steps ?? {}).slice(-60))
    if (/^[a-z-]{1,18}$/.test(k) && safe(v, 5)) r.steps[k] = safe(v, 5);
  for (const g of districts) {
    if (Number.isSafeInteger(raw.accepted?.[g])) r.accepted[g] = safe(raw.accepted![g]);
    if (Number.isSafeInteger(raw.shifts?.[g])) r.shifts[g] = safe(raw.shifts![g]);
    if (Array.isArray(raw.history?.[g])) {
      const a = seasons.map((_, i) => safe(raw.history![g]![i]));
      r.history[g] = a;
      r.delivered[g] = a.reduce((n, q) => n + q, 0);
    } else if (raw.delivered?.[g]) r.delivered[g] = safe(raw.delivered[g]);
  }
  return r;
}

export function traffic(s: State) {
  const r = s.roads;
  if (!r?.route && !has(s, 'lens')) return;
  const route =
    r?.route ||
    (s.opening?.focus === 'guide-lift'
      ? 'lift'
      : s.opening?.focus === 'guide-ferry'
        ? 'ferry'
        : s.opening?.choice);
  if (!route || !onRoad(s, route)) return;
  if (!r?.route) return { route, stage: 'ready' as const, elapsed: s.time };
  const elapsed = Math.max(0, s.time - r.start);
  return has(s, 'welcome')
    ? { route, stage: 'open' as const, elapsed: Math.max(0, elapsed - convoySeconds) }
    : { route, stage: 'travel' as const, elapsed: Math.min(convoySeconds, elapsed) };
}

// The player orders an outcome. Each stop needs actual materials, a walkable
// destination and an appropriate gesture. Jobs never consume a hidden currency.
type Leg = [Place, string, Job['act']?, ...[Supply, number][]];
function work(
  s: State,
  id: string,
  name: string,
  detail: string,
  art: string,
  line: string,
  legs: Leg[],
  region?: Realm,
): Job {
  const index = Math.min(s.roads?.steps[id] || 0, legs.length - 1);
  const [place, action, act = 'gather', ...need] = legs[index];
  return {
    id,
    name,
    detail,
    art,
    line,
    place,
    act,
    need,
    leg: { index, total: legs.length, work: action, region },
  };
}

function local(s: State, g: Realm): Job | undefined {
  if (!s.parts.includes(g)) return;
  if (!has(s, 'hut-' + g)) {
    if (g === 'frost')
      return work(
        s,
        'hut-frost',
        'Rebuild Pinewatch',
        'Rest on the mountain',
        'shelter',
        'Moss curls up by the stove. We have a warm bed on this side of the pass.',
        [
          ['print', 'Trace the old snow trail'],
          ['loom', 'Stitch a windbreak', 'craft', ['wool', 3], ['flax', 2]],
          ['hutFrost', 'Seal the roof', 'craft', ['wood', 4], ['wax', 1]],
        ],
        g,
      );
    if (g === 'fen')
      return work(
        s,
        'hut-fen',
        'Raise Salt House',
        'Rest beside the marsh',
        'shelter',
        'The old water mark is below our feet. The new bunks will stay dry at high tide.',
        [
          ['drag', 'Mark the high tide'],
          ['lever', 'Cut cedar piles', 'craft', ['wood', 4]],
          ['hutFen', 'Set the floor above flood level', 'craft', ['flax', 2], ['wax', 2]],
        ],
        g,
      );
    return work(
      s,
      'hut-crag',
      'Reopen Cliff Forge',
      'Rest above the quarry',
      'shelter',
      'The chimney draws again. Even the stone bunks are warm.',
      [
        ['cog', 'Free the hoist', 'craft', ['flint', 2]],
        ['smith', 'Cast a fire grate', 'craft', ['flint', 4], ['wood', 2]],
        ['hutCrag', 'Shore up the chimney', 'craft', ['wood', 3]],
      ],
      g,
    );
  }
  if (!has(s, 'crew-' + g)) {
    if (g === 'frost')
      return work(
        s,
        'crew-frost',
        'Bring back the wardens',
        'Cold costs half as much energy',
        'coat',
        'A pair of wardens take the first watch. Their trail cuts out the worst of the wind.',
        [
          ['flag', 'Collect the wardens’ blankets', 'gather', ['wool', 3]],
          ['watcher', 'Cache kindling', 'craft', ['wood', 3]],
          ['hutFrost', 'Welcome the wardens'],
        ],
        g,
      );
    if (g === 'fen')
      return work(
        s,
        'crew-fen',
        'Hang the fishing nets',
        'Food lasts 25% farther',
        'stew',
        'The fishers pack smoked trout for the trail. One ration now takes us a quarter farther.',
        [
          ['reeds', 'Soak the net cord', 'gather', ['flax', 4]],
          ['canvas', 'Knot a seine', 'craft', ['wax', 2]],
          ['hutFen', 'Haul in the first catch'],
        ],
        g,
      );
    return work(
      s,
      'crew-crag',
      'Hire the smiths',
      'Travel 12% faster on land',
      'picks',
      'The smiths fit steel studs under our boots. Moss has to trot to keep up.',
      [
        ['counter', 'Choose a counterweight'],
        ['smith', 'Fit the bellows', 'craft', ['wool', 2], ['wood', 3]],
        ['hutCrag', 'Fire the furnace', 'craft', ['flint', 3]],
      ],
      g,
    );
  }
  if (has(s, 'lantern') && !has(s, 'light-' + g)) {
    if (g === 'frost')
      return work(
        s,
        'light-frost',
        'Mark the snow line',
        'Light the mountain beacon',
        'fire',
        'A tiny gold point moves below us. Someone beyond the ice can see our signal.',
        [
          ['glass', 'Find a break in the clouds'],
          ['watcher', 'Line the reflector', 'craft', ['flint', 3]],
          ['hutFrost', 'Light the snow beacon', 'craft', ['wax', 2]],
        ],
        g,
      );
    if (g === 'fen')
      return work(
        s,
        'light-fen',
        'Light the towpath',
        'Cut through river fog',
        'fire',
        'Three short flashes come back through the reeds. The ferrymen know the way.',
        [
          ['sluice', 'Drain the covered channel', 'craft', ['wood', 2]],
          ['island', 'Recover the old lamp glass'],
          ['hutFen', 'Light the channel', 'craft', ['wax', 3]],
        ],
        g,
      );
    return work(
      s,
      'light-crag',
      'Raise the quarry mirror',
      'Light the eastern pass',
      'fire',
      'The sun catches the mirror. A stripe of gold runs all the way to the tower.',
      [
        ['tar', 'Seal the mirror housing', 'craft', ['wood', 2], ['wax', 1]],
        ['cog', 'Hoist the mirror', 'craft', ['flax', 3]],
        ['hutCrag', 'Turn it toward the pass', 'craft', ['flint', 2]],
      ],
      g,
    );
  }
}

// A station asks for different work as its landscape changes. Jobs are
// generated for a whole season, not on a timer that expires while travelling.
type Request = [string, string, Leg, Leg, Supply];
const requests: Record<Realm, Record<Season, Request>> = {
  frost: {
    autumn: [
      'Cache blankets',
      'The first frost caught two woodcutters out. They found the dry blankets.',
      ['loom', 'Weave blankets', 'craft', ['wool', 3]],
      ['print', 'Check the north trail'],
      'wood',
    ],
    winter: [
      'Break a snow trail',
      'The wardens can now follow the stakes all the way down in a whiteout.',
      ['cedar', 'Make snow stakes', 'craft', ['wood', 4]],
      ['watcher', 'Drive in the stakes', 'craft', ['flint', 1]],
      'wool',
    ],
    spring: [
      'Clear the meltwater',
      'The water runs under the stones again. The bunks are dry.',
      ['spring', 'Check the spring'],
      ['north', 'Open a runnel', 'mine', ['flint', 2]],
      'flax',
    ],
    summer: [
      'Survey the high pass',
      'We marked the last patch of summer snow on the warden’s chart.',
      ['glass', 'Sight the highest drift'],
      ['echo', 'Raise a survey cloth', 'craft', ['flax', 3]],
      'wax',
    ],
  },
  fen: {
    autumn: [
      'Smoke the last catch',
      'The ferrymen put a parcel of smoked fish aside for every household.',
      ['cedar', 'Split smoking wood', 'craft', ['wood', 3]],
      ['drag', 'Land the nets', 'gather', ['flax', 2]],
      'flax',
    ],
    winter: [
      'Break the harbour ice',
      'The first boat in a week came through with food and letters.',
      ['smith', 'Forge a boat hook', 'craft', ['flint', 3]],
      ['island', 'Break the ice', 'mine'],
      'wax',
    ],
    spring: [
      'Mend the spillway',
      'The flood drains into the reed beds. The mill can keep turning.',
      ['lever', 'Square the timbers', 'craft', ['wood', 4]],
      ['sluice', 'Fit a new gate', 'craft', ['wax', 2]],
      'wood',
    ],
    summer: [
      'Gather salt',
      'The shallow pans have gone white in the sun. Enough salt for winter.',
      ['reeds', 'Cut rush baskets', 'gather', ['flax', 3]],
      ['island', 'Dry the salt pans'],
      'flint',
    ],
  },
  crag: {
    autumn: [
      'Shoe the pack train',
      'Bright prints climb the track. The ponies are steady on the loose stone.',
      ['smith', 'Forge winter shoes', 'craft', ['flint', 3]],
      ['way', 'Refit the wagon', 'craft', ['wood', 2]],
      'flint',
    ],
    winter: [
      'Keep the furnaces lit',
      'A red glow in the chimney. The last shift has somewhere warm to sleep.',
      ['cedar', 'Split charcoal wood', 'craft', ['wood', 4]],
      ['tar', 'Bank the kiln', 'craft', ['wax', 1]],
      'wood',
    ],
    spring: [
      'Inspect the cliff face',
      'The thaw loosened a whole slab. We marked a safer way round.',
      ['glass', 'Survey the rockfall'],
      ['cog', 'Secure the new route', 'craft', ['flax', 4]],
      'wool',
    ],
    summer: [
      'Move the copper',
      'The first copper sheets now cover the smithy roof.',
      ['counter', 'Balance the basket', 'craft', ['flint', 2]],
      ['leverhead', 'Turn the winch', 'craft', ['wax', 2]],
      'wax',
    ],
  },
};
// Following years bring different work on the same ground. Commissions
// move from survival to teaching trades, then to keeping local traditions.
const trades: typeof requests = {
  frost: {
    autumn: [
      'Raise a wind vane',
      'A copper bird turns on the roof. The wardens can see the wind from bed.',
      ['smith', 'Cut a copper bird', 'craft', ['flint', 3]],
      ['glass', 'Take a bearing'],
      'flax',
    ],
    winter: [
      'Sew snow goggles',
      'The apprentices can read the slope in bright snow without squinting.',
      ['loom', 'Braid straps', 'craft', ['wool', 2]],
      ['cedar', 'Carve narrow eye slits', 'craft', ['wood', 3]],
      'flint',
    ],
    spring: [
      'Chart the avalanche',
      'A line of snapped trunks shows just how far the slide came. The new trail runs higher.',
      ['print', 'Find the buried cairn'],
      ['counter', 'Set a stone marker', 'craft', ['flint', 2]],
      'wax',
    ],
    summer: [
      'Make a rain gauge',
      'The wardens send the weaver a tally. This is the wettest slope in the valley.',
      ['spring', 'Calibrate the cup'],
      ['smith', 'Fit a copper funnel', 'craft', ['flint', 3]],
      'wool',
    ],
  },
  fen: {
    autumn: [
      'Weave eel traps',
      'A silver belly flashes under the first trap. Moss nearly falls in.',
      ['reeds', 'Strip long rushes', 'gather', ['flax', 3]],
      ['loom', 'Weave the funnels', 'craft', ['wood', 2]],
      'wax',
    ],
    winter: [
      'Rig a frost bell',
      'Ice tugs the little bell before it can split the moorings.',
      ['bells', 'Copy the bell hook'],
      ['drag', 'Fit the warning cord', 'craft', ['flax', 3]],
      'wood',
    ],
    spring: [
      'Replant the reed bank',
      'A pair of ducks are already nesting in the new reeds.',
      ['reeds', 'Lift young reeds'],
      ['island', 'Lash the reed rafts', 'craft', ['flax', 3], ['wood', 2]],
      'wool',
    ],
    summer: [
      'Dye the sailcloth',
      'The young ferryman chose a blue so bright we saw the sail from the tower.',
      ['secret', 'Gather yellow comb'],
      ['canvas', 'Wax the dyed cloth', 'craft', ['wax', 3]],
      'flax',
    ],
  },
  crag: {
    autumn: [
      'Cast a handbell',
      'The new bell fits a child’s palm. Its note carries all the way up the cliff.',
      ['bells', 'Take a rubbing'],
      ['smith', 'Cast the little bell', 'craft', ['flint', 4]],
      'wood',
    ],
    winter: [
      'Forge stove doors',
      'The new doors hold the heat until morning. Nobody has to wake to feed the fire.',
      ['lever', 'Cut the door patterns', 'craft', ['wood', 3]],
      ['smith', 'Hammer the hinges', 'craft', ['flint', 2]],
      'flint',
    ],
    spring: [
      'Hang a safety line',
      'The new apprentices crossed one at a time. The last one waved with both hands.',
      ['loom', 'Twist the safety line', 'craft', ['flax', 4]],
      ['cog', 'Set the anchors', 'craft', ['flint', 2]],
      'wax',
    ],
    summer: [
      'Cool the forge',
      'The new trough hisses with each blade. A robin bathes at the far end.',
      ['spring', 'Check the water level'],
      ['tar', 'Seal the trough', 'craft', ['wood', 3], ['wax', 2]],
      'wool',
    ],
  },
};
const festivals: typeof requests = {
  frost: {
    autumn: [
      'Plant the high orchard',
      'Each warden planted a tree for the next one to take the watch.',
      ['cedar', 'Cut sapling guards', 'craft', ['wood', 3]],
      ['secret', 'Lift three young trees'],
      'wool',
    ],
    winter: [
      'Lead the lantern walk',
      'The line of lights stretched from the shelter to the crest. We could hear them singing below.',
      ['loom', 'Make wick cord', 'craft', ['flax', 3]],
      ['watcher', 'Fill the lamps', 'craft', ['wax', 3]],
      'wood',
    ],
    spring: [
      'Count the new lambs',
      'The youngest lamb followed Moss for a mile. He walked slowly for her.',
      ['stile', 'Open the pen'],
      ['shear', 'Return the count'],
      'flint',
    ],
    summer: [
      'Watch the falling stars',
      'Everyone slept on the ridge. The last star fell just before dawn.',
      ['loom', 'Sew a field blanket', 'craft', ['wool', 3]],
      ['glass', 'Point the telescope north'],
      'wax',
    ],
  },
  fen: {
    autumn: [
      'Float harvest lamps',
      'A hundred little lights went downstream. One came back against the tide.',
      ['secret', 'Collect honeycomb'],
      ['drag', 'Float the rush lamps', 'craft', ['flax', 2], ['wax', 3]],
      'flint',
    ],
    winter: [
      'Open the skating pond',
      'Someone found the ferryman’s old skates. The children put bells on the laces.',
      ['smith', 'Sharpen skate blades', 'craft', ['flint', 3]],
      ['island', 'Mark the firm ice'],
      'flax',
    ],
    spring: [
      'Launch the first skiff',
      'Iva broke an apple against the bow. The new ferry apprentice took the oars.',
      ['lever', 'Plane a pair of oars', 'craft', ['wood', 4]],
      ['drag', 'Ease the skiff into the water'],
      'wax',
    ],
    summer: [
      'Hold the river feast',
      'Four long tables on the bank. By sunset even the wardens had come down.',
      ['spring', 'Fill the kettles'],
      ['flag', 'Borrow trestles', 'gather', ['wood', 3]],
      'wood',
    ],
  },
  crag: {
    autumn: [
      'Chase a copper leaf',
      'The old smith hung the bright leaf above the door. It turns at the faintest breeze.',
      ['cedar', 'Choose a leaf to copy'],
      ['smith', 'Hammer the veins', 'craft', ['flint', 3]],
      'flax',
    ],
    winter: [
      'Make sleigh runners',
      'Three generations raced to the bottom. The old smith won by a length.',
      ['lever', 'Steam the runners', 'craft', ['wood', 4]],
      ['tar', 'Polish the runners', 'craft', ['wax', 2]],
      'wool',
    ],
    spring: [
      'Ring in the thaw',
      'The new chimes are tuned to the sound of the river in spring.',
      ['spring', 'Listen for the first trickle'],
      ['bells', 'Tune the chimes', 'craft', ['flint', 2]],
      'wood',
    ],
    summer: [
      'Crown the new smith',
      'An apprentice hung up her apron today. Tomorrow she takes the master’s hammer.',
      ['loom', 'Braid a red sash', 'craft', ['flax', 3]],
      ['cog', 'Lower the ceremonial hammer'],
      'flint',
    ],
  },
};
function request(s: State, g: Realm) {
  const i = (s.roads!.accepted[g] ?? seasonAt(s)) % 4;
  const n = s.roads!.history[g]?.[i] ?? 0;
  return [requests, trades, festivals][n % 3][g][seasons[i]];
}
export function contract(s: State, g: Realm) {
  const r = s.roads!;
  if (!has(s, 'crew-' + g)) return;
  if ((r.shifts[g] ?? -1) >= seasonAt(s)) return;
  const [name, line, a, b, material] = request(s, g);
  return work(
    s,
    'run-' + g,
    name,
    '+4 ' +
      { wood: 'timber', flint: 'flint', wool: 'wool', flax: 'flax', wax: 'wax', berries: 'berries' }[
        material
      ] +
      ' · ' +
      inns[g],
    g === 'frost' ? 'coat' : g === 'fen' ? 'stew' : 'picks',
    line,
    [a, b, [gates[g], 'Deliver to ' + inns[g]]],
    g,
  );
}
// Each workshop at home solves a specific commissioning problem.
export function needsHome(s: State, g: Realm): Project | null {
  const list: Project[] = g === 'frost' ? ['leanTo'] : g === 'fen' ? ['hearth', 'smoker'] : ['bench', 'axe'];
  return list.find((k) => !s.home!.built.includes(k)) ?? null;
}
export function needsFreight(s: State): Project | null {
  return (['garden', 'leanTo', 'bench', 'lodge'] as const).find((k) => !s.home!.built.includes(k)) ?? null;
}
export function stocked(s: State) {
  return s.farm!.food >= 2 && s.farm!.wood >= 1;
}
export const medals = (s: State, g: Realm) => s.roads?.delivered[g] ?? 0;
export const finishCount = (s: State, g: Realm) =>
  s.roads?.history[g]?.reduce((n, x) => n + Math.min(x, 3), 0) ?? 0;
export const pages = (s: State) => districts.reduce((n, g) => n + finishCount(s, g), 0);
export function roadOffers(s: State) {
  const list: Job[] = [];
  if (!s.roads || !s.home || !s.opening?.tasks.includes('post')) return list;
  const o = s.opening;
  for (const g of districts) {
    const job = local(s, g),
      run = contract(s, g);
    if (job && (!job.id.startsWith('crew-') || !needsHome(s, g))) list.push(job);
    if (run) list.push(run);
  }
  if (s.parts.includes('crag') && o.choice && onRoad(s, o.choice) && !has(s, 'spare')) {
    const ferry = o.choice === 'lift';
    list.push(
      work(
        s,
        'spare',
        ferry ? 'Restore the ferry' : 'Restore the lift',
        'Use the spare mine drum',
        ferry ? 'ferry' : 'lift',
        'Both crossings are open. The caravan can take either road.',
        [
          ['cog', 'Salvage the spare drum', 'craft', ['flint', 2]],
          ['iva', 'Wind the second cable', 'craft', ['flax', 3]],
          ferry
            ? ['keel', 'Seal the ferry', 'craft', ['wax', 2], ['wood', 3]]
            : ['cradle', 'Hang the lift', 'craft', ['flint', 3], ['wood', 2]],
        ],
      ),
    );
  }
  if (s.done && !has(s, 'lens'))
    list.push(
      work(
        s,
        'lens',
        'Climb the tower',
        'Find the answering bell',
        'clue',
        'Through the lens we see a line of ponies on the ridge. They’re walking toward the broken span.',
        [
          ['bells', 'Read the keeper’s cuts'],
          ['glass', 'Recover the keeper’s lens'],
          ['smith', 'Cast a brass collar', 'craft', ['flint', 3]],
          ['bells', 'Climb with the picks', 'craft', ['flax', 2]],
        ],
      ),
    );
  if (has(s, 'lens') && !has(s, 'lantern'))
    list.push(
      work(
        s,
        'lantern',
        'Make a signal lantern',
        'Reveal beacons and nearby trails',
        'fire',
        'One flash for the bridge. Two to turn back. We can finally speak to the keepers across the valley.',
        [
          ['way', 'Salvage a lamp shutter'],
          ['smith', 'Hinge the shutter', 'craft', ['flint', 3]],
          ['loom', 'Fit a waxed hood', 'craft', ['wax', 3], ['flax', 2]],
        ],
      ),
    );
  if (
    has(s, 'lens') &&
    !has(s, 'wind') &&
    !has(s, 'vane') &&
    (!s.home.seen.includes('vane') || s.opening.focus === 'wind')
  )
    list.push(
      work(
        s,
        'wind',
        'Follow the echo',
        'Find the false signal',
        'altar',
        'Wind drives the little bell. Nobody is calling from the bridge.',
        [
          ['glass', 'Trace the sound'],
          ['vane', 'Inspect the wheel'],
        ],
      ),
    );
  if (districts.every((g) => has(s, 'light-' + g)) && !has(s, 'relay'))
    list.push(
      work(
        s,
        'relay',
        'Link the three beacons',
        'Pass a signal across the valley',
        'star',
        'Three lamps answer in turn. The caravan has stopped. A child on the last pony waves a blue scarf.',
        [
          ['hutFen', 'Set the tide clock'],
          ['hutCrag', 'Square the mirror'],
          ['hutFrost', 'Check the wind'],
          ['overlook', 'Pass the signal', 'craft', ['wax', 2]],
        ],
      ),
    );
  if (has(s, 'relay') && o.finished && !has(s, 'freight') && !needsFreight(s) && stocked(s))
    list.push(
      work(
        s,
        'freight',
        'Send winter supplies',
        'Spend 2 meals and 1 log',
        'logs',
        'The last sack is under cover. The travellers can wait for our signal in warmth.',
        [
          ['flag', 'Collect bedrolls', 'gather', ['wool', 4]],
          ['cedar', 'Crate the firewood', 'craft', ['wood', 4]],
          [
            o.choice === 'ferry' ? 'finalFerry' : 'finalLift',
            'Stack supplies under cover',
            'craft',
            ['flax', 2],
          ],
        ],
      ),
    );
  if (has(s, 'freight') && has(s, 'vane') && !has(s, 'safe'))
    list.push(
      work(
        s,
        'safe',
        'Scout with Moss',
        'Find a route out of the whiteout',
        'wolf',
        'Moss noses a glove under the drift. A second glove waves from the line of ponies. They’re all here.',
        [
          ['print', 'Track the lost pony'],
          ['hutFrost', 'Collect route flags', 'gather', ['flax', 2]],
          ['watcher', 'Mark the lee of the ridge'],
          ['overlook', 'Call the last party'],
        ],
      ),
    );
  if (has(s, 'safe') && !s.roads.route) {
    for (const route of ['lift', 'ferry'] as const) {
      if (!onRoad(s, route)) continue;
      const high = route === 'lift';
      list.push(
        work(
          s,
          'guide-' + route,
          high ? 'Guide by lift' : 'Guide by ferry',
          high ? 'Two loads · High route' : 'One boat · Low route',
          route,
          'The far lantern blinks twice. The caravan is coming home.',
          high
            ? [
                ['counter', 'Balance the freight'],
                ['finalLift', 'Load the first basket'],
                ['leverhead', 'Signal the lift'],
              ]
            : [
                ['canvas', 'Fetch storm shutters'],
                ['finalFerry', 'Batten down the boat'],
                ['drag', 'Signal the ferryman'],
              ],
        ),
      );
    }
  }
  if (has(s, 'welcome') && !has(s, 'festival') && pages(s) >= 36) {
    list.push(
      work(
        s,
        'festival',
        'Hold Lantern Night',
        'Send lights up from every shelter',
        'star',
        'One lamp for every friend who came home. From now on the keepers will light the valley at dusk.',
        [
          ['loom', 'Cut the coloured paper', 'craft', ['flax', 4]],
          ['smith', 'Set the brass hoops', 'craft', ['flint', 3]],
          ['overlook', 'Raise the first light', 'craft', ['wax', 3]],
        ],
      ),
    );
  }
  return list;
}
export function completeRun(s: State, g: Realm) {
  const r = s.roads!;
  const resource = request(s, g)[4];
  r.shifts[g] = r.accepted[g] ?? seasonAt(s);
  delete r.accepted[g];
  const history = (r.history[g] ??= [0, 0, 0, 0]);
  history[r.shifts[g]! % 4]++;
  const amount = Math.min(4, 12 - s.bag[resource]);
  s.bag[resource] += amount;
  r.delivered[g] = (r.delivered[g] ?? 0) + 1;
  const f = s.farm!;
  const food = f.food,
    wood = f.wood,
    berries = s.bag.berries;
  if (g === 'crag') f.wood = Math.min(8, f.wood + 2);
  else if (g === 'fen') f.food = Math.min(12, f.food + 3);
  else s.bag.berries = Math.min(6, s.bag.berries + 3);
  const extras = [f.food - food, f.wood - wood, s.bag.berries - berries];
  const rewards = extras
    .map((q, i) => (q ? '+' + q + ' ' + ['meals', 'logs', 'berries'][i] : ''))
    .filter(Boolean);
  if (amount)
    rewards.push(
      '+' +
        amount +
        ' ' +
        { wood: 'timber', flint: 'flint', flax: 'flax', wool: 'wool', wax: 'wax', berries: 'berries' }[
          resource
        ],
    );
  return rewards.join(' and ') || inns[g] + ' · ' + finishCount(s, g) + '/12 jobs';
}
