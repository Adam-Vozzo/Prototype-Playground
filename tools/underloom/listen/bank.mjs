/** Every one-shot and loop, by itself. */
import { centroid, db, flatness, spectrum } from './ears.mjs';

export default async function ({ part, rest, load, wav }) {
  const { bank } = await load('audio/bank/index.ts'),
    { bakeSound, RATE: sr } = await load('audio/bake.ts'),
    { punch, overall } = await load('audio/loud.ts');
  if (part === 'wav') {
    for (const name of Object.keys(bank).filter((n) => new RegExp(rest[0]).test(n))) wav(`${rest[1] ?? '.'}/${name}.wav`, [bakeSound(name).x], sr);
    return [];
  }
  if (part === 'tells') return tells(bank, bakeSound, sr, (await load('world/plan/index.ts')).regions);
  const bad = [],
    want = rest[0] && new RegExp(rest[0]),
    seen = new Set();
  let bytes = 0,
    spent = 0;
  for (const [name, c] of Object.entries(bank)) {
    if ((want && !want.test(name)) || seen.has(c)) continue;
    seen.add(c);
    const t0 = performance.now(),
      { x } = bakeSound(name, 0),
      ms = performance.now() - t0;
    spent += ms * c.takes;
    bytes += x.byteLength * c.takes;
    let peak = 0,
      flat = 0,
      nan = false;
    for (const v of x) (peak = Math.max(peak, Math.abs(v))), v > 0.975 && flat++, Number.isNaN(v) && (nan = true);
    const level = c.loop ? overall(x, sr) : punch(x, sr),
      p = spectrum(x, 0, 2 ** Math.min(16, Math.ceil(Math.log2(x.length)))),
      // Does it stop, or is it cut off? The last 30 ms against the loudest.
      tail = c.loop ? -99 : db(x.slice(-Math.round(0.042 * sr), -Math.round(0.012 * sr)).reduce((s, v) => s + v * v, 0) / (0.03 * sr)) - db((peak * peak) / 2),
      // A loop must not click where it joins.
      seam = c.loop ? Math.abs(x[0] - x[x.length - 1]) / (peak || 1) : 0;
    console.log(`${name.padEnd(20)} ${level.toFixed(1).padStart(6)} dB (want ${c.level})  peak ${peak.toFixed(2)}  ${(x.length / sr).toFixed(2)} s  centre ${String(Math.round(centroid(p, sr))).padStart(5)} Hz  noise ${flatness(p).toFixed(2)}  ${ms.toFixed(0).padStart(3)} ms${c.loop ? '  loop' : ''}`);
    if (nan || !(peak > 0.002)) bad.push(name + ' is silent or broken');
    else if (Math.abs(level - c.level) > 2) bad.push(`${name} is ${(level - c.level).toFixed(1)} dB off`);
    if (flat > 6) bad.push(name + ' clips');
    if (tail > -26 && !c.tell) bad.push(`${name} is cut off (${tail.toFixed(0)} dB at the end)`);
    if (seam > 0.35) bad.push(`${name} clicks where it joins (${seam.toFixed(2)})`);
  }
  if (!want) {
    const species = 'nib shuttlejaw snips heddle beadle tangle fleece teasel ermine quill spinner shears mordant kermes scald grub moth tatter linkman verger chorister glim eel pike deckle punch kite filament bristletail rubbing'.split(' ');
    for (const s of species) for (const w of ['idle', 'alert', 'tell', 'hurt', 'death']) if (!bank[`${s}.${w}`]) bad.push(`${s}.${w} is missing`);
  }
  console.log(`\n${seen.size} sounds, every take of all of them ${(bytes / 1e6).toFixed(1)} MB and ${(spent / 1000).toFixed(1)} s to make`);
  return bad;
}

/** Shape: loudness over time, and where the pitch goes from where it began. Both free of how high and how loud it is. */
function shape(x, sr) {
  const N = 24,
    size = 1024,
    env = [],
    bright = [],
    rough = [];
  for (let i = 0; i < N; i++) {
    const at = Math.round((i / N) * x.length),
      end = Math.round(((i + 1) / N) * x.length);
    let s = 0;
    for (let j = at; j < end; j++) s += x[j] * x[j];
    env.push(Math.sqrt(s / (end - at)));
    const p = spectrum(x, Math.max(0, Math.min(x.length - size, at)), size);
    bright.push(Math.log2(centroid(p, sr) || 1));
    rough.push(flatness(p));
  }
  // What the ear gets from anything faster than those 24 steps: how fast it beats, and how deep.
  const hop = Math.round(0.004 * sr),
    fine = [];
  for (let i = 0; i + hop <= x.length; i += hop) fine.push(Math.sqrt(x.subarray(i, i + hop).reduce((s, v) => s + v * v, 0) / hop));
  let ups = 0,
    depth = 0;
  for (let i = 3; i < fine.length - 3; i++) {
    const w = fine.slice(i - 3, i + 4);
    if (fine[i] === Math.max(...w) && fine[i] > Math.min(...w) * 1.35) ups++, (depth += 1 - Math.min(...w) / fine[i]);
  }
  const top = Math.max(...env),
    e = env.map((v) => Math.max(0, 1 + db((v / top) ** 2) / 40)),
    w = e.reduce((s, v) => s + v, 0),
    mean = bright.reduce((s, v, i) => s + v * e[i], 0) / w;
  return { e, b: bright.map((v, i) => (v - mean) * e[i]), r: rough.map((v, i) => Math.sqrt(v) * e[i]), mean, dur: x.length / sr, beat: Math.log2(1 + ups / (x.length / sr)), deep: ups ? depth / ups : 0 };
}
const rms = (a, b) => Math.sqrt(a.reduce((s, v, i) => s + (v - b[i]) ** 2, 0) / a.length);
/** 1 is about as different as a knock and a whistle. Pitch counts for little on purpose. */
const apart = (a, b) => Math.hypot(rms(a.e, b.e) * 2.2, rms(a.b, b.b) * 0.8, rms(a.r, b.r) * 1.6, Math.abs(Math.log2(a.dur / b.dur)) * 0.35, Math.min(0.4, Math.abs(a.mean - b.mean) * 0.12), Math.min(0.5, Math.abs(a.beat * a.deep - b.beat * b.deep) * 0.12));

function tells(bank, bakeSound, sr, regions) {
  const names = Object.keys(bank).filter((n) => n.endsWith('.tell')),
    s = Object.fromEntries(names.map((n) => [n.slice(0, -5), shape(bakeSound(n).x, sr)])),
    bad = [],
    together = new Set();
  for (const r of regions) {
    const here = new Set(['nib', 'snips']);
    for (const room of Object.values(r.rooms)) for (const k of Object.keys(room.life ?? {})) here.add(k);
    for (const a of here) for (const b of here) if (a < b) together.add(a + ' ' + b);
  }
  for (const a of Object.keys(s)) {
    const near = Object.keys(s)
        .filter((b) => b !== a)
        .map((b) => [b, apart(s[a], s[b]), together.has(a < b ? `${a} ${b}` : `${b} ${a}`)])
        .sort((p, q) => p[1] - q[1]),
      local = near.find((n) => n[2]);
    console.log(`${a.padEnd(12)} ${s[a].dur.toFixed(2)} s  |${s[a].e.map((v) => ' .:-=+*#%@'[Math.round(v * 9)]).join('')}|  nearest ${near[0][0]} ${near[0][1].toFixed(2)}` + (local ? `, of those it lives with ${local[0]} ${local[1].toFixed(2)}` : ''));
    if (near[0][1] < 0.45) bad.push(`${a} sounds like ${near[0][0]} (${near[0][1].toFixed(2)})`);
    if (local && local[1] < 0.55) bad.push(`${a} sounds like ${local[0]}, and they share a place (${local[1].toFixed(2)})`);
  }
  return bad;
}
