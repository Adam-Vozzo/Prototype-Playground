// Is the night dark, and is it many-coloured? Prints the numbers of docs/midnight-wash/NIGHT.md, section 2, for 22:15 to 03:55.
//   node scripts/midnight-wash/values.mjs <folder>                        measure the pictures in a folder (every png but sheet.png)
//   node scripts/midnight-wash/values.mjs <folder> --shoot 24 [--seed 1]  first take 24 random stills into it, then measure
//   more: --place touge   --weather dry|fog|rain   --clock 0-480 (minutes after 21:00, default 75-415)   --hud (leave the panels in)
//         --plan (only write plan.json)   --again <plan.json> (the same stills, on this build)
// The same seed gives the same stills. A clock like -0133- in a file's name puts it in or out of the measured hours; without one it's always in.
// Needs the dev server for shooting, as shots.mjs does.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const args = process.argv.slice(2), take = (f) => { const i = args.indexOf(f); return i < 0 ? undefined : args.splice(i, 2)[1]; }, flag = (f) => { const i = args.indexOf(f); return i >= 0 && !!args.splice(i, 1); };
const count = Number(take('--shoot') ?? 0), seed = Number(take('--seed') ?? 1), where = take('--place'), kind = take('--weather'), again = take('--again');
const [from, to] = (take('--clock') ?? '75-415').split('-').map(Number), hud = flag('--hud'), planOnly = flag('--plan'), dir = resolve(args[0] ?? '/tmp/mw-values');
const LENGTH = { bayshore: 4700, inner: 3700, touge: 2600, coast: 3600 }, SPEED = { bayshore: [40, 62], inner: [32, 50], touge: [18, 32], coast: [28, 46] };
const hhmm = (c) => `${String(Math.floor(21 + c / 60) % 24).padStart(2, '0')}${String(Math.floor(c) % 60).padStart(2, '0')}`;

/** Random stretches of random nights, spread evenly over places and hours, chance deciding the rest. */
function plan() {
  let a = seed * 7919 + 13; const R = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const r = (x, y) => +(x + R() * (y - x)).toFixed(2), pick = (l) => l[Math.floor(R() * l.length)], places = Object.keys(LENGTH), hours = [...Array(count)].map((_, i) => i).sort(() => R() - 0.5), list = [];
  for (let i = 0; i < count; i++) {
    const place = where ?? places[i % 4], len = LENGTH[place], s = Math.round(r(150, len - 350)), w = R(), sky = kind ?? (w < 0.5 ? 'dry' : w < 0.7 ? 'fog' : 'rain'), what = pick(['plain', 'plain', 'plain', 'duel']);
    const now = from + ((hours[i] + R()) / count) * (to - from), clock = +(now - (s / len) * 48).toFixed(1); // the clock runs on by 48 minutes a leg
    const weather = sky === 'dry' ? { rain: 0, wet: r(0.2, 0.5), fog: 0 } : sky === 'fog' ? { rain: 0, wet: r(0.3, 0.7), fog: r(0.5, 0.9) } : { rain: r(0.5, 1), wet: 1, fog: r(0, 0.3) };
    const tunnel = (place === 'inner' || place === 'bayshore') && R() < 0.12;
    const stage = { viewport: pick([[1280, 720], [1280, 720], [844, 390], [1280, 720], [390, 844]]), seed: Math.floor(R() * 1e6), place, clock, weather, s, speed: r(...SPEED[place]), run: r(1, 2), traffic: true, bare: !hud, ...(tunnel && { tunnels: [[s - 200, s + 260]] }), ...(what === 'duel' && { rival: r(8, 40), rivalId: pick(['aoi', 'ogawa', 'rin', 'koto', 'nami', 'kuroda']) }) };
    list.push([`${String(i).padStart(2, '0')}-${place}-${hhmm(now)}-${sky}-${what}${tunnel ? '-tunnel' : ''}`, stage]);
  }
  return list;
}
async function shoot(list) {
  const { withPage } = await import('./browser.mjs'), sizes = [...new Set(list.map(([, o]) => o.viewport.join('x')))];
  for (const size of sizes) { const [width, height] = size.split('x').map(Number);
    await withPage({ viewport: { width, height } }, async (page, open) => {
      await open();
      for (const [name, { viewport, ...stage }] of list) { if (viewport.join('x') !== size) continue;
        try { await page.evaluate((o) => window.__mw.stage(o), stage); if (!stage.bare) await page.waitForTimeout(500); await page.screenshot({ path: join(dir, `${name}.png`), timeout: 180000 }); }
        catch (e) { console.error(`${name}: ${String(e).split('\n')[0]}`); }
      }
    }); }
}

/** One picture, shrunk and turned into the numbers. Brightness is 0 to 1 as it looks on screen (Rec. 709 on the encoded colour). */
function measure(path) {
  const N = 192, px = execFileSync('ffmpeg', ['-v', 'error', '-i', path, '-vf', `scale=${N}:${N}:flags=area`, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], { maxBuffer: 1 << 24 }), all = [], sky = [], road = [], hues = new Array(12).fill(0); let blue = 0, dark = 0;
  for (let i = 0; i < N * N; i++) {
    const r = px[i * 3] / 255, g = px[i * 3 + 1] / 255, b = px[i * 3 + 2] / 255, y = 0.2126 * r + 0.7152 * g + 0.0722 * b, hi = Math.max(r, g, b), d = hi - Math.min(r, g, b), u = (i % N) / N, v = Math.floor(i / N) / N;
    const h = d === 0 ? 0 : hi === r ? (((g - b) / d + 6) % 6) * 60 : hi === g ? ((b - r) / d + 2) * 60 : ((r - g) / d + 4) * 60;
    all.push(y); if (y < 0.14) dark++;
    if (d > 0.04 && y > 0.05) { if (h >= 205 && h < 300) blue++; hues[Math.floor(h / 30)] += d; } // darker than that, no one sees a colour
    if (v > 0.03 && v < 0.3 && u > 0.28 && u < 0.72) sky.push(y);
    if (v > 0.68 && v < 0.92 && (u > 0.2 && u < 0.34 || u > 0.66 && u < 0.8)) road.push(y); // the road either side of the car
  }
  const by = (x, y) => x - y, mid = (l) => l.sort(by)[l.length >> 1]; all.sort(by);
  const n = Math.floor(all.length / 20); let low = 0; for (let i = 0; i < n; i++) low += all[i] / n;
  return { blue: blue / all.length, low, dark: dark / all.length, sky: mid(sky), road: mid(road), mid: all[all.length >> 1], hue: hues.indexOf(Math.max(...hues)) * 30 };
}

mkdirSync(dir, { recursive: true });
if (count || again) { const list = again ? JSON.parse(readFileSync(again)) : plan(); writeFileSync(join(dir, 'plan.json'), `[${list.map((l) => JSON.stringify(l)).join(',\n')}]`); if (planOnly) process.exit(0); await shoot(list); }
const known = existsSync(join(dir, 'plan.json')) ? new Set(JSON.parse(readFileSync(join(dir, 'plan.json'))).map(([n]) => `${n}.png`)) : null;
const files = readdirSync(dir).filter((f) => f.endsWith('.png') && !f.startsWith('sheet') && (!known || known.has(f))).sort(), rows = [];
for (const f of files) {
  const t = /-(\d\d)(\d\d)-/.exec(f), c = t ? ((Number(t[1]) + 3) % 24) * 60 + Number(t[2]) : null; if (c !== null && (c < from - 1 || c > to + 1)) continue;
  rows.push({ f, ...measure(join(dir, f)) });
}
if (!rows.length) { console.error(`no pictures from ${hhmm(from)} to ${hhmm(to)} in ${dir}`); process.exit(1); }
const p = (x) => x.toFixed(2).padStart(6), pc = (x) => `${Math.round(x * 100)}%`.padStart(6), apart = (r) => Math.abs(r.sky - r.road), median = (k) => { const l = rows.map(k).sort((a, b) => a - b), h = l.length >> 1; return l.length % 2 ? l[h] : (l[h - 1] + l[h]) / 2; }, share = (k) => rows.filter(k).length;
console.log(' blue  <.14  low5%   mid   sky  road apart  hue  picture');
for (const r of rows) console.log(`${pc(r.blue)}${pc(r.dark)}${p(r.low)}${p(r.mid)}${p(r.sky)}${p(r.road)}${p(apart(r))}  ${String(r.hue).padStart(3)}  ${r.f}`);
const n = rows.length, line = (what, now, aim, ok) => console.log(`${ok ? 'yes' : 'NO '}  ${what.padEnd(46)} ${now.padEnd(30)} wanted ${aim}`), blues = share((r) => r.blue > 0.6);
console.log(`\n${n} pictures, ${hhmm(from)} to ${hhmm(to)}`);
line('blue-violet over 60% of the frame', `${blues} of ${n}`, `fewer than ${Math.ceil(n / 2)}`, blues < n / 2);
line('darkest twentieth, average brightness', `${median((r) => r.low).toFixed(3)}  (${share((r) => r.low < 0.06)} of ${n} pass)`, 'under 0.06', median((r) => r.low) < 0.06);
line('share of the frame under 0.14', `${Math.round(median((r) => r.dark) * 100)}%  (${share((r) => r.dark >= 1 / 3)} of ${n} pass)`, 'a third or more', median((r) => r.dark) >= 1 / 3);
line('sky and road apart', `${median(apart).toFixed(3)}  (${share((r) => apart(r) >= 0.08)} of ${n} pass)`, '0.08 or more', median(apart) >= 0.08);
console.log('     (the middle picture of the set; how many pictures pass on their own in brackets)');
