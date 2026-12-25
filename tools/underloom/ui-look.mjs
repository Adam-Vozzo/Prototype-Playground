#!/usr/bin/env node
/**
 * Pictures of the map, the menus and anything else on the glass, at several sizes, partway through a game.
 *
 *   node tools/underloom/ui-look.mjs out/a 1280x720,390x844t,844x390t 0.6 "map::key KeyM" "whole::key KeyV"
 *   node tools/underloom/ui-look.mjs out/b 390x844t -1 "log::@book" "people::[...document.querySelectorAll('.ul-tab')].find(b=>b.textContent.startsWith('People')).click()"
 *   node tools/underloom/ui-look.mjs out/c 1280x720 -1 "basket::@basket"
 *
 * What comes: a prefix for the files; sizes (t: a finger instead of a mouse); how much of the world is known, 0..1, or -1 to leave that alone; then
 * steps, `name::javascript` or `name::key Code`, each with a picture after it. `@book` is a well filled logbook, `@basket` a well filled basket; one of them to a run.
 * Whatever a step returns is printed. SAVES=file.json puts those keys into localStorage first; QUERY="title=1&debug=1&halt=1" opens another link.
 * One drawing browser, in the common queue. The game is bundled from the working tree when the command is given.
 */
import { mkdirSync, readFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { launch, server } from './browser.mjs';
import { bundle, serve, rewrite } from './bundle.mjs';
import { take } from './queue.mjs';
const base = await server();
const dir = await bundle();
const [out, sizes, much, ...acts] = process.argv.slice(2);
mkdirSync(dirname(out), { recursive: true });
const ready = {
  book: `(async()=>{const g=__loom,s=g.save,B='/src/prototypes/underloom/';const {cardOf}=await import(B+'fauna/cards.ts');const {knownOf}=await import(B+'ui/known.ts');const N=await import(B+'sim/notions.ts');const P=await import(B+'ui/plate.ts');N.kitOf(g).pages=['stair','road','garden','weights'];const m=knownOf(g);m.read={'page:stair':1,'page:road':1};for(const a of ['nib','shuttlejaw','snips','heddle','beadle','fleece','teasel','ermine','quill','spinner','kermes','mordant','moth','linkman','tatter','eel'])s.log[a]=cardOf(a);m.animals={pike:1,kite:1,glim:1};
const {card}=await import(B+'people/lines.ts');s.log['person:hob']=card(g,'hob');m.people.pim={room:'crown.loft',at:[0,0,0],name:'Pim'};s.log.lamp={title:'Thimble Lamp',sort:'FIXTURE · FIRE',tone:'use',text:'A brass lantern with a thimble for a hat, hung by one thread. One thread is the regulation number.',facts:['Cut by: the Crook, a pin, Snips','Falls: alight']};
for(const k of ['creel.counting','drifts.mill','thrums.bellpull'])s.flags['heard:'+k]=1;for(const k of ['#firsttoll','#caught','#provost'])s.events[k]=1;g.draw();const c=g.renderer.domElement;const e=g.things.all.find(e=>e.kind==='nib');const cam=g.camera;cam.position.copy(e.pos).add({x:1.4,y:1,z:2});cam.lookAt(e.pos.x,e.pos.y+.3,e.pos.z);cam.updateMatrixWorld();g.post.render(g);const f=P.frameOf(e,cam,c.width,c.height);m.plates={'animal:nib':P.engrave(c,f.x,f.y,f.w,f.h)};g.run(.2);g.draw();const w=Math.min(c.width,c.height*112/63);m.plates['place:thrums']=P.engrave(c,0,0,w,w*63/112,P.VIEW);g.ui.open('log')})()`,
  basket: `(async()=>{const g=__loom,s=g.save;const N=await import('/src/prototypes/underloom/sim/notions.ts');const k=N.kitOf(g);Object.assign(k,{patches:7,spools:3,tempers:2,pockets:2,pins:1,worn:['thimble','kitetail','tape','salt','cushion'],crooks:['plain','teasel','gaff'],crook:'gaff',pages:['stair','road','garden']});s.notions={thimble:1,kitetail:1,tape:1,salt:1,cushion:1,partner:1,seed:1,candle:1,magpie:1};g.player.crook='gaff';s.stitches=['running','tacking','bell','catch','toll'];s.stitches.forEach(i=>g.player.stitches.add(i));g.player.lint=148;N.fitNotions(g);g.ui.open?.('basket')})()`,
};
await take();
const browser = await launch();
try {
  for (const size of sizes.split(',')) {
    const touch = size.endsWith('t');
    const [w, h] = size.replace('t', '').split('x').map(Number);
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: touch, isMobile: touch });
    await serve(ctx, base, () => dir);
    const page = await ctx.newPage();
    if (process.env.SAVES)
      await page.addInitScript(
        (s) => {
          if (!sessionStorage.done) {
            sessionStorage.done = 1;
            for (const [k, v] of Object.entries(JSON.parse(s))) localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v));
          }
        },
        readFileSync(process.env.SAVES, 'utf8'),
      );
    page.on('pageerror', (e) => console.log('PAGE', e.message, e.stack.split('\n')[1]));
    page.on('console', (m) => /error/.test(m.type()) && console.log(m.text().slice(0, 900)));
    for (let t = 0; ; t++) {
      await page.goto(base + '#/underloom?' + (process.env.QUERY ?? 'area=selvage&debug=1&halt=1'));
      await page.waitForFunction(() => window.__loom || document.querySelector('.host-status.is-error'), null, { timeout: 80000 });
      const wrong = await page.evaluate(() => (window.__loom ? '' : document.querySelector('.host-status').textContent));
      if (!wrong) break;
      if (t > 5) throw new Error(wrong);
      console.log('retry');
      await page.waitForTimeout(12000);
      await page.reload();
    }
    if (+much >= 0)
      await page.evaluate(async (much) => {
        const g = window.__loom;
        const base = '/src/prototypes/underloom/';
        const { atlasOf, knownOf } = await __import(base + 'ui/known.ts');
        const a = atlasOf(g);
        try {
          const { places } = await __import(base + 'world/plan/places.ts');
          for (const [id, p] of Object.entries(places.rooms)) {
            const r = a.rooms.get(id);
            if (r) Object.assign(r.plan, p);
          }
          for (const [id, p] of Object.entries(places.doors)) {
            const d = a.doors.get(id);
            if (d) Object.assign(d, p);
          }
        } catch (e) {
          console.log('no places');
        }
        // pretend: walk outward from the start
        const m = knownOf(g),
          start = 'thrums.heap',
          q = [start],
          seen = new Set(q),
          n = Math.round(a.rooms.size * much);
        let i = 0;
        const via = {};
        while (q.length && i < n) {
          const id = q.shift();
          m.rooms[id] = 2;
          i++;
          for (const d of a.rooms.get(id).doors) {
            const to = a.across(d, id);
            if (seen.has(to)) continue;
            const s = [...d.id].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 1009, 7) % 6;
            if (s === 0) {
              m.doors[d.id] = d.kind === 'seal' ? 2 : 1;
              continue;
            }
            if (d.kind === 'seal') {
              m.doors[d.id] = 3;
            }
            seen.add(to);
            via[to] = [d.id, id];
            q.push(to);
          }
        }
        for (const d of a.doors.values()) {
          const A = m.rooms[d.a] === 2,
            B = m.rooms[d.b] === 2;
          if (A && B) m.doors[d.id] = 3;
          else if ((A || B) && !m.doors[d.id]) m.doors[d.id] = 1;
        }
        for (const r of a.rooms.values()) if (!m.rooms[r.id] && r.region.id === 'thrums' && r.plan.role !== 'secret') m.rooms[r.id] = 1;
        for (const r of a.rooms.values())
          if (m.rooms[r.id] === 2 && r.plan.items) {
            const it = r.plan.items[0];
            if (it && it.id.length % 2) m.items[it.id] = [...(r.plan.at ?? [0, 0, 0])].map((v, k) => (k == 1 ? v : v + 4));
          }
        if (much > 0.1) {
          m.rooms['selvage.town'] = 2;
          let r = 'selvage.town';
          const t = [];
          while (via[r] && t.length < 4) {
            t.push(via[r][0]);
            r = via[r][1];
          }
          m.trail = t.reverse();
        }
        m.people['hob'] = { room: 'selvage.town', at: [4, -14, 0], name: 'Sexton Hob' };
        m.pins.push({ room: 'thrums.knot', at: [44, -72, 58], shape: 'bow' });
        window.K = { a, m };
        g.run(1.8);
        const d = g.draw.bind(g);
        g.draw = () => {
          if (!g.ui.draw(g.renderer)) d();
        };
      }, +much);
    await page.addStyleTag({ content: 'vite-error-overlay{display:none!important}' });
    let n = 0;
    const shoot = async (name) => {
      await page.evaluate(() => window.__loom.run(0.6));
      await page.waitForTimeout(300);
      await page.evaluate(() => {
        const g = window.__loom;
        g.draw();
        const im = document.querySelector('.shot-im') ?? Object.assign(new Image(), { className: 'shot-im' });
        im.src = g.renderer.domElement.toDataURL('image/png');
        im.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none';
        g.renderer.domElement.after(im);
        return im.decode();
      });
      await page.screenshot({ path: `${out}-${size}-${n++}${name}.png` });
    };
    for (const act of acts) {
      const [name, ...js] = act.split('::');
      const text = js.join('::'),
        code = text.startsWith('@') ? ready[text.slice(1)] : text;
      if (code.startsWith('key ')) {
        await page.keyboard.press(code.slice(4));
      } else if (code) {
        const r = await page.evaluate(rewrite(code));
        if (r !== undefined) console.log(name, JSON.stringify(r));
      }
      await shoot(name);
    }
    await ctx.close();
  }
} finally {
  await browser.close();
}
