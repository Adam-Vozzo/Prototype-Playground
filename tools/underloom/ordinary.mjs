/**
 * node tools/underloom/ordinary.mjs census [out/file.jsonl] [visits] [seconds per stay]
 * node tools/underloom/ordinary.mjs detail [out/file.jsonl] [room ...]
 * A single muted tab. Hold a frame still for GPU queries, slow only the CPU test.
 */
import { appendFileSync, readFileSync, writeFileSync } from 'node:fs';
import { bundle, serve } from './bundle.mjs';
import { graphics, handsOff, into, playwright, server } from './browser.mjs';
import { drop, take } from './queue.mjs';
import { atlas } from './plan/fate-stages.mjs';

const [mode = 'census', file = 'out/ordinary/' + mode + '.jsonl', ...args] = process.argv.slice(2);
const all = [...atlas.rooms.keys()].filter((id) => !id.startsWith('proof.'));
const base = await server(), dir = await bundle();
if (!dir) throw new Error('No test bundle');
into(file);
const log = (data) => {
  appendFileSync(file, JSON.stringify(data) + '\n');
  console.log(data.room ?? data.kind, data.error ?? data.n ?? '', data.draws ?? '', data.tris ?? '', data.gpu ?? '');
};
writeFileSync(file, '');
await take();
const { options } = await graphics();
const browser = handsOff(await playwright().chromium.launch({ ...options, headless: true,
  args: [...options.args, '--mute-audio', '--enable-webgl-developer-extensions', '--enable-webgl-draft-extensions'] }));
try {
  const context = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
  await serve(context, base, () => dir);
  await context.addInitScript(allocations);
  const page = await context.newPage(), cdp = await context.newCDPSession(page);
  page.on('pageerror', (e) => console.error('page', e.message));
  await page.goto(base + '#/underloom?debug=1&halt=1&room=selvage.town');
  await page.waitForFunction(() => !!window.__loom, null, { timeout: 120000 });
  log(await page.evaluate(async () => {
    const g = window.__loom, gl = g.renderer.getContext();
    window.d = await (await __import('/tools/underloom/drive.js')).drive(g, await __import('/node_modules/three/build/three.module.js'), { budget: 14400 });
    window.ext = gl.getExtension('EXT_disjoint_timer_query_webgl2');
    g.renderer.info.autoReset = false;
    const info = g.renderer.info, clear = info.reset;
    // The in-game bench reads and clears these in the overlay.
    info.reset = () => {
      window.counts = { ...info.render };
      clear.call(info);
    };
    return { kind: 'device', gpu: gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL),
      timer: !!window.ext, maxSamples: gl.getParameter(gl.MAX_SAMPLES) };
  }));
  const picks = args[0]?.endsWith('.jsonl') ? readFileSync(args.shift(), 'utf8').trim().split('\n').map((s) => JSON.parse(s)).filter((s) => s.weight) : [];
  const top = [...new Set(picks.sort((a, b) => b.weight - a.weight).map((r) => r.room))].slice(0, 10);
  const rooms = mode === 'census' ? Array.from({ length: +(args[0] || all.length) }, (_, i) => all[i % all.length]) : [...new Set([...top, ...args])];
  if (mode === 'detail' || mode === 'steps') {
    const { steps } = await import('./ordinary/steps.mjs');
    try { await steps(page, log); } catch (e) { log({ kind: 'steps', error: e.message }); }
  }
  let seconds = 0;
  for (const [i, room] of rooms.entries()) {
    try {
      const row = await page.evaluate(survey, { room, seconds: mode === 'census' ? +(args[1] || 0) : 0, angle: picks.find((r) => r.room === room)?.angle });
      seconds += row.elapsed;
      if (i % 10 === 0 || i === rooms.length - 1 || mode !== 'census') {
        await cdp.send('HeapProfiler.collectGarbage');
        row.heap = await cdp.send('Runtime.getHeapUsage');
      }
      log({ room, n: i + 1, seconds, ...row });
      if (mode === 'detail') {
        const { detail } = await import('./ordinary/detail.mjs');
        await detail(page, cdp, room, log, file);
      }
    } catch (e) {
      log({ room, error: e.message });
      if (page.isClosed() || /crash|destroyed|closed/i.test(e.message)) throw e;
    }
  }
  if (mode === 'detail' || mode === 'steps') {
    log(await page.evaluate(() => {
      const g = window.__loom;
      g.ui.open('settings');
      const by = (selector, label) => [...document.querySelectorAll(selector)].find((l) => l.textContent.trim() === label);
      by('.ul-tab', 'Screen')?.click();
      const picked = ['Full', 'Light', 'Automatic'].map((s) => {
        by('.ul-seg label', s)?.querySelector('input')?.click();
        return [g.save.settings.picture, JSON.parse(localStorage.getItem('underloom:settings') || '{}').picture];
      });
      return { kind: 'choices', picked };
    }));
  }
} finally {
  await browser.close();
  drop();
}
process.exit(0);

// GL storage requested by the main context. No readback, driver overhead or browser surfaces in these figures.
function allocations() {
  const proto = WebGL2RenderingContext.prototype;
  const textures = new Map(), buffers = new Map(), surfaces = new Map();
  const bytes = (format) => ({ 0x881a: 8, 0x8814: 16, 0x8229: 1, 0x822b: 2, 0x81a5: 2, 0x8051: 3 }[format] ?? 4);
  const watch = (name, fn) => {
    const orig = proto[name];
    proto[name] = function (...args) {
      const value = orig.apply(this, args);
      fn.apply(this, args);
      return value;
    };
  };
  const active = new Map(), ids = new WeakMap();
  let serial = 0;
  const bind = (t, o) => {
    if (o && !ids.has(o)) ids.set(o, ++serial);
    active.set(t, ids.get(o));
  };
  watch('bindTexture', bind);
  watch('bindBuffer', bind);
  watch('bindRenderbuffer', bind);
  watch('texStorage2D', (t, levels, fmt, w, h) => {
    let size = 0;
    for (let i = 0; i < levels; i++) size += Math.max(1, w >> i) * Math.max(1, h >> i);
    textures.set(active.get(t), size * bytes(fmt) * (t === 0x8513 ? 6 : 1));
  });
  watch('texStorage3D', (t, levels, fmt, w, h, depth) => {
    let size = 0;
    for (let i = 0; i < levels; i++) size += Math.max(1, w >> i) * Math.max(1, h >> i) * (t === 0x8c1a ? depth : Math.max(1, depth >> i));
    textures.set(active.get(t), size * bytes(fmt));
  });
  watch('texImage2D', (t, level, fmt, w, h, ...rest) => {
    if (!level && rest.length === 4) textures.set(active.get(t), w * h * bytes(fmt));
  });
  watch('renderbufferStorage', (t, fmt, w, h) => surfaces.set(active.get(t), w * h * bytes(fmt)));
  watch('renderbufferStorageMultisample', (t, samples, fmt, w, h) => surfaces.set(active.get(t), w * h * bytes(fmt) * Math.max(1, samples)));
  watch('bufferData', (t, data) => buffers.set(active.get(t), data?.byteLength ?? data));
  watch('deleteTexture', (o) => textures.delete(ids.get(o)));
  watch('deleteRenderbuffer', (o) => surfaces.delete(ids.get(o)));
  watch('deleteBuffer', (o) => buffers.delete(ids.get(o)));
  const sum = (m) => [...m.values()].reduce((a, b) => a + b, 0);
  window.storage = () => ({ texBytes: sum(textures), vbo: sum(buffers), surfaces: sum(surfaces) });
}

async function survey({ room, seconds, angle }) {
  const g = window.__loom, { w, p } = window.d, r = g.renderer;
  const before = performance.now();
  if (!(await d.start(room))) throw new Error('No entry ' + room);
  const init = g.time;
  for (let i = 0; i < 600 && !w.idle; i++) {
    w.work(14);
    await d.frame();
  }
  await d.wait(0.3);
  const yaw = g.rigging.yaw, pitch = g.rigging.pitch;
  let max;
  for (let i = 0; i < 4; i++) {
    g.rigging.yaw = yaw + Math.PI * i / 2;
    g.rigging.pitch = pitch;
    g.rigging.update(1 / 60, g, 0);
    r.info.reset();
    g.draw();
    const { calls: draws, triangles: tris } = r.info.render.calls ? r.info.render : window.counts;
    if (!draws) throw new Error('No picture');
    const weight = draws + tris / 1000;
    if (angle === undefined ? !max || weight > max.weight : angle === i) max = { draws, tris, weight, angle: i, yaw: g.rigging.yaw, pitch: g.rigging.pitch };
  }
  g.rigging.yaw = max.yaw;
  g.rigging.update(1 / 60, g, 0);
  g.draw();
  const state = { ...max, lamps: g.light.lamps.length, outside: !!w.outside?.group.visible, sites: w.sites.size,
    ...r.info.memory, programs: r.info.programs.length, ...window.storage(), pos: p.pos.toArray(),
    bytes: performance.getEntriesByType('resource').filter((e) => e.startTime >= before).reduce((s, e) => s + e.encodedBodySize, 0) };
  // Exercise real 60 Hz systems. Sample the picture, not the monitor's refresh rate.
  for (let i = 0; i < Math.ceil(seconds * 30); i++) {
    if (g.director?.on) g.director.skip();
    if (g.ui.talking) document.querySelector('.ul-talk .ul-answer, .ul-talk .ul-talk-label')?.click();
    g.frame(1 / 30);
    if (i % 150 === 149) g.draw();
    if (i % 15 === 0) await new Promise((done) => setTimeout(done));
  }
  return { ...state, elapsed: g.time - init, wall: (performance.now() - before) / 1000 };
}
