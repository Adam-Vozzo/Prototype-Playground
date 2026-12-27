#!/usr/bin/env node
/**
 * What depends on the machine these tools run on, in one place: where scratch files go, where Playwright is, whether there is a graphics card, how
 * many browsers may be open at once, and a dev server when none is running.
 *
 *   node tools/underloom/browser.mjs              says what it found here, and draws one picture to prove it
 *   node tools/underloom/browser.mjs --install    puts Playwright and its Chromium in a folder of your own, never in package.json
 *
 *   UNDERLOOM_TMP         scratch: bundles, the queue, the answer about the graphics card   (<temp>/underloom)
 *   UNDERLOOM_PLAYWRIGHT  a folder with node_modules/playwright in it                       (~/.cache/underloom-playwright)
 *   UNDERLOOM_GPU         0 draws in software, 1 insists on the card; left out, it looks for one and remembers for a week
 *   UNDERLOOM_HEADED      1 opens windows: slower to work beside, and the surest way to the graphics card
 *   UNDERLOOM_BROWSERS    how many browsers that draw may be open at once, and as many blind ones   (three)
 *   UNDERLOOM_CORES       all lets the tools have the whole machine; left out, they keep to half of it and stand back for everybody else
 *   UNDERLOOM_URL         a dev server that is running already                              (http://127.0.0.1:5173/ if it serves this checkout)
 */
import { execFileSync, execSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { availableParallelism, constants, homedir, setPriority, tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const root = resolve(fileURLToPath(new URL('../..', import.meta.url)));
/** Paths as vite and URLs write them, on Windows too. */
export const slashed = (p) => p.replaceAll('\\', '/');
/** Was this file started, or imported by another? */
export const started = (url) => !!process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === url;
export const scratch = (name = '') => {
  const dir = join(process.env.UNDERLOOM_TMP ?? join(tmpdir(), 'underloom'), name);
  mkdirSync(dir, { recursive: true });
  return dir;
};
/** A file to be written: its folder is made if there is none. */
export const into = (file) => {
  mkdirSync(dirname(resolve(file)), { recursive: true });
  return file;
};
/** Three of each, for everybody together. It was half the cores, twice over, and the owner's processor stood at 100 % all day. */
export const places = Math.max(1, +(process.env.UNDERLOOM_BROWSERS || 3));

/**
 * Somebody is using this computer. Whatever comes through here keeps to the upper half of the processor and goes behind everything else, and so does
 * all that it starts: a browser raises its own priority again, but it can't leave the cores it was given.
 */
function modest() {
  if (process.env.UNDERLOOM_CORES) return;
  process.env.UNDERLOOM_CORES = 'half';
  try {
    setPriority(constants.priority.PRIORITY_BELOW_NORMAL);
    const n = availableParallelism(),
      half = n >> 1;
    if (process.platform !== 'win32' || n < 4 || n > 32) return;
    const mask = (2 ** half - 1) * 2 ** (n - half);
    execFileSync('powershell', ['-NoProfile', '-Command', `(Get-Process -Id ${process.pid}).ProcessorAffinity = [IntPtr]${mask}`], { stdio: 'ignore', windowsHide: true, timeout: 15000 });
  } catch {
    /* then it is only slower for somebody */
  }
}
modest();

/* ---------- Playwright ---------- */

const own = process.env.UNDERLOOM_PLAYWRIGHT ?? join(homedir(), '.cache', 'underloom-playwright');
export function playwright() {
  for (const from of [import.meta.url, pathToFileURL(join(own, 'package.json')).href])
    try {
      return hushed(createRequire(from)('playwright'));
    } catch (e) {
      if (e.code !== 'MODULE_NOT_FOUND') throw e;
    }
  console.error(`These tools play the game in a real browser and need Playwright, which isn't installed. It goes in a folder of your own, not into package.json:

    node tools/underloom/browser.mjs --install

That puts it in ${own} (UNDERLOOM_PLAYWRIGHT for another place) and fetches Chromium, about 300 MB. Once for all checkouts.`);
  process.exit(2);
}
/** Nobody at this computer wants to hear a test. Chromium is started mute when it has no window, Firefox never is: the owner heard one. Always start either from here. */
function hushed(them) {
  if (them.hushed) return them;
  them.hushed = true;
  const { chromium, firefox } = them,
    [c, f] = [chromium.launch.bind(chromium), firefox.launch.bind(firefox)];
  chromium.launch = (o = {}) => c({ ...o, args: [...(o.args ?? []), '--mute-audio'] });
  firefox.launch = (o = {}) => f({ ...o, firefoxUserPrefs: { ...o.firefoxUserPrefs, 'media.volume_scale': '0.0' } });
  return them;
}
function install() {
  mkdirSync(own, { recursive: true });
  writeFileSync(join(own, 'package.json'), '{ "private": true }\n');
  const run = (line) => (console.log('> ' + line), execSync(line, { cwd: own, stdio: 'inherit' }));
  run('npm install --no-audit --no-fund playwright');
  run('npx playwright install chromium');
}

/* ---------- a browser ---------- */

const SOFT = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  by = {
    win32: [['--use-angle=d3d11'], []],
    darwin: [['--use-angle=metal'], []],
    linux: [['--use-angle=gl-egl'], ['--use-angle=vulkan', '--enable-features=Vulkan', '--disable-vulkan-surface'], []],
  },
  headless = !+(process.env.UNDERLOOM_HEADED ?? 0),
  note = () => join(scratch(), 'graphics.json');
/** What draws in this browser, by its own word. */
async function painter(browser) {
  const page = await browser.newPage();
  try {
    return await page.evaluate(() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      return gl ? String(gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info')?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER)) : '';
    });
  } finally {
    await page.close();
  }
}
const software = (name) => !name || /swiftshader|llvmpipe|softpipe|basic render|software/i.test(name);
/** Ways to open a browser that may reach the card. The small headless Chromium never does; the whole one can, and so can an installed Chrome or Edge. */
const hard = () => ['chromium', 'chrome', 'msedge'].flatMap((channel) => (by[process.platform] ?? [[]]).map((more) => ({ channel, headless, args: ['--ignore-gpu-blocklist', '--enable-gpu', ...more] })));
/** `{ name, options }` of what is best here. Asked once a week, or when UNDERLOOM_GPU changes. */
export async function graphics(fresh = false) {
  const { chromium } = playwright(),
    wish = process.env.UNDERLOOM_GPU ?? '',
    soft = { name: 'software', soft: true, options: { headless, args: SOFT } };
  if (wish === '0') return soft;
  try {
    const old = JSON.parse(readFileSync(note(), 'utf8'));
    if (!fresh && old.wish === wish && old.headless === headless && Date.now() - old.at < 6048e5) return old;
  } catch {
    /* never asked */
  }
  let best = null;
  for (const options of hard()) {
    let browser = null;
    try {
      browser = await chromium.launch({ ...options, timeout: 20000 });
      const name = await painter(browser);
      if (!software(name)) best = { name, soft: false, options };
    } catch {
      /* not installed, or it won't */
    } finally {
      await browser?.close().catch(() => {});
    }
    if (best) break;
  }
  if (!best && wish === '1') throw new Error('UNDERLOOM_GPU=1, and no browser here draws with a graphics card. Try UNDERLOOM_HEADED=1, or install Chrome.');
  best ??= soft;
  writeFileSync(note(), JSON.stringify({ ...best, wish, headless, at: Date.now() }));
  return best;
}
/**
 * The page believes it has the mouse, and the system never hears of it. Without this a browser nobody can see takes the REAL mouse of whoever is
 * sitting at the computer: what the hand does turns the camera of the test (seen: 556 movements in 8 s), and the pointer is very probably penned into the
 * hidden window, at the top left of the screen. The owner reported just that while tests ran, and took it for a fault in the game.
 */
function pretend() {
  let held = null;
  const tell = () => queueMicrotask(() => document.dispatchEvent(new Event('pointerlockchange')));
  Object.defineProperty(Document.prototype, 'pointerLockElement', { configurable: true, get: () => held });
  Element.prototype.requestPointerLock = function (how) {
    void how?.unadjustedMovement;
    held = this;
    tell();
    return Promise.resolve();
  };
  Document.prototype.exitPointerLock = function () {
    if (!held) return;
    held = null;
    tell();
  };
}
/** Never open a page in a browser that hasn't been through this, not in a script of your own either. */
export function handsOff(browser) {
  const open = browser.newContext.bind(browser);
  browser.newContext = async (options) => {
    const context = await open(options);
    await context.addInitScript(pretend);
    return context;
  };
  browser.newPage = async (options) => {
    const context = await browser.newContext(options),
      page = await context.newPage();
    page.once('close', () => context.close().catch(() => {}));
    return page;
  };
  return browser;
}
/** A browser, with the card if there is one. A blind run draws nothing and starts quickest in software. It leaves the real mouse alone. */
export async function launch({ blind = false } = {}) {
  const { chromium } = playwright();
  if (blind) return handsOff(await chromium.launch({ headless, args: SOFT }));
  return handsOff(await chromium.launch((await graphics()).options));
}

/* ---------- a dev server ---------- */

/** One that is running and serves this very checkout, or one of our own for as long as this process lives. */
export async function server() {
  const given = process.env.UNDERLOOM_URL,
    usual = 'http://127.0.0.1:5173/';
  if (given) return given;
  const ours = await fetch(`${usual}@fs/${slashed(root).replace(/^\//, '')}/package.json`, { signal: AbortSignal.timeout(4000) }).then((r) => r.ok && r.text(), () => '');
  if (ours && ours.includes('three-mesh-bvh')) return usual;
  const { createServer } = await import('vite'),
    s = await createServer({ configFile: join(root, 'tools/underloom/vite.mjs'), logLevel: 'error', cacheDir: join(scratch(), 'vite-' + process.pid), server: { port: 5200 + (process.pid % 700), strictPort: false } });
  await s.listen();
  return s.resolvedUrls.local[0];
}

/* ---------- pictures ---------- */

/** Several pictures on one sheet: `cells` are files or data URLs with a line of text under each if they bring one. A Buffer, png or jpg. */
export async function sheet(cells, { cols = 2, type = 'png', width = 0, grey = false } = {}) {
  const list = cells.map((c) => (typeof c === 'string' ? { src: c } : c)).map(({ src, text }) => ({ text: text ?? '', src: src.startsWith('data:') ? src : `data:image/${/\.jpe?g$/i.test(src) ? 'jpeg' : 'png'};base64,${readFileSync(src).toString('base64')}` })),
    browser = await launch({ blind: true });
  try {
    const page = await browser.newPage(),
      url = await page.evaluate(
        async ([list, cols, type, width, grey]) => {
          const all = await Promise.all(list.map(async ({ src }) => { const im = new Image(); im.src = src; await im.decode(); return im; })),
            W = width || Math.max(...all.map((i) => i.width)),
            H = Math.round((W * all[0].height) / all[0].width),
            B = list.some((c) => c.text) ? 22 : 0,
            n = Math.min(cols, all.length),
            can = Object.assign(document.createElement('canvas'), { width: W * n, height: (H + B) * Math.ceil(all.length / n) }),
            c = can.getContext('2d');
          c.fillStyle = '#100e0c';
          c.fillRect(0, 0, can.width, can.height);
          c.font = `${width && width < 300 ? 10 : 14}px monospace`;
          all.forEach((im, i) => {
            const x = (i % n) * W,
              y = Math.floor(i / n) * (H + B);
            c.filter = grey ? 'grayscale(1)' : 'none';
            c.drawImage(im, x, y, W, H);
            c.filter = 'none';
            c.fillStyle = '#dcd8d0';
            if (B) c.fillText(list[i].text, x + 5, y + H + 15, W - 10);
          });
          return can.toDataURL('image/' + (type === 'jpg' ? 'jpeg' : type), 0.9);
        },
        [list, cols, type, width, grey],
      );
    return Buffer.from(url.split(',')[1], 'base64');
  } finally {
    await browser.close();
  }
}

if (started(import.meta.url)) {
  if (process.argv.includes('--install')) install();
  const g = await graphics(true);
  console.log(`checkout     ${root}\nscratch      ${scratch()}\nbrowsers     ${places} that draw and ${places} blind at once (${availableParallelism()} cores)\ngraphics     ${g.name}${g.soft ? ': no card reached. Numbers about speed mean little here; UNDERLOOM_HEADED=1 may find one' : ''}\nopened as    ${JSON.stringify(g.options)}`);
  console.log(`dev server   ${await server()}`);
  process.exit(0);
}
