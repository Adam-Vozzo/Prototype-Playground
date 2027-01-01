// Photos stay in the private comparison library. No network access unless
// --fetch is supplied with a single filename from the reviewed catalogue.
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const library = fileURLToPath(new URL('../../../../three-nights.local/reference/ridge/', import.meta.url))
const catalogue = JSON.parse(readFileSync(new URL('ridge.json', import.meta.url), 'utf8'))
const fields = ['file', 'publisher', 'topic', 'label', 'seen', 'ask', 'source', 'page']
const [mode = '--check', name, extra] = process.argv.slice(2)
if (mode === '--fetch' ? !name || extra : !['--check', '--write'].includes(mode) || name) {
  throw Error('Use --check, --write, or --fetch <filename>')
}

const files = new Set()
const hashes = new Set()
for (const row of catalogue) {
  const { file, ask, sha256, width, height } = row
  if (!fields.every(f => typeof row[f] === 'string' && row[f].trim()) ||
      !/^ridge-[a-z0-9-]+\.(jpg|png|webp)$/.test(file) || files.has(file) ||
      !/^[a-f0-9]{64}$/.test(sha256) || hashes.has(sha256) || !ask.endsWith('?') ||
      ![width, height].every(n => Number.isSafeInteger(n) && n > 0) ||
      ![row.source, row.page].every(u => new URL(u).protocol === 'https:')) {
    throw Error('Invalid or duplicate ridge study ' + file)
  }
  files.add(file)
  hashes.add(sha256)
}

function verify(row, bytes) {
  if (createHash('sha256').update(bytes).digest('hex') !== row.sha256) {
    throw Error('Review changed photograph ' + row.file + ' at ' + row.page)
  }
}

async function restore(file) {
  const row = catalogue.find(item => item.file === file)
  if (!row) throw Error('Unknown ridge photograph ' + file)
  const path = join(library, file)
  if (existsSync(path)) {
    verify(row, readFileSync(path))
    console.log(file, 'already verified')
    return
  }
  const response = await fetch(row.source, {
    signal: AbortSignal.timeout(12000),
    redirect: 'error',
    headers: { Referer: row.page },
  })
  if (!response.ok) throw Error('Unavailable photograph ' + row.source + ' (' + response.status + ')')
  const bytes = Buffer.from(await response.arrayBuffer())
  verify(row, bytes)
  mkdirSync(library, { recursive: true })
  writeFileSync(path, bytes, { flag: 'wx' })
  console.log('Verified and restored', file)
}

if (mode === '--fetch') {
  await restore(name)
} else {
  const rows = catalogue.map(row => {
    verify(row, readFileSync(join(library, row.file)))
    return Object.fromEntries(fields.map(field => [field, row[field]]))
  })
  const manifest = join(library, 'sources.json')
  const expected = JSON.stringify(rows, null, 2) + '\n'
  if (mode === '--write') writeFileSync(manifest, expected)
  if (readFileSync(manifest, 'utf8') !== expected) throw Error('Outdated manifest ' + manifest)
  console.log('Verified', rows.length, 'ridge photographs and their credits')
}
