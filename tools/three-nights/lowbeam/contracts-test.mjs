// A real, paid free drive followed by editor-only gates for each receipt.
// All input goes through the game's normal keyboard, touch and button paths.
import { chromium } from 'playwright';
import { strict as assert } from 'node:assert';
import { mkdir,writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
const dir='lowbeam.local/'+(process.argv[2]||'contracts');
await mkdir(dir,{recursive:true});
const b=await chromium.launch({headless:true,channel:'chromium',args:['--enable-gpu','--ignore-gpu-blocklist','--mute-audio','--use-angle=d3d11']});
const errors=[],costs=[],log={errors,costs};
try{
 const p=await b.newPage({viewport:{width:1280,height:720},hasTouch:true});
 p.setDefaultTimeout(25000);
 p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,650))});
 const click=k=>p.locator('[data-act="'+k+'"]:visible').first().click();
 const shot=async name=>{await p.waitForTimeout(230);await p.screenshot({path:dir+'/'+name+'.jpg',quality:92});};
 const stage=async name=>p.waitForSelector('[data-screen="'+name+'"]');
 const read=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('lowbeam/port/1')).tune);
 await p.goto(pathToFileURL('lowbeam.local/studio/index.html').href);
 await stage('home');
 for(const [width,height] of [[1280,720],[390,844],[844,390],[320,568],[568,320],[740,350],[1280,720]]){
   await p.setViewportSize({width,height});await p.waitForTimeout(65);
   const cost=await p.locator('[data-act=quick]').evaluate(b=>{
     const price=b.innerText.toUpperCase();
     const pos=b.getBoundingClientRect(),balance=document.querySelector('.lb-ident');
     return {price,balance:b.querySelector('small').offsetHeight>0||balance.offsetHeight>0,
       inside:pos.x>=0&&pos.right<=innerWidth+1&&pos.y>=0&&pos.bottom<=innerHeight+1&&b.scrollWidth<=b.clientWidth+1};
   });
   assert.ok(cost.price.includes('MAKO')&&cost.price.includes('250')&&cost.balance&&cost.inside,JSON.stringify(cost));
   costs.push({width,height,...cost});if(costs.length<6)await shot('home-'+width);
 }
 await click('cruise');await p.keyboard.down('w');
 // Move into the open lane to the right of the first box truck.
 await p.waitForFunction(()=>window.__lowbeam.drive().time>1.4);await p.keyboard.down('d');
 await p.waitForFunction(()=>window.__lowbeam.drive().x>-.05);await p.keyboard.up('d');
 await p.waitForFunction(()=>window.__lowbeam.drive().earned>0||window.__lowbeam.drive().time>18,null,{timeout:46000});
 log.pass=await p.evaluate(()=>{const d=window.__lowbeam.drive();return {time:d.time,x:d.x,earned:d.earned,hits:d.impacts};});
 if(log.pass.earned<=0){await shot('no-pass');throw Error(JSON.stringify(log.pass));}
 await p.keyboard.up('w');await p.keyboard.press('Escape');await stage('pause');
 const bank=await p.evaluate(()=>{const w=window.__lowbeam,d=w.drive();return {base:w.profile.cash,earned:d.earned,passes:d.passes,metres:d.distance};});
 await click('bank');await stage('result');await shot('bank');
 // An old button cannot grant more money even if it dispatches again.
 await p.evaluate(()=>window.__lowbeam.invoke('bank'));
 const saved=await read();assert.equal(saved.cash,bank.base+bank.earned);assert.equal(saved.passes,bank.passes);
 await p.reload();await stage('home');
 const reloaded=await p.evaluate(()=>window.__lowbeam.profile.cash);assert.equal(reloaded,saved.cash);
 log.bank={...bank,cash:saved.cash,reloaded};
 await click('time');await p.waitForFunction(()=>window.__lowbeam.drive().clock>2.6);
 const staged=()=>p.evaluate(()=>{const d=window.__lowbeam.drive();return [d.waiting,d.time,d.vehicles[0].s];});
 const one=await staged();assert.equal(one[0],true);assert.equal(one[1],0);
 await shot('start');
 const gas=await p.locator('[data-hold=gas]').boundingBox();
 const session=await p.context().newCDPSession(p);
 await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:gas.x+gas.width*.5,y:gas.y+gas.height*.5,radiusX:4,radiusY:4}]});
 await p.waitForFunction(()=>!window.__lowbeam.drive().waiting);
 await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 await p.keyboard.press('Escape');await click('restart');await p.waitForFunction(()=>window.__lowbeam.drive().clock>2.1);
 assert.deepEqual(await staged(),one);await shot('restart');
 await p.keyboard.down('w');await p.waitForFunction(()=>window.__lowbeam.drive().time>.5);
 await p.keyboard.up('w');await p.keyboard.press('Escape');await click('home');
 await click('quick');await p.waitForTimeout(200);await shot('quote');
 await p.evaluate(()=>{const d=window.__lowbeam.drive();d.time=47;d.s=1811;d.rivalS=d.goal-.01;d.rivalSpeed=54;d.earned=194;d.countdown=0;});
 await p.waitForSelector('.lb-collect:visible');await shot('competitor');
 await click('bank');await stage('result');await shot('retired');
 const early=await read();assert.equal(early.cash,saved.cash-250+194);assert.equal(early.beaten,0);assert.ok(!early.records[0]);log.early=early.cash;
 await click('restart');
 await p.evaluate(()=>{const d=window.__lowbeam.drive();d.time=43;d.countdown=0;d.speed=66;d.rivalS=d.goal-91;d.rivalSpeed=58;d.s=d.goal-.01;});
 await stage('result');await p.waitForFunction(()=>document.querySelector('[data-rival-time]')?.textContent.includes(':'));
 await shot('win');const next=await p.locator('[data-act=next]').innerText();assert.match(next,/tetsu.*540/i);
 await click('next');await p.keyboard.press('Escape');await stage('pause');
 const hold=await read();assert.equal(hold.cash,early.cash+250-540);
 await click('restart');await p.keyboard.press('Escape');await stage('pause');
 assert.equal((await read()).cash,hold.cash);
 log.tetsu={next,stake:540,cash:hold.cash};
 await click('resume');
 await p.evaluate(()=>{const d=window.__lowbeam.drive();d.time=52;d.countdown=0;d.speed=66;d.rivalS=d.start+d.goal+128;d.rivalFinish=46.62;d.s=d.start+d.goal-.01;});
 await stage('result');await shot('lost');
 const loser=await read();assert.equal(loser.beaten,1);assert.ok(loser.records[1]>50);
 assert.match(await p.locator('.lb-receipt').innerText(),/0:46\.62/);log.lossRecord=loser.records[1];
 await p.setViewportSize({width:390,height:844});await shot('lost-phone');
 assert.deepEqual(errors,[]);console.log(JSON.stringify(log));
}finally{
 await b.close();await writeFile(dir+'/result.json',JSON.stringify(log,null,2));
}
