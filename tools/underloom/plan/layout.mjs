#!/usr/bin/env node
/**
 * Puts every room of the plan somewhere: finds a place for each box so that rooms joined by a door share a wall, nothing overlaps, and
 * each region stays about where the world has it. Writes world/plan/places.ts, which the plan reads.
 *
 *   node tools/underloom/plan/layout.mjs [--seed 3] [--tries 6] [--only creel,dye]     (--only keeps every other region where it is)
 *
 * Sizes and hints are in the table below: [across, high, deep, how far up its region 0..1]. Across and deep may be swapped.
 */
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { places as old } from '../../../src/prototypes/underloom/world/plan/places.ts';
import { regions } from '../../../src/prototypes/underloom/world/plan/index.ts';

const arg = (k, d) => {
  const i = process.argv.indexOf('--' + k);
  return i < 0 ? d : process.argv[i + 1];
};
const FILE = arg('out', new URL('../../../src/prototypes/underloom/world/plan/places.ts', import.meta.url));
const NEED = 6; // metres two rooms must share, across and up, to have a door
const SIZE = {
  selvage: { town: [48, 48, 96, 0.4, 'fixed', 0, -14, -4], undercroft: [48, 28, 48, 0], berth: [32, 24, 32, 0.4], mooring: [36, 96, 36, 0.6], cellar: [28, 12, 24, 0.25] },
  thrums: {
    heap: [24, 28, 24, 0.1], combings: [40, 24, 28, 0.2], stair: [28, 40, 28, 0.35], knot: [44, 24, 44, 0.5], slipway: [24, 36, 64, 0.65], tollroad: [36, 44, 80, 1], ropewalk: [48, 80, 48, 0.4],
    warrens: [36, 20, 36, 0.4], fringe: [44, 32, 44, 0.75], garden: [32, 32, 28, 0.5], jawrun: [28, 20, 56, 0.5], westfray: [40, 40, 44, 0.5], gallery: [32, 44, 48, 0.7], weights: [36, 28, 36, 0.25],
    bellpull: [20, 16, 20, 0.5], pipe: [16, 12, 48, 0.1], longdrop: [36, 88, 36, 0], landing: [40, 20, 32, 0],
  },
  drifts: {
    lintgate: [36, 28, 36, 0.8], field: [88, 32, 88, 0.75], fold: [24, 12, 24, 0.75], thicket: [44, 20, 44, 0.75], walk: [36, 28, 80, 0.7], ermineden: [44, 20, 44, 0.6], mill: [44, 32, 36, 0.4],
    drums: [28, 20, 52, 0.35], needleroom: [24, 12, 32, 0.3], pickerhall: [32, 48, 32, 0.3], blowroom: [48, 32, 48, 0.4], belt: [24, 44, 60, 0.7], sortingloft: [24, 12, 24, 0.6], vent: [28, 48, 28, 0.1], whiteout: [48, 24, 48, 0.8],
  },
  creel: {
    beltfoot: [28, 24, 36, 0.05], lowracks: [36, 32, 72, 0.15], counting: [20, 12, 24, 0.35], turning: [28, 48, 28, 0.35], spindles: [40, 36, 40, 0.55], crabshelf: [32, 24, 36, 0.15], highracks: [36, 40, 72, 0.9],
    windgap: [28, 32, 28, 0.8], washing: [32, 32, 64, 0.8], threadbridge: [24, 48, 72, 0.8], dowager: [44, 32, 44, 0.9], run: [28, 60, 28, 0.8], hoist: [16, 112, 16, 0.5], reacher: [20, 12, 20, 0.1], flue: [24, 104, 24, 0.6],
  },
  dye: {
    ventfoot: [32, 28, 32, 1], dryingloft: [36, 36, 52, 0.95], mixing: [56, 32, 48, 0.5], madder: [44, 24, 44, 0.5], weld: [40, 20, 48, 0.4], woad: [44, 24, 44, 0.4], kermeswall: [28, 44, 32, 0.7], prentice: [20, 12, 20, 0.5],
    steamlift: [24, 56, 24, 0.5], boiler: [36, 28, 36, 0.7], waxworks: [36, 24, 36, 0.8], samplebook: [20, 16, 24, 1], redroom: [44, 24, 44, 0.6], sluicehead: [32, 24, 48, 0.1], tidemark: [28, 24, 72, 0.2],
  },
  moth: {
    hem: [28, 28, 32, 0.7], firstfold: [36, 48, 72, 0.6], lantern: [20, 16, 20, 0.6], market: [36, 20, 32, 0.45], garden: [44, 24, 40, 0.45], casemakers: [36, 40, 32, 0.4], silkshaft: [24, 88, 24, 0.6], hall: [36, 32, 56, 0.8],
    gully: [32, 28, 64, 0.3], moonroom: [36, 44, 36, 1], larder: [20, 16, 24, 0.9], farthing: [24, 16, 24, 0.4], tinea: [48, 32, 48, 0.7], rootdrop: [32, 80, 32, 0], hole: [24, 20, 28, 0.5],
  },
  harness: {
    moorhead: [32, 28, 32, 0], narthex: [36, 28, 32, 0.1], nave: [44, 48, 96, 0.3], vergers: [44, 20, 44, 0.2], choir: [36, 28, 36, 0.4], refectory: [24, 16, 36, 0.4], bellmaker: [24, 16, 28, 0.35], updraft: [24, 72, 24, 0.5],
    tuning: [32, 24, 32, 0.7], penitents: [24, 48, 32, 0.8], court: [48, 32, 48, 0.8], confessional: [16, 12, 16, 0.5], stopped: [28, 24, 52, 0.6], gallery: [28, 44, 32, 0.45], cardlock: [20, 16, 24, 0.85], crownstair: [28, 80, 28, 0.8],
  },
  treadles: {
    drygallery: [24, 24, 60, 1], windlass: [28, 56, 28, 0.8], lamproom: [24, 12, 20, 0.7], divingbell: [28, 20, 28, 0.6], firstsump: [36, 32, 36, 0.4], crankhall: [44, 40, 104, 0.25], left: [52, 36, 40, 0.3], right: [52, 36, 40, 0.2],
    eelrace: [24, 20, 64, 0.3], chapel: [28, 24, 44, 0.15], kelp: [36, 36, 36, 0.4], pikepool: [48, 28, 48, 0.3], foot: [52, 44, 48, 0], lowroad: [28, 20, 72, 0], climb: [20, 216, 20, 0], underbeam: [28, 36, 48, 0.2],
  },
  cards: {
    ear: [28, 48, 28, 0.2], canyon: [40, 52, 72, 0.3], index: [48, 40, 48, 0.4], copyists: [24, 12, 36, 0.4], press: [32, 20, 52, 0.4], holes: [36, 36, 48, 0.5], lacestair: [28, 72, 28, 0.6], yard: [44, 24, 44, 0.3], chain: [28, 60, 44, 0.6],
    misfile: [20, 12, 20, 0.5], blanks: [28, 28, 36, 0.8], reading: [44, 28, 44, 0.8], lastcard: [20, 20, 24, 0.7], stormdoor: [24, 24, 32, 0.8], chute: [24, 92, 32, 0],
  },
  crown: {
    eaves: [44, 36, 36, 0.1], loft: [20, 12, 20, 0.2], gutters: [40, 40, 72, 0.3], walk: [28, 36, 88, 0.35], arch: [52, 56, 44, 0.5], weathercock: [36, 56, 36, 1], cellar: [20, 12, 24, 0.2], field: [72, 28, 56, 0.35], roost: [56, 44, 56, 0.3],
    swordarm: [28, 40, 80, 0.5],
  },
  roll: {
    outer: [24, 32, 64, 0.4], galleries: [28, 28, 60, 0.2], rubbings: [44, 20, 40, 0.5], before: [48, 36, 72, 0.5], names: [24, 20, 44, 0.6], office: [20, 12, 20, 0.5], presser: [28, 24, 48, 0.3], core: [32, 28, 32, 0.4], stairs: [20, 88, 28, 1],
  },
  reed: { armfoot: [32, 36, 32, 0.9], dents: [36, 64, 60, 0.7], batten: [40, 56, 72, 0.5], rowend: [32, 48, 72, 0.4], shed: [48, 28, 52, 0.25], fell: [40, 40, 72, 0.3], hook: [32, 32, 32, 0.4] },
};
/** Doors between places too far apart to share a wall; the way between them is ridden or fallen. */
const FAR = new Set(['kr-fall']);
/** In this order, each region is fitted against those already standing. */
const ORDER = ['selvage', 'thrums', 'drifts', 'moth', 'creel', 'harness', 'dye', 'treadles', 'roll', 'cards', 'crown', 'reed'];
/** Tall rooms that join two regions, placed along with the first of them so that nothing gets built across their way. */
const EARLY = { selvage: ['treadles.climb', 'roll.stairs', 'creel.hoist'], thrums: ['roll.stairs'] };
const only = arg('only', '')?.split(',').filter(Boolean);

let s = +arg('seed', 7) >>> 0;
const rand = () => ((s = (Math.imul(s ^ (s >>> 15), 1 | s) + 0x6d2b79f5) >>> 0), ((s ^ (s >>> 14)) >>> 0) / 4294967296);
const even = (v) => Math.round(v / 2) * 2;

const rooms = new Map(),
  doors = [];
for (const r of regions)
  for (const [k, p] of Object.entries(r.rooms)) {
    const w = SIZE[r.id]?.[k];
    if (!w) throw new Error(`no size for ${r.id}.${k}`);
    rooms.set(`${r.id}.${k}`, { id: `${r.id}.${k}`, region: r, role: p.role, sz: w.slice(0, 3), lvl: w[3], fixed: w[4] === 'fixed', at: w[4] === 'fixed' ? w.slice(5, 8) : null, edges: [] });
  }
for (const r of regions)
  for (const d of r.doors) {
    const f = (x) => (x.includes('.') ? x : `${r.id}.${x}`),
      e = { d, a: rooms.get(f(d.a)), b: rooms.get(f(d.b)), far: d.kind === 'lift' || FAR.has(d.id) };
    doors.push(e);
    if (!e.far) e.a.edges.push(e), e.b.edges.push(e);
  }
/** Signed gap between two boxes along an axis: positive apart, negative overlapping. */
const gap = (A, B, k) => (k === 1 ? Math.max(A.at[1] - (B.at[1] + B.sz[1]), B.at[1] - (A.at[1] + A.sz[1])) : Math.abs(A.at[k] - B.at[k]) - (A.sz[k] + B.sz[k]) / 2);
function pull(e, exact) {
  const { a, b } = e,
    x = gap(a, b, 0),
    y = gap(a, b, 1),
    z = gap(a, b, 2),
    share = (g) => Math.max(0, NEED + g);
  let c = Math.min(Math.abs(x) + share(z), Math.abs(z) + share(x)) + share(y);
  if (e.d.kind === 'drop') {
    // Out through the floor, or through a wall from well above.
    c = Math.min(Math.abs(a.at[1] - (b.at[1] + b.sz[1])) + share(x) + share(z), c + Math.max(0, 4 - (a.at[1] - b.at[1])));
  } else if (!exact) {
    // Doors far above a low room's floor make bad rooms; tall ones are for climbing.
    const sill = Math.max(a.at[1], b.at[1]);
    for (const r of [a, b]) c += 0.12 * Math.max(0, sill - r.at[1] - r.sz[1] * 0.55);
  }
  return c;
}
const clash = (A, B) => {
  const x = gap(A, B, 0);
  if (x >= 0) return 0;
  const z = gap(A, B, 2);
  if (z >= 0) return 0;
  const y = gap(A, B, 1);
  return y < 0 ? 3 - Math.max(x, y, z) * 1.6 : 0;
};
function lean(r) {
  const { min, max } = HOME[r.region.id];
  let c = 0;
  for (const k of [0, 2]) c += 0.25 * (Math.max(0, min[k] - (r.at[k] - r.sz[k] / 2)) + Math.max(0, r.at[k] + r.sz[k] / 2 - max[k]));
  const y = min[1] + r.lvl * Math.max(1, max[1] - min[1] - r.sz[1]);
  c += 0.1 * Math.abs(r.at[1] - y);
  const wish = WISH[r.id];
  if (wish) for (const k of [0, 1, 2]) if (wish[k] !== null) c += 0.2 * Math.abs(r.at[k] - wish[k]);
  // Keep near where the rest of the world will want to join on.
  for (const e of r.edges) {
    const o = e.a === r ? e.b : e.a;
    if (o.at || o.region === r.region) continue;
    const h = HOME[o.region.id];
    for (const k of [0, 1, 2]) {
      const lo = r.at[k] - (k === 1 ? 0 : r.sz[k] / 2),
        hi = lo + r.sz[k];
      c += 0.15 * Math.max(0, h.min[k] + 6 - hi, lo - (h.max[k] - 6));
    }
  }
  return c;
}
const HOME = {
  selvage: { min: [-90, -44, -90], max: [90, 80, 90] }, thrums: { min: [-90, -130, -90], max: [90, 10, 110] }, drifts: { min: [80, -110, -100], max: [290, 0, 110] }, creel: { min: [-100, -60, -270], max: [100, 120, -50] },
  dye: { min: [80, -230, -100], max: [270, -110, 100] }, moth: { min: [-290, -160, -100], max: [-80, -20, 100] }, harness: { min: [-100, 70, -110], max: [100, 190, 90] }, treadles: { min: [-100, -250, -100], max: [100, -130, 90] },
  cards: { min: [-100, 130, -280], max: [100, 260, -80] }, crown: { min: [-140, 190, -110], max: [140, 330, 150] }, roll: { min: [-180, -230, 70], max: [90, -30, 240] }, reed: { min: [-90, -30, 70], max: [90, 200, 240] },
};

/** One try at another place: against a neighbour, turned a quarter, or a little (sometimes a lot) to the side. */
function shift(r) {
  const sz = r.sz;
  r.at = [...r.at];
  const kind = rand();
  if (kind < 0.45 && r.edges.length) {
    // Stand against one of its neighbours.
    const e = r.edges[(rand() * r.edges.length) | 0],
      o = e.a === r ? e.b : e.a;
    if (!o.at) return;
    if (rand() < 0.3) r.sz = [sz[2], sz[1], sz[0]];
    const k = rand() < 0.5 ? 0 : 2,
      j = 2 - k,
      room = (o.sz[j] + r.sz[j]) / 2 - NEED;
    r.at[k] = o.at[k] + ((rand() < 0.5 ? 1 : -1) * (o.sz[k] + r.sz[k])) / 2;
    r.at[j] = even(o.at[j] + (rand() * 2 - 1) * room);
    if (rand() < 0.7) {
      const lo = o.at[1] - r.sz[1] + NEED,
        hi = o.at[1] + o.sz[1] - NEED;
      r.at[1] = even(rand() < 0.4 ? o.at[1] : lo + rand() * (hi - lo));
    }
  } else if (kind < 0.55) r.sz = [sz[2], sz[1], sz[0]];
  else {
    const far = rand() < 0.2 ? 40 : 8;
    for (const k of [0, 1, 2]) if (rand() < 0.5) r.at[k] = even(r.at[k] + (rand() * 2 - 1) * far);
  }
}

/** Rooms whose place matters for what you see from them, or for being seen. */
const WISH = {
  'crown.weathercock': [0, 280, 20], 'crown.roost': [null, 210, null], 'crown.arch': [0, 214, 0], 'crown.swordarm': [0, 214, 100], 'creel.windgap': [null, 60, -230], 'thrums.tollroad': [-20, -20, 60], 'thrums.longdrop': [0, -128, 0], 'thrums.landing': [0, -132, null],
  'treadles.foot': [null, -250, null], 'drifts.field': [190, -34, 0], 'drifts.whiteout': [250, null, null], 'moth.moonroom': [-120, -60, 0], 'moth.tinea': [-220, null, 30], 'moth.hole': [-150, null, 80], 'roll.core': [null, null, 190],
  'harness.nave': [0, 100, null], 'harness.gallery': [null, null, 70], 'cards.blanks': [null, 220, -230], 'reed.dents': [0, 60, 150], 'reed.fell': [0, 0, 170], 'creel.dowager': [null, 84, null], 'thrums.heap': [null, -116, null],
};

function fit(id, standing) {
  const mine = [...rooms.values()].filter((r) => (r.region.id === id && !standing.has(r)) || EARLY[id]?.includes(r.id)).filter((r) => !standing.has(r)),
    free = mine.filter((r) => !r.fixed),
    here = new Set([...standing, ...mine]);
  const { min, max } = HOME[id];
  for (const r of mine) if (!r.fixed) r.at = null;
  for (const r of free) r.at = [even(min[0] + rand() * (max[0] - min[0])), even(min[1] + r.lvl * (max[1] - min[1] - r.sz[1])), even(min[2] + rand() * (max[2] - min[2]))];
  const near = [...standing].filter((r) => [0, 1, 2].every((k) => r.at[k] + r.sz[k] > min[k] - 160 && r.at[k] - r.sz[k] < max[k] + 160));
  const cost = (r, hard) => {
    let c = lean(r);
    for (const e of r.edges) if (here.has(e.a === r ? e.b : e.a)) c += pull(e) * 1.2 + (pull(e, true) > 0.01 ? hard : 0);
    for (const o of near) c += clash(r, o) * (1 + hard * 0.3);
    for (const o of mine) if (o !== r) c += clash(r, o) * (1 + hard * 0.3);
    return c;
  };
  const STEPS = 200000;
  for (let i = 0; i < STEPS; i++) {
    const t = i / STEPS,
      heat = 14 * (1 - t) ** 2 + 0.05,
      hard = 6 * t,
      r = free[(rand() * free.length) | 0],
      was = r.at,
      sz = r.sz,
      c0 = cost(r, hard);
    shift(r);
    const c1 = cost(r, hard);
    if (c1 > c0 && rand() > Math.exp((c0 - c1) / heat)) {
      r.at = was;
      r.sz = sz;
    }
  }
  const broken = [...new Set([...mine].flatMap((r) => r.edges))].filter((e) => here.has(e.a) && here.has(e.b) && pull(e, true) > 0.01);
  const hits = [];
  for (const r of mine) for (const o of [...near, ...mine]) if (o !== r && clash(r, o) && (o.region !== r.region || o.id < r.id)) hits.push([r.id, o.id]);
  const lean_ = mine.reduce((n, r) => n + lean(r), 0);
  return { broken, hits, score: broken.length * 100 + hits.length * 100 + lean_ };
}

/** Everything at once, gently, mostly around doors that have no wall yet. */
function settle(steps) {
  const all = [...rooms.values()],
    edges = doors.filter((e) => !e.far);
  /** `solid`: early on rooms may slide through one another, or a chain of them could never get past the next. */
  const cost = (r, hard, solid) => {
    let c = lean(r);
    for (const e of r.edges) {
      const p = pull(e, true);
      c += pull(e) * 1.2 + (p > 0.01 ? hard + p * 0.5 : 0);
    }
    for (const o of all) if (o !== r) c += clash(r, o) * solid;
    return c;
  };
  const count = () => {
    const broken = edges.filter((e) => pull(e, true) > 0.01),
      hits = [];
    for (let i = 0; i < all.length; i++) for (let j = 0; j < i; j++) if (clash(all[i], all[j])) hits.push([all[i], all[j]]);
    return { broken, hits };
  };
  let best = null,
    hot = [];
  for (let i = 0; i < steps; i++) {
    if (i % 50000 === 0) {
      const n = count(),
        faults = n.broken.length + n.hits.length;
      const rank = faults * 1000 + all.reduce((t, r) => t + lean(r), 0);
      if (!best || rank < best.rank) best = { faults, rank, ...n, keep: all.map((r) => [r, [...r.at], [...r.sz]]) };
      if ((i >= 700000 || arg('from')) && (i - 700000) % 250000 === 0) for (const [r, at, sz] of best.keep) (r.at = at), (r.sz = sz);
      const seeds = new Set([...n.broken.flatMap((e) => [e.a, e.b]), ...n.hits.flat()]);
      for (let k = 0; k < 2; k++) for (const r of [...seeds]) for (const e of r.edges) seeds.add(e.a), seeds.add(e.b);
      hot = (best.faults ? [...seeds] : all).filter((r) => !r.fixed);
    }
    const first = i < 700000 && !arg('from'),
      t = first ? i / 700000 : ((i - 700000) % 250000) / 250000,
      calm = !best.faults, // all doors have walls: from here on only better places, never at a door's expense
      heat = (first ? 9 : calm ? 0.7 : 4) * (1 - t) ** 2 + 0.03,
      hard = first ? 10 * t : calm ? 12 : 3 + 7 * t,
      solid = first ? 0.06 + 4 * t * t : calm ? 4 : 0.4 + 4 * t,
      r = hot[(rand() * hot.length) | 0],
      was = r.at,
      sz = r.sz,
      zero = 0;
    let c0 = zero;
    if (rand() < 0.12) {
      // A whole neighbourhood, one way.
      const gang = new Set([r]),
        size = 2 + ((rand() * rand() * 26) | 0);
      for (const m of gang) for (const e of m.edges) if (gang.size < size && rand() < 0.75) for (const o of [e.a, e.b]) if (!o.fixed) gang.add(o);
      const k = (rand() * 3) | 0,
        by = even((rand() * 2 - 1) * (rand() < 0.3 ? 30 : 8));
      if (!by) continue;
      let before = 0,
        after = 0;
      for (const m of gang) before += cost(m, hard, solid);
      for (const m of gang) (m.at = [...m.at]), (m.at[k] += by);
      for (const m of gang) after += cost(m, hard, solid);
      if (after > before && rand() > Math.exp((before - after) / heat)) for (const m of gang) (m.at = [...m.at]), (m.at[k] -= by);
      continue;
    }
    c0 = cost(r, hard, solid);
    shift(r);
    const c1 = cost(r, hard, solid);
    if (c1 > c0 && rand() > Math.exp((c0 - c1) / heat)) (r.at = was), (r.sz = sz);
  }
  for (const [r, at, sz] of best.keep) (r.at = at), (r.sz = sz);
  return best;
}

/* ---- doors on the walls they share ---- */
const WIDE = 2.6,
  HIGH = 3;
function hang(e, taken) {
  const { a, b, d } = e,
    wide = d.wide ?? WIDE,
    high = d.high ?? HIGH;
  const options = [];
  const span = (k) => [Math.max(a.at[k] - a.sz[k] / 2, b.at[k] - b.sz[k] / 2), Math.min(a.at[k] + a.sz[k] / 2, b.at[k] + b.sz[k] / 2)];
  const top = Math.min(a.at[1] + a.sz[1], b.at[1] + b.sz[1]),
    sill = Math.max(a.at[1], b.at[1]);
  for (const k of [0, 2]) {
    if (Math.abs(gap(a, b, k)) > 0.01) continue;
    const j = 2 - k,
      [lo, hi] = span(j);
    if (hi - lo < wide + 2 || top - sill < high + 1) continue;
    const face = b.at[k] > a.at[k] ? (k ? 's' : 'e') : k ? 'n' : 'w',
      wall = a.at[k] + (Math.sign(b.at[k] - a.at[k]) * a.sz[k]) / 2;
    for (let v = lo + wide / 2 + 1; v <= hi - wide / 2 - 1 + 1e-6; v += 1) {
      const at = [0, sill, 0];
      at[k] = wall;
      at[j] = Math.round(v * 10) / 10;
      const mid = Math.abs(v - (lo + hi) / 2) / (hi - lo + 0.01);
      const crowd = taken.reduce((n, t) => n + Math.max(0, 9 - Math.hypot(t[0] - at[0], t[1] - at[1], t[2] - at[2])) * 3, 0);
      options.push({ at, face, c: mid * 2 + crowd });
    }
  }
  if (d.kind === 'drop' && Math.abs(a.at[1] - (b.at[1] + b.sz[1])) < 0.01) {
    const [x0, x1] = span(0),
      [z0, z1] = span(2);
    if (x1 - x0 > 5 && z1 - z0 > 5) options.push({ at: [(x0 + x1) / 2, a.at[1], (z0 + z1) / 2], face: 'down', c: -5 });
  }
  options.sort((p, q) => p.c - q.c);
  return options[0];
}
/** A lift's stop: any wall of the room with space left on it, near the ground, away from other doors. */
function stop(r, toward, taken) {
  let best = null;
  for (const [face, k, dir] of [['e', 0, 1], ['w', 0, -1], ['s', 2, 1], ['n', 2, -1]]) {
    const j = 2 - k,
      wall = r.at[k] + (dir * r.sz[k]) / 2;
    for (let v = r.at[j] - r.sz[j] / 2 + 3; v <= r.at[j] + r.sz[j] / 2 - 3; v += 2) {
      const at = [0, r.at[1], 0];
      at[k] = wall;
      at[j] = v;
      const crowd = taken.reduce((n, t) => n + Math.max(0, 10 - Math.hypot(t[0] - at[0], t[1] - at[1], t[2] - at[2])) * 3, 0),
        c = crowd - (Math.sign(toward.at[k] - r.at[k]) === dir ? 3 : 0) + Math.abs(v - r.at[j]) / r.sz[j];
      // The car needs somewhere to stand outside the wall.
      const car = { at: [at[0], at[1] - 1, at[2]], sz: [5, 7, 5] };
      car.at[k] += dir * 2.6;
      const blocked = [...rooms.values()].some((o) => o !== r && o.at && clash(car, o));
      const score = c + (blocked ? 8 : 0);
      if (!best || score < best.c) best = { at, face, c: score };
    }
  }
  return best;
}

const standing = new Set();
if (arg('from')) for (const [id, p] of Object.entries((await import(pathToFileURL(resolve(arg('from'))).href)).places.rooms)) (rooms.get(id).at = p.at), (rooms.get(id).sz = p.size);
let bad = 0;
for (const id of arg('from') ? [] : ORDER) {
  const mine = [...rooms.values()].filter((r) => !standing.has(r) && (r.region.id === id || EARLY[id]?.includes(r.id)));
  if (only.length && !only.includes(id)) {
    for (const r of mine) ({ at: r.at, size: r.sz } = old.rooms[r.id]);
  } else {
    let best = null;
    for (let t = 0; t < +arg('tries', 2); t++) {
      for (const r of mine) if (!r.fixed) r.sz = SIZE[r.region.id][r.id.split('.')[1]].slice(0, 3);
      const res = fit(id, standing);
      if (!best || res.score < best.res.score) best = { res, keep: mine.map((r) => [r, [...r.at], [...r.sz]]) };
      if (!res.broken.length && !res.hits.length && t >= 1) break;
    }
    for (const [r, at, sz] of best.keep) (r.at = at), (r.sz = sz);
    const { broken, hits, score } = best.res;
    bad += broken.length + hits.length;
    console.log(`${id}: ${mine.length} rooms, ${broken.length} doors without a wall, ${hits.length} overlaps, ${score.toFixed(1)}`);
    for (const e of broken) console.log(`   ${e.d.id} ${e.a.id} - ${e.b.id} (${e.d.kind})`);
    for (const h of hits) console.log(`   ${h.join(' overlaps ')}`);
  }
  for (const r of mine) standing.add(r);
}
if (!only.length) {
  const left = settle(+arg('settle', 4000000));
  bad = 0;
  console.log(`together: ${left.broken.length} doors without a wall (${left.broken.map((e) => e.d.id).join(' ')}), ${left.hits.length} overlaps, ${left.rank.toFixed(0)} from ideal`);
}
const taken = new Map([...rooms.keys()].map((k) => [k, []])),
  hung = {};
for (const e of [...doors].sort((p, q) => +p.far - +q.far)) {
  const ta = taken.get(e.a.id),
    tb = taken.get(e.b.id);
  if (e.far) {
    const A = stop(e.a, e.b, ta),
      B = stop(e.b, e.a, tb);
    ta.push(A.at), tb.push(B.at);
    hung[e.d.id] = { at: A.at, face: A.face, atB: B.at, faceB: B.face };
  } else {
    const h = hang(e, [...ta, ...tb]);
    if (!h) {
      console.log(`   no wall for ${e.d.id} (${e.a.id} - ${e.b.id})`);
      bad++;
      continue;
    }
    ta.push(h.at), tb.push(h.at);
    hung[e.d.id] = { at: h.at, face: h.face };
  }
}
const line = (o) => JSON.stringify(o).replace(/"(\w+)":/g, ' $1: ').replace(/"/g, "'").replace(/,/g, ', ').replace(/\{ /g, '{ ').replace(/\}/g, ' }').replace(/ {2,}/g, ' ');
writeFileSync(
  FILE,
  `/**
 * Where every room and door is, metres in the world. Written by tools/underloom/plan/layout.mjs; small changes by hand are fine as long as
 * \`node tools/underloom/plan.mjs --space\` still passes.
 */
import type { DoorPlan, P3 } from '../types';

export const places: { rooms: Record<string, { at: P3; size: P3 }>; doors: Record<string, Pick<DoorPlan, 'at' | 'face' | 'atB' | 'faceB'>> } = {
  rooms: {
${[...rooms.values()].map((r) => `    '${r.id}': ${line({ at: r.at, size: r.sz })},`).join('\n')}
  },
  doors: {
${Object.entries(hung).map(([k, v]) => `    '${k}': ${line(v)},`).join('\n')}
  },
};
`,
);
console.log(bad ? `${bad} faults` : 'everything stands');
