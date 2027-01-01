// Exercise both ways to reach the foundry from the stage in a real browser.
// The vessel fixture comes from scripts/colors-chimefall.mjs.
import {chromium} from 'playwright';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {importSave,exportSave,KEY} from '../src/prototypes/chimefall/save.ts';
const dir=process.env.CHIMEFALL_QA||'chimefall.local/touch';
const url=process.env.CHIMEFALL_URL||new URL('../chimefall.local/Chimefall.html',import.meta.url).href;
const file=process.env.CHIMEFALL_FLEET||'chimefall.local/colors/vessel.json';
const phone=process.argv[2]==='phone';
const mode=phone?'phone':'deck';
const size=phone?{width:320,height:568}:{width:1280,height:720};
const prefs={};
const {world:w}=importSave(await readFile(file,'utf8'),prefs);
for(const [k,n] of Object.entries({porter:41,basket:9,moth:16,magnet:6,flue:7}))while(w.levels[k]<n&&w.buy(k)){}
if(phone)assert(w.launch());
for(let i=0;i<60*16;i++)w.step();
for(let i=0;i<60*20&&(w.railTime<5.25||w.railTime>5.3||!w.canPeal);i++)w.step();
assert(w.canPeal&&!w.canSignal);
prefs.toggle=false;
await mkdir(dir,{recursive:true});
const errors=[];
const browser=await chromium.launch({headless:true,args:['--mute-audio','--disable-background-networking']});
try{
  const p=await browser.newPage({viewport:size,hasTouch:phone});
  p.setDefaultTimeout(3500);
  p.on('pageerror',e=>errors.push(String(e)));
  await p.addInitScript(([key,state])=>{
    const data=JSON.parse(state);data.now=Date.now();localStorage.setItem(key,JSON.stringify(data));
  },[KEY,exportSave(w,prefs)]);
  await p.goto(url);
  await p.locator('.cf-world').first().waitFor();
  await p.evaluate(()=>document.fonts.ready);
  await p.keyboard.press('m');
  const engine=p.locator('.cf-engine'),hearth=p.locator('.cf-hearth');
  const tap=async(el,x=.5,y=.5)=>{
    const b=await el.boundingBox();
    assert(b,'target has no box');
    const a=Math.round(b.x+b.width*x),c=Math.round(b.y+b.height*y);
    if(phone)await p.touchscreen.tap(a,c);
    else await p.mouse.click(a,c);
    return [Math.round(b.width),Math.round(b.height)];
  };
  if(!phone)await p.keyboard.down('Space');
  await engine.waitFor();
  await p.screenshot({path:dir+'/signal-'+mode+'.png'});
  const engineSize=await tap(engine,.27,.4);
  assert(!await engine.isVisible());
  assert(await p.locator('.cf-rush').isVisible());
  const hearthSize=await tap(hearth);
  assert(!await hearth.isVisible());
  assert(await p.locator('.cf-peal').isDisabled());
  await p.waitForTimeout(245);
  if(!phone)await p.keyboard.up('Space');
  await p.screenshot({path:dir+'/strike-'+mode+'.png'});
  await p.keyboard.press('t');
  const saved=await p.evaluate(key=>JSON.parse(localStorage.getItem(key)),KEY);
  assert.equal(saved.perfect,w.perfect+1);
  assert.equal(saved.peals,w.peals+1);
  assert(saved.rush>0);
  await tap(p.locator('.cf-ledger'));
  assert.equal(await p.locator('#cf-sheet-title').innerText(),'Forge ledger');
  await p.getByRole('button',{name:'Done'}).click();
  assert(!await p.locator('.cf-modal').isVisible());
  const result={mode,engineSize,hearthSize,perfect:saved.perfect,peals:saved.peals,errors};
  console.log(JSON.stringify(result));
  await writeFile(dir+'/action-'+mode+'.json',JSON.stringify(result,null,2));
  assert.deepEqual(errors,[]);
} finally {await browser.close();}
