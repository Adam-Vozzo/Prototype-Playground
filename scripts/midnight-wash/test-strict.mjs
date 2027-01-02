// Does any shader do a sum a phone can't? Runs the game on a driver made as strict as Apple's (strict-gpu.js) and counts the dots where it happens,
// in the scene, the road's mirror and the glow. One is too many: the player sees a black sky. The owner's phone found it first, on 1 January 2027.
//   node scripts/midnight-wash/test-strict.mjs [place…]      about a minute
import { fileURLToPath } from 'node:url';
import { withPage } from './browser.mjs';
const only = process.argv.slice(2), W = { dry: {}, rain: { rain: 1, wet: 1, fog: 0.3 }, fog: { fog: 1, wet: 0.6 } }, scenes = [];
// Every place, in every weather, from dusk to sunrise, looking ahead and behind: what's undefined is usually on one side of the sun or the moon.
for (const place of ['bayshore', 'inner', 'touge', 'coast']) ['dry', 'rain', 'fog', 'dry'].forEach((w, i) => { for (const clock of [[4, 300], [70, 420], [160, 455], [230, 475]][i]) scenes.push({ name: `${place} ${w} ${clock}`, place, clock, weather: W[w], s: 500 + i * 400, seed: 3 + i, speed: 45, run: 0.5, rival: 24, cars: [[40, 0, 'truck'], [-20, 1, 'taxi'], [13, 1, 'police']], siren: i < 3, body: i === 3 ? 20 : 100, car: [{ id: 'shiro', paint: [0.01, 0.01, 0.03], livery: 'circuit' }, 'hachi', { id: 'hako', paint: [0.9, 0.5, 0.6], livery: 'itasha' }, { id: 'raijin', paint: [0.02, 0.02, 0.1], livery: 'thunder' }][i], input: { boost: i % 2 === 0, slide: i === 1, steer: i === 1 ? 0.5 : 0 } }); });
for (const place of ['bayshore', 'inner', 'touge', 'coast']) scenes.push({ name: `rest area, ${place}`, place, clock: 140, park: 2 });
const list = scenes.filter((s) => !only.length || only.some((o) => s.name.includes(o))), bad = [];
await Promise.all([0, 1].map((half) => withPage({ viewport: { width: 476, height: 335 }, touch: true }, async (page, open) => {
  await page.addInitScript(() => { window.__mark = true; }); await page.addInitScript({ path: fileURLToPath(new URL('./strict-gpu.js', import.meta.url)) }); await open();
  for (const { name, ...stage } of list.filter((_, i) => i % 2 === half)) {
    const got = await page.evaluate((o) => {
      const sums = new Set(), m = window.__mw, P = m.view.painter, bad = (h) => (h & 0x7fff) > 0x7800; // past 32768, endless, or not a number
      const count = (t) => { const a = new Uint16Array(t.width * t.height * 4); P.renderer.readRenderTargetPixels(t, 0, 0, t.width, t.height, a); let n = 0; for (let i = 0; i < a.length; i += 4) if (bad(a[i]) || bad(a[i + 1]) || bad(a[i + 2])) { n++; const h = a[i + 1], g = (1 + (h & 0x3ff) / 1024) * 2 ** ((h >> 10) - 15); if (g >= 900 && g % 1000 < 20) sums.add(window.__sums[Math.round(g / 1000) - 1]); } return n; };
      const out = {}; for (const back of [false, true]) { m.stage(o); if (back) { m.view.update(0, true); m.view.draw(); } out[back ? 'behind' : 'ahead'] = count(P.scene); out.glow = (out.glow ?? 0) + count(P.soft[1]) + count(P.soft[3]) + count(P.mirror[0]); if (o.park !== undefined) break; }
      return { ...out, sums: [...sums].join(', '), shaders: window.__strict };
    }, stage);
    if (!got.shaders) throw new Error('the strict driver never got a shader to work on');
    if (got.ahead || got.behind || got.glow) { bad.push(name); console.log(`${name}: ${got.ahead} broken dots ahead, ${got.behind ?? '-'} behind, ${got.glow} in the glow and the mirror. ${got.sums}`); }
  }
})));
console.log(`\n${list.length - bad.length} of ${list.length} scenes clean`); process.exit(bad.length ? 1 : 0);
