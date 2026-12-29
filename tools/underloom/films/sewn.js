/**
 * Mother Oakum sews up somebody who has just come in at the gate: a picture every so often, with the instruments and the talk.
 *
 *   node tools/underloom/shot.mjs --room selvage.town --script tools/underloom/films/sewn.js --film out/sewn --size 960x540 --query "every=0.7"
 */
const q = new URLSearchParams(location.hash.split('?')[1]),
  every = +(q.get('every') ?? 0.7),
  /** Seconds after which it stops, for whoever only wants the sewing. */
  until = +(q.get('until') ?? 40),
  { fitNotions } = await import('/src/prototypes/underloom/sim/notions.ts'),
  hero = g.player,
  notes = [];
g.save.flags.torn = 1;
fitNotions(g);
hero.hp = 2;
for (let i = 0; i < 40; i++) (g.run(1 / 30), await new Promise((r) => setTimeout(r, 15)));
const her = g.things.all.find((e) => e.kind === 'oakum' && !e.gone);
hero.place(her.pos.clone().add(new T.Vector3(Math.sin(her.yaw) * 3.2, 0.05, Math.cos(her.yaw) * 3.2)), her.yaw + Math.PI);
g.rigging.yaw = hero.yaw;
for (let i = 0; i < 20; i++) g.run(1 / 30);
her.interact.use(g);
let t = 0,
  last = -9,
  n = 0,
  read = 0,
  card = false;
for (; t < until && !card; t += 1 / 30) {
  g.run(1 / 30);
  await new Promise((r) => setTimeout(r, 12));
  if (g.ui.talking && !document.querySelector('.ul-coming').textContent && (read += 1 / 30) > 0.9) {
    read = 0;
    const list = [...document.querySelectorAll('.ul-talk-choices:not([hidden]) .ul-answer')];
    notes.push(t.toFixed(1) + ' ' + document.querySelector('.ul-hear').textContent);
    (list.at(-1) ?? document.querySelector('.ul-talk-more')).click();
  }
  card = /Two Stitches of Health/.test(document.querySelector('.ul-got.is-in')?.textContent ?? '');
  if (t - last < every && !card) continue;
  last = t;
  if (card) await new Promise((r) => setTimeout(r, 400));
  g.draw();
  await window.snapshot(String(n++).padStart(2, '0'));
  notes.push(`${t.toFixed(1)} picture ${n - 1}, ${hero.hp}/${hero.hpMax}`);
  for (const e of n % 6 === 2 ? [hero, her] : []) {
    const u = e.skin.uniforms, c = (o) => o.value.toArray().map((v) => +v.toFixed(2));
    notes.push(`  light on ${e.kind}: around ${c(u.uAmbient)} key ${c(u.uKey)} lift ${u.uLift.value.toFixed(2)}`);
  }
  if (document.querySelector('.is-sewn') && !(n % 4)) {
    const el = document.querySelector('.ul-inst-l'), r = el.getBoundingClientRect(), c = getComputedStyle(el.parentElement);
    notes.push(JSON.stringify([r.x, r.y, r.width, r.height, c.opacity, c.zIndex, el.parentElement.className, [...document.elementsFromPoint(r.x + 20, r.y + 20)].map((e) => e.className)]));
  }
}
notes.push(card ? 'the card was seen' : 'NO CARD');
return notes.join('\n');
