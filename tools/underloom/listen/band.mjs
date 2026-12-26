/** Plays a score into an array, the way sound.ts plays it into the browser. */
export const SR = 32000;
/** Music at the slider's default. sound.ts uses the same number. */
export async function band(load) {
  const { bakeNote, bakeBed } = await load('audio/bake.ts'),
    { instruments, nearest } = await load('audio/instruments.ts'),
    { Score } = await load('audio/score.ts'),
    { MUSIC } = await load('audio/levels.ts');
  const shelf = new Map();
  const get = (key, make) => shelf.get(key) ?? (shelf.set(key, make()), shelf.get(key));
  const stats = { get bytes() {
    let n = 0;
    for (const b of shelf.values()) n += b.x.byteLength;
    return n;
  } };
  /** Adds a tape to `out`: `rate` against real time, gain over time from `env(s)`. */
  function lay(out, b, t, rate, env, dur, loop) {
    const from = Math.max(0, Math.round(t * SR)),
      upto = Math.min(out.length, Math.round((t + dur) * SR)),
      step = (b.sr / SR) * rate,
      n = b.x.length;
    for (let i = from; i < upto; i++) {
      let p = (i - from) * step;
      if (loop) p %= n;
      else if (p >= n - 1) break;
      const j = p | 0,
        a = b.x[j],
        c = b.x[j + 1 === n ? 0 : j + 1];
      out[i] += (a + (c - a) * (p - j)) * env((i - from) / SR);
    }
  }
  function play(out, n, k) {
    const inst = instruments[n.inst];
    if (!inst) throw new Error('no instrument ' + n.inst);
    const { at, rate } = nearest(inst, n.midi),
      take = inst.takes > 1 ? Math.floor(Math.abs(Math.sin(n.t * 991)) * inst.takes) : 0,
      b = get(`${n.inst} ${at} ${take}`, () => bakeNote(n.inst, at, take));
    if (inst.held) lay(out, b, n.t, rate, (s) => k * n.gain * Math.min(1, s / n.up, (n.dur - s) / n.down), n.dur, true);
    else lay(out, b, n.t, rate, () => k * n.gain, b.x.length / b.sr / rate, false);
  }
  /**
   * `seconds` of a piece. now(t) → {tension, phase, room, has}. Gives the mix, the parts by themselves (`bed`, `calm`, `hunt`), and the notes.
   */
  function perform(piece, seconds, { seed = 'a', now = () => ({}), parts = false, t0 = 0 } = {}) {
    const state = (t) => ({ tension: 0, phase: 1, room: '', has: () => false, ...now(t) }),
      notes = [],
      mix = new Float32Array(Math.round(seconds * SR)),
      stems = parts ? { bed: new Float32Array(mix.length), calm: new Float32Array(mix.length), hunt: new Float32Array(mix.length) } : null,
      score = new Score(piece, t0, seed, (n) => notes.push(n), state(0)),
      heard = [];
    const levels = {};
    for (let t = 0; t < seconds; t += 0.1) {
      score.update(t0 + t + 0.35, state(t));
      heard.push(score.heard(t0 + t));
      const want = score.beds();
      for (const n of new Set([...Object.keys(want), ...Object.keys(levels)])) (levels[n] ??= []).push([t, want[n] ?? 0]);
    }
    for (const [name, v] of Object.entries(levels)) {
      if (!v.some((e) => e[1] > 0)) continue;
      const b = get(name, () => bakeBed(name));
      const env = (s) => MUSIC * piece.gain * (v[Math.min(v.length - 1, Math.floor(s * 10))]?.[1] ?? 0);
      lay(mix, b, 0, 1, env, seconds, true);
      if (stems) lay(stems.bed, b, 0, 1, env, seconds, true);
    }
    for (const n of notes) {
      n.t -= t0;
      play(mix, n, MUSIC);
      if (stems) play(n.layer < 0 ? stems.hunt : stems.calm, n, MUSIC);
    }
    return { mix, stems, notes, heard, score };
  }
  return { perform, play, lay, get, stats, instruments };
}
