/**
 * The great opponents' warnings, side by side. `fights [dir]` (default out/fights) writes
 *   fights.html      a page for people: a button for every move, sorted by fight and by answer. Silent until one is pressed. It needs no server and no game.
 *   <opponent>.png   the same as pictures: each warning and its blow on one time axis, and how loud it is ten metres off against that fight's music.
 * And it listens for the gesture (audio/bank/warn.ts) in the samples, without looking at what was meant, and holds it against the move's own first answer.
 * Whoever has no voice yet is left out.
 */
import { build } from 'rolldown';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { launch } from '../browser.mjs';
import { band, SR } from './band.mjs';
import { centroid, spectrum } from './ears.mjs';

const HERE = import.meta.dirname,
  GAME = resolve(HERE, '../../../src/prototypes/underloom');
/** The fights' own numbers, without a browser, as boss/judge.mjs gets them. */
async function plans() {
  const dir = mkdtempSync(join(tmpdir(), 'fights-')),
    entry = join(dir, 'entry.ts'),
    file = join(dir, 'plans.mjs');
  writeFileSync(entry, `export { planOf, bosses } from '${GAME.replaceAll('\\', '/')}/bosses/index';`);
  await build({
    input: entry,
    platform: 'node',
    logLevel: 'silent',
    output: { file, format: 'esm', codeSplitting: false },
    resolve: { modules: [resolve(HERE, '../../../node_modules')] },
    plugins: [{ name: 'no-pictures', load: (id) => (/\.(glb|webp|png|css)(\?.*)?$/.test(id) ? { code: 'export default ""', moduleType: 'js' } : null) }],
  });
  return import(pathToFileURL(file));
}
/** What one would do, going by the sound alone. `long`: when the blow comes, s. */
function hear(x, sr, long) {
  const hop = 0.005,
    n = Math.round(0.03 * sr),
    env = [];
  for (let t = 0; t < long; t += hop) {
    let s = 0;
    const i = Math.round(t * sr);
    for (let j = i; j < i + n; j++) s += (x[j] ?? 0) ** 2;
    env.push(10 * Math.log10(s / n + 1e-9));
  }
  const top = Math.max(...env),
    end = env.findLastIndex((v) => v > top - 25) * hop + 0.03,
    // Beats: wherever it gets louder by 5 dB again after having got quieter.
    on = [0];
  let low = env[4],
    high = env[4];
  for (let i = 5; i * hop < end - 0.01; i++) {
    high = Math.max(high, env[i]);
    if (env[i] < high - 5) low = Math.min(low, env[i]);
    else if (low > high - 5) low = high;
    if (env[i] > low + 5 && low < high - 5) (on.push(i * hop), (low = high = env[i]));
  }
  const at = (u) => centroid(spectrum(x, Math.round(u * end * sr), 4096), sr),
    mean = (us) => us.reduce((s, u) => s * at(u), 1) ** (1 / us.length),
    climbs = Math.log2(mean([0.72, 0.78, 0.84]) / mean([0.04, 0.1, 0.16])),
    p = spectrum(x, Math.round(end * 0.3 * sr), 8192),
    // How far its strongest line stands out from what is round it, dB: a note does, a breath doesn't.
    peak = p.indexOf(Math.max(...p)),
    round = [...p.slice(Math.floor(peak * 0.8), Math.ceil(peak * 1.25))].sort((a, b) => a - b),
    note = 10 * Math.log10(p[peak] / round[round.length >> 1]),
    third = (list) => list.reduce((s, v) => s + v, 0) / list.length,
    gaps = on.slice(1).map((t, i) => t - on[i]),
    late = on.filter((t) => t > end * 0.55),
    // In the first half of 'beat' nothing happens; in 'away' and 'duck' it has begun long since.
    early = on.filter((t) => t > 0.02 && t < end * 0.5).length;
  let way = 'nothing';
  if (on.length < 2 && climbs > 0.3) way = 'jump';
  else if (on.length > 3 && climbs < -0.35) way = 'duck';
  else if (!early && late.length) way = 'beat';
  else if (on.length > 4 && third(gaps.slice(0, 4)) > third(gaps.slice(-4)) * 1.5) way = 'away';
  else if (note < 13) way = 'behind';
  return { way, end, tock: late[0] ?? 0, climbs, note, beats: on.length };
}
const b64 = (a) => Buffer.from(a.buffer, a.byteOffset, a.byteLength).toString('base64'),
  small = (x) => b64(Int16Array.from(x, (v) => Math.max(-32768, Math.min(32767, Math.round(v * 32767)))));
/** Rows of the picture, bottom to top, and points across for a second. */
const HIGH = 96,
  FINE = 160,
  LOW_HZ = 45,
  HIGH_HZ = 9000;
function picture(x, sr, seconds) {
  const wide = Math.round(seconds * FINE),
    out = new Uint8Array(wide * HIGH),
    N = 2048,
    pad = new Float32Array(x.length + N);
  pad.set(x, N / 2);
  for (let c = 0; c < wide; c++) {
    const p = spectrum(pad, Math.round((c / FINE) * sr), N);
    for (let r = 0; r < HIGH; r++) {
      const a = (LOW_HZ * (HIGH_HZ / LOW_HZ) ** (r / HIGH) * N) / sr,
        b = (LOW_HZ * (HIGH_HZ / LOW_HZ) ** ((r + 1) / HIGH) * N) / sr;
      let v = 0;
      if (b - a < 1) v = p[a | 0] + (p[(a | 0) + 1] - p[a | 0]) * (a % 1);
      else for (let i = Math.floor(a); i < b; i++) v = Math.max(v, p[i] ?? 0);
      // 62 dB from black to white, the same for everybody.
      out[(HIGH - 1 - r) * wide + c] = Math.max(0, Math.min(255, Math.round(((10 * Math.log10(v + 1e-12) + 80) / 62) * 255)));
    }
  }
  return { wide, high: HIGH, dots: b64(out) };
}

export default async function ({ rest, load }) {
  const dir = resolve(rest[0] ?? 'out/fights'),
    { bank } = await load('audio/bank/index.ts'),
    { bakeSound } = await load('audio/bake.ts'),
    { fade, DUCK } = await load('audio/levels.ts'),
    { overall, windows } = await load('audio/loud.ts'),
    { Biquad } = await load('audio/dsp.ts'),
    { bosses: scores } = await load('audio/scores/bosses.ts'),
    { planOf, bosses } = await plans(),
    { perform } = await band(load),
    bad = [],
    foes = [],
    said = { wake: 'wakes', turn: 'a new phase', squeeze: 'has caught you', hurt: 'hit where it is soft', armour: 'hit where it is hard, or too soon', down: 'thrown down', end: 'is over', settle: 'the second time, parting' };
  mkdirSync(dir, { recursive: true });
  for (const id of bosses) {
    if (!Object.keys(bank).some((n) => n.startsWith(`boss.${id}.`))) continue;
    const plan = await planOf(id),
      wet = id === 'treadler',
      // As the player does it for everything heard under water.
      sink = (x, sr) => {
        const f = new Biquad().set('lowpass', 460, 0.4, sr);
        return wet ? x.map((v) => f.run(v)) : x;
      },
      show = (name, lasts, seconds) => {
        const { x, sr } = bakeSound(name, 0, 32000, lasts),
          far = 20 * Math.log10(fade(10, bank[name].reach)),
          heard = sink(x, sr);
        return { name, x: heard, sr, tape: small(x), long: x.length / sr, line: windows(Float32Array.from({ length: Math.round((seconds + 0.05) * sr) }, (_, i) => heard[i] ?? 0), sr, 0.05, 0.01).map((v) => +(v + far).toFixed(1)), ...picture(heard, sr, seconds) };
      },
      longest = Math.max(...plan.phases.flatMap((f) => Object.values(f.moves).map((m) => m.tell + Math.min(0.5, m.active)))) + 0.1,
      foe = { id, name: plan.name, wet, longest, phases: [], others: [] };
    for (const [n, { says, moves }] of plan.phases.entries()) {
      const r = perform(scores[id], 14, { now: () => ({ phase: n + 1 }), seed: id + n }),
        tune = sink(r.mix, SR),
        level = overall(tune.slice(2 * SR), SR) + 20 * Math.log10(DUCK),
        phase = { says, level: +level.toFixed(1), tune: small(Float32Array.from({ length: r.mix.length >> 1 }, (_, i) => (r.mix[2 * i] + r.mix[2 * i + 1]) / 2)), rate: SR / 2, moves: [] };
      for (const [k, m] of Object.entries(moves)) {
        const name = `boss.${id}.${k}`,
          card = bank[name];
        if (!card) {
          bad.push(`${name} doesn't exist`);
          continue;
        }
        const { x, sr, ...shown } = show(name, m.tell, longest),
          h = hear(x, sr, m.tell),
          want = m.answers[0];
        console.log(`${name.padEnd(22)} ${n + 1}  ${m.tell.toFixed(2)} s  wants ${want.padEnd(7)} sounds like ${h.way.padEnd(8)} ${h.beats} beats, climbs ${h.climbs.toFixed(2)} octaves, its note stands out by ${h.note.toFixed(0)} dB, silent ${((m.tell - h.end) * 1000).toFixed(0)} ms before the blow`);
        if (card.way !== want) bad.push(`${name} was made for '${card.way}', and the move is answered by '${want}'`);
        if (h.way !== want) bad.push(`${name} sounds like '${h.way}', and should like '${want}'`);
        if (m.beat && Math.abs(m.tell - h.tock - m.beat) > 0.045) bad.push(`${name}: the tock is ${(m.tell - h.tock).toFixed(2)} s before the blow, and it can be beaten back from ${m.beat}`);
        if (m.tell - h.end < 0.03 || m.tell - h.end > 0.16) bad.push(`${name} ends ${(m.tell - h.end).toFixed(2)} s before the blow`);
        phase.moves.push({ ...shown, id: k, way: want, does: m.does, harm: m.harm, tell: m.tell, active: Math.min(0.5, m.active), beat: m.beat ?? 0 });
      }
      foe.phases.push(phase);
    }
    for (const [k, what] of Object.entries(said))
      if (bank[`boss.${id}.${k}`]) {
        const { x, sr, ...shown } = show(`boss.${id}.${k}`, k === 'wake' ? plan.wakes : undefined, 3.3);
        void x, sr;
        foe.others.push({ ...shown, id: k, does: what });
      }
    foes.push(foe);
  }
  const page = join(dir, 'fights.html');
  writeFileSync(page, readFileSync(join(HERE, 'fights.html'), 'utf8').replace('/*FOES*/ []', () => JSON.stringify(foes)));
  const browser = await launch({ blind: true });
  try {
    for (const { id } of foes) {
      const p = await browser.newPage({ viewport: { width: 1640, height: 900 }, deviceScaleFactor: 1 });
      p.on('pageerror', (e) => bad.push('the page: ' + e.message));
      await p.goto(pathToFileURL(page).href + '#sheet=' + id);
      await p.waitForFunction(() => document.body.dataset.ready);
      await p.screenshot({ path: join(dir, id + '.png'), fullPage: true });
      await p.close();
    }
  } finally {
    await browser.close();
  }
  console.log(`\n${page}\n${foes.map((f) => join(dir, f.id + '.png')).join('\n')}`);
  return bad;
}
