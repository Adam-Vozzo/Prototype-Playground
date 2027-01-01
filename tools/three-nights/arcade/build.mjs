// Run from anywhere. The public folder contains just four self-contained files.
import { readFile, writeFile, mkdir, rename, rm } from 'node:fs/promises'
import { basename, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { root, release as out } from './paths.mjs'

const here = fileURLToPath(new URL('.', import.meta.url))
const games = ['Chimefall', 'Moltwood', 'Lowbeam']
const read = name => readFile(resolve(here, name), 'utf8')
const fontDir = join(root, 'src/prototypes/moltwood')
const data = async (name, type) =>
  'data:' + type + ';base64,' + (await readFile(resolve(here, name))).toString('base64')

// Inline non-game assets, including fonts, to avoid file-origin font restrictions.
let index = await read('index.html')
const css = (await read('style.css'))
  .replace('NUNITO_WOFF2', await data(join(fontDir, 'nunito.woff2'), 'font/woff2'))
const licence = await read(join(fontDir, 'nunito-LICENSE.txt'))
index = index.replace('<style></style>', () => '<style>\n' + css + '</style>')
  .replace('<!-- LICENCE -->', () => '<script type="text/plain" id="nunito-licence">\n' + licence + '\n</script>')
for (const name of ['moon.svg', 'three-nights.svg', 'chimefall.svg', 'moltwood.svg', 'lowbeam.svg', 'peal.webp', 'meadow.webp', 'deck.webp', 'quay.webp']) {
  const type = name.endsWith('.svg') ? 'svg+xml' : 'webp'
  index = index.replaceAll('art/' + name, await data('art/' + name, 'image/' + type))
}
for (const name of ['peal.mp4', 'meadow.mp4', 'deck.mp4']) {
  index = index.replace('art/' + name, await data('art/' + name, 'video/mp4'))
}
const code = await read('arcade.js')
index = index.replace('<script src="arcade.js"></script>', () => '<script>\n' + code + '</script>')

// Stage everything before replacing an existing set. Reject a truncated input
// if a production build is being rewritten at this very moment.
const files = new Map()
for (const name of games) {
  const file = name + '.html'
  const game = await readFile(join(root, name.toLowerCase() + '.local', file))
  if (!/<!doctype html>/i.test(game.subarray(0, 100).toString()) ||
      !/<\/html>\s*$/i.test(game.subarray(-120).toString()))
    throw new Error(file + ' is incomplete. Let its production build finish first.')
  files.set(file, game)
}
files.set('index.html', Buffer.from(index))
await mkdir(out, { recursive: true })
const staged = []
try {
  for (const [file, content] of files) {
    const dest = join(out, file)
    const temp = dest + '.' + process.pid + '.tmp'
    await writeFile(temp, content, { flag: 'wx' })
    staged.push({ temp, dest })
  }
  for (const { temp, dest } of staged) {
    await rename(temp, dest)
    console.log(basename(dest), files.get(basename(dest)).length, 'bytes')
  }
} finally {
  for (const { temp } of staged) await rm(temp, { force: true })
}
console.log('Open', join(out, 'index.html'))
