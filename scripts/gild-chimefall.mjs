import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';
import { Foundry } from '../src/prototypes/chimefall/world.ts';
import { KEY,exportSave } from '../src/prototypes/chimefall/save.ts';
import { items,price } from '../src/prototypes/chimefall/catalogue.ts';
const dir=process.env.CHIMEFALL_QA||'chimefall.local/metal';
const url=process.env.CHIMEFALL_URL||new URL('../chimefall.local/Chimefall.html',import.meta.url).href;
const prefs={effects:73,music:54,mute:false,reduced:false,toggle:false};
await mkdir(dir,{recursive:true});
const b=await chromium.launch({headless:true,args:['--mute-audio','--disable-background-networking']});
const errors=[];
async function open(w) {
  const p=await b.newPage({viewport:{width:1366,height:768}});
  p.on('pageerror',e=>errors.push(e.message));
  await p.addInitScript(([key,raw])=>{
    const data=JSON.parse(raw);data.now=Date.now();
    localStorage.setItem(key,JSON.stringify(data));
  },[KEY,exportSave(w,prefs)]);
  await p.goto(url);
  await p.locator('.cf-world').waitFor();
  await p.evaluate(()=>document.fonts.ready);
  return p;
}
async function take(p,name,close=false) {
  const clip=close?await p.locator('.cf-bell').boundingBox():undefined;
  await p.screenshot({path:dir+'/'+name+'.png',clip});
}
try {
  const w=new Foundry();
  const intro=await open(w);
  await intro.waitForTimeout(1170);
  await take(intro,'invitation');
  await intro.keyboard.press('Space');
  await intro.waitForTimeout(111);
  await take(intro,'flinch');
  await intro.waitForTimeout(475);
  await take(intro,'fetch');
  await intro.close();
  const seen=new Set();
  for(let i=0;i<60*650&&w.levels.alloy<10;i++){
    w.strike(true,w.canSignal);
    if(w.ready)w.choose(1);
    if(w.charge>=100)w.peal();
    if(i%51===0){
      const score=k=>price(w.levels,k)*(k==='alloy'?.12:1);
      const key=items.filter((_,j)=>j<4||w.choices.length).sort((a,b)=>score(a)-score(b))[0];
      if(key==='alloy'&&w.gold>=price(w.levels,key)&&[0,2,4,6,9].includes(w.levels.alloy)){
        const level=1+w.levels.alloy;
        const p=await open(w);
        await p.keyboard.press('4');
        assert.match(await p.locator('[data-item=alloy]').innerText(),new RegExp('×'+level));
        await p.waitForTimeout(210);
        await take(p,'leaf-'+level+'-fresh',true);
        await p.waitForTimeout(1020);
        await take(p,'leaf-'+level,true);
        if(level===10||level===5)await take(p,'bells-'+level);
        seen.add(level);
        await p.close();
      }
      w.buy(key);
    }
    w.step();
  }
  assert.equal(seen.size,5);
  assert.deepEqual(errors,[]);
  console.log('Opening and Gold leaf at 1, 3, 5, 7 and 10 captured through the shop.');
}finally{await b.close()}
