// Loads the sim (TypeScript, no three.js or DOM) into Node, for the headless tests.
import { rolldown } from 'rolldown';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const src = fileURLToPath(new URL('../../src/prototypes/midnight-wash/', import.meta.url));
export async function load() {
  const dir = mkdtempSync(join(tmpdir(), 'mw-sim-')); mkdirSync(dir, { recursive: true });
  const entry = join(dir, 'entry.ts');
  writeFileSync(entry, ['sim/sim', 'sim/car', 'sim/driver', 'sim/mods', 'sim/road', 'sim/traffic', 'core/leg', 'core/loose', 'core/rng', 'core/weather'].map((f) => `export * from ${JSON.stringify(join(src, f))};`).join('\n') + `\nexport { CAR_STATS } from ${JSON.stringify(join(src, 'run/save'))};`);
  const bundle = await rolldown({ input: entry, logLevel: 'silent', external: (id) => { if (/^three|lib\/dom/.test(id)) throw new Error(`the sim must not import ${id}`); return false; } });
  const file = join(dir, 'sim.mjs'); await bundle.write({ file, format: 'esm' });
  return import(pathToFileURL(file).href);
}

const LOOK = { bayshore: [3, false, 0.4, 3200], inner: [2, false, 0.6, 2600], touge: [2, true, 0.7, 2000], coast: [2, true, 0.5, 2600] };
export const PLACES = Object.keys(LOOK);
export const leg = (id, seed, place, kind = 'cruise', over = {}) => { const [lanes, twoWay, twist, length] = LOOK[place]; return { id, seed, place, kind, clock: 120, length, lanes, twoWay, twist, sign: ['', ''], tunnels: [], weather: { rain: 0, wet: 0.35, fog: 0 }, ...over }; };
