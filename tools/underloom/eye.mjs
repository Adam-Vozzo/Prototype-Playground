#!/usr/bin/env node
/**
 * What a player sees: the real hero on a spot, through the game's own camera, many spots on one sheet. (shot.mjs --views has a free camera, which
 * flatters; docs/underloom/bar.md only counts this one.)
 *
 *   node tools/underloom/eye.mjs --out /tmp/a.jpg --tour "crown.eaves:kr-stair|door|6,0,19>-30,40,6; crown.arch:kr-storm|door"
 *
 * A row is room:door, then views. `door`: two seconds after coming in by it. `x,y,z>x,y,z`: standing at the first, turned to the second, in the
 * room's own metres.   --events "#kite,#row" what has happened already   --wide 640   --across 3
 * About a minute, and its turn in the queue.
 */
import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const args = {};
for (let i = 2; i < process.argv.length; i += 2) args[process.argv[i].replace(/^--/, '')] = process.argv[i + 1];
if (!args.out || !args.tour) throw new Error('eye.mjs needs --out and --tour');
const here = (f) => fileURLToPath(new URL(f, import.meta.url)),
  query = ['tour', 'events', 'wide', 'across'].filter((k) => args[k]).map((k) => `${k}=${encodeURIComponent(args[k])}`).join('&'),
  run = spawn(process.execPath, [here('shot.mjs'), '--room', args.tour.split(/[:|]/)[0].trim(), '--eyes', '--script', here('eye.js'), '--query', query], { stdio: ['ignore', 'pipe', 'inherit'] });
let text = '';
run.stdout.on('data', (d) => (text += d));
run.on('close', () => {
  const [, data, notes] = text.match(/SHEET data:image\/jpeg;base64,(\S+)([\s\S]*)/) ?? [];
  if (!data) return void (console.error(text.slice(0, 3000)), (process.exitCode = 1));
  writeFileSync(args.out, Buffer.from(data, 'base64'));
  console.log(args.out + notes);
});
