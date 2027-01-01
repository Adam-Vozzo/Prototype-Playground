// Production inputs for phase changes and purchases. Only station placement
// is synthetic in this suite. Walk-route tests also exercise navigation.
import {chromium} from 'playwright';
import {mkdir,writeFile} from 'node:fs/promises';
import {strict as assert} from 'node:assert';
import {pathToFileURL} from 'node:url';
const dir='lowbeam.local/'+(process.argv[2]||'walk-test');
await mkdir(dir,{recursive:true});
const b=await chromium.launch({headless:true,channel:'chromium',args:['--mute-audio','--enable-gpu','--ignore-gpu-blocklist','--use-angle=d3d11']});
const state={errors:[],positions:{},touch:[],reload:[]},url=pathToFileURL('lowbeam.local/studio/index.html').href+'?preload';
let p;
async function start(phone=false){
 p=await b.newPage({viewport:phone?{width:390,height:844}:{width:1360,height:764},hasTouch:phone,isMobile:phone});
 p.setDefaultTimeout(17000);
 p.on('pageerror',e=>state.errors.push(e.message));
 p.on('console',m=>{if(m.type()==='error')state.errors.push(m.text().slice(0,600));});
 await p.goto(url);await p.waitForSelector('[data-act=tune]',{timeout:55000});
}
const click=(name,key)=>p.locator('[data-'+name+'="'+key+'"]').click();
const menu=s=>click('act',s),order=s=>click('order',s),boot=s=>click('boot',s);
const key=s=>p.keyboard.press(s);
const wait=n=>p.waitForTimeout(n);
const take=async s=>{await wait(164);await p.screenshot({path:dir+'/'+s+'.jpg',quality:93});};
async function place(name,x,z,yaw,pitch=-.23){
 state.positions[name]=await p.evaluate(async ({x,z,yaw,pitch})=>{
    const g=window.__lowbeam,w=g.walk(),player=w.player;
    w.clear();Object.assign(player,{x,z,yaw,pitch,low:false,eye:1.61,height:1.61});
    await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(done))));
    return {x:player.x,z:player.z,action:document.querySelector('.lb-spot:not([hidden]) span')?.textContent};
 },{x,z,yaw,pitch});
 await take(name);
}
async function enter(first){
 await menu('tune');await p.waitForSelector('[data-act=walk]',{timeout:45000});
 if(first)await take(first+'-menu');
 await menu('walk');await p.waitForSelector('.lb-walk');if(first)await take(first+'-start');
}
const profile=()=>p.evaluate(()=>window.__lowbeam.profile);
const expecting=async (name)=>{assert.equal(await p.evaluate(()=>window.__lowbeam.walk()?.panel),name);};
const read=()=>p.evaluate(()=>{const {x,z,yaw,low,eye,step}=window.__lowbeam.walk().player;return {x,z,yaw,low,eye,step};});
try{
 if(!process.argv.includes('--phone')){
   await start();await enter('walk');
   await p.keyboard.down('w');await wait(460);await p.keyboard.up('w');await wait(90);
   const moved=await read();assert.ok(moved.step>=1&&moved.x<3.15&&moved.z<4.22);state.keys=moved;
   await key('c');await wait(316);assert.ok((await read()).eye<.9);await take('crouch');
   await p.mouse.move(428,438);await p.mouse.down();await p.mouse.move(689,382,{steps:6});await p.mouse.up();
   assert.ok((await read()).yaw>moved.yaw+.4);await key('c');
   await place('machine',.49,7.19,3.33,-.21);await key('e');await expecting('drinks');await take('orders');
   await order('take-0');assert.equal((await profile()).carry,0);await wait(1800);
   await place('office',-2.78,8.21,3.13,-.32);await key('e');await expecting('drop0');await take('office-order');
   await order('give-0');await take('coffee');await order('paint-12');await key('Escape');await expecting('');
   assert.equal((await profile()).rounds,1);assert.equal((await profile()).paint,0x824b32);
   await key('f');await p.waitForSelector('.lb-ph');await take('eye');assert.equal(await p.evaluate(()=>window.__lowbeam.photo().view),'Eye');
   await p.mouse.move(480,301);await p.mouse.wheel(0,-160);await p.mouse.click(672,471);await wait(170);await take('eye-zoom');
   await key('Escape');await expecting('');assert.ok(Math.abs((await read()).z-8.21)<.05);
   await place('machine2',.47,7.23,3.28);await boot('use');await order('take-1');await key('Escape');
   await p.reload();await p.waitForSelector('[data-act=tune]',{timeout:45000});
   const saved=await profile();state.reload.push([saved.carry,saved.rounds]);assert.equal(saved.carry,1);assert.equal(saved.rounds,1);
   await enter('return');
   await place('berth',3.56,13.56,-1.63,-.3);await key('e');await expecting('drop1');await order('give-1');await key('Escape');await take('lime');
   await place('machine3',.47,7.23,3.28);await key('e');await order('take-2');await place('exit',-6.48,-7.24,-.593,-.1);
   await place('shelf',-22.65,-27.73,-.043,-.32);await key('e');await expecting('drop2');await order('give-2');await order('paint-14');
   await key('Escape');await wait(1850);await take('completed');
   const mixed=await profile();assert.equal(mixed.rounds,7);assert.equal(mixed.carry,-1);assert.equal(mixed.paint,0xdea668);
   for(const [name,x,z,yaw,i] of [['work',1.37,-6.9,0,'part-0'],['keys',6.8,-7.32,0],['paint',-6.65,-2.45,-1.584,'paint-13'],['tyres',-6.95,3.18,-1.57,'rims-2'],['trim',0,3.81,0,'wing-2'],['car',2.64,.13,-1.55,'station']]){
     await place(name,x,z,yaw,-.26);await key('e');await expecting(name);await take(name+'-panel');if(i)await order(i);
     if(name!=='car')await key('Escape');
   }
   await order('road');await p.waitForSelector('[data-screen=drive]');await take('board');
   const end=await profile();assert.equal(end.rims,2);assert.equal(end.wing,2);assert.equal(end.paint,0x9dc134);assert.equal(end.upgrades[0],1);
   assert.equal(await p.evaluate(()=>window.__lowbeam.opt.cam),2);assert.equal(await p.locator('.lb-walk').count(),0);
   await p.close();
 }
 if(!process.argv.includes('--desk')){
   await start(true);await enter('phone');
   const session=await p.context().newCDPSession(p);
   const touch=(type,points)=>session.send('Input.dispatchTouchEvent',{type,touchPoints:points.map(([x,y],id)=>({x,y,id}))});
   const r=await p.locator('.lb-stick').boundingBox(),c=[r.x+r.width*.5,r.y+r.height*.5];
   await touch('touchStart',[c,[248,356]]);await touch('touchMove',[[c[0],c[1]-45],[330,315]]);await wait(510);await touch('touchEnd',[]);
   const u=await read();assert.ok(u.step>=1&&u.z<4.1&&u.yaw>-.3,JSON.stringify(u));state.touch=u;
   await place('phone-drinks',.49,7.17,3.33,-.215);await p.locator('.lb-spot').tap();await take('phone-orders');await p.locator('[data-order=take-1]').tap();
   for(const [width,height] of [[320,568],[844,390],[667,375],[1024,768]]){
     await p.setViewportSize({width,height});await place('hand-'+width,3.55,13.4,-1.66,-.31);
     await boot('use');await expecting('drop1');await take('give-'+width);await boot('close');
   }
   await boot('back');await p.waitForSelector('[data-act=walk]');await p.close();
 }
 assert.deepEqual(state.errors,[]);console.log('PASS',state.keys,state.reload,state.touch);
}finally{
 if(p&&!p.isClosed())await take('last').catch(()=>{});
 await writeFile(dir+'/checks.json',JSON.stringify(state,null,2));console.log(state.errors);await b.close();
}
