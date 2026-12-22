// Every world a name can make has to look right before anyone touches it.
// Run: node scripts/test-strata-scenes.mjs [biome] [names]
import { bakeRect, planOf } from '../src/prototypes/strata/engine/bake.ts';
import { bestView, compose } from '../src/prototypes/strata/engine/compose.ts';
import { pack, unpack } from '../src/prototypes/strata/engine/pack.ts';
import { hash } from '../src/prototypes/strata/engine/rng.ts';
import { BIOMES, CELL, D, GH, GW, WH, WW } from '../src/prototypes/strata/engine/world.ts';
import { Editor } from '../src/prototypes/strata/ui/editor.ts';

const ONLY = process.argv[2] ? [process.argv[2]] : BIOMES;
const NAMES = Number(process.argv[3] ?? 20);
let failed = 0;
const fail = (m) => {
  failed++;
  console.log('  FAIL ' + m);
};

/** Share of the opening view taken by each depth, from real voxels. */
function shares(r, items) {
  const x0 = Math.round(Math.max(9, Math.min(WW - 243, bestView(r).x + 3)));
  const box = { x: x0, y: 30, w: 234, h: 500 };
  const v = bakeRect(r, items, box);
  const n = [0, 0, 0, 0];
  let all = 0;
  for (let y = 0; y < box.h; y += 4)
    for (let x = 0; x < box.w; x += 4) {
      all++;
      let z = 0;
      while (z < D && !v[((z * box.h + y) * box.w + x) * 2]) z++;
      n[Math.floor(z / 10)]++;
    }
  return n.map((k) => k / all);
}

/** Things tied to nothing, and masses resting on nothing. */
function loose(r, items) {
  const solid = [0, 1, 2].map((b) => Uint8Array.from(r.mass[b], (m) => (m ? 1 : 0)));
  const fill = (b, p) => {
    for (let y = Math.floor(p.y / CELL); y < Math.ceil(p.y / CELL + p.h); y++) for (let x = Math.floor(p.x / CELL); x < Math.ceil(p.x / CELL + p.w); x++) if (x >= 0 && y >= 0 && x < GW && y < GH) solid[b][y * GW + x] ||= 2;
  };
  for (const i of items) if (i.piece) fill(i.piece.band, i.piece);
  const near = (b, x, y, k = 1) => {
    if (x < 6 || x > WW - 6 || y < 6 || y > WH - 6) return true; // leaves the frame
    for (let j = -k; j <= k; j++) for (let i = -k; i <= k; i++) if (solid[b][(Math.floor(y / CELL) + j) * GW + Math.floor(x / CELL) + i]) return true;
    return false;
  };
  const out = [];
  for (const i of items) {
    const s = i.strung;
    if (s) {
      if (!near(Math.floor(s.z0 / 10), s.x0, s.y0)) out.push(`${s.kind} starts in the air at ${s.x0 | 0},${s.y0 | 0}`);
      if (s.sag >= 0 && !near(Math.floor(s.z1 / 10), s.x1, s.y1)) out.push(`${s.kind} ends in the air at ${s.x1 | 0},${s.y1 | 0}`);
    }
  }
  // Flood each depth from the world's edges, crossing chains and cables, and see what isn't reached.
  for (let b = 0; b < 3; b++) {
    const seen = new Uint8Array(GW * GH);
    const stack = [];
    const push = (i) => {
      if (!seen[i] && solid[b][i]) {
        seen[i] = 1;
        stack.push(i);
      }
    };
    for (let x = 0; x < GW; x++) push(x), push((GH - 1) * GW + x);
    for (let y = 0; y < GH; y++) push(y * GW), push(y * GW + GW - 1);
    const ties = items.filter((i) => i.strung && i.strung.sag >= 0 && Math.floor(i.strung.z0 / 10) === b && Math.floor(i.strung.z1 / 10) === b).map((i) => i.strung);
    const cell = (x, y) => Math.max(0, Math.min(GH - 1, Math.floor(y / CELL))) * GW + Math.max(0, Math.min(GW - 1, Math.floor(x / CELL)));
    for (let more = true; more; ) {
      more = false;
      while (stack.length) {
        const i = stack.pop();
        const x = i % GW;
        const y = (i / GW) | 0;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (x + dx >= 0 && x + dx < GW && y + dy >= 0 && y + dy < GH) push((y + dy) * GW + x + dx);
      }
      for (const t of ties) {
        const ends = [cell(t.x0, t.y0), cell(t.x1, t.y1)];
        const spots = ends.map((e) => [0, 1, -1, GW, -GW, GW + 1, GW - 1, -GW + 1, -GW - 1].map((o) => e + o).filter((o) => o >= 0 && o < GW * GH));
        const a = spots[0].some((o) => seen[o]);
        const c = spots[1].some((o) => seen[o]);
        if (a !== c) for (const o of spots[a ? 1 : 0]) if (!seen[o] && solid[b][o]) { push(o); more = true; }
      }
    }
    let lost = 0;
    let at = -1;
    for (let i = 0; i < GW * GH; i++) if (solid[b][i] === 1 && !seen[i] && !lost++) at = i;
    if (lost > 0) out.push(`${lost} cells float in depth ${b}, first at ${at % GW},${(at / GW) | 0}`);
  }
  return out;
}

const body = (i) => JSON.stringify({ ...(i.piece ?? i.plant ?? i.strung), id: 0, grown: 0 });
const text = (r) => JSON.stringify(r, (k, v) => (ArrayBuffer.isView(v) ? [...v] : v));

for (const biome of ONLY) {
  const seen = [];
  const lay = new Set();
  for (let n = 1; n <= NAMES; n++) {
    const seed = `name ${n}`;
    const r = compose(biome, seed);
    const items = planOf(r);
    const [front, mid, back, sky] = shares(r, items);
    seen.push([front, mid, back, sky]);
    lay.add(r.pieces.map((p) => p.kind).join());
    const low = biome === 'kilns' ? 0.05 : 0.12;
    const say = `${biome} "${seed}" front ${(front * 100) | 0}% middle ${(mid * 100) | 0}% back ${(back * 100) | 0}% sky ${(sky * 100) | 0}%`;
    if (front < 0.12 || front > 0.52) fail(`${say}: too ${front < 0.12 ? 'little' : 'much'} dark foreground`);
    if (sky < low || sky > 0.52) fail(`${say}: sky`);
    if (mid < 0.12) fail(`${say}: nothing in the middle`);
    if (back < 0.04) fail(`${say}: no far plane`);
    const l = loose(r, items);
    if (l.length) fail(`${biome} "${seed}": ${l.slice(0, 3).join('; ')}`);
    if (items.length > 900) fail(`${biome} "${seed}": ${items.length} things`);
  }
  const mean = [0, 1, 2, 3].map((k) => Math.round((seen.reduce((a, s) => a + s[k], 0) / seen.length) * 100));
  console.log(`${biome}: ${NAMES} names, ${lay.size} different line-ups. Average front ${mean[0]}%, middle ${mean[1]}%, back ${mean[2]}%, sky ${mean[3]}%`);

  // Keep something generated, then reroll 50 times and push every slider both ways. It must not change at all.
  const ed = new Editor();
  ed.load(compose(biome, 'kept'));
  const pickOne = (f) => planOf(ed.r).filter((i) => !i.mine && f(i)).sort((a, b) => hash(a.id) - hash(b.id))[0];
  const kept = [];
  for (const f of [(i) => i.piece && i.piece.kind !== 'post', (i) => i.plant, (i) => i.strung]) {
    const it = pickOne(f);
    ed.begin();
    kept.push([ed.keep(it), body(it)]);
    ed.commit();
  }
  const before = [text(ed.r.mass), JSON.stringify(ed.r.pieces)];
  const gone = pickOne((i) => i.plant || i.strung);
  ed.remove(gone);
  const same = (why) => {
    const plan = planOf(ed.r);
    for (const [id, was] of kept) {
      const i = plan.find((q) => q.id === id);
      if (!i || body(i) !== was) fail(`${biome}: a kept thing changed after ${why}`);
    }
    if (plan.some((q) => q.id === gone.id)) fail(`${biome}: a removed thing grew back after ${why}`);
  };
  for (let k = 0; k < 50; k++) {
    ed.again(k % 3 === 0 ? 'all' : k % 3 === 1 ? k % 2 : { x: k, y: 20, r: 6 });
    if (k % 5 === 4) same(`${k + 1} rerolls`);
  }
  for (const s of ['overgrown', 'ruined', 'wet', 'foggy', 'water'])
    for (const v of [0, s === 'water' ? 260 : 1]) {
      ed.begin();
      ed.mood({ [s]: v });
      ed.commit();
      same(`${s} at ${v}`);
    }
  if (text(ed.r.mass) !== before[0] || JSON.stringify(ed.r.pieces) !== before[1]) fail(`${biome}: rerolling moved shapes or pieces`);

  // Saved, linked and read back, a world is the same world.
  const s = await pack(ed.r);
  const back = await unpack(s);
  const round = (r) => text({ ...r, mood: Object.fromEntries(Object.entries(r.mood).map(([k, v]) => [k, typeof v === 'number' ? Math.round(v * 1000) / 1000 : v])), pieces: r.pieces.map((p) => Math.round(p.x)), strung: r.strung.map((p) => Math.round(p.x0)) });
  if (!back || round(back) !== round(ed.r)) fail(`${biome}: a world changed when saved`);
  console.log(`${biome}: kept things held, link is ${s.length} characters`);
}
// Nonsense links are refused, not crashed on.
for (const bad of ['', 'x', 'd', 'dAAAA', 'r' + 'A'.repeat(50), 'd' + 'Z'.repeat(400), '{}']) if ((await unpack(bad)) !== null) fail(`accepted a bad link: ${bad.slice(0, 12)}`);

console.log(failed ? `${failed} failed` : 'All good');
process.exit(failed ? 1 : 0);
