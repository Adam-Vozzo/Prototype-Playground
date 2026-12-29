/**
 * What is written on the screen in the first three rooms, and how much of it at once: from waking to the foot of the Stair, picking things up and
 * throwing them on the way like anybody who has just been handed a world. A picture whenever there are two sayings up, and of names and full hands.
 *
 *   node tools/underloom/shot.mjs --room thrums.heap --script tools/underloom/films/tips.js --film out/tips --size 960x540
 *
 * `--query unheld=1`: somebody who never clicks, and has the line about the mouse all the way.
 *
 * A line for each change: when, which room, what stands there. Last the seconds with none, one, two or more of them. The title of a region is a
 * picture and not a saying, and counts only when something is said over it.
 */
const { default: ways } = await import('/tools/underloom/ways/thrums.js'),
  d = await drive({ manual: true, god: false, stitches: '', budget: 300, afterFrame: () => watch(1 / 30) }),
  { p, w } = d,
  spans = [],
  sums = [0, 0, 0, 0, 0],
  kinds = { tip: '.ul-hint.is-in:not(.is-off)', thing: '.ul-prompt.is-in', hands: '.ul-carry.is-in', place: '.ul-place.is-in', news: '.ul-toast.is-in', mouse: '.ul-grab.is-in', title: '.ul-title.is-in' },
  shown = (el) => el && !el.closest('.is-scene') && getComputedStyle(el).display !== 'none' && getComputedStyle(el).visibility !== 'hidden';
let t = 0,
  was = '',
  shots = 0,
  due = -1;
async function watch(dt) {
  t += dt;
  const up = Object.entries(kinds)
    .map(([k, s]) => [k, [...document.querySelectorAll(s)].find(shown)?.textContent])
    .filter(([, text]) => text);
  sums[Math.min(4, up.length)] += dt;
  const key = up.map(([k, text]) => `${k}: ${text}`).join('  |  ');
  if (key !== was) {
    was = key;
    spans.push(`${t.toFixed(1).padStart(6)} ${w.here.id.split('.')[1]}  ${up.length > 1 ? up.length + ' ' : '  '}${key || '-'}`);
    due = up.length > 1 || up.some(([k]) => k === 'place' || k === 'hands') ? t + 0.35 : -1;
  }
  if (due > 0 && t > due && window.snapshot) {
    due = -1;
    await new Promise((r) => setTimeout(r, 420));
    g.draw();
    await window.snapshot(String(shots++).padStart(2, '0'));
  }
}
p.lent = false;
p.stitches.clear();
g.save.stitches = [];
/** To the nearest thing there is to carry, up with it, a few steps, and away with it. */
async function handful(most) {
  const near = g.things.all.filter((o) => o.carry && !o.gone && o.kind !== 'lint' && o.pos.distanceTo(p.pos) < most && Math.abs(o.pos.y - p.pos.y) < 1).sort((a, b) => a.pos.distanceTo(p.pos) - b.pos.distanceTo(p.pos));
  // Some of them run: until there is one in the hands.
  for (const o of near.slice(0, 5)) {
    if (p.carrying || !(await d.find([o.pos.clone()], o.kind, 1.2))) continue;
    d.still();
    await d.wait(0.6);
    await d.tap('use');
    await d.wait(0.3);
  }
  if (!p.carrying) return spans.push(`       nothing to pick up of ${near.map((o) => o.kind).join(', ') || 'nothing'}`), false;
  await d.wait(2.4);
  await d.tap('strike');
  await d.wait(0.8);
  return true;
}
await d.start('thrums.heap');
for (let i = 0; i < 30 * 12; i++) await d.frame();
await d.door('th-1');
await d.wait(1);
// By now they have clicked, and the mouse is caught.
if (!new URLSearchParams(location.hash.split('?')[1]).has('unheld')) Object.defineProperty(g.input, 'locked', { get: () => true, set() {} });
await handful(16);
await d.go(ways['thrums.combings']['th-1>th-2'].slice(0, 3));
await handful(9);
await d.go(ways['thrums.combings']['th-1>th-2'].slice(3, -1));
await d.go([[12.1, 13.2, 7.1]]);
await d.until(() => p.seizedBy, 3);
await d.wait(1.6);
for (let i = 0; p.seizedBy && i < 20; i++) await d.tap('jump');
await d.wait(0.7);
await d.door('th-2');
await d.wait(3);
return d.report({ said: spans, seconds: `none ${sums[0].toFixed(0)}, one ${sums[1].toFixed(0)}, two ${sums[2].toFixed(1)}, three ${sums[3].toFixed(1)}, more ${sums[4].toFixed(1)}`, pictures: shots });
