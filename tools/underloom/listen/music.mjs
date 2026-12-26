/** Twelve regions: how loud, how full, how alike. `music [filter] [seconds]` */
import { band, SR } from './band.mjs';
import { bandFrames, centroid, db, keeps, onsets, spectrum, thirds } from './ears.mjs';

export default async function ({ rest, load, wav }) {
  const { pieces } = await load('audio/scores/index.ts'),
    { overall, windows } = await load('audio/loud.ts'),
    { perform, instruments } = await band(load),
    want = rest[0] && rest[0] !== 'all' && new RegExp(rest[0]),
    LEN = Number(rest[1] ?? 240),
    bad = [],
    face = {};
  const dir = process.env.WAV;
  console.log('region      quiet  flipped  hunted | layers in   empty   notes/min  centre   lowest..highest third   made');
  for (const [name, piece] of Object.entries(pieces)) {
    if (want && !want.test(name)) continue;
    const t0 = performance.now(),
      room = name === 'reed' ? 'armfoot' : '',
      calm = perform(piece, LEN, { now: () => ({ room }) }),
      after = perform(piece, LEN, { seed: 'b', now: () => ({ room, has: () => true }) }),
      hunt = piece.hunted ? perform(piece, 40, { seed: 'c', now: () => ({ room, tension: 0.8 }), parts: true }) : null;
    if (dir) wav(`${dir}/${name}.wav`, [calm.mix], SR), wav(`${dir}/${name}-after.wav`, [after.mix], SR), hunt && wav(`${dir}/${name}-hunted.wav`, [hunt.mix], SR);
    const L = overall(calm.mix, SR),
      A = overall(after.mix, SR),
      late = hunt && hunt.mix.slice(8 * SR),
      H = hunt ? overall(late, SR) : null,
      peak = Math.max(...[calm.mix, after.mix, hunt?.mix ?? []].map((m) => m.reduce((s, v) => Math.max(s, Math.abs(v)), 0))),
      n = piece.layers.filter((l) => l.off[1] > 0).length,
      inn = calm.heard.map((h) => h.filter((v, i) => v > 0.3 && piece.layers[i].off[1] > 0).length),
      empty = inn.filter((v) => !v).length / inn.length;
    // Its face: the average of its spectrum in third octaves, and how often something starts.
    const avg = bandFrames(calm.mix, SR, 4096, 0.5).reduce((s, b) => s.map((v, i) => v + b[i]), new Float64Array(thirds.length)),
      sum = Math.max(...avg),
      p = spectrum(calm.mix, 20 * SR, 2 ** 20),
      on = onsets(calm.mix.slice(0, 120 * SR), SR);
    face[name] = { b: Array.from(avg, (v) => Math.max(-40, db(v / sum))), rate: on.length / 2 };
    const top = db(Math.max(...avg)),
      span = thirds.filter((_, i) => db(avg[i]) > top - 20);
    let beat = '';
    if (hunt) {
      // Do the notes that hunt you start when they were written to?
      const at = [...new Set(hunt.notes.filter((v) => v.layer < 0 && v.t > 8 && v.gain > 0.25 && v.up < 0.1 | !instruments[v.inst].held).map((v) => Math.round((v.t - 8) * 100) / 100))],
        r = keeps(hunt.stems.hunt.slice(8 * SR), SR, at);
      beat = `  keeps time ${(r * 100).toFixed(0)}%`;
      if (r < 0.4) bad.push(`${name} hunted: the rhythm that was written isn't the one that's heard (${r.toFixed(2)})`);
    }
    const lv = windows(calm.mix, SR, 0.4, 0.4).filter((v) => v > -60),
      mean = lv.reduce((s, v) => s + v, 0) / lv.length;
    face[name].move = Math.sqrt(lv.reduce((s, v) => s + (v - mean) ** 2, 0) / lv.length);
    console.log(
      `${name.padEnd(10)} ${L.toFixed(1).padStart(6)} ${A.toFixed(1).padStart(8)} ${(H?.toFixed(1) ?? 'none').padStart(7)} | ${[...Array(n + 1).keys()].map((k) => Math.round((100 * inn.filter((v) => v === k).length) / inn.length) + '%').join('/').padEnd(12)} ${(empty * 100).toFixed(0).padStart(3)}%  ${(calm.notes.length / (LEN / 60)).toFixed(0).padStart(6)}  ${String(Math.round(centroid(p, SR))).padStart(6)} Hz   ${Math.round(span[0])}..${Math.round(span.at(-1))} Hz   peak ${peak.toFixed(2)}${beat}  ${((performance.now() - t0) / 1000).toFixed(1)} s`,
    );
    if (Math.abs(L + 28) > 1.5) bad.push(`${name} is ${(L + 28).toFixed(1)} dB from the others`);
    if (Math.abs(A - L) > 4) bad.push(`${name} changes loudness by ${(A - L).toFixed(1)} dB when its flag flips`);
    if (H !== null && Math.abs(H + 22) > 1.6) bad.push(`${name} hunted is ${H.toFixed(1)} dB, and should be about -22`);
    if (peak > 1.1) bad.push(`${name} peaks at ${peak.toFixed(2)} before anything else has sounded`);
    if ((name === 'drifts' || name === 'roll') !== !piece.hunted) bad.push(`${name}: hunted layer where there should be none, or none where there should be one`);
    // Loudness must not lurch: the loudest three seconds against the whole.
    const short = Math.max(...windows(calm.mix, SR, 3, 1));
    if (short > L + 9) bad.push(`${name} jumps to ${short.toFixed(1)} dB`);
  }
  const names = Object.keys(face).filter((n) => n !== 'sampler');
  if (names.length > 3) {
    console.log('\nhow unlike: tone (dB apart by third octaves), how often something starts, how much it moves');
    for (const a of names) {
      const gap = (b) => {
        let d = 0;
        // 63 Hz to 6 kHz, where they can be told apart on a telephone or a pair of headphones.
        for (let i = 1; i < 22; i++) d += Math.abs(face[a].b[i] - face[b].b[i]) / 21;
        const r = Math.abs(Math.log2((face[a].rate + 3) / (face[b].rate + 3))),
          m = Math.abs(face[a].move - face[b].move);
        return [b, d, r, m, Math.hypot(d, r * 4, m)];
      };
      const [b, d, r, m, all] = names.filter((n) => n !== a).map(gap).sort((p, q) => p[4] - q[4])[0];
      console.log(`${a.padEnd(10)} starts ${face[a].rate.toFixed(0).padStart(4)}/min, moves ${face[a].move.toFixed(1)} dB   most like ${b.padEnd(9)} tone ${d.toFixed(1)} dB, pace ${r.toFixed(1)} octaves, movement ${m.toFixed(1)} dB: ${all.toFixed(1)}`);
      if (all < 5) bad.push(`${a} could be taken for ${b} (${all.toFixed(1)})`);
    }
  }
  return bad;
}
