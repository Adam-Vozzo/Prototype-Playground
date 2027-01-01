// Compare the same first real delivery under the two bridge layouts.
// All images come from the game's actual canvas, using the saved crew.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {mkdir,writeFile} from 'node:fs/promises';
import {Foundry,STEP,FLOOR,HEARTH,X,Y} from '../src/prototypes/chimefall/world.ts';
import {exportSave,KEY} from '../src/prototypes/chimefall/save.ts';
const url=process.env.CHIMEFALL_URL||new URL('../chimefall.local/Chimefall.html',import.meta.url).href;
const dir=process.env.CHIMEFALL_QA||'chimefall.local/handoff';
const mode=process.argv[2]||'walking';
const cases=mode==='walking'?['first','baskets']:mode==='raised'?['ramp','relay']:['phone','still'];
const wide={width:1280,height:720};
await mkdir(dir,{recursive:true});
const browser=await chromium.launch({headless:true,args:['--mute-audio','--disable-background-networking']});
try{
 for(const name of cases){
  const w=new Foundry(376);
  const high=name==='ramp'||name==='relay',fast=name==='relay';
  if(high)w.levels.porter=7;
  if(high||name==='baskets')w.levels.basket=6;
  if(fast)w.choices=[0];
  w.fillCrew();w.strike();
  for(let k=0;k<600;k++){
    if(w.crew.some(a=>a.cargo&&a.x-HEARTH<26))break;
    w.step(STEP);
  }
  assert(w.total===0);
  const porter=w.crew.filter(a=>a.cargo).sort((a,b)=>a.x-b.x)[0];
  assert(porter);
  const initial=porter.x;
  const prefs={mute:true,music:54,effects:73,toggle:false,reduced:name==='still'};
  const p=await browser.newPage({viewport:name==='phone'?{width:320,height:568}:wide});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  const mark=new Date('2026-12-31T12:00:01Z');
  await p.clock.install({time:new Date(mark.getTime()-1000)});await p.clock.pauseAt(mark);
  await p.addInitScript(([k,v])=>{
    const s=JSON.parse(v);s.now=Date.now();localStorage.setItem(k,JSON.stringify(s));
  },[KEY,exportSave(w,prefs)]);
  await p.goto(url);await p.locator('.cf-world').first().waitFor();
  await p.evaluate(()=>document.fonts.ready);
  await p.evaluate(([x,y,hearth,floor])=>{
    const sheet=document.createElement('canvas'),wide=70,high=56,z=4;
    sheet.width=4*wide*z;sheet.height=4*high*z;
    const c=sheet.getContext('2d');c.imageSmoothingEnabled=false;
    window.snapFrame=i=>{
      const stage=document.querySelector('.cf-world');
      const left=Math.round(x-stage.width/2), top=Math.round(y-stage.height/2);
      c.drawImage(stage,hearth-left-29,floor-top-45,wide,high,i%4*wide*z,Math.floor(i/4)*high*z,wide*z,high*z);
    };
    window.encodeSheet=()=>sheet.toDataURL('image/png').split(',')[1];
  },[X,Y,HEARTH,FLOOR]);
  const step=fast?25:34;
  for(let i=0;i<16;i++){
    await p.clock.runFor(i?step:18);
    await p.evaluate(i=>window.snapFrame(i),i);
    if(i===5||i===9)await p.screenshot({path:dir+'/'+name+'-'+i+'.png'});
  }
  const [data,live]=await p.evaluate(k=>{
    window.dispatchEvent(new Event('pagehide'));
    return [window.encodeSheet(),JSON.parse(localStorage.getItem(k))];
  },KEY);
  await writeFile(dir+'/'+name+'-sheet.png',Buffer.from(data,'base64'));
  const elapsed=Math.round((live.age-w.age)/STEP);
  let on=0;
  for(let j=0;j<elapsed;j++){
    w.step(STEP);
    if(!on&&w.total)on=j+1;
  }
  assert.equal(w.total,live.total);
  assert(w.total>0);assert.deepEqual(errors,[]);
  console.log({name,id:porter.id,initial,elapsed,deliveryMs:Math.round(on*STEP*1000),paid:w.total});
  await p.close();
 }
}finally{await browser.close();}
