// Does the game lower its resolution when that helps, and only then? Pretends to be ten graphics cards.
//   node scripts/midnight-wash/test-sharpness.mjs
import { build } from 'vite';
import { fileURLToPath } from 'node:url';
const src = fileURLToPath(new URL('../../src/prototypes/midnight-wash/paint/sharpness.ts', import.meta.url)), out = await build({ configFile: false, logLevel: 'error', build: { write: false, lib: { entry: src, formats: ['es'], fileName: 'x' } } });
const { Sharpness } = await import('data:text/javascript;base64,' + Buffer.from([out].flat()[0].output[0].code).toString('base64')), bad = [], rows = [];
/** ms(scale): what a picture takes. hz: what the screen shows; a picture waits for the next one. */
const card = (name, best, hz, ms, ok, hitch = 0) => {
  const s = new Sharpness(best), seen = [best]; let t = 0, worst = best; for (let i = 0; t < 120; i++) { const d = Math.ceil(Math.max(ms(s.now, t), 1) / (1000 / hz) - 1e-6) / hz + (hitch && i % hitch === 0 ? 0.08 : 0); t += d; if (s.frame(d)) { seen.push(+s.now.toFixed(2)); worst = Math.min(worst, s.now); } }
  rows.push({ name, 'after two minutes': seen.at(-1), lowest: +worst.toFixed(2), changes: seen.length - 1 }); if (!ok(s.now, seen)) bad.push(name);
};
const K = (full) => (q) => 2 + (full - 2) * (q / 2) ** 2;
card('good phone', 2, 60, K(9), (v, l) => v === 2 && l.length === 1); card('good phone, saving its battery', 2, 30, K(9), (v, l) => v === 2 && l.length <= 5);
card('good phone, hitches', 2, 60, K(9), (v, l) => l.length === 1, 30); card('tired phone', 2, 60, K(28), (v) => v < 2 && v >= 1);
card('old phone', 2, 60, K(60), (v) => v >= 0.8 && v < 1.3); card('slow processor, fast card', 2, 60, () => 24, (v, l) => v === 2 && l.length <= 5);
card('gets warm after a minute', 2, 60, (q, t) => K(t > 60 ? 26 : 9)(q), (v) => v < 2 && v >= 1); card('old laptop', 1, 60, (q) => 4 + 26 * q * q, (v) => v < 1 && v >= 0.6);
card('no graphics card', 2, 60, K(700), (v) => v < 1); card('good phone, other windows', 2, 60, (q, t) => (t % 5 < 0.9 ? 400 : 9), (v) => v === 2);
console.table(rows); if (bad.length) { console.log('Wrong: ' + bad.join(', ')); process.exit(1); } console.log('Pixels go only where that helps.');
