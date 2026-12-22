#!/usr/bin/env node
// Turntable for one model: a contact sheet from several sides, plus an optional motion strip.
//   node tools/arcana/studio.mjs src/prototypes/arcana/models/horse.ts --out sheet.png [--name studio]
//        [--own] [--views 0:8,45:8,90:8,180:8] [--at 0,60,0] [--fit 160,160] [--cell 480x480] [--zoom 2] [--motion 8] [--t 0] [--cols 4]
// Needs the bench server (tools/arcana/vite.config.ts).
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright');
const args = process.argv.slice(2), opt = (n, d) => { const i = args.indexOf(`--${n}`); return i < 0 ? d : args.splice(i, 2)[1]; }, nums = (s, by = ',') => s.split(by).map(Number);
const views = opt('views', '-35:10,0:6,35:10,90:6,145:10,180:6,0:55,20:-12').split(',').map((v) => nums(v, ':')), at = nums(opt('at', '0,60,0')), fit = nums(opt('fit', '160,160'));
const own = args.includes('--own'); // use the scene's own camera; views become look directions, -1…1
const cell = nums(opt('cell', '460x460'), 'x'), zoom = +opt('zoom', '2'), motion = +opt('motion', '0'), t0 = +opt('t', '0'), out = opt('out', 'studio.png'), name = opt('name', 'studio'), port = opt('port', '5199'), cols = +opt('cols', '4');
const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 900, height: 900 } });
p.on('console', (m) => { if (!/GPU stall/.test(m.text()) && (m.type() === 'error' || /THREE|WebGL|shader/i.test(m.text()))) console.log('  page:', m.text().slice(0, 1200)); });
await p.goto(`http://localhost:${port}/tools/arcana/view.html`);
await p.waitForFunction('window.ready', null, { timeout: 30000 });
try {
  console.log(args[0], JSON.stringify(await p.evaluate(([f, n]) => bench.studio('/' + f, n), [args[0], name])));
  const shots = motion ? Array.from({ length: motion }, (_, i) => [...views[0], i / motion]) : views.map((v) => [...v, t0]);
  const png = await p.evaluate(async ({ own, shots, at, fit, cell, zoom, cols }) => {
    const c = document.createElement('canvas'), rows = Math.ceil(shots.length / cols); c.width = Math.min(cols, shots.length) * (cell[0] + 6); c.height = rows * (cell[1] + 6);
    const g = c.getContext('2d');
    for (let i = 0; i < shots.length; i++) { const im = new Image(); im.src = own ? bench.own(cell[0], cell[1], shots[i][2], shots[i][0], shots[i][1]) : bench.orbit(shots[i][0], shots[i][1], at, fit, shots[i][2], cell[0], cell[1], zoom); await im.decode(); g.drawImage(im, (i % cols) * (cell[0] + 6), Math.floor(i / cols) * (cell[1] + 6)); }
    return c.toDataURL();
  }, { own, shots, at, fit, cell, zoom, cols });
  writeFileSync(out, Buffer.from(png.split(',')[1], 'base64'));
} catch (e) { console.log('FAILED', e.message.slice(0, 1500)); process.exitCode = 1; }
await b.close();
