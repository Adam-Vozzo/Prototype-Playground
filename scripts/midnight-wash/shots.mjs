// Photograph fixed situations, so two versions can be compared like for like.
//   node scripts/midnight-wash/shots.mjs <out-folder> [shot…] [--json '{"place":"touge",…}'] [--scale 1]
// A name can end in * ('ui-*' is every screen; they're left out unless asked for).
// Needs the dev server: npx vite --config scripts/midnight-wash/vite.config.mjs
// Shots live in shots.json (the Stage type is in src/prototypes/midnight-wash/dev/stage.ts). Writes PNGs and a contact sheet.
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { withPage } from './browser.mjs';

const args = process.argv.slice(2), take = (f) => { const i = args.indexOf(f); return i < 0 ? undefined : args.splice(i, 2)[1]; };
const json = take('--json'), scale = Number(take('--scale') ?? 1), out = resolve(args.shift() ?? '/tmp/mw-shots');
const all = JSON.parse(readFileSync(new URL('./shots.json', import.meta.url)));
const list = json ? { custom: JSON.parse(json) } : Object.fromEntries((args.length ? args.flatMap((a) => (a.endsWith('*') ? Object.keys(all).filter((k) => k.startsWith(a.slice(0, -1))) : [a])) : Object.keys(all).filter((k) => !k.startsWith('ui-'))).map((k) => { if (!all[k]) throw new Error(`no shot called ${k}`); return [k, all[k]]; }));
mkdirSync(out, { recursive: true });
const files = [], groups = new Map();
for (const [name, { viewport = [1280, 720], ...stage }] of Object.entries(list)) { const k = viewport.join('x'); if (!groups.has(k)) groups.set(k, []); groups.get(k).push([name, stage]); }
for (const [size, shots] of groups) {
  const [width, height] = size.split('x').map(Number);
  await withPage({ viewport: { width, height }, scale }, async (page, open) => {
    await open();
    for (const [name, stage] of shots) {
      const t = Date.now(), path = join(out, `${name}.png`);
      await page.evaluate((o) => { window.__mw.stage(o); }, stage);
      if (!stage.bare) await page.waitForTimeout(500); // let cards finish fading in
      await page.screenshot({ path, timeout: 180000 });
      const info = "";
      console.log(`${name} ${Date.now() - t}ms ${info}`); files.push(path);
    }
  });
}
if (files.length > 1) {
  const cols = Math.min(4, Math.ceil(Math.sqrt(files.length))), W = 640, H = 360;
  const f = files.map((_, i) => `[${i}:v]scale=${W}:${H}:force_original_aspect_ratio=decrease,pad=${W}:${H}:(ow-iw)/2:(oh-ih)/2:color=0x222222[v${i}]`).join(';');
  const layout = files.map((_, i) => `${(i % cols) * W}_${Math.floor(i / cols) * H}`).join('|');
  execFileSync('ffmpeg', ['-y', '-v', 'error', ...files.flatMap((p) => ['-i', p]), '-filter_complex', `${f};${files.map((_, i) => `[v${i}]`).join('')}xstack=inputs=${files.length}:layout=${layout}:fill=0x222222`, join(out, 'sheet.png')]);
  console.log('sheet', join(out, 'sheet.png'));
}
