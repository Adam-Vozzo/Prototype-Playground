#!/usr/bin/env node
/**
 * Drives the hero of Underloom through a bare test course in a real browser and checks the numbers levels are built to
 * (docs/underloom/design.md §8). Needs a dev server; see tools/underloom/shot.mjs for how it finds one and waits its turn.
 *
 *   node scripts/test-underloom-move.mjs          only failures and a count
 *   node scripts/test-underloom-move.mjs --all    every measurement
 */
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('..', import.meta.url));
const run = () =>
  execFileSync(process.execPath, [root + 'tools/underloom/shot.mjs', '--area', 'sampler', '--script', root + 'tools/underloom/checks/move.js'], {
    encoding: 'utf8',
    maxBuffer: 1 << 26,
    stdio: ['ignore', 'pipe', 'inherit'],
  });
const text = run(),
  rows = JSON.parse(text.slice(text.indexOf('[\n')));
const bad = rows.filter((r) => !r.ok);
for (const r of process.argv.includes('--all') ? rows : bad) console.log(`${r.ok ? ' ok ' : 'FAIL'}  ${r.name}: ${r.value}  (${r.lo} to ${r.hi})`);
console.log(`${rows.length - bad.length} of ${rows.length} movement checks passed`);
process.exit(bad.length ? 1 : 0);
