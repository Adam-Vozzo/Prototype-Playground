#!/usr/bin/env node
/**
 * Is a commit whole? Checks it alone, in a clean copy, so that nobody pushes a file that leans on one that was never committed.
 *
 *   node tools/underloom/whole.mjs [commit]            HEAD if none is named. Prints what is missing and ends with 1
 *   node tools/underloom/whole.mjs [commit] --build    builds the site from it as well, and says how large the main file is
 *
 * Useful before a push when several people or agents work in one checkout. The copy is a git worktree in the scratch folder (browser.mjs) that
 * borrows this checkout's node_modules.
 */
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync, symlinkSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join } from 'node:path';
import { alone } from './bundle.mjs';
import { root, scratch } from './browser.mjs';

// A hook runs with these set, and then git means the wrong folder.
for (const k of ['GIT_DIR', 'GIT_WORK_TREE', 'GIT_INDEX_FILE']) delete process.env[k];
const git = (cwd, ...a) => execFileSync('git', a, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(),
  build = process.argv.includes('--build'),
  sha = git(root, 'rev-parse', process.argv.slice(2).find((a) => !a.startsWith('--')) ?? 'HEAD'),
  copy = join(scratch('whole'), createHash('sha1').update(root).digest('hex').slice(0, 8));

const wrong = await alone(copy + '.lock', () => {
  if (!existsSync(join(copy, '.git'))) {
    git(root, 'worktree', 'prune');
    git(root, 'worktree', 'add', '--detach', '--force', copy, sha);
  } else git(copy, 'checkout', '--quiet', '--detach', '--force', sha);
  git(copy, 'clean', '-fdq', '-e', 'node_modules');
  if (!existsSync(join(copy, 'node_modules'))) symlinkSync(join(root, 'node_modules'), join(copy, 'node_modules'), 'junction');
  const node = (...a) => spawnSync(process.execPath, a, { cwd: copy, encoding: 'utf8', maxBuffer: 1 << 28 }),
    tsc = node(join(copy, 'node_modules/typescript/bin/tsc'), '--noEmit'),
    out = tsc.status ? (tsc.stdout + tsc.stderr).split(/\r?\n/).filter(Boolean).map((l) => l.slice(0, 230)) : [];
  // Files named in an import with ?url, ?inline, ?worker and the like must be in the commit too: tsc doesn't look.
  const game = join(copy, 'src/prototypes/underloom');
  for (const f of readdirSync(game, { recursive: true })) {
    if (!f.endsWith('.ts')) continue;
    const text = readFileSync(join(game, f), 'utf8'),
      asked = [...text.matchAll(/(?:from|import\(|import)\s*'(\.{1,2}\/[^'?]+)\?[a-z&]+'/g), ...text.matchAll(/new URL\('(\.{1,2}\/[^']+)', import\.meta\.url\)/g)];
    for (const [, p] of asked) if (![p, p + '.ts'].some((q) => existsSync(join(game, dirname(f), q)))) out.push(`${f}: ${p} is not committed`);
  }
  if (build && !out.length) {
    const b = node(join(copy, 'node_modules/vite/bin/vite.js'), 'build');
    if (b.status) out.push(b.stderr.slice(-3000));
    else for (const f of readdirSync(join(copy, 'dist/assets'))) if (/^index-.*\.js$/.test(f)) console.log(`${f}  ${(statSync(join(copy, 'dist/assets', f)).size / 1000).toFixed(1)} kB`);
  }
  return out;
});
console.log(wrong.length ? wrong.join('\n') : `${sha.slice(0, 7)} is whole`);
process.exit(wrong.length ? 1 : 0);
