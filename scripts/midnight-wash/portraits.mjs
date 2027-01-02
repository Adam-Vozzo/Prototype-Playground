// Paints the cars for the menus: every player car in every paint, and every rival's own, in ui/portraits/.
//   node scripts/midnight-wash/portraits.mjs [out-folder] [name…] [--view '{"clock":150}'] [--quality 74] [--png] [--part 1/3]   (a third of them, for three at once)
// Needs Python with Pillow, and the dev server: npx vite --config scripts/midnight-wash/vite.config.mjs. Run it again when a car, a paint or the painter changes.
// It writes the shrine's sheet of outlines too (outlines.mjs).
// The view and the light are VIEW below: one for all of them, so they stand together in a row. Keep width and height in step with ui/portraits.ts.
import { execFileSync } from 'node:child_process';
import { mkdirSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { URL_BASE, withPage } from './browser.mjs';

const VIEW = { width: 340, height: 220, scale: 2, passes: 6, turn: 40, away: 15, up: 2.6, fov: 11.64, look: [-0.37, 1.09], clock: 75, s: 39, d: -4, lamps: 0.55, shadow: 0.95 };
// A shadow is soft: half the size is plenty, but every step of its fading is kept. A car's see-through parts are only windows and edges, which can be rounded.
const SAVE = `import sys; from PIL import Image; w, h, f, q, small = sys.argv[1:]; m = Image.frombytes('RGBA', (int(w), int(h)), sys.stdin.buffer.read()); m = m.reduce(2) if small else m; m.save(f, **({} if f.endswith('png') else dict(quality=int(q), alpha_quality=100 if small else 50, method=6)))`;
const args = process.argv.slice(2), take = (f) => { const i = args.indexOf(f); return i < 0 ? undefined : args.splice(i, 2)[1]; }, has = (f) => { const i = args.indexOf(f); return i >= 0 && !!args.splice(i, 1); };
const view = { ...VIEW, ...JSON.parse(take('--view') ?? '{}') }, quality = take('--quality') ?? '74', [nth, of] = (take('--part') ?? '1/1').split('/').map(Number), png = has('--png');
const out = resolve(args.shift() ?? fileURLToPath(new URL('../../src/prototypes/midnight-wash/ui/portraits/', import.meta.url)));
mkdirSync(out, { recursive: true });
const W = Math.round(view.width * view.scale), H = Math.round(view.height * view.scale); let total = 0, n = 0;
await withPage({}, async (page) => {
  // An empty page on the dev server, so the game isn't running behind it.
  await page.route('**/portraits.html', (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html><title>Portraits</title>' })); await page.goto(`${URL_BASE}portraits.html`);
  const names = await page.evaluate(async (v) => { const m = await import('/src/prototypes/midnight-wash/dev/portraits.ts'); window.looks = [...m.everyone(), ...m.bodies().map((id) => ({ name: `shadow-${id}`, look: { id }, shadow: true }))]; window.paint = await m.studio(v); return window.looks.map((l) => l.name); }, view);
  for (const [i, name] of names.entries()) {
    if ((args.length && !args.includes(name)) || i % of !== nth - 1) continue;
    const raw = Buffer.from(await page.evaluate(async (n) => { const l = window.looks.find((l) => l.name === n), px = await window.paint(l.look, l.shadow); let s = ''; for (let i = 0; i < px.length; i += 32768) s += String.fromCharCode(...px.subarray(i, i + 32768)); return btoa(s); }, name), 'base64');
    const file = join(out, `${name}.${png ? 'png' : 'webp'}`); execFileSync('python3', ['-c', SAVE, String(W), String(H), file, quality, name.startsWith('shadow') ? 'small' : ''], { input: raw });
    total += statSync(file).size; n++;
  }
});
console.log(`${n} pictures, ${W}×${H}, ${Math.round(total / 1000)} kB in ${out}`);
if (out.endsWith('ui/portraits')) await import('./outlines.mjs');
