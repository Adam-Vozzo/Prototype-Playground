#!/usr/bin/env node
// Works out docs/underloom/anatomy.md from the plan, the places and world/frame.ts, and checks that the loom's frame stands in nobody's way.
//   node tools/underloom/anatomy/make.mjs            writes the page
//   node tools/underloom/anatomy/make.mjs --check    only says what is wrong; ends with 1 if anything is
//   node tools/underloom/anatomy/make.mjs --room thrums.tollroad      prints one room's part
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { bears, heard as sounds, rules, seams, judged } from './words.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../../..'),
  W = pathToFileURL(ROOT).href + '/src/prototypes/underloom/world/',
  PAGE = ROOT + '/docs/underloom/anatomy.md';
const { regions } = await import(W + 'plan/index.ts'),
  { Atlas } = await import(W + 'atlas.ts'),
  F = await import(W + 'frame.ts'),
  Land = await import(W + 'land.ts');
const atlas = new Atlas(regions),
  arg = (k) => (process.argv.includes('--' + k) ? (process.argv[process.argv.indexOf('--' + k) + 1] ?? true) : null),
  n1 = (v) => String(+v.toFixed(1) + 0),
  faults = [];

/* ---------- boxes ---------- */
const R = [...atlas.rooms].map(([id, r]) => {
  const [x, y, z] = r.plan.at,
    [w, h, d] = r.plan.size;
  return { id, r, plan: r.plan, open: !!r.plan.open, lo: [x - w / 2, y, z - d / 2], hi: [x + w / 2, y + h, z + d / 2], at: [x, y, z] };
});
const byId = new Map(R.map((b) => [b.id, b]));
const lap = (a, b, i) => Math.min(a.hi[i], b.hi[i]) - Math.max(a.lo[i], b.lo[i]);
const NAME = { n: 'north', s: 'south', e: 'east', w: 'west', t: 'above', b: 'below' },
  SIDE = { n: [2, -1], s: [2, 1], e: [0, 1], w: [0, -1], t: [1, 1], b: [1, -1] };
const LAND = { n: 'the cliff', s: 'the Downs', e: 'the east bank', w: 'the west slope', b: 'the ground' };
/** What lies beyond a side of a room: the nearest rooms that cover a good part of it, and how far the ground is, or what still stands of the mill's north wall. */
function beyond(b, side) {
  const [ax, s] = SIDE[side],
    [u, v] = [0, 1, 2].filter((i) => i !== ax),
    face = s > 0 ? b.hi[ax] : b.lo[ax],
    size = (b.hi[u] - b.lo[u]) * (b.hi[v] - b.lo[v]);
  const list = R.filter((c) => c !== b && lap(b, c, u) > 1 && lap(b, c, v) > 1)
    .map((c) => ({ id: c.id, gap: s > 0 ? c.lo[ax] - face : face - c.hi[ax], part: (lap(b, c, u) * lap(b, c, v)) / size }))
    .filter((c) => c.gap > -0.01 && c.part > 0.06)
    .sort((p, q) => p.gap - q.gap);
  const near = list.filter((c) => c.gap <= (list[0]?.gap ?? 0) + 14).slice(0, 3),
    [x, y, z] = b.lo.map((v, i) => (v + b.hi[i]) / 2);
  if (ax === 1) return { near, land: s < 0 ? b.lo[1] - Land.ground(x, z) : Infinity };
  // Along the level from the middle of that side until the ground is higher.
  let land = 0;
  while (land < 400 && Land.ground(ax ? x : face + s * land, ax ? face + s * land : z) < y) land += 2;
  return { near, land: land < 400 ? land : Infinity };
}

/* ---------- does the frame stand in anybody's way? ---------- */
const DIR = { n: [0, -1], s: [0, 1], e: [1, 0], w: [-1, 0] };
for (const b of R) {
  const pieces = F.here(b.r);
  for (const d of Object.values(atlas.doorways(b.id))) {
    const level = d.face === 'up' || d.face === 'down',
      [nx, nz] = DIR[d.face] ?? [0, 0],
      half = d.wide / 2 + 0.4,
      [x, y, z] = d.at;
    // The opening, and four metres to stand in before it.
    const lo = level ? [x - half, y - 1, z - half] : [Math.min(x - (nx ? 0 : half), x - nx * 4), y, Math.min(z - (nz ? 0 : half), z - nz * 4)],
      hi = level ? [x + half, y + 3, z + half] : [Math.max(x + (nx ? 0 : half), x - nx * 4), y + d.high + 0.5, Math.max(z + (nz ? 0 : half), z - nz * 4)];
    for (const p of pieces) if ([0, 1, 2].every((i) => p.max[i] > lo[i] + 0.01 && p.min[i] < hi[i] - 0.01)) faults.push(`${b.id}: ${p.name} stands in door ${d.id}`);
  }
  for (const { g, a, b: e } of F.great(b.r))
    for (const d of Object.values(atlas.doorways(b.id)))
      for (let t = 0; t <= 1; t += 0.02) {
        const [x, y, z] = a.map((v, i) => v + (e[i] - v) * t),
          near = d.wide / 2 + g.r + 0.3;
        if (Math.abs(x - d.at[0]) > near || Math.abs(z - d.at[2]) > near || y < d.at[1] - 1 - g.r || y > d.at[1] + d.high + g.r) continue;
        faults.push(`${b.id}: ${g.name} stands in door ${d.id}`);
        break;
      }
  const [w, , deep] = b.plan.size,
    top = ['crown', 'harness.crownstair', 'cards.stormdoor'].some((s) => b.id.startsWith(s));
  for (const p of pieces) if (p.sort === 'post' && ((p.max[0] - p.min[0]) * (p.max[2] - p.min[2])) / (w * deep) > 0.2) faults.push(`${b.id}: ${p.name} takes up more than a fifth of it`);
  if ([0, 1, 2].some((i) => b.lo[i] < F.gorge.min[i] - 0.01 || (!top && b.hi[i] > F.gorge.max[i] + 0.01))) faults.push(`${b.id} sticks out of the gorge`);
  if (!bears[b.id]) faults.push(`${b.id}: nobody has said what bears it (words.mjs)`);
}
for (const id of Object.keys(bears)) if (!byId.has(id)) faults.push(`words.mjs speaks of ${id}, which is no room`);
const borders = [...atlas.doors.values()].filter((d) => d.a.split('.')[0] !== d.b.split('.')[0]);
for (const d of borders) if (!seams[d.id]) faults.push(`door ${d.id} joins two regions and has no seam in words.mjs`);
/** What one hears first of the other side, from both ends. */
const heard = (d) => [d.a, d.b].map((id) => id.split('.')[0]).map((g, i, two) => `from ${byId.get(i ? d.b : d.a).plan.name}: ${sounds[two[1 - i]]}`).join('; ');
for (const s of faults) console.error('wrong: ' + s);
if (process.argv.includes('--check')) {
  console.log(faults.length ? `${faults.length} things wrong` : `The frame is clear of all ${atlas.doors.size} doors, and every room and border is accounted for.`);
  process.exit(faults.length ? 1 : 0);
}

/* ---------- what one sees ---------- */
const regionOf = (id) => atlas.rooms.get(id).region.title;
const POINTS = ['north', 'north-north-east', 'north-east', 'east-north-east', 'east', 'east-south-east', 'south-east', 'south-south-east', 'south', 'south-south-west', 'south-west', 'west-south-west', 'west', 'west-north-west', 'north-west', 'north-north-west'];
function bearing(v) {
  const up = (Math.atan2(v[1], Math.hypot(v[0], v[2])) * 180) / Math.PI,
    a = ((Math.atan2(v[0], -v[2]) * 180) / Math.PI + 360) % 360;
  if (Math.abs(up) > 75) return up > 0 ? 'straight up' : 'straight down';
  return `${POINTS[Math.round(a / 22.5) % 16]}${Math.abs(up) < 8 ? ', level' : `, ${Math.abs(Math.round(up))}° ${up > 0 ? 'up' : 'down'}`}`;
}
const N = 6000,
  rays = Array.from({ length: N }, (_, i) => {
    const y = 1 - (2 * (i + 0.5)) / N,
      a = i * 2.399963,
      q = Math.sqrt(1 - y * y);
    return [Math.cos(a) * q, y, Math.sin(a) * q];
  });
function hit(o, d, lo, hi) {
  let t0 = 0,
    t1 = Infinity;
  for (const i of [0, 1, 2]) {
    const inv = 1 / (d[i] || 1e-9),
      a = (lo[i] - o[i]) * inv,
      b = (hi[i] - o[i]) * inv;
    t0 = Math.max(t0, Math.min(a, b));
    t1 = Math.min(t1, Math.max(a, b));
  }
  return t0 <= t1 ? t0 : -1;
}
/** Every place a line from this point ends at: closed rooms are solid, open ones are air. */
function views(b, eye) {
  const seen = new Map();
  for (const d of rays) {
    let best = null,
      t = Infinity;
    const next = (key, far, name) => far > 0.5 && far < t && ((t = far), (best = { key, name }));
    for (const c of R) if (c !== b && (!c.open || c.id === 'selvage.town')) next(c.id, hit(eye, d, c.lo, c.hi));
    for (const m of F.members) if (m.sort !== 'joist') next(m.id, hit(eye, d, m.min, m.max), m.name);
    if (!best) continue;
    const e = seen.get(best.key) ?? { ...best, n: 0, sum: [0, 0, 0], near: Infinity };
    e.n++;
    for (const i of [0, 1, 2]) e.sum[i] += d[i];
    e.near = Math.min(e.near, t);
    seen.set(best.key, e);
  }
  return [...seen.values()].filter((e) => e.n > N * 0.0012).sort((p, q) => q.n - p.n);
}
/** Rooms that look out without being open: where from, in the room's own space. */
const windows = {
  'thrums.stair': [15, 28, 0],
  'creel.hoist': [8.5, 80, 0],
  'creel.flue': [0, 103, 0],
  'creel.highracks': [0, 32, -18.5],
  'selvage.undercroft': [0, 2, 0],
  'selvage.town': [0, 6, 0],
  'selvage.mooring': [0, 40, 0],
  'drifts.vent': [0, 2, 0],
};

/* ---------- writing it ---------- */
const box = (p) => `x ${n1(p.min[0])}..${n1(p.max[0])}, y ${n1(p.min[1])}..${n1(p.max[1])}, z ${n1(p.min[2])}..${n1(p.max[2])}`,
  bar = (b, m, i, o) => `${n1(Math.max(b.lo[i], m.min[i]) - o[i])}..${n1(Math.min(b.hi[i], m.max[i]) - o[i])}`;
function part(b) {
  const o = b.at,
    [w, h, d] = b.plan.size,
    own = b.id.split('.')[0],
    L = [`#### ${b.id}, ${b.plan.name}${b.open ? ' (open)' : ''}`, '', `Box ${w} x ${h} x ${d}, the middle of its floor at world (${o.join(', ')}).`, `- **Bears it:** ${bears[b.id]}`];
  const pieces = F.here(b.r);
  for (const p of pieces) {
    const goes = [...p.open].map((s) => NAME[s]).join(', '),
      first = Math.ceil((b.lo[1] + 1.7) / 10) * 10;
    L.push(`- **In it:** ${p.name}, ${box(p)}${goes ? `; goes on ${goes}` : ''}.${p.sort === 'post' ? ` Its numbers start with ${F.numeral(first)} at y ${n1(first - o[1])}, then every 10 m.` : ''}`);
  }
  for (const { g, a, b: e } of F.great(b.r)) L.push(`- **Through it:** ${g.name}, ${g.r * 2} m ${g.strip ? 'wide' : 'thick'}, from ${a.map(n1).join(', ')} to ${e.map(n1).join(', ')}. The engine draws it.`);
  const mine = new Set(pieces.map((p) => p.id)),
    long = (m) => !m.far && m.sort !== 'post' && !mine.has(m.id) && Math.min(b.hi[0], m.max[0]) - Math.max(b.lo[0], m.min[0]) > 0.5 && Math.min(b.hi[2], m.max[2]) - Math.max(b.lo[2], m.min[2]) > 0.5,
    say = (m) => `${m.name} (${m.along === 'x' ? `z ${bar(b, m, 2, o)}` : `x ${bar(b, m, 0, o)}`}, y ${n1(m.min[1] - o[1])}..${n1(m.max[1] - o[1])})`;
  const up = F.members.filter((m) => long(m) && m.min[1] >= b.hi[1] - 0.01).sort((p, q) => p.min[1] - q.min[1]),
    down = F.members.filter((m) => long(m) && m.max[1] <= b.lo[1] + 0.01).sort((p, q) => q.max[1] - p.max[1]);
  if (up.length && ['thrums', 'harness', 'selvage', 'moth'].includes(own)) L.push(`- **Over it, to tie to:** ${up.slice(0, 4).map(say).join('; ')}.`);
  if (down.length && ['creel', 'selvage', 'crown', 'reed', 'cards'].includes(own)) L.push(`- **Under it, to stand on:** ${down.slice(0, 2).map(say).join('; ')}.`);
  const sides = ['n', 's', 'e', 'w', 't', 'b'].map((s) => {
    const { near, land } = beyond(b, s),
      bits = near.map((c) => `${c.id}${c.gap < 0.05 ? '' : ` ${n1(c.gap)} m off`}`);
    if (land < (near.length ? near[0].gap + 30 : 400)) bits.push(land <= 0 ? (s === 'b' ? 'in the ground' : b.lo[0] < 0 ? 'in the west slope' : 'in the east bank') : `${LAND[s]} ${n1(land)} m off`);
    return `${NAME[s]} ${bits.join(', ') || 'air'}`;
  });
  L.push(`- **Next to it:** ${sides.join('; ')}.`);
  const eye = windows[b.id] ?? (b.open ? [0, Math.min(8, h / 3), 0] : null);
  if (eye) {
    const list = views(b, eye.map((v, i) => v + o[i]))
      .slice(0, 14)
      .map((e) => `${e.name ?? `${e.key}, ${regionOf(e.key).replace(/^The /, 'the ')},`} ${bearing(e.sum)}, ${Math.round(e.near)} m`);
    L.push(`- **Seen from it** (from ${eye.map(n1).join(', ')}): ${list.join('; ')}.`);
  }
  return L.join('\n');
}
if (arg('room')) {
  console.log(part(byId.get(arg('room'))));
  process.exit(0);
}
const table = F.members
  .filter((m) => m.sort !== 'joist')
  .map((m) => `| ${m.name} | ${m.min.map(n1).join(', ')} | ${m.max.map(n1).join(', ')} | ${m.on} | ${R.filter((b) => F.here(b.r).some((p) => p.id === m.id)).map((b) => b.id).join(', ') || '(seen, not touched)'} |`);
const head = readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'head.md'), 'utf8').trimEnd(),
  list = Object.entries(judged);
const page = [
  head,
  '',
  '### Every member, in world metres',
  '',
  '| | Lowest corner x, y, z | Highest corner | Rests on | Rooms it passes through |',
  '| --- | --- | --- | --- | --- |',
  ...table,
  `| Selvage's six joists | x -20, -12, -4, 4, 12, 20 (2.4 wide), y -20, z -54 | y -16, z 88 | the sill, the toll beam, the south girt | ${R.filter((b) => F.here(b.r).some((p) => p.sort === 'joist')).map((b) => b.id).join(', ')} |`,
  '',
  '### One great thing for each region',
  '',
  "Something that runs through at least four rooms, always at the same place in the world. Whoever has seen it in two rooms knows how they lie. `frame(m, r)` puts it into your rooms like a Post; say what it's for, let people hang things on it.",
  '',
  '| Region | What | Rooms, in its order |',
  '| --- | --- | --- |',
  "| Selvage | the shuttle's hull and the six joists it lies on | town, undercroft, cellar, and the Slipway under its prow |",
  '| Thrums | the toll beam | tollroad, ropewalk, westfray, gallery, and the undercroft |',
  '| Drifts | the wind main, riveted sheet iron 2.6 m thick (built by the Drifts themselves) | pickerhall, fold, field, walk |',
  '| Treadles | the axle | left, crankhall, eelrace, right |',
  '| Reed | the west sword arm | armfoot, dents, and the Crown\'s swordarm |',
  "| Roll | the beam and the cloth's own turns | galleries, rubbings, names, core |",
  ...F.greats.map((g) => {
    const on = [];
    for (let i = 1; i < g.path.length; i++)
      for (let t = 0; t < 1; t += 0.01) {
        const p = g.path[i - 1].map((v, k) => v + (g.path[i][k] - v) * t),
          r = R.find((b) => p.every((v, k) => v >= b.lo[k] && v <= b.hi[k]));
        if (r && !on.includes(r.id)) on.push(r.id);
      }
    return `| ${regions.find((r) => r.id === g.region).title.replace(/^The /, '')} | ${g.name} | ${on.map((id) => id.replace(g.region + '.', '')).join(', ')} |`;
  }),
  '',
  '## 3. Seams',
  '',
  'A border is forty metres long, twenty on each side of its door: over them stuff, light and sound of the two places mix, and the loudest steady sound of the next one is heard first, before anything of it is seen. Both builders do their half; whoever builds second looks at what the first did. One thing crosses every border whole.',
  '',
  '| Door | From, to | What crosses it | What has got from the first into the second | And back | Heard first |',
  '| --- | --- | --- | --- | --- | --- |',
  ...borders.map((d) => `| ${d.id} | ${d.a}, ${d.b} | ${[...(seams[d.id] ?? ['', '', '']), heard(d)].join(' | ')} |`),
  '',
  '## 4. The judge',
  '',
  'Each room is looked at from every door and every view, against the seven rules in [world.md](world.md) §3 and the test: could somebody who knows nothing say what holds the ground up, what is below it, and what kind of place it belongs to?',
  '',
  list.length ? '| Room | Passes | When | What was seen |\n| --- | --- | --- | --- |\n' + list.map(([id, [ok, when, why]]) => `| ${id} | ${ok} | ${when} | ${why} |`).join('\n') : 'Nothing has been judged yet.',
  '',
  '## 5. Every room',
  '',
  "Written by script; the first line of each by hand. x is east, y up, z south, counted from the middle of the bottom of the room's box, as in `shape`.",
  '',
  ...regions.flatMap((g) => [`### ${g.title}`, '', rules[g.id], '', ...R.filter((b) => b.id.startsWith(g.id + '.')).flatMap((b) => [part(b), ''])]),
].join('\n');
writeFileSync(PAGE, page.trimEnd() + '\n');
console.log(`${PAGE}: ${page.split('\n').length} lines, ${R.length} rooms, ${borders.length} seams${faults.length ? `, ${faults.length} THINGS WRONG` : ''}`);
