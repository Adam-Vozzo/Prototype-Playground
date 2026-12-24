#!/usr/bin/env node
/**
 * Save a contact sheet of an animal:  node tools/underloom/fauna-sheet.mjs out.png '{"species":"nib","cells":[{"act":"walk","speed":1}]}'
 * With "gait" for the file name it prints how much the planted feet slip instead. Options are SheetOptions in fauna-sheet.ts. It doesn't load the game, so it works while other parts of it are broken.
 * Shares shot.mjs's three browser slots.
 */
import { closeSync, mkdirSync, openSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const [, , out, options] = process.argv;
const base = process.env.UNDERLOOM_URL ?? 'http://127.0.0.1:5173/';

const locks = '/tmp/underloom-locks';
mkdirSync(locks, { recursive: true });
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
  page.on('console', (m) => /error|warning/.test(m.type()) && !/GPU stall|GL Driver/.test(m.text()) && console.error(m.type(), m.text().slice(0, 600)));
  await page.goto(base);
  if (out === 'gait') {
    const rows = await page.evaluate(async (o) => (await import('/tools/underloom/fauna-sheet.ts')).gait(o), JSON.parse(options));
    console.log(rows.join('\n'));
  } else {
    const { url, log } = await page.evaluate(async (o) => (await import('/tools/underloom/fauna-sheet.ts')).sheet(o), JSON.parse(options));
    writeFileSync(out, Buffer.from(url.split(',')[1], 'base64'));
    console.log('wrote', out, ...log);
  }
} finally {
  await browser.close();
}
