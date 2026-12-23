#!/usr/bin/env node
// Validates the real room files (ENGINE.md 6.2): WORLD.md 4.3 rules 1 to 10 with RULINGS R2 and
// R5(b), and the engine rules E1 to E6. Prints the report of WORLD.md 5.5.
//   node tools/ecosystem-world/validate-rooms.mjs [--strict] [--quiet]
//     --strict  a machine prop with no registered painter is an error (E4), not a warning
//     --quiet   print only the last line and the errors
//     --rooms DIR  read the room files from DIR instead of world/rooms (to check a draft set)
//     --fall-width  (kept for old scripts) falls and jumps take the level body's width; on by default
// Exit code 0 when there are no errors, 1 otherwise. Owner: world data (assignment 2).
//
// It reads world/world.layout and world/rooms/*.room with fs, and injects what validate.ts may not
// import itself: the machine painters' kinds (E4) and water/tide.ts `fillWorld` (E1, E2), each
// only once its file is no longer a foundation stub.
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, '..', '..');
const GAME = join(ROOT, 'src', 'prototypes', 'ebblight');
const args = process.argv.slice(2);
const strict = args.includes('--strict');
const quiet = args.includes('--quiet');

// The TypeScript loader, unless the caller already gave it with --import.
if (!process.execArgv.some((a) => a.includes('ts-loader'))) await import(pathToFileURL(join(HERE, 'lib', 'ts-loader.mjs')).href);

const isStub = (file) => existsSync(file) && readFileSync(file, 'utf8').startsWith('// STUB(foundation)');
const mod = (rel) => import(pathToFileURL(join(GAME, rel)).href);

const { parseWorldReport } = await mod('world/roomfile.ts');
const { validate, setWalkFallWidth } = await mod('world/validate.ts');
if (args.includes('--fall-width')) setWalkFallWidth(true);

const rooms = {};
const roomsAt = args.indexOf('--rooms');
const roomDir = roomsAt >= 0 && args[roomsAt + 1] ? args[roomsAt + 1] : join(GAME, 'world', 'rooms');
if (existsSync(roomDir)) for (const f of readdirSync(roomDir).sort()) if (f.endsWith('.room')) rooms[f.slice(0, -5)] = readFileSync(join(roomDir, f), 'utf8');
const parsed = parseWorldReport({ map: readFileSync(join(GAME, 'world', 'world.layout'), 'utf8'), rooms });

let machineKinds = null;
const machinesFile = join(GAME, 'bake', 'machines', 'index.ts');
if (!isStub(machinesFile)) {
  try { machineKinds = (await mod('bake/machines/index.ts')).MACHINES.map((m) => m.kind); }
  catch (e) { console.error(`validate-rooms: could not load the machine painters: ${e.message}`); }
}
let fillWorld = null;
const tideFile = join(GAME, 'water', 'tide.ts');
if (!isStub(tideFile)) {
  try { fillWorld = (await mod('water/tide.ts')).fillWorld ?? null; }
  catch (e) { console.error(`validate-rooms: could not load water/tide.ts: ${e.message}`); }
}

const report = validate(parsed.def, { parseErrors: parsed.errors, machineKinds, fillWorld, strict });
if (quiet) {
  for (const e of report.errors) console.log(`  error: ${e}`);
  console.log(report.text.split('\n').pop());
} else {
  console.log(report.text);
}
process.exit(report.ok ? 0 : 1);
