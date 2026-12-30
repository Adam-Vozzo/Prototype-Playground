// Use --candidate to test revisions without changing the build under review in Studio.
import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { build } from 'vite';

const root = process.argv.includes('--candidate') ? 'crosscut.local/candidate' : 'crosscut.local';
const shell = await readFile('src/shell/shell.css', 'utf8');
const [globals] = shell.split('/* ---------- Library');
const license = await readFile('node_modules/lucide/LICENSE', 'utf8');
const builds = process.argv.includes('--looks')
  ? [['test', 'pixel'], ['test', 'three']]
  : [['test', ''], ['production', '']];
for (const [mode, look] of builds) {
  const result = await build({
    configFile: false,
    mode,
    resolve: {
      alias: look ? [{ find: /^\.\/presentation$/, replacement: resolve('src/prototypes/crosscut/looks', look, 'presentation.ts') }] : [],
    },
    define: { 'import.meta.env.VITE_CROSSCUT_LOOK': JSON.stringify(look) },
    base: './',
    publicDir: false,
    logLevel: 'warn',
    build: {
      write: false,
      target: 'es2022',
      lib: { entry: 'src/prototypes/crosscut/standalone.ts', name: 'Crosscut', formats: ['iife'] },
      rolldownOptions: { output: { codeSplitting: false } },
    },
  });
  const { output } = Array.isArray(result) ? result[0] : result;
  const entry = output.find(file => file.type === 'chunk' && file.isEntry);
  if (!entry || output.some(file => file !== entry && file.type === 'chunk')) {
    throw new Error('The offline game must fit in one entry script.');
  }
  const js = entry.code.replace(/<\/script/gi, '<\\/script');
  if (mode === 'production' && /Copy changes|tuning-panel\.js|data-tuning-panel|\d{4}-\d{2}-\d{2}-[a-z]/.test(js)) {
    throw new Error('Studio controls found in the production game.');
  }
  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Crosscut</title>
<!--
${license}
-->
<style>${globals}
#arena { position:fixed; inset:0; overflow:hidden }
</style>
</head>
<body>
<main id="arena" aria-label="Crosscut"></main>
<script>${js}</script>
</body>
</html>\n`;
  const dir = root + (mode === 'test' ? '/test' : '/public') + (look ? '/' + look : '');
  await mkdir(dir, { recursive: true });
  await writeFile(dir + '/index.html', html);
  console.log(`${dir}/index.html (${Math.round(Buffer.byteLength(html) / 1024)} KiB)`);
}

if (process.argv.includes('--looks')) {
  const compare = root + '/test/compare';
  await mkdir(compare, { recursive: true });
  for (const [, look] of builds) {
    await copyFile(`docs/studio-trial/pictures/${look}-court.png`, `${compare}/${look}.png`);
  }
  await copyFile('src/prototypes/crosscut/looks/compare.html', compare + '/index.html');
}
