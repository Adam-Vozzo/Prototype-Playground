#!/usr/bin/env node
/**
 * Pictures to choose scenery by: every piece of a region's kit, every material, and stand-in rooms seen as in play.
 *
 *   node tools/underloom/kit-sheet.mjs thrums pieces --out out/thrums.png        every piece in world/kits/thrums.ts, with its size and cost
 *   node tools/underloom/kit-sheet.mjs thrums paints --out out/thrums.png        the region's materials
 *   node tools/underloom/kit-sheet.mjs thrums rooms --out out/thrums.png         stand-in rooms, with the hero, measured against docs/underloom/research-art.md
 *   node tools/underloom/kit-sheet.mjs crown,roll pieces,rooms --out out/sheets  several in one browser, into a folder as crown-pieces.png and so on
 *   --only cord,tassel   some of them      --cols 3      --pick 0,2 (rooms: these views)
 *
 * What is drawn is in tools/underloom/kits/<region>.ts, which is also the best example of how to call a kit.
 * Waits its turn with everybody else (queue.mjs). The game isn't loaded, so it works while that is broken.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { launch, server } from './browser.mjs';
import { take } from './queue.mjs';
const [, , region, what, ...rest] = process.argv,
  args = {};
for (let i = 0; i < rest.length; i += 2) args[rest[i].replace(/^--/, '')] = rest[i + 1];
if (!region || !what || !args.out) throw new Error('kit-sheet.mjs <region> pieces|paints|rooms --out file.png');
const base = await server();
mkdirSync(dirname(args.out), { recursive: true });
await take();
const browser = await launch();
try {
  const page = await browser.newPage();
  page.on('pageerror', (e) => console.error('PAGE ERROR', e.message));
  page.on('console', (m) => /error|warning/.test(m.type()) && !/GPU stall|GL Driver/.test(m.text()) && console.error(m.type(), m.text().slice(0, 900)));
  const kinds = what.split(','),
    all = region.split(',').flatMap((r) => kinds.map((k) => [r, k])),
    many = all.length > 1;
  if (many) mkdirSync(args.out, { recursive: true });
  for (const [r, k] of all) {
    // A fresh page each time: somebody saving a file may have reloaded the last one.
    await page.goto(base);
    const out = many ? `${args.out}/${r}-${k}.png` : args.out;
    try {
      const { url, log } = await page.evaluate(
        async ([region, what, only, cols, pick]) => {
          const s = await import('/tools/underloom/kits/stage.ts');
          return what === 'rooms' ? s.rooms(region, only, cols, pick) : s[what](region, only?.split(','), cols);
        },
        [r, k, args.only, args.cols ? +args.cols : k === 'rooms' ? 2 : undefined, args.pick?.split(',').map(Number)],
      );
      writeFileSync(out, Buffer.from(url.split(',')[1], 'base64'));
      console.log(log.join('\n') + '\nwrote ' + out);
    } catch (e) {
      if (!many) throw e;
      console.error(`${r} ${k}: ${e.message.slice(0, 400)}`);
    }
  }
} finally {
  await browser.close();
}
