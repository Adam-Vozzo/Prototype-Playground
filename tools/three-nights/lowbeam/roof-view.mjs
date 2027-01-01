// Unaltered engine pixels of the parking area from repeatable eye positions.
import {chromium} from 'playwright';
import {mkdir,writeFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const folder='lowbeam.local/meet/'+(process.argv[2]||'v1');
const views=[
 ['entry',-1,1.61,9.75,.08,1.13,-2.67,59],
 ['cover',-1.32,1.375,8.39,-.59,1.21,-.32,41],
 ['mako',-1.51,1.57,3.84,-2.3,1.306,1.94,52],
 ['headlights',-.49,.722,4.925,-4.14,1.025,.71,42],
 ['east',8.12,1.126,7.46,2.02,1.39,.52,43],
 ['yuri',12.3,1.493,5.226,15.56,1.293,6.01,54],
 ['north',23.61,1.653,-3.82,19.3,1.39,-7.27,65],
 ['tetsu',-9.37,1.55,-4.385,-13,1.67,-7.86,54],
 ['diner',-19.075,1.42,-4.7,-23.65,1.31,-10,47],
 ['van',-10.074,1.25,.785,-14.13,1.46,4.19,52],
 ['ramp',-2,1.32,-6.02,1,2.41,9.8,61],
 ['wheel',2.9,1.57,-14.52,20.47,7,-65,46],
 ['roof',-3,13.65,16.5,0,1,0,69],
 ['southern',-20,.89,1.36,8,2,0,57],
];
const stats={errors:[],views:[]};
await mkdir(folder,{recursive:true});
const b=await chromium.launch({headless:true,channel:'chromium',args:['--mute-audio','--enable-gpu','--ignore-gpu-blocklist','--use-angle=d3d11']});
const p=await b.newPage({viewport:{width:1280,height:720}});
p.on('pageerror',e=>stats.errors.push(e.message));
p.on('console',m=>{if(m.type()==='error')stats.errors.push(m.text().slice(0,1800));});
try{
 await p.goto(pathToFileURL('lowbeam.local/studio/index.html').href);
 await p.waitForFunction(()=>!!window.__lowbeam);
 stats.ms=await p.evaluate(async()=>{
   const time=performance.now(),g=window.__lowbeam;
   g.opt.quality=1;g.opt.wet=.84;
   await g.world.prepareRoof();
   return performance.now()-time;
 });
 for(const a of views){
   if(process.argv.length>3&&!process.argv.slice(3).includes(a[0]))continue;
   const result=await p.evaluate(([name,x,y,z,u,v,w,fov])=>{
     const g=window.__lowbeam,d=g.drive(),world=g.world;
     const camera=world.walkCamera.clone();
     camera.near=.034;camera.far=1670;camera.aspect=16/9;
     camera.position.set(x,y,z);camera.fov=fov;
     camera.lookAt(u,v,w);camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
     d.s=4074;d.clock=5.4;
     const state={seconds:d.clock,focus:name==='mako'?0:-1,gesture:name==='mako'?1:0,serve:1};
     const started=performance.now();
     for(let i=0;i<(name==='mako'?22:2);i++)world.roof(d,1/30,camera,state);
     const elapsed=performance.now()-started;
     const info=world.renderer.info;
     const gl=world.renderer.getContext();
     const picture=full=>{
       camera.userData.fullCourt=full;
       world.roof(d,0,camera,state);
       const data=new Uint8Array(gl.drawingBufferWidth*gl.drawingBufferHeight*4);
       gl.readPixels(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight,gl.RGBA,gl.UNSIGNED_BYTE,data);
       return {data,calls:info.render.calls,triangles:info.render.triangles};
     };
     const {data:original,calls:allCalls,triangles:allTriangles}=picture(true);
     const {data:cut,calls,triangles}=picture(false);
     let pixels=0,peak=0;
     for(let i=0;i<cut.length;i+=4){
       const d=Math.max(Math.abs(original[i]-cut[i]),Math.abs(original[i+1]-cut[i+1]),Math.abs(original[i+2]-cut[i+2]));
       if(d){pixels++;peak=Math.max(peak,d);}
     }
     return {name,elapsed,calls,triangles,allCalls,allTriangles,pixels,peak,gl:gl.getError(),memory:{...info.memory},
         uri:world.renderer.domElement.toDataURL('image/jpeg',.957)};
   },a);
   const {uri,...data}=result;stats.views.push(data);console.log(data.name,data.elapsed.toFixed(2),data.calls,data.triangles,'saved',data.allTriangles-data.triangles,'diff',data.pixels,'max',data.peak);
   await writeFile(folder+'/'+a[0]+'.jpg',Buffer.from(uri.split(',')[1],'base64'));
   if(stats.errors.length)break;
 }
 assert.deepEqual(stats.errors,[]);
}finally{
 await writeFile(folder+'/views.json',JSON.stringify(stats,null,2));
 console.log('prepare',stats.ms,stats.errors.slice(0,2));await b.close();
}
