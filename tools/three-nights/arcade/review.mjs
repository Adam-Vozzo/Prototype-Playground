// Capture the actual on-disk release; never serve the source files.
import assert from 'node:assert/strict'
import { join } from 'node:path'
import { captures, inBrowser, local, release } from './chromium.mjs'

const views = [
  [1440, 900], [1280, 720], [390, 844], [320, 568], [844, 390],
  [568, 320], [1024, 768], [768, 1024], [1920, 1080], [2560, 1080],
  [360, 740], [430, 932], [375, 667], [640, 480], [720, 720], [812, 375],
]
const prefix = process.argv[2] ?? 'menu'
const sizes = process.argv.slice(3).map(Number)
const errors = []
await inBrowser(async browser => {
  const page = await browser.newPage()
  page.on('pageerror', e => errors.push(e.message))
  await page.goto(local(join(release, 'index.html')))
  await page.evaluate(() => document.fonts.ready)
  for (const [width, height] of views) {
    if (sizes.length && !sizes.includes(width)) continue
    await page.setViewportSize({ width, height })
    const problems = await page.evaluate(async touch => {
      document.documentElement.dataset.input = touch ? 'touch' : 'keyboard'
      // Let <picture> switch between the portrait and landscape camera first.
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
      await Promise.all([...document.images].map(image => image.decode()))
      const bugs = []
      if (document.body.scrollWidth > innerWidth || document.body.scrollHeight > innerHeight) bugs.push('viewport overflow')
      for (const item of document.querySelectorAll('.poster')) {
        const rect = item.getBoundingClientRect()
        const [logo, hook, play] = ['.title img', '.hook', '.play'].map(s => item.querySelector(s).getBoundingClientRect())
        const label = item.dataset.title
        if (logo.bottom > hook.top + 1 || hook.bottom > play.top) bugs.push(label + ' overlap')
        for (const part of [logo, hook, play]) {
          if (part.top < rect.top || part.left < rect.left || part.bottom > rect.bottom || part.right > rect.right)
            bugs.push(label + ' cropped')
        }
        if (document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2).closest('.poster') !== item)
          bugs.push(label + ' target')
        if (!matchMedia('(max-aspect-ratio: 6/5)').matches && label === 'Moltwood') {
          const image = item.querySelector('.scene').getBoundingClientRect()
          const scale = image.width / 502
          if (image.y + 40 * scale < rect.top || image.x + 204 * scale < rect.left)
            bugs.push('Moltwood snail cropped')
        }
      }
      return bugs
    }, width <= 844)
    errors.push(...problems.map(msg => width + ' × ' + height + ' ' + msg))
    await page.screenshot({ path: join(captures, prefix + '-' + width + '.png') })
  }
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.keyboard.press('ArrowRight')
  const longest = await page.evaluate(() =>
    Math.max(0, ...document.getAnimations().map(effect => effect.effect.getComputedTiming().endTime)))
  assert.ok(longest <= 350, 'Selection motion is brief')
  await page.waitForFunction(() => !document.getAnimations().length, undefined, { timeout: 3500 })
  await page.screenshot({ path: join(captures, prefix + '-focus.png') })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.keyboard.press('ArrowRight')
  assert.equal(await page.evaluate(() => document.getAnimations().length), 0, 'Reduced motion')
  for (const [width, height] of [[320, 568], [390, 844], [1280, 720]]) {
    if (sizes.length && !sizes.includes(width)) continue
    await page.setViewportSize({ width, height })
    const clipped = await page.evaluate(touch => {
      document.documentElement.dataset.input = touch ? 'touch' : 'keyboard'
      document.documentElement.style.fontSize = '200%'
      const problems = []
      for (const item of document.querySelectorAll('.poster')) {
        const panel = item.getBoundingClientRect()
        for (const el of item.querySelectorAll('.hook,.title img,.play')) {
          const rect = el.getBoundingClientRect()
          if (rect.top < panel.top || rect.left < panel.left ||
              rect.right > panel.right || rect.bottom > panel.bottom)
            problems.push(item.dataset.title + ' ' + el.className + ' clipped at 200%')
        }
      }
      return problems
    }, width < 800)
    errors.push(...clipped.map(msg => width + ' × ' + height + ' ' + msg))
    if (width === 320) await page.screenshot({ path: join(captures, prefix + '-large-text.png'), fullPage: true })
  }
  assert.deepEqual(errors, [])
  console.log('No image, viewport, hit area, focus motion or text overlap issues.')
})
