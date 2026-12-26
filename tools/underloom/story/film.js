// The page side of film.mjs: what every reel in films/ may use. `g`, `T` come from shot.mjs.
//   film(name, start, {every, most, cols, answer, stop})   runs start() (or nothing) and draws a frame every so many seconds into one sheet
//   late()      a save that has met, helped and forgiven everybody: all three endings are open
//   go(room)    go(id) through the dark, and wait until it is built        put(x, y, z, yaw)    use(thing's name)    big(name)    one 960x540 picture
//   pick(label) a `stop` helper that answers the choice on screen
const S = g.save, F = S.flags, E = S.events;
const { directorOf } = await import('/src/prototypes/underloom/story/scenes.ts');
const el = g.renderer.domElement, d = directorOf(g), out = {}, log = [];
const tick = (ms = 0) => new Promise((r) => setTimeout(r, ms));
const vis = (q) => [...document.querySelectorAll(q)].filter((e) => e.offsetParent !== null && e.textContent && +getComputedStyle(e).opacity > 0.3).map((e) => e.textContent).join(' / ');
const V = (x, y, z) => new T.Vector3(x, y, z);
const settle = async (ms = 2500) => { const t0 = performance.now(); while (g.world && !g.world.idle && performance.now() - t0 < ms) { g.world.work?.(16); await tick(); } };
const big = (n) => { const c = document.createElement('canvas'); c.width = 960; c.height = 540; g.run(1 / 60); c.getContext('2d').drawImage((g.draw(), el), 0, 0, 960, 540); out[n] = c.toDataURL('image/jpeg', 0.86); };
async function film(name, start, { every = 1.5, most = 40, answer = 0, cols = 5, stop } = {}) {
  const shots = [], W = 320, H = 180;
  let over = false, t = 0;
  const run = start ? Promise.resolve(start()).then((x) => ((over = true), log.push(name + ' ended ' + x)), (e) => ((over = true), log.push(name + ' broke ' + (e.stack ?? e)))) : null;
  while (t < most && !over) {
    g.drawing = false;
    for (let i = 0; i < every * 60 - 1 && !over; i++) { g.run(1 / 60); if (i % 4 === 0) await tick(); }
    t += every;
    await settle(1500);
    if (g.ui.talking) { document.querySelector('.ul-talk-label')?.click(); await tick(20); }
    const words = vis('.ul-scene-words.is-in, .ul-hear') || (vis('.ul-title.is-in') && 'TITLE ' + vis('.ul-title.is-in'));
    g.run(1 / 60);
    const c = document.createElement('canvas'); c.width = W; c.height = H + 24; const x = c.getContext('2d');
    x.fillStyle = '#111'; x.fillRect(0, 0, W, H + 24); x.drawImage((g.draw(), el), 0, 0, W, H);
    const fade = [...document.querySelectorAll('.ul-fade')].find((e) => +getComputedStyle(e).opacity > 0.5);
    x.fillStyle = '#fff'; x.font = '11px sans-serif'; x.fillText(`${t.toFixed(1)} ${g.area.room ?? g.area.id}${fade ? ' FADE ' + getComputedStyle(fade).backgroundColor : ''}${directorOf(g).on ? '' : ' (off)'}`, 3, H + 10); x.fillText(words.slice(0, 62), 3, H + 21);
    shots.push(c); log.push(`${name} ${t.toFixed(1)} ${g.area.room ?? ''} ${words}`);
    if (g.ui.talking) { for (let k = 0; k < 6; k++) { document.querySelector('.ul-talk-label')?.click(); await tick(10); const a = [...document.querySelectorAll('.ul-talk-choices:not([hidden]) .ul-answer')]; if (a.length) { a[Math.min(answer, a.length - 1)].click(); break; } } }
    if (stop?.(words, t)) break;
  }
  const rows = Math.ceil(shots.length / cols), s = document.createElement('canvas'); s.width = cols * (W + 4); s.height = rows * (H + 28);
  shots.forEach((c, i) => s.getContext('2d').drawImage(c, (i % cols) * (W + 4), Math.floor(i / cols) * (H + 28)));
  out[name] = s.toDataURL('image/jpeg', 0.82);
}
function late() {
  E['#opened'] = 1; F['scene.wake'] = 1;
  F['met.pim'] = F['met.wray'] = F['met.madder'] = F['met.quillon'] = F['met.oakum'] = F['met.threes'] = 3; F['met.hob'] = 2; F['pim.down'] = F['sixth.home'] = 1; F['met.snell'] = 4; F['snell.answer.leave'] = 1;
  for (const h of ['murrey', 'provost', 'treadler', 'reader']) F['forgiven.' + h] = 1;
  for (const f of ['#arrived', '#farthing', '#dyer', '#provost', '#treadler', '#reader', '#caught', '#carder']) E[f] = 1;
  g.player.lent = true;
}
const go = async (id) => { await g.go('world', id, { quiet: true, seconds: 0.1 }); await settle(9000); };
const put = (x, y, z, yaw) => { g.player.place(V(x, y, z), yaw); };
const thingOf = (n) => g.things.all.find((e) => e.name === n && !e.gone);
const use = (n) => { const e = thingOf(n); if (!e) { log.push('no ' + n); return Promise.resolve(); } const p = e.pos; put(p.x + 1.2, p.y - 0.6, p.z - 1.2, 0); return Promise.resolve(e.interact.ready?.() === false ? 'not ready' : e.interact.use(g.player)).then((x) => x ?? 'used', (x) => 'broke ' + x.stack); };
const pick = (label) => { let done = false; return (t) => { const c = [...document.querySelectorAll('.ul-choose button')]; if (c.length && !done && t > 1) { c.find((b) => b.textContent.includes(label))?.click(); done = true; } }; };
