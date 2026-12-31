// A Chromium for Midnight Wash tests. The machine has 4 cores and no GPU, so at most two run at once: the rest queue.
import { mkdirSync, rmSync, statSync, utimesSync } from 'node:fs';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
export const URL_BASE = process.env.MW_URL || 'http://localhost:5190/';
const SLOTS = Number(process.env.MW_SLOTS || 2);

async function slot() {
  for (;;) {
    for (let i = 0; i < SLOTS; i++) {
      const dir = `/tmp/mw-slot-${i}`;
      try { mkdirSync(dir); const beat = setInterval(() => { try { utimesSync(dir, new Date(), new Date()); } catch { /* gone */ } }, 5000); beat.unref();
        const free = () => { clearInterval(beat); rmSync(dir, { recursive: true, force: true }); };
        process.on('exit', free); for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => process.exit(1));
        return free;
      } catch { try { if (Date.now() - statSync(dir).mtimeMs > 30000) rmSync(dir, { recursive: true, force: true }); } catch { /* raced */ } }
    }
    await new Promise((r) => setTimeout(r, 700));
  }
}

/** Runs `job(page, open)` in a page. `open()` loads the game in test mode and waits for window.__mw. */
export async function withPage({ viewport = { width: 1280, height: 720 }, scale = 1, query = 'qa', touch = false, reducedMotion } = {}, job) {
  const free = await slot();
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  try {
    const context = await browser.newContext({ viewport, deviceScaleFactor: scale, hasTouch: touch, isMobile: touch, reducedMotion });
    const page = await context.newPage(), errors = [];
    page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => { if (m.type() === 'error' || /THREE.*(error|warn)/i.test(m.text())) errors.push(m.text().slice(0, 1500)); });
    page.setDefaultTimeout(180000);
    const open = async (q = query) => { await page.goto(`${URL_BASE}#/midnight-wash${q ? `?${q}` : ''}`); await (q.includes('qa') ? page.waitForFunction(() => window.__mw?.ready) : page.waitForSelector('.mw-canvas')); };
    const out = await job(page, open);
    if (errors.length) console.error('PAGE ERRORS\n' + [...new Set(errors)].slice(0, 6).join('\n'));
    return out;
  } finally { await browser.close(); free(); }
}
