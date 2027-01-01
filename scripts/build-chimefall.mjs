import { build } from 'vite';
import { mkdir, readFile, writeFile } from 'node:fs/promises';

const directory = 'chimefall.local';
const credits = (await Promise.all([
  'node_modules/lucide/LICENSE',
  'src/prototypes/chimefall/jersey-LICENSE.txt',
].map(path => readFile(path, 'utf8')))).join('\n\n');

async function buildOne(studio) {
  const result = await build({
    configFile:false,
    publicDir:false,
    mode:studio ? 'test' : 'production',
    logLevel:'warn',
    build:{
      write:false, target:'es2022', minify:'oxc',
      lib:{entry:'src/prototypes/chimefall/index.ts', formats:['iife'], name:'Chimefall'},
      rolldownOptions:{output:{codeSplitting:false}},
    },
  });
  const chunks = (Array.isArray(result) ? result[0] : result).output.filter(o => o.type === 'chunk');
  if (chunks.length !== 1) throw Error('Expected a single script with all media included.');
  const code = chunks[0].code.replaceAll('</script', '<\\/script');
  const html = `<!doctype html>
<html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#141328"><link rel="icon" href="data:,">
<title>Chimefall</title>
<style>
  *,*::before,*::after{box-sizing:border-box}
  [hidden]{display:none!important}
  body{margin:0;background:#141328;font-family:system-ui;-webkit-text-size-adjust:100%;text-size-adjust:100%}
  main{position:fixed;inset:0;overflow:hidden}
  button,input,label{touch-action:manipulation}
  svg.icon{display:block;flex:none}
  :focus-visible{outline:2px solid #adf8df;outline-offset:2px}
</style></head><body><main></main><script>
${code}
Chimefall.mount(document.querySelector('main'),{slug:'chimefall',signal:new AbortController().signal});
</script>
<!--
${credits.replaceAll('-->', '—>')}
-->
</body></html>`;
  const path = directory + (studio ? '/studio/index.html' : '/Chimefall.html');
  await writeFile(path,html);
  console.log('Built ' + path + ' (' + (Buffer.byteLength(html) / 1048576).toFixed(2) + ' MiB)');
}

await mkdir(directory + '/studio',{recursive:true});
if(!process.argv.includes('--studio-only')) await buildOne(false);
if(!process.argv.includes('--game-only')) await buildOne(true);
