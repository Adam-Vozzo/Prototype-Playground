// Keeps the files of earlier builds on the site for a few days after a deploy.
//
//   node scripts/keep-assets.mjs dist/assets .kept-assets
//
// Built files are named after their contents, so a deploy renames whatever changed (and all that imports it). A page that
// was opened before the deploy still asks for the old names, lazily, whenever it needs another piece. This puts the files
// that the last builds had and this one hasn't back beside the new ones, and remembers this build's files for next time.
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const DAYS = 4, MOST_MB = 250;
const [assets, kept] = process.argv.slice(2);
if (!assets || !kept) throw new Error('Usage: keep-assets.mjs <built assets> <where kept files are>');
mkdirSync(kept, { recursive: true });

const list = join(kept, 'retired.json'), now = Date.now();
/** Name → when it was first missing from a build, or null while it is in use. */
const retired = existsSync(list) ? JSON.parse(readFileSync(list, 'utf8')) : {};
const built = readdirSync(assets, { withFileTypes: true }).filter((f) => f.isFile()).map((f) => f.name);
for (const name of built) {
  retired[name] = null;
  if (!existsSync(join(kept, name))) copyFileSync(join(assets, name), join(kept, name));
}
const inUse = new Set(built);
let bytes = 0, back = 0, gone = 0;
const old = Object.keys(retired).filter((name) => !inUse.has(name));
for (const name of old) retired[name] ??= now;
// The most recently retired first: they are the ones still asked for if room runs out.
for (const name of old.sort((a, b) => retired[b] - retired[a])) {
  const file = join(kept, name), size = existsSync(file) ? statSync(file).size : 0;
  if (!size || now - retired[name] > DAYS * 864e5 || bytes + size > MOST_MB * 1e6) {
    rmSync(file, { force: true });
    delete retired[name];
    gone++;
    continue;
  }
  copyFileSync(file, join(assets, name));
  bytes += size;
  back++;
}
writeFileSync(list, JSON.stringify(retired));
console.log(`${built.length} files built, ${back} older ones kept (${(bytes / 1e6).toFixed(1)} MB), ${gone} let go`);
