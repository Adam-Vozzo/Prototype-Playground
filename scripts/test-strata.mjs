// The promise behind Strata: rebuilding a small area gives exactly the same bytes as rebuilding everything.
// Run: node scripts/test-strata.mjs [edits] [biome]
import { bakeRect, changed, planOf } from '../src/prototypes/strata/engine/bake.ts';
import { compose } from '../src/prototypes/strata/engine/compose.ts';
import { STRUNG } from '../src/prototypes/strata/engine/pack.ts';
import { PIECES } from '../src/prototypes/strata/engine/pieces.ts';
import { rng } from '../src/prototypes/strata/engine/rng.ts';
import { BIOMES, CELL, D, FULL, GH, GROW, GW, MATERIALS, WH, WW, cloneRecipe } from '../src/prototypes/strata/engine/world.ts';
import { Editor } from '../src/prototypes/strata/ui/editor.ts';

const EDITS = Number(process.argv[2] ?? 204);
const EVERY = 17;
const ONLY = process.argv[3] ? [process.argv[3]] : BIOMES;
let failed = 0;
const fail = (m) => {
  failed++;
  console.log('  FAIL ' + m);
};

function patch(all, rect, data) {
  const row = rect.w * 2;
  for (let z = 0, o = 0; z < D; z++)
    for (let y = 0; y < rect.h; y++, o += row) all.set(data.subarray(o, o + row), ((z * WH + rect.y + y) * WW + rect.x) * 2);
}
function cutOut(all, rect) {
  const row = rect.w * 2;
  const out = new Uint8Array(row * rect.h * D);
  for (let z = 0, o = 0; z < D; z++)
    for (let y = 0; y < rect.h; y++, o += row) out.set(all.subarray(((z * WH + rect.y + y) * WW + rect.x) * 2).subarray(0, row), o);
  return out;
}
function firstDiff(a, b) {
  let n = 0;
  let at = -1;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i] && !n++) at = i >> 1;
  return n ? `${n} bytes, first at x ${at % WW}, y ${Math.floor(at / WW) % WH}, slice ${Math.floor(at / WW / WH)}` : '';
}

/** One random change, made the way a person makes it. */
function edit(ed, items, R) {
  const band = R.int(0, 2);
  const cx = R.int(0, GW - 1);
  const cy = R.int(0, GH - 1);
  const dab = (s) => {
    const out = [];
    for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) if (cx + i < GW && cy + j < GH) out.push({ band, x: cx + i, y: cy + j });
    return out;
  };
  const any = (f) => {
    const list = items.filter(f);
    return list.length ? R.pick(list) : null;
  };
  const kind = R.int(0, 13);
  if (kind === 13 && ed.canUndo) {
    ed.undo();
    return 'undo';
  }
  ed.begin();
  const name = (() => {
    switch (kind) {
      case 0:
      case 1:
        ed.build(band, dab(R.int(1, 6)), R.pick(MATERIALS));
        return 'build';
      case 2:
        ed.carve(band, dab(R.int(1, 6)), items);
        return 'carve';
      case 3: {
        // Straight through something standing there, so holes in pieces get tested too.
        const it = any((i) => i.piece);
        if (!it) return 'nothing';
        const p = it.piece;
        const x = Math.floor(p.x / CELL + p.w / 2);
        const y = Math.floor(p.y / CELL + p.h / 2);
        const cells = [0, 1, 2, 3].map((i) => ({ band: p.band, x: x + (i & 1), y: y + (i >> 1) })).filter((c) => c.x >= 0 && c.y >= 0 && c.x < GW && c.y < GH);
        ed.carve(p.band, cells, items);
        return 'carve ' + p.kind;
      }
      case 4:
      case 5: {
        const by = R.chance(0.5) ? R.int(1, 15) : -R.int(1, 15);
        ed.grow(band, R.int(0, GROW.length - 1), dab(R.int(2, 6)), by);
        return `grow ${by}`;
      }
      case 6: {
        const def = R.pick(PIECES);
        ed.place(def.id, band, cx * CELL, cy * CELL);
        return 'place ' + def.id;
      }
      case 7: {
        const k = R.pick(STRUNG);
        ed.string(k, band, cx * CELL, cy * CELL, R.int(0, WW - 1), R.int(0, WH - 1));
        return 'string ' + k;
      }
      case 8: {
        const it = any((i) => !i.mine);
        if (it) ed.keep(it);
        return 'keep ' + (it?.piece ?? it?.plant ?? it?.strung)?.kind;
      }
      case 9: {
        const it = any(() => true);
        if (it) ed.swap(it);
        return 'swap ' + (it?.piece ?? it?.plant ?? it?.strung)?.kind;
      }
      case 10: {
        const it = any(() => true);
        if (it) ed.remove(it);
        return 'remove ' + (it?.piece ?? it?.plant ?? it?.strung)?.kind;
      }
      case 11: {
        const it = any((i) => i.mine && i.piece);
        if (it) ed.scale(it.id, R.chance(0.5) ? 1.25 : 0.8);
        return 'scale ' + it?.piece.kind;
      }
      default:
        ed.again({ x: cx, y: cy, r: R.int(2, 5) });
        return 'again';
    }
  })();
  ed.commit();
  return name;
}

const t0 = performance.now();
let partMs = 0;
let parts = 0;
for (const biome of ONLY) {
  const k = BIOMES.indexOf(biome);
  const R = rng(1234 + k);
  const ed = new Editor();
  const start = compose(biome, 'test ' + k);
  if (biome === 'glass') start.mood.ruined = 0.9;
  ed.load(start);
  let r = cloneRecipe(ed.r);
  let items = planOf(r);
  const all = bakeRect(r, items, FULL);
  const kinds = [];
  const did = {};
  for (let n = 1; n <= EDITS / ONLY.length; n++) {
    kinds.push(edit(ed, items, R));
    const next = cloneRecipe(ed.r);
    const plan = planOf(next);
    const rects = changed(r, items, next, plan);
    if (rects.length) did[kinds.at(-1).split(' ')[0]] = (did[kinds.at(-1).split(' ')[0]] ?? 0) + 1;
    const a = performance.now();
    for (const q of rects) {
      const data = bakeRect(next, plan, q);
      if (kinds.at(-1).startsWith('keep')) {
        const was = cutOut(all, q);
        const d = was.findIndex((v, i) => v !== data[i]);
        if (d >= 0) fail(`${biome} edit ${n}: ${kinds.at(-1)} changed the picture`);
      }
      patch(all, q, data);
    }
    partMs += performance.now() - a;
    parts++;
    r = next;
    items = plan;
    if (n % EVERY === 0) {
      const d = firstDiff(all, bakeRect(r, items, FULL));
      if (d) {
        fail(`${biome} after ${n} edits (${kinds.slice(-EVERY).join(', ')}): ${d}`);
        break;
      }
    }
  }
  console.log(`${biome}: edits that led to a redraw: ${Object.entries(did).map(([k, n]) => `${k} ${n}`).join(', ')}`);
  if (EDITS / ONLY.length >= 100) for (const k of ['build', 'carve', 'grow', 'place', 'string', 'swap', 'remove', 'again', 'undo']) if (!did[k]) fail(`${biome}: ${k} never did anything`);
}
console.log(`partial = full: ${parts} edits, ${Math.round(partMs / parts)} ms each, ${Math.round((performance.now() - t0) / 1000)} s in all`);

// Keeping something must not move a single pixel, whatever it is.
for (const biome of ONLY) {
  const ed = new Editor();
  const R = rng(77);
  const kinds = new Set();
  let n = 0;
  for (let w = 0; w < 3; w++) {
    ed.load(compose(biome, 'keep ' + w));
    const pool = planOf(ed.r).filter((i) => !i.mine);
    for (let k = 0; k < 40; k++) {
      const was = cloneRecipe(ed.r);
      const before = planOf(was);
      const it = R.pick(pool.filter((i) => before.some((q) => q.id === i.id)));
      ed.begin();
      ed.keep(it);
      ed.commit();
      const after = planOf(ed.r);
      const kind = (it.piece ?? it.plant ?? it.strung).kind;
      kinds.add(kind);
      n++;
      for (const q of changed(was, before, ed.r, after)) if (Buffer.compare(bakeRect(was, before, q), bakeRect(ed.r, after, q))) {
        fail(`${biome}: keeping a ${kind} changed the picture`);
        break;
      }
      const strings = (list) => list.filter((i) => i.strung).map((i) => JSON.stringify({ ...i.strung, id: 0 })).sort().join();
      if (strings(before) !== strings(after)) fail(`${biome}: keeping a ${kind} changed what hangs`);
    }
  }
  console.log(`${biome}: kept ${n} things of ${kinds.size} kinds`);
}

// The same name always gives the same world.
for (const biome of ONLY) {
  const a = JSON.stringify(compose(biome, 'same'), (k, v) => (ArrayBuffer.isView(v) ? [...v] : v));
  const b = JSON.stringify(compose(biome, 'same'), (k, v) => (ArrayBuffer.isView(v) ? [...v] : v));
  if (a !== b) fail(`${biome}: one name gave two worlds`);
}

console.log(failed ? `${failed} failed` : 'All good');
process.exit(failed ? 1 : 0);
