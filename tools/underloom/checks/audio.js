// Renders every sound offline and checks that it is audible, not clipped, and ends.
//   node tools/underloom/shot.mjs --script tools/underloom/checks/audio.js
const { recipes, makeDesk } = await import('/src/prototypes/underloom/audio/synth.ts');
const bad = [],
  rows = [];
for (const [name, r] of Object.entries(recipes)) {
  const probe = new OfflineAudioContext(1, 44100 * 10, 44100);
  const dur = r(makeDesk(probe), probe.destination, 0.01, 1);
  const x = (await probe.startRendering()).getChannelData(0);
  let peak = 0,
    end = 0,
    sum = 0,
    cross = 0;
  for (let i = 0; i < x.length; i++) {
    const a = Math.abs(x[i]);
    peak = Math.max(peak, a);
    if (a > 0.002) end = i;
    if (i < dur * 44100) sum += a * a;
    if (i && x[i] > 0 !== x[i - 1] > 0 && i < 44100 * Math.min(dur, 0.3)) cross++;
  }
  const rms = Math.sqrt(sum / (dur * 44100));
  rows.push(`${name.padEnd(16)} peak ${peak.toFixed(2)}  rms ${rms.toFixed(3)}  ${dur.toFixed(2)}s  ends ${(end / 44100).toFixed(2)}  ~${Math.round(cross / 2 / Math.min(dur, 0.3))} Hz`);
  if (!(peak > 0.02) || peak > 2.2 || end / 44100 > dur + 0.35 || !Number.isFinite(peak)) bad.push(name);
}
return rows.join('\n') + '\n' + (bad.length ? 'BAD: ' + bad.join(', ') : 'all ' + rows.length + ' fine');
