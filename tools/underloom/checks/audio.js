/**
 * Every sound in the bank through the game's own player, into a file nobody hears: can it be heard, does it clip, does it end?
 *   node tools/underloom/shot.mjs --area sampler --script tools/underloom/checks/audio.js [--query "only=^lint"]
 * And part=wind: five minutes of the wind of the opening. Loudness and brightness must not come round again.
 */
const q = new URLSearchParams(location.hash.split('?')[1]),
  { bank } = await import('/src/prototypes/underloom/audio/bank/index.ts'),
  { windows } = await import('/src/prototypes/underloom/audio/loud.ts'),
  { record, SR } = await import('/tools/underloom/listen/player.js'),
  out = [],
  bad = [];
const at = new T.Vector3(0, 0, -1.5);

if (q.get('part') === 'wind') {
  /** How like itself a curve is, so many steps later: 1 would be a loop. */
  const again = (v, from, to) => {
    const m = v.reduce((s, a) => s + a, 0) / v.length,
      d = v.map((a) => a - m),
      all = d.reduce((s, a) => s + a * a, 0) / d.length;
    let best = [0, 0];
    for (let k = from; k < to; k++) {
      let s = 0;
      for (let i = 0; i + k < d.length; i++) s += d[i] * d[i + k];
      const r = s / (d.length - k) / all;
      if (r > best[0]) best = [r, k];
    }
    return best;
  };
  const LONG = 300,
    STEP = 0.25;
  const curves = async (level) => {
    const { x } = await record(T, { seconds: LONG, ready: [{ name: 'wind' }], cues: [[0.04, (s) => s.layer('wind', level)]] }),
      loud = windows(x.slice(5 * SR), SR, STEP, STEP),
      // Zero crossings, for brightness.
      bright = loud.map((_, w) => {
        let n = 0;
        for (let i = (5 + w * STEP) * SR + 1; i < (5 + (w + 1) * STEP) * SR; i++) if (x[i] > 0 !== x[i - 1] > 0) n++;
        return Math.log2(n + 1);
      });
    return { loud, bright };
  };
  const one = await curves(0.5),
    two = await curves(0.5);
  for (const [what, v] of Object.entries(one)) {
    // From 6 s on: before that a gust is simply still going on. The strip is 11 s long.
    const [r, k] = again(v, 6 / STEP, 120 / STEP),
      strip = again(v, 10.5 / STEP, 11.6 / STEP)[0],
      sorted = [...v].sort((a, b) => a - b),
      // The same five minutes a second time.
      n = Math.min(v.length, two[what].length),
      ma = v.reduce((s, a) => s + a, 0) / v.length,
      mb = two[what].reduce((s, a) => s + a, 0) / two[what].length;
    let ab = 0,
      aa = 0,
      bb = 0;
    for (let i = 0; i < n; i++) (ab += (v[i] - ma) * (two[what][i] - mb)), (aa += (v[i] - ma) ** 2), (bb += (two[what][i] - mb) ** 2);
    const twice = ab / Math.sqrt(aa * bb);
    out.push(`${what.padEnd(6)} goes from ${sorted[Math.floor(n * 0.05)].toFixed(1)} to ${sorted[Math.floor(n * 0.95)].toFixed(1)} ${what === 'loud' ? 'dB' : 'octaves'}; most like itself ${(k * STEP).toFixed(1)} s later, by ${r.toFixed(2)}; once round the strip ${strip.toFixed(2)}; like the next time ${twice.toFixed(2)}`);
    if (r > 0.5 || strip > 0.4 || Math.abs(twice) > 0.5) bad.push(what);
  }
  return out.join('\n') + '\n' + (bad.length ? 'BAD: ' + bad.join(', ') : 'fine');
}

const only = new RegExp(q.get('only') ?? '.'),
  names = Object.keys(bank).filter((n) => only.test(n)),
  /** Time to die away in, s: the room answers for a while. */
  TAIL = 1.6,
  /** Few enough that the shelf holds them all at once. */
  BATCH = 15;
for (let k = 0; k < names.length; k += BATCH) {
  let t = 0.2;
  const some = names.slice(k, k + BATCH).map((name) => {
      const c = bank[name],
        from = Math.ceil(t / 0.04) * 0.04,
        long = c.loop ? 3 : (c.long ?? 0);
      return { name, c, from, long };
    }),
    // How long each is one only knows once it has been made.
    { bakeSound } = await import('/src/prototypes/underloom/audio/bake.ts');
  for (const e of some) {
    e.from = Math.ceil(t / 0.04) * 0.04;
    e.dur = e.c.loop ? 3 : bakeSound(e.name, 0, SR, e.c.long).x.length / SR;
    t = e.from + e.dur * 1.1 + TAIL;
    await new Promise((r) => setTimeout(r));
  }
  const cues = some.flatMap(({ name, c, from, dur }) => {
      if (!c.loop) return [[from, (s) => s.play(name, at, { lasts: c.long })]];
      let going;
      return [
        [from, (s) => (going = s.loop(name, at))],
        [from + dur, () => going.stop()],
      ];
    }),
    { x, l, r } = await record(T, { seconds: t, ready: some.map(({ name, c }) => ({ name, lasts: c.long })), cues });
  for (const { name, c, from, dur } of some) {
    const cut = x.slice(from * SR, Math.round((from + dur * 1.1 + TAIL) * SR)),
      w = windows(cut, SR, 0.1, 0.05),
      top = Math.max(...w),
      last = Math.max(...w.slice(-3));
    let peak = 0;
    for (let i = Math.round(from * SR); i < (from + dur * 1.1 + TAIL) * SR; i++) peak = Math.max(peak, Math.abs(l[i] ?? 0), Math.abs(r[i] ?? 0));
    const off = [top < -55 && 'cannot be heard', peak > 0.99 && 'clips', last > Math.max(-62, top - 22) && 'does not end', !Number.isFinite(peak) && 'is broken'].filter(Boolean);
    if (off.length) bad.push(`${name} ${off.join(' and ')}`);
    out.push(`${name.padEnd(26)} loudest ${top.toFixed(1).padStart(6)} dB  peak ${peak.toFixed(2)}  ${dur.toFixed(2)} s  at the end ${last.toFixed(1)} dB${c.loop ? '  goes round' : ''}${off.length ? '  BAD' : ''}`);
  }
}
return out.join('\n') + '\n' + (bad.length ? 'BAD: ' + bad.slice(0, 40).join('; ') + (bad.length > 40 ? ` and ${bad.length - 40} more` : '') : `all ${names.length} fine`);
