// Fixed camera diagnostics. These are comparison frames for local iteration
// and timing, never player footage. Use a short guarded run on shared machines.
import { chromium } from 'playwright';
import { strict as assert } from 'node:assert';
import { pathToFileURL } from 'node:url';
import { mkdir,writeFile } from 'node:fs/promises';
const label=process.argv[2] || 'trial';
if(!/^[\w-]+$/.test(label))throw Error('Unsafe study label');
const dir='moltwood.local/light-'+label;
await mkdir(dir,{recursive:true});
const browser=await chromium.launch({args:['--mute-audio']});
try{
 const p=await browser.newPage({viewport:{width:1280,height:720}});
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.addInitScript(()=>{window.requestAnimationFrame=()=>1;});
 await p.goto(pathToFileURL('moltwood.local/capture.html').href+'?seed=137');
 const {photos,report}=await p.evaluate(()=>{
   const {game:g,view:v}=window.moltwood,h=g.hero;
   const photos={},report=[];
   const at=(x,y)=>{h.x=v.camera.x=x;h.y=v.camera.y=y;v.advance(1/60);};
   const grab=(name,t=3.25)=>{
     v.time=t;v.frame();
     photos[name]=v.scene.toDataURL('image/png').split(',')[1];
     const samples=[];
     for(let i=0;i<17;i++) {
       const a=performance.now();
       v.time=t+i*.017;v.frame();
       v.c.getImageData(0,0,1,1);
       if(i>0)samples.push(performance.now()-a);
     }
     samples.sort((a,b)=>a-b);report.push([name,samples[8].toFixed(2),samples[14].toFixed(2)]);
   };
   at(880,651);grab('meadow');
   at(1340,966);grab('orchard');
   v.sky.afternoon=.75;v.sky.darkness=.25;grab('sunset');
   v.sky.afternoon=0;v.sky.darkness=.88;grab('dusk');
   const kit={x:1369,y:1005,number:2,coat:1,lit:true,gold:true,joy:0,chirp:0,visitor:false,heart:0};
   g.lantern={kits:[kit],lit:1,gold:1,sparks:0,tending:0,reach:0,near:null,origin:null,goal:null,call:1};
   grab('flame');
   g.lantern=null;
   v.cue({x:h.x+74,y:h.y-5,cue:'ignite',tint:'#ff9857',value:1});
   v.advance(.095);grab('fox');
   return {photos,report};
 });
 for(const [name,data] of Object.entries(photos))await writeFile(dir+'/'+name+'.png',Buffer.from(data,'base64'));
 console.log('Frame cost with a readback under throttle, median and p90 ms',report);
 assert.deepEqual(errors,[]);
}finally{await browser.close();}
