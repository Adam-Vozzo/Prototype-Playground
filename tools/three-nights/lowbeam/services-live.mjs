// Use the Studio hook to start each approach. Navigation, docking, repairs,
// exits, saving and input switching go through the shipping events and views.
import assert from 'node:assert/strict';
import { mkdir,writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright';

const dir='lowbeam.local/'+(process.argv[2]||'services-live');
await mkdir(dir,{recursive:true});
const results={errors:[],checks:[],layouts:[]};
const error=e=>results.errors.push(String(e.stack||e).slice(0,1250));
const browser=await chromium.launch({channel:'chromium',headless:true,
 args:['--mute-audio','--enable-gpu','--ignore-gpu-blocklist','--use-angle=d3d11']});
const page=await browser.newPage({viewport:{width:1440,height:900},hasTouch:true});
page.setDefaultTimeout(90000);
page.on('pageerror',error);
page.on('console',m=>{if(m.type()==='error'||/GL_INVALID|shader error/i.test(m.text()))error(m.text());});
await page.addInitScript(()=>{
 const pad=window.testPad={mapping:'standard',connected:true,axes:[0,0,0,0],buttons:Array.from({length:17},()=>({value:0,pressed:false}))};
 Object.defineProperty(navigator,'getGamepads',{value:()=>[pad]});
});
const key=k=>page.keyboard.press(k);
const paint=(count=2)=>page.evaluate(n=>new Promise(done=>{
 const advance=()=>--n<=0?done():requestAnimationFrame(advance);
 requestAnimationFrame(advance);
}),count);
const snap=async name=>{
 await paint(3);
 await page.screenshot({path:dir+'/'+name+'.jpg',quality:94});
};
const press=async(i,down=true)=>{
 await page.evaluate(({i,down})=>{window.testPad.buttons[i]={pressed:down,value:+down};},{i,down});
 await paint(2);
};
const tapPad=async i=>{await press(i);await press(i,false);};
const visible=sel=>page.waitForSelector(sel,{state:'visible'});
const closed=sel=>page.waitForSelector(sel,{state:'detached'});
const pit='.lb-pit',offer='.lb-pullin';
const station=async(index,ds=-2,x=-9.2,speed=0,empty=false)=>{
 await page.evaluate(({index,ds,x,speed,empty})=>{
   const a=window.__lowbeam,d=a.drive(),f=d.freeway;
   const place=f.places.filter(p=>p.kind==='fuel')[index];
   f.link=f.links[place.link];
   f.s=place.s+ds;
   f.base=d.s-f.s;
   f.departure=-1;f.changedAt=NaN;f.history=[];
   f.visit=new f.visit.constructor();
   d.speed=speed;d.yaw=d.yawRate=d.steer=d.lateral=d.gas=d.push=0;d.x=x;
   d.fuel=empty?0:.18;d.wearLeft=.48;d.wearRight=.24;d.wearNose=.38;
   f.flow.spawn({link:f.link,s:f.s,x,speed});
   f.sync(d);f.traffic(d,0);f.select(place);
 },{index,ds,x,speed,empty});
 await paint(3);
};
const state=()=>page.evaluate(()=>{
 const g=window.__lowbeam,d=g.drive(),f=d.freeway;
 return {place:f.servicing?.name,cam:g.opt.cam,x:d.x,s:d.s,speed:d.speed,link:f.link.id,station:f.s,
   damage:d.damage,fuel:d.fuel,cash:g.profile.cash,earned:d.earned,clock:d.time,
   panels:document.querySelectorAll('.lb-pit').length,
   offer:document.querySelector('.lb-pullin')?.innerText,mode:document.querySelector('.lb-game')?.dataset.input,
   saved:JSON.parse(localStorage.getItem('lowbeam/port/1')||'{}').tune?.condition?.[d.car]};
});
async function layout(width,height,name){
 await page.setViewportSize({width,height});await paint(4);
 const details=await page.evaluate(()=>{
   const panel=document.querySelector('.lb-pit article');
   const b=panel.getBoundingClientRect();
   const rect=el=>{const r=el.getBoundingClientRect();return [r.x,r.y,r.width,r.height].map(Math.round);};
   const meter=panel.querySelector('.lb-pump-display').getBoundingClientRect();
   const handles=[...panel.querySelectorAll('button')].sort((a,b)=>a.offsetLeft-b.offsetLeft);
   const issues=[...panel.querySelectorAll('button')].filter(btn=>{
     const r=btn.getBoundingClientRect();
     return r.width<40||r.height<40||r.left<0||r.right>innerWidth+.1||r.top<0||r.bottom>innerHeight+.1||btn.scrollWidth>btn.clientWidth+1;
   }).map(btn=>btn.dataset.job);
   if(meter.width<110||meter.top<0||meter.bottom>Math.min(...handles.map(h=>h.getBoundingClientRect().top)))issues.push('readout');
   let edge=-1;
   for(const btn of handles){
     const r=btn.getBoundingClientRect();
     if(r.left<edge-1)issues.push('overlapping handles');
     edge=r.right;
     const hit=document.elementFromPoint(r.left+r.width*.5,r.top+r.height*.55);
     if(hit?.closest('button')!==btn)issues.push('hit-target '+btn.dataset.job);
   }
   return {width:innerWidth,height:innerHeight,controls:handles.map(rect),meter:rect(panel.querySelector('.lb-pump-display')),overflow:panel.scrollHeight-panel.clientHeight,
    crop:panel.scrollWidth-panel.clientWidth,issues,fraction:b.width*b.height/(innerWidth*innerHeight)};
 });
 results.layouts.push(details);
 await snap(name);
}
try {
 const target=pathToFileURL('lowbeam.local/studio/index.html').href;
 await page.goto(target+'?showroom&preload');
 await visible('.lb-game:not([inert])');
 await key('w');await visible('[data-screen="drive"]');
 await key('m');await visible('.lb-map');
 await key('g');await snap('nearest');await key('Enter');await closed('.lb-map');
 // The directory shows a single station name for both sides. When a
 // crossover is quicker, recovery and the last leg use the return pump.
 const chosen=await page.evaluate(()=>{
   const j=window.__lowbeam.drive().freeway,pump=j.nearestPump();
   const end=j.steps.at(-1);
   return {kind:j.target?.kind,name:j.target?.name,link:end.link,s:end.to,
     nearest:pump.name,road:pump.link,station:pump.s};
 });
 assert.equal(chosen.kind,'fuel');
 assert.equal(chosen.name,chosen.nearest);
 assert.equal(chosen.link,chosen.road);
 assert.ok(Math.abs(chosen.s-chosen.station)<.01);
 await station(0,-110,2.4);
 await key('e');await paint();
 assert.equal((await state()).panels,0);
 await station(0,-270,-2.4,40);
 await key('e');await paint();
 assert.equal((await state()).panels,0);
 await snap('slow');
 await station(0,-68,-2.4);
 await snap('approach');
 assert.equal((await state()).offer,undefined);
 const before=await state();
 await station(0);await visible(pit);
 const parked=await state();results.checks.push(parked);
 assert.equal(parked.place,'Market Slip');
 assert.equal(parked.x,-9.2);assert.equal(parked.s,before.s);
 await layout(1440,900,'ticket');
 await layout(1280,720,'wide');
 await layout(960,540,'laptop');
 await layout(540,540,'square');
 await page.setViewportSize({width:1440,height:900});
 await key('1');
 const topped=await state();results.checks.push(topped);
 assert.equal(topped.fuel,1);assert.equal(topped.damage,parked.damage);
 assert.equal(topped.saved.fuel,1);
 await page.waitForSelector('[data-job=fuel][data-done]');
 await snap('topped');
 await key('2');await page.waitForSelector('[data-job=repair][data-done]');
 const fixed=await state();results.checks.push(fixed);
 assert.equal(fixed.clock,parked.clock);assert.equal(fixed.damage,0);
 assert.equal(fixed.cash,before.cash);assert.equal(fixed.earned,before.earned);
 assert.deepEqual(fixed.saved,{fuel:1,wearLeft:0,wearRight:0,wearNose:0});
 await snap('repaired');
 await key('Escape');await closed(pit);await snap('depart');
 await key('c');await key('c');
 await station(1);
 assert.equal((await state()).cam,2);
 await visible(pit);await paint(3);
 // The dispenser uses a close camera outside the cabin, with the body
 // hidden so no panel can cover a projected pump control.
 assert.equal(await page.evaluate(()=>window.__lowbeam.world.hero.root.visible),false);
 assert.equal(await page.locator('.lb-pump-display:visible').count(),1);
 await snap('cockpit-ticket');
 await key('e');await closed(pit);await paint(3);
 await key('e');await visible(pit);assert.equal((await state()).place,'West Terminal');
 await key('Escape');await closed(pit);await paint(3);
 assert.equal(await page.evaluate(()=>window.__lowbeam.world.hero.root.visible),false);
 await key('c');await key('c');
 await station(6);
 await visible(pit);await tapPad(1);await closed(pit);
 await tapPad(5);await visible(pit);await snap('pad');
 await tapPad(3);const padRepair=await state();results.checks.push(padRepair);
 assert.equal(padRepair.damage,0);assert.ok(padRepair.fuel<.2);
 await tapPad(2);assert.equal((await state()).fuel,1);
 await tapPad(1);await closed(pit);
 await station(12,-32,-9.2);
 await page.setViewportSize({width:390,height:844});
 await page.touchscreen.tap(178,346);
 await visible('.lb-hands');await snap('touch-approach');
 await station(12);await visible(pit);
 await page.locator('[data-job=leave]').tap();await closed(pit);
 await page.locator(offer).tap();await visible(pit);
 await layout(390,844,'phone');await layout(320,568,'thin');await layout(844,390,'landscape');
 await layout(667,375,'short');await layout(568,320,'small');await layout(480,320,'small-pad');await layout(360,740,'slim');await layout(430,932,'tall');
 await page.locator('[data-job=repair]').tap();await page.locator('[data-job=fuel]').tap();
 await page.locator('[data-job=leave]').tap();await closed(pit);
 assert.ok((await state()).fuel>.99);assert.equal((await state()).damage,0);
 await page.setViewportSize({width:1440,height:900});await key('a');
 await station(9,-550,-2.4,0,true);
 await visible(offer+':enabled');await snap('empty');
 const stranded=await state();
 await key('e');await visible('.lb-recovery');await snap('quote');
 await key('Escape');await closed('.lb-recovery');
 assert.equal((await state()).cash,stranded.cash);
 await key('e');await visible('.lb-recovery');await key('e');await visible(pit);await snap('tow');
 const towed=await state();results.checks.push(towed);
 assert.equal(towed.fuel,0);assert.equal(towed.damage,stranded.damage);
 assert.equal(towed.s,stranded.s);assert.equal(towed.earned,stranded.earned);
 await key('1');await key('2');await key('Escape');await closed(pit);
 await station(8,-540,-2.4);
 await page.evaluate(()=>{const d=window.__lowbeam.drive();d.wearNose=1;d.wearLeft=1;});
 const damaged=await state();
 await visible(offer);await key('e');await visible('.lb-recovery');await snap('paid');
 await page.locator('[data-dispatch=cancel]').click();await closed('.lb-recovery');
 assert.equal((await state()).cash,damaged.cash);
 await tapPad(5);await visible('.lb-recovery');await tapPad(5);await visible(pit);
 const recovered=await state();
 assert.equal(recovered.cash,damaged.cash-Math.min(180,damaged.cash));
 assert.equal(recovered.damage,1);
 await key('1');await key('2');await key('Escape');await closed(pit);
 assert.equal((await state()).damage,0);
 await key('Escape');await visible('[data-screen="pause"]');
 await page.locator('[data-act=bank]').click();await visible('[data-screen="result"]');
 assert.ok((await state()).saved.fuel>.999);
 assert.deepEqual(results.errors,[]);
 for(const r of results.layouts){
   assert.deepEqual(r.issues,[],JSON.stringify(r));assert.ok(r.crop<=1&&r.overflow<=1,JSON.stringify(r));
 }
} catch(e){
 error(e);
 await page.screenshot({path:dir+'/failure.jpg',quality:90,timeout:6000}).catch(()=>{});
 console.error(await state().catch(()=>null));
 process.exitCode=1;
} finally {
 await browser.close();
 await writeFile(dir+'/report.json',JSON.stringify(results,null,2));
 console.log(JSON.stringify({errors:results.errors,checks:results.checks.length,layouts:results.layouts.filter(r=>r.issues.length||r.crop>1||r.overflow>1)}));
}
