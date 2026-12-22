// The promise behind Strata: rebuilding a small area gives exactly the same bytes as rebuilding everything.
// Run: node scripts/test-strata.mjs [edits] [biome]
import { bakeRect, changed, planOf } from '../src/prototypes/strata/engine/bake.ts';
import { compose } from '../src/prototypes/strata/engine/compose.ts';
import { PIECES } from '../src/prototypes/strata/engine/pieces.ts';
import { rng } from '../src/prototypes/strata/engine/rng.ts';
import { BIOMES, CELL, D, FULL, GH, GROW, GW, MATERIALS, WH, WW, cloneRecipe } from '../src/prototypes/strata/engine/world.ts';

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
function firstDiff(a, b) {
  let n = 0;
  let at = -1;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i] && !n++) at = i >> 1;
  return n ? `${n} bytes, first at x ${at % WW}, y ${Math.floor(at / WW) % WH}, slice ${Math.floor(at / WW / WH)}` : '';
}

/** One random change of the kind a person makes. */
function edit(r, R) {
  const band = R.int(0, 2);
  const cx = R.int(0, GW - 1);
  const cy = R.int(0, GH - 1);
  const dab = (g, v, s) => {
    for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) if (cx + i < GW && cy + j < GH) g[(cy + j) * GW + cx + i] = v;
  };
  switch (R.int(0, 7)) {
    case 0:
    case 1:
    case 2:
      dab(r.mass[band], R.int(1, MATERIALS.length), R.int(1, 6));
      return 'build';
    case 3:
    case 4:
      dab(r.mass[band], 0, R.int(1, 6));
      return 'carve';
    case 5:
      dab(r.grow[R.int(0, GROW.length - 1) * 3 + band], R.int(0, 15), R.int(2, 6));
      return 'grow';
    case 6: {
      const def = R.pick(PIECES);
      r.pieces.push({ id: r.next++, kind: def.id, band, x: cx * CELL, y: cy * CELL, w: def.size[0], h: def.size[1], v: R.int(0, 1e9) });
      return 'place ' + def.id;
    }
    default:
      dab(r.reroll[band], R.int(0, 255), R.int(3, 8));
      return 'again';
  }
}

const t0 = performance.now();
let partMs = 0;
let parts = 0;
for (const biome of ONLY) {
  const k = BIOMES.indexOf(biome);
  const R = rng(1234 + k);
  let r = compose(biome, 'test ' + k);
  if (biome === 'glass') r.mood.ruined = 0.9;
  let items = planOf(r);
  const all = bakeRect(r, items, FULL);
  const kinds = [];
  for (let n = 1; n <= EDITS / ONLY.length; n++) {
    const next = cloneRecipe(r);
    kinds.push(edit(next, R));
    const plan = planOf(next);
    const rects = changed(r, items, next, plan);
    const a = performance.now();
    for (const q of rects) patch(all, q, bakeRect(next, plan, q));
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
}
console.log(`partial = full: ${parts} edits, ${Math.round(partMs / parts)} ms each, ${Math.round((performance.now() - t0) / 1000)} s in all`);

// The same name always gives the same world.
for (const biome of ONLY) {
  const a = JSON.stringify(compose(biome, 'same'), (k, v) => (v instanceof Uint8Array ? [...v] : v));
  const b = JSON.stringify(compose(biome, 'same'), (k, v) => (v instanceof Uint8Array ? [...v] : v));
  if (a !== b) fail(`${biome}: one name gave two worlds`);
}

console.log(failed ? `${failed} failed` : 'All good');
process.exit(failed ? 1 : 0);
