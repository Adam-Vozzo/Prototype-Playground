/**
 * Faces that share one plane with another's (they flicker), in every building piece and test room of the kits. No browser; about a minute.
 *
 *   node tools/underloom/kits/flicker.mjs [region...]      e.g. dye roll
 */
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readFileSync, readdirSync } from 'node:fs';
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../../..'),
  req = createRequire(ROOT + '/package.json');
const { createServer } = await import(req.resolve('vite').replace(/index\.cjs$/, 'dist/node/index.js'));
const T = await import(ROOT + '/node_modules/three/build/three.module.js');
const src = readFileSync(ROOT + '/tools/underloom/room.mjs', 'utf8'), a = src.indexOf('function flicker(s)'), b = src.indexOf('\n}\n', a) + 2;
const flicker = new Function('T', src.slice(a, b) + '; return flicker')(T);
const vite = await createServer({ root: ROOT, configFile: false, logLevel: 'error', appType: 'custom', cacheDir: '/tmp/underloom-flicker', optimizeDeps: { noDiscovery: true }, server: { middlewareMode: true, hmr: false, ws: false, watch: null } });
const H = '/src/prototypes/underloom/';
const { Atlas } = await vite.ssrLoadModule(H + 'world/atlas.ts'), { shapeRoom } = await vite.ssrLoadModule(H + 'world/bake.ts');
const { palettes } = await vite.ssrLoadModule(H + 'areas/palettes.ts');
const only = process.argv.slice(2);
for (const f of readdirSync(ROOT + '/tools/underloom/kits').filter((x) => !/stage/.test(x) && x.endsWith('.ts'))) {
  const id = f.slice(0, -3); if (only.length && !only.includes(id)) continue;
  const book = (await vite.ssrLoadModule('/tools/underloom/kits/' + f)).default; if (!book?.pieces) continue;
  const all = [...Object.entries(book.pieces).map(([n, p]) => [n, [60, 40, 60], (m, r) => p.draw(m, r), true]), ...Object.entries(book.rooms ?? {}).map(([n, d]) => ['room ' + n, d.size, d.shape, d.open])];
  for (const [n, size, shape, open] of all) {
    const region = { id: 'x', title: '', subtitle: '', palette: '', music: '', box: { min: [0, 0, 0], max: [0, 0, 0] }, tint: 0, rule: '', was: '', mood: '', flip: '', sees: [], rooms: { a: { name: '', role: 'way', idea: '', at: [0, 0, 0], size, open, mins: 1 }, b: { name: '', role: 'way', idea: '', at: [0, 0, -500], size: [1, 1, 1], mins: 1 } }, doors: [] };
    const run = shapeRoom(new Atlas([region]), 'x.a', shape, palettes[book.palette]);
    let s = run.next(); while (!s.done) s = run.next(); s = s.value;
    if (s.broken) { console.log(id, n, 'BROKEN', s.broken.split('\n').slice(0, 3).join(' | ')); continue; }
    const q = flicker(s);
    if (q.length) console.log(`${id} ${n}: ${q.length}  ` + q.slice(0, 4).map((k) => `${k.a}/${k.b} ${k.at.toArray().map((v) => v.toFixed(1))}`).join('; '));
  }
}
await vite.close();
