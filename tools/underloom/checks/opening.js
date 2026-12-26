// The opening, flown to its end three ways: by a thumb that has got the idea, by one that never lets go, and by one that only walks.
// Run by scripts/test-underloom-grow.mjs. One browser each would be slow, so the same flight is taken from its start three times.
const p = g.player,
  i = g.input,
  out = [];
const check = (name, value, lo = 1, hi = 1) => {
  const v = typeof value === 'number' ? +value.toFixed(2) : +!!value;
  out.push({ name, value: v, lo, hi, ok: v >= lo && v <= hi });
};
const rest = () => new Promise((r) => setTimeout(r, 1));
g.drawing = false;
g.ui.fade = async (mid) => void (await mid());
const home = g.go.bind(g);
let went = null,
  rung = 0;
const play = g.sound.play.bind(g.sound);
g.sound.play = (name, at, o) => {
  if (name === 'bell-high' && at && o?.gain === 1) rung++;
  return play(name, at, o);
};
for (const how of ['thumb', 'hold', 'walk']) {
  g.go = async (...a) => ((went = a), true);
  went = null;
  rung = 0;
  let t = 0,
    from = null,
    finger = 0,
    high = -99;
  for (let k = 0; k < 60 * 170 && !went; k++) {
    if (k % 40 === 0) await rest();
    const f = p.flight;
    if (f?.on) {
      from ??= t;
      high = Math.max(high, p.pos.y);
      i.virtual.y = 1;
      if (how === 'hold') i.press('jump');
      if (how === 'thumb') {
        if (p.grounded && k % 40 === 0) i.press('jump'), (finger = 0.25);
        if (!p.grounded && !f.holds && finger <= 0 && p.vel.y < 2) i.press('jump'), (finger = 9);
        if (f.holds && finger > 1 && p.vel.y > 7) finger = 0;
        if (finger > 0) finger -= 1 / 60;
        else i.press('jump', false);
      }
    } else if (from !== null) {
      i.press('jump', false);
      i.virtual.y = 0;
    }
    g.run(1 / 60);
    t += 1 / 60;
  }
  i.press('jump', false);
  i.virtual.y = 0;
  if (how === 'thumb') check('dark before it, s', from ?? 0, 9, 13);
  check(`${how}: ends in the Heap`, went?.[1] === 'thrums.heap');
  check(`${how}: seconds from the first light to the Heap`, t - (from ?? t), 45, { thumb: 65, hold: 95, walk: 125 }[how]);
  check(`${how}: bells rung of 29`, rung, { thumb: 25, hold: 17, walk: 10 }[how], 29);
  check(`${how}: never higher than the way goes, m`, high, 0, 115);
  if (how === 'walk') break;
  g.go = home;
  delete g.save.events['#opened'];
  await g.go('sampler', 'opening');
}
return out;
