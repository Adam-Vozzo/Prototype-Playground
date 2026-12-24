#!/usr/bin/env node
/**
 * Plays with Underloom's interface the way a person would: real keys, real touches, a pretend pad.
 *
 *   node tools/underloom/ui-check.mjs [menu|talk|lens|bench|trips|pad|touch|sizes|all] [--shots dir]
 *
 * Prints one line per check and exits 1 if any fail. Needs the dev server (UNDERLOOM_URL to point elsewhere).
 * Shares the browser queue with shot.mjs: at most three browsers at once.
 */
import { createRequire } from 'node:module';
import { mkdirSync, openSync, closeSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const part = process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : 'all';
const shots = process.argv.includes('--shots') ? process.argv[process.argv.indexOf('--shots') + 1] : null;
if (shots) mkdirSync(shots, { recursive: true });
const base = process.env.UNDERLOOM_URL ?? 'http://127.0.0.1:5173/';

const locks = '/tmp/underloom-locks';
mkdirSync(locks, { recursive: true });
let mine = null;
async function take() {
  for (;;) {
    for (let i = 0; i < 3; i++) {
      const f = `${locks}/${i}`;
      try {
        const fd = openSync(f, 'wx');
        writeFileSync(fd, String(process.pid));
        closeSync(fd);
        mine = f;
        return;
      } catch {
        try {
          process.kill(+readFileSync(f, 'utf8'), 0);
        } catch (e) {
          if (e.code === 'ESRCH')
            try {
              unlinkSync(f);
            } catch {}
        }
      }
    }
    await new Promise((r) => setTimeout(r, 400 + Math.random() * 400));
  }
}
const drop = () => {
  if (mine)
    try {
      unlinkSync(mine);
    } catch {}
  mine = null;
};
process.on('exit', drop);
for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => process.exit(1));

let bad = 0;
const ok = (name, pass, more = '') => {
  if (!pass) bad++;
  console.log(`${pass ? 'ok  ' : 'FAIL'} ${name}${more === '' ? '' : `  (${typeof more === 'string' ? more : JSON.stringify(more)})`}`);
};

await take();
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });

/** A page with the game stopped; `step(n)` moves it on. */
async function open(size, { touch = false, query = 'area=selvage&debug=1&halt=1', dpr = 1, save = null, reduced = false } = {}) {
  const [width, height] = size.split('x').map(Number);
  const ctx = await browser.newContext({
    viewport: { width, height },
    hasTouch: touch,
    isMobile: touch,
    deviceScaleFactor: dpr,
    reducedMotion: reduced ? 'reduce' : 'no-preference',
  });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => ok('no page error', false, e.message));
  await page.addInitScript((s) => {
    if (s && !localStorage.getItem('underloom:v1')) localStorage.setItem('underloom:v1', JSON.stringify(s));
  }, save);
  for (let tries = 0; ; tries++) {
    await page.goto(`${base}#/underloom?${query}`);
    await page.waitForFunction(() => window.__loom || document.querySelector('.host-status.is-error'), null, { timeout: 60000 });
    const wrong = await page.evaluate(() => (window.__loom ? '' : document.querySelector('.host-status').textContent));
    if (!wrong) break;
    console.log(`     the page would not start: ${wrong.slice(0, 160)}`);
    if (tries) throw new Error('gave up on the page');
    await page.waitForTimeout(15000);
    await page.reload();
  }
  await page.evaluate(() => window.__loom.run(0.2));
  // Two things to meet: somebody to talk to, and something to read.
  await page.evaluate(async () => {
    const g = window.__loom,
      { prop } = await import('/src/prototypes/underloom/sim/props.ts');
    const at = g.player.pos.clone();
    const yaw = g.player.yaw;
    const e = prop(g, 'bell', at.clone().add({ x: Math.sin(yaw) * 5, y: 0, z: Math.cos(yaw) * 5 }));
    e.update = () => e.node.position.copy(e.pos);
    e.scan = () => ({ id: 'test-bell', title: 'Test Bell', sort: 'MECHANISM · BELL', tone: 'lore', text: 'It rings when it is struck, which is all anyone ever asked of it. It has started asking things back.', facts: ['Pitch: low', 'Mood: patient'] });
    window.E = e;
    g.run(0.1);
  });
  const step = (n = 3) => page.evaluate((n) => window.__loom.run(n / 60 - 0.002), n);
  const see = (sel) => page.evaluate((s) => { const e = document.querySelector(s); return !!e && e.checkVisibility({ opacityProperty: false, visibilityProperty: true }); }, sel);
  const js = (f, a) => page.evaluate(f, a);
  const shoot = async (name) => {
    if (!shots) return;
    await page.waitForTimeout(400);
    await js(() => {
      const g = window.__loom;
      g.draw();
      const im = document.querySelector('.shot-im') ?? Object.assign(new Image(), { className: 'shot-im' });
      im.src = g.renderer.domElement.toDataURL('image/png');
      im.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none';
      g.renderer.domElement.after(im);
      return im.decode();
    });
    await page.screenshot({ path: `${shots}/${name}.png` });
  };
  return { page, ctx, step, see, js, shoot };
}
const lines = () => [
  { who: 'Sexton Hob', text: 'I kept this gate shut for forty years.' },
  {
    who: 'Sexton Hob',
    text: 'Then somebody asked me to open it.',
    choices: [
      { label: 'Open it', then: () => void (window.picked = 'open') },
      { label: 'What is past it?', then: () => ((window.picked = 'ask'), [{ who: 'Sexton Hob', text: 'More of it.' }]) },
    ],
  },
];

/* ---------- keyboard and mouse ---------- */
function keys({ page, step, js }) {
  const key = async (k, n = 3) => {
    await page.keyboard.down(k);
    await step(2);
    await page.keyboard.up(k);
    await step(n);
  };
  const focus = () => js(() => document.activeElement?.textContent ?? '');
  return { key, focus };
}
async function menu() {
  const o = await open('1280x720'),
    { page, step, see, js, ctx } = o,
    { key, focus } = keys(o);

  await key('Escape');
  ok('Esc opens the menu', (await see('.ul-menu.is-in')) && (await js(() => window.__loom.input.blocked && window.__loom.ui.busy)));
  ok('the first item has focus', (await focus()) === 'Resume', await focus());
  const t0 = await js(() => window.__loom.time);
  await step(30);
  ok('time stops behind the menu', (await js(() => window.__loom.time)) - t0 < 0.01);
  await key('ArrowDown');
  ok('arrow keys move', /Logbook/.test(await focus()), await focus());
  await key('Enter');
  ok('Enter opens the logbook, empty and saying what to do', /No slips yet/.test(await js(() => document.querySelector('.ul-leaf').textContent)));
  await key('ArrowDown');
  await key('ArrowDown');
  await key('ArrowDown');
  await key('Enter');
  ok('Settings open', await see('.ul-leaf-settings .ul-range'));
  const before = await js(() => window.__loom.save.settings.sound);
  await page.focus('.ul-leaf-settings .ul-range');
  await page.keyboard.press('ArrowLeft');
  ok('a slider answers to the keys', (await js(() => window.__loom.save.settings.sound)) < before);
  await page.click('.ul-seg label:has-text("480")');
  ok('sharpness changes at once', (await js(() => window.__loom.save.settings.pixels)) === 480);
  const inside = [];
  for (let i = 0; i < 24; i++) {
    await page.keyboard.press('Tab');
    inside.push(await js(() => !!document.activeElement.closest('.ul-menu')));
  }
  ok('Tab stays inside the menu', inside.every(Boolean));
  await key('Escape');
  ok('Esc closes the page first', !(await see('.ul-leaf')) && (await see('.ul-menu')), await focus());
  await key('Escape');
  await page.waitForTimeout(260);
  await step(3);
  ok('Esc again resumes, and the game hears keys again', !(await see('.ul-menu')) && !(await js(() => window.__loom.input.blocked)));
  await ctx.close();
}
async function talk() {
  const o = await open('1280x720'),
    { page, step, see, js, shoot, ctx } = o,
    { key, focus } = keys(o);
  await js((src) => {
    window.over = false;
    window.__loom.ui.talk(window.E, new Function(`return (${src})()`)()).then(() => (window.over = true));
  }, lines.toString());
  await step(6);
  const half = await js(() => document.querySelector('.ul-talk-text span').textContent.length);
  ok('words arrive a letter at a time', half > 0 && half < 30, half);
  await key('KeyF', 1);
  ok('a press finishes the sentence', (await js(() => document.querySelector('.ul-coming').textContent)) === '');
  await key('KeyF', 1);
  await key('Space', 1);
  ok('then goes on to the answers', (await js(() => document.querySelectorAll('.ul-answer').length)) === 2);
  await shoot('desk-talk');
  await key('ArrowDown');
  ok('arrows pick an answer', /What is past/.test(await focus()), await focus());
  await key('Digit2', 1);
  ok('number keys answer', (await js(() => window.picked)) === 'ask');
  ok('"Go on" is back, with focus, while the reply types', (await see('.ul-talk-more')) && (await js(() => document.activeElement === document.querySelector('.ul-talk-more') && document.querySelector('.ul-coming').textContent !== '')));
  await step(40);
  await key('Enter', 1);
  await key('Enter', 1);
  await step(4);
  ok('it ends, and lets go of the hero', await js(() => window.over && !window.__loom.ui.busy && !window.__loom.ui.talking));
  await js(() => {
    window.jumps = 0;
    window.__loom.bus.on('jump', () => window.jumps++);
  });
  await step(20);
  ok('the press that ended it did not also jump', (await js(() => window.jumps)) === 0);

  // a list
  await js(() => void window.__loom.ui.choose('Shop', [{ id: 'a', label: 'A', cost: '3 lint' }, { id: 'b', label: 'B', disabled: true }, { id: 'c', label: 'C' }], 'Pick.').then((v) => (window.got = v)));
  await step(3);
  await key('ArrowDown');
  await key('Enter');
  ok("something you can't afford stays put", (await js(() => window.got)) === undefined);
  await key('ArrowDown');
  await key('Enter');
  ok('a list returns what was picked', (await js(() => window.got)) === 'c', await js(() => window.got));
  await js(() => void window.__loom.ui.choose('Shop', [{ id: 'a', label: 'A' }]).then((v) => (window.got = v)));
  await step(3);
  await key('Escape');
  ok('Esc on a list returns nothing', (await js(() => window.got)) === null);
  await page.waitForTimeout(260);
  ok('the list is gone', !(await see('.ul-choose')));
  await ctx.close();
}
async function lens() {
  const o = await open('1280x720'),
    { page, step, see, js, shoot, ctx } = o;
  await js(() => {
    window.scans = [];
    window.__loom.bus.on('scan', (e) => window.scans.push([e.card.id, e.first]));
  });
  await page.keyboard.down('KeyQ');
  await step(24);
  ok('the lens goes up', await see('.is-lens .ul-lens'));
  await shoot('desk-lens-reading');
  await step(90);
  const scans = await js(() => window.scans);
  ok('keeping one thing centred reads it', scans.length > 0, scans);
  ok('its slip shows and is kept', (await see('.ul-slip.is-in')) && (await js((id) => !!window.__loom.save.log[id], scans[0]?.[0] ?? '')));
  await shoot('desk-lens-card');
  await page.keyboard.up('KeyQ');
  await step(4);
  ok('the lens comes down and the slip lingers', !(await see('.is-lens .ul-lens')) && (await see('.ul-slip.is-in')));
  // how long a reading takes, for a thing and for an animal: the lens is held on it with nothing else about
  for (const [what, want] of [
    ['thing', 0.8],
    ['creature', 1.8],
  ]) {
    const took = await js((what) => {
      const g = window.__loom;
      delete g.save.log['test-bell'];
      if (what === 'creature') window.E.tags.add('creature');
      window.scans.length = 0;
      g.input.press('lens');
      let t = 0;
      while (!window.scans.some((s) => s[0] === 'test-bell') && t < 5) {
        g.run(1 / 60 - 0.002);
        t += 1 / 60;
      }
      g.input.press('lens', false);
      g.run(0.3);
      return t;
    }, what);
    ok(`a ${what} takes about ${want} s to read`, took > want - 0.1 && took < want + 0.6, +took.toFixed(2));
  }
  ok('marks are cleaned off', await js(() => window.__loom.things.all.every((e) => !e.skin || e.skin.uniforms.uMark.value.w === 0)));
  await ctx.close();
}
async function bench() {
  const o = await open('1280x720'),
    { page, step, see, js, shoot, ctx } = o,
    { key } = keys(o);
  await key('KeyB');
  ok('B opens the workbench beside the game', (await see('.ul-bench.is-in')) && !(await js(() => window.__loom.ui.busy)));
  const t1 = await js(() => window.__loom.time);
  await step(20);
  ok('and play goes on', (await js(() => window.__loom.time)) > t1 + 0.2);
  await js(() => [...document.querySelectorAll('.ul-fold-head')].find((b) => b.textContent === 'Running').click());
  await js(() => {
    const r = [...document.querySelectorAll('.ul-field')].find((f) => /Run speed/.test(f.textContent)).querySelector('input');
    r.value = '10';
    r.dispatchEvent(new Event('input', { bubbles: true }));
  });
  ok('a knob changes the game', (await js(() => window.__loom.tuning.move.run)) === 10);
  await js(() => [...document.querySelectorAll('.ul-field')].find((f) => /Run speed/.test(f.textContent)).querySelector('button').click());
  ok('Reset puts it back', (await js(() => window.__loom.tuning.move.run)) === 6);
  const n0 = await js(() => window.__loom.things.tagged('creature').length);
  await js(() => {
    [...document.querySelectorAll('.ul-fold-head')].find((b) => /animal/.test(b.textContent)).click();
    [...document.querySelectorAll('.ul-bench button')].find((b) => b.textContent === 'Nib').click();
  });
  await page.waitForFunction(() => /set down|would not/.test(document.querySelector('.ul-bench > .ul-note').textContent), null, { timeout: 20000 });
  await step(3);
  ok('an animal is set down', (await js(() => window.__loom.things.tagged('creature').length)) === n0 + 1);
  await step(12);
  await shoot('desk-bench');
  await js(() => [...document.querySelectorAll('.ul-bench button')].find((b) => /Clear all/.test(b.textContent)).click());
  await step(3);
  ok('and sent home', (await js(() => window.__loom.things.tagged('creature').length)) === 0);
  await key('Escape');
  ok('Esc closes the workbench', !(await see('.ul-bench.is-in')) && !(await see('.ul-menu')));
  await ctx.close();
}

/* ---------- arriving, travelling, starting over, leaving ---------- */
async function trips() {
  const save = { lint: 12, flags: { 'hint:move': 1 }, log: { nib: { title: 'Nib', sort: 'PREY', tone: 'alive', text: 'Small.' } }, settings: { sound: 0.3 } };
  const a = await open('1280x720', { query: 'area=sampler&debug=1&halt=1&title=1', save });
  ok('a saved game offers Continue', /Continue/.test(await a.js(() => document.querySelector('.ul-start .is-main').textContent)));
  await a.page.keyboard.press('Enter');
  await a.page.waitForTimeout(500);
  await a.step(4);
  ok('Enter begins', !(await a.see('.ul-start')) && !(await a.js(() => window.__loom.ui.busy)));
  const press = async (k) => {
    await a.page.keyboard.down(k);
    await a.step(2);
    await a.page.keyboard.up(k);
    await a.step(2);
  };
  await press('Escape');
  const travel = await a.js(() => {
    const b = [...document.querySelectorAll('.ul-item')].find((b) => b.textContent.startsWith('Travel'));
    b?.click();
    return !!b;
  });
  ok('the sampler has Travel', travel);
  await a.shoot('desk-travel');
  const from = await a.js(() => window.__loom.player.pos.toArray());
  const label = await a.js(() => {
    const rows = [...document.querySelectorAll('.ul-leaf button:not(.ul-leaf-back)')];
    rows[3].click();
    return rows[3].textContent;
  });
  await a.page.waitForTimeout(900);
  await a.step(30);
  await a.page.waitForTimeout(900);
  await a.step(30);
  const far = await a.js((from) => Math.hypot(...window.__loom.player.pos.toArray().map((v, i) => v - from[i])), from);
  ok('Travel goes there and hands back control', far > 5 && !(await a.js(() => window.__loom.ui.busy)), { label: label.slice(0, 40), metres: Math.round(far) });
  await press('Escape');
  await a.js(() => [...document.querySelectorAll('.ul-item')].find((b) => b.textContent.startsWith('Start over')).click());
  await a.js(() => [...document.querySelectorAll('.ul-leaf button')].find((b) => /Unpick/.test(b.textContent)).click());
  // it reloads at the plain address, so there's no debug handle to wait for: only the first screen
  const begin = await a.page.waitForFunction(() => /Begin/.test(document.querySelector('.ul-start .is-main')?.textContent ?? ''), null, { timeout: 45000 }).then(() => true, () => false);
  ok('Start over goes back to the first screen, which says Begin', begin);
  const after = await a.js(() => JSON.parse(localStorage.getItem('underloom:v1') ?? '{}'));
  ok('Start over empties the save but keeps settings', !Object.keys(after.log ?? {}).length && !after.lint && after.settings?.sound === 0.3, { log: Object.keys(after.log ?? {}), lint: after.lint, sound: after.settings?.sound });
  await a.ctx.close();

  const b = await open('1280x720', { reduced: true });
  const moving = await b.js(async () => {
    window.__loom.input.press('menu');
    window.__loom.run(0.05);
    window.__loom.input.press('menu', false);
    window.__loom.run(0.05);
    window.__loom.ui.toast('A small thing');
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    return document.getAnimations().filter((x) => x.effect?.target?.closest?.('.ul')).filter((x) => {
      const t = x.effect.getComputedTiming();
      return t.duration > 1 && (x.transitionProperty === undefined || /transform|translate|rotate|scale/.test(x.transitionProperty));
    }).map((x) => `${x.effect.target.className} ${x.transitionProperty ?? x.animationName}`);
  });
  ok('reduced motion: nothing slides', !moving.length, moving);
  // with no typing the answers are there at once, and focus belongs on them
  await b.js(() => window.__loom.input.press('menu'));
  await b.step(2);
  await b.js(() => window.__loom.input.press('menu', false));
  await b.page.waitForTimeout(300);
  await b.step(3);
  await b.js((src) => void window.__loom.ui.talk(window.E, new Function(`return (${src})()`)().slice(1)), lines.toString());
  await b.step(2);
  ok('reduced motion: answers come at once, with focus', await b.js(() => document.activeElement.classList.contains('ul-answer') && !document.querySelector('.ul-talk-more').checkVisibility()));
  const left = await b.js(async () => {
    location.hash = '#/';
    await new Promise((r) => setTimeout(r, 900));
    return { ui: document.querySelectorAll('.ul').length, canvases: document.querySelectorAll('canvas').length, lock: !!document.pointerLockElement };
  });
  ok('leaving takes the whole interface with it', left.ui === 0 && !left.lock, left);
  await b.js(() => {
    window.__loom = undefined;
    location.hash = '#/underloom?area=selvage&debug=1&halt=1';
  });
  await b.page.waitForFunction(() => window.__loom, null, { timeout: 30000 });
  await b.js(() => window.__loom.run(0.2));
  ok('and coming back makes exactly one', (await b.js(() => document.querySelectorAll('.ul .ul-hud').length)) === 1);
  await b.ctx.close();
}

/* ---------- a pad ---------- */
async function pad() {
  const { page, step, see, js, ctx } = await open('1280x720');
  await js(() => {
    const p = { mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) };
    window.P = p;
    navigator.getGamepads = () => [p];
  });
  const tap = async (b, n = 3) => {
    await js((b) => (window.P.buttons[b].pressed = true), b);
    await step(2);
    await js((b) => (window.P.buttons[b].pressed = false), b);
    await step(n);
  };
  await tap(9);
  ok('Start opens the menu', await see('.ul-menu.is-in'));
  await tap(13);
  ok('D-pad moves', /Logbook/.test(await js(() => document.activeElement.textContent)));
  await js(() => (window.P.axes[1] = 0.9));
  await step(60);
  await js(() => (window.P.axes[1] = 0));
  ok('holding the stick repeats', !/Logbook|Pockets/.test(await js(() => document.activeElement.textContent)), await js(() => document.activeElement.textContent));
  await tap(1);
  await page.waitForTimeout(260);
  await step(4);
  ok('B closes it', !(await see('.ul-menu')) && !(await js(() => window.__loom.input.blocked)));
  await js((src) => void window.__loom.ui.talk(window.E, new Function(`return (${src})()`)()), lines.toString());
  await step(3);
  ok('talk shows the pad button', (await js(() => document.querySelector('.ul-talk-more .ul-cap').textContent)) === 'A');
  await tap(0);
  await tap(0);
  await tap(0);
  await tap(13);
  await tap(0, 60);
  ok('A finishes, goes on and answers', (await js(() => window.picked)) === 'ask', await js(() => window.picked));
  await ctx.close();
}

/* ---------- thumbs ---------- */
async function touch() {
  for (const size of ['390x844', '844x390']) {
    const { page, step, see, js, ctx, shoot } = await open(size, { touch: true, dpr: 2 });
    const cdp = await ctx.newCDPSession(page);
    const live = new Map();
    const send = (type) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: [...live].map(([id, p]) => ({ id, x: p.x, y: p.y })) });
    const down = async (id, x, y) => (live.set(id, { x, y }), await send('touchStart'));
    // Chromium hands touch moves to the page on its next frame, so wait for that before stepping the game.
    const move = async (id, x, y) => {
      live.set(id, { x, y });
      await send('touchMove');
      await js(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
    };
    const up = async (id) => (live.delete(id), await send('touchEnd'));
    const mid = (sel) => js((s) => { const r = document.querySelector(s).getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }, sel);
    const [w, h] = size.split('x').map(Number);
    await step(3);
    ok(`${size}: thumbs are shown`, await see('.ul-thumb-jump'));

    // walk with one thumb, look with another, jump with a third, all at once
    const from = await js(() => [window.__loom.player.pos.x, window.__loom.player.pos.z, window.__loom.rigging.yaw]);
    await down(1, w * 0.2, h * 0.7);
    await move(1, w * 0.2, h * 0.7 - 60);
    await step(4);
    ok(`${size}: the stick walks`, (await js(() => window.__loom.input.move.y)) > 0.95, await js(() => window.__loom.input.move));
    await down(2, w * 0.7, h * 0.3);
    await move(2, w * 0.7 + 50, h * 0.3);
    await step(20);
    const [jx, jy] = await mid('.ul-thumb-jump');
    await js(() => {
      window.jumps = 0;
      window.__loom.bus.on('jump', () => window.jumps++);
    });
    await down(3, jx, jy);
    await step(3);
    await up(3);
    await step(3);
    const to = await js(() => [window.__loom.player.pos.x, window.__loom.player.pos.z, window.__loom.rigging.yaw]);
    ok(`${size}: moved, turned and jumped together`, Math.hypot(to[0] - from[0], to[1] - from[1]) > 0.5 && Math.abs(to[2] - from[2]) > 0.15 && (await js(() => window.jumps)) === 1, { turned: +(to[2] - from[2]).toFixed(2), jumps: await js(() => window.jumps) });
    await up(2);
    await up(1);
    await step(4);
    ok(`${size}: letting go stops`, await js(() => window.__loom.input.move.y === 0 && window.__loom.input.virtual.down.size === 0));

    // a tap shorter than a step still counts
    await step(60);
    await down(4, jx, jy);
    await up(4);
    await step(4);
    ok(`${size}: a very quick tap still jumps`, (await js(() => window.jumps)) === 2, await js(() => window.jumps));
    await step(60);

    // aim a pin: hold, drag, let go
    const [px, py] = await mid('.ul-thumb-aim');
    await down(5, px, py);
    await step(10);
    const y0 = await js(() => window.__loom.rigging.yaw);
    await move(5, px - 20, py);
    await move(5, px - 60, py - 10);
    await step(3);
    ok(`${size}: holding Pin aims, dragging turns`, await js((y0) => window.__loom.input.held('aim') && Math.abs(window.__loom.rigging.yaw - y0) > 0.1, y0));
    await up(5);
    await step(4);
    ok(`${size}: letting go throws it`, await js(() => !window.__loom.input.held('aim') && window.__loom.player.pins === window.__loom.player.pinsMax - 1));

    // lens is a switch
    const [lx, ly] = await mid('.ul-thumb-lens');
    await down(6, lx, ly);
    await up(6);
    await step(20);
    ok(`${size}: Lens stays up after a tap`, (await js(() => window.__loom.input.held('lens'))) && (await js(() => document.querySelector('.ul-thumb-lens').getAttribute('aria-pressed'))) === 'true');
    await shoot(`touch-${size}-lens`);
    await down(6, lx, ly);
    await up(6);
    await step(5);
    ok(`${size}: and comes down on the next`, !(await js(() => window.__loom.input.held('lens'))));

    // menu by finger
    const [mx, my] = await mid('.ul-thumb-menu');
    await page.touchscreen.tap(mx, my);
    await step(3);
    ok(`${size}: Menu opens`, await see('.ul-menu.is-in'));
    ok(`${size}: thumbs are put away behind it`, !(await see('.ul-touch')));
    await page.tap('.ul-item:has-text("Controls")');
    await step(2);
    ok(`${size}: Controls describe thumbs`, /thumb/.test(await js(() => document.querySelector('.ul-leaf').textContent)));
    await shoot(`touch-${size}-controls`);
    if (w < 720) await page.tap('.ul-leaf-back');
    await page.tap('.ul-item:has-text("Resume")');
    await page.waitForTimeout(260);
    await step(4);
    ok(`${size}: Resume resumes`, !(await see('.ul-menu')) && (await see('.ul-thumb-jump')));

    // talk by tapping
    await js((src) => void window.__loom.ui.talk(window.E, new Function(`return (${src})()`)()), lines.toString());
    await step(3);
    await page.waitForTimeout(300);
    for (let i = 0; i < 3; i++) {
      const [x, y] = await mid('.ul-talk-text');
      await page.touchscreen.tap(x, y);
      await step(2);
    }
    ok(`${size}: tapping the label talks`, (await js(() => document.querySelectorAll('.ul-answer').length)) === 2);
    await page.tap('.ul-answer:nth-child(1)');
    ok(`${size}: an answer can be tapped`, (await js(() => window.picked)) === 'open');
    await ctx.close();
  }
}

/* ---------- sizes: DESIGN.md §11 ---------- */
async function sizes() {
  const save = {
    log: Object.fromEntries(
      ['Nib|PREY · LINT GRAZER|alive', 'Shuttlejaw|PREDATOR · AMBUSHER|threat', 'Anchor Ring|MECHANISM|use', 'Mooring Bell|MECHANISM|lore'].map((s) => {
        const [title, sort, tone] = s.split('|');
        return [title, { title, sort, tone, text: 'A plain fact, then an odd one, at about the length these usually run to, so the slip is a fair size.', facts: ['Eats: lint', 'Fears: fire'] }];
      }),
    ),
    flags: { 'hint:move': 1 },
  };
  for (const [size, finger] of [
    ['1280x720', false],
    ['844x390', true],
    ['390x844', true],
    ['320x640', true],
  ]) {
    const { page, step, js, ctx, shoot } = await open(size, { touch: finger, dpr: finger ? 2 : 1, save, query: 'debug=1&halt=1&title=1' });
    const least = finger ? 40 : 24;
    const audit = async (where) => {
      await page.waitForTimeout(300);
      const r = await js((least) => {
        const W = innerWidth,
          H = innerHeight,
          small = [],
          out = [],
          hits = [];
        const all = [...document.querySelectorAll('.ul button, .ul a[href], .ul input')].filter((e) => e.checkVisibility({ visibilityProperty: true, opacityProperty: true }) && !e.closest('[inert]'));
        for (const e of all) {
          const box = e.closest('label') && e.type === 'radio' ? e.closest('label') : e;
          const r = box.getBoundingClientRect(),
            name = (e.getAttribute('aria-label') ?? e.textContent ?? '').slice(0, 24) || e.className;
          if (r.width < least - 0.5 || r.height < least - 0.5) small.push(`${name} ${Math.round(r.width)}x${Math.round(r.height)}`);
          if (r.left < -1 || r.right > W + 1) out.push(name);
          // a target is only as good as what's on top of it
          const x = r.x + r.width / 2,
            y = r.y + r.height / 2;
          if (y > 0 && y < H && x > 0 && x < W) {
            const t = document.elementFromPoint(x, y);
            const scroller = e.closest('.ul-leaf-body, .ul-log-index, .ul-bench-scroll, .ul-menu-side, .ul-rows');
            const s = scroller?.getBoundingClientRect();
            if (t && !box.contains(t) && !t.contains(box) && !(s && (y < s.top || y > s.bottom))) hits.push(`${name} under ${t.className || t.tagName}`);
          }
        }
        // panels must fit the screen, and the last thing in each scroller must be reachable
        for (const e of document.querySelectorAll('.ul-choose, .ul-bench, .ul-talk, .ul-leaf, .ul-menu-side, .ul-start, .ul-slip.is-in')) {
          if (!e.checkVisibility({ visibilityProperty: true, opacityProperty: true }) || e.closest('.ul-leaf-body, .ul-log-slip')) continue;
          const r = e.getBoundingClientRect();
          if (r.top < -1 || r.bottom > H + 1) out.push(`${e.className} runs ${Math.round(Math.max(-r.top, r.bottom - H))} px off the screen`);
        }
        for (const s of document.querySelectorAll('.ul-rows, .ul-leaf-body, .ul-bench-scroll, .ul-log-index, .ul-log-slip, .ul-menu-side')) {
          if (!s.checkVisibility({ visibilityProperty: true, opacityProperty: true }) || s.scrollHeight <= s.clientHeight + 1 || !/auto|scroll/.test(getComputedStyle(s).overflowY)) continue;
          const was = s.scrollTop;
          s.scrollTop = 1e6;
          const last = s.lastElementChild.getBoundingClientRect();
          if (last.bottom > H + 1) out.push(`the end of ${s.className} can't be reached`);
          s.scrollTop = was;
        }
        const wide = [...document.querySelectorAll('.ul :is(section, aside, .ul-leaf-body, .ul-menu-side)')].filter((e) => e.checkVisibility() && e.scrollWidth > e.clientWidth + 1).map((e) => e.className);
        return { n: all.length, small, out, hits, wide };
      }, least);
      ok(`${size} ${where}: ${r.n} targets ≥ ${least} px, none clipped, covered or scrolling sideways`, !r.small.length && !r.out.length && !r.hits.length && !r.wide.length, r.small.length + r.out.length + r.hits.length + r.wide.length ? r : '');
      await shoot(`size-${size}-${where.replace(/\W+/g, '-')}`);
    };
    await step(4);
    await audit('first screen');
    await page.click('.ul-start .is-main');
    await page.waitForTimeout(450);
    await step(240);
    await audit('playing');
    await js(() => window.__loom.input.press('menu'));
    await step(2);
    await js(() => window.__loom.input.press('menu', false));
    await step(2);
    await audit('menu');
    for (const name of ['Logbook', 'Pockets', 'Controls', 'Settings', 'Start over']) {
      await js((n) => [...document.querySelectorAll('.ul-item')].find((b) => b.textContent.startsWith(n)).click(), name);
      await audit(name);
      await js(() => document.querySelector('.ul-leaf-back').click());
    }
    await js(() => document.querySelector('.ul-item').click());
    await page.waitForTimeout(260);
    await step(4);
    await js(() => window.__loom.ui.bench());
    await step(20);
    await audit('workbench');
    await js(() => window.__loom.ui.bench());
    await js(() => void window.__loom.ui.choose('The Ha’penny Three', Array.from({ length: 10 }, (_, i) => ({ id: 'n' + i, label: 'Second Button Eye', detail: 'The Lens reads faster and further', cost: '26 lint', disabled: i === 3 })), 'We, one merchant, have what you want.'));
    await step(3);
    await audit('shop');
    await ctx.close();
  }
}

try {
  for (const [name, run] of Object.entries({ menu, talk, lens, bench, trips, pad, touch, sizes })) if (part === 'all' || part === name) await run();
} finally {
  await browser.close();
  drop();
}
console.log(bad ? `${bad} failed` : 'all good');
process.exit(bad ? 1 : 0);
