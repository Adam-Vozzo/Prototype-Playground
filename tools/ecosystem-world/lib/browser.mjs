// Playwright plumbing for capture.mjs (ENGINE.md 6.2). Owner: debug and capture (assignment 12).
// - builds the game into the capture tool's own folder (never the repo's dist/);
// - starts no server: Playwright answers http://eb.test/** from that folder;
// - launches Chromium with the SwiftShader flags (T 8.2) and fails on any console error, page
//   error or shader log;
// - composes and scales PNGs inside the page (canvas), so Node needs no image library.
// Playwright is resolved from the machine's global modules, never added to package.json.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
export const ROOT = resolve(HERE, '..', '..', '..');
/** The capture tool's own build folder: inside node_modules/.cache, so it is never committed. */
export const DEFAULT_DIST = join(ROOT, 'node_modules', '.cache', 'ebblight-capture', 'dist');
export const ORIGIN = 'http://eb.test';

const MIME = {
  '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.png': 'image/png', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.txt': 'text/plain',
  '.webmanifest': 'application/manifest+json', '.wasm': 'application/wasm',
};

export const SWIFTSHADER_ARGS = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];

function loadPlaywright() {
  const tries = [
    () => createRequire(import.meta.url)('playwright'),
    () => createRequire('/opt/node22/lib/node_modules/')('playwright'),
    () => createRequire('/opt/node-tools/node_modules/')('playwright'),
  ];
  for (const t of tries) { try { return t(); } catch { /* next */ } }
  throw new Error('capture: Playwright not found (expected in the global node modules; never add it to package.json)');
}

/** Build the game into `outDir` with Vite (no tsc; `npm run build` is the type check). */
export function buildDist(outDir = DEFAULT_DIST, log = console.log) {
  if (resolve(outDir) === resolve(ROOT, 'dist')) throw new Error('capture: refusing to build into the repo dist/ folder');
  mkdirSync(outDir, { recursive: true });
  log(`build: vite build --outDir ${outDir}`);
  const t0 = Date.now();
  const r = spawnSync('npx', ['vite', 'build', '--outDir', outDir, '--emptyOutDir', '--logLevel', 'warn'], { cwd: ROOT, encoding: 'utf8', shell: false });
  if (r.status !== 0) throw new Error(`capture: vite build failed\n${r.stdout}\n${r.stderr}`);
  log(`build: done in ${((Date.now() - t0) / 1000).toFixed(1)} s`);
  return outDir;
}

/** Chromium with the SwiftShader flags. Round 2 (PF3): `preciseMemory` adds
 *  --enable-precise-memory-info, so performance.memory moves by the byte and the bench's heap
 *  figures (Stats.heap) are exact rather than quantised; `args` adds more flags. */
export async function launch({ preciseMemory = false, args = [] } = {}) {
  const { chromium } = loadPlaywright();
  return chromium.launch({ args: [...SWIFTSHADER_ARGS, ...(preciseMemory ? ['--enable-precise-memory-info'] : []), ...args] });
}

/** A fresh page on `hash` (e.g. '#/ebblight?debug=1&capture=1'), served from `dist`.
 *  Returns { page, context, errors }; errors collects console errors, page errors and shader logs. */
/** Round 2: `init` is a function (or source) run in the page before any of its scripts
 *  (page.addInitScript): the GL counter of the bench, the no-WebGL2 stub of the failure stills. */
export async function openPage(browser, dist, hash, { viewport = { width: 1280, height: 800 }, mobile = false, dpr = 1, init = null } = {}) {
  if (!existsSync(join(dist, 'index.html'))) throw new Error(`capture: no build in ${dist} (run without --no-build)`);
  const context = await browser.newContext({ viewport, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: dpr });
  const errors = [];
  await context.route(`${ORIGIN}/**`, (route) => {
    const url = new URL(route.request().url());
    let p = decodeURIComponent(url.pathname);
    if (p.endsWith('/')) p += 'index.html';
    const file = join(dist, p);
    if (!file.startsWith(resolve(dist)) || !existsSync(file)) return route.fulfill({ status: 404, body: 'not found' });
    return route.fulfill({ status: 200, body: readFileSync(file), headers: { 'content-type': MIME[extname(file)] ?? 'application/octet-stream' } });
  });
  const page = await context.newPage();
  if (init) await page.addInitScript(init);
  page.on('console', (m) => {
    const t = m.type(), text = m.text();
    if (t === 'error') errors.push(`console error: ${text}`);
    else if (/shader|glsl|program link|compile/i.test(text) && (t === 'warning' || t === 'log')) errors.push(`shader log: ${text}`);
  });
  page.on('pageerror', (e) => errors.push(`page error: ${e.message}`));
  page.on('response', (r) => { if (r.status() >= 400 && !r.url().endsWith('favicon.ico')) errors.push(`HTTP ${r.status()}: ${r.url()}`); });
  await page.goto(`${ORIGIN}/${hash}`);
  return { page, context, errors };
}

/** Open the game with the debug API, wait for boot and fail on a failure state. */
export async function openGame(browser, dist, { seed = 1, capture = true, extra = '', viewport, init = null } = {}) {
  const hash = `#/ebblight?debug=1${capture ? '&capture=1' : ''}&seed=${seed}${extra}`;
  const s = await openPage(browser, dist, hash, { viewport, init });
  const { page, errors } = s;
  await page.waitForFunction(() => !!window.__eb || !!document.querySelector('.eb-status.is-error'), null, { timeout: 60000 });
  const failed = await page.evaluate(() => document.querySelector('.eb-status.is-error')?.textContent ?? null);
  if (failed) throw new Error(`capture: the game shows its failure state: ${failed}`);
  await page.evaluate(() => window.__eb.ready);
  const failed2 = await page.evaluate(() => document.querySelector('.eb-status.is-error')?.textContent ?? null);
  if (failed2) throw new Error(`capture: the game shows its failure state: ${failed2}`);
  if (errors.length) throw new Error(`capture: errors during boot:\n  ${errors.join('\n  ')}`);
  return s;
}

/** Throws when the page logged an error since the last check. */
export function assertClean(s, what) {
  if (s.errors.length) {
    const e = s.errors.splice(0);
    throw new Error(`capture: ${what}: ${e.length} error(s)\n  ${e.join('\n  ')}`);
  }
}

/* ---------- PNG helpers (in the page) ---------- */

export function writeDataUrl(path, url) {
  mkdirSync(dirname(path), { recursive: true });
  const b64 = url.slice(url.indexOf(',') + 1);
  writeFileSync(path, Buffer.from(b64, 'base64'));
}
export function fileDataUrl(path) {
  return `data:image/png;base64,${readFileSync(path).toString('base64')}`;
}

/** Nearest-neighbour scale of a PNG data URL. */
export async function scalePng(page, url, k) {
  return page.evaluate(async ({ url, k }) => {
    const img = new Image();
    img.src = url;
    await img.decode();
    const c = document.createElement('canvas');
    c.width = img.width * k; c.height = img.height * k;
    const g = c.getContext('2d');
    g.imageSmoothingEnabled = false;
    g.drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL('image/png');
  }, { url, k });
}

/** Size of a PNG data URL. */
export function pngSize(url) {
  const b = Buffer.from(url.slice(url.indexOf(',') + 1, url.indexOf(',') + 1 + 64), 'base64');
  return { width: b.readUInt32BE(16), height: b.readUInt32BE(20) };
}

/** Compose PNGs onto one canvas: parts [{ url, x, y, scale }] (scale by nearest neighbour), with
 *  optional rectangles [{ x, y, w, h, fill }] drawn first. Returns a data URL. */
export async function composePng(page, width, height, parts, { bg = '#04060a', rects = [] } = {}) {
  return page.evaluate(async ({ width, height, parts, bg, rects }) => {
    const c = document.createElement('canvas');
    c.width = width; c.height = height;
    const g = c.getContext('2d');
    g.imageSmoothingEnabled = false;
    g.fillStyle = bg;
    g.fillRect(0, 0, width, height);
    for (const r of rects) { g.fillStyle = r.fill; g.fillRect(r.x, r.y, r.w, r.h); }
    for (const p of parts) {
      const img = new Image();
      img.src = p.url;
      await img.decode();
      const k = p.scale ?? 1;
      g.drawImage(img, p.x, p.y, img.width * k, img.height * k);
    }
    return c.toDataURL('image/png');
  }, { width, height, parts, bg, rects });
}

/** Save NAME.png and NAME@4x.png (nearest neighbour) for a 1x data URL. */
export async function savePair(page, dir, name, url, k = 4) {
  writeDataUrl(join(dir, `${name}.png`), url);
  writeDataUrl(join(dir, `${name}@${k}x.png`), await scalePng(page, url, k));
}
