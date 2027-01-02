// Cuts the two typefaces the cars' graphics are lettered in down to the glyphs dev/art/livery-art.ts and livery-famous.ts use. Run again after changing any words there.
//   npm i --prefix <scratch> @fontsource/yuji-boku @fontsource/dela-gothic-one && pip install fonttools brotli
//   node scripts/midnight-wash/livery-fonts.mjs <scratch>/node_modules/@fontsource
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const from = resolve(process.argv[2]), game = fileURLToPath(new URL('../../src/prototypes/midnight-wash/', import.meta.url)), tmp = mkdtempSync(join(tmpdir(), 'mw-livery-'));
const code = ['art', 'famous'].map((f) => readFileSync(join(game, `dev/art/livery-${f}.ts`), 'utf8')).join('\n').replace(/\/\*[\s\S]*?\*\//g, ''), jp = [...new Set([...code].filter((c) => c.codePointAt(0) >= 0x2e80))].join('');
// The brush letters are few: whatever is drawn with { font: BRUSH }, and the shop's name.
const brush = [...new Set([...code.matchAll(/'([^']*[぀-鿿][^']*)'[^;]*?(?:;|\n)/g)].filter((m) => /BRUSH|^'満/.test(m[0])).map((m) => m[1]).join(''))].join('');
for (const [pkg, name, text] of [['yuji-boku', 'livery-brush', brush], ['dela-gothic-one', 'livery-bold', jp]]) {
  const cut = (script, to, ...what) => execFileSync('pyftsubset', [join(from, pkg, 'files', `${pkg}-${script}-400-normal.woff2`), `--output-file=${to}`, '--layout-features=kern', '--no-hinting', ...what]), end = join(game, 'assets', `${name}.woff2`);
  cut('japanese', join(tmp, 'b.ttf'), `--text=${text}`);
  if (name === 'livery-bold') { cut('latin', join(tmp, 'a.ttf'), '--unicodes=U+20,U+30-39,U+41-5A'); execFileSync('pyftmerge', [`--output-file=${join(tmp, 'm.ttf')}`, join(tmp, 'a.ttf'), join(tmp, 'b.ttf')]); }
  execFileSync('pyftsubset', [join(tmp, name === 'livery-bold' ? 'm.ttf' : 'b.ttf'), `--output-file=${end}`, '--flavor=woff2', '--layout-features=*', '--no-hinting', '--glyphs=*']); console.log(name, statSync(end).size, text);
}
