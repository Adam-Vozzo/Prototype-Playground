// Compare the train entering a tunnel, filling both wagons and unloading.
// The save reaches this trip by normal play, with no manual cargo setup.
import {chromium} from 'playwright';
import {strict as assert} from 'node:assert';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {KEY,exportSave,importSave,sleepShift} from '../src/prototypes/chimefall/save.ts';
import {carX} from '../src/prototypes/chimefall/rail.ts';
import {recordDeck} from './film-chimefall.mjs';
const src=process.env.CHIMEFALL_URL||new URL('../chimefall.local/Chimefall.html',import.meta.url).href;
const out=process.env.CHIMEFALL_QA||'chimefall.local/freight';
const mode=process.argv[2]||'turn',film=mode==='film',inbound=mode!=='turn';
const small=mode==='phone'||mode==='postphone',still=mode==='still',town=mode.startsWith('post');
const size=small?{width:320,height:568}:film?{width:768,height:570}:{width:1280,height:720};
const settings={effects:73,music:54,mute:!film,reduced:still,toggle:false};
const w=importSave(await readFile('chimefall.local/colors/vessel.json','utf8'),{}).world;
if(town){
  assert(w.launch());
  const t=w.journey.town,a=w.journey.atlas;
  assert(t.send(0));
  const v=a.board(0);while(!v.done)v.step(1/60);
  a.finish(v);t.post.voyage(0,a.count);sleepShift(w,28800);
  assert(t.complete);assert(t.post.light(0));assert.equal(t.post.rank(),4);
}
if(!w.gate)assert(w.toggleGate());
// Start on a fresh departure so a saved signal from the preceding run
// cannot count as a new perfect call.
for(let i=0;i<785&&w.railTime>.02;i++)w.step();
const t0=film?5.75:inbound?8.1:2.8;
for(let i=0;i<980;i++){
  if(!film&&inbound&&w.canSignal)w.strike(true,true);
  if(w.railTime>=t0&&w.railTime<t0+.02)break;
  w.step();
}
assert(Math.abs(w.railTime-t0)<.021);
if(inbound&&!film)assert(w.trainBoost===2&&w.freight===w.carriage);
const data={mode,start:w.railTime,freight:w.freight,cap:w.carriage,errors:[],frames:[]};
const b=await chromium.launch({headless:true,args:['--mute-audio','--disable-background-networking']});
try{
  const p=await b.newPage({viewport:size,hasTouch:small});
  p.setDefaultTimeout(3000);
  await mkdir(out+'/raw',{recursive:true});
  p.on('pageerror',e=>data.errors.push(e.message));
  if(!film){
    const time=new Date('2026-12-31T12:00:01Z');
    await p.clock.install({time:new Date(time.getTime()-1000)});await p.clock.pauseAt(time);
  }
  await p.addInitScript(([key,raw])=>{
    const s=JSON.parse(raw);s.now=Date.now();localStorage.setItem(key,JSON.stringify(s));
    window.filmDeck='light';
  },[KEY,exportSave(w,settings)]);
  if(film)await p.addInitScript(recordDeck);
  await p.goto(src);await p.locator('.cf-bell').waitFor();await p.evaluate(()=>document.fonts.ready);
  await p.keyboard.press('z');
  const glass=p.locator('.cf-glass'),title=glass.locator('strong');
  for(let k=0;k<4&&await title.textContent()!=='Freight line';k++)await p.keyboard.press('ArrowLeft');
  assert.equal(await title.textContent(),'Freight line');
  if(film){
    await p.waitForTimeout(380);
    await glass.locator('.cf-glass-frame canvas').evaluate(c=>window.startDeck(c));
    await p.getByRole('button',{name:'Signal the passing train'}).click();
    await p.waitForTimeout(5180);
    const raw=await p.evaluate(()=>{window.stopDeck();return window.deckMix;});
    await writeFile(out+'/raw/freight-film.webm',Buffer.from(raw,'base64'));
  }else{
    let ms=0;
    const shots=mode==='turn'?[3,3.46,3.91,4.34,4.46,4.75,5.37]:
      [8.28,8.76,8.98,9.18,9.46,9.69,10.05,10.68,10.89,11.3];
    for(const where of shots){
      const target=Math.round((where-w.railTime)*1000);
      await p.clock.runFor(target-ms);ms=target;
      await p.screenshot({path:out+'/'+mode+'-'+where.toFixed(2)+'.png'});
      data.frames.push([where,+carX(where).toFixed(1),await glass.locator('.cf-glass-head div span').textContent()]);
    }
  }
  const saved=await p.evaluate(key=>{window.dispatchEvent(new Event('pagehide'));return JSON.parse(localStorage.getItem(key));},KEY);
  data.end={time:saved.railTime,fare:saved.lastFare,perfect:saved.perfect,total:saved.total,freight:saved.freight};
  if(film){assert(saved.perfect>w.perfect&&saved.lastFare>0);}
  else{
    const before=importSave(exportSave(w,settings),{}).world;
    const frames=Math.round((saved.age-before.age)*60);
    data.ticks=frames;
    for(let k=0;k<frames;k++)before.step();
    assert.equal(saved.total,before.total);assert.deepEqual(saved.checkpoint,before.checkpoint());
    assert.equal(saved.lastFare,before.lastFare);assert.equal(saved.freight,before.freight);
    if(inbound)assert(saved.railTrips===w.railTrips+1&&saved.lastFare>0);
  }
  assert.deepEqual(data.errors,[]);
  await writeFile(out+'/'+mode+'.json',JSON.stringify(data,null,2));
  console.log(JSON.stringify(data));
}finally{await b.close();}
