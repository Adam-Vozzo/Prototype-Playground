// Metres. d is the distance down the city (-Z). A roof is a prism sheared
// along the block. The route, facade builder and contact solver share its edges.
export interface Slab {
  start: number;
  end: number;
  x: number;
  y: number;
  dx: number;
  dy: number;
  width: number;
  step: boolean;
  service?: boolean;
}
export interface Wall {
  start: number;
  lip: number;
  end: number;
  x: number;
  side: number;
  y: number;
}
// A flared entry catches a runner grazing the very edge of the roof.
// End it slightly proud of the wall so the capsule clears its front corner.
export function wallEntry(w: Wall) {
  return {
    x: w.x - 1.82 * w.side,
    y: w.y + 5,
    d: w.start - 3.2,
    width: 2,
    depth: 3.2,
    height: 160,
    dx: 0.288 * w.side,
  };
}
type District = 'intake' | 'arcade' | 'wall' | 'atrium' | 'roofs' | 'outfall';
export const districts: { kind: District; start: number; end: number; side: number }[] = [];
export const slabs: Slab[] = [],
  hurdles: Slab[] = [],
  lips: Slab[] = [];
export const walls: Wall[] = [],
  gates: number[] = [],
  shutters: number[] = [];
// A seed fixes the district plan. A course style changes the physical
// dimensions without changing controller tuning or putting a time gate on a route.
// Blocks are interleaved with the existing districts. Their ground line
// crosses two back lanes. An upper passage cuts diagonally between them.
export interface Yard {
  first: Slab;
  last: Slab;
  side: number;
  reach: number;
  halfLane: number;
  late: boolean;
  portal: number;
  cross: number;
}
export const yards: Yard[] = [];
export const layouts = ['City', 'Flow', 'Switchbacks'] as const;
export type Layout = (typeof layouts)[number];
export let layout: Layout = 'City';
export function layoutFor(name: string | null) {
  return layouts.find((l) => l === name) ?? layouts[0];
}
export let finish = 0,
  seed = 1;
export const shutterDepth = 2.2,
  clearance = 1.18;
export const height = (s: Slab, d: number) => s.y + s.dy * (d - s.start);
export const center = (s: Slab, d: number) => s.x + s.dx * (d - s.start);

export function randomSource(state: number) {
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), state | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// The planning pass works in whole places, ahead of any geometry. Never burn
// this random stream on decoration or one more window will reroute a seed.
type Stop = Exclude<District, 'outfall'> | 'yard' | 'fork' | 'station';
export interface Fork {
  entry: Slab;
  run: Slab;
  middle: Slab;
  back: Slab;
  exit: Slab;
  side: number;
  shortcut: Slab[];
}
export const forks: Fork[] = [];
export interface Station {
  ramp: Slab;
  floor: Slab;
  turn: Slab;
  returnRun: Slab;
  exit: Slab;
  side: number;
}
export const stations: Station[] = [];
export let hasIntake = true;
export const destinations = {
  spillway: 'Spillway',
  pier: 'Ferry pier',
  locks: 'Tidal locks',
  garden: 'Sea garden',
};
export type Finale = keyof typeof destinations;
export let finale: Finale = 'spillway';

export function finaleFor(n: number, style: Layout): Finale {
  if (n === 1 && style === 'City') return 'spillway';
  const draw = randomSource(
    n ^ (style === 'Flow' ? 0x72ef47 : style === 'Switchbacks' ? 0x332761 : 0xada779),
  )();
  return (Object.keys(destinations) as Finale[])[Math.floor(draw * 4)];
}
export function itinerary(n: number, style: Layout) {
  const lesson = n === 1 && style === 'City';
  const dice = randomSource(
    n ^ (style === 'Flow' ? 0x88dfcc2 : style === 'Switchbacks' ? 0xb27af31 : 0xb471c37),
  );
  function pick<T>(choices: readonly T[]) {
    return choices[Math.floor(dice() * choices.length)];
  }
  // Resolve three independent biases. Sharing a sea level means a compact
  // route can fall much faster than a long, winding one.
  const pitch = dice(),
    turns = dice(),
    moves = dice();
  const grade = style === 'Flow' ? 0.35 + pitch * 0.65 : pitch;
  const bend =
    style === 'Flow'
      ? 1.22 + turns * 0.75
      : style === 'Switchbacks'
        ? 2.02 + turns * 0.43
        : 1.35 + turns * 1.08;
  const density = style === 'Switchbacks' ? 0.5 + moves * 0.5 : style === 'Flow' ? 0.65 * moves : moves;
  if (lesson)
    return {
      lesson,
      bend: 2.2,
      density: 0.5,
      grade: 0.5,
      order: ['intake', 'yard', 'arcade', 'wall', 'atrium', 'roofs', 'wall', 'yard'] as Stop[],
    };
  const first: Stop = pick(['intake', 'yard', 'roofs', 'arcade', 'atrium', 'wall', 'fork'] as const);
  const order: Stop[] = [first];
  // Cover the three signature crossings. Build the rest from the controls
  // the run favours, allowing a second wall or courtyard but no direct repeats.
  const bag: Stop[] = (['arcade', 'wall', 'roofs', 'yard'] as Stop[]).filter((k) => k !== first);
  if (first !== 'fork' && dice() < 0.77) bag.push('fork');
  if (first !== 'atrium' && dice() < 0.75) bag.push('atrium');
  if (dice() < (style === 'Switchbacks' ? 0.78 : style === 'Flow' ? 0.12 : 0.28 + 0.43 * turns))
    bag.push('yard');
  const target = 6 + Number(grade < 0.72) + Number(grade < 0.32);
  const pool: Stop[] =
    density < 0.33
      ? ['atrium', 'roofs', 'atrium', 'fork', 'arcade']
      : density < 0.67
        ? ['wall', 'roofs', 'arcade', 'atrium', 'fork']
        : ['wall', 'wall', 'arcade', 'roofs', 'wall', 'atrium'];
  while (bag.filter((k) => k !== 'yard').length + Number(first !== 'yard') < target) {
    const choice = pick(
      pool.filter(
        (kind) =>
          bag.filter((k) => k === kind).length + Number(first === kind) <
          (kind === 'fork' ? 1 : kind === 'wall' ? 3 : 2),
      ),
    );
    bag.push(choice);
  }
  // Prefer kinds with more copies left. Avoid a matched pair at the end
  // by leaving space for each remaining copy before spending a single.
  while (bag.length) {
    const candidates = bag.filter((k) => k !== order.at(-1));
    const forced = candidates.find((k) => bag.filter((t) => t === k).length * 2 > bag.length);
    const next = forced ?? pick(candidates);
    order.push(next);
    bag.splice(bag.indexOf(next), 1);
  }
  // A station can take the place of a repeated district, or of an atrium.
  // It has its own random stream to keep nearby blocks stable.
  const station = randomSource(n ^ (style === 'Flow' ? 268951 : style === 'City' ? 817732 : 91389));
  if (station() < 0.78) {
    const slots = order
      .map((kind, i) =>
        kind === 'atrium' || (kind !== 'yard' && order.lastIndexOf(kind) !== order.indexOf(kind)) ? i : -1,
      )
      .filter((i) => i >= 0);
    if (slots.length) order[slots[Math.floor(station() * slots.length)]] = 'station';
  }
  return { lesson, bend, density, grade, order };
}

// The first sightline and opening actions must change on every button press.
// Explicitly entering a seed always bypasses this choice and reproduces it.
export function nextCourse(style: Layout, roll = Math.random()) {
  const previous = itinerary(seed, layout);
  const first = 1 + (Math.floor(roll * 1000000) % 1000000);
  let fallback = 0;
  for (let i = 0; i < 128; i++) {
    const n = 1 + ((first - 1 + 7919 * i) % 1000000);
    const next = itinerary(n, style);
    if (
      next.order[0] === previous.order[0] ||
      next.order[1] === previous.order[1] ||
      finaleFor(n, style) === finale
    )
      continue;
    fallback ||= n;
    if (
      Math.abs(next.grade - previous.grade) > 0.32 ||
      Math.abs(next.bend - previous.bend) > 0.41 ||
      Math.abs(next.density - previous.density) > 0.35
    )
      return n;
  }
  return fallback || first;
}

// Generate a continuous chain of districts. Each ends on a recovery roof
// with enough runway to set up either exit of the following district.
export function generate(courseSeed: number, style: Layout = layouts[0]) {
  layout = style;
  const fast = layout === 'Flow',
    technical = layout === 'Switchbacks';
  seed = courseSeed >>> 0;
  finale = finaleFor(seed, style);
  const { order, lesson, density, bend, grade } = itinerary(seed, style);
  const shape = randomSource(seed ^ 0xd5123);
  const alley = (length: number) =>
    lesson ? length : 3.16 + 0.85 * grade + (fast ? 0.62 : 0.12) + shape() * 1.06;
  const span = (length: number, run: number) => Math.min(run * 1.03, bend * length);
  const rng = randomSource(seed);
  const int = (min: number, max: number) => min + Math.floor(rng() * (1 + max - min));
  hasIntake = order[0] === 'intake';
  for (const list of [slabs, gates, walls, shutters, hurdles, lips, districts, yards, forks, stations])
    list.length = 0;
  let x = 0,
    y = 0,
    d = -8;
  function roof(length: number, shift: number, drop: number, width: number) {
    const s: Slab = {
      start: d,
      end: d + length,
      x,
      y,
      width,
      dx: shift / length,
      dy: -drop / length,
      step: false,
    };
    slabs.push(s);
    x += shift;
    y -= drop;
    d += length;
    return s;
  }
  function gap(length: number, drop: number) {
    lips.push(slabs[slabs.length - 1]);
    d += length;
    y -= drop;
  }
  function vent(s: Slab, start: number, offset: number, w: number, rise: number, length: number) {
    hurdles.push({
      ...s,
      start,
      end: start + length,
      x: center(s, start) + offset,
      y: height(s, start) + rise,
      width: w,
    });
  }
  function district(kind: District, start: number, side: number) {
    districts.push({ kind, start, end: d, side });
  }

  // The two halves of the intake wrap around a central surge chamber.
  gates.push(0);
  roof(11, 0, 0, 12);
  if (hasIntake) {
    roof(15, 0, 5, 12);
    roof(5, 0, 1.1, 12);
    gap(4, 1.1);
    gates.push(d + 7);
    roof(15, 0, 4.1, 14);
    shutters.push(d + 5);
    roof(14, 0, 1.8, 11);
    roof(8, 0, 3, 11);
    gap(4.4, 1.4);
    roof(17, 0, 5.5, 15);
    district('intake', -8, 1);
  }
  const blocks = randomSource(seed ^ 0x7ff42ad1);
  const entrance = blocks() < 0.5 ? -1 : 1;
  function serviceBlock(late: boolean) {
    const reach =
      (fast ? 9 : technical ? 14 : lesson ? 11 : 9 + Math.round((bend - 1.35) * 4)) + Math.floor(blocks() * 3);
    const halfLane = fast ? 3.4 : technical ? 2.05 : lesson ? 2.55 : 3.05 - density * 0.85;
    const length = 49 + Math.floor(blocks() * 7),
      side = late ? -entrance : entrance;
    const width = (reach + halfLane) * 2;
    gates.push(d + 3);
    const first = roof(length - 19, 0, 0, width);
    const span = (fast ? 4.08 : 3.36) + blocks() * 0.46;
    gap(span, 1.25);
    const last = roof(19 - span, 0, 0, width);
    first.service = last.service = true;
    const portal = late ? 8 + blocks() * 2 : 10.4 + blocks() * 1.6;
    const cross = late ? 1 + blocks() * 1.6 : -1 - blocks() * 1.8;
    yards.push({ first, last, side, reach, halfLane, late, portal, cross });
  }
  // A straight service alley in the lee of a machine hall cuts two corners
  // off the delivery ramp. The centre of each road is a separate building.
  function fork(side: number) {
    gates.push(d + 3);
    const entry = roof(11, 0, 1.8, 18);
    x += side * 4.5;
    const swing = side * (12.8 + (bend - 1) * 2.4 + shape() * 1.5);
    const leg = int(19, 23);
    const run = roof(leg, swing, 6.9, 9);
    shutters.push(d + 6);
    const middle = roof(int(18, 24), 0, 3.3, 9);
    const back = roof(leg, -swing, 5.2, 9);
    x = entry.x;
    const exit = roof(11, 0, 2.1, 18);
    forks.push({ entry, run, middle, back, exit, side, shortcut: [] });
  }

  let wallCount = 0;
  // The teaching route has an authored keyboard line. These dimensions
  // also keep its camera regressions and existing time records comparable.
  for (const kind of order) {
    if (kind === 'intake') continue;
    if (kind === 'yard') {
      serviceBlock(yards.length > 0);
      continue;
    }
    const begin = d;
    const side = lesson
      ? kind === 'arcade' || (kind === 'wall' && !wallCount)
        ? 1
        : -1
      : Math.abs(x) > 13
        ? -Math.sign(x)
        : rng() < 0.5
          ? -1
          : 1;
    if (kind === 'fork') {
      fork(side);
      continue;
    }
    gates.push(d + 3);
    if (kind === 'station') {
      // The descent enters a cross-building at basement level. Above it
      // the sunlit concourse carries a second route straight over the loop.
      const length = int(14, 17);
      const swing = side * Math.min(length, 10 + 2.7 * (bend - 1) + 2 * shape());
      const ramp = roof(16, 0, 6.2, 14);
      const floor = roof(int(16, 20), 0, 0, 15);
      const turn = roof(length, swing, 3.7, 12);
      gap(3.4 + shape() * 0.84, 1.45);
      const returnRun = roof(int(18, 21), -swing, 4.6, 13);
      const exit = roof(11, 0, 2.3, 14);
      stations.push({ ramp, floor, turn, returnRun, exit, side });
      continue;
    }
    if (kind === 'arcade') {
      const s = roof(lesson ? 27 : int(23, 29), 0, 3, 13);
      vent(s, begin + 12, side * 1.2, 8.6, 1.8, 4.8);
      const length = lesson ? 15 : int(14, 22);
      roof(length, side * span(lesson ? 5 : int(4, 7), length), 5.2, 11);
      gap(alley(4.15), 1.6);
      roof(13, 0, 3.3, 13);
    } else if (kind === 'wall') {
      wallCount++;
      const entry = lesson ? (wallCount === 1 ? 28 : 26) : int(24, 30) + (fast ? 4 : 0);
      if (lesson ? wallCount === 2 : shape() < 0.08 + density * 0.8) shutters.push(d + 8);
      roof(entry, 0, 5, 10);
      const crossing = lesson ? 15 : int(15, 16) + (fast ? 0.75 : 0);
      const wall: Wall = { start: d - 8, lip: d, end: d + crossing - 1.5, x: x - side * 5, side, y };
      walls.push(wall);
      gap(crossing, 5.9);
      // Across the maintenance court, the roof of the pump room is the
      // forgiving line. A kick takes the shorter line against the facade.
      slabs.push({
        start: wall.lip + 4.25,
        end: d - 4.25,
        x: x + side * 2.5,
        y: wall.y - 2.55,
        dx: 0,
        dy: -0.12,
        width: 5.7,
        step: true,
      });
      roof(14, 0, 3.1, 13);
      roof(16, side * span(lesson ? (wallCount === 1 ? 7 : 6) : int(4, 7), 16), 5.4, 12);
    } else if (kind === 'atrium') {
      const turn = side * span(lesson ? 6 : int(5, 8), 17);
      roof(17, turn, 5, 12);
      const s = roof(lesson ? 24 : int(22, 28), 0, 3.8, 11);
      shutters.push(s.start + 5);
      gap(alley(4.65), 1.9);
      roof(17, -turn * 0.65, 4.6, 12);
    } else {
      const run = lesson ? 18 : int(16, 22) + (fast ? 3 : 0);
      const delta = side * span(lesson ? 4 : int(4, 7), Math.min(run, 18));
      roof(run, delta, fast ? 7.8 : 5.6, 12);
      gap(alley(4), 1.1);
      const ledge = roof(lesson ? 15 : int(14, 19) + (fast ? 4 : 0), 0, 2.5, 9);
      if (!lesson && shape() < density * 0.85 + 0.1)
        vent(ledge, ledge.start + (technical ? 6.2 : 5), -side * 2.5, 3.6, 1.18, 3);
      gap(alley(4.25), 1.4);
      roof(18, -delta, 5.7, 12);
    }
    district(kind, begin, side);
  }

  // End every seed at sea level. Distribute extra descent over all of the
  // long roofs, leaving launch and landing heights at each lip unchanged.
  const start = d;
  gates.push(d + 3);
  // Reserve a separate channel for the coast. A longer finish must never
  // reroll an earlier grade, and exactly 17.8 m of descent remain in each case.
  const tide = randomSource(seed ^ 0x79b81f);
  const coastSide = Math.abs(x) > 6 ? Math.sign(x) : tide() < 0.5 ? -1 : 1;
  const arc = coastSide * (9 + tide() * 3 + bend);
  if (finale === 'pier') {
    // Keep a slide through the boathouse, flick across the slipway, carry
    // the resulting speed all the way to the ferry. No compulsory airtime.
    roof(25 + tide() * 5, arc - x, 8.8, 13);
    shutters.push(d + 5.5);
    roof(15, 0, 2.2, 11);
    roof(19 + tide() * 4, -x, 6.8, 13);
  } else if (finale === 'locks') {
    // Three successive channels. The middle crossing turns across the
    // current, then a short flat roof lets you chain the last takeoff.
    roof(27, arc - x, 5.7, 13);
    gap(3.55 + tide(), 1.45);
    roof(15 + tide() * 2, -arc * 0.75, 3.15, 9.5);
    gap(3.5 + tide(), 1.3);
    roof(13 + tide() * 3, -x, 2.6, 10.5);
    gap(3.6 + tide(), 1.4);
    roof(12, 0, 2.2, 15);
  } else if (finale === 'garden') {
    // Cross the valley twice, cutting inside the planted corners. The
    // second turn is a choice of a direct vault or a longer outside lane.
    roof(26 + tide() * 3, arc - x, 5.8, 14);
    const nursery = roof(19 + tide() * 4, 0, 2.7, 16);
    vent(nursery, nursery.start + 8, -coastSide * 1.3, 8.6, 1.8, 4.8);
    roof(21, -arc * 1.32, 4.45, 14);
    gap(3.5 + tide(), 1.45);
    roof(17, -x, 3.4, 12);
  } else {
    roof(23, -x * 0.48, 6, 14);
    shutters.push(d + 6);
    roof(18, 0, 3.8, 12);
    gap(alley(4.45), 1.5);
    roof(20, -x, 6.5, 16);
  }
  gates.push(d - 8);
  finish = d + 14;
  roof(33, 0, 0, 21);
  district('outfall', start, finale === 'spillway' ? 1 : coastSide);
  const adjustable = slabs.filter(
    (s) =>
      s.start >= (hasIntake ? districts[0].end : 3) &&
      s.start < start &&
      !s.service &&
      !stations.some((z) => s === z.ramp || s === z.floor || s === z.turn || s === z.returnRun) &&
      !s.step &&
      !hurdles.some((h) => h.start >= s.start && h.start < s.end) &&
      !shutters.some((g) => g >= s.start && g < s.end) &&
      !walls.some((w) => w.lip === s.end),
  );
  // Fall faster in some blocks and ease off for others. Solve the residual
  // over eligible roofs only. Preserve flat yards, all launch drops, the
  // tested wall approaches and each machined gate's bearing angle.
  const required = 124 + y;
  const schedule = adjustable.map((s) => ({
    s,
    length: s.end - s.start,
    bias: lesson ? 0 : (shape() - 0.5) * (0.14 + 0.21 * grade),
  }));
  const gradeChange = ({ s, bias }: (typeof schedule)[number], offset: number) =>
    lesson ? offset : Math.max(0.055 + s.dy, Math.min(0.49 + s.dy, offset + bias));
  let lo = -0.8,
    hi = 0.8;
  for (let n = 0; n < 36; n++) {
    const trial = (lo + hi) / 2;
    if (schedule.reduce((sum, r) => sum + gradeChange(r, trial) * r.length, 0) < required) lo = trial;
    else hi = trial;
  }
  const offset = lesson ? required / schedule.reduce((sum, r) => sum + r.length, 0) : (lo + hi) / 2;
  let accumulated = 0,
    index = 0;
  for (const s of slabs) {
    s.y -= accumulated;
    const r = schedule[index];
    if (r?.s === s) {
      const delta = gradeChange(r, offset);
      s.dy -= delta;
      accumulated += delta * r.length;
      index++;
    }
  }
  for (const f of forks) {
    const { entry, run, middle, back, side } = f;
    const startX = entry.x - side * 4.5;
    const lane = startX - side * (4.7 + 2.7 * shape());
    const gap = 3.15 + 0.95 * density;
    function deck(s: Slab, a: number, b: number, x: number, endX: number, width: number) {
      f.shortcut.push({
        start: a,
        end: b,
        x,
        y: height(s, a),
        dx: (endX - x) / (b - a),
        dy: s.dy,
        width,
        step: false,
      });
    }
    deck(run, run.start, run.end - gap, startX, lane, 9);
    deck(middle, middle.start, middle.end, lane, lane, fast ? 8 : 6.6);
    deck(back, back.start + gap, back.end, lane, startX, 9);
  }
  for (const wall of walls) wall.y = height(track(wall.lip), wall.lip);
  for (const h of hurdles) {
    const s = track(h.start);
    h.y = height(s, h.start) + (h.width > 5 ? 1.8 : 1.18);
  }
}
export function track(d: number) {
  let best = slabs[0],
    distance = Infinity;
  for (const s of slabs) {
    if (s.step) continue;
    const gap = Math.max(0, s.start - d, d - s.end);
    if (gap < distance) {
      best = s;
      distance = gap;
    }
    if (!distance) break;
  }
  return best;
}
export function support(x: number, d: number) {
  const matches = (s: Slab) =>
    d >= s.start - 0.16 && d <= s.end + 0.16 && Math.abs(x - center(s, d)) <= s.width / 2 + 0.12;
  return slabs.find(matches) ?? forks.find((f) => d >= f.run.start && d <= f.back.end)?.shortcut.find(matches);
}

generate(1);
