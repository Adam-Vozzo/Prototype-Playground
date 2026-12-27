/** The pictures of a film (films/fate.js) on one sheet: node tools/underloom/fate-sheet.mjs out/fate/film out/fate/film.jpg [columns] [every how many] */
import { readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { into, sheet } from './browser.mjs';
const [, , dir, out, cols = 3, each = 1] = process.argv,
  files = readdirSync(dir).filter((f) => /\.jpg$/.test(f)).sort().filter((_, i) => !(i % +each)).map((f) => join(dir, f));
writeFileSync(into(out), await sheet(files, { cols: +cols, type: 'jpg' }));
console.log(`${files.length} pictures in ${out}`);
process.exit(0);
