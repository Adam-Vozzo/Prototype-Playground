// Listens to the game: renders engines, tracks, drives and menu sounds without a speaker, saves WAVs and spectrograms, prints what a mixing
// engineer would look at.   node scripts/midnight-wash/listen.mjs <folder> [what…]
//   mask:<drive> (who covers whom, music or road, band by band; dB of music over road: quiet tenth / middle / loud tenth)  engine:<car>  track:<id>[:<seconds>[:<race from>[:<seconds a round>]]]  drive:<name in DRIVES>  evening[:<minutes after nine>]  stall:<track>[:<from>:<to>]  menu  demo  engines  tracks  drives  all
import { mkdirSync } from 'node:fs';
import { withPage, URL_BASE } from './browser.mjs';
import * as ear from './ear.mjs';

const DRIVES = {
  bay: { place: 'bayshore', secs: 40, traffic: true, hands: [[20, 24, { boost: true }], [30, 33, { throttle: 0 }]] },
  bayquiet: { place: 'bayshore', secs: 30, traffic: true, music: 0 },
  duel: { place: 'inner', secs: 45, traffic: true, rival: 30, car: 'raijin' },
  tunnel: { place: 'inner', secs: 24, tunnels: [[700, 1300]], car: 'suisei', music: 0 },
  pass: { place: 'touge', secs: 40, rival: 20, car: 'kitsune' },
  rain: { place: 'coast', secs: 30, traffic: true, car: 'hako', weather: { rain: 1, wet: 1 } },
  crash: { place: 'bayshore', secs: 20, events: [[6, { t: 'wall', power: 0.25, side: 1, s: 0, d: 0 }], [8, { t: 'bump', power: 0.6, id: 1, side: -1, s: 0, d: 0 }], [10, { t: 'wall', power: 1, side: 1, s: 0, d: 0 }], [13, { t: 'wrecked' }]] },
  chain: { place: 'bayshore', secs: 16, music: 0, events: Array.from({ length: 9 }, (_, k) => [3 + k * 1.2, { t: 'near', power: 0.7, id: k + 1, side: k % 2 ? 1 : -1, chain: k + 1 }]) },
  slide: { place: 'touge', secs: 16, music: 0, speed: 24, hands: [[4, 6, { slide: true, steer: 0.9 }], [8, 10, { slide: true, steer: -0.9 }]] },
  sting: { place: 'bayshore', secs: 22, events: [[4, { t: 'duel', phase: 'start', rival: 'x' }], [9, { t: 'pass', you: true }], [11, { t: 'pass', you: false }], [14, { t: 'duel', phase: 'win', rival: 'x' }], [18, { t: 'duel', phase: 'lose', rival: 'x' }]] },
  // Nobody racing, mostly holding a speed: who's on top, the tune or the engine?
  cbay: { place: 'bayshore', secs: 60, traffic: true, speed: 40 }, cinner: { place: 'inner', secs: 60, traffic: true, speed: 35, car: 'raijin' }, ccoast: { place: 'coast', secs: 60, traffic: true, speed: 35, car: 'kitsune' }, cpass: { place: 'touge', secs: 60, speed: 25, car: 'suisei' }, cdawn: { place: 'coast', secs: 60, traffic: true, speed: 35, clock: 480 },
  boss1: { place: 'inner', kind: 'boss', who: 'kuroda', secs: 60, traffic: true, rival: 30, rounds: [28, 50] }, boss2: { place: 'touge', kind: 'boss', who: 'yagi', secs: 60, rival: 25, rounds: [28, 50], car: 'raijin' }, boss3: { place: 'coast', kind: 'boss', who: 'shirakawa', secs: 75, traffic: true, rival: 30, rounds: [22, 38, 54], car: 'kitsune', clock: 446 },
  scenes: { place: 'bayshore', secs: 50, traffic: true, scenes: [[0, 'title'], [8, 'drive'], [26, 'parking'], [38, 'dawn']] },
};
const [dir, ...asked] = process.argv.slice(2); if (!dir) { console.error('Where to? listen.mjs <folder> [what…]'); process.exit(1); } mkdirSync(dir, { recursive: true });
const CARS = ['hachi', 'kitsune', 'suisei', 'raijin', 'hako'], TRACKS = ['title', 'bay', 'inner', 'coast', 'pass', 'boss1', 'boss2', 'boss3', 'park', 'dawn'];
const jobs = (asked.length ? asked : ['all']).flatMap((w) => [w === 'engines' || w === 'all' ? CARS.map((c) => `engine:${c}`) : [], w === 'tracks' || w === 'all' ? TRACKS.map((t) => `track:${t}:90:45`) : [], w === 'drives' || w === 'all' ? Object.keys(DRIVES).map((d) => `drive:${d}`) : [], w === 'all' ? 'menu' : [], ['engines', 'tracks', 'drives', 'all'].includes(w) ? [] : w].flat());

await withPage({ viewport: { width: 400, height: 300 } }, async (page) => {
  await page.goto(URL_BASE);
  const samples = (got) => got.ch.map((s) => { const f = Buffer.from(s, 'base64'); return new Float32Array(f.buffer.slice(f.byteOffset, f.byteOffset + f.length)); });
  for (const job of jobs) {
    const [kind, name, a, b, e] = job.split(':'), t0 = Date.now();
    if (kind === 'mask') {
      const side = async (o) => { const got = await page.evaluate(async ([d, o]) => (await import('/src/prototypes/midnight-wash/audio/listen.ts')).drive({ ...d, ...o }), [DRIVES[name], o]), ch = samples(got), F = ear.frames(ear.mono(ch), got.sr); return { l: ear.lufs(ch, got.sr).i, step: F.step, effort: got.effort ?? [], b: F.rows.map((r) => ear.BANDS.map(([lo, hi]) => { let s = 1e-12; for (let i = Math.ceil(lo / F.hz); i < Math.min(r.length, hi / F.hz); i++) s += r[i]; return 10 * Math.log10(s); })) }; };
      const m = await side({ sound: 0 }), r = await side({ music: 0 }); console.log(`${job.padEnd(22)} music ${m.l.toFixed(1)} LUFS, road ${r.l.toFixed(1)} LUFS`);
      // Split by what the engine was doing: holding a speed, or being asked for more. The first 6 s are getting going.
      const when = m.b.map((_, i) => ((i + 1) * m.step < 6 ? -1 : r.effort[Math.floor((i + 1) * m.step * 60)] ?? -1));
      for (const [label, ok] of [['holding', (e) => e >= 0 && e < 0.25], ['pushing', (e) => e > 0.55]]) console.log(`   ${label} ${String(Math.round((100 * when.filter(ok).length) / when.length)).padStart(3)}%  ` + ear.BANDS.map(([lo, hi], k) => { const d = m.b.map((x, i) => x[k] - (r.b[i]?.[k] ?? -120)).filter((_, i) => ok(when[i])).sort((x, y) => x - y), at = (q) => (d[Math.floor(d.length * q)] ?? NaN).toFixed(0); return `${lo}-${hi}: ${at(0.1)}/${at(0.5)}/${at(0.9)}`; }).join('  '));
      continue;
    }
    const got = await page.evaluate(async ({ kind, name, a, b, e, DRIVES }) => { const L = await import('/src/prototypes/midnight-wash/audio/listen.ts'); return kind === 'engine' ? L.engine(name, a !== 'plain') : kind === 'stall' ? L.track(name, 24, 1e9, 1e9, [Number(a ?? 10), Number(b ?? 13)]) : kind === 'track' ? L.track(name, Number(a ?? 90), Number(b ?? 1e9), Number(e ?? 1e9)) : kind === 'drive' ? L.drive(a ? { ...DRIVES[name], ...JSON.parse(atob(a)) } : DRIVES[name]) : kind === 'demo' ? L.demo() : kind === 'evening' ? L.evening([[0, 'title'], [8, 'drive', 'bayshore'], [22, 'drive', 'inner'], [36, 'duel', 'inner'], [48, 'drive', 'coast'], [62, 'duel', 'touge'], [76, 'parking'], [92, 'drive', 'touge'], [104, 'dawn']], 120, Number(name || 100)) : L.menu(['move', 'move', 'pick', 'back', 'buy', 'deny', 'page', 'pager']); }, { kind, name, a, b, e, DRIVES }).catch((e) => { console.error(job, e.message.slice(0, 600)); return null; });
    if (!got) continue; if (got.log) console.log(got.log.join(', '));
    const ch = samples(got), file = `${dir}/${kind}${name ? `-${name}` : ''}${kind === 'engine' && a ? `-${a}` : ''}`, x = ear.mono(ch);
    ear.wav(`${file}.wav`, ch, got.sr); ear.picture(`${file}.png`, x, got.sr); const m = ear.measure(ch, got.sr);
    console.log(`${job.padEnd(22)} ${m.lufs} LUFS  range ${m.lra}  peak ${m.truePeak} dB  crest ${m.crest}  dc ${m.dc}  width ${m.width}  centroid ${m.centroid} (${m.centroidRange})  ${((Date.now() - t0) / 1000).toFixed(0)}s`);
    console.log(`   ${Object.entries(m.bands).map(([k, v]) => `${k}: ${v}`).join('  ')}${m.spikes.length ? `  SPIKES ${JSON.stringify(m.spikes)}` : ''}${m.clicks.length ? `  CLICKS ${m.clicks.length}: ${m.clicks.slice(0, 8)}` : ''}`);
  }
});
