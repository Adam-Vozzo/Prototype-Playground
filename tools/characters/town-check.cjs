// Sample ten minutes of traffic on the same exported models used by the town.
const path = require('node:path');
const assert = require('node:assert/strict');
const { chromium } = require('playwright-core');
(async () => {
  const { build } = await import('vite');
  const [b] = await build({
    configFile: false,
    logLevel: 'silent',
    plugins: [
      {
        name: 'street-check',
        enforce: 'pre',
        transform(source, id) {
          if (id.endsWith('/gloaming/index.ts'))
            return source.replace(
              'animate(last)',
              'globalThis.town={cast,life,closest,render,T,scene,focus,camera};render(0)',
            );
        },
      },
    ],
    build: { write: false, lib: { entry: path.resolve(__dirname, 'town.ts'), name: 'Town', formats: ['iife'] } },
  });
  const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] });
  try {
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => {
      if (m.type() === 'log') console.log(m.text());
      if (m.type() === 'error') errors.push(m.text().slice(0, 300));
    });
    await page.addScriptTag({ content: b.output[0].code });
    await page.waitForFunction(() => !!globalThis.town);
    const encounters = await page.evaluate(() => {
      const { cast, life, focus, closest } = globalThis.town;
      const step = () => {
        for (const w of cast) w.move(1 / 45, cast);
        life.tick(1 / 45, focus, undefined, () => true);
      };
      const issues = [],
        spontaneous = new Set();
      let pairs = 0,
        visits = 0;
      for (let i = 0; i < 45 * 140; i++) {
        step();
        if (life.engaged) spontaneous.add(life.current.key);
      }
      life.cancel();
      function check(id, ok) {
        if (!ok) {
          issues.push('No path ' + id);
          return;
        }
        const e = life.current;
        for (let i = 0; i < 45 * 80 && life.current && !life.engaged; i++) step();
        if (!life.engaged) {
          const pos = (v) =>
            v
              ?.toArray()
              .map((x) => x.toFixed(2))
              .join(',');
          issues.push(
            id +
              ' timed out after ' +
              e.timeout.toFixed(2) +
              ' ' +
              e.people.map((w, i) => pos(w.position) + ' -> ' + pos(e.marks[i])).join(' / '),
          );
        } else {
          if (e.place) visits++;
          else pairs++;
          let turns = new Set();
          for (let i = 0; i < 45 * 22 && life.current; i++) {
            step();
            if (life.speech) turns.add(life.speech.line.text);
            if (life.speech && life.speech.count > life.speech.line.text.length) issues.push('Bad caption ' + id);
          }
          if (turns.size !== (e.place ? 1 : 3)) issues.push('Missing lines ' + id);
        }
        if (e.people.some((w) => w.cue || w.facing) || life.speech || life.visit) issues.push('Cleanup ' + id);
        life.cancel();
      }
      for (const [i, a] of cast.entries())
        for (const b of cast.slice(i + 1)) check(a.name + ' ' + b.name, life.talk(a, b));
      for (const a of cast)
        for (const k of ['garden', 'post', 'lamp', 'fountain'])
          check(a.name + ' ' + k, life.visitPlace(a, closest(k, a.position)));
      for (const [i, [x, y]] of [
        [-9, 1.9],
        [3.2, -3.55],
        [4.45, 8.5],
        [8.2, -6.7],
        [16.6, 1.3],
        [18.2, 8.25],
        [-13, -5.4],
      ].entries()) {
        const a = cast[i];
        check(a.name + ' lamp' + i, life.visitPlace(a, closest('lamp', a.position.clone().set(x, y))));
      }
      return { pairs, visits, issues, spontaneous: [...spontaneous] };
    });
    console.log(encounters);
    assert.deepEqual(encounters.issues, []);
    assert.equal(encounters.pairs, 21);
    assert.equal(encounters.visits, 35);
    assert(encounters.spontaneous.length >= 4);
    // Fresh spawn positions for the independent free-walking test.
    await page.reload();
    await page.addScriptTag({ content: b.output[0].code });
    await page.waitForFunction(() => !!globalThis.town);
    const stats = await page.evaluate(() => {
      const { cast, T } = globalThis.town;
      const metrics = cast.map(({ name }) => ({ name, length: 0, idle: 0, maxStop: 0, legs: 0, off: 0 }));
      let ratio = Infinity;
      for (let k = 0; k < 60 * 600; k++) {
        for (const [i, w] of cast.entries()) {
          const s = metrics[i],
            old = w.next;
          w.move(1 / 60, cast);
          if (old !== w.next) s.legs++;
          if (w.speed < 0.035) s.idle++;
          else s.idle = 0;
          s.maxStop = Math.max(s.idle, s.maxStop);
          if (s.idle === 350) console.log(k / 60, w.name, w.position.toArray(), w.path[0]?.toArray());
          s.length += w.speed / 60;
          for (let j = 0; j < i; j++)
            ratio = Math.min(ratio, w.position.distanceTo(cast[j].position) / (w.radius + cast[j].radius));
        }
      }
      for (const [i, w] of cast.entries()) {
        for (const goal of [
          [17, 4],
          [-9, -3],
          [4, 4],
          [12, -2],
          [-3, -1.7],
        ]) {
          const target = w.go(new T.Vector2(...goal));
          for (let j = 0; j < 7200 && w.path.length; j++) w.move(1 / 60, [w]);
          if (!target || target.distanceTo(w.position) > 0.22) {
            metrics[i].off++;
            console.log(goal, target?.toArray(), w.position.toArray());
          }
        }
      }
      return { metrics, ratio };
    });
    console.log(stats);
    assert.equal(stats.metrics.length, 7);
    for (const row of stats.metrics) {
      assert(row.legs > 16, row.name + ' blocked');
      assert(row.maxStop < 60 * 6, row.name + ' stalled');
      assert.equal(row.off, 0, row.name + ' routing');
    }
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
