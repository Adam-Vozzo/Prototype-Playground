#!/usr/bin/env node
/**
 * Hears Underloom for people who can't: renders the game's own sounds and music in plain Node and measures them.
 *
 *   node tools/underloom/listen.mjs bank [filter]     every one-shot and loop: loudness, length, brightness, does it end, does it clip
 *   node tools/underloom/listen.mjs tells             are thirty attack warnings thirty different shapes?
 *   node tools/underloom/listen.mjs wav <name> <dir>  write one out to listen to
 *   node tools/underloom/listen.mjs fights [dir]      the great opponents: does each warning say what to do? With a page to listen to, and a sheet of pictures each
 *
 * In the running game: node tools/underloom/shot.mjs --script tools/underloom/checks/audio.js
 */
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

process.removeAllListeners('warning');
const HERE = dirname(fileURLToPath(import.meta.url)),
  GAME = join(HERE, '../../src/prototypes/underloom');
const load = (f) => import(pathToFileURL(join(GAME, f)).href);

function wav(file, channels, sr) {
  const n = channels[0].length,
    c = channels.length,
    b = Buffer.alloc(44 + n * c * 2);
  b.write('RIFF', 0), b.writeUInt32LE(36 + n * c * 2, 4), b.write('WAVEfmt ', 8), b.writeUInt32LE(16, 16), b.writeUInt16LE(1, 20), b.writeUInt16LE(c, 22);
  b.writeUInt32LE(sr, 24), b.writeUInt32LE(sr * c * 2, 28), b.writeUInt16LE(c * 2, 32), b.writeUInt16LE(16, 34), b.write('data', 36), b.writeUInt32LE(n * c * 2, 40);
  for (let i = 0; i < n; i++) for (let k = 0; k < c; k++) b.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(channels[k][i] * 32767))), 44 + (i * c + k) * 2);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, b);
}
const [part = 'bank', ...rest] = process.argv.slice(2);
const where = { wav: 'bank', tells: 'bank' }[part] ?? part;
const run = await import(pathToFileURL(join(HERE, 'listen', where + '.mjs')).href);
const bad = await run.default({ part, rest, load, wav });
if (bad?.length) {
  console.log('\nBAD: ' + bad.join('\n     '));
  process.exitCode = 1;
} else if (bad) console.log('\nfine');
