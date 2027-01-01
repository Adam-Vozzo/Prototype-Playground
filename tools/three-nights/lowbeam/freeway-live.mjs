// Exercise the offline game with a browser's real input dispatch. A hybrid
// desktop deliberately advertises touch support throughout the keyboard run.
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

const dir='lowbeam.local/'+(process.argv[2]||'freeway-live');
await mkdir(dir,{recursive:true});
const clean=process.argv.includes('--production');
const log={errors:[],data:{}};
const browser=await chromium.launch({channel:'chromium',headless:true,
 args:['--mute-audio','--enable-gpu','--ignore-gpu-blocklist','--use-angle=d3d11']});
const page=await browser.newPage({viewport:{width:1440,height:900},hasTouch:true});
const error=m=>log.errors.push(m.slice(0,960));
page.on('pageerror',e=>error(e.stack??e.message));
page.on('console',m=>{if(m.type()==='error'||/GL_INVALID|shader error/i.test(m.text()))error(m.text())});
page.setDefaultTimeout(90000);
const action=key=>page.locator('[data-act="'+key+'"]:visible').first();
const screen=key=>page.waitForSelector('.lb-game[data-screen="'+key+'"]');
const press=key=>page.keyboard.press(key);
const paint=()=>page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))));
async function snap(name){
 await paint();
 await page.screenshot({path:dir+'/'+name+'.jpg',quality:93});
}
const state=()=>page.evaluate(()=>{
 const game=window.__lowbeam,d=game?.drive(),f=d?.freeway;
 return {page:document.querySelector('.lb-game')?.dataset.screen,
   hands:document.querySelectorAll('.lb-hands,[data-hold="gas"]').length,
   link:f?.link.id,road:f?.link.name,links:f?.links.length,s:d?.s,x:d?.x,kph:d?.kmh,clock:d?.time,
   hits:d?.impacts,passes:d?.passes,gps:f?.target?.name,path:f?.path,visited:f?.visited.filter(Boolean).length,
   cash:game?.profile.cash,earned:d?.earned};
});
try {
 const dest=pathToFileURL(clean?'lowbeam.local/Lowbeam.html':'lowbeam.local/studio/index.html').href;
 await page.goto(dest+'?preload');
 await screen('home');
 await page.waitForSelector('.lb-game:not([inert])');
 await page.waitForTimeout(1030);
 await snap('home');
 const t=Date.now();
 await page.keyboard.down('w');
 await screen('drive');
 log.openMs=Date.now()-t;
 await paint();
 log.data.start=await state();
 assert.equal(log.data.start.hands,0);
 if(!clean)assert.equal(log.data.start.links,108);
 await snap('start');
 await press('m');
 await page.waitForSelector('.lb-map');
 await page.keyboard.up('w');
 const before=await state();
 await snap('map');
 await page.locator('.lb-map-row').filter({hasText:'East Gate'}).first().click();
 await snap('east');
 await press('Enter');
 await page.waitForSelector('.lb-map',{state:'detached'});
 const after=log.data.selected=await state();
 if(!clean){
   assert.equal(after.gps,'East Gate');
   assert.deepEqual(after.path,[0,2]);
   assert.ok(after.clock-before.clock<.31);
 }
 await press('c');await press('c');
 await snap('cabin');
 await press('c');await press('c');
 await press('Escape');await screen('pause');
 await action('map').click();await page.waitForSelector('.lb-map');
 await press('m');await page.waitForSelector('.lb-map',{state:'detached'});
 await screen('pause');
 await action('resume').click();await screen('drive');
 await page.keyboard.down('w');
 if(!clean){
   await page.waitForFunction(()=>window.__lowbeam.drive().s>430,null,{timeout:46000});
   await snap('gantry');
   await page.waitForFunction(()=>window.__lowbeam.drive().freeway.link.id!==0,null,{timeout:32000});
   await page.keyboard.up('w');
   await snap('diverged');
   const left=log.data.branch=await state();
   assert.equal(left.link,1);
   assert.equal(left.gps,'East Gate');
   assert.ok(left.path.length>2&&left.path[0]===1&&left.path.at(-1)===2);
 }else{
   await page.waitForTimeout(1900);
   await page.keyboard.up('w');
 }
 await press('Escape');await screen('pause');await action('bank').click();
 await screen('result');await snap('bank');
 log.data.bank=await state();
 await action('home').click();await screen('home');
 await page.setViewportSize({width:390,height:844});
 await action('cruise').tap();
 await screen('drive');
 const gas=page.locator('[data-hold="gas"]:visible');
 await gas.waitFor();
 log.data.touch=await state();
 await snap('touch');
 await action('map').tap();await page.waitForSelector('.lb-map');
 await snap('touch-map');
 await page.locator('.lb-map-back').tap();
 await page.waitForSelector('.lb-map',{state:'detached'});
 await press('a');await paint();
 assert.equal((await state()).hands,0);
 await snap('keys-narrow');
 assert.deepEqual(log.errors,[]);
} catch(e) {
 error(e.stack||String(e));
 await page.screenshot({path:dir+'/failure.png',timeout:5500}).catch(()=>{});
 process.exitCode=1;
} finally {
 await browser.close();
 await writeFile(dir+'/report.json',JSON.stringify(log,null,2));
 console.log(JSON.stringify(log));
}
