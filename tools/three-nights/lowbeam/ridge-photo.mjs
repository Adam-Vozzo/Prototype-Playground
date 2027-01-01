// Paired engine captures. Change one renderer input at a time.
import {chromium} from 'playwright';
import {mkdir,writeFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const folder='lowbeam.local/ridge/'+(process.argv[2]||'photo');
const stats={errors:[],views:[]};
await mkdir(folder,{recursive:true});
const b=await chromium.launch({headless:true,channel:'chromium',args:['--mute-audio','--enable-gpu','--ignore-gpu-blocklist','--use-angle=d3d11']});
const p=await b.newPage({viewport:{width:1280,height:720}});
p.on('pageerror',e=>stats.errors.push(e.message));
p.on('console',m=>{if(m.type()==='error')stats.errors.push(m.text().slice(0,1800));});
try{
 await p.goto(pathToFileURL('lowbeam.local/studio/index.html').href);
 await p.waitForFunction(()=>!!window.__lowbeam&&!document.querySelector('.lb-inlet'));

 await p.evaluate(async()=>{
   const g=window.__lowbeam;
   await g.world.preparePass();
   g.launch('ridge');
   g.invoke('photo');
 });
 for(const a of [
   ['steam',902,'Road',0,1,1],['splash',920,'Nose',1.4,1,1],['service',916,'Tail',2,1,.97],
   ['rails',2878,'Tail',0,1,1],['truss',2910,'Nose',4,2,.87],['dry',2910,'Nose',4,1,.1],
   ['fast',2910,'Nose',4,0,1],['sharp',5917,'Road',0,1,1],['portrait',2910,'Nose',2.8,1,1]
 ]){
   if(a[0]==='portrait')await p.setViewportSize({width:390,height:844});
   const {before,after,...result}=await p.evaluate(([name,s,view,aperture,quality,wet])=>{
     const g=window.__lowbeam,{world:w}=g;
     const d=g.drive().snapshot(),ph=g.photo();
     Object.assign(g.opt,{quality,wet,cam:0});
     Object.assign(d,{s,x:-1.55,clock:41,speed:30,time:s/41,gear:3,brake:.8,revs:4060});
     ph.aspect=innerWidth/innerHeight;
     ph.set(view,d);
     ph.aperture=aperture;
     ph.shutter=.5;
     const {renderer:r}=w,gl=r.getContext(),reflector=w.pass.glaze,save=reflector.draw;
     let used=0,changed=0;
     const snap=(on)=>{
       reflector.draw=on?((...args)=>{
         const src=save(...args);
         used++;changed+=Number(src!==args[1].texture);
         return src;
       }):undefined;
       w.render(d,0,false,false,undefined,false,ph);
       const pixels=new Uint8Array(gl.drawingBufferWidth*gl.drawingBufferHeight*4);
       gl.readPixels(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
       const jpg=r.domElement.toDataURL('image/jpeg',.963).split(',')[1];
       return {pixels,jpg,focus:w.film.focusAt(.5,.53),counts:r.info.memory.textures};
     };
     try{
       const base=snap(false),end=snap(true),check=snap(true);
       let pixels=0,repeatedError=0,maxDelta=0,acc=0,larger=0; const rect=[gl.drawingBufferWidth,gl.drawingBufferHeight,0,0];
       for(let i=0;i<base.pixels.length;i+=4){
         let diff=0;
         for(let j=i;j<i+3;j++){
           diff+=Math.abs(base.pixels[j]-end.pixels[j]);
           const changed=Math.abs(end.pixels[j]-check.pixels[j]);
           if(changed){
             repeatedError++;acc+=changed;maxDelta=Math.max(maxDelta,changed);
             if(changed>1){
               larger++;
               const x=(i/4)%gl.drawingBufferWidth,y=gl.drawingBufferHeight-1-Math.floor(i/4/gl.drawingBufferWidth);
               rect[0]=Math.min(rect[0],x);rect[1]=Math.min(rect[1],y);rect[2]=Math.max(rect[2],x);rect[3]=Math.max(rect[3],y);
             }
           }
         }
         if(diff>3)pixels++;
       }
       return {name,quality,wet,pixels,used,changed,focus:base.focus,delta:end.focus-base.focus,repeatedError,maxDelta,acc,larger,rect,retained:check.counts-end.counts,before:base.jpg,after:end.jpg,gl:gl.getError()};
     } finally{reflector.draw=save;}
   },a);
   await writeFile(folder+'/'+a[0]+'-before.jpg',Buffer.from(before,'base64'));
   await writeFile(folder+'/'+a[0]+'.jpg',Buffer.from(after,'base64'));
   stats.views.push(result);if(stats.errors.length)break;
 }
 console.log(stats.views.map(v=>[v.name,v.changed,v.pixels,v.repeatedError,v.delta,v.maxDelta,v.acc,v.larger]),stats.errors.slice(0,2));
 assert.deepEqual(stats.errors,[]);
 for(const v of stats.views){
   const active=v.quality&&v.wet>.24;
   assert.equal(v.used,2);assert.equal(v.changed,active?2:0);
   assert.ok(active?v.pixels>5:v.pixels===0,v.name+' visible road reflection');
   assert.ok(v.focus>0);assert.equal(v.delta,0);assert.equal(v.gl,0);
   assert.ok(v.repeatedError<=80,v.name+' subpixel instability');assert.equal(v.retained,0);
 }
}finally{
 await writeFile(folder+'/photo.json',JSON.stringify(stats,null,2));await b.close();
}
