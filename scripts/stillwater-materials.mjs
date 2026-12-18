// Only game-ready WebPs enter the encrypted pack. Never put the key in
// a VITE_ variable, a command argument, or a generated game asset.
import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { brotliCompressSync, brotliDecompressSync } from 'node:zlib';
import { execFileSync } from 'node:child_process';
import assert from 'node:assert/strict';

const root = 'src/prototypes/stillwater/scans/game';
const archive = 'scripts/stillwater-materials.enc';
const files = ['crack/seznlkg_mask.webp'];
for (const [surface, id] of Object.entries({
  marble: 'skcxcfhc',
  pool: 'uekiacwew',
  oak: 'tiimfapv',
  sand: 'sjzkfega',
})) {
  for (const map of ['BaseColor', 'Normal', 'Roughness'])
    files.push(surface + '/' + id + '_' + map + '.webp');
}

function decode(data, key) {
  const decipher = createDecipheriv('aes-256-gcm', key, data.subarray(0, 12));
  decipher.setAuthTag(data.subarray(12, 28));
  const compressed = Buffer.concat([decipher.update(data.subarray(28)), decipher.final()]);
  const entries = JSON.parse(brotliDecompressSync(compressed));
  assert.equal(entries.length, files.length);
  return entries.map((entry, i) => {
    assert.equal(entry[0], files[i]);
    const bytes = Buffer.from(entry[1], 'base64');
    assert.equal(bytes.toString('ascii', 8, 12), 'WEBP');
    return bytes;
  });
}

if (process.argv[2] === 'pack') {
  // Generate a fresh secret for a new installation. Refuse accidental rotation.
  const secret = 'STILLWATER_MATERIAL_KEY';
  const existing = JSON.parse(execFileSync('gh', ['secret', 'list', '--json', 'name'], { encoding: 'utf8' }));
  if (existing.some((s) => s.name === secret)) throw new Error('A material key is already configured.');
  const key = randomBytes(32),
    nonce = randomBytes(12);
  const maps = files.map((name) => [name, readFileSync(join(root, name)).toString('base64')]);
  const cipher = createCipheriv('aes-256-gcm', key, nonce);
  const payload = Buffer.concat([cipher.update(brotliCompressSync(JSON.stringify(maps))), cipher.final()]);
  const data = Buffer.concat([nonce, cipher.getAuthTag(), payload]);
  const restored = decode(data, key);
  files.forEach((name, i) => assert.deepEqual(restored[i], readFileSync(join(root, name))));
  writeFileSync(archive, data, { flag: 'wx' });
  execFileSync('gh', ['secret', 'set', secret], {
    input: key.toString('hex'),
    stdio: ['pipe', 'inherit', 'inherit'],
  });
  console.log('Verified and packed ' + files.length + ' Stillwater maps.');
} else if (process.argv[2] === 'restore') {
  const key = process.env.STILLWATER_MATERIAL_KEY;
  if (!key) throw new Error('Missing Stillwater deployment secret.');
  const maps = decode(readFileSync(archive), Buffer.from(key, 'hex'));
  files.forEach((name, i) => {
    const path = join(root, name);
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, maps[i]);
  });
  console.log('Restored ' + files.length + ' Stillwater maps.');
} else {
  throw new Error('Expected pack or restore.');
}
