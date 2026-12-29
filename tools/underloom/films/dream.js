/**
 * The dream, flown to its end by a thumb that has got the idea: a picture every so often, with whatever is written on it.
 *
 *   node tools/underloom/shot.mjs --area dream --script tools/underloom/films/dream.js --film out/dream --size 960x540 --query "every=2"
 */
const q = new URLSearchParams(location.hash.split('?')[1]),
  every = +(q.get('every') ?? 2),
  p = g.player,
  i = g.input,
  notes = [],
  words = () => document.querySelector('.ul-dreamt.is-in, .ul-scene-words.is-in')?.textContent ?? '';
let went = null,
  t = 0,
  last = -9,
  n = 0,
  finger = 0,
  heard = '',
  over = 0,
  most = 0;
g.go = async (...a) => ((went = a), true);
for (let k = 0; t < 170 && over < 0.6; k++) {
  const f = p.flight;
  if (f?.on) {
    i.virtual.y = 1;
    if (p.grounded && k % 20 === 0) i.press('jump'), (finger = 0.25);
    if (!p.grounded && !f.holds && finger <= 0 && p.vel.y < 2) i.press('jump'), (finger = 9);
    if (f.holds && finger > 1 && p.vel.y > 7) finger = 0;
    if (finger > 0) finger -= 1 / 30;
    else i.press('jump', false);
  } else {
    i.press('jump', false);
    i.virtual.y = 0;
  }
  g.run(1 / 30);
  t += 1 / 30;
  if (went) over += 1 / 30;
  await new Promise((r) => setTimeout(r, 6));
  const now = words(),
    fresh = now && now !== heard;
  if (now !== heard) (heard = now), now && notes.push(`${t.toFixed(1)} ${now}`);
  if (t - last < every && !fresh) continue;
  last = t;
  if (fresh) await new Promise((r) => setTimeout(r, 550));
  g.draw();
  most = Math.max(most, g.renderer.info.render.triangles);
  await window.snapshot(String(n).padStart(3, '0'));
  notes.push(`${t.toFixed(1)} picture ${n++} at ${p.pos.toArray().map((v) => v.toFixed(0))}`);
}
notes.push('most triangles in a picture: ' + most);
notes.push(went ? 'ends at ' + went[1] : 'NO END');
return notes.join('\n');
