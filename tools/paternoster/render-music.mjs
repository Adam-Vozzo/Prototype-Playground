#!/usr/bin/env node
/**
 * Hear Paternoster's band without speakers: runs the real score and desk on an OfflineAudioContext and writes a WAV,
 * then says how loud it is, where the energy sits and whether the hits are on time. Needs `npm run dev` (or PN_URL).
 *
 *   node tools/paternoster/render-music.mjs --out a.wav --floor 1 --form arena --seconds 45
 *   node tools/paternoster/render-music.mjs --out a.wav --floor 1 --at '0:I=1;12:arena;40:won'      (cues at seconds)
 *   node tools/paternoster/render-music.mjs --all /some/folder        every floor × every form, one line of numbers each
 *   node tools/paternoster/render-music.mjs --preview out.mp3         landing → stairs → gates → The Concierge
 *   node tools/paternoster/render-music.mjs --prints /some/folder     every recording as its own WAV
 * Cues: I=number (intensity), floor=0–3, form=name, arena, wave, last, won, boss, phase, dead, over, slump, spin, chime, gentle
 * --png writes a spectrogram next to each WAV (ffmpeg)   --seed 5   --solo drums,pad (mute the other parts)
 */
import { createRequire } from 'node:module';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright');

const args = {};
for (let i = 2; i < process.argv.length; i++) {
  const k = process.argv[i].replace(/^--/, '');
  args[k] = process.argv[i + 1] === undefined || /^--[a-z]/.test(process.argv[i + 1]) ? true : process.argv[++i];
}
const base = args.base ?? process.env.PN_URL ?? 'http://127.0.0.1:5199/';
const RATE = 48000;

const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
const page = await browser.newPage();
page.on('pageerror', (e) => console.error('PAGE ERROR', e.message, (e.stack ?? '').split('\n').slice(1, 4).join('\n')));
page.on('console', (m) => m.type() === 'error' && !/WebSocket|vite|404/.test(m.text()) && console.error(m.text().slice(0, 600)));
await page.addInitScript(() => { window.WebSocket = class extends EventTarget { constructor() { super(); this.readyState = 0; } send() {} close() {} }; });
await page.goto(base);
await page.evaluate(async () => {
  const dir = '/src/prototypes/paternoster/sound/';
  const [prints, desk, music] = await Promise.all([import(dir + 'prints.ts'), import(dir + 'desk.ts'), import(dir + 'music.ts')]);
  const cache = new Map();
  window.bench = {
    prints, desk, music,
    print(k) {
      if (!cache.has(k)) cache.set(k, prints.make(k));
      const p = cache.get(k);
      return { ...p, chs: p.chs.map((c) => c.slice()) };
    },
    b64(chs, rate) {
      const n = chs[0].length, ch = chs.length;
      const out = new DataView(new ArrayBuffer(44 + n * ch * 2));
      const s = (o, t) => { for (let i = 0; i < t.length; i++) out.setUint8(o + i, t.charCodeAt(i)); };
      s(0, 'RIFF'); out.setUint32(4, 36 + n * ch * 2, true); s(8, 'WAVEfmt '); out.setUint32(16, 16, true); out.setUint16(20, 1, true); out.setUint16(22, ch, true);
      out.setUint32(24, rate, true); out.setUint32(28, rate * ch * 2, true); out.setUint16(32, ch * 2, true); out.setUint16(34, 16, true); s(36, 'data'); out.setUint32(40, n * ch * 2, true);
      for (let i = 0; i < n; i++) for (let c = 0; c < ch; c++) out.setInt16(44 + (i * ch + c) * 2, Math.max(-1, Math.min(1, chs[c][i])) * 32767, true);
      const u = new Uint8Array(out.buffer);
      let t = '';
      for (let i = 0; i < u.length; i += 32768) t += String.fromCharCode(...u.subarray(i, i + 32768));
      return btoa(t);
    },
    async render({ floor, form, cues, seconds, seed, rate, solo }) {
      const c = new OfflineAudioContext(2, Math.ceil(seconds * rate), rate);
      const d = new desk.Desk(c);
      d.master.gain.value = 1;
      const stock = new desk.Stock();
      const floors = new Set([floor, ...cues.filter((q) => /^floor=/.test(q.do)).map((q) => +q.do.slice(6))]);
      for (const f of floors) for (const k of prints.needs(f)) if (!/^sfx|^bed/.test(k) && !stock.has(k)) stock.add(this.print(k));
      d.setRoom(stock.get('stairwell'));
      if (solo) for (const k of Object.keys(music.MIX)) if (!solo.includes(k)) {
        const v = music.MIX[k];
        if (typeof v === 'number') music.MIX[k] = -90; else for (const q in v) v[q] = -90;
      }
      d.musicVol.gain.value = d.musicWet.gain.value = 10 ** (-3 / 20);
      const spans = [], play = d.play.bind(d);
      d.play = (b, o) => { const v = play(b, o); spans.push(v); return v; };
      const m = new music.Music(d, stock);
      const log = [];
      let most = 0;
      m.onBar = (b, f, pos, t0) => {
        const w = 60 / b.bpm / 4;
        log.push({ t0, f, pos, bpm: b.bpm, steps: b.steps, from: b.from, root: b.chord ? b.chord.root + b.shift : null, drums: b.drums.map((s) => [s.s, s.n, s.take, s.src, s.role, +s.rate.toFixed(2), s.g, !!s.rev]), w });
      };
      m.set(floor, seed);
      if (form) m.go(form, true);
      const I = { hub: 0, still: 0, walk: 1, fight: 2, arena: 3, boss: 4, dead: 0 };
      m.intensity = form ? I[form] : floor ? 1 : 0;
      const todo = cues.slice().sort((a, b) => a.t - b.t);
      const run = (q) => {
        const [k, v] = q.do.split('=');
        ({ I: () => (m.intensity = +v), floor: () => (m.set(+v, seed + 1), (m.intensity = +v ? 1 : 0)), form: () => m.go(v), arena: () => ((m.intensity = 3), m.arena()), wave: () => m.wave(false), last: () => m.wave(true), won: () => (m.won(), (m.intensity = 1)), boss: () => ((m.intensity = 4), m.bossIn()), phase: () => m.bossPhase(+(v ?? 2)), dead: () => (m.bossDead(), (m.intensity = 1)), over: () => ((m.intensity = 0), m.over()), slump: () => d.slump(0.5, 0.45, 1.5), spin: () => d.spin(0.5), chime: () => m.chime(+(v ?? 4), -15), gentle: () => (m.gentle = v !== '0'), fade: () => d.master.gain.setTargetAtTime(+v, c.currentTime, 0.9) })[k]();
      };
      const step = () => {
        while (todo.length && todo[0].t <= c.currentTime + 1e-4) run(todo.shift());
        m.tick();
        most = Math.max(most, d.live);
      };
      step();
      const every = 0.05;
      const wait = (t) => { if (t < seconds - 0.01) c.suspend(t).then(() => { try { step(); } catch (e) { console.error(e.stack); broke = e.message; } if (!broke) wait(t + every); c.resume(); }); };
      let broke = '';
      wait(every);
      const buf = await c.startRendering();
      if (broke) throw new Error(broke);
      const edge = spans.flatMap((v) => [[v.t0, 1], [Math.min(v.t1, seconds), -1]]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
      let now = 0, top = 0;
      for (const [, k] of edge) top = Math.max(top, (now += k));
      return { wav: this.b64([buf.getChannelData(0), buf.getChannelData(1)], rate), log, most, top, left: d.live };
    },
  };
});

// ── measuring ──
const wavData = (b) => { const n = (b.length - 44) / 4, l = new Float64Array(n), r = new Float64Array(n); for (let i = 0; i < n; i++) (l[i] = b.readInt16LE(44 + i * 4) / 32768), (r[i] = b.readInt16LE(46 + i * 4) / 32768); return [l, r]; };
const filt = (x, type, f, q = 0.707) => {
  const w = (2 * Math.PI * f) / RATE, c = Math.cos(w), a = Math.sin(w) / (2 * q), a0 = 1 + a;
  const b1 = (type === 'lp' ? 1 - c : -(1 + c)) / a0, b0 = Math.abs(b1) / 2, a1 = (-2 * c) / a0, a2 = (1 - a) / a0, y = new Float64Array(x.length);
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < x.length; i++) { const v = b0 * x[i] + b1 * x1 + b0 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x[i]; y2 = y1; y1 = v; y[i] = v; }
  return y;
};
const ms = (x) => { let s = 0; for (const v of x) s += v * v; return s / x.length; };
function bands(x) {
  const E = [[20, 120], [120, 400], [400, 1500], [1500, 5000], [5000, 16000]].map(([a, b]) => ms(filt(filt(filt(filt(x, 'hp', a), 'hp', a), 'lp', b), 'lp', b)));
  const s = E.reduce((p, q) => p + q) || 1;
  return E.map((e) => Math.round((100 * e) / s));
}
const loud = (file, pre = '') => {
  const t = spawnSync('ffmpeg', ['-hide_banner', '-nostats', '-i', file, '-af', `${pre}ebur128=peak=true`, '-f', 'null', '-'], { encoding: 'utf8', maxBuffer: 1e8 }).stderr;
  const s = t.slice(t.lastIndexOf('Summary:'));
  const g = (re) => Number((s.match(re) ?? [])[1]);
  return { I: g(/I:\s+(-?[\d.]+|-inf) LUFS/), LRA: g(/LRA:\s+(-?[\d.]+) LU/), peak: g(/Peak:\s+(-?[\d.]+) dBFS/) };
};
/** Biggest single-sample jump against its surroundings, away from drum hits: a click. */
function clicks(x, log) {
  const on = [];
  for (const b of log) {
    for (const s of b.drums) on.push(b.t0 + s[0] * b.w);
    for (let i = 0; i < b.steps; i++) on.push(b.t0 + i * b.w);
  }
  on.sort((a, b) => a - b);
  const h = filt(filt(x, 'hp', 9000), 'hp', 9000);
  const out = [];
  let e = 0;
  for (let i = 1; i < h.length; i++) {
    const a = Math.abs(h[i]);
    if (a > 0.05 && a > e * 14) {
      const t = i / RATE;
      let k = 0;
      for (const o of on) if (Math.abs(o - t) < 0.03) { k = 1; break; }
      if (!k && (!out.length || t - out[out.length - 1][0] > 0.01)) out.push([+t.toFixed(3), +a.toFixed(3)]);
    }
    e += (a - e) * 0.002;
  }
  return out;
}
function report(name, file, res) {
  const w = Buffer.from(res.wav, 'base64');
  writeFileSync(file, w);
  const [l, r] = wavData(w);
  const mono = l.map((v, i) => (v + r[i]) / 2);
  const side = l.map((v, i) => (v - r[i]) / 2);
  const a = loud(file), p = loud(file, 'highpass=f=350,highpass=f=350,');
  const uniq = new Set(res.log.filter((b) => b.drums.length).map((b) => JSON.stringify(b.drums.map((d) => d.slice(0, 6))))).size, n = res.log.filter((b) => b.drums.length).length;
  console.log(`${name.padEnd(20)} LUFS ${a.I.toFixed(1)}  LRA ${a.LRA.toFixed(1)}  peak ${a.peak.toFixed(1)}  phone ${p.I.toFixed(1)}  bands% ${bands(mono).join('/')}  side ${(10 * Math.log10(ms(side) / ms(mono))).toFixed(0)}dB  bars ${n} (${uniq} different)  voices ≤${res.top} (${res.most} booked)  clicks ${JSON.stringify(clicks(mono, res.log).slice(0, 5))}`);
  if (args.png) execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', file, '-lavfi', 'showspectrumpic=s=1600x512:legend=1:scale=log:fscale=log:start=30:stop=18000', file.replace(/\.wav$/, '.png')]);
  return { a, p };
}
const parse = (s) => (typeof s === 'string' ? s.split(';').filter(Boolean).map((q) => { const i = q.indexOf(':'); return { t: +q.slice(0, i), do: q.slice(i + 1).trim() }; }) : []);
const render = (o) => page.evaluate((q) => bench.render(q), { floor: 1, form: null, cues: [], seconds: 30, seed: Number(args.seed ?? 5), rate: RATE, solo: typeof args.solo === 'string' ? args.solo.split(',') : null, ...o });

if (args.prints) {
  mkdirSync(args.prints, { recursive: true });
  const keys = await page.evaluate(() => [...new Set([0, 1, 2, 3].flatMap((f) => bench.prints.needs(f)))]);
  let all = 0;
  for (const k of keys) {
    if (typeof args.only === 'string' && !new RegExp(args.only).test(k)) continue;
    const r = await page.evaluate((q) => { const t = performance.now(); const p = bench.prints.make(q); const ms = performance.now() - t; let bad = 0, top = 0, end = 0; for (const c of p.chs) { for (const v of c) { if (!Number.isFinite(v)) bad++; top = Math.max(top, Math.abs(v)); } end = Math.max(end, Math.abs(c[c.length - 1])); } return { wav: bench.b64(p.chs, p.sr), ms, bad, top, end, s: p.chs[0].length / p.sr, sr: p.sr, kb: (p.chs.length * p.chs[0].length * 4) / 1024, ch: p.chs.length }; }, k);
    all += r.ms;
    const f = `${args.prints}/${k.replace(/[:.]/g, '_')}.wav`;
    writeFileSync(f, Buffer.from(r.wav, 'base64'));
    console.log(`${k.padEnd(28)} ${r.s.toFixed(2)}s ${String(Math.round(r.kb)).padStart(5)}kB ${r.ms.toFixed(0).padStart(4)}ms peak ${r.top.toFixed(2)} end ${r.end.toFixed(4)}${r.bad ? '  BAD ' + r.bad : ''}`);
  }
  console.log('total', Math.round(all), 'ms');
} else if (args.preview) {
  const res = await render({ floor: 0, seconds: 78, cues: parse('11.4:floor=1;25:I=2;33.6:arena;33.6:I=3;56.5:boss;75.2:fade=0') });
  const f = args.preview.replace(/\.mp3$/, '.wav');
  report('preview', f, res);
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', f, '-b:a', '192k', args.preview]);
} else if (args.all) {
  mkdirSync(args.all, { recursive: true });
  const jobs = [[0, 'hub', 92]];
  for (const f of [1, 2, 3]) for (const [g, s] of [['walk', 92], ['fight', 48], ['arena', 48], ['boss', 46]]) jobs.push([f, g, s]);
  for (const [floor, form, seconds] of jobs) {
    if (typeof args.only === 'string' && !new RegExp(args.only).test(`${floor}-${form}`)) continue;
    report(`${floor}-${form}`, `${args.all}/${floor}-${form}.wav`, await render({ floor, form, seconds }));
  }
} else {
  const res = await render({ floor: Number(args.floor ?? 1), form: typeof args.form === 'string' ? args.form : null, seconds: Number(args.seconds ?? 30), cues: parse(args.at) });
  report('render', args.out ?? '/tmp/paternoster.wav', res);
  if (args.log) for (const b of res.log) console.log(`${b.t0.toFixed(3)} ${b.f}@${b.pos} ${b.bpm} root ${b.root} from ${b.from} | ${b.drums.map((d) => `${+d[0].toFixed(2)}${d[4]}${d[2]}.${+d[3].toFixed(1)}${d[7] ? 'r' : ''}`).join(' ')}`);
  console.log('left', res.left);
}
await browser.close();
