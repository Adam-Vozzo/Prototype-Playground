// Run under Node 24 against the local Vite site. One muted, headless browser.
import { chromium } from 'playwright';
import { mkdir, writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { Foundry } from '../src/prototypes/chimefall/world.ts';
import { items, price } from '../src/prototypes/chimefall/catalogue.ts';
import { KEY, exportSave } from '../src/prototypes/chimefall/save.ts';

const addr = process.env.CHIMEFALL_URL || 'http://127.0.0.1:5273/#/chimefall';
const dir = process.env.CHIMEFALL_QA || 'chimefall.local/qa';
const mode = process.argv[2] || 'all';
const prefs = { effects:73, music:54, mute:false, reduced:false, toggle:false };
const b = await chromium.launch({ headless:true, args:['--mute-audio','--disable-background-networking'] });
const errors = [];
const sizes = [];
await mkdir(dir, { recursive:true });
async function open(width, height, data, mobile = false) {
  const p = await b.newPage({viewport:{width,height}, isMobile:mobile, hasTouch:mobile});
  p.on('pageerror',err => errors.push(err.message));
  p.on('console',msg => { if (msg.type() === 'error') errors.push(msg.text()) });
  const fixture = data && await p.addInitScript(([key,save]) => {
    if (localStorage.getItem(key)) return;
    const state = JSON.parse(save);
    state.now = Date.now();
    localStorage.setItem(key,JSON.stringify(state));
  }, [KEY,data]);
  await p.goto(addr);
  await fixture?.dispose();
  await p.waitForSelector('.cf-world',{timeout:10000});
  await p.evaluate(() => document.fonts.ready);
  return p;
}
async function shot(p, name) {
  await p.screenshot({path:dir + '/' + name + '.png'});
  const audit = await p.evaluate(() => {
    const view = document.querySelector('.cf-game').getBoundingClientRect();
    const buttons = [...document.querySelectorAll('.cf-game button')].filter(el => el.checkVisibility());
    const out = [];
    for (const el of buttons) {
      const r = el.getBoundingClientRect();
      if (r.width < 39.99 || r.height < 39.99 || r.left < 0 || r.right > innerWidth || r.bottom > innerHeight || el.scrollWidth > el.clientWidth + 1)
        out.push([el.className,el.innerText,Math.round(r.width),Math.round(r.height),el.scrollWidth,el.clientWidth]);
    }
    return {w:view.width,h:view.height,buttons:buttons.length,words:document.querySelector('.cf-game').innerText.trim().split(/\s+/).length,out};
  });
  sizes.push({name,...audit});
  if (audit.out.length) console.log(name,'target report',audit.out);
}

function playTo(goal, side = 1, start) {
  // Save fixtures use real purchases and milestones. No granted currency or upgrades.
  const w = start ?? new Foundry();
  for (let i = 0; i < 60 * 3600; i++) {
    if (goal < 0) {
      w.strike();
      if (i > 60 * 28) return w;
    } else {
      w.strike();
      if (w.ready) {
        if (w.choices.length === goal) return w;
        w.choose(side);
        if (w.won) return w;
      }
      if (w.charge >= 100) w.peal();
      if (i % 18 === 0) {
        const cheapest = items.filter((k,j) => j < 4 || w.choices.length)
          .sort((a,b) => price(w.levels,a)-price(w.levels,b))[0];
        w.buy(cheapest);
      }
    }
    w.step();
  }
  throw Error('The simulated route stalled');
}

try {
  if (mode === 'studio') {
    const p=await open(1280,720);
    assert.match(await p.locator('body').innerText(),/\d{4}-\d\d-\d\d-[a-z]/,'Studio build date is missing');
    await p.evaluate(()=>Object.defineProperty(navigator,'clipboard',{value:{
      writeText:async text=>{window.privateCopy=text}
    }}));
    await p.locator('[data-tuning-panel]').waitFor({state:'attached',timeout:5000});
    await p.keyboard.press('Backquote');
    const panel=p.getByRole('complementary',{name:'Tuning'});
    const slider=panel.getByRole('slider',{name:'Strike interval'});
    await slider.press('ArrowLeft');
    assert.equal(await p.evaluate(()=>window.tuning.get('bell.interval')),.39);
    await p.keyboard.down('Space');
    await panel.getByRole('searchbox').fill('porter');
    const walk=panel.getByRole('slider',{name:'Walking speed'});
    await walk.click({position:{x:7,y:12}});
    assert.notEqual(await p.evaluate(()=>window.tuning.get('crew.foot')),92);
    await p.keyboard.up('Space');
    await panel.getByRole('button',{name:'Copy changes'}).click();
    const copied=await p.evaluate(()=>window.privateCopy);
    assert.match(copied,/bell.interval/);assert.match(copied,/crew.foot/);
    await panel.getByRole('button',{name:'Reset all'}).click();
    assert.equal(await p.evaluate(()=>window.tuning.changed().length),0);
    await panel.getByRole('button',{name:'Undo'}).click();
    assert.equal(await p.evaluate(()=>window.tuning.changed().length),2);
    await shot(p,'studio');
    await p.reload();
    await p.waitForFunction(()=>!!window.tuning);
    assert.equal(await p.evaluate(()=>window.tuning.changed().length),2);
    const restored=await p.evaluate(text=>{
      window.tuning.resetAll();
      const out=window.tuning.load(text);
      return [out,window.tuning.text('Bellpine Gorge')];
    },copied);
    assert.equal(restored[0].loaded,2);
    assert.equal(restored[1],copied);
    await p.keyboard.press('Backquote');
    await p.setViewportSize({width:390,height:844});
    await shot(p,'studio-portrait');
    await p.close();
  }
  if (mode === 'all' || mode === 'keyboard') {
    const p = await open(1280,720);
    assert.equal(await p.locator('.cf-stamp').count(),0);
    const mute = p.locator('.cf-mute');
    await mute.click();
    await p.keyboard.down('Space');
    await p.waitForTimeout(600);
    await p.keyboard.up('Space');
    assert.equal(await mute.innerText(),'Unmute','Space after a mouse click activated the old target');
    assert.equal(await p.locator('.cf-hint').first().isVisible(),false,'Space did not ring');
    await mute.focus();
    await p.keyboard.press('Tab');
    await p.keyboard.press('Shift+Tab');
    await p.keyboard.press('Space');
    assert.equal(await mute.innerText(),'Mute','Tab and Space did not activate a focused button');
    await p.close();
  }
  if (mode === 'all' || mode === 'actions') {
    const p = await open(1366,768);
    await shot(p,'arrive');
    await p.locator('.cf-bell').hover();
    await p.mouse.down();
    await p.waitForTimeout(420);
    await shot(p,'first');
    await p.waitForTimeout(3600);
    await p.mouse.up();
    await shot(p,'working');
    const hire = p.locator('[data-item=ram]');
    await hire.click({timeout:4800});
    await p.waitForTimeout(420);
    assert.match(await hire.innerText(),/×1/);
    await p.keyboard.down('s');
    await p.waitForTimeout(1200);
    await p.keyboard.up('s');
    await p.locator('.cf-menu').click();
    await shot(p,'menu');
    await p.getByRole('button',{name:'Settings'}).click();
    await shot(p,'settings');
    await p.getByText('Reduce motion').click();
    await p.getByRole('button',{name:'Done'}).click();
    await p.keyboard.press('Escape');
    await p.locator('.cf-mute').click();
    assert.equal(await p.locator('.cf-mute').innerText(),'Unmute');
    await p.reload();
    await p.waitForSelector('.cf-bell');
    assert.match(await hire.innerText(),/×1/);
    assert.equal(await p.locator('.cf-mute').innerText(),'Unmute');
    await p.locator('.cf-menu').click();
    await p.getByRole('button',{name:'New game'}).click();
    await p.getByRole('button',{name:'Keep playing'}).click();
    await p.waitForTimeout(300);
    await shot(p,'restored');
    await p.close();
  }
  if (mode === 'all' || mode === 'states') {
    for (const [key,goal] of [['heap', -1],['unlocks',0],['middle',3],['late',5],['goal',6],['won',7]]) {
      const w = playTo(goal);
      const p = await open(1440,900,exportSave(w,prefs));
      await p.waitForTimeout(190);
      await shot(p,key);
      if (goal === 0 || goal === 6) {
        await p.locator('.cf-peak').click();
        await shot(p,key+'-choice');
        if (goal === 0) {
          await p.locator('.cf-choice').last().click();
          await p.locator('.cf-switch').click();
          await shot(p,'machines');
        } else {
          await p.getByRole('button',{name:'Call the dawn'}).click();
          await p.waitForTimeout(460);
          await shot(p,'dawn');
          await p.getByRole('button',{name:'Recast the bell'}).click({timeout:7000});
          await p.getByRole('button',{name:'Recast',exact:true}).click();
          await shot(p,'recast');
        }
      }
      if (goal === 5 || goal === -1) {
        await p.keyboard.press('p');
        await p.waitForTimeout(220);
        await shot(p,key+'-peal');
      }
      await p.close();
    }
  }
  if(mode==='all'||mode==='quote'){
    const w=playTo(4);
    for(let i=0;i<1500&&w.charge<100;i++)w.step();
    assert(w.charge>=100);
    const expected = w.previewCarriage('basket');
    for(const width of [320,390,585]){
      const p=await open(width,width===320?568:844,exportSave(w,prefs),true);
      const peal=p.locator('.cf-peal'),basket=p.locator('[data-item=basket]');
      assert.match(await peal.innerText(),/\+[\d.]+/);
      assert.match(await basket.getAttribute('title'),new RegExp(String(expected)));
      const label=await peal.evaluate(el=>({w:el.clientWidth,inner:el.scrollWidth,visible:el.checkVisibility()}));
      assert(label.visible&&label.w>=40&&label.w>=label.inner-1);
      await shot(p,'quote-'+width);
      await p.locator('.cf-switch').tap();
      assert.match(await p.locator('[data-item=wheel]').innerText(),/\+4 drops/);
      await peal.tap();
      await shot(p,'cast-'+width);
      await p.close();
    }
  }
  if(mode==='all'||mode==='ship'||mode==='ship-visual'){
    const w=playTo(7,1);
    if(mode!=='ship-visual') {
      const p=await open(1280,720,exportSave(w,prefs));
      await p.locator('.cf-peak').click();
      await shot(p,'aftermath');
      await p.getByRole('button',{name:'Open shipyard'}).click();
      await p.waitForTimeout(520);
      await shot(p,'frame');
      const rivets=p.locator('[data-job="0"]');
      await rivets.click({timeout:7000});
      assert.match(await rivets.innerText(),/1.5/);
      await p.keyboard.press('m');
      await p.locator('[data-item="ram"]').waitFor();
      await p.keyboard.press('m');
      await p.locator('[data-item="wheel"]').waitFor();
      await p.keyboard.press('m');
      await rivets.waitFor();
      await p.keyboard.press('4');
      await shot(p,'plans');
      await p.getByRole('button',{name:'Shipyard',exact:true}).click();
      await p.reload();
      await p.locator('.cf-peak').waitFor();
      assert.match(await p.locator('.cf-peak').innerText(),/Bellship/);
      assert.match(await rivets.innerText(),/1.5/);
      await p.close();
    }
    w.openYard();
    for(const i of [0,1,2])w.hire(i);
    let marks=0;
    for(let i=0;i<60*600&&!w.yard.ready;i++){
      w.strike(true,w.canSignal);
      if(i%40===0)w.peal();
      w.step();
      if(!marks && w.yard.progress>.57) {
        marks++;
        for(const [width,height] of [[1280,720],[390,844],[320,568],[667,375],[2560,1080]]){
          const p = await open(width,height,exportSave(w,prefs),width<800);
          await p.waitForTimeout(330);
          await shot(p,'working-'+width);
          if (width===320){
            await p.locator('.cf-peak').click();
            await shot(p,'plans-'+width);
          }
          await p.close();
        }
      }
    }
    assert(w.yard.ready);
    for(const [width,height] of [[390,844],[1280,720]]) {
      const p = await open(width,height,exportSave(w,prefs),width===390);
      await p.waitForTimeout(530);
      await shot(p,'hangar-'+width);
      if(width===390) {
        await p.locator('.cf-peak').click();
        await p.getByRole('button',{name:'Launch',exact:true}).click();
      } else await p.locator('[data-job="3"]').click();
      await p.waitForTimeout(960);
      await shot(p,'takeoff-'+width);
      if(width===1280){
        await p.waitForTimeout(1720);
        await shot(p,'free');
        await p.waitForTimeout(1770);
        await shot(p,'crossing');
        await p.waitForTimeout(2500);
        await shot(p,'leaving');
      }
      await p.locator('.cf-peak').click();
      await shot(p,'flying-'+width);
      await p.getByRole('button',{name:'Recast the bell'}).click();
      await p.getByRole('button',{name:'Recast',exact:true}).click();
      await p.waitForTimeout(2100);
      assert.match(await p.locator('[data-item="ram"]').innerText(),/×1/);
      await shot(p,'new-crew-'+width);
      await p.close();
    }
  }
  if(mode==='all'||mode==='friends'){
    const first = playTo(7,0);
    const second = playTo(7,1,first.recast('ice'));
    assert.equal(second.journey.seen.length,4);
    const pairing = [['inlet','Tide tern'],['cinder','Ember drake'],['ice','Rime moth'],['city','Brass owl']];
    for(const [id,name] of pairing){
      const p = await open(1280,720,exportSave(second,prefs));
      await p.locator('.cf-peak').click();
      await p.getByRole('button',{name:'Recast the bell'}).click();
      const portrait = p.getByRole('button',{name,exact:true});
      await portrait.click();
      assert.equal(await portrait.getAttribute('aria-pressed'),'true');
      await shot(p,'select-'+id);
      await p.getByRole('button',{name:'Recast',exact:true}).click();
      await p.waitForTimeout(210);
      const saved = await p.evaluate(key=>JSON.parse(localStorage.getItem(key)),KEY);
      assert.equal(saved.dawns,2);
      assert.equal(saved.journey.active,id);
      await shot(p,'welcome-'+id);
      await p.keyboard.down('Space');
      if(id==='inlet'){
        await p.waitForTimeout(1420);
        await shot(p,'tern-out');
        await p.waitForTimeout(480);
        await shot(p,'tern-home');
      }
      if(id==='cinder') {
        await p.waitForTimeout(2870);
        await shot(p,'breath');
      }
      if(id==='ice'){
        await p.waitForTimeout(5200);
        await p.keyboard.up('Space');
        await p.keyboard.down('s');
        await p.locator('.cf-peak.cf-ready').waitFor({timeout:6500});
        await p.keyboard.up('s');
        await p.locator('.cf-peak').click();
        await p.locator('.cf-choice').last().click();
        await p.keyboard.press('p');
        await p.waitForTimeout(880);
        await shot(p,'echo');
        await p.waitForTimeout(1300);
        await shot(p,'ice-peal');
      }
      if(id==='city'){
        await p.locator('.cf-signal').waitFor({state:'visible',timeout:10000});
        await p.keyboard.up('Space');
        await p.locator('.cf-signal').click({timeout:1500});
        await shot(p,'signals');
        assert.match(await p.locator('.cf-rush').innerText(),/9s/);
      }
      await p.keyboard.up('Space');
      await p.reload();
      await p.locator('.cf-menu').click();
      await p.getByRole('button',{name:/Companions/}).click();
      assert.equal(await p.locator('.cf-friend[aria-pressed=true]').getAttribute('aria-label'),name);
      await shot(p,'companions-'+id);
      await p.close();
    }
    for(const [width,height] of [[320,568],[390,844],[667,375]]) {
      const p=await open(width,height,exportSave(first,prefs),true);
      await p.locator('.cf-menu').click();
      await p.getByRole('button',{name:/Companions/}).click();
      await p.locator('.cf-missing').first().click();
      await shot(p,'discover-'+width);
      await p.keyboard.press('Escape');
      await p.locator('.cf-peak').click();
      await p.getByRole('button',{name:'Recast the bell'}).click();
      await shot(p,'select-'+width);
      await p.close();
    }
  }
  if(mode==='all'||mode==='backup'){
    const p=await open(390,844,exportSave(playTo(3,0),prefs),true);
    await p.locator('.cf-menu').click();
    await p.getByRole('button',{name:'Settings'}).click();
    const download=p.waitForEvent('download');
    await p.getByRole('button',{name:'Save a copy'}).click();
    const path=await (await download).path();
    const input=p.locator('input[type=file]');
    await input.setInputFiles({name:'bad.json',mimeType:'application/json',buffer:Buffer.from('{"gold":1e300}')});
    await p.getByRole('alert').waitFor();
    await shot(p,'invalid');
    await input.setInputFiles(path);
    await shot(p,'restore-confirm');
    await p.getByRole('button',{name:'Cancel'}).click();
    await p.getByRole('button',{name:'Done'}).click();
    await p.getByRole('button',{name:'New game'}).click();
    await p.getByRole('button',{name:'Erase save'}).click();
    assert.equal(await p.locator('.cf-switch').isVisible(),false);
    await p.locator('.cf-menu').click();
    await p.getByRole('button',{name:'Settings'}).click();
    await input.setInputFiles(path);
    await p.getByRole('button',{name:'Restore',exact:true}).click();
    await p.locator('.cf-hopper').waitFor({state:'visible'});
    assert.match(await p.locator('.cf-peak').innerText(),/Blue Quarry/);
    await p.evaluate(key=>localStorage.removeItem(key),KEY);
    // Navigation normally writes on pagehide. Simulate a recreated file store at document start.
    const erase=await p.addInitScript(key=>localStorage.removeItem(key),KEY);
    await p.reload();await erase.dispose();
    await p.locator('.cf-hopper').waitFor({state:'visible',timeout:3500});
    assert.match(await p.locator('.cf-peak').innerText(),/Blue Quarry/);
    await p.close();
  }
  if(mode==='all'||mode==='ledger'){
    for(const [width,height] of [[1280,720],[390,844],[320,568]]) {
      const w=playTo(4,0);
      const p=await open(width,height,exportSave(w,prefs),width<800);
      await p.locator('.cf-menu').click();
      await shot(p,'book-menu-'+width);
      await p.getByRole('button',{name:/Forge ledger/}).click();
      assert((await p.locator('.cf-entry').count())>3);
      await shot(p,'book-'+width);
      await p.getByRole('button',{name:'Done'}).click();
      await p.getByRole('button',{name:'How to play'}).click();
      await p.getByRole('button',{name:'Done'}).click();
      await p.getByRole('button',{name:'Resume'}).click();
      await p.locator('.cf-peak').click();
      await shot(p,'choice-'+width);
      await p.locator('.cf-choice').first().click();
      await p.waitForTimeout(3600);
      await p.keyboard.press('p');
      await p.waitForTimeout(518);
      await shot(p,'flight-'+width);
      await p.close();
    }
  }
  if (mode === 'all' || mode === 'routes') {
    for (const [name,goal,side] of [['bay',2,0],['basin',2,1],['north',4,0],['city',4,1]]) {
      const before = exportSave(playTo(goal,side),prefs);
      for (const phone of [false,true]) {
        const p = await open(phone ? 390 : 1280,phone ? 844 : 720,before,phone);
        const size = phone ? '-portrait' : '';
        await p.locator('.cf-peak').click();
        assert.equal(await p.locator('.cf-route canvas').count(),2);
        if (side === 0) await shot(p,name+'-routes'+size);
        await p.locator('.cf-choice').nth(side).click();
        if (side === 1 && !phone) {
          await p.waitForTimeout(280);
          await shot(p,name+'-transition');
        }
        await p.waitForTimeout(2580);
        await shot(p,name+size);
        await p.close();
      }
    }
  }
  if (mode === 'all' || mode === 'hopper') {
    for(const [width,height] of [[1280,720],[390,844],[320,568],[667,375]]) {
      const w=playTo(2);
      w.choose(1);
      while (w.railTime>1.1||w.railTime<1.08) w.step();
      const p=await open(width,height,exportSave(w,prefs),width<900);
      const hopper=p.locator('.cf-hopper');
      await hopper.click();
      assert.equal(await hopper.getAttribute('aria-pressed'),'true');
      await p.waitForTimeout(width>800?3000:275);
      await shot(p,'hopper-'+width);
      await p.keyboard.press('t');
      assert.equal(await hopper.getAttribute('aria-pressed'),'false');
      await p.keyboard.press('t');
      assert.equal(await hopper.getAttribute('aria-pressed'),'true','Keyboard did not reopen the hopper');
      const beforeReload=await p.evaluate(key=>JSON.parse(localStorage.getItem(key)),KEY);
      assert.equal(beforeReload.gate,true,'The hopper setting did not reach local storage');
      await p.reload();
      const afterReload=await p.evaluate(key=>JSON.parse(localStorage.getItem(key)),KEY);
      assert.equal(afterReload?.gate,true,'The saved hopper setting changed during reload');
      await hopper.waitFor();
      assert.equal(await hopper.getAttribute('aria-pressed'),'true');
      await p.close();
    }
  }
  if (mode === 'all' || mode === 'toggle') {
    const w = playTo(2);
    w.choose(0);
    while (w.railTime > 5.4 || w.railTime < 5.38) w.step();
    const p = await open(1366,768,exportSave(w,{...prefs,toggle:true}));
    await p.locator('.cf-bell').click();
    const hint = p.locator('.cf-signal');
    await hint.waitFor({state:'visible',timeout:4500});
    await p.waitForFunction(()=>document.querySelector('.cf-signal').innerText.includes('7×'),null,{timeout:1500});
    await hint.click({timeout:1000});
    await p.locator('.cf-rush').waitFor({state:'visible',timeout:2000});
    await shot(p,'toggle-signal');
    await p.close();
  }
  if (mode === 'all' || mode === 'rail') {
    const w = playTo(2);
    w.choose(0);
    while (w.railTime > 5.8 || w.railTime < 5.78) w.step();
    const p = await open(1366,768,exportSave(w,prefs));
    await p.locator('.cf-signal').waitFor({state:'visible', timeout:4000});
    await shot(p,'rail-ready');
    await p.locator('.cf-signal').click();
    await p.locator('.cf-rush').waitFor({state:'visible',timeout:3000});
    await shot(p,'rail-signal');
    await p.waitForTimeout(860);
    await shot(p,'rail-home');
    await p.waitForTimeout(3100);
    await shot(p,'rail-delivered');
    await p.close();
  }
  if (mode === 'all' || mode === 'mobile') {
    const end = exportSave(playTo(5),prefs);
    for (const [width,height] of [[320,568],[360,800],[390,844],[430,932],[768,1024],[844,390],[667,375],[1024,768],[1920,1080]]) {
      for (const l of ['start','late']) {
        const p = await open(width,height,l === 'late' ? end : undefined,true);
        await shot(p,l+'-'+width+'x'+height);
        if (l === 'start' && width === 390) {
          await p.locator('.cf-hint').first().tap();
          await p.waitForTimeout(180);
          assert.equal(await p.locator('.cf-hint').first().isVisible(),false);
          await shot(p,'tap');
        }
        if (l === 'late' && width === 320) {
          await p.locator('.cf-peak').tap();
          await shot(p,'mobile-choice');
        }
        await p.close();
      }
    }
  }
} finally {
  await b.close();
  await writeFile(dir+'/audit.json',JSON.stringify({errors,sizes},null,2));
}
assert.deepEqual(errors,[]);
console.log('Chimefall browser checks complete, '+sizes.length+' captures.');
