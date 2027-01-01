import {mkdir, readFile, writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {Foundry} from '../src/prototypes/chimefall/world.ts';
import {price,items} from '../src/prototypes/chimefall/catalogue.ts';
import {companions,branches} from '../src/prototypes/chimefall/companions.ts';
import {commissions} from '../src/prototypes/chimefall/commissions.ts';
import {exportSave,KEY} from '../src/prototypes/chimefall/save.ts';
const mode=process.argv[2]||'all';
const folder=process.env.CHIMEFALL_QA||'chimefall.local/colors';
const url=process.env.CHIMEFALL_URL||new URL('../chimefall.local/Chimefall.html',import.meta.url).href;
const prefs={effects:73,music:54,mute:false,reduced:false,toggle:false};
await mkdir(folder,{recursive:true});
const store=async(name,w)=>await writeFile(folder+'/'+name+'.json',exportSave(w,prefs));

async function run(w,path) {
  const id=w.journey.active;
  const work=w.journey.commissions;
  let earned=0,near=false;
  if(id==='city')w.toggleGate();
  for(let i=0;i<600*60;i++) {
    if(w.ready)w.choose(+path[w.choices.length]);
    const active=id&&!work.earned(id);
    if(active && !near && work.progress[id]===commissions[id].target-1){
      await store('near-'+id,w);
      near=true;
    }
    w.strike(true,w.canSignal);
    if(w.charge>=100 && !(active&&id==='inlet'))w.peal();
    if(i%45===0){
      let available=items.filter((_,index)=>index<4||w.choices.length);
      if(active && id==='cinder')available=available.filter(key=>key!=='ram');
      if(active && (id==='inlet'||id==='ice'||id==='city')){
        available=available.filter(k=>['ram','wheel','alloy'].includes(k)||(k==='basket'&&id==='inlet'&&w.load<9));
      }
      const score=key=>price(w.levels,key)*(key==='alloy'?.14:1);
      available.sort((a,b)=>score(a)-score(b));
      w.buy(available[0]);
    }
    w.step();
    if(id&&!earned&&work.earned(id))earned=w.age;
    if(w.won&&(!id||earned))break;
  }
  assert(w.won,'Dawn not reached for '+id);
  if(id){
    console.log(id,JSON.stringify(work.progress),earned.toFixed(1),'seconds to earn, dawn at',w.journey.finished.toFixed(1));
    assert(work.earned(id),'Could not earn '+id);
    assert.equal(work.flying,undefined,'A reward must never silently replace another design');
  }
  if(id&&id!=='city')return w;
  w.openYard();
  while(!w.yard.ready && w.yard.age<420) {
    w.strike(true,w.canSignal);
    if(w.charge>=100)w.peal();
    w.step();
  }
  assert(w.yard.ready);
  return w;
}
if(mode==='all'||mode==='routes'){
  const first=await run(new Foundry(),'1111010');
  assert(first.launch());
  let w=first;
  // The second climb takes the other two passes to meet the full crew.
  for(const [id,path] of [['cinder','0000100'],['inlet','1011100'],['ice','1001100'],['city','1111010']]) {
    const next=w.recast(id);
    assert(next,'Missing '+id);
    w=await run(next,path);
  }
  await store('vessel',w);
}
if(mode==='all'||mode==='browser'){
  const browser=await chromium.launch({headless:true,args:['--mute-audio','--disable-background-networking']});
  const errors=[];
  async function open(file,width,height){
    const p=await browser.newPage({viewport:{width,height},isMobile:width<900,hasTouch:width<900});
    p.setDefaultTimeout(7000);
    p.on('pageerror',e=>errors.push(e.message));
    const data=await readFile(folder+'/'+file+'.json','utf8');
    await p.addInitScript(([key,data])=>{
      if(localStorage.getItem(key))return;
      const w=JSON.parse(data);w.now=Date.now();
      localStorage.setItem(key,JSON.stringify(w));
    },[KEY,data]);
    await p.goto(url);
    await p.locator('.cf-world').waitFor();
    await p.evaluate(()=>document.fonts.ready);
    return p;
  }
  const shot=(p,name)=>p.screenshot({path:folder+'/'+name+'.png'});
  const pick=(p,id)=>p.getByRole('button',{name:companions[id].name}).click();
  const saved=p=>p.evaluate(key=>JSON.parse(localStorage.getItem(key)),KEY);
  const inspect=async(p,id)=>{
    await p.locator('.cf-menu').click();
    await p.getByRole('button',{name:/Companions/}).click();
    await pick(p,id);
  };
  try{
    const p=await open('vessel',1280,720);
    for (const id of branches){
      await inspect(p,id);
      assert.equal(await p.locator('.cf-earned').count(),4);
      await shot(p,'tailor-'+id);
      const button=p.locator('.cf-wear');
      assert.equal(await button.innerText(),'Fly these colors');
      await button.click();
      assert.equal(await button.getAttribute('aria-pressed'),'true');
      assert.equal((await saved(p)).journey.commissions.flying,id);
      await p.keyboard.press('Escape');
      await p.waitForTimeout(235);
      await shot(p,'sail-'+id);
    }
    await p.reload();
    await p.locator('.cf-world').waitFor();
    assert.equal((await saved(p)).journey.commissions.flying,'city');
    await p.locator('[data-job="3"]').click();
    await p.waitForTimeout(2500);
    await shot(p,'flight-city');
    await p.locator('.cf-peak').click();
    await shot(p,'flight-record');
    await p.getByRole('button',{name:'Recast the bell'}).click();
    await pick(p,'inlet');
    await p.getByRole('button',{name:'Recast',exact:true}).click();
    await p.waitForTimeout(900);
    const dawn=await saved(p);
    assert.equal(dawn.journey.active,'inlet');
    assert.equal(dawn.journey.commissions.flying,'city');
    await shot(p,'crossed-colors');
    await inspect(p,'city');
    await p.locator('.cf-wear').click();
    const after=await saved(p);
    assert.equal(after.journey.commissions.flying,undefined);
    assert.deepEqual(after.journey.commissions.progress,dawn.journey.commissions.progress);
    await p.close();
    for(const [width,height] of [[320,568],[390,844],[667,375]]) {
      const q=await open('vessel',width,height);
      await inspect(q,'ice');
      await q.locator('.cf-wear').click();
      await shot(q,'colors-'+width);
      await q.keyboard.press('Escape');
      await shot(q,'sail-'+width);
      await q.locator('.cf-peak').click();
      await q.getByRole('button',{name:'Recast the bell'}).click();
      await pick(q,'cinder');
      await shot(q,'recast-'+width);
      await q.getByRole('button',{name:'Keep playing'}).click();
      assert.equal((await saved(q)).journey.active,'city');
      assert.equal((await saved(q)).journey.commissions.flying,'ice');
      await q.close();
    }
    for(const id of branches){
      const q=await open('near-'+id,id==='cinder'?320:1280,id==='cinder'?568:720);
      await inspect(q,id);
      assert.equal(await q.locator('.cf-wear').count(),0);
      await shot(q,'progress-'+id);
      await q.close();
    }
  } finally {await browser.close()}
  assert.deepEqual(errors,[]);
  console.log('All four flags, animated sails, save continuity, mobile recast and changing colors independently passed.');
}
