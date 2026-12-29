import type { Course, Goal, Pad, Point, Waypoint } from './course';

// A digit starts a throw in that numpad direction. A bank (>), lift (^),
// high lift (A), dive (v) or portal (@) consumes a digit for its exit bearing.
// Springs (=) and ice (~) carry the entry direction, even through a portal.
// For example, 8@6~ sends a northbound player east, still skating north.
// ! honey, +/- high or low landing, x thorn jaws, * gem. A lowercase letter
// names a junction. @a returns to junction a to try another spoke.
type Cut = [departure: number, rejoin: number, device: 'bank' | 'fan' | 'portal', offset: number];
type Plan = [name: string, goal: Goal, throws: string, marquee: string, cut?: Cut];

const compass = '89632147';
const directed: Record<string, Pad> = { '>': 'bank', '^': 'fan', A: 'fan', v: 'fan', '@': 'portal' };
const distance = (p: Point, q: Point) => Math.hypot(q.x - p.x, q.z - p.z);
const stop = (x: number, y: number, z: number, size = 4): Waypoint => ({ x, y, z, size });

// Pick a side of a free throw where the friend gets their own clearing and
// the player can come straight back to the line in one extra shot.
function clearing(route: Waypoint[], name: string): Point {
  let best = -Infinity, friend: Point | undefined;
  for (let i = 1; i < route.length; i++) {
    const a = route[i - 1], b = route[i];
    if (a.kind || b.kind) continue;
    for (const side of [-1, 1]) {
      const bow = side * 5.35 / distance(a, b);
      const p = {
        x: (a.x + b.x) * .5 + bow * (b.z - a.z),
        y: (a.y + b.y + 1) * .5,
        z: (a.z + b.z) * .5 - bow * (b.x - a.x),
      };
      const room = Math.min(...route.filter(q => q !== a && q !== b).map(q => distance(q, p)));
      const score = Math.min(13, room) - Math.abs(i / route.length - .5) * 4;
      if (score > best) { best = score; friend = p; }
    }
  }
  if (!friend) throw new Error('No clearing in ' + name);
  return friend;
}

function course(world: number, [name, goal, throws, lesson, cut]: Plan): Course {
  const start = stop(0, 0, 0, 4.75);
  const route = [start], gems: Point[] = [], junctions = new Map<string, Waypoint>();
  const jaws: [Point, Point][] = [];
  let par = goal === 'friend' || goal === 'all' ? 1 : 0;
  let angle = 0;
  const move = (from: Waypoint, dir: string, span: number, rise = 0) => {
    if (dir) angle = compass.indexOf(dir) * Math.PI / 4;
    route.push(stop(from.x + span * Math.sin(angle), from.y + rise, from.z - span * Math.cos(angle)));
  };
  const line = throws.replaceAll(' ', '');
  for (let i = 0; i < line.length;) {
    const op = line[i++], a = route.at(-1)!, b = route.at(-2)!;
    if (compass.includes(op)) {
      const grade = line[i] === '+' ? 1 : line[i] === '-' ? -1 : 0;
      if (grade) i++;
      move(a, op, (a.kind === 'brake' ? 4.8 : 7.5) - grade * .58, grade * 1.5);
      par++;
    } else if (op === '*') {
      // A gem after an airborne transfer hangs at the crest of that arc.
      const height = b.kind === 'fan' ? 9 : b.kind === 'bank' ? 3.45 : b.kind === 'spring' ? 6.55 : 0;
      gems.push(height ? {
        x: (a.x + b.x) / 2, z: (a.z + b.z) / 2, y: (a.y + b.y) / 2 + height,
      } : { x: a.x, y: a.y + 1, z: a.z });
    } else if (op === 'x') jaws.push([b, a]);
    else if (op === '!') a.kind = 'brake';
    else if (op === '=' || op === '~') {
      a.kind = op === '=' ? 'spring' : 'ice';
      const next = line.slice(i).replace(/^[*x]+/, '')[0];
      const chained = next === '=' || next === '~' || next === '!' || next in directed;
      // A rebound onto a device dispenses with the final .55-unit skid.
      // Put the next plate under the touchdown itself.
      move(a, '', op === '~' ? 5.4 : chained ? 13.85 : 14.4);
      if (b.kind === 'spring' && !chained) route.at(-1)!.size = 4.65;
    } else if (op in directed) {
      a.kind = directed[op];
      const to = line[i++], entry = angle;
      if (op === '@' && junctions.has(to)) route.push(junctions.get(to)!);
      else if (!compass.includes(to)) throw new Error('Missing bearing in ' + name);
      else if (op === '>') move(a, to, 9.5);
      else if (op === 'A') move(a, to, 17, 5);
      else if (op === '^') move(a, to, 14, 2);
      else if (op === 'v') move(a, to, 15, -4);
      else move(a, to, 16);
      if (op === '@') angle = entry;
    } else if ('abc'.includes(op)) junctions.set(op, a);
    else throw new Error('Unknown mark in ' + name);
  }

  const cache = clearing(route, name);
  const stops = [...new Set(route)], flag = stops.pop()!;
  flag.size = 4.6;
  const lanes = [route];
  // Optional expert cuts are physically smaller than the main route's
  // plates. They may bypass a gem, but always join a playable landing.
  if (cut) {
    const [first, last, kind, side] = cut;
    const a = route[first], b = route.at(last)!;
    const d = distance(a, b), u = (b.x - a.x) / d, v = (b.z - a.z) / d;
    const p = stop(a.x + u * 6 - v * side, a.y, a.z + v * 6 + u * side, 2.65);
    p.kind = kind;
    stops.push(p);
    lanes.push([...route.slice(0, first + 1), p, ...route.slice(last)]);
  }
  for (const [a, b] of jaws) {
    for (const sign of [-1, 1]) {
      const scale = sign * 3.3 / distance(a, b);
      const p = stop(b.x + scale * (b.z - a.z), b.y, b.z - scale * (b.x - a.x), 3.7);
      p.kind = 'thorn';
      if ([...stops, cache, flag].every(q => distance(p, q) > 3.12)) stops.push(p);
    }
  }
  stops.push(flag);
  const trails = lanes.map(lane => lane.map((p, j) => {
    if (p.kind === 'fan' || p.kind === 'bank' || p.kind === 'portal') p.to = stops.indexOf(lane[j + 1]);
    return stops.indexOf(p);
  }));
  return { world, name, goal, bonus: true, stops, trails, par, cache, gems, lesson };
}

export function designBonuses(courses: Course[], campaign: number[]) {
  // Keep every island within its save slots, even if an edit omits a plan.
  for (const [zone, plans] of islands.entries()) {
    const ids = Array.from({ length: 16 }, (_, i) => zone * 16 + i).filter(id => !campaign.includes(id));
    if (plans.length !== ids.length) throw new Error('Missing or extra bonus course in zone ' + (zone + 1));
    for (const [i, id] of ids.entries()) courses[id] = course(Math.floor(id / 4), plans[i]);
  }
}

const islands: Plan[][] = [
  // Shardwood. The mill runs backwards, flowers return you to their
  // centre, and a spring hiding behind a portal remembers the launch angle.
  [
    ['Jack in a Box', 'gems', '8=*^6* >2* 3 6', 'One pull, three gems'],
    ['Seed Spinner', 'relay', '8a 7*7@a 8*8@a 9*9@a 66', 'Three petals, one stem'],
    ['Sap Skates', 'flag', '8~* 9!6 3~* 2! 11 4*~ 77', 'Sticky feet on ice'],
    ['Cuckoo Clock', 'friend', '8+8+ 9>3>1* 2 1-4-* 7@8= 8x* 966', 'Spring-loaded clockwork'],
    ['Treehouse', 'all', '8A9* 6+3+ 2 1v4* 47 7! 8^8 9x9* 6', 'Upstairs by catapult'],
    ['Pinwheel', 'relay', 'a 8>6*3@a 6>2*1@a 2>4*7@a 477', 'Run the three sails'],
    ['Briar Patch', 'friend', '98x 9!6x* 6>3x 2-2* 3 6~* 9x86 3', 'Skim the thorn beds', [1, 6, 'bank', -3]],
    ['Dandelion', 'gems', '7 8^9* 66 9~ 8 7=*! 1 4x* 4 7', 'Ride the rising seeds'],
    ['Woodpecker', 'flag', '8>6* 9>4 8 7>6* 8>4 7 88x 9*66 3', 'Knock on both banks', [0, 4, 'fan', 3.25]],
    ['Squirrel Run', 'all', '988! 6= 3* 2x2 1-4-* 4~ 4 1x 2* 3@6 69', 'Hop the treetop fence'],
    ['Hollow Logs', 'relay', '8@6=* 9 6! 3 2@4~* 124 7* 8 4x 1 2', 'A portal keeps your aim'],
    ['Wild Harvest', 'all', '87x 8=^9* 6~ 6! 9>3 2+1+* 26a 3x3*2@a 9v6 969', 'The mill goes haywire'],
  ],
  // Glassworks. Refraction turns a jump into a zigzag. Long rebounds
  // repeat in parallel lanes before the route folds back across itself.
  [
    ['Triple Glaze', 'gems', '8*=* =* = 6 3', 'Three springs in a row'],
    ['Refraction', 'relay', '8>9* 6>3* 2>1* 1 4x 7', 'Follow the bent light'],
    ['Glass Slipper', 'friend', '7~ 86 9*~ 6!3* 2 2= 4*41', 'Ice to honey to air'],
    ['Looking Glass', 'flag', '8=* 6 3@2 1= * 4 77 8* 9 6 88', 'Back through the mirror', [2, 7, 'portal', -4]],
    ['Twin Lenses', 'gems', '98a 7= * 4 1@a 9=* 6 3@a 8x8 8* 7', 'Light both sides'],
    ['Prism Break', 'all', '96+ 9+ 8>4= * 7 8 9v6 6!* 3 3x 33* 6', 'A bank winds the spring'],
    ['Bead Maze', 'relay', '88>6 3!6* 6+ 99 8@7>4* 4! 1 22* 4x 78', 'Thread the little beads'],
    ['Slingshot', 'flag', '9=* 93 2x 2 1>4* 4x 4= 4 11* 23 6', 'A flying hairpin', [2, 8, 'fan', 4]],
    ['Zoom Lens', 'gems', '8A6* 9A8* 7v4v1* 1 4 7~ 8986', 'Up close, then miles away'],
    ['Glass Snake', 'friend', '7 8= 9 6!* 3 2= 3x 6 9>8* 8~ 9 6 6* 7x 89', 'Coil around the furnaces'],
    ['Laser Tag', 'all', '8= 9x 6>2* 2!1 12 3@6= 6* 3~ 2x 1-4-* 477', 'Bounce down the beam'],
    ['Kaleidoscope', 'relay', '89^6 3! 2 1>4= * 44 7 8x 7@9~* 8 96 6>3* 29^6', 'Turn the world inside out'],
  ],
  // The Kilns. Accuracy at the lip of a furnace gives way to strange
  // combinations of hot jets, iced-over vents and prickly stop pockets.
  [
    ['Hot Potato', 'relay', '8x*>6*^9* 9 8x 7', 'Do not drop the potato'],
    ['Fire Exit', 'flag', '78+x 8+* 9v6 3x 2!* 3 6x6* 98', 'Find the fire escape', [0, 5, 'portal', 3]],
    ['Toasting Rack', 'friend', '8x 88x* 66x 22x* 26 6x 8x8* 9', 'Squeeze between the bars'],
    ['Cinder Skates', 'gems', '7~x* 9 6~x* 3 2~x* 11 4x 7', 'Skate into the jaws'],
    ['Popping Corn', 'all', '8=^6* 6x 3>2=* 1!4 7x 4v1* 1 2x', 'Heat until it pops'],
    ['Iron Maiden', 'friend', '88+x8+ 9!x6* 3@9x 8 7-7-* 4! 1x2 4* 77', 'The thorny needle'],
    ['Smelter Skips', 'relay', '8>6x* 6!6 9x 8*^7 4~ 4 7 8>9* 6x 33', 'Jump over the jumpers'],
    ['Red Light', 'gems', '9x! 8! 7!x* 8 9x 6= 3!x* 2! 3!x 6 6>8x* 8 7', 'A sticky stop at every turn'],
    ['Hot Cross', 'all', '8 8xa 4= * 1@a 8x8* 7@a 6x 6=* 36 2x 1', 'Back to the hot seat'],
    ['Spark Plugs', 'flag', '7= 8x 99x* 6@3= 2~ 1x* 4 77x 4 1* 2 44x', 'Take the emergency chute', [2, 5, 'fan', 4]],
    ['Dragon Breath', 'relay', '89x 6= 9^8* 8x 7x 4!1 4 7v4* 47 8 9>6* 6x', 'Through the furnace throat'],
    ['Eruption', 'all', '88x 9A6A3* 2!1x 22 1v4v7* 4 1x 2 3x 6~ 3@6>6x* 63', 'Outrun the erupting rim'],
  ],
  // Rimewater. Tiny interruptions between long skids. An ice sheet on
  // the outlet of a well makes the entry direction matter two bays away.
  [
    ['Slipstream', 'gems', '8@6~* 9=~* 6~* 33', 'A spring on skates'],
    ['Curling Ends', 'relay', '8~8~* 66 2~2~* 66 8~8~* 9', 'Down and back and down'],
    ['Frozen Peas', 'friend', '7~! 8 9~!* 63 2~! 3*6 9~* 8', 'Stick the slide'],
    ['Snowball', 'flag', '8A8* 9v6~* 33 2v1~* 4 7 8', 'A tumble down the slopes', [2, 7, 'portal', 3.8]],
    ['Puck Drop', 'all', 'a 7~* 77@a 9~* 99@a 2x2~* 3 6 9', 'Three rinks, one face-off'],
    ['Bobsleigh', 'gems', '8- 9~ 6>3~* 2- 1~ 2>3~* 66 9x 8~* 7 4', 'Lateral ice chutes'],
    ['Black Ice', 'friend', '78x 8~x* 9~ 6 33x 2~x* 1! 2 3* 6 9x 8', 'The ice has teeth'],
    ['Thin Crust', 'flag', '8! 9= 8~* 963x 2 1~* 4 11 2>6~* 63', 'Cut through the ice', [1, 6, 'fan', -2.6]],
    ['Hockey Stop', 'relay', '88x 9>6~!* 3 2>1~! 4* 7 4x 1>2~!* 36 9', 'Bank, skid, stop'],
    ['Figure Eight', 'all', 'a 7~ 8 9~* 6 3~ 2 1@a 3~ 22* 1 4~ 77* 4x 8', 'Two loops on one rink'],
    ['Ice Fishing', 'gems', '7@8~* 4 1 2+ 3@6~ 6>9* 8 7 4 7x 8@9~* 98 7', 'Cast across three ice holes'],
    ['Avalanche', 'all', '8A9 9A6* 33 2x 1- 4v1~* 4 74 4! 1x 2- 3* 6x 3>6=~ 3', 'Two summits, then let go'],
  ],
  // Kite Cliffs. The lower road flies beneath the high one. The A parks
  // a lift above its ordinary counterpart. A v lets the player fly down.
  [
    ['Moonshot', 'gems', '8A9*A6*v3* 2 1', 'Two rises and a dive'],
    ['Paraglider', 'flag', '78A8 9 6* 3v2* 3-2- 11x* 1', 'Fly home the long way', [1, 7, 'portal', -4]],
    ['Loop the Loop', 'relay', 'a 8^9*6@a 6^3*2@a 2v1*144', 'Three flights from one nest'],
    ['Bungee Cord', 'friend', '8A8* 6!3v2* 1 2 3A6x* 6 9', 'Boing back to the cliff'],
    ['Paper Plane', 'gems', '7^6* 9v1* 2>6^9* 66 3 2x 1 4', 'Fly a paper zigzag'],
    ['Headwind', 'relay', '8!9A7 8! 9^6* 6x 3! 2 3v1* 2!3 6* 9 8x', 'Honey before every jump'],
    ['Jet Stream', 'all', '7~ 8=^6* 9 8x 7v4~* 4 1 2! 1A4* 4 77', 'Take the frozen runway'],
    ['High Wire', 'friend', '96 9xA8 8x* 7 4 1v7 7x7x* 4 1 2^3* 3 2x', 'Over the thorn trapeze'],
    ['Air Pockets', 'flag', '88 9^6 3!2* 2v1 4x 11* 22 3@6^9* 6 3', 'Choose the express lift', [1, 6, 'fan', -4]],
    ['Kite String', 'all', '7>8= 9+ 6+6* 3~ 2x 2>4= * 4 4 1+ 2+ 3* 6^6', 'Unspool two long ribbons'],
    ['Skywriting', 'relay', '96x 6^8* 7 4x 1v4 7 8 9~* 66 9x 8A7* 4 11', 'A giant S in the sky'],
    ['Stratosphere', 'all', '8A8 9x 6>3* 3!2 1v4 2x 22* 36 9x 8A9A8*^7= 4 1', 'Climb four flights at once'],
  ],
  // Bellfoundry. Strikes go wide on exit if they come in wide. Bank
  // angles matter even when the first pull is pointed at a different hill.
  [
    ['Tick Tock', 'relay', '8>6*>8*>4* 7 4', 'Three strikes in a pull'],
    ['Ricochet', 'flag', '8>9* 6>3* 2>1 4>4* 7 8x 7', 'Bank around the drum', [0, 5, 'portal', -4]],
    ['Chopsticks', 'friend', '8>6 8>4* 8>6 8>4* 9 6 6x* 3', 'Left hand, right hand'],
    ['Pinball', 'gems', '8x>6x>3* 2x 1>4x>7* 7x 8x 9x 8>9* 6', 'A table full of bumpers'],
    ['Pitch Bend', 'all', '9>8=* 77 4>1=* 2 36 6* 3>2 1 4', 'The bumper winds a spring'],
    ['Doorbell', 'friend', '7@8>6* 99 6>3@6 2 1x1* 4 1>2* 3 6 9', 'A chime on the far side'],
    ['Gong Show', 'relay', '88a 7>4*1@a 8>9*6@a 3>2*1@a 66x6', 'A chord in three directions'],
    ['Rimshot', 'flag', '8x 8>9= 6x* 6 3>2~ 2x 11* 4 7!4x 1 2>3* 6', 'Tap the outside edge', [1, 7, 'fan', -3.5]],
    ['Octave', 'gems', '8>9 6>3* 2>1 4>4 7>8* 8>9 9>8 7>4* 44', 'Ring eight brass bells'],
    ['Swing Time', 'all', '78! 9>6~* 6x 9 8! 7>4~* 4x7 8! 9>6~* 6x 33', 'Pendulum on ice'],
    ['Curtain Call', 'friend', '8^7 7!8+ 9>6* 63 2x 1>4v1* 2 3 6!9 8>9* 6 3x', 'A flying offbeat'],
    ['Carillon', 'all', '89 6>3>2* 1x 4 4~ 4 1v2>3* 36! 9 8 9>6^3>2* 1x 4', 'The bell tower goes wild'],
  ],
  // Starwell. The two stars in Binary share their own satellite loops.
  // The last well in the sequence returns to the other star, crossing paths.
  [
    ['Event Horizon', 'gems', '8*@6@9^7*>4* 1 2', 'A wormhole inside a wormhole'],
    ['Double Take', 'friend', '8a 8+9+*6@a 4 4! 1* 2 3* 6x', 'The road folds in half'],
    ['Orbit', 'relay', 'a 8= * 6@a 6= * 2@a 22x*144', 'Bounce into orbit'],
    ['Sideways', 'flag', '8@6~* 7x8 9@6~* 6 3 2@6~* 2 1', 'Skip a whole galaxy', [0, 5, 'bank', 4]],
    ['Binary', 'gems', 'a 7 4* 1@a 8@8b 7 8* 9@b 66 3* 2', 'Two stars, four worlds'],
    ['Echo Chamber', 'all', '7x 8@9=! 9*6 3x 2@3=! 1*4 77 4x 1@1= 1* 2', 'Entry aim survives the jump'],
    ['Red Shift', 'friend', '88+ 9A6 6* 3-3- 2@1v4* 1 4 77 8@7* 99', 'The glow below the summit'],
    ['Dark Matter', 'flag', '7~ 88 9A9* 6 3>2 1 2* 3@6 99 8x* 7 4', 'A sliver of purple', [2, 9, 'portal', 4]],
    ['Four Seasons', 'relay', 'a 8~* 9@a 6! 3x6*@a 2>1*4@a 4= 7 89', 'Ice, honey, brass, spring'],
    ['Cosmic Rays', 'all', '9@8>6* 3 22 1v4 4@1~* 7 8 7! 4 1>2@3* 6 9 8', 'Ricochet between wells'],
    ['Gravity Shift', 'gems', '8A9 9+ 6 3@2v1* 1 4>7 7^4* 4 1 2@3^2* 3 69x', 'Fall out of the sky'],
    ['Parallel Lives', 'all', '78a 8>9= * 69@a 4@4b 7~ 8! 78* 9@b 11 2^3>6* 69', 'Two worlds, one slingshot'],
  ],
  // Honeyfen. Hitting a small wax island shrinks the next throw.
  // Release from the edge of the wax or turn a brake into a launch.
  [
    ['Jam Sandwich', 'gems', '8~! 6*>9*^6* 3 2', 'Skate straight into jam'],
    ['Bee Line', 'flag', '8!8!8!8!* 9 6!6!6!6* 3 2!2!2!2* 1', 'Sticky on three sides', [0, 5, 'fan', 3.5]],
    ['Waggle Dance', 'relay', '78! 9!6*>3! 2 3!6*>9! 8 9!6* 33', 'Turn on a honey drop'],
    ['Honey Trapdoor', 'friend', '7! 4@7~! 8* 9 6 3! 2@6~! 3*2 11* 2', 'Sticky at both ends'],
    ['Flypaper', 'all', '8^6! 3^2!* 1^4! 7* 4 1 2! 3A6* 3x 1', 'Catch a falling sprout'],
    ['Sugar Cubes', 'gems', '98 7x! 4x! 1x* 1! 4x! 7x! 8x* 9!6x! 9x 8* 7', 'Just one square to spare'],
    ['Waffle Iron', 'friend', '88! 6 2! 2 6! 8* 8! 6 2! 2* 6! 8 8! 6* 3', 'Hot rows of syrup'],
    ['Royal Seal', 'flag', '7= 8 9x! 6*6 3=~ 2!1 4* 11 2!3 6x* 9', 'Spring the sticky lock', [0, 6, 'portal', 4]],
    ['Hex Appeal', 'all', '99! 6!6 3>2* 11!4!4* 7 78 7 4! 1>2* 3x 6', 'Run the honeycomb'],
    ['Nectar Raid', 'relay', '88a 9! 6x6*3@a 7!4x4*7@a 8!8 9^8* 7 44', 'Empty three hives'],
    ['Toffee Pull', 'gems', '7!4= * 7 8!9 6~! 6= * 9 8!7 4x 4= * 7 88', 'Little pull, big bounce'],
    ['Sting Operation', 'all', '8x! 9A6~* 66x 3! 2>1= 1!4x* 7 4! 1@2~! 1 2 3>6* 6x9', 'The hive bites back'],
  ],
  // Tidegarden. Breakwaters, crescent sandbars and crisscrossing ferry
  // lanes. The longest jumps are only safe on the fly.
  [
    ['Skipping Stones', 'gems', '8=*~ 99 6* 3~x* 2', 'Outrun the ripples'],
    ['Sliding Doors', 'flag', '8@9~* 6 3 2 1~* 11 4 7x* 7', 'Choose a ferry', [0, 4, 'portal', 3.5]],
    ['Tug of War', 'friend', '8>6=* 8 7 4>4=* 7 8 9>6* 6 3', 'Opposing currents'],
    ['Floodgate', 'all', '9x 9! 8^6* 6 3v2~* 1 4x 4x 1 2@3* 6', 'Race down the spillway'],
    ['Tide Pools', 'relay', '88a 4! 4 1*1@a 8v9~* 6@a 6~* 3 2 1', 'A visit to every pool'],
    ['Sandcastle', 'gems', '8+8+ 6! 2-* 6>9 8+6! 2-* 6>9 8+ 6 2-* 33', 'Ride the battlements'],
    ['Loose Cannon', 'friend', '7A8>6=* 6x 32 1! 2>3* 6 9 8 9x8* 7v4', 'A very long broadside'],
    ['Water Clock', 'flag', '8! 9^6 6x6* 3x 2~ 11 4* 7! 4 1@1 2 3* 6', 'Find the hidden drain', [3, 8, 'bank', 4.25]],
    ['Rising Swell', 'all', '7- 8^9* 9- 6v3 3! 6 9A8* 87 4v7 4x 1* 22', 'Crest after crest'],
    ['Waterwheel', 'relay', 'a 8>6~* 3@a 6>2~* 1@a 2>4~* 7@a 4~ 78', 'Spin every paddle'],
    ['Low Tide', 'gems', '8!9 6@6 9v8~* 87 4! 1 4= 1x 22* 3@1~* 4 7x', 'Slide between sandbars'],
    ['Maelstrom', 'all', '8= 9^6 6>3* 3 22! 1x 4v4* 7 89x 6@9~ 8 7>4* 41', 'Into the whirlpool'],
  ],
  // Night Market. Parcel routes return to the square, change tracks in
  // midflight, or slip right past the long way round.
  [
    ['Express Post', 'relay', '8*@6>9*^8* 7 4', 'Three parcels, one stamp'],
    ['Night Bus', 'flag', '89 6~ 3* 2x 1 2@3 66* 98 7* 4', 'The last bus is a shortcut', [0, 5, 'fan', 4]],
    ['Street Food', 'friend', '8a 7!7*4@a 8!8*9@a 69x6* 3', 'Side orders of honey'],
    ['Bottle Rocket', 'gems', '7=^6* 98 7v4* 1x 4!7= 8* 9x', 'Up over the rooftops'],
    ['Neon Signs', 'relay', '88* 3>6 2* 6x 8>9 6* 3>2 33', 'Trace a crooked neon N'],
    ['Wrong Address', 'all', '9^6 3x3* 2a 6x 6 9*@a 4 1>2 3@6* 6x 8', 'Return it to the sender'],
    ['Market Crash', 'friend', '88>6~ 3 2x* 1~ 44! 1*2 3>6~ 9 8* 9x', 'Two icy hairpins'],
    ['Back Alley', 'flag', '78~ 9 6! 6x* 3A2 2-1- 4!* 1 23 6x* 6@9 8', 'Slip down the side street', [0, 5, 'portal', 3.75]],
    ['Shutter Speed', 'gems', '9 8x 9@6>3* 2! 1 4x 1@2>3* 6!9 6x 9@8>9* 9 6', 'Three disappearing corners'],
    ['Lantern Maze', 'relay', '8+a 9x 6 3! 2*1@a 7x 4 1! 2* 1@a 8A8* 9x 66', 'Light both sides of town'],
    ['Fireworks', 'all', '77 8=^9* 6 3! 6x 9^8=* 77 4! 7 8x 9A6=* 32', 'Three volleys over town'],
    ['After Hours', 'relay', '8~ 9 6x 3>2^1* 4! 1 2x 3= 6* 9@9~ 8 78x 9>6>3* 3', 'Deliveries after midnight'],
  ],
  // Ash Crater. Scorch the edges of the landing, melt the centre,
  // then ask for the same shot from high above a second caldera.
  [
    ['Flash Fry', 'gems', '8x*>9x*^6x*= 3x 2', 'Thread three burning gates'],
    ['Cinder Cone', 'friend', '7+8+x 9A6* 3-2-1-* 41x 2* 3', 'Up fast, down faster'],
    ['Black Diamond', 'flag', '88x 9A9 6x* 3 22x 1v4* 1 2 3* 66', 'The dangerous diagonal', [1, 7, 'fan', -4.4]],
    ['Magma Tubes', 'all', '8@6= 9* 6! 3x 2@3~* 1 4 7x 4@1>2* 2x', 'Beneath the lava lake'],
    ['Third Degree', 'relay', '9x>8x= * 6! 3 2x>2x=* 1 4 7x>4x=* 8 9', 'Three banks in the fire'],
    ['Kiln Mitts', 'gems', '8x! 9x! 6x! 3x* 2 36 9x! 8x! 7x! 4x* 7 8A9* 6', 'Wax against the flames'],
    ['Scorch Marks', 'friend', '7~x* 8 9x 6~x 33 2@3>6* 6 9! 8x 7~x* 4 9', 'Skate down a chimney'],
    ['Blast Radius', 'flag', '8x 88x 9 6= * 3! 2x 1 4v1* 2x 3! 6 9>6* 6x', 'Leap the blast zone', [0, 4, 'bank', 4]],
    ['Solar Flare', 'all', '88a 7x 4= * 1@a 8x 9A8* 6@a 6x 3>6* 6 33x', 'A star with burning arms'],
    ['Ash Fall', 'relay', '8A9 9A6 6!* 3v2~ 1x 2v3~* 6 9x 8! 9+6+* 3-2x', 'The longest drop'],
    ['Pyroclastic', 'gems', '77x 8^9=* 6!3 2x 1>4 4* 1v2 3x 6~ 9 6@9= * 3x 2', 'Catch a wave of cinders'],
    ['Meltdown', 'all', '8x 9! 6>3=^2* 1x 4 7x 4! 1v2~* 33 66x 9 8x 9A6>3* 3x', 'Everything catches fire'],
  ],
  // The Last Orchard. Each path makes an earlier rule collide with a
  // second one. The last course is a victory lap through all seven pads.
  [
    ['Pip Machine', 'relay', '8*>9^6*@3>2*~ 1x 4', 'A five-piece seed machine'],
    ['Quick Pick', 'flag', '78 9= 6x* 3!2 1 4v2* 23 6x 9* 6', 'Steal an extra apple', [1, 6, 'fan', -3.5]],
    ['In the Round', 'friend', 'a 7>8x* 9@a 9>6x* 3@a 1v4x* 4 7', 'All roads lead to the seed'],
    ['Pollen Count', 'all', '8~! 9>6=* 6 3x 2! 3>6~* 9 8! 7A7* 4 7x', 'Take pollen on the wind'],
    ['Apple Press', 'gems', '7! 8x 9@6~! 6x* 3 2 1>4x* 1! 2 3 6>9= * 6', 'Squeeze, launch, repeat'],
    ['Out on a Limb', 'relay', '88a 4 7^4* 1@a 8 9A8* 7@a 6 3v6* 3x 2', 'Pick all three branches'],
    ['Root Canal', 'flag', '9x 8 7@8 4= * 1 2! 1 4x 7A8* 89 6* 3 2x', 'One root runs much deeper', [0, 6, 'portal', -3]],
    ['Tree Rings', 'friend', '88 9>6* 33 2! 1x 4v1* 2 33 6>9 8x* 9 6', 'Grow another ring'],
    ['Crossbreed', 'all', '7~ 8=^6~* 6 3 2x 1>1=! 1* 4x 1!2 3^2@3* 6x 9', 'An impossible hybrid'],
    ['Fruit Salad', 'gems', '8A9 9x 6!3 2~* 3>6@9= 9 8x* 7! 4 7v4 4 1 2>3~* 33', 'Seven flavours in a bowl'],
    ['Bloom Again', 'relay', '8xa 4x 7= * 8@a 8@8b 9A6* 3@b 8 7^8* 7 4x 11', 'A flower inside a flower'],
    ['World Tour', 'all', '8x>9^6~* 63 2! 1= 4x 7 4v1* 2x 3! 6@6 6 3 2x 3>6^9>8=^7~* 8 9', 'A six-pad grand finale'],
  ],
];
