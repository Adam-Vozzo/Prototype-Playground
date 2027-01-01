// Bellwick is reached with a real first launch and four discovered routes.
// Save fixtures come from scripts/colors-chimefall.mjs.
import {chromium} from 'playwright';
import {recordDeck} from './film-chimefall.mjs';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {importSave,exportSave,sleepShift,KEY} from '../src/prototypes/chimefall/save.ts';
const dir=process.env.CHIMEFALL_QA||'chimefall.local/town';
const source=process.env.CHIMEFALL_URL||new URL('../chimefall.local/Chimefall.html',import.meta.url).href;
const mode=process.argv[2]||'busy';
const size=process.argv[3]||'wide';
const viewport=({wide:{width:1280,height:720},phone:{width:320,height:568},tall:{width:390,height:844},short:{width:667,height:375}})[size];
const label=mode+'-'+size;
const film=mode==='film';
if(film)viewport.height=854;
const settings={};
const file=process.env.CHIMEFALL_FLEET||'chimefall.local/colors/vessel.json';
const {world:w}=importSave(await readFile(file,'utf8'),settings);
if(mode==='metro'){
  for(const [key,n] of Object.entries({porter:39,basket:9,moth:16,magnet:6,flue:7})){
    while(w.levels[key]<n&&w.buy(key)){}
  }
}
assert(w.yard.ready&&w.launch());
const t=w.journey.town;
for(let i=0;i<60*19;i++)w.step();
assert(t.store>0);
if(mode==='busy'||mode==='metro'){
  for(const i of [1,0,2,3]){
    assert(t.send(i));
    sleepShift(w,mode==='metro'?328:231);
  }
}else if(mode==='finished'||mode==='home'||film){
  assert(t.send(0));
  sleepShift(w,8*3600);
  assert(t.complete);
  // Time the camera to include one passenger service entering shot.
  if(film)sleepShift(w,(28.96-t.age%15)%15);
}
if(mode==='busy'||mode==='metro')for(let i=0;i<60*10&&(!t.crates||t.phase>.19||t.phase<.09);i++)w.step();
const state=mode==='home'?w.recast('city'):w;
if(mode==='home')for(let i=0;i<60*5;i++)state.step();
await mkdir(dir,{recursive:true});
const errors=[],overflows=[];
const browser=await chromium.launch({headless:true,args:['--mute-audio','--disable-background-networking']});
try{
  const p=await browser.newPage({viewport,hasTouch:size!=='wide'});
  p.setDefaultTimeout(3900);
  if(film){
    await p.addInitScript(()=>window.filmDeck='light');
    await p.addInitScript(recordDeck);
  }
  p.on('pageerror',e=>errors.push(String(e)));
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  await p.addInitScript(([key,state])=>{
    const data=JSON.parse(state);
    data.now=Date.now();
    localStorage.setItem(key,JSON.stringify(data));
  },[KEY,exportSave(state,settings)]);
  await p.goto(source);
  await p.locator('.cf-stage .cf-world').first().waitFor();
  await p.evaluate(()=>document.fonts.ready);
  const root=p.locator('.cf-town');
  const district=i=>root.locator('[data-district="'+i+'"]');
  const ok=async(name)=>{
    await p.mouse.move(2,2);
    const clipped=await p.locator('button:visible,.cf-advice,.cf-order,.cf-pilot').evaluateAll(els=>els.filter(el=>{
      const b=el.getBoundingClientRect();
      return b.left<-.5||b.right>innerWidth+.5||b.bottom>innerHeight+.5||el.scrollWidth-el.clientWidth>1;
    }).map(e=>[e.className,e.textContent]));
    if(clipped.length)overflows.push({name,clipped});
    await p.screenshot({path:dir+'/'+label+'-'+name+'.png'});
  };
  if(mode==='home'){
    await ok('valley');
    await p.locator('.cf-stage .cf-menu').first().click();
    await p.getByRole('button',{name:/Bellwick/}).click();
  }else await p.locator('[data-job="2"]').click();
  await root.waitFor();
  const signal=root.locator('.cf-dispatch');
  const wide=root.getByRole('button',{name:'Wide'});
  const zoom=root.getByRole('button',{name:'Zoom',exact:true});
  if(film){
    await p.waitForTimeout(440);
    const frame=await root.locator('canvas.cf-world').evaluate(c=>{
      window.startDeck(c);
      return [c.width,c.height];
    });
    await p.keyboard.press('Space');
    await p.waitForTimeout(8060);
    const clip=await p.evaluate(()=>{window.stopDeck();return window.deckMix;});
    assert(clip.length>50000);
    await mkdir(dir+'/raw',{recursive:true});
    await writeFile(dir+'/raw/bellwick-film.webm',Buffer.from(clip,'base64'));
    console.log({frame});
  }else if(mode==='finished'||mode==='home'){
    await ok('center');
    if(mode!=='home'){
      await signal.click();await p.waitForTimeout(1740);
      await ok('festival');
      await p.waitForTimeout(932);await ok('clock');
      await p.waitForTimeout(1260);await ok('crystal');
      for(const i of [0,1,2,3]){
        await district(i).click();
        await ok('ward'+i);
      }
      await wide.click();
    }
  }else if(mode==='busy'||mode==='metro'){
    await ok('center');
    await signal.filter({hasText:'Signal 2×'}).waitFor();
    await ok('signal');
    if(size==='phone')await signal.tap();else await p.keyboard.press('Space');
    assert.match(await signal.innerText(),/2× load/);
    await ok('doubled');
    await zoom.click();
    await ok('close');
    await wide.click();
    await p.keyboard.press('1');
    await ok('switched');
    if(mode==='metro'&&size==='phone'){
      await root.locator('.cf-order').filter({hasText:'Tide Quay'}).waitFor({timeout:6100});
      await ok('delivered');
    }
  }else{
    await ok('center');
    await root.getByRole('button',{name:/How to build/}).click();
    await ok('guide');
    await p.keyboard.press('Escape');
    await district(1).click();
    await ok('first');
  }
  await p.keyboard.press('Escape');
  assert(!await root.count());
  const saved=await p.evaluate(key=>JSON.parse(localStorage.getItem(key)),KEY);
  if(mode==='busy'||mode==='metro')assert.equal(saved.journey.town.signals,t.signals+1);
  if(mode==='metro'&&size==='phone'){
    assert.equal(saved.journey.town.bound,0);
    assert.equal(saved.journey.town.built[3],t.built[3]+t.crates*2);
    assert.equal(saved.journey.town.trips,t.trips+1);
  }
  const result={mode,size,built:t.built,stock:t.store,selected:t.next,trips:t.trips,
    after:saved.journey.town.built,afterBound:saved.journey.town.bound,overflows,errors};
  console.log(JSON.stringify(result));
  await writeFile(dir+'/'+label+'.json',JSON.stringify(result,null,2));
  assert.deepEqual(errors,[]);
} finally {await browser.close();}
