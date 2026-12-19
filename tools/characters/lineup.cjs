// Render the four exported figures using the same camera and shader as the viewer.
// Run from the project root after building the Arcade models.
const fs = require('node:fs');
const { chromium } = require('playwright-core');
const path = require('node:path');

(async () => {
  const dest = process.argv[2] || 'characters.local';
  const cast = ['Saffron', 'Nacre', 'Kagari', 'Static'];
  const browser = await chromium.launch({channel: 'chrome', args: ['--enable-unsafe-swiftshader']});
  try {
    const page = await browser.newPage();
    const art = await page.evaluate(async tiles => {
      const w = 512, h = 768;
      const canvas = document.createElement('canvas');
      canvas.width = tiles.length * w;
      canvas.height = h + 72;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#14161e';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.imageSmoothingQuality = 'high';
      for (const [i, [name, png]] of tiles.entries()) {
        const image = new Image();
        image.src = png;
        await image.decode();
        ctx.drawImage(image, 0, 0, 1, 1, i*w, 0, w, h);
        const inset = 0.038;
        ctx.drawImage(image, (i+inset)*w, h*inset, w*(1-2*inset), h*(1-2*inset));
        ctx.fillStyle = '#fff6f0';
        ctx.font = '600 27px system-ui';
        ctx.fillText(name, i * w + 25, h + 46);
        ctx.fillStyle = '#c4bfcd';
        ctx.font = '20px Consolas, monospace';
        ctx.fillText('0' + (i + 1), (i + 1) * w - 52, h + 44);
      }
      return canvas.toDataURL().split(',')[1];
    }, cast.map(name => [name, 'data:image/png;base64,' + fs.readFileSync(path.join(dest, name + '-model.png')).toString('base64')]));
    fs.writeFileSync(path.join(dest,'Arcade-01.png'), Buffer.from(art, 'base64'));
  } finally {
    await browser.close();
  }
})();
