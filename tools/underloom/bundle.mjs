/**
 * The game as it stands in the working tree, in one file, for the browsers of shot.mjs and ui-check.mjs: 600 modules one by one from the
 * dev server were most of the time a run took to start. Made once for every state of the files and shared by whoever asks next.
 *
 *   const dir = await bundle();        a folder; null if it can't be built, and then there is the dev server
 *   await serve(context, base, () => dir);   pages of `base` come out of it, the scripts in tools/ from the disk (null: from the dev server as ever)
 *
 * A script reaches the game's own modules with __import('/src/prototypes/underloom/…ts'); `rewrite` turns its import() into that.
 * `node tools/underloom/bundle.mjs` builds it and says how long that took.
 */
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { closeSync, existsSync, openSync, readdirSync, readFileSync, rmSync, statSync, unlinkSync, utimesSync, writeFileSync } from 'node:fs';
import { uptime } from 'node:os';
import { dirname, extname, join } from 'node:path';
import { root, scratch, slashed, started } from './browser.mjs';

const base = slashed(root),
  store = scratch('bundles'),
  lock = join(store, 'lock'),
  GAME = 'src/prototypes/underloom',
  /** Files changed since the last build all count, whoever changed them. */
  parts = [GAME, 'src/lib', 'src/shell', 'src/main.ts', 'src/registry.ts', 'index.html', 'tools/underloom/pen.ts', 'tools/underloom/bundle.mjs', 'package-lock.json'];

function state() {
  const hash = createHash('sha1').update(base),
    walk = (p) => {
      const s = statSync(join(root, p), { throwIfNoEntry: false });
      if (!s) return;
      if (s.isDirectory()) for (const f of readdirSync(join(root, p)).sort()) walk(`${p}/${f}`);
      else hash.update(`${p} ${s.mtimeMs} ${s.size}\n`);
    };
  parts.forEach(walk);
  return hash.digest('hex').slice(0, 12);
}
const alive = (pid) => {
  try {
    process.kill(pid, 0);
    return true;
  } catch (e) {
    return e.code !== 'ESRCH';
  }
};
/** One at a time on this machine, whoever asks: `lock` is a file that is there while the work is done. */
export async function alone(lock, work) {
  for (;;) {
    try {
      const fd = openSync(lock, 'wx');
      writeFileSync(fd, String(process.pid));
      closeSync(fd);
      break;
    } catch {
      let pid = 0;
      try {
        pid = +readFileSync(lock, 'utf8');
      } catch {
        /* just gone */
      }
      if (pid && (!alive(pid) || (statSync(lock, { throwIfNoEntry: false })?.mtimeMs ?? Infinity) < Date.now() - uptime() * 1000 - 5000)) rmSync(lock, { force: true });
      await new Promise((r) => setTimeout(r, 150));
    }
  }
  try {
    return await work();
  } finally {
    unlinkSync(lock);
  }
}

/** Only this prototype, and a way for scripts to get at each of its modules. */
const ours = {
  name: 'only-underloom',
  enforce: 'pre',
  transform(code, id) {
    if (id === `${base}/src/registry.ts`) return code.replaceAll('./prototypes/*/', './prototypes/underloom/');
    if (id === `${base}/src/main.ts`)
      return `${code}
const parts = { ...import.meta.glob('/${GAME}/**/*.ts'), ...import.meta.glob('/tools/underloom/pen.ts'), '/node_modules/three/build/three.module.js': () => import('three') };
globalThis.__import = (path) => (parts[path] ?? (() => import(/* @vite-ignore */ path)))();`;
  },
};
/** Somebody's half-written file must not stop everybody: until it is whole again, the committed one takes its place. */
const patient = (vite) => {
  const told = new Set();
  /** What is wrong with it, if anything. */
  const amiss = async (code, id) => {
    for (const [, dynamic, plain] of code.matchAll(/import\(\s*['"](\.[^'"]+)['"]|(?:from|import)\s+['"](\.[^'"]+)['"]/g)) {
      const to = join(dirname(id), (dynamic ?? plain).replace(/\?.*/, ''));
      if (![to, `${to}.ts`, join(to, 'index.ts')].some((f) => statSync(f, { throwIfNoEntry: false })?.isFile())) return `there is no ${dynamic ?? plain}`;
    }
    try {
      await vite.transformWithOxc(code, id);
      return '';
    } catch (e) {
      return String(e.message).split('\n').slice(0, 3).join(' ');
    }
  };
  return {
    name: 'patient',
    enforce: 'pre',
    async load(id) {
      if (!id.startsWith(`${base}/${GAME}`) || !id.endsWith('.ts')) return null;
      const name = id.slice(base.length),
        why = await amiss(readFileSync(id, 'utf8'), id);
      if (!why) return null;
      let old = '';
      try {
        old = execFileSync('git', ['show', `HEAD:${name.replace(/^\//, '')}`], { cwd: root, stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 1e8 }).toString();
      } catch {
        /* a new one */
      }
      const saved = old && !(await amiss(old, id));
      if (!told.has(name)) console.error(`${name} is not whole (${why}): ${saved ? 'the committed one is used instead' : 'it fails when it is wanted'}.`);
      told.add(name);
      return saved ? old : `throw new Error(${JSON.stringify(`${name}: ${why}`)});`;
    },
  };
};

async function make(out) {
  const vite = await import('vite'),
    run = (plugins) =>
      vite.build({
        configFile: false,
        root,
        base: './',
        logLevel: 'silent',
        publicDir: false,
        plugins,
        worker: { format: 'es', plugins: () => plugins.filter((p) => p !== ours) },
        build: {
          outDir: out,
          emptyOutDir: true,
          minify: false,
          cssMinify: false,
          modulePreload: false,
          reportCompressedSize: false,
          target: 'esnext',
          rolldownOptions: { shimMissingExports: true, output: { codeSplitting: false } },
        },
      });
  try {
    await run([ours]);
  } catch {
    await run([ours, patient(vite)]);
  }
}
/** Folders nobody has asked for in two hours go, and all but the newest forty. */
function tidy() {
  const all = readdirSync(store)
    .filter((f) => /^[0-9a-f]{12}$/.test(f))
    .map((f) => ({ f, at: statSync(join(store, f)).mtimeMs }))
    .sort((a, b) => b.at - a.at);
  all.forEach(({ f, at }, i) => (i > 39 || Date.now() - at > 72e5) && rmSync(join(store, f), { recursive: true, force: true }));
}

export async function bundle() {
  const ready = () => {
    const dir = join(store, state());
    if (!existsSync(join(dir, 'done'))) return null;
    utimesSync(dir, new Date(), new Date());
    return dir;
  };
  try {
    return (
      ready() ??
      (await alone(lock, async () => {
        const made = ready();
        if (made) return made;
        const dir = join(store, state());
        await make(dir);
        writeFileSync(join(dir, 'done'), '');
        tidy();
        return dir;
      }))
    );
  } catch (e) {
    console.error(`No bundle, so the dev server has to do: ${String(e.message).slice(0, 600)}`);
    return null;
  }
}

const types = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.glb': 'model/gltf-binary', '.webp': 'image/webp', '.woff2': 'font/woff2', '.json': 'application/json' };
export const rewrite = (script) => script.replace(/(?<![\w.])import\(/g, '__import(');
export async function serve(context, url, from) {
  await context.addInitScript(() => void (globalThis.__import ??= (path) => import(new URL(path, location.href).href)));
  if (!from()) return;
  const home = new URL(url);
  await context.route(
    (u) => u.origin === home.origin,
    (route) => {
      const dir = from();
      const path = decodeURIComponent(new URL(route.request().url()).pathname),
        inTools = path.startsWith('/tools/') && /\.m?js$/.test(path),
        file = inTools ? join(root, path) : join(dir, path === '/' ? 'index.html' : path);
      if (!existsSync(file)) {
        // A page that only wants to know whether there is such a file reads it; one that runs it gets a second copy. need.ts may be there twice: it is
        // only a grammar, which the plan's solver reads.
        if (/^\/(src|tools)\//.test(path) && route.request().resourceType() === 'script' && !path.endsWith('/world/need.ts')) console.error(`${path} is not in the bundle: it comes from the dev server, with its own copy of everything it imports. Say --dev if that matters`);
        return route.continue();
      }
      const contentType = types[extname(file)] ?? 'application/octet-stream';
      return inTools ? route.fulfill({ body: rewrite(readFileSync(file, 'utf8')), contentType }) : route.fulfill({ body: readFileSync(file), contentType });
    },
  );
}

if (started(import.meta.url)) {
  const t = Date.now(),
    dir = await bundle(),
    c = process.cpuUsage();
  console.log(dir, `${Date.now() - t} ms, ${((c.user + c.system) / 1e6).toFixed(1)} s of processor`);
  process.exit(dir ? 0 : 1);
}
