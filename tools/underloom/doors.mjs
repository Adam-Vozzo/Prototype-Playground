/**
 * Was it us? The way from the Combings to the town, door by door, with the browser's own record of it: for every long picture what the page worked, by the
 * processor and by the clock, what the card's process did meanwhile, and which room was being made. A picture that took long while hardly any work was done waited for its turn.
 *
 *   node tools/underloom/doors.mjs [folder] [runs]      folder: another state of the game to compare with (git archive REV src tools index.html package.json ... | tar -x -C out/old). '.' is this one
 *   node tools/underloom/doors.mjs . 5 --first          served before everybody else on the machine: what is still long then is ours
 *   node tools/underloom/doors.mjs . 1 --chute          the cold ride from the Last Card. Add --map to time the walker finding its own way to the seam.
 *
 * Page and card are pairs: ms by the clock, ms of work. One line a run also goes to out/doors.jsonl. Compare turn and turn about, never one after the other.
 */
import { appendFileSync, mkdirSync, readFileSync } from 'node:fs';
import os from 'node:os';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
const chute = process.argv.includes('--chute'), map = process.argv.includes('--map');
const [which = '.', runs = 1, tag = chute ? (map ? 'walker' : 'ride') : ''] = process.argv.slice(2).filter((a) => !a.startsWith('--')), first = process.argv.includes('--first'), tree = resolve(which),
  from = (f) => import(pathToFileURL(`${tree}/tools/underloom/${f}`).href),
  { launch, server } = await from('browser.mjs'), { bundle, rewrite, serve } = await from('bundle.mjs'), { take, drop } = await from('queue.mjs');
const script = chute ? `const chart = ${map};\n` + readFileSync(`${tree}/tools/underloom/checks/cold-chute.js`, 'utf8') : `
const rooms = ['thrums.combings', 'thrums.stair', 'thrums.knot', 'thrums.slipway', 'thrums.tollroad', 'selvage.town'], doors = ['th-2', 'th-3', 'th-4', 'th-5', 'th-gate'], times = [];
let last = 0, worst = 0, on = '';
const d = await drive({ draw: true, manual: true, god: false, stitches: 'running', events: ['snarl'], budget: 240, async afterFrame() {
  const t = await new Promise(requestAnimationFrame);
  if (last) { performance.measure('F:' + on, { start: last, end: t }); worst = Math.max(worst, t - last); }
  last = t;
} }), { p, w } = d;
await d.start(rooms[0], 'th-1');
for (const [i, id] of doors.entries()) {
  on = 'wait ' + id;
  if (w.here.id !== rooms[i]) break;
  await d.until(() => w.idle, 24, 'neighbours');
  await d.wait(1.1);
  const q = w.here.doors[id], way = new T.Vector3(Math.sin(q.yaw), 0, Math.cos(q.yaw));
  p.place(w.here.p(...q.at).addScaledVector(way, { 'th-3': 1.8, 'th-4': 3 }[id] ?? 3.6), q.yaw + Math.PI);
  g.rigging.reset(g);
  await d.until(() => p.grounded, 1, 'the sill');
  on = id; worst = 0;
  await d.leave(id);
  await d.wait(1.2);
  times.push([id, +worst.toFixed(1)]);
  if (w.here.id !== rooms[i + 1]) d.fail('crossing ' + id);
}
return { failed: d.report().failed, times, slow: w.slow.slice(0, 12) };`;
mkdirSync('out', { recursive: true });
const base = await server(), dir = await bundle();
if (!dir) throw new Error('no bundle');
const load = () => { const c = os.cpus(); return [c.reduce((n, x) => n + x.times.idle, 0), c.reduce((n, x) => n + Object.values(x.times).reduce((a, b) => a + b, 0), 0)]; };
for (let k = 0; k < +runs; k++) {
  await take(false);
  const browser = await launch({});
  try {
    const context = await browser.newContext({ viewport: chute ? { width: 960, height: 540 } : { width: 1920, height: 1080 } }), page = await context.newPage();
    await serve(context, base, () => dir);
    page.on('pageerror', (e) => console.error('PAGE', e.message));
    await page.goto(`${base}#/underloom?debug=1&halt=1&pixels=${chute ? '540&room=cards.reading' : '1080&room=thrums.heap'}`, { timeout: 120000 });
    await page.waitForFunction(() => window.__loom, null, { timeout: 120000 });
    await page.waitForFunction(() => window.__loom.area, null, { timeout: 120000 }).catch(() => {});
    const cdp = await browser.newBrowserCDPSession(), kin = (await cdp.send('SystemInfo.getProcessInfo')).processInfo;
    if (first) for (const p of kin) os.setPriority(p.id, os.constants.priority.PRIORITY_ABOVE_NORMAL);
    await browser.startTracing(page, { categories: ['toplevel', 'devtools.timeline', 'disabled-by-default-devtools.timeline', 'blink.user_timing', 'v8', 'gpu'] });
    const a = load(), t0 = Date.now(),
      out = await page.evaluate(async (s) => {
        const T = await __import('/node_modules/three/build/three.module.js'), drive = (o) => __import('/tools/underloom/drive.js').then((m) => m.drive(window.__loom, T, o));
        return new Function('g', 'T', 'drive', `return (async()=>{${s}})()`)(window.__loom, T, drive);
      }, rewrite(script));
    const b = load(), busy = Math.round(100 * (1 - (b[0] - a[0]) / (b[1] - a[1]))),
      all = JSON.parse((await browser.stopTracing()).toString()).traceEvents;
    const names = new Map(all.filter((e) => e.name === 'thread_name').map((e) => [e.pid + ':' + e.tid, e.args.name])), th = (e) => names.get(e.pid + ':' + e.tid);
    const mainId = [...names].filter(([, n]) => n === 'CrRendererMain').map(([id]) => id), marks = [], open = new Map();
    for (const e of all) if (/blink.user_timing/.test(e.cat ?? '')) {
      const key = e.name + (e.id2?.local ?? e.id ?? '');
      if (e.ph === 'b') open.set(key, e.ts); else if (e.ph === 'e' && open.has(key)) marks.push({ name: e.name, from: open.get(key), to: e.ts });
    }
    const frames = marks.filter((m) => m.name.startsWith('F:')), pid = all.find((e) => e.name.startsWith('F:'))?.pid;
    const X = all.filter((e) => e.ph === 'X' && e.dur > 300), ms = (u) => Math.round(u / 100) / 10;
    const within = (pred, f) => { // union over the frame, by clock and by processor; only outermost tasks
      const l = X.filter((e) => pred(e) && e.ts < f.to && e.ts + e.dur > f.from && /RunTask/.test(e.name)); const top = l.filter((t) => !l.some((o) => o !== t && o.tid === t.tid && o.pid === t.pid && o.ts <= t.ts && o.ts + o.dur >= t.ts + t.dur && (o.dur > t.dur || l.indexOf(o) < l.indexOf(t))));
      let clock = 0, cpu = 0; for (const e of top) { const q = (Math.min(f.to, e.ts + e.dur) - Math.max(f.from, e.ts)) / e.dur; clock += e.dur * q; cpu += (e.tdur ?? 0) * q; } return [ms(clock), ms(cpu)]; };
    const long = frames.filter((f) => f.to - f.from > 40000).map((f) => {
      const inside = X.filter((e) => e.pid === pid && th(e) === 'CrRendererMain' && e.ts < f.to && e.ts + e.dur > f.from && !/RunTask|ThreadController|Scheduled/.test(e.name) && e.dur > 5000).sort((a, b) => b.dur - a.dur).slice(0, 6);
      return { at: f.name.slice(2), ms: ms(f.to - f.from), page: within((e) => e.pid === pid && th(e) === 'CrRendererMain', f), gpu: within((e) => /CrGpuMain/.test(th(e) ?? ''), f),
        rooms: Object.entries(marks.filter((m) => !m.name.startsWith('F:') && m.from < f.to && m.to > f.from).reduce((o, m) => ((o[m.name] = ms((o[m.name] ?? 0) * 1000 + m.to - m.from)), o), {})).sort((a, b) => b[1] - a[1]).slice(0, 5).map((m) => m.join(' ')),
        js: inside.map((e) => `${e.name} ${ms(e.dur)}/${ms(e.tdur ?? 0)}`) };
    });
    const mt = X.filter((e) => e.pid === pid && th(e) === 'CrRendererMain' && /RunTask/.test(e.name) && e.dur > 1000), top = mt.filter((t) => !mt.some((o) => o !== t && o.ts <= t.ts && o.ts + o.dur >= t.ts + t.dur && o.dur > t.dur)),
      work = {};
    for (const f of frames) {
      const at = f.name.slice(2) || 'start', cpu = ms(top.filter((e) => e.ts < f.to && e.ts + e.dur > f.from).reduce((n, e) => n + ((e.tdur ?? 0) * (Math.min(f.to, e.ts + e.dur) - Math.max(f.from, e.ts))) / e.dur, 0));
      if (cpu > (work[at]?.[0] ?? 0)) work[at] = [cpu, ...marks.filter((m) => !m.name.startsWith('F:') && m.from < f.to && m.to > f.from).map((m) => `${m.name} ${ms(m.to - m.from)}`).slice(0, 6)];
    }
    const line = { which, first, work, tag, at: new Date().toISOString().slice(11, 19), busy, secs: Math.round((Date.now() - t0) / 1000), failed: out.failed, times: Object.fromEntries(out.times), n: frames.length, long, slow: out.slow.map((s) => `${s.room}: ${s.step} ${s.ms}`) };
    if (chute) {
      const task = top.sort((a, b) => b.tdur - a.tdur)[0];
      Object.assign(line, { ride: out.ride, task: ms(task?.tdur ?? 0),
        during: marks.filter((m) => task && task.ts < m.to && task.ts + task.dur > m.from && !m.name.startsWith('F:')).map((m) => m.name + ' ' + ms(m.to - m.from)) });
      console.log(tag, JSON.stringify(line.ride), 'longest task', line.task, 'ms', line.during.slice(0, 6));
      if (out.failed !== 'nothing' || !frames.length || !line.task) process.exitCode = 1;
    }
    appendFileSync('out/doors.jsonl', JSON.stringify(line) + '\n');
    console.log(which, line.at, `load ${busy}%`, JSON.stringify(line.times), 'most work ' + JSON.stringify(Object.fromEntries(Object.entries(work).map(([k, v]) => [k, v[0]]))), out.failed === 'nothing' ? '' : out.failed);
    for (const l of long.filter((l) => !l.at.startsWith('wait') || l.ms > 50)) console.log('   ', JSON.stringify(l).slice(0, 700));
  } catch (e) {
    console.log(which, 'broke:', e.message.slice(0, 300));
    process.exitCode = 1;
  }
  await browser.close(); drop();
}
process.exit(process.exitCode ?? 0);
