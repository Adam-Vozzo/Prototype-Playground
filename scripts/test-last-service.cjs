// Smoke test against Vite. Drive inputs on a fixed clock without waiting for GPU readbacks.
// Run npm run dev -- --host 127.0.0.1 --port 5173 first. Requires Playwright.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({
    executablePath: process.env.CHROME,
    args: ['--no-sandbox', '--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
  });
  const p = await b.newPage({
    viewport: { width: 320, height: 680 },
    reducedMotion: 'reduce',
    hasTouch: true,
  });
  p.on('pageerror', (e) => console.log(e.message));
  p.on('console', (m) => {
    if (m.type() === 'error') console.log(m.text().slice(0, 450));
  });

  await p.route('**/last-service/index.ts*', async (route) => {
    const response = await route.fetch();
    const src = await response.text();
    const i = src.lastIndexOf('tick(last)');
    if (i < 0) throw Error('missing tick');
    const hook = `
 window.sim={gates,journal,get alerted(){return alert},p,bp,bike,city,mark,relay,broker,hall,people,chip,held,live,start,use,toggleScan,draw,shoot,windup,free,menu,
 get state(){return [page,step,health,riding,p.toArray().map(Math.round),prompt(),angle.toFixed(2),objective()[0]]},
 step(n=1){for(let i=0;i<n;i++)tick(last+40)},
 face(v,dy=0){angle=bike.root.rotation.y=Math.atan2(p.x-v.x,p.z-v.z);pitch=dy;this.step()},
 walk(v,m=2){this.face(v);held.add('KeyW');for(let i=0;i<320&&distance(v)>m;i++)this.step();held.delete('KeyW');this.step(9)},
 ride(v,m=7){this.face(v);held.add('KeyW');for(let i=0;i<600&&distance(v)>m;i++){let a=Math.atan2(p.x-v.x,p.z-v.z)-angle;look=-Math.atan2(Math.sin(a),Math.cos(a))/.0032;this.step()}held.delete('KeyW');held.add('Space');this.step(18);held.clear()},
 get pose(){return [p,angle]},render(){renderer.render(scene,cam)},
 view(x,y,z,X,Y,Z,ph){cam.position.set(x,y,z);cam.lookAt(X,Y,Z);cam.fov=70;cam.updateProjectionMatrix();city.update(.01,time,ph);hud.hidden=true},
 place(x,y,z){p.set(x,y,z);vel.setScalar(0);this.step()},
 };
 `;
    await route.fulfill({
      response,
      body: (src.slice(0, i) + hook + src.slice(i))
        .replace('frame = requestAnimationFrame(tick)', 'frame = 0')
        .replaceAll('renderer.render(scene, cam);', ''),
    });
  });
  await p.addInitScript(() => {
    HTMLCanvasElement.prototype.requestPointerLock = undefined;
  });
  await p.route('**/@vite/client', (r) =>
    r.fulfill({
      body: 'export function createHotContext(){return {accept(){},dispose(){},on(){},prune(){}}};export function updateStyle(){};export function removeStyle(){};export function injectQuery(x){return x}',
      contentType: 'application/javascript',
    }),
  );
  await p.goto('http://127.0.0.1:5173/#/last-service');
  await p.waitForFunction(() => !!window.sim, undefined, { timeout: 120000 });

  const results = await p.evaluate(() => {
    const s = window.sim;
    const expect = (expected) => {
      if (!s.state.includes(expected)) throw Error(expected + ' ' + s.state);
    };
    const first = () => document.querySelector('.ls-choices button').click();
    const outcomes = [];
    const controls = [...document.querySelectorAll('.ls button,.ls a')]
      .filter((x) => x.offsetWidth)
      .map((x) => [x.innerText, x.offsetWidth, x.offsetHeight]);
    if (controls.some((c) => c[2] < 40)) throw Error('Small target');
    for (const spare of [true, false])
      for (const broadcast of [true, false]) {
        s.start(false);
        s.step(8);
        if (document.querySelectorAll('.ls-task .cut').length) throw Error('Stale ticket on restart');
        s.use();
        expect('talk');
        first();
        s.walk(s.bp, 3);
        s.use();
        expect(true);
        for (let i = 1; i <= 8; i++)
          s.ride(s.bp.clone().set(32 * Math.sin((i * Math.PI) / 8), 0, -25 - i * 22.5), 4);
        s.ride(s.hall.clone().set(0, 10, -225), 4);
        if (s.gates.count !== 3 || document.querySelectorAll('.ls-task .cut').length !== 3)
          throw Error('Seals: ' + s.gates.count);
        s.journal();
        if (document.querySelectorAll('.ls-feed .cut').length !== 3)
          throw Error('Missing warrant punches');
        first();
        expect('live');
        s.use();
        s.walk(s.hall, 1);
        s.face(s.mark.root.position);
        s.toggleScan();
        s.step(24);
        expect('match');
        if (spare) {
          s.walk(s.mark.root.position, 3);
          s.use();
          first();
        } else {
          s.draw();
          s.windup();
          s.step(19);
          s.shoot();
          s.step(3);
          expect('drop');
          s.walk(s.chip.position, 1.8);
          s.use();
        }
        expect('carrier');
        if (spare === s.alerted) throw Error('Clearance failed');
        s.step();
        s.walk(s.bp, 3);
        s.use();
        expect(true);
        if (broadcast) {
          s.ride(s.relay.clone().set(46, 15, -168));
          s.ride(s.relay.clone().set(78, 16, -158), 2);
          s.step(15);
          if (s.bp.y < 16) throw Error('Missed radio approach climb');
          s.ride(s.relay.clone().set(130, 18, -135));
          s.use();
          s.walk(s.relay, 3);
          s.use();
          first();
          expect('return');
          s.journal();
          if (!document.querySelector('.ls-feed').textContent.includes('on the air'))
            throw Error('Warrant omitted the transmission');
          first();
          s.walk(s.bp, 3);
          s.use();
          s.ride(s.relay.clone().set(31, 6, -110));
        } else {
          s.ride(s.relay.clone().set(17, 10, -175));
          s.ride(s.relay.clone().set(31, 6, -110));
        }
        s.ride(s.relay.clone().set(22, 3, -65));
        s.ride(s.relay.clone().set(0, 0, 0), 4);
        s.use();
        s.walk(s.broker, 3);
        s.use();
        expect('talk');
        first();
        expect('train');
        s.step(260);
        expect('end');
        const title = document.querySelector('.ls-layer h2').innerText;
        if (
          title !==
          (broadcast
            ? spare
              ? 'A carriage full'
              : 'Roll call'
            : spare
              ? 'One seat empty'
              : 'Window seat')
        )
          throw Error(title);
        outcomes.push(title);
      }
    s.start(true);
    s.walk(s.hall, 1);
    s.draw();
    s.step(950);
    expect('lost');
    document.querySelector('.ls-list button').click();
    expect('trace');
    const retry = s.state;
    s.place(6, 10, -235);
    s.face(s.people[1].p, -0.08);
    s.toggleScan();
    s.step(17);
    if (s.people[1].jam < 10) throw Error('Scanner jam failed');
    s.draw();
    s.step();
    return { controls, outcomes, retry, jam: s.people[1].jam };
  });
  const checkBounds = async (scene) => {
    const boxes = await p.evaluate(() => {
      const found = [],
        items = [
          ...document.querySelectorAll(
            '.ls-task,.ls-nav,.ls-pause,.ls-radio,.ls-warning,.ls-tip,.ls-read,.ls-left,.ls-right,.ls-touch button,.ls-card button',
          ),
        ]
          .filter((x) => x.offsetWidth > 0)
          .map((x) => ({ r: x.getBoundingClientRect(), name: x.className || x.innerText }));
      for (const [i, { r, name }] of items.entries()) {
        if (r.left < 0 || r.right > innerWidth + 0.2 || r.bottom > innerHeight + 0.2 || r.top < 0)
          found.push(name + ' clipped');
        for (const a of items.slice(i + 1))
          if (
            Math.min(a.r.right, r.right) - Math.max(r.left, a.r.left) > 0.2 &&
            Math.min(a.r.bottom, r.bottom) - Math.max(a.r.top, r.top) > 0.2
          )
            found.push([a.name, name]);
      }
      const reader = document.querySelector('.ls-left').getBoundingClientRect();
      const name = document.querySelector('.ls-left > div').getBoundingClientRect();
      if (name.x - reader.x < reader.width * (94 / 226)) found.push('Portrait overlaps name');
      return found;
    });
    if (boxes.length) throw Error(scene + JSON.stringify(boxes));
  };

  for (const [width, height] of [
    [320, 568],
    [390, 844],
    [640, 320],
    [568, 320],
    [1024, 578],
    [844, 390],
    [480, 320],
    [1280, 722],
    [854, 480],
    [700, 302],
  ]) {
    await p.setViewportSize({ width, height });
    await p.waitForTimeout(150);
    await checkBounds(width + 'x' + height);
    await p.evaluate(() => {
      window.sim.start(false);
      window.sim.step(2);
    });
    await checkBounds('Radio ' + width + 'x' + height);
    await p.evaluate(() => {
      const s = window.sim;
      s.start(true);
      s.place(6, 10, -235);
      s.face(s.people[1].p, -0.08);
      s.draw();
      s.step(4);
    });
  }
  console.log(results);

  await b.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
