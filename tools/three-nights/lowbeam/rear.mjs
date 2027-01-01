// Rear camera control, culling and exposure checks.
import {enableRecording,recordTo,followCompass} from './walk-controls.mjs';
import {chromium} from 'playwright';
import {pathToFileURL} from 'node:url';
import {mkdir,writeFile} from 'node:fs/promises';
import {strict as assert} from 'node:assert';
const dir='lowbeam.local/'+(process.argv[2]||'rear/a'),studio=true;
const film=process.argv.includes('--record'),compact=process.argv.includes('--phone');
await mkdir(dir,{recursive:true});
const browser=await chromium.launch({channel:'chromium',headless:true,args:['--ignore-gpu-blocklist','--use-angle=d3d11','--enable-gpu','--mute-audio']});
const p=await browser.newPage({hasTouch:compact,viewport:compact?{width:390,height:844}:film?{width:896,height:504}:{width:1280,height:720}});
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

 await p.waitForFunction(()=>window.__lowbeam&&!document.querySelector('.lb-inlet'),null,{timeout:53000});
 const wait=flag=>p.waitForFunction(flag=>document.querySelector('.lb-game').hasAttribute('data-rear')===flag,flag);
 await p.evaluate(()=>{
   const g=window.__lowbeam;g.opt.cam=2;g.opt.wet=1;g.launch('duel',0);
   const d=g.drive();d.countdown=-1;d.join();d.begin(true);
   window.__pad={mapping:'standard',connected:true,axes:[0,0,0,0],buttons:Array.from({length:16},()=>({value:0}))};
   navigator.getGamepads=()=>[window.__pad];
 });
 const rest=ms=>p.waitForTimeout(ms);
 const cam=()=>p.evaluate(()=>window.__lowbeam.opt.cam);
 await rest(720);
 const gesture=await p.context().newCDPSession(p);
 async function touch(on){
   const box=await p.locator('[data-hold=rear]').boundingBox();
   await gesture.send('Input.dispatchTouchEvent',{type:on?'touchStart':'touchEnd',
     touchPoints:on?[{x:box.x+box.width*.5,y:box.y+box.height*.5,id:0}]:[]});
 }
 const trigger=async(i,on)=>{
   if(i===0)return p.keyboard[on?'down':'up']('q');
   if(i===1)return p.evaluate(v=>{window.__pad.buttons[4].value=Number(v)},on);
   if(i===2)return touch(on);
   if(on){await p.locator('[data-hold=rear]').focus();return p.keyboard.down('Space');}
   return p.keyboard.up('Space');
 };
 await p.keyboard.down('w');
 await p.waitForFunction(()=>window.__lowbeam.drive().time>1,null,{timeout:14000});
 for(const i of [0,1,2,3]){
   await trigger(i,true);await wait(true);await rest(165);await snap(i+'-held');
   const here=await cam();await trigger(i,false);await wait(false);await rest(240);await snap(i+'-front');
   assert.equal(await cam(),here);result.run.push({i,camera:here});
   await press('c');await rest(47);
 }
 await p.keyboard.up('w');
 await p.keyboard.down('q');await wait(true);await press('Escape');await wait(false);await p.keyboard.up('q');
 await boot('resume');await rest(300);
 assert.equal(await cam(),2);
 await snap('04-resume');
 if(!compact){
   for(const [id,s,range,x,traffic] of [
     ['bridge',1735,14,1.4,0],['reply',1735,14,1.4,0],['dry',1735,14,1.4,0],['truck',3195,27,-1.88,1],
     ['inside',3156,8,2.2,2],['docks',5461,23,1.8,2],['near',283,5.4,-1.8,0],
     ['lane',895,18,1.8,3],['blocked',1111,21,0,4]
   ]){
     const {data,...r}=await p.evaluate(({s,range,x,traffic,id})=>{
       const g=window.__lowbeam,w=g.world,d=g.drive().snapshot();
       d.s=s;d.x=-1.86;d.speed=64;d.clock=20;d.time=13;d.lateral=0;d.yaw=0;
       if(id==='reply')d.pair.wave=12.911;
       g.opt.cam=0;g.opt.wet=id==='dry'?0:.82;d.rivalS=s-range;d.rivalX=x;d.rivalSpeed=67;
       d.vehicles.length=traffic;
       for(let k=0;k<traffic;k++)Object.assign(d.vehicles[k],{s:s-[16,37,52,-6][k],x:[-5.1,.36,4.05,-1.86][k],kind:[5,0,4,5][k]});
       w.render(d,.017,false,false,undefined,false,undefined,false,true);
       const gl=w.renderer.getContext();
       return {data:w.renderer.domElement.toDataURL('image/png').split(',')[1],s,fov:w.camera.fov,gl:gl.getError(),calls:w.renderer.info.render.calls};
     },{s,range,x,traffic,id});
     await writeFile(dir+'/'+id+'.png',Buffer.from(data,'base64'));
     assert.equal(r.gl,0);result.run.push({id,...r});
   }
 }
 console.log(result.run);
 assert.deepEqual(result.errors,[]);console.log(result.recording||'No recording','test passed');
}finally{
 await snap('last').catch(()=>{});
 await writeFile(dir+'/run.json',JSON.stringify(result,null,2));await browser.close();
}
