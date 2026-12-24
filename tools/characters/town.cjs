// node tools/characters/town.cjs — self-contained offline edition
const fs = require('node:fs');
const path = require('node:path');
(async () => {
  const { build } = await import('vite');
  const [bundle] = await build({
    configFile: false,
    logLevel: 'silent',
    build: { write: false, lib: { entry: path.join(__dirname, 'town.ts'), name: 'Gloaming', formats: ['iife'] } },
  });
  const js = bundle.output.find((o) => o.type === 'chunk').code;
  const folder = path.resolve(__dirname, '../../characters.local/ring');
  fs.mkdirSync(folder, { recursive: true });
  fs.writeFileSync(
    path.join(folder, 'Gloaming.html'),
    '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Gloaming · Packet Landing</title><style>html,body{width:100%;height:100%;margin:0;background:#201923}</style><body><script>' +
      js.replaceAll('</script', '<\\/script') +
      '</script></body></html>',
  );
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
