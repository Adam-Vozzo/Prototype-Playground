#!/usr/bin/env node
// Ebblight sim lint (ENGINE.md 1 and 5.1; RULINGS R13). Two checks.
//
// 1. Node marks. Every Node-marked file must run in Node and stay deterministic, so it may not use:
//   Math.random, Date, performance, DOM globals (window, document, navigator, localStorage,
//   sessionStorage, requestAnimationFrame, cancelAnimationFrame, setTimeout, setInterval,
//   WebGL*, OffscreenCanvas, Image, fetch), globalThis in any form (R13: no debug globals in the
//   sim; debug orders reach animals through the debug API), import.meta, `?raw` imports,
//   non-erasable TypeScript (enum, namespace / module blocks, constructor parameter
//   properties), and relative imports of files that are not Node-marked.
//   Type-only imports are not followed by this check.
//
// 2. Owners (ENGINE.md section 1's import rule), on every .ts file of the game, Node-marked or not:
//   across owners a file imports only contracts.ts, core/rng.ts, core/shapes.ts and kit/*; a
//   machine painter may also import bake/materials.ts. Type-only imports count: a type another
//   owner needs belongs in contracts.ts. The composition roots (index.ts, core/sim.ts,
//   core/game.ts, core/bakery.ts) wire factories together and are exempt. Every file must have
//   an owner in OWNERS below; a new file with none fails.
//
// Comments and string literals are ignored.
// Usage: node tools/ecosystem-world/lint-sim.mjs [--verbose] [--game DIR]
//   --game DIR   lint a copy of src/prototypes/ebblight somewhere else (for testing this tool)
// Exit code 0 when clean, 1 when a rule is broken.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, normalize, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..', '..'));
const gameArg = process.argv.indexOf('--game');
const GAME = gameArg >= 0 && process.argv[gameArg + 1] ? normalize(process.argv[gameArg + 1]) : join(ROOT, 'src', 'prototypes', 'ebblight');
const verbose = process.argv.includes('--verbose');

// The Node-marked files of ENGINE.md section 1 (the module map's Node column), kept here once.
// A trailing '/*.ts' means every .ts file in that folder.
const NODE_FILES = [
  'contracts.ts',
  'core/rng.ts', 'core/shapes.ts', 'core/clock.ts', 'core/events.ts', 'core/sim.ts', 'core/bakery.ts',
  'world/roomfile.ts', 'world/validate.ts', 'world/grid.ts', 'world/movers.ts',
  'bake/bake.ts', 'bake/materials.ts', 'bake/section.ts', 'bake/tidechart.ts', 'bake/farhalls.ts',
  'bake/flora.ts', 'bake/props.ts', 'bake/machines/*.ts',
  'light/lightbake.ts', 'light/lightfield.ts',
  'gfx/dynlayer.ts',
  'water/tide.ts', 'water/surface.ts',
  'kit/body.ts', 'kit/chain.ts', 'kit/ik.ts', 'kit/gait.ts', 'kit/spring.ts', 'kit/raster.ts',
  'kit/senses.ts', 'kit/brain.ts',
  'species/*.ts',
  'eco/registry.ts', 'eco/population.ts', 'eco/abstract.ts', 'eco/growth.ts', 'eco/director.ts', 'eco/nav.ts',
  'player/player.ts', 'player/rig.ts',
];

// The owner roles of ENGINE.md section 1 (the module map's Owner column), kept here once. First
// match wins. F foundation, W world, T terrain bake, M machines, L light bake, R render, H water,
// K creature kit, S species, E ecosystem, P player, U interface, D debug and capture.
const OWNERS = [
  ['bake/machines/', 'M'],
  ['bake/', 'T'],
  ['world/', 'W'],
  ['light/', 'L'],
  ['gfx/', 'R'],
  ['water/', 'H'], ['fx/particles.ts', 'H'],
  ['kit/', 'K'], ['fx/strings.ts', 'K'],
  ['species/', 'S'],
  ['eco/', 'E'],
  ['player/', 'P'],
  ['ui/', 'U'],
  ['debug/', 'D'],
  ['core/', 'F'], ['contracts.ts', 'F'], ['index.ts', 'F'], ['meta.ts', 'F'],
];
const ownerOf = (rel) => { for (const [p, o] of OWNERS) if (p.endsWith('/') ? rel.startsWith(p) : rel === p) return o; return null; };
/** Files any owner may import. */
const SHARED = (rel) => rel === 'contracts.ts' || rel === 'core/rng.ts' || rel === 'core/shapes.ts' || rel.startsWith('kit/');
/** Where factories are wired together: exempt from the owner rule. */
const ROOTS = ['index.ts', 'core/sim.ts', 'core/game.ts', 'core/bakery.ts'];

const RULES = [
  [/\bMath\s*\.\s*random\b/, 'Math.random: use a stream from core/rng.ts'],
  [/\bDate\b/, 'Date: the sim knows time only as the tick'],
  [/\bperformance\b/, 'performance: no clock reads in the sim'],
  [/\b(window|document|navigator|localStorage|sessionStorage)\b/, 'DOM global'],
  [/\bglobalThis\b/, 'globalThis: no globals in the sim (R13); a debug order comes through Sim.order and CreatureStore.order'],
  [/\b(requestAnimationFrame|cancelAnimationFrame|setTimeout|setInterval|queueMicrotask|requestIdleCallback)\b/, 'timer or frame callback'],
  [/\b(WebGL2?RenderingContext|WebGLTexture|WebGLProgram|OffscreenCanvas|ImageData|fetch)\b(?!\s*:)/, 'WebGL or browser API'],
  [/\bimport\s*\.\s*meta\b/, 'import.meta: Node runs these files without Vite'],
  [/\benum\s+[A-Za-z_$][\w$]*\s*\{/, 'enum: not erasable; use an `as const` object'],
  [/\b(namespace|module)\s+[A-Za-z_$][\w$.]*\s*\{/, 'namespace or module block: not erasable'],
  [/\bconstructor\s*\([^)]*\b(public|private|protected|readonly)\s/, 'constructor parameter property: not erasable'],
];

/** Blank out comments and string / template literals, keeping line breaks and offsets. */
function strip(src) {
  let out = '';
  let i = 0;
  const n = src.length;
  const blank = (s) => s.replace(/[^\n]/g, ' ');
  while (i < n) {
    const c = src[i], d = src[i + 1];
    if (c === '/' && d === '/') {
      const j = src.indexOf('\n', i);
      const e = j < 0 ? n : j;
      out += blank(src.slice(i, e));
      i = e;
    } else if (c === '/' && d === '*') {
      const j = src.indexOf('*/', i + 2);
      const e = j < 0 ? n : j + 2;
      out += blank(src.slice(i, e));
      i = e;
    } else if (c === '"' || c === "'" || c === '`') {
      let j = i + 1;
      while (j < n && src[j] !== c) {
        if (src[j] === '\\') j++;
        else if (c !== '`' && src[j] === '\n') break;
        j++;
      }
      out += c + blank(src.slice(i + 1, j)) + (j < n ? c : '');
      i = j + 1;
    } else {
      out += c;
      i++;
    }
  }
  return out;
}

function expand(pattern) {
  if (!pattern.endsWith('/*.ts')) return existsSync(join(GAME, pattern)) ? [pattern] : [];
  const dir = pattern.slice(0, -5);
  if (!existsSync(join(GAME, dir))) return [];
  return readdirSync(join(GAME, dir)).filter((f) => f.endsWith('.ts')).sort().map((f) => `${dir}/${f}`);
}

function isNodeFile(rel) {
  return NODE_FILES.some((p) => (p.endsWith('/*.ts') ? rel.startsWith(p.slice(0, -4)) && !rel.slice(p.length - 4).includes('/') && rel.endsWith('.ts') : p === rel));
}

if (!existsSync(GAME)) {
  console.error(`lint-sim: ${relative(ROOT, GAME)} does not exist`);
  process.exit(1);
}

const files = [...new Set(NODE_FILES.flatMap(expand))];
const missing = NODE_FILES.filter((p) => !p.endsWith('/*.ts') && !existsSync(join(GAME, p)));
const problems = [];

for (const rel of files) {
  const raw = readFileSync(join(GAME, rel), 'utf8');
  const code = strip(raw);
  const lines = code.split('\n');
  lines.forEach((line, k) => {
    for (const [re, why] of RULES) if (re.test(line)) problems.push(`${rel}:${k + 1}: ${why}\n    ${raw.split('\n')[k].trim()}`);
  });
  // Imports: value imports must resolve to Node-marked files; no ?raw.
  const importRe = /\b(import|export)\s+(type\s+)?([^'";]*?\s+from\s+)?(['"])([^'"]+)\4/g;
  for (const m of raw.matchAll(importRe)) {
    const typeOnly = !!m[2] || /^\s*type\b/.test(m[3] ?? '');
    const spec = m[5];
    const line = raw.slice(0, m.index).split('\n').length;
    if (code.slice(m.index, m.index + 6) !== m[0].slice(0, 6)) continue;   // inside a comment or string
    if (spec.includes('?')) { problems.push(`${rel}:${line}: query import '${spec}' (only index.ts reads raw files)`); continue; }
    if (!spec.startsWith('.')) { if (!typeOnly) problems.push(`${rel}:${line}: package import '${spec}' in a Node file`); continue; }
    if (typeOnly) continue;
    let target = normalize(join(dirname(rel), spec)).replace(/\\/g, '/');
    if (!target.endsWith('.ts')) target += '.ts';
    if (!isNodeFile(target)) problems.push(`${rel}:${line}: imports '${spec}', which is not a Node-marked file`);
  }
}

/* ---------- check 2: owners ---------- */

/** Every .ts file of the game, relative to it, forward slashes. */
function allTs(dir = '') {
  const out = [];
  for (const e of readdirSync(join(GAME, dir), { withFileTypes: true })) {
    const rel = dir ? `${dir}/${e.name}` : e.name;
    if (e.isDirectory()) out.push(...allTs(rel));
    else if (e.name.endsWith('.ts') && !e.name.endsWith('.d.ts')) out.push(rel);
  }
  return out.sort();
}
const all = allTs();
// static imports and re-exports (type-only ones too), and import('...')
const anyImport = /\b(?:import|export)\s+(?:type\s+)?(?:[^'";]*?\s+from\s+)?(['"])([^'"]+)\1|\bimport\s*\(\s*(['"])([^'"]+)\3\s*\)/g;
for (const rel of all) {
  const owner = ownerOf(rel);
  if (!owner) { problems.push(`${rel}: no owner (add the file to OWNERS in lint-sim.mjs and to the module map of ENGINE.md section 1)`); continue; }
  if (ROOTS.includes(rel)) continue;
  const raw = readFileSync(join(GAME, rel), 'utf8');
  const code = strip(raw);
  for (const m of raw.matchAll(anyImport)) {
    if (code.slice(m.index, m.index + 6) !== m[0].slice(0, 6)) continue;   // inside a comment or string
    const spec = m[2] ?? m[4];
    if (!spec.startsWith('.')) continue;
    let target = normalize(join(dirname(rel), spec.split('?')[0])).replace(/\\/g, '/');
    if (target.startsWith('..')) continue;                                   // the repo's shared src/lib and src/types
    if (!/\.[a-z]+$/.test(target)) target += '.ts';
    if (!target.endsWith('.ts')) continue;                                   // css and raw data
    const to = ownerOf(target);
    if (to === owner || SHARED(target)) continue;
    if (owner === 'M' && target === 'bake/materials.ts') continue;           // ENGINE.md 1: the painters' helpers
    const line = raw.slice(0, m.index).split('\n').length;
    problems.push(`${rel}:${line}: imports '${spec}' across owners (${owner} from ${to ?? 'a file with no owner'}); across owners only contracts.ts, core/rng.ts, core/shapes.ts and kit/* (ENGINE.md 1)`);
  }
}

if (verbose) {
  console.log('Checked:');
  for (const f of files) console.log(`  ${f}`);
  console.log('Owners:');
  for (const f of all) console.log(`  ${ownerOf(f) ?? '?'}  ${f}${ROOTS.includes(f) ? '  (composition root)' : ''}`);
}
if (missing.length) console.log(`Not present yet (skipped): ${missing.join(', ')}`);
if (problems.length) {
  console.error(`lint-sim: ${problems.length} problem${problems.length === 1 ? '' : 's'} in ${files.length} Node-marked files and ${all.length} owned files`);
  for (const p of problems) console.error(`  ${p}`);
  process.exit(1);
}
console.log(`lint-sim: ${files.length} Node-marked files clean; owners respected in ${all.length} files`);
