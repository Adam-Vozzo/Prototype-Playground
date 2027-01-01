import { mkdir } from 'node:fs/promises'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright'
import { captures, root } from './paths.mjs'

export { captures, root, release } from './paths.mjs'
export const local = file => pathToFileURL(resolve(root, file)).href

// Use a fresh disposable browser profile. Never touch real players' saves.
export async function inBrowser(run) {
  await mkdir(captures, { recursive: true })
  const browser = await chromium.launch({
    channel: 'chromium', headless: true,
    args: ['--mute-audio', '--disable-background-networking', '--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=d3d11'],
  })
  try { await run(browser) }
  finally { await browser.close() }
}
