#!/usr/bin/env node
/**
 * Rooms as a player sees them: four pictures each through the game's own camera, unposed, and the numbers of their light. Judge from these.
 *
 *   node tools/underloom/album.mjs --out out/thrums thrums.heap thrums.stair:th-2>th-3 thrums.tollroad:th-5
 *   ... --quick                      only the one from the door
 *   ... --stitches running+ladder --events snarl+row     what the hero has and what has happened
 *   ... --query seed=3 --hud ...     anything else goes to shot.mjs
 *
 * Writes <out>/<room>.jpg, two by two, and <out>/small.jpg: every first picture at 160 pixels in grey, where a composed one still reads.
 */
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { sheet } from './browser.mjs';

const here = dirname(fileURLToPath(import.meta.url)),
  rooms = [],
  opt = {};
for (let i = 2, a = process.argv; i < a.length; i++) {
  if (!a[i].startsWith('--')) rooms.push(a[i]);
  else opt[a[i].slice(2)] = a[i] === '--quick' ? true : a[++i];
}
if (!opt.out || !rooms.length) throw new Error('album.mjs --out folder room[:in>out] ...');
const { out, quick, stitches, events, query, ...rest } = opt,
  q = new URLSearchParams(query);
q.set('stops', rooms.join(','));
q.set('draw', '1');
if (quick) q.set('quick', '1');
if (stitches) q.set('stitches', stitches);
if (events) q.set('events', events);
mkdirSync(out, { recursive: true });
const args = [join(here, 'shot.mjs'), '--room', rooms[0].split(':')[0], '--size', rest.size ?? '960x540', '--script', join(here, 'album.js'), '--query', q.toString()];
for (const [k, v] of Object.entries(rest)) if (k !== 'size') args.push('--' + k, v);
const text = await new Promise((done, fail) => {
  const p = spawn(process.execPath, args, { stdio: ['ignore', 'pipe', 'inherit'] }),
    got = [];
  p.stdout.on('data', (b) => got.push(b));
  p.on('close', (code) => (got.length ? done(Buffer.concat(got).toString()) : fail(new Error('nothing came back, ' + code))));
});
const shots = JSON.parse(text.slice(text.indexOf('[{')).trim().split('\n')[0]),
  by = {};
for (const s of shots) {
  console.log(`${s.room}  ${s.name}  ${s.note}`);
  if (s.url) (by[s.room] ??= []).push({ src: s.url, text: `${s.room}  ${s.name}   ${s.note}` });
}
for (const [room, list] of Object.entries(by)) writeFileSync(join(out, room + '.jpg'), await sheet(list, { type: 'jpg' }));
const firsts = Object.entries(by).map(([text, [{ src }]]) => ({ src, text }));
if (firsts.length) writeFileSync(join(out, 'small.jpg'), await sheet(firsts, { cols: 6, width: 160, grey: true, type: 'jpg' }));
console.log('wrote', out);
