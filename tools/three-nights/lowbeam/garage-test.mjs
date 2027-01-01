// Short editor-only fixture. Put an earned win over the finish line to test
// the award, then use the same garage and storage path as the player.
import { chromium } from 'playwright';
import { strict as assert } from 'node:assert';
import { mkdir } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
const dir='lowbeam.local/'+(process.argv[2]||'garage-test');
await mkdir(dir,{recursive:true});
const b=await chromium.launch({headless:true,channel:'chromium',args:['--enable-gpu','--ignore-gpu-blocklist','--mute-audio','--use-angle=d3d11']});
try{
 const p=await b.newPage({viewport:{width:1328,height:796}}),errors=[];
 p.setDefaultTimeout(30000);
 p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,650))});
 const click=k=>p.locator('[data-act="'+k+'"]').click();
 const shot=async name=>{await p.waitForTimeout(230);await p.screenshot({path:dir+'/'+name+'.jpg',quality:95});};
 await p.goto(pathToFileURL('lowbeam.local/studio/index.html').href);
 await click('tune');await p.waitForSelector('[data-act=model-1]');
 assert.ok(await p.locator('[data-act=model-1]').isDisabled());
 assert.equal(await p.locator('[data-act=wing-3]').count(),0);
 await click('paint-1');await click('part-0');await click('back');await shot('old-car');
 await p.evaluate(()=>{
   const w=window.__lowbeam;
   w.launch('duel',4);const d=w.drive();d.s=d.start+d.goal-.06;d.time=101;d.speed=58;
 });
 await p.waitForSelector('[data-screen=result]');await shot('reward');await click('tune');
 await p.waitForSelector('[data-act=model-1][aria-pressed=true]');await shot('ibis');
 const state=()=>p.evaluate(()=>{const w=window.__lowbeam;return {name:w.world.hero.root.name,profile:w.profile};});
 const first=await state();assert.match(first.name,/Ibis/);assert.equal(first.profile.car,1);
 await click('livery-2');await click('wing-2');await click('wing-3');await shot('ibis-touring');await click('part-2');
 const plate=p.locator('.lb-plate input');await plate.fill('1766');
 await p.mouse.move(994,370);await p.mouse.down();await p.mouse.move(1204,326,{steps:8});await p.mouse.up();await shot('nose');
 await click('model-0');const a=await state();assert.match(a.name,/Aster/);assert.equal(a.profile.paint,0xb31e15);assert.deepEqual(a.profile.upgrades,[1,0,0]);
 assert.equal(a.profile.wing,1);
 await click('wing-3');await shot('aster-touring');await click('wing-0');
 await click('model-1');await p.setViewportSize({width:390,height:844});await shot('mobile');
 for(const width of [390,320,480,540,720]){
   await p.setViewportSize({width,height:width===720?360:790});
   const metrics=await p.locator('[data-act=wing-3]').evaluate(el=>{
     const r=el.closest('.lb-choice');
     return [r.scrollWidth-r.clientWidth,el.scrollWidth-el.clientWidth,el.ariaPressed];
   });
   assert.deepEqual(metrics,[0,0,'true'],'Aero buttons at '+width+' CSS pixels: '+JSON.stringify(metrics));
   if(width===320)await shot('small');
 }
 await p.setViewportSize({width:1328,height:796});await click('back');await click('home');await shot('new-car');
 await p.reload();await p.waitForSelector('[data-act="list"]');
 const saved=await state();assert.equal(saved.profile.plate,'1766');assert.equal(saved.profile.beaten,5);assert.equal(saved.profile.car,1);
 assert.deepEqual(saved.profile.upgrades,[0,0,1]);assert.equal(saved.profile.livery,2);
 assert.equal(saved.profile.wing,3);assert.equal(saved.profile.parked[0].wing,0);
 await click('list');
 for(const i of [0,1,2,3,4]){await click('rival-'+i);await shot('rival-'+i);}
 await click('back');await click('cruise');await p.keyboard.down('w');await p.waitForFunction(()=>window.__lowbeam.drive().speed>12);
 await shot('driving');await p.keyboard.press('c');await p.keyboard.press('c');await shot('cockpit');
 await p.keyboard.up('w');await p.keyboard.press('Escape');await click('bank');
 await p.waitForSelector('[data-screen=result]');
 console.log({active:saved.name,plate:saved.profile.plate,cash:saved.profile.cash,errors});assert.deepEqual(errors,[]);
}finally{await b.close();}
