// Recreate the cold play review's crowded six-gift run with the current rules.
import {chromium} from 'playwright';
import { mkdir,writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { Foundry } from '../src/prototypes/chimefall/world.ts';
import { items,price } from '../src/prototypes/chimefall/catalogue.ts';
import { KEY,exportSave } from '../src/prototypes/chimefall/save.ts';
const url=process.env.CHIMEFALL_URL||new URL('../chimefall.local/Chimefall.html',import.meta.url).href;
const dir=process.env.CHIMEFALL_QA||'chimefall.local/inspect';
await mkdir(dir,{recursive:true});
const prefs={effects:73,music:54,mute:false,reduced:false,toggle:false};
const path=[0,1,1,1,0,1];
const caps=[26,25,7,9,12,7,4,5];
const mode=process.argv[2]||'all';
const want=name=>mode==='all'||mode===name;
function simulate(stage) {
 const w=new Foundry();
 for(let frame=0;frame<60*1600;frame++){
  if(w.ready && w.choices.length===stage)break;
  if(w.ready)w.choose(path[w.choices.length]);
  if(frame%180<138)w.strike();
  if(w.charge>=100)w.peal();
  if(frame%30===0){
   const list=items.filter((k,j)=>(j<4||w.choices.length)&&w.levels[k]<caps[j]);
   list.sort((a,b)=>price(w.levels,a)-price(w.levels,b));if(list.length)w.buy(list[0]);
  }
  w.step();
 }
 assert(w.ready);assert.equal(w.choices.length,stage);
 if(stage===6) {
  assert.deepEqual(items.slice(0,4).map(k=>w.levels[k]),caps.slice(0,4));
  while(w.charge<100)w.step();
  while(w.railTime<3.32||w.railTime>3.35)w.step();
 }
 return w;
}
const b=await chromium.launch({headless:true,args:['--mute-audio','--disable-background-networking']});
const errors=[];
async function open(w,phone=false){
 const p=await b.newPage({viewport:phone?{width:390,height:844}:{width:1280,height:800},hasTouch:phone,isMobile:phone});
 p.on('pageerror',er=>errors.push(er.message));
 const fixture=await p.addInitScript(([key,save])=>{
   const data=JSON.parse(save);
   data.now=Date.now();
   localStorage.setItem(key,JSON.stringify(data));
 },[KEY,exportSave(w,prefs)]);
 await p.goto(url);await fixture.dispose();await p.waitForSelector('.cf-world');
 await p.evaluate(()=>document.fonts.ready);
 return p;
}
async function shot(p,name){await p.screenshot({path:dir+'/'+name+'.png'})}
try{
 if(want('dawn')||want('rail')||want('phone')){
  const w=simulate(6);
  await writeFile(dir+'/conditions.json',JSON.stringify({age:w.age,levels:w.levels,gifts:w.choices,total:w.total,pile:w.waiting},null,2));
  if(want('dawn')) {
   const p=await open(w);
   await p.waitForTimeout(670);
   await shot(p,'late');
   await p.locator('.cf-peak').click();
   await p.getByRole('button',{name:'Call the dawn'}).click();
   await p.waitForTimeout(1140);
   await shot(p,'seven');
   await p.getByRole('button',{name:'Stay a while'}).click({timeout:6500});
   await p.waitForTimeout(1300);
   await shot(p,'weakest');
   await p.waitForTimeout(2600);
   await shot(p,'settled');
   await p.close();
  }
  if(want('phone')){
   const p=await open(w,true);
   await p.waitForTimeout(560);
   await shot(p,'phone');
   await p.close();
  }
  if(want('rail')){
   const p=await open(w);
   await p.keyboard.down('Space');
   await p.locator('.cf-signal').waitFor({state:'visible',timeout:6500});
   await p.waitForTimeout(135);
   await shot(p,'held');
   await p.keyboard.up('Space');
   await p.keyboard.press('Space');
   await p.waitForTimeout(165);
   await shot(p,'tap');
   await p.keyboard.press('p');
   await p.waitForTimeout(300);
   await shot(p,'detail');
   await p.close();
  }
 }
 if(want('gifts')){
  for(const i of [0,1,2,3,4,5]){
   const p=await open(simulate(i));
   await p.locator('.cf-peak').click();
   await p.locator('.cf-choice').nth(path[i]).click();
   if(i===0){
    await p.waitForTimeout(290);await shot(p,'ember-flight');await p.waitForTimeout(425);
   }else await p.waitForTimeout(920);
   await shot(p,'gift-'+(i+1));
   await p.close();
  }
 }
} finally { await b.close(); }
assert.deepEqual(errors,[]);
console.log('Checked '+mode+' under '+dir);
