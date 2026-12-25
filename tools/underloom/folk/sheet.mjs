#!/usr/bin/env node
/**
 * Turntables and poses of the townsfolk:  node tools/underloom/folk/sheet.mjs out.png '{"model":"Oakum","cells":[{"yaw":0},{"yaw":90}]}'
 * Several in one run: sheet.mjs <folder> '[{"name":"a", ...}, ...]'. Options are Sheet in sheet.ts. It doesn't load the game, so it works while other parts of it are broken.
 * Waits its turn with everybody else (queue.mjs).
 */
import { writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { take } from '../queue.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const [, , out, options] = process.argv;
const base = process.env.UNDERLOOM_URL ?? 'http://127.0.0.1:5173/';

await take();

const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
try {
  const page = await browser.newPage();
  page.on('pageerror', (e) => console.error('PAGE ERROR', e.message));
  page.on('console', (m) => /error|warning/.test(m.type()) && !/GPU stall|GL Driver/.test(m.text()) && console.error(m.type(), m.text().slice(0, 600)));
  await page.goto(base);
  const asked = JSON.parse(options);
  for (const o of [asked].flat()) {
    const { url, log } = await page.evaluate(async (o) => (await import('/tools/underloom/folk/sheet.ts')).sheet(o), o),
      to = Array.isArray(asked) ? `${out}/${o.name}.png` : out;
    writeFileSync(to, Buffer.from(url.split(',')[1], 'base64'));
    console.log('wrote', to, ...log);
  }
} finally {
  await browser.close();
}
