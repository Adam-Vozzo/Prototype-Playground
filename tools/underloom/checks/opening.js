// The opening, flown to its end three ways: by a thumb that has got the idea, by one that never lets go, and by one that only walks. Then once more by
// somebody put under the town, beside it and into the four who hold it, who has to be back over it at once.
// Run by scripts/test-underloom-grow.mjs. One browser each would be slow, so the same flight is taken from its start each time.
const { deck } = await import('/src/prototypes/underloom/areas/dream/town.ts');
const p = g.player,
  i = g.input,
  out = [];
const check = (name, value, lo = 1, hi = 1) => {
  const v = typeof value === 'number' ? +value.toFixed(2) : +!!value;
  out.push({ name, value: v, lo, hi, ok: v >= lo && v <= hi });
};
const rest = () => new Promise((r) => setTimeout(r, 1)),
  said = () => document.querySelector('.ul-dreamt')?.textContent ?? '',
  low = () => p.pos.y - deck.y;
g.drawing = false;
g.ui.fade = async (mid) => void (await mid());
const home = g.go.bind(g);
let went = null,
  rung = 0,
  tolls = 0;
const play = g.sound.play.bind(g.sound);
g.sound.play = (name, at, o) => {
  if (name === 'bell-high' && at && o?.gain === 1) rung++;
  if (name === 'bell-low' && at) tolls++;
  return play(name, at, o);
};
/** One step, with a thumb that does as `how` says. */
let finger = 0;
function step(how, k) {
  const f = p.flight;
  if (f?.on) {
    i.virtual.y = 1;
    if (how === 'hold') i.press('jump');
    if (how === 'thumb') {
      if (p.grounded && k % 40 === 0) i.press('jump'), (finger = 0.25);
      if (!p.grounded && !f.holds && finger <= 0 && p.vel.y < 2) i.press('jump'), (finger = 9);
      if (f.holds && finger > 1 && p.vel.y > 7) finger = 0;
      if (finger > 0) finger -= 1 / 60;
      else i.press('jump', false);
    }
  } else {
    i.press('jump', false);
    i.virtual.y = 0;
  }
  g.run(1 / 60);
}
async function afresh() {
  i.press('jump', false);
  i.virtual.y = 0;
  g.go = home;
  delete g.save.events['#opened'];
  await g.go('dream', 'opening');
  g.go = async (...a) => ((went = a), true);
  went = null;
  rung = tolls = finger = 0;
}
g.go = async (...a) => ((went = a), true);
for (const how of ['thumb', 'hold', 'walk']) {
  if (how !== 'thumb') await afresh();
  let t = 0,
    from = null,
    beneath = 0,
    worst = 0,
    line = '';
  const beats = [];
  for (let k = 0; k < 60 * 200 && !went; k++) {
    if (k % 40 === 0) await rest();
    if (p.flight?.on) from ??= t;
    step(how, k);
    t += 1 / 60;
    if (said() && said() !== line) (line = said()), beats.push(t);
    beneath = p.flight?.on && low() < -2.5 ? beneath + 1 / 60 : 0;
    worst = Math.max(worst, beneath);
  }
  if (how === 'thumb') check('dark before it, s', from ?? 0, 9, 13);
  check(`${how}: ends in the Heap`, went?.[1] === 'thrums.heap');
  check(`${how}: seconds from the first light to the Heap`, t - (from ?? t), 40, { thumb: 75, hold: 100, walk: 140 }[how]);
  check(`${how}: three things to do, said one after the other`, beats.length, 3, 3);
  check(`${how}: small bells rung of 18`, rung, { thumb: 12, hold: 8, walk: 4 }[how], 18);
  check(`${how}: the four are heard tolling`, tolls, 4, 60);
  check(`${how}: longest under the deck, s`, worst, 0, 1.3);
  out.push({ name: `${how}: seconds at which each was said`, value: beats.map((b) => +(b - from).toFixed(1)).join(' '), lo: 0, hi: 0, ok: true });
}
/* and nobody stays where there is nothing */
await afresh();
for (let k = 0; k < 60 * 30 && !p.flight?.on; k++) step('none', k), k % 40 || (await rest());
let longest = 0,
  stuck = 0;
const bad = [
  // under the hull, along it and at both ends; beside it, a little lower than the deck; inside the four; far out
  ...[-40, -20, 0, 20, 40].flatMap((z) => [-12, 0, 12].map((x) => [x, -4, z])),
  ...[-30, 0, 30].flatMap((z) => [-26, 26].map((x) => [x, -3, z])),
  [-65, 20, -6], [65, 20, -26], [67, 20, 18], [-58, 20, 60], [0, -9, 70], [120, 10, 0], [0, 10, 190],
];
for (const [x, y, z] of bad) {
  p.place(deck.clone().add({ x, y, z }), 0);
  let t = 0;
  for (let k = 0; t < 12; k++) {
    step('none', k);
    t += 1 / 60;
    if (k % 60 === 0) await rest();
    // Back means over the town, in the open, and with somewhere to go.
    if (low() > 0 && Math.abs(p.pos.x - deck.x) < 95 && p.pos.z - deck.z < 160 && t > 0.1 && p.vel.length() > 3) break;
  }
  longest = Math.max(longest, t);
  if (t >= 12) stuck++, out.push({ name: `stays at ${[x, y, z]}`, value: 1, lo: 0, hi: 0, ok: false });
}
check(`put under and beside it in ${bad.length} places: never came back`, stuck, 0, 0);
check('longest until one is over the town again, s', longest, 0, 5);
i.press('jump', false);
return out;
