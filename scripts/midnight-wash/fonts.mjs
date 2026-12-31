// Cuts the four typefaces down to the glyphs the game uses. Run again after adding Japanese text.
//   npm i --prefix <scratch> @fontsource/reggae-one @fontsource/klee-one @fontsource/yuji-boku @fontsource/dotgothic16 && pip install fonttools brotli
//   node scripts/midnight-wash/fonts.mjs <scratch>/node_modules/@fontsource
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const from = resolve(process.argv[2]), game = fileURLToPath(new URL('../../src/prototypes/midnight-wash/', import.meta.url)), out = join(game, 'ui/fonts');
let text = '';
for (const dir of ['run', 'ui']) for (const f of readdirSync(join(game, dir), { recursive: true })) if (/\.ts$/.test(f)) text += readFileSync(join(game, dir, f), 'utf8');
const jp = [...new Set([...text].filter((c) => c.codePointAt(0) >= 0x2e80))].join('');
const latin = 'U+20-7E,U+A0,U+A3,U+A5,U+B0,U+B7,U+D7,U+E9,U+14D,U+2013,U+2014,U+2018,U+2019,U+201C,U+201D,U+2026';
const tmp = mkdtempSync(join(tmpdir(), 'mw-fonts-'));
// Font Source splits each face by script: cut each half, then put them together.
const make = (pkg, weight, name, { kanji = jp } = {}) => {
  const src = (s) => join(from, pkg, 'files', `${pkg}-${s}-${weight}-normal.woff2`), a = join(tmp, 'a.ttf'), b = join(tmp, 'b.ttf'), end = join(out, `${name}.woff2`);
  const cut = (file, to, ...what) => execFileSync('pyftsubset', [file, `--output-file=${to}`, '--layout-features=kern,liga,tnum,vert,vrt2', '--no-hinting', ...what]);
  cut(src('latin'), a, `--unicodes=${latin}`); cut(src('japanese'), b, `--text=${kanji}`);
  execFileSync('pyftmerge', [`--output-file=${join(tmp, 'm.ttf')}`, a, b]);
  execFileSync('pyftsubset', [join(tmp, 'm.ttf'), `--output-file=${end}`, '--flavor=woff2', '--layout-features=*', '--no-hinting', '--glyphs=*']);
  console.log(name, statSync(end).size);
};
make('reggae-one', 400, 'reggae'); make('klee-one', 600, 'klee'); make('yuji-boku', 400, 'boku'); make('dotgothic16', 400, 'dot', { kanji: '年月日時分通着信件あ' });
console.log(jp.length, 'Japanese glyphs');
