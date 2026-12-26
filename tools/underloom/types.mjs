#!/usr/bin/env node
/**
 * The type check with a memory: a few seconds after the first time, and one at a time however many ask.
 *
 *   node tools/underloom/types.mjs                 everything that is wrong, or "clean"
 *   node tools/underloom/types.mjs world/doors     only lines with that in them, and how many there are elsewhere
 *
 * Ends with 1 if what was asked about isn't clean. `npm run typecheck` is the same without the memory, as CI does it.
 */
import { spawnSync } from 'node:child_process';
import { mkdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { alone } from './bundle.mjs';
import { root, scratch } from './browser.mjs';

const about = process.argv[2],
  cache = join(root, 'node_modules/.cache'),
  memory = join(cache, 'underloom.tsbuildinfo'),
  check = () => spawnSync(process.execPath, [join(root, 'node_modules/typescript/bin/tsc'), '--noEmit', '--incremental', '--tsBuildInfoFile', memory], { cwd: root, encoding: 'utf8', maxBuffer: 1 << 28 });
mkdirSync(cache, { recursive: true });
const { stdout, stderr, status } = await alone(join(scratch(), 'types.lock'), () => {
  const first = check();
  if (first.status === 0 || /error TS/.test(first.stdout)) return first;
  // It fell over its own memory, as when the folder has been moved. Without it, then.
  rmSync(memory, { force: true });
  return check();
});
const lines = (stdout + stderr).split(/\r?\n/).filter(Boolean),
  mine = about ? lines.filter((l) => l.includes(about)) : lines;
if (mine.length) console.log(mine.join('\n'));
else console.log(status === 0 ? 'clean' : `nothing wrong in ${about} (${lines.filter((l) => l.includes('error TS')).length} elsewhere)`);
process.exit(mine.length || (!about && status) ? 1 : 0);
