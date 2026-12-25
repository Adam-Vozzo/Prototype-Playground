#!/usr/bin/env node
/**
 * Pictures to choose scenery by: every piece of a region's kit, every material, and stand-in rooms seen as in play.
 *
 *   node tools/underloom/kit-sheet.mjs thrums pieces --out /tmp/thrums.png        every piece in world/kits/thrums.ts, with its size and cost
 *   node tools/underloom/kit-sheet.mjs thrums paints --out /tmp/thrums.png        the region's materials
 *   node tools/underloom/kit-sheet.mjs thrums rooms --out /tmp/thrums.png         stand-in rooms, with the hero, measured against docs/underloom/research-art.md
 *   node tools/underloom/kit-sheet.mjs crown,roll pieces,rooms --out /tmp/sheets  several in one browser, into a folder as crown-pieces.png and so on
 *   --only cord,tassel   some of them      --cols 3      --pick 0,2 (rooms: these views)
 *
 * What is drawn is in tools/underloom/kits/<region>.ts, which is also the best example of how to call a kit. Needs the dev server
 * (UNDERLOOM_URL if it is elsewhere). Shares shot.mjs's three browser slots. The game isn't loaded, so it works while that is broken.
 */
import { closeSync, mkdirSync, openSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const [, , region, what, ...rest] = process.argv,
  args = {};
for (let i = 0; i < rest.length; i += 2) args[rest[i].replace(/^--/, '')] = rest[i + 1];
if (!region || !what || !args.out) throw new Error('kit-sheet.mjs <region> pieces|paints|rooms --out file.png');
const base = process.env.UNDERLOOM_URL ?? 'http://127.0.0.1:5173/',
  locks = '/tmp/underloom-locks';
mkdirSync(locks, { recursive: true });
mkdirSync(dirname(args.out), { recursive: true });
const alive = (pid) => {
  try {
    process.kill(pid, 0);
    return true;
  } catch (e) {
    return e.code !== 'ESRCH';
  }
};
async function slot() {
  for (;;) {
    for (let i = 0; i < 3; i++) {
      const f = `${locks}/${i}`;
      try {
        const fd = openSync(f, 'wx');
        writeFileSync(fd, String(process.pid));
        closeSync(fd);
        return f;
      } catch {
        try {
          if (!alive(+readFileSync(f, 'utf8'))) unlinkSync(f);
        } catch {
          // Someone else let go of it first.
        }
      }
    }
    await new Promise((r) => setTimeout(r, 400 + Math.random() * 400));
  }
}
const mine = await slot();
process.on('exit', () => unlinkSync(mine));
for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => process.exit(1));
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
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
