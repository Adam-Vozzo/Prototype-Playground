// Capture an ordinary keyboard run for the private reference library. Never writes game state.
// Run scripts/build-moltwood.mjs --capture-only first. It exposes gameplay cues for the driver.
// Review all takes before adding to the library.
import { route } from './route-moltwood.mjs';
import { chromium } from 'playwright';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
const seed = Number(process.argv[2]) || 55;
const seconds = Math.min(120, Math.max(10, Number(process.argv[3]) || 82));
const hear = process.argv.includes('--mix');
const dir = 'moltwood.local/' + (hear ? 'hear-' : 'take-') + seed;
const viewport = { width: 1280, height: 720 };
const base = pathToFileURL('moltwood.local/capture.html').href;
await mkdir(dir, { recursive:true });
const browser = await chromium.launch({ args: ['--mute-audio'] });
try {
  const launched = Date.now();
  const page = await browser.newPage({ viewport, recordVideo: !hear ? {dir, size:viewport} : undefined });
  const media = page.video();
  if (hear) await page.addInitScript(() => {
    const connect = AudioNode.prototype.connect;
    // Tap the limited, post-mix buffer. The actual browser output stays muted.
    AudioNode.prototype.connect = function(node, ...args) {
      if (node instanceof AudioDestinationNode && !window.recorder) {
        const sink = this.context.createMediaStreamDestination();
        connect.call(this, sink);
        const recorder = window.recorder = new MediaRecorder(sink.stream,
          { mimeType: 'audio/webm;codecs=opus', audioBitsPerSecond:160000 });
        const chunks = [];
        recorder.ondataavailable = e => chunks.push(e.data);
        window.recording = new Promise(resolve => {
          recorder.onstop = () => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result.split(',')[1]);
            reader.readAsDataURL(new Blob(chunks, {type:'audio/webm'}));
          };
        });
        window.audioStart = Date.now();
        recorder.start(1000);
      }
      return connect.call(this, node, ...args);
    };
  });
  page.on('pageerror', err => console.error(err));
  const started = Date.now();
  await page.goto(base + '?seed=' + seed);
  await page.waitForSelector('.mw-world');
  await page.evaluate(async () => {
    await document.fonts.ready;
    window.rafMonitor = [];
    let before = 0;
    const frame = now => {
      if (before) window.rafMonitor.push(now - before);
      before = now; requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  });
  const held = new Set(), events = [];
  async function input(keys) {
    for (const key of held) if (!keys.includes(key)) {
      await page.keyboard.up(key);
      held.delete(key);
    }
    for (const key of keys) if (!held.has(key)) {
      await page.keyboard.down(key);
      held.add(key);
    }
  }
  let count = 0;
  async function frame(name) {
    const label = String(++count).padStart(3, '0') + '-' + name;
    events.push([Math.round((Date.now()-started)/10)/100, label]);
    if (!hear) await page.screenshot({ path: dir + '/' + label + '.jpg', type:'jpeg', quality:97 });
  }
  await page.waitForTimeout(250);
  await frame('sunrise');
  await input(['d']);
  await page.waitForSelector('.mw-card', {timeout:5000});
  await input([]);
  await page.waitForTimeout(350);
  await frame('first-choice');
  await page.waitForTimeout(550);
  await page.keyboard.press(String((await page.evaluate(route)).choice));
  await page.waitForTimeout(450);
  await page.keyboard.press('m');
  await page.waitForTimeout(390);
  await frame('map');
  await page.waitForTimeout(340);
  await page.locator('.mw-site').first().click();
  await page.mouse.move(1279,719);
  let next = 2, night = false, lastNear = null, level = 1;
  let warned = '', nextWarn = 0, attacks = 0, counters = 0, saved = 0;
  const run = Date.now();
  while (Date.now() - run < seconds * 1000) {
    const info = await page.evaluate(route);
    if (info.winter) {
      await input([]);
      await page.waitForTimeout(470);
      await frame('fourth-dawn');
      await page.getByRole('button',{ name:'Follow the winter trail' }).click();
      await page.mouse.move(1279,719);
      next = 0;
      continue;
    }
    if (info.stop) break;
    if (info.wait) { await page.waitForTimeout(120); continue; }
    if (info.choice) {
      await input([]);
      await page.waitForTimeout(315);
      if (++level % 3 === 0) await frame('choice-' + level);
      await page.waitForTimeout(410);
      await page.keyboard.press(String(info.choice));
      continue;
    }
    const keys = [];
    if (Math.abs(info.dx) > .37) keys.push(info.dx > 0 ? 'd' : 'a');
    if (Math.abs(info.dy) > .37) keys.push(info.dy > 0 ? 's' : 'w');
    await input(keys);
    if (info.leap) await page.keyboard.press('Space');
    const encounter = info.near !== undefined && info.near !== lastNear;
    const warning = info.warning && (!warned || info.warning !== warned) && info.time > nextWarn && info.label === 'orchard';
    const omen = info.sight > attacks;
    const counter = info.parries > counters && (info.night || info.label === 'orchard');
    const rescue = info.chicks > saved;
    if (warning || omen || counter || rescue || encounter || info.night !== night || info.time >= next) {
      const topic = warning ? '-' + info.warning : omen ? '-omen' : counter ? '-counter' : rescue ? '-home' : '';
      await frame(info.label + topic);
      next = info.time + (info.night ? .92 : info.label === 'snow' ? 2.5 : 5);
      if (warning) nextWarn = info.time + 4;
    }
    warned = info.warning; attacks = info.sight; counters = info.parries; saved = info.chicks;
    lastNear = info.near; night = info.night;
    await page.waitForTimeout(77);
  }
  await input([]);
  const report = await page.evaluate(() => {
    const g = window.moltwood.game;
    const times = window.rafMonitor.sort((a,b) => a-b);
    return { time:g.time, score:g.score, level:g.hero.level, day:g.day, mode:g.phase,
      clock: {now:Date.now(), audio:window.audioStart, origin:performance.timeOrigin},
      parts:g.hero.parts, hatchlings:g.flock.length,
      roosts:g.land.sites.map(p=>p.awake), frames:times.length,
      frameTimeMs:[.1,.5,.9,.95,.99].map(q => Math.round(times[Math.floor(q*times.length)]*10)/10) };
  });
  report.clock.launched = launched;
  report.clock.started = started;
  console.log(report);
  await frame('end');
  if (hear) {
    const audio = await page.evaluate(async () => {
      if (!window.recorder) throw Error('The audio graph has not started');
      window.recorder.stop();
      return window.recording;
    });
    report.clock.audioEnd = Date.now();
    await writeFile(dir + '/mix.webm', Buffer.from(audio, 'base64'));
  }
  report.clock.videoEnd = Date.now();
  await page.close();
  if (media) {
    await media.saveAs(resolve(dir, 'raw.webm'));
    await media.delete();
  }
  await writeFile(dir+'/take.json', JSON.stringify({report, events}, null, 2));
} finally { await browser.close(); }
