#!/usr/bin/env node
/**
 * Underloom in Firefox beside Chromium: the same places, from the same spots, then the hands on it. Needs Playwright's own Firefox
 * (`npx playwright install firefox` in the folder browser.mjs names); it never touches a Firefox that is installed for a person, nor a profile.
 *
 *   node tools/underloom/firefox.mjs                              everything: pictures, the hands, a walk through three rooms
 *   node tools/underloom/firefox.mjs --rooms thrums.heap,dye.madder --no-live --no-walk
 *   node tools/underloom/firefox.mjs --only firefox --no-rooms --no-screens --no-live     just the timed walk
 *
 * --out out/firefox   where the pictures and report.json go
 * --size 1600x900     --rooms a,b,c     --only firefox|chromium (no side by side then)
 * --no-screens        leave out the title, the pause menu, the settings and the map
 * --no-rooms          leave out the still pictures of rooms
 * --no-live           leave out keys, mouse look, pointer lock, Esc and the frames of a running game
 * --no-walk           leave out checks/through.js
 * --walk "to=thrums.stair,th-3&knows=running"
 * --freeze            instead of all that: how long the first loading takes, and every freeze on the way from the first flight to the town,
 *                     flown and then walked (films/opening.js) at the pace of somebody playing, with what was going on in each
 * --script f.js      instead of all that: a script as for shot.mjs (g, T, visit, drive) in each browser, after one another, and what it returns.
 *                     --area sampler for the bare floor instead of a room. A line that begins with BAD ends the program with 1.
 *                     --query "a=1&b=2" for more in the address. It should keep the screen's own time if it is to say anything about speed
 *
 * For each picture: <name>.jpg has Firefox left, Chromium middle, and where they differ (six times as bright) right.
 * Each browser is opened once, one after the other. Math.random is seeded in the page, so animals and motes fall alike; the workers keep their own.
 * Pointer lock is the pretend one of browser.mjs, so what a real browser does with the mouse and with Esc is NOT tried here. Speeds only compare.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { cpus } from 'node:os';
import { join, resolve } from 'node:path';
import { handsOff, into, launch, playwright, root, server, sheet, slashed } from './browser.mjs';
import { bundle, rewrite, serve } from './bundle.mjs';
import { drop, take } from './queue.mjs';

const args = {};
for (let i = 2; i < process.argv.length; i++) {
  const k = process.argv[i].replace(/^--/, '');
  args[k] = process.argv[i + 1]?.startsWith('--') || process.argv[i + 1] === undefined ? true : process.argv[++i];
}
const [width, height] = (args.size ?? '1600x900').split('x').map(Number),
  out = resolve(root, args.out ?? 'out/firefox'),
  rooms = (args.rooms ?? 'thrums.heap,thrums.combings,thrums.knot,thrums.tollroad,selvage.town,creel.lowracks,treadles.drygallery,dye.madder,drifts.field').split(','),
  walk = args.walk ?? 'to=thrums.combings,thrums.stair,th-3&knows=running',
  names = args.only ? [args.only] : ['firefox', 'chromium'];
mkdirSync(out, { recursive: true });

const dir = await bundle(),
  base = await server();

/** A page of its own, saves and all, with everything it complains of written down. */
async function open(browser, said, where) {
  const context = await browser.newContext({ viewport: { width, height } }),
    page = await context.newPage();
  await context.addInitScript(() => {
    let a = 1;
    Math.random = () => {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  });
  await serve(context, base, () => dir);
  const note = (type, text) => said.push({ where, type, text: text.slice(0, 500) });
  page.on('pageerror', (e) => note('pageerror', `${e.message} ${(e.stack ?? '').split('\n').slice(0, 3).join(' | ')}`));
  page.on('console', (m) => /error|warning/.test(m.type()) && note(m.type(), m.text()));
  page.on('requestfailed', (r) => note('requestfailed', `${r.url()} ${r.failure()?.errorText}`));
  return { context, page };
}

async function arrive(page, query) {
  const t = Date.now();
  await page.goto(`${base}#/underloom?${query}`, { timeout: 120000 });
  await page.waitForFunction(() => window.__loom || document.querySelector('.host-status.is-error'), null, { timeout: 180000 });
  if (!(await page.evaluate(() => !!window.__loom))) throw new Error('did not start: ' + (await page.textContent('.host-status')));
  return Date.now() - t;
}
/** Wait for the neighbours too, with the game's clock moved on by the same amount in every browser, however long they take. */
const stand = (page) =>
  page.evaluate(async () => {
    const g = window.__loom;
    const built = async () => {
      for (const t0 = performance.now(); g.world && !g.world.idle && performance.now() - t0 < 60000; ) {
        g.world.work(20);
        await new Promise((r) => setTimeout(r, 4));
      }
    };
    for (const seconds of [0.1, 0.5, 0.5]) {
      g.run(seconds);
      // A first arrival plays a short scene with the camera its own way: past it, to where one plays.
      if (g.director?.on) g.director.skip();
      await built();
    }
    g.run(1.5);
    await built();
  });
/** The canvas of a game that stands still is only there in the task that drew it: copy it out, and lay it under the interface for a screenshot. */
async function withInterface(page, file) {
  await page.waitForTimeout(1500);
  await page.evaluate(async () => {
    const g = window.__loom,
      canvas = g.renderer.domElement;
    document.getElementById('still')?.remove();
    g.draw();
    const im = Object.assign(new Image(), { id: 'still', src: canvas.toDataURL('image/png') });
    im.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none';
    canvas.after(im);
    await im.decode();
  });
  await page.screenshot({ path: file });
}

async function pictures(browser, name, got) {
  for (const room of rooms) {
    const { context, page } = await open(browser, got.said, room);
    try {
      const startMs = await arrive(page, `debug=1&halt=1&room=${room}`),
        t = Date.now();
      await stand(page);
      const standMs = startMs + Date.now() - t;
      const r = await page.evaluate(() => {
        const g = window.__loom,
          gl = g.renderer.getContext(),
          dot = new Uint8Array(4),
          finish = () => (gl.bindFramebuffer(gl.FRAMEBUFFER, null), gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, dot));
        g.draw();
        finish();
        const t0 = performance.now();
        for (let i = 0; i < 30; i++) g.draw(), finish();
        const drawMs = (performance.now() - t0) / 30;
        const w = g.world,
          png = g.renderer.domElement.toDataURL('image/png');
        return {
          png,
          drawMs,
          camera: g.camera.position.toArray().map((n) => +n.toFixed(3)),
          size: [g.renderer.domElement.width, g.renderer.domElement.height],
          programs: g.renderer.info.programs?.length,
          standing: [...w.sites.values()].filter((s) => s.ready).map((s) => s.id).sort(),
          trouble: [...w.sites.values()].flatMap((s) => s.trouble ?? []),
          workers: w.works.alone ? 'none (rooms made on the main thread)' : 'yes',
          worstStepMs: Math.round(w.stats.worst),
          madeMs: w.works.tally,
          fonts: [...document.fonts].map((f) => `${f.family} ${f.style} ${f.weight} ${f.status}`).sort(),
        };
      });
      writeFileSync(join(out, `${room}-${name}.png`), Buffer.from(r.png.split(',')[1], 'base64'));
      delete r.png;
      got.rooms[room] = { standMs, ...r };
      console.log(`${name} ${room}: standing after ${(standMs / 1000).toFixed(1)} s, a picture ${r.drawMs.toFixed(1)} ms, ${r.standing.length} rooms standing`);
    } catch (e) {
      got.failed.push(`${room}: ${e.message}`);
      console.log(`${name} ${room} FAILED: ${e.message}`);
    } finally {
      await context.close();
    }
  }
}

async function screens(browser, name, got) {
  const file = (what) => join(out, `${what}-${name}.png`);
  const tap = (page, key) => async () => {
    await page.keyboard.down(key);
    await page.evaluate(() => window.__loom.run(0.05));
    await page.keyboard.up(key);
    await page.evaluate(() => window.__loom.run(1));
  };
  // The title page as anybody opens it, running by itself.
  let { context, page } = await open(browser, got.said, 'title');
  try {
    await page.goto(`${base}#/underloom`, { timeout: 120000 });
    await page.waitForSelector('.ul-start', { timeout: 180000 });
    await page.evaluate(() => document.fonts.ready.then(() => undefined));
    await page.waitForTimeout(6000);
    await page.screenshot({ path: file('title') });
  } catch (e) {
    got.failed.push(`title: ${e.message}`);
  } finally {
    await context.close();
  }
  ({ context, page } = await open(browser, got.said, 'screens'));
  try {
    await arrive(page, 'debug=1&halt=1&room=thrums.heap');
    await stand(page);
    await page.evaluate(() => window.__loom.run(1));
    await withInterface(page, file('hud'));
    await tap(page, 'KeyM')();
    await page.evaluate(() => window.__loom.run(3));
    await withInterface(page, file('map'));
    await tap(page, 'Escape')();
    await tap(page, 'Escape')();
    await withInterface(page, file('menu'));
    const settings = page.getByRole('button', { name: /settings/i }).first();
    if (await settings.count()) {
      await settings.click({ force: true });
      await page.evaluate(() => window.__loom.run(0.5));
      await withInterface(page, file('settings'));
    } else got.failed.push('settings: no such button in the menu');
  } catch (e) {
    got.failed.push(`screens: ${e.message}`);
  } finally {
    await context.close();
  }
}

/** The game running by itself, with real key and mouse events. */
async function live(browser, got) {
  const { context, page } = await open(browser, got.said, 'live'),
    r = (got.live = {});
  const state = () =>
    page.evaluate(() => {
      const g = window.__loom,
        p = g.player;
      return {
        at: p.pos.toArray(),
        yaw: g.rigging.yaw,
        pitch: g.rigging.pitch,
        locked: g.input.locked,
        refused: g.input.refused,
        panel: [...document.querySelectorAll('.ul [role=dialog]:not([inert])')].map((e) => e.getAttribute('aria-label') ?? e.className).join(', ') || 'none',
        room: g.world?.here?.id,
      };
    });
  const hold = async (key, ms) => {
    await page.keyboard.down(key);
    await page.waitForTimeout(ms);
    await page.keyboard.up(key);
  };
  const far = (a, b) => +Math.hypot(a.at[0] - b.at[0], a.at[2] - b.at[2]).toFixed(2);
  try {
    await arrive(page, 'debug=1&room=thrums.heap');
    await page.waitForFunction(() => window.__loom.world?.idle, null, { timeout: 60000 });
    await page.waitForTimeout(1500);
    await page.evaluate(() => window.__loom.director?.on && window.__loom.director.skip());
    await page.waitForTimeout(2500);
    const frames = () =>
      page.evaluate(
        () =>
          new Promise((done) => {
            const gaps = [];
            let last = performance.now();
            const t0 = last,
              tick = (now) => {
                gaps.push(now - last);
                last = now;
                if (now - t0 < 4000) requestAnimationFrame(tick);
                else done({ perSecond: +((gaps.length * 1000) / (now - t0)).toFixed(1), longestMs: Math.round(Math.max(...gaps.slice(1))) });
              };
            requestAnimationFrame(tick);
          }),
      );
    r.frames = await frames();
    const a = await state();
    await hold('KeyW', 1200);
    const b = await state();
    r.walkedW = far(a, b);
    await page.keyboard.down('ShiftLeft');
    await hold('KeyS', 1200);
    await page.keyboard.up('ShiftLeft');
    const c = await state();
    r.sprintedBack = far(b, c);
    await page.waitForTimeout(500);
    const ground = (await state()).at[1];
    await page.keyboard.down('Space');
    let top = ground;
    for (let i = 0; i < 12; i++) await page.waitForTimeout(60), (top = Math.max(top, (await state()).at[1]));
    await page.keyboard.up('Space');
    r.jumped = +(top - ground).toFixed(2);
    await page.mouse.click(width / 2, height / 2);
    await page.waitForTimeout(400);
    const d = await state();
    r.clickTakesMouse = d.locked;
    for (let i = 1; i <= 10; i++) await page.mouse.move(width / 2 + i * 20, height / 2 + i * 6), await page.waitForTimeout(30);
    await page.waitForTimeout(400);
    const e = await state();
    r.mouseTurned = { yaw: +(e.yaw - d.yaw).toFixed(3), pitch: +(e.pitch - d.pitch).toFixed(3) };
    // Esc as a key the page hears
    await hold('Escape', 120);
    await page.waitForTimeout(600);
    const f = await state();
    r.escOpens = { panel: f.panel, mouseGivenBack: !f.locked };
    await hold('Escape', 120);
    await page.waitForTimeout(800);
    const h = await state();
    r.escAgainCloses = { panel: h.panel, mouseTaken: h.locked };
    // The browser taking the mouse back by itself, which is what its own Esc does while the mouse is held
    await page.evaluate(() => document.exitPointerLock());
    await page.waitForTimeout(600);
    r.browserTakesMouse = (await state()).panel;
    await hold('Escape', 120);
    await page.waitForTimeout(800);
    await hold('KeyM', 120);
    await page.waitForTimeout(1500);
    r.mOpensMap = (await state()).panel;
    await hold('Escape', 120);
    await page.waitForTimeout(800);
    r.mapClosed = (await state()).panel;
    // Sprint held, then the right button to aim: does the page get to stop the browser's own menu?
    await page.evaluate(() => {
      window.menus = [];
      window.__loom.renderer.domElement.addEventListener('contextmenu', (ev) => window.menus.push(ev.shiftKey));
    });
    for (const shift of [false, true]) {
      if (shift) await page.keyboard.down('ShiftLeft');
      await page.mouse.down({ button: 'right' });
      await page.waitForTimeout(200);
      const aim = await page.evaluate(() => window.__loom.input.held('aim'));
      await page.mouse.up({ button: 'right' });
      if (shift) await page.keyboard.up('ShiftLeft');
      await page.waitForTimeout(200);
      const heard = await page.evaluate(() => window.menus.splice(0).length > 0);
      r[shift ? 'shiftRightClick' : 'rightClick'] = { aims: aim, pageCanStopBrowserMenu: heard };
    }
    r.sound = await page.evaluate(() => window.__loom.sound.state?.() ?? null);
  } catch (e) {
    got.failed.push(`live: ${e.message}`);
  } finally {
    await context.close();
  }
}

/** Whole machine, including other jobs running alongside this browser. */
function loadSinceNow() {
  const read = () => cpus().reduce(([idle, all], { times: t }) => [idle + t.idle, all + t.idle + t.user + t.nice + t.sys + t.irq], [0, 0]);
  const [idle, all] = read();
  return () => {
    const [i, a] = read();
    return a > all ? Math.round(100 * (1 - (i - idle) / (a - all))) : null;
  };
}

async function through(browser, got) {
  const { context, page } = await open(browser, got.said, 'walk');
  try {
    const loading = loadSinceNow(),
      startMs = await arrive(page, `debug=1&halt=1&draw=1&room=thrums.heap&budget=240&${walk}`);
    got.loading = { startMs, cpuPercent: loading(), slow: await page.evaluate(() => window.__loom.world.slow.slice(0, 6)) };
    const walking = loadSinceNow();
    const script = rewrite(readFileSync(join(root, 'tools/underloom/checks/through.js'), 'utf8'));
    // Keep the raw gaps, including time the walker spent finding its way. A person never pays for that search.
    await page.evaluate(() => {
      const game = window.__loom, { world, frame } = game;
      world.slow.length = 0;
      window.gaps = [];
      window.thinking = [];
      let last = performance.now(), longest = 0;
      // The accelerated walk can run several frames between two screen refreshes.
      game.frame = function (...args) {
        const at = performance.now();
        frame.apply(this, args);
        longest = Math.max(longest, performance.now() - at);
      };
      const tick = () => {
        const now = performance.now();
        if (now - last > 50) {
          const script = window.thinking.reduce((sum, [at, ms]) => sum + Math.max(0, Math.min(now, at + ms) - Math.max(last, at)), 0);
          window.gaps.push({ room: world.here?.id, ms: Math.round(now - last), script: Math.round(script), longestFrame: Math.round(longest) });
        }
        longest = 0;
        window.thinking.length = 0;
        last = now;
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
    got.walk = await page.evaluate(async (s) => {
      const g = window.__loom,
        T = await __import('/node_modules/three/build/three.module.js'),
        drive = (opts) => __import('/tools/underloom/drive.js').then((m) => m.drive(g, T, { ...opts, onThink: (at, ms) => window.thinking.push([at, ms]) }));
      return new Function('g', 'T', 'visit', 'drive', `return (async()=>{${s}})()`)(g, T, 0, drive);
    }, script);
    const gaps = await page.evaluate(() => window.gaps);
    got.walk = {
      ...(typeof got.walk === 'object' ? got.walk : { said: got.walk }),
      cpuPercent: walking(),
      gaps,
      frozenOver100ms: gaps.filter((g) => g.ms > 100).map((g) => g.ms).sort((a, b) => b - a),
      worstStepMs: await page.evaluate(() => Math.round(window.__loom.world.stats.worst)),
      slow: await page.evaluate(() => window.__loom.world.slow.slice(0, 6)),
    };
  } catch (e) {
    got.failed.push(`walk: ${e.message}`);
  } finally {
    await context.close();
  }
}

/* ---------- freezes ---------- */

/** In the page before anything: which calls to the card made it wait, and how many shaders have been built. */
const wiretap = () => {
  window.ev = [];
  window.links = 0;
  const P = WebGL2RenderingContext.prototype;
  for (const k of ['linkProgram', 'getProgramInfoLog', 'getProgramParameter', 'getShaderInfoLog', 'getUniformLocation', 'texImage2D', 'texImage3D', 'texSubImage2D', 'texStorage2D', 'generateMipmap', 'bufferData', 'drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'clear', 'readPixels']) {
    const f = P[k];
    P[k] = function (...a) {
      const at = performance.now(),
        r = f.apply(this, a),
        ms = performance.now() - at;
      if (k === 'linkProgram') window.links++;
      if (ms > 20) window.ev.push({ at, ms: Math.round(ms), what: k });
      return r;
    };
  }
};
/** Once there is a game: every gap between two frames of the screen, what the game was busy with, and doors come to before their rooms. */
const watch = () => {
  const g = window.__loom,
    ev = window.ev;
  window.gaps = [];
  window.late = {};
  window.linksAtStart = window.links;
  let last = performance.now();
  const tick = () => {
    const now = performance.now();
    if (now - last > 100) window.gaps.push({ at: last, ms: Math.round(now - last), room: g.world?.here?.id ?? g.area?.id });
    last = now;
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  for (const [k, what] of [['step', 'a step of the game'], ['draw', 'drawing']]) {
    const f = g[k];
    g[k] = function (...a) {
      const at = performance.now(),
        r = f.apply(this, a),
        ms = performance.now() - at;
      if (ms > 40) ev.push({ at, ms: Math.round(ms), what });
      return r;
    };
  }
  window.doors = () => {
    const w = g.world,
      here = w?.here;
    if (!w) return;
    if (!w.tapped) {
      w.tapped = true;
      const time = w.time;
      w.time = function (room, step, ms) {
        if (ms > 20) ev.push({ at: performance.now() - ms, ms: Math.round(ms), what: `${room}: ${step}` });
        return time.call(this, room, step, ms);
      };
    }
    if (!here) return;
    for (const d of here.placed.doors) {
      const other = w.atlas.across(d, here.id),
        at = w.atlas.sill(d, here.id)?.at;
      if (!at || !w.stands(other) || w.sites.get(other)?.ready || w.shut(d, here.id)) continue;
      const far = Math.hypot(g.player.pos.x - at[0], g.player.pos.y - at[1], g.player.pos.z - at[2]),
        key = `${here.id} > ${other}`;
      if (far < 8) window.late[key] = Math.min(window.late[key] ?? 99, +far.toFixed(1));
    }
  };
};
const seen = (page) =>
  page.evaluate(() => ({
    built: window.links - window.linksAtStart,
    late: window.late,
    gaps: window.gaps.map(({ at, ms, room }) => ({
      ms,
      room,
      script: window.ev.filter((e) => e.what === 'the script' && e.at + e.ms > at && e.at < at + ms).reduce((a, e) => a + e.ms, 0),
      during: Object.entries(window.ev.filter((e) => e.at + e.ms > at && e.at < at + ms).reduce((o, e) => ((o[e.what] = (o[e.what] ?? 0) + e.ms), o), {}))
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5)
        .map(([what, t]) => `${what} ${t}`)
        .join(', '),
    })),
  }));

async function freezes(browser, got) {
  const r = (got.freeze = { load: {} });
  const fresh = async (query, where) => {
    const { context, page } = await open(browser, got.said, where);
    await context.addInitScript(wiretap);
    const ms = await arrive(page, query);
    return { context, page, ms };
  };
  // Loading, as somebody opening the page waits for it: a new game, and straight into a room of the world. Twice, the machine being busy.
  for (const [what, query] of [['new game', 'debug=1&halt=1'], ['into the Combings', 'debug=1&halt=1&room=thrums.combings&door=th-1']])
    for (let i = 0; i < 2; i++) {
      const { context, page, ms } = await fresh(query, 'load');
      (r.load[what] ??= []).push(+(ms / 1000).toFixed(1));
      r.builtWhileLoading = await page.evaluate(() => window.links);
      await context.close();
    }
  console.log('loading, s', JSON.stringify(r.load), 'shaders built by then', r.builtWhileLoading);
  // The flight, with the game running by itself and a thumb that has got the idea.
  let { context, page } = await fresh('debug=1', 'flight');
  try {
    await page.evaluate(watch);
    await page.evaluate(async () => {
      const g = window.__loom,
        p = g.player,
        i = g.input;
      g.cheats.god = true;
      const t0 = performance.now();
      let last = t0,
        finger = 0,
        jumped = 0,
        down = 0;
      await new Promise((done) => {
        const tick = (now) => {
          const dt = Math.min(0.1, (now - last) / 1000),
            f = p.flight;
          last = now;
          if (f?.on) {
            i.virtual.y = 1;
            if (p.grounded && now - jumped > 660) i.press('jump'), (finger = 0.25), (jumped = now);
            if (!p.grounded && !f.holds && finger <= 0 && p.vel.y < 2) i.press('jump'), (finger = 9);
            if (f.holds && finger > 1 && p.vel.y > 7) finger = 0;
            if (finger > 0) finger -= dt;
            else i.press('jump', false);
          } else i.press('jump', false), (i.virtual.y = 0);
          window.doors();
          // Down, and the scene over: a few seconds more in the Heap.
          if (g.world?.here?.id === 'thrums.heap' && !g.director?.on) down ||= now;
          if ((down && now - down > 6000) || now - t0 > 300000) return done();
          requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      });
    });
    r.flight = { ...(await seen(page)), ended: await page.evaluate(() => window.__loom.world?.here?.id ?? window.__loom.area.id) };
  } catch (e) {
    got.failed.push(`flight: ${e.message}`);
  } finally {
    await context.close();
  }
  // The walk to town, the real fight and all.
  ({ context, page } = await fresh('debug=1&halt=1&draw=1&room=thrums.combings&door=th-1&budget=900', 'walk'));
  try {
    await page.evaluate(watch);
    const script = rewrite(readFileSync(join(root, 'tools/underloom/films/opening.js'), 'utf8'));
    const said = await page.evaluate(async (s) => {
      const g = window.__loom,
        T = await __import('/node_modules/three/build/three.module.js');
      // One frame of game for as long as a frame of game takes. A freeze is not made up for afterwards.
      let t0 = performance.now(),
        clock = 0;
      const pace = async (dt) => {
        clock += dt * 1000;
        window.doors();
        for (;;) {
          await new Promise((r) => requestAnimationFrame(r));
          const behind = performance.now() - t0 - clock;
          if (behind >= 0) return void (behind > 100 && (t0 += behind));
        }
      };
      const drive = (opts) =>
        __import('/tools/underloom/drive.js').then((m) => m.drive(g, T, {
          ...opts,
          onThink: (at, ms) => window.ev.push({ at, ms: Math.round(ms), what: 'the script' }),
          afterFrame: async () => (await opts.afterFrame?.(), await pace(1 / 30)),
        }));
      // The fight is played by a bot with a loop of its own.
      const get = window.__import;
      window.__import = async (path) => {
        const m = await get(path);
        if (!path.endsWith('bosses/bot.ts')) return m;
        return { ...m, play: (game, boss, style, most, each, film) => m.play(game, boss, style, most, each, async () => (await film?.(), game.draw(), await pace(1 / 60))) };
      };
      return new Function('g', 'T', 'visit', 'drive', `return (async()=>{${s}})()`)(g, T, 0, drive);
    }, script);
    r.walk = { ...(await seen(page)), failed: said?.failed ?? said, game: said?.game, notes: said?.notes?.slice(-6) };
  } catch (e) {
    got.failed.push(`walk: ${e.message}`);
  } finally {
    await context.close();
  }
  for (const what of ['flight', 'walk']) {
    const w = r[what];
    if (!w) continue;
    const bad = w.gaps.filter((x) => x.ms - x.script > 200),
      scripts = w.gaps.filter((x) => x.ms > 200).length - bad.length;
    console.log(`${what}: ${what === 'walk' ? 'ends in ' + JSON.stringify(w.failed) : 'down in ' + w.ended}; freezes over 200 ms: ${bad.length}, ${bad.reduce((a, x) => a + x.ms, 0)} ms in all, longest ${Math.max(0, ...w.gaps.map((x) => x.ms - x.script))}; 100 to 200 ms: ${w.gaps.length - bad.length}; shaders built on the way: ${w.built}; doors come within 8 m of before their room stood: ${JSON.stringify(w.late)}${scripts ? `; ${scripts} more were the walking script finding its way` : ''}`);
    for (const x of [...bad].sort((a, b) => b.ms - a.ms).slice(0, 12)) console.log(`   ${x.ms} ms in ${x.room}: ${x.during || 'nothing of the game or the card'}`);
  }
}

async function told(browser, name, got) {
  const { context, page } = await open(browser, got.said, 'script');
  try {
    await arrive(page, `debug=1&halt=1&pixels=${height}&${args.area ? 'area=' + args.area : 'room=' + rooms[0]}${args.query ? `&${args.query}` : ''}`);
    got.script = await page.evaluate(async (s) => {
      const g = window.__loom,
        T = await __import('/node_modules/three/build/three.module.js'),
        drive = (opts) => __import('/tools/underloom/drive.js').then((m) => m.drive(g, T, opts));
      return new Function('g', 'T', 'visit', 'drive', `return (async()=>{${s}})()`)(g, T, 0, drive);
    }, rewrite(readFileSync(resolve(args.script), 'utf8')));
    console.log(`${name}:`, got.script);
    if (/^BAD/m.test(got.script)) got.failed.push('the script says BAD');
  } catch (e) {
    got.failed.push(`script: ${e.message}`);
  } finally {
    await context.close();
  }
}

const results = {};
for (const name of names) {
  await take();
  const got = (results[name] = { said: [], failed: [], rooms: {} });
  let browser = null;
  try {
    browser = name === 'firefox' ? handsOff(await playwright().firefox.launch({ headless: true, firefoxUserPrefs: { 'media.volume_scale': '0.0', ...(args.script ? { 'media.autoplay.default': 0, 'media.autoplay.blocking_policy': 0 } : {}) }, timeout: 90000 })) : await launch();
    got.version = browser.version();
    const probe = await open(browser, got.said, 'probe');
    got.draws = await probe.page.evaluate(() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      return gl ? { card: String(gl.getParameter(gl.RENDERER)), parallelShaderCompile: !!gl.getExtension('KHR_parallel_shader_compile') } : null;
    });
    await probe.context.close();
    if (!got.draws) throw new Error(`${name} cannot make a WebGL 2 picture here`);
    console.log(`${name} ${got.version}, ${got.draws.card}`);
    if (args.freeze) await freezes(browser, got);
    else if (args.script) await told(browser, name, got);
    else {
      if (!args['no-rooms']) await pictures(browser, name, got);
      if (!args['no-screens']) await screens(browser, name, got);
      if (!args['no-live']) await live(browser, got);
      if (!args['no-walk']) await through(browser, got);
    }
  } catch (e) {
    got.failed.push(e.message);
    console.log(`${name} FAILED: ${e.message}`);
  } finally {
    await browser?.close().catch(() => {});
    drop();
  }
  writeFileSync(into(join(out, `report-${name}.json`)), JSON.stringify(got, null, 1));
}

/* ---------- side by side ---------- */

if (names.length === 2 && !args.freeze && !args.script && !(args['no-rooms'] && args['no-screens'])) {
  const taken = [...(args['no-rooms'] ? [] : rooms), ...(args['no-screens'] ? [] : ['title', 'hud', 'map', 'menu', 'settings'])],
    differ = {},
    small = [];
  const browser = await launch({ blind: true });
  try {
    const page = await browser.newPage(),
      data = (f) => {
        try {
          return 'data:image/png;base64,' + readFileSync(f).toString('base64');
        } catch {
          return null;
        }
      };
    for (const what of taken) {
      const [a, b] = names.map((n) => data(join(out, `${what}-${n}.png`)));
      if (!a || !b) continue;
      const d = await page.evaluate(async ([a, b]) => {
        const [x, y] = await Promise.all([a, b].map(async (src) => { const im = new Image(); im.src = src; await im.decode(); return im; })),
          can = Object.assign(document.createElement('canvas'), { width: x.width, height: x.height }),
          c = can.getContext('2d', { willReadFrequently: true });
        c.drawImage(x, 0, 0);
        const p = c.getImageData(0, 0, x.width, x.height).data;
        c.drawImage(y, 0, 0, x.width, x.height);
        const q = c.getImageData(0, 0, x.width, x.height),
          m = q.data;
        let sum = 0,
          loud = 0;
        const lum = [0, 0];
        for (let i = 0; i < p.length; i += 4) {
          let most = 0;
          lum[0] += 0.299 * p[i] + 0.587 * p[i + 1] + 0.114 * p[i + 2];
          lum[1] += 0.299 * m[i] + 0.587 * m[i + 1] + 0.114 * m[i + 2];
          for (let k = 0; k < 3; k++) {
            const e = Math.abs(p[i + k] - m[i + k]);
            sum += e;
            most = Math.max(most, e);
            m[i + k] = Math.min(255, e * 6);
          }
          if (most > 24) loud++;
        }
        c.putImageData(q, 0, 0);
        const n = p.length / 4;
        return { url: can.toDataURL('image/png'), mean: +(sum / n / 3).toFixed(2), loud: +((loud / n) * 100).toFixed(2), light: lum.map((l) => +(l / n).toFixed(1)) };
      }, [a, b]);
      const { url, ...numbers } = d;
      differ[what] = numbers;
      const cells = [
        { src: a, text: `${what}  Firefox` },
        { src: b, text: `${what}  Chromium` },
        { src: url, text: `difference x6: mean ${d.mean} of 255, ${d.loud}% of the picture by more than 24` },
      ];
      writeFileSync(join(out, `${what}.jpg`), await sheet(cells, { cols: 3, type: 'jpg', width: 1200 }));
      small.push(cells[0], cells[1]);
    }
  } finally {
    await browser.close();
  }
  if (small.length) writeFileSync(join(out, 'all.jpg'), await sheet(small, { cols: 4, type: 'jpg', width: 480 }));
  writeFileSync(join(out, 'differ.json'), JSON.stringify(differ, null, 1));
  console.log(differ);
}

for (const [name, got] of Object.entries(results)) {
  // The same complaint from many places is one line.
  const lines = new Map();
  for (const s of got.said) {
    const key = `${s.type}: ${s.text.replace(/\d+/g, '#')}`;
    const l = lines.get(key) ?? lines.set(key, { first: `${s.type}: ${s.text}`, n: 0, where: new Set() }).get(key);
    l.n++;
    l.where.add(s.where);
  }
  console.log(`\n== ${name}: ${lines.size} kinds of complaint`);
  for (const l of lines.values()) console.log(`  ${l.n}x [${[...l.where].slice(0, 4).join(' ')}] ${l.first}`);
  if (got.live) console.log('live', JSON.stringify(got.live));
  if (got.loading) console.log('loading', JSON.stringify(got.loading));
  if (got.walk) console.log('walk', JSON.stringify(got.walk));
  if (got.failed.length) console.log('FAILED', got.failed);
}
console.log('\npictures and reports in', slashed(out));
process.exit(Object.values(results).some((r) => r.failed.length) ? 1 : 0);
