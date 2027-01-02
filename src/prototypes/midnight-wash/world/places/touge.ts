import type { Leg } from '../../core/leg';
import { Rng, lerp, smooth } from '../../core/rng';
import { K } from '../../paint/mesher';
import { LEAF } from '../../paint/surfaces/nature-atlas';
import type { ChunkCtx, Dresser } from '../chunk';
import { hillSide, verge, wallHeight } from '../road/layout';
import { FALL, Ground, SPLIT, layGround, lay, type Pad, type Profile } from './touge-ground';
import { turnsOf } from './touge-bends';
import { Clearing, SIGNS } from './touge-clearing';
import { DETAILS, detail, gore, inn, type Detail } from './touge-details';
import { GOLD, RED, afar, festival, hollow, town } from './touge-scenes';
import { FOAM, GREEN, HYDRANGEA, PLUME, above, beyond, broad, card, limb, root, stand, sugi, thicket, tone } from './touge-plants';
import { STONE, TIMBER, VERMILION, block, boulder, face, house, jizo, lantern, put, torii, type Spot } from './touge-props';

type Wood = 'cedar' | 'broad' | 'bamboo' | 'open' | 'arch' | 'maple' | 'view' | 'giants';
/** A stretch that changes the whole picture for a few seconds. Between them the wood is allowed to be dark. */
export type Scene = 'festival' | 'maples' | 'view' | 'fireflies' | 'giants' | 'closed';
type Sight = 'shrine' | 'stream' | 'tea' | 'jizo' | 'inn' | Detail;
/** Something to remember the pass by, beside the road at s. `room` metres either way are kept clear of trees; `ahead`: it stands where a bend points, so the way to it is clear as well. */
interface Feature { kind: Sight; s: number; side: -1 | 1; out: number; h: number; room: number; ahead?: boolean }
interface Plan { hill: -1 | 1; woods: { from: number; to: number; hill: Wood; valley: Wood }[]; pads: Pad[]; sights: Feature[]; scenes: { kind: Scene; from: number; to: number }[] }

const plans = new WeakMap<Leg, Plan>();
/** What stands where on a whole pass, decided once so neighbouring chunks agree. */
export function planOf(leg: Leg): Plan { const it = planning(leg); for (;;) { const r = it.next(); if (r.done) return r.value; } }
/** The same with pauses: it's worked out while you drive, once a leg. */
function* planning(leg: Leg): Generator<void, Plan> {
  let p = plans.get(leg);
  if (p) return p;
  const r = new Rng(leg.spec.seed ^ 0x3a11), hill = hillSide(leg);
  p = { hill, woods: [], pads: [], sights: [], scenes: [] };
  const hills: Wood[] = ['cedar', 'broad', 'arch', 'bamboo', 'cedar'], valleys: Wood[] = ['cedar', 'open', 'broad', 'open', 'bamboo'];
  let a = r.int(0, 4), b = r.int(0, 4);
  for (let s = 0; s < leg.length; ) {
    const len = r.range(100, 190), h = hills[a]!;
    p.woods.push({ from: s, to: s + len, hill: h, valley: h === 'arch' ? 'arch' : valleys[b]! }); s += len; a = (a + r.int(1, 2)) % 5; b = (b + r.int(1, 2)) % 5;
  }
  // Sights sit where the retaining wall is lowest nearby, so they're seen from the car.
  const order: Sight[] = ['jizo', ...r.shuffle<Sight>(['stream', 'shrine', 'tea'])], small = r.shuffle<Sight>([...DETAILS]), scenes = r.shuffle<Scene>(['festival', 'fireflies']);
  const P = p, sight = (kind: Sight, s: number, wall: number, ahead: boolean): void => {
    const side = hill, pad = (out: number, R: number, h: number, soft: number): void => { P.pads.push({ s, side, out, r: R, h, soft }); }, add = (out: number, h: number, room: number): void => { P.sights.push({ kind, s, side, out, h, room, ahead }); };
    if (kind === 'stream') { pad(5.2, 4.4, wall - 0.35, 4); add(5.2, wall + 0.15, 9); }
    else if (kind === 'tea') { pad(ahead ? 10 : 8.6, 9, wall + 0.5, 7); add(ahead ? 11 : 9.4, wall + 0.5, 13); }
    else if (kind === 'shrine' || kind === 'jizo') add(1.4, wall, kind === 'shrine' ? 5 : 3.5);
    else { pad(3, 3.2, wall + 0.1, 3); add(2.9, wall + 0.1, 4.6); }
  };
  yield; const view = yield* overlook(leg, hill); if (view) p.scenes.push(view);
  // ── The chapters: bends with something on the outside, driven at straight on after a hundred metres of nothing but trees.
  const zones: [number, number][] = view ? [[view.from - 100, view.to + 40]] : [], clear = (a: number, b: number): boolean => zones.every(([x, y]) => b < x || a > y) && !leg.spec.tunnels.some(([x, y]) => b > x - 40 && a < y + 40);
  // The tunnel of maples has its place on every pass.
  for (let k = 0, s0 = leg.length * r.range(0.4, 0.65); k < 40; k++) { const s = s0 + (k % 2 ? -1 : 1) * Math.ceil(k / 2) * 30; if (s < (leg.offset ? 560 : 260) || s > leg.length - SIGNS - 125 || !clear(s, s + 135)) continue; P.scenes.push({ kind: 'maples', from: s, to: s + 125 }); zones.push([s - 20, s + 145]); break; }
  const turns = yield* turnsOf(leg, 4, 330, leg.offset ? 640 : 280, leg.length - 260); if (plans.has(leg)) return plans.get(leg)!;
  const big = r.shuffle<Sight>(['tea', 'shrine', 'stream']); const used = new Set<Sight>(); let picked = 0, inns = 0, temples = 0;
  for (const t of turns) {
    if (picked > 3) break; if (!clear(t.s - 150, t.s + 50)) continue;
    if (t.side === hill) {
      if (temples > 2) continue; let at = t.s, low = 1e9; for (let q = t.s - 24; q <= t.s + 24; q += 4) { const w = wallHeight(leg, q); if (w < low) { low = w; at = q; } } if (low > 2.3) continue;
      const kind = big[temples++]!; if (used.has(kind)) continue; used.add(kind); sight(kind, at, low, true);
    } else {
      if (inns > 1) continue; p.pads.push({ s: t.s, side: t.side, out: 10, r: 9.5, h: 0.1, soft: 6 }); p.sights.push({ kind: inns++ ? 'tea' : 'inn', s: t.s, side: t.side, out: inns > 1 ? 11 : 9.4, h: 0.1, room: 13, ahead: true }); if (inns > 1) used.add('tea');
    }
    picked++; zones.push([t.s - 150, t.s + 50]); p.scenes.push({ kind: 'closed', from: t.s - 150, to: t.s - 28 });
  }
  yield; for (const kind of used) if (order.includes(kind)) order.splice(order.indexOf(kind), 1);
  // On a straight, a colonnade of old cedars with the valley behind them.
  for (let s = leg.offset ? 560 : 240, n = 0; s < leg.length - 380 && n < 2; s += 20) {
    let bend = 0; for (let q = s; q < s + 120; q += 10) bend += Math.abs(leg.at(q).curv) * 10;
    if (bend > 0.3 || !clear(s - 20, s + 140)) continue; n++; zones.push([s - 30, s + 150]); p.scenes.push({ kind: 'giants', from: s, to: s + 120 }); s += 700;
  }
  yield;
  // Between the chapters, one thing at a time, eight or ten seconds apart: a sight, a scene, a small lit thing, a scene. Which comes first is luck, but not beside a fork, where the shoulder is still closing in.
  let i = 0, n = leg.offset ? 0 : r.int(0, 1), k = 0;
  for (let s = r.range(170, 260); s < leg.length - 330; s += r.range(200, 290)) {
    yield;
    const z = zones.find(([x, y]) => s > x && s < y); if (z) { s = z[1] - 140; n = 0; continue; }
    if (n++ % 2 && s > (leg.offset ? 480 : 0)) {
      const kind = scenes[k++ % 2]!, len = r.range(100, 130), a = s - 40, b = a + len;
      if (clear(a, b) && (kind !== 'festival' || b < leg.length - SIGNS)) { p.scenes.push({ kind, from: a, to: b }); s += len - 90; continue; } k--;
    }
    let at = s, low = 1e9; for (let q = s - 60; q <= s + 60; q += 5) { const w = wallHeight(leg, q) + Math.abs(leg.at(q).curv) * 30; if (w < low) { low = w; at = q; } }
    if (leg.spec.tunnels.some(([x, y]) => at > x - 50 && at < y + 50)) continue;
    if (!clear(at - 14, at + 14)) { n--; s -= 120; continue; }
    if (wallHeight(leg, at) > 2.1 || p.scenes.some((q) => at > q.from - 25 && at < q.to + 25)) { s -= 120; n--; continue; } // nobody builds a stair on top of a cliff: try again a little further on
    sight(i % 2 ? small[(i++ >> 1) % 3]! : order[(i++ >> 1) % order.length]!, at, wallHeight(leg, at), false);
  }
  plans.set(leg, p);
  return p;
}

/** The best place to see the valley from: a bend turning into the hill, so that straight ahead there's nothing but air. */
function* overlook(leg: Leg, hill: -1 | 1): Generator<void, { kind: Scene; from: number; to: number } | null> {
  const tries: { s: number; k: number }[] = [];
  for (let s = leg.offset ? 520 : 200; s < leg.length - 480; s += 15) {
    const turn = (leg.at(s + 150).heading - leg.at(s + 20).heading) * hill, straight = Math.abs(leg.at(s + 20).heading - leg.at(s - 40).heading);
    // Not on the way up to a crest: the road itself would hide the valley.
    if (turn > 0.3 && leg.at(s + 110).y - leg.at(s).y < 2.5 && !leg.spec.tunnels.some(([x, y]) => s + 220 > x && s - 60 < y)) tries.push({ s, k: Math.min(turn, 0.9) - straight * 0.4 });
  }
  yield; tries.sort((a, b) => b.k - a.k); let last = -1e9, looks = 0;
  for (const { s } of tries) { if (Math.abs(s - last) < 60) continue; last = s; if (++looks > 5) break; yield; const g = new Ground(leg, s, s + 160, () => 0); if (Math.min(...[50, 80, 110, 140].map((d) => g.limit(s + d, -hill as -1 | 1))) > 210) return { kind: 'view', from: s - 40, to: s + 170 }; }
  return null;
}

/** A hill goes on over its top and down the far side, so there's never a cut edge to see from round a bend. */
const RIDGE = [0, 1.2, 2.8, 5, 8, 12, 17, 24, 34, 48, 68, 98, 140, 200, 262];
/** How mountainous it is at s: hills sink towards the ends of a leg, where another kind of place may begin. */
const height = (leg: Leg, s: number): number => smooth(0, 240, s) * smooth(0, 320, leg.length - s);
function profileOf(leg: Leg, hill: -1 | 1): Profile {
  return (side, o, s, x, z) => {
    const e = height(leg, s), n = lay(x * 0.011, z * 0.011), f = lay(x * 0.05 + 40, z * 0.05), far = smooth(4, 40, o), rest = -9 * smooth(0, 60, o);
    if (side === hill) {
      const wall = leg.inTunnel(s) ? 0 : wallHeight(leg, s), up = 0.5 * o * (0.5 + n) + 34 * smooth(10, 120, o) * (0.45 + n) + 30 * smooth(90, 230, o) + (f - 0.5) * 5 * far;
      return wall * Math.exp(-o / 22) + lerp(rest, up, e * (1 - smooth(190, 330, o)) * (leg.from ? smooth(-30, 30 + o * 1.3, s) * (1 - smooth(80, 195, o) * (1 - smooth(500, 1100, s))) : 1)); // after a fork the hill starts as a hill, with a back to it, not a cut slab seen from the road before
    }
    const down = -Math.max(0, o - 1.5) * 0.62 * (0.6 + n * 0.7) * (1 - 0.6 * smooth(20, 140, o)) + (f - 0.5) * 4 * far;
    return lerp(rest, down, e) - 0.25 * smooth(0, 1.4, o);
  };
}

export const dressTouge: Dresser = function* (c: ChunkCtx) {
  // Built in small bites so a frame never waits: count roughly what has been drawn, and pause when it's enough.
  let work = 0; const due = (n: number): boolean => { work += n; if (work < 48) return false; work = 0; return true; };
  const { leg, from, to, rng, solid: m, glows } = c, plan = yield* planning(leg); yield;
  const g = new Ground(leg, from, to, profileOf(leg, plan.hill), plan.pads, 320, { side: plan.hill, top: (s) => (leg.inTunnel(s) ? 0 : wallHeight(leg, s)) });
  const start = (s: number, side: -1 | 1): number => (leg.inTunnel(s) ? 3 : side === plan.hill ? 0.5 : 0.3);
  const wood_ = (s: number): Plan['woods'][number] => plan.woods.find((w) => s < w.to) ?? plan.woods[plan.woods.length - 1]!;
  const scene = (s: number): Scene | undefined => plan.scenes.find((q) => s >= q.from && s < q.to)?.kind;
  /** What grows at s on one side: cedars all along the shoulder between two branches. */
  const wood = (s: number): { hill: Wood; valley: Wood } => { const w = wood_(s), q = scene(s); if (q === 'maples') return { hill: 'maple', valley: 'maple' }; if (q === 'view') return { hill: w.hill === 'arch' ? 'broad' : w.hill, valley: 'view' }; if (q === 'closed') return { hill: Math.floor(s / 60) % 2 ? 'arch' : 'cedar', valley: 'cedar' }; if (q === 'giants') return { hill: w.hill === 'arch' ? 'cedar' : w.hill, valley: 'giants' }; if (q === 'fireflies') return { hill: w.hill === 'arch' ? 'cedar' : w.hill, valley: 'open' }; return g.split && s < SPLIT - 40 && w.valley !== 'arch' ? { hill: w.hill, valley: 'cedar' } : w; };
  const p = [0, 0, 0], half = (s: number): number => leg.at(s).half, hillAt = plan.hill;
  const sights = plan.sights.filter((q) => q.s > from - 40 && q.s < to + 40);
  /** Finds the ground at (s, side, out) if it's ours and roots what comes next there. Leaves the place in p; null if there's no room. */
  const spot = (s: number, side: -1 | 1, out: number, room = 1, clear = 1): number | null => {
    if (s < from || s >= to || out + room > g.limit(s, side) || (leg.inTunnel(s) && out < verge(leg, s, side))) return null;
    for (const q of sights) if (side === q.side && ((out < 26 && Math.abs(q.s - s) < q.room * clear) || (q.ahead && s < q.s && s > q.s - 28 && out < 10 && out > 1.4))) return null;
    const h = g.at(s, side, out, p); root(s, side * (half(s) + out), h, p[1]!); return h;
  };
  /** A rigid frame for things that are built, not grown. */
  const frame = (s: number, side: -1 | 1, out: number): Spot => { const h = g.at(s, side, out, p); root(s, side * (half(s) + out), h, p[1]!); return { x: p[0]!, y: p[1]!, z: p[2]!, heading: leg.at(s).heading, side }; };
  const sides = [-1, 1] as const, wedge = (side: -1 | 1): boolean => c.twin === side && g.limit(to, side) < 7;
  for (const side of sides) if (!wedge(side)) { yield* layGround(m, g, from, to, side, (s) => start(s, side), { color: [0.065, 0.125, 0.085], outs: side === plan.hill ? RIDGE : undefined, fall: side === plan.hill ? FALL : 40 }); yield; }

  /** Lowest a leaf may hang beside s: 6.8 m up wherever it would be over the tarmac. */
  const floorAt = (s: number) => { const f = leg.at(s), C = Math.cos(f.heading), N = Math.sin(f.heading), bend = Math.abs(f.curv); return (x: number, z: number, size: number, y = 1e9): number => { const dx = x - f.x, dz = z - f.z, a = dx * N - dz * C, e = dx * C + dz * N, d = Math.abs(e), over = air.lift(s + a, e - f.curv * a * a * 0.5, size); return over > y + 2 ? Infinity : Math.max(d - size - bend * a * a * 0.5 > f.half + 0.3 ? -1e9 : f.y + 6.8 + Math.abs(f.slope) * 6, over); }; };
  // Before a fork the wood opens up for the signs. Where a tree would stand in front of them, something low grows instead.
  const air = new Clearing(leg), makesWay = (r: Rng, s: number, d: number, w: number): boolean => { if (!air.blocks(s, d, w)) return false; if (!air.blocks(s, d, 1.6, p[1]! - leg.at(s).y + 1.6)) stand(m, p[0]!, p[1]! - 0.3, p[2]!, 1.5, 0.95, r.pick(LEAF.SHRUB), tone(GREEN.shrub, r), r.next(), 0.1); return true; };

  // ── The verge: near things rushing past are what speed looks like.
  const v = rng.fork('verge');
  for (const side of sides) {
    const hill = side === hillAt;
    for (let s = from + v.next(); s < to; s += v.range(0.55, 1.15)) {
      const w = wood(s), kind = hill ? w.hill : w.valley, deep = v.next(), k = v.range(0.75, 1.3), out = 0.1 + k + deep * deep * (hill ? 7 : 4), h = spot(s, side, out, 0.2, 0.55);
      const pick = v.next(), seed = v.next(); if (due(1)) yield;
      if (h === null || air.blocks(s, side * (half(s) + out), k, h + 2 * k)) continue;
      const [x, y, z] = p as [number, number, number];
      if (!hill && (kind === 'open' || kind === 'view' || kind === 'giants')) { if (pick < 0.62) stand(m, x, y - 0.1, z, 1.05 * k, 1.2 * k, v.pick(LEAF.SUSUKI), tone(GREEN.grass, v), seed, 0.5, PLUME); else stand(m, x, y - 0.1, z, 0.9 * k, 0.75 * k, v.pick(LEAF.TUFT), tone(GREEN.grass, v), seed, 0.4); }
      else if (pick < 0.4) stand(m, x, y - 0.15, z, 0.95 * k, 0.78 * k, v.pick(LEAF.FERN), tone(GREEN.fern, v), seed, 0.2);
      else if (pick < 0.6) stand(m, x, y - 0.1, z, 0.8 * k, 0.62 * k, v.pick(LEAF.TUFT), tone(GREEN.grass, v), seed, 0.35);
      else if (pick > 0.94) stand(m, x, y - 0.2, z, 1.0 * k, 0.75 * k, v.pick(LEAF.HYDRANGEA), tone(GREEN.fern, v), seed, 0.15, HYDRANGEA);
      else stand(m, x, y - 0.25, z, 1.25 * k, 0.8 * k, v.pick(pick < 0.8 ? LEAF.WEED : LEAF.SHRUB), tone(GREEN.shrub, v), seed, 0.15);
    }
  }

  yield;
  // ── Trees that meet over the road.
  const r = rng.fork('woods');
  for (const side of sides) for (let s = from + r.range(0, 6); s < to; s += r.range(9, 14)) {
    const red = wood(s).hill === 'maple'; if ((wood(s).hill !== 'arch' && !red) || leg.inTunnel(s)) continue;
    const o = air.open(s), out = 2.4 + 3.4 * o; if (spot(s, side, out, 1, 1.2) === null) continue;
    if (due(26)) yield; const f = leg.at(s), k = -side, reach = r.range(3.5, 5.5) * (1 - 1.6 * o); if (makesWay(r, s, side * (f.half + out) - side * reach, 2.5)) continue;
    broad(m, r, p[0]!, p[1]!, p[2]!, red ? r.range(12, 15) : r.range(15, 18), red ? (r.chance(0.6) ? RED : GOLD) : GREEN.camphor, { cells: red ? LEAF.MAPLE : undefined, lean: [Math.cos(f.heading) * k * reach, Math.sin(f.heading) * k * reach], floor: floorAt(s) });
  }
  // ── The wood, near rows then far.
  for (const side of sides) {
    const hill = side === hillAt;
    for (const [a, b, gap] of [[3, 9, 6], [9, 20, 4], [20, 36, 4], [36, 66, 5], [66, 130, 8]] as const) for (let s = from + r.next() * gap; s < to; s += gap * r.range(0.6, 1.4)) {
      const w = wood(s), kind = hill ? w.hill : w.valley, out = Math.max(r.range(a, b), kind === 'bamboo' ? 5.8 : 0), near = b <= 20, skip = r.next(); if (due(near ? 11 : 2)) yield;
      if (kind === 'view' || (kind === 'giants' && (b <= 66 || skip < 0.5))) continue;
      if (kind === 'open' && skip < (near ? 0.95 : b <= 36 ? 0.8 : 0.35)) continue;
      if (!hill && near && skip < 0.3) continue;
      if (spot(s, side, out, 1.5) === null) continue;
      if (makesWay(r, s, side * (half(s) + out), b === 130 ? 11 : kind === 'bamboo' ? 5 : kind === 'cedar' ? 4 : near ? 3.4 : 5)) continue;
      const [x, y, z] = p as [number, number, number], flat = 0.7 + 0.3 * height(leg, s);
      if (b === 130) { const k = r.range(12, 17); stand(m, x, y - 5, z, k, k, r.pick(LEAF.FOREST), tone(GREEN.sugi, r), r.next()); }
      else if (kind === 'bamboo' && b <= 36) for (let i = 0; i < (near ? 2 : 1); i++) card(m, x + r.range(-2, 2), y + 6.3, z + r.range(-2, 2), 3.6, 7.2, r.pick(LEAF.CULMS), tone(GREEN.bamboo, r), r.next(), 0, 1, 0, 0.4);
      else if (kind === 'maple' && b <= 36) broad(m, r, x, y, z, r.range(8, 13) * flat, r.chance(0.6) ? RED : GOLD, { floor: near || air.at(s) ? floorAt(s) : undefined, near: b <= 9, cells: LEAF.MAPLE });
      else if (kind !== 'cedar' && r.chance(0.8)) broad(m, r, x, y, z, r.range(9, 15) * flat, r.chance(0.1) ? (r.chance(0.5) ? GREEN.maple : GREEN.gold) : GREEN.broad, { floor: near || air.at(s) ? floorAt(s) : undefined, near: b <= 9 || (near && r.chance(0.4)), cells: r.chance(0.3) ? LEAF.MAPLE : LEAF.BROAD });
      else sugi(m, r, x, y, z, r.range(17, 27) * flat, near, near || air.at(s) ? floorAt(s) : undefined);
    }
    // And over the top, down to the water or the streets: nobody on the pass sees them, but from the road next door this is the whole mountain. They thin out towards its foot.
    if (hill) for (const [a, b, gap] of [[130, 190, 9], [190, 258, 10]] as const) for (let s = from + r.next() * gap; s < to; s += gap * r.range(0.6, 1.4)) { if (due(2)) yield; if (spot(s, side, r.range(a, b), 6) === null) continue; const k = r.range(11, 17); stand(m, p[0]!, p[1]! - 5, p[2]!, k, k, r.pick(LEAF.FOREST), tone(GREEN.sugi, r), r.next()); }
    if (hill) yield* beyond(m, g, r, from, to, side, RIDGE[RIDGE.length - 1]!, GREEN.sugi);
    // Undergrowth between the trunks.
    for (let s = from; s < to; s += 2.2) { const out = r.range(4, 26); if (due(1)) yield; const h = spot(s, side, out, 0.6, 0.9); if (h === null) continue; const k = r.range(0.9, 1.8), pick = r.next(); if (air.blocks(s, side * (half(s) + out), 1.4 * k, h + 1.8 * k)) continue; stand(m, p[0]!, p[1]! - 0.3, p[2]!, 1.4 * k, 0.9 * k, r.pick(pick < 0.4 ? LEAF.FERN : pick < 0.8 ? LEAF.SHRUB : LEAF.WEED), tone(pick < 0.4 ? GREEN.fern : GREEN.shrub, r), r.next(), 0.1); }
  }

  // ── Old cedars by the rail, bare as columns, the valley's lights going by behind them.
  for (const q of plan.scenes) if (q.kind === 'giants' && !wedge(-hillAt as -1 | 1)) for (let s = q.from + 4, i = 0; s < q.to; s += 10 + ((i * 5) % 4) * 1.7, i++) {
    if (s < from || s >= to || spot(s, -hillAt as -1 | 1, 2.1 + (i % 3) * 0.7, 1) === null || makesWay(r, s, -hillAt * (half(s) + 2.1 + (i % 3) * 0.7), 4.4)) continue; yield; const [x, y, z] = p as [number, number, number]; sugi(m, r, x, y, z, r.range(29, 34), true, floorAt(s));
    m.use({ color: [0.145, 0.105, 0.105], kind: K.BARK, seed: r.next(), glow: 0.6 }); limb(m, [[x, y - 0.8, z, 0.95], [x, y + 1.4, z, 0.6], [x, y + 13, z, 0.44]], 7);
  }
  if (g.split) yield* gore(m, g, rng.fork('gore'), from, to, g.split);
  if (g.split && !wedge(g.split)) yield* thicket(m, g, rng.fork('split'), from, to, g.split, GREEN.sugi, spot, p);
  // ── Things to remember.
  for (const q of sights) if (q.s >= from && q.s < to) {
    yield;
    const R = rng.fork(`sight${q.kind}`), side = q.side;
    if (q.kind === 'inn') { yield* inn(m, glows, R, frame(q.s, side, q.out)); continue; }
    if (q.kind === 'shrine') {
      const f = frame(q.s, side, 0.6), up = (b: number): number => { const h = g.at(q.s, side, 0.6 + b, p); void h; return p[1]! - f.y; };
      m.use({ color: STONE, kind: K.STONE, seed: 0.4 });
      for (let b = 0.2; b < 17; b += 0.55) { const y = up(b); if (b > 9 && b < 9.6) yield; root(q.s, side * (half(q.s) + b), q.h + y, f.y + y); m.use({ color: STONE, kind: K.STONE, seed: 0.4 }); block(m, f, 0, b, y - 0.5, 2.3, 0.62, 0.66); }
      yield;
      for (const [b, h] of [[1.2, 4.4], [5, 4.2], [8.4, 4.1], [11.6, 4], [14.6, 3.9]] as const) { torii(m, f, 0, b, up(b), 2.9, h); if (b === 8.4) yield; }
      yield;
      for (const [b, k] of [[0.7, 1.05], [6.6, 0.95], [12.8, 0.9]] as const) for (const s of [-1, 1]) lantern(m, glows, f, s * 2.35, b, up(b), k);
      yield;
      // The hall at the top: a lit door under a dark roof.
      house(m, glows, R, f, 0, 21.5, up(18.4) + 0.2, 6.4, 5, { lit: 0.7, hip: 1.6, wall: [0.2, 0.09, 0.07] });
    } else if (q.kind === 'jizo') {
      const f = frame(q.s, side, 1.35);
      for (let i = 0; i < 6; i++) { const a = (i - 2.5) * 0.78; jizo(m, f, a, R.range(-0.08, 0.08), 0, R.range(0.92, 1.12) * (i === 2 ? 1.25 : 1)); }
      m.use({ color: STONE, kind: K.STONE, seed: 0.4 }); block(m, f, 0, 0, -0.5, 5.4, 0.9, 0.52);
      yield;
      lantern(m, glows, f, 3.3, 0, 0, 0.9); lantern(m, glows, f, -3.3, 0, 0, 0.9);
      stand(m, ...put(f, -2.4, 0.9, -0.2), 1.1, 0.9, LEAF.HYDRANGEA[0], GREEN.fern, 0.1, 0.1, HYDRANGEA); stand(m, ...put(f, 2.2, 1, -0.2), 1.1, 0.9, LEAF.HYDRANGEA[1], GREEN.fern, 0.75, 0.1, HYDRANGEA);
    } else if (q.kind === 'tea') {
      const f = frame(q.s, side, q.out); if (q.ahead) f.heading -= side * 0.42; // turned to meet you
      house(m, glows, R, f, 0, 0, 0.1, 9.5, 5.4, { lit: 0.62, storeys: 1, hip: 2.2 });
      yield;
      house(m, glows, R, f, 6.2, 1.6, 0.1, 4.4, 4.2, { lit: 0, hip: 0 });
      yield;
      // Verandah, a red paper lantern and a bench with a red cloth.
      m.use({ color: TIMBER, kind: K.WOOD, seed: 0.6 }); block(m, f, 0, -3.35, 0.05, 9.4, 1.2, 0.34); for (const a of [-4.6, -1.5, 1.5, 4.6]) block(m, f, a, -3.8, 0.1, 0.14, 0.14, 2.7);
      m.use({ color: [0.8, 0.06, 0.03], kind: K.PLASTER, glow: 0.55, seed: 0.2 }); const l = put(f, -3.2, -3.9, 2.0); limb(m, [[l[0], l[1], l[2], 0.14], [l[0], l[1] + 0.12, l[2], 0.27], [l[0], l[1] + 0.55, l[2], 0.27], [l[0], l[1] + 0.68, l[2], 0.14]], 8); glows.add(put(f, -3.2, -4, 2.3), [0.9, 0.16, 0.05], 1.3, 0.4);
      m.use({ color: [0.55, 0.04, 0.04], kind: K.PLASTER, seed: 0.3 }); block(m, f, 2.4, -5.2, 0.3, 1.9, 0.7, 0.12, true); m.use({ color: TIMBER, kind: K.WOOD }); block(m, f, 1.7, -5.2, -0.1, 0.1, 0.6, 0.4); block(m, f, 3.1, -5.2, -0.1, 0.1, 0.6, 0.4);
      yield;
      glows.add(put(f, 0, -3.6, 1.8), [0.4, 0.2, 0.07], 5.5, 3); lantern(m, glows, f, -6.4, -5.6, 0, 1); for (const a of [-7.6, 5.4, 7]) boulder(m, R, ...put(f, a, -5.4, 0), 0.8, 0.6, 0.7, false);
      broad(m, R, ...put(f, -8.6, -2, 0), 8.5, GREEN.maple, { cells: LEAF.MAPLE, lean: [0.5, 0.5] });
    } else if (q.kind !== 'stream') yield* detail(q.kind, m, glows, R, frame(q.s, side, q.out));
    else {
      // A stream falls into a pool behind the wall, and a red bridge crosses it.
      const f = frame(q.s, side, q.out), w = 3.6, path: [number, number][] = [];
      for (let b = 26; b >= 3.6; b -= 1.1) path.push([b, g.drawn(q.s, side, q.out + b, 0.5, p) - f.y + 0.45]);
      path[path.length - 1]![1] = 0.35;
      // Water only ever goes down.
      for (let i = path.length - 2; i >= 0; i--) path[i]![1] = Math.max(path[i]![1], path[i + 1]![1] + (i > path.length - 6 ? 1.5 : 0.05));
      yield;
      let run = 0;
      for (let i = 0; i < path.length - 1; i++) { const [b0, y0] = path[i]!, [b1, y1] = path[i + 1]!, l = Math.hypot(b0 - b1, y0 - y1); m.use({ color: [0.4, 0.5, 0.6], kind: K.FALL, glow: w * 0.1, seed: 0.5 }); face(m, f, [[-w / 2, b1, y1], [w / 2, b1, y1], [w / 2, b0, y0], [-w / 2, b0, y0]], [0, -run - l, w, -run]); run += l; }
      m.use({ color: [0.1, 0.16, 0.2], kind: K.WATER }); face(m, f, [[-4.6, -4, 0.42], [4.6, -4, 0.42], [4.6, 4.8, 0.42], [-4.6, 4.8, 0.42]], [0, 0, 7.8, 7.7]);
      m.use({ color: [0.2, 0.21, 0.24], kind: K.ROCK, seed: 0.3 });
      let rocks = 0;
      for (const [b, y] of path) for (const s of [-1, 1]) if (R.chance(0.8)) { if (++rocks % 3 === 0) yield; m.use({ color: [0.2, 0.21, 0.24], kind: K.ROCK, seed: R.next() }); boulder(m, R, ...put(f, s * (w / 2 + R.range(0.5, 1.1)), b + 0.4, y - 0.5), R.range(1, 1.7), R.range(0.9, 1.6), R.range(1, 1.6)); }
      yield;
      for (let i = 0; i < 9; i++) { if (i === 4) yield; const a = (i / 9) * 6.28; m.use({ color: [0.2, 0.21, 0.24], kind: K.ROCK, seed: R.next() }); boulder(m, R, ...put(f, Math.cos(a) * 4.5, Math.sin(a) * 3.7, 0), R.range(0.5, 1), R.range(0.4, 0.8), R.range(0.5, 0.9), false); }
      for (let i = 0; i < 6; i++) card(m, ...put(f, R.range(-1.6, 1.6), R.range(2.6, 3.4), 0.65), 1.1, 0.7, R.pick(LEAF.FOAM), [0.5, 0.6, 0.7], R.next(), 0, 1, 0, 0.2, FOAM);
      yield;
      const L = 11, N = 10, B = -1.4, arc = (a: number): number => 0.75 + 1.25 * (1 - (2 * a / L) ** 2);
      for (let i = 0; i < N; i++) {
        if (i === 5) yield;
        const a0 = -L / 2 + (i / N) * L, a1 = a0 + L / N, y0 = arc(a0), y1 = arc(a1);
        m.use({ color: [0.26, 0.15, 0.1], kind: K.WOOD, seed: 0.2 }); face(m, f, [[a0, B - 0.9, y0], [a1, B - 0.9, y1], [a1, B + 0.9, y1], [a0, B + 0.9, y0]]);
        m.use({ color: VERMILION, kind: K.WOOD, seed: 0.3 });
        for (const e of [-0.95, 0.95]) { const b = B + e; face(m, f, [[a0, b, y0 - 0.32], [a1, b, y1 - 0.32], [a1, b, y1 + 0.06], [a0, b, y0 + 0.06]]); for (const t of [0.52, 0.98]) { face(m, f, [[a0, b - 0.05, y0 + t], [a1, b - 0.05, y1 + t], [a1, b - 0.05, y1 + t + 0.11], [a0, b - 0.05, y0 + t + 0.11]]); face(m, f, [[a0, b - 0.05, y0 + t + 0.11], [a1, b - 0.05, y1 + t + 0.11], [a1, b + 0.05, y1 + t + 0.11], [a0, b + 0.05, y0 + t + 0.11]]); } }
      }
      yield;
      for (let i = 0; i <= N; i += 2) for (const e of [-0.95, 0.95]) { const a = -L / 2 + (i / N) * L; m.use({ color: VERMILION, kind: K.WOOD, seed: 0.3 }); block(m, f, a, B + e, arc(a) - 0.5, 0.16, 0.16, 1.72); m.use({ color: [0.06, 0.06, 0.08], kind: K.METAL }); block(m, f, a, B + e, arc(a) + 1.22, 0.2, 0.2, 0.2); }
      lantern(m, glows, f, -6.6, -2.6, 0, 1.05); lantern(m, glows, f, 6.6, -2.6, 0, 1.05);
      // Paper lanterns along the rail, and the light they throw up on the bridge, the maple and the foot of the fall.
      for (const a of [-3.6, -1.2, 1.2, 3.6]) { const l = put(f, a, B - 1.15, arc(a) + 0.42); m.use({ color: [0.95, 0.5, 0.2], kind: K.PLASTER, glow: 0.8, seed: 0.2 }); limb(m, [[...l, 0.08], [l[0], l[1] + 0.08, l[2], 0.17], [l[0], l[1] + 0.36, l[2], 0.17], [l[0], l[1] + 0.44, l[2], 0.08]], 6); glows.add([l[0], l[1] + 0.22, l[2]], [0.55, 0.26, 0.08], 1.3, 3); }
      glows.add(put(f, 0, -0.5, 1.6), [0.34, 0.13, 0.045], 6.5, 3); glows.add(put(f, 6.6, 0.4, 4.6), [0.26, 0.08, 0.025], 5, 3);
      for (let i = 0; i < 16; i++) glows.add(put(f, R.range(-9, 9), R.range(-4, 6), R.range(0.6, 3.6)), [0.5, 0.75, 0.12], 0.16, 0);
      broad(m, R, ...put(f, 8, 1, 0.4), 9, GREEN.maple, { cells: LEAF.MAPLE, lean: [0.6, -0.6] });
    }
  }

  // ── Stretches with a light of their own.
  for (const q of plan.scenes) if (q.to > from && q.from < to && (q.kind === 'festival' || q.kind === 'fireflies')) { yield; yield* (q.kind === 'festival' ? festival : hollow)(m, glows, g, rng.fork(q.kind), Math.max(from, q.from), Math.min(to, q.to), hillAt); }

  yield;
  // ── Where the trees part: the valley and its towns, and fireflies in the long grass.
  const T = rng.fork('town'), low = hillAt === 1 ? -1 : 1;
  for (const q of plan.scenes) if (q.kind === 'view' && q.to + 40 > from && q.from < to) { yield; yield* town(glows, g, rng.fork('view'), Math.max(from, q.from), Math.min(to, q.to + 40), q.from + 135, low); }
  for (let s = from; s < to; s += 5) if ((wood(s).valley === 'open' || wood(s).valley === 'giants') && !wedge(low) && g.limit(s, low) > 150) {
    const out = 150 + Math.pow(T.next(), 0.7) * 420, bx = s + T.range(-3, 3), dir = T.range(-0.9, 0.9), e = height(leg, s);
    for (let i = 0; i < 5; i++) glows.add(afar(leg, bx + Math.cos(dir) * i * 7 + T.range(-2, 2), low * (half(s) + out + Math.sin(dir) * i * 9), -8 - e * 46 - out * 0.05), T.chance(0.8) ? [0.95, 0.56, 0.24] : [0.6, 0.8, 0.95], T.range(0.5, 1), 0);
    if (T.chance(0.4)) { const q = T.range(1.5, 6); if (spot(s, low, q, 0.5) !== null) glows.add([p[0]!, p[1]! + T.range(0.4, 2), p[2]!], [0.5, 0.75, 0.12], 0.14, 0); }
  }
  void above;
};
