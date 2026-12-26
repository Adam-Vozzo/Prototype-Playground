#!/usr/bin/env node
/**
 * Save a contact sheet of an animal:  node tools/underloom/fauna-sheet.mjs out.png '{"species":"nib","cells":[{"act":"walk","speed":1}]}'
 * With "gait" for the file name it prints how much the planted feet slip instead. Options are SheetOptions in fauna-sheet.ts. It doesn't load the game, so it works while other parts of it are broken.
 * Waits its turn with everybody else (queue.mjs).
 */
import { writeFileSync } from 'node:fs';
import { into, launch, server } from './browser.mjs';
import { take } from './queue.mjs';
const [, , out, options] = process.argv;
const base = await server();

await take();
const browser = await launch();
try {
  const page = await browser.newPage();
  page.on('pageerror', (e) => console.error('PAGE ERROR', e.message));
  page.on('console', (m) => /error|warning/.test(m.type()) && !/GPU stall|GL Driver/.test(m.text()) && console.error(m.type(), m.text().slice(0, 600)));
  await page.goto(base);
  if (out === 'gait') {
    const rows = await page.evaluate(async (o) => (await import('/tools/underloom/fauna-sheet.ts')).gait(o), JSON.parse(options));
    console.log(rows.join('\n'));
  } else {
    const { url, log } = await page.evaluate(async (o) => (await import('/tools/underloom/fauna-sheet.ts')).sheet(o), JSON.parse(options));
    writeFileSync(into(out), Buffer.from(url.split(',')[1], 'base64'));
    console.log('wrote', out, ...log);
  }
} finally {
  await browser.close();
}
