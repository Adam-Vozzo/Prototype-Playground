/**
 * The notebook in the copy that play.mjs serves. Twice a second: where the hero is, how far they went, how far the head turned, how smooth it ran.
 * Beside that what happened, and four keys for what no number says: 7 bored, 8 lost, 9 lovely, 0 broken. Each of those keeps the picture.
 */
const SAYS = { Digit7: 'bored', Digit8: 'lost', Digit9: 'lovely', Digit0: 'broken' },
  game = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-'),
  t0 = performance.now(),
  now = () => +((performance.now() - t0) / 1000).toFixed(1),
  rows = [],
  n1 = (v) => +v.toFixed(1);
let loom = null,
  off = [],
  last = null,
  yaw = 0,
  pitch = 0,
  turned = 0,
  frames = 0,
  worst = 0,
  before = 0,
  snap = null;

const say = (k, more) => rows.push({ k, t: now(), ...more });
function send(leaving) {
  if (!rows.length) return;
  const body = JSON.stringify({ game, rows: rows.splice(0) });
  // A closing page may only send 64 kB; the pictures are gone by then.
  if (leaving) navigator.sendBeacon('/note', new Blob([body], { type: 'text/plain' }));
  else fetch('/note', { method: 'POST', body }).catch(() => {});
}
const where = () => {
  const p = loom.player.pos,
    b = loom.world?.here;
  // In the room's own metres, as every plan and tool counts them.
  const o = b?.p(0, 0, 0);
  return { room: b?.id ?? loom.area?.id ?? 'title', pos: [n1(p.x - (o?.x ?? 0)), n1(p.y - (o?.y ?? 0)), n1(p.z - (o?.z ?? 0))] };
};
function hook(g) {
  off.forEach((f) => f());
  loom = g;
  last = null;
  const on = (name, f) => off.push(g.bus.on(name, f));
  off = [];
  on('room', (e) => say('on', { what: `into ${e.id}${e.first ? ', first time' : ', again'}` }));
  on('item', (e) => say('on', { what: `got ${e.id}` }));
  on('flag', (e) => say('on', { what: `flag ${e.flag}` }));
  on('talk', (e) => say('on', { what: `${e.open ? 'talks to' : 'done with'} ${e.who?.name ?? e.who?.kind}` }));
  on('death', (e) => e.who === g.player && say('on', { what: `DIED, ${e.cause}${e.by ? ', by ' + (e.by.name ?? e.by.kind) : ''}` }));
  on('hit', (e) => e.target === g.player && say('on', { what: `hurt by ${e.hit.by?.name ?? e.hit.by?.kind ?? e.hit.kind}, ${g.player.hp} left` }));
  on('cycle', (e) => say('on', { what: `the loom: ${e.phase}` }));
  on('boss', (e) => e.state !== 'fight' && say('on', { what: `${e.name}: ${e.state} ${e.phase}` }));
  on('sleep', () => say('on', { what: 'slept' }));
  on('scan', (e) => e.first && say('on', { what: `read ${e.card?.title}` }));
  // The picture has to be taken in the frame that drew it, or the canvas is empty.
  const draw = g.draw.bind(g);
  g.draw = () => {
    draw();
    if (!snap) return;
    const done = snap,
      c = document.createElement('canvas');
    snap = null;
    c.width = 960;
    c.height = Math.round((960 * g.renderer.domElement.height) / g.renderer.domElement.width);
    c.getContext('2d').drawImage(g.renderer.domElement, 0, 0, c.width, c.height);
    done(c.toDataURL('image/jpeg', 0.82));
  };
  say('on', { what: `the game is up, ${innerWidth}x${innerHeight} at ${devicePixelRatio}, ${/firefox/i.test(navigator.userAgent) ? 'Firefox' : /edg/i.test(navigator.userAgent) ? 'Edge' : 'Chrome or its like'}` });
  for (const what of ['pointerlockchange', 'pointerlockerror'])
    document.addEventListener(what, () => say('mouse', { what: what === 'pointerlockerror' ? 'refused' : document.pointerLockElement ? 'taken' : 'given back' }));
}
(function beat(at) {
  requestAnimationFrame(beat);
  const g = window.__loom;
  if (g && g !== loom) hook(g);
  if (before && !document.hidden) {
    frames++;
    worst = Math.max(worst, at - before);
  }
  before = document.hidden ? 0 : at;
  if (!loom?.camera) return;
  const e = loom.camera.matrixWorld.elements,
    y = Math.atan2(-e[8], -e[10]),
    p = Math.asin(Math.max(-1, Math.min(1, -e[9])));
  turned += Math.abs(Math.atan2(Math.sin(y - yaw), Math.cos(y - yaw))) + Math.abs(p - pitch);
  yaw = y;
  pitch = p;
})(0);
setInterval(() => {
  if (!loom?.player || document.hidden) return;
  try {
    const { room, pos } = where();
    say('at', {
      room,
      pos,
      yaw: Math.round((yaw * 180) / Math.PI),
      moved: last?.room === room ? n1(Math.hypot(...pos.map((v, i) => v - last.pos[i]))) : 0,
      turned: +turned.toFixed(2),
      fps: frames * 2,
      worst: Math.round(worst),
      hp: loom.player.hp,
      // A scene, a talk or a menu has the controls: standing still then says nothing.
      ...(loom.input.blocked || loom.director?.on ? { held: 1 } : {}),
    });
    last = { room, pos };
  } catch (e) {
    say('error', { what: 'notebook: ' + e.message });
  }
  turned = frames = worst = 0;
}, 500);
setInterval(() => send(), 3000);
addEventListener('pagehide', () => send(true));
addEventListener('error', (e) => say('error', { what: `${e.message} ${e.filename?.split('/').pop()}:${e.lineno}` }));
addEventListener('unhandledrejection', (e) => say('error', { what: String(e.reason?.message ?? e.reason) }));

const strip = document.createElement('div');
strip.setAttribute('role', 'status');
strip.style.cssText = 'position:fixed;left:50%;bottom:10px;transform:translateX(-50%);z-index:9999;pointer-events:none;font:14px/1.4 system-ui,sans-serif;color:#f4ead0;background:rgb(20 16 12/.78);padding:6px 14px;border-radius:6px;transition:opacity .4s;opacity:0';
document.body.append(strip);
let hush = 0;
const tell = (text, s) => {
  strip.textContent = text;
  strip.style.opacity = 1;
  clearTimeout(hush);
  hush = setTimeout(() => (strip.style.opacity = 0), s * 1000);
};
tell('Playtest notes, if you like: 7 bored, 8 lost, 9 lovely, 0 broken', 12);
addEventListener(
  'keydown',
  (e) => {
    const what = SAYS[e.code];
    if (!what || e.repeat || !loom || /INPUT|TEXTAREA/.test(e.target?.tagName)) return;
    const at = { what, ...where(), yaw: Math.round((yaw * 180) / Math.PI), t: now() };
    snap = (pic) => rows.push({ k: 'mark', ...at, pic });
    tell(`Noted: ${what}`, 1.6);
  },
  true,
);
