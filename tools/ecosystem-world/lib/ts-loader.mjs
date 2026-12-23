// Loader hook so Node can run the game's DOM-free modules directly (ENGINE.md decision 2).
//   node --import ./tools/ecosystem-world/lib/ts-loader.mjs your-script.mjs
// - extension-less relative imports resolve to .ts (Node 22 strips the types itself), or to the
//   folder's index.ts when the path names a folder;
// - an import ending in ?raw becomes a module whose default export is the file's text (any file:
//   world.layout, *.room, shaders).
// A script may also `await import()` this file before importing game modules; registering twice
// is harmless. First version by the lead; owner: world data (assignment 2).
import { register } from 'node:module';

if (!globalThis.__ebTsLoader) {
  globalThis.__ebTsLoader = true;
  register('data:text/javascript,' + encodeURIComponent(`
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

export async function resolve(spec, ctx, next) {
  if (spec.endsWith('?raw')) {
    const r = await next(spec.slice(0, -4), ctx);
    return { url: r.url + '?raw', shortCircuit: true, format: 'module' };
  }
  if ((spec.startsWith('./') || spec.startsWith('../')) && !/\\.[cm]?[jt]s$/.test(spec)) {
    try { return await next(spec + '.ts', ctx); } catch {}
    try { return await next(spec.replace(/\\/$/, '') + '/index.ts', ctx); } catch {}
  }
  return next(spec, ctx);
}

export async function load(url, ctx, next) {
  if (url.endsWith('?raw')) {
    const text = await readFile(fileURLToPath(url.slice(0, -4)), 'utf8');
    return { format: 'module', shortCircuit: true, source: 'export default ' + JSON.stringify(text) + ';' };
  }
  return next(url, ctx);
}
`));
}
