// Keyboard-only route, steered using the visible compass. No teleporting,
// player edits, alternate clocks or private game objects are used.
import {enableRecording,recordTo,followCompass} from './walk-controls.mjs';
import {chromium} from 'playwright';
import {pathToFileURL} from 'node:url';
import {mkdir,writeFile} from 'node:fs/promises';
import {strict as assert} from 'node:assert';
const dir='lowbeam.local/'+(process.argv[2]||'rounds'),studio=process.argv.includes('--studio');
const film=!process.argv.includes('--no-record'),full=process.argv.includes('--complete');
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
 await p.waitForSelector('[data-act=tune]',{timeout:55000});await boot('tune');await boot('walk');
 await p.waitForSelector('.lb-walk');await p.waitForTimeout(540);await snap('00-bay');
 if(film&&full)await p.evaluate(()=>window.record());
 const deliveries=['Office sill','Ferry berth','End of the ramp'];
 const send=async(name,label,run)=>{
   const entry=await followCompass(p,label,run);
   console.log(name,label,entry.elapsed?.toFixed(2),entry.faults,'late in',entry.n);
   result.run.push(entry);assert.ok(entry.arrived,JSON.stringify(entry.info?.slice(-3)));
   await p.waitForTimeout(150);await snap(name);
   await press('e');await p.waitForSelector('.lb-desk:visible',{timeout:10000});
 };
 for(const i of [0,1,2]){
   await send(i+'1-vending','Night orders',false);
   if(i===1&&film&&!full)await p.evaluate(()=>window.record());
   await p.waitForTimeout(345);await press('ArrowDown');
   // The desk starts on the first unfilled drink. Move back through the
   // actual menu. Confirm focus before handing it to the player.
   await press('ArrowUp');
   const key=await p.evaluate(()=>document.activeElement.dataset.order);
   assert.equal(key,'take-'+i);
   await press('Enter');await p.waitForTimeout(470);
   await send(i+'2-destination',deliveries[i],i===2);
   await p.waitForTimeout(337);await press('Enter');await p.waitForTimeout(550);await snap(i+'3-arrived');
   assert.equal(await p.evaluate(()=>document.activeElement.dataset.order),'paint-'+(12+i));
   if(i===2)await press('Enter');await press('Escape');await p.waitForTimeout(380);
   if(!full&&i===1&&film)break;
 }
 if(film){
   result.recording=await recordTo(p,dir+'/delivery.webm');
 }
 await press('Escape');await p.waitForSelector('[data-act=walk]');await snap('40-return');
 if(full||!film){
   await p.reload();
   await boot('tune');await p.waitForSelector('[data-act=paint-14]');await snap('41-saved');
   for(const i of [12,13,14])assert.equal(await p.locator('[data-act=paint-'+i+']').count(),1);
 }
 assert.deepEqual(result.errors,[]);console.log(result.recording||'No recording','test passed');
}finally{
 await snap('last').catch(()=>{});
 await writeFile(dir+'/run.json',JSON.stringify(result,null,2));await browser.close();
}
