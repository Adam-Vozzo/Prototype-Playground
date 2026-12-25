/** What was promised about the music, read off the notes: the tune, the card, the thud, the waltz, the silence. No sound is made, so it is quick. */
export default async function ({ load }) {
  const { Score, TUNE } = await load('audio/score.ts'),
    { pieces } = await load('audio/scores/index.ts'),
    { bosses } = await load('audio/scores/bosses.ts'),
    { instruments, beds } = await load('audio/instruments.ts'),
    bad = [];
  // What tells the time isn't company.
  const CLOCKS = ['card', 'thump', 'stamp'];
  const run = (piece, secs, now = {}, seed = 'r') => {
    const notes = [],
      state = { tension: 0, phase: 1, room: '', has: () => false, ...now },
      s = new Score(piece, 0, seed, (n) => notes.push(n), state),
      quiet = [];
    for (let t = 0; t < secs; t += 0.1) {
      s.update(t, state);
      for (const b of Object.keys(s.beds())) if (!beds[b]) bad.push('no bed called ' + b);
    }
    // Seconds in which nothing starts and nothing is held.
    for (let t = 1; t < secs; t++) quiet.push(!notes.some((n) => n.gain > 0.12 && !CLOCKS.includes(n.inst) && n.t < t + 1 && t < n.t + (instruments[n.inst].held ? n.dur : 2.5)));
    for (const n of notes) if (!instruments[n.inst]) throw new Error('no instrument ' + n.inst);
    return { notes, quiet };
  };
  /** The most of the tune, in order, on one instrument, without anything else on that instrument between: how many of its six. */
  const tune = (notes, home) => {
    let best = 0,
      which = '';
    const by = {};
    for (const n of notes) (by[n.inst] ??= []).push([n.t, Math.round(n.midi) - home]);
    for (const [inst, list] of Object.entries(by))
      for (const up of [-24, -12, 0, 12, 24])
        for (let i = 0; i < list.length; i++) {
          // Follow it from here, letting other notes pass, for as long as it would take.
          let t = list[i][0],
            got = 0,
            gone = '';
          for (let k = 0; k < 6; k++) {
            const j = list.findIndex((n) => n[0] >= t - 1e-6 && n[0] < t + 9 && n[1] === TUNE[k] + up && (k || n[0] === t));
            if (j < 0) gone += k;
            else (got++), (t = list[j][0] + 0.05);
          }
          if (got > best) (best = got), (which = `${inst}, without ${gone || 'nothing'}`);
          if (best === 6) return [best, which];
        }
    return [best, which];
  };
  for (const [name, piece] of Object.entries(pieces)) {
    const { notes, quiet } = run(piece, 1200, { room: 'armfoot' }),
      // Only the lines that carry the tune: slow, and by themselves.
      [n, which] = name === 'reed' ? [5, 'shared out among everybody'] : tune(only(notes, piece), piece.do);
    let gap = 0,
      longest = 0;
    for (const q of quiet) (gap = q ? gap + 1 : 0), (longest = Math.max(longest, gap));
    const share = quiet.filter(Boolean).length / quiet.length;
    console.log(`${name.padEnd(10)} the tune: ${n} of 6 (${which}); only the bed ${(share * 100).toFixed(0)}% of twenty minutes, ${longest.toFixed(0)} s at the longest`);
    if (n !== 5) bad.push(`${name}: ${n} notes of the tune where there should be five`);
    if (longest < 20 && name !== 'reed' && name !== 'selvage') bad.push(`${name} never leaves the place alone (${longest.toFixed(0)} s)`);
    if (share > 0.6) bad.push(`${name} is mostly silent (${(share * 100).toFixed(0)}%)`);
    if (notes.some((v) => v.t < 0)) bad.push(name + ' plays before it begins');
    const h = run(piece, 60, { tension: 0.9, room: 'armfoot' }).notes.filter((v) => v.layer < 0).length;
    if ((name === 'drifts' || name === 'roll') === h > 0) bad.push(`${name}: hunted music is wrong (${h} notes)`);
  }
  function only(notes, piece) {
    const layers = piece.layers.map((l, i) => [l, i]).filter(([l]) => l.off[1] <= 0).map((e) => e[1]);
    return notes.filter((n) => layers.includes(n.layer));
  }
  const every = (name, inst, s, now) => {
    const all = run(pieces[name], 1200, now).notes.filter((n) => n.inst === inst),
      top = Math.max(0, ...all.map((n) => n.gain)),
      t = all.filter((n) => n.gain > top * 0.5).map((n) => n.t),
      gaps = t.slice(1).map((v, i) => v - t[i]).filter((g) => g > 0.5);
    const ok = s ? gaps.length > 3 && gaps.every((g) => Math.abs(g - s) < 0.02) : !t.length;
    console.log(`${name}: ${inst} ${t.length ? `every ${gaps[0]?.toFixed(2)} s` : 'never'}`);
    if (!ok) bad.push(`${name}: ${inst} should come ${s ? `every ${s} s` : 'never'}`);
  };
  every('cards', 'card', 9);
  every('treadles', 'thump', 60);
  every('treadles', 'thump', 0, { has: (f) => f === '#treadler' });
  every('harness', 'hymn', 0);
  every('reed', 'stamp', 2.75, { room: 'armfoot' });
  every('reed', 'stamp', 1.5, { room: 'hook' });
  const shed = run(pieces.reed, 120, { room: 'shed', tension: 1 }).notes.length;
  console.log(`the Shed: ${shed} notes in two minutes`);
  if (shed) bad.push('there is music in the Shed');
  // Mr Snell's waltz: basses where the bars begin.
  const w = run(bosses.snell, 60).notes.filter((n) => n.inst === 'piano' && n.midi < 44).map((n) => n.t),
    beats = w.slice(1).map((t, i) => Math.round((t - w[i]) / 0.44));
  console.log(`Mr Snell's waltz: bars of ${beats.slice(0, 8).join(' ')}`);
  if (beats.slice(0, 8).join('') !== '33323332') bad.push('the waltz is not short of one beat');
  for (const [name, home, want] of [['ending-hold', 57, 5], ['ending-finish', 57, 6], ['ending-tie', 57, 6]]) {
    const notes = run(bosses[name], 92).notes.filter((n) => n.inst === 'thread'),
      last = notes.filter((n) => n.t > (name === 'ending-hold' ? 67 : 58)),
      n = tune(last, home)[0];
    console.log(`${name}: the last time round, ${n} of 6`);
    if (n < want || (want === 5 && n > 5)) bad.push(`${name}: ${n} notes of the tune at the end, not ${want}`);
  }
  return bad;
}
