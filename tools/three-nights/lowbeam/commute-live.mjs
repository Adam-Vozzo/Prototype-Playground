// The destination, every driving command, the stop and the return to
// traffic go through the keyboard. Read telemetry with Studio, write no game
// state. --quick advances the visual clock for a short functional test.
import { chromium } from 'playwright';
import { strict as assert } from 'node:assert';
import { mkdir,writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { commute } from './commute.mjs';

const dir='lowbeam.local/'+(process.argv[2]||'market-trip');
const quick=process.argv.includes('--quick');
await mkdir(dir,{recursive:true});
const report={quick,errors:[]};
const browser=await chromium.launch({channel:'chromium',headless:true,
  args:['--mute-audio','--enable-gpu','--ignore-gpu-blocklist','--use-angle=d3d11']});
const page=await browser.newPage({viewport:{width:1360,height:810},hasTouch:true});
const error=what=>report.errors.push(String(what).slice(0,1300));
page.on('pageerror',e=>error(e.stack??e));
page.on('request',r=>{if(r.url().startsWith('http'))error(r.url());});
page.on('console',m=>{if(m.type()==='error'||/GL_INVALID|shader error/i.test(m.text()))error(m.text())});
page.setDefaultTimeout(58000);
const key=code=>page.keyboard.press(code);
const shot=name=>page.screenshot({path:dir+'/'+name+'.jpg',quality:95});
const state=()=>page.evaluate(()=>{
 const game=window.__lowbeam,d=game.drive(),j=d.freeway;
 return {time:d.time,s:d.s,local:j.s,link:j.link.id,x:d.x,kmh:d.kmh,damage:d.damage,
   fuel:d.fuel,hits:d.impacts,earned:d.earned,money:game.profile.cash,site:j.servicing?.name,
   gps:j.target?.name,path:j.path,display:game.page(),visited:j.stamps[21],
   hands:document.querySelectorAll('.lb-hands,[data-hold="gas"]').length};
});
async function drive(away){
 await page.evaluate(({away,quick})=>{
   const g=window.__lowbeam,d=g.drive(),j=d.freeway;
   const trace=window.testTrip={changes:[],path:[],row:[],completed:false,frames:0,contact:false};
   const start=d.s;
   const held=new Set();
   const press=(code,on)=>{
     if(held.has(code)===on)return;
     if(on)held.add(code);else held.delete(code);
     trace.changes.push([+d.time.toFixed(3),code,+on]);
     window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code,cancelable:true,bubbles:true}));
   };
   let last=-1,at=d.s;
   const tick=()=>{
     trace.frames++;
     if(trace.path.at(-1)!==j.link.id)trace.path.push(j.link.id);
     if(d.s>=at){
       trace.row.push([+d.time.toFixed(2),j.link.id,Math.round(j.s),+d.x.toFixed(2),d.kmh,d.gear]);
       at+=12;
     }
     trace.contact||=!!(d.impacts||d.scrape||d.bump);
     if(d.time>193||g.page()!=='drive'||(away&&d.s-start>230)){
       for(const code of held)press(code,false);
       window.fastTrip=false;trace.completed=true;return;
     }
     if(j.servicing||d.time-last>=.115||d.waiting){
       const input=window.commute(d,away);
       if(input.ready){
         for(const code of held)press(code,false);
         window.fastTrip=false;trace.completed=true;return;
       }
       press('KeyA',input.steer<0);press('KeyD',input.steer>0);
       press('KeyS',!!input.brake);press('KeyW',!!input.gas);press('Space',input.hand);
       last=d.time;
     }
     requestAnimationFrame(tick);
   };
   window.fastTrip=quick;
   requestAnimationFrame(tick);
 },{away,quick});
 const pics=away?[[37,982,'exit']]:[[0,431,'first-turn'],[1,1220,'foundry'],[3,475,'second-turn'],[37,691,'approach']];
 for(const [id,s,name] of pics){
   await page.waitForFunction(([id,s])=>{
     const j=window.__lowbeam.drive().freeway;
     return window.testTrip.completed||j.link.id===id&&j.s>s;
   },[id,s],{timeout:145000});
   await shot(name);
 }
 await page.waitForFunction(()=>window.testTrip.completed,undefined,{timeout:90000});
 const trace=await page.evaluate(()=>window.testTrip);
 report[away?'depart':'out']=trace;
 assert.deepEqual(trace.path,away?[37]:[0,1,3,37]);
 assert.ok(!trace.contact,'unexpected collision or scrape');
}
try{
 if(quick)await page.addInitScript(()=>{
   const real=window.requestAnimationFrame.bind(window);
   let offset=0,prior=-1;
   window.requestAnimationFrame=fn=>real(now=>{
     if(now!==prior){
       if(window.fastTrip&&prior>=0)offset+=Math.max(0,86-(now-prior));
       prior=now;
     }
     fn(now+offset);
   });
 });
 await page.goto(pathToFileURL('lowbeam.local/studio/index.html').href+'?showroom&preload');
 await page.waitForSelector('.lb-game[data-screen="home"]:not([inert])');
 await page.addScriptTag({content:'window.commute='+commute+';'});
 await key('w');
 await page.waitForSelector('.lb-game[data-screen="drive"]:not([inert])');
 await key('m');await page.waitForSelector('.lb-map');
 // Nearest fuel now considers the opposite lanes. Select this route's
 // specific counter so the trip still exercises both left exits.
 await page.locator('.lb-map-row').filter({hasText:'Market Slip'}).first().click();
 await page.waitForTimeout(420);
 await shot('route');await key('Enter');
 await page.waitForSelector('.lb-map',{state:'detached'});
 const start=report.start=await state();
 assert.equal(start.gps,'Market Slip');
 assert.deepEqual(start.path,[0,1,3,37]);
 assert.equal(start.hands,0);
 await drive(false);
 report.arrival=await state();
 await shot('pull-in');
 await page.waitForSelector('.lb-pit');
 const pump=report.pump=await state();
 assert.equal(pump.site,'Market Slip');
 assert.ok(pump.fuel<1&&pump.damage===0);
 assert.equal(pump.hands,0);assert.equal(pump.visited,true);
 assert.ok(Math.abs(report.arrival.s-pump.s)<8);
 await shot('service');await key('1');await page.waitForTimeout(1060);
 const filled=report.filled=await state();
 assert.equal(filled.fuel,1);assert.equal(filled.money,start.money);
 assert.equal(filled.earned,pump.earned);assert.equal(filled.s,pump.s);
 await shot('full');await key('Escape');
 await page.waitForSelector('.lb-pit',{state:'detached'});
 await drive(true);
 const merged=report.merged=await state();
 assert.equal(merged.hits,0);assert.ok(merged.s>pump.s+220);
 assert.ok(Math.abs(merged.x+2.4)<.92);assert.ok(merged.fuel<1);
 await key('Escape');
 await page.locator('[data-act=bank]').click();
 await page.waitForSelector('.lb-game[data-screen="result"]');
 await shot('bank');
 const settled=report.settled=await state();
 assert.equal(settled.money,start.money+settled.earned);
 assert.deepEqual(report.errors,[]);
 console.log(JSON.stringify({quick,route:report.out.path,arrive:report.arrival,filled,merged,settled}));
} catch(e){
 error(e.stack||e);
 report.last=await state().catch(()=>{});
 report.failTrip=await page.evaluate(()=>window.testTrip).catch(()=>{});
 await shot('failed').catch(()=>{});
 console.log(JSON.stringify([report.errors.slice(0,2),report.last,report.failTrip?.row?.slice(-3)]));
 process.exitCode=1;
} finally {
 await writeFile(dir+'/report.json',JSON.stringify(report,null,2));
 await browser.close();
}
