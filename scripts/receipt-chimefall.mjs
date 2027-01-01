// Drive a normal saved game through a real return and a second brief tab switch.
// All dates, input and observations are external to the running simulation.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {Foundry} from '../src/prototypes/chimefall/world.ts';
import {KEY,exportSave,importSave,sleepShift} from '../src/prototypes/chimefall/save.ts';
const url=process.env.CHIMEFALL_URL||new URL('../chimefall.local/Chimefall.html',import.meta.url).href;
const folder=process.env.CHIMEFALL_QA||'chimefall.local/receipt';
const scenario=process.argv[2]||'first',view=process.argv[3]||'phone';
const viewport=({wide:{width:1280,height:720},phone:{width:320,height:568},short:{width:667,height:375}})[view];
const touch=view!=='wide',name=scenario+'-'+view;
const prefs={effects:73,music:54,mute:true,reduced:false,toggle:false};
await mkdir(folder,{recursive:true});
const read=async()=>importSave(await readFile('chimefall.local/colors/vessel.json','utf8'),{}).world;
const first=scenario==='first'||scenario==='brief';
const w=first?new Foundry(4415):await read();
if(first){
  for(let i=0;i<340;i++){w.strike();w.step();}
  assert(w.buy('ram'));
}else if(scenario==='yard'){
  // Isolate an uneven build, all other levels and routes from normal play.
  w.yard.phase='building';w.yard.built=[143400,68500,76000];
  assert.equal(w.yard.slowest,1);
}else{
  assert(w.launch());const t=w.journey.town;
  assert(t.send(0));
  if(scenario==='mail'){
    const a=w.journey.atlas;
    const v=a.board(0);while(!v.done)v.step(1/60);
    a.finish(v);t.post.voyage(0,a.count);sleepShift(w,28800);assert(t.complete);
    assert(t.post.light(0));
  }
}
const age=scenario==='brief'?11:scenario==='first'?3*86400+7544:scenario==='town'?522:3660;
const saved=exportSave(w,prefs),expected=importSave(saved,{}).world;
sleepShift(expected,age);
const data={name,age,errors:[]};
const b=await chromium.launch({headless:true,args:['--mute-audio','--disable-background-networking']});
try{
  const p=await b.newPage({viewport,hasTouch:touch,isMobile:touch});
  p.on('pageerror',e=>data.errors.push(e.message));p.setDefaultTimeout(4000);
  const time=new Date('2027-01-01T01:00:01Z');
  await p.clock.install({time:new Date(time.getTime()-1000)});await p.clock.pauseAt(time);
  await p.addInitScript(([key,raw,seconds])=>{
    window.hiddenNow=false;
    Object.defineProperty(document,'hidden',{get:()=>window.hiddenNow});
    if(!localStorage.getItem(key)){
      const data=JSON.parse(raw);data.now=Date.now()-1000*seconds;localStorage.setItem(key,JSON.stringify(data));
    }
  },[KEY,saved,age]);
  const load=async()=>{await p.goto(url);await p.locator('.cf-bell').waitFor();await p.evaluate(()=>document.fonts.ready);};
  const checkpoint=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),KEY);
  const leaving=()=>p.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pagehide')));
  const tab=hidden=>p.evaluate(hidden=>{window.hiddenNow=hidden;document.dispatchEvent(new Event('visibilitychange'));},hidden);
  const shot=part=>p.screenshot({path:folder+'/'+name+'-'+part+'.png'});
  const tap=loc=>touch?loc.tap():loc.click();
  const button=s=>p.getByRole('button',{name:s,exact:true});
  const ledger=p.locator('.cf-ledger'),flag=p.locator('.cf-shift-flag');
  await load();const initial=await checkpoint();
  data.report=initial.receipt;
  assert.equal(initial.gold,expected.gold);
  assert.deepEqual(initial.receipt,expected.receipt);
  assert.equal(await p.locator('dialog[open]').count(),0);
  await p.clock.runFor(85);
  await shot('hud');
  assert.equal(await flag.isVisible(),scenario!=='brief');
  if(scenario!=='brief'){
    if(scenario==='first')assert(initial.receipt.after.ready>=3);
    if(scenario==='yard')assert.equal(initial.receipt.slowest,1);
    if(scenario==='mail')assert(initial.receipt.after.letters[0]>=19);
    await tab(true);await p.clock.fastForward(3500);await tab(false);await p.clock.runFor(110);
    const small=await checkpoint();
    assert.deepEqual(small.receipt,initial.receipt);assert(await flag.isVisible());
    await tap(ledger);
    assert(await p.locator('.cf-shift-body').isVisible());assert.equal(await button('Last shift').getAttribute('aria-pressed'),'true');
    await shot('shift');
    data.text=await p.locator('.cf-shift-body').innerText();
    data.size=await p.locator('.cf-content').evaluate(el=>[el.scrollWidth,el.clientWidth,el.scrollHeight,el.clientHeight]);
    const [sw,cw,sh,ch]=data.size;
    assert(sw<=cw+1,'Ledger width '+sw+' > '+cw);
    assert(sh<=ch+2,'Report height '+sh+' > '+ch);
    await tap(button('All earnings'));
    assert(await p.locator('.cf-earnings').isVisible());assert(await p.locator('.cf-shift-body').isHidden());
    await shot('earnings');
    await tap(button('Last shift'));
    assert(await p.locator('.cf-shift-body').isVisible());
    await tap(button('Done'));await p.clock.runFor(100);await leaving();
    assert(await flag.isHidden());
    const checked=await checkpoint();
    assert.deepEqual(checked.choices,initial.choices);assert.equal(checked.peals,initial.peals);
    assert.deepEqual(checked.receipt,{...initial.receipt,read:true});
    await p.clock.fastForward(3100);
    await p.reload();await ledger.waitFor();await p.clock.runFor(85);
    await tap(ledger);
    assert(await p.locator('.cf-earnings').isVisible());
    await tap(button('Last shift'));
    assert.equal(await p.locator('.cf-shift-body').innerText(),data.text);
    assert.deepEqual((await checkpoint()).receipt,checked.receipt);
  }else{
    await tap(ledger);
    assert(await p.locator('.cf-earnings').isVisible());assert.equal(await p.locator('.cf-shift-tabs').count(),0);
  }
  assert.deepEqual(data.errors,[]);
  await writeFile(folder+'/'+name+'.json',JSON.stringify(data,null,2));
  console.log(JSON.stringify(data));
}finally{await b.close();}
