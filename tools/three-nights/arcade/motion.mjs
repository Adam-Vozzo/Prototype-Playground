// Verify the embedded films in the actual portable file. No game is running
// here. The separate lifecycle test exercises launch, saves and return.
import assert from 'node:assert/strict'
import { join } from 'node:path'
import { captures, inBrowser, local, release } from './chromium.mjs'

await inBrowser(async browser => {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 }, offline: true, serviceWorkers: 'block',
  })
  page.setDefaultTimeout(6500)
  const errors = []
  page.on('pageerror', e => errors.push(e.message.slice(0, 200)))
  page.on('request', r => {
    if (!/^(?:file|data|blob|about):/.test(r.url())) errors.push(r.url().slice(0, 200))
  })
  await page.addInitScript(() => {
    const play = HTMLMediaElement.prototype.play
    const players = new Set()
    window.starts = []
    HTMLMediaElement.prototype.play = function (...args) {
      players.add(this)
      window.starts.push({
        name: this.parentElement?.dataset.title, players: players.size,
        local: this.src.startsWith('data:video/'), silent: this.muted && this.defaultMuted,
        inline: this.playsInline, loop: this.loop,
      })
      if (window.blocked) return Promise.reject(new DOMException('Test playback policy', 'NotAllowedError'))
      return play.apply(this, args)
    }
  })
  await page.goto(local(join(release, 'index.html')))
  const move = (x, y = 360) => page.mouse.move(x, y)
  const key = name => page.keyboard.press(name)
  const starts = () => page.evaluate(() => window.starts.length)
  const quiet = async () => {
    await page.waitForTimeout(490)
    assert.equal(await page.locator('video,audio,iframe').count(), 0, 'Still poster, no player')
  }
  const playing = async name => {
    await page.waitForFunction(n => {
      const v = document.querySelector('.poster[data-current] .preview.playing')
      return v?.parentElement.dataset.title === n && !v.paused && v.currentTime >= .25
    }, name)
    const stats = await page.evaluate(() => {
      const v = document.querySelector('video')
      return [document.querySelectorAll('video').length, v.duration, v.videoWidth, v.videoHeight, v.webkitAudioDecodedByteCount]
    })
    assert.equal(stats[0], 1)
    assert.ok(stats[1] >= 4 && stats[1] <= 8 && stats[2] > 0 && stats[3] > 0)
    assert.equal(stats[4], 0)
  }

  await quiet()
  await page.locator('.moltwood').hover()
  await playing('Moltwood')
  await page.reload()
  await quiet()
  assert.equal(await starts(), 0, 'A parked cursor after reopening is not a new hover')
  await move(40, 14)
  for (const x of [230, 720, 1220]) await move(x)
  await move(32, 14)
  await quiet()
  assert.equal(await starts(), 0, 'No idle playback or fly-by previews')

  await move(238)
  await playing('Chimefall')
  await move(720)
  assert.ok(await page.evaluate(() => document.querySelector('video')?.paused ?? true), 'Previous film stopped')
  await playing('Moltwood')
  await move(60, 12)
  await quiet()

  await key('Tab')
  await playing('Chimefall')
  await key('End')
  await playing('Lowbeam')
  await page.evaluate(() => window.dispatchEvent(new Event('blur')))
  await quiet()
  await key('Home')
  await page.evaluate(() => window.dispatchEvent(new Event('pagehide')))
  await quiet()
  assert.equal(await starts(), 4, 'Page exit also cancels the pending dwell')

  await key('ArrowRight')
  await playing('Moltwood')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await key('ArrowRight')
  await move(245)
  await quiet()
  assert.equal(await starts(), 5, 'Changing the motion preference stops and suppresses films')
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await quiet()
  await move(32, 17)

  // Supply standard browser samples. Connecting alone must not select a game.
  await page.evaluate(() => {
    const pad = { connected: true, axes: [0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false })) }
    Object.defineProperty(navigator, 'getGamepads', { configurable: true, value: () => [pad] })
    window.dispatchEvent(new Event('gamepadconnected'))
  })
  await quiet()
  await page.evaluate(async () => {
    const right = navigator.getGamepads()[0].buttons[15]
    right.pressed = true
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
    right.pressed = false
  })
  await playing('Moltwood')
  await page.evaluate(() => {
    delete navigator.getGamepads
    Object.defineProperty(document, 'hidden', { configurable: true, value: true })
    document.dispatchEvent(new Event('visibilitychange'))
    delete document.hidden
    document.dispatchEvent(new Event('visibilitychange'))
  })
  await quiet()
  await page.setViewportSize({ width: 390, height: 844 })
  await key('End')
  await playing('Lowbeam')
  await page.screenshot({ path: join(captures, 'motion-phone.png') })
  // Seek near the end to check the real ended event and dissolve.
  await page.evaluate(() => {
    const v = document.querySelector('video')
    v.currentTime = v.duration - .12
  })
  await page.waitForSelector('video', { state: 'detached' })
  await quiet()
  const log = await page.evaluate(() => window.starts)
  assert.equal(log.length, 7)
  for (const { players, local, silent, inline, loop } of log) {
    assert.equal(players, 1)
    assert.ok(local && silent && inline && !loop)
  }
  await page.evaluate(() => { window.blocked = true })
  await key('Home')
  await quiet()
  assert.equal(await starts(), 8, 'Blocked play falls back once, without retrying')
  assert.equal(await page.evaluate(() => document.activeElement.dataset.title), 'Chimefall')
  assert.deepEqual(errors, [])
  console.log('One silent embedded player. Hover, Tab, arrows, gamepad, blur, page exit, reduced motion, visibility, completion and fallback passed.')
})
