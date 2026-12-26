/** Eleven fights, phase by phase. `boss [filter]` */
import { band, SR } from './band.mjs';
import { bandFrames, db, keeps, onsets, thirds } from './ears.mjs';

export default async function ({ rest, load, wav }) {
  const { bosses } = await load('audio/scores/bosses.ts'),
    { overall } = await load('audio/loud.ts'),
    { perform, instruments } = await band(load),
    want = rest[0] && new RegExp(rest[0]),
    bad = [];
  for (const [name, piece] of Object.entries(bosses)) {
    if (want && !want.test(name)) continue;
    const end = name.startsWith('ending'),
      seen = [];
    for (const phase of end ? [1] : [1, 2, 3]) {
      const LEN = end ? 75 : 28,
        r = perform(piece, LEN, { now: () => ({ phase }), seed: name + phase, parts: true });
      if (process.env.WAV) wav(`${process.env.WAV}/${name}-${phase}.wav`, [r.mix], SR);
      const L = overall(r.mix.slice(2 * SR), SR),
        peak = r.mix.reduce((s, v) => Math.max(s, Math.abs(v)), 0),
        avg = bandFrames(r.mix, SR, 4096, 0.25).reduce((s, b) => s.map((v, i) => v + b[i]), new Float64Array(thirds.length)),
        top = Math.max(...avg),
        on = onsets(r.mix, SR).length / (LEN / 60),
        at = [...new Set(r.notes.filter((v) => v.gain > 0.3 * piece.gain && (!instruments[v.inst].held || v.up < 0.1)).map((v) => Math.round(v.t * 100) / 100))],
        k = keeps(r.stems.calm, SR, at),
        me = { b: Array.from(avg, (v) => Math.max(-40, db(v / top))), on };
      seen.push(me);
      const was = seen.at(-2),
        change = was ? me.b.reduce((s, v, i) => s + Math.abs(v - was.b[i]), 0) / 24 + 4 * Math.abs(Math.log2((on + 5) / (was.on + 5))) : null;
      console.log(`${name.padEnd(14)} ${phase}  ${L.toFixed(1)} dB  peak ${peak.toFixed(2)}  ${on.toFixed(0).padStart(4)} starts/min  keeps time ${(k * 100).toFixed(0)}%${change !== null ? `  changed by ${change.toFixed(1)}` : ''}  ${r.notes.length} notes`);
      // Some of them have something quiet to say.
      if (!end && (L > -18 || L < -24)) bad.push(`${name} ${phase} is ${L.toFixed(1)} dB, and should be between -24 and -18`);
      if (end && Math.abs(L + 22.5) > 2) bad.push(`${name} is ${L.toFixed(1)} dB, and should be about -22`);
      if (peak > 1.1) bad.push(`${name} ${phase} peaks at ${peak.toFixed(2)}`);
      if (!end && k < 0.3) bad.push(`${name} ${phase}: the written rhythm isn't the one that's heard (${k.toFixed(2)})`);
      if (change !== null && change < 1.5) bad.push(`${name} ${phase} is only more of ${phase - 1} (${change.toFixed(1)})`);
    }
  }
  return bad;
}
