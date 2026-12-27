// The whole game in Node: real hero, rooms, doors, saves and machines; a pretend page, card and loudspeaker. No queue.
//   node tools/underloom/walk-node.mjs --room treadles.drygallery [--door tr-1] --script file.js [--query "part=hole"]     (script as for shot.mjs)
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { createServer } from 'vite';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../..'), HOME = '/src/prototypes/underloom/';
const args = {};
for (let i = 2; i < process.argv.length; i++) args[process.argv[i].slice(2)] = process.argv[i + 1]?.startsWith('--') || process.argv[i + 1] === undefined ? true : process.argv[++i];
const G = globalThis, def = (k, v) => Object.defineProperty(G, k, { value: v, configurable: true, writable: true });
/** Anything one asks of it, it is, and it is nothing. */
const none = new Set(['then', 'firstChild', 'lastChild', 'nextSibling', 'parentNode', 'parentElement', 'firstElementChild', 'toJSON', 'nextElementSibling']);
const quiet = (own = {}) => { const kept = new Map(Object.entries(own)); return new Proxy(function () {}, { get: (t, k) => (kept.has(k) ? kept.get(k) : k === Symbol.toPrimitive ? (h) => (h === 'string' ? '' : 0) : k === Symbol.iterator ? function* () {} : typeof k === 'symbol' ? undefined : none.has(k) ? null : k === 'length' ? 0 : k === 'prototype' ? {} : (kept.set(k, quiet()), kept.get(k))), set: (t, k, v) => (kept.set(k, v), true), has: () => true, apply: (t, me, a) => (typeof a[0] === 'function' ? undefined : quiet()), construct: () => quiet(), deleteProperty: () => true }); };
/** The two things in a talk that can be clicked, so that it can be heard out here too: the label, and the first answer. */
const talk = {};
const el = () => { const clicks = [], made = quiet({ style: quiet(), classList: { add() {}, remove() {}, toggle: () => false, contains: (c) => c === 'ul-talk' && talk['.ul-talk .ul-talk-label'] === made, replace() {} }, dataset: {}, children: [], childNodes: [], hidden: false, addEventListener: (k, f) => void (k === 'click' && clicks.push(f)), click: () => clicks.forEach((f) => f({ target: made })), removeEventListener() {}, replaceChildren: (...k) => void (made.firstElementChild = k[0] ?? null), setAttribute: (k, v) => void (k === 'class' && v === 'ul-talk' ? (talk['.ul-talk .ul-talk-label'] = made) : k === 'style' && v === '--i:0' && (talk['.ul-talk .ul-answer'] = made)), getAttribute: () => null, removeAttribute() {}, querySelectorAll: () => [], closest: () => null, contains: () => false, matches: () => false, append() {}, remove() {}, focus() {}, getBoundingClientRect: () => ({ x: 0, y: 0, left: 0, top: 0, width: 960, height: 540, right: 960, bottom: 540 }), clientWidth: 960, clientHeight: 540, width: 960, height: 540, textContent: '', innerHTML: '', value: '', toDataURL: () => '' }); return made; };
def('document', { styleSheets: [], createElement: el, createElementNS: el, createTextNode: el, createDocumentFragment: el, addEventListener() {}, removeEventListener() {}, body: el(), head: el(), documentElement: el(), querySelector: (s) => talk[s] ?? null, querySelectorAll: () => [], getElementById: () => null, hidden: false, activeElement: null, exitPointerLock() {}, pointerLockElement: null, fonts: { ready: Promise.resolve(), load: async () => [], add() {} }, visibilityState: 'visible' });
const store = new Map();
def('window', G); def('self', G); def('localStorage', { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => void store.set(k, String(v)), removeItem: (k) => void store.delete(k), key: (i) => [...store.keys()][i] ?? null, get length() { return store.size; } });
def('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} })); def('addEventListener', () => {}); def('removeEventListener', () => {}); def('requestAnimationFrame', () => 0); def('cancelAnimationFrame', () => {});
def('location', { hash: '#/underloom?' + new URLSearchParams({ debug: '1', halt: '1', worker: '0', room: args.room, ...Object.fromEntries(new URLSearchParams(args.query ?? '')) }), search: '', href: 'http://x/', reload() {}, origin: 'http://x' });
def('getComputedStyle', () => quiet()); def('innerWidth', 960); def('innerHeight', 540); def('devicePixelRatio', 1); def('screen', { width: 960, height: 540 });
for (const k of ['ResizeObserver', 'IntersectionObserver', 'MutationObserver']) def(k, class { observe() {} disconnect() {} unobserve() {} });
for (const k of ['HTMLElement', 'HTMLCanvasElement', 'HTMLInputElement', 'HTMLButtonElement', 'Element', 'HTMLImageElement', 'ImageBitmap', 'KeyboardEvent', 'PointerEvent']) def(k, class {});
def('createImageBitmap', async () => ({ width: 1, height: 1, close() {} })); def('ImageData', class { constructor(a, w, h) { this.data = typeof a === 'number' ? new Uint8ClampedArray(a * w * 4) : a; this.width = typeof a === 'number' ? a : w; this.height = typeof a === 'number' ? w : h; } });
def('Request', class { constructor(u) { this.url = String(u); } });
const far = G.fetch;
def('fetch', async (q) => { const u = q?.url ?? String(q); if (/^(blob|data):/.test(u)) return far(u); const f = readFileSync(join(ROOT, decodeURI(u.replace(/^http:\/\/x/, '').replace(/^file:.*?(?=\/src\/)/, '').split('?')[0]))); return { status: 200, ok: true, url: u, headers: { get: (k) => (/type/i.test(k) && /\.m?js(\?|$)/.test(u) ? 'text/javascript' : null) }, body: undefined, arrayBuffer: async () => f.buffer.slice(f.byteOffset, f.byteOffset + f.byteLength), text: async () => f.toString(), json: async () => JSON.parse(f), blob: async () => new Blob([f]) }; });
const THREE = join(ROOT, 'node_modules/three/build/three.module.js');
const vite = await createServer({
  root: ROOT, configFile: false, logLevel: 'error', appType: 'custom', cacheDir: join(tmpdir(), 'underloom-room'), optimizeDeps: { noDiscovery: true }, server: { middlewareMode: true, hmr: false, ws: false, watch: null },
  ssr: { noExternal: [/three/] },
  plugins: [{ name: 'no-card', enforce: 'pre', resolveId: (id) => (id === 'three' ? '\0three' : null), load: (id) => (id === '\0three' ? `export * from ${JSON.stringify(THREE)};\nexport const WebGLRenderer = globalThis.__card;` : null) }],
});
const load = (p) => vite.ssrLoadModule(p);
// The picture hangs in something: a scene puts its words beside it, and without that it never ended and held the hero for good.
const picture = () => { const c = el(); c.parentElement = el(); return c; };
G.__card = class { constructor() { return quiet({ domElement: picture(), capabilities: { isWebGL2: true, maxTextureSize: 4096, getMaxAnisotropy: () => 1 }, info: { render: {}, memory: {} }, shadowMap: {}, render() {}, setSize() {}, setRenderTarget() {}, dispose() {}, compile() {}, setPixelRatio() {}, getRenderTarget: () => null, initTexture() {} }); } };
let end = 0;
const brief = (o) => `== ${o.part ?? ''}: ${o.failed === 'nothing' ? 'walked' : 'FAILED ' + JSON.stringify(o.failed)}\n   ${(o.log ?? []).join(' | ')}${o.trouble?.length ? '\n   TROUBLE ' + o.trouble.join(' ; ') : ''}`;
process.on('unhandledRejection', (e) => (console.log('UNHANDLED', String(e?.stack ?? e).slice(0, 700)), (end = 1)));
const warn = console.warn; console.warn = (...a) => /Multiple instances|no worker|THREE\.GLTFLoader/.test(String(a[0])) || warn(...a.map((x) => String(x).slice(0, 400)));
try {
  const T = await load('three'), { Loom } = await load(HOME + 'game/game.ts');
  const text = readFileSync(args.script, 'utf8').replace(/\bimport\(/g, '__load('), t00 = performance.now();
  for (let visit = 0; visit < +(args.visits ?? 1); visit++) {
    // Another page each time: nothing saved, no room made.
    store.clear();
    const gone = new AbortController(), g = new Loom(el(), el(), gone.signal);
    g.drawing = false; g.proof = !!args.proof;
    g.run = (s, each) => { for (let i = 0; i < Math.max(1, Math.round(s * 30)); i++) { g.frame(1 / 30); each?.(); } };
    g.halt = () => {};
    G.__loom = g;
    if (args.start !== 'no') {
      await g.start('world', `${args.room}:${args.door ?? 'start'}`);
      for (let t0 = performance.now(); performance.now() - t0 < 20000; ) { g.run(1 / 60); g.world.work(20); if (g.world.idle) break; await new Promise((r) => setTimeout(r)); }
    }
    const drive = (o) => load('/tools/underloom/drive.js').then((m) => m.drive(g, T, o));
    let out;
    try { out = await new Function('g', 'T', 'visit', 'drive', '__load', `return (async()=>{${text}\n})()`)(g, T, visit, drive, load); } catch (e) { out = 'BROKE ' + String(e?.stack ?? e).slice(0, 900); end = 1; }
    console.log(typeof out === 'string' ? out : args.short ? brief(out) : JSON.stringify(out, null, 1));
    gone.abort(); g.dispose();
    if (args.for && performance.now() - t00 > +args.for * 1000) { console.log(`time is up after visit ${visit}`); break; }
  }
} catch (e) { console.log('FAILS', String(e?.stack ?? e).slice(0, 1500)); end = 1; }
process.exit(end);
