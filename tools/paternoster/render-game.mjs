#!/usr/bin/env node
/**
 * Hear a stretch of play: runs the real game and the real sound engine in step on an OfflineAudioContext, writes a WAV,
 * and reports loudness, which sounds played, which never did, and whether anything was left running.
 *
 *   node tools/paternoster/render-game.mjs --out a.wav --floor 1 --seconds 60 [--music 0] [--sfx 0] [--script steps.js]
 *   node tools/paternoster/render-game.mjs --out all.wav --every         fire every kind of event once, spaced out
 * The pilot walks north and fights; --script is the body of (p, t) => {...}, called every frame with the time in seconds.
 */
import { createRequire } from 'node:module';
import { spawnSync, execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright');
const args = {};
for (let i = 2; i < process.argv.length; i++) {
  const k = process.argv[i].replace(/^--/, '');
  args[k] = process.argv[i + 1] === undefined || /^--[a-z]/.test(process.argv[i + 1]) ? true : process.argv[++i];
}
const base = args.base ?? process.env.PN_URL ?? 'http://127.0.0.1:5199/';
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
const page = await browser.newPage({ viewport: { width: 320, height: 200 } });
let bad = 0;
page.on('pageerror', (e) => (bad++, console.error('PAGE ERROR', e.message, (e.stack ?? '').split('\n').slice(1, 5).join('\n'))));
page.on('console', (m) => m.type() === 'error' && !/WebSocket|vite|404/.test(m.text()) && (bad++, console.error(m.text().slice(0, 700))));
await page.addInitScript(() => { window.WebSocket = class extends EventTarget { constructor() { super(); this.readyState = 0; } send() {} close() {} }; });
if (args.profile) await page.addInitScript((p) => localStorage.setItem('paternoster:v1', p), args.profile);
await page.goto(`${base}#/paternoster?debug=1&halt=1&seed=${args.seed ?? 5}`);
await page.waitForFunction(() => window.__pn || document.querySelector('.host-status.is-error'), null, { timeout: 90000 });

const res = await page.evaluate(async (o) => {
  const dir = '/src/prototypes/paternoster/sound/';
  const [prints, desk, eng, foley] = await Promise.all(['prints', 'desk', 'engine', 'foley'].map((n) => import(dir + n + '.ts')));
  const p = window.__pn, { app, sim } = p;
  app.stage.render = () => {};
  app.stage.castShadows = () => {};
  app.profile.settings.music = o.music;
  app.profile.settings.sfx = o.sfx;
  if (o.calm) app.profile.settings.calmMusic = true;
  const rate = 48000, fps = 30;
  const c = new OfflineAudioContext(2, Math.ceil(o.seconds * rate), rate);
  const stock = new desk.Stock();
  for (const f of [0, 1, 2, 3]) if (f === 0 || f === o.floor || o.every) for (const k of prints.needs(f)) if (!stock.has(k)) stock.add(prints.make(k));
  if (o.floor) {
    app.mode = 'floor';
    const go = app.go(o.floor);
    p.run(1);
    await Promise.resolve();
    p.run(1);
    await Promise.race([go, new Promise((r) => setTimeout(r, 500))]);
    p.run(0.6);
  }
  const heard = {}, seen = {}, marks = [], words = {};
  const { tellFor, actFor } = await import(dir + 'cues.ts');
  // for --every, a bus only the sound listens to, so made-up events can't upset the game
  const { Bus } = await import('/src/prototypes/paternoster/core/bus.ts');
  const ear = new Bus();
  const e = new eng.Engine(o.every ? Object.create(app, { sim: { value: Object.create(sim, { bus: { value: ear } }) } }) : app, c, stock);
  e.fade(1, 0.05);
  e.fx.onPlay = (n) => (heard[n] = (heard[n] ?? 0) + 1);
  const spans = [], play = e.desk.play.bind(e.desk);
  e.desk.play = (b, q) => { const v = play(b, q); spans.push(v); return v; };
  const emit = sim.bus.emit.bind(sim.bus);
  sim.bus.emit = (k, x) => { if (k === 'tell' || k === 'foeAct') words[`${k === 'tell' ? '?' : '!'}${x.foe.kind}.${x.kind}`] = (k === 'tell' ? tellFor : actFor)(x.foe, x.kind)[0]; seen[k] = (seen[k] ?? 0) + 1; if (/encounter|boss|gate|heroDown|heroUp|floor/.test(k)) marks.push(`${c.currentTime.toFixed(1)} ${k} ${x.state ?? x.shut ?? x.fuses ?? ''} ${x.enc?.kind ?? ''}`); emit(k, x); };
  const forms = [];
  e.music.onBar = (b, f, pos, t0) => forms[forms.length - 1]?.f === f ? forms[forms.length - 1].n++ : forms.push({ f, t: +t0.toFixed(1), n: 1 });
  const h = sim.hero;
  const none = () => ({ mx: 0, mz: 0, aim: null, tool: false, gun: false, dodge: false, soup: false, use: false, device: [false, false, false], wave: false, bag: false, map: false, pause: false });
  let n = 0;
  app.pilot = () => {
    const i = none();
    const L = sim.land;
    const r = sim.nearest(h.x, h.z, 9);
    n++;
    if (r) {
      const d = Math.hypot(r.x - h.x, r.z - h.z);
      if (d > 1.9) (i.mx = (r.x - h.x) / d), (i.mz = (r.z - h.z) / d), (i.gun = n % 40 < 16);
      else i.tool = true;
      if (n % 70 === 0) i.dodge = true;
    } else {
      const enc = L.encounters.find((q) => q.state === 'idle') ?? { x: h.x, z: h.z - 5 };
      const g = enc.z < h.z - 1 ? { x: enc.x, z: enc.z } : { x: h.x, z: h.z - 5 };
      const d = Math.hypot(g.x - h.x, g.z - h.z) || 1;
      i.mx = (g.x - h.x) / d;
      i.mz = (g.z - h.z) / d;
    }
    if (h.hp < h.hpMax * 0.45) i.soup = true;
    i.use = !!sim.near && n % 20 === 0;
    return i;
  };
  const script = o.script ? new Function('p', 't', 'e', o.script) : null;
  let every = null;
  if (o.every) {
    const { FOES } = await import('/src/prototypes/paternoster/foes/registry.ts');
    const { ITEMS } = await import('/src/prototypes/paternoster/kit/registry.ts').catch(() => ({}));
    const items = Array.isArray(ITEMS) ? ITEMS : ITEMS ? Object.values(ITEMS) : [];
    const def = (g) => items.find((q) => q.grade === g) ?? items[0];
    const it = (g) => ({ uid: 1, def: def(g)?.id ?? 'boots', volts: 12, sockets: [] });
    const foe = (k, more = {}) => ({ kind: k, def: FOES[k], x: h.x + 2, z: h.z - 2, r: FOES[k].r, h: FOES[k].h, promoted: false, awake: true, ...more });
    const at = { x: h.x + 1, z: h.z };
    const list = [];
    const E = (k, x) => list.push([k, x]);
    const S = ['metal', 'wood', 'cloth', 'glass', 'meat', 'stone', 'paper', 'rubber', 'electric'];
    for (const s of S) for (const w of [0.2, 0.9]) E('hit', { foe: foe('sweeper'), amount: 5, crit: w > 0.5, via: w > 0.5 ? 'finisher' : 'tool', dx: 0, dz: 1, killed: false, ...at, y: 1, power: w, stuff: s });
    for (const k of Object.keys(FOES)) { E('tell', { foe: foe(k), kind: 'melee' }); E('foeAct', { foe: foe(k), kind: 'x' }); E('kill', { foe: foe(k), dx: 0, dz: 1, power: 0.6 }); }
    for (const k of ['slam', 'steam', 'zap', 'blare', 'spawn', 'throw', 'ding']) { E('tell', { foe: foe('concierge'), kind: k }); E('foeAct', { foe: foe('concierge'), kind: k }); }
    E('kill', { foe: foe('radiator', { promoted: true }), dx: 0, dz: 1, power: 1 });
    for (const s of ['swish', 'fin']) E('swing', { swing: { shape: s === 'fin' ? 'slam' : 'sweep', dmg: 1, reach: 2, hitAt: 0.15, end: 0.3 }, finisher: s === 'fin', stuff: 'metal' });
    E('clang', { foe: foe('doorman'), ...at }); E('whiff', at); E('dry', {});
    for (const s of ['rivet', 'pop', 'hose', 'whirr', 'thump', 'zap', 'twang', 'unheard-of']) E('shoot', { sound: s, ...at });
    for (const s of ['roll', 'dash', 'hop', 'skate', 'ram']) E('dodge', { kind: s, ...at });
    E('land', at);
    for (const s of ['walk', 'bounce', 'roll', 'stilt', 'stomp']) E('step', { ...at, left: true, gait: s });
    E('soup', at); E('denied', { what: 'soup' }); E('wave', {}); E('grade', { grade: 2 });
    E('foeSpawn', { foe: foe('meter') }); E('foeWake', { foe: foe('meter') }); E('hype', { foe: foe('sweeper') });
    for (const g of ['issue', 'offbook', 'oneoff']) if (def(g)) E('drop', { item: it(g), ...at });
    E('drop', { item: null, ...at }); E('gotItem', { item: it('issue'), better: true });
    for (let i = 0; i < 6; i++) E('got', { what: 'coupons', n: 3, ...at });
    E('got', { what: 'ammo', n: 1, ...at }); E('got', { what: 'soup', n: 1, ...at });
    for (const s of ['tool', 'arm', 'gun', 'head', 'back', 'legs', 'device']) E('equip', { slot: s, index: 0, item: it('issue') });
    E('implant', { item: it('issue') }); E('scrap', { coupons: 1, solder: 0 });
    for (const s of S) { E('smash', { prop: {}, ...at, stuff: s }); E('knock', { prop: {}, ...at, stuff: s }); }
    for (const k of ['chest', 'bigchest']) E('open', { prop: { kind: k, ...at } });
    for (const k of ['switch', 'lift', 'soup', 'bench']) E('use', { prop: { kind: k, ...at } });
    E('gate', { shut: true, ...at }); E('gate', { shut: false, ...at });
    E('tenant', { id: 'x', name: 'x' }); E('say', { text: 'x' }); E('say', { text: 'x', who: 'Building' }); E('toast', { text: 'x' });
    E('heroHurt', { amount: 9, share: 0.2, from: null }); E('heroDown', { fuses: 2 }); E('heroUp', {});
    for (const dev of items.filter((q) => q.slot === 'device')) E('device', { id: dev.id, index: 0 });
    E('encounter', { enc: { kind: 'arena' }, state: 'live' }); E('encounter', { enc: { kind: 'arena' }, state: 'wave' }); E('encounter', { enc: { kind: 'arena' }, state: 'done' });
    for (const k of ['concierge', 'boiler', 'longlift']) { E('boss', { foe: foe(k), state: 'in', phase: 1 }); E('boss', { foe: foe(k), state: 'phase', phase: 2 }); E('boss', { foe: foe(k), state: 'dead', phase: 0 }); }
    E('floorDone', { land: sim.land, seconds: 1 });
    for (const m of ['tally', 'hub', 'dead']) E('mode', { mode: m });
    for (const m of ['arena', 'boss', 'win', 'quiet', 'chime']) E('music', { cue: m });
    E('heroDown', { fuses: 0 }); E('floor', { land: sim.land });
    every = { list, i: 0 };
  }
  const times = {};
  const step = () => {
    const t = c.currentTime;
    if (every) {
      if (every.i < every.list.length && t > every.i * 0.3) {
        const [k, x] = every.list[every.i++];
        const before = e.fx.played;
        try { ear.emit(k, x); } catch (err) { console.error(`${k}: ${err.stack}`); }
        times[k] = (times[k] ?? 0) + e.fx.played - before;
      }
    } else {
      script?.(p, t, e);
      app.frame(1 / fps);
    }
    e.update(1 / fps);
    e.tick();
  };
  step();
  const secs = o.every ? Math.min(o.seconds, every.list.length * 0.3 + 6) : o.seconds;
  let broke = '';
  const wait = (t) => { if (t < o.seconds - 0.01) c.suspend(t).then(() => { try { if (t < secs) step(); else if (t < secs + 1 / fps) e.stop(); } catch (err) { console.error(err.stack); broke = err.message; } if (!broke) wait(t + 1 / fps); c.resume(); }); };
  wait(1 / fps);
  const buf = await c.startRendering();
  if (broke) throw new Error(broke);
  const L = buf.getChannelData(0), R = buf.getChannelData(1);
  const out = new Int16Array(L.length * 2);
  for (let i = 0; i < L.length; i++) (out[i * 2] = Math.max(-1, Math.min(1, L[i])) * 32767), (out[i * 2 + 1] = Math.max(-1, Math.min(1, R[i])) * 32767);
  const u = new Uint8Array(out.buffer);
  let t = '';
  for (let i = 0; i < u.length; i += 32768) t += String.fromCharCode(...u.subarray(i, i + 32768));
  const edge = spans.flatMap((v) => [[v.t0, 1], [Math.min(v.t1, o.seconds), -1]]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  let now = 0, top = 0;
  for (const [, k] of edge) top = Math.max(top, (now += k));
  const silentEvents = Object.entries(times).filter(([, v]) => !v).map(([k]) => k);
  return { pcm: btoa(t), words, heard, seen, marks, forms, top, left: e.desk.live, never: Object.keys(foley.FOLEY).filter((k) => !heard[k]), silentEvents, hero: { hp: h.hp, max: h.hpMax, z: h.z, kills: sim.kills }, mode: app.mode };
}, { floor: Number(args.floor ?? 1), seconds: Number(args.seconds ?? 60), music: Number(args.music ?? 0.7), sfx: Number(args.sfx ?? 0.8), calm: !!args.calm, every: !!args.every, script: typeof args.script === 'string' ? readFileSync(args.script, 'utf8') : null });

const pcm = Buffer.from(res.pcm, 'base64');
const head = Buffer.alloc(44);
head.write('RIFF'); head.writeUInt32LE(36 + pcm.length, 4); head.write('WAVEfmt ', 8); head.writeUInt32LE(16, 16); head.writeUInt16LE(1, 20); head.writeUInt16LE(2, 22); head.writeUInt32LE(48000, 24); head.writeUInt32LE(192000, 28); head.writeUInt16LE(4, 32); head.writeUInt16LE(16, 34); head.write('data', 36); head.writeUInt32LE(pcm.length, 40);
const out = args.out ?? '/tmp/paternoster-game.wav';
writeFileSync(out, Buffer.concat([head, pcm]));
const loud = (pre = '') => { const t = spawnSync('ffmpeg', ['-hide_banner', '-nostats', '-i', out, '-af', `${pre}ebur128=peak=true`, '-f', 'null', '-'], { encoding: 'utf8', maxBuffer: 1e8 }).stderr; const s = t.slice(t.lastIndexOf('Summary:')); return [/I:\s+(-?[\d.]+)/, /LRA:\s+(-?[\d.]+)/, /Peak:\s+(-?[\d.]+)/].map((r) => (s.match(r) ?? [])[1]); };
const [I, LRA, peak] = loud(), [ph] = loud('highpass=f=350,highpass=f=350,');
console.log(`LUFS ${I}  LRA ${LRA}  peak ${peak}  phone ${ph}  most voices ${res.top}  left running ${res.left}`);
console.log('hero', JSON.stringify(res.hero), res.mode);
console.log('forms', res.forms.map((f) => `${f.t}s ${f.f}×${f.n}`).join(', '));
console.log('events', JSON.stringify(res.seen));
console.log('marks', res.marks.join(' | '));
console.log('foes said', Object.entries(res.words).map(([k, v]) => `${k}→${v}`).join(' '));
console.log('heard', JSON.stringify(res.heard));
if (args.every) console.log('events with no effect of their own:', res.silentEvents.join(' '), '\nnever heard:', res.never.join(' '));
if (args.png) execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', out, '-lavfi', 'showspectrumpic=s=1600x512:legend=1:scale=log:fscale=log:start=30:stop=18000', out.replace(/\.wav$/, '.png')]);
await browser.close();
process.exit(bad ? 1 : 0);
