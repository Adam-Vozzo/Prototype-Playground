const { chromium } = require('playwright-core'),
  fs = require('fs');
(async () => {
  const { build } = await import('vite');
  const [bundle] = await build({
    configFile: false,
    logLevel: 'silent',
    build: {
      write: false,
      lib: { entry: 'tools/characters/offline.ts', name: 'Prototype', formats: ['iife'] },
      minify: true,
    },
  });
  const dest = (process.argv[2] || 'dist/characters-review') + '/';
  fs.mkdirSync(dest, { recursive: true });
  const code = bundle.output[0].code.replaceAll('</script', '<\\/script');
  const html = `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Characters</title><style>*{box-sizing:border-box}body{margin:0;background:#090c11;font-family:system-ui}main{position:absolute;inset:0}button{font:inherit}</style><body><main></main><script>${code}
const mounted = Prototype.mount(document.querySelector('main'),{slug:'characters',signal:new AbortController().signal});</script></body></html>`;

  const b = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] });
  try {
    const p = await b.newPage();
    p.on('pageerror', console.error);

    const [loader] = await build({
      configFile: false,
      logLevel: 'silent',
      build: { write: false, lib: { entry: 'tools/characters/check.ts', name: 'Check', formats: ['iife'] } },
    });
    await p.addScriptTag({ content: loader.output[0].code });
    for (let n = 0; n < 2; n++)
      for (let j = 0; j < 5; j++) {
        const url = await p.evaluate(([n, j]) => Check.run(n, j), [n, j]);
        fs.writeFileSync(dest + 'qa' + n + j + '.png', Buffer.from(url.split(',')[1], 'base64'));
      }
    await captureSheets(b, html, dest);
    if (process.argv[3]) {
      await require('./capture.cjs')(p, Object.keys(require('./details.cjs')), dest, process.argv[3]);
    }
    const review = process.argv[3] ? require('./review.cjs')(process.argv[3], dest) : '';
    fs.writeFileSync(
      dest + 'Characters.html',
      html.replace('<main>', '<main data-initial="Saffron">').replace('</body>', () => review + '</body>'),
    );
  } finally {
    await b.close();
  }
})();

// Keep the live poses, materials and control meshes in the offline review.
// Each rectangle is specified by the subject's centre and pixels per model unit.
async function captureSheets(browser, html, dest) {
  const page = await browser.newPage({ deviceScaleFactor: 2, reducedMotion: 'reduce' });
  page.on('pageerror', console.error);
  await page.setContent(html);
  await page.waitForSelector('.ch-stage canvas');
  for (const [n, width, height, views] of [
    [
      0,
      1074,
      1074,
      [
        [310, 531, 275],
        [961, 293.5, 63.4],
        [961, 795, 68.2],
      ],
    ],
    [
      1,
      900,
      673,
      [
        [279, 316, 216],
        [722, 329, 106.8],
        [510, 328, 106],
      ],
    ],
  ]) {
    await page.setViewportSize({ width, height });
    if (n) await page.locator('.ch-pick button').nth(1).click({ force: true });
    const style = await page.addStyleTag({
      content: `
      .ch-stage{display:block;overflow:hidden}
      .ch-bar,.ch-panel span{display:none}
      .ch-panel{position:absolute;border:0!important;background:transparent!important;transform:translate(-50%,-50%)}
      ${views.map(([x, y, k], i) => `.ch-panel:nth-child(${i + 2}){left:${x}px;top:${y}px;width:${(i ? 2.56 : 2.732) * k}px;height:${(i ? 7.09 : n ? 3.24 : 3.42) * k}px}`).join('')}
      ${n ? '' : '.ch-stage{background:linear-gradient(90deg,#4dc6db 56.8%,transparent 56.8%),linear-gradient(#4dc6db 48.5%,#fed2df 48.5%)}.ch-stage:after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,transparent 56.6%,#29353d 56.6% 57%,transparent 57%),linear-gradient(0deg,transparent 51.3%,#29353d 51.3% 51.7%,transparent 51.7%) right /43% 100% no-repeat}'}
    `,
    });
    await page.evaluate(
      () =>
        new Promise((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(resolve))),
        ),
    );
    await page.screenshot({ path: dest + 'sheet' + n + '.png' });
    await page.screenshot({ path: dest + 'proof' + n + '.png', scale: 'css' });
    await style.evaluate((el) => el.remove());
  }
  await page.close();
}
