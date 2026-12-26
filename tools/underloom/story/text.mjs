// Everything people say and everything written down, in reading order, with file and line: to be read through, and cut.
//   node tools/underloom/story/text.mjs                 all of it (about 30,000 words)
//   node tools/underloom/story/text.mjs snell pages     only files whose path has one of these words in it
// Ends with the count, and whatever breaks the house rules (no em dashes, none of the worn-out words).
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseSync } from 'vite';

const root = join(dirname(fileURLToPath(import.meta.url)), '../../../src/prototypes/underloom'),
  want = process.argv.slice(2),
  inside = (dir) => readdirSync(join(root, dir)).filter((f) => f.endsWith('.ts')).map((f) => `${dir}/${f}`);
const files = ['people/lines.ts', ...inside('story/voices'), ...inside('story/scenes'), ...inside('story'), 'sim/errands.ts', 'sim/shop.ts'].filter((f) => !want.length || want.some((w) => f.includes(w)));
const worn = /—|\b(ancient|whispers?|echoes|forgotten)\b/i,
  bad = [];
let words = 0,
  strings = 0;
for (const f of files) {
  const code = readFileSync(join(root, f), 'utf8'),
    out = [];
  const look = (node) => {
    if (!node || typeof node !== 'object') return;
    if (Array.isArray(node)) return node.forEach(look);
    // What an import names and what a scene needs of its room is for builders, not for players.
    if (node.type === 'ImportDeclaration' || (node.type === 'Property' && node.key.name === 'needs')) return;
    const text = node.type === 'Literal' && typeof node.value === 'string' ? node.value : node.type === 'TemplateLiteral' ? node.quasis.map((q) => q.value.cooked).join('{…}') : null;
    if (text !== null && /[a-z’'] [a-z]/i.test(text)) {
      const line = code.slice(0, node.start).split('\n').length;
      out.push(`${String(line).padStart(5)}  ${text.replace(/\n/g, '\n       ')}`);
      words += text.split(/\s+/).length;
      strings++;
      if (worn.test(text)) bad.push(`${f}:${line}  ${text.match(worn)[0]}: ${text.slice(0, 90)}`);
    }
    for (const k in node) if (k !== 'type') look(node[k]);
  };
  look(parseSync(f, code).program.body);
  if (out.length) console.log(`\n==== ${f}\n${out.join('\n')}`);
}
console.log(`\n${words} words in ${strings} strings.${bad.length ? '\nTo look at:\n' + bad.join('\n') : ''}`);
