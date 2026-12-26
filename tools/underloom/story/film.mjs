// Films a scripted moment in its real room: one sheet of frames per reel, each with its second, its room and the words on screen, and a log.
//   node tools/underloom/story/film.mjs kite --room crown.roost --out out/kite          (films/kite.js, or the path of a reel of your own)
//   node tools/underloom/story/film.mjs opening --room none --out out/opening
//   node tools/underloom/story/film.mjs endings --room reed.fell --out out/endings      [--size 390x844 for a phone]
// Anything else is handed on to shot.mjs. A reel is a few lines that call what film.js offers.
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url)),
  [reel, ...rest] = process.argv.slice(2),
  take = (k, d) => {
    const i = rest.indexOf('--' + k);
    return i < 0 ? d : rest.splice(i, 2)[1];
  };
const from = [reel ?? '', join(here, 'films', reel + '.js')].find((f) => f.endsWith('.js') && existsSync(f));
if (!from) throw new Error('Which reel? See tools/underloom/story/films.');
const out = resolve(take('out', 'film')),
  room = take('room', 'thrums.heap'),
  size = take('size', '1280x720'),
  script = join(out, 'run.js');
mkdirSync(out, { recursive: true });
writeFileSync(script, `${readFileSync(join(here, 'film.js'), 'utf8')}\n${readFileSync(from, 'utf8')}\nreturn '@@' + JSON.stringify({ log, out });\n`);
const run = spawn(process.execPath, [join(here, '../shot.mjs'), ...(room === 'none' ? [] : ['--room', room]), '--hud', '--eyes', '--size', size, '--lines', '360', '--script', script, '--out', join(out, 'page.png'), ...rest], { stdio: ['ignore', 'pipe', 'inherit'] });
let said = '';
run.stdout.on('data', (x) => (said += x));
run.on('close', (code) => {
  // The page's answer is one line of JSON after the mark; shot.mjs says a line or two of its own round it.
  const line = said.split('\n').find((l) => l.includes('@@'));
  if (!line) return void (console.log(said.slice(-2000)), (process.exitCode = code || 1));
  const got = JSON.parse(line.slice(line.indexOf('@@') + 2));
  for (const [name, url] of Object.entries(got.out)) writeFileSync(join(out, name + '.jpg'), Buffer.from(url.split(',')[1], 'base64'));
  writeFileSync(join(out, 'log.txt'), got.log.join('\n') + '\n');
  console.log(got.log.join('\n'), '\n' + Object.keys(got.out).map((n) => join(out, n + '.jpg')).join('\n'));
});
