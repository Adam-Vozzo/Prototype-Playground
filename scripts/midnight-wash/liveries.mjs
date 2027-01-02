// Paints every car's graphics, in cars/art/: one sheet for each car and design that goes together, and sheets.json with where each piece of it lies.
//   node scripts/midnight-wash/liveries.mjs [out-folder] [car-design | design | car]…     needs Python with Pillow, and the dev server. Three at once share the work; the full set takes about two minutes. --missing: only those there's no picture of yet.
// Run it after changing a design or the way they're painted (dev/art/), then portraits.mjs for the pictures in the menus.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
process.env.MW_SLOTS ??= '3'; const { URL_BASE, withPage } = await import('./browser.mjs');
const HOME = fileURLToPath(new URL('../../src/prototypes/midnight-wash/cars/art/', import.meta.url)), args = process.argv.slice(2), missing = args.includes('--missing') && !!args.splice(args.indexOf('--missing'), 1), out = args[0]?.includes('/') ? resolve(args.shift()) : HOME; mkdirSync(out, { recursive: true });
const SAVE = `import sys; from PIL import Image; w, h, f = sys.argv[1:]; Image.frombytes('RGBA', (int(w), int(h)), sys.stdin.buffer.read()).save(f, quality=74, alpha_quality=70, method=6)`;
const list = join(out, 'sheets.json'), sheets = existsSync(list) ? JSON.parse(readFileSync(list, 'utf8')) : {}, done = new Set(); let total = 0, all = [];
const keep = () => writeFileSync(list, `{\n${Object.keys(sheets).sort().map((q) => `  ${JSON.stringify(q)}: ${JSON.stringify(sheets[q])}`).join(',\n')}\n}\n`);
const worker = (n, of) => withPage({}, async (page) => {
  await page.route('**/liveries.html', (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html><title>Graphics</title>' })); await page.goto(`${URL_BASE}liveries.html`);
  const names = await page.evaluate(async () => { const A = '/src/prototypes/midnight-wash/', [{ bake }, { loadCars, fetchCar }, C, { RIVALS }] = await Promise.all(['dev/art/bake.ts', 'cars/cars.ts', 'run/cars.ts', 'run/rivals.ts'].map((f) => import(A + f))); await loadCars(); window.looks = new Map();
    for (const l of [...C.CARS.flatMap((c) => c.paints.map((_, i) => C.wears(c.id, i))), ...RIVALS.map((r) => C.racesIn(r))]) if (l.livery && !window.looks.has(`${l.id}-${l.livery}`)) window.looks.set(`${l.id}-${l.livery}`, l);
    window.paint = async (name) => { const l = window.looks.get(name); await fetchCar(l); const t = performance.now(), { picture, sheet } = await bake(l), b = new Blob([picture.data]); return { sheet, w: picture.width, h: picture.height, ms: Math.round(performance.now() - t), raw: await new Promise((f) => { const r = new FileReader(); r.onload = () => f(r.result.split(',')[1]); r.readAsDataURL(b); }) }; }; return [...window.looks.keys()]; });
  all = names; const mine = names.filter((q) => !args.length || args.some((a) => q === a || q.startsWith(`${a}-`) || q.endsWith(`-${a}`))).filter((q) => !missing || !sheets[q] || !existsSync(join(out, `${q}.webp`))).filter((_, i) => i % of === n);
  for (const name of mine) { const r = await page.evaluate((q) => window.paint(q), name), file = join(out, `${name}.webp`); execFileSync('python3', ['-c', SAVE, String(r.w), String(r.h), file], { input: Buffer.from(r.raw, 'base64') }); sheets[name] = r.sheet; done.add(name); if (out !== HOME) keep(); /* in the game's own folder only at the end: each change of it makes every page on the dev server start over */ const size = statSync(file).size; total += size; console.log(`${name} ${new Date().toISOString().slice(14, 19)}  ${r.w}×${r.h}  ${Math.round(size / 1000)} kB  ${r.ms} ms`); }
});
const hands = args.length === 1 && args[0].includes('-') ? 1 : 3; await Promise.all(Array.from({ length: hands }, (_, i) => worker(i, hands)));
for (const q of Object.keys(sheets)) if (!all.includes(q)) delete sheets[q]; if (out === HOME) for (const f of readdirSync(out)) if (f.endsWith('.webp') && !all.includes(f.slice(0, -5))) rmSync(join(out, f));
keep(); console.log(`${done.size} sheets, ${Math.round(total / 1000)} kB in ${out}`);
