// Isolate a six-second hailstorm, an under-staffed giant heap, and a
// working shipyard. The latter two start from a real cleared valley.
import {chromium} from 'playwright';
import {recordDeck} from './film-chimefall.mjs';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {Foundry} from '../src/prototypes/chimefall/world.ts';
import {KEY,exportSave,importSave} from '../src/prototypes/chimefall/save.ts';
const dir=process.env.CHIMEFALL_QA||'chimefall.local/heap';
const url=process.env.CHIMEFALL_URL||new URL('../chimefall.local/Chimefall.html',import.meta.url).href;
const file=process.env.CHIMEFALL_FLEET||'chimefall.local/colors/vessel.json';
const mode=process.argv[2]||'frames';
const size=process.argv[3]||'wide';
const film=mode==='film';
const viewport=size==='phone'?{width:320,height:568}:mode==='bench'?{width:1920,height:1080}:{width:1280,height:film?848:720};
const settings={effects:73,music:54,toggle:false,mute:false,reduced:false};
const fleet=await readFile(file,'utf8');
function state(fixture){
  if(fixture==='small'){
    const w=new Foundry(503);
    for(let i=0;i<360;i++){w.strike();w.step();}
    return w;
  }
  const w=importSave(fleet,settings).world;
  if(fixture==='crowd'){
    for(const [k,n] of Object.entries({porter:41,basket:9,moth:16,magnet:6,flue:7}))while(w.levels[k]<n&&w.buy(k)){}
    for(let i=0;i<60*16;i++)w.step();
    for(let i=0;i<60*20&&(w.railTime<5.25||w.railTime>5.3||!w.canPeal);i++)w.step();
    assert(w.canPeal);
  }
  if(fixture==='hill'){
    const q=new Foundry(786);
    for(let i=0;i<60*47;i++){
      q.strike();
      if(i%18===0&&!q.buy('ram'))q.buy('basket');
      if(q.ready&&q.choices.length<1)q.choose(1);
      q.step();
    }
    return q;
  }
  return w;
}
await mkdir(dir,{recursive:true});
const b=await chromium.launch({headless:true,args:['--mute-audio','--disable-background-networking']});
const results=[];
try{
 for(const name of film?[size==='crowd'?'crowd':'hill']:mode==='bench'?['crowd']:size==='phone'?['hill','crowd']:['small','hill','vessel','crowd']){
  const w=state(name),errors=[];
  const p=await b.newPage({viewport,hasTouch:size==='phone'});
  p.setDefaultTimeout(3700);
  p.on('pageerror',e=>errors.push(e.message));
  const fixed=mode!=='bench'&&!film;
  if(film){
    await p.addInitScript(()=>{window.filmDeck='light';});
    await p.addInitScript(recordDeck);
  }
  if(fixed){
    const stamp=new Date('2026-12-31T00:00:01.000Z');
    await p.clock.install({time:new Date(stamp.getTime()-1000)});
    await p.clock.pauseAt(stamp);
  }
  await p.addInitScript(([key,s,measure])=>{
    const raw=JSON.parse(s);raw.now=Date.now();localStorage.setItem(key,JSON.stringify(raw));
    if(measure){
      const request=window.requestAnimationFrame.bind(window);
      // Profile the live application frames without a per-pixel wrapper.
      window.frameCost=[];
      window.requestAnimationFrame=f=>request(now=>{
        const started=performance.now();f(now);
        window.frameCost.push([now,performance.now()-started]);
      });
    }
  },[KEY,exportSave(w,settings),mode==='bench']);
  await p.goto(url);
  await p.locator('.cf-world').first().waitFor();
  await p.evaluate(()=>document.fonts.ready);
  const shot=tag=>p.screenshot({path:dir+'/'+name+'-'+size+'-'+tag+'.png'});
  const info={name,size,waiting:w.waiting,hot:w.hotDrops,level:w.choices.length,drops:w.drops.length,errors};
  if(film){
    await p.keyboard.down('Space');
    if(name==='hill')await p.waitForTimeout(630);
    info.frame=await p.locator('.cf-world').first().evaluate(c=>{
      window.startDeck(c);
      return [c.width,c.height];
    });
    if(name==='crowd'){
      await p.locator('.cf-engine').waitFor();
      await p.locator('.cf-engine').click();
      assert(await p.locator('.cf-rush').isVisible());
      await p.waitForTimeout(295);await p.keyboard.up('Space');
    }else{
      await p.waitForTimeout(484);await p.keyboard.up('Space');
      await p.keyboard.down('s');await p.waitForTimeout(725);await p.keyboard.up('s');
      await p.waitForTimeout(473);
    }
    await p.keyboard.press('p');
    await p.waitForTimeout(2120);
    if(name==='hill'){
      await p.keyboard.press('1');await p.waitForTimeout(475);await p.keyboard.press('1');
    }
    await p.waitForTimeout(1880);
    const clip=await p.evaluate(()=>{window.stopDeck();return window.deckMix;});
    assert(clip.length>50000);
    await mkdir(dir+'/raw',{recursive:true});
    await writeFile(dir+'/raw/'+name+'-film.webm',Buffer.from(clip,'base64'));
    const end=await p.evaluate(key=>{
      window.dispatchEvent(new Event('pagehide'));
      return JSON.parse(localStorage.getItem(key));
    },KEY);
    assert.equal(end.peals,w.peals+1);
    info.newGold=end.total-w.total;
    info.pealGold=end.income.peal-w.income.peal;
  }else if(fixed){
    await p.clock.runFor(64);
    await shot('still');
    if(name==='hill'){
      await p.keyboard.down('s');await p.clock.runFor(610);await shot('scoop');
      await p.keyboard.up('s');
      await p.clock.runFor(486);
    }else if(name==='crowd'){
      await p.keyboard.down('Space');await p.clock.runFor(568);
      await shot('train');
    }
    if(name==='hill'||name==='crowd'){
      await p.keyboard.press('p');
      for(const [wait,tag] of [[105,'launch'],[97,'wave'],[170,'crest'],[336,'smelt'],[332,'fall']]){
        await p.clock.runFor(wait);await shot(tag);
      }
      await p.keyboard.up('Space');
      const settled=await p.evaluate(key=>{
        window.dispatchEvent(new Event('pagehide'));
        return JSON.parse(localStorage.getItem(key));
      },KEY);
      assert.equal(settled.peals,w.peals+1);
      info.newGold=settled.total-w.total;
      info.pealGold=settled.income.peal-w.income.peal;
    }
  }else{
    await p.keyboard.down('Space');await p.waitForTimeout(460);
    await p.evaluate(()=>window.frameCost.length=0);
    await p.waitForTimeout(3110);
    const times=await p.evaluate(()=>window.frameCost);
    assert(times.length>40);
    const costs=times.map(a=>a[1]).sort((a,b)=>a-b);
    const frame=times.slice(1).map((a,i)=>a[0]-times[i][0]).sort((a,b)=>a-b);
    const pct=(a,p)=>+a[Math.floor(p*a.length)].toFixed(2);
    const mean=a=>a.reduce((s,b)=>s+b,0)/a.length;
    Object.assign(info,{frames:frame.length,avgFPS:+(1000/mean(frame)).toFixed(1),p95:pct(frame,.95),p99:pct(frame,.99),over50:frame.filter(n=>n>50).length,avgCost:+mean(costs).toFixed(2),medianCost:pct(costs,.5),p95Cost:pct(costs,.95)});
    await p.keyboard.up('Space');
  }
  console.log(JSON.stringify(info));results.push(info);assert.deepEqual(errors,[]);await p.close();
 }
 await writeFile(dir+'/'+mode+'-'+size+'.json',JSON.stringify(results,null,2));
}finally{await b.close();}
