// Black-box release check. Real game inputs only, in a disposable browser
// profile. The optional standard controller is simulated in the selector only.
import assert from 'node:assert/strict'
import { copyFile, mkdtemp, readFile, rmdir, unlink } from 'node:fs/promises'
import { basename, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { captures, inBrowser, local, release, root } from './chromium.mjs'

const titles = ['Chimefall', 'Moltwood', 'Lowbeam']
const requested = process.argv.slice(2)
const want = title => !requested.length || requested.includes(title.toLowerCase())
const names = titles.map(title => title + '.html')
for (const [i, name] of names.entries()) {
  const built = await readFile(join(release, name))
  const source = await readFile(join(root, titles[i].toLowerCase() + '.local', name))
  assert.ok(built.equals(source), 'Rebuild before verifying ' + name)
}
console.log('All three production files are byte-identical.')

// Verify portability in a fresh directory containing spaces and a literal #.
// Remove only files made by this run. No recursive removal or shared profile.
const relocated = await mkdtemp(join(release, 'QA # '))
const staged = []
const errors = []
try {
  for (const file of ['index.html', ...names]) {
    const dest = join(relocated, file)
    await copyFile(join(release, file), dest)
    staged.push(dest)
  }
  await inBrowser(async browser => {
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
    page.setDefaultTimeout(12000)
    page.on('pageerror', error => {
      if (!errors.includes(error.message)) { console.error(error.message); errors.push(error.message) }
    })
    page.on('console', msg => {
      if (msg.type() === 'error') { console.error(msg.text().slice(0, 160)); errors.push(msg.text().slice(0, 160)) }
    })
    page.on('request', request => {
      if (!/^(?:file|data|blob|about):/.test(request.url())) errors.push(request.url().slice(0, 200))
    })
    await page.route(/^https?:/, route => route.abort())
    await page.addInitScript(() => {
      // Count play calls while fully preserving media behaviour.
      const play = HTMLMediaElement.prototype.play
      window.mediaStarts = 0
      HTMLMediaElement.prototype.play = function (...args) {
        window.mediaStarts++
        return play.apply(this, args)
      }
    })
    await page.goto(local(join(relocated, 'index.html')))
    await page.evaluate(() => document.fonts.ready)
    const key = name => page.keyboard.press(name)
    const active = () => page.evaluate(() => document.activeElement.id || document.activeElement.tagName)
    const shot = async name => {
      await page.screenshot({ path: join(captures, name + '.png') })
    }
    const save = (game, id) => game.evaluate(k => JSON.parse(localStorage.getItem(k)), id)
    const ready = async (i, selector) => {
      await page.waitForSelector('iframe.ready', { timeout: 35000 })
      assert.equal(page.frames().length, 2)
      assert.equal(await page.locator('video').count(), 0, 'Preview unloaded before play')
      const game = page.frames()[1]
      assert.equal(basename(fileURLToPath(game.url())), names[i])
      await game.waitForSelector(selector, { timeout: 30000 })
      assert.equal(await active(), 'IFRAME')
      assert.ok(await page.evaluate(() =>
        !window.dispatchEvent(new Event('beforeunload', { cancelable: true }))), 'Close guard active')
      if (i === 2) assert.ok(await game.evaluate(() => !!navigator.getGamepads()), 'Controller permission')
      assert.equal(await game.evaluate(() => window.mediaStarts), 0, 'No autoplay in ' + titles[i])
      return game
    }
    const menu = async i => {
      await page.waitForSelector('#selection')
      assert.equal(page.frames().length, 1, 'Previous frame removed')
      assert.equal(await page.locator('video').count(), 0, 'Returning to the menu keeps the still')
      assert.equal(await page.evaluate(() => document.activeElement.dataset.title), titles[i])
      assert.equal(await page.title(), 'Three Nights')
      assert.ok(await page.evaluate(() =>
        window.dispatchEvent(new Event('beforeunload', { cancelable: true }))), 'Close guard released')
    }
    const confirm = async () => {
      await page.waitForSelector('#exit[open]')
      assert.equal(await active(), 'stay')
    }
    const leave = async i => {
      await page.click('#back')
      await confirm()
      await page.click('#leave')
      await menu(i)
    }
    const select = async i => {
      assert.equal(await page.locator('[data-current]').getAttribute('data-title'), titles[i])
    }
    assert.equal(page.frames().length, 1)
    assert.equal(await page.evaluate(() => window.mediaStarts), 0)
    await page.mouse.move(200, 410)
    await page.mouse.move(1080, 410)
    await select(2)
    await key('Home')
    await key('ArrowRight')
    await select(1)
    await key('ArrowLeft')
    await select(0)
    if (want('Chimefall')) {
      await key('Enter')
      let game = await ready(0, '.cf-world')
      await page.keyboard.down('Space')
      await game.waitForSelector('.cf-peal:visible')
      await page.waitForTimeout(1400)
      await page.keyboard.up('Space')
      await page.keyboard.down('s')
      await game.waitForFunction(() => parseFloat(document.querySelector('.cf-total').textContent) > 0)
      await page.keyboard.up('s')
      await shot('play-chimefall')
      for (let n = 0; n < 20 && await active() !== 'back'; ++n) {
        await key('Shift+Tab')
        if (await active() === 'IFRAME') {
          const focused = await game.evaluate(() => {
            const el = document.activeElement
            return [el.className, el.matches(':focus-visible'), getComputedStyle(el).outlineStyle]
          })
          console.log('Tab stop', ...focused)
          assert.ok(focused[1] && focused[2] !== 'none', 'Visible game focus')
        }
      }
      assert.equal(await active(), 'back', 'Reverse-tab from game reaches return control')
      await key('Enter')
      await confirm()
      await shot('return-chimefall')
      await key('Escape')
      assert.equal(await active(), 'IFRAME')
      await key('Escape')
      await game.waitForSelector('.cf-modal[open]')
      await key('Escape')
      await page.evaluate(() => history.back())
      await confirm()
      await key('ArrowRight')
      await key('Enter')
      await menu(0)
      await key('1')
      game = await ready(0, '.cf-world')
      const foundry = await save(game, 'chimefall.v1')
      assert.ok(foundry?.strikes > 0 && foundry?.total > 0, 'Immediate exit persisted the foundry')
      await leave(0)
      console.log('Chimefall rang, swept and restored', foundry.strikes, 'strikes and', foundry.total, 'gold.')
    }
    if (want('Moltwood')) {
      await page.locator('.moltwood').click()
      let game = await ready(1, '.mw-world')
      await page.keyboard.down('d')
      await game.waitForSelector('.mw-card')
      await page.keyboard.up('d')
      await key('1')
      await game.waitForSelector('.mw-card', { state: 'hidden' })
      await key('Space')
      await page.waitForTimeout(150)
      await shot('play-moltwood')
      await key('Escape')
      await game.waitForSelector('.mw-pause-page')
      const journal = await save(game, 'moltwood:fieldbook:1')
      assert.ok(journal.known.length > 0)
      await page.evaluate(() => history.back())
      await confirm()
      await page.click('#stay')
      assert.equal(page.frames()[1], game)
      await leave(1)
      await key('2')
      game = await ready(1, '.mw-world')
      assert.deepEqual((await save(game, 'moltwood:fieldbook:1')).known, journal.known)
      await leave(1)
      console.log('Moltwood moved, molted, pounced, paused and retained', journal.known)
    }
    if (want('Lowbeam')) {
      await key('3')
      let game = await ready(2, '.lb-home')
      await game.click('[data-act="cruise"]')
      await game.waitForSelector('.lb-game[data-screen="drive"]')
      await page.keyboard.down('w')
      // A machine under load can spend several seconds in the first GPU frame.
      // Wait for rendered frames as well as wall time before checking motion.
      await game.evaluate(() => new Promise(resolve => {
        const start = performance.now()
        let frames = 0
        function tick(t) {
          if (++frames >= 16 && t - start > 1600) resolve()
          else requestAnimationFrame(tick)
        }
        requestAnimationFrame(tick)
      }))
      await page.keyboard.up('w')
      await shot('play-lowbeam')
      await key('c')
      await key('Escape')
      await game.waitForSelector('.lb-game[data-screen="pause"]')
      await game.click('[data-act="bank"]')
      await game.waitForSelector('.lb-game[data-screen="result"]')
      const port = await save(game, 'lowbeam/port/1')
      assert.ok(port?.prefs.cam > 0, 'Lowbeam camera changed and saved')
      assert.ok(port?.tune.travelled > 0, 'Lowbeam banked real distance')
      await leave(2)
      await key('Enter')
      game = await ready(2, '.lb-home')
      const restored = await save(game, 'lowbeam/port/1')
      assert.equal(restored.prefs.cam, port.prefs.cam)
      assert.equal(restored.tune.travelled, port.tune.travelled)
      await leave(2)
      console.log('Lowbeam accelerated, switched camera, paused and restored', port.tune.travelled, 'metres.')
    }
    if (want('controller')) {
      await key('Home')
      await page.evaluate(() => {
        // Model standard browser Gamepad samples only in the selector.
        const pad = { connected: true, axes: [0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false })) }
        Object.defineProperty(navigator, 'getGamepads', { configurable: true, value: () => [pad] })
        window.dispatchEvent(new Event('gamepadconnected'))
      })
      const buttons = (button = -1, axis = 0) => page.evaluate(async ([index, x]) => {
        const pad = navigator.getGamepads()[0]
        pad.buttons.forEach((b, i) => { b.pressed = index === i })
        pad.axes[0] = x
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
      }, [button, axis])
      await buttons(14)
      await buttons()
      await select(2)
      await buttons(-1, 1)
      await buttons()
      await select(0)
      await buttons(15)
      await buttons()
      await select(1)
      await page.waitForTimeout(380)
      await shot('controller')
      await buttons(0)
      assert.equal(page.frames().length, 1, 'Launch is gated by release')
      await buttons()
      const game = await ready(1, '.mw-world')
      await buttons(8)
      await page.waitForSelector('#hold')
      await buttons()
      await page.waitForSelector('#hold', { state: 'hidden' })
      assert.equal(page.frames()[1], game, 'Short View press cancelled')
      await buttons(8)
      await menu(1)
      await buttons()
      await page.evaluate(() => { delete navigator.getGamepads })
      console.log('Simulated D-pad, stick, A, cancel and hold-to-return all passed.')
    }
    await page.close()
    if (want('touch')) {
      const phone = await browser.newPage({
        hasTouch: true, isMobile: true, deviceScaleFactor: 1, viewport: { width: 390, height: 844 },
      })
      phone.setDefaultTimeout(12000)
      phone.on('pageerror', error => errors.push(error.message))
      await phone.route(/^https?:/, route => { errors.push(route.request().url()); return route.abort() })
      await phone.goto(local(join(relocated, 'index.html')))
      assert.equal(await phone.locator('html').getAttribute('data-input'), 'touch')
      await phone.locator('.chimefall').tap()
      assert.equal(await phone.locator('video').count(), 0, 'Touch goes straight to the game')
      const game = phone.frameLocator('iframe')
      await game.locator('.cf-bell').tap()
      await game.locator('.cf-peal').waitFor()
      await phone.waitForTimeout(220)
      await phone.screenshot({ path: join(captures, 'touch-play.png') })
      await phone.locator('#back').tap()
      await phone.screenshot({ path: join(captures, 'touch-return.png') })
      await phone.locator('#stay').tap()
      assert.equal(phone.frames().length, 2)
      await phone.setViewportSize({ width: 568, height: 320 })
      await phone.waitForTimeout(160)
      await phone.screenshot({ path: join(captures, 'touch-landscape.png') })
      await phone.locator('#back').tap()
      await phone.locator('#leave').tap()
      await phone.locator('#selection').waitFor()
      await phone.locator('.moltwood').tap()
      await game.locator('.mw-world').waitFor()
      await game.locator('.mw-pause').tap()
      await game.locator('.mw-pause-page').waitFor()
      await phone.locator('#back').tap()
      await phone.locator('#leave').tap()
      await phone.locator('#selection').waitFor()
      assert.equal(phone.frames().length, 1)
      await phone.reload()
      assert.equal(await phone.locator('[data-current]').getAttribute('data-title'), 'Moltwood')
      console.log('Touch launches, portrait and landscape play, safe return and last choice passed.')
    }
    assert.deepEqual(errors, [])
    console.log('No script errors or external requests. All checks passed.')
  })
} finally {
  for (const target of staged) await unlink(target)
  await rmdir(relocated)
}
