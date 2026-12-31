// Screenshot prototypes for their library cards: src/prototypes/<slug>/thumb.webp (640×400).
//
//   npm run build && npm run preview -- --port 4173    (in another terminal)
//   node scripts/thumbs.mjs [slug…]                    (no slugs = all of them)
//
// Needs Playwright (global or in a scratch folder on NODE_PATH) and ffmpeg.
import { execFileSync } from 'node:child_process';
import { readdirSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const { chromium } = createRequire(import.meta.url)('playwright');
const base = process.env.BASE_URL || 'http://localhost:4173/';
const dir = fileURLToPath(new URL('../src/prototypes/', import.meta.url));

const click = (name) => (p) => p.getByRole('button', { name }).first().click({ timeout: 30000 });

// What it takes to get past a title card to something worth looking at.
const prepare = {
  crosscut: async (p) => {
    // Sidestep the first wave, keeping both duellists and the live edge in shot.
    await p.clock.install({ time: new Date(0) });
    await p.clock.pauseAt(new Date(1000));
    await p.reload();
    await p.locator('.cc-field[data-phase=ready]').waitFor();
    const advance = async (ms) => {
      for (; ms > 0; ms -= 80) await p.clock.fastForward(Math.min(80, ms));
    };
    await advance(80);
    await p.mouse.click(400, 64, { button: 'right' });
    await advance(1350);
    await p.mouse.click(400, 74, { button: 'right' });
    await advance(550);
    await p.mouse.click(220, 268, { button: 'right' });
    await advance(350);
  },
  'sleepwalk-fm': (p) => p.addStyleTag({ content: '.sfm > :not(canvas) { visibility: hidden }' }),
  wildstride: async (p) => {
    // Revisit the same autumn clearing and stop before the pair reach the fence.
    const time = new Date('2026-12-29T08:00:00Z');
    await p.clock.install({ time });
    await p.clock.pauseAt(new Date(time.getTime() + 1000));
    await p.addInitScript(() => localStorage.setItem('wildstride/stead-v1', JSON.stringify({ seed: 2102985368 })));
    await p.setViewportSize({ width: 800, height: 500 });
    await p.reload();
    const zoom = p.getByRole('button', { name: 'Zoom in', exact: true });
    await zoom.evaluate((button) => { button.click(); button.click(); });
    await p.addStyleTag({ content: '.vale > :not(canvas) { visibility: hidden }' });
    await p.clock.runFor(580);
  },
  'iron-rain': async (p) => {
    const game = p.frame({ url: /\/iron-rain\/index\.html/ });
    await game.getByRole('button', { name: 'Start wave' }).click();
    // Wait for the first sustained volley even on slower renderers.
    await game.waitForFunction(() => shots.length > 18 && elapsed > 3.75);
  },
  'glass-garden': click('Lift dome'),
  'midnight-wash': (p) => p.addStyleTag({ content: '.host-stage :has(> .mw-canvas) > :not(.mw-canvas) { visibility: hidden }' }),
  'darling-street': (p) => p.keyboard.press('h'),
  noon: click('Start walking'),
  'paddle-bounce': click('Play with taps instead'),
  paternoster: click('Start'),
  'pixel-room': (p) => p.getByText('How it’s drawn').click({ timeout: 30000 }),
  stillwater: (p) => p.mouse.click(400, 300),
  carve: click('Play with keys or mouse'),
  'wiki-chat': click('Sloth'),
  'swing-synth': async (p) => {
    await click('Ignite')(p);
    await p.mouse.move(150, 380);
    await p.mouse.down();
    for (let i = 0; i <= 40; i++) {
      await p.mouse.move(150 + i * 12.5, 380 - Math.sin((i / 40) * Math.PI) * 260);
      await p.waitForTimeout(16);
    }
  },
};
// Where to open one that has somewhere better to be than its title card.
const open = { underloom: '?room=selvage.town&door=start' };
const settle = { crosscut: 0, 'sleepwalk-fm': 0, wildstride: 0, 'iron-rain': 0, 'paddle-bounce': 700, 'swing-synth': 100, 'wiki-chat': 20000 };

const slugs = process.argv.slice(2).length ? process.argv.slice(2) : readdirSync(dir);
// Wiki Chat fetches its article live, so follow the machine's proxy if it has one.
const proxy = process.env.HTTPS_PROXY;
const browser = await chromium.launch({
  ...(proxy && { proxy: { server: proxy, bypass: 'localhost,127.0.0.1' } }),
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
});
for (const slug of slugs) {
  // 500px of stage under the 48px top bar: 16:10, the shape of the card picture.
  const page = await browser.newPage({ viewport: { width: 800, height: 548 } });
  const png = join(tmpdir(), `thumb-${slug}.png`);
  // Fetch articles from Playwright's side, which trusts the machine's extra CAs (the browser may not).
  await page.route('https://*.wikipedia.org/**', async (route) => route.fulfill({ response: await route.fetch() }));
  try {
    await page.goto(`${base}#/${slug}${open[slug] ?? ''}`);
    await page.waitForSelector('.host-status', { state: 'detached', timeout: 90000 });
    await page.waitForTimeout(6000);
    if (prepare[slug]) {
      await prepare[slug](page);
      await page.waitForTimeout(settle[slug] ?? 8000);
    }
    await page.locator('.host-stage').screenshot({ path: png, timeout: 90000 });
    execFileSync('ffmpeg', ['-y', '-v', 'error', '-i', png, '-vf',
      'scale=640:400:force_original_aspect_ratio=increase,crop=640:400',
      '-quality', '80', join(dir, slug, 'thumb.webp')]);
    rmSync(png);
    console.log(slug, 'ok');
  } catch (err) {
    console.error(slug, 'FAILED:', err.message.split('\n')[0]);
    process.exitCode = 1;
  }
  await page.close();
}
await browser.close();
