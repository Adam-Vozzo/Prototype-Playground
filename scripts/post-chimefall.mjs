// Dispatch a real ship, build all four streets, then fly the island routes.
// Keep the clocks grounded in the saved simulation. No UI debug switches.
import {chromium} from 'playwright';
import {recordDeck} from './film-chimefall.mjs';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {KEY,exportSave,importSave,sleepShift} from '../src/prototypes/chimefall/save.ts';
import {catchPoint,passengerPeriod} from '../src/prototypes/chimefall/nightpost.ts';
const url=process.env.CHIMEFALL_URL||new URL('../chimefall.local/Chimefall.html',import.meta.url).href;
const folder=process.env.CHIMEFALL_QA||'chimefall.local/post';
const file=process.env.CHIMEFALL_FLEET||'chimefall.local/colors/vessel.json';
const mode=process.argv[2]||'home';
const size=process.argv[3]||'wide';
const label=mode+'-'+size;
const hook=mode.startsWith('catch');
const film=mode==='film'||mode==='catchFilm';
const phone=size==='phone'||size==='tall';
const viewport=({phone:{width:320,height:568},wide:{width:1280,height:film?858:720},tall:{width:393,height:852},short:{width:667,height:375}})[size];
const settings={};
const {world:w}=importSave(await readFile(file,'utf8'),settings);
Object.assign(settings,{mute:false,music:54,effects:73,toggle:false,reduced:mode==='still'});
assert(w.launch());
const t=w.journey.town;
assert(t.send(0));
sleepShift(w,8*3600);
assert(t.complete);
const a=w.journey.atlas;
const courses=mode==='empty'?0:mode==='one'?1:3;
for(let i=0;i<courses;i++){
  const v=a.board(i);
  for(let j=0;!v.done&&j<180*60;j++)v.step(1/60);
  assert(v.done);a.finish(v);t.post.voyage(i,a.count);
}
const city=hook||mode==='city'||mode==='one'||mode==='empty';
if(hook){
  const at=(catchPoint-1.86-t.age%passengerPeriod+passengerPeriod)%passengerPeriod;
  t.step(at);
  for(let k=0;k<2;k++){
    assert(t.post.catchBag(t.age));t.step(passengerPeriod);
  }
  assert.equal(t.post.catches,2);
  if(film)t.step(passengerPeriod-2.5);
}
const world=city?w:w.recast('inlet');
const q=world.journey.town.post;
assert(world&&q.known===courses);
const hours=hook||mode==='immediate'||mode==='one'?0:mode==='home'?1:8;
const time=hours*3600;
const serial=exportSave(world,settings);
const counted=q.unread+(courses?Math.floor(time/180):0);
await mkdir(folder,{recursive:true});
const result={label,hours,expected:counted,errors:[],overflow:[]};
const browser=await chromium.launch({headless:true,args:['--mute-audio','--disable-background-networking']});
try{
  const p=await browser.newPage({viewport,hasTouch:phone});
  p.setDefaultTimeout(3250);
  if(film){
    await p.addInitScript(()=>window.filmDeck='light');
    await p.addInitScript(recordDeck);
  }else{
    const mark=new Date('2026-12-31T12:00:01Z');
    await p.clock.install({time:new Date(mark.getTime()-1000)});
    await p.clock.pauseAt(mark);
  }
  p.on('pageerror',e=>result.errors.push(e.message));
  await p.addInitScript(([k,s,elapsed])=>{
    const v=JSON.parse(s);v.now=Date.now()-elapsed*1000;localStorage.setItem(k,JSON.stringify(v));
  },[KEY,serial,time]);
  await p.goto(url);
  await p.locator('.cf-world').first().waitFor();
  await p.evaluate(()=>document.fonts.ready);
  const shot=async tag=>{
    if(film)return;
    const clipped=await p.locator('button:visible,.cf-advice,.cf-order,.cf-pilot,.cf-lettering,.cf-postline').evaluateAll(els=>els.filter(el=>{
      if(el.closest('.cf-content')&&el.closest('.cf-modal')?.scrollHeight>innerHeight)return false;
      const b=el.getBoundingClientRect();
      return el.scrollWidth-el.clientWidth>1||b.left<-.5||b.right>innerWidth+.5;
    }).map(el=>[el.className,el.textContent,el.scrollWidth,el.clientWidth]));
    if(clipped.length)result.overflow.push({tag,clipped});
    await p.screenshot({path:folder+'/'+label+'-'+tag+'.png'});
  };
  const tap=async q=>phone?q.tap({force:true}):q.click({force:true});
  const wait=async ms=>film?p.waitForTimeout(ms):p.clock.runFor(ms);
  await wait(film?413:112);
  const load=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),KEY);
  const before=await load();
  const prior=before.journey.town.post;
  result.before=prior;
  assert.equal(prior.letters.reduce((a,b)=>a+b,0),counted);
  const envelope=p.locator('.cf-mail');
  await shot('return');
  if(city){
    await tap(p.locator('[data-job="2"]'));await wait(128);
    await shot('town');
    if(!hook)await tap(p.locator('.cf-postoffice'));
  }else if(film||!phone)await p.keyboard.press('n');
  else await tap(envelope);
  if(hook){
    const bag=p.locator('.cf-catcher');
    if(film){
      result.canvas=await p.locator('.cf-town canvas').first().evaluate(c=>{window.startDeck(c);return[c.width,c.height];});
      await bag.waitFor({timeout:3500});
    }
    assert(await bag.isVisible());
    await shot('pouch');
    if(mode==='catchKey')await p.keyboard.press('f');else await tap(bag);
    await wait(110);await shot('armed');
    assert(!await bag.isVisible());
    assert.notEqual((await load()).journey.town.post.hooked,-1);
    if(film){
      await wait(4590);
      const clip=await p.evaluate(()=>{window.stopDeck();return window.deckMix});
      await mkdir(folder+'/raw',{recursive:true});
      await writeFile(folder+'/raw/catcher-film.webm',Buffer.from(clip,'base64'));
    }else{
      await wait(1162);await shot('reaching');
      await wait(284);await shot('contact');
      await wait(143);await shot('snag');
      await wait(362);await shot('aboard');
    }
    const landed=(await load()).journey.town.post;
    assert.equal(landed.hooked,-1);assert.equal(landed.catches,3);
    assert.equal(landed.letters[0],2);
    result.after=landed;
    await p.keyboard.press('Space');await wait(180);
    assert.equal(await p.locator('.cf-dispatch').textContent(),'Festival!');
    await p.keyboard.press('Escape');await wait(75);
    assert(await envelope.isVisible());
  }else if(!courses){
    assert(await p.locator('.cf-chart').isVisible());
    await shot('chart');
  }else{
    const root=p.locator('.cf-postbook');
    await root.waitFor();
    result.dimensions=await root.evaluate(b=>[b.clientHeight,b.parentElement.clientHeight,b.parentElement.scrollHeight]);
    if(size==='short'||phone)assert(result.dimensions[2]<=result.dimensions[1]+1,'Postbook needs scrolling');
    await shot('choices');
    const pick=Number(process.argv[4]??(courses>1?(mode==='still'||mode==='home'?1:2):0));
    const card=i=>p.locator('[data-address="'+i+'"]');
    const order=i=>p.locator('[data-circuit="'+i+'"]');
    const apply=p.locator('.cf-modal .cf-main');
    await tap(card(pick));await tap(order(pick));await shot('chosen');
    if(film){
      await p.waitForTimeout(415);
      result.canvas=await p.locator('.cf-world').first().evaluate(c=>{window.startDeck(c);return[c.width,c.height];});
    }
    await tap(apply);
    await p.mouse.move(1,1);
    assert(!await root.isVisible());
    assert(!await envelope.isVisible());
    const saved=await load();
    result.after=saved.journey.town.post;
    assert.equal(result.after.active,pick);
    assert.equal(result.after.order,pick);
    assert.equal(result.after.opened.reduce((a,b)=>a+b,0),counted);
    assert.deepEqual(result.after.letters,[0,0,0]);
    const departed=prior.aboard===-1&&before.journey.town.stock>=240?(prior.last+1)%courses:prior.aboard;
    assert.equal(result.after.aboard,departed);
    assert(!!importSave(JSON.stringify(saved),{}));
    if(mode==='still'){
      await wait(308);await shot('no-motion');
    }else{
      for(const [delay,tag] of [[1490,'inbound'],[568,'drop'],[508,'answer'],[542,'lit'],[1430,'leave'],[1172,'settled']]){
        await wait(delay);await shot(tag);
      }
    }
    if(film){
      const clip=await p.evaluate(()=>{window.stopDeck();return window.deckMix});
      await mkdir(folder+'/raw',{recursive:true});
      await writeFile(folder+'/raw/mail-film.webm',Buffer.from(clip,'base64'));
    }else if(courses>1){
      await p.keyboard.press('n');
      await tap(order(-1));await tap(card(0));
      await p.keyboard.press('Escape');await wait(124);
      assert.equal((await load()).journey.town.post.active,pick);
      assert.equal((await load()).journey.town.post.order,pick);
      await p.keyboard.press('n');await tap(card(0));await tap(order(-1));await tap(apply);
      await wait(435);await shot('switch');
      const afterSwitch=(await load()).journey.town.post;
      assert.equal(afterSwitch.active,0);assert.equal(afterSwitch.order,-1);
      assert.deepEqual(afterSwitch.opened,result.after.opened);
    }
  }
  await writeFile(folder+'/'+label+'.json',JSON.stringify(result,null,2));
  console.log(JSON.stringify(result));
  assert.deepEqual(result.errors,[]);
}finally{await browser.close();}
