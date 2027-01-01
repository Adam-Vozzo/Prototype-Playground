// Use the five-climb save created by colors-chimefall.mjs. This page runs
// from the ordinary standalone document and is driven only by its controls.
import {readFile,mkdir} from 'node:fs/promises';
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {KEY,importSave} from '../src/prototypes/chimefall/save.ts';
import {companions} from '../src/prototypes/chimefall/companions.ts';
const mode=process.argv[2]||'qa';
const dir=process.env.CHIMEFALL_QA||'chimefall.local/parade';
const url=process.env.CHIMEFALL_URL||new URL('../chimefall.local/Chimefall.html',import.meta.url).href;
const file=process.env.CHIMEFALL_FLEET||'chimefall.local/colors/vessel.json';
const data=await readFile(file,'utf8');
const {world}=importSave(data,{});
assert(world.yard.ready&&world.journey.commissions.complete);
const video=mode==='capture';
const size={width:1280,height:720};
await mkdir(dir+'/raw',{recursive:true});
const browser=await chromium.launch({headless:true,args:['--mute-audio','--disable-background-networking']});
const context=await browser.newContext({viewport:size,recordVideo:video?{size,dir:dir+'/raw'}:undefined});
const errors=[];
const p=await context.newPage();
p.on('pageerror',e=>errors.push(e.message));
p.setDefaultTimeout(7000);
await p.addInitScript(([key,raw])=>{
  if(localStorage.getItem(key))return;
  const w=JSON.parse(raw);w.now=Date.now();localStorage.setItem(key,JSON.stringify(w));
},[KEY,data]);
const saved=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),KEY);
const shot=async name=>{
  await p.screenshot(video ? {path:dir+'/'+name+'.jpg',quality:95} : {path:dir+'/'+name+'.png'});
};
const wait=ms=>p.waitForTimeout(ms);
async function dress(id,index) {
  await p.locator('.cf-menu').click();
  await p.getByRole('button',{name:/Companions/}).click();
  await p.getByRole('button',{name:companions[id].name}).click();
  if(video)await wait(480);
  await p.locator('.cf-wear').click();
  await p.keyboard.press('Escape');
  assert.equal((await saved()).journey.commissions.flying,id);
  await wait(video?490:115);
  await shot(index+'-'+id);
  if(video)await wait(500);
}
try {
  await p.goto(url);
  await p.locator('.cf-world').waitFor();
  await p.evaluate(()=>document.fonts.ready);
  if(video){
    await dress('inlet',30);
    await dress('ice',31);
    await dress('city',32);
  }
  await dress('cinder',33);
  await p.locator('[data-job="3"]').click();
  const before=await saved();
  assert.equal(before.journey.launches,world.journey.launches+1);
  await p.mouse.move(1278,711);
  await wait(1800);await shot('34-moored');
  await wait(1250);await shot('35-escorts');
  await wait(1310);await shot('36-formation');
  if(!video) {
    await p.setViewportSize({width:320,height:568});
    await wait(110);await shot('narrow-formation');
    assert.match(await p.locator('.cf-peak').innerText(),/Aloft/);
    const boxes=await Promise.all(['.cf-ledger','.cf-peak','.cf-menu'].map(s=>p.locator(s).boundingBox()));
    assert(boxes[0].x+boxes[0].width<=boxes[1].x && boxes[1].x+boxes[1].width<=boxes[2].x);
    await p.setViewportSize({width:390,height:844});
    await wait(80);await shot('portrait-formation');
    await p.setViewportSize({width:667,height:375});
    await wait(80);await shot('wide-formation');
    await p.setViewportSize(size);
  }
  await wait(1450);await shot('37-parade');
  await wait(1360);await shot('38-clouds');
  await wait(2950);await shot('39-departure');
  if(!video) {
    await p.waitForFunction(key=>JSON.parse(localStorage.getItem(key)).yard.flight>14,KEY,{timeout:22000});
    await p.locator('.cf-peak').click();
    await shot('flight-log');
    await p.getByRole('button',{name:'Replay flight'}).click();
    const after=await saved();
    assert.equal(after.journey.launches,before.journey.launches);
    assert.deepEqual(after.journey.flightTimes,before.journey.flightTimes);
    assert.equal(after.yard.flight,0);
    assert(after.gold>=before.gold);
    await wait(4200);
    await shot('replay');
    await p.setViewportSize({width:2560,height:1080});
    await wait(230);await shot('panorama');
    await p.setViewportSize({width:3840,height:960});
    await wait(200);await shot('outer-piers');
    await wait(4600);await shot('fleet-exit');
    await wait(680);await shot('skyway');
  }
  const clip=p.video();
  await context.close();
  if(clip)await clip.saveAs(dir+'/four-colors.webm');
}finally{
  await browser.close();
}
assert.deepEqual(errors,[]);
console.log('Earned designs, fleet and flight log checked at '+dir);
