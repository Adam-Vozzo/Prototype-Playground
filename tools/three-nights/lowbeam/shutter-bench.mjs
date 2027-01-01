// Paired engine captures. Change one renderer input at a time.
import {chromium} from 'playwright';
import {mkdir,writeFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const folder='lowbeam.local/shutter/'+(process.argv[2]||'bench');
const stats={errors:[],views:[]};
await mkdir(folder,{recursive:true});
const b=await chromium.launch({headless:true,channel:'chromium',args:['--mute-audio','--enable-gpu','--ignore-gpu-blocklist','--use-angle=d3d11']});
const p=await b.newPage({viewport:{width:1280,height:720}});
p.on('pageerror',e=>stats.errors.push(e.message));
p.on('console',m=>{if(m.type()==='error')stats.errors.push(m.text().slice(0,1800));});
try{
 await p.goto(pathToFileURL('lowbeam.local/studio/index.html').href);
 await p.waitForFunction(()=>!!window.__lowbeam);

 p.setDefaultTimeout(55000);
 const entries=[
   ['Truck in Narrows',3348,0,1,1280,720],
   ['Rain in cabin',1734,2,1,1280,720],
   ['Ultra close',4511,1,2,1600,900],
   ['Portrait',1106,0,1,390,844],
   ['Fallback',1106,0,0,390,844],
 ];
 for(const [name,s,cam,quality,width,height] of entries){
   await p.setViewportSize({width,height});
   const data=await p.evaluate(async({s,cam,quality})=>{
     const g=window.__lowbeam,w=g.world,r=w.renderer,gl=r.getContext();
     const ext=gl.getExtension('EXT_disjoint_timer_query_webgl2');
     if(!ext)throw Error('Timer extension unavailable');
     g.opt.cam=cam;g.opt.quality=quality;g.opt.wet=cam===2?1:.81;
     g.launch('duel');
     const d=g.drive().snapshot();d.time=21;d.clock=36.5;d.s=s;d.speed=71;d.x=-1.78;d.revs=6450;d.gear=5;
     d.rivalS=s+41;d.rivalX=-3.65;d.rivalSpeed=51;
     Object.assign(d.vehicles[0],{x:1.88,s:s+4,kind:5,speed:20});
     d.vehicles.length=1;
     const original=r.render,draw=w.film.draw,list=[];
     let mode='none',count=0,physical;
     const timed=(label,submit)=>{
       const q=gl.createQuery();
       gl.beginQuery(ext.TIME_ELAPSED_EXT,q);
       try{return submit();}finally{gl.endQuery(ext.TIME_ELAPSED_EXT);list.push({q,label});}
     };
     r.render=function(scene,eye){
       if(scene.name==='Lowbeam shutter'&&mode==='pass'){
         count++;const rt=r.getRenderTarget();physical=[rt.width,rt.height];
         return timed('pass',()=>original.call(r,scene,eye));
       }
       return original.call(r,scene,eye);
     };
     w.film.draw=(scene,eye,shot)=>draw(scene,eye,mode==='old'?{...shot,travel:undefined}:shot);
     let disjoint=false,start=0,calls={};
     const before=r.info.memory.textures;
     const go=()=>w.render(d,0);
     try{
       for(let i=0;i<4;i++)go();
       gl.getParameter(ext.GPU_DISJOINT_EXT);
       for(let n=0;n<15;n++){
         // Interleave measurements to avoid a ramp toward higher clock speeds.
         for(const phase of (n%2?['pass','old','new']:['new','old','pass'])){
           mode=phase;
           if(mode==='pass')go();else timed(mode,go);
           calls[mode]=r.info.render.calls;
         }
       }
       gl.flush();start=performance.now();
       while(!gl.getQueryParameter(list.at(-1).q,gl.QUERY_RESULT_AVAILABLE)&&performance.now()-start<6000){
         mode='none';await new Promise(done=>setTimeout(done,13));
       }
       disjoint=gl.getParameter(ext.GPU_DISJOINT_EXT);
       const group={pass:[],old:[],new:[]};
       for(const {q,label} of list)if(gl.getQueryParameter(q,gl.QUERY_RESULT_AVAILABLE)){
         group[label].push(gl.getQueryParameter(q,gl.QUERY_RESULT)/1e6);
       }
       return {group,calls,physical,disjoint,count,gl:gl.getError(),before,after:r.info.memory.textures};
     }finally{
       r.render=original;w.film.draw=draw;for(const {q} of list)gl.deleteQuery(q);
     }
   },{s,cam,quality});
   const medians={};
   for(const [key,values] of Object.entries(data.group)){
     if(!values.length)continue;
     const v=[...values].sort((a,b)=>a-b);
     medians[key]=+v[Math.floor(v.length/2)].toFixed(3);
   }
   stats.views.push({name,width,height,quality,cam,s,medians,...data});
   console.log(name,data.physical,data.count,'draws',medians,'disjoint?',data.disjoint);
   assert.equal(data.count,quality===0?0:15);
   assert.equal(data.gl,0);assert.equal(data.disjoint,false);
 }
 assert.deepEqual(stats.errors,[]);
}finally{await writeFile(folder+'/gpu.json',JSON.stringify(stats,null,2));await b.close();}
