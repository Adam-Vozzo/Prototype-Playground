// Paired engine captures. Change one renderer input at a time.
import {chromium} from 'playwright';
import {mkdir,writeFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
const folder='lowbeam.local/shutter/'+(process.argv[2]||'film');
const stats={errors:[],views:[]};
await mkdir(folder,{recursive:true});
const b=await chromium.launch({headless:true,channel:'chromium',args:['--mute-audio','--enable-gpu','--ignore-gpu-blocklist','--use-angle=d3d11']});
const p=await b.newPage({viewport:{width:864,height:486}});
p.on('pageerror',e=>stats.errors.push(e.message));
p.on('console',m=>{if(m.type()==='error')stats.errors.push(m.text().slice(0,1800));});
try{
 await p.goto(pathToFileURL('lowbeam.local/studio/index.html').href);
 await p.waitForFunction(()=>!!window.__lowbeam);

// Expose the same 3D scene twice in a single simulation step. Reflection,
// suspension, spray, lamps, steering, wheel angle and camera are identical.
// Positions are scripted along the real spline for a repeatable pass.
 const fps=30;
 const scenes=[
   {label:'Truck in Narrows',s:3274,cam:0,speed:71,gap:78,other:20,kind:5},
   {label:'Parallel taxi',s:1032,cam:0,speed:65,gap:2.2,other:65,kind:2},
   {label:'Bridge',s:1615,cam:1,speed:79,gap:56,other:27,kind:4},
   {label:'Through the glass',s:4898,cam:2,speed:68,gap:53,other:29,kind:0},
 ];
 const encoder=spawn('ffmpeg',['-nostdin','-v','error','-threads','1','-filter_threads','1','-f','image2pipe','-framerate',String(fps),'-vcodec','mjpeg','-i','pipe:0','-c:v','libx264','-threads','1','-preset','veryfast','-crf','16','-pix_fmt','yuv420p','-movflags','+faststart','-an','-y',folder+'/speed.mp4'],{stdio:['pipe','ignore','inherit'],windowsHide:true});
 const closed=once(encoder,'exit');
 try{
   await p.evaluate(()=>{
     const g=window.__lowbeam;
     g.opt.wet=.79;g.opt.quality=1;g.launch('duel');
     const w=g.world,f=w.film,draw=f.draw;
     const sheet=document.createElement('canvas'),ctx=sheet.getContext('2d',{alpha:false});
     sheet.width=864*2;sheet.height=486;
     const canvas=w.renderer.domElement;
     let capturing=false;
     f.draw=(scene,eye,state)=>{
       if(capturing){
         draw(scene,eye,{...state,travel:undefined});
         ctx.drawImage(canvas,0,0,864,486);
       }
       draw(scene,eye,state);
       if(capturing)ctx.drawImage(canvas,864,0,864,486);
     };
     let d;
     window.cine=(c,i,hz)=>{
       if(!i){
         d=g.drive().snapshot();d.vehicles.length=1;d.speed=c.speed;d.x=-1.82;
         d.gear=5;d.revs=6550;d.rivalSpeed=61;d.rivalX=4.56;d.gas=.68;
         g.opt.cam=c.cam;
       }
       const t=i/hz;
       d.time=25+t;d.clock=48.5+t;d.s=c.s+c.speed*t;d.rivalS=c.s+75+61*t;
       Object.assign(d.vehicles[0],{x:1.82,s:c.s+c.gap+c.other*t,kind:c.kind,speed:c.other,indicator:0,brake:0,wide:c.kind===5?1.10:.87,long:c.kind===5?3.46:2.18});
       if(!i)w.render(d,0);
       capturing=true;
       try{w.render(d,1/hz);}finally{capturing=false;}
       return sheet.toDataURL('image/jpeg',.969).split(',')[1];
     };
   });
   for(const c of scenes){
     const start=Date.now();
     for(let i=0;i<fps*2;i++){
       const jpg=Buffer.from(await p.evaluate(([c,i,hz])=>window.cine(c,i,hz),[c,i,fps]),'base64');
       if(!encoder.stdin.write(jpg))await once(encoder.stdin,'drain');
       if(i===Math.round(1.3*fps))await writeFile(folder+'/motion-'+c.s+'.jpg',jpg);
       assert.deepEqual(stats.errors,[]);
     }
     stats.views.push({...c,seconds:2,ms:Date.now()-start});
     console.log(c.label,Date.now()-start);
   }
 }finally{encoder.stdin.end();}
 const [status]=await closed;assert.equal(status,0);
}finally{await writeFile(folder+'/motion.json',JSON.stringify(stats,null,2));await b.close();}
