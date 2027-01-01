// Simulate a browser discarding this tab's GL resources. The player must
// keep their exact position, the live image, the replay and the deposit.
import {chromium} from 'playwright';
import {pathToFileURL} from 'node:url';
import {strict as assert} from 'node:assert';
import {writeFile,mkdir} from 'node:fs/promises';
const out='lowbeam.local/'+(process.argv[2]||'recover');
await mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true,channel:'chromium',args:['--mute-audio','--enable-gpu','--ignore-gpu-blocklist','--use-angle=d3d11']});
try{
 const page=await browser.newPage({viewport:{width:1100,height:660}}),errors=[],report=[];
 page.setDefaultTimeout(45000);
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='warning'&&/WebGL|INVALID|delete|lost/i.test(m.text()))console.log('Graphics warning',m.text().slice(0,220));if(m.type()==='error')errors.push(m.text().slice(0,320))});
 await page.goto(pathToFileURL('lowbeam.local/studio/index.html').href+'?preload');
 const snap=async label=>{
   const {state,uri}=await page.evaluate(()=>{
     const g=window.__lowbeam,w=g.world,d=g.drive();
     w.render(d,0,false,g.page()==='tune');
     const gl=w.renderer.getContext(),c=gl.canvas;
     const pixels=new Uint8Array(c.width*c.height*4);
     gl.readPixels(0,0,c.width,c.height,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
     const n=c.width*c.height;
     let total=0,max=0,count=0,mirror=0;
     for(let i=0;i<n;i+=6){
       const k=i*4, v=.213*pixels[k]+.715*pixels[k+1]+.072*pixels[k+2];
       total+=v;count++;max=Math.max(max,v);
       if(i>n*.7&&(i%c.width)<c.width*.4)mirror+=v;
     }
     return {state:{time:d.time,s:d.s,x:d.x,speed:d.speed,cash:g.profile.cash,page:g.page(),mean:total/count,max,mirror,context:gl.isContextLost(),code:gl.getError(),source:w.scene.environment.name},uri:c.toDataURL('image/jpeg',.95)};
   });
   await writeFile(out+'/'+label+'.jpg',Buffer.from(uri.split(',')[1],'base64'));
   if(state.code)console.log('After '+label,state.code,JSON.stringify(errors));
   assert.ok(!state.context&&state.code===0&&state.max>90&&state.mean>10,JSON.stringify(state));
   return state;
 };
 async function restore(){
   await page.evaluate(()=>new Promise((resolve,reject)=>{
     const g=window.__lowbeam,r=g.world.renderer,c=r.domElement;
     const t=setTimeout(()=>reject(Error('No restore event')),14000);
     c.addEventListener('webglcontextlost',()=>{
       setTimeout(()=>r.forceContextRestore(),235);
     },{once:true});
     c.addEventListener('webglcontextrestored',()=>{clearTimeout(t);resolve();},{once:true});
     r.forceContextLoss();
   }));
   await page.waitForFunction(()=>!document.querySelector('.lb-ui').inert);
 }
 await page.waitForFunction(()=>window.__lowbeam&&!document.querySelector('.lb-inlet'));
 await page.evaluate(()=>{const g=window.__lowbeam;g.opt.cam=2;g.opt.wet=.96;g.opt.quality=1;g.launch('cruise');g.jump(1754);});
 await page.keyboard.down('w');await page.waitForFunction(()=>window.__lowbeam.drive().speed>=13);
 await page.keyboard.up('w');
 await page.keyboard.press('Escape');
 await page.waitForFunction(()=>window.__lowbeam.page()==='pause');
 for(const scene of ['cabin','photo','garage']){
   if(scene==='photo'){
     await page.evaluate(()=>{const g=window.__lowbeam;g.opt.cam=0;g.jump(3040);});
   }else if(scene==='garage'){
     await page.evaluate(()=>{const g=window.__lowbeam;g.invoke('bank');g.invoke('home');g.invoke('tune');});
     await page.waitForFunction(()=>window.__lowbeam.page()==='tune');
   }
   const before=await snap(scene+'-before');
   if(scene==='photo'){
     await page.keyboard.press('f');
     await page.waitForSelector('.lb-ph');
   }
   await restore();
   await page.waitForFunction(()=>!document.querySelector('.lb-ph'));
   const after=await snap(scene+'-after');
   report.push({scene,before,after});
   await writeFile(out+'/report.json',JSON.stringify({report,errors},null,2));
   for(const k of ['s','x','speed','cash','page','source'])assert.equal(after[k],before[k]);
   if(scene!=='garage')assert.equal(before.time,after.time);
   assert.ok(Math.abs(after.mean-before.mean)<2.5,scene+' exposure');
   if(scene==='cabin')assert.ok(Math.abs(after.mirror/before.mirror-1)<.03,'mirror region');
 }
 await page.locator('[data-act=back]').first().click();
 await page.locator('[data-act=cruise]').first().click();
 await page.keyboard.down('w');await page.waitForFunction(()=>window.__lowbeam.drive().speed>=8);
 assert.deepEqual(errors,[]);
 console.log(report.map(({scene,before,after})=>[scene,before.source,before.mean.toFixed(3),after.mean.toFixed(3)]));
}finally{await browser.close();}
