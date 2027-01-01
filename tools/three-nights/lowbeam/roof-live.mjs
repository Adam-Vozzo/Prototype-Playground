// Keyboard-only route, steered using the visible compass. No teleporting,
// player edits, alternate clocks or private game objects are used.
import {enableRecording,recordTo,followCompass} from './walk-controls.mjs';
import {chromium} from 'playwright';
import {pathToFileURL} from 'node:url';
import {mkdir,writeFile} from 'node:fs/promises';
import {strict as assert} from 'node:assert';
const dir='lowbeam.local/'+(process.argv[2]||'meet/live-a'),studio=process.argv.includes('--studio');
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
 const order=s=>p.locator('[data-order="'+s+'"]').click();
 const go=async(name,label,run=true)=>{
   const entry=await followCompass(p,label,run);
   result.run.push(entry);assert.ok(entry.arrived,JSON.stringify(entry.info?.slice(-4)));
   await p.waitForTimeout(182);await snap(name);await press('e');
   await p.waitForSelector('.lb-desk:visible',{timeout:4700});
   console.log(label,entry.elapsed.toFixed(2),entry.faults,'late in',entry.n);
 };
 await p.waitForSelector('[data-act=overlook]',{timeout:55000});await p.waitForSelector('.lb-inlet',{state:'detached'});await snap('00-home');
 const start=Date.now();
 await boot('overlook');await p.waitForSelector('.lb-walk');await p.waitForSelector('.lb-compass small:not(:empty)');
 result.load=Date.now()-start;
 await p.waitForTimeout(630);await snap('01-entry');
 if(film)await p.evaluate(()=>window.record());
 await go('02-arrive','Mako',false);
 await p.waitForTimeout(630);await snap('03-hello');
 await order('food');
 await go('04-order','Night Udon');await p.waitForTimeout(340);await snap('05-board');
 await order('cook-0');await p.waitForTimeout(1100);await snap('06-cooking');
 await p.waitForSelector('.lb-spot:has-text("Pick up udon")');await snap('07-ready');
 await press('e');
 await p.waitForTimeout(450);
 await go('08-return','Udon for Mako');
 await order('give');await p.waitForTimeout(735);await snap('09-dinner');
 await order('mix');await p.waitForTimeout(360);await snap('10-mixed');
 if(full){
   for(const [id,label] of [[6,'Sound van'],[1,'Tetsu'],[2,'Kei'],[4,'Rei'],[3,'Yuri'],[7,'Call box'],[8,'Your car'],[0,'Mako']]){
     await press('g');await order('guide-'+id);
     await go('11-stop-'+id,label);
     await p.waitForTimeout(440);await snap('12-talk-'+id);
     if(id===7)await order('sky-100');else await press('Escape');
   }
 }else{
   await press('g');await order('guide-6');
   await go('11-listen','Sound van');
   await p.waitForTimeout(410);await snap('12-show');await press('Escape');
 }
 if(film)result.recording=await recordTo(p,dir+'/udon.webm');
 await press('f');await p.waitForSelector('.lb-ph');await p.waitForTimeout(300);await snap('13-photo');
 await p.locator('[data-angle=Tail]').click();await p.waitForTimeout(380);await snap('14-ride');
 await press('Escape');await p.waitForSelector('.lb-walk:visible');
 await press('Escape');await p.waitForSelector('.lb-home:visible');await snap('15-return');
 await p.reload();await p.waitForSelector('[data-act=tune]');await boot('tune');await p.waitForSelector('[data-act=paint-15]');
 assert.equal(await p.locator('[data-act=paint-15]').getAttribute('aria-pressed'),'true');await snap('16-garage');
 assert.deepEqual(result.errors,[]);console.log(result.recording||'No recording','test passed');
}finally{
 await snap('last').catch(()=>{});
 await writeFile(dir+'/run.json',JSON.stringify(result,null,2));await browser.close();
}
