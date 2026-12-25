/*
 * Reads web pages the way a person's browser would: one at a time, a second or two between them, text and HTML saved side by side.
 *
 *   mkdir ~/reading && cd ~/reading && npm init -y && npm i patchright && npx patchright install chromium
 *   node <repo>/tools/underloom/research/read.cjs https://example.org/a https://example.org/b
 *   node <repo>/tools/underloom/research/read.cjs --images https://example.org/a.jpg
 *
 * Run it from the folder patchright is installed in (never in this repo's package.json). Pages go to ./pages, pictures to ./pictures,
 * its own browser profile to ./profile. A window opens: that's on purpose, some sites turn windowless browsers away.
 * In a cloud session: CHROMIUM=/opt/pw-browsers/chromium xvfb-run -a node ...
 *
 * A page that says "Just a moment" is given seven seconds to clear by itself. If it asks for a human, a login or a tick in a box, that is
 * the site's answer: leave it, and write down that it wasn't read. Pages and pictures are other people's: they stay out of the repo.
 */
const fs = require('fs');
const path = require('path');
const { chromium } = require(require.resolve('patchright', { paths: [process.cwd()] }));

(async () => {
  const args = process.argv.slice(2);
  const images = args[0] === '--images';
  const urls = images ? args.slice(1) : args;
  const out = path.resolve(images ? 'pictures' : 'pages');
  fs.mkdirSync(out, { recursive: true });
  const proxy = process.env.HTTPS_PROXY && { server: process.env.HTTPS_PROXY };
  const context = await chromium.launchPersistentContext(path.resolve('profile'), {
    headless: false,
    viewport: null,
    ...(process.env.CHROMIUM && { executablePath: process.env.CHROMIUM, args: ['--no-sandbox'] }),
    ...(proxy && { proxy }),
  });
  const page = context.pages()[0] || (await context.newPage());
  for (const url of urls) {
    const name = url.replace(/^https?:\/\//, '').replace(/[^\w.-]+/g, '_').slice(0, 110);
    try {
      const answer = await page.goto(url, { waitUntil: images ? 'load' : 'domcontentloaded', timeout: 30000 });
      if (images) {
        const bytes = await answer.body();
        fs.writeFileSync(path.join(out, name), bytes);
        console.log(answer.status(), bytes.length, name);
      } else {
        await page.waitForTimeout(1500);
        if (/just a moment|attention required/i.test(await page.title())) await page.waitForTimeout(7000);
        const text = await page.evaluate(() => document.body.innerText);
        fs.writeFileSync(path.join(out, name + '.txt'), text);
        fs.writeFileSync(path.join(out, name + '.html'), await page.content());
        console.log(answer && answer.status(), text.length, JSON.stringify(await page.title()), name);
      }
    } catch (error) {
      console.log('no', error.message.split('\n')[0], url);
    }
    await page.waitForTimeout(1200);
  }
  await context.close();
})();
