// Paired engine captures. Change one renderer input at a time.
import {chromium} from 'playwright';
import {mkdir,writeFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const folder='lowbeam.local/ridge/'+(process.argv[2]||'bench');
const stats={errors:[],views:[]};
await mkdir(folder,{recursive:true});
const b=await chromium.launch({headless:true,channel:'chromium',args:['--mute-audio','--enable-gpu','--ignore-gpu-blocklist','--use-angle=d3d11']});
const p=await b.newPage({viewport:{width:1280,height:720}});
p.on('pageerror',e=>stats.errors.push(e.message));
p.on('console',m=>{if(m.type()==='error')stats.errors.push(m.text().slice(0,1800));});
try{
 await p.goto(pathToFileURL('lowbeam.local/studio/index.html').href+'?preload');
 await p.waitForFunction(()=>!!window.__lowbeam);

 p.setDefaultTimeout(70000);
 await p.evaluate(()=>window.__lowbeam.world.preparePass());
 const entries=[
  ['Start',62,0,1,1280,720],['Kite',2904,0,1,1280,720],
  ['Hairpin cockpit rain',2240,2,1,1280,720],['Summit',5810,1,1,1600,900],
  ['Ultra through truss',3114,0,2,1600,900],['Portrait',884,0,1,390,844],
  ['Fallback',930,0,0,390,844],['Dry',1444,1,1,1280,720]
 ];
 for(const [name,s,cam,quality,width,height] of entries){
   await p.setViewportSize({width,height});
   const data=await p.evaluate(async({s,cam,quality})=>{
     const g=window.__lowbeam,w=g.world,r=w.renderer,gl=r.getContext();
     const ext=gl.getExtension('EXT_disjoint_timer_query_webgl2');
     if(!ext)throw Error('Timer extension unavailable');
     g.opt.cam=cam;g.opt.quality=quality;g.opt.wet=cam===2?1:s===1444?.05:.86;
     g.launch('ridge',0);
     const d=g.drive().snapshot();d.time=s/45;d.clock=s/45+2.4;d.s=s;d.speed=53;d.x=-1.78;d.revs=6450;d.gear=5;d.countdown=0;
     const glaze=w.pass.glaze,orig=glaze.draw,list=[];
     let mode='none',count=0,physical;
     const timed=(label,submit)=>{
       const q=gl.createQuery();
       gl.beginQuery(ext.TIME_ELAPSED_EXT,q);
       try{return submit();}finally{gl.endQuery(ext.TIME_ELAPSED_EXT);list.push({q,label});}
     };
     glaze.draw=(renderer,input,view,q)=>{
       physical=[input.width,input.height];
       const reflect=()=>orig(renderer,input,view,q);
       if(mode==='old')return input.texture;
       if(mode==='pass'&&q&&g.opt.wet>=.24){
         count++;
         return timed('pass',reflect);
       }
       return reflect();
     };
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
       glaze.draw=orig;for(const {q} of list)gl.deleteQuery(q);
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
   assert.equal(data.count,quality===0||s===1444?0:15);
   assert.equal(data.calls.new-data.calls.old,data.count?2:0);
   assert.equal(data.gl,0);assert.equal(data.disjoint,false);
 }
 assert.deepEqual(stats.errors,[]);
}finally{await writeFile(folder+'/gpu.json',JSON.stringify(stats,null,2));await b.close();}
