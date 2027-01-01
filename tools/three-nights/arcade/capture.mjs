// Optional art scouting, separate from assembling the release. Native game
// canvases omit HTML controls. Revisit the framing after choosing new stills.
import { writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { captures, inBrowser, local } from './chromium.mjs'

await inBrowser(async browser => {
  const page = await browser.newPage({ viewport: { width: 1050, height: 1140 } })
  const saveCanvas = async (selector, name) => {
    const png = await page.locator(selector).evaluate(canvas => canvas.toDataURL())
    await writeFile(join(captures, name + '.png'), Buffer.from(png.split(',')[1], 'base64'))
  }
  await page.goto(local('chimefall.local/Chimefall.html'))
  await page.waitForSelector('.cf-world')
  await page.keyboard.down('Space')
  await page.waitForSelector('.cf-peal:enabled', { timeout: 50000 })
  await page.waitForTimeout(3500)
  await page.keyboard.up('Space')
  await page.keyboard.press('p')
  for (let i = 0; i < 10; ++i) {
    await page.waitForTimeout(40)
    await saveCanvas('.cf-world', 'peal-' + String(i).padStart(2, '0'))
  }

  await page.setViewportSize({ width: 1280, height: 720 })
  await page.goto(local('moltwood.local/Moltwood.html') + '?seed=55')
  await page.waitForSelector('.mw-world')
  await page.waitForTimeout(200)
  await saveCanvas('.mw-world', 'meadow-55')
  await page.keyboard.down('d')
  await page.waitForSelector('.mw-card')
  await page.keyboard.up('d')
  await page.keyboard.press('1')
  await page.waitForTimeout(300)
  await saveCanvas('.mw-world', 'antlers-55')
})
