// Place the player on marked service spots. Operate all moving panels and
// fitted parts with the actual in-game controls at normal speed.
import {hoodSpecs} from '../../../src/prototypes/lowbeam/cars/hood-spec.ts';
import {enableRecording,recordTo} from './walk-controls.mjs';
import {chromium} from 'playwright';
import {pathToFileURL} from 'node:url';
import {mkdir,writeFile} from 'node:fs/promises';
import {strict as assert} from 'node:assert';
const dir='lowbeam.local/'+(process.argv[2]||'service'),studio=true;
const film=!process.argv.includes('--no-record');
await mkdir(dir,{recursive:true});
const browser=await chromium.launch({channel:'chromium',headless:true,args:['--ignore-gpu-blocklist','--use-angle=d3d11','--enable-gpu','--mute-audio']});
const p=await browser.newPage({viewport:film?{width:896,height:504}:{width:1280,height:720}});
p.setDefaultTimeout(28000);
const result={errors:[],run:[]};
p.on('pageerror',e=>result.errors.push(e.message));
p.on('console',m=>{if(m.type()==='error')result.errors.push(m.text().slice(0,420));});
p.on('request',r=>{if(r.url().startsWith('http'))result.errors.push(r.url().slice(0,128));});
const snap=async s=>{await p.screenshot({path:dir+'/'+s+'.jpg',quality:95});};
const boot=s=>p.locator('[data-act="'+s+'"]').click();
const press=s=>p.keyboard.press(s);
try{
 await enableRecording(p);
 await p.goto(pathToFileURL(studio?'lowbeam.local/studio/index.html':'three-nights.local/Arcade/Lowbeam.html').href+(studio?'?preload':''));

 await p.waitForFunction(()=>window.__lowbeam&&!document.querySelector('.lb-inlet'),null,{timeout:54000});
 await p.evaluate(()=>{const g=window.__lowbeam,p=g.profile;p.cash=22000;p.beaten=5;p.air=[{time:33,score:4}];});
 const order=s=>p.locator('[data-order="'+s+'"]').click();
 const pause=n=>p.waitForTimeout(n);
 const position=async(s)=>p.evaluate(s=>{
   const g=window.__lowbeam,w=g.walk().player;
   const spot={x:s.eye.x,z:s.eye.z};
   g.world.floor.resolve(spot,g.profile.car);
   Object.assign(w,spot,{yaw:Math.atan2(-spot.x,spot.z-s.trigger.z),pitch:-.332});
   return {at:spot,car:g.profile.car,prev:g.profile.upgrades[0],cash:g.profile.cash};
 },s);
 const ready=()=>p.waitForSelector('.lb-spot:visible');
 const progress=()=>p.evaluate(()=>window.__lowbeam.walk().player.hood);
 await boot('tune');await p.waitForSelector('[data-act=walk]');
 for(const [i,s] of hoodSpecs.entries()){
   if(process.argv.includes('--just-first')&&i)break;
   await boot('model-'+i);await boot('walk');await pause(670);
   const entry=await position(s);await ready();await pause(400);
   assert.equal(entry.car,i);result.run.push(entry);
   const title=await p.locator('.lb-spot span').textContent();entry.action=title;
   assert.equal(title,i===1?'Lift engine cover':'Lift bonnet');
   const shot=async name=>snap(i+'-'+name);
   await shot('before');
   if(film&&i===0)await p.evaluate(()=>window.record());
   await press('e');await p.waitForFunction(()=>window.__lowbeam.walk().player.hood>.27);
   await shot('lifting');
   await p.waitForFunction(()=>window.__lowbeam.walk().player.hood===1);
   await shot('view');
   await press('e');await p.waitForSelector('[data-order=shut]');await pause(440);await shot('desk');
   await order('part-0');await pause(480);await shot('fitted');
   entry.now=await p.evaluate(()=>window.__lowbeam.profile.upgrades[0]);
   assert.equal(entry.now,entry.prev+1);
   await press('Escape');await pause(240);await shot('back');assert.equal(await progress(),1);
   await press('f');await p.waitForSelector('.lb-ph');await pause(240);await shot('photo');
   assert.equal(await progress(),1);await press('Escape');await p.waitForSelector('.lb-walk:visible');
   await press('e');await order('shut');await p.waitForFunction(()=>window.__lowbeam.walk().player.hood===0);
   await pause(240);await shot('down');
   if(film&&i===0)result.recording=await recordTo(p,dir+'/bonnet.webm');
   await p.setViewportSize({width:390,height:844});await pause(290);await ready();await press('e');
   await p.waitForFunction(()=>window.__lowbeam.walk().player.hood===1);
   await shot('phone');await press('e');await pause(360);await shot('phone-desk');
   await press('Escape');await press('Escape');await p.waitForSelector('[data-act=walk]:visible');
   await p.setViewportSize({width:1280,height:720});
   await pause(210);await shot('orbit');
   console.log(entry);
 }
 assert.deepEqual(result.errors,[]);console.log(result.recording||'No recording','test passed');
}finally{
 await snap('last').catch(()=>{});
 await writeFile(dir+'/run.json',JSON.stringify(result,null,2));await browser.close();
}
