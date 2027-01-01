// Browser integration checks for background returns, stale tabs and loaded saves.
// All test worlds begin from actual strikes or a valid pre-existing foundry.
import { chromium } from 'playwright';
import { mkdir } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { Foundry } from '../src/prototypes/chimefall/world.ts';
import { items,price } from '../src/prototypes/chimefall/catalogue.ts';
import { KEY,exportSave } from '../src/prototypes/chimefall/save.ts';
const prefs={effects:73,music:54,mute:false,reduced:false,toggle:false};
const url=process.env.CHIMEFALL_URL||new URL('../chimefall.local/Chimefall.html',import.meta.url).href;
const folder=process.env.CHIMEFALL_QA||'chimefall.local/returns';
await mkdir(folder,{recursive:true});
const browser=await chromium.launch({headless:true,args:['--mute-audio','--disable-background-networking']});
const context=await browser.newContext({viewport:{width:1280,height:720}});
const errors=[];
const time=Date.now();
const delay=3600_000;
const start=new Foundry();
for(let i=0;i<300;i++){start.strike();start.step()}
assert(start.buy('ram'));
async function open(offset=0,save=start,scope=context) {
  const page=await scope.newPage();
  page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(({key,save,base,offset})=>{
    window.instant=base+offset;
    window.background=false;
    Date.now=()=>window.instant;
    Object.defineProperty(document,'hidden',{get:()=>window.background});
    if(!localStorage.getItem(key))localStorage.setItem(key,save);
  },{key:KEY,save:exportSave(save,prefs,time),base:time,offset});
  await page.goto(url);
  await page.locator('.cf-world').waitFor();
  await page.evaluate(()=>document.fonts.ready);
  return page;
}
const checkpoint=page=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),KEY);
async function hide(page){
  await page.evaluate(()=>{
    window.background=true;
    document.dispatchEvent(new Event('visibilitychange'));
  });
}
async function resume(page){
  await page.evaluate(()=>{
    window.background=false;
    document.dispatchEvent(new Event('visibilitychange'));
  });
}
async function elapsed(page,ms){
  await page.evaluate(ms=>{window.instant+=ms},ms);
}
async function leaving(page){
  await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pagehide')));
}
async function shot(page,name){
  await page.screenshot({path:folder+'/'+name+'.png'});
  const overlap=await page.locator('.cf-info').evaluate(bar=>{
    const rects=[...bar.children].filter(el=>el.checkVisibility()).map(el=>el.getBoundingClientRect());
    return rects.some((r,i)=>r.left<0 || r.right>innerWidth+1 || (i>0 && r.left<rects[i-1].right-1));
  });
  assert.equal(overlap,false,name+' controls overlap');
}
try {
  const first=await open();
  await first.waitForTimeout(150);
  await hide(first);
  const old=await checkpoint(first);
  await elapsed(first,delay);
  await leaving(first);
  assert.deepEqual(await checkpoint(first),old);
  const other=await open(delay);
  const gained=await checkpoint(other);
  assert(gained.gold-old.gold>7500);
  console.log('hidden return',gained.gold-old.gold);
  await shot(other,'return');
  const peak=other.locator('.cf-peak');
  assert.match(await peak.innerText(),/2 ready/);
  await peak.click();
  await shot(other,'two-peaks');
  await other.locator('.cf-choice').last().click();
  assert.match(await other.locator('.cf-toast').innerText(),/Twin strike/);
  const chosen=await checkpoint(other);
  assert.deepEqual(chosen.choices,[1]);
  await leaving(first);
  assert.deepEqual(await checkpoint(first),chosen);
  await resume(first);
  assert.match(await first.locator('.cf-peak').innerText(),/Moonrise/);
  assert.match(await first.locator('.cf-toast').innerText(),/another tab/);
  await shot(first,'adopted');
  await first.locator('.cf-peal').click();
  await first.waitForTimeout(1550);
  await hide(first);
  const after=await checkpoint(first);
  assert.equal(after.peals,1);
  assert.deepEqual(after.choices,[1]);
  assert(after.total>=chosen.total);
  await other.close();
  await elapsed(first,28800_000);
  await resume(first);
  await first.waitForTimeout(200);
  for(const [width,height] of [[1280,720],[585,768],[390,844],[320,568]]){
    await first.setViewportSize({width,height});
    await first.waitForTimeout(80);
    assert.equal(await first.locator('.cf-full').isVisible(),true);
    await shot(first,'full-'+width);
  }
  await first.locator('.cf-menu').click();
  await first.getByRole('button',{name:/Forge ledger/}).click();
  assert(await first.locator('.cf-shift-body').isVisible());
  await first.getByRole('button',{name:'All earnings'}).click();
  assert.match(await first.locator('dialog').innerText(),/24K embers \(full\)/);
  await shot(first,'ledger-320');
  await first.keyboard.press('Escape');
  await first.locator('.cf-peak').click();
  await first.locator('.cf-choice').last().click();
  assert.deepEqual((await checkpoint(first)).choices,[1,1]);
  await shot(first,'bond-320');
  await first.close();
  const returner=new Foundry();
  for(let i=0;i<60*900 && returner.choices.length<4;i++) {
    returner.strike(true,returner.canSignal);
    if(returner.ready) returner.choose(1);
    if(returner.charge>=100)returner.peal();
    if(i%50===0) {
      const cheapest=items.filter((_,j)=>j<4 || returner.choices.length)
        .sort((a,b)=>price(returner.levels,a)-price(returner.levels,b))[0];
      returner.buy(cheapest);
    }
    returner.step();
  }
  assert.equal(returner.choices.length,4);
  const narrow=await browser.newContext({viewport:{width:320,height:568},isMobile:true,hasTouch:true});
  const queued=await open(28800_000,returner,narrow);
  assert.match(await queued.locator('.cf-peak').innerText(),/[23] ready/);
  await queued.locator('.cf-peak').tap();
  await shot(queued,'queued-gifts-320');
  await queued.waitForTimeout(490);
  await shot(queued,'queued-gifts-320-settled');
  const metrics=await queued.evaluate(()=>{
    const modal=document.querySelector('dialog').getBoundingClientRect();
    const boxes=[...document.querySelectorAll('.cf-choice strong')].map(el=>el.getBoundingClientRect().bottom);
    return {height:modal.height,bottom:modal.bottom,titles:boxes};
  });
  console.log('Queued gift titles',metrics);
  assert.equal(metrics.titles.length,2);
  assert(metrics.titles.every(y=>y<metrics.bottom-4));
  await queued.locator('.cf-choice').first().tap();
  await shot(queued,'queued-chosen-320');
  await queued.locator('.cf-peak').tap();
  await shot(queued,'queued-final-320');
  assert.deepEqual((await checkpoint(queued)).choices,[1,1,1,1,0]);
  await narrow.close();
  assert.deepEqual(errors,[]);
  console.log('Two windows, hidden close, recast-safe adoption, manual catch-up and full ember controls passed.');
} finally {
  await browser.close();
}
