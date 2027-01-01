// Offline by default. These two catalogues and their local photos belong to
// the private comparison library only. See README.md for a cold restore.
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'

const here = fileURLToPath(new URL('.', import.meta.url))
const root = fileURLToPath(new URL('../../../../three-nights.local/reference/studies/', import.meta.url))
const fields = ['file', 'publisher', 'topic', 'label', 'seen', 'ask', 'source', 'page']
const games = ['chimefall', 'moltwood']
const [mode = '--check', game, name, extra] = process.argv.slice(2)
if (mode === '--fetch' ? (!games.includes(game) || !name || extra) :
    (!['--check', '--write'].includes(mode) || game)) {
  throw Error('Use --check, --write, or --fetch <chimefall|moltwood> <filename>')
}

function catalogue(slug) {
  const rows = JSON.parse(readFileSync(join(here, slug + '.json'), 'utf8'))
  const files = new Set()
  for (const row of rows) {
    const { file, ask, source, page, sha256 } = row
    if (!fields.every(k => typeof row[k] === 'string' && row[k].trim()) ||
        !/^[a-z0-9-]+\.(jpg|png|webp)$/.test(file) || files.has(file) ||
        !/^[a-f0-9]{64}$/.test(sha256) || !ask.endsWith('?') ||
        ![source, page].every(s => new URL(s).protocol === 'https:')) {
      throw Error('Invalid study in ' + slug + ' at ' + file)
    }
    files.add(file)
  }
  return rows
}

function verify(row, data) {
  const digest = createHash('sha256').update(data).digest('hex')
  if (digest !== row.sha256) {
    throw Error(row.file + ' differs from the reviewed photograph. Check ' + row.page)
  }
}

// A single named photo per invocation keeps the shared workstation available.
// Never replace an existing file or install unreviewed content from a changed URL.
async function fetchOne(slug, file) {
  const row = catalogue(slug).find(entry => entry.file === file)
  if (!row) throw Error('Unknown photograph for ' + slug + ' ' + file)
  const directory = join(root, slug)
  const path = join(directory, file)
  if (existsSync(path)) {
    verify(row, readFileSync(path))
    console.log(file, 'already verified')
    return
  }
  const response = await fetch(row.source, { signal: AbortSignal.timeout(8000), redirect: 'error' })
  if (!response.ok || !/^image\/(jpeg|png|webp)\b/i.test(response.headers.get('content-type') || '')) {
    throw Error('Unavailable photograph ' + row.source + ' (' + response.status + ')')
  }
  const data = Buffer.from(await response.arrayBuffer())
  verify(row, data)
  mkdirSync(directory, { recursive: true })
  writeFileSync(path, data, { flag: 'wx' })
  console.log('Verified and saved', file)
}

function manifest(slug) {
  const folder = join(root, slug)
  const rows = catalogue(slug).map(row => {
    verify(row, readFileSync(join(folder, row.file)))
    // Keep checksums in the source catalogue, outside the viewer's eight fields.
    return Object.fromEntries(fields.map(k => [k, row[k]]))
  })
  return { slug, path: join(folder, 'sources.json'), body: JSON.stringify(rows, null, 2) + '\n', count: rows.length }
}

if (mode === '--fetch') {
  await fetchOne(game, name)
} else {
  // Verify both sets before writing either index.
  for (const { slug, path, body, count } of games.map(manifest)) {
    if (mode === '--write') writeFileSync(path, body)
    if (readFileSync(path, 'utf8') !== body) throw Error('Outdated manifest ' + path)
    console.log(slug, count, 'photographs and credits verified')
  }
}
