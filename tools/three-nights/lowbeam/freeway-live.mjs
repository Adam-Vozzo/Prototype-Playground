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
page.setDefaultTimeout(150000);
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
 const t=Date.now();
 await page.goto(dest);
 await page.waitForSelector('.lb-game[data-screen="drive"]:not([inert]) .lb-deckwalk');
 log.openMs=Date.now()-t;
 assert.equal(await page.evaluate(()=>!!window.__lowbeam),!clean);
 await snap('workshop');
 await press('g');
 await page.getByText('Key locker',{exact:true}).first().waitFor();
 await snap('locker');
 await press('Escape');
 await page.keyboard.down('w');
 try{
   await page.locator('.lb-deckwalk .lb-spot:visible').filter({hasText:'Drive Aster'}).waitFor({timeout:25000});
 }finally{await page.keyboard.up('w');}
 await snap('door');
 await press('e');
 await page.waitForSelector('.lb-deckwalk',{state:'detached',timeout:25000});
 await page.keyboard.down('w');
 await paint();
 log.data.start=await state();
 assert.equal(log.data.start.hands,0);
 if(!clean)assert.equal(log.data.start.links,109);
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
 assert.doesNotMatch(await page.locator('.lb-game').innerText(),/storage unavailable/i);
 await press('c');await press('c');
 await press('Escape');await screen('pause');
 await action('map').click();await page.waitForSelector('.lb-map');
 await press('m');await page.waitForSelector('.lb-map',{state:'detached'});
 await screen('pause');
 await action('resume').click();await screen('drive');
 if(!clean){
   // Bay 06 is a separate lane. Steer through the painted merge and
   // deliberately take the left fork against the GPS recommendation.
   // This route uses only keys. Read distance on the current link as
   // the odometer starts from zero inside the workshop.
   await page.evaluate(()=>{
     const d=window.__lowbeam.drive(),j=d.freeway;
     const held=new Set();
     function press(code,on){
       if(held.has(code)===on)return;
       if(on)held.add(code);else held.delete(code);
       window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code,bubbles:true,cancelable:true}));
     }
     function steer(){
       if(j.link.id!==0||d.time>38||window.__lowbeam.page()!=='drive'){
         for(const code of held)press(code,false);
         return;
       }
       const v=d.speed,t=Math.max(0,Math.min(1,(j.s-144+v*.48)/45));
       const x=j.s<149?-10.55:-10.55+8.15*t*t*(3-2*t);
       const bend=d.road.frame(d.s+.43*v).curve*v*v;
       const normal=bend+3.56*(x-d.x)-3.23*d.lateral-.39*(d.yawRate*v-bend);
       const effort=normal*(.104+6.7/Math.max(100,v*v))-.43*d.steer;
       const speed=j.s<198?16:30;
       press('KeyW',v<speed-.15);press('KeyS',v>speed+.45);
       press('KeyD',v>1.2&&effort>.16);press('KeyA',v>1.2&&effort<-.16);
       requestAnimationFrame(steer);
     }
     steer();
   });
   await page.waitForFunction(()=>window.__lowbeam.drive().freeway.s>430,null,{timeout:90000});
   await snap('gantry');
   await page.waitForFunction(()=>window.__lowbeam.drive().freeway.link.id!==0,null,{timeout:54000});
   await snap('diverged');
   const left=log.data.branch=await state();
   assert.equal(left.link,1);
   assert.equal(left.hits,0);
   assert.equal(left.gps,'East Gate');
   assert.ok(left.path.length>2&&left.path[0]===1&&left.path.at(-1)===2);
 }else{
   await page.keyboard.down('w');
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
 log.data.failed=await state().catch(()=>null);
 await page.screenshot({path:dir+'/failure.png',timeout:5500}).catch(()=>{});
 process.exitCode=1;
} finally {
 await browser.close();
 await writeFile(dir+'/report.json',JSON.stringify(log,null,2));
 console.log(JSON.stringify(log));
}
