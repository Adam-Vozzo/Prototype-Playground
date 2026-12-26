#!/usr/bin/env node
/**
 * What the hero of Underloom learns, finds and wears, in a real browser: every stitch with it and without it, the reach of the turn and the
 * Ladder that levels are built to, and what patches, spools, tempers, pins, pockets, heads and notions add up to. Then the opening, flown to its
 * end. Needs a dev server; see tools/underloom/shot.mjs for how it finds one and waits its turn.
 *
 *   node scripts/test-underloom-grow.mjs                 only failures and a count
 *   node scripts/test-underloom-grow.mjs --all           every measurement
 *   node scripts/test-underloom-grow.mjs grow | opening  one part, each under a minute
 */
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('..', import.meta.url));
const parts = { grow: [], opening: ['--spawn', 'opening'] };
const named = process.argv.slice(2).filter((a) => parts[a]);
const rows = [];
for (const part of named.length ? named : Object.keys(parts)) {
  const text = execFileSync(process.execPath, [root + 'tools/underloom/shot.mjs', '--area', 'sampler', '--size', '320x180', ...parts[part], '--script', root + `tools/underloom/checks/${part}.js`], {
    encoding: 'utf8',
    maxBuffer: 1 << 26,
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  rows.push(...JSON.parse(text.slice(text.indexOf('[\n'))));
}
const bad = rows.filter((r) => !r.ok);
for (const r of process.argv.includes('--all') ? rows : bad) console.log(`${r.ok ? ' ok ' : 'FAIL'}  ${r.name}: ${r.value}  (${r.lo} to ${r.hi})`);
console.log(`${rows.length - bad.length} of ${rows.length} checks of what is learned and found passed`);
process.exit(bad.length ? 1 : 0);
