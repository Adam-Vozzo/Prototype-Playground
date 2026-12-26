/**
 * The great opponents' warnings, side by side. `fights [dir]` (default out/fights) writes
 *   fights.html      a page for people: a button for every move, sorted by fight and by answer. Silent until one is pressed. It needs no server and no game.
 *                    With them the small sounds of the first hour (hour.mjs), and how everybody's blows come down.
 *   <opponent>.png   the same as pictures: each warning and its blow on one time axis, and how loud it is ten metres off against that fight's music.
 *   hour.png, blows.png   the same for the other two.
 * And it listens for the gesture (audio/bank/warn.ts) in the samples, without looking at what was meant, and holds it against the move's own first answer.
 * At every length it can be asked for: usual, the first time it is shown (a quarter longer), and with the player's own slower warnings on top of that.
 * And it says which two of them are most alike: the same gesture out of two throats should be two sounds.
 */
import { build } from 'rolldown';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { launch } from '../browser.mjs';
import { band, SR } from './band.mjs';
import { bandFrames, centroid, spectrum } from './ears.mjs';
import { HOUR, HOWS, STUFFS } from './hour.mjs';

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
/** Loudness by pitch, in twelfths of an octave from 60 Hz, dB under its loudest, over a few moments. */
function colours(times, x, sr, n) {
  const sum = new Float64Array(84);
  for (const t of times) {
    const p = spectrum(x, Math.round(t * sr), n);
    for (let k = 0; k < sum.length; k++) {
      const a = (60 * 2 ** ((k - 0.5) / 12) * n) / sr,
        b = (60 * 2 ** ((k + 0.5) / 12) * n) / sr;
      let v = 0;
      if (b - a < 1) v = p[a | 0] + (p[(a | 0) + 1] - p[a | 0]) * (a % 1);
      else for (let i = Math.floor(a); i < b; i++) v = Math.max(v, p[i] ?? 0);
      sum[k] += v;
    }
  }
  const db = [...sum].map((v) => 10 * Math.log10(v + 1e-12)),
    top = Math.max(...db);
  return db.map((v) => Math.max(0, 35 + v - top));
}
/** By how many octaves the second has to be moved down to fit the first best. Standing still is given the benefit of the doubt. */
function shifted(a, b) {
  let best = [0, -1];
  for (let s = -26; s <= 26; s++) {
    let ab = 0,
      aa = 1e-9,
      bb = 1e-9;
    for (let k = 0; k < a.length; k++) {
      const v = b[k + s];
      if (v === undefined) continue;
      ((ab += a[k] * v), (aa += a[k] ** 2), (bb += v ** 2));
    }
    const r = (ab / Math.sqrt(aa * bb)) * (1 - Math.abs(s) * 0.002) + (s === 0 ? 0.02 : 0);
    if (r > best[1]) best = [s, r];
  }
  return best[0] / 12;
}
/** 1 for something that repeats itself 33 to 500 times a second, 0 for a breath. */
function voiced(x, at, sr) {
  const n = Math.round(0.05 * sr);
  let best = 0;
  for (let lag = Math.round(sr / 500); lag < sr / 33; lag++) {
    let ab = 0,
      aa = 1e-9,
      bb = 1e-9;
    for (let i = 0; i < n; i += 2) {
      const p = x[at + i] ?? 0,
        q = x[at + i + lag] ?? 0;
      ((ab += p * q), (aa += p * p), (bb += q * q));
    }
    best = Math.max(best, ab / Math.sqrt(aa * bb));
  }
  return best;
}
/** What one would do, going by the sound alone. `long`: when the blow comes, s. */
export function hear(x, sr, long) {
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
    end = env.findLastIndex((v) => v > top - 25) * hop + 0.03;
  // Beats: wherever it gets louder by 5 dB after having got quieter by as much. Once an attack, however steep.
  // What is far below the loudest is something in between, and nobody counts it.
  const floor = top - 13,
    on = [0];
  let low = 0,
    high = env[4],
    falling = false;
  for (let i = 5; i * hop < end - 0.01; i++) {
    const v = Math.max(floor, env[i]);
    if (!falling) {
      high = Math.max(high, v);
      if (v < high - 5) ((falling = true), (low = v));
    } else if (v > low + 5) (on.push(i * hop), (falling = false), (high = v));
    else low = Math.min(low, v);
  }
  // Two notes, and how far apart they are, octaves: the lowest there is, and the loudest that isn't a multiple of it. In 'close' they meet: one comes up, the other down.
  const apart = (u) => {
      const p = spectrum(x, Math.round(u * end * sr), 4096),
        top = Math.max(...p),
        notes = [];
      for (let i = 3; (i * sr) / 4096 < 900; i++)
        if (p[i] > top / 16 && p[i] > p[i - 1] && p[i] >= p[i + 1]) {
          // Between the two bins it lies.
          const [l, m, r] = [p[i - 1], p[i], p[i + 1]].map((v) => Math.log(v + 1e-15));
          notes.push({ f: ((i + (0.5 * (l - r)) / (l - 2 * m + r)) * sr) / 4096, v: m });
        }
      const lo = notes[0]?.f ?? 1,
        other = notes.filter(({ f }) => Math.abs(f / lo - Math.round(f / lo)) > 0.07).sort((a, b) => b.v - a.v)[0];
      return [Math.log2(lo), Math.log2(other?.f ?? lo)];
    },
    mid = (list) => list.sort((a, b) => a - b)[list.length >> 1],
    steps = [0.07, 0.25, 0.43, 0.61, 0.79].map((u) => [u - 0.03, u, u + 0.03].map(apart)).map((l) => [mid(l.map((v) => v[0])), mid(l.map((v) => v[1]))]),
    // Have they come steadily? One of the steps between may be off: where the upper is three times the lower for a moment, it can't be told from a part of it.
    steady = (l) => l.every((v, i) => !i || (v[0] > l[i - 1][0] - 0.1 && v[1] < l[i - 1][1] + 0.1)),
    // The lesser of the two ways.
    narrows = [0, 1, 2, 3].some((k) => steady(steps.filter((_, i) => !k || i !== k))) ? Math.min(steps[4][0] - steps[0][0], steps[0][1] - steps[4][1]) : 0,
    // Slides, first to last; and the beats by themselves: do they come down, or is it the same knock again?
    climbs = shifted(colours([0.04, 0.08, 0.12].map((u) => u * end), x, sr, 4096), colours([0.76, 0.8, 0.84].map((u) => u * end), x, sr, 4096)),
    sinks = on.length > 3 ? shifted(colours(on.slice(0, 3), x, sr, 2048), colours(on.slice(-3), x, sr, 2048)) : 0,
    note = [0.1, 0.25, 0.4, 0.55, 0.7, 0.85].map((u) => voiced(x, Math.round(u * end * sr), sr)).sort((a, b) => a - b)[3],
    third = (list) => list.reduce((s, v) => s + v, 0) / list.length,
    gaps = on.slice(1).map((t, i) => t - on[i]),
    late = on.filter((t) => t > end * 0.55),
    // In the first half of 'beat' nothing happens; in 'away' and 'duck' it has begun long since.
    early = on.filter((t) => t > 0.02 && t < end * 0.5).length;
  // Knocks that close up: the later half of the gaps is much shorter than the earlier half, and hardly one is longer than the one before it.
  const half = gaps.length >> 1,
    closing = on.length > 4 && third(gaps.slice(0, half)) > third(gaps.slice(-half)) * 1.5 && gaps.filter((g, i) => i && g > gaps[i - 1] * 1.15).length <= gaps.length / 5;
  let way = 'nothing';
  if (on.length > 3 && sinks < -0.45) way = 'duck';
  else if (closing) way = 'away';
  else if (on.length < 3 && note > 0.4 && narrows > 0.4) way = 'close';
  else if (on.length < 2 && climbs > 0.3) way = 'jump';
  else if (note < 0.55) way = 'behind';
  else if (!early && late.length) way = 'beat';
  // How far the tock stands out over the pull before it, dB.
  const pull = env.slice(2, Math.round((late[0] ?? 0) / hop) - 8).sort((a, b) => a - b),
    out = late.length ? Math.max(...env.slice(Math.round(late[0] / hop), Math.round(late[0] / hop) + 12)) - (pull[pull.length >> 1] ?? 0) : 0;
  return { way, out, narrows, sinks, end, tock: late[0] ?? 0, climbs, note, beats: on.length, on, env };
}
const b64 = (a) => Buffer.from(a.buffer, a.byteOffset, a.byteLength).toString('base64'),
  small = (x) => b64(Int16Array.from(x, (v) => Math.max(-32768, Math.min(32767, Math.round(v * 32767)))));
/** How much of a blow is shown, s; and Farthing's hop and the pause after it (story/farthing.ts). */
const SHOWN = 0.9,
  STEP = 0.39;
/** Fought under water. */
const WET = new Set(['treadler', 'pike']);
/** As somebody meets them who goes where the plan leads (plan.mjs --walk). Most of it can be done in another order. The Straw Man is for trying things out, and isn't in the game. */
const MET = ['snarl', 'tinea', 'treadler', 'pike', 'carder', 'murrey', 'dowager', 'provost', 'reader', 'kite', 'snell'],
  place = (id) => (MET.includes(id) ? MET.indexOf(id) : MET.length);
/** What the settings offer (ui/settings.ts), and how much longer the first showing is (SHOWN in bosses/fight.ts). */
const SLOW = [1, 1.3, 1.6],
  FIRST = 1.25;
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
    { landings } = await load('bosses/landing.ts'),
    { Stray } = await load('audio/stray.ts'),
    { planOf, bosses } = await plans(),
    { perform } = await band(load),
    bad = [],
    foes = [],
    said = { wake: 'wakes', jam: 'a pin in its wheel', turn: 'a new phase', squeeze: 'has caught you', hurt: 'hit where it is soft', armour: 'hit where it is hard, or too soon', down: 'thrown down', end: 'is over', settle: 'the second time, parting' };
  let lengths = 0;
  mkdirSync(dir, { recursive: true });
  /** What comes down after it, as loud against it as in the game from the same place. */
  const after = (x, sr, then) => {
    if (!then.length) return x;
    const more = then.map((l) => ({ i: Math.round(l.at * sr), x: bakeSound(l.name, 0, 32000, l.lasts).x })),
      all = new Float32Array(Math.max(x.length, ...more.map((l) => l.i + l.x.length)));
    all.set(x);
    for (const l of more) for (let i = 0; i < l.x.length; i++) all[l.i + i] += l.x[i];
    return all;
  };
  for (const id of [...bosses].sort((a, b) => place(a) - place(b))) {
    if (!Object.keys(bank).some((n) => n.startsWith(`boss.${id}.`))) continue;
    const plan = await planOf(id),
      wet = WET.has(id),
      // As the player does it for everything heard under water.
      sink = (x, sr) => {
        const f = new Biquad().set('lowpass', 460, 0.4, sr);
        return wet ? x.map((v) => f.run(v)) : x;
      },
      show = (name, lasts, seconds, then = []) => {
        const { x: dry, sr } = bakeSound(name, 0, 32000, lasts),
          x = after(dry, sr, then),
          far = 20 * Math.log10(fade(10, bank[name].reach)),
          heard = sink(x, sr);
        return { name, x: heard, sr, tape: small(x), long: x.length / sr, line: windows(Float32Array.from({ length: Math.round((seconds + 0.05) * sr) }, (_, i) => heard[i] ?? 0), sr, 0.05, 0.01).map((v) => +(v + far).toFixed(1)), ...picture(heard, sr, seconds) };
      },
      longest = Math.max(...plan.phases.flatMap((f) => Object.values(f.moves).map((m) => m.tell + Math.min(SHOWN, m.active)))) + 0.45,
      foe = { id, name: plan.name, wet, longest, phases: [], others: [] };
    for (const [n, { says, moves }] of plan.phases.entries()) {
      const r = scores[id] ? perform(scores[id], 9, { now: () => ({ phase: n + 1 }), seed: id + n }) : { mix: new Float32Array(2 * SR * 4) },
        tune = sink(r.mix, SR),
        level = overall(tune.slice(2 * SR), SR) + 20 * Math.log10(DUCK),
        phase = { says, level: scores[id] ? +level.toFixed(1) : null, tune: small(Float32Array.from({ length: r.mix.length >> 1 }, (_, i) => (r.mix[2 * i] + r.mix[2 * i + 1]) / 2)), rate: SR / 2, moves: [] };
      for (const [k, m] of Object.entries(moves)) {
        const name = `boss.${id}.${k}`,
          card = bank[name];
        if (!card) {
          bad.push(`${name} doesn't exist`);
          continue;
        }
        const lands = landings(id, k, m).map((l) => ({ name: l.name, lasts: l.lasts, at: m.tell + l.when * m.active })),
          { x, sr, ...shown } = show(name, m.tell, longest, lands),
          // The warning by itself.
          h = hear(x.slice(0, Math.round(m.tell * sr)), sr, m.tell),
          // A pin through the wheel is an answer, but nobody learns that from a sound.
          want = m.answers.find((a) => a !== 'stitch');
        console.log(`${name.padEnd(22)} ${n + 1}  ${m.tell.toFixed(2)} s  wants ${want.padEnd(7)} sounds like ${h.way.padEnd(8)} ${h.beats} beats, climbs ${h.climbs.toFixed(2)} octaves (its beats ${h.sinks.toFixed(2)}), narrows by ${h.narrows.toFixed(1)}, a note by ${h.note.toFixed(2)}, silent ${((m.tell - h.end) * 1000).toFixed(0)} ms before the blow`);
        if (card.way !== want) bad.push(`${name} was made for '${card.way}', and the move is answered by '${want}'`);
        if (h.way !== want) bad.push(`${name} sounds like '${h.way}', and should like '${want}'`);
        const tock = want === 'beat' ? h.tock : h.on.reduce((a, b) => (Math.abs(m.tell - b - m.beat) < Math.abs(m.tell - a - m.beat) ? b : a), 0);
        if (m.beat && Math.abs(m.tell - tock - m.beat) > 0.045) bad.push(`${name}: the tock is ${(m.tell - tock).toFixed(2)} s before the blow, and it can be beaten back from ${m.beat}`);
        if (want === 'beat' && h.out < 3) bad.push(`${name}: the tock is only ${h.out.toFixed(1)} dB over what is before it`);
        if (m.tell - h.end < 0.03 || m.tell - h.end > 0.16) bad.push(`${name} ends ${(m.tell - h.end).toFixed(2)} s before the blow`);
        for (const long of new Set(SLOW.flatMap((s) => [s, s * FIRST]).map((s) => s * m.tell))) {
          const b = bakeSound(name, 0, 32000, long),
            hs = hear(sink(b.x, b.sr), b.sr, long);
          lengths++;
          if (hs.way !== want) bad.push(`${name} at ${long.toFixed(2)} s sounds like '${hs.way}', and should like '${want}' (${hs.beats} beats, climbs ${hs.climbs.toFixed(2)}, beats ${hs.sinks.toFixed(2)}, narrows ${hs.narrows.toFixed(1)}, note ${hs.note.toFixed(2)})`);
          if (long - hs.end < 0.03 || long - hs.end > 0.16) bad.push(`${name} at ${long.toFixed(2)} s ends ${(long - hs.end).toFixed(2)} s before the blow`);
          if (b.x.length / b.sr > long + 0.06) bad.push(`${name} at ${long.toFixed(2)} s is ${(b.x.length / b.sr).toFixed(2)} s long`);
        }
        phase.moves.push({ ...shown, id: k, way: want, does: m.does, harm: m.harm, tell: m.tell, active: Math.min(SHOWN, m.active), beat: m.beat ?? 0 });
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
  /* ---------- besides ---------- */
  const tile = (id, does, x, sr, seconds) => ({ name: id, id, does, tape: small(x), rate: sr, long: x.length / sr, line: windows(Float32Array.from({ length: Math.round((seconds + 0.05) * sr) }, (_, i) => x[i] ?? 0), sr, 0.05, seconds > 10 ? 0.1 : 0.01).map((v) => +v.toFixed(1)), every: seconds > 10 ? 0.1 : 0.01, seconds, ...picture(x, sr, seconds) });
  /** As the player does it (sound.ts, tend): once round and round, and the weather over it. */
  const weather = (name, seconds, sr = 16000) => {
    const { x } = bakeSound(name, 0, 32000),
      far = bank[name].stray,
      stray = new Stray(far),
      low = new Biquad(),
      out = new Float32Array(seconds * sr);
    let at = 0,
      now = stray.step(0.01),
      level = now.level,
      pitch = now.pitch;
    for (let i = 0; i < out.length; i++) {
      if (i % 256 === 0) (now = stray.step(256 / sr)), low.set('lowpass', Math.min(now.tone, sr * 0.45), 0.7, sr);
      ((level += (now.level - level) * 0.001), (pitch += (now.pitch - pitch) * 0.001));
      const j = at | 0;
      out[i] = low.run((x[j] + (x[(j + 1) % x.length] - x[j]) * (at % 1)) * level);
      at = (at + (pitch * 32000) / sr) % x.length;
    }
    return { x: out, sr };
  };
  console.log(`${lengths} warnings heard, at every length the settings can ask for`);
  /** What a voice is like, whatever it says: how its loudness is spread over the third octaves, for each of the commonest gestures, at the same length. */
  const colour = (name) => {
    const { x, sr } = bakeSound(name, 0, 32000, 1.1),
      sum = new Float64Array(24);
    for (const f of bandFrames(x, sr)) f.forEach((v, i) => (sum[i] += v));
    const dbs = [...sum].map((v) => 10 * Math.log10(v + 1e-9)),
      top = Math.max(...dbs);
    return dbs.map((v) => Math.max(-40, v - top));
  };
  for (const way of ['jump', 'away']) {
    const list = foes.flatMap((f) => {
      const m = f.phases.flatMap((p) => p.moves).find((v) => v.way === way);
      return m ? [{ id: f.id, name: m.name, c: colour(m.name), wet: f.wet }] : [];
    });
    const pairs = list.flatMap((a, i) => list.slice(i + 1).map((b) => ({ a: a.name, b: b.name, d: Math.sqrt(a.c.reduce((s, v, k) => s + (v - b.c[k]) ** 2, 0) / 24) }))).sort((p, q) => p.d - q.d);
    console.log(`'${way}': most alike ${pairs.slice(0, 4).map((p) => `${p.a} and ${p.b} ${p.d.toFixed(1)} dB`).join(', ')}; on the whole ${(pairs.reduce((s, p) => s + p.d, 0) / pairs.length).toFixed(1)} dB apart`);
    for (const p of pairs) if (p.d < 4) bad.push(`${p.a} and ${p.b} are nearly the same sound (${p.d.toFixed(1)} dB apart)`);
  }
  const extras = [
    {
      id: 'hour',
      name: 'The first hour',
      text: 'What was silent between waking and the town, and a few further on. All of them small: they come with something one sees, and with the place round them. Here each is by itself, as loud as at arm’s length.',
      groups: HOUR.map(([title, list]) => ({
        title,
        tiles: list.flatMap(([n, does]) => {
          if (!bank[n]) return bad.push(`${n} doesn't exist`), [];
          if (bank[n].stray) {
            const w = weather(n, 40);
            return [tile(n, does, w.x, w.sr, 40)];
          }
          const one = bakeSound(n, 0, 32000),
            x = n === 'step-nib' ? after(one.x, one.sr, Array.from({ length: 7 }, (_, i) => ({ name: n, at: (i + 1) * STEP }))) : one.x;
          return [tile(n, does, x, one.sr, x.length / one.sr > 1.4 ? 5.2 : 1.4)];
        }),
      })),
    },
    {
      id: 'blows',
      name: 'How they come down',
      text: 'Every blow of all twelve, by what it is made of. Only those the game uses are here. With a warning in front of it one hears them further up, each with its move.',
      groups: [],
    },
  ];
  const used = new Map();
  for (const id of bosses)
    for (const { moves } of (await planOf(id)).phases)
      for (const [k, m] of Object.entries(moves))
        for (const l of landings(id, k, m)) {
          const e = used.get(l.name) ?? used.set(l.name, { lasts: 0, by: new Map() }).get(l.name);
          e.lasts = Math.max(e.lasts, l.lasts ?? 0);
          e.by.set(id, (e.by.get(id) ?? new Set()).add(k));
        }
  for (const [stuff, title] of Object.entries(STUFFS)) {
    const tiles = Object.entries(HOWS).flatMap(([how, does]) => {
      const u = used.get(`blow.${stuff}.${how}`);
      if (!u) return [];
      const { x, sr } = bakeSound(`blow.${stuff}.${how}`, 0, 32000, u.lasts || undefined);
      return [tile(how, `${does}: ${[...u.by].map(([w, ks]) => `${w} ${[...ks].join(', ')}`).join('; ')}`, x, sr, Math.max(1, x.length / sr))];
    });
    if (tiles.length) extras[1].groups.push({ title, tiles });
  }
  for (const n of ['thunder', 'pluck']) {
    const { x, sr } = bakeSound(n, 0, 32000);
    (extras[1].groups.at(-1).title === 'Made of nothing' ? extras[1].groups.at(-1) : (extras[1].groups.push({ title: 'Made of nothing', tiles: [] }), extras[1].groups.at(-1))).tiles.push(tile(n, n === 'pluck' ? 'a string of the Court: provost string' : 'the storms of the Crown: kite bolt, bolt2', x, sr, 2.6));
  }
  const page = join(dir, 'fights.html');
  writeFileSync(page, readFileSync(join(HERE, 'fights.html'), 'utf8').replace('/*FOES*/ []', () => JSON.stringify(foes)).replace('/*EXTRAS*/ []', () => JSON.stringify(extras)));
  const browser = await launch({ blind: true });
  try {
    for (const { id } of [...foes, ...extras]) {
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
  console.log(`\n${page}\n${[...foes, ...extras].map((f) => join(dir, f.id + '.png')).join('\n')}`);
  return bad;
}
