#!/usr/bin/env node
/**
 * Lays out every floor with many seeds and walks them: is everything reachable, are the fights where they should be?
 *   node tools/paternoster/land-check.mjs [seeds=30] [floor]
 * Needs no browser and no server.
 */
import { createServer } from 'vite';
const land = '/src/prototypes/paternoster';
// vite only to read TypeScript: nothing listens, nothing is written
const vite = await createServer({ server: { middlewareMode: true, hmr: false, ws: false, watch: null }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true, include: [] } });
const { planFloor, goodPlan } = await vite.ssrLoadModule(`${land}/land/index.ts`);
const { mix } = await vite.ssrLoadModule(`${land}/sim/director.ts`);
const { makeRng } = await vite.ssrLoadModule(`${land}/core/rng.ts`);
const seeds = Number(process.argv[2] ?? 30);
const floors = process.argv[3] !== undefined ? [Number(process.argv[3])] : [0, 1, 2, 3];
let bad = 0;
for (const floor of floors) {
  const why = {};
  const sum = { first: 0, tries: 0, rooms: 0, enc: 0, foes: 0, breaks: 0, chests: 0, lamps: 0, length: 0 };
  let worst = 0;
  for (let i = 0; i < seeds; i++) {
    const seed = (i * 7717 + 13) >>> 0;
    const tenants = i % 2 ? [] : ['zora', 'anton', 'pim'];
    const f = planFloor(floor, seed, tenants).check();
    if (!f.length) sum.first++;
    for (const w of new Set(f)) why[w] = (why[w] ?? 0) + 1;
    const { plan: p, tries, faults } = goodPlan(floor, seed, tenants);
    if (faults.length && ++bad <= 3) console.log(`floor ${floor} seed ${seed} never came good:`, faults.slice(0, 6).join('; '));
    worst = Math.max(worst, tries);
    sum.tries += tries;
    sum.rooms += p.rooms.length;
    sum.enc += p.encounters.length;
    const r = makeRng(seed);
    p.encounters.forEach((e, k) => {
      const along = k / Math.max(1, p.encounters.length - 1);
      if (e.kind === 'boss') return void sum.foes++;
      const n = e.kind === 'patrol' || e.kind === 'guard' ? 1 : e.waves;
      for (let w = 0; w < n; w++) sum.foes += mix(r, floor, 1, along, e.budget / n).length;
    });
    sum.breaks += p.props.filter((q) => q.hp > 0).length;
    sum.chests += p.props.filter((q) => q.kind === 'chest' || q.kind === 'bigchest').length;
    sum.lamps += p.lamps.length;
    sum.length += p.start.z - Math.min(...p.rooms.map((q) => q.z0 - q.d));
  }
  const a = Object.fromEntries(Object.entries(sum).map(([k, v]) => [k, +(v / seeds).toFixed(1)]));
  console.log(`floor ${floor}: ${sum.first}/${seeds} good first time, worst ${worst} tries; averages`, JSON.stringify(a));
  for (const [w, n] of Object.entries(why).sort((x, y) => y[1] - x[1]).slice(0, 12)) console.log(`   ${n}× ${w}`);
}
await vite.close();
process.exit(bad ? 1 : 0);
