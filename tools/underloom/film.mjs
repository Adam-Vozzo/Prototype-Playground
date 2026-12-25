#!/usr/bin/env node
/**
 * Runs a film script in the game and saves its pictures:
 *
 *   node tools/underloom/film.mjs tools/underloom/films/kite.js out/kite.jpg [arguments for shot.mjs, --area sampler if there are none]
 *
 * The script returns text with data URLs in it (Film.sheet() in tools/underloom/pen.ts). They become out/kite.jpg, out/kite-1.jpg and so on, and the
 * rest is printed.
 */
import { spawnSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { into, root } from './browser.mjs';

const [, , script, out, ...more] = process.argv;
if (!out) throw new Error('film.mjs <script.js> <out.jpg> [arguments for shot.mjs]');
const shot = fileURLToPath(new URL('./shot.mjs', import.meta.url)),
  run = spawnSync(process.execPath, [shot, '--eyes', '--size', '960x540', '--script', script, ...(more.length ? more : ['--area', 'sampler'])], { cwd: root, encoding: 'utf8', maxBuffer: 1 << 29 });
let n = 0;
const text = (run.stdout + run.stderr).replace(/data:image\/\w+;base64,([A-Za-z0-9+/=]+)/g, (_, data) => {
  const file = n ? out.replace(/(\.\w+)$/, `-${n}$1`) : out;
  n++;
  writeFileSync(into(file), Buffer.from(data, 'base64'));
  return `[${file}]`;
});
console.log(text.slice(0, 6000));
process.exit(run.status ?? 1);
