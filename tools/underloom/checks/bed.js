/**
 * Back to one's bed from the menu, by its buttons: from the top of the loom, in the middle of the long fall, from the bed's own room,
 * and not while a scene plays. Nothing is lost, nothing heals, no death is counted, and one can walk away afterwards.
 *   node tools/underloom/shot.mjs --room crown.weathercock --script tools/underloom/checks/bed.js [--film out/bed]
 */
const d = await drive({ draw: !!window.snapshot, god: false, stitches: 'running tacking ladder catch', budget: 200 }),
  { p, w } = d,
  want = (ok, what) => void (ok || d.fail(what)),
  snap = async (name) => void (await window.snapshot?.(name)),
  row = (label) => [...document.querySelectorAll('.ul-menu.is-in .ul-item')].find((b) => b.textContent.startsWith(label)),
  done = [];
const open = async () => {
  // Fades run on the wall clock and this check may run faster: the menu stays shut until the last one is over.
  for (let k = 0; k < 12 && !row('Resume'); k++) {
    await d.tap('menu');
    await d.wait(0.3);
    if (!row('Resume')) await new Promise((r) => setTimeout(r, 250));
  }
  want(row('Resume'), 'the menu did not open');
};
Object.assign(g.save, { bedRoom: '', spawn: 'start' });
await d.start('crown.weathercock', 'kr-6');
await open();
want(!row('Back to your bed'), 'offered a bed before one was slept in');
row('Resume').click();
await d.wait(0.3);

async function home(what, then) {
  const before = { hp: p.hp, lint: p.lint, deaths: g.save.flags.deaths ?? 0 };
  await open();
  row('Back to your bed').click();
  await d.wait(0.3);
  await snap(`${what}-page`);
  const go = document.querySelector('.ul-bed-go');
  want(go && !go.disabled && go.getBoundingClientRect().height >= 40, what + ': no button to press');
  go.click();
  await d.until(() => g.moving, 3);
  for (let k = 0; k < 900 && g.moving; k++) {
    await d.frame();
    await new Promise((r) => setTimeout(r, 20));
  }
  await d.wait(1.5);
  const since = performance.now();
  while (g.input.blocked && performance.now() - since < 4000) {
    await d.frame();
    await new Promise((r) => setTimeout(r, 20));
  }
  want(!g.input.blocked, `${what}: the controls were not given back within 4 s`);
  await d.wait(0.4);
  await snap(`${what}-bed`);
  want(w.here.id === 'thrums.stair' && p.pos.distanceTo(w.here.area.spawns.stair.pos) < 1.6, `${what}: woke in ${w.here.id} at ${p.pos.toArray()}`);
  want(p.grounded && p.move === 'ground' && !p.frozen, `${what}: cannot move (${p.move})`);
  want(p.hp === before.hp && p.lint === before.lint && (g.save.flags.deaths ?? 0) === before.deaths && !g.save.knotRoom, `${what}: it cost something`);
  want(p.pins === p.pinsMax, `${what}: the pins did not come home`);
  const from = p.pos.clone();
  g.input.virtual.y = 1;
  await d.wait(0.6);
  g.input.virtual.y = 0;
  want(p.pos.distanceTo(from) > 0.5, `${what}: could not walk away`);
  then?.();
  done.push(what);
}
Object.assign(g.save, { bedRoom: 'thrums.stair', spawn: 'stair' });
p.lint = g.save.lint = 40;
p.hp = 2;
p.pins = 0;
await home('peak');

await d.start('crown.weathercock', 'kr-6');
p.place(w.here.p(20.5, 102, -1), Math.PI / 2);
await d.wait(3);
want(p.pos.y > 60 && !p.grounded, 'not in the long fall');
await home('falling');
await d.wait(3);
want(w.here.id === 'thrums.stair' && w.here.area.floor > -1000 && p.hp > 0, 'the fall went on without them');

await home('sameroom');

const was = g.director;
g.director = { on: true, step() {}, view() {}, skip() {} };
await open();
row('Back to your bed').click();
await d.wait(0.2);
await snap('scene-page');
want(document.querySelector('.ul-bed-go').disabled, 'offered in the middle of a scene');
g.director = was;
return d.report ? { ...d.report(), done } : { done };
