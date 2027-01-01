import { chromium } from 'playwright';
import { Foundry } from '../src/prototypes/chimefall/world.ts';
import { items,price } from '../src/prototypes/chimefall/catalogue.ts';
import { exportSave,KEY } from '../src/prototypes/chimefall/save.ts';
import { mkdir,writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
const dir=process.env.CHIMEFALL_QA || 'chimefall.local/gift-study';
const url=process.env.CHIMEFALL_URL || new URL('../chimefall.local/Chimefall.html',import.meta.url).href;
const size=+(process.argv[2]||320), height=size===320?568:size===390?844:size===667?375:720;
const prefs={effects:73,music:54,mute:false,toggle:false,reduced:false};
await mkdir(dir,{recursive:true});
const w=new Foundry();
for(let i=0;i<60*1750&&w.waitingPeaks<6;i++){
  w.strike();
  if(i%27===0)w.buy(items.slice(0,4).sort((a,b)=>price(w.levels,a)-price(w.levels,b))[0]);
  if(w.charge>=100)w.peal();
  w.step();
}
assert(w.waitingPeaks>=6);
const errors=[],results=[];
const browser=await chromium.launch({headless:true,args:['--mute-audio','--disable-background-networking']});
try{
  const p=await browser.newPage({viewport:{width:size,height},hasTouch:size<900});
  p.setDefaultTimeout(4200);
  p.on('pageerror',e=>errors.push(e.message));
  await p.addInitScript(([key,json])=>{
    const data=JSON.parse(json);data.now=Date.now();localStorage.setItem(key,JSON.stringify(data));
  },[KEY,exportSave(w,prefs)]);
  await p.goto(url);
  await p.locator('.cf-peak').waitFor();
  await p.evaluate(()=>document.fonts.ready);
  for(let i=0;i<6;i++){
    await p.locator('.cf-peak').click();
    const choices=p.locator('.cf-choice');
    await choices.first().waitFor();
    const box=await p.locator('.cf-modal').evaluate(el=>{
      const d=el.getBoundingClientRect();
      const b=el.querySelector('.cf-choice:last-child').getBoundingClientRect();
      const names=[...el.querySelectorAll('.cf-choice strong')].map(n=>n.getBoundingClientRect().bottom<=d.bottom);
      return {height:Math.ceil(d.height),clip:Math.max(0,Math.ceil(b.bottom-d.bottom)),names};
    });
    results.push(box);
    if(![2,4].includes(i)||size===320)await p.screenshot({path:dir+'/gift-'+i+'-'+size+'.png'});
    await choices.nth(i%2).click();
  }
} finally{await browser.close()}
console.log(JSON.stringify({size,errors,results}));
await writeFile(dir+'/gift-'+size+'.json',JSON.stringify({size,errors,results},null,2));
assert.deepEqual(errors,[]);
