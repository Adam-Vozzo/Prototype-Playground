#!/usr/bin/env node
// Contact sheet for a card: scan | front | tilts  /  world frames.
//   node tools/arcana/shot.mjs swords-12 --scans <folder> --out <folder> [--port 5199] [--only card|world] [--motion]
// World sheet: three moments looking ahead / right-up / left-down, halfway through the way in, and landscape.
// --motion adds <id>-motion.png, eight evenly spaced frames of the loop.
// Needs `npx vite --config tools/arcana/vite.config.ts` running from the repo root.
import { createRequire } from 'node:module';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright');
const args = process.argv.slice(2), opt = (n, d) => { const i = args.indexOf(`--${n}`); return i < 0 ? d : args.splice(i, 2)[1]; };
const scans = opt('scans'), out = opt('out', '.'), port = opt('port', '5199'), only = opt('only');
const motion = args.includes('--motion') && !!args.splice(args.indexOf('--motion'), 1);
mkdirSync(out, { recursive: true });
const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 900, height: 900 } });
let bad = 0;
p.on('console', (m) => { if (m.type() === 'error' || /THREE|WebGL|shader/i.test(m.text())) console.log('  page:', m.text().slice(0, 1500)); });
p.on('pageerror', (e) => console.log('  page error:', e.message));
await p.goto(`http://localhost:${port}/tools/arcana/view.html`);
await p.waitForFunction('window.ready', null, { timeout: 60000 });
const save = async (name, imgs, h) => {
  const png = await p.evaluate(async ({ imgs, h }) => {
    const L = await Promise.all(imgs.map((s) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.src = s; })));
    const ws = L.map((i) => Math.round((i.width * h) / i.height)), c = document.createElement('canvas');
    c.width = ws.reduce((a, w) => a + w + 8, 0); c.height = h;
    const g = c.getContext('2d'); g.fillStyle = '#0d1526'; g.fillRect(0, 0, c.width, h);
    let x = 0; L.forEach((i, k) => { g.imageSmoothingEnabled = i.height > h; g.imageSmoothingQuality = 'high'; g.drawImage(i, x, 0, ws[k], h); x += ws[k] + 8; });
    return c.toDataURL();
  }, { imgs, h });
  writeFileSync(`${out}/${name}.png`, Buffer.from(png.split(',')[1], 'base64'));
};
for (const id of args) {
  try {
    const info = await p.evaluate((id) => bench.load(id), id);
    console.log(id, JSON.stringify(info));
    const run = (f, ...a) => p.evaluate(({ f, a }) => bench[f](...a), { f, a });
    if (only !== 'world') {
      const scan = scans && ['webp', 'png', 'jpg'].map((e) => `${scans}/${id}.${e}`).find(existsSync);
      const L = scan ? [`data:image/${scan.split('.').pop()};base64,${readFileSync(scan).toString('base64')}`] : [];
      for (const [y, q, t] of [[0, 0, 0], [-28, 4, 0.2], [28, 4, 0.5], [0, 26, 0.75]]) L.push(await run('card', y, q, t));
      writeFileSync(`${out}/${id}-front.png`, Buffer.from((await run('card', 0, 0, 0, 1)).split(',')[1], 'base64'));
      await save(`${id}-card`, L, 780);
    }
    if (only !== 'card') {
      const L = [];
      for (const a of [[390, 844, 0, 1], [390, 844, 0.33, 1], [390, 844, 0.66, 1, 0.9, 0.3], [390, 844, 0.66, 1, -0.9, -0.3], [390, 844, 0.1, 0.5], [1280, 800, 0.1, 1]]) L.push(await run('world', ...a));
      await save(`${id}-world`, L, 620);
      const seam = await run('seam');
      if (seam > 0.4) console.log(`  ! ${id}: the loop jumps at its seam (${seam.toFixed(2)}% of the picture changes)`);
      if (motion) { const M = []; for (let i = 0; i < 8; i++) M.push(await run('world', 390, 700, i / 8, 1)); await save(`${id}-motion`, M, 460); }
    }
  } catch (e) { bad++; console.log(`FAILED ${id}: ${e.message}`); }
}
await b.close();
process.exit(bad ? 1 : 0);
