#!/usr/bin/env node
/**
 * Every boss's numbers, judged in Node, without a browser: is each blow answered by every answer it lists, from every distance? A few seconds.
 *   node tools/underloom/boss/judge.mjs        node tools/underloom/boss/judge.mjs -v     (every answer to every move)
 *   node tools/underloom/boss/judge.mjs moves  (each fight as text: what it wants, its phases, its moves with their times in seconds)
 */
import { build } from 'rolldown';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
const src = resolve(import.meta.dirname, '../../../src/prototypes/underloom/bosses').replaceAll('\\', '/'),
  dir = mkdtempSync(join(tmpdir(), 'judge-')),
  entry = join(dir, 'entry.ts'),
  out = join(dir, 'judge.mjs');
writeFileSync(entry, `export { judge } from '${src}/moves'; export { planOf, bosses } from '${src}/index';`);
await build({
  input: entry,
  platform: 'node',
  logLevel: 'silent',
  output: { file: out, format: 'esm', codeSplitting: false },
  resolve: { modules: [resolve(src, '../../../../node_modules')] },
  plugins: [{ name: 'no-pictures', load: (id) => (/\.(glb|webp|png|css)(\?.*)?$/.test(id) ? { code: 'export default ""', moduleType: 'js' } : null) }],
});
const { judge, planOf, bosses } = await import(pathToFileURL(out)),
  how = process.argv[2];
for (const id of bosses) {
  const p = await planOf(id);
  if (how === 'moves') {
    console.log(`\n${p.name}: ${p.wants}`);
    for (const f of p.phases) {
      console.log(`* ${f.says}  (health ${f.hp}, rest ${f.rest})`);
      for (const [k, m] of Object.entries(f.moves)) console.log(`    ${k}  ${m.tell}/${m.active}/${m.recover}  harm ${m.harm}  ${m.answers.join(', ')}${m.then ? `, then ${m.then}` : ''}: ${m.does}`);
    }
    continue;
  }
  const { wrong, verdicts } = judge(p.phases, p.owns, p.legs);
  if (how === '-v') for (const v of verdicts) console.log('  ', id, v.move, JSON.stringify(v.works));
  console.log(id, wrong.length ? 'WRONG\n   ' + wrong.join('\n   ') : 'fair');
}
process.exit(0);
