// Smoke-test the built library at its Pages subpath without a running server.
// Run npm run build first. Requires Chrome and playwright-core.
const assert = require('node:assert/strict');
const path = require('node:path');
const { chromium } = require('playwright-core');

async function check(page) {
  const failures = [];
  const files = new Set();
  const base = 'https://playground.test/Prototype-Playground/';
  page.on('pageerror', error => failures.push(error.message));
  page.on('console', m => { if (m.type() === 'error') failures.push(m.text().slice(0, 220)); });
  await page.route('**/*', route => {
    const url = route.request().url();
    if (!url.startsWith(base)) return route.abort();
    const file = url.slice(base.length) || 'index.html';
    files.add(file);
    return route.fulfill({ path: path.join('dist', file) });
  });

  const click = name => page.getByRole('button', { name, exact: true }).click();
  const loaded = () => page.locator('.host-status').waitFor({ state: 'detached' });
  const ready = name => page.locator(`.ch-sheet[data-subject="${name}"]`).waitFor();
  const key = async k => page.locator('canvas').press(k);
  const nextFrame = () => page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => r(true)))));
  const shot = async name => {
    await nextFrame();
    const folder = process.env.REVIEW_DIR;
    return page.screenshot({path: folder && path.join(folder, name + '.png')});
  };
  const fit = async () => {
    for (const [width,height] of [[320, 640], [390,844], [844,390], [1280,760]]) {
      await page.setViewportSize({width, height});
      await nextFrame();
      const clipped = await page.evaluate(() => [...document.querySelectorAll('.host button, .host select, .host a')]
        .filter(el => {
          const r = el.getBoundingClientRect();
          return r.width && (r.left < -0.5 || r.right > innerWidth+.5 || r.bottom > innerHeight+.5 ||
            r.width < 39.5 || r.height < 39.5 || el.scrollWidth > el.clientWidth + 1);
        }).map(el => el.outerHTML.slice(0,105)));
      assert.deepEqual(clipped, [], `${width}px ${JSON.stringify(clipped)}`);
      if (width === 390) await shot((await page.title()).split(' ')[0]+'-mobile');
    }
  };
  async function gestures(name) {
    const original = await shot(name);
    await page.mouse.move(270, 340);
    await page.mouse.down({button:'right'});
    await page.mouse.move(320, 375, {steps:3});
    await page.mouse.up({button:'right'});
    assert(!original.equals(await shot(name+'-moved')), 'Right drag ignored');
    await key('Home');
    await nextFrame();
    const centered = await shot(name+'-center');
    const client = await page.context().newCDPSession(page);
    const touch = (type, points) => client.send('Input.dispatchTouchEvent', {type, touchPoints:points});
    await touch('touchStart', [{id:1,x:210,y:340},{id:2,x:330,y:340}]);
    await touch('touchMove', [{id:1,x:260,y:375},{id:2,x:380,y:375}]);
    await touch('touchEnd', []);
    const moved = await shot(name+'-touch');
    assert(!centered.equals(moved), 'Two-finger drag ignored');
    await key('Home');
    await client.detach();
  }

  await page.goto(base);
  await page.locator('a[href="#/characters"]').waitFor();
  assert(![...files].some(f => /\.glb$/.test(f)), 'GLB loaded on the shelf');
  await page.getByRole('searchbox').fill('Blender');
  await page.locator('a[href="#/characters"]').click();
  await ready('Lumi');
  await loaded();
  assert.equal(await page.locator('.ch-pick button').count(),10);
  assert(![...files].some(f => f.includes('Static-')), 'Unselected model fetched');
  for (const name of await page.locator('.ch-pick button').allTextContents()) {
    await click(name);
    await ready(name);
    await nextFrame();
    assert(page.url().endsWith('?name='+name), page.url());
  }
  await page.reload();
  await ready('Static');
  await loaded();
  await fit();
  await gestures('Characters');
  await page.locator('.ch-angle').selectOption({label:'Crown'});
  assert.match(await page.locator('.ch-stage').innerText(), /clay/i);
  await shot('Crown');
  await key('Home');
  await page.getByRole('link', {name:'Back to library'}).click();
  await page.locator('a[href="#/goldfall"]').click();
  await page.locator('.gf-stage').waitFor();
  await loaded();
  await fit();
  await click('Night');
  await click('Chibi');
  await gestures('Goldfall');
  await click('Realistic');
  await click('Portrait view');
  await shot('Goldfall-detail');
  await page.getByRole('link', {name:'Back to library'}).click();
  await page.locator('.home-grid').waitFor();
  assert.equal(await page.locator('canvas').count(), 0);
  assert.deepEqual(failures, []);
  console.log('Passed library routing, ten characters, deep link, crown, Goldfall, layout, gestures and cleanup');
}

(async () => {
  const browser = await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
  try {
    const page = await browser.newPage({ reducedMotion: 'reduce', hasTouch: true });
    page.setDefaultTimeout(60000);
    await check(page);
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
