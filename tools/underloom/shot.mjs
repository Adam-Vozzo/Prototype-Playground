#!/usr/bin/env node
/**
 * Look at Underloom, or drive it, in a browser nobody sees. Needs Playwright: node tools/underloom/browser.mjs --install
 *
 *   node tools/underloom/shot.mjs --out a.png --area selvage
 *   node tools/underloom/shot.mjs --out a.png --area sampler --cam 10,6,20 --look 0,1,0
 *   node tools/underloom/shot.mjs --out a.png --area sampler --run "g.input.virtual.y=1; g.run(2)"
 *   node tools/underloom/shot.mjs --area sampler --script my-check.js     (body of an async (g, T, visit, drive) => {...}; its return value is printed)
 *   node tools/underloom/shot.mjs --out a.png --room thrums.stair --door th-3        (a room of the world; --door takes a door, a bed or a spawn)
 *   node tools/underloom/shot.mjs --out sheet.png --area selvage --views "10,6,20>0,1,0 | -8,2,4>0,2,0"   (several cameras, one image)
 *
 * --size 960x540   --spawn name   --lines 540 (internal resolution)   --hud (keep the interface in the picture)
 * With --room, --cam and --look may start with a tilde to count from the room's own middle: --cam ~4,3,8 --look ~0,1,0
 * --blind draws, paints and lights nothing and leaves out the far view: rooms are only their walls and what lives in them. Starts three times as
 *   fast and has a queue of its own. On by itself for a --script that asks for no picture (no --out, and no word of the renderer in it or in the
 *   scripts it imports); --eyes turns it off.
 * The game is bundled as it is in the working tree when you give the command (bundle.mjs), and not touched by what is saved while you wait
 *   for your turn; the script itself is read when it runs. --dev takes the modules from the dev server instead, one by one.
 * --film dir gives scripts await window.snapshot(name) for a picture including the actual hints and talk.
 * --profile says where the processor's time went from opening the page to the end of the script: by file, then by function.
 * --keep file.json begins with the saves of the last run that named the same file, and leaves its own there: for a long check in many short runs.
 * --visits 3 reloads the page and runs the script again, with `visit` counting from 0: for what should outlive a closed tab.
 * --resume drops the starting room after the first visit, to wake wherever the save says.
 * --stalls 5 records the script and lists every task that kept the main thread busy for more than 5 ms: time it worked, not time it waited for
 *   a turn or for the software renderer, so the numbers mean something on a crowded machine too.
 * --page "#/characters?name=Vey" opens another prototype.
 *
 * `g` is the Loom (game/game.ts) with run(seconds) and halt(). The page is started halted: time moves only when you call run().
 * Only so many browsers run at once across everyone using this script (queue.mjs); others wait their turn. With no dev server running it starts one
 * for itself. What there is on this machine, and how to change it: browser.mjs.
 */
import { existsSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { into, launch, root, server, sheet } from './browser.mjs';
import { bundle, rewrite, serve } from './bundle.mjs';
import { drop, take } from './queue.mjs';

const args = {};
for (let i = 2; i < process.argv.length; i++) {
  const k = process.argv[i].replace(/^--/, '');
  args[k] = process.argv[i + 1]?.startsWith('--') || process.argv[i + 1] === undefined ? true : process.argv[++i];
}
const [w, h] = (args.size ?? '960x540').split('x').map(Number);

/** Does a script look at what is drawn, itself or in the ones it imports? */
const looks = (file, seen = new Set()) => {
  if (seen.has(file) || !existsSync(file)) return false;
  seen.add(file);
  const s = readFileSync(file, 'utf8');
  if (/\brenderer\b|toDataURL|toBlob|readPixels|\.draw\(|drawing = (true|1)|\.outside\b|getContext|\.fresh\b/.test(s)) return true;
  return [...s.matchAll(/['"`]\/(tools\/[\w./-]+\.js)['"`]/g)].some(([, f]) => looks(join(root, f), seen));
};
const blind = !args.eyes && !args.page && !args.out && !args.film && !args.stalls && (!!args.blind || (!!args.script && !/\bdraw=/.test(args.query ?? '') && !looks(args.script)));

// The game as it is now, not as it will be when it is our turn.
let dir = args.dev || args.page || args.stalls ? null : await bundle();
const base = args.base ?? (await server());
if (args.out) into(args.out);
if (args.keep) into(args.keep);
await take(blind);
const browser = await launch({ blind });
let bad = 0;
try {
  const context = await browser.newContext({ viewport: { width: w, height: h }, storageState: args.keep && existsSync(args.keep) ? args.keep : undefined }),
    page = await context.newPage();
  await serve(context, base, () => dir);
  if (args.film) await page.exposeFunction('snapshot', async (name) => {
    if (!/^[\w-]+$/.test(name)) throw new Error('Bad picture name');
    await page.screenshot({ path: into(join(args.film, name + '.jpg')), quality: 90 });
  });
  page.on('pageerror', (e) => (bad++, console.error('PAGE ERROR', e.message, (e.stack ?? '').split('\n').slice(1, 4).join('\n'))));
  page.on('console', (m) => /error|warning/.test(m.type()) && !/GPU stall|GL Driver/.test(m.text()) && console.error(m.type(), m.text().slice(0, 600)));
  if (args.page) {
    await page.goto(base + args.page);
    await page.waitForTimeout(+(args.wait ?? 5000));
    if (args.out) await page.screenshot({ path: args.out });
  } else {
    const q = new URLSearchParams({ debug: '1', halt: '1', pixels: String(args.lines ?? h) });
    if (args.area) q.set('area', args.area);
    if (args.spawn) q.set('spawn', args.spawn);
    if (args.room) q.set('room', args.room);
    if (args.door) q.set('door', args.door);
    if (blind) q.set('blind', '1');
    if (args.query) for (const [k, v] of new URLSearchParams(args.query)) q.set(k, v);
    const boot = async () => {
      for (let tries = 0; ; tries++) {
        await page.goto(`${base}#/underloom?${q}`, { timeout: 120000 });
        await page.waitForFunction(() => window.__loom || document.querySelector('.host-status.is-error'), null, { timeout: 60000 });
        if (await page.evaluate(() => !!window.__loom)) break;
        const why = 'failed to start: ' + (await page.textContent('.host-status'));
        if (tries > 3 || !dir) throw new Error(why);
        // Two files that belong together are rarely saved in the same second. If something has changed since, that may have been it.
        const was = dir;
        for (let i = 0; i < 8 && dir === was; i++) {
          await new Promise((r) => setTimeout(r, 5000));
          dir = (await bundle()) ?? was;
        }
        if (dir === was) throw new Error(why);
        console.error('It would not start. Once more, with what has been saved since.');
        bad = 0;
        await page.goto('about:blank');
      }
      if (!args.hud && !args.film) await page.addStyleTag({ content: '.ul > :not(canvas){visibility:hidden!important}' });
      await page.evaluate(() => {
        const g = window.__loom;
        g.run(0.1);
        if (!g.world) return;
        // Neighbours too: what is behind an open arch belongs in the picture.
        return new Promise((done) => {
          const t0 = performance.now(),
            look = () => {
              g.run(1 / 60);
              g.world.work(20);
              if (g.world.idle || performance.now() - t0 > 20000) done(void g.run(0.5));
              else setTimeout(look);
            };
          look();
        });
      });
    };
    const cdp = args.profile ? await context.newCDPSession(page) : null;
    if (cdp) await cdp.send('Profiler.enable'), await cdp.send('Profiler.setSamplingInterval', { interval: 500 }), await cdp.send('Profiler.start');
    const t0 = performance.now();
    await boot();
    if (args.profile) console.log(`Ready after ${((performance.now() - t0) / 1000).toFixed(1)} s${blind ? ', blind' : ''}. Processor so far: ${await spent()}`);
    if (args.run) await page.evaluate((s) => new Function('g', `return (async()=>{${s}})()`)(window.__loom), rewrite(args.run));
    for (let visit = 0; args.script && visit < +(args.visits ?? 1); visit++) {
      if (visit) {
        if (args.resume) for (const k of ['room', 'area', 'door', 'spawn']) q.delete(k);
        // A long road is walked in turns: whoever is waiting goes in between.
        await page.goto('about:blank');
        drop();
        await new Promise((r) => setTimeout(r, 1500));
        await take(blind);
        await boot();
      }
      if (args.stalls && !visit) await browser.startTracing(page, { categories: ['toplevel', 'devtools.timeline', 'disabled-by-default-devtools.timeline', 'blink.user_timing', 'v8'] });
      const out = await page.evaluate(
        async ([s, visit]) => {
          const T = await __import('/node_modules/three/build/three.module.js').catch(() => null);
          // drive.js walks the real hero from door to door: see there.
          const drive = (opts) => __import('/tools/underloom/drive.js').then((m) => m.drive(window.__loom, T, opts));
          return new Function('g', 'T', 'visit', 'drive', `return (async()=>{${s}})()`)(window.__loom, T, visit, drive);
        },
        [rewrite(readFileSync(args.script, 'utf8')), visit],
      );
      if (out !== undefined) console.log(typeof out === 'string' ? out : JSON.stringify(out, null, 1));
      if (visit && out === '') break;
      if (args.keep) await context.storageState({ path: args.keep });
      if (args.stalls && !visit) stalls(JSON.parse((await browser.stopTracing()).toString()), args.stalls === true ? 5 : +args.stalls);
    }
    if (cdp) console.log(`Processor in all: ${await spent()}`), shares((await cdp.send('Profiler.stop')).profile);
    if (args.out) {
      const views = args.views ? args.views.split('|').map((v) => v.trim().split('>')) : [[args.cam, args.look]];
      const files = [];
      for (const [i, [cam, look]] of views.entries()) {
        await page.evaluate(
          ([cam, look]) => {
            const g = window.__loom;
            const at = (s) => {
              const p = s.replace('~', '').split(',').map(Number);
              return s.trim()[0] === '~' && g.world ? g.world.here.p(...p).toArray() : p;
            };
            if (cam) g.camera.position.set(...at(cam));
            if (look) g.camera.lookAt(...at(look));
            g.camera.updateMatrixWorld();
            g.draw();
          },
          [cam, look],
        );
        // The drawing buffer is only valid in the same task as the draw, so copy it out there.
        const url = await page.evaluate(() => {
          const g = window.__loom;
          g.draw();
          return g.renderer.domElement.toDataURL('image/png');
        });
        const f = views.length > 1 ? args.out.replace(/(\.\w+)$/, `-${i}$1`) : args.out;
        if (args.hud) {
          await page.evaluate((u) => {
            const im = new Image();
            im.src = u;
            im.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;z-index:0';
            window.__loom.renderer.domElement.after(im);
            return im.decode();
          }, url);
          await page.screenshot({ path: f });
        } else writeFileSync(f, Buffer.from(url.split(',')[1], 'base64'));
        files.push(f);
      }
      if (files.length > 1) {
        writeFileSync(args.out, await sheet(files, { cols: files.length > 4 ? 3 : 2, type: /\.jpe?g$/i.test(args.out) ? 'jpg' : 'png' }));
        for (const f of files) unlinkSync(f);
      }
      console.log('wrote', args.out);
    }
  }
} finally {
  await browser.close();
  drop();
}
process.exit(bad ? 1 : 0);

/** Tasks of the page's main thread by the time they worked, with the rooms' own marks (World.time) and the functions that ran in them. */
function stalls({ traceEvents: all }, most) {
  const main = new Set(all.filter((e) => e.name === 'thread_name' && e.args?.name === 'CrRendererMain').map((e) => e.pid + ':' + e.tid)),
    on = all.filter((e) => main.has(e.pid + ':' + e.tid)),
    tasks = on.filter((e) => e.ph === 'X' && /RunTask/.test(e.name) && (e.tdur ?? 0) > most * 1000).sort((a, b) => b.tdur - a.tdur),
    marks = [];
  const open = new Map();
  for (const e of on) {
    if (!/blink.user_timing/.test(e.cat)) continue;
    const key = e.name + (e.id2?.local ?? e.id ?? '');
    if (e.ph === 'b') open.set(key, e.ts);
    else if (e.ph === 'e' && open.has(key)) marks.push({ name: e.name, from: open.get(key), to: e.ts });
  }
  const ms = (us) => (us / 1000).toFixed(1),
    // One task may be listed inside another.
    seen = tasks.filter((t) => !tasks.some((o) => o !== t && o.ts <= t.ts && o.ts + o.dur >= t.ts + t.dur && (o.dur > t.dur || o.ts < t.ts)));
  console.log(`${seen.length} tasks over ${most} ms of work`);
  for (const t of seen.slice(0, 40)) {
    const end = t.ts + t.dur;
    const mine = marks.filter((m) => m.from < end && m.to > t.ts).map((m) => `${m.name} ${ms(m.to - m.from)}`),
      parts = on
        .filter((e) => e.ph === 'X' && e.ts >= t.ts && e.ts < end && e !== t && (e.tdur ?? 0) > t.tdur * 0.2 && !/RunTask|ThreadController|ScheduledAction/.test(e.name))
        .sort((a, b) => b.tdur - a.tdur)
        .slice(0, 5)
        .map((e) => `${e.name}${e.args?.data?.functionName ? ' ' + e.args.data.functionName : ''}${e.args?.data?.url ? ' ' + e.args.data.url.split('/').pop().slice(0, 30) + ':' + (e.args.data.lineNumber ?? '') : ''} ${ms(e.tdur)}`);
    console.log(`  ${ms(t.tdur)} ms (${ms(t.dur)} by the clock)  ${mine.join(', ') || '-'}  | ${parts.join(', ')}`);
  }
}
/** Processor time of this run's own browser, by kind of process. */
async function spent() {
  const cdp = await browser.newBrowserCDPSession(),
    { processInfo } = await cdp.send('SystemInfo.getProcessInfo');
  await cdp.detach();
  return processInfo.filter((p) => p.cpuTime > 0.5).map((p) => `${p.type} ${p.cpuTime.toFixed(0)} s`).join(', ');
}
/** Working time by file and by function, own time only: what calls them is not to blame for it. */
function shares({ nodes, samples, timeDeltas }) {
  const self = new Map(),
    files = {},
    each = {};
  samples.forEach((id, i) => self.set(id, (self.get(id) ?? 0) + timeDeltas[i]));
  let all = 0;
  for (const { id, callFrame: c } of nodes) {
    const t = (self.get(id) ?? 0) / 1000;
    if (!t || c.functionName === '(idle)') continue;
    all += t;
    const f = c.url.replace(/\?.*/, '').replace(/^.*prototypes\/underloom\//, '').replace(/^.*node_modules\//, '') || c.functionName;
    files[f] = (files[f] ?? 0) + t;
    each[`${c.functionName || '(nameless)'} ${f}:${c.lineNumber + 1}`] = (each[`${c.functionName || '(nameless)'} ${f}:${c.lineNumber + 1}`] ?? 0) + t;
  }
  const top = (o, n) => Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, t]) => `  ${((t / all) * 100).toFixed(1).padStart(5)}%  ${k}`).join('\n');
  console.log(`${(all / 1000).toFixed(1)} s of work\n${top(files, 24)}\n\n${top(each, 30)}`);
}
