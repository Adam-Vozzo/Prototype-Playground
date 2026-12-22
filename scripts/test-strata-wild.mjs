// The wildlife, run without a screen: nobody jumps or sits on air, a tap scatters them, an edit elsewhere moves none.
// Run: node scripts/test-strata-wild.mjs
import { planOf } from '../src/prototypes/strata/engine/bake.ts';
import { compose } from '../src/prototypes/strata/engine/compose.ts';
import { BIOMES, CELL, GH, GW, WH, WW, cloneRecipe } from '../src/prototypes/strata/engine/world.ts';
import { Wild } from '../src/prototypes/strata/view/wild.ts';

const eye = { vw: WW, vh: WH, project: (x, y) => [x, y] };
const wire = (s, u) => [s.x0 + (s.x1 - s.x0) * u, s.y0 + (s.y1 - s.y0) * u + 4 * u * (1 - u) * s.sag];
let failed = 0;
const fail = (m) => {
  failed++;
  console.log('  FAIL ' + m);
};

for (const biome of BIOMES) {
  let birds = 0;
  let far = 0;
  let ms = 0;
  let steps = 0;
  for (let k = 1; k <= 8; k++) {
    const name = `${biome} "name ${k}"`;
    const r = compose(biome, 'name ' + k);
    if (biome === 'glass' && !r.mood.water) r.mood.water = 60;
    const items = planOf(r);
    const w = new Wild();
    w.load(items, r);
    birds += w.birds.length;
    if (w.birds.length < 3) fail(`${name}: only ${w.birds.length} birds`);
    for (const b of w.birds) if (!b.at.on && !r.mass[Math.floor(b.at.z / 10)][(b.at.y / CELL) * GW + Math.floor(b.at.x / CELL)]) fail(`${name}: a bird sits on air`);

    // Follow every bird for 70 seconds, with a fright along the way.
    const strung = items.flatMap((i) => (i.strung ? [{ ...i.strung, id: i.id }] : []));
    const at = new Map();
    let flew = 0;
    let sat = 0;
    let resting = [];
    const draw = w.bird.bind(w);
    w.bird = (b, e, stamp, t, ...rest) => {
      draw(b, e, (rows, x, y, ...more) => {
        const p = at.get(b);
        if (p) far = Math.max(far, Math.hypot(p[0] - x, p[1] - y));
        at.set(b, [x, y]);
        stamp(rows, x, y, ...more);
      }, t, ...rest);
      w.leg(b, t) < 0 ? sat++ : flew++;
    };
    const t0 = performance.now();
    for (let i = 0; i < 15 * 70; i++, steps++) {
      const t = i / 15;
      w.draw(eye, () => {}, t, 0.4, 0.4 + 0.4 * Math.sin(i / 99), strung, wire, [{ x: 300, y: 200, z: 4, r: 50, power: 1, v: 3 }]);
      if (i === 200) resting = w.birds.filter((b) => w.leg(b, t) < 0);
      if (i === 200) for (const b of w.birds) w.poke(b.at.x + 5, b.at.on ? 200 : b.at.y, t);
      if (i === 206 && !resting.every((b) => w.leg(b, t) >= 0)) fail(`${name}: a tap did not scatter them`);
    }
    ms += performance.now() - t0;
    if (!flew || !sat) fail(`${name}: birds only ever ${flew ? 'flew' : 'sat'}`);

    const ids = w.birds.map((b) => b.v).join();
    const next = cloneRecipe(r);
    next.mass[0][(GH - 1) * GW + GW - 2] = 0;
    w.load(planOf(next), next);
    if (w.birds.map((b) => b.v).join() !== ids) fail(`${name}: an edit far away moved the birds`);
  }
  if (far > 18) fail(`${biome}: a bird jumped ${far.toFixed(1)} px in one step`);
  console.log(`${biome}: ${birds} birds in 8 worlds, longest step ${far.toFixed(1)} px, ${(ms / steps).toFixed(3)} ms a step`);
}
console.log(failed ? `${failed} failed` : 'All good');
process.exit(failed ? 1 : 0);
